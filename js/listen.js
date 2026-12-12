/* Listen to this page: narrated audio with a synced highlight.
   Audio and timings are pre-built per page (assets/audio/<page>.mp3 + .json)
   by tools/build-audio.py, which uses __listenCollect() below to read the page
   exactly the way this script highlights it. */
(() => {
  'use strict';

  const BLOCKS = 'h1,h2,h3,h4,p,li,figcaption,blockquote,dt,dd,.bt__cap,[data-listen="on"]';
  const SKIP = 'nav,script,style,svg,noscript,.s-kicker,.s-eyebrow,.s-back,.proto,.story-nav,.progress,.sk-layer,.rd-more,.scene-ind,.ghost,.lb,dialog,[aria-hidden="true"],[data-listen="off"],details:not([open]) > :not(summary)';

  const SKIP_INLINE = 'script,style,svg,[aria-hidden="true"],.pula-word';

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);

  /* ── reading the page ── */
  const hash = (str) => {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
    return (h >>> 0).toString(36) + str.length.toString(36);
  };

  const visible = (el) => {
    if (!el.getClientRects().length) return false;
    const cs = getComputedStyle(el);
    return cs.visibility !== 'hidden' && cs.display !== 'none';
  };

  const readable = () => {
    const root = $('main') || document.body;
    const all = [...root.querySelectorAll(BLOCKS), ...document.querySelectorAll('footer ' + BLOCKS.split(',').join(', footer '))];
    return [...new Set(all)].filter((el) =>
      !el.closest(SKIP) && !el.querySelector(BLOCKS) && visible(el));
  };

  /* Normalised text of a block plus, for every character, the text node and
     offset it came from (so a sentence can be turned into a DOM Range). */
  const textMap = (el) => {
    let text = '';
    const map = [];
    let pendingSpace = false, pendingBreak = false;
    const walk = (node) => {
      if (node.nodeType === 3) {
        const s = node.nodeValue;
        for (let i = 0; i < s.length; i++) {
          if (/\s/.test(s[i])) { pendingSpace = true; continue; }
          if (text) {
            /* separate stacked blocks (a title above a tagline) as sentences */
            if (pendingBreak && !/[.!?:;,]$/.test(text)) { text += '.'; map.push(null); }
            if (pendingSpace || pendingBreak) { text += ' '; map.push(null); }
          }
          pendingSpace = pendingBreak = false;
          text += s[i];
          map.push([node, i]);
        }
      } else if (node.nodeType === 1) {
        if (node.matches(SKIP_INLINE)) return;
        if (node.tagName === 'BR') { pendingSpace = true; return; }
        if (node !== el && !visible(node)) return;
        const block = node !== el && !getComputedStyle(node).display.startsWith('inline');
        if (block) pendingBreak = true;
        node.childNodes.forEach(walk);
        if (block) pendingBreak = true;
      }
    };
    walk(el);
    return { text, map };
  };

  const sentencesOf = (text) => {
    const out = [];
    if (window.Intl && Intl.Segmenter) {
      for (const seg of new Intl.Segmenter('en', { granularity: 'sentence' }).segment(text)) {
        const t = seg.segment.trim();
        if (!t) continue;
        const c0 = seg.index + (seg.segment.length - seg.segment.trimStart().length);
        out.push([c0, c0 + t.length]);
      }
    } else if (text) out.push([0, text.length]);
    return out;
  };

  window.__listenCollect = () => readable().map((el) => {
    const { text } = textMap(el);
    return { h: hash(text), t: el.tagName.toLowerCase(), text, s: sentencesOf(text) };
  }).filter((b) => /\w/.test(b.text));

  /* ── player ── */
  const page = (location.pathname.split('/').pop() || '').replace(/\.html$/, '') || 'read';
  const base = 'assets/audio/' + (page === 'index' ? 'read' : page);
  const RATES = [0.85, 1, 1.25, 1.5];
  const hl = window.CSS && CSS.highlights && window.Highlight ? new Highlight() : null;
  if (hl) CSS.highlights.set('listen-now', hl);

  const icon = {
    head: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 14v-2a8 8 0 0 1 16 0v2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><rect x="3" y="13" width="4.5" height="7" rx="2" fill="currentColor"/><rect x="16.5" y="13" width="4.5" height="7" rx="2" fill="currentColor"/></svg>',
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
    pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1.2" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1.2" fill="currentColor"/></svg>',
    back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5a7 7 0 1 1-6.6 4.7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M5 4.5v5.2h5.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><text x="12" y="15.4" text-anchor="middle" font-size="7.5" font-weight="700" fill="currentColor" font-family="Instrument Sans, sans-serif">10</text></svg>',
    fwd: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5a7 7 0 1 0 6.6 4.7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M19 4.5v5.2h-5.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><text x="12" y="15.4" text-anchor="middle" font-size="7.5" font-weight="700" fill="currentColor" font-family="Instrument Sans, sans-serif">10</text></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
  };

  const fmt = (s) => {
    s = Math.max(0, Math.round(s));
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  };

  const init = (man) => {
    /* match manifest blocks to the page by text hash, in order */
    const queue = new Map();
    readable().forEach((el) => {
      const h = hash(textMap(el).text);
      (queue.get(h) || queue.set(h, []).get(h)).push(el);
    });
    const track = [];
    man.blocks.forEach((b) => {
      const q = queue.get(b.h);
      if (q && q.length) track.push({ el: q.shift(), t0: b.t0, t1: b.t1, s: b.s, h: b.h });
    });
    if (!track.length) return;

    const audio = new Audio();
    audio.preload = 'none';
    audio.src = base + '.mp3';
    const duration = man.duration;
    let rate = +localStorage.getItem('listen-rate') || 1;
    if (!RATES.includes(rate)) rate = 1;
    audio.playbackRate = rate;

    const ui = document.createElement('div');
    ui.className = 'listen';
    ui.innerHTML =
      '<button class="listen__open" type="button" aria-label="Listen to this page">' + icon.head + '<span>Listen</span></button>' +
      '<div class="listen__bar" role="group" aria-label="Audio player" hidden>' +
        '<button class="listen__btn" data-a="back" type="button" aria-label="Rewind 10 seconds">' + icon.back + '</button>' +
        '<button class="listen__btn listen__btn--play" data-a="play" type="button" aria-label="Play">' + icon.play + '</button>' +
        '<button class="listen__btn" data-a="fwd" type="button" aria-label="Forward 10 seconds">' + icon.fwd + '</button>' +
        '<div class="listen__scrub"><input type="range" min="0" max="' + Math.ceil(duration * 10) + '" value="0" aria-label="Seek"><span class="listen__time">0:00 / ' + fmt(duration) + '</span></div>' +
        '<button class="listen__rate" data-a="rate" type="button" aria-label="Playback speed">1×</button>' +
        '<button class="listen__btn listen__btn--x" data-a="close" type="button" aria-label="Close player">' + icon.close + '</button>' +
        '<p class="listen__tip" aria-hidden="true">Tip: click any paragraph to start from there</p>' +
      '</div>';
    document.body.appendChild(ui);

    const open = $('.listen__open', ui);
    const bar = $('.listen__bar', ui);
    const playBtn = $('[data-a="play"]', ui);
    const range = $('input', ui);
    const time = $('.listen__time', ui);
    const rateBtn = $('.listen__rate', ui);
    rateBtn.textContent = rate + '×';

    let cur = -1, curS = -1, raf = 0, userMoved = 0, seeking = false, active = false;
    const mapCache = new WeakMap();
    const mapOf = (el) => mapCache.get(el) || (mapCache.set(el, textMap(el)), mapCache.get(el));

    const now = () => audio.currentTime || 0;
    const find = (arr, t, f0, f1) => {
      let lo = 0, hi = arr.length - 1, ans = -1;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        if (f0(arr[mid]) <= t) { ans = mid; lo = mid + 1; } else hi = mid - 1;
      }
      return ans;
    };

    const rangeFor = (el, c0, c1) => {
      const { map } = mapOf(el);
      while (c0 < c1 && !map[c0]) c0++;
      while (c1 > c0 && !map[c1 - 1]) c1--;
      const a = map[c0], b = map[c1 - 1];
      if (!a || !b) return null;
      const r = new Range();
      r.setStart(a[0], a[1]);
      r.setEnd(b[0], b[1] + 1);
      return r;
    };

    const clearMarks = () => {
      if (hl) hl.clear();
      if (cur >= 0) track[cur].el.classList.remove('is-reading');
      cur = curS = -1;
    };

    const scrollTo = (el) => {
      if (performance.now() < userMoved) return;
      const r = el.getBoundingClientRect(), vh = innerHeight;
      if (r.top > vh * 0.14 && r.bottom < vh * 0.62) return;
      el.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
    };

    const sync = (force) => {
      const t = now();
      const i = find(track, t, (b) => b.t0);
      if (i < 0) return;
      const b = track[i];
      if (i !== cur || force) {
        if (cur >= 0 && cur !== i) track[cur].el.classList.remove('is-reading');
        cur = i; curS = -1;
        b.el.classList.add('is-reading');
        scrollTo(b.el);
      }
      const j = find(b.s, t, (s) => s[0]);
      if (j !== curS || force) {
        curS = j;
        if (hl) {
          hl.clear();
          const s = b.s[Math.max(0, j)];
          const r = s && rangeFor(b.el, s[2], s[3]);
          if (r) hl.add(r);
        }
      }
      if (!seeking) range.value = Math.round(t * 10);
      time.textContent = fmt(t) + ' / ' + fmt(duration);
      range.style.setProperty('--p', (t / duration * 100).toFixed(2) + '%');
    };

    const loop = () => { sync(); raf = requestAnimationFrame(loop); };
    const setPlaying = (on) => {
      playBtn.innerHTML = on ? icon.pause : icon.play;
      playBtn.setAttribute('aria-label', on ? 'Pause' : 'Play');
      ui.classList.toggle('is-playing', on);
      cancelAnimationFrame(raf);
      if (on) raf = requestAnimationFrame(loop); else sync();
    };

    /* the manifest stores sentence times in seconds from the start of the file */
    const seek = (t) => {
      audio.currentTime = Math.min(Math.max(0, t), duration - 0.05);
      sync(true);
    };
    const play = () => {
      if (audio.ended || now() >= duration - 0.1) seek(0);
      audio.play().catch(() => setPlaying(false));
    };

    const show = () => {
      active = true;
      ui.classList.add('is-open');
      open.hidden = true;
      bar.hidden = false;
      ui.classList.add('has-tip');
      setTimeout(() => ui.classList.remove('has-tip'), 7000);
    };
    const hide = () => {
      audio.pause();
      active = false;
      ui.classList.remove('is-open', 'has-tip');
      bar.hidden = true;
      open.hidden = false;
      clearMarks();
      open.focus({ preventScroll: true });
    };

    open.addEventListener('click', () => { show(); play(); });
    ui.addEventListener('click', (e) => {
      const a = e.target.closest('[data-a]');
      if (!a) return;
      const k = a.dataset.a;
      if (k === 'play') audio.paused ? play() : audio.pause();
      else if (k === 'back') seek(now() - 10);
      else if (k === 'fwd') seek(now() + 10);
      else if (k === 'close') hide();
      else if (k === 'rate') {
        rate = RATES[(RATES.indexOf(rate) + 1) % RATES.length];
        audio.playbackRate = rate;
        rateBtn.textContent = rate + '×';
        localStorage.setItem('listen-rate', rate);
      }
    });
    range.addEventListener('input', () => {
      seeking = true;
      time.textContent = fmt(range.value / 10) + ' / ' + fmt(duration);
      seek(range.value / 10);
    });
    range.addEventListener('change', () => { seeking = false; });

    audio.addEventListener('play', () => setPlaying(true));
    audio.addEventListener('pause', () => setPlaying(false));
    audio.addEventListener('ended', () => { setPlaying(false); clearMarks(); audio.currentTime = 0; range.value = 0; time.textContent = '0:00 / ' + fmt(duration); });

    /* click a paragraph while the player is open to start from there */
    document.addEventListener('click', (e) => {
      if (!active || e.target.closest('.listen, a, button, summary, input, .zoomable, dialog')) return;
      if (!getSelection().isCollapsed) return;
      const hit = track.find((b) => b.el.contains(e.target));
      if (!hit) return;
      ui.classList.remove('has-tip');
      seek(hit.t0);
      if (audio.paused) play();
    });

    ['wheel', 'touchmove', 'keydown'].forEach((ev) =>
      addEventListener(ev, () => { userMoved = performance.now() + 3500; }, { passive: true }));

    if ('mediaSession' in navigator) {
      const ms = navigator.mediaSession;
      const set = (n, f) => { try { ms.setActionHandler(n, f); } catch (_) { /* unsupported */ } };
      set('play', play);
      set('pause', () => audio.pause());
      set('seekbackward', () => seek(now() - 10));
      set('seekforward', () => seek(now() + 10));
      audio.addEventListener('play', () => {
        ms.metadata = new MediaMetadata({ title: document.title.replace(/ · Samantha$/, ''), artist: 'Samantha Mwenda' });
      });
    }

    addEventListener('pagehide', () => audio.pause());
    window._listen = { audio, seek, sync, track };
  };

  fetch(base + '.json').then((r) => (r.ok ? r.json() : null)).then((m) => { if (m && m.blocks) init(m); }).catch(() => {});
})();
