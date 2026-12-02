/* ------------------------------------------------------------------
   Where the store links go. When the app is live, paste each address
   between the quotes, save, and the "Coming soon" buttons become links.
   ------------------------------------------------------------------ */
var STORES = {
  appstore: '', // e.g. 'https://apps.apple.com/app/…'
  play: ''      // e.g. 'https://play.google.com/store/apps/details?id=…'
};

(function () {
  // Previewing from a folder on your Mac (not the live site): a link to a folder has no page to open, so point it at the page inside.
  if (location.protocol === 'file:') {
    document.querySelectorAll('a[href]').forEach(function (a) {
      var h = a.getAttribute('href');
      if (/\/$/.test(h)) a.setAttribute('href', h + 'index.html');
    });
  }

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // store buttons
  var captions = { appstore: 'Download on the', play: 'Get it on' };
  var names = { appstore: 'App Store', play: 'Google Play' };
  document.querySelectorAll('[data-store]').forEach(function (el) {
    var key = el.getAttribute('data-store'), url = STORES[key];
    if (!url) return;
    var a = document.createElement('a');
    a.className = 'store'; a.href = url; a.target = '_blank'; a.rel = 'noopener';
    a.setAttribute('data-store', key);
    a.innerHTML = '<small>' + captions[key] + '</small><b>' + names[key] + '</b>';
    el.parentNode.replaceChild(a, el);
  });

  // fade things in as they arrive
  var rv = document.querySelectorAll('.rv');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    rv.forEach(function (el) { io.observe(el); });
  } else {
    rv.forEach(function (el) { el.classList.add('in'); });
  }

  // the pages in the hero drift a little as you scroll
  var stages = document.querySelectorAll('.stage');
  if (stages.length && !reduce) {
    var ticking = false;
    var update = function () {
      stages.forEach(function (st) {
        var r = st.getBoundingClientRect();
        st.style.setProperty('--py', Math.max(-300, Math.min(300, r.top - 80)) * -1 + 'px');
      });
      ticking = false;
    };
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    update();
  }

  // a refresh starts at the top of the page; back and forward still return you to where you were
  try {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    var key = 'jot-scroll:' + location.pathname;
    var navType = (performance.getEntriesByType('navigation')[0] || {}).type;
    window.addEventListener('pagehide', function () { try { sessionStorage.setItem(key, String(window.scrollY)); } catch (e) {} });
    var jump = function (y) { window.scrollTo({ top: y, left: 0, behavior: 'instant' }); };
    var settle = function (y) { jump(y); requestAnimationFrame(function () { jump(y); }); setTimeout(function () { jump(y); }, 120); };
    if (navType === 'reload') {
      if (location.hash) history.replaceState(null, '', location.pathname + location.search);
      settle(0);
      window.addEventListener('load', function () { settle(0); });
    } else if (navType === 'back_forward') {
      var saved = 0; try { saved = parseFloat(sessionStorage.getItem(key)) || 0; } catch (e) {}
      window.addEventListener('load', function () { settle(saved); });
    }
  } catch (e) {}

  // the header (logo and pill) slides away as you scroll down and comes straight back as soon as you scroll up
  var head = document.querySelector('header.top');
  if (head) {
    var lastY = window.scrollY, logo = head.querySelector('img.logo');
    var lightSrc = logo ? logo.getAttribute('src') : '', darkSrc = lightSrc.replace('-light', '-dark');
    if (logo) { var pre = new Image(); pre.src = darkSrc; }
    var place = function () {
      var y = window.scrollY, d = y - lastY;
      if (y < 80) head.classList.remove('hide');
      else if (d > 6) head.classList.add('hide');
      else if (d < -2) head.classList.remove('hide');
      lastY = y;
      // over a dark band the black logo would vanish, so it switches to the light one
      if (logo) {
        var over = false;
        document.querySelectorAll('.dark').forEach(function (s) { var r = s.getBoundingClientRect(); if (r.top <= 40 && r.bottom >= 40) over = true; });
        var want = over ? darkSrc : lightSrc;
        if (logo.getAttribute('src') !== want) logo.setAttribute('src', want);
      }
    };
    window.addEventListener('scroll', place, { passive: true });
    place();
  }

  // the pill: the link for the section you are in turns coral (the Get the app button only marks where it is)
  var all = [].slice.call(document.querySelectorAll('nav a[href^="#"]')).map(function (a) {
    return { a: a, el: document.getElementById(a.getAttribute('href').slice(1)), cta: a.classList.contains('cta') };
  }).filter(function (x) { return x.el; });
  if (all.length) {
    var mark = function () {
      var line = window.innerHeight * 0.4, current = null;
      all.forEach(function (x) { if (x.el.getBoundingClientRect().top <= line) current = x; });
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 6) current = all[all.length - 1];
      all.forEach(function (x) {
        var on = x === current && !x.cta;
        x.a.classList.toggle('active', on);
        if (on) x.a.setAttribute('aria-current', 'true'); else x.a.removeAttribute('aria-current');
      });
    };
    window.addEventListener('scroll', mark, { passive: true });
    window.addEventListener('resize', mark);
    mark();
  }

  // the pinned phone follows the story
  var steps = document.querySelectorAll('.step');
  var shots = document.querySelectorAll('.sticky .screen img');
  if (steps.length && 'IntersectionObserver' in window) {
    var pick = function (key) {
      shots.forEach(function (img) { img.classList.toggle('on', img.getAttribute('data-screen') === key); });
    };
    pick(steps[0].getAttribute('data-screen'));
    steps[0].classList.add('active');
    var so = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        steps.forEach(function (s) { s.classList.remove('active'); });
        e.target.classList.add('active');
        pick(e.target.getAttribute('data-screen'));
      });
    }, { rootMargin: '-42% 0px -42% 0px', threshold: 0 });
    steps.forEach(function (s) { so.observe(s); });
  }
})();
