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

  // Até onde a pessoa rolou a página (25%, 50%, 75%, 100%): cada marco é enviado uma vez por visita.
  var marcos = [25, 50, 75, 100], feitos = {}, agendado = false;
  function mede() {
    agendado = false;
    var d = document.documentElement, total = d.scrollHeight - window.innerHeight;
    var pct = total <= 4 || window.scrollY + window.innerHeight >= d.scrollHeight - 4 ? 100 : Math.floor(window.scrollY / total * 100);
    for (var i = 0; i < marcos.length; i++) {
      var m = marcos[i];
      if (pct >= m && !feitos[m]) { feitos[m] = 1; envia({ e: 'rolagem', p: location.pathname, l: String(m) }); }
    }
  }
  function agenda() { if (!agendado) { agendado = true; setTimeout(mede, 400); } }
  window.addEventListener('scroll', agenda, { passive: true });
  window.addEventListener('load', agenda);

  // Quais partes da página foram vistas (seções marcadas com data-secao).
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { envia({ e: 'secao', p: location.pathname, l: e.target.getAttribute('data-secao') }); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -50% 0px' });
    var ligar = function () { document.querySelectorAll('[data-secao]').forEach(function (el) { io.observe(el); }); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ligar); else ligar();
  }
})();
