/* Dr. Ruchit Shah — interactions
   Works without GSAP/Lenis (CDN offline): reveals, counters, dial and accordions are vanilla.
   GSAP adds smooth scroll, the pinned "Your visit" rail and parallax. */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hasGsap = !!(window.gsap && window.ScrollTrigger);
  const root = document.documentElement;
  const BONES = 206;

  /* ---------- word splitting ---------- */
  function splitWords(el, cls) {
    let i = 0;
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.append(' '); return; }
            if (cls) { const s = document.createElement('span'); s.className = cls; s.textContent = part; frag.append(s); return; }
            const o = document.createElement('span'); o.className = 'w';
            const inner = document.createElement('span'); inner.className = 'wi';
            inner.style.setProperty('--i', i++); inner.textContent = part;
            o.append(inner); frag.append(o);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) walk(n);
      });
    };
    walk(el);
  }
  $$('[data-split]').forEach((el) => splitWords(el));
  $$('[data-words]').forEach((el) => splitWords(el, 'mw'));
  if (!reduced) root.classList.add('js-motion');

  /* ---------- reveals + counters ---------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
  }, { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });
  $$('[data-reveal], [data-split]').forEach((el) => io.observe(el));

  const countIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      countIO.unobserve(e.target);
      if (reduced) return;
      const end = +e.target.dataset.count, t0 = performance.now(), dur = 1800;
      const tick = (t) => {
        const p = Math.min(1, (t - t0) / dur);
        e.target.textContent = Math.round(end * (1 - Math.pow(1 - p, 4)));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }, { threshold: 0.6 });
  $$('[data-count]').forEach((el) => countIO.observe(el));

  /* ---------- manifesto ---------- */
  const manifesto = $('.manifesto'), mWords = $$('.mw', manifesto);
  function lightWords() {
    const r = manifesto.getBoundingClientRect(), vh = innerHeight;
    const p = Math.min(1, Math.max(0, (vh * 0.86 - r.top) / (r.height + vh * 0.42)));
    const n = Math.round(p * mWords.length);
    mWords.forEach((w, i) => w.classList.toggle('is-lit', i < n));
  }
  if (reduced) mWords.forEach((w) => w.classList.add('is-lit'));

  /* ---------- smooth scroll ---------- */
  let lenis = null;
  if (window.Lenis && !reduced) {
    lenis = new Lenis({ duration: 1.15, smoothWheel: true });
    if (hasGsap) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
    lenis.stop();
  }
  function goTo(target) {
    if (lenis) lenis.scrollTo(target, { duration: 1.5 });
    else target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
  }
  $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const target = $(a.getAttribute('href'));
    if (!target) return;
    e.preventDefault(); closeMenu(); goTo(target);
  }));

  /* ---------- nav + progress ---------- */
  const nav = $('.nav'), bar = $('.progress span');
  const sections = $$('main section[id]'), navLinks = $$('.nav__links a');
  let lastY = 0, ticking = false;
  function onScroll() {
    const y = scrollY, max = root.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    nav.classList.toggle('is-hidden', y > lastY && y > 500 && !document.body.classList.contains('menu-open'));
    lastY = y;
    if (!reduced) lightWords();
    let current = '';
    sections.forEach((s) => { if (s.getBoundingClientRect().top < innerHeight * 0.45) current = '#' + s.id; });
    navLinks.forEach((l) => l.classList.toggle('is-current', l.getAttribute('href') === current));
    ticking = false;
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* ---------- mobile menu ---------- */
  const burger = $('.nav__burger'), menu = $('.menu');
  function closeMenu() {
    document.body.classList.remove('menu-open');
    burger.setAttribute('aria-expanded', 'false'); burger.setAttribute('aria-label', 'Open menu');
    menu.setAttribute('aria-hidden', 'true');
    if (lenis && !document.body.classList.contains('is-loading')) lenis.start();
  }
  burger.addEventListener('click', () => {
    if (document.body.classList.contains('menu-open')) return closeMenu();
    document.body.classList.add('menu-open');
    burger.setAttribute('aria-expanded', 'true'); burger.setAttribute('aria-label', 'Close menu');
    menu.setAttribute('aria-hidden', 'false');
    if (lenis) lenis.stop();
  });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });

  /* ---------- preloader: count the 206 bones ---------- */
  const loader = $('.loader'), countEl = $('.loader__count'), loadBar = $('.loader__bar span');
  const heroLines = $$('.hero .line__in'), heroFades = $$('[data-hero-fade]'), heroTag = $('.hero__tag');
  if (hasGsap && !reduced) {
    gsap.set(heroLines, { yPercent: 118 });
    gsap.set([heroTag, ...heroFades], { autoAlpha: 0, y: 26 });
  }
  function enter() {
    loader.classList.add('is-done');
    document.body.classList.remove('is-loading');
    if (lenis) lenis.start();
    setTimeout(() => loader.remove(), 1300);
    if (hasGsap && !reduced) {
      gsap.timeline({ delay: 0.35, defaults: { ease: 'expo.out' } })
        .to(heroTag, { autoAlpha: 1, y: 0, duration: 1 })
        .to(heroLines, { yPercent: 0, duration: 1.5, stagger: 0.11 }, 0.05)
        .to(heroFades, { autoAlpha: 1, y: 0, duration: 1.3, stagger: 0.1 }, 0.55);
    }
    setTimeout(startRotator, 2600);
  }
  if (reduced) { countEl.textContent = BONES; enter(); }
  else {
    const t0 = performance.now(), dur = 1700;
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      countEl.textContent = Math.round(BONES * e);
      loadBar.style.transform = `scaleX(${e})`;
      if (p < 1) requestAnimationFrame(tick); else setTimeout(enter, 260);
    };
    requestAnimationFrame(tick);
    setTimeout(() => { if (document.body.classList.contains('is-loading')) enter(); }, 4500);
  }

  function startRotator() {
    const words = $$('.rot em');
    if (reduced || words.length < 2) return;
    let i = 0;
    setInterval(() => {
      const cur = words[i]; i = (i + 1) % words.length; const next = words[i];
      cur.classList.remove('is-active'); cur.classList.add('is-out');
      next.style.transition = 'none'; next.classList.remove('is-out');
      void next.offsetWidth; next.style.transition = '';
      next.classList.add('is-active');
    }, 2400);
  }

  /* ---------- hero: blueprint spotlight ---------- */
  const hero = $('.hero');
  let pointerIn = false, pointerX = 0.5;
  if (fine && !reduced) {
    hero.addEventListener('mousemove', (e) => {
      const r = hero.getBoundingClientRect();
      hero.style.setProperty('--mx', `${e.clientX - r.left}px`);
      hero.style.setProperty('--my', `${e.clientY - r.top}px`);
      pointerIn = true; pointerX = (e.clientX - r.left) / r.width;
    });
    hero.addEventListener('mouseleave', () => { pointerIn = false; });
  }

  /* ---------- hero: goniometer dial with 206 ticks ---------- */
  (function dial() {
    const ticksG = $('.dial__ticks'); if (!ticksG) return;
    const NS = 'http://www.w3.org/2000/svg', C = 200;
    const pt = (deg, r) => { const a = deg * Math.PI / 180; return [C + r * Math.cos(a), C + r * Math.sin(a)]; };
    const ticks = [];
    for (let i = 0; i < BONES; i++) {
      const deg = 90 - (i * 360) / BONES; // start at 6 o'clock, run anticlockwise
      const long = i % 10 === 0;
      const [x1, y1] = pt(deg, long ? 176 : 182), [x2, y2] = pt(deg, 194);
      const l = document.createElementNS(NS, 'line');
      l.setAttribute('x1', x1.toFixed(1)); l.setAttribute('y1', y1.toFixed(1));
      l.setAttribute('x2', x2.toFixed(1)); l.setAttribute('y2', y2.toFixed(1));
      ticksG.append(l); ticks.push(l);
    }
    const mover = $('.dial__mover'), arc = $('.dial__arc'), degEl = $('.dial__deg');
    let theta = 0, lit = -1, visible = true;
    function render() {
      mover.setAttribute('transform', `rotate(${-theta} ${C} ${C})`);
      const [sx, sy] = pt(90, 150), [ex, ey] = pt(90 - theta, 150);
      arc.setAttribute('d', `M${sx} ${sy}A150 150 0 ${theta > 180 ? 1 : 0} 0 ${ex.toFixed(1)} ${ey.toFixed(1)}`);
      degEl.textContent = Math.round(theta);
      const n = Math.round((theta / 360) * BONES);
      if (n !== lit) { ticks.forEach((t, i) => t.classList.toggle('is-lit', i <= n)); lit = n; }
    }
    if (reduced) { theta = 135; render(); return; }
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(ticksG.ownerSVGElement);
    (function loop(t) {
      if (visible) {
        // idle: breathe between ~25° and ~140° like a knee bending; pointer: follow the cursor
        const target = pointerIn ? 10 + pointerX * 150 : 82 + 58 * Math.sin(t / 1500);
        theta += (target - theta) * 0.06;
        render();
      }
      requestAnimationFrame(loop);
    })(0);
  })();

  /* ---------- GSAP: pinned journey + parallax ---------- */
  if (hasGsap && !reduced) {
    gsap.registerPlugin(ScrollTrigger);
    const track = $('.journey__track');
    const steps = $$('.step');
    const dist = () => Math.max(0, track.scrollWidth - innerWidth);

    function updateActiveStep(progress) {
      if (!steps.length) return;
      const idx = Math.min(steps.length - 1, Math.floor(progress * steps.length));
      steps.forEach((s, i) => s.classList.toggle('is-active', i === idx));
    }

    gsap.timeline({
      scrollTrigger: {
        trigger: '.journey',
        pin: '.journey__pin',
        start: 'top top',
        end: () => '+=' + dist(),
        scrub: 0.8,
        invalidateOnRefresh: true,
        onUpdate: (self) => updateActiveStep(self.progress)
      }
    })
      .to(track, { x: () => -dist(), ease: 'none' }, 0)
      .to('.journey__rule span', { scaleX: 1, ease: 'none' }, 0);

    // Tap/touch on step cards on mobile to highlight
    steps.forEach((s) => {
      s.addEventListener('click', () => {
        steps.forEach((other) => other.classList.remove('is-active'));
        s.classList.add('is-active');
      });
    });

    gsap.to('.hero__visual', { yPercent: -8, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.from('.footer__name', { yPercent: 45, ease: 'none', scrollTrigger: { trigger: '.footer', start: 'top bottom', end: 'bottom bottom', scrub: true } });
    addEventListener('load', () => ScrollTrigger.refresh());
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
  }
  const refreshSoon = () => { if (hasGsap) setTimeout(() => ScrollTrigger.refresh(), 750); };

  /* ---------- body map + accordion ---------- */
  const items = $$('.svc__item'), spots = $$('.spot');
  function openRegion(region) {
    items.forEach((it) => {
      const on = it.dataset.region === region;
      it.classList.toggle('is-open', on);
      $('.svc__head', it).setAttribute('aria-expanded', on);
    });
    spots.forEach((s) => s.classList.toggle('is-active', s.dataset.region === region));
    refreshSoon();
  }
  items.forEach((it) => {
    $('.svc__head', it).addEventListener('click', () => openRegion(it.classList.contains('is-open') ? null : it.dataset.region));
    it.addEventListener('mouseenter', () => spots.forEach((s) => s.classList.toggle('is-active', s.dataset.region === it.dataset.region)));
  });
  spots.forEach((s) => s.addEventListener('click', () => {
    openRegion(s.dataset.region);
    if (innerWidth <= 900) { const it = items.find((i) => i.dataset.region === s.dataset.region); setTimeout(() => goTo(it), 100); }
  }));
  const startOpen = items.find((i) => i.classList.contains('is-open'));
  if (startOpen) spots.forEach((s) => s.classList.toggle('is-active', s.dataset.region === startOpen.dataset.region));

  /* ---------- FAQ ---------- */
  const qas = $$('.qa__item');
  qas.forEach((q) => $('.qa__q', q).addEventListener('click', () => {
    const open = q.classList.contains('is-open');
    qas.forEach((o) => { o.classList.remove('is-open'); $('.qa__q', o).setAttribute('aria-expanded', 'false'); });
    if (!open) { q.classList.add('is-open'); $('.qa__q', q).setAttribute('aria-expanded', 'true'); }
    refreshSoon();
  }));

  /* ---------- clinic hours: today + open now (India time) ---------- */
  (function hours() {
    const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date());
    const get = (t) => parts.find((p) => p.type === t).value;
    const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
    const mins = (+get('hour') % 24) * 60 + +get('minute');
    $$('.hours tr').forEach((tr) => tr.classList.toggle('is-today', tr.dataset.days.split(',').includes(String(day))));
    const [open, close] = day === 0 ? [600, 840] : [1140, 1380];
    const status = $('.status'), text = $('.status__text');
    if (mins >= open && mins < close) { status.classList.add('is-open'); text.textContent = 'Open now'; }
    else if (mins < open) text.textContent = day === 0 ? 'Opens 10:00 AM' : 'Opens 7:00 PM';
    else text.textContent = day === 6 ? 'Opens Sun 10:00 AM' : 'Opens tomorrow 7:00 PM';
  })();

  /* ---------- contact settings from <body data-phone data-whatsapp> ---------- */
  const phone = (document.body.dataset.phone || '').trim();
  const whatsapp = (document.body.dataset.whatsapp || '').replace(/\D/g, '');
  if (phone) $$('[data-phone-link]').forEach((a) => { a.href = 'tel:' + phone.replace(/[^\d+]/g, ''); a.hidden = false; });
  const form = $('.form');
  if (form && whatsapp) {
    form.hidden = false;
    const ta = $('textarea', form), name = form.elements.name;
    ta.addEventListener('input', () => { ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 'px'; });
    name.addEventListener('input', () => name.parentElement.classList.remove('is-bad'));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!name.value.trim()) { name.parentElement.classList.add('is-bad'); name.focus(); return; }
      const lines = [`Hello Dr. Shah, I would like to book an appointment.`, `Name: ${name.value.trim()}`, `Problem area: ${form.elements.area.value}`];
      if (ta.value.trim()) lines.push(`Note: ${ta.value.trim()}`);
      window.open(`https://wa.me/${whatsapp}?text=${encodeURIComponent(lines.join('\n'))}`, '_blank', 'noopener');
    });
  }

  /* ---------- cursor + magnetic buttons ---------- */
  if (fine && !reduced) {
    const ring = $('.cursor'), dot = $('.cursor-dot');
    let mx = 0, my = 0, rx = 0, ry = 0;
    addEventListener('mousemove', (e) => {
      mx = e.clientX; my = e.clientY;
      dot.style.transform = `translate(${mx}px, ${my}px)`;
      ring.classList.add('is-on'); dot.classList.add('is-on');
    });
    document.addEventListener('mouseleave', () => { ring.classList.remove('is-on'); dot.classList.remove('is-on'); });
    (function follow() {
      rx += (mx - rx) * 0.16; ry += (my - ry) * 0.16;
      ring.style.transform = `translate(${rx}px, ${ry}px)`;
      requestAnimationFrame(follow);
    })();
    $$('a, button, .chips label').forEach((el) => {
      el.addEventListener('mouseenter', () => ring.classList.add('is-link'));
      el.addEventListener('mouseleave', () => ring.classList.remove('is-link'));
    });
    $$('[data-magnetic]').forEach((el) => {
      el.addEventListener('mousemove', (e) => {
        const r = el.getBoundingClientRect();
        el.style.transition = 'transform .15s linear, color .45s, border-color .45s';
        el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.28}px, ${(e.clientY - r.top - r.height / 2) * 0.4}px)`;
      });
      el.addEventListener('mouseleave', () => {
        el.style.transition = 'transform .9s cubic-bezier(.19,1,.22,1), color .45s, border-color .45s';
        el.style.transform = '';
      });
    });
  }
})();
