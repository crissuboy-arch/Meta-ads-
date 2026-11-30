"""Focused integration tests. No provider costs, production data or campaign writes."""
import json
import tempfile
from pathlib import Path
import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient
import app_core
import shared_intelligence as si


@pytest.fixture
def setup(monkeypatch,tmp_path):
    monkeypatch.setenv('META_ADS_DATA_DIR',str(tmp_path))
    monkeypatch.setenv('NVIDIA_API_KEY','fixture-not-a-real-key')
    monkeypatch.setattr(app_core,'_sb_target',lambda:(None,None))
    app=app_core.create_app();client=TestClient(app)
    client.cookies.set(app_core._AUTH_COOKIE,app_core._make_session('owner@example.test'))
    return client,app.state.intelligence_hub,tmp_path


def create(client,product=None,name='Agency A',meta=False):
    b=client.post('/api/intelligence/businesses',json={'name':name,'product_ids':[product] if product else [],'allow_meta':meta})
    assert b.status_code==200,b.text
    bid=b.json()['id']
    c=client.post('/api/intelligence/conversations',json={'business_id':bid,'agent':si.AGENTS[2],'product_id':product})
    assert c.status_code==200,c.text
    return bid,c.json()['id']


def test_auth_owner_and_company_isolation(setup):
    c,hub,_=setup
    bid,cid=create(c)
    note=c.post(f'/api/intelligence/businesses/{bid}/memory',json={'category':'audience','content':'Agency A confidential audience'}).json()
    other,_=create(c,name='Agency B')
    assert c.post(f'/api/intelligence/businesses/{other}/memory',json={'content':'rewrite','entity_id':note['id']}).status_code==404
    c.cookies.set(app_core._AUTH_COOKIE,app_core._make_session('other@example.test'))
    assert c.get('/api/intelligence/businesses').json()['businesses']==[]
    for path in [f'/businesses/{bid}',f'/conversations/{cid}',f'/businesses/{bid}/activity']:
        response=c.get('/api/intelligence'+path);assert response.status_code==404
        assert 'confidential' not in response.text
    c.cookies.clear();assert c.get('/api/intelligence/businesses').status_code==401


def test_provider_handoff_keeps_completed_and_failed_work_persistently(setup):
    c,hub,path=setup;bid,cid=create(c)
    def hosted(model,messages):
        yield 'data: '+json.dumps({'content':'CPA reviewed: costs remain user supplied.'})+'\n\n'
        yield 'event: done\ndata: {}\n\n'
    hub.d['hosted']=hosted
    p=c.post(f'/api/intelligence/conversations/{cid}/prepare',json={'provider':'hosted','message':'Analyze costs'}).json()
    result=c.post('/api/intelligence/turns/'+p['turn_id']+'/run')
    assert 'event: saved' in result.text
    record=c.get(f'/api/intelligence/conversations/{cid}').json()['records'][-1]
    assert record['data']['status']=='complete'
    p=c.post(f'/api/intelligence/conversations/{cid}/prepare',json={'provider':'claude','message':'Continue from the previous analysis'}).json()
    assert any('CPA reviewed' in m['content'] for m in p['messages'])
    assert c.post('/api/intelligence/turns/'+p['turn_id']+'/finish',json={'text':'Partial local answer','status':'interrupted'}).status_code==200
    nxt=c.post(f'/api/intelligence/conversations/{cid}/prepare',json={'provider':'codex','message':'Finish the pending work'}).json()
    assert any('Continue from the previous analysis' in m['content'] for m in nxt['messages'])
    assert not any('Partial local answer' in m['content'] for m in nxt['messages'])
    # Reopening storage simulates a new process; no localStorage is the source of truth.
    reopened=si.Hub(hub.d)
    _,history=reopened.history('owner@example.test',cid)
    assert any(r['data'].get('status')=='interrupted' for r in history)
    assert (path/'shared_intelligence.sqlite3').exists()


def test_nine_existing_agents_consume_reviewed_conclusions_and_bound_context(setup):
    c,hub,_=setup;bid,cid=create(c)
    p=c.post(f'/api/intelligence/conversations/{cid}/prepare',json={'provider':'claude','message':'Calculate the financial ceiling'}).json()
    response=c.post('/api/intelligence/turns/'+p['turn_id']+'/finish',json={'text':'Sustainable CPA is conditional on declared costs.','status':'complete'}).json()
    shared=c.post(f'/api/intelligence/businesses/{bid}/memory',json={'category':'conclusion','content':response['data']['text'],'response_id':response['id']})
    assert shared.status_code==200,shared.text
    for agent in si.AGENTS:
        ctx=c.post('/api/intelligence/context',json={'business_id':bid,'agent':agent}).json()
        assert any('Sustainable CPA' in n['content'] for n in ctx['memory'])
        assert len(json.dumps(ctx))<26000
        tools=c.post('/api/intelligence/tools',json={'business_id':bid,'agent':agent}).json()['tools']
        assert all(t['read_only'] for t in tools)
        assert not {'create_campaign','create_ad','set_status'}.intersection(t['name'] for t in tools)
    other,_=create(c,name='Agency B')
    assert c.post(f'/api/intelligence/businesses/{other}/memory',json={'category':'conclusion','content':'cross','response_id':response['id']}).status_code==404


def test_product_context_has_costs_without_meta_call_and_requires_consent(setup):
    c,hub,_=setup
    product=c.post('/api/workspace/products',json={'name':'Actual registered product','price':100,
        'fee_pct':10,'fee_fixed':0,'unit_cost':20,'tax_pct':0,'other_costs':0,'margin_pct':10}).json()['product']
    bid,cid=create(c,product['id'])
    calls=[];hub.d['context']=lambda *a:calls.append(a)
    body={'business_id':bid,'agent':si.AGENTS[2],'product_id':product['id']}
    ctx=c.post('/api/intelligence/context',json=body)
    assert ctx.status_code==200 and ctx.json()['product_context']['financial']['status']=='thresholds_only'
    assert calls==[]
    assert c.post('/api/intelligence/context',json={**body,'include_live':True}).status_code==403
    other,_=create(c,name='Other company')
    assert c.post('/api/intelligence/context',json={**body,'business_id':other}).status_code==403
    assert calls==[]


def test_skills_are_lazy_role_scoped_and_can_be_disabled(setup):
    c,hub,_=setup;bid,_=create(c)
    loaded=[];hub.d['skill']=lambda key:loaded.append(key) or 'Existing curated skill instructions'
    data=c.get('/api/intelligence/businesses/'+bid).json()
    assert len(data['skills'])==11 and loaded==[]
    body={'business_id':bid,'agent':si.AGENTS[5],'skill':'ad-copywriting'}
    assert c.post('/api/intelligence/skills/read',json=body).status_code==200
    assert loaded==['ad-copywriting']
    assert c.post('/api/intelligence/skills/read',json={**body,'skill':'financial-cpa'}).status_code==403
    c.post(f'/api/intelligence/businesses/{bid}/skills/ad-copywriting',json={'enabled':False})
    assert c.post('/api/intelligence/skills/read',json=body).status_code==403
    assert c.post('/api/intelligence/context',json={'business_id':bid,'agent':si.AGENTS[0],'skills':['a','b','c']}).status_code==400


def test_secret_redaction_no_forged_server_response_and_mcp_is_owner_scoped(setup):
    c,hub,_=setup;bid,cid=create(c)
    r=c.post(f'/api/intelligence/businesses/{bid}/memory',json={'content':'never share sk-test1234567890abcd or Bearer private-token-1234'})
    assert 'private-token' not in r.text and 'sk-test' not in r.text
    p=c.post(f'/api/intelligence/conversations/{cid}/prepare',json={'provider':'hosted','message':'hello'}).json()
    assert c.post('/api/intelligence/turns/'+p['turn_id']+'/finish',json={'text':'Forged server output'}).status_code==403
    result=app_core._mcp_tool_call('business_memory_search',{'business_id':bid,'agent':si.AGENTS[0]},'other@example.test')
    assert result['isError'] is True
    result=app_core._mcp_tool_call('business_memory_search',{'business_id':bid,'agent':si.AGENTS[0]},'owner@example.test')
    assert not result.get('isError') and 'never share' in str(result)


def test_tasks_keep_versions_and_archive_is_scoped(setup):
    c,hub,_=setup;bid,_=create(c)
    note=c.post(f'/api/intelligence/businesses/{bid}/memory',json={'category':'task','content':'Review budget'}).json()
    c.post(f'/api/intelligence/businesses/{bid}/memory',json={'entity_id':note['id'],'category':'task','content':'Review budget','status':'done'})
    notes=c.get('/api/intelligence/businesses/'+bid).json()['memory']
    assert len(notes)==1 and notes[0]['data']['status']=='done'
    c.post(f'/api/intelligence/businesses/{bid}/memory',json={'entity_id':note['id'],'category':'task','content':'Review budget','status':'archived'})
    assert c.get('/api/intelligence/businesses/'+bid).json()['memory']==[]
    assert len(hub.store.query('owner@example.test',bid,'memory'))==3


def test_shared_context_remote_adapter_filters_owner_company_and_never_upserts(tmp_path):
    requests=[];rows=[]
    def sb(method,table,params=None,payload=None,prefer=None):
        requests.append((method,params,payload,prefer))
        if method=='POST':rows.append({'briefing':payload['briefing']});return rows[-1:]
        return rows
    store=si.Store({'target':lambda:('https://configured.example',True),'sb':sb,'directory':lambda:tmp_path})
    store.append('owner@example.test','hub_'+'1'*32,'memory',{'content':'scoped'})
    store.query('owner@example.test','hub_'+'1'*32,'memory')
    assert requests[0][2]['owner_email']=='owner@example.test'
    assert requests[0][3]=='return=representation'
    assert requests[1][1]['owner_email']=='eq.owner@example.test'
    assert requests[1][1]['briefing->>business_id']=='eq.hub_'+'1'*32
    assert requests[1][1]['structure_slug']=='eq.'+si.SLUG
    assert not (tmp_path/'shared_intelligence.sqlite3').exists()


def test_real_module_source_embedded_exactly_and_no_runelay_dependency():
    root=Path(__file__).parent
    page=(root/'static/index.html').read_text(encoding='utf-8')
    embedded=page.split('// SHARED INTELLIGENCE START\n',1)[1].split('\n// SHARED INTELLIGENCE END',1)[0]
    assert embedded==(root/'static/shared-intelligence.js').read_text(encoding='utf-8')
    assert 'runelay' not in (root/'requirements.txt').read_text().lower()


def test_local_database_connections_close_and_remote_failures_do_not_fall_back(tmp_path):
    with tempfile.TemporaryDirectory(prefix='hub-close-') as folder:
        store=si.Store({'target':lambda:(None,None),'directory':lambda:Path(folder)})
        store.append('owner@example.test','hub_'+'1'*32,'memory',{'content':'temporary'})
        assert len(store.query('owner@example.test'))==1
    assert not Path(folder).exists()
    def unavailable(*args,**kwargs):raise RuntimeError('remote unavailable')
    store=si.Store({'target':lambda:('https://configured.example',True),'directory':lambda:tmp_path,'sb':unavailable})
    with pytest.raises(HTTPException) as error:store.query('owner@example.test')
    assert error.value.status_code==503
    assert not (tmp_path/'shared_intelligence.sqlite3').exists()


def test_duplicate_runs_are_rejected_before_second_inference(setup):
    c,hub,_=setup;bid,cid=create(c)
    def hosted(model,messages):
        yield 'data: {"content":"Saved answer"}\n\n'
        yield 'event: done\ndata: {}\n\n'
    hub.d['hosted']=hosted
    p=c.post(f'/api/intelligence/conversations/{cid}/prepare',json={'message':'Review','provider':'hosted'}).json()
    assert c.post('/api/intelligence/turns/'+p['turn_id']+'/run').status_code==200
    assert c.post('/api/intelligence/turns/'+p['turn_id']+'/run').status_code==409


def test_existing_http_mcp_transport_exposes_only_authorized_business_context(setup,monkeypatch):
    c,hub,_=setup;bid,_=create(c)
    key='mk_'+'a'*32;other='mk_'+'b'*32
    monkeypatch.setattr(app_core,'_mcp_key_email',lambda value:'owner@example.test' if value==key else 'other@example.test')
    monkeypatch.setattr(app_core,'_buyer_is_active',lambda email:True)
    def rpc(endpoint,name,args):
        return c.post('/mcp/'+endpoint,json={'jsonrpc':'2.0','id':1,'method':'tools/call',
            'params':{'name':name,'arguments':args}})
    result=rpc(key,'business_list',{}).json()['result']
    assert bid in str(result)
    result=rpc(other,'business_list',{}).json()['result']
    assert bid not in str(result)
    forbidden=rpc(other,'business_context_read',{'business_id':bid,'agent':si.AGENTS[0]}).json()['result']
    assert forbidden['isError'] is True
    own=rpc(key,'business_context_read',{'business_id':bid,'agent':si.AGENTS[0]}).json()['result']
    assert not own.get('isError')
    listed=c.post('/mcp/'+key,json={'jsonrpc':'2.0','id':2,'method':'tools/list'}).json()['result']['tools']
    assert {'business_list','business_tools_list','business_skill_read'}<={t['name'] for t in listed}


def test_hosted_runtime_cannot_silently_store_memory_on_ephemeral_disk(monkeypatch,tmp_path):
    monkeypatch.setenv('VERCEL','1')
    store=si.Store({'target':lambda:(None,None),'directory':lambda:tmp_path})
    with pytest.raises(HTTPException) as error:store.query('owner@example.test')
    assert error.value.status_code==503
    assert not (tmp_path/'shared_intelligence.sqlite3').exists()
