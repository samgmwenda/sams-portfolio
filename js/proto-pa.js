/* Me View walkthrough: the real Figma prototype screens, an animated cursor and a small control bar.
   One clock (t) drives everything, so play, pause, replay and jumping to a step stay in sync.
   Screens change the way a real app does: straight cuts, real scrolls, and live typing. Nothing fades.
   All positions are in design pixels of the 1600 x 982 Figma frames. */
(() => {
  const root = document.querySelector('[data-proto-pa]');
  if (!root) return;

  const W = 1600, H = 982, HDR = 112, SIDE = 288;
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
  const OVS = { goals_a: 'assets/pa/goals_a.png', goals_h: 'assets/pa/goals_h.png', goals: 'assets/pa/goals.png', updated: 'assets/pa/updated.png' };

  const ease = (p) => (p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
  const easeOut = (p) => 1 - Math.pow(1 - p, 3);
  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  const C = (x, y, o) => Object.assign({ x, y }, o);

  /* The chat panel is one tall thread that scrolls. Its pieces sit at their place in the thread (y, in design pixels, height h). */
  const THREAD = { x: 3, y: 96, w: 630, h: 649 };
  const PIECES = { a: [96, 374], b: [480, 626], c: [1134.7, 46], d: [1180, 36], e: [1187.3, 363], f: [1275.3, 275], g1: [1550, 480], g2: [1550, 480] };
  const PITCH = 340;
  const TYPED = 'Also update my bio';
  const TYPE_AT = [0, 0.0705, 0.0983, 0.1521, 0.2189, 0.2486, 0.3173, 0.3859, 0.4545, 0.5158, 0.5547, 0.6178, 0.6475, 0.7514, 0.8071, 0.8367, 0.9054, 0.9332, 1];
  const TYPE_MS = 95;
  const BASE = ['a', 'b', 'c'];

  /* tr: how the screen arrives: a real scroll (with dy) or, by default, a straight cut.
     go: where the cursor goes; pre waits on the spot before the click, click:false only moves. */
  const STEPS = [
    { f: 'metab', cap: 'Start on the Me tab', go: [C(1330, 160)], hold: 200 },
    { f: 'landA', cap: 'Me opens with a weekly spotlight shaped around Alice\'s goals', poster: true,
      go: [C(1332, 583), C(533, 583)], car: [{ c: 0, d: 650, dir: 1 }, { c: 1, d: 650, dir: -1 }], hold: 700 },
    { f: 'landA', cap: 'Curate your goals to steer Copilot\'s suggestions',
      go: [C(1255, 866), C(771, 600, { pre: 800 }), C(1071, 702)],
      ov: { x: 427, y: 117, w: 734, dim: true, st: [['goals_a', 'c', 0], ['goals_h', 'a', 1], ['goals', 'c', 1]], off: ['c', 2] }, hold: 1800 },
    { f: 'landC', cap: 'Each goal tracks progress and suggests a next step', tr: 'scroll', dy: 544, trd: 1000, go: [C(1225, 682, { click: false, wait: 900 })], hold: 200 },
    { f: 'landC', cap: 'Switch to Strengthen profile', go: [C(728, 310)], hold: 120 },
    { f: 'landD', cap: 'A tracker shows how complete your profile is', hold: 1800 },
    { f: 'strength', cap: 'Suggested steps, with quick wins', tr: 'scroll', dy: -200, trd: 800, go: [C(1064, 375)], hold: 120 },
    { f: 'coach1', cap: 'One click adds her LinkedIn photo', tr: 'scroll', dy: -344, trd: 900,
      fx: [{ k: 'coach2', r: [519, 126, 122, 115], t0: 800 }, { k: 'coach2', r: [880, 370, 490, 400], t0: 1000 }, { k: 'coach2', r: [684, 898, 96, 32], t0: 1300 }], hold: 2500 },
    { f: 'coach2', cap: 'Her tracker updates and the next step appears', hold: 1800 },
    { f: 'strengthU', cap: 'Want to tweak it? Edit the photo right there', tr: 'scroll', dy: 344, trd: 800, go: [C(1283, 650)], hold: 140 },
    { f: 'chatB', cap: 'Copilot opens a chat to edit the photo', th: { L: ['a'], S: [0, 0] }, go: [C(335, 770)], hold: 120 },
    { f: 'photo', cap: 'Smart edit tools refine it in chat', th: { L: ['a', 'b'], S: [0, 384], d: 800 }, go: [C(456, 345, { click: false, wait: 1100 }), C(335, 770)], hold: 120 },
    { f: 'chatC', cap: 'Or ask for different styles', th: { L: BASE, S: [384, 644.7], d: 650 }, hold: 800 },
    { f: 'chatA', th: { L: [...BASE, 'd'], S: [644.7, 650], d: 300 }, hold: 1100 },
    { f: 'rt1', cap: 'Pick a style: studio, professional or artistic', th: { L: [...BASE, 'e'], S: [650, 815.3], d: 750 }, go: [C(513, 585)], hold: 120 },
    { f: 'rt2', cap: 'She picks artistic and adds it', th: { L: [...BASE, 'e', 'f'], S: [815.3, 815.3] }, go: [C(540, 697)], hold: 120 },
    { f: 'rt3', th: { L: [...BASE, 'e', 'f'], S: [815.3, 815.3] }, fx: [{ k: 'rt4', r: [671, 94, 122, 123], t0: 900 }], hold: 1800 },
    { f: 'rt4', cap: 'Her photo updates instantly. Now the bio', th: { L: [...BASE, 'e', 'f'], S: [815.3, 815.3] }, go: [C(320, 826)], type: { c: 0, delay: 350 }, hold: 3100 },
    { f: 'rt5', cap: 'Copilot drafts a bio, one click adds it', th: { L: [...BASE, 'e', 'f', 'g2'], S: [815.3, 1360], d: 800 }, go: [C(140, 603)], hold: 120 },
    { f: 'rt6', th: { L: [...BASE, 'e', 'f', 'g1'], S: [1360, 1360] }, hold: 1100 },
    { f: 'rt7', cap: 'The bio updates beside the chat', th: { L: [...BASE, 'e', 'f', 'g2'], S: [1360, 1360] }, go: [C(326, 772)], hold: 120 },
    { f: 'rt8', cap: 'Next, it suggests what to showcase, like her promotion', th: { L: [...BASE, 'e', 'f', 'g2'], S: [1360, 1360] }, go: [C(199, 74)], hold: 120 },
    { f: 'coach3', cap: 'Her profile is at 80%. View profile shows what colleagues see', go: [C(1289, 222)],
      ov: { x: 324, y: 28, w: 952, dim: true, st: [['updated', 'c', 0]], off: 'end' }, hold: 3400 },
  ];
  const POSTER = Math.max(0, STEPS.findIndex((s) => s.poster));

  /* layers that live inside the camera, above the screens */
  const pct = (v, d) => `${(v / d) * 100}%`;
  const el = (cls, parent) => { const d = document.createElement('div'); d.className = cls; (parent || cam).insertBefore(d, parent ? null : cursor); return d; };
  const mk = (cls, src, parent) => {
    const i = document.createElement(src ? 'img' : 'div'); i.className = cls;
    if (src) { i.dataset.src = src; i.alt = ''; i.decoding = 'async'; }
    if (parent) parent.appendChild(i); else cam.insertBefore(i, cursor);
    return i;
  };
  const box = (e, x, y, w, h) => { e.style.cssText += `;left:${pct(x, W)};top:${pct(y, H)};width:${pct(w, W)};height:${pct(h, H)}`; };

  const dim = mk('pa-dim');
  STEPS.forEach((s) => {
    (s.fx || []).forEach((f) => { f.el = mk('pa-fx', F[f.k].src); });
    if (s.ov) {
      const o = s.ov;
      o.imgs = {};
      o.st.forEach(([src]) => {
        if (o.imgs[src]) return;
        const i = mk('pa-ov', OVS[src]); i.style.cssText += `;left:${pct(o.x, W)};top:${pct(o.y, H)};width:${pct(o.w, W)}`; o.imgs[src] = i;
      });
    }
    if (s.tr === 'scroll') s.hc = mk('pa-hdr', null);
  });
  /* the window chrome stays put while the page scrolls: a copy of the new chrome sits on top, so it never moves */
  STEPS.forEach((s) => { if (s.hc) { const i = document.createElement('img'); i.alt = ''; i.dataset.src = F[s.f].src; s.hc.appendChild(i); } });

  /* the carousel on Me: one long strip that slides under a window, with its own arrows and dots */
  const strip = el('pa-strip'); box(strip, 520, 380, 825, 382);
  const stripImg = mk('pa-strip__img', 'assets/pa/strip.jpg', strip);
  el('pa-strip__fade', strip);
  const arrowR = mk('pa-arrow', 'assets/pa/arrow_r.png'); box(arrowR, 1310, 560, 44, 46);
  const arrowL = mk('pa-arrow', 'assets/pa/arrow_l.png'); box(arrowL, 511, 560, 44, 46);
  const dots2 = mk('pa-arrow', 'assets/pa/dots2.png'); box(dots2, 912, 768, 62, 22);

  /* the chat thread */
  const thBox = el('pa-th'); box(thBox, THREAD.x, THREAD.y, THREAD.w, THREAD.h);
  const thIn = el('pa-th__in', thBox);
  const thImg = {};
  Object.keys(PIECES).forEach((n) => {
    const [y, h] = PIECES[n];
    const i = mk('pa-th__p', `assets/pa/th_${n}.jpg`, thIn);
    i.style.cssText += `;top:${pct(y - THREAD.y, THREAD.h)};height:${pct(h, THREAD.h)}`;
    thImg[n] = i;
  });

  /* live typing in the chat box, and the Enter key */
  const ty = el('pa-ty'); box(ty, 44, 810, 240, 26);
  const tyImg = mk('pa-ty__img', 'assets/pa/type_bio.png', ty);
  const caret = el('pa-ty__caret', ty);
  const key = el('pa-key'); box(key, 436, 846, 84, 30); key.innerHTML = '<b>Enter</b><i>↵</i>';

  /* compile the steps into one timeline */
  const START = { x: 1380, y: 640 };
  const LEAD = 260, PAUSE = 200, AFTER = 180, PRESS = 260;
  const keys = [{ t: 0, x: START.x, y: START.y }], clicks = [];
  let T = 0, cx = START.x, cy = START.y;
  STEPS.forEach((s, i) => {
    s.start = T;
    s.trd = i === 0 || s.tr !== 'scroll' ? 0 : s.trd || 700;
    s.clickTs = []; s.arr = [];
    keys.push({ t: T, x: cx, y: cy });
    T += s.trd + (s.go ? LEAD : 0);
    (s.go || []).forEach((g) => {
      const dist = Math.hypot(g.x - cx, g.y - cy);
      const d = Math.max(600, Math.min(1300, 480 + dist * 0.85));
      keys.push({ t: T, x: cx, y: cy });
      T += d;
      keys.push({ t: T, x: g.x, y: g.y, arc: dist });
      cx = g.x; cy = g.y;
      s.arr.push(T);
      T += PAUSE + (g.pre || 0);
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
    b.style.backgroundImage = `url(assets/pa/th/${String(n + 1).padStart(2, '0')}.jpg)`; b.title = STEPS[si].cap; b.innerHTML = `<i>${n + 1}</i>`;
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

  /* an in-design change: this piece of the next screen appears at once, like a real update */
  const fxShow = (f, on) => {
    const e = f.el.style;
    if (!on) { e.opacity = '0'; return; }
    const [x, y, w, h] = f.r;
    e.clipPath = `inset(${(y / H) * 100}% ${100 - ((x + w) / W) * 100}% ${100 - ((y + h) / H) * 100}% ${(x / W) * 100}%)`;
    e.opacity = '1';
  };
  const when = (s, kind, idx) => (kind === 'c' ? s.clickTs[idx] + 100 : s.arr[idx]);

  const render = () => {
    const k = stage.clientWidth / W;
    root.style.setProperty('--k', k);
    const si = stepAt(t), s = STEPS[si], p = t - s.start, prv = STEPS[si - 1];
    const inTr = !!prv && s.tr === 'scroll' && p < s.trd && prv.f !== s.f;
    Object.values(F).forEach((o) => { o.el.style.opacity = '0'; o.el.style.transform = ''; o.el.style.zIndex = '0'; o.el.style.clipPath = ''; });
    const cur = F[s.f].el;
    cur.style.opacity = '1'; cur.style.zIndex = '1';
    STEPS.forEach((q) => { if (q.hc) q.hc.style.opacity = '0'; });
    if (inTr) {
      /* a real scroll: both screens are the same page at two scroll positions, so they meet seamlessly. The window chrome and left nav stay put. */
      const e = ease(clamp01(p / s.trd)), pv = F[prv.f].el, dy = s.dy / H * 100;
      pv.style.opacity = '1'; pv.style.zIndex = '0';
      pv.style.transform = `translate3d(0,${-dy * e}%,0)`;
      cur.style.transform = `translate3d(0,${dy * (1 - e)}%,0)`;
      const cut = `inset(${(HDR / H) * 100}% 0 0 ${(SIDE / W) * 100}%)`;
      pv.style.clipPath = cut; cur.style.clipPath = cut;
      s.hc.style.opacity = '1';
    }
    /* in-design changes: this step's own, plus the last step's, still in place while the next screen scrolls in */
    STEPS.forEach((q, n) => {
      (q.fx || []).forEach((f) => {
        if (n === si) fxShow(f, p >= f.t0);
        else if (n === si - 1 && inTr) fxShow(f, true);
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
    /* dialogs: each state switches on at once */
    let dimA = 0;
    STEPS.forEach((q) => {
      if (!q.ov) return;
      const o = q.ov;
      const on = q === s && t >= when(s, o.st[0][1], o.st[0][2]) && (o.off === 'end' || t < s.clickTs[o.off[1]]);
      let shown = null;
      if (on) o.st.forEach(([src, kind, idx]) => { if (t >= when(s, kind, idx)) shown = src; });
      Object.keys(o.imgs).forEach((src) => { o.imgs[src].style.opacity = on && src === shown ? '1' : '0'; });
      if (on && o.dim) dimA = 1;
    });
    dim.style.opacity = String(dimA);
    /* the carousel on Me slides one card at a time */
    let off = 0;
    if (s.car) s.car.forEach((c) => { const t0 = s.clickTs[c.c] + 80; if (t >= t0) { const q = ease(clamp01((t - t0) / c.d)); off = PITCH * (c.dir > 0 ? q : 1 - q); } });
    strip.style.opacity = off > 0.5 ? '1' : '0';
    arrowR.style.opacity = off > 0.5 ? '1' : '0';
    arrowL.style.opacity = off > 0.5 ? '1' : '0';
    dots2.style.opacity = off >= PITCH / 2 ? '1' : '0';
    stripImg.style.transform = `translate3d(${-off * k}px,0,0)`;
    /* the chat thread, scrolled to where this step has it */
    if (s.th) {
      const th = s.th, a = th.S[0], b = th.S[1];
      const S = a + (b - a) * ease(clamp01((t - s.start - s.trd - (th.at || 0)) / (th.d || 1)));
      thBox.style.opacity = '1';
      thIn.style.transform = `translate3d(0,${-S * k}px,0)`;
      Object.keys(thImg).forEach((n) => { thImg[n].style.opacity = th.L.includes(n) ? '1' : '0'; });
    } else thBox.style.opacity = '0';
    /* typing into the chat box, then Enter */
    let tyOn = 0, keyOn = 0;
    if (s.type) {
      const t0 = s.clickTs[s.type.c] + s.type.delay;
      const n = Math.min(TYPED.length, Math.max(0, Math.floor((t - t0) / TYPE_MS)));
      const endT = t0 + TYPED.length * TYPE_MS;
      if (t >= t0) {
        tyOn = 1;
        tyImg.style.clipPath = `inset(0 ${(1 - TYPE_AT[n]) * 100}% 0 0)`;
        const inkL = 4.7, inkW = 134.6;
        caret.style.left = pct(inkL + TYPE_AT[n] * inkW - 0.5, 240);
        caret.style.opacity = t < endT + 900 ? (t < endT || Math.floor((t - endT) / 450) % 2 === 0 ? '1' : '0') : '0';
      }
      if (t >= endT + 380 && t < endT + 380 + 520) keyOn = 1;
    }
    ty.style.opacity = String(tyOn);
    key.style.opacity = String(keyOn);
    key.classList.toggle('is-down', !!(keyOn && s.type && t >= s.clickTs[s.type.c] + s.type.delay + TYPED.length * TYPE_MS + 380 + 120));
    /* caption and chapter dots */
    const dI = dotOf[si];
    if (dI !== curDot && dI >= 0) {
      curDot = dI;
      capEl.textContent = STEPS[capped[dI]].cap;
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
  const nativeFs = !!(root.requestFullscreen || root.webkitRequestFullscreen);
  const fsOn = () => document.fullscreenElement === root || document.webkitFullscreenElement === root || root.classList.contains('is-fs');
  if (fsBtn) {
    fsBtn.hidden = false;
    const onFs = () => { fsBtn.setAttribute('aria-label', fsOn() ? 'Exit full screen' : 'View the walkthrough full screen'); requestAnimationFrame(render); };
    /* iPhones can't full-screen a page element, so there the player fills the screen itself (and turns sideways when held upright) */
    const setPseudo = (on) => { root.classList.toggle('is-fs', on); document.documentElement.classList.toggle('fs-lock', on); onFs(); };
    const toggleFs = () => {
      if (!nativeFs) { setPseudo(!root.classList.contains('is-fs')); return; }
      if (fsOn()) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); try { screen.orientation.unlock(); } catch (e) {} }
      else {
        const p = (root.requestFullscreen || root.webkitRequestFullscreen).call(root);
        if (p && p.then) p.then(() => { try { screen.orientation.lock('landscape').catch(() => {}); } catch (e) {} }).catch(() => setPseudo(true));
      }
    };
    fsBtn.addEventListener('click', toggleFs);
    stage.addEventListener('keydown', (e) => { if (e.key === 'f' || e.key === 'F') toggleFs(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && root.classList.contains('is-fs')) setPseudo(false); });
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
