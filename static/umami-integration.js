// Optional, first-party analytics. Only canonical navigation views are sent.
const OfensivaUmami = (() => {
  const hosts=['app.ofensivacriativa.com','meta-ads-unmc.vercel.app'];
  const views={'home':'Visão geral','overview':'Visão geral','painel':'Visão geral','ads-live':'Painel de anúncios',
    'tracking':'Rastreamento','rastreamento':'Rastreamento','finance':'Financeiro','agents':'Especialistas',
    'provedores':'Central de IA','products':'Produtos','analysis':'Análise','mentor':'Mentor',
    'settings':'Configurações','mode':'Modo de execução','campwiz':'Rascunho de campanha',
    'biblioteca':'Biblioteca','ads-connect':'Conexão Meta','claude-connect':'Conexão Claude',
    'criar':'Criativos','chat':'Chat'};
  function allowed(config,host,dnt,gpc){
    return config?.enabled===true && hosts.includes(host) && dnt!=='1' && gpc!==true &&
      config.script_url==='https://umami.ofensivacriativa.com/script.js' &&
      /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(config.website_id||'');
  }
  function payload(config,view,host,language){
    if(!Object.hasOwn(views,view))return null;
    return {website:config.website_id,hostname:host,url:'/plataforma/'+view,
      title:'Ofensiva - '+views[view],referrer:'',language:String(language||'pt').slice(0,12)};
  }
  return {allowed,payload};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=OfensivaUmami;
if(typeof document!=='undefined')(()=>{
  let config=null,loaded=false,starting=null,last='';
  async function readConfig(){const response=await fetch('/api/analytics/config');if(!response.ok)throw new Error('Configuração indisponível');return response.json()}
  function track(view){
    if(!authUser||!loaded||!OfensivaUmami.allowed(config,location.hostname,navigator.doNotTrack,navigator.globalPrivacyControl)||last===view)return;
    const data=OfensivaUmami.payload(config,view,location.hostname,navigator.language);
    if(!data||typeof window.umami?.track!=='function')return;
    // A custom payload deliberately omits the real URL, query, referrer, user and any form data.
    last=view;Promise.resolve(window.umami.track(data)).catch(()=>{});
  }
  async function start(){
    if(!authUser||!['app.ofensivacriativa.com','meta-ads-unmc.vercel.app'].includes(location.hostname))return;
    if(loaded){track('home');return}if(starting)return starting;
    starting=(async()=>{
      config=await readConfig();if(!OfensivaUmami.allowed(config,location.hostname,navigator.doNotTrack,navigator.globalPrivacyControl))return;
      if(document.getElementById('ofensivaUmamiScript'))return;
      const script=document.createElement('script');script.id='ofensivaUmamiScript';script.src=config.script_url;
      script.defer=true;script.referrerPolicy='no-referrer';
      script.dataset.websiteId=config.website_id;script.dataset.autoTrack='false';
      script.dataset.excludeSearch='true';script.dataset.excludeHash='true';script.dataset.doNotTrack='true';
      script.dataset.domains=config.domains.join(',');
      script.onload=()=>{loaded=typeof window.umami?.track==='function';if(loaded)track('home')};
      script.onerror=()=>{loaded=false};document.head.appendChild(script);
    })().catch(()=>{}).finally(()=>{starting=null});return starting;
  }
  const previousHide=hideAuth;hideAuth=function(){previousHide();start()};
  document.addEventListener('click',event=>{
    const item=event.target.closest('#sideNav .side-item[data-id]');
    if(item)setTimeout(()=>{if(!busy&&item.classList.contains('active'))track(item.dataset.id)},0);
  });
  const previousView=premiumCustomView;
  premiumCustomView=function(id){previousView(id);if(id!=='settings')return;
    const panel=document.createElement('div');panel.className='box';panel.id='umamiSettings';
    panel.innerHTML='<h3>Estatísticas de visitas · Umami</h3><p class="metric-note">Medição de navegação, separada de vendas e atribuição Meta. Não inclui conteúdo das conversas, nomes de clientes, senhas ou chaves.</p><p id="umamiState" role="status">Consultando configuração…</p>';
    document.getElementById('settingsBody').appendChild(panel);
    readConfig().then(data=>{const text=panel.querySelector('#umamiState');text.textContent=data.enabled?'Coleta configurada. O recebimento deve ser confirmado no painel Umami.':'Ainda não configurado. A ativação depende da instalação e do cadastro do site.';
      if(data.enabled){const link=document.createElement('a');link.className='btn-s';link.href=data.dashboard_url;link.target='_blank';link.rel='noopener noreferrer';link.textContent='Abrir painel Umami';panel.appendChild(link)}
    }).catch(()=>{panel.querySelector('#umamiState').textContent='Não foi possível consultar a configuração. Isso não interfere nas outras funções.'});
  };
})();
