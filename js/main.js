// Footer year
var y = document.getElementById('year');
if (y) y.textContent = new Date().getFullYear();

// Mobile menu
var toggle = document.querySelector('.nav-toggle');
var nav = document.getElementById('site-nav');
if (toggle && nav) {
  toggle.addEventListener('click', function () {
    var open = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  nav.addEventListener('click', function (e) {
    if (e.target.tagName === 'A') {
      nav.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    }
  });
}

// Body map demo: switch example sites
var tabs = document.querySelectorAll('.map-tabs button');
var mapImg = document.getElementById('map-img');
var mapLabel = document.getElementById('map-label');
var mapView = document.getElementById('map-view');
tabs.forEach(function (btn) {
  btn.addEventListener('click', function () {
    tabs.forEach(function (b) { b.setAttribute('aria-selected', b === btn ? 'true' : 'false'); });
    mapImg.src = btn.dataset.img;
    mapImg.alt = btn.dataset.alt;
    mapLabel.textContent = 'Selected: ' + btn.dataset.label;
    mapView.textContent = btn.dataset.view;
  });
});

// Clinical photo: blurred until the visitor chooses to see it
var reveal = document.getElementById('wound-reveal');
if (reveal) {
  reveal.querySelector('.reveal-btn').addEventListener('click', function () { reveal.classList.add('shown'); });
}

// Hero showcase loop: fade in one by one, hold, fade out up / up-right, repeat while visible
(function () {
  var stage = document.querySelector('.hero-stage');
  if (!stage) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  stage.classList.add('js-loop');
  var order = ['.stage-back', '.stage-front', '.card-map', '.card-review', '.card-flow']
    .map(function (s) { return stage.querySelector(s); }).filter(Boolean);
  var inAt = [300, 1300, 2300, 3100, 3800];      // fade-in times (ms)
  var holdUntil = 9500;                           // start fading out
  var outGap = 350;                               // stagger between fade-outs
  var cycle = holdUntil + outGap * order.length + 1200;
  var timers = [], running = false;

  function clear() { timers.forEach(clearTimeout); timers = []; }
  function at(ms, fn) { timers.push(setTimeout(fn, ms)); }
  function reset() {
    stage.classList.add('no-anim');
    order.forEach(function (el) { el.classList.remove('is-in', 'is-out'); });
    void stage.offsetWidth;                       // apply the hidden state instantly
    stage.classList.remove('no-anim');
  }
  function run() {
    clear(); reset();
    order.forEach(function (el, i) { at(inAt[i], function () { el.classList.add('is-in'); }); });
    order.slice().reverse().forEach(function (el, i) {
      at(holdUntil + i * outGap, function () { el.classList.add('is-out'); el.classList.remove('is-in'); });
    });
    at(cycle, function () { if (running) run(); });
  }
  function showAll() { clear(); order.forEach(function (el) { el.classList.remove('is-out'); el.classList.add('is-in'); }); }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting && !running) { running = true; run(); }
        else if (!e.isIntersecting && running) { running = false; showAll(); }
      });
    }, { threshold: 0.35 }).observe(stage);
  } else { running = true; run(); }
})();

// "Who it's for" dropdown
document.querySelectorAll('.nav-drop').forEach(function (d) {
  var b = d.querySelector('button');
  b.addEventListener('click', function (e) {
    e.stopPropagation();
    var open = d.classList.toggle('open');
    b.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
});
document.addEventListener('click', function () {
  document.querySelectorAll('.nav-drop.open').forEach(function (d) {
    d.classList.remove('open'); d.querySelector('button').setAttribute('aria-expanded', 'false');
  });
});
document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape') document.querySelectorAll('.nav-drop.open').forEach(function (d) {
    d.classList.remove('open'); var b = d.querySelector('button'); b.setAttribute('aria-expanded', 'false'); b.focus();
  });
});

// Request access form: pre-select the audience from ?for=, send without leaving
// the page, and fall back to email if the host can't receive form posts.
(function () {
  var form = document.getElementById('ra-form');
  if (!form) return;
  var status = form.querySelector('.ra-status');
  var button = form.querySelector('button[type="submit"]');
  var org = form.querySelector('.ra-org');

  function syncOrg() {
    var picked = form.querySelector('input[name="audience"]:checked');
    // Patients rarely have an organization; tuck the field away for them.
    org.hidden = !!picked && picked.getAttribute('data-for') === 'patient';
  }
  var match = /[?&]for=([a-z]+)/.exec(window.location.search);
  if (match) {
    var r = form.querySelector('input[data-for="' + match[1] + '"]');
    if (r) r.checked = true;
  }
  syncOrg();
  form.addEventListener('change', syncOrg);

  function field(n) { var el = form.elements[n]; return el ? (el.value || '').trim() : ''; }
  function audience() { var p = form.querySelector('input[name="audience"]:checked'); return p ? p.value : ''; }

  function emailFallback() {
    var body = 'I am a: ' + audience() + '\nName: ' + field('name') + '\nEmail: ' + field('email') +
      (field('organization') ? '\nOrganization: ' + field('organization') : '') +
      (field('message') ? '\n\n' + field('message') : '');
    var href = 'mailto:access@woundeye.com?subject=' + encodeURIComponent('WoundEye access request') +
      '&body=' + encodeURIComponent(body);
    status.className = 'ra-status is-error';
    status.innerHTML = '';
    var p = document.createElement('p');
    p.textContent = 'Sorry, your request couldn’t be sent from this page. ';
    var a = document.createElement('a');
    a.href = href; a.textContent = 'Send it by email instead';
    p.appendChild(a); p.appendChild(document.createTextNode(' — your details are filled in.'));
    status.appendChild(p);
    button.disabled = false; button.textContent = 'Send request';
  }

  form.addEventListener('submit', function (e) {
    if (!window.fetch || !window.URLSearchParams || !window.FormData) return; // plain post
    e.preventDefault();
    if (field('website')) return; // spam trap
    button.disabled = true; button.textContent = 'Sending…';
    status.className = 'ra-status'; status.textContent = '';
    fetch(form.getAttribute('action'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(new FormData(form)).toString()
    }).then(function (res) {
      if (!res.ok) throw new Error(res.status);
      var done = document.createElement('div');
      done.className = 'ra-done'; done.setAttribute('tabindex', '-1');
      done.innerHTML = '<h2>Thank you.</h2><p>Your request has been sent. A member of the WoundEye team will reply by email with next steps.</p>';
      form.replaceWith(done);
      done.focus();
    }).catch(emailFallback);
  });
})();

// Home page: header floats over the photo, turns solid after the hero or when the menu opens
(function () {
  var header = document.querySelector('.page-home .site-header');
  var hero = document.querySelector('.hero-lp');
  if (!header || !hero) return;
  function update() {
    var past = window.scrollY >= hero.offsetHeight - header.offsetHeight - 1; // hero may be pinned, so use scroll distance
    var open = nav && nav.classList.contains('open');
    header.classList.toggle('is-solid', past || open);
  }
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  if (toggle) toggle.addEventListener('click', update);
  update();
})();

// Parallax: background photos drift slightly slower than the page.
// Desktop only, and off when the visitor prefers reduced motion.
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var wide = window.matchMedia('(min-width: 1000px)');
  var hero = document.querySelector('.hero-lp .hero-img');
  var drifts = [].slice.call(document.querySelectorAll('.explore-bg, .photo-band.fit .band-img'));
  if (!hero && !drifts.length) return;
  var ticking = false;
  function clear() {
    if (hero) hero.style.removeProperty('--py');
    drifts.forEach(function (img) { img.style.removeProperty('--py'); });
  }
  function update() {
    ticking = false;
    if (reduce.matches || !wide.matches) { clear(); return; }
    var vh = window.innerHeight;
    if (hero) {
      var y = Math.min(window.scrollY, vh * 1.2);
      hero.style.setProperty('--py', (y * 0.3).toFixed(1) + 'px');
    }
    drifts.forEach(function (img) {
      var r = img.parentElement.closest('section').getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      // -1 when the section enters at the bottom, +1 as it leaves at the top
      var t = ((vh - r.top) / (vh + r.height)) * 2 - 1;
      img.style.setProperty('--py', (t * 40).toFixed(1) + 'px');
    });
  }
  function onScroll() { if (!ticking) { ticking = true; window.requestAnimationFrame(update); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  if (reduce.addEventListener) { reduce.addEventListener('change', onScroll); wide.addEventListener('change', onScroll); }
  update();
})();

// Explore cards (home): start on the full photo, fade the cards in one by one,
// hold, fade them all out, wait 1.5 s on the photo, repeat. Runs only while on
// screen, pauses while a card is hovered or focused, off with reduced motion.
(function () {
  var section = document.querySelector('.explore-photo');
  if (!section || !('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var cards = [].slice.call(section.querySelectorAll('.feature-card'));
  if (!cards.length) return;
  section.classList.add('js-cards');
  var FADE = 900, STAGGER = 650, HOLD = 6000, GAP = 1500;
  var timers = [], running = false, paused = false;
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function clear() { timers.forEach(clearTimeout); timers = []; }
  function show(all) { cards.forEach(function (c) { c.classList.toggle('is-in', all); }); }
  function cycle() {
    clear();
    show(false);
    later(function () {                       // full photo for 1.5 s
      cards.forEach(function (c, i) { later(function () { c.classList.add('is-in'); }, i * STAGGER); });
      later(fadeOut, (cards.length - 1) * STAGGER + FADE + HOLD);
    }, GAP);
  }
  function fadeOut() {
    if (paused) { later(fadeOut, 1000); return; }
    show(false);
    later(cycle, FADE);
  }
  section.addEventListener('mouseenter', function () { paused = true; });
  section.addEventListener('mouseleave', function () { paused = false; });
  section.addEventListener('focusin', function () { paused = true; show(true); });
  section.addEventListener('focusout', function () { paused = false; });
  new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting && !running) { running = true; cycle(); }
      else if (!e.isIntersecting && running) { running = false; clear(); show(false); }
    });
  }, { threshold: 0.35 }).observe(section);
})();

// Stacked sections (home page, desktop): each section stays pinned once you've
// reached its end, and the next section slides up over it. Natural scrolling is
// untouched. Off on phones / short screens and for reduced motion.
(function () {
  if (!document.querySelector('.hero-lp')) return;            // home page only
  var root = document.documentElement;
  var mq = window.matchMedia('(min-width: 1000px) and (min-height: 600px)');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var sections = [].slice.call(document.querySelectorAll('main > section'));
  var header = document.querySelector('.site-header');
  function layout() {
    var on = mq.matches && !reduce.matches;
    root.classList.toggle('stacking', on);
    sections.forEach(function (s) {
      if (!on) { s.style.top = ''; return; }
      var vh = window.innerHeight;
      var bar = header ? header.offsetHeight : 72;
      // Sections that carry their own strip under the menu bar pin at the very top.
      var base = s.matches('.hero-lp, .photo-band.fit') ? 0 : bar;
      var h = s.offsetHeight;
      s.style.top = (h <= vh - base ? base : vh - h) + 'px';
    });
  }
  layout();
  window.addEventListener('resize', layout);
  window.addEventListener('load', layout);
  if (mq.addEventListener) { mq.addEventListener('change', layout); reduce.addEventListener('change', layout); }
  // FAQ answers change the section's height
  if ('ResizeObserver' in window) {
    var ro = new ResizeObserver(function () { window.requestAnimationFrame(layout); });
    sections.forEach(function (s) { ro.observe(s); });
  }
})();
