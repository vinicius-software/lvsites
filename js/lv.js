/* Contador de visitas próprio da LVsites: sem cookies, sem guardar IP. */
(function () {
  var URL_PAINEL = 'https://lvsites-painel.painel-lvsites.workers.dev/c';
  if (navigator.webdriver || !navigator.sendBeacon) return;
  function envia(d) {
    try { navigator.sendBeacon(URL_PAINEL, new Blob([JSON.stringify(d)], { type: 'text/plain' })); } catch (e) {}
  }
  var q = new URLSearchParams(location.search);
  envia({ e: 'pageview', p: location.pathname, r: document.referrer, u: q.get('utm_source') || q.get('ref') || '' });
  document.addEventListener('click', function (ev) {
    var el = ev.target.closest && ev.target.closest('[data-umami-event],[data-ev]');
    if (!el) return;
    var nome = el.getAttribute('data-ev') || el.getAttribute('data-umami-event');
    var rotulo = el.getAttribute('data-ev-label') || el.getAttribute('data-umami-event-botao') || el.getAttribute('data-umami-event-pagina') || '';
    envia({ e: nome, p: location.pathname, l: rotulo });
  }, true);
})();
