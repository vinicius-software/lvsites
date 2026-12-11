(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* scroll reveal */
  const els = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -10% 0px' });
    els.forEach((el) => io.observe(el));
  } else {
    els.forEach((el) => el.classList.add('in'));
  }

  /* menu: photo follows the dish on fine pointers, opens inline on touch */
  const dishes = document.querySelectorAll('button.dish__row');
  const peek = document.querySelector('.peek');
  const peekImg = peek && peek.querySelector('img');

  if (fine && peek) {
    let x = 0, y = 0, tx = 0, ty = 0, raf = 0, active = false;
    const W = 280, H = 350;
    const place = () => {
      x += (tx - x) * (reduce ? 1 : 0.18);
      y += (ty - y) * (reduce ? 1 : 0.18);
      peek.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      if (active && (Math.abs(tx - x) > 0.5 || Math.abs(ty - y) > 0.5)) raf = requestAnimationFrame(place);
      else raf = 0;
    };
    const target = (cx, cy) => {
      tx = Math.min(cx + 28, innerWidth - W - 16);
      ty = Math.max(16, Math.min(cy - H / 2, innerHeight - H - 16));
      if (!raf) raf = requestAnimationFrame(place);
    };
    const show = (btn, cx, cy, jump) => {
      const src = btn.dataset.img;
      if (peekImg.getAttribute('src') !== src) { peekImg.src = src; peekImg.alt = ''; }
      active = true;
      target(cx, cy);
      if (jump) { x = tx; y = ty; peek.style.transform = `translate3d(${x}px, ${y}px, 0)`; }
      peek.classList.add('is-on');
    };
    const hide = () => { active = false; peek.classList.remove('is-on'); };
    dishes.forEach((btn) => {
      btn.addEventListener('pointerenter', (e) => show(btn, e.clientX, e.clientY, !peek.classList.contains('is-on')));
      btn.addEventListener('pointermove', (e) => target(e.clientX, e.clientY));
      btn.addEventListener('pointerleave', hide);
      btn.addEventListener('focus', () => {
        const r = btn.getBoundingClientRect();
        show(btn, Math.min(r.left + r.width * 0.6, innerWidth - W - 60), r.top + r.height / 2, true);
      });
      btn.addEventListener('blur', hide);
    });
    addEventListener('scroll', hide, { passive: true });
    /* preload dish photos after idle so the first hover is instant */
    const warm = () => dishes.forEach((b) => { const i = new Image(); i.src = b.dataset.img; });
    ('requestIdleCallback' in window) ? requestIdleCallback(warm) : setTimeout(warm, 1500);
  }

  dishes.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (fine) return;
      const li = btn.closest('.dish');
      const open = li.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', String(open));
      const img = li.querySelector('.dish__img img');
      if (open && img && !img.getAttribute('src')) img.src = img.dataset.src;
    });
  });

  /* reservation card (demo: nothing is sent) */
  const card = document.querySelector('.card');
  const form = document.querySelector('#reserva-form');
  if (form) {
    const date = form.querySelector('#r-data');
    const today = new Date();
    const iso = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    date.min = iso(today);
    const max = new Date(today); max.setDate(max.getDate() + 60); date.max = iso(max);

    const setErr = (input, msg) => {
      const err = document.getElementById(input.id + '-err');
      input.setAttribute('aria-invalid', msg ? 'true' : 'false');
      if (err) err.textContent = msg || '';
    };
    const phone = form.querySelector('#r-tel');
    phone.addEventListener('input', () => {
      const d = phone.value.replace(/\D/g, '').slice(0, 11);
      let out = d;
      if (d.length > 2) out = `(${d.slice(0, 2)}) ${d.slice(2)}`;
      if (d.length > 7) out = `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
      phone.value = out;
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const nome = form.querySelector('#r-nome');
      let first = null;
      const check = (input, ok, msg) => { setErr(input, ok ? '' : msg); if (!ok && !first) first = input; };
      check(nome, nome.value.trim().length >= 2, 'Diga seu nome para a reserva.');
      check(phone, phone.value.replace(/\D/g, '').length >= 10, 'Informe um telefone com DDD.');
      let dayOk = !!date.value;
      if (dayOk) {
        const wd = new Date(date.value + 'T12:00').getDay();
        dayOk = wd !== 1 && date.value >= date.min;
        check(date, dayOk, wd === 1 ? 'Fechamos às segundas. Escolha outro dia.' : 'Escolha uma data a partir de hoje.');
      } else check(date, false, 'Escolha o dia.');
      if (first) { first.focus(); return; }

      const pessoas = form.querySelector('#r-pessoas').value;
      const hora = form.querySelector('#r-hora').value;
      const d = new Date(date.value + 'T12:00');
      const dia = d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
      card.querySelector('.done__sum').textContent =
        `${nome.value.trim().split(' ')[0]}, mesa para ${pessoas} ${pessoas === '1' ? 'pessoa' : 'pessoas'}, ${dia}, às ${hora}.`;
      card.classList.add('is-done');
      card.querySelector('.done h3').focus();
    });
    card.querySelector('.done__again').addEventListener('click', () => {
      card.classList.remove('is-done'); form.reset(); form.querySelector('#r-nome').focus();
    });
  }

  /* mobile reserve bar: appears after the hero, hides over the reservation section */
  const bar = document.querySelector('.mbar');
  const hero = document.querySelector('.hero');
  const book = document.querySelector('#reservas');
  if (bar && hero && book && 'IntersectionObserver' in window) {
    let pastHero = false, atBook = false;
    const upd = () => bar.classList.toggle('is-on', pastHero && !atBook);
    new IntersectionObserver(([e]) => { pastHero = !e.isIntersecting; upd(); }).observe(hero);
    new IntersectionObserver(([e]) => { atBook = e.isIntersecting; upd(); }, { rootMargin: '0px 0px -20% 0px' }).observe(book);
  }
})();
