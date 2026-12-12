/* Me View walkthrough: the real Figma prototype screens, an animated cursor and a small control bar.
   One clock (t) drives everything, so play, pause, replay and jumping to a step stay in sync.
   All positions are in design pixels of the 1600 x 982 Figma frames. */
(() => {
  const root = document.querySelector('[data-proto-pa]');
  if (!root) return;

  const W = 1600, H = 982, HDR = 112, SIDE = 270;
  const stage = root.querySelector('.proto__stage');
  const cam = root.querySelector('.proto__cam');
  const cursor = root.querySelector('.proto__cursor');
  const hand = root.querySelector('.proto__hand');
  const ring = root.querySelector('.proto__ring');
  const capEl = root.querySelector('.proto__cap');
  const dotsEl = root.querySelector('.proto__dots');
  const fill = root.querySelector('.proto__fill');
  const btn = root.querySelector('.proto__btn');

  const F = {};
  cam.querySelectorAll('img[data-n]').forEach((el) => { F[el.dataset.n] = { el, src: el.dataset.src }; });
  const OVS = { goals: 'assets/pa/goals.png', updated: 'assets/pa/updated.png', menu: 'assets/pa/menu.png' };

  const ease = (p) => (p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
  const easeOut = (p) => 1 - Math.pow(1 - p, 3);
  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  const C = (x, y, o) => Object.assign({ x, y }, o);

  /* tr: how the screen arrives (fade, push, scroll with dy, cut). z0 / z1: camera at the start / end of a step. */
  const STEPS = [
    { f: 'jbtd1', cap: 'Two jobs to be done. First, shaping my work identity', nocur: true, hold: 3200 },
    { f: 'jbtd2', cap: 'Second, working towards my next career goal', nocur: true, tr: 'fade', trd: 1000, hold: 2600, z1: { x: 800, y: 500, s: 1.6 }, z1d: 800 },
    { f: 'fav', cap: 'Entry A: your own avatar in the Favorites list', tr: 'fade', trd: 800, z0: { x: 800, y: 500, s: 1.6 }, zd: 1300, go: [C(590, 542, { click: false, wait: 1000 })], hold: 500 },
    { f: 'metab', cap: 'Entry B: the Me tab, right beside Home and Organization', tr: 'push', trd: 900, go: [C(1330, 160)], z1: { x: 1330, y: 160, s: 2.4 }, z1d: 700 },
    { f: 'landA', cap: 'Me opens on a weekly spotlight of suggestions shaped around Alice and her goals', tr: 'fade', trd: 600, z0: { x: 1330, y: 160, s: 2.4 }, zd: 1200, poster: true,
      go: [C(620, 610, { click: false, wait: 500 }), C(1010, 430, { click: false, wait: 700 }), C(1400, 540, { click: false, wait: 600 })], hold: 700 },
    { f: 'landA', cap: 'Curate your goals to steer what Copilot recommends', tr: 'cut',
      go: [C(1255, 866), C(776, 620, { click: false, wait: 900 }), C(1071, 711)], ov: { src: 'goals', x: 427, y: 117, w: 734, h: 669, on: 0, off: 1, dim: true }, hold: 200 },
    { f: 'landC', cap: 'Each goal tracks its progress, and a deep dive opens the roadmap', tr: 'scroll', dy: 544, trd: 1000, go: [C(1203, 454)], z1: { x: 1203, y: 454, s: 1.9 }, z1d: 650, hold: 120 },
    { f: 'deep', cap: 'The deep dive continues in chat, with a full roadmap for the goal', nocur: true, tr: 'fade', trd: 800, z0: { x: 800, y: 491, s: 1.3 }, zd: 1400, hold: 3200 },
    { f: 'landC', cap: 'Back on Me, switch to Strengthen profile', tr: 'fade', trd: 800, go: [C(728, 316)], hold: 120 },
    { f: 'landB', cap: 'A tracker keeps profile completion in view', tr: 'scroll', dy: -544, trd: 1000, go: [C(640, 914)], hold: 160 },
    { f: 'strength', cap: 'Open it for suggested steps, with quick wins one click away', tr: 'scroll', dy: 344, trd: 900, go: [C(1064, 380)], hold: 120 },
    { f: 'coach1', cap: 'One click adds her photo from LinkedIn', tr: 'fade', trd: 500,
      fx: [{ k: 'coach2', r: [519, 126, 122, 115], t0: 800, d: 600, m: 'pop' }, { k: 'coach2', r: [880, 370, 490, 400], t0: 1000, d: 900, m: 'wipe' }, { k: 'coach2', r: [684, 898, 96, 32], t0: 1300, d: 500, m: 'fade' }], hold: 2500 },
    { f: 'coach2', cap: 'Her tracker moves on, and the next recommendation takes its place', tr: 'cut', hold: 1800 },
    { f: 'strength', cap: 'Want to adjust it? Open the menu on the suggestion', tr: 'scroll', dy: 344, trd: 800,
      go: [C(1308, 650), C(1272, 696)], ov: { src: 'menu', x: 1201, y: 656, w: 143, h: 80, on: 0, off: 1 }, hold: 140 },
    { f: 'chatB', cap: 'Copilot opens a chat beside the profile to edit the photo', tr: 'fade', trd: 900, z0: { x: 800, y: 491, s: 1.12 }, zd: 1300, go: [C(500, 778)], hold: 120 },
    { f: 'photo', cap: 'Smart edit tools refine the photo right in chat', tr: 'fade', trd: 600, go: [C(760, 470, { click: false, wait: 1500 })], hold: 1300 },
    { f: 'chatB', cap: 'Or ask for different styles', tr: 'fade', trd: 600, go: [C(356, 778)], hold: 120 },
    { f: 'chatC', tr: 'fade', trd: 400, hold: 900 },
    { f: 'chatA', tr: 'fade', trd: 400, hold: 1100 },
    { f: 'rt1', cap: 'Three styles to choose from: studio, professional or artistic', tr: 'fade', trd: 500, go: [C(513, 592)], hold: 120 },
    { f: 'rt2', cap: 'She picks artistic and adds it to her profile', tr: 'fade', trd: 300, go: [C(541, 704)], hold: 120 },
    { f: 'rt3', tr: 'fade', trd: 300, fx: [{ k: 'rt4', r: [671, 94, 122, 123], t0: 900, d: 600, m: 'pop' }], hold: 1800 },
    { f: 'rt4', cap: 'The photo updates in real time. Next, the bio', tr: 'fade', trd: 500, go: [C(320, 860)], hold: 120 },
    { f: 'rt5', cap: 'Copilot drafts a new bio, and one click adds it', tr: 'fade', trd: 500, go: [C(140, 603)], hold: 120 },
    { f: 'rt6', tr: 'fade', trd: 300, hold: 1100 },
    { f: 'rt7', cap: 'The bio updates alongside the chat', tr: 'fade', trd: 600, go: [C(326, 778)], hold: 120 },
    { f: 'rt8', cap: 'Then it suggests what to showcase next, like her recent promotion', tr: 'fade', trd: 600, go: [C(199, 74)], hold: 120 },
    { f: 'coach3', cap: 'Back on Me, her profile is at 80%. View profile shows what colleagues see', tr: 'fade', trd: 800, go: [C(1289, 222)],
      ov: { src: 'updated', x: 324, y: 28, w: 952, h: 926, on: 0, off: 'end', dim: true }, hold: 3400 },
  ];
  const POSTER = Math.max(0, STEPS.findIndex((s) => s.poster));

  /* overlays, dimming and the in-design reveals live inside the camera, above the screens */
  const mk = (cls, src) => { const i = document.createElement(src ? 'img' : 'div'); i.className = cls; if (src) { i.dataset.src = src; i.alt = ''; i.decoding = 'async'; } cam.insertBefore(i, cursor); return i; };
  const dim = mk('pa-dim');
  const pct = (v, d) => `${(v / d) * 100}%`;
  STEPS.forEach((s) => {
    (s.fx || []).forEach((f) => { f.el = mk('pa-fx', F[f.k].src); });
    if (s.ov) {
      const o = s.ov; o.el = mk('pa-ov', OVS[o.src]);
      o.el.style.cssText += `;left:${pct(o.x, W)};top:${pct(o.y, H)};width:${pct(o.w, W)}`;
    }
    if (s.tr === 'scroll') {
      s.hp = mk('pa-hdr', null); s.hc = mk('pa-hdr', null);
    }
  });
  /* the window chrome stays put while the page scrolls: copies of the old and new chrome sit on top, so it never moves */
  const hdrImg = (div, key) => { if (!div.firstChild) { const i = document.createElement('img'); i.alt = ''; i.dataset.src = F[key].src; div.appendChild(i); } };
  STEPS.forEach((s, i) => { if (s.hp) { hdrImg(s.hp, STEPS[i - 1].f); hdrImg(s.hc, s.f); } });

  /* compile the steps into one timeline */
  const START = { x: 1380, y: 640 };
  const LEAD = 260, PAUSE = 200, AFTER = 180, PRESS = 260;
  const keys = [{ t: 0, x: START.x, y: START.y }], clicks = [];
  let T = 0, cx = START.x, cy = START.y;
  STEPS.forEach((s, i) => {
    s.start = T;
    s.trd = i === 0 || s.tr === 'cut' ? 0 : s.trd || 700;
    s.clickTs = [];
    keys.push({ t: T, x: cx, y: cy });
    T += s.trd + (s.go ? LEAD : 0);
    (s.go || []).forEach((g) => {
      const dist = Math.hypot(g.x - cx, g.y - cy);
      const d = Math.max(600, Math.min(1300, 480 + dist * 0.85));
      keys.push({ t: T, x: cx, y: cy });
      T += d;
      keys.push({ t: T, x: g.x, y: g.y, arc: dist });
      cx = g.x; cy = g.y;
      T += PAUSE;
      if (g.click !== false) { clicks.push({ t: T }); s.clickTs.push(T); T += AFTER; } else T += g.wait || 350;
    });
    T += s.hold || 0;
    if (!s.go && !s.hold) T += 500;
    s.end = T;
  });
  keys.push({ t: T, x: cx, y: cy });
  T += 900;
  keys.push({ t: T, x: START.x, y: START.y });
  const TOTAL = T + 200;

  const stepAt = (time) => { let i = 0; for (let k = 0; k < STEPS.length; k++) { if (STEPS[k].start <= time) i = k; else break; } return i; };

  /* chapter dots: one per captioned step; the silent steps belong to the one before */
  const dotOf = []; let dn = -1;
  STEPS.forEach((s, i) => { if (s.cap) dn += 1; dotOf[i] = dn; });
  const capped = STEPS.map((s, i) => i).filter((i) => STEPS[i].cap);
  const totalDots = capped.length;
  capped.forEach((si, n) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', `Step ${n + 1}: ${STEPS[si].cap}`);
    b.addEventListener('click', () => { poster = false; pause(true); root.classList.add('is-started'); const s = STEPS[si]; seek(Math.min(s.end - 80, s.start + s.trd + 700)); });
    dotsEl.appendChild(b);
  });
  const dots = [...dotsEl.children];

  let t = 0, playing = false, last = 0, visible = false, userPaused = false, poster = true, curDot = -1;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const cursorAt = (time) => {
    let a = keys[0];
    for (let i = 0; i < keys.length; i++) { if (keys[i].t <= time) a = keys[i]; else break; }
    const b = keys.find((k) => k.t > time) || a;
    if (a === b || b.t === a.t) return [a.x, a.y];
    const p = ease((time - a.t) / (b.t - a.t));
    let x = a.x + (b.x - a.x) * p, y = a.y + (b.y - a.y) * p;
    if (b.arc) {
      const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
      const bow = Math.sin(Math.PI * p) * Math.min(60, b.arc * 0.09);
      x += (-dy / len) * bow; y += (dx / len) * bow;
    }
    return [x, y];
  };

  const fxState = (f, q) => {
    const e = f.el.style;
    const [x, y, w, h] = f.r;
    const top = (y / H) * 100, left = (x / W) * 100, bottom = 100 - ((y + h) / H) * 100;
    if (q <= 0) { e.opacity = '0'; return; }
    if (f.m === 'wipe') {
      const right = 100 - ((x + w * ease(q)) / W) * 100;
      e.clipPath = `inset(${top}% ${right}% ${bottom}% ${left}%)`; e.opacity = '1'; e.transform = '';
    } else {
      const rr = 100 - ((x + w) / W) * 100;
      e.clipPath = `inset(${top}% ${rr}% ${bottom}% ${left}%)`;
      e.opacity = String(f.m === 'pop' ? Math.min(1, q * 2) : ease(q));
      e.transform = '';
    }
  };

  const render = () => {
    const k = stage.clientWidth / W;
    root.style.setProperty('--k', k);
    const si = stepAt(t), s = STEPS[si], p = t - s.start, prv = STEPS[si - 1];
    const inTr = !!prv && p < s.trd && prv.f !== s.f;
    Object.values(F).forEach((o) => { o.el.style.opacity = '0'; o.el.style.transform = ''; o.el.style.zIndex = '0'; o.el.style.clipPath = ''; });
    const cur = F[s.f].el;
    cur.style.opacity = '1'; cur.style.zIndex = '1';
    STEPS.forEach((q) => { if (q.hp) { q.hp.style.opacity = '0'; q.hc.style.opacity = '0'; } });
    if (inTr) {
      const e = ease(clamp01(p / s.trd)), pv = F[prv.f].el;
      pv.style.opacity = '1';
      if (s.tr === 'push') {
        pv.style.transform = `translate3d(${-e * 100}%,0,0)`;
        cur.style.transform = `translate3d(${(1 - e) * 100}%,0,0)`;
      } else if (s.tr === 'scroll') {
        const dy = s.dy / H * 100;
        pv.style.transform = `translate3d(0,${-dy * e}%,0)`;
        cur.style.transform = `translate3d(0,${dy * (1 - e)}%,0)`;
        /* the window chrome (title bar, header and the left nav) stays put; only the page content scrolls */
        const cut = `inset(${(HDR / H) * 100}% 0 0 ${(SIDE / W) * 100}%)`;
        pv.style.clipPath = cut; cur.style.clipPath = cut;
        cur.style.opacity = String(Math.min(1, e * 1.6)); cur.style.zIndex = '1';
        s.hp.style.opacity = '1'; s.hc.style.opacity = String(e);
      } else {
        cur.style.opacity = String(e);
      }
      pv.style.zIndex = '0';
    }
    /* in-design reveals: this step's own, plus the last step's at their final state while the new screen fades in */
    STEPS.forEach((q, n) => {
      (q.fx || []).forEach((f) => {
        if (n === si) fxState(f, (p - f.t0) / f.d);
        else if (n === si - 1 && inTr) fxState(f, 1);
        else f.el.style.opacity = '0';
      });
    });
    /* camera */
    let z = null;
    const zd = s.zd || 1000;
    if (s.z0 && p < zd) z = { x: s.z0.x, y: s.z0.y, s: 1 + (s.z0.s - 1) * (1 - ease(p / zd)) };
    else if (s.z1) {
      const d = s.z1d || 700, rem = s.end - t;
      if (rem < d) z = { x: s.z1.x, y: s.z1.y, s: 1 + (s.z1.s - 1) * ease(1 - rem / d) };
    }
    const zs = z ? z.s : 1;
    cam.style.transform = z ? `translate(${z.x * (1 - zs) * k}px, ${z.y * (1 - zs) * k}px) scale(${zs})` : 'none';
    /* dialog and menu overlays */
    let dimA = 0;
    STEPS.forEach((q) => {
      if (!q.ov) return;
      const o = q.ov;
      let a = 0;
      if (q === s) {
        const on = q.clickTs[o.on] + 100;
        const off = o.off === 'end' ? Infinity : q.clickTs[o.off];
        a = easeOut(clamp01((t - on) / 380)) * (1 - clamp01((t - off) / 260));
      }
      o.el.style.opacity = String(a);
      o.el.style.transform = `translate3d(0,${(1 - a) * 14}px,0) scale(${0.96 + 0.04 * a})`;
      if (o.dim) dimA = Math.max(dimA, a);
    });
    dim.style.opacity = String(dimA);
    /* caption and chapter dots */
    const dI = dotOf[si];
    if (dI !== curDot && dI >= 0) {
      curDot = dI;
      capEl.textContent = STEPS[capped[dI]].cap;
      capEl.classList.remove('is-new'); void capEl.offsetWidth; capEl.classList.add('is-new');
      capEl.dataset.step = `${dI + 1} / ${totalDots}`;
      dots.forEach((d, i) => { d.classList.toggle('is-on', i === dI); d.classList.toggle('is-done', i < dI); });
    }
    /* hand, click ring, progress */
    const [x, y] = cursorAt(t);
    let press = 0, r = -1;
    for (let i = 0; i < clicks.length; i++) {
      const dt = t - clicks[i].t;
      if (dt >= 0 && dt < PRESS) press = Math.max(press, Math.sin((dt / PRESS) * Math.PI));
      if (dt >= 0 && dt < 700) r = dt / 700;
    }
    cursor.style.transform = `translate3d(${x * k}px, ${y * k}px, 0)`;
    cursor.style.opacity = s.nocur ? '0' : '1';
    hand.style.transform = `translate(${press * 1.5}px, ${press * 3}px) scale(${1 - press * 0.1})`;
    hand.classList.toggle('is-down', press > 0.3);
    if (r >= 0) {
      ring.style.opacity = String(0.9 * (1 - easeOut(r)));
      ring.style.transform = `translate(-50%, -50%) scale(${0.35 + easeOut(r) * 1.65})`;
    } else ring.style.opacity = '0';
    fill.style.transform = `scaleX(${Math.min(1, t / TOTAL)})`;
  };

  const frame = (now) => {
    if (!playing) return;
    t += Math.min(50, now - last);
    last = now;
    if (t >= TOTAL) t -= TOTAL;
    render();
    requestAnimationFrame(frame);
  };
  const play = () => {
    if (playing) return;
    if (poster) { t = 0; poster = false; }
    playing = true; userPaused = false;
    root.classList.add('is-playing', 'is-started');
    btn.setAttribute('aria-label', 'Pause the walkthrough');
    last = performance.now();
    requestAnimationFrame(frame);
  };
  const pause = (byUser) => {
    playing = false;
    if (byUser) userPaused = true;
    root.classList.remove('is-playing');
    btn.setAttribute('aria-label', 'Play the walkthrough');
  };
  const seek = (time) => { t = time; render(); };

  btn.addEventListener('click', () => (playing ? pause(true) : play()));
  stage.addEventListener('click', () => (playing ? pause(true) : play()));
  stage.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); playing ? pause(true) : play(); } });
  window.addEventListener('resize', render);
  const fsBtn = root.querySelector('.proto__fs');
  const fsOn = () => document.fullscreenElement === root || document.webkitFullscreenElement === root;
  if (fsBtn && (root.requestFullscreen || root.webkitRequestFullscreen)) {
    fsBtn.hidden = false;
    const toggleFs = () => {
      if (fsOn()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      else (root.requestFullscreen || root.webkitRequestFullscreen).call(root);
    };
    fsBtn.addEventListener('click', toggleFs);
    stage.addEventListener('keydown', (e) => { if (e.key === 'f' || e.key === 'F') toggleFs(); });
    const onFs = () => { fsBtn.setAttribute('aria-label', fsOn() ? 'Exit full screen' : 'View the walkthrough full screen'); requestAnimationFrame(render); };
    document.addEventListener('fullscreenchange', onFs);
    document.addEventListener('webkitfullscreenchange', onFs);
  }

  /* load and decode every screen up front, so nothing hitches when one first appears */
  let loaded = null;
  const loadAll = () => {
    if (loaded) return loaded;
    loaded = Promise.all([...stage.querySelectorAll('img')].map((im) => {
      if (im.dataset.src) { im.src = im.dataset.src; delete im.dataset.src; }
      return (im.decode ? im.decode() : Promise.resolve()).catch(() => {});
    }));
    return loaded;
  };
  const near = new IntersectionObserver((es) => { if (es[0].isIntersecting) { loadAll(); near.disconnect(); } }, { rootMargin: '1200px 0px' });
  near.observe(stage);
  const io = new IntersectionObserver((es) => {
    visible = es[0].isIntersecting;
    if (visible && !userPaused && !reduce) loadAll().then(() => { if (visible && !userPaused) play(); });
    if (!visible && playing) pause(false);
  }, { threshold: 0.35 });
  io.observe(stage);

  { const ps = STEPS[POSTER]; t = ps.start + ps.trd + 900; }
  root._proto = { seek, clicks, STEPS, render, loadAll, cursorAt, TOTAL };
  render();
  const posterT = t;
  loadAll().then(() => { if (poster && !playing && t === posterT) render(); });
})();
