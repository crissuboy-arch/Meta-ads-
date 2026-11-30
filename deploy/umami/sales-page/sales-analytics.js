/* First-party Umami. No changes to checkout, Pixel, CAPI or payment handlers. */
(function () {
  'use strict';
  const SITE = '42d0e549-7ec4-4617-b3b6-9b4517f35329';
  const HOST = 'trafego.ofensivacriativa.com';
  const UTM = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'utm_id'];
  function enabled(location, navigator) {
    return location.hostname === HOST && location.protocol === 'https:' &&
      !['1', 'yes'].includes(navigator.doNotTrack) && navigator.globalPrivacyControl !== true;
  }
  function page(location, referrer, language, screen) {
    const source = new URL(location.href);
    const url = new URL('/', 'https://' + HOST);
    for (const key of UTM) {
      const value = (source.searchParams.get(key) || '').trim().slice(0, 160);
      if (value && !/[@\r\n]/.test(value)) url.searchParams.set(key, value);
    }
    let origin = '';
    try {
      const ref = new URL(referrer);
      if (['http:', 'https:'].includes(ref.protocol) && ref.hostname !== HOST) origin = ref.origin;
    } catch (_) { /* Direct visits have no referrer. */ }
    return {website: SITE, hostname: HOST, url: url.pathname + url.search,
      title: 'Ofensiva Criativa Tráfego IA - Página de vendas', referrer: origin,
      language: String(language || 'pt').slice(0, 12), screen: screen || ''};
  }
  function clickData(button, index, location) {
    let external = false;
    try { const target = new URL(button.href, location.href); external = target.protocol === 'https:' && target.origin !== location.origin; } catch (_) {}
    const available = button.getAttribute('aria-disabled') !== 'true' && external;
    return {botao: 'compra_' + (index + 1), compra_disponivel: available,
      destino: available ? 'checkout_externo' : 'compras_desativadas'};
  }
  if (typeof module !== 'undefined') module.exports = {enabled, page, clickData};
  if (typeof document === 'undefined' || !enabled(location, navigator) || document.getElementById('ofensivaSalesUmami')) return;
  const payload = page(location, document.referrer, navigator.language, screen.width + 'x' + screen.height);
  const pending = [];
  let ready = false;
  function send(data) {
    if (!enabled(location, navigator)) return;
    Promise.resolve(window.umami.track(data)).catch(function () {});
  }
  document.addEventListener('click', function (event) {
    const button = event.target.closest && event.target.closest('a.js-buy');
    if (!button) return;
    const index = Array.from(document.querySelectorAll('a.js-buy')).indexOf(button);
    const data = Object.assign({}, payload, {name: 'clique_compra', data: clickData(button, index, location)});
    if (ready) send(data); else if (pending.length < 10) pending.push(data);
  }, true);
  const script = document.createElement('script');
  script.id = 'ofensivaSalesUmami';
  script.src = 'https://umami.ofensivacriativa.com/script.js';
  script.defer = true;
  script.referrerPolicy = 'no-referrer';
  script.dataset.websiteId = SITE;
  script.dataset.autoTrack = 'false';
  script.dataset.doNotTrack = 'true';
  script.dataset.domains = HOST;
  script.onload = function () {
    ready = typeof window.umami?.track === 'function';
    if (!ready || !enabled(location, navigator)) return;
    send(payload);
    pending.splice(0).forEach(send);
  };
  document.head.appendChild(script);
})();
