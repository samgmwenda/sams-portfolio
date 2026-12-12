/* ════════════════════════════════════════════════════════════
   Isometric pixel renderer.
   Every shape is filled by a tiny scanline rasteriser straight into
   a Uint32 buffer, so there is no anti-aliasing, no blur and no
   in-between colours. The canvas is then scaled up with
   image-rendering: pixelated.
   ════════════════════════════════════════════════════════════ */
(() => {
  'use strict';
  const IW = (window.IW = window.IW || {});
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  /* ───────── palettes ───────── */
  const MODES = {
    golden: { label: 'Golden hour', sky: ['#fbe6c4', '#f9d5ae', '#f6c1a6', '#eeaaa8', '#d99bb0'], sun: '#fff3d1', glow: ['#fdebc9', '#fbdcb0'], sunAt: [0.78, 0.2], cloud: ['#fff6ea', '#f3d9c8'], tint: ['#ff9d5c', 0.1], far: ['#e3a9a6', '#f0c7bd', '#d89fa8'], win: '#8f6f86' },
    day: { label: 'Daytime', sky: ['#d6eef8', '#c3e4f4', '#aedaf0', '#9ccdea', '#8cc0e4'], sun: '#fffbe3', glow: ['#e9f7fb', '#dff1f8'], sunAt: [0.78, 0.2], cloud: ['#ffffff', '#e1eff7'], tint: null, far: ['#adc6dc', '#cfe0ee', '#9db8d2'], win: '#7a99b8' },
    night: { label: 'Night', sky: ['#1b1f4b', '#252a5c', '#30356d', '#3c3c7a', '#4a4281'], sun: '#f6f2dc', glow: ['#39407a', '#2e336a'], sunAt: [0.78, 0.2], cloud: ['#555a8c', '#42467a'], tint: ['#1d2556', 0.5], far: ['#323670', '#454988', '#2a2d62'], win: '#ffd478', winRaw: true, stars: true },
  };
  const MODE_ORDER = ['golden', 'day', 'night'];

  const MAT = {
    cream: { t: '#f8f2e6', l: '#e9dfcc', r: '#d3c7b0' },
    rock: { t: '#cdbba7', l: '#b9a590', r: '#9f8b7a' },
    sandA: { t: '#f4e4c6', l: '#e3cba1', r: '#cdb386' }, sandB: { t: '#eedcb8', l: '#e3cba1', r: '#cdb386' },
    lilacA: { t: '#e6dcf3', l: '#d3c3e8', r: '#bba8d6' }, lilacB: { t: '#ddd0ee', l: '#d3c3e8', r: '#bba8d6' },
    skyA: { t: '#d3e6f2', l: '#bcd6e8', r: '#a2c0d6' }, skyB: { t: '#c6dcec', l: '#bcd6e8', r: '#a2c0d6' },
    sageA: { t: '#cfe0bf', l: '#b9d0a8', r: '#9fb98f' }, sageB: { t: '#c3d7b2', l: '#b9d0a8', r: '#9fb98f' },
    warmA: { t: '#f3d9c3', l: '#e6c3a6', r: '#d0aa8c' }, warmB: { t: '#ecd0b6', l: '#e6c3a6', r: '#d0aa8c' },
    waterA: { t: '#a8d8e0', l: '#86bcc9', r: '#6da5b4' }, waterB: { t: '#9bcfd9', l: '#86bcc9', r: '#6da5b4' },
    fieldA: { t: '#a9c58e', l: '#8fae75', r: '#789961' }, fieldB: { t: '#9dbb82', l: '#8fae75', r: '#789961' },
    lilac: { t: '#cbb8e6', l: '#b19bd3', r: '#957fb9' },
    sky: { t: '#bcdaec', l: '#9cc0da', r: '#80a6c4' },
    clay: { t: '#eaa688', l: '#d58867', r: '#b86d50' },
    sage: { t: '#bdd4ae', l: '#a0be92', r: '#84a378' },
    sand: { t: '#f1dcb4', l: '#e0c294', r: '#c9a779' },
    sun: { t: '#f7d98a', l: '#e8c167', r: '#d0a64b' },
    dark: { t: '#52466b', l: '#3f3558', r: '#2e2644' },
    wood: { t: '#9a7458', l: '#80604a', r: '#654a39' },
  };

  /* ───────── buffer + colour ───────── */
  const G = { lw: 0, lh: 0, buf: null, ox: 0, oy: 0, bob: 0, mode: 'golden' };
  const cache = {};
  const rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const C = (hex, raw) => {
    const k = (raw ? '!' : G.mode[0]) + hex; let v = cache[k]; if (v !== undefined) return v;
    let [r, g, b] = rgb(hex); const tn = MODES[G.mode].tint;
    if (!raw && tn) { const t = rgb(tn[0]); r = lerp(r, t[0], tn[1]); g = lerp(g, t[1], tn[1]); b = lerp(b, t[2], tn[1]); }
    v = ((255 << 24) | (Math.round(b) << 16) | (Math.round(g) << 8) | Math.round(r)) >>> 0; cache[k] = v; return v;
  };
  const M3 = (m, f) => C(MAT[m][f]);
  const dark = (c, k = 0.8) => ((255 << 24) | (((c >> 16 & 255) * k | 0) << 16) | (((c >> 8 & 255) * k | 0) << 8) | ((c & 255) * k | 0)) >>> 0;

  /* ───────── primitives ───────── */
  const px = (x, y, c) => { if (x >= 0 && y >= 0 && x < G.lw && y < G.lh) G.buf[y * G.lw + x] = c; };
  const rect = (x, y, w, h, c) => {
    const x0 = Math.max(0, x), x1 = Math.min(G.lw, x + w), y1 = Math.min(G.lh, y + h);
    for (let j = Math.max(0, y); j < y1; j++) if (x1 > x0) G.buf.fill(c, j * G.lw + x0, j * G.lw + x1);
  };
  const xs = [];
  const poly = (pts, c) => {
    const n = pts.length; let mn = 1e9, mx = -1e9;
    for (let i = 0; i < n; i++) { const y = pts[i][1]; if (y < mn) mn = y; if (y > mx) mx = y; }
    const y0 = Math.max(0, Math.ceil(mn - 0.5)), y1 = Math.min(G.lh - 1, Math.ceil(mx - 0.5) - 1);
    for (let y = y0; y <= y1; y++) {
      const yc = y + 0.5; xs.length = 0;
      for (let i = 0; i < n; i++) {
        const a = pts[i], b = pts[(i + 1) % n];
        if ((a[1] <= yc && b[1] > yc) || (b[1] <= yc && a[1] > yc)) xs.push(a[0] + (yc - a[1]) * (b[0] - a[0]) / (b[1] - a[1]));
      }
      xs.sort((p, q) => p - q);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const xa = Math.max(0, Math.ceil(xs[k] - 0.5)), xb = Math.min(G.lw - 1, Math.ceil(xs[k + 1] - 0.5) - 1);
        if (xa <= xb) G.buf.fill(c, y * G.lw + xa, y * G.lw + xb + 1);
      }
    }
  };
  // ellipse; xmin/xmax clip it into a lit half and a shaded half
  const ell = (cx, cy, rx, ry, c, xmin = -1e9, xmax = 1e9) => {
    for (let y = Math.ceil(cy - ry - 0.5); y <= Math.floor(cy + ry - 0.5); y++) {
      const t = (y + 0.5 - cy) / ry; if (t < -1 || t > 1) continue;
      const d = rx * Math.sqrt(1 - t * t);
      const xa = Math.max(Math.ceil(cx - d - 0.5), Math.ceil(xmin)), xb = Math.min(Math.ceil(cx + d - 0.5) - 1, Math.floor(xmax));
      for (let x = xa; x <= xb; x++) px(x, y, c);
    }
  };
  const line = (x0, y0, x1, y1, c) => {
    x0 |= 0; y0 |= 0; x1 |= 0; y1 |= 0;
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
    for (;;) { px(x0, y0, c); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
  };
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const ditherDisc = (cx, cy, r, c, density) => {
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
      if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r * r && BAYER[(y & 3) * 4 + (x & 3)] < density * 16) px(x, y, c);
    }
  };
  // draws a character-grid sprite; the anchor is bottom centre
  const sprite = (rows, pal, x, y, flip, raw) => {
    const w = rows[0].length, h = rows.length;
    for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
      const ch = rows[r][flip ? w - 1 - c : c]; if (ch === '.') continue;
      const col = pal[ch]; px(x - (w >> 1) + c, y - h + r, typeof col === 'string' ? C(col, raw) : col);
    }
  };
  const shadow = (x, y, rx, ry) => {
    for (let j = -ry; j <= ry; j++) for (let i = -rx; i <= rx; i++) {
      if ((i / (rx + 0.5)) ** 2 + (j / (ry + 0.5)) ** 2 <= 1) { const X = x + i, Y = y + j; if (X >= 0 && Y >= 0 && X < G.lw && Y < G.lh) G.buf[Y * G.lw + X] = dark(G.buf[Y * G.lw + X]); }
    }
  };

  /* ───────── isometric projection (2:1) ───────── */
  const P = (gx, gy, z) => [Math.round(G.ox + (gx - gy) * 10), Math.round(G.oy + (gx + gy) * 5 - z * 5) + G.bob];
  const gp = (c, g) => poly(g.map((p) => P(p[0], p[1], p[2])), c);
  const box = (x0, y0, z0, w, d, h, m) => {
    const x1 = x0 + w, y1 = y0 + d, z1 = z0 + h;
    gp(M3(m, 'l'), [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]]);
    gp(M3(m, 'r'), [[x1, y1, z1], [x1, y0, z1], [x1, y0, z0], [x1, y1, z0]]);
    gp(M3(m, 't'), [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]);
  };
  // b = [x0, y0, z0, w, d]; fl paints on the +y face, fr on the +x face (u along the face, v up)
  const fl = (b, u0, u1, v0, v1, c) => { const Y = b[1] + b[4]; gp(c, [[b[0] + u0, Y, b[2] + v1], [b[0] + u1, Y, b[2] + v1], [b[0] + u1, Y, b[2] + v0], [b[0] + u0, Y, b[2] + v0]]); };
  const fr = (b, u0, u1, v0, v1, c) => { const X = b[0] + b[3]; gp(c, [[X, b[1] + u0, b[2] + v1], [X, b[1] + u1, b[2] + v1], [X, b[1] + u1, b[2] + v0], [X, b[1] + u0, b[2] + v0]]); };
  const pyr = (x0, y0, z0, w, d, h, m) => {
    const x1 = x0 + w, y1 = y0 + d, cx = x0 + w / 2, cy = y0 + d / 2, zt = z0 + h;
    gp(M3(m, 'l'), [[x0, y1, z0], [x1, y1, z0], [cx, cy, zt]]);
    gp(M3(m, 'r'), [[x1, y1, z0], [x1, y0, z0], [cx, cy, zt]]);
  };
  const win = () => C(MODES[G.mode].win, !!MODES[G.mode].winRaw);

  Object.assign(IW, { G, MODES, MODE_ORDER, MAT, clamp, lerp, C, M3, dark, px, rect, poly, ell, line, ditherDisc, sprite, shadow, P, gp, box, fl, fr, pyr, win, BAYER });
})();
