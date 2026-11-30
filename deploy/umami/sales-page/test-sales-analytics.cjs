const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs');
const A=require('./sales-analytics.js');
const loc=new URL('https://trafego.ofensivacriativa.com/?utm_source=instagram&utm_medium=cpc&utm_campaign=lancamento&fbclid=private&email=private@example.com#secret');
test('restricted to the sales domain and privacy preferences',()=>{
 assert.equal(A.enabled(loc,{doNotTrack:'0'}),true);
 assert.equal(A.enabled(loc,{doNotTrack:'1'}),false);
 assert.equal(A.enabled(loc,{doNotTrack:'yes'}),false);
 assert.equal(A.enabled(loc,{globalPrivacyControl:true}),false);
 assert.equal(A.enabled(new URL('https://preview.vercel.app'),{}),false);
});
test('page preserves marketing UTMs but discards identifiers, hashes and referrer queries',()=>{
 const p=A.page(loc,'https://instagram.com/path?token=secret','pt-BR','1000x800');
 assert.equal(p.url,'/?utm_source=instagram&utm_medium=cpc&utm_campaign=lancamento');
 assert.equal(p.referrer,'https://instagram.com');
 assert.ok(!JSON.stringify(p).includes('private'));
 assert.ok(!JSON.stringify(p).includes('secret'));
 assert.equal(A.page(new URL('https://trafego.ofensivacriativa.com/?utm_source=x@y.com'),'','','').url,'/');
});
test('buy clicks reflect disabled checkout and never claim payment',()=>{
 const b={href:'https://trafego.ofensivacriativa.com/#oferta',getAttribute:()=> 'true'};
 assert.deepEqual(A.clickData(b,1,loc),{botao:'compra_2',compra_disponivel:false,destino:'compras_desativadas'});
 assert.equal(A.clickData({href:'https://pay.hub.la/example',getAttribute:()=>null},0,loc).compra_disponivel,true);
});
test('manual tracker sends one real pageview, captures buy clicks and leaves handlers untouched',()=>{
 const sent=[],scripts=[],handlers=[];
 const button={href:loc.origin+'/#oferta',getAttribute:()=> 'true'};
 const sandbox={location:loc,navigator:{language:'pt-BR'},screen:{width:1000,height:800},URL,Promise,
  window:{umami:{track:p=>{sent.push(p);return Promise.resolve();}}},
  document:{referrer:'https://instagram.com/path?secret=hidden',getElementById:()=>null,
   querySelectorAll:()=>[button],addEventListener:(...args)=>handlers.push(args),
   createElement:()=>({dataset:{}}),head:{appendChild:s=>scripts.push(s)}}};
 vm.runInNewContext(fs.readFileSync(require.resolve('./sales-analytics.js'),'utf8'),sandbox);
 assert.equal(scripts.length,1);assert.equal(scripts[0].dataset.autoTrack,'false');
 scripts[0].onload();assert.equal(sent.length,1);assert.equal(sent[0].name,undefined);
 handlers[0][1]({target:{closest:()=>button}});
 assert.equal(sent.length,2);assert.equal(sent[1].name,'clique_compra');
 assert.equal(sent[1].data.compra_disponivel,false);
 assert.equal(handlers[0][2],true);assert.equal(button.href,loc.origin+'/#oferta');
});
