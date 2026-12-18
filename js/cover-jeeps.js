/* cover: two safari jeeps follow the winding road, one coming in and one heading out, on a loop */
(function () {
  var cover = document.querySelector('[data-cover]');
  if (!cover) return;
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
  var idle = false;
  function frame(now) {
    if (!cover.isConnected) return;
    if (!document.documentElement.classList.contains('sb-on') && !cover.classList.contains('is-leaving')) { last = 0; idle = true; return; }   /* the intro is tucked away: stop until it comes back */
    var dt = last ? Math.min(0.1, (now - last) / 1000) : 0; last = now;
    for (var i = 0; i < state.length; i++) {
      var s = state[i];
      s.u += s.dir * s.v * dt;
      if (s.u > 1.02) s.u = -0.02; else if (s.u < -0.02) s.u = 1.02;
      var u = Math.max(0, Math.min(1, s.u)), p = at(u), q = at(Math.min(1, u + 0.01));
      var persp = (p.vy - 16) / 404;                       /* 1 near the viewer, 0 at the horizon */
      var width = box.w * (box.w < 700 ? 0.62 : 0.15) * (0.1 + 0.9 * persp);
      var ahead = (s.dir > 0 ? p.x - q.x : q.x - p.x);       /* screen direction of travel, positive = heading left (the jeep drawing faces left) */
      var heading = Math.max(-1, Math.min(1, ahead / 14));
      var want = heading >= 0 ? Math.max(0.45, heading) : Math.min(-0.45, heading);
      s.sx += (want - s.sx) * Math.min(1, dt * 3);
      var bob = Math.sin(now / 280 + i * 2) * width * 0.004;
      var px = p.x, py = p.y, jw = width;
      s.el.style.transform = 'translate(' + (px - jw / 2).toFixed(1) + 'px,' + (py - jw * 0.54 + bob).toFixed(1) + 'px)';
      s.el.style.width = jw.toFixed(1) + 'px';
      s.el.firstElementChild.style.transform = 'scaleX(' + s.sx.toFixed(3) + ')';
      s.el.style.opacity = (u < 0.04 || u > 0.97) ? 0 : 1;
      s.el.classList.add('is-on');
      s.px = p.x; s.py = p.y; s.w = width;
      if (persp > 0.12 && u > 0.05 && u < 0.95 && now - (s.tt || 0) > 190 + (1 - persp) * 260) { s.tt = now; trail(s, p.x, p.y, width); }
      s.el.style.zIndex = 100 - Math.round((1 - p.y / VBH) * box.h / innerHeight * 200);   /* same depth order as the animals and trees */
    }
    requestAnimationFrame(frame);
  }
  measure();
  addEventListener('resize', measure);
  cover.addEventListener('sb:show', function () { measure(); if (idle) { idle = false; requestAnimationFrame(frame); } });
  requestAnimationFrame(frame);
})();
