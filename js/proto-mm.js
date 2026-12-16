/* Researcher Critique walkthrough: the real Figma screens, an animated cursor and a small control bar.
   One clock (t) drives everything, so play, pause, replay and jumping to a step stay in sync.
   Cursor positions are in the 1920 x 1080 Figma frame. */
(() => {
  const root = document.querySelector('[data-proto-mm]');
  if (!root) return;

  const W = 1920;
  const stage = root.querySelector('.proto__stage');
  const cam = root.querySelector('.proto__cam');
  const cursor = root.querySelector('.proto__cursor');
  const hand = root.querySelector('.proto__hand');
  const ring = root.querySelector('.proto__ring');
  const capEl = root.querySelector('.proto__cap');
  const dotsEl = root.querySelector('.proto__dots');
  const fill = root.querySelector('.proto__fill');
  const btn = root.querySelector('.proto__btn');
  const imgs = [...cam.querySelectorAll('[data-n]')];
  const byN = Object.fromEntries(imgs.map((i) => [i.dataset.n, i]));
  const fxLayer = document.createElement('div'); fxLayer.className = 'mm-fx'; cam.insertBefore(fxLayer, cursor);

  /* `go` is where the hand moves or clicks (click: false is a hover). `at: 'scroll'` glides the report while the hand rests.
     `frameAt: 'arrive'` swaps the screen the moment the hand reaches its target, so a hover only starts once the hand is there. */
  const ART_META = {"a05":{"panel":{"x":692,"y":40,"w":1228,"h":1040},"lines":[{"src":"a05-l1.png","x":754.0,"y":422.7,"w":470.7,"h":52.0},{"src":"a05-l2.png","x":756.0,"y":502.0,"w":527.3,"h":65.3},{"src":"a05-l3.png","x":754.0,"y":581.3,"w":222.7,"h":54.7}]}};
  const TYPE_MS = 1750;
  const BG = '#fafafa';
  const dotFx = (x, y, t0 = 0) => ({ type: 'ring', at: [x, y], t0 });
  const shim = (x, y, w, h, extra = {}) => Object.assign({ type: 'shimmer', rect: [x, y, w, h], t0: 0 }, extra);
  const rvl = (x, y, w, h, t0, dur, extra = {}) => Object.assign({ type: 'reveal', rect: [x, y, w, h], t0, dur, bg: BG }, extra);
  const STEPS = [
    { n: '01', cap: 'Starts on Auto. Open the model picker', go: [{ x: 1735, y: 85 }] },
    { n: '02', cap: 'Critique is on: GPT writes, Claude refines', go: [{ x: 1390, y: 394 }], dwell: 200 },
    { n: 'T', cap: 'Ask for a report like you normally would', type: true, go: [], dwell: TYPE_MS + 500 },
    { n: '03', cap: 'Hit send', go: [{ x: 1458, y: 433 }] },
    { n: '04', cap: 'Researcher gets to work', go: [], dwell: 1700, fx: [dotFx(701, 360), shim(714, 348, 170, 26)] },
    { n: '05', cap: 'GPT writes the first draft', go: [], dwell: 2400, fx: [dotFx(701, 364), shim(714, 352, 270, 26), rvl(714, 378, 520, 56, 500, 1100)] },
    { n: '06', cap: 'Watch it search and reason', go: [], dwell: 2460, settleTo: 2300, tl: { rows: [['r1', 200], ['r2', 900], ['r3', 1600]] }, fx: [dotFx(701, 352), shim(714, 340, 150, 26)] },
    { n: '06', cap: 'Then Claude reviews the draft', go: [], dwell: 2860, settleTo: 2500, tl: { rows: [['r4', 700], ['r5', 1700]], done: [['r3', 150]], status: 1700 }, fx: [dotFx(701, 352), shim(714, 340, 150, 26, { b: 1700 }), shim(714, 340, 210, 26, { a: 1700 })] },
    { n: 'PG', cap: '82 steps done. Collapse them and read the report', go: [{ x: 943, y: 352 }], dwell: 2300, settleTo: 1500, tl: { rows: [['r6', 300]], done: [['r5', 0]], end: true }, pg: { collapse: [140, 1100], fadeA: [900, 500] } },
    { n: 'PG', cap: 'Written by GPT o3, reviewed by Claude and Grok', go: [], dwell: 2000, pg: { scroll: [100, 1000, 397] } },
    { n: 'PG', cap: 'Hover the header to see why there\'s more than one model', frameAt: 'arrive', go: [{ x: 1345, y: 268, click: false }], dwell: 2400, pg: { hv: 'd', ev: 'why', bv: 'd', eh: 88 } },
    { n: 'PG', cap: 'Hover GPT o3 to see what it wrote', frameAt: 'arrive', go: [{ x: 736, y: 291, click: false }], dwell: 2600, pg: { hv: 'g', ev: 'gpt', bv: 'g', eh: 86 } },
    { n: 'PG', cap: 'Same for Claude, and what it refined', frameAt: 'arrive', go: [{ x: 757, y: 291, click: false }], dwell: 2400, pg: { hv: 'c', ev: 'cl', bv: 'c', eh: 88 } },
    { n: 'PG', cap: 'Expand the header to see who did what', go: [{ x: 1488, y: 278 }], dwell: 2800, pg: { hv: 'e', ev: 'exp', bv: 'd', eh: 578, dur: 800, after: true } },
    { n: 'PG', cap: 'Turn the report into a PowerPoint', go: [{ x: 1400, y: 560, click: false }, { at: 'scroll', dur: 2600 }, { x: 891, y: 749 }], dwell: 200 },
    { n: 'N0', cap: 'Researcher builds the slides', go: [], dwell: 1500, fx: [dotFx(695, 184), shim(708, 172, 170, 26)] },
    { n: 'N1', cap: 'The deck\'s ready, made by Claude. Open it', go: [{ x: 1040, y: 470 }], dwell: 300 },
    { n: 'N2', cap: 'It opens beside the chat', go: [], dwell: 1100 },
    { n: 'N3', cap: 'Ready to read, credited to Claude', go: [], dwell: 2200, deck: 'a05' },
  ];
  const POSTER = 11; /* before the first play, rest on the finished report with GPT o3 hovered (step 12) */

  /* ── the prompt box fills in line by line, growing as the text wraps ── */
  const TY = {
    t: [[200, 700], [800, 1330], [1430, 1750]],                        /* when each line types, ms after the step starts */
    grow: [[700, 800], [1330, 1430]],                                  /* when the box opens one more line */
    /* where each glyph ends in the line images (1.5 px per frame px), and how long each takes to type */
    ...{"ends":[[36,45,57,68,78,90,108,126,140,160,175,184,196,209,222,235,246,251,264,276,291,303,313,326,337,347,358,371,387,399,413,427,444,464,477,500,504,532,547,561,574,579,590,613,623,627,640,644,658,672,694,708,722,728,733,748,757,761,773,787,799,804,817,831,845,862,870,879,891,903,912,924,934,946,959,977,989,1001,1009,1014,1029,1042,1053,1069,1082,1094,1107],[32,43,64,75,87,100,112,122,135,148,162,176,181,201,213,225,240,244,257,271,277,290,304,316,320,337,350,365,379,393,402,410,415,429,442,462,474,479,493,506,519,531,544,548,567,580,592,598,611,621,626,637,641,660,673,687,706,725,738,751,764,769,780,792,809,821,842,863,875,897,901,920,932,943,956,966,978,993,1005,1019,1034,1046,1060,1074,1091,1102,1113],[39,51,55,61,71,86,95,107,120,133,139,150,163,176,181,201,213,217,231,245,258,270,282,291,306,317,328,341,354,359,378,391,405,423,436,442,451,462,477,482,495,510,523,532,548,561,573,583,587,601,615,640,645,654,666,684,692,703,716,728,741,756,761,775,789,798,807,812]],"w":[[1.09,0.91,1.229,1.049,0.869,1.188,1.008,0.827,1.147,0.966,0.786,1.106,0.925,1.245,1.064,0.884,1.204,1.023,0.843,1.162,0.982,0.802,1.121,0.941,0.76,1.08,0.899,1.219,1.973,0.858,1.178,0.997,0.817,1.137,0.956,0.776,1.095,1.738,1.235,1.054,0.874,1.193,1.013,1.582,1.152,0.972,0.791,1.111,0.93,0.75,2.032,0.889,1.209,1.028,0.848,1.168,0.987,0.807,2.14,0.946,0.765,1.085,0.905,1.224,1.044,0.863,1.183,1.003,0.822,1.142,0.961,0.781,1.101,0.92,1.24,2.013,0.879,1.198,1.018,0.838,1.157,0.977,0.796,1.116,0.936,0.755,1.075],[0.93,0.75,2.032,0.889,1.209,1.028,0.848,1.168,0.987,0.807,1.126,0.946,0.765,2.062,0.905,1.224,1.044,0.863,1.183,1.003,0.822,1.142,0.961,0.781,1.101,1.748,1.24,1.059,0.879,1.198,1.018,0.838,1.157,0.977,0.796,2.12,0.936,0.755,1.075,0.894,1.214,1.034,0.853,1.173,1.885,0.812,1.131,0.951,0.771,1.09,0.91,1.229,1.049,1.65,1.188,1.008,1.572,2.179,0.966,0.786,1.106,0.925,1.245,1.064,0.884,1.204,1.023,0.843,1.162,0.982,0.802,2.13,0.941,0.76,1.08,0.899,1.219,1.039,0.858,1.178,0.997,0.817,1.137,0.956,0.776,1.095,0.915],[0.771,1.09,0.91,1.229,1.049,0.869,1.188,1.008,0.827,1.147,0.966,0.786,1.106,0.925,1.245,2.022,0.884,1.204,1.023,0.843,1.162,0.982,0.802,1.121,0.941,0.76,1.08,0.899,1.219,1.039,1.631,1.178,0.997,1.552,1.137,0.956,0.776,1.095,0.915,1.235,1.054,0.874,1.193,1.013,0.832,1.152,0.972,0.791,1.111,0.93,0.75,1.07,0.889,1.209,1.028,1.611,1.168,0.987,0.807,1.126,0.946,0.765,1.085,0.905,1.224,1.044,0.863,1.183]],"first":[24,23,23]},
  };
  /* time (0..1 of the line) at which each glyph has been typed */
  TY.cum = TY.w.map((ws) => { const s = ws.reduce((x, y) => x + y, 0); let c = 0; return ws.map((v) => (c += v) / s); });
  const D = (v, axis) => `${(v / (axis === 'x' ? 1920 : 1080)) * 100}%`;
  const tyFrame = byN['T'];
  const ty = { els: null };
  if (tyFrame) {
    const mk = (cls, src, x, y, w, h) => {
      const i = document.createElement('img');
      i.className = cls; i.dataset.src = src; i.alt = ''; i.decoding = 'async';
      i.style.cssText = `left:${D(x, 'x')};width:${D(w, 'x')};height:${D(h, 'y')};top:${D(y, 'y')}`;
      tyFrame.appendChild(i); return i;
    };
    ty.low = mk('mmf-p', 'assets/mm/mm-comp-low.jpg', 640, 437, 920, 595);
    ty.top = mk('mmf-p', 'assets/mm/mm-comp-top.png', 690, 296, 824, 52);
    ty.mid = [0, 1].map((i) => mk('mmf-p mmf-clip', 'assets/mm/mm-comp-mid.png', 690, 348 + 24 * i, 824, 24));
    ty.bot = mk('mmf-p', 'assets/mm/mm-comp-bot.png', 690, 348, 824, 89);
    ty.txt = [1, 2, 3].map((k) => mk('mmf-p mmf-txt', `assets/mm/mm-line${k}.png`, 716, 324 + 24 * (k - 1), 772, 24));
    ty.caret = document.createElement('i'); ty.caret.className = 'mmf-caret';
    ty.caret.style.cssText = `width:${D(2, 'x')};height:${D(22, 'y')}`;
    tyFrame.appendChild(ty.caret);
  }
  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  const typeRender = (lt) => {
    if (!ty.low) return;
    const g1 = clamp01((lt - TY.grow[0][0]) / (TY.grow[0][1] - TY.grow[0][0]));
    const g2 = clamp01((lt - TY.grow[1][0]) / (TY.grow[1][1] - TY.grow[1][0]));
    const gs = [ease(g1), ease(g2)];
    ty.mid.forEach((m, i) => { m.style.height = D(24 * gs[i], 'y'); });
    const by = 348 + 24 * (gs[0] + gs[1]);
    ty.bot.style.top = D(by, 'y');
    ty.low.style.top = D(by + 89, 'y');
    /* the line image is revealed one whole glyph at a time, and the caret sits just after the last glyph */
    let caretX = 716 + TY.first[0] / 1.5 - 2.5, caretY = 324, typing = false;
    for (let k = 0; k < 3; k++) {
      const [a, b] = TY.t[k];
      const p = clamp01((lt - a) / (b - a));
      let n = 0; while (n < TY.cum[k].length && TY.cum[k][n] <= p) n++;      /* glyphs typed so far */
      const edge = n > 0 ? TY.ends[k][n - 1] + 2 : 0;                       /* in line-image px */
      ty.txt[k].style.clipPath = `inset(0 ${(1 - edge / 1158) * 100}% 0 0)`;
      if (lt >= a) { caretX = 716 + (n > 0 ? edge + 1.5 : TY.first[k] - 3.5) / 1.5; caretY = 324 + 24 * k; }
      if (lt >= a && lt < b) typing = true;
    }
    ty.caret.style.left = D(caretX, 'x'); ty.caret.style.top = D(caretY + 1, 'y');
    ty.caret.style.opacity = typing || Math.floor(lt / 520) % 2 === 0 ? '1' : '0';
  };

  const START = { x: 1500, y: 560 };
  const PAUSE_BEFORE = 240, SETTLE = 640, PRESS = 260;
  const ease = (p) => (p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
  const easeOut = (p) => 1 - Math.pow(1 - p, 3);

  /* compile the steps into one timeline */
  const imgAt = [], keys = [], clicks = [];
  let T = 0, cx = START.x, cy = START.y;
  keys.push({ t: 0, x: cx, y: cy });
  STEPS.forEach((s, i) => {
    s.start = T;
    if (s.frameAt !== 'arrive') imgAt.push({ t: T, n: s.n, i });
    keys.push({ t: T, x: cx, y: cy });
    T += SETTLE;
    if (s.type) s.typeStart = T;
    s.go.forEach((g, k) => {
      if (g.at === 'scroll') {
        keys.push({ t: T, x: cx, y: cy });
        s.scrollA = T; T += g.dur; s.scrollB = T;
        keys.push({ t: T, x: cx, y: cy });
        T += 160;
        return;
      }
      const dist = Math.hypot(g.x - cx, g.y - cy);
      const d = Math.max(700, Math.min(1500, 520 + dist * 0.9));
      keys.push({ t: T, x: cx, y: cy });
      T += d;
      keys.push({ t: T, x: g.x, y: g.y, arc: dist });
      cx = g.x; cy = g.y;
      T += PAUSE_BEFORE;
      if (s.frameAt === 'arrive' && k === 0) { imgAt.push({ t: T - 120, n: s.n, i }); s.show = T - 120; }
      if (g.click !== false) { clicks.push({ t: T }); if (s.clickT === undefined) s.clickT = T; }
      T += k === s.go.length - 1 ? 160 : 200;
    });
    T += s.dwell || (s.go.length ? 0 : 500);
    s.end = T;
  });
  /* glide back to the start so the loop does not jump */
  keys.push({ t: T, x: cx, y: cy });
  T += 800;
  keys.push({ t: T, x: START.x, y: START.y });
  const TOTAL = T + 200;

  /* chapter dots */
  STEPS.forEach((s, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', `Step ${i + 1}: ${s.cap}`);
    b.style.backgroundImage = `url(assets/mm/th/${String(i + 1).padStart(2, '0')}.jpg)`; b.title = s.cap; b.innerHTML = `<i>${i + 1}</i>`;
    /* jumping to a step shows it and leaves the video paused; only the play button resumes */
    b.addEventListener('click', () => { poster = false; pause(true); root.classList.add('is-started'); seek(s.show !== undefined ? s.show + (s.afterShow || 200) : s.start + Math.min(s.settle || SETTLE, Math.max(SETTLE, s.end - s.start - 120))); });
    dotsEl.appendChild(b);
  });
  const dots = [...dotsEl.children];

  let t = 0, playing = false, last = 0, visible = false, userPaused = false, poster = true;
  let curImg = null, curStep = -1;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const cursorAt = (time) => {
    let a = keys[0];
    for (let i = 0; i < keys.length; i++) { if (keys[i].t <= time) a = keys[i]; else break; }
    const b = keys.find((k) => k.t > time) || a;
    if (a === b || b.t === a.t) return [a.x, a.y];
    const p = ease((time - a.t) / (b.t - a.t));
    let x = a.x + (b.x - a.x) * p, y = a.y + (b.y - a.y) * p;
    /* a gentle arc, so the hand travels like a hand and not a ruler */
    if (b.arc) {
      const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
      const bow = Math.sin(Math.PI * p) * Math.min(60, b.arc * 0.09);
      x += (-dy / len) * bow; y += (dx / len) * bow;
    }
    return [x, y];
  };

  const setFrame = (n) => {
    const el = byN[n];
    if (el === curImg) return;
    imgs.forEach((im) => { if (im !== el && im !== curImg) im.classList.remove('prev', 'on'); });
    if (curImg) { curImg.classList.remove('on'); curImg.classList.add('prev'); }
    el.classList.remove('prev');
    el.classList.add('on');
    curImg = el;
  };

  /* ── in-design animation: reveals, shimmer, pulsing status dots, panel and title entrances ── */
  const pc = (v, axis) => `${(v / (axis === 'x' ? 1920 : 1080)) * 100}%`;
  const place = (el, r) => { el.style.left = pc(r[0], 'x'); el.style.top = pc(r[1], 'y'); el.style.width = pc(r[2], 'x'); el.style.height = pc(r[3], 'y'); };
  const FX = [];
  const TLM = {"r1":{"src":"tl-r1.png","x":723.33,"y":388.0,"w":772.0,"h":52.67},"r2":{"src":"tl-r2.png","x":723.33,"y":448.0,"w":772.0,"h":72.67},"r3a":{"src":"tl-r3a.png","x":723.33,"y":530.67,"w":772.0,"h":86.0},"r3c":{"src":"tl-r3c.png","x":723.33,"y":530.67,"w":772.0,"h":86.0},"r4":{"src":"tl-r4.png","x":723.33,"y":624.67,"w":772.0,"h":73.33},"r5a":{"src":"tl-r5a.png","x":723.33,"y":706.0,"w":772.0,"h":72.0},"r5c":{"src":"tl-r5c.png","x":723.33,"y":706.0,"w":772.0,"h":72.0},"r6":{"src":"tl-r6.png","x":723.33,"y":786.0,"w":772.0,"h":72.67},"Y0":374.7,"status2":{"src":"tl-status2.png","x":696.0,"y":338.0,"w":234.0,"h":32.0},"cover":{"src":"tl-cover.png","x":640.0,"y":898.67,"w":920.0,"h":181.33}};
  const spr = (m) => { const i = document.createElement('img'); i.dataset.src = `assets/mm/${m.src}`; i.alt = ''; i.decoding = 'async'; place(i, [m.x, m.y, m.w, m.h]); i.style.display = 'none'; fxLayer.append(i); return i; };
  const tlStatus = spr(TLM.status2);
  STEPS.forEach((s) => {
    (s.fx || []).forEach((f) => {
      const o = { s, f, end: f.type === 'reveal' ? f.t0 + f.dur : 0 };
      if (f.type === 'reveal') {
        o.el = document.createElement('i'); o.el.className = 'mmx-cover'; place(o.el, f.rect);
        o.el.style.background = f.bg;
        o.edge = document.createElement('i'); o.edge.className = 'mmx-edge'; place(o.edge, [f.rect[0], f.rect[1], f.rect[2], 26]);
        o.edge.style.background = `linear-gradient(to top, ${f.bg}, rgba(250,250,250,0))`;
        fxLayer.append(o.el, o.edge);
      } else if (f.type === 'ring') {
        o.el = document.createElement('i'); o.el.className = 'mmx-ring'; place(o.el, [f.at[0] - 7, f.at[1] - 7, 14, 14]); fxLayer.append(o.el);
      } else if (f.type === 'shimmer') {
        o.el = document.createElement('i'); o.el.className = 'mmx-shim'; place(o.el, f.rect);
        o.in = document.createElement('i'); o.el.append(o.in); fxLayer.append(o.el);
      }
      FX.push(o);
    });
    s.settle = Math.max(SETTLE, s.settleTo || 0, ...(s.fx || []).map((f) => (f.type === 'reveal' ? f.t0 + f.dur + 120 : 0)));
  });
  /* ── chain of thought: one box that only grows downward. Each thought is added at the bottom and nothing already drawn is redrawn ── */
  const TL_X = 720.7, TL_W = 776.7, TL_H = 520, TL_Y = TLM.Y0, TL_SHIFT = 45, TL_GROW = 520;
  const TL_ORDER = ['r1', 'r2', 'r3', 'r4', 'r5', 'r6'];
  const TL_BOX = document.createElement('i'); TL_BOX.className = 'mmx-tl';
  TL_BOX.style.left = pc(TL_X, 'x'); TL_BOX.style.width = pc(TL_W, 'x');
  const TL_IN = document.createElement('div'); TL_IN.className = 'mmx-in'; TL_IN.style.aspectRatio = `${TL_W} / ${TL_H}`; TL_BOX.append(TL_IN);
  const TLR = {}, TL_BOT = {};
  Object.keys(TLM).filter((k) => /^r\d/.test(k)).forEach((k) => {
    const m = TLM[k], i = document.createElement('img');
    i.dataset.src = `assets/mm/${m.src}`; i.alt = ''; i.decoding = 'async'; i.className = 'mmx-row';
    i.style.cssText = `left:${((m.x - TL_X) / TL_W) * 100}%;top:${((m.y - TL_Y) / TL_H) * 100}%;width:${(m.w / TL_W) * 100}%;height:${(m.h / TL_H) * 100}%`;
    TL_IN.append(i); TLR[k] = i;
    const key = k.replace(/[ac]$/, '');
    TL_BOT[key] = Math.max(TL_BOT[key] || 0, m.y + m.h + 19.7 - TL_Y);
  });
  const TL_COVER = spr(TLM.cover);
  fxLayer.append(TL_BOX, TL_COVER);
  const TLE = { ap: {}, done: {}, status: 1e9, end: 1e9 };
  STEPS.forEach((s) => {
    const q = s.tl; if (!q) return;
    (q.rows || []).forEach(([k, r]) => { TLE.ap[k] = s.start + r; });
    (q.done || []).forEach(([k, r]) => { TLE.done[k] = s.start + r; });
    if (q.status !== undefined) TLE.status = s.start + q.status;
    if (q.end) TLE.end = s.start;
  });
  /* collapse of the chain of thought and the crossfade of its header, both driven by the PG step */
  const pgInfo = { collT: 1e9, collD: 1, fadeT: 1e9, fadeD: 1 };
  STEPS.forEach((s) => {
    if (!s.pg) return;
    if (s.pg.collapse) { pgInfo.collT = (s.clickT !== undefined ? s.clickT : s.start) + s.pg.collapse[0]; pgInfo.collD = s.pg.collapse[1]; }
    if (s.pg.fadeA) { pgInfo.fadeT = s.start + s.pg.fadeA[0]; pgInfo.fadeD = s.pg.fadeA[1]; }
  });
  const pgCollapse = (time) => ease(clamp01((time - pgInfo.collT) / pgInfo.collD));
  const pgFadeA = (time) => ease(clamp01((time - pgInfo.fadeT) / pgInfo.fadeD));
  const tlRender = (time, k) => {
    const cc = pgCollapse(time);
    const live = time >= TLE.ap.r1 && cc < 1;
    TL_BOX.style.display = live ? 'block' : 'none';
    const fa = pgFadeA(time);
    tlStatus.style.display = time >= TLE.status && fa < 1 ? 'block' : 'none';
    tlStatus.style.opacity = String(1 - fa);
    TL_COVER.style.display = 'none';
    if (!live) return;
    let from = 0, h = 0;
    TL_ORDER.forEach((key) => {
      const a = TLE.ap[key], to = TL_BOT[key];
      if (time >= a) h = from + (to - from) * easeOut(clamp01((time - a) / TL_GROW));
      from = to;
    });
    TL_BOX.style.top = pc(TL_Y, 'y');
    TL_BOX.style.height = pc(h * (1 - cc), 'y');
    TL_BOX.style.opacity = String(1 - clamp01((cc - 0.6) / 0.4));
    TL_ORDER.forEach((key) => {
      const p = clamp01((time - TLE.ap[key]) / 380);
      const done = TLE.done[key] !== undefined && time >= TLE.done[key];
      const pair = TLR[key] ? [TLR[key]] : [TLR[key + 'a'], TLR[key + 'c']];
      pair.forEach((el, n) => {
        el.style.display = pair.length === 1 || (n === 1) === done ? 'block' : 'none';
        el.style.opacity = String(p);
        el.style.transform = `translate3d(0, ${(1 - easeOut(p)) * 6 * k}px, 0)`;
      });
    });
  };
  /* composed deck frames: the chat stays, the panel slides in, then the title lines write themselves on */
  const DECK = {};
  const dm = ART_META;
  STEPS.filter((q) => q.deck).forEach((s) => {
    const host = byN[s.n]; const m = dm[s.deck];
    const mk = (src, r) => { const i = document.createElement('img'); i.dataset.src = src; i.alt = ''; i.decoding = 'async'; place(i, r); i.className = 'mmx-spr'; host.appendChild(i); return i; };
    const d = { s, panel: mk(`assets/mm/${s.deck}-panel.jpg`, [m.panel.x, m.panel.y, m.panel.w, m.panel.h]), lines: m.lines.map((l) => mk(`assets/mm/${l.src}`, [l.x, l.y, l.w, l.h])) };
    DECK[s.n] = d; s.settle = 2300;
  });
  const deckRender = (time) => {
    Object.values(DECK).forEach((d) => {
      const r = time - d.s.start;
      const pp = clamp01((r - 80) / 800);
      d.panel.style.opacity = String(pp);
      d.panel.style.transform = `translate3d(${(1 - easeOut(pp)) * 7}%, 0, 0)`;
      d.lines.forEach((l, i) => {
        const p = clamp01((r - 780 - i * 260) / 620);
        l.style.opacity = p > 0 ? '1' : '0';
        l.style.clipPath = `inset(0 ${(1 - ease(p)) * 100}% 0 0)`;
        l.style.transform = `translate3d(0, ${(1 - easeOut(p)) * 14}px, 0)`;
      });
    });
  };
  /* ── the finished report: one page that collapses, scrolls and changes header as the hand moves, so nothing cuts or refreshes ──
     Units are 2x design pixels (the page images are 1620 wide). It sits in a window over the chat column of the shell frame. */
  const PGU = { x: 80, top: -9, boxH: 842, win: [1296, 268, 1904, 1472], hdrH: 124, SC1: 397, SCEND: 2839 };
  const PGS = STEPS.filter((q) => q.pg);
  const PGH = byN['PG'];
  const pgd = { ready: false };
  if (PGH) {
    const w = document.createElement('div'); w.className = 'pgw';
    w.style.cssText = `left:${(PGU.win[0] / 3840) * 100}%;top:${(PGU.win[1] / 2160) * 100}%;width:${(PGU.win[2] / 3840) * 100}%;height:${(PGU.win[3] / 2160) * 100}%`;
    const img = (src, par) => { const i = document.createElement('img'); i.dataset.src = `assets/mm/${src}`; i.alt = ''; i.decoding = 'async'; i.className = 'pgi'; (par || w).append(i); return i; };
    const clip = () => { const d = document.createElement('div'); d.className = 'pgc'; w.append(d); return d; };
    pgd.w = w; pgd.A = img('pg-A.jpg');
    pgd.C = img('pg-C.jpg');
    pgd.hv = { d: img('pg-h-d.png'), g: img('pg-h-g.png'), c: img('pg-h-c.png'), e: img('pg-h-e.png') };
    pgd.Ec = clip(); pgd.Ec.style.background = '#fafafa'; pgd.ev = { why: img('pg-x-why.png', pgd.Ec), gpt: img('pg-x-gpt.png', pgd.Ec), cl: img('pg-x-cl.png', pgd.Ec), exp: img('pg-x-exp.png', pgd.Ec) };
    pgd.bv = { d: img('pg-D.jpg'), g: img('pg-b-g.jpg'), c: img('pg-b-c.jpg') };
    PGH.append(w); pgd.ready = true;
  }
  /* the state of the header, the line under it and the highlighted text, as a list of changes in time */
  const pgStates = [{ t: -1e9, hv: 'd', ev: 'why', bv: 'd', eh: 0, dur: 1 }];
  let pgScroll1 = null, pgScroll2 = null;
  PGS.forEach((s) => {
    const q = s.pg;
    if (q.scroll) pgScroll1 = { t: s.start + SETTLE + q.scroll[0], d: q.scroll[1], to: q.scroll[2] };
    if (q.hv) pgStates.push({ t: s.show !== undefined ? s.show : (s.clickT || s.start) + 120, hv: q.hv, ev: q.ev, bv: q.bv, eh: q.eh, dur: q.dur || 520 });
  });
  STEPS.forEach((s) => { if (s.scrollA !== undefined) pgScroll2 = { t: s.scrollA, d: s.scrollB - s.scrollA }; });
  const pgPick = (key, time) => {
    let idx = 0; pgStates.forEach((st, n) => { if (st.t <= time) idx = n; });
    const cur = pgStates[idx], prv = pgStates[Math.max(0, idx - 1)];
    const p = ease(clamp01((time - cur.t) / Math.max(cur.dur, 380)));
    return { cur: cur[key], prv: prv[key], p };
  };
  /* the new state fades in on top of the old one, which stays solid underneath, so nothing dips or ghosts mid-fade */
  const pgShow = (el, v, pick) => {
    const isCur = v === pick.cur, isPrv = v === pick.prv && !isCur;
    el.style.zIndex = isCur ? 2 : isPrv ? 1 : 0;
    el.style.opacity = isCur ? (pick.cur === pick.prv ? 1 : pick.p) : isPrv && pick.p < 1 ? 1 : 0;
  };
  /* rows that sit in the same place as each other: the old one clears before the new one arrives, so text never overprints */
  const pgSwap = (el, v, pick) => {
    el.style.zIndex = 1;
    el.style.opacity = pick.cur === pick.prv ? (v === pick.cur ? 1 : 0)
      : v === pick.cur ? clamp01((pick.p - 0.45) / 0.55) : v === pick.prv ? 1 - clamp01(pick.p / 0.45) : 0;
  };
  const pgOverlay = (el, v, pick) => {                 /* a layer over an always-visible base */
    el.style.opacity = v === pick.cur ? pick.p : v === pick.prv ? 1 - pick.p : 0;
  };
  const pgRender = (time, k) => {
    if (!pgd.ready) return;
    const u = k / 2;
    const c = pgCollapse(time);
    let sc = 0;
    if (pgScroll1) sc = PGU.SC1 * ease(clamp01((time - pgScroll1.t) / pgScroll1.d));
    if (pgScroll2 && time >= pgScroll2.t) sc = PGU.SC1 + (PGU.SCEND - PGU.SC1) * ease(clamp01((time - pgScroll2.t) / pgScroll2.d));
    let idx = 0; pgStates.forEach((st, n) => { if (st.t <= time) idx = n; });
    const cur = pgStates[idx], prv = pgStates[Math.max(0, idx - 1)];
    const eh = prv.eh + (cur.eh - prv.eh) * ease(clamp01((time - cur.t) / Math.max(cur.dur, 380)));
    const Bh = (TL_BOT.r6 * 2 + 35) * (1 - c);
    const x = PGU.x * u, top = PGU.top - sc;
    const at = (el, y) => { el.style.transform = `translate3d(${x}px, ${(top + y) * u}px, 0)`; };
    [pgd.A, pgd.C, ...Object.values(pgd.hv), ...Object.values(pgd.bv)].forEach((el) => { el.style.width = `${1620 * u}px`; });
    Object.values(pgd.ev).forEach((el) => { el.style.width = `${1620 * u}px`; });
    at(pgd.A, 0); pgd.A.style.opacity = pgFadeA(time);
    const yC = 488 + Bh, yH = yC + 140, yE = yH + PGU.hdrH, yD = yE + eh;
    at(pgd.C, yC);
    const hp = pgPick('hv', time), ep = pgPick('ev', time), bp = pgPick('bv', time);
    Object.entries(pgd.hv).forEach(([key, el]) => { at(el, yH); pgShow(el, key, hp); });
    pgd.Ec.style.cssText = `background:#fafafa;transform:translate3d(${x}px,${(top + yE) * u}px,0);width:${1620 * u}px;height:${(Math.max(0, eh) + 3) * u}px`;
    Object.entries(pgd.ev).forEach(([key, el]) => { if (eh < 1) { el.style.opacity = 0; return; } pgSwap(el, key, ep); });
    Object.entries(pgd.bv).forEach(([key, el]) => { at(el, yD); if (key === 'd') el.style.opacity = 1; else pgOverlay(el, key, bp); });
    /* a little motion blur while the page is moving fast */
    const sv = pgScroll2 ? clamp01((time - pgScroll2.t) / pgScroll2.d) : 0;
    const v = sv > 0 && sv < 1 ? Math.sin(Math.PI * sv) : 0;
    pgd.w.style.filter = v > 0.05 ? `blur(${(v * 2.2).toFixed(2)}px)` : 'none';
  };
  const fxRender = (time, k) => {
    FX.forEach((o) => {
      const r = time - o.s.start, f = o.f, on = r >= (f.a || 0) && (f.b === undefined || r < f.b) && time <= o.s.end + 40;
      if (f.type === 'reveal') {
        const p = clamp01((r - f.t0) / f.dur), e = ease(p);
        const show = on && p < 1;
        const h = f.rect[3];
        o.el.style.display = show ? 'block' : 'none'; o.edge.style.display = show ? 'block' : 'none';
        if (!show) return;
        const cov = h * (1 - e);
        o.el.style.top = pc(f.rect[1] + (h - cov), 'y'); o.el.style.height = pc(cov, 'y');
        const fade = f.instant ? 1 : clamp01(r / 160);
        o.el.style.opacity = String(fade);
        o.edge.style.top = pc(f.rect[1] + (h - cov) - 26, 'y'); o.edge.style.opacity = String(fade * (p > 0 ? 1 : 0));
      } else if (f.type === 'ring') {
        o.el.style.display = on ? 'block' : 'none';
        if (!on) return;
        const q = ((r + 400) % 1250) / 1250;
        o.el.style.opacity = String(0.75 * (1 - q)); o.el.style.transform = `scale(${1 + q * 1.9})`;
      } else if (f.type === 'shimmer') {
        o.el.style.display = on ? 'block' : 'none';
        if (!on) return;
        const per = f.period || 1500, q = ((r + 200) % per) / per;
        o.in.style.transform = `translate3d(${-60 + q * 220}%, 0, 0)`;
      }
    });
    deckRender(time);
    tlRender(time, k);
    pgRender(time, k);
  };
  const render = () => {
    let n = imgAt[0].n, si = 0;
    for (let i = 0; i < imgAt.length; i++) { if (imgAt[i].t <= t) { n = imgAt[i].n; si = imgAt[i].i; } else break; }
    setFrame(n);
    const k = stage.clientWidth / W;
    root.style.setProperty('--k', k);
    fxRender(t, k);
    const sT = STEPS.find((q) => q.type);
    if (sT) typeRender(t - sT.typeStart);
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

  { const ps = STEPS[POSTER]; t = ps.show !== undefined ? ps.show + 900 : ps.start + SETTLE; }
  root._proto = { seek, clicks, STEPS, render, loadAll, cursorAt, TY };
  render();
  /* the poster is drawn again once its images have decoded, so no layer is missing from the first frame */
  const posterT = t;
  loadAll().then(() => { if (poster && !playing && t === posterT) render(); });
})();
