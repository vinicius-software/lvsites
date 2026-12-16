/* Contador de visitas próprio da LVsites: sem cookies, sem guardar IP. */
(function () {
  var URL_PAINEL = 'https://lvsites-painel.painel-lvsites.workers.dev/c';
  // Navegadores do dono do site: abrir lvsites.com.br/?nao-contar=1 uma vez faz o contador ignorar este navegador
  // (?nao-contar=0 volta a contar). Fica guardado só neste navegador; visitantes comuns nunca recebem essa marca.
  try {
    var marca = new URLSearchParams(location.search).get('nao-contar');
    if (marca === '1') localStorage.setItem('lv-nao-contar', '1');
    if (marca === '0') localStorage.removeItem('lv-nao-contar');
    if (marca === '1' || marca === '0') {
      history.replaceState(null, '', location.pathname + location.hash);
      var aviso = function () {
        var d = document.createElement('div');
        d.textContent = marca === '1' ? '✓ Pronto: as visitas deste navegador não entram mais na contagem do painel.' : '✓ Pronto: este navegador voltou a ser contado no painel.';
        d.setAttribute('role', 'status');
        d.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:9999;background:#121633;color:#fff;font:600 15px/1.4 system-ui,sans-serif;padding:14px 20px;border-radius:12px;box-shadow:0 8px 30px rgba(0,0,0,.25);max-width:calc(100% - 32px);text-align:center';
        document.body.appendChild(d);
        setTimeout(function () { d.remove(); }, 7000);
      };
      if (document.body) aviso(); else document.addEventListener('DOMContentLoaded', aviso);
    }
    if (localStorage.getItem('lv-nao-contar') === '1') return;
  } catch (e) {}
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
