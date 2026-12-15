/* Kenya's Big 5: click to swap which animal is popping out of the intro card */
(function () {
  var btn = document.querySelector('[data-big5]');
  if (!btn) return;
  var items = [].slice.call(btn.querySelectorAll('.big5__a')), name = btn.querySelector('[data-big5-name]'), live = btn.querySelector('.big5__live');
  var cur = 0, html = document.documentElement;
  function show(i) {
    items[cur].classList.remove('is-on');
    cur = (i + items.length) % items.length;
    items[cur].classList.add('is-on');
    var n = items[cur].getAttribute('data-name');
    if (name) name.textContent = n;
    if (live) live.textContent = n;
  }
  items.forEach(function (el) { el.classList.remove('is-on'); });
  items[0].classList.add('is-on');
  function start() { btn.classList.add('is-ready'); }
  /* wait for the intro cover to clear before the first animal pops up */
  if (html.classList.contains('sb-on')) {
    new MutationObserver(function (m, o) {
      if (!html.classList.contains('sb-on')) { o.disconnect(); setTimeout(start, 1500); }
    }).observe(html, { attributes: true, attributeFilter: ['class'] });
  } else setTimeout(start, 700);
  btn.addEventListener('click', function () { if (!btn.classList.contains('is-ready')) return; show(cur + 1); });
})();
