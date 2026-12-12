/* A small world of Kenya, with my work inside. Isometric edition. */
(() => {
  'use strict';
  const IW = window.IW, { G, T, key, SPOTS, CRANK, NOTES, MODES, MODE_ORDER, clamp, lerp, P, C, line, rect } = IW;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = matchMedia('(pointer: coarse)').matches;
  const ALL = [...SPOTS, CRANK];

  /* ───────── state ───────── */
  const store = { get() { try { return JSON.parse(localStorage.getItem('sam-world-v2')) || {}; } catch (e) { return {}; } }, set(v) { try { localStorage.setItem('sam-world-v2', JSON.stringify(v)); } catch (e) { /* private mode */ } } };
  const saved = store.get();
  const state = { started: false, panelOpen: false, t: 0, mode: MODES[saved.mode] ? saved.mode : 'golden', muted: !!saved.muted, visited: new Set(saved.visited || []), notes: new Set(saved.notes || []), finished: false, near: null, moved: false, hover: null, hoverTile: null };
  IW.dyn.got = state.notes;
  const persist = () => store.set({ mode: state.mode, muted: state.muted, visited: [...state.visited], notes: [...state.notes] });
  G.mode = state.mode;

  const S = { gx: 7.5, gy: 8.5, z: 2, zFrom: 2, face: 1, path: [], step: 0, dx: 1, dy: 0 };
  const PIP = { gx: 6.6, gy: 8.5, z: 2, face: 1 };
  let pending = null, target = null, held = null;

  /* ───────── canvas ───────── */
  const canvas = $('#world'), vctx = canvas.getContext('2d', { alpha: false });
  let M = 3, img;
  const resize = () => {
    const vw = innerWidth, vh = innerHeight, m = Math.min(vw / 270, (vh - 110) / 215);
    M = m >= 2 ? Math.floor(m) : Math.max(1, m);
    const lw = Math.ceil(vw / M), lh = Math.ceil(vh / M);
    canvas.width = lw; canvas.height = lh; canvas.style.width = `${lw * M}px`; canvas.style.height = `${lh * M}px`;
    G.lw = lw; G.lh = lh; img = vctx.createImageData(lw, lh); G.buf = new Uint32Array(img.data.buffer);
    G.ox = Math.round(lw / 2); G.oy = Math.round(lh / 2 - 34);
    IW.buildSky(); $('#labels').classList.toggle('compact', M < 3);
  };
  IW.build(); resize(); addEventListener('resize', resize);

  /* ───────── sound ───────── */
  let actx = null;
  const sfx = (f, d = 0.09, type = 'square', vol = 0.04, f2) => {
    if (state.muted) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = type; o.frequency.setValueAtTime(f, actx.currentTime);
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, actx.currentTime + d);
      g.gain.setValueAtTime(vol, actx.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + d);
      o.connect(g).connect(actx.destination); o.start(); o.stop(actx.currentTime + d);
    } catch (e) { /* audio unavailable */ }
  };

  /* ───────── HUD / DOM ───────── */
  const el = { prompt: $('#prompt'), toast: $('#toast'), stops: $('#stops'), hint: $('#hint'), live: $('#live'), flash: $('#flash'), count: $('#count'), mode: $('#btn-mode'), sound: $('#btn-sound'), labels: $('#labels') };
  let toastTimer;
  const say = (m) => { if (el.live) el.live.textContent = m; };
  const showToast = (html, ms = 5200) => { el.toast.innerHTML = html; el.toast.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.toast.classList.remove('show'), ms); };
  const flash = () => { el.flash.classList.add('on'); setTimeout(() => el.flash.classList.remove('on'), 260); };

  const labelEls = ALL.map((s) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = `spot spot--${s.side}`; b.dataset.spot = s.id;
    b.innerHTML = `<i>${s.num}</i><span>${s.short}</span>`; b.setAttribute('aria-label', `${s.title}. ${s.hint}`);
    b.addEventListener('click', () => go(s)); el.labels.appendChild(b); return b;
  });
  SPOTS.forEach((s) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'stop'; b.dataset.spot = s.id;
    b.innerHTML = `<i>${s.num}</i><span class="stop__label mono">${s.short}</span>`; b.setAttribute('aria-label', `Go to ${s.title}`);
    b.addEventListener('click', () => go(s)); el.stops.appendChild(b);
  });
  const updateCount = () => {
    el.count.textContent = `${state.notes.size}/${NOTES.length} notes · ${state.visited.size}/${SPOTS.length} places`;
    SPOTS.forEach((s) => $$(`[data-spot="${s.id}"]`).forEach((b) => b.classList.toggle('done', state.visited.has(s.id))));
  };

  /* ───────── panels ───────── */
  const dialogs = $$('dialog.panel');
  const closePanels = () => dialogs.forEach((d) => { if (d.open) d.close(); });
  const openPanel = (id) => { const d = $('#' + id); if (!d) return; state.panelOpen = true; held = null; d.showModal(); const b = $('.panel__body', d); if (b) b.scrollTop = 0; sfx(520, 0.12, 'triangle', 0.05, 880); };
  dialogs.forEach((d) => {
    d.addEventListener('close', () => { state.panelOpen = false; });
    d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
    $$('[data-close]', d).forEach((b) => b.addEventListener('click', () => d.close()));
  });
  const checkFinale = () => {
    if (!state.finished && state.visited.size === SPOTS.length && state.notes.size === NOTES.length) {
      state.finished = true;
      setTimeout(() => { confetti(); sfx(660, 0.5, 'triangle', 0.06, 1320); showToast('<span class="mono acc">Everything found</span><b>Asante sana!</b><p>You visited every place and found all four notes. That deserves a conversation.</p><a class="btn btn--solid" href="#" data-travel="contact">Go to the post box</a>', 9000); }, 700);
    }
  };
  const activate = (it) => {
    if (it === CRANK) { turnCrank(); return; }
    state.visited.add(it.id); persist(); updateCount(); openPanel(it.panel); say(`Opened ${it.title}`); checkFinale();
  };
  const renderJournal = () => {
    $('#journal-body').innerHTML = `<h3 class="mono acc">Places</h3><ul class="j-list">${SPOTS.map((s) => `<li class="${state.visited.has(s.id) ? 'got' : ''}"><span>${state.visited.has(s.id) ? '✓' : '○'}</span><button type="button" data-travel="${s.id}">${s.title}</button></li>`).join('')}</ul><h3 class="mono acc">Working hypotheses</h3><ul class="j-notes">${NOTES.map((n) => `<li class="${state.notes.has(n.id) ? 'got' : ''}"><b class="hand">${n.id}</b>${state.notes.has(n.id) ? `<div><strong>${n.t}</strong><p>${n.s}</p></div>` : '<div><strong>???</strong><p>Still out there somewhere. Look for a yellow note.</p></div>'}</li>`).join('')}</ul>`;
  };
  const openJournal = () => { renderJournal(); openPanel('p-journal'); };
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-travel]'); if (!t) return; e.preventDefault();
    const it = ALL.find((o) => o.id === t.dataset.travel); closePanels(); el.toast.classList.remove('show'); if (it) go(it);
  });

  /* ───────── modes ───────── */
  const setMode = (m) => { state.mode = m; G.mode = m; el.mode.querySelector('span').textContent = MODES[m].label; if (G.lw) IW.buildSky(); persist(); };
  const setSound = () => { el.sound.setAttribute('aria-pressed', String(!state.muted)); el.sound.querySelector('span').textContent = state.muted ? 'Sound off' : 'Sound on'; };
  const nextMode = () => setMode(MODE_ORDER[(MODE_ORDER.indexOf(state.mode) + 1) % MODE_ORDER.length]);
  const turnCrank = () => { IW.dyn.spin = 0.9; sfx(180, 0.5, 'square', 0.03, 420); setTimeout(() => { nextMode(); sfx(420, 0.25, 'triangle', 0.05, 840); }, 380); say('You turned the crank and the light changed.'); };
  el.mode.addEventListener('click', () => { nextMode(); sfx(300, 0.1, 'sine', 0.05, 500); });
  el.sound.addEventListener('click', () => { state.muted = !state.muted; persist(); setSound(); if (!state.muted) sfx(660, 0.1, 'triangle', 0.05); });
  $('#btn-journal').addEventListener('click', openJournal);
  setMode(state.mode); setSound(); updateCount();

  /* ───────── walking ───────── */
  const curTile = () => [Math.floor(S.gx), Math.floor(S.gy)];
  const go = (it, goals) => {
    if (state.panelOpen || !state.started) return false;
    const doors = goals || it.doors, start = S.path.length ? S.path[0] : curTile();
    const p = IW.findPath(start[0], start[1], doors); if (!p) return false;
    S.path = S.path.length ? [S.path[0], ...p] : p; pending = it || null; state.moved = true; target = goals ? doors[0] : null;
    if (!S.path.length) arrive();
    return true;
  };
  const atDoor = (it) => { const [tx, ty] = curTile(); return it.doors.some((d) => d[0] === tx && d[1] === ty); };
  const arrive = () => {
    target = null; if (pending && atDoor(pending)) { const it = pending; pending = null; activate(it); } else pending = null;
  };
  const stepDir = (d) => {
    const [tx, ty] = curTile(), nx = tx + d[0], ny = ty + d[1];
    if (IW.walkable(nx, ny) && Math.abs(T.get(key(nx, ny)).h - T.get(key(tx, ty)).h) <= 1) { S.path.push([nx, ny]); state.moved = true; pending = null; }
  };

  /* ───────── hit testing ───────── */
  const hitRect = (it) => {
    const [x0, y0, z0, w, d, h] = it.box; let a = 1e9, b = 1e9, c = -1e9, e = -1e9;
    [x0, x0 + w].forEach((x) => [y0, y0 + d].forEach((y) => [z0, z0 + h].forEach((z) => { const p = P(x, y, z); a = Math.min(a, p[0]); c = Math.max(c, p[0]); b = Math.min(b, p[1]); e = Math.max(e, p[1]); })));
    return [a - 2, b - 4, c + 2, e];
  };
  const byDepth = [...ALL].sort((p, q) => (q.box[0] + q.box[3] + q.box[1] + q.box[4]) - (p.box[0] + p.box[3] + p.box[1] + p.box[4]));
  const pickIt = (lx, ly) => byDepth.find((it) => { const r = hitRect(it); return lx >= r[0] && lx <= r[2] && ly >= r[1] && ly <= r[3]; });
  const pickTile = (lx, ly) => {
    for (let i = IW.tiles.length - 1; i >= 0; i--) {
      const t = IW.tiles[i].tile, c = P(t.x + 0.5, t.y + 0.5, t.h);
      if (Math.abs(lx - c[0]) / 10 + Math.abs(ly - c[1]) / 5 <= 1) return t;
    }
    return null;
  };
  const evXY = (e) => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / M, (e.clientY - r.top) / M]; };
  canvas.addEventListener('pointerdown', (e) => {
    if (!state.started || state.panelOpen) return;
    const [lx, ly] = evXY(e), it = pickIt(lx, ly);
    if (it) { if (atDoor(it) && !S.path.length) activate(it); else go(it); return; }
    const t = pickTile(lx, ly);
    if (t && IW.walkable(t.x, t.y)) { pending = null; go(null, [[t.x, t.y]]); }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!state.started || state.panelOpen || e.pointerType === 'touch') return;
    const [lx, ly] = evXY(e), it = pickIt(lx, ly), t = it ? null : pickTile(lx, ly);
    state.hover = it || null; state.hoverTile = t && IW.walkable(t.x, t.y) ? t : null;
    canvas.style.cursor = it || state.hoverTile ? 'pointer' : 'default';
  });
  canvas.addEventListener('pointerleave', () => { state.hover = null; state.hoverTile = null; });

  const KEYS = { ArrowLeft: [-1, 0], a: [-1, 0], A: [-1, 0], ArrowUp: [0, -1], w: [0, -1], W: [0, -1], ArrowRight: [1, 0], d: [1, 0], D: [1, 0], ArrowDown: [0, 1], s: [0, 1], S: [0, 1] };
  addEventListener('keydown', (e) => {
    if (!state.started || state.panelOpen || e.metaKey || e.ctrlKey || e.altKey) return;
    if (KEYS[e.key]) { held = KEYS[e.key]; e.preventDefault(); }
    else if ((e.key === 'e' || e.key === 'E' || e.key === ' ') && state.near) { e.preventDefault(); activate(state.near); }
    else if (e.key === 'Enter' && state.near && !(document.activeElement && document.activeElement.tagName === 'BUTTON')) { e.preventDefault(); activate(state.near); }
    else if (e.key === 'j' || e.key === 'J') openJournal();
  });
  addEventListener('keyup', (e) => { if (KEYS[e.key] && held === KEYS[e.key]) held = null; });
  addEventListener('blur', () => { held = null; });
  el.prompt.addEventListener('click', () => { if (state.near && !state.panelOpen) activate(state.near); });

  /* ───────── particles ───────── */
  const parts = [];
  const confetti = () => { for (let i = 0; i < 70; i++) parts.push({ k: 'c', x: G.lw / 2 + (Math.random() - 0.5) * 60, y: G.lh * 0.4, vx: (Math.random() - 0.5) * 90, vy: -40 - Math.random() * 70, life: 3, c: ['#ff5a36', '#ffc84a', '#b9e2cb', '#a8d2ff', '#ffabb4', '#c9b8ff'][i % 6] }); };
  const burst = (x, y) => { for (let i = 0; i < 16; i++) parts.push({ k: 'c', x, y, vx: (Math.random() - 0.5) * 70, vy: -20 - Math.random() * 50, life: 1.4, c: ['#ffc84a', '#fff6c9', '#ffabb4'][i % 3] }); };
  const stepParts = (dt) => {
    if (!reduce && parts.length < 40 && Math.random() < dt * 2.2) {
      const tr = IW.TREES.filter((t) => t.k === 'jac')[Math.floor(Math.random() * 3)];
      if (tr) { const z = T.get(key(tr.x, tr.y)).h, p = P(tr.x + 0.5, tr.y + 0.5, z + 4); parts.push({ k: 'p', x: p[0] + (Math.random() - 0.5) * 18, y: p[1] - 8 + Math.random() * 8, vx: 0, vy: 7 + Math.random() * 5, life: 3.2, ph: Math.random() * 6, c: '#c9b3ec' }); }
    }
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.life -= dt;
      if (p.k === 'p') { p.x += Math.sin(state.t * 2 + p.ph) * 6 * dt; p.y += p.vy * dt; } else { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 140 * dt; }
      if (p.life <= 0) parts.splice(i, 1);
    }
  };
  const drawParts = () => parts.forEach((p) => rect(Math.round(p.x), Math.round(p.y), p.k === 'c' ? 2 : 1, p.k === 'c' ? 2 : 1, C(p.c, true)));

  /* ───────── boot ───────── */
  const placeAt = (it) => { const d = it.doors[0]; S.gx = d[0] + 0.5; S.gy = d[1] + 0.5; S.z = S.zFrom = T.get(key(d[0], d[1])).h; S.path = []; PIP.gx = S.gx - 0.8; PIP.gy = S.gy; PIP.z = S.z; };
  const start = () => {
    if (state.started) return; state.started = true; $('#hud').classList.add('on'); el.labels.classList.add('on'); canvas.focus(); sfx(392, 0.14, 'triangle', 0.05, 784);
    say('Game started. Click a building to visit it. Tab moves between places.');
  };
  const qs = new URLSearchParams(location.search), h = location.hash.replace('#', ''), hashIt = SPOTS.find((s) => s.id === h);
  if (hashIt) { placeAt(hashIt); start(); }
  start();
  if (qs.has('mode') && MODES[qs.get('mode')]) setMode(qs.get('mode'));
  if (qs.has('open')) { const s = SPOTS.find((o) => o.id === qs.get('open')); if (s) { placeAt(s); start(); setTimeout(() => activate(s), 500); } }

  /* ───────── main loop ───────── */
  const SPEED = 5.6;
  let last = performance.now(), lastStep = 0;
  const update = (dt) => {
    state.t += dt; IW.dyn.t = state.t;
    if (IW.dyn.spin > 0) { IW.dyn.spin -= dt; IW.dyn.crank += dt * 9; }
    if (held && !S.path.length && !state.panelOpen && state.started) stepDir(held);
    if (S.path.length && !state.panelOpen) {
      const n = S.path[0], tx = n[0] + 0.5, ty = n[1] + 0.5, dx = tx - S.gx, dy = ty - S.gy, dist = Math.hypot(dx, dy), st = SPEED * dt, nh = T.get(key(n[0], n[1])).h;
      if (dx - dy !== 0) S.face = dx - dy > 0 ? 1 : -1;
      if (dist > 0) { S.dx = dx / dist; S.dy = dy / dist; }
      if (dist <= st) {
        S.gx = tx; S.gy = ty; S.z = S.zFrom = nh; S.path.shift(); sfx(240 + Math.random() * 40, 0.04, 'square', 0.012);
        if (!S.path.length) arrive();
      } else { S.gx += dx / dist * st; S.gy += dy / dist * st; S.z = lerp(S.zFrom, nh, clamp(1 - dist, 0, 1)); }
      S.step += dt * 9;
    }
    // Pip trails a little behind
    let tx = S.gx - S.dx * 0.9, ty = S.gy - S.dy * 0.9;
    const pt = T.get(key(Math.floor(tx), Math.floor(ty))); if (!pt) { tx = S.gx; ty = S.gy; }
    PIP.gx += (tx - PIP.gx) * Math.min(1, dt * 4); PIP.gy += (ty - PIP.gy) * Math.min(1, dt * 4);
    const ph = T.get(key(Math.floor(PIP.gx), Math.floor(PIP.gy))); PIP.z += ((ph ? ph.h : S.z) - PIP.z) * Math.min(1, dt * 8);
    if (PIP.gx - S.gx !== PIP.gy - S.gy) PIP.face = (PIP.gx - PIP.gy) < (S.gx - S.gy) ? 1 : -1;
    // what is Sam standing at?
    let near = null; if (!S.path.length && state.started && !state.panelOpen) near = ALL.find(atDoor) || null;
    if (near !== state.near) { state.near = near; if (near) { el.prompt.innerHTML = `<span class="key mono">${coarse ? 'TAP' : 'E'}</span> ${near.hint}`; say(near.hint); } el.prompt.classList.toggle('show', !!near); }
    // notes
    NOTES.forEach((n) => { if (!state.notes.has(n.id) && state.started && Math.hypot(S.gx - n.x - 0.5, S.gy - n.y - 0.5) < 0.45) { state.notes.add(n.id); persist(); updateCount(); const p = P(n.x + 0.5, n.y + 0.5, T.get(key(n.x, n.y)).h); burst(p[0], p[1] - 10); sfx(880, 0.22, 'triangle', 0.06, 1500); showToast(`<span class="mono acc">Note ${n.id} found · ${state.notes.size}/${NOTES.length}</span><b>${n.t}</b><p>${n.s}</p>`); checkFinale(); } });
    if (state.moved && el.hint) el.hint.classList.add('gone');
    stepParts(dt);
  };

  const outline = (t, c) => { const a = P(t.x, t.y, t.h), b = P(t.x + 1, t.y, t.h), d = P(t.x + 1, t.y + 1, t.h), e = P(t.x, t.y + 1, t.h); line(a[0], a[1], b[0], b[1], c); line(b[0], b[1], d[0], d[1], c); line(d[0], d[1], e[0], e[1], c); line(e[0], e[1], a[0], a[1], c); };
  const lastLab = [], SHIFT = { up: 'translate(-50%, -100%)', left: 'translate(-100%, -50%)', right: 'translate(0, -50%)' };
  const render = () => {
    G.bob = reduce ? 0 : Math.round(Math.sin(state.t * 1.1) * 1.6);
    G.buf.set(IW.sky.buf);
    IW.drawStars(); IW.drawClouds(); if (!reduce) IW.drawFlock(); IW.drawFar();
    IW.drawScene(S, PIP);
    if (state.hoverTile && !S.path.length) outline(state.hoverTile, C('#fffdf4', true));
    if (target && Math.floor(state.t * 4) % 2 === 0) { const t = T.get(key(target[0], target[1])); if (t) outline(t, C('#fffdf4', true)); }
    drawParts();
    vctx.putImageData(img, 0, 0);
    ALL.forEach((s, i) => {
      const a = P(s.anchor[0], s.anchor[1], s.anchor[2]), b = labelEls[i];
      const x = Math.round(a[0] * M) + (s.side === 'left' ? -10 : s.side === 'right' ? 10 : 0), y = Math.round((a[1] - (s.side === 'up' ? 3 : 0)) * M);
      if (!lastLab[i] || lastLab[i][0] !== x || lastLab[i][1] !== y) { b.style.transform = `translate(${x}px, ${y}px) ${SHIFT[s.side]}`; lastLab[i] = [x, y]; }
      b.classList.toggle('hot', state.hover === s || state.near === s);
    });
  };
  const frame = (now) => { const dt = Math.min(0.05, (now - last) / 1000); last = now; update(dt); render(); requestAnimationFrame(frame); };
  requestAnimationFrame(frame);
})();
