var HUBLA_CHECKOUT_URL = "";
var PURCHASES_ENABLED = false;
var AGENTES = [
["Estrategista de Tráfego","Transforma seu objetivo em plano de campanha e prioridades."],
["Analista de Campanhas","Lê os resultados, aponta gargalos e oportunidades."],
["Gestor Financeiro","Cruza investimento, custos e retorno: ROI, ROAS e CPA."],
["Especialista em Pixel & CAPI","Confere eventos e a qualidade do rastreamento."],
["Rastreador de Conversões","Acompanha a jornada, da impressão até a venda."],
["Diretor de Criativos","Avalia anúncios e sugere ângulos e testes."],
["Gestor de Públicos","Organiza segmentações e sugere ajustes de público."],
["Controlador de Orçamento","Vigia o gasto e propõe redistribuição, sempre com a sua aprovação."],
["Redator de Relatórios","Resume tudo em linguagem simples, pronta para decidir."]
];
(function(){
var RM = false;
document.getElementById('yr').textContent = new Date().getFullYear();
var toast = document.getElementById('toast'), tt;
document.querySelectorAll('.js-buy').forEach(function(a){
if(PURCHASES_ENABLED && HUBLA_CHECKOUT_URL){ a.href = HUBLA_CHECKOUT_URL; a.target = '_blank'; a.rel = 'noopener'; }
else {
a.setAttribute('aria-disabled', 'true');
a.addEventListener('click', function(e){ e.preventDefault(); toast.classList.add('show'); clearTimeout(tt); tt = setTimeout(function(){ toast.classList.remove('show'); }, 2600); });
}
});
var ag = document.getElementById('agents'), side = document.getElementById('side');
AGENTES.forEach(function(a, i){
var n = ('0' + (i + 1)).slice(-2);
var d = document.createElement('div'); d.className = 'card ag rv'; d.style.setProperty('--d', (i % 3) * .08 + 's'); d.setAttribute('data-glow', '');
d.innerHTML = '<div class="no"><span>AGENTE ' + n + '</span><i style="--i:' + i + '"></i></div><h3></h3><p></p>';
d.querySelector('h3').textContent = a[0]; d.querySelector('p').textContent = a[1];
ag.appendChild(d);
var s = document.createElement('div'); s.className = 'av'; s.style.setProperty('--i', i); s.textContent = n; side.appendChild(s);
});
var msgs = Array.prototype.slice.call(document.querySelectorAll('#hchat .msg')), mi = 0;
function hchat(){
if(mi < msgs.length){ msgs[mi].classList.add('show'); mi++; setTimeout(hchat, 2300); }
else { setTimeout(function(){ msgs.forEach(function(m){ m.classList.remove('show'); }); mi = 0; setTimeout(hchat, 700); }, 4200); }
}
setTimeout(hchat, 500);
var $ = function(s){ return document.querySelector(s); };
var track = $('#track'), rig = $('#rig'), win = $('#win'), floor = $('#floor'), realshot = $('#realshot'),
chlab = $('#chlab'), chdesc = $('#chdesc'), tfill = $('#tfill'), cur = $('#cur'),
ovs = [$('#ov0'), $('#ov1'), $('#ov2')], steps = Array.prototype.slice.call(document.querySelectorAll('.vstep')),
views = Array.prototype.slice.call(document.querySelectorAll('.view')), fchips = Array.prototype.slice.call(document.querySelectorAll('.fchip'));
var MENU = ['Visão geral','Painel de anúncios','Rastreamento','Financeiro','Minha Equipe de Agentes IA','Criar campanhas','Análise inteligente'];
var wside = $('#wside'), items = [];
MENU.forEach(function(t, i){
if(i === 0 || i === 4){ var h = document.createElement('li'); h.className = 'sep'; h.textContent = i === 0 ? 'GESTÃO' : 'INTELIGÊNCIA'; wside.appendChild(h); }
var li = document.createElement('li'); li.textContent = t; li.setAttribute('data-n', ('0' + (i + 1)).slice(-2)); wside.appendChild(li); items.push(li);
});
var agrow = $('#agrow'), ags = [];
for(var k = 0; k < 9; k++){ var e = document.createElement('i'); e.textContent = ('0' + (k + 1)).slice(-2); agrow.appendChild(e); ags.push(e); }
var CH = [['01 / BAIXAR','Baixe o aplicativo'],['02 / INSTALAR','Instale no seu computador'],['03 / CONECTAR A IA','Conecte a conta de IA que você já tem'],['04 / CONVERSAR','Converse com os 9 agentes'],['05 / ANALISAR','A IA analisa suas campanhas']];
function clamp(v, a, b){ return Math.max(a, Math.min(b, v)); }
function interp(p, xs, ys){
if(p <= xs[0]) return ys[0]; if(p >= xs[xs.length - 1]) return ys[ys.length - 1];
for(var i = 1; i < xs.length; i++){ if(p <= xs[i]){ var t = (p - xs[i - 1]) / (xs[i] - xs[i - 1]); t = t * t * (3 - 2 * t); return ys[i - 1] + (ys[i] - ys[i - 1]) * t; } }
}
var mx = 0, my = 0;
addEventListener('pointermove', function(e){ mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, {passive:true});
function sleep(ms){ return new Promise(function(r){ setTimeout(r, ms); }); }
var chatTok = 0;
function bubble(cls, who, speaker){ var d = document.createElement('div'); d.className = 'cm ' + cls + ' typing'; d.innerHTML = '<small></small><span class="t"></span>'; d.firstChild.textContent = who; $('#cchat').appendChild(d); return d; }
async function typeInto(d, text, tok, speed){
var t = d.querySelector('.t');
for(var i = 1; i <= text.length; i++){ if(tok !== chatTok) return false; t.textContent = text.slice(0, i); await sleep(speed); }
d.classList.remove('typing'); return true;
}
async function runChat(){
var tok = ++chatTok, chat = $('#cchat'), ap = $('#approve');
chat.innerHTML = ''; ap.classList.remove('on'); ags.forEach(function(a){ a.classList.remove('on'); });
await sleep(500);
var script = [['u','VOCÊ','Qual campanha está queimando verba esta semana?',-1],['a','ANALISTA DE CAMPANHAS','Encontrei um conjunto de anúncios com custo por resultado acima do resto. Quer o diagnóstico completo?',1],['u','VOCÊ','Mostra o financeiro e o rastreamento.',-1],['a','GESTOR FINANCEIRO','Resumo pronto: investimento, receita, ROAS e CPA. Pixel e CAPI sem alertas. Aguardo sua aprovação para qualquer ajuste.',2]];
for(var s = 0; s < script.length; s++){
if(tok !== chatTok) return;
var m = script[s]; ags.forEach(function(a){ a.classList.remove('on'); }); if(m[3] >= 0) ags[m[3]].classList.add('on');
var d = bubble(m[0], m[1]);
if(!(await typeInto(d, m[2], tok, m[0] === 'u' ? 34 : 18))) return;
await sleep(450);
}
if(tok === chatTok) ap.classList.add('on');
}
function stopChat(){ chatTok++; }
var lastCh = -1, lastView = -1, P = 0, Ps = 0, lastT = performance.now(), ticks = [];
function setCh(i){
if(i === lastCh) return; lastCh = i;
chlab.textContent = CH[i][0]; chdesc.textContent = CH[i][1];
steps.forEach(function(s, k){ s.classList.toggle('on', k === i); });
ovs.forEach(function(o, k){ o.classList.toggle('on', k === i); });
if(i === 3) runChat(); else stopChat();
cur.classList.toggle('on', i >= 3);
}
function setView(v){
if(v === lastView) return; lastView = v;
views.forEach(function(el, k){ el.classList.toggle('on', k === v); });
items.forEach(function(el, k){ el.classList.toggle('on', k === v); });
var li = items[v];
if(li){ cur.style.left = (wside.offsetLeft + li.offsetLeft + Math.min(li.offsetWidth * .72, 120)) + 'px'; cur.style.top = (wside.offsetTop + li.offsetTop + li.offsetHeight * .6) + 'px'; }
}
function render(p, dt){
var ci = Math.min(4, Math.floor(p * 5)), q = p * 5 - ci;
setCh(ci);
tfill.style.width = (p * 100) + '%';
var rx = interp(p, [0,.6,1], [14,6,2]) - my * 6, ry = interp(p, [0,.6,1], [-26,-8,4]) + mx * 10,
sc = interp(p, [0,.4,.6,1], [.78,.82,1,1.04]), z = interp(p, [0,.6,1], [-220,0,70]);
rig.style.transform = 'translateZ(' + z + 'px) rotateX(' + rx + 'deg) rotateY(' + ry + 'deg) scale(' + sc + ')';
win.style.opacity = interp(p, [0,.4,.58,1], [.2,.3,1,1]);
win.style.setProperty('--gx', interp(p, [0,1], [-120,120]) + '%');
floor.style.setProperty('--fy', (p * 900) + 'px');
fchips.forEach(function(c, i){
var d = parseFloat(c.dataset.d), x = parseFloat(c.dataset.x), y = parseFloat(c.dataset.y);
c.style.transform = 'translate3d(calc(-50% + ' + (x * innerWidth / 100 * .8 + mx * 40 * d) + 'px),calc(-50% + ' + (y * innerHeight / 100 * .7 + (.5 - p) * 120 * d + my * 30 * d) + 'px),' + (d * 90) + 'px)';
c.style.opacity = interp(p, [0,.1,.5,.62], [0,1,1,0]);
});
realshot.classList.toggle('on', ci === 4 && q > .12 && q < .5);
if(ci === 0){
var pr = clamp(q * 1.25, 0, 1);
$('#dlbar').style.width = (pr * 100) + '%';
$('#dlt').textContent = pr < 1 ? 'Baixando… ' + Math.round(pr * 100) + '%' : 'Concluído';
$('#dldone').classList.toggle('on', pr >= 1);
} else if(ci === 1){
Array.prototype.forEach.call(document.querySelectorAll('.inst .cr'), function(r){ r.classList.toggle('on', q > parseFloat(r.dataset.t)); });
$('#appic').classList.toggle('on', q > .78);
} else if(ci === 2){
$('#a0').classList.toggle('on', q > .1); $('#a0').classList.toggle('ck', q > .3);
$('#l0').classList.toggle('on', q > .3); $('#l1').classList.toggle('on', q > .45);
$('#a1').classList.toggle('on', q > .55); $('#a1').classList.toggle('ck', q > .7);
$('#hubdone').classList.toggle('on', q > .78);
}
if(ci < 3){ setView(-1); }
else if(ci === 3){ setView(4); }
else { setView(q < .25 ? 0 : q < .5 ? 1 : q < .75 ? 2 : 3); }
}
function loop(t){
var dt = Math.min(.05, (t - lastT) / 1000); lastT = t;
var r = track.getBoundingClientRect();
if(r.bottom > -200 && r.top < innerHeight + 200){
P = clamp(-r.top / (r.height - innerHeight), 0, 1);
Ps += (P - Ps) * (1 - Math.exp(-dt * 7));
render(Ps, dt);
}
requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
steps.forEach(function(s){ s.addEventListener('click', function(){
var r = track.getBoundingClientRect(), top = r.top + scrollY, span = r.height - innerHeight, i = parseInt(s.dataset.i, 10);
scrollTo({top: top + span * (i / 5 + .012), behavior: 'smooth'});
}); });
var prog = document.getElementById('prog'), bar = document.getElementById('bar');
function onScroll(){
var h = document.documentElement, s = h.scrollTop, m = h.scrollHeight - h.clientHeight;
prog.style.width = (m > 0 ? s / m * 100 : 0) + '%';
bar.classList.toggle('show', s > 500);
}
addEventListener('scroll', onScroll, {passive:true}); onScroll();
var rv = document.querySelectorAll('.rv');
if('IntersectionObserver' in window){
var io = new IntersectionObserver(function(es){
es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } });
}, {threshold:.12});
rv.forEach(function(el){ io.observe(el); });
}
function fmt(v, d){ return v.toLocaleString('pt-BR', {minimumFractionDigits:d, maximumFractionDigits:d}); }
var co = new IntersectionObserver(function(es){
es.forEach(function(e){
if(!e.isIntersecting) return; co.unobserve(e.target);
var el = e.target, to = parseFloat(el.dataset.count), d = parseInt(el.dataset.dec || '0', 10), p = el.dataset.prefix || '', sx = el.dataset.suffix || '', t0 = null;
function step(t){
if(!t0) t0 = t;
var k = Math.min((t - t0) / 1600, 1), v = 1 - Math.pow(1 - k, 3);
el.textContent = p + fmt(to * v, d) + sx;
if(k < 1) requestAnimationFrame(step);
}
requestAnimationFrame(step);
});
}, {threshold:.5});
document.querySelectorAll('[data-count]').forEach(function(el){
el.textContent = (el.dataset.prefix || '') + fmt(parseFloat(el.dataset.count), parseInt(el.dataset.dec || '0', 10)) + (el.dataset.suffix || '');
co.observe(el);
});
var root = document.documentElement;
addEventListener('pointermove', function(e){
root.style.setProperty('--mx', e.clientX + 'px'); root.style.setProperty('--my', e.clientY + 'px');
}, {passive:true});
document.querySelectorAll('[data-tilt]').forEach(function(el){
el.addEventListener('pointermove', function(e){
var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
el.style.setProperty('--ry', (x * 7).toFixed(2) + 'deg'); el.style.setProperty('--rx', (-y * 7).toFixed(2) + 'deg');
});
el.addEventListener('pointerleave', function(){ el.style.setProperty('--rx','0deg'); el.style.setProperty('--ry','0deg'); });
});
document.querySelectorAll('[data-glow]').forEach(function(el){
el.addEventListener('pointermove', function(e){
var r = el.getBoundingClientRect();
el.style.setProperty('--cx', (e.clientX - r.left) + 'px'); el.style.setProperty('--cy', (e.clientY - r.top) + 'px');
});
});
var ds = document.querySelectorAll('details');
ds.forEach(function(d){ d.addEventListener('toggle', function(){ if(d.open) ds.forEach(function(o){ if(o !== d) o.open = false; }); }); });
var cv = document.getElementById('bg'), cx = cv.getContext('2d'), W, H, pts = [], N;
function size(){
var dpr = Math.min(devicePixelRatio || 1, 2);
W = cv.width = innerWidth * dpr; H = cv.height = innerHeight * dpr; cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight + 'px';
N = Math.round(Math.min(90, innerWidth / 16));
pts = []; for(var i = 0; i < N; i++) pts.push({x:Math.random()*W, y:Math.random()*H, vx:(Math.random()-.5)*.35*dpr, vy:(Math.random()-.5)*.35*dpr, g:Math.random() < .18});
}
function draw(){
cx.clearRect(0, 0, W, H);
var L = 150 * (W / innerWidth);
for(var i = 0; i < N; i++){
var a = pts[i]; a.x += a.vx; a.y += a.vy;
if(a.x < 0 || a.x > W) a.vx *= -1; if(a.y < 0 || a.y > H) a.vy *= -1;
for(var j = i + 1; j < N; j++){
var b = pts[j], dx = a.x - b.x, dy = a.y - b.y, d = Math.sqrt(dx*dx + dy*dy);
if(d < L){ cx.strokeStyle = 'rgba(80,150,255,' + (1 - d / L) * .35 + ')'; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(a.x, a.y); cx.lineTo(b.x, b.y); cx.stroke(); }
}
cx.fillStyle = a.g ? 'rgba(245,184,51,.95)' : 'rgba(110,190,255,.85)';
cx.beginPath(); cx.arc(a.x, a.y, a.g ? 2.6 : 1.8, 0, 6.283); cx.fill();
}
requestAnimationFrame(draw);
}
size(); draw(); addEventListener('resize', size);
})();