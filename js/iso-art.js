/* Art: tiles, buildings, trees, characters, sky. */
(() => {
  'use strict';
  const IW = window.IW;
  const { G, C, M3, px, rect, poly, ell, line, ditherDisc, sprite, P, gp, box, fl, fr, pyr, win, T, key } = IW;
  const dyn = (IW.dyn = { t: 0, crank: 0, spin: 0, got: new Set() });
  const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

  /* ───────── tiles ───────── */
  const side = (t, dir) => {
    const n = T.get(dir === 'r' ? key(t.x + 1, t.y) : key(t.x, t.y + 1)), bs = t.h - t.depth, parts = [];
    if (!n) parts.push([t.h, bs]);
    else { const nb = n.h - n.depth; if (t.h > n.h) parts.push([t.h, Math.max(bs, n.h)]); if (bs < nb) parts.push([Math.min(t.h, nb), bs]); }
    const split = t.h - 1;
    const face = (a, b, m) => {
      if (a <= b) return;
      gp(M3(m, dir === 'r' ? 'r' : 'l'), dir === 'r' ? [[t.x + 1, t.y, a], [t.x + 1, t.y + 1, a], [t.x + 1, t.y + 1, b], [t.x + 1, t.y, b]] : [[t.x, t.y + 1, a], [t.x + 1, t.y + 1, a], [t.x + 1, t.y + 1, b], [t.x, t.y + 1, b]]);
    };
    parts.forEach(([zt, zb]) => { if (zt > split) face(zt, Math.max(zb, split), 'cream'); if (zb < split) face(Math.min(zt, split), zb, 'rock'); });
  };
  const drawTile = (t) => {
    side(t, 'r'); side(t, 'l');
    const m = ((t.x + t.y) & 1) ? t.b : t.a;
    gp(M3(m, 't'), [[t.x, t.y, t.h], [t.x + 1, t.y, t.h], [t.x + 1, t.y + 1, t.h], [t.x, t.y + 1, t.h]]);
    const c = P(t.x + 0.5, t.y + 0.5, t.h);
    if (t.a === 'waterA') {
      const s = Math.floor(dyn.t * 1.6 + t.x * 3);
      [[-4, -1], [3, 1], [-1, 2]].forEach(([dx, dy], i) => { if (((s + i) % 3) === 0) px(c[0] + dx, c[1] + dy, C('#e4f5f8')); });
    } else if (t.a === 'fieldA') {
      [[-5, 0], [0, -2], [5, 0], [-2, 2], [3, 3]].forEach(([dx, dy], i) => { const sway = Math.sin(dyn.t * 2 + i + t.x) > 0.6 ? 1 : 0; px(c[0] + dx, c[1] + dy, C('#6e9a55')); px(c[0] + dx, c[1] + dy - 1, C('#6e9a55')); px(c[0] + dx + sway, c[1] + dy - 2, C('#f2cf6a')); });
    }
  };

  /* ───────── trees ───────── */
  const acacia = (x, y, z) => {
    box(x + 0.42, y + 0.42, z, 0.16, 0.16, 5, 'wood');
    const c = P(x + 0.5, y + 0.5, z + 5);
    line(c[0], c[1] + 1, c[0] - 6, c[1] - 2, C('#80604a')); line(c[0], c[1] + 1, c[0] + 6, c[1] - 2, C('#80604a'));
    ell(c[0], c[1] - 2, 14, 4.5, C('#7ea36f')); ell(c[0], c[1] - 4, 12, 3.5, C('#97ba85')); ell(c[0] - 2, c[1] - 6, 7, 2.5, C('#b4d29e'));
    for (let i = 0; i < 9; i++) px(c[0] - 10 + ((hash(x * 3 + i, y) * 20) | 0), c[1] - 5 + ((hash(i, y * 5 + x) * 5) | 0), C('#c9e2b3'));
  };
  const jacaranda = (x, y, z) => {
    box(x + 0.4, y + 0.4, z, 0.2, 0.2, 4, 'wood');
    const c = P(x + 0.5, y + 0.5, z + 4);
    ell(c[0], c[1] - 6, 13, 9, C('#a086d1')); ell(c[0] - 3, c[1] - 8, 9, 6, C('#b9a0e2')); ell(c[0] + 6, c[1] - 4, 6, 5, C('#957fba'));
    for (let i = 0; i < 14; i++) { const hx = c[0] - 11 + ((hash(x + i, y * 7) * 22) | 0), hy = c[1] - 14 + ((hash(i * 3, y + x) * 14) | 0); if (((hx - c[0]) / 12) ** 2 + ((hy - c[1] + 6) / 9) ** 2 < 0.8) px(hx, hy, C('#d9c9f4')); }
    [[-9, 2], [-5, 3], [6, 3], [10, 1], [2, 4]].forEach(([dx, dy]) => px(c[0] + dx, c[1] + dy + 4, C('#c9b3ec')));
  };

  /* ───────── buildings ───────── */
  const flag = (x, y, zTop, c1) => {
    const a = P(x, y, zTop); line(a[0], a[1], a[0], a[1] - 7, C('#654a39'));
    const w = Math.round(Math.sin(dyn.t * 4 + x) * 0.9);
    rect(a[0] + 1, a[1] - 7, 4, 3, C(c1)); px(a[0] + 5 + w, a[1] - 6, C(c1));
  };
  const dark = () => M3('dark', 'l');

  const cottage = () => {
    const b = [5.05, 5.05, 2, 0.9, 0.9];
    box(5.05, 5.05, 2, 0.9, 0.9, 3.4, 'cream'); pyr(4.8, 4.8, 5.4, 1.4, 1.4, 2.8, 'lilac');
    box(5.55, 5.1, 6.3, 0.22, 0.22, 1.4, 'clay');
    fl(b, 0.28, 0.62, 0, 1.7, M3('clay', 'l')); fl(b, 0.12, 0.26, 1.6, 2.6, win()); fr(b, 0.3, 0.6, 1.2, 2.4, win());
  };
  const postbox = () => {
    const b = [9.2, 5.2, 2, 0.6, 0.6];
    box(9.2, 5.2, 2, 0.6, 0.6, 2.6, 'clay'); box(9.12, 5.12, 4.6, 0.76, 0.76, 0.5, 'sun');
    fl(b, 0.12, 0.48, 1.4, 1.7, dark()); fl(b, 0.18, 0.42, 0.4, 0.9, M3('cream', 'l'));
  };
  const crank = () => {
    box(5.2, 9.2, 2, 0.6, 0.6, 2.6, 'wood'); box(5.12, 9.12, 4.6, 0.76, 0.76, 0.4, 'sun');
    const c = P(5.5, 9.5, 5.2), a = dyn.crank, ex = c[0] + Math.round(Math.cos(a) * 9), ey = c[1] + Math.round(Math.sin(a) * 4.5) - 1;
    line(c[0], c[1] - 1, c[0], c[1] - 3, C('#654a39'));
    line(c[0], c[1] - 3, ex, ey - 2, C('#e8c167')); line(c[0], c[1] - 2, ex, ey - 1, C('#e8c167'));
    ell(ex, ey - 2, 2.5, 2.5, C('#d58867')); px(ex, ey - 3, C('#f3b9a0'));
  };

  const case1 = () => {
    const b = [6, 0, 4, 3, 2];
    box(6, 0, 4, 3, 2, 8, 'lilac'); box(5.9, -0.1, 4, 3.2, 2.2, 0.7, 'cream');
    fl(b, 0.35, 2.65, 3.7, 7.5, C('#fbf6ec'));
    const av = P(7.5, 2, 4 + 6.4); ell(av[0], av[1], 2.5, 2.5, C('#957fb9'));
    const sh = P(7.5, 2, 4 + 5.2); ell(sh[0], sh[1], 4, 1.6, C('#b19bd3'));
    fl(b, 0.6, 2.4, 3.9, 4.4, C('#d3c3e8'));
    fl(b, 1.05, 1.95, 0, 2.9, M3('sun', 'l')); fl(b, 1.2, 1.8, 0, 2.6, dark());
    fr(b, 0.3, 0.85, 3, 5.6, win()); fr(b, 1.15, 1.7, 3, 5.6, win());
    box(6.5, 0.3, 12, 2, 1.4, 3, 'cream');
    const u = [6.5, 0.3, 12, 2, 1.4]; fl(u, 0.35, 0.85, 0.9, 2.3, win()); fl(u, 1.15, 1.65, 0.9, 2.3, win());
    pyr(6.3, 0.1, 15, 2.4, 1.8, 3, 'clay');
    flag(7.5, 1, 18, '#f7d98a');
  };

  const case2 = () => {
    const b = [0, 6, 4, 2, 3];
    box(0, 6, 4, 2, 3, 6, 'sky'); box(-0.1, 5.9, 4, 2.2, 3.2, 0.7, 'cream'); box(-0.15, 5.85, 9.6, 2.3, 3.3, 0.8, 'cream');
    const c = P(1, 7.5, 10.4);
    ell(c[0], c[1] - 1, 17, 8, C('#e9dfcc'));
    ell(c[0], c[1] - 8, 15, 12, C('#bcdaec'), -1e9, c[0] + 2); ell(c[0], c[1] - 8, 15, 12, C('#9cc0da'), c[0] + 3, 1e9);
    ell(c[0] - 5, c[1] - 13, 4, 2, C('#e3f1f8'));
    line(c[0], c[1] - 20, c[0], c[1] - 25, C('#654a39')); ell(c[0], c[1] - 26, 1.5, 1.5, C('#f7d98a'));
    fl(b, 0.3, 0.8, 2, 4.4, win()); fl(b, 1.2, 1.7, 2, 4.4, win());
    fr(b, 1.15, 1.85, 0, 2.7, M3('cream', 'l')); fr(b, 1.28, 1.72, 0, 2.5, dark());
    const r = P(2, 7.5, 4 + 4.6); ell(r[0], r[1], 4, 4, C('#f8f2e6')); ell(r[0], r[1], 2.5, 2.5, win()); px(r[0], r[1] - 1, C('#80a6c4')); px(r[0], r[1], C('#80a6c4'));
  };

  const case3 = () => {
    box(13, 5, 4, 2, 2, 10, 'clay');
    box(12.9, 4.9, 14, 2.2, 2.2, 0.7, 'cream');
    const back = [13, 5, 4, 2, 2];
    fl(back, 0.35, 0.85, 7.4, 9.2, win()); fl(back, 1.15, 1.65, 7.4, 9.2, win()); fr(back, 0.3, 0.8, 3, 5.5, win()); fr(back, 1.2, 1.7, 3, 5.5, win()); fr(back, 0.3, 0.8, 6.4, 8.6, win()); fr(back, 1.2, 1.7, 6.4, 8.6, win());
    box(13, 7, 4, 2, 2, 7, 'sage');
    box(12.9, 6.9, 11, 2.2, 2.2, 0.7, 'cream');
    const f = [13, 7, 4, 2, 2];
    fl(f, 0.15, 0.85, 0, 2.7, M3('cream', 'l')); fl(f, 0.28, 0.72, 0, 2.5, dark());
    fl(f, 1.15, 1.75, 2.6, 4.8, win()); fr(f, 0.3, 0.8, 2.6, 4.8, win()); fr(f, 1.2, 1.7, 2.6, 4.8, win());
    const o = P(14, 7, 4 + 9.6); ell(o[0] - 2, o[1], 2.5, 2.5, C('#f7d98a')); ell(o[0] + 2, o[1], 2.5, 2.5, C('#bda9dd')); px(o[0], o[1] - 1, C('#fbf6ec'));
    flag(13.4, 5.4, 14.7, '#f7d98a'); flag(14.6, 7.4, 11.7, '#e8c167');
  };

  const case4 = () => {
    const b = [5, 12, 4, 3, 2];
    box(5, 12, 4, 3, 2, 6, 'sand'); box(4.9, 11.9, 4, 3.2, 2.2, 0.6, 'cream');
    box(4.8, 11.8, 10, 3.4, 2.4, 0.9, 'clay');
    box(6.2, 12.5, 10.9, 0.6, 0.4, 3.4, 'dark'); fr([6.2, 12.5, 10.9, 0.6, 0.4], 0.06, 0.34, 0.5, 2.9, C('#f7d98a'));
    fr(b, 1.1, 1.9, 0, 2.7, M3('cream', 'l')); fr(b, 1.22, 1.78, 0, 2.5, dark());
    for (let i = 0; i < 5; i++) fr(b, 0.6 + i * 0.36, 0.6 + (i + 1) * 0.36, 2.8, 3.7, i % 2 ? M3('cream', 'r') : M3('clay', 'r'));
    fl(b, 0.35, 0.95, 1.8, 3.8, win()); fl(b, 2.05, 2.65, 1.8, 3.8, win()); fl(b, 0.35, 2.65, 4.4, 5.3, M3('sun', 'l')); [0.6, 0.9, 1.2, 1.5, 1.8, 2.1].forEach((u) => fl(b, u, u + 0.14, 4.65, 5.05, dark()));
  };
  const rain = () => {
    const c = P(9, 13.5, 4 + 11), g = P(9, 13.5, 4.4);
    const x = c[0] + Math.round(Math.sin(dyn.t * 0.7) * 2);
    [[0, 4, 1], [-7, 3, 0.8], [7, 3, 0.8]].forEach(([dx, dy, s]) => ell(x + dx, c[1] + dy - 1, 9 * s, 4 * s, C('#c9d6e8')));
    ell(x, c[1] - 2, 9, 5, C('#dce6f2')); ell(x - 3, c[1] - 4, 5, 2.5, C('#f1f6fb'));
    const span = g[1] - c[1] - 4;
    for (let i = 0; i < 9; i++) { const yy = c[1] + 6 + ((dyn.t * 34 + i * 17) % span); const xx = x - 9 + i * 2 + (i % 2); if (yy < g[1] + 3) { px(xx, Math.floor(yy), C('#7fb4e8')); px(xx, Math.floor(yy) + 1, C('#7fb4e8')); } }
  };

  const FLA = ['...pp..', '...pbb.', '...p...', '...p...', '..pp...', '.pppp..', 'pppppp.', '.pppp..', '..l....', '..l....'];
  const flamingo = (f) => {
    const c = P(f.x + 0.5, f.y + 0.5, 3), up = ((Math.floor(dyn.t * 0.9 + f.x * 2 + f.y) % 5) === 0) ? 1 : 0;
    sprite(FLA, { p: '#f2a3b4', b: '#4a3f5e', l: '#e07f93' }, c[0], c[1] + 1 - up, f.f < 0);
  };

  const NOTE = ['kkkkkkk', 'kyyyyyk', 'kyYYYyk', 'kyyyyyk', 'kyYYyyk', 'kyyyyfk', 'kkkkkkk'];
  const drawNotes = () => {
    IW.NOTES.forEach((n) => {
      if (dyn.got.has(n.id)) return;
      const t = T.get(key(n.x, n.y)), c = P(n.x + 0.5, n.y + 0.5, t.h), bob = Math.round(Math.sin(dyn.t * 2.4 + n.x) * 1.4);
      shadowDot(c[0], c[1]);
      sprite(NOTE, { k: '#b07a35', y: '#fde6a0', Y: '#e3b85a', f: '#f6c862' }, c[0], c[1] - 6 + bob, false, true);
      if (Math.floor(dyn.t * 3 + n.x) % 4 === 0) { px(c[0] + 5, c[1] - 15 + bob, C('#fff6c9', true)); px(c[0] + 4, c[1] - 14 + bob, C('#fff6c9', true)); px(c[0] + 6, c[1] - 14 + bob, C('#fff6c9', true)); px(c[0] + 5, c[1] - 13 + bob, C('#fff6c9', true)); }
    });
  };
  const shadowDot = (x, y) => IW.shadow(x, y, 3, 1);

  /* ───────── characters ───────── */
  const SAMBODY = ['..hhhhh..', '.hhhhhhh.', '.hhsssshh', '.hhsesesh', '.ghsssss.', '...sss...', '..ccccc..', '.ccccccc.', '.ccccccc.', '.s.nnn.s.'];
  const SAMPAL = { h: '#1d1620', s: '#8a5636', e: '#15121b', g: '#e2b13c', c: '#f3e5c3', n: '#2f3a63', w: '#f4f0e7' };
  const drawSam = (S) => {
    const f = S.face < 0, walking = S.path.length > 0, ph = Math.floor(S.step) & 1;
    const p = P(S.gx, S.gy, S.z), x = p[0], y = p[1], lift = walking && ph ? 1 : 0;
    IW.shadow(x, y, 5, 2);
    sprite(SAMBODY, SAMPAL, x, y - 4 - lift, f);
    [-2, 1].forEach((dx, i) => {
      const up = walking && ((i + ph) & 1) ? 1 : 0, lx = x + (f ? -dx - 1 : dx);
      rect(lx, y - 4 - up + 0 - lift * 0, 2, 3 - up, C(SAMPAL.n)); rect(lx, y - 1 - up, 2, 1, C(SAMPAL.w));
    });
  };
  const PIPR = ['....y....', '..mmmmm..', '.mmmmmmm.', '.mwpmwpm.', '.mmmmmmm.', '..mmmmm..', '.oo...oo.'];
  const drawPip = (Pp, S) => {
    const p = P(Pp.gx, Pp.gy, Pp.z), hop = Math.abs(S.path.length ? Math.round(Math.sin(dyn.t * 12)) : Math.round(Math.sin(dyn.t * 3) * 0.6)), face = Pp.face < 0;
    IW.shadow(p[0], p[1], 4, 1);
    sprite(PIPR, { y: '#ffc84a', m: '#b9e2cb', w: '#ffffff', p: '#15121b', o: '#ff5a36' }, p[0], p[1] - 1 - hop, face);
  };

  /* ───────── the scene (sorted once) ───────── */
  const build = () => {
    const items = [];
    T.forEach((t) => items.push({ b: [t.x, t.y, t.h - t.depth, t.x + 1, t.y + 1, t.h], draw: () => drawTile(t), tile: t }));
    items.push({ b: [5, 5, 2, 6, 6, 10], draw: cottage }, { b: [9, 5, 2, 10, 6, 5.4], draw: postbox }, { b: [5, 9, 2, 6, 10, 6.4], draw: crank });
    items.push({ b: [6, 0, 4, 9, 2, 20], draw: case1 }, { b: [0, 6, 4, 2, 9, 17], draw: case2 }, { b: [13, 5, 4, 15, 9, 16], draw: case3 }, { b: [5, 12, 4, 8, 14, 15], draw: case4 });
    IW.TREES.forEach((t) => { const z = T.get(key(t.x, t.y)).h; items.push({ b: [t.x + 0.3, t.y + 0.3, z, t.x + 0.7, t.y + 0.7, z + 10], draw: () => (t.k === 'jac' ? jacaranda : acacia)(t.x, t.y, z), tree: t }); });
    IW.FLAMINGOS.forEach((f) => items.push({ b: [f.x + 0.3, f.y + 0.3, 3, f.x + 0.7, f.y + 0.7, 5], draw: () => flamingo(f) }));
    IW.UNDER.forEach((u) => items.push({ b: [u[0], u[1], u[2], u[0] + u[3], u[1] + u[4], u[2] + u[5]], draw: () => box(u[0], u[1], u[2], u[3], u[4], u[5], 'rock') }));
    IW.order = IW.sortItems(items);
    IW.tiles = IW.order.filter((i) => i.tile);
  };
  const drawScene = (S, Pp) => {
    const order = IW.order, sb = [S.gx - 0.2, S.gy - 0.2, S.z, S.gx + 0.2, S.gy + 0.2, S.z + 3], pb = [Pp.gx - 0.2, Pp.gy - 0.2, Pp.z, Pp.gx + 0.2, Pp.gy + 0.2, Pp.z + 2];
    const si = IW.insertAt(order, sb), pi = IW.insertAt(order, pb), first = S.gx + S.gy <= Pp.gx + Pp.gy;
    const chars = (i) => { if (i === si && first) drawSam(S); if (i === pi) drawPip(Pp, S); if (i === si && !first) drawSam(S); };
    for (let i = 0; i <= order.length; i++) { chars(i); if (i < order.length) order[i].draw(); }
    drawNotes(); rain();
  };

  /* ───────── sky, clouds, far islands ───────── */
  const sky = { buf: null, stars: [] };
  const buildSky = () => {
    const m = IW.MODES[G.mode], n = m.sky.length, { lw, lh } = G, cols = m.sky.map((h) => C(h, true));
    sky.buf = new Uint32Array(lw * lh); const prev = G.buf; G.buf = sky.buf;
    for (let y = 0; y < lh; y++) {
      const f = y / lh * n, i = Math.min(n - 1, Math.floor(f)), frac = f - i;
      for (let x = 0; x < lw; x++) { let c = cols[i]; if (i < n - 1 && frac > 0.7 && IW.BAYER[(y & 3) * 4 + (x & 3)] < (frac - 0.7) / 0.3 * 16) c = cols[i + 1]; sky.buf[y * lw + x] = c; }
    }
    const sx = Math.round(lw * m.sunAt[0]), sy = Math.round(lh * m.sunAt[1]), r = Math.max(14, Math.round(Math.min(lw, lh) * 0.07));
    ditherDisc(sx, sy, r + 12, C(m.glow[1], true), 0.5); ditherDisc(sx, sy, r + 6, C(m.glow[0], true), 0.7);
    ell(sx, sy, r, r, C(m.sun, true));
    if (m.stars) { ell(sx + r * 0.45, sy - r * 0.15, r * 0.82, r * 0.82, cols[Math.min(n - 1, Math.floor(sy / lh * n))]); }
    sky.stars = [];
    if (m.stars) for (let i = 0; i < 60; i++) sky.stars.push([Math.floor(hash(i, 3) * lw), Math.floor(hash(i, 9) * lh * 0.7), i]);
    G.buf = prev;
  };
  const drawStars = () => sky.stars.forEach(([x, y, i]) => { if (Math.floor(dyn.t * 1.2 + i * 0.37) % 6 !== 0) px(x, y, C('#fff6d8', true)); });
  const cloud = (x, y, s, c1, c2) => {
    ell(x, y + 3 * s, 15 * s, 3 * s, c2); ell(x, y, 12 * s, 4 * s, c1); ell(x - 8 * s, y + s, 7 * s, 3 * s, c1); ell(x + 9 * s, y + s, 8 * s, 3 * s, c1); ell(x + 2 * s, y - 3 * s, 8 * s, 4 * s, c1);
  };
  const drawClouds = () => {
    const m = IW.MODES[G.mode], c1 = C(m.cloud[0], true), c2 = C(m.cloud[1], true), span = G.lw + 90;
    [[0.1, 0.12, 1.1, 5], [0.55, 0.24, 0.8, 3], [0.3, 0.62, 0.9, 4], [0.85, 0.7, 1.2, 2.5]].forEach(([fx, fy, s, sp], i) => {
      const x = ((fx * G.lw + dyn.t * sp + i * 40) % span) - 45; cloud(Math.round(x), Math.round(fy * G.lh), s, c1, c2);
    });
  };
  const drawFlock = () => {
    const span = G.lw + 60, col = C('#f2a3b4');
    for (let i = 0; i < 5; i++) {
      const x = Math.round(((dyn.t * 9 + i * 7 + 30) % span) - 30 - Math.abs(i - 2) * 5), y = Math.round(G.lh * 0.2 + Math.abs(i - 2) * 4 + Math.sin(dyn.t * 0.8 + i) * 2), up = (Math.floor(dyn.t * 3 + i) & 1);
      px(x, y, col); px(x - 1, y + (up ? -1 : 1), col); px(x + 1, y + (up ? -1 : 1), col); px(x - 2, y + (up ? -2 : 2), col); px(x + 2, y + (up ? -2 : 2), col);
    }
  };
  const islet = (cx, cy, w) => {
    const f = IW.MODES[G.mode].far;
    poly([[cx - w, cy], [cx + w, cy], [cx + w * 0.25, cy + w * 1.1], [cx - w * 0.25, cy + w * 1.1]], C(f[2], true));
    poly([[cx - w, cy], [cx, cy + w * 0.3], [cx + w, cy], [cx, cy - w * 0.3]], C(f[1], true));
  };
  const drawFar = () => {
    const f = IW.MODES[G.mode].far, t = dyn.t, { ox, oy } = G;
    const b1 = Math.round(Math.sin(t * 0.8) * 2), b2 = Math.round(Math.sin(t * 0.7 + 2) * 2);
    // Mount Kenya, floating far away
    const mx = ox - 158, my = oy + 34 + b1;
    islet(mx, my, 24);
    poly([[mx - 20, my], [mx - 2, my - 40], [mx + 19, my]], C(f[0], true)); poly([[mx - 2, my - 40], [mx + 19, my], [mx + 4, my]], C(f[2], true));
    poly([[mx - 2, my - 40], [mx - 9, my - 28], [mx - 5, my - 30], [mx - 1, my - 26], [mx + 3, my - 30], [mx + 6, my - 27]], C(IW.MODES[G.mode].cloud[0], true));
    // a small acacia island
    const ax = ox + 156, ay = oy + 6 + b2;
    islet(ax, ay, 18); line(ax, ay - 1, ax, ay - 9, C(f[2], true)); ell(ax, ay - 10, 10, 3, C(f[2], true)); ell(ax - 1, ay - 12, 8, 2, C(f[0], true));
    // pebbles
    [[ox - 112, oy + 118, 4], [ox + 118, oy + 104, 5], [ox + 20, oy + 160, 3]].forEach(([x, y, w], i) => islet(x, y + Math.round(Math.sin(t * 0.9 + i) * 2), w));
  };

  Object.assign(IW, { build, drawScene, buildSky, sky, drawStars, drawClouds, drawFlock, drawFar, hash });
})();
