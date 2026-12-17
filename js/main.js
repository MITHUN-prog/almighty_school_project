/* ==========================================================================
   Almighty School – public website interactions (vanilla JS)
   1. Loader & hero entrance   2. Image placeholders   3. Header & progress
   4. Mobile navigation        5. Active nav link      6. Scroll reveal
   7. Gallery filter + lightbox 8. Events & notices    9. Testimonials slider
   10. Enquiry form (frontend only)                    11. Misc
   ========================================================================== */
(function () {
  'use strict';

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* 1. LOADER & HERO ENTRANCE ------------------------------------------- */
  $$('.hero__title .word').forEach((w, i) => w.style.setProperty('--i', i));
  function ready() {
    const loader = $('#loader');
    if (loader) loader.classList.add('is-done');
    requestAnimationFrame(() => document.documentElement.classList.add('is-ready'));
  }
  if (document.readyState === 'complete') setTimeout(ready, 200);
  else window.addEventListener('load', () => setTimeout(ready, 250));
  setTimeout(ready, 2500); // safety net if a resource is slow

  /* 2. IMAGE PLACEHOLDERS ------------------------------------------------
     Missing photos show a styled placeholder. Drop real photos into assets/images/. */
  function check(img) {
    const holder = img.closest('.media');
    if (img.classList.contains('hero__img')) {
      const media = img.closest('.hero__media');
      const ok = img.complete && img.naturalWidth > 0;
      media.classList.toggle('has-photo', ok);
      if (!ok) img.hidden = true;
      return;
    }
    if (holder) holder.classList.toggle('is-loaded', img.complete && img.naturalWidth > 0);
  }
  $$('.media img, .hero__img').forEach((img) => {
    if (img.complete) check(img);
    img.addEventListener('error', () => check(img));
    img.addEventListener('load', () => { img.hidden = false; check(img); });
  });

  /* 3. HEADER, SCROLL PROGRESS & BACK-TO-TOP ---------------------------- */
  const header = $('#header');
  const toTop = $('#to-top');
  const progress = $('#scroll-progress');
  let ticking = false;
  function onScroll() {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    header.classList.toggle('is-scrolled', y > 10);
    toTop.classList.toggle('is-visible', y > 700);
    progress.style.transform = 'scaleX(' + (max > 0 ? y / max : 0) + ')';
    ticking = false;
  }
  window.addEventListener('scroll', () => { if (!ticking) { requestAnimationFrame(onScroll); ticking = true; } }, { passive: true });
  onScroll();

  /* 4. MOBILE NAVIGATION ----------------------------------------------- */
  const nav = $('#site-nav');
  const toggle = $('#nav-toggle');
  const overlay = $('#nav-overlay');
  function openNav() {
    nav.classList.add('is-open'); overlay.hidden = false;
    requestAnimationFrame(() => overlay.classList.add('is-visible'));
    toggle.setAttribute('aria-expanded', 'true'); toggle.setAttribute('aria-label', 'Close menu');
    document.body.classList.add('no-scroll');
    const first = $('.nav__link', nav); if (first) first.focus({ preventScroll: true });
  }
  function closeNav(returnFocus) {
    if (!nav.classList.contains('is-open')) return;
    nav.classList.remove('is-open'); overlay.classList.remove('is-visible');
    setTimeout(() => { overlay.hidden = true; }, 300);
    toggle.setAttribute('aria-expanded', 'false'); toggle.setAttribute('aria-label', 'Open menu');
    document.body.classList.remove('no-scroll');
    if (returnFocus) toggle.focus();
  }
  toggle.addEventListener('click', () => (nav.classList.contains('is-open') ? closeNav(true) : openNav()));
  overlay.addEventListener('click', () => closeNav(true));
  $$('a', nav).forEach((a) => a.addEventListener('click', () => closeNav(false)));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeNav(true); });
  window.matchMedia('(max-width: 1024px)').addEventListener('change', (e) => { if (!e.matches) closeNav(false); });

  /* 5. ACTIVE NAV LINK (scroll spy) ------------------------------------ */
  const links = $$('.nav__link');
  const sectionToLink = { home: 'home', highlights: 'home', about: 'about', principal: 'about', why: 'about', academics: 'academics', 'school-life': 'school-life', sports: 'school-life', gallery: 'school-life', events: 'school-life', facilities: 'facilities', admissions: 'admissions', testimonials: 'admissions', contact: 'contact' };
  if ('IntersectionObserver' in window) {
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        const target = sectionToLink[en.target.id];
        links.forEach((l) => l.classList.toggle('is-active', l.getAttribute('href') === '#' + target));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(sectionToLink).forEach((id) => { const el = document.getElementById(id); if (el) spy.observe(el); });
  }

  /* 6. SCROLL REVEAL ----------------------------------------------------- */
  const reveals = $$('.reveal');
  function stagger(list) {
    list.forEach((el) => {
      const sibs = Array.from(el.parentElement.children).filter((c) => c.classList.contains('reveal'));
      if (sibs.length > 1) el.style.setProperty('--delay', Math.min(sibs.indexOf(el), 6) * 0.08 + 's');
    });
  }
  stagger(reveals);
  let revealer = null;
  if (reduceMotion || !('IntersectionObserver' in window)) reveals.forEach((el) => el.classList.add('is-visible'));
  else {
    revealer = new IntersectionObserver((entries, obs) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('is-visible'); obs.unobserve(en.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    reveals.forEach((el) => revealer.observe(el));
  }
  function observeNew(list) { stagger(list); list.forEach((el) => (revealer ? revealer.observe(el) : el.classList.add('is-visible'))); }

  /* 7. GALLERY FILTER + LIGHTBOX ---------------------------------------- */
  const items = $$('.gallery__item');
  $$('.gallery__filters .chip').forEach((chip) => chip.addEventListener('click', () => {
    $$('.gallery__filters .chip').forEach((c) => c.classList.toggle('is-active', c === chip));
    const f = chip.dataset.filter;
    items.forEach((it) => { it.classList.toggle('is-hidden', f !== 'all' && it.dataset.cat !== f); it.classList.add('is-visible'); });
  }));

  const lightbox = $('#lightbox');
  const stage = $('.lightbox__stage', lightbox);
  const caption = $('.lightbox__caption', lightbox);
  let current = 0; let lastFocus = null;
  const visibleItems = () => items.filter((i) => !i.classList.contains('is-hidden'));
  function show(index) {
    const list = visibleItems();
    current = (index + list.length) % list.length;
    const item = list[current];
    stage.replaceChildren($('.media', item).cloneNode(true));
    caption.textContent = item.dataset.caption || '';
  }
  function openLb(item) {
    lastFocus = document.activeElement;
    show(visibleItems().indexOf(item));
    lightbox.hidden = false;
    requestAnimationFrame(() => lightbox.classList.add('is-open'));
    document.body.classList.add('no-scroll');
    $('.lightbox__close', lightbox).focus();
  }
  function closeLb() {
    lightbox.classList.remove('is-open'); document.body.classList.remove('no-scroll');
    setTimeout(() => { lightbox.hidden = true; stage.replaceChildren(); }, 250);
    if (lastFocus) lastFocus.focus();
  }
  items.forEach((it) => it.addEventListener('click', () => openLb(it)));
  $('.lightbox__close', lightbox).addEventListener('click', closeLb);
  $('.lightbox__nav--prev', lightbox).addEventListener('click', () => show(current - 1));
  $('.lightbox__nav--next', lightbox).addEventListener('click', () => show(current + 1));
  lightbox.addEventListener('click', (e) => { if (e.target === lightbox) closeLb(); });
  document.addEventListener('keydown', (e) => {
    if (lightbox.hidden) return;
    if (e.key === 'Escape') closeLb();
    if (e.key === 'ArrowLeft') show(current - 1);
    if (e.key === 'ArrowRight') show(current + 1);
  });

  /* 8. EVENTS & NOTICES --------------------------------------------------
     Shows events/announcements marked "Show on website" in the admin
     dashboard (demo data saved in this browser). FUTURE BACKEND: load these
     from the school's server instead of AMSStore. */
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const fmt = (isoDate) => { const d = new Date(isoDate + 'T00:00:00'); return d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear(); };
  function renderEvents() {
    const list = $('#events-list'); const notices = $('#notice-list');
    if (!list || !notices) return;
    let evs = []; let ans = [];
    try {
      if (window.AMSStore) {
        const today = window.AMSStore.iso(new Date());
        evs = window.AMSStore.list('events').filter((e) => e.public && e.date >= today).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4);
        ans = window.AMSStore.list('announcements').filter((a) => a.published && a.public).sort((a, b) => (b.pinned - a.pinned) || b.date.localeCompare(a.date)).slice(0, 4);
      }
    } catch (e) { evs = []; ans = []; }

    if (!evs.length) {
      list.innerHTML = [1, 2, 3].map((n) => '<article class="event-card reveal"><div class="event-card__date event-card__date--tbc"><strong>[Date]</strong><span>[Month]</span></div><div><h3>[Event title ' + n + ']</h3><p>[Short event description]</p><div class="event-card__meta"><span>' + window.icon('clock') + '[Time]</span><span>' + window.icon('pin') + '[Venue]</span></div></div><span class="event-card__cat">[Category]</span></article>').join('');
    } else {
      list.innerHTML = evs.map((e) => {
        const d = new Date(e.date + 'T00:00:00');
        return '<article class="event-card reveal"><div class="event-card__date"><strong>' + d.getDate() + '</strong><span>' + MONTHS[d.getMonth()] + '</span></div><div><h3>' + esc(e.title) + '</h3><p>' + esc(e.description) + '</p><div class="event-card__meta"><span>' + window.icon('clock') + esc(e.time) + '</span><span>' + window.icon('pin') + esc(e.venue) + '</span></div></div><span class="event-card__cat">' + esc(e.category) + '</span></article>';
      }).join('');
    }
    notices.innerHTML = ans.length
      ? ans.map((a) => '<li><time datetime="' + esc(a.date) + '">' + fmt(a.date) + (a.pinned ? ' · Pinned' : '') + '</time><strong>' + esc(a.title) + '</strong><p>' + esc(a.body) + '</p></li>').join('')
      : '<li><time>[Date]</time><strong>[Notice title]</strong><p>[Add a notice from the admin dashboard.]</p></li>';
    observeNew($$('.event-card', list));
  }
  renderEvents();
  window.addEventListener('storage', (e) => { if (e.key === 'ams_demo_v1') { window.AMSStore.load(); renderEvents(); } });

  /* 9. TESTIMONIALS SLIDER ---------------------------------------------- */
  const track = $('#t-track'); const dotsWrap = $('#t-dots');
  if (track) {
    const cards = $$('.quote-card', track);
    let idx = 0; let timer = null;
    const perView = () => (window.innerWidth <= 720 ? 1 : window.innerWidth <= 1024 ? 2 : 3);
    const pages = () => Math.max(1, cards.length - perView() + 1);
    function go(i) {
      idx = (i + pages()) % pages();
      const gap = parseFloat(getComputedStyle(track).gap) || 0;
      track.style.transform = 'translateX(' + -(idx * (cards[0].offsetWidth + gap)) + 'px)';
      $$('button', dotsWrap).forEach((d, k) => d.classList.toggle('is-active', k === idx));
    }
    function buildDots() {
      dotsWrap.innerHTML = '';
      for (let k = 0; k < pages(); k++) {
        const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', 'Show testimonial ' + (k + 1));
        b.addEventListener('click', () => { go(k); restart(); }); dotsWrap.appendChild(b);
      }
      go(Math.min(idx, pages() - 1));
    }
    function restart() { clearInterval(timer); if (!reduceMotion) timer = setInterval(() => go(idx + 1), 6000); }
    $('#t-prev').addEventListener('click', () => { go(idx - 1); restart(); });
    $('#t-next').addEventListener('click', () => { go(idx + 1); restart(); });
    let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(buildDots, 150); });
    buildDots(); restart();
  }

  /* 10. ENQUIRY FORM (frontend only – nothing is sent anywhere) --------- */
  const form = $('#enquiry-form'); const status = $('#enquiry-status');
  function setError(field, msg) {
    const wrap = field.closest('.field'); if (!wrap) return;
    wrap.classList.toggle('has-error', Boolean(msg));
    const err = $('.field__error', wrap); if (err) err.textContent = msg || '';
  }
  function validate(f) {
    const v = f.value.trim();
    if (f.required && !v) return 'This field is required.';
    if (f.type === 'email' && v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return 'Please enter a valid email address.';
    if (f.type === 'tel' && v && !/^[+\d][\d\s-]{6,}$/.test(v)) return 'Please enter a valid phone number.';
    return '';
  }
  if (form) {
    const fields = $$('input, select', form);
    fields.forEach((f) => f.addEventListener('blur', () => setError(f, validate(f))));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      let first = null;
      fields.forEach((f) => { const m = validate(f); setError(f, m); if (m && !first) first = f; });
      if (first) { first.focus(); status.textContent = ''; return; }
      // FUTURE BACKEND: send new FormData(form) to the school's form/email service here.
      status.className = 'enquiry__status is-success';
      status.textContent = 'Thank you. This form is a preview and is not yet connected, so please also contact the school office directly.';
      form.reset();
    });
  }

  /* 11. MISC -------------------------------------------------------------- */
  const year = $('#year'); if (year) year.textContent = new Date().getFullYear();
})();
