(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ── count-up readouts ── */
  const countUp = (root) => {
    $$('[data-count]', root).forEach((n) => {
      const to = +n.dataset.count;
      if (reduce) { n.textContent = to; return; }
      const t0 = performance.now(), dur = 1500;
      const step = (t) => {
        const p = Math.min(1, (t - t0) / dur);
        n.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(step);
      };
      n.textContent = 0;
      requestAnimationFrame(step);
    });
  };

  /* ── scroll reveals ── */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      if (e.target.hasAttribute('data-count-root')) countUp(e.target);
      io.unobserve(e.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  $$('.rv, .clip, .rainbow, [data-count-root]').forEach((el) => io.observe(el));

  /* ── progress, scene counter, parallax ── */
  const bar = $('.progress i');
  const ind = $('.scene-ind');
  const scenes = $$('[data-scene]');
  const para = $$('[data-parallax]');
  let ticking = false;
  const onScroll = () => {
    ticking = false;
    const de = document.documentElement;
    const max = de.scrollHeight - de.clientHeight;
    if (bar && max > 0) bar.style.setProperty('--p', Math.min(1, Math.max(0, de.scrollTop / max)).toFixed(4));

    if (ind && scenes.length) {
      let cur = null;
      scenes.forEach((s) => { if (s.getBoundingClientRect().top <= innerHeight * 0.5) cur = s; });
      if (cur) {
        $('.n', ind).textContent = cur.dataset.scene;
        $('.t', ind).textContent = cur.dataset.title || '';
      } else {
        $('.n', ind).textContent = '00';
        $('.t', ind).textContent = 'Title';
      }
    }

    if (!reduce) {
      para.forEach((el) => {
        const r = el.parentElement.getBoundingClientRect();
        if (r.bottom < -100 || r.top > innerHeight + 100) return;
        const off = (r.top + r.height / 2 - innerHeight / 2) * -0.06;
        el.style.transform = `translateY(${off.toFixed(1)}px) scale(1.1)`;
      });
    }
  };
  const queue = () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  onScroll();

  /* ── multiplayer-style cursor flag ── */
  if (fine && !reduce) {
    const g = document.createElement('div');
    g.className = 'ghost';
    g.setAttribute('aria-hidden', 'true');
    g.innerHTML = '<svg viewBox="0 0 26 26"><path d="M3 2 L22 11 L13 13.5 L10.5 23 Z" fill="#ff5a36" stroke="#15121b" stroke-width="2" stroke-linejoin="round"/></svg><span>you</span>';
    document.body.appendChild(g);
    const label = $('span', g);
    let tx = -100, ty = -100, x = tx, y = ty, shown = false;
    addEventListener('pointermove', (e) => {
      tx = e.clientX; ty = e.clientY;
      if (!shown) { shown = true; x = tx; y = ty; g.classList.add('on'); }
      const t = e.target.closest('[data-cursor]');
      const text = t ? t.dataset.cursor : 'you';
      if (label.textContent !== text) label.textContent = text;
      g.classList.toggle('big', !!t);
    }, { passive: true });
    document.addEventListener('pointerleave', () => { g.classList.remove('on'); shown = false; });
    (function loop() {
      x += (tx - x) * 0.16; y += (ty - y) * 0.16;
      g.style.transform = `translate(${x}px, ${y}px)`;
      requestAnimationFrame(loop);
    })();
  }

  /* ── Pip: eyes follow the pointer, click for a word ── */
  const pip = $('.pip');
  if (pip) {
    const pupils = $$('.pupil', pip);
    if (!reduce) {
      addEventListener('pointermove', (e) => {
        pupils.forEach((p) => {
          const r = p.parentNode.getBoundingClientRect();
          const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
          const d = Math.hypot(dx, dy) || 1, k = Math.min(7, d / 28) / d;
          p.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
        });
      }, { passive: true });
    }
    const bubble = $('.bubble');
    const lines = ['hi!', 'psst, scroll down', 'drag my friends around', 'read the letter', 'be yourself (contextually)', 'tiny wins!'];
    let i = 0, timer;
    const host = pip.closest('.sticker');
    host.addEventListener('click', () => {
      if (host.dataset.moved === '1') return;
      bubble.textContent = lines[i++ % lines.length];
      bubble.classList.add('show');
      clearTimeout(timer);
      timer = setTimeout(() => bubble.classList.remove('show'), 1800);
    });
  }

  /* ── draggable stickers ── */
  $$('.sticker').forEach((el) => {
    let sx, sy, ox = 0, oy = 0, moved = false;
    el.addEventListener('pointerdown', (e) => {
      el.setPointerCapture(e.pointerId);
      sx = e.clientX; sy = e.clientY; moved = false; el.dataset.moved = '0';
      el.classList.add('is-dragging');
    });
    el.addEventListener('pointermove', (e) => {
      if (!el.classList.contains('is-dragging')) return;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) + Math.abs(dy) > 4) { moved = true; el.dataset.moved = '1'; }
      el.style.setProperty('--dx', ox + dx + 'px');
      el.style.setProperty('--dy', oy + dy + 'px');
    });
    const end = (e) => {
      if (!el.classList.contains('is-dragging')) return;
      el.classList.remove('is-dragging');
      if (moved) { ox += e.clientX - sx; oy += e.clientY - sy; }
      setTimeout(() => { el.dataset.moved = '0'; }, 0);
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
  });

  /* ── lightbox ── */
  const zoomables = $$('.zoomable');
  if (zoomables.length) {
    const dlg = document.createElement('dialog');
    dlg.className = 'lb';
    dlg.innerHTML = '<div class="lb__bar"><p></p><button type="button">Close ✕</button></div><img class="lb__img" alt=""><div class="lb__scene"><div class="lb__win"><img alt=""></div><div class="lb__win lb__win--split"><img class="sp-head" alt=""><div class="sp-body"><img class="sp-left" alt=""><div class="sp-right"><img alt=""></div></div></div></div>';
    document.body.appendChild(dlg);
    const img = $('.lb__img', dlg), cap = $('p', dlg), scene = $('.lb__scene', dlg), win = $('.lb__win', dlg), winImg = $('img', win);
    const split = $('.lb__win--split', dlg), spRight = $('.sp-right', dlg);
    const open = (el) => {
      const full = el.dataset.full || el.getAttribute('src');
      cap.textContent = el.dataset.cap || el.alt || '';
      if (el.dataset.scene) {
        /* a tall screen shown inside its app window over a backdrop: only the window scrolls */
        dlg.classList.add('is-scene');
        scene.style.backgroundImage = `url(${el.dataset.scene})`;
        dlg.classList.toggle('is-split', !!el.dataset.right);
        if (el.dataset.right) {
          /* left navigation and header stay put; only the right-hand content scrolls */
          $('.sp-head', dlg).src = el.dataset.head;
          $('.sp-left', dlg).src = el.dataset.left;
          $('img', spRight).src = el.dataset.right;
          $('img', spRight).alt = el.alt || '';
          spRight.scrollTop = 0;
        } else {
          winImg.src = full;
          winImg.alt = el.alt || '';
          win.scrollTop = 0;
        }
      } else {
        dlg.classList.remove('is-scene');
        img.src = full;
        img.alt = el.alt || '';
      }
      dlg.showModal();
    };
    zoomables.forEach((el) => {
      el.tabIndex = 0;
      el.setAttribute('role', 'button');
      el.dataset.cursor = 'zoom';
      el.addEventListener('click', () => open(el));
      el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(el); } });
    });
    $('button', dlg).addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  }

  /* ── in-page section nav: highlight the section being read ── */
  const navLinks = $$('.c-nav a, .story-nav a');
  if (navLinks.length) {
    const map = navLinks.map((a) => ({ a, s: $(a.getAttribute('href')) })).filter((o) => o.s);
    const mark = () => {
      let cur = null;
      map.forEach((o) => { if (o.s.getBoundingClientRect().top <= 300) cur = o; });
      navLinks.forEach((a) => a.classList.toggle('is-on', !!cur && a === cur.a));
    };
    addEventListener('scroll', mark, { passive: true });
    mark();
  }

  /* ── dates ── */
  const now = new Date();
  $$('[data-year]').forEach((n) => { n.textContent = now.getFullYear(); });
  $$('#today').forEach((n) => { n.textContent = now.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }); });
})();

/* image carousel: a centred card, neighbours behind it. Plays on its own; pause button, arrows, dots, click a side card.
   Also pauses while hovered, focused or off-screen. */
(() => {
  const ICON = {
    prev: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13 8H3m4-4.5L3 8l4 4.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    next: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 3.5L13 8l-4 4.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    pause: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="4" y="3" width="2.8" height="10" rx="1" fill="currentColor"/><rect x="9.2" y="3" width="2.8" height="10" rx="1" fill="currentColor"/></svg>',
    play: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3v10l8-5z" fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>',
  };
  document.querySelectorAll('[data-carousel]').forEach((root) => {
    const slides = [...root.querySelectorAll('.s-car__slide')];
    const n = slides.length;
    const ctl = root.querySelector('.s-car__ctl');
    const dotsEl = root.querySelector('.s-car__dots');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const DELAY = +root.dataset.interval || 4800;
    let i = 0, timer = 0, hover = false, seen = false, userPaused = reduce;

    const cap = document.createElement('p');
    cap.className = 'mono s-car__cap';
    root.querySelector('.s-car__stage').after(cap);
    const prev = root.querySelector('[data-prev]'), next = root.querySelector('[data-next]');
    prev.innerHTML = ICON.prev; next.innerHTML = ICON.next;
    const play = ctl ? document.createElement('button') : null;
    if (play) { play.type = 'button'; play.className = 's-car__btn s-car__play'; ctl.append(play); }
    const syncPlay = () => {
      if (!play) return;
      play.innerHTML = userPaused ? ICON.play : ICON.pause;
      play.setAttribute('aria-label', userPaused ? 'Play the carousel' : 'Pause the carousel');
    };

    const dots = slides.map((_, k) => {
      const b = document.createElement('button');
      b.type = 'button'; b.setAttribute('aria-label', `Show image ${k + 1}`);
      b.addEventListener('click', () => go(k, true));
      if (dotsEl) dotsEl.append(b);
      return b;
    });
    const rel = (k) => { let o = (k - i) % n; if (o > n / 2) o -= n; if (o <= -n / 2) o += n; return o; };
    const go = (k, user) => {
      i = ((k % n) + n) % n;
      slides.forEach((s, k2) => {
        const o = rel(k2), was = +s.dataset.o;
        if (s.dataset.o !== undefined && Math.abs(o - was) > 2) {   /* a card wrapping round: hop, do not fly across */
          s.style.transition = 'none'; s.dataset.o = o; void s.offsetWidth; s.style.transition = '';
        } else s.dataset.o = o;
        s.setAttribute('aria-hidden', o === 0 ? 'false' : 'true');
        s.querySelectorAll('img').forEach((im) => { im.tabIndex = o === 0 ? 0 : -1; });
      });
      dots.forEach((d, k2) => d.classList.toggle('is-on', k2 === i));
      const fc = slides[i].querySelector('figcaption');
      cap.innerHTML = fc ? fc.innerHTML : '';
      if (user) restart();
    };
    const stop = () => { clearTimeout(timer); timer = 0; };
    const restart = () => { stop(); if (!userPaused && !hover && seen) timer = setTimeout(() => { go(i + 1); restart(); }, DELAY); };
    prev.addEventListener('click', () => go(i - 1, true));
    next.addEventListener('click', () => go(i + 1, true));
    if (play) play.addEventListener('click', () => { userPaused = !userPaused; syncPlay(); restart(); });
    /* a side card brings itself to the centre instead of opening the lightbox */
    root.addEventListener('click', (e) => {
      const s = e.target.closest('.s-car__slide');
      if (!s || s.dataset.o === '0') return;
      e.preventDefault(); e.stopPropagation();
      go(slides.indexOf(s), true);
    }, true);
    root.addEventListener('mouseenter', () => { hover = true; stop(); });
    root.addEventListener('mouseleave', () => { hover = false; restart(); });
    root.addEventListener('focusin', () => { hover = true; stop(); });
    root.addEventListener('focusout', () => { hover = false; restart(); });
    new IntersectionObserver((es) => { seen = es[0].isIntersecting; seen ? restart() : stop(); }, { threshold: 0.5 }).observe(root);
    syncPlay();
    go(0);
  });
})();

/* ── site navigation: mobile menu, a lifted bar once the page scrolls, and colour for tiles on touch screens ── */
(() => {
  const nav = document.querySelector('[data-nav]');
  if (nav) {
    const btn = nav.querySelector('.site-nav__toggle');
    const set = (open) => { nav.classList.toggle('is-open', open); btn.setAttribute('aria-expanded', open); btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu'); };
    btn.addEventListener('click', () => set(!nav.classList.contains('is-open')));
    nav.querySelectorAll('.site-nav__links a').forEach((a) => a.addEventListener('click', () => set(false)));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false); });
    document.addEventListener('click', (e) => { if (!nav.contains(e.target)) set(false); });
    const lift = () => nav.classList.toggle('is-stuck', scrollY > 12);
    addEventListener('scroll', lift, { passive: true }); lift();
  }
  /* no hover on touch: the tile nearest the middle of the screen turns to colour instead */
  if (!matchMedia('(hover: hover)').matches) {
    const tiles = [...document.querySelectorAll('.bt')];
    if (tiles.length) {
      const pick = () => {
        let best = null, bd = 1e9;
        tiles.forEach((t) => { const r = t.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; const d = Math.abs(r.top + r.height / 2 - innerHeight / 2); if (d < bd) { bd = d; best = t; } });
        tiles.forEach((t) => t.classList.toggle('is-live', t === best && bd < innerHeight * 0.38));
      };
      addEventListener('scroll', pick, { passive: true }); addEventListener('resize', pick); pick();
    }
  }
})();

/* gentle drift: shapes ease against the scroll */
(function () {
  var els = [].slice.call(document.querySelectorAll('[data-drift]'));
  if (!els.length || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
  var queued = false;
  function frame() {
    queued = false;
    var h = window.innerHeight;
    els.forEach(function (el) {
      var r = el.parentElement.getBoundingClientRect();
      var c = r.top + r.height / 2 - h / 2;
      el.style.translate = '0 ' + (c * parseFloat(el.getAttribute('data-drift'))).toFixed(1) + 'px';
    });
  }
  function queue() { if (!queued) { queued = true; requestAnimationFrame(frame); } }
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  frame();
})();

/* sketchbook cover: scroll, swipe, click or Enter pulls the intro into the binoculars; scrolling back up at the very top zooms out of them again */
(function () {
  var cover = document.querySelector('[data-cover]');
  if (!cover) return;
  var root = document.documentElement;
  var shown = root.classList.contains('sb-on');          /* the intro is up */
  var btn = cover.querySelector('[data-cover-open]');
  var busy = false, y0 = null, fromTop = false, pendingHash = '', readyAt = 0, lastWheel = 0, token = 0;
  var reduceNow = function () { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; };
  var top = function () { root.style.scrollBehavior = 'auto'; window.scrollTo(0, 0); root.style.scrollBehavior = ''; };
  var iris = cover.parentNode && cover.parentNode.classList && cover.parentNode.classList.contains('sb-iris') ? cover.parentNode : null;
  var clearAnims = function () {
    cancelAnimationFrame(rafId);
    cover.getAnimations().forEach(function (a) { a.cancel(); });
    cover.style.transform = ''; cover.style.filter = ''; cover.style.transformOrigin = '';
    if (iris) { iris.getAnimations().forEach(function (a) { a.cancel(); }); iris.classList.remove('is-iris'); iris.style.clipPath = ''; }
  };
  /* One camera move drives everything. The intro is what you see through BOTH lenses of the binoculars, like a real pair: one continuous scene, framed by two circles.
     Pulling back, the two circles first close in on the full-screen intro (an iris), then the whole picture and the page behind it pull back together until the circles sit on the lenses. Pushing in is the same move reversed.
     The circles never grow past the intro's own edges while it is shrinking, so no straight edge or corner is ever cut into view. The openings are a clip-path on the outer layer (in screen space); the camera is a transform on the intro. */
  var DUR = 2300, T1 = .3;
  function plan() {
    var L = document.querySelector('.bino__lens--l'), R = document.querySelector('.bino__lens--r'), page = document.querySelector('body > main');
    if (!L || !R || !page || !cover.animate || !iris) return null;
    var a = L.getBoundingClientRect(), b = R.getBoundingClientRect(), pr = page.getBoundingClientRect(), W = innerWidth, H = innerHeight;
    if (a.width < 4) return null;
    var r0 = (a.width + b.width) / 4, Lx = a.left + a.width / 2, Ly = a.top + a.height / 2, Rx = b.left + b.width / 2, Ry = b.top + b.height / 2;
    var Cx = (Lx + Rx) / 2, Cy = (Ly + Ry) / 2, span = Math.hypot(Rx - Lx, Ry - Ly) + 2 * r0;
    var K = Math.max(W / (1.4 * span), 2.2);                /* how big the intro is relative to the lenses when it fills the screen */
    var Ux = W * .43, Uy = H * .6;                          /* the part of the intro that lands in the middle of the lenses: waterhole on the left, skyline on the right */
    var uL = { x: Ux + K * (Lx - Cx), y: Uy + K * (Ly - Cy) }, uR = { x: Ux + K * (Rx - Cx), y: Uy + K * (Ry - Cy) };
    var ru = K * r0, Rf = ru, R1 = Infinity;
    [uL, uR].forEach(function (c) { R1 = Math.min(R1, c.x, c.y, W - c.x, H - c.y); });
    R1 = Math.max(ru * 1.05, R1 - 3);                       /* the biggest pair of circles that still sit inside the intro */
    var mx = (uL.x + uR.x) / 2;
    [[0, 0], [W, 0], [0, H], [W, H], [mx, 0], [mx, H]].forEach(function (q) { Rf = Math.max(Rf, Math.min(Math.hypot(q[0] - uL.x, q[1] - uL.y), Math.hypot(q[0] - uR.x, q[1] - uR.y))); });
    return { page: page, W: W, H: H, K: K, Cx: Cx, Cy: Cy, Ux: Ux, Uy: Uy, ru: ru, R1: R1, Rf: Rf * 1.03, uL: uL, uR: uR, ox: Cx - pr.left, oy: Cy - pr.top };
  }
  function sm(v) { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); }
  function ease(q) { return q < .5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2; }
  function circ(x, y, r) { return 'M' + (x - r).toFixed(1) + ' ' + y.toFixed(1) + 'a' + r.toFixed(1) + ' ' + r.toFixed(1) + ' 0 1 0 ' + (2 * r).toFixed(1) + ' 0a' + r.toFixed(1) + ' ' + r.toFixed(1) + ' 0 1 0 ' + (-2 * r).toFixed(1) + ' 0Z'; }
  /* tt runs 0 (intro fills the screen) to 1 (intro in the two lenses): first the iris closes, then the camera pulls back */
  /* one loop sets the iris mask, the intro's camera and the page's camera in the same frame, so the circle edge and the scene can never drift apart */
  var rafId = 0;
  function frameAt(P, tt) {
    var pp = ease(Math.max(0, (tt - T1) / (1 - T1))), g = sm((pp - .3) / .65), sc = Math.pow(P.K, -pp), ps = Math.pow(P.K, 1 - pp);
    var Ru = tt < T1 ? P.Rf + (P.R1 - P.Rf) * sm(tt / T1) : P.R1 * Math.pow(P.ru / P.R1, pp);
    var ox = (P.Cx - P.Ux) * pp, oy = (P.Cy - P.Uy) * pp;
    var lx = P.Ux + sc * (P.uL.x - P.Ux) + ox, ly = P.Uy + sc * (P.uL.y - P.Uy) + oy, rx = P.Ux + sc * (P.uR.x - P.Ux) + ox, ry = P.Uy + sc * (P.uR.y - P.Uy) + oy, rr = sc * Ru;
    iris.style.clipPath = 'path("' + circ(lx, ly, rr) + circ(rx, ry, rr) + '")';
    cover.style.transform = 'translate3d(' + ox.toFixed(2) + 'px, ' + oy.toFixed(2) + 'px, 0) scale(' + sc.toFixed(5) + ')';
    cover.style.filter = 'grayscale(' + g.toFixed(3) + ')';
    P.page.style.transform = 'translate3d(' + ((P.Ux - P.Cx) * (1 - pp)).toFixed(2) + 'px, ' + ((P.Uy - P.Cy) * (1 - pp)).toFixed(2) + 'px, 0) scale(' + ps.toFixed(5) + ')';
  }
  function flight(P, reverse) {
    cover.style.transformOrigin = P.Ux.toFixed(1) + 'px ' + P.Uy.toFixed(1) + 'px';
    iris.classList.add('is-iris');
    P.page.style.transformOrigin = P.ox.toFixed(1) + 'px ' + P.oy.toFixed(1) + 'px';
    P.page.style.willChange = 'transform';
    cancelAnimationFrame(rafId);
    return new Promise(function (resolve) {
      var t0 = 0;
      frameAt(P, reverse ? 1 : 0);
      var step = function (now) {
        if (!t0) t0 = now;
        var q = Math.min(1, (now - t0) / DUR), tt = reverse ? 1 - q : q;
        frameAt(P, tt);
        if (q < 1) rafId = requestAnimationFrame(step);
        else { P.page.style.willChange = ''; resolve(); }
      };
      rafId = requestAnimationFrame(step);
    });
  }
  var clearPage = function () { var p = document.querySelector('body > main'); if (p) { p.getAnimations().forEach(function (a) { a.cancel(); }); p.style.transformOrigin = ''; p.style.transform = ''; p.style.willChange = ''; } };
  function open() {
    if (!shown || busy) return;
    shown = false; busy = true;
    var my = ++token;
    try { cover.dispatchEvent(new CustomEvent('sb:open')); } catch (e) {}
    cover.classList.add('is-running', 'is-leaving');
    document.body.classList.add('sb-reveal');
    setTimeout(function () { document.body.classList.remove('sb-reveal'); }, 2700);
    cover.setAttribute('aria-hidden', 'true');
    root.classList.remove('sb-on');
    /* park the page at the top of the bio while the cover clears, so leftover wheel or swipe momentum can't carry it down to the case studies */
    top();
    root.classList.add('sb-lock');
    var lastW = performance.now(), swallow = function (e) { lastW = performance.now(); e.preventDefault(); };
    addEventListener('wheel', swallow, { passive: false });
    var release = function () {
      if (performance.now() - lastW < 250) { setTimeout(release, 100); return; }   /* the flick is still going: keep holding */
      top(); root.classList.remove('sb-lock'); removeEventListener('wheel', swallow);
      if (pendingHash) { var tg = document.querySelector(pendingHash); if (tg) tg.scrollIntoView(); pendingHash = ''; }
    };
    setTimeout(release, 2700);
    var finish = function () {
      if (my !== token || shown) return;
      clearAnims(); clearPage(); cover.classList.remove('is-leaving', 'is-running'); busy = false; readyAt = performance.now() + 150;
    };
    setTimeout(finish, 3200);
    /* pull back: the intro becomes the view through the left lens, and the page around it settles to normal */
    var P = reduceNow() ? null : plan();
    if (cover.animate) {
      var fade = function () { cover.animate([{ opacity: 1 }, { opacity: 0 }], { duration: reduceNow() ? 700 : 220, easing: 'ease-out', fill: 'forwards' }).finished.then(finish, finish); };
      if (P) flight(P, false).then(fade, fade); else fade();
    } else finish();
    var h1 = document.querySelector('.wh-hero h1'); if (h1) { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true }); }
  }
  /* scrolling up from the very top: the lens opens back out into the intro */
  function reenter() {
    if (shown || busy || performance.now() < readyAt || window.scrollY > 2) return;
    shown = true; busy = true;
    var my = ++token;
    clearAnims(); clearPage();
    cover.classList.remove('is-running', 'is-leaving');
    document.body.classList.remove('sb-reveal');
    root.classList.add('sb-on');
    cover.setAttribute('aria-hidden', 'false');
    try { cover.dispatchEvent(new CustomEvent('sb:show')); } catch (e) {}
    var end = function () {
      if (my !== token) return;
      clearAnims(); clearPage(); busy = false;
      if (btn) btn.focus({ preventScroll: true }); else { cover.setAttribute('tabindex', '-1'); cover.focus({ preventScroll: true }); }
    };
    setTimeout(end, 2500);
    var P = reduceNow() ? null : plan();
    if (cover.animate && P) { cover.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: 'ease-out' }); flight(P, true).then(end, end); }
    else if (cover.animate) cover.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, easing: 'ease-out' }).finished.then(end, end);
    else end();
  }
  var pull = 0, pullAt = 0;
  addEventListener('wheel', function (e) {
    var now = performance.now(), fresh = now - lastWheel > 180;     /* a fresh gesture, not momentum still rolling in from further down */
    lastWheel = now;
    if (shown) { if (Math.abs(e.deltaY) > 4) open(); return; }
    if (e.deltaY >= 0 || window.scrollY > 2) { if (e.deltaY > 0 || now - pullAt > 500) pull = 0; return; }
    /* at the very top and still scrolling up: either a fresh nudge, or enough upward travel to say "take me back" */
    if (now - pullAt > 500) pull = 0;
    pullAt = now; pull += -e.deltaY;
    if ((fresh && -e.deltaY > 4) || pull >= 130) { pull = 0; reenter(); }
  }, { passive: true });
  addEventListener('keydown', function (e) {
    if (e.target && e.target.closest && e.target.closest('input, textarea, select, [contenteditable], [data-cover-sound]')) return;
    if (shown) { if (['Enter', ' ', 'ArrowDown', 'PageDown', 'Escape'].indexOf(e.key) > -1) { e.preventDefault(); open(); } }
    else if ((e.key === 'ArrowUp' || e.key === 'PageUp') && window.scrollY <= 2) reenter();
  });
  addEventListener('touchstart', function (e) { y0 = e.touches[0].clientY; fromTop = window.scrollY <= 2; }, { passive: true });
  addEventListener('touchmove', function (e) {
    if (y0 === null) return;
    var d = e.touches[0].clientY - y0;
    if (shown) { if (Math.abs(d) > 14) open(); }
    else if (fromTop && d > 56) { y0 = null; reenter(); }
  }, { passive: true });
  cover.addEventListener('click', function (e) { if (e.target.closest('[data-cover-sound]')) return; open(); });
  /* the nav sits above the intro: a link to this page's own sections turns the page first, then goes there */
  document.querySelectorAll('.site-nav a[href]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (!shown || !a.hash || a.pathname !== location.pathname) return;
      e.preventDefault(); e.stopPropagation(); pendingHash = a.hash; open();
    });
  });
  if (shown) { if (btn) btn.focus({ preventScroll: true }); else { cover.setAttribute('tabindex', '-1'); cover.focus({ preventScroll: true }); } }
})();

/* video filmstrips: arrows, wheel, drag and keys, and the current frame always kept in view */
(function () {
  var L = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3L5 8l5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var R = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3l5 5-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  document.querySelectorAll('.proto__dots').forEach(function (strip) {
    var film = document.createElement('div');
    film.className = 'proto__film';
    strip.parentNode.insertBefore(film, strip);
    function btn(cls, label, svg, dir) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'proto__film-btn ' + cls; b.setAttribute('aria-label', label); b.innerHTML = svg;
      b.addEventListener('click', function (e) { e.stopPropagation(); strip.scrollBy({ left: dir * strip.clientWidth * 0.8, behavior: 'smooth' }); });
      return b;
    }
    film.appendChild(btn('proto__film-btn--prev', 'Scroll frames back', L, -1));
    film.appendChild(strip);
    film.appendChild(btn('proto__film-btn--next', 'Scroll frames forward', R, 1));
    strip.setAttribute('tabindex', '-1');
    function edges() {
      film.classList.toggle('at-start', strip.scrollLeft < 4);
      film.classList.toggle('at-end', strip.scrollLeft + strip.clientWidth > strip.scrollWidth - 4);
    }
    strip.addEventListener('scroll', edges, { passive: true });
    addEventListener('resize', edges);
    new MutationObserver(edges).observe(strip, { childList: true });
    edges();
    /* a vertical wheel scrolls the strip sideways, but never traps the page when the strip has nowhere left to go */
    strip.addEventListener('wheel', function (e) {
      if (Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return;
      var max = strip.scrollWidth - strip.clientWidth;
      if ((e.deltaY > 0 && strip.scrollLeft >= max - 1) || (e.deltaY < 0 && strip.scrollLeft <= 0)) return;
      e.preventDefault();
      strip.scrollLeft += e.deltaY;
    }, { passive: false });
    /* drag with the mouse; a real click still jumps to the step */
    var down = null, moved = false;
    strip.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      down = { x: e.clientX, left: strip.scrollLeft }; moved = false;
    });
    addEventListener('pointermove', function (e) {
      if (!down) return;
      var dx = e.clientX - down.x;
      if (!moved && Math.abs(dx) > 5) { moved = true; strip.classList.add('is-drag'); }
      if (moved) strip.scrollLeft = down.left - dx;
    });
    addEventListener('pointerup', function () {
      if (!down) return;
      down = null;
      if (moved) setTimeout(function () { strip.classList.remove('is-drag'); }, 0);
    });
    /* keyboard: arrows move between frames */
    strip.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      var bs = [].slice.call(strip.children), i = bs.indexOf(document.activeElement);
      if (i < 0) return;
      var n = bs[i + (e.key === 'ArrowRight' ? 1 : -1)];
      if (n) { e.preventDefault(); n.focus(); }
    });
    new MutationObserver(function (list) {
      list.forEach(function (m) {
        var b = m.target;
        if (b.classList && b.classList.contains('is-on') && b.parentNode === strip && !strip.classList.contains('is-drag') && !down) {
          var to = b.offsetLeft - (strip.clientWidth - b.offsetWidth) / 2;
          strip.scrollTo({ left: Math.max(0, to), behavior: 'smooth' });
        }
      });
    }).observe(strip, { attributes: true, attributeFilter: ['class'], subtree: true });
  });
})();

/* work tiles: play the preview clip while a card is lit up (hover, keyboard focus, or on touch screens the card nearest the middle of the screen) */
(function () {
  var touch = !(window.matchMedia && matchMedia('(hover: hover)').matches);
  var blocked = [];                                                   /* clips the phone refused to autoplay (Low Power Mode, data saver): retried on the next touch */
  Array.prototype.forEach.call(document.querySelectorAll('.bt'), function (tile) {
    var seq = tile.querySelector('.bt__seq');
    if (seq) {                                                       /* card 02: cross-fade through full-layout screens, so the left nav never collapses */
      var frames = Array.prototype.slice.call(seq.querySelectorAll('img')), sOn = false, timers = [], STEP = 1700, HOLD2 = 700, loaded = false;
      var later = function (fn, ms) { timers.push(setTimeout(fn, ms)); };
      var clear = function () { timers.forEach(clearTimeout); timers = []; };
      var litS = function () { return tile.matches(':hover') || tile.matches(':focus-visible') || (touch && tile.classList.contains('is-live')); };
      var cycle = function () {
        frames.forEach(function (f, i) { later(function () { f.classList.add('is-on'); if (frames[i - 1]) later(function () { frames[i - 1].classList.remove('is-on'); }, 700); }, i * STEP); });
        later(function () { frames.forEach(function (f) { f.classList.remove('is-on'); }); later(cycle, HOLD2 + 500); }, frames.length * STEP);
      };
      var syncS = function () {
        var want = litS();
        if (want === sOn) return;
        sOn = want; clear();
        if (sOn) {
          if (!loaded) { frames.forEach(function (f) { f.src = f.getAttribute('data-src'); }); loaded = true; }
          later(cycle, HOLD2);
        } else frames.forEach(function (f) { f.classList.remove('is-on'); });
      };
      ['mouseenter', 'mouseleave', 'focusin', 'focusout'].forEach(function (ev) { tile.addEventListener(ev, function () { setTimeout(syncS, 0); }); });
      new MutationObserver(syncS).observe(tile, { attributes: true, attributeFilter: ['class'] });
      if (touch && 'IntersectionObserver' in window) {
        var io2 = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { if (!loaded) { frames.forEach(function (f) { f.src = f.getAttribute('data-src'); }); loaded = true; } io2.disconnect(); } }); }, { rootMargin: '700px 0px' });
        io2.observe(tile);
      }
      syncS();
      return;
    }
    var v = tile.querySelector('.bt__vid');
    if (!v) return;
    var on = false, off = 0, hold = 0, token = 0;
    var HOLD = 700;                                                  /* how long the colour thumbnail stays put before the flow begins */
    var start = parseFloat(v.getAttribute('data-start')) || 0;      /* the screen the flow starts from */
    v.loop = false;
    function load() { if (!v.getAttribute('src')) { v.preload = 'auto'; v.src = v.getAttribute('data-src'); } }
    function lit() { return tile.matches(':hover') || tile.matches(':focus-visible') || (touch && tile.classList.contains('is-live')); }
    function seekStart(cb) {
      var done = function () { v.removeEventListener('seeked', done); cb(); };
      if (v.readyState < 1) { v.addEventListener('loadedmetadata', function f() { v.removeEventListener('loadedmetadata', f); seekStart(cb); }); return; }
      if (Math.abs(v.currentTime - start) < .04) { cb(); return; }
      v.addEventListener('seeked', done); try { v.currentTime = start; } catch (e) { done(); }
    }
    /* freeze on the colour thumbnail for a beat, then fade into the clip from its start screen */
    function go(my) {
      if (!on || my !== token) return;
      seekStart(function () {
        if (!on || my !== token) return;
        var p = v.play();
        var show = function () { if (on && my === token) v.classList.add('is-on'); };
        if (p && p.then) p.then(show).catch(function () { if (blocked.indexOf(play) < 0) blocked.push(play); });
        else show();
      });
    }
    function play() {
      load();
      var my = ++token;
      clearTimeout(hold);
      hold = setTimeout(function () { go(my); }, HOLD);
    }
    v.addEventListener('ended', function () {                        /* at the end, ease back to the thumbnail and go round again */
      if (!on) return;
      v.classList.remove('is-on');
      var my = ++token;
      clearTimeout(hold);
      hold = setTimeout(function () { go(my); }, HOLD + 400);
    });
    function sync() {
      var want = lit();
      if (want === on) return;
      on = want;
      clearTimeout(off);
      if (on) play();
      else {
        token++; clearTimeout(hold);
        v.classList.remove('is-on');
        off = setTimeout(function () { v.pause(); try { v.currentTime = start; } catch (e) {} }, 500);
      }
    }
    ['mouseenter', 'mouseleave', 'focusin', 'focusout'].forEach(function (ev) { tile.addEventListener(ev, function () { setTimeout(sync, 0); }); });
    new MutationObserver(sync).observe(tile, { attributes: true, attributeFilter: ['class'] });
    tile._retry = function () { if (on && v.paused) play(); };
    if (touch && 'IntersectionObserver' in window) {                 /* fetch each clip shortly before it scrolls into view, so it starts the moment the card lights up */
      var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { load(); io.disconnect(); } }); }, { rootMargin: '700px 0px' });
      io.observe(tile);
    }
    sync();
  });
  if (touch) addEventListener('touchstart', function () { Array.prototype.forEach.call(document.querySelectorAll('.bt'), function (t) { if (t._retry) t._retry(); }); }, { passive: true });
})();
