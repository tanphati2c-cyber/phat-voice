/* ngotanphat.com · page behaviour.
   The signature move lives here: one demo, two takes (EN and VI of the same
   script). Switching language mid-read jumps to the same line in the other take
   and crossfades, so the read carries on. Everything else is small: one audio
   at a time across the page, a reel bar that shows what is playing, a video
   screen, and a mailto booking form. */
(function () {
  'use strict';
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var mmss = function (t) { t = Math.max(0, t || 0); return Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0'); };

  if (window.ScrollCraft) ScrollCraft.mount(document.body);

  /* ------------------------------------------------ one-voice-at-a-time -- */
  var reel = $('[data-reel]');
  var reelTitle = $('[data-reel-title]');
  var reelBtn = $('[data-reel-toggle]');
  var current = null; // { title, play(), pause(), playing(), progress() }

  function claim(owner) {
    if (current && current !== owner) current.pause();
    current = owner;
    reelBtn.disabled = false;
    reelTitle.textContent = owner.title();
    syncReel();
  }
  function syncReel() {
    var on = !!(current && current.playing());
    reel.setAttribute('data-playing', on ? 'true' : 'false');
    reelBtn.setAttribute('aria-label', on ? metroBtn.getAttribute('data-label-pause') : metroBtn.getAttribute('data-label-play'));
  }
  reelBtn.addEventListener('click', function () {
    if (!current) return;
    if (current.playing()) current.pause(); else current.play();
  });
  (function tick() {
    if (current) reel.style.setProperty('--rp', current.progress().toFixed(4));
    requestAnimationFrame(tick);
  })();

  /* ------------------------------------------------- the bilingual demo -- */
  var cfg = window.METRO;
  var room = $('[data-metro]');
  var metroBtn = $('[data-metro-play]');
  var sw = $('.switch');
  var timeEl = $('[data-metro-time]');
  var takes = { en: $('.take[data-take="en"]'), vi: $('.take[data-take="vi"]') };
  var lines = $$('.line');
  var rail = $('.script__rail');
  var lang = room.getAttribute('data-lang');
  var audio = {}, gain = {}, ctx = null;

  ['en', 'vi'].forEach(function (k) {
    var a = new Audio();
    a.preload = 'auto';
    a.src = cfg[k].src;
    a.addEventListener('ended', function () { if (k === lang) { setPlaying(false); } });
    audio[k] = a;
  });

  // Line starts for each take. Same script, so the counts match once the
  // script is in; until then fall back to proportional time, snapped to the
  // nearest pause.
  function lineIndex(k, t) {
    var L = cfg[k].lines; if (!L || !L.length) return -1;
    var i = 0; while (i + 1 < L.length && L[i + 1] <= t + 0.02) i++;
    return i;
  }
  function mapTime(from, to, t) {
    var A = cfg[from].lines, B = cfg[to].lines;
    if (A && B && A.length && A.length === B.length) {
      var i = lineIndex(from, t);
      var a0 = A[i], a1 = i + 1 < A.length ? A[i + 1] : cfg[from].dur;
      var b0 = B[i], b1 = i + 1 < B.length ? B[i + 1] : cfg[to].dur;
      var f = Math.min(1, Math.max(0, (t - a0) / Math.max(0.01, a1 - a0)));
      // land at the start of the same line: a listener hears the sentence
      // whole rather than half a word. Past the middle of a long line, keep the
      // proportional point instead so the jump does not feel like a rewind.
      return (f < 0.55 || (a1 - a0) < 3.5) ? b0 : b0 + f * (b1 - b0);
    }
    return Math.min(cfg[to].dur - 0.05, t * cfg[to].dur / cfg[from].dur);
  }

  function ensureCtx() {
    if (ctx || !(window.AudioContext || window.webkitAudioContext)) return;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      ['en', 'vi'].forEach(function (k) {
        var src = ctx.createMediaElementSource(audio[k]);
        gain[k] = ctx.createGain();
        gain[k].gain.value = k === lang ? 1 : 0;
        src.connect(gain[k]).connect(ctx.destination);
      });
    } catch (e) { ctx = null; }
  }
  function fade(k, to, sec) {
    if (ctx && gain[k]) {
      var g = gain[k].gain, now = ctx.currentTime;
      g.cancelScheduledValues(now); g.setValueAtTime(g.value, now); g.linearRampToValueAtTime(to, now + sec);
    } else {
      audio[k].volume = to; // desktop fallback; iOS ignores volume, so the pause below does the work
    }
  }

  var playing = false;
  function setPlaying(on) {
    playing = on;
    room.setAttribute('data-playing', on ? 'true' : 'false');
    metroBtn.setAttribute('aria-label', metroBtn.getAttribute(on ? 'data-label-pause' : 'data-label-play'));
    syncReel();
  }
  var metroOwner = {
    title: function () { return 'Metro · ' + (lang === 'en' ? 'English' : 'Tiếng Việt'); },
    playing: function () { return playing; },
    progress: function () { var a = audio[lang]; return a.duration ? a.currentTime / a.duration : 0; },
    play: function () {
      ensureCtx(); if (ctx && ctx.state === 'suspended') ctx.resume();
      claim(metroOwner);
      fade(lang, 1, 0.01);
      var p = audio[lang].play(); if (p && p.catch) p.catch(function () { setPlaying(false); });
      setPlaying(true);
    },
    pause: function () { audio.en.pause(); audio.vi.pause(); setPlaying(false); }
  };

  metroBtn.addEventListener('click', function () { playing ? metroOwner.pause() : metroOwner.play(); });

  function setLang(next) {
    if (next === lang) return;
    var prev = lang, t = audio[prev].currentTime;
    lang = next;
    room.setAttribute('data-lang', next);
    sw.setAttribute('data-lang', next);
    $$('[data-metro-lang]', sw).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-metro-lang') === next ? 'true' : 'false'); });
    takes.en.setAttribute('data-active', next === 'en' ? 'true' : 'false');
    takes.vi.setAttribute('data-active', next === 'vi' ? 'true' : 'false');
    if (current === metroOwner) reelTitle.textContent = metroOwner.title();
    var target = mapTime(prev, next, t);
    audio[next].currentTime = target;
    if (playing) {
      ensureCtx();
      fade(next, 0, 0.001);
      audio[next].play();
      fade(next, 1, reduce ? 0.05 : 0.28);
      fade(prev, 0, reduce ? 0.05 : 0.28);
      setTimeout(function () { if (lang !== prev) audio[prev].pause(); }, 320);
    } else {
      fade(next, 1, 0.01); fade(prev, 0, 0.01);
    }
  }
  $$('[data-metro-lang]', sw).forEach(function (b) {
    b.addEventListener('click', function () { setLang(b.getAttribute('data-metro-lang')); });
  });

  // seek by clicking a take: switches to that take at that point
  ['en', 'vi'].forEach(function (k) {
    takes[k].addEventListener('click', function (e) {
      var w = $('.wave', takes[k]).getBoundingClientRect();
      var f = Math.min(1, Math.max(0, (e.clientX - w.left) / w.width));
      var t = f * cfg[k].dur;
      if (k !== lang) { var was = playing; setLangSilently(k); audio[k].currentTime = t; if (was) metroOwner.play(); }
      else audio[k].currentTime = t;
      if (!playing) metroOwner.play();
    });
  });
  function setLangSilently(k) {
    var prev = lang; audio[prev].pause(); lang = k;
    room.setAttribute('data-lang', k); sw.setAttribute('data-lang', k);
    $$('[data-metro-lang]', sw).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-metro-lang') === k ? 'true' : 'false'); });
    takes.en.setAttribute('data-active', k === 'en' ? 'true' : 'false');
    takes.vi.setAttribute('data-active', k === 'vi' ? 'true' : 'false');
    fade(k, 1, 0.01); fade(prev, 0, 0.01);
  }

  lines.forEach(function (ln) {
    ln.addEventListener('click', function () {
      var i = +ln.getAttribute('data-i');
      audio[lang].currentTime = cfg[lang].lines[i] + 0.01;
      if (!playing) metroOwner.play();
    });
  });

  var lastLine = -2;
  (function frame() {
    var ta = audio[lang], t = ta.currentTime;
    ['en', 'vi'].forEach(function (k) {
      var tk = k === lang ? t : mapTime(lang, k, t);
      takes[k].style.setProperty('--pos', (tk / cfg[k].dur).toFixed(4));
    });
    timeEl.textContent = mmss(t) + ' / ' + mmss(cfg[lang].dur);
    if (lines.length) {
      var i = lineIndex(lang, t);
      if (i !== lastLine) {
        lastLine = i;
        lines.forEach(function (ln, j) {
          ln.setAttribute('data-on', j === i ? 'true' : 'false');
          $$('span', ln).forEach(function (sp) { sp.setAttribute('data-voiced', sp.getAttribute('data-take') === lang ? 'true' : 'false'); });
        });
        var on = lines[Math.max(0, i)];
        rail.style.transform = 'translateY(' + (-Math.max(0, on.offsetTop - (innerWidth < 900 ? 16 : 52))) + 'px)';
      }
    }
    requestAnimationFrame(frame);
  })();
  // initial voiced flags
  lines.forEach(function (ln) { $$('span', ln).forEach(function (sp) { sp.setAttribute('data-voiced', sp.getAttribute('data-take') === lang ? 'true' : 'false'); }); });

  // the two takes draw themselves in once, when the room first arrives
  var roomSec = document.getElementById('listen');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { roomSec.classList.add('is-in'); io.disconnect(); } }); }, { threshold: 0.35 });
    io.observe(room);
  } else roomSec.classList.add('is-in');

  /* --------------------------------------------------------- spot reads -- */
  var spotAudio = new Audio(); spotAudio.preload = 'none';
  var spotBtn = null;
  var spotOwner = {
    title: function () { return spotBtn ? spotBtn.getAttribute('data-title') : ''; },
    playing: function () { return !spotAudio.paused; },
    progress: function () { return spotAudio.duration ? spotAudio.currentTime / spotAudio.duration : 0; },
    play: function () { claim(spotOwner); spotAudio.play(); markSpot(); },
    pause: function () { spotAudio.pause(); markSpot(); }
  };
  function markSpot() {
    $$('[data-track]').forEach(function (b) { b.setAttribute('data-playing', b === spotBtn && !spotAudio.paused ? 'true' : 'false'); });
    syncReel();
  }
  ['play', 'pause', 'ended'].forEach(function (ev) { spotAudio.addEventListener(ev, markSpot); });
  $$('[data-track]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (spotBtn === b && !spotAudio.paused) { spotOwner.pause(); return; }
      if (spotBtn !== b) { spotBtn = b; spotAudio.src = b.getAttribute('data-src'); }
      spotOwner.play();
    });
  });

  /* ------------------------------------------------------------- screen -- */
  var screen = $('[data-screen]'), vid = $('video', screen);
  $$('[data-video]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (current) current.pause();
      vid.poster = b.getAttribute('data-poster'); vid.src = b.getAttribute('data-video');
      $('[data-screen-title]', screen).textContent = b.getAttribute('data-title');
      screen.setAttribute('data-vertical', b.hasAttribute('data-vertical') ? 'true' : 'false');
      screen.showModal(); var p = vid.play(); if (p && p.catch) p.catch(function () {});
    });
  });
  function closeScreen() { vid.pause(); vid.removeAttribute('src'); vid.load(); if (screen.open) screen.close(); }
  $('[data-screen-close]', screen).addEventListener('click', closeScreen);
  screen.addEventListener('close', function () { vid.pause(); });
  screen.addEventListener('click', function (e) { if (e.target === screen) closeScreen(); });

  /* ------------------------------------------------------- chapter folio -- */
  var chLinks = $$('.reel__folio nav a');
  var chFor = { listen: ['listen'], work: ['work', 'spots'], method: ['method'] };
  var secs = $$('main > section');
  function folio() {
    var mid = innerHeight * 0.45, on = null;
    secs.forEach(function (s) { var r = s.getBoundingClientRect(); if (r.top <= mid && r.bottom > mid) on = s; });
    var key = null;
    if (on) {
      if (on.id === 'listen' || on.id === 'spots' || (on.previousElementSibling && on.nextElementSibling && on.nextElementSibling.id === 'listen')) key = 'listen';
      else if (on.id === 'work' || on.classList.contains('credits')) key = 'work';
      else if (on.id === 'method') key = 'method';
    }
    chLinks.forEach(function (a) { a.setAttribute('aria-current', a.getAttribute('data-ch') === key ? 'true' : 'false'); });
  }
  addEventListener('scroll', folio, { passive: true }); folio();

  /* ------------------------------------------ the page types itself -- */
  // The three marked lines type at once, at one shared speed set so the longest
  // line lands in about 2.6s. Each line then gets its red-pen marks.
  (function () {
    var page = $('.page');
    if (!page || matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
    var lines = $$('.page__line', page).map(function (line) {
      var nodes = [], w = document.createTreeWalker(line, NodeFilter.SHOW_TEXT, {
        acceptNode: function (n) { return n.parentNode.closest('.page__note') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; }
      });
      while (w.nextNode()) nodes.push({ n: w.currentNode, t: w.currentNode.nodeValue });
      var total = nodes.reduce(function (s, x) { return s + x.t.length; }, 0);
      return { el: line, nodes: nodes, total: total };
    });
    var longest = Math.max.apply(null, lines.map(function (l) { return l.total; }));
    var perChar = Math.max(16, Math.min(32, 2600 / longest));
    page.classList.add('is-typing');
    lines.forEach(function (l) { l.nodes.forEach(function (x) { x.n.nodeValue = ''; }); });
    var caret = document.createElement('span'); caret.className = 'caret'; caret.setAttribute('aria-hidden', 'true');
    function run() {
      var t0 = performance.now(), done = 0;
      lines.forEach(function (l) { l.shown = 0; });
      (function tick(now) {
        var k = Math.floor((now - t0) / perChar), last = null;
        lines.forEach(function (l) {
          if (l.shown >= l.total) return;
          var want = Math.min(k, l.total), left = want;
          l.nodes.forEach(function (x) { var take = Math.min(left, x.t.length); x.n.nodeValue = x.t.slice(0, take); left -= take; if (take > 0 && take <= x.t.length) last = x.n; });
          l.shown = want;
          if (want >= l.total) { done++; setTimeout(function () { l.el.classList.add('is-marked'); }, 180); }
        });
        if (last && last.parentNode) last.parentNode.insertBefore(caret, last.nextSibling);
        if (done < lines.length) requestAnimationFrame(tick);
        else setTimeout(function () { caret.remove(); page.classList.remove('is-typing'); }, 900);
      })(t0);
    }
    var io = new IntersectionObserver(function (es) {
      if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); setTimeout(run, 350); }
    }, { threshold: 0.35 });
    io.observe(page);
  })();

  /* ------------------------------------------- WhatsApp: open the app -- */
  // On phones, try the app scheme first; if nothing takes over within ~1.2s, fall back to wa.me.
  $$('a[href^="https://wa.me/"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (!/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) return;
      e.preventDefault();
      var phone = a.getAttribute('href').split('/').pop(), web = a.href, gone = false;
      function hide() { gone = true; }
      document.addEventListener('visibilitychange', hide, { once: true });
      addEventListener('pagehide', hide, { once: true });
      location.href = 'whatsapp://send?phone=' + phone;
      setTimeout(function () { if (!gone && !document.hidden) location.href = web; }, 1200);
    });
  });

  /* --------------------------------------------------------------- form -- */
  var form = $('[data-book]');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var ok = true;
    function check(id, test, msgKey) {
      var el = $('#f-' + id), err = $('#e-' + id), field = el.closest('.field');
      if (!test(el.value.trim())) { ok = false; err.textContent = form.getAttribute(msgKey); field.setAttribute('data-error', ''); el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-describedby', 'e-' + id); }
      else { err.textContent = ''; field.removeAttribute('data-error'); el.removeAttribute('aria-invalid'); }
    }
    check('name', function (v) { return v.length > 1; }, 'data-err-name');
    check('email', function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); }, 'data-err-email');
    check('msg', function (v) { return v.length > 3; }, 'data-err-msg');
    if (!ok) { var first = $('[aria-invalid="true"]', form); if (first) first.focus(); return; }
    var fd = new FormData(form);
    var body = [
      'Name: ' + fd.get('name'), 'Email: ' + fd.get('email'), 'Project: ' + fd.get('type'),
      'Language: ' + fd.get('lang'), 'Deadline: ' + (fd.get('when') || '-'), '', String(fd.get('msg'))
    ].join('\n');
    var subj = 'Voice project · ' + fd.get('type') + ' · ' + fd.get('name');
    var okEl = $('.form__ok', form), btn = $('button[type="submit"]', form) || $('button', form);
    function viaMail(msg) {
      okEl.textContent = msg || '';
      location.href = 'mailto:' + form.getAttribute('data-to') + '?subject=' + encodeURIComponent(subj) + '&body=' + encodeURIComponent(body);
    }
    if (!form.action || !window.fetch) { viaMail(form.getAttribute('data-ok')); return; }
    fd.append('_subject', subj);
    fd.append('_replyto', fd.get('email'));
    if (btn) btn.disabled = true;
    okEl.textContent = form.getAttribute('data-sending');
    fetch(form.action, { method: 'POST', body: fd, headers: { Accept: 'application/json' } })
      .then(function (r) { if (!r.ok) throw new Error(r.status); form.reset(); okEl.textContent = form.getAttribute('data-ok'); })
      .catch(function () { viaMail(form.getAttribute('data-fail')); })
      .then(function () { if (btn) btn.disabled = false; });
  });
  ['name', 'email', 'msg'].forEach(function (id) {
    $('#f-' + id).addEventListener('input', function () { var f = this.closest('.field'); f.removeAttribute('data-error'); $('#e-' + id).textContent = ''; this.removeAttribute('aria-invalid'); });
  });
})();
