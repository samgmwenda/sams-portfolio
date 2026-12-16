/* Profile editor prototype: a self-playing walkthrough of the real Figma screens.
   One clock (t) drives everything, so play, pause, replay and jumping to a step stay in sync.
   Cursor positions are in screen space (a 1366 x 768 viewport); a step can also scroll its frame. */
(() => {
  const root = document.querySelector('[data-proto]');
  if (!root) return;

  const W = 1366, H = 768;
  const stage = root.querySelector('.proto__stage');
  const cursor = root.querySelector('.proto__cursor');
  const hand = root.querySelector('.proto__hand');
  const ring = root.querySelector('.proto__ring');
  const capEl = root.querySelector('.proto__cap');
  const dotsEl = root.querySelector('.proto__dots');
  const fill = root.querySelector('.proto__fill');
  const btn = root.querySelector('.proto__btn');
  const imgs = [...stage.querySelectorAll('[data-n]')];
  imgs.forEach((el) => { if (el.classList.contains('pf')) { el._strip = el.querySelector('.pf-body img'); el._thumb = el.querySelector('.pf-sb i'); el._fx = el.querySelector('.pf-fx'); } });
  const cam = root.querySelector('.proto__cam');
  const TRAIL = 7;
  const trail = Array.from({ length: TRAIL }, () => { const d = document.createElement('i'); d.className = 'proto__tr'; cam.insertBefore(d, cursor); return d; });
  const byN = Object.fromEntries(imgs.map((i) => [i.dataset.n, i]));

  /* Dialog frames are a fixed browser shell plus a body strip that scrolls inside the dialog.
     top/bot: where the dialog sat in the Figma frame; cuts: bands removed from the strip; h: strip height. */
  const VIEW_Y = 101, VIEW_H = 555, DST_TOP = 32, DST_BOT = 735.5;
  const FR = {
    '03': { top: 28, bot: 867, cuts: [], h: 736.0 },
    '03b': { top: 28, bot: 867, cuts: [], h: 736.0 },
    '04': { top: 28, bot: 867, cuts: [], h: 736.0 },
    '05': { top: 28, bot: 867, cuts: [], h: 736.0 },
    '05r': { top: 28, bot: 867, cuts: [], h: 736.0 },
    '06': { top: 28, bot: 867, cuts: [], h: 736.0 },
    '09': { top: 49, bot: 1498, cuts: [[331, 369]], h: 1103.0 },
    '10': { top: 49, bot: 985, cuts: [[262, 296]], h: 743.0 },
    'c1': { top: 32, bot: 1863, cuts: [], h: 1762.0 },
    'c1b': { top: 32, bot: 2053, cuts: [], h: 1952.0 },
    'c1c': { top: 32, bot: 1863, cuts: [], h: 1762.0 },
  };
  /* About tab: the fields fill in one by one. Rects are in strip pixels (2x) of the filled strip. */
  const FXK = 0.8;
  const FXS = [1122, 2206];
  const FX = {
    bio: [[60, 168, 1085, 208], [60, 208, 1085, 248], [60, 248, 1085, 288], [60, 288, 1085, 328], [60, 328, 1085, 368]],
    pills: [[76, 644, 332, 708], [348, 644, 612, 708], [628, 644, 842, 708], [76, 876, 338, 940], [354, 876, 700, 940], [76, 1174, 268, 1238], [284, 1174, 438, 1238], [454, 1174, 646, 1238], [662, 1174, 830, 1238], [846, 1174, 1006, 1238], [76, 1262, 294, 1326], [310, 1262, 476, 1326]],
    sch1: [70, 1572, 420, 1614], sch2: [40, 1647, 1120, 1777], mon: [62, 2096, 300, 2140], day: [600, 2096, 800, 2140],
  };
  const fxItems = [];
  FX.bio.forEach((r, k) => fxItems.push({ r, t: k * 440, d: 520, kind: 'wipe' }));
  FX.pills.forEach((r, k) => {
    const t = k < 3 ? 2350 + k * 170 : k < 5 ? 2950 + (k - 3) * 170 : 4300 + (k - 5) * 150;
    fxItems.push({ r, t, d: 320, kind: 'pop' });
  });
  fxItems.push({ r: FX.sch1, t: 6400, d: 500, kind: 'wipe', cover: true }, { r: FX.sch2, t: 7100, d: 450, kind: 'fade' },
    { r: FX.mon, t: 7800, d: 300, kind: 'wipe', cover: true }, { r: FX.day, t: 8000, d: 250, kind: 'wipe', cover: true });
  /* the placeholder text in each empty box clears the moment its first entry starts */
  const fxCovers = [
    { r: [60, 166, 1085, 372], t: 0 }, { r: [60, 626, 1085, 726], t: 2350 }, { r: [60, 858, 1085, 958], t: 2950 },
    { r: [60, 1156, 1085, 1344], t: 4300 },
  ];
  /* adding the second school opens up room: everything below it slides down to make space */
  const LOWER = { y0: 1638, h: 428, shift: 140, t: 7000, d: 520 };
  const fxImg = new Image();
  fxImg.src = 'assets/proto/m09-body.jpg';
  const fxHost = byN['09'] && byN['09'].querySelector('.pf-fx');
  if (fxHost) {
    fxCovers.forEach((c) => {
      const [x0, y0, x1, y1] = c.r;
      const el = document.createElement('i');
      el.style.cssText = `left:${(x0 / FXS[0]) * 100}%;top:${(y0 / FXS[1]) * 100}%;width:${((x1 - x0) / FXS[0]) * 100}%;height:${((y1 - y0) / FXS[1]) * 100}%;background:#fff`;
      fxHost.appendChild(el);
      c.el = el;
    });
    const pc = (v, i) => `${(v / FXS[i]) * 100}%`;
    LOWER.cover = document.createElement('i');
    LOWER.cover.style.cssText = `left:0;top:${pc(LOWER.y0, 1)};width:100%;height:${pc(FXS[1] - LOWER.y0, 1)};background:#fff`;
    LOWER.el = document.createElement('i');
    LOWER.el.style.cssText = `left:0;top:${pc(LOWER.y0, 1)};width:100%;height:${pc(LOWER.h, 1)};opacity:1;background-image:url(../assets/proto/m09-base.jpg);background-size:100% ${(FXS[1] / LOWER.h) * 100}%;background-position:0 ${(LOWER.y0 / (FXS[1] - LOWER.h)) * 100}%`;
    fxHost.appendChild(LOWER.cover);
    fxHost.appendChild(LOWER.el);
    fxItems.forEach((it) => {
      const [x0, y0, x1, y1] = it.r, w = x1 - x0, h = y1 - y0;
      const el = document.createElement('i');
      el.style.cssText = `left:${(x0 / FXS[0]) * 100}%;top:${(y0 / FXS[1]) * 100}%;width:${(w / FXS[0]) * 100}%;height:${(h / FXS[1]) * 100}%;background-size:${(FXS[0] / w) * 100}% ${(FXS[1] / h) * 100}%;background-position:${(x0 / (FXS[0] - w)) * 100}% ${(y0 / (FXS[1] - h)) * 100}%`;
      if (it.cover) {
        const cv = document.createElement('i');
        cv.style.cssText = `left:${(x0 / FXS[0]) * 100}%;top:${(y0 / FXS[1]) * 100}%;width:${(w / FXS[0]) * 100}%;height:${(h / FXS[1]) * 100}%;background:#fff`;
        fxHost.appendChild(cv);
        it.cv = cv;
      }
      fxHost.appendChild(el);
      it.el = el;
    });
  }
  const backOut = (p) => { const c = 1.9; return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); };
  const fxRender = (time) => {
    if (!fxHost) return;
    const st = STEPS.find((q) => q.fxStart !== undefined);
    const lt = st ? time - st.fxStart : 0;
    fxCovers.forEach((c) => { c.el.style.opacity = lt >= c.t * FXK ? '1' : '0'; });
    const lp = Math.min(1, Math.max(0, (lt - LOWER.t * FXK) / (LOWER.d * FXK)));
    LOWER.cover.style.opacity = lp > 0 ? '1' : '0';
    LOWER.el.style.transform = `translateY(${ease(lp) * (LOWER.shift / LOWER.h) * 100}%)`;
    fxItems.forEach((it) => {
      const p = Math.min(1, Math.max(0, (lt - it.t * FXK) / (it.d * FXK)));
      const e = it.el.style;
      if (it.cv) it.cv.style.opacity = p > 0 ? '1' : '0';
      if (it.kind === 'wipe') { e.clipPath = `inset(0 ${(1 - ease(p)) * 100}% 0 0)`; e.opacity = p > 0 ? '1' : '0'; }
      else if (it.kind === 'fade') { e.opacity = String(p); e.transform = `translateY(${(1 - easeOut(p)) * 10}px)`; }
      else { e.opacity = String(Math.min(1, p * 2.2)); e.transform = `scale(${p > 0 ? 0.55 + 0.45 * backOut(p) : 0.55})`; }
    });
  };
  /* recording: the bar and timer run to 0:09 as a time-lapse, in about two seconds */
  const REC = { size: [1122, 1472], bar: [236, 1204, 1076, 1212], time: [236, 1238, 386, 1272], dur: 2100 };
  const recHost = byN['05r'] && byN['05r'].querySelector('.pf-fx');
  let recBar = null, recTime = null;
  if (recHost) {
    const box = (r, extra) => { const [x0, y0, x1, y1] = r; const e = document.createElement('i'); e.style.cssText = `left:${(x0 / REC.size[0]) * 100}%;top:${(y0 / REC.size[1]) * 100}%;width:${((x1 - x0) / REC.size[0]) * 100}%;height:${((y1 - y0) / REC.size[1]) * 100}%;opacity:1;${extra}`; recHost.appendChild(e); return e; };
    recBar = box(REC.bar, "background-image:url(../assets/proto/rec-bar.png);background-size:100% 100%");
    recTime = box(REC.time, "background-image:url(../assets/proto/rec-time.png);background-size:100% 1000%");
  }
  const recRender = (time) => {
    if (!recHost) return;
    const st = STEPS.find((q) => q.recStart !== undefined);
    const p = st ? Math.min(1, Math.max(0, (time - st.recStart) / REC.dur)) : 0;
    recBar.style.clipPath = `inset(0 ${(1 - p) * 100}% 0 0)`;
    recTime.style.backgroundPosition = `0 ${(Math.min(9, Math.floor(p * 9.999)) / 9) * 100}%`;
  };
  const maxScroll = (n) => (FR[n] ? Math.max(0, FR[n].h - VIEW_H) : 0);
  const resolveScroll = (n, v) => (v === 'max' ? maxScroll(n) : v);

  /* Targets are x, y in the original Figma frame, plus a zone:
     'b' body (scrolls), 'n' header and nav, 'f' footer buttons, 'p' a plain frame.
     `scroll` moves the dialog body (a number or 'max'); `click: false` is a hover only. */
  const STEPS = [
    { n: '01', cap: 'Start at your avatar', go: [{ x: 1343, y: 185 }] },
    { n: '02', cap: 'Click your picture to edit it', go: [{ x: 634, y: 256 }] },
    { n: '11', cap: 'No photo? Use your initials and a colour', go: [{ x: 783, y: 597 }] },
    { n: '17', cap: 'Preview it, then add it', go: [{ x: 1002, y: 696 }] },
    { n: '19', cap: 'Or upload a picture', go: [{ x: 338, y: 690 }] },
    { n: '13', cap: 'Choose a file', go: [{ x: 1163, y: 655 }] },
    { n: '14', cap: 'Crop and zoom, then add it', go: [{ x: 1002, y: 696 }] },
    { n: '03', cap: 'Add your pronouns', go: [{ x: 716, y: 520, z: 'b', swap: '03b' }], dwell: 700 },
    { n: '04', cap: 'Record how to say your name in one click', pre: { scroll: 'max', dur: 1500 }, go: [{ x: 581, y: 699, z: 'b', swap: '05r' }, { at: 'recEnd' }] },
    { n: '05', cap: 'Say your name (up to 10 seconds)', scroll0: 'max', go: [], dwell: 700 },
    { n: '06', cap: 'Saved. Play it back or redo it anytime', scroll0: 'max', go: [{ x: 364, y: 194, z: 's' }] },
    { n: '09', cap: 'Tell people about you: bio, skills, interests', go: [{ x: 800, y: 246, z: 's' }], dwell: 300 },
    { n: '09', cap: 'Share as much or as little as you like', pre: { dur: 8600, pans: [[3500, 4500, 460], [5600, 6500, 'max']], fill: true }, go: [{ x: 397, y: 227, z: 's' }] },
    { n: '10', cap: 'Privacy, in plain language', go: [{ x: 620, y: 520, z: 'b', click: false }, { x: 370, y: 162, z: 's', swap: 'c1' }] },
    { n: 'c1', cap: 'Contact details and work info', go: [], dwell: 1600 },
    { n: 'c1', cap: 'Pick an assistant from the directory', pre: { scroll: 480, dur: 1500 }, go: [{ x: 760, y: 780, z: 'b', swap: 'c1b' }, { x: 640, y: 911, z: 'b', swap: 'c1c' }, { x: 1031, y: 696, z: 's' }] },
    { n: '21', cap: 'Saved, and updated everywhere', go: [], dwell: 2600 },
  ];

  /* original frame coordinates -> screen coordinates (1366 x 768) */
  const toScreen = (n, g, scroll) => {
    const f = FR[n];
    if (!f || !g.z || g.z === 'p' || g.z === 's') return [g.x, g.y];
    let cut = 0;
    f.cuts.forEach(([a, b]) => { if (g.y >= b) cut += b - a; else if (g.y > a) cut += g.y - a; });
    return [g.x, g.y - cut + (DST_TOP - f.top) - scroll];
  };

  const START = { x: 1090, y: 330 };
  const PAUSE_BEFORE = 240, PAUSE_AFTER = 200, SETTLE = 520, DEFAULT_DWELL = 500, PRESS = 260;
  const ease = (p) => (p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
  const easeOut = (p) => 1 - Math.pow(1 - p, 3);

  /* compile the steps into one timeline */
  const imgAt = [], keys = [], panKeys = [], clicks = [];
  let T = 0, cx = START.x, cy = START.y, pan = 0;
  keys.push({ t: 0, x: cx, y: cy });
  panKeys.push({ t: 0, v: 0 });
  STEPS.forEach((s, i) => {
    s.start = T;
    imgAt.push({ t: T, n: s.n, i });
    panKeys.push({ t: T - 1, v: pan });
    pan = s.scroll0 !== undefined ? resolveScroll(s.n, s.scroll0) : 0;
    panKeys.push({ t: T, v: pan });
    keys.push({ t: T, x: cx, y: cy });
    T += SETTLE;
    if (s.pre) {
      /* a scroll on its own, with the cursor resting: the content glides, it never jumps */
      const K = s.pre.fill ? FXK : 1;
      const t0 = T;
      panKeys.push({ t: T, v: pan });
      if (s.pre.pans) {
        s.pre.pans.forEach(([a, b, v]) => {
          panKeys.push({ t: t0 + a * K, v: pan });
          pan = resolveScroll(s.n, v);
          panKeys.push({ t: t0 + b * K, v: pan });
        });
        T += s.pre.dur * K;
        panKeys.push({ t: T, v: pan });
      } else {
        T += s.pre.dur;
        pan = resolveScroll(s.n, s.pre.scroll);
        panKeys.push({ t: T, v: pan });
      }
      if (s.pre.fill) s.fxStart = t0;
      T += 260;
    }
    s.go.forEach((g, k) => {
      if (g.at === 'recEnd') {
        /* the stop click lands exactly when the timer reaches 0:09 */
        keys.push({ t: T, x: cx, y: cy });
        T = Math.max(T, s.recStart + REC.dur);
        keys.push({ t: T, x: cx, y: cy });
        panKeys.push({ t: T, v: pan });
        clicks.push({ t: T, zoom: !!s.zoom });
        T += k === s.go.length - 1 ? 160 : PAUSE_AFTER;
        return;
      }
      const nextPan = g.scroll !== undefined ? resolveScroll(s.n, g.scroll) : pan;
      const [gx, gy] = toScreen(s.n, g, nextPan);
      const dist = Math.hypot(gx - cx, gy - cy);
      const d = Math.max(700, Math.min(1500, 520 + dist * 1.25));
      keys.push({ t: T, x: cx, y: cy });
      panKeys.push({ t: T, v: pan });
      T += d;
      keys.push({ t: T, x: gx, y: gy, arc: dist });
      cx = gx; cy = gy;
      pan = nextPan;
      panKeys.push({ t: T, v: pan });
      T += PAUSE_BEFORE;
      const isLast = k === s.go.length - 1;
      if (g.click !== false) clicks.push({ t: T, zoom: !!s.zoom });
      if (g.swap) imgAt.push({ t: T + 140, n: g.swap, i });
      if (g.swap === '05r') s.recStart = T + 140;
      T += isLast ? 160 : PAUSE_AFTER;
    });
    T += s.dwell || (s.go.length ? 0 : DEFAULT_DWELL);
    s.end = T;
  });
  /* glide back to the start so the loop does not jump */
  keys.push({ t: T, x: cx, y: cy });
  T += 800;
  keys.push({ t: T, x: START.x, y: START.y });
  const TOTAL = T + 200;
  panKeys.push({ t: TOTAL, v: pan });

  /* chapter dots */
  STEPS.forEach((s, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', `Step ${i + 1}: ${s.cap}`);
    b.style.backgroundImage = `url(assets/proto/th/${String(i + 1).padStart(2, '0')}.jpg)`; b.title = s.cap; b.innerHTML = `<i>${i + 1}</i>`;
    /* jumping to a step shows it and leaves the video paused; only the play button resumes */
    b.addEventListener('click', () => { poster = false; pause(true); root.classList.add('is-started'); seek(s.start + SETTLE); });
    dotsEl.appendChild(b);
  });
  const dots = [...dotsEl.children];

  let t = 0, playing = false, last = 0, visible = false, userPaused = false, poster = true;
  let curImg = null, curStep = -1, lastCap = '';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const sample = (list, time, get) => {
    let a = list[0];
    for (let i = 0; i < list.length; i++) { if (list[i].t <= time) a = list[i]; else break; }
    const b = list.find((k) => k.t > time) || a;
    if (a === b || b.t === a.t) return { a, b, p: 1 };
    return { a, b, p: ease((time - a.t) / (b.t - a.t)) };
  };

  const cursorAt = (time) => {
    const { a, b, p } = sample(keys, time);
    let x = a.x + (b.x - a.x) * p, y = a.y + (b.y - a.y) * p;
    /* a gentle arc, so the hand travels like a hand and not a ruler */
    if (b.arc && a !== b) {
      const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
      const bow = Math.sin(Math.PI * p) * Math.min(60, b.arc * 0.09);
      x += (-dy / len) * bow; y += (dx / len) * bow;
    }
    return [x, y];
  };
  const ZOOM = 0.1;
  const smooth = (p) => { p = Math.min(1, Math.max(0, p)); return p * p * (3 - 2 * p); };
  const focusAt = (time) => {
    let f = 0;
    for (let i = 0; i < clicks.length; i++) {
      if (!clicks[i].zoom) continue;
      const dt = time - clicks[i].t;
      const e = dt < 0 ? smooth((dt + 1500) / 1300) : smooth(1 - (dt - 600) / 1300);
      if (e > f) f = e;
    }
    return f;
  };
  const panAt = (time) => { const { a, b, p } = sample(panKeys, time); return a.v + (b.v - a.v) * p; };

  const setFrame = (n) => {
    const el = byN[n];
    if (el === curImg) return;
    imgs.forEach((im) => { if (im !== el && im !== curImg) im.classList.remove('prev', 'on'); });
    if (curImg) { curImg.classList.remove('on'); curImg.classList.add('prev'); }
    el.classList.remove('prev');
    el.classList.add('on');
    curImg = el;
  };

  const render = () => {
    let n = imgAt[0].n, si = 0;
    for (let i = 0; i < imgAt.length; i++) { if (imgAt[i].t <= t) { n = imgAt[i].n; si = imgAt[i].i; } else break; }
    setFrame(n);
    const k = stage.clientWidth / W;
    const sc = panAt(t);
    fxRender(t);
    recRender(t);
    if (curImg._strip) {
      curImg._strip.style.transform = `translate3d(0, ${-sc * k}px, 0)`;
      if (curImg._fx) curImg._fx.style.transform = `translate3d(0, ${-sc * k}px, 0)`;
      const h = FR[curImg.dataset.n].h;
      curImg._thumb.style.top = `${Math.min(100 - (VIEW_H / h) * 100, (sc / h) * 100)}%`;
      curImg._thumb.style.height = `${(VIEW_H / h) * 100}%`;
    }
    if (si !== curStep) {
      curStep = si;
      capEl.textContent = STEPS[si].cap;
      capEl.classList.remove('is-new'); void capEl.offsetWidth; capEl.classList.add('is-new');
      capEl.dataset.step = `${si + 1} / ${STEPS.length}`;
      dots.forEach((d, i) => { d.classList.toggle('is-on', i === si); d.classList.toggle('is-done', i < si); });
    }
    const [x, y] = cursorAt(t);
    let press = 0, r = -1;
    for (let i = 0; i < clicks.length; i++) {
      const dt = t - clicks[i].t;
      if (dt >= 0 && dt < PRESS) press = Math.max(press, Math.sin((dt / PRESS) * Math.PI));
      if (dt >= 0 && dt < 700) r = dt / 700;
    }
    cursor.style.transform = `translate3d(${x * k}px, ${y * k}px, 0)`;
    /* a short comet tail that only shows while the hand is travelling */
    for (let i = 0; i < TRAIL; i++) {
      const [tx, ty] = cursorAt(Math.max(0, t - (i + 1) * 38));
      const sp = Math.min(1, Math.hypot(x - tx, y - ty) / (14 * (i + 1)));
      trail[i].style.transform = `translate3d(${tx * k}px, ${ty * k}px, 0) translate(-50%, -50%) scale(${(1 - i / TRAIL) * 0.9})`;
      trail[i].style.opacity = String(sp * 0.3 * (1 - i / TRAIL));
    }
    /* the camera eases in on each click and settles back out afterwards */
    const w = stage.clientWidth, h = stage.clientHeight;
    const z = 1 + ZOOM * focusAt(t);
    const fx = Math.min(Math.max(x * k, w * 0.12), w * 0.88), fy = Math.min(Math.max(y * k, h * 0.12), h * 0.88);
    const mix = Math.min(1, (z - 1) / ZOOM) * 0.62;
    const cxm = w / 2 + (fx - w / 2) * mix, cym = h / 2 + (fy - h / 2) * mix;
    const tx0 = Math.min(0, Math.max(w - w * z, w / 2 - cxm * z)), ty0 = Math.min(0, Math.max(h - h * z, h / 2 - cym * z));
    cam.style.transform = `translate3d(${tx0}px, ${ty0}px, 0) scale(${z})`;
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
    btn.setAttribute('aria-label', 'Pause the prototype');
    last = performance.now();
    requestAnimationFrame(frame);
  };
  const pause = (byUser) => {
    playing = false;
    if (byUser) userPaused = true;
    root.classList.remove('is-playing');
    btn.setAttribute('aria-label', 'Play the prototype');
  };
  const seek = (time) => { t = time; render(); };

  btn.addEventListener('click', () => (playing ? pause(true) : play()));
  /* clicking the video toggles it: pause while playing, play again when paused */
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

  /* load and decode every frame up front, so nothing hitches when a frame first appears */
  let loaded = null;
  const loadAll = () => {
    if (loaded) return loaded;
    loaded = Promise.all([fxImg.decode ? fxImg.decode().catch(() => {}) : null, ...[...stage.querySelectorAll('img')].map((im) => {
      if (im.dataset.src) { im.src = im.dataset.src; delete im.dataset.src; }
      return (im.decode ? im.decode() : Promise.resolve()).catch(() => {});
    })]);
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

  /* small hook for checking click targets */
  /* before the first play, rest on the pronouns step (step 8) */
  t = STEPS[7].end - 120;
  root._proto = { seek, clicks, STEPS, render, loadAll, cursorAt, panAt, FR };
  render();
})();
