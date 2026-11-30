"""Opt-in live test with official already-authenticated CLIs. Non-sensitive fixtures only.

No real Meta data, production credentials, campaigns or auth changes. Two short calls.
"""
import json
import os
import sys
import tempfile
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
for key in list(os.environ):
    if key.startswith(('SUPABASE_','META_','OPENROUTER_','OPENAI_API_','ANTHROPIC_API_',
                       'HOTMART_','CAKTO_','HUBLA_','UMAMI_')):
        os.environ.pop(key,None)
os.environ['SSLKEYLOGFILE']=''
os.environ['NVIDIA_API_KEY']='fixture-not-a-provider-key'

import app_core
from fastapi.testclient import TestClient
from local_engine.engine import chat
from shared_intelligence import AGENTS


def main():
    with tempfile.TemporaryDirectory(prefix='ofensiva-native-memory-') as directory:
        os.environ['META_ADS_DATA_DIR']=directory
        core=app_core.create_app();client=TestClient(core)
        client.cookies.set(app_core._AUTH_COOKIE,app_core._make_session('native-test@example.test'))
        b=client.post('/api/intelligence/businesses',json={'name':'Homologação local sem dados de cliente'}).json()['id']
        client.post('/api/intelligence/businesses/'+b+'/memory',json={'category':'preference','content':'Explicar em português simples.'})
        client.post('/api/intelligence/businesses/'+b+'/memory',json={'category':'task','content':'Revisar os custos antes de sugerir CPA; não há campanha real vinculada.'})
        cid=client.post('/api/intelligence/conversations',json={'business_id':b,'agent':AGENTS[0]}).json()['id']
        evidence={'providers':[],'same_conversation':True,'production_data':False,'campaign_writes':False}
        previous=''
        for provider,message in [('claude','Qual preferência de idioma está registrada? Responda apenas uma frase, sem ferramentas.'),
                                 ('codex','Continue o trabalho anterior: confirme o idioma e a tarefa pendente. Responda em uma frase, sem ferramentas.')]:
            prepared=client.post('/api/intelligence/conversations/'+cid+'/prepare',json={
                'provider':provider,'message':message,'agent':AGENTS[0]}).json()
            if previous:assert any(previous in m['content'] for m in prepared['messages'])
            result=chat(provider,AGENTS[0],prepared['messages'],context=prepared['context'])
            if not result.get('ok') or not str(result.get('text','')).strip():
                raise RuntimeError(provider+': '+str(result.get('error','No response'))[:300])
            saved=client.post('/api/intelligence/turns/'+prepared['turn_id']+'/finish',json={'text':result['text'],'status':'complete'})
            assert saved.status_code==200,saved.text
            previous=result['text']
            evidence['providers'].append({'provider':provider,'real_response':True,'chars':len(previous),'preview':previous[:500]})
            print(provider+': REAL_RESPONSE_SAVED',flush=True)
        assert len(client.get('/api/intelligence/conversations/'+cid).json()['records'])==4
        output=ROOT.parents[1]/'output'/'shared-intelligence'
        output.mkdir(parents=True,exist_ok=True)
        (output/'native-handoff.json').write_text(json.dumps(evidence,ensure_ascii=False,indent=2),encoding='utf-8')
        print('NATIVE_HANDOFF_VERIFIED',flush=True)


if __name__=='__main__':main()
