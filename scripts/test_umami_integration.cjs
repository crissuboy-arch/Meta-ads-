const{test}=require('node:test');const assert=require('node:assert/strict');
const U=require('../static/umami-integration.js');
const c={enabled:true,script_url:'https://umami.ofensivacriativa.com/script.js',website_id:'bcff0154-82e6-4570-bdb8-87b369e8e760'};
test('only official domains and explicit configuration enable tracking',()=>{
 assert.equal(U.allowed(c,'app.ofensivacriativa.com'),true);
 for(const host of ['localhost','127.0.0.1','example.com','preview.vercel.app'])assert.equal(U.allowed(c,host),false);
 assert.equal(U.allowed({...c,enabled:false},'app.ofensivacriativa.com'),false);
});
test('privacy preferences disable tracking',()=>{
 assert.equal(U.allowed(c,'app.ofensivacriativa.com','1'),false);
 assert.equal(U.allowed(c,'app.ofensivacriativa.com','0',true),false);
});
test('navigation payload never contains prompts, raw URLs, query strings, user IDs or credentials',()=>{
 const p=U.payload(c,'agents','app.ofensivacriativa.com','pt-BR');
 assert.deepEqual(Object.keys(p).sort(),['hostname','language','referrer','title','url','website']);
 assert.equal(p.url,'/plataforma/agents');assert.equal(p.referrer,'');
 assert.equal(U.payload(c,'product?secret=123','app.ofensivacriativa.com','pt'),null);
});
test('script initialization uses manual collection and sends only the canonical page payload',async()=>{
 const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
 const scripts=[],sent=[],requests=[],handlers={};
 const sandbox={module:{exports:{}},authUser:'private-user@example.test',busy:false,
   location:{hostname:'app.ofensivacriativa.com',href:'https://app.ofensivacriativa.com/?token=private'},
   navigator:{language:'pt-BR',doNotTrack:'0'},hideAuth(){},premiumCustomView(){},
   setTimeout:fn=>fn(),Promise,
   window:{umami:{track:data=>{sent.push(data);return Promise.resolve()}}},
   fetch:async url=>{requests.push(url);return {ok:true,json:async()=>({...c,domains:['app.ofensivacriativa.com']})}},
   document:{getElementById:()=>null,createElement:()=>({dataset:{}}),
     addEventListener:(event,fn)=>handlers[event]=fn,
     head:{appendChild:script=>{scripts.push(script);script.onload()}}}};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../static/umami-integration.js'),'utf8'),sandbox);
 assert.equal(scripts.length,0);sandbox.hideAuth();await new Promise(resolve=>setTimeout(resolve,10));
 assert.equal(scripts.length,1);assert.equal(scripts[0].dataset.autoTrack,'false');
 assert.equal(scripts[0].referrerPolicy,'no-referrer');assert.equal(sent.length,1);
 assert.equal(sent[0].url,'/plataforma/home');assert.equal(sent[0].referrer,'');
 assert.ok(!JSON.stringify(sent).includes('private'));assert.deepEqual(requests,['/api/analytics/config']);
});
