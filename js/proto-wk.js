/* Wakala walkthrough: the real Figma screens of the agent app, then the insurer portal, with an animated cursor and a small control bar.
   One clock (t) drives everything, so play, pause, replay and jumping to a step stay in sync.
   Screens change the way an app does: straight cuts, nothing fades. All positions are in design pixels of a 1600 x 1000 stage. */
(() => {
  const root = document.querySelector('[data-proto-wk]');
  if (!root) return;

  const W = 1600, H = 1000;
  const stage = root.querySelector('.proto__stage');
  const cam = root.querySelector('.proto__cam');
  const cursor = root.querySelector('.proto__cursor');
  const hand = root.querySelector('.proto__hand');
  const ring = root.querySelector('.proto__ring');
  const capEl = root.querySelector('.proto__cap');
  const dotsEl = root.querySelector('.proto__dots');
  const fill = root.querySelector('.proto__fill');
  const btn = root.querySelector('.proto__btn');
  const phone = root.querySelector('.wk-phone');
  const win = root.querySelector('.wk-win');

  /* the phone screen (360 x 684 dp) and the portal window (1920 x 1128 px) on the stage */
  const MS = 900 / 684, SCR = { x: (W - 360 * MS) / 2, y: 50 };
  const WS = 1500 / 1920, WIN = { x: 50, y: (H - 1128 * WS) / 2 };
  const M = (x, y, o) => Object.assign({ x: SCR.x + x * MS, y: SCR.y + y * MS }, o);
  const P = (x, y, o) => Object.assign({ x: WIN.x + x * WS, y: WIN.y + y * WS }, o);

  const F = {};
  root.querySelectorAll('img[data-n]').forEach((el) => { F[el.dataset.n] = { el, src: el.dataset.src, scene: el.closest('.wk-phone') ? 'm' : 'p' }; });
  const dlg = root.querySelector('.wk-dlg');
  const dim = root.querySelector('.wk-dim');

  const ease = (p) => (p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
  const easeOut = (p) => 1 - Math.pow(1 - p, 3);

  /* go: where the cursor goes (click:false only moves, wait pauses on the spot); at: where it starts if it has to jump to a new screen.
     dlg: a dialog on the phone; mk: a mark that appears in the screen after click number c, in dp of the phone screen */
  const STEPS = [
    { f: 's1', sc: 'm', cap: 'Agents start with a short intro: sell more, automate, earn more', at: M(300, 700), go: [M(264, 625)], hold: 1500 },
    { f: 's2', sc: 'm', go: [M(264, 625)], hold: 1300 },
    { f: 's3', sc: 'm', go: [M(180, 625)], hold: 700 },
    { f: 'clients', sc: 'm', cap: 'View Clients: every client and prospect in one list', poster: true, go: [M(180, 120)], hold: 1700 },
    { f: 'form', sc: 'm', cap: 'Onboarding a client takes a few details and a product',
      go: [M(180, 159, { pre: 300, typ: 'Jane Gatimu', tb: [24, 159] }), M(180, 251, { pre: 200, typ: '712 345 678', tb: [76, 251] }), M(180, 343, { pre: 200, typ: 'jane.gatimu@gmail.com', tb: [24, 343] }), M(41, 436, { pre: 400 }), M(180, 641, { pre: 700 })],
      mk: [{ k: 'tick', r: [31, 426, 20, 20], c: 3 }], jump: 'end', hold: 200 },
    { f: 'form', sc: 'm', dlg: true, keep: true, hold: 2000 },
    { f: 'qa', sc: 'm', cap: 'Quotes from several insurers, compared side by side', go: [M(180, 272, { pre: 900 })], hold: 200 },
    { f: 'qb', sc: 'm', hold: 1900 },
    { f: 'pay', sc: 'm', cap: 'Pay by lump sum or installments, M-Pesa or cash',
      go: [M(94, 466, { pre: 700 })], mk: [{ k: 'box', r: [20, 433, 148, 65], c: 0 }], hold: 1900 },
    { f: 'docs', sc: 'm', cap: 'Each client shows the documents still needed', go: [M(181, 653, { pre: 1100 })], hold: 900 },
    { f: 'dash', sc: 'p', cap: 'On the portal, insurers track sales, premiums and active agents', at: P(1500, 900),
      go: [P(560, 400, { click: false, wait: 700 }), P(1240, 400, { click: false, wait: 900 }), P(58, 270, { pre: 300 })], hold: 200 },
    { f: 'claims', sc: 'p', cap: 'Claims: open and closed in one place',
      go: [P(790, 320, { click: false, wait: 700 }), P(1730, 618, { click: false, wait: 1000 }), P(58, 364, { pre: 300 })], hold: 200 },
    { f: 'policies', sc: 'p', cap: 'Policies: track and issue documents', go: [P(1730, 426, { click: false, wait: 1100 }), P(212, 428, { click: false, wait: 1300 })], hold: 1200 },
  ];
  const POSTER = Math.max(0, STEPS.findIndex((s) => s.poster));

  /* things that live on the phone screen, placed in dp */
  const scr = root.querySelector('.wk-scr');
  const dpx = (v, d) => `${(v / d) * 100}%`;
  STEPS.forEach((s) => {
    (s.mk || []).forEach((m) => {
      const e = document.createElement('i');
      e.className = `wk-mk wk-mk--${m.k}`;
      e.style.cssText = `left:${dpx(m.r[0], 360)};top:${dpx(m.r[1], 684)};width:${dpx(m.r[2], 360)};height:${dpx(m.r[3], 684)}`;
      if (m.k === 'tick') e.innerHTML = '<svg viewBox="0 0 16 16"><path d="M3.4 8.4 6.6 11.4 12.6 4.8" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      scr.insertBefore(e, dim);
      m.el = e;
    });
  });

  /* text typed into the form: one element per field, revealed a letter at a time */
  const TYPE_MS = 70;
  STEPS.forEach((s) => {
    s.typs = [];
    (s.go || []).forEach((g, i) => {
      if (!g.typ) return;
      const e = document.createElement('span');
      e.className = 'wk-typ';
      e.style.cssText = `left:${dpx(g.tb[0], 360)};top:${dpx(g.tb[1] - 12, 684)};height:${dpx(24, 684)}`;
      scr.insertBefore(e, dim);
      s.typs.push({ el: e, text: g.typ, i });
    });
  });

  /* compile the steps into one timeline */
  const START = { x: SCR.x + 300 * MS, y: SCR.y + 700 * MS };
  const LEAD = 260, PAUSE = 200, AFTER = 180, PRESS = 260;
  const keys = [{ t: 0, x: START.x, y: START.y }], clicks = [];
  let T = 0, cx = START.x, cy = START.y;
  STEPS.forEach((s) => {
    s.start = T;
    s.clickTs = []; s.arr = [];
    if (s.at && (s.at.x !== cx || s.at.y !== cy)) { keys.push({ t: T - 1, x: cx, y: cy }); cx = s.at.x; cy = s.at.y; }
    keys.push({ t: T, x: cx, y: cy });
    T += s.go ? LEAD : 0;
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
      if (g.typ) { const ty = s.typs.find((q) => q.text === g.typ); ty.t0 = T; T += g.typ.length * TYPE_MS + 350; }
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
    b.style.backgroundImage = `url(assets/wk/th/${String(n + 1).padStart(2, '0')}.jpg)`; b.title = STEPS[si].cap; b.innerHTML = `<i>${n + 1}</i>`;
    b.addEventListener('click', () => { poster = false; pause(true); root.classList.add('is-started'); const s = STEPS[si]; seek(s.jump === 'end' ? s.end - 120 : Math.min(s.end - 80, s.start + 700)); });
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

  const render = () => {
    const k = stage.clientWidth / W;
    root.style.setProperty('--k', k);
    const si = stepAt(t), s = STEPS[si], p = t - s.start;
    Object.values(F).forEach((o) => { o.el.style.opacity = '0'; });
    F[s.f].el.style.opacity = '1';
    phone.style.opacity = s.sc === 'm' ? '1' : '0';
    win.style.opacity = s.sc === 'p' ? '1' : '0';
    /* the "few seconds" dialog dims the form and stays until the quotations arrive */
    const dOn = s.dlg && p >= 150 ? '1' : '0';
    dim.style.opacity = dOn; dlg.style.opacity = dOn;
    /* marks: a tick in the box and a border on the choice appear right after the tap */
    STEPS.forEach((q, n) => (q.mk || []).forEach((m) => { m.el.style.opacity = n === si && t >= q.clickTs[m.c] + 80 ? '1' : '0'; }));
    /* typed text: the fields of this step, and the ones filled in on the step before it stays on screen for */
    STEPS.forEach((q, n) => q.typs.forEach((ty) => {
      let n2 = 0;
      if (n === si) n2 = Math.max(0, Math.min(ty.text.length, Math.floor((t - ty.t0) / TYPE_MS)));
      else if (n === si - 1 && s.keep) n2 = ty.text.length;
      ty.el.textContent = ty.text.slice(0, n2);
      const live = n === si && n2 > 0 && n2 < ty.text.length || (n === si && n2 > 0 && t - ty.t0 < ty.text.length * TYPE_MS + 900 && Math.floor((t - ty.t0) / 450) % 2 === 0);
      ty.el.classList.toggle('is-live', !!live);
    }));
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
    cursor.style.opacity = s.dlg ? '0' : '1';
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

  { const ps = STEPS[POSTER]; t = ps.start + 900; }
  root._proto = { seek, clicks, STEPS, render, loadAll, cursorAt, TOTAL };
  render();
  const posterT = t;
  loadAll().then(() => { if (poster && !playing && t === posterT) render(); });
})();
