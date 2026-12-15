/* cover: two safari jeeps follow the winding road, one coming in and one heading out, on a loop */
(function () {
  var cover = document.querySelector('[data-cover]');
  if (!cover || !document.documentElement.classList.contains('sb-on')) return;
  var road = cover.querySelector('#sbRoad'), land = cover.querySelector('.sb-land');
  var jeeps = [].slice.call(cover.querySelectorAll('.jp'));
  if (!road || !land || !jeeps.length || !road.getTotalLength) return;
  var VBW = 1600, VBH = 420, len = road.getTotalLength(), box = null;
  /* the path runs from the foreground (index 0) up to the horizon */
  var state = jeeps.map(function (el) { return { el: el, u: parseFloat(el.getAttribute('data-start')) || 0, v: parseFloat(el.getAttribute('data-speed')) || .01, dir: parseFloat(el.getAttribute('data-dir')) || 1, sx: 1 }; });
  function measure() { var r = land.getBoundingClientRect(), c = cover.getBoundingClientRect(); box = { x: r.left - c.left, y: r.top - c.top, w: r.width, h: r.height }; }
  function at(u) { var p = road.getPointAtLength(Math.max(0, Math.min(len, u * len))); return { x: box.x + p.x / VBW * box.w, y: box.y + p.y / VBH * box.h, vy: p.y }; }
  var last = 0, trailT = 0, scene = cover.querySelector('.sb-scene');
  function rnd(a, b) { return a + Math.random() * (b - a); }
  /* soft dust puffs left behind a jeep as it drives */
  function trail(s, x, y, w) {
    if (!scene) return;
    var d = document.createElement('i');
    d.className = 'sb-trail';
    d.style.cssText = 'left:' + (x + s.sx * w * 0.2).toFixed(1) + 'px;top:' + (y - w * 0.035).toFixed(1) + 'px;--s:' + (w * rnd(.2, .34)).toFixed(1) + 'px;--dx:' + (s.sx * w * rnd(.1, .35)).toFixed(1) + 'px';
    scene.appendChild(d);
    d.addEventListener('animationend', function () { d.remove(); });
  }
  /* ---- the camera journey ----
     On Enter or scroll the camera glides forward along the road. Nothing is redrawn: every layer of the scene (sky, skyline, hills,
     ground, pond, animals, trees, grass, jeeps) scales about the road's vanishing point by how near it is, so the near layers rush
     past while the far ones barely move, and the whole scene sways with the road's bends. */
  var DUR = 2800, KAPPA = .88, U_END = .72, running = false, runT = 0, cam = null;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function ease(p) { return p * p * (3 - 2 * p); }                         /* gentle in, gentle out */
  function clamp01(v) { return Math.max(0, Math.min(1, v)); }
  function vpPoint() { var p = at(1); return { x: p.x, y: p.y }; }
  function setupCam() {
    var vp = vpPoint(), H = innerHeight, W = innerWidth;
    var k = reduce ? .22 : KAPPA;                                           /* reduced motion: a small, slow push in */
    var x0 = at(0).x;
    /* where the camera's own bit of road sits on screen, for each moment of the journey */
    function lat(P) {
      var u = P * U_END, q = at(u), d = clamp01((q.y - vp.y) / (H - vp.y)), S = 1 / (1 - k * d * P);
      var raw = vp.x + S * (q.x - vp.x) - W / 2, q0 = at(0), raw0 = vp.x + (q0.x - vp.x) - W / 2;
      var c = (raw - raw0 * (1 - P)) / Math.max(.2, d * S);
      return reduce ? 0 : c * .85;
    }
    return { vp: vp, H: H, W: W, k: k, lat: lat, d: function (y) { return clamp01((y - vp.y) / (H - vp.y)); } };
  }
  function factor(d, P) { return 1 / (1 - cam.k * d * P); }
  function layerAnim(el, d, rect, edge) {
    var r = rect || el.getBoundingClientRect(), m = new DOMMatrix(getComputedStyle(el).transform);
    var ox = cam.vp.x - (r.left - m.m41), oy = cam.vp.y - (r.top - m.m42);
    el.style.transformOrigin = ox.toFixed(1) + 'px ' + oy.toFixed(1) + 'px';
    var frames = [], N = 14;
    for (var i = 0; i <= N; i++) {
      var P = ease(i / N), S = factor(d, P);
      var tx = -cam.lat(P) * d * S;
      if (edge) tx = Math.max(-(cam.W - cam.vp.x) * (S - 1), Math.min(cam.vp.x * (S - 1), tx));   /* full-width layers must never pull away from the screen edge */
      frames.push({ scale: S.toFixed(4), translate: tx.toFixed(1) + 'px 0px' });
    }
    el.animate(frames, { duration: DUR, easing: 'linear', fill: 'forwards' });
  }
  cover.addEventListener('sb:open', function () {
    cam = setupCam();
    var H = cam.H, vpy = cam.vp.y, sel = function (q) { return [].slice.call(cover.querySelectorAll(q)); };
    /* far layers */
    var fixed = [['.sb-sky', .14], ['.sb-skyline', .3], ['.sb-hills', .38], ['.sb-sil', .38], ['.sb-land', .8]];
    fixed.forEach(function (f) { sel(f[0]).forEach(function (el) { layerAnim(el, f[1], null, f[0] !== '.sb-skyline' && f[0] !== '.sb-sil'); }); });
    /* things standing on the ground: the nearer their feet are to the bottom of the screen, the more they travel */
    sel('.sb-scene > .an, .sb-tree, .sb-tuft').forEach(function (el) {
      var r = el.getBoundingClientRect();
      layerAnim(el, cam.d(r.bottom), r);
    });
    sel('.sb-pond').forEach(function (el) { var r = el.getBoundingClientRect(); layerAnim(el, cam.d((r.top + r.bottom) / 2), r); });
    running = true; runT = performance.now();
    cover.classList.add('is-running');
  });
  function frame(now) {
    if (!cover.isConnected) return;
    var dt = last ? Math.min(0.1, (now - last) / 1000) : 0; last = now;
    for (var i = 0; i < state.length; i++) {
      var s = state[i];
      s.u += s.dir * s.v * dt;
      if (s.u > 1.02) s.u = -0.02; else if (s.u < -0.02) s.u = 1.02;
      var u = Math.max(0, Math.min(1, s.u)), p = at(u), q = at(Math.min(1, u + 0.01));
      var persp = (p.vy - 16) / 404;                       /* 1 near the viewer, 0 at the horizon */
      var width = box.w * 0.15 * (0.1 + 0.9 * persp);
      var ahead = (s.dir > 0 ? p.x - q.x : q.x - p.x);       /* screen direction of travel, positive = heading left (the jeep drawing faces left) */
      var heading = Math.max(-1, Math.min(1, ahead / 14));
      var want = heading >= 0 ? Math.max(0.45, heading) : Math.min(-0.45, heading);
      s.sx += (want - s.sx) * Math.min(1, dt * 3);
      var bob = Math.sin(now / 280 + i * 2) * width * 0.004;
      var px = p.x, py = p.y, jw = width;
      if (running && cam) {                              /* ride the camera move like everything else on the ground */
        var P = ease(clamp01((now - runT) / DUR)), dd = cam.d(p.y), S = factor(dd, P);
        px = cam.vp.x + (p.x - cam.vp.x) * S - cam.lat(P) * dd * S; py = cam.vp.y + (p.y - cam.vp.y) * S; jw = width * S;
      }
      s.el.style.transform = 'translate(' + (px - jw / 2).toFixed(1) + 'px,' + (py - jw * 0.54 + bob).toFixed(1) + 'px)';
      s.el.style.width = jw.toFixed(1) + 'px';
      s.el.firstElementChild.style.transform = 'scaleX(' + s.sx.toFixed(3) + ')';
      s.el.style.opacity = (u < 0.04 || u > 0.97) ? 0 : 1;
      s.el.classList.add('is-on');
      s.px = p.x; s.py = p.y; s.w = width;
      if (!running && persp > 0.12 && u > 0.05 && u < 0.95 && now - (s.tt || 0) > 190 + (1 - persp) * 260) { s.tt = now; trail(s, p.x, p.y, width); }
      s.el.style.zIndex = 100 - Math.round((1 - p.y / VBH) * box.h / innerHeight * 200);   /* same depth order as the animals and trees */
    }
    requestAnimationFrame(frame);
  }
  measure();
  addEventListener('resize', measure);
  requestAnimationFrame(frame);
})();
