const {test}=require('node:test');
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');

function harness(native=false){
 const requests=[],nativeCalls=[],listeners=[],chunks=[];let legacy=0;
 const stateStorage=new Map(native?[['ofensivaLocalProvider','codex']]:[]);
 const response={id:'response-1',kind:'response',data:{status:'complete',text:'Saved answer'}};
 const reply=data=>({ok:true,json:async()=>data});
 const sandbox={module:{exports:{}},authUser:{email:'a@example.test'},busy:false,
  adEsc:String,PREMIUM_AGENTS:[['coordenador-marketing-ia','Coordenador']],uxSelectedAgent:0,
  currentModule:'coordenador-marketing-ia',LANG:'pt',P:{},messages:[],log:{innerHTML:''},
  localStorage:{getItem:k=>stateStorage.get(k)},isTauriApp:()=>native,
  premiumCustomView(){},provRender(){},hideAuth(){},streamChat:async()=>{legacy++},
  setTimeout(){},TextDecoder,URL,Promise,console,
  document:{getElementById:()=>({addEventListener:(...args)=>listeners.push(args)}),addEventListener(){},querySelector:()=>null},
  window:{__TAURI__:{core:{invoke:async(name,args)=>{nativeCalls.push([name,args]);return {ok:true,text:'Native answer'}}}}},
  fetch:async(url,opts)=>{
   const body=opts?.body?JSON.parse(opts.body):null;requests.push([url,body]);
   if(url==='/api/intelligence/conversations')return reply({id:'conversation-1'});
   if(url.endsWith('/prepare'))return reply({turn_id:'turn-1',context:{business:{id:'company-a'},read_only:true},
     messages:[{role:'system',content:'Server instructions'},{role:'assistant',content:'Earlier provider answer'},{role:'user',content:body.message}]});
   if(url.endsWith('/finish'))return reply({...response,data:{...response.data,text:body.text}});
   if(url.endsWith('/run')){
    const data=Buffer.from('data: {"content":"Saved answer"}\n\nevent: saved\ndata: {"response_id":"response-1"}\n\nevent: done\ndata: {}\n\n');let sent=false;
    return {ok:true,body:{getReader:()=>({read:async()=>sent?{done:true}:(sent=true,{done:false,value:data})})}};
   }
   if(url==='/api/intelligence/conversations/conversation-1')return reply({records:[response]});
   throw Error('Unexpected request '+url);
  }
 };
 vm.createContext(sandbox);vm.runInContext(fs.readFileSync(require.resolve('../static/shared-intelligence.js'),'utf8')+'\nmodule.exports=IntelligenceHub;',sandbox);
 const hub=sandbox.module.exports;
 function activate(){hub.state.owner='a@example.test';hub.state.business={id:'company-a',data:{name:'A'}};hub.state.overview={skills:[]};}
 const handlers={onChunk:c=>chunks.push(c),onDone(){}};
 return {sandbox,hub,activate,requests,nativeCalls,listeners,chunks,handlers,legacy:()=>legacy};
}

test('legacy chat remains untouched without a selected business',async()=>{
 const h=harness();await h.sandbox.streamChat('model',[{role:'user',content:'Hi'}],h.handlers,'coordenador-marketing-ia');
 assert.equal(h.legacy(),1);assert.equal(h.requests.length,0);
});
test('managed chat persists a single conversation and consumes server history across calls',async()=>{
 const h=harness();h.activate();
 await h.sandbox.streamChat('model',[{role:'user',content:'First'}],h.handlers,'coordenador-marketing-ia');
 await h.sandbox.streamChat('other-model',[{role:'user',content:'Continue'}],h.handlers,'coordenador-marketing-ia');
 assert.equal(h.requests.filter(([u])=>u==='/api/intelligence/conversations').length,1);
 assert.equal(h.requests.filter(([u])=>u.endsWith('/prepare')).length,2);
 assert.equal(h.hub.state.lastResponse.id,'response-1');assert.deepEqual(h.chunks,['Saved answer','Saved answer']);
});
test('native bridge receives authorized server context and records actual response',async()=>{
 const h=harness(true);h.activate();
 await h.sandbox.streamChat('model',[{role:'user',content:'Continue'}],h.handlers,'coordenador-marketing-ia');
 assert.equal(h.nativeCalls.length,1);const [name,args]=h.nativeCalls[0];
 assert.equal(name,'local_chat');assert.equal(args.payload.context.business.id,'company-a');
 assert.ok(args.payload.messages.some(m=>m.content==='Earlier provider answer'));
 assert.equal(h.requests.some(([u])=>u.endsWith('/run')),false);
 assert.equal(h.requests.find(([u])=>u.endsWith('/finish'))[1].text,'Native answer');
});
test('new-chat action and account changes cannot reuse a previous conversation',async()=>{
 const h=harness();h.activate();h.hub.state.conversation={id:'old'};
 h.listeners.find(([event])=>event==='click')[1]();assert.equal(h.hub.state.conversation,null);
 h.sandbox.authUser={email:'other@example.test'};
 await h.sandbox.streamChat('model',[{role:'user',content:'Hi'}],h.handlers,'coordenador-marketing-ia');
 assert.equal(h.hub.state.business,null);assert.equal(h.legacy(),1);assert.equal(h.requests.length,0);
});
