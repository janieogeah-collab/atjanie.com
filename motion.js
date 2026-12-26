/* atjanie.com motion: nav, reveal on scroll, typewriter band.
   Progressive enhancement. Without JS everything simply shows. */
(function () {
  'use strict';

  /* nav: mobile toggle + solid bar after scrolling */
  var nav = document.getElementById('nav');
  if (nav) {
    var toggle = nav.querySelector('.nav-toggle');
    var setMenu = function (open) {
      nav.classList.toggle('open', open);
      if (toggle) {
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      }
      document.body.style.overflow = open ? 'hidden' : '';
    };
    if (toggle) toggle.addEventListener('click', function () { setMenu(!nav.classList.contains('open')); });
    nav.querySelectorAll('.nav-links a').forEach(function (a) {
      a.addEventListener('click', function () { setMenu(false); });
    });
    /* never leave the page locked if the phone is turned to a wide layout */
    window.addEventListener('resize', function () { if (window.innerWidth > 760 && nav.classList.contains('open')) setMenu(false); });
    var onScroll = function () { nav.classList.toggle('solid', window.scrollY > 40); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- carousel (the slate) ---------- */
  document.querySelectorAll('[data-carousel]').forEach(function (car) {
    var track = car.querySelector('.carousel-track');
    var slides = Array.prototype.slice.call(track.children);
    var dotsWrap = car.querySelector('.dots');
    var playBtn = car.querySelector('.play');
    var DUR = 5500, i = 0, timer = null, paused = false;
    car.style.setProperty('--dur', DUR + 'ms');
    var dots = slides.map(function (s, k) {
      var d = document.createElement('button');
      d.className = 'dot'; d.type = 'button'; d.setAttribute('role', 'tab');
      d.setAttribute('aria-label', 'Show ' + s.getAttribute('aria-label'));
      d.addEventListener('click', function () { go(k, true); });
      dotsWrap.appendChild(d); return d;
    });
    function layout() {
      var w = slides[0].getBoundingClientRect().width, gap = 20;
      var x = (car.clientWidth - w) / 2 - i * (w + gap);
      track.style.transform = 'translateX(' + x + 'px)';
    }
    function go(k, user) {
      i = (k + slides.length) % slides.length;
      slides.forEach(function (s, n) { s.classList.toggle('is-active', n === i); s.tabIndex = n === i ? 0 : -1; });
      dots.forEach(function (d, n) {
        d.classList.remove('is-active'); void d.offsetWidth;
        if (n === i) d.classList.add('is-active');
        d.setAttribute('aria-selected', n === i ? 'true' : 'false');
      });
      layout(); schedule();
    }
    function schedule() { clearTimeout(timer); if (!paused) timer = setTimeout(function () { go(i + 1); }, DUR); }
    function setPaused(p) {
      paused = p; car.classList.toggle('paused', p);
      playBtn.setAttribute('aria-label', p ? 'Play slideshow' : 'Pause slideshow');
      if (p) clearTimeout(timer); else go(i);
    }
    playBtn.addEventListener('click', function () { setPaused(!paused); });
    slides.forEach(function (s, n) {
      s.addEventListener('click', function (e) { if (n !== i) { e.preventDefault(); go(n, true); } });
    });
    /* swipe */
    var sx = null, moved = false;
    track.addEventListener('pointerdown', function (e) { sx = e.clientX; moved = false; });
    track.addEventListener('pointermove', function (e) { if (sx !== null && Math.abs(e.clientX - sx) > 10) moved = true; });
    track.addEventListener('pointerup', function (e) {
      if (sx === null) return; var dx = e.clientX - sx; sx = null;
      if (Math.abs(dx) > 50) go(i + (dx < 0 ? 1 : -1), true);
    });
    track.addEventListener('click', function (e) { if (moved) { e.preventDefault(); moved = false; } }, true);
    car.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') go(i + 1, true);
      if (e.key === 'ArrowLeft') go(i - 1, true);
    });
    /* pause when off screen */
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        es.forEach(function (en) { if (!en.isIntersecting) clearTimeout(timer); else if (!paused) schedule(); });
      }, { threshold: 0.25 }).observe(car);
    }
    window.addEventListener('resize', layout);
    if (reduced) paused = true, car.classList.add('paused');
    go(0);
  });

  /* ---------- on set reel: small player, deliberately without full screen ---------- */
  document.querySelectorAll('[data-reel]').forEach(function (reel) {
    var v = reel.querySelector('video'), idle = null;
    v.removeAttribute('controls');
    function add(html) { var t = document.createElement('template'); t.innerHTML = html; return reel.appendChild(t.content.firstChild); }
    var play = add('<button type="button" class="reel-play" aria-label="Play reel"><svg class="i-play" viewBox="0 0 14 14"><path d="M3 1.5v11l9.5-5.5z"/></svg><svg class="i-pause" viewBox="0 0 14 14"><rect x="2" y="1" width="3.5" height="12" rx="1"/><rect x="8.5" y="1" width="3.5" height="12" rx="1"/></svg></button>');
    var mute = add('<button type="button" class="reel-mute" aria-label="Mute"><svg class="i-sound" viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9zM15 8.5v7a4 4 0 0 0 0-7z"/></svg><svg class="i-muted" viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9zM21 9.4 19.6 8 17 10.6 14.4 8 13 9.4l2.6 2.6-2.6 2.6 1.4 1.4 2.6-2.6 2.6 2.6 1.4-1.4-2.6-2.6z"/></svg></button>');
    var seek = add('<input class="reel-seek" type="range" min="0" max="100" step="0.1" value="0" aria-label="Seek" />');
    function wake() {
      reel.classList.remove('idle'); clearTimeout(idle);
      idle = setTimeout(function () { reel.classList.add('idle'); }, 2200);
    }
    function flip() { if (v.paused) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause(); wake(); }
    play.addEventListener('click', flip);
    v.addEventListener('click', flip);
    mute.addEventListener('click', function () { v.muted = !v.muted; wake(); });
    seek.addEventListener('input', function () { if (v.duration) v.currentTime = v.duration * seek.value / 100; wake(); });
    reel.addEventListener('pointermove', wake);
    v.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    v.addEventListener('play', function () { reel.classList.add('started', 'playing'); play.setAttribute('aria-label', 'Pause reel'); });
    v.addEventListener('pause', function () { reel.classList.remove('playing'); play.setAttribute('aria-label', 'Play reel'); });
    v.addEventListener('timeupdate', function () { if (v.duration) seek.value = v.currentTime / v.duration * 100; });
    v.addEventListener('volumechange', function () { reel.classList.toggle('muted', v.muted); mute.setAttribute('aria-label', v.muted ? 'Unmute' : 'Mute'); });
    v.addEventListener('ended', function () { reel.classList.remove('started'); v.load(); });
  });

  /* ---------- open-up project cards ---------- */
  document.querySelectorAll('.pcard').forEach(function (card) {
    function toggle(force) {
      var open = typeof force === 'boolean' ? force : !card.classList.contains('open');
      document.querySelectorAll('.pcard.open').forEach(function (o) { if (o !== card) { o.classList.remove('open'); o.setAttribute('aria-expanded', 'false'); } });
      card.classList.toggle('open', open);
      card.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) setTimeout(function () { card.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' }); }, 350);
    }
    card.addEventListener('click', function (e) {
      if (e.target.closest('a')) return;
      if (card.classList.contains('open') && !e.target.closest('.plus')) return;
      toggle();
    });
    card.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } if (e.key === 'Escape') toggle(false); });
  });
  if (!('IntersectionObserver' in window)) return;

  /* typewriter: [data-type] keeps its text in the attribute and types it when seen */
  document.querySelectorAll('[data-type]').forEach(function (el) {
    var full = el.getAttribute('data-type');
    if (reduced) { el.textContent = full; return; }
    el.textContent = '';
    var caret = document.createElement('span');
    caret.className = 'caret';
    el.appendChild(caret);
    var started = false;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting || started) return;
        started = true; io.disconnect();
        var i = 0;
        (function tick() {
          i++;
          el.textContent = full.slice(0, i);
          el.appendChild(caret);
          if (i < full.length) {
            var ch = full.charAt(i - 1);
            setTimeout(tick, /[.,]/.test(ch) ? 380 : 45 + Math.random() * 45);
          }
        })();
      });
    }, { threshold: 0.6 });
    io.observe(el);
  });

  if (reduced) { document.querySelectorAll('video[autoplay]').forEach(function (v) { v.removeAttribute('autoplay'); v.pause(); }); return; }

  var els = Array.prototype.slice.call(document.querySelectorAll('[data-reveal], [data-reveal-kids] > *'));
  var seen = new Map();
  els.forEach(function (el) {
    el.classList.add('reveal');
    var p = el.parentElement, k = seen.get(p) || 0;
    if (p.hasAttribute('data-reveal-kids')) el.style.transitionDelay = (Math.min(k, 6) * 0.08).toFixed(2) + 's';
    seen.set(p, k + 1);
  });
  var ro = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('is-visible'); ro.unobserve(e.target); }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  els.forEach(function (el) { ro.observe(el); });
})();
