/* World layout: tiles, walkability, path finding and painter ordering. */
(() => {
  'use strict';
  const IW = window.IW;
  const key = (x, y) => x + ',' + y;
  const T = new Map();
  const add = (x, y, h, a, b) => T.set(key(x, y), { x, y, h, a, b: b || a, depth: 2 });
  const fillR = (x0, y0, x1, y1, h, a, b) => { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) add(x, y, h, a, b); };

  // the central hub, four stair arms and four platforms, one per case study
  fillR(5, 5, 9, 9, 2, 'sandA', 'sandB');
  fillR(6, 4, 8, 4, 3, 'cream'); fillR(6, 3, 8, 3, 4, 'cream');
  fillR(4, 6, 4, 8, 3, 'cream'); fillR(3, 6, 3, 8, 4, 'cream');
  fillR(10, 6, 10, 8, 3, 'cream'); fillR(11, 6, 11, 8, 4, 'cream');
  fillR(6, 10, 8, 10, 3, 'cream'); fillR(6, 11, 8, 11, 4, 'cream');
  fillR(5, 0, 9, 2, 4, 'lilacA', 'lilacB');
  fillR(0, 5, 2, 9, 4, 'skyA', 'skyB');
  fillR(12, 5, 14, 9, 4, 'sageA', 'sageB');
  fillR(5, 12, 9, 14, 4, 'warmA', 'warmB');
  [[12, 5], [12, 6], [14, 9]].forEach(([x, y]) => add(x, y, 3, 'waterA', 'waterB'));
  [[9, 13], [9, 14], [8, 14]].forEach(([x, y]) => add(x, y, 4, 'fieldA', 'fieldB'));

  // every island is a clean slab; a stepped "stalactite" (UNDER) hangs below each one
  T.forEach((t) => { t.depth = t.a === 'cream' || t.a === 'waterA' ? 2 : 3; });
  const UNDER = [
    [6, 6, -3, 3, 3, 2], [6.5, 6.5, -6, 2, 2, 3], [7.15, 7.15, -8, 0.7, 0.7, 2],
    [6.5, 0.5, -1, 2, 2, 2], [7.2, 1.2, -3, 0.6, 0.6, 2],
    [0.5, 6.5, -1, 2, 2, 2], [1.2, 7.2, -3, 0.6, 0.6, 2],
    [12.5, 6.5, -1, 2, 2, 2], [13.2, 7.2, -3, 0.6, 0.6, 2],
    [6.5, 12.5, -1, 2, 2, 2], [7.2, 13.2, -3, 0.6, 0.6, 2],
  ];
  /* things that stand on the world */
  const TREES = [
    { k: 'acacia', x: 9, y: 1 }, { k: 'jac', x: 5, y: 1 },
    { k: 'acacia', x: 2, y: 5 }, { k: 'jac', x: 0, y: 9 }, { k: 'acacia', x: 5, y: 14 },
  ];
  const FLAMINGOS = [{ x: 12, y: 5, f: 1 }, { x: 12, y: 6, f: -1 }, { x: 14, y: 9, f: 1 }];
  const SPOTS = [
    { id: 'about', num: 'ME', short: 'About me', title: 'The cottage', hint: 'Read my letter', panel: 'p-about', doors: [[5, 6], [6, 5]], side: 'up', anchor: [5.5, 5.5, 10.4], box: [5, 5, 2, 1, 1, 8] },
    { id: 'case-01', num: '01', short: 'Profile editor', title: 'Case 01 · Profile editor', hint: 'Enter Case 01: Profile editor', panel: 'p-case1', doors: [[7, 2]], side: 'right', anchor: [9, 1, 14], box: [6, 0, 4, 3, 2, 15] },
    { id: 'case-02', num: '02', short: 'Me view', title: 'Case 02 · Me view', hint: 'Enter Case 02: Me view', panel: 'p-case2', doors: [[2, 7]], side: 'left', anchor: [0, 7.5, 12], box: [0, 6, 4, 2, 3, 13] },
    { id: 'case-03', num: '03', short: 'Multi-model', title: 'Case 03 · Multi-model Critique', hint: 'Enter Case 03: Multi-model Critique', panel: 'p-case3', doors: [[13, 9]], side: 'right', anchor: [15, 7, 10], box: [13, 5, 4, 2, 4, 11] },
    { id: 'case-04', num: '04', short: 'Wakala', title: 'Case 04 · Wakala', hint: 'Enter Case 04: Wakala', panel: 'p-case4', doors: [[8, 13]], side: 'left', anchor: [5, 14, 6], box: [5, 12, 4, 3, 2, 8] },
    { id: 'contact', num: 'HI', short: 'Say hi', title: 'The post box', hint: 'Say hi', panel: 'p-contact', doors: [[9, 6], [8, 5]], side: 'right', anchor: [10, 5.5, 4.6], box: [9, 5, 2, 1, 1, 3] },
  ];
  const CRANK = { id: 'crank', num: '*', short: 'Turn the crank', side: 'left', anchor: [5, 9.5, 5.6], title: 'The crank', hint: 'Turn the crank to change the light', doors: [[6, 9], [5, 8]], box: [5, 9, 2, 1, 1, 3] };
  const NOTES = [
    { id: 'H1', x: 7, y: 7, t: "People aren't one thing.", s: "We show up differently with a close teammate than in front of the whole company. Software shouldn't pretend otherwise." },
    { id: 'H2', x: 9, y: 2, t: 'Make the next step tiny.', s: 'Three small, well-timed suggestions beat one giant form. Progress should feel like a win, not homework.' },
    { id: 'H3', x: 2, y: 9, t: 'The person stays in charge.', s: 'Smart help is lovely, until it takes over. Control, preview and a way to say "not yet" come standard.' },
    { id: 'H4', x: 9, y: 12, t: 'Shipping is a design skill.', s: "Error states, UX copy and the awkward edge cases are where good ideas survive contact with reality, or don't." },
  ];

  const blocked = new Set();
  [...SPOTS, CRANK].forEach((s) => { const [x0, y0, , w, d] = s.box; for (let x = x0; x < x0 + w; x++) for (let y = y0; y < y0 + d; y++) blocked.add(key(x, y)); });
  TREES.forEach((t) => blocked.add(key(t.x, t.y)));
  T.forEach((t) => { if (t.a === 'waterA') blocked.add(key(t.x, t.y)); });

  const walkable = (x, y) => T.has(key(x, y)) && !blocked.has(key(x, y));
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const findPath = (sx, sy, goals) => {
    const goal = new Set(goals.map((g) => key(g[0], g[1])));
    const prev = new Map([[key(sx, sy), null]]), q = [[sx, sy]];
    while (q.length) {
      const [x, y] = q.shift();
      if (goal.has(key(x, y))) { const out = []; let k = key(x, y); while (prev.get(k)) { const p = prev.get(k); out.unshift(k.split(',').map(Number)); k = key(p[0], p[1]); } return out; }
      for (const [dx, dy] of DIRS) {
        const nx = x + dx, ny = y + dy, k = key(nx, ny);
        if (prev.has(k) || !walkable(nx, ny) || Math.abs(T.get(k).h - T.get(key(x, y)).h) > 1) continue;
        prev.set(k, [x, y]); q.push([nx, ny]);
      }
    }
    return null;
  };

  /* painter's ordering for axis-aligned boxes b = [x0, y0, z0, x1, y1, z1] */
  const overlapXY = (a, b) => a[0] < b[3] && b[0] < a[3] && a[1] < b[4] && b[1] < a[4];
  const relation = (a, b) => { // -1: a first, 1: b first, 0: free
    const aB = a[3] <= b[0] || a[4] <= b[1], bB = b[3] <= a[0] || b[4] <= a[1];
    if (aB && !bB) return -1; if (bB && !aB) return 1; if (aB && bB) return 0;
    if (overlapXY(a, b)) { if (a[5] <= b[2]) return -1; if (b[5] <= a[2]) return 1; }
    return 0;
  };
  const sortItems = (items) => {
    const n = items.length, out = [], deg = new Array(n).fill(0), adj = items.map(() => []), done = new Array(n).fill(false);
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const r = relation(items[i].b, items[j].b); if (r < 0) { adj[i].push(j); deg[j]++; } else if (r > 0) { adj[j].push(i); deg[i]++; } }
    const k = (i) => items[i].b[0] + items[i].b[1] + items[i].b[2] * 0.01;
    for (let c = 0; c < n; c++) {
      let best = -1;
      for (let i = 0; i < n; i++) if (!done[i] && deg[i] === 0 && (best < 0 || k(i) < k(best))) best = i;
      if (best < 0) for (let i = 0; i < n; i++) if (!done[i] && (best < 0 || k(i) < k(best))) best = i;
      done[best] = true; out.push(items[best]); adj[best].forEach((j) => { deg[j]--; });
    }
    return out;
  };
  // index at which a moving box has to be drawn: right before the first thing that is in front of it
  const insertAt = (order, b) => { for (let i = 0; i < order.length; i++) if (relation(b, order[i].b) < 0) return i; return order.length; };

  Object.assign(IW, { T, key, TREES, FLAMINGOS, SPOTS, CRANK, NOTES, UNDER, blocked, walkable, findPath, sortItems, insertAt });
})();
