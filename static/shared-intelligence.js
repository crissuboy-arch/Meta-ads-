// Shared intelligence is additive to the approved Central de IA / Agents UI.
const IntelligenceHub = (() => {
  const state={owner:'',business:null,overview:null,conversation:null,lastResponse:null,product:null,skills:[],live:false};
  const esc=value=>adEsc(String(value??''));
  const categories={audience:'Público-alvo',strategy:'Estratégia',decision:'Decisão',preference:'Preferência',task:'Tarefa',conclusion:'Conclusão revisada',campaign_history:'Histórico de campanhas'};
  const statuses={active:'Ativa',open:'Pendente',done:'Concluída',archived:'Arquivada',complete:'Concluída',failed:'Não concluída',interrupted:'Interrompida'};
  const agentName=id=>PREMIUM_AGENTS.find(a=>a[0]===id)?.[1]||id;
  function identity(){return String(authUser?.email||authUser||'')}
  function agent(){return PREMIUM_AGENTS.some(a=>a[0]===currentModule)?currentModule:PREMIUM_AGENTS[typeof uxSelectedAgent==='number'?uxSelectedAgent:0][0]}
  function provider(){return isTauriApp()&&localStorage.getItem('ofensivaLocalProvider')||
    (localStorage.getItem('ofensivaUxAiMode')==='byok'?'byok':'hosted')}
  async function api(path,body){
    const r=await fetch('/api/intelligence'+path,body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    const data=await r.json().catch(()=>({}));if(!r.ok)throw Error(data.detail||'Memória indisponível. Tente novamente.');return data;
  }
  function reset(){state.business=null;state.overview=null;state.conversation=null;state.lastResponse=null;state.product=null;state.skills=[];state.live=false}
  function cleanChat(){messages=[];log.innerHTML='';state.conversation=null;state.lastResponse=null}
  async function select(bid){
    if(busy)throw Error('Aguarde a resposta antes de trocar de negócio.');
    cleanChat();state.skills=[];state.live=false;state.product=null;
    if(!bid){state.business=null;state.overview=null;return}
    const data=await api('/businesses/'+encodeURIComponent(bid));state.business=data.business;state.overview=data;
    if(data.products.length===1)state.product=data.products[0].id;
    decorate();
  }
  function button(){return '<button class="btn-s" type="button" data-ih-open>Memória e contexto compartilhado</button>'}
  function decorate(){
    for(const id of ['agentsBody','provBody']){
      const root=document.getElementById(id);if(!root||root.querySelector('[data-ih-open]'))continue;
      const bar=document.createElement('div');bar.className='cx-note';bar.innerHTML=button()+' <span class="metric-note">Histórico persistente · Skills · Troca de IA na mesma conversa</span>';root.prepend(bar);
    }
    const panel=document.querySelector('#chatPanel .chat-head');
    if(panel&&!document.getElementById('ihChatMemory')){const b=document.createElement('button');b.id='ihChatMemory';b.type='button';b.className='btn-s';b.dataset.ihOpen='';b.textContent='Memória e conversas';panel.appendChild(b)}
    const control=document.getElementById('ihChatMemory');if(control){control.textContent=state.business?'Memória: '+state.business.data.name.slice(0,24):'Memória e conversas';control.style.maxWidth='180px';control.style.whiteSpace='normal'}
  }
  function feedback(root,error){const p=root.querySelector('[data-ih-feedback]');if(p){p.textContent=uxError(error);p.setAttribute('role','status')}}
  async function formBusiness(dialog,editing=false){
    const products=(await fetch('/api/workspace/products').then(r=>{if(!r.ok)throw Error('Produtos indisponíveis');return r.json()})).products||[];
    const current=editing?state.business?.data:null;
    dialog.querySelector('[data-ih-content]').innerHTML='<form id="ihBusinessForm"><label>Nome da empresa ou negócio<input class="url-input" name="name" maxlength="120" required value="'+esc(current?.name||'')+'"></label><p>Vincule somente os produtos que pertencem a este negócio. Nenhuma credencial será copiada.</p>'+products.map(p=>'<label style="display:block;margin:10px 0"><input type="checkbox" name="product" value="'+esc(p.id)+'" '+(current?.product_ids?.includes(p.id)?'checked':'')+'> '+esc(p.name)+'</label>').join('')+'<p><label><input type="checkbox" name="meta" '+(current?.allow_meta?'checked':'')+'> Autorizo consultas de leitura às campanhas vinculadas destes produtos. Dados só serão carregados quando solicitados.</label></p><button class="btn-p" type="submit">Salvar negócio</button></form>';
    dialog.querySelector('#ihBusinessForm').onsubmit=async e=>{e.preventDefault();const f=e.target;const b=f.querySelector('button');b.disabled=true;try{
      const body={name:f.elements.name.value,product_ids:[...f.querySelectorAll('[name="product"]:checked')].map(x=>x.value),allow_meta:f.elements.meta.checked};
      const result=await api(editing?'/businesses/'+state.business.id+'/settings':'/businesses',body);
      await select(editing?state.business.id:result.id);await open('memory');
    }catch(error){feedback(dialog,error)}finally{b.disabled=false}};
  }
  async function open(tab='memory'){
    if(state.owner!==identity()){reset();state.owner=identity()}
    const d=uxDialog('Memória do negócio','<p role="status">Carregando seus negócios…</p>');
    try{
      const list=(await api('/businesses')).businesses;
      if(state.business)state.overview=await api('/businesses/'+state.business.id),state.business=state.overview.business;
      d.innerHTML='<div class="cx-dialog-head"><h2 id="uxDialogTitle">Memória do negócio</h2><button class="btn-s" type="button" data-ih-close>Fechar</button></div><div class="cx-dialog-body"><p>O mesmo contexto autorizado acompanha sua conversa entre provedores. Sem ações autônomas.</p><label>Negócio<select class="url-input" id="ihBusiness"><option value="">Selecione para ativar a memória</option>'+list.map(x=>'<option value="'+esc(x.id)+'" '+(x.id===state.business?.id?'selected':'')+'>'+esc(x.data.name)+'</option>').join('')+'</select></label><div class="cx-actions"><button class="btn-s" data-ih-new>Adicionar negócio</button>'+(state.business?'<button class="btn-s" data-ih-edit>Configurar produtos e permissões</button>':'')+'</div><div class="cx-actions">'+[['memory','Memória'],['history','Conversas'],['activity','Atividades'],['skills','Skills'],['context','Contexto e ferramentas']].map(([id,n])=>'<button class="btn-s" data-ih-tab="'+id+'" '+(!state.business?'disabled':'')+'>'+n+'</button>').join('')+'</div><div data-ih-content></div><p data-ih-feedback class="cx-feedback" role="status"></p></div>';
      d.querySelector('[data-ih-close]').onclick=()=>d.close();
      d.querySelector('#ihBusiness').onchange=async e=>{try{await select(e.target.value);await open()}catch(error){feedback(d,error)}};
      d.querySelector('[data-ih-new]').onclick=()=>formBusiness(d).catch(e=>feedback(d,e));
      if(state.business)d.querySelector('[data-ih-edit]').onclick=()=>formBusiness(d,true).catch(e=>feedback(d,e));
      d.querySelectorAll('[data-ih-tab]').forEach(b=>b.onclick=()=>render(d,b.dataset.ihTab).catch(e=>feedback(d,e)));
      if(state.business)await render(d,tab);else d.querySelector('[data-ih-content]').innerHTML='<p>Selecione ou cadastre um negócio. A memória fica separada por usuário e empresa. Seus produtos existentes continuam disponíveis para vincular.</p>';
    }catch(error){d.innerHTML='<h2>Memória indisponível</h2><p>'+esc(uxError(error))+'</p><button class="btn-s" onclick="this.closest(\'dialog\').close()">Fechar</button>'}
    return d;
  }
  async function render(d,tab){
    const root=d.querySelector('[data-ih-content]'),bid=state.business.id,overview=state.overview;
    root.innerHTML='<p role="status">Carregando…</p>';
    if(tab==='memory'){
      root.innerHTML='<h3>Informações compartilhadas</h3><p>Produtos, oferta e custos vêm do cadastro existente. Registre abaixo o público, estratégia, decisões, preferências e tarefas. Não registre senhas ou chaves.</p><form id="ihMemory"><label>Categoria<select class="url-input" name="category">'+[['audience','Público-alvo'],['strategy','Estratégia'],['decision','Decisão'],['preference','Preferência'],['task','Tarefa'],['campaign_history','Histórico de campanhas'],['conclusion','Conclusão revisada']].map(([k,n])=>'<option value="'+k+'">'+n+'</option>').join('')+'</select></label><textarea class="url-input" name="content" maxlength="4000" required placeholder="O que os especialistas precisam saber?"></textarea><button class="btn-p" type="submit">Salvar na memória</button></form><div>'+overview.memory.map(n=>'<article class="cx-note"><strong>'+esc(categories[n.data.category]||n.data.category)+' · '+esc(statuses[n.data.status]||n.data.status)+'</strong><p style="white-space:pre-wrap">'+esc(n.data.content)+'</p><small>'+esc(n.data.source?.agent?agentName(n.data.source.agent):'Registrado pelo usuário')+' · '+esc(n.at)+'</small><div class="cx-actions">'+(n.data.category==='task'&&n.data.status!=='done'?'<button class="btn-s" data-ih-done="'+esc(n.data.entity_id)+'">Marcar concluída</button>':'')+'<button class="btn-s" data-ih-archive="'+esc(n.data.entity_id)+'">Arquivar</button></div></article>').join('')+'</div>';
      root.querySelector('#ihMemory').onsubmit=async e=>{e.preventDefault();try{await api('/businesses/'+bid+'/memory',{category:e.target.elements.category.value,content:e.target.elements.content.value});await open('memory')}catch(error){feedback(d,error)}};
      root.querySelectorAll('[data-ih-done],[data-ih-archive]').forEach(b=>b.onclick=async()=>{const id=b.dataset.ihDone||b.dataset.ihArchive;const n=overview.memory.find(n=>n.data.entity_id===id);try{await api('/businesses/'+bid+'/memory',{...n.data,entity_id:id,status:b.hasAttribute('data-ih-done')?'done':'archived'});await open('memory')}catch(error){feedback(d,error)}});
    }
    if(tab==='history'){
      root.innerHTML='<h3>Conversas salvas</h3><p>Trocar de IA mantém a conversa selecionada. O contexto enviado é limitado para economizar; o histórico completo permanece salvo.</p><button class="btn-p" id="ihNewConversation">Nova conversa com o especialista selecionado</button>'+overview.conversations.map(c=>'<article class="cx-note"><strong>'+esc(c.data.title)+'</strong><p>'+esc(agentName(c.data.agent))+' · '+esc(c.at)+'</p><button class="btn-s" data-ih-resume="'+c.id+'">Retomar conversa</button></article>').join('');
      root.querySelector('#ihNewConversation').onclick=()=>{cleanChat();d.close();premiumChat(true);input.focus()};
      root.querySelectorAll('[data-ih-resume]').forEach(b=>b.onclick=()=>resume(b.dataset.ihResume,d).catch(e=>feedback(d,e)));
    }
    if(tab==='activity'){
      const data=await api('/businesses/'+bid+'/activity');
      root.innerHTML='<h3>Atividades recentes</h3><p>Memória, conversas e respostas deste negócio. Respostas interrompidas não viram conclusões automaticamente.</p>'+data.records.map(r=>'<p><strong>'+esc({business:'Negócio criado',business_setting:'Permissões atualizadas',memory:'Memória salva',conversation:'Conversa iniciada',turn:'Mensagem',response:'Resposta da IA',run:'Consulta de IA',skill_setting:'Competência atualizada'}[r.kind]||r.kind)+'</strong> · '+esc(r.data.agent||r.data.category||r.data.name||'')+' · '+esc(r.data.provider||'')+' · '+esc(statuses[r.data.status]||'Salvo')+'<br><small>'+esc(r.at)+'</small></p>').join('');
    }
    if(tab==='skills'){
      root.innerHTML='<h3>Competências reutilizáveis</h3><p>Biblioteca existente, carregada sob demanda. Ative ou desative por negócio. No máximo duas skills são enviadas por consulta.</p>'+overview.skills.map(s=>'<article class="cx-note"><strong>'+esc(s.name)+'</strong><p class="metric-note">'+s.agents.length+' especialistas · versão '+s.version+'</p><button class="btn-s" data-ih-skill="'+s.id+'">'+(s.enabled?'Desativar':'Ativar')+'</button> <button class="btn-s" data-ih-read-skill="'+s.id+'">Ler competência</button></article>').join('');
      root.querySelectorAll('[data-ih-skill]').forEach(b=>b.onclick=async()=>{try{const s=overview.skills.find(s=>s.id===b.dataset.ihSkill);await api('/businesses/'+bid+'/skills/'+s.id,{enabled:!s.enabled});await open('skills')}catch(e){feedback(d,e)}});
      root.querySelectorAll('[data-ih-read-skill]').forEach(b=>b.onclick=async()=>{try{const s=await api('/skills/read',{business_id:bid,agent:agent(),skill:b.dataset.ihReadSkill});const p=document.createElement('pre');p.style.whiteSpace='pre-wrap';p.textContent=s.content;b.parentElement.appendChild(p);b.disabled=true}catch(e){feedback(d,e)}});
    }
    if(tab==='context'){
      const available=overview.skills.filter(s=>s.enabled&&s.agents.includes(agent()));
      const tools=await api('/tools',{business_id:bid,agent:agent()});
      root.innerHTML='<h3>Contexto para esta conversa</h3><p>Especialista: '+esc(agentName(agent()))+'</p><label>Produto<select id="ihProduct" class="url-input"><option value="">Sem produto específico</option>'+overview.products.map(p=>'<option value="'+esc(p.id)+'" '+(p.id===state.product?'selected':'')+'>'+esc(p.name)+'</option>').join('')+'</select></label><p><label><input id="ihLive" type="checkbox" '+(state.live?'checked':'')+'> Consultar dados Meta autorizados antes da próxima resposta (últimos 30 dias)</label></p><p>Skills para carregar:</p>'+available.map(s=>'<label style="display:block"><input type="checkbox" data-ih-use-skill="'+s.id+'" '+(state.skills.includes(s.id)?'checked':'')+'> '+esc(s.name)+'</label>').join('')+'<div class="cx-actions"><button class="btn-s" id="ihPreviewContext">Ver contexto que será compartilhado</button><button class="btn-s" data-premium-go="provedores">Gerenciar inteligências conectadas</button></div><p>Ferramentas permitidas (somente leitura): '+tools.tools.map(t=>esc({business_memory_search:'Buscar memória',business_skill_read:'Consultar competência',business_context_read:'Consultar produto e custos'}[t.name]||t.name)).join(', ')+'</p><pre id="ihContextResult" style="white-space:pre-wrap;max-height:320px;overflow:auto"></pre>';
      root.querySelector('#ihProduct').onchange=e=>{if(state.conversation){feedback(d,'Para trocar o produto, inicie uma nova conversa.');e.target.value=state.product||'';return}state.product=e.target.value||null};
      root.querySelector('#ihLive').onchange=e=>state.live=e.target.checked;
      root.querySelectorAll('[data-ih-use-skill]').forEach(b=>b.onchange=()=>{const selected=[...root.querySelectorAll('[data-ih-use-skill]:checked')].map(x=>x.dataset.ihUseSkill);if(selected.length>2){b.checked=false;feedback(d,'Selecione no máximo duas skills.');return}state.skills=selected});
      root.querySelector('#ihPreviewContext').onclick=async()=>{try{const c=await api('/context',{business_id:bid,agent:agent(),product_id:state.product,include_live:state.live,skills:state.skills});root.querySelector('#ihContextResult').textContent=readableContext(c)}catch(e){feedback(d,e)}};
    }
  }
  function readableContext(c){
    const p=c.product_context;
    const f=p?.financial;
    const lines=['Negócio: '+c.business.name,'Especialista: '+agentName(c.agent),'Modo: somente leitura',
      'IA selecionada: '+({hosted:'IA do servidor (requer conexão válida)',byok:'Minha API configurada',claude:'Claude Code local',codex:'Codex local'}[provider()]||provider()),'',
      'MEMÓRIA COMPARTILHADA',...c.memory.map(n=>(categories[n.category]||n.category)+': '+n.content),
      c.omitted_memory_count?c.omitted_memory_count+' memórias adicionais não foram incluídas nesta consulta.':'',
      '',p?'PRODUTO: '+p.product.name:'Nenhum produto selecionado.',p?.product?.offer||'',
      f?.max_cpa!=null?'CPA máximo com os custos declarados: '+f.max_cpa+' '+p.product.currency:'CPA máximo: requer custos completos.',
      p?.metrics?'Métricas Meta consultadas; receita atribuída não confirma recebimento.':'Métricas Meta: não consultadas nesta solicitação.',
      ...(p?.errors||[]),'', 'Competências carregadas: '+(c.skills.map(s=>s.name).join(', ')||'Nenhuma; carregamento sob demanda.')];
    return lines.filter(Boolean).join('\n\n');
  }
  async function resume(cid,dialog){
    if(busy)throw Error('Aguarde a resposta atual.');
    const data=await api('/conversations/'+cid);cleanChat();state.conversation=data.conversation;
    state.product=data.conversation.data.product_id;currentModule=data.conversation.data.agent;currentSystemPrompt=P[currentModule]||'';
    for(const r of data.records){if(r.kind==='turn'){messages.push({role:'user',content:r.data.message});addMessage('user',r.data.message,true)}else{addMessage(r.data.status==='complete'?'assistant':'error',r.data.text||'Resposta não concluída; troque de IA para continuar.',true);if(r.data.status==='complete')messages.push({role:'assistant',content:r.data.text});state.lastResponse=r}}
    if(data.next_offset!==null){const b=document.createElement('button');b.className='btn-s';b.textContent='Ver mensagens anteriores';let offset=data.next_offset;b.onclick=async()=>{try{const earlier=await api('/conversations/'+cid+'?offset='+offset);const dialog=uxDialog('Histórico anterior','<pre style="white-space:pre-wrap;max-height:65vh;overflow:auto" id="ihOlder"></pre><button class="btn-s" onclick="this.closest(\'dialog\').close()">Fechar</button>');dialog.querySelector('#ihOlder').textContent=earlier.records.map(r=>r.kind==='turn'?'Você: '+r.data.message:'IA ['+r.data.status+']: '+r.data.text).join('\n\n');offset=earlier.next_offset;if(offset===null)b.remove()}catch(e){b.textContent=uxError(e)}};log.prepend(b)}
    dialog?.close();premiumChat(true);input.focus();shareButton();
  }
  function shareButton(){
    document.getElementById('ihShareConclusion')?.remove();if(!state.lastResponse||state.lastResponse.data.status!=='complete')return;
    const b=document.createElement('button');b.id='ihShareConclusion';b.className='btn-s';b.textContent='Compartilhar conclusão com os especialistas';
    b.onclick=()=>{const d=uxDialog('Revisar conclusão','<p>Revise antes de compartilhar. A conclusão será contexto, não uma aprovação para alterar campanhas.</p><textarea class="url-input" id="ihConclusion" maxlength="4000" style="min-height:180px"></textarea><button class="btn-p" id="ihSaveConclusion">Compartilhar na memória</button><p data-ih-feedback role="status"></p>');d.querySelector('#ihConclusion').value=state.lastResponse.data.text.slice(0,4000);d.querySelector('#ihSaveConclusion').onclick=async()=>{try{await api('/businesses/'+state.business.id+'/memory',{category:'conclusion',content:d.querySelector('#ihConclusion').value,response_id:state.lastResponse.id});d.close()}catch(e){feedback(d,e)}}};log.appendChild(b);
  }
  const oldStream=streamChat;
  streamChat=async function(model,msgs,handlers,module){
    if(state.owner!==identity()){reset();state.owner=identity()}
    if(!state.business)return oldStream(model,msgs,handlers,module);
    const selectedAgent=PREMIUM_AGENTS.some(a=>a[0]===module)?module:agent();
    if(!state.conversation){state.conversation=await api('/conversations',{business_id:state.business.id,agent:selectedAgent,product_id:state.product||null,title:msgs.filter(m=>m.role==='user').at(-1)?.content?.slice(0,100)||'Conversa de trabalho'})}
    const selectedProvider=provider();const latest=msgs.filter(m=>m.role==='user').at(-1)?.content;
    const selectedSkills=state.skills.filter(id=>state.overview?.skills.some(s=>s.id===id&&s.enabled&&s.agents.includes(selectedAgent)));
    const prepared=await api('/conversations/'+state.conversation.id+'/prepare',{message:latest,agent:selectedAgent,provider:selectedProvider,model,include_live:state.live,skills:selectedSkills});
    state.lastResponse=null;
    if(['codex','claude'].includes(selectedProvider)){
      let result;try{result=await window.__TAURI__.core.invoke('local_chat',{payload:{provider:selectedProvider,module:selectedAgent,messages:prepared.messages,lang:LANG,context:prepared.context}});
        if(!result?.ok||!result.text)throw Error(uxError(result?.error||'A IA local não respondeu.'));
      }catch(e){await api('/turns/'+prepared.turn_id+'/finish',{status:'failed',text:''}).catch(()=>{});throw e}
      const saved=await api('/turns/'+prepared.turn_id+'/finish',{status:'complete',text:result.text});state.lastResponse=saved;handlers.onChunk?.(saved.data.text);handlers.onDone?.();setTimeout(shareButton,0);return;
    }
    const response=await fetch('/api/intelligence/turns/'+prepared.turn_id+'/run',{method:'POST'});
    if(!response.ok)throw Error('A mensagem foi salva, mas a IA não pôde ser chamada.');
    const reader=response.body.getReader(),decoder=new TextDecoder();let buffer='';
    while(true){const{done,value}=await reader.read();if(done)break;buffer+=decoder.decode(value,{stream:true});const parts=buffer.split('\n\n');buffer=parts.pop();for(const part of parts){let event='',data='';for(const line of part.split('\n')){if(line.startsWith('event:'))event=line.slice(6).trim();if(line.startsWith('data:'))data+=line.slice(5).trim()}if(!data)continue;const p=JSON.parse(data);if(event==='error')throw Error(p.message);if(p.content)handlers.onChunk?.(p.content);if(event==='saved'){const loaded=await api('/conversations/'+state.conversation.id);state.lastResponse=loaded.records.find(r=>r.id===p.response_id)||null}}}
    handlers.onDone?.();setTimeout(shareButton,0);
  };
  const oldView=premiumCustomView;premiumCustomView=function(id){oldView(id);decorate()};
  const oldRender=provRender;provRender=function(){oldRender();decorate()};
  const oldHide=hideAuth;hideAuth=function(){oldHide();if(state.owner!==identity()){reset();state.owner=identity()}decorate()};
  document.getElementById('clearBtn').addEventListener('click',()=>{if(!busy){state.conversation=null;state.lastResponse=null}},true);
  document.addEventListener('click',e=>{if(e.target.closest('[data-ih-open]'))open().catch(()=>{});if(e.target.closest('dialog [data-premium-go]'))e.target.closest('dialog').close()});
  return {open,state,provider};
})();
