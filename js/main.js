/* Dr. Ruchit Shah — interactions
   Works without GSAP/Lenis (CDN offline): reveals, counters, joint console and accordions are vanilla.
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
  }, { threshold: 0.04, rootMargin: '0px' });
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
    if (!manifesto) return;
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
    if (!loader) return;
    loader.classList.add('is-done');
    document.body.classList.remove('is-loading');
    if (lenis) lenis.start();
    setTimeout(() => loader.remove(), 1200);
    if (hasGsap && !reduced) {
      gsap.timeline({ delay: 0.3, defaults: { ease: 'expo.out' } })
        .to(heroTag, { autoAlpha: 1, y: 0, duration: 1 })
        .to(heroLines, { yPercent: 0, duration: 1.4, stagger: 0.1 }, 0.05)
        .to(heroFades, { autoAlpha: 1, y: 0, duration: 1.2, stagger: 0.1 }, 0.5);
    }
    setTimeout(startRotator, 2400);
  }
  if (reduced) { if (countEl) countEl.textContent = BONES; enter(); }
  else {
    const t0 = performance.now(), dur = 1450;
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      if (countEl) countEl.textContent = Math.round(BONES * e);
      if (loadBar) loadBar.style.transform = `scaleX(${e})`;
      if (p < 1) requestAnimationFrame(tick); else setTimeout(enter, 220);
    };
    requestAnimationFrame(tick);
    setTimeout(() => { if (document.body.classList.contains('is-loading')) enter(); }, 3800);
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

  /* ---------- hero: blueprint spotlight & interactive anatomical console ---------- */
  const hero = $('.hero');
  const orthoConsole = $('.ortho-console');
  let pointerIn = false, pointerX = 0.5;
  if (fine && !reduced && hero) {
    hero.addEventListener('mousemove', (e) => {
      const r = hero.getBoundingClientRect();
      hero.style.setProperty('--mx', `${e.clientX - r.left}px`);
      hero.style.setProperty('--my', `${e.clientY - r.top}px`);
      pointerIn = true; pointerX = (e.clientX - r.left) / r.width;
    });
    hero.addEventListener('mouseleave', () => { pointerIn = false; });
  }

  // Subtle 3D tilt on hero console
  if (fine && !reduced && orthoConsole) {
    orthoConsole.addEventListener('mousemove', (e) => {
      const r = orthoConsole.getBoundingClientRect();
      const rx = ((e.clientY - r.top) / r.height - 0.5) * -6;
      const ry = ((e.clientX - r.left) / r.width - 0.5) * 6;
      orthoConsole.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
    });
    orthoConsole.addEventListener('mouseleave', () => {
      orthoConsole.style.transform = '';
    });
  }

  (function orthoBlueprint() {
    if (!orthoConsole) return;
    const tabs = $$('.ortho-tab');
    const views = $$('.ortho-svg');
    const degEl = $('.ortho-deg');
    const hudLabel = $('[data-hud-label]');
    const hudUnit = $('[data-hud-unit]');
    const tele1 = $('[data-tele-1]');
    const tele2 = $('[data-tele-2]');
    const tele3 = $('[data-tele-3]');
    const kneePivot = $('#kneePivot');
    const hipPivot = $('#hipPivot');
    const implantToggle = $('#implantToggle');

    const jointMeta = {
      knee: {
        label: 'FLEXION ANGLE',
        unit: '°',
        t1: '180.0° NEUTRAL',
        t2: '±0.5 MM',
        t3: 'ROBOTIC TKR'
      },
      spine: {
        label: 'LUMBAR LORDOSIS',
        unit: '°',
        t1: 'L1–S1 ALIGNED',
        t2: '11.4 MM DISC',
        t3: 'SPINE CARE'
      },
      hip: {
        label: 'HIP ABDUCTION',
        unit: '°',
        t1: '40° CUP ANGLE',
        t2: '+0.3 MM OFFSET',
        t3: 'TOTAL HIP'
      }
    };

    let activeJoint = 'knee';
    let angle = 18;
    let visible = true;

    function setJoint(name) {
      if (!jointMeta[name]) return;
      activeJoint = name;
      tabs.forEach((t) => {
        const on = t.dataset.joint === name;
        t.classList.toggle('is-active', on);
        t.setAttribute('aria-selected', on);
      });
      views.forEach((v) => v.classList.toggle('is-active', v.dataset.jointView === name));
      const m = jointMeta[name];
      if (hudLabel) hudLabel.textContent = m.label;
      if (hudUnit) hudUnit.textContent = m.unit;
      if (tele1) tele1.textContent = m.t1;
      if (tele2) tele2.textContent = m.t2;
      if (tele3) tele3.textContent = m.t3;
    }

    tabs.forEach((t) => t.addEventListener('click', () => setJoint(t.dataset.joint)));

    if (implantToggle) {
      implantToggle.addEventListener('click', () => {
        const isOn = implantToggle.classList.toggle('is-on');
        implantToggle.setAttribute('aria-pressed', isOn);
        orthoConsole.classList.toggle('hide-implant', !isOn);
      });
    }

    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(orthoConsole);

    function animateJoint(t) {
      if (visible) {
        if (activeJoint === 'knee') {
          const target = pointerIn ? 4 + pointerX * 52 : 20 + 16 * Math.sin(t / 1300);
          angle += (target - angle) * 0.06;
          if (kneePivot) kneePivot.setAttribute('transform', `rotate(${-angle.toFixed(2)} 210 205)`);
          if (degEl) degEl.textContent = Math.round(angle * 2.1); // maps to natural clinical knee flexion (~8° to 118°)
        } else if (activeJoint === 'hip') {
          const target = pointerIn ? -6 + pointerX * 28 : 8 + 11 * Math.sin(t / 1500);
          angle += (target - angle) * 0.06;
          if (hipPivot) hipPivot.setAttribute('transform', `rotate(${-angle.toFixed(2)} 182 176)`);
          if (degEl) degEl.textContent = Math.round(36 + angle * 0.5);
        } else if (activeJoint === 'spine') {
          const target = 41 + 3 * Math.sin(t / 1600);
          angle += (target - angle) * 0.06;
          if (degEl) degEl.textContent = Math.round(angle);
        }
      }
      if (!reduced) requestAnimationFrame(animateJoint);
    }

    if (reduced) {
      if (degEl) degEl.textContent = '24';
    } else {
      requestAnimationFrame(animateJoint);
    }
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

    steps.forEach((s) => {
      s.addEventListener('click', () => {
        steps.forEach((other) => other.classList.remove('is-active'));
        s.classList.add('is-active');
      });
    });

    gsap.to('.hero__visual', { yPercent: -6, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.from('.footer__name', { yPercent: 18, ease: 'none', scrollTrigger: { trigger: '.footer', start: 'top bottom', end: 'bottom 95%', scrub: true } });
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

  /* ---------- associated hospitals 6-card 3D flip loop ---------- */
  (function hospitalsLoop() {
    const grid = $('#hospitalsGrid');
    if (!grid) return;
    const btn = $('#hospFlipBtn');
    const label = $('#hospSetLabel');
    const cards = $$('.hosp-flip', grid);
    let flipped = false;
    let inView = false;
    let paused = false;
    let timer = null;

    function renderFlip(next) {
      flipped = next;
      cards.forEach((c) => c.classList.remove('is-manual-flipped'));
      grid.classList.toggle('is-flipped', flipped);
      if (btn) btn.setAttribute('aria-pressed', String(flipped));
      if (label) label.textContent = flipped ? '07–12 / 12 Hospitals' : '01–06 / 12 Hospitals';
    }

    function scheduleNext() {
      clearTimeout(timer);
      if (reduced || !inView || paused) return;
      timer = setTimeout(() => {
        renderFlip(!flipped);
        scheduleNext();
      }, 3600);
    }

    new IntersectionObserver(([e]) => {
      inView = e.isIntersecting;
      if (inView) scheduleNext();
      else clearTimeout(timer);
    }, { threshold: 0.2 }).observe(grid);

    grid.addEventListener('mouseenter', () => { paused = true; clearTimeout(timer); });
    grid.addEventListener('mouseleave', () => { paused = false; scheduleNext(); });

    if (btn) {
      btn.addEventListener('click', () => {
        renderFlip(!flipped);
        scheduleNext();
      });
    }

    cards.forEach((c) => {
      c.addEventListener('click', () => {
        c.classList.toggle('is-manual-flipped');
      });
    });
  })();

  /* ---------- verified patient reviews carousel ---------- */
  (function voices() {
    const slides = $$('.voice');
    if (!slides.length) return;
    const countEl = $('.voices__count b');
    const bar = $('.voices__bar span');
    let idx = 0, timer = null;

    function show(n) {
      idx = (n + slides.length) % slides.length;
      slides.forEach((s, i) => s.classList.toggle('is-active', i === idx));
      if (countEl) countEl.textContent = String(idx + 1).padStart(2, '0');
      if (bar) {
        bar.classList.remove('is-running');
        void bar.offsetWidth;
        if (!reduced) bar.classList.add('is-running');
      }
      clearTimeout(timer);
      if (!reduced) timer = setTimeout(() => show(idx + 1), 7000);
    }

    $$('[data-voice]').forEach((btn) => {
      btn.addEventListener('click', () => show(btn.dataset.voice === 'next' ? idx + 1 : idx - 1));
    });
    show(0);
  })();

  /* ---------- FAQ ---------- */
  const qas = $$('.qa__item');
  qas.forEach((q) => $('.qa__q', q).addEventListener('click', () => {
    const open = q.classList.contains('is-open');
    qas.forEach((o) => { o.classList.remove('is-open'); $('.qa__q', o).setAttribute('aria-expanded', 'false'); });
    if (!open) { q.classList.add('is-open'); $('.qa__q', q).setAttribute('aria-expanded', 'true'); }
    refreshSoon();
  }));

  /* ---------- clinic hours: today + open now (Opera House & Kandivali, India time) ---------- */
  (function hours() {
    const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date());
    const get = (t) => parts.find((p) => p.type === t).value;
    const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
    const mins = (+get('hour') % 24) * 60 + +get('minute');
    $$('.hours tr').forEach((tr) => tr.classList.toggle('is-today', tr.dataset.days.split(',').includes(String(day))));

    const isKandivaliDay = [2, 4, 6].includes(day); // Tue, Thu, Sat 12:00-14:00
    const isOperaDay = day >= 1 && day <= 6;       // Mon-Sat 18:00-20:00
    const status = $('.status'), text = $('.status__text');
    if (!status || !text) return;

    if (isKandivaliDay && mins >= 720 && mins < 840) {
      status.classList.add('is-open');
      text.textContent = 'Open now · Kandivali';
    } else if (isOperaDay && mins >= 1080 && mins < 1200) {
      status.classList.add('is-open');
      text.textContent = 'Open now · Opera House';
    } else if (isKandivaliDay && mins < 720) {
      text.textContent = 'Opens 12:00 PM · Kandivali';
    } else if (isOperaDay && mins < 1080) {
      text.textContent = 'Opens 6:00 PM · Opera House';
    } else if (day === 6) {
      text.textContent = 'Opens Mon 6:00 PM · Opera House';
    } else {
      text.textContent = day === 0 ? 'Opens Mon 6:00 PM · Opera House' : ([1, 3, 5].includes(day) ? 'Opens Tue/Thu/Sat 12 PM' : 'Opens tomorrow 6:00 PM');
    }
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
      const clinicChoice = form.elements.clinic ? form.elements.clinic.value : 'Opera House';
      const lines = [
        `Hello Dr. Ruchit Shah, I would like to book an appointment.`,
        `Name: ${name.value.trim()}`,
        `Preferred clinic: ${clinicChoice}`,
        `Problem area: ${form.elements.area.value}`
      ];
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
        el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .28}px, ${(e.clientY - r.top - r.height / 2) * .28}px)`;
      });
      el.addEventListener('mouseleave', () => { el.style.transform = ''; });
    });
  }
})();
