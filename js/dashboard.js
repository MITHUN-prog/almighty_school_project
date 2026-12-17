/* ==========================================================================
   Almighty School – admin dashboard shell
   Sidebar, routing (#route/param), page transitions, global search,
   notifications, profile menu, academic-year selector and logout.
   Page modules live in js/dashboard/pages-*.js; UI toolkit in js/dashboard/ui.js.
   ========================================================================== */
(function (global) {
  'use strict';
  const AMS = global.AMS;
  const UI = global.UI;
  const S = global.AMSStore;
  const { $, $$, esc, icon } = UI;
  const session = global.AMS_SESSION;
  if (!session) return; // guard already redirected to the login page

  S.load();
  UI.setChartDefaults();
  const body = document.body;
  const view = $('#view');

  /* ---------------- Profile ---------------- */
  $('#profile-name').textContent = session.name;
  $('#profile-role').textContent = session.role + ' · Demo';
  $('#profile-avatar').textContent = session.initials || UI.initials(session.name);

  /* ---------------- Sidebar ---------------- */
  const sidebar = $('#sidebar'); const scrim = $('#scrim');
  const mobile = global.matchMedia('(max-width: 960px)');
  const collapseBtn = $('#collapse-btn'); const menuBtn = $('#menu-btn');
  try { if (localStorage.getItem('ams_sb_collapsed') === '1') body.classList.add('sb-collapsed'); } catch (e) { /* ignore */ }
  const syncCollapse = () => { const c = body.classList.contains('sb-collapsed') && !mobile.matches; collapseBtn.setAttribute('aria-expanded', String(!c)); collapseBtn.setAttribute('aria-label', mobile.matches ? 'Close navigation' : c ? 'Expand sidebar' : 'Collapse sidebar'); };
  syncCollapse();
  function openMobile() { body.classList.add('sb-open'); scrim.hidden = false; menuBtn.setAttribute('aria-expanded', 'true'); const a = $('a.is-active', sidebar) || $('a', sidebar); if (a) a.focus(); }
  function closeMobile() { body.classList.remove('sb-open'); scrim.hidden = true; menuBtn.setAttribute('aria-expanded', 'false'); }
  collapseBtn.addEventListener('click', () => {
    if (mobile.matches) { closeMobile(); menuBtn.focus(); return; }
    body.classList.toggle('sb-collapsed');
    try { localStorage.setItem('ams_sb_collapsed', body.classList.contains('sb-collapsed') ? '1' : '0'); } catch (e) { /* ignore */ }
    syncCollapse();
    setTimeout(() => global.dispatchEvent(new Event('resize')), 380); // let charts resize
  });
  menuBtn.addEventListener('click', openMobile);
  scrim.addEventListener('click', closeMobile);
  mobile.addEventListener('change', () => { closeMobile(); syncCollapse(); });

  // Tooltips for the collapsed sidebar
  let tip = null;
  $$('[data-tip]', sidebar).forEach((el) => {
    const show = () => {
      if (!body.classList.contains('sb-collapsed') || mobile.matches) return;
      tip = tip || Object.assign(document.createElement('div'), { className: 'tip', role: 'tooltip' });
      tip.textContent = el.dataset.tip; document.body.appendChild(tip);
      const r = el.getBoundingClientRect(); tip.style.left = r.right + 12 + 'px'; tip.style.top = r.top + r.height / 2 - tip.offsetHeight / 2 + 'px';
    };
    const hide = () => { if (tip) tip.remove(); };
    el.addEventListener('mouseenter', show); el.addEventListener('mouseleave', hide); el.addEventListener('focus', show); el.addEventListener('blur', hide);
  });

  /* ---------------- Router ---------------- */
  let current = { route: null, param: null };
  function parse() { const h = (location.hash || '#dashboard').slice(1); const i = h.indexOf('/'); return i > -1 ? { route: h.slice(0, i), param: decodeURIComponent(h.slice(i + 1)) } : { route: h, param: null }; }
  function render(transition) {
    let { route, param } = parse();
    if (!AMS.pages[route]) { route = 'dashboard'; param = null; history.replaceState(null, '', '#dashboard'); }
    const page = AMS.pages[route];
    const same = current.route === route;
    current = { route, param };
    $$('a[data-route]', sidebar).forEach((a) => { const on = a.dataset.route === route; a.classList.toggle('is-active', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    document.title = page.title + ' | Almighty School Administration';
    UI.closeModal(true);
    UI.destroyCharts();
    if (transition && !UI.reduceMotion) {
      view.innerHTML = UI.skeleton();
      view.classList.remove('is-entering');
      setTimeout(() => draw(page, param, true), 260);
    } else draw(page, param, !same);
  }
  function draw(page, param, enter) {
    try { page.render(view, param); }
    catch (err) { console.error(err); view.innerHTML = '<div class="card card--pad"><div class="empty">' + icon('info') + '<strong>Something went wrong loading this page</strong>' + esc(err.message) + '</div></div>'; }
    if (enter) { view.classList.remove('is-entering'); void view.offsetWidth; view.classList.add('is-entering'); }
  }
  /** Re-render the current page after data changes, keeping scroll position. */
  AMS.refresh = function () { const y = global.scrollY; UI.destroyCharts(); draw(AMS.pages[current.route], null, false); global.scrollTo(0, y); };
  global.addEventListener('hashchange', () => { closeMobile(); render(true); global.scrollTo(0, 0); view.focus({ preventScroll: true }); });

  /* ---------------- Global search ---------------- */
  const input = $('#global-search'); const results = $('#search-results');
  let focusIdx = -1; let items = [];
  const hl = (text, q) => { const t = esc(text); if (!q) return t; const i = t.toLowerCase().indexOf(esc(q).toLowerCase()); return i < 0 ? t : t.slice(0, i) + '<mark>' + t.slice(i, i + q.length) + '</mark>' + t.slice(i + q.length); };
  function search(q) {
    q = q.trim(); const ql = q.toLowerCase();
    if (q.length < 2) { results.hidden = true; return; }
    const st = S.list('students').filter((s) => (s.name + ' ' + s.admNo + ' ' + s.guardian + ' ' + s.phone).toLowerCase().includes(ql)).slice(0, 6);
    const te = S.list('teachers').filter((t) => (t.name + ' ' + t.subject + ' ' + t.empId).toLowerCase().includes(ql)).slice(0, 4);
    const sf = S.list('staff').filter((s) => (s.name + ' ' + s.role + ' ' + s.department).toLowerCase().includes(ql)).slice(0, 3);
    const pages = Object.keys(AMS.pages).filter((k) => AMS.pages[k].title.toLowerCase().includes(ql)).slice(0, 3);
    items = [];
    let html = '';
    const group = (label, list, fn) => { if (!list.length) return; html += '<div class="search__group">' + label + '</div>'; list.forEach((x) => { items.push(fn(x)); html += items[items.length - 1].html; }); };
    group('Pages', pages, (k) => ({ go: '#' + k, html: '<button type="button" class="search__item" role="option" data-i="' + items.length + '"><span class="avatar">' + icon('arrow-right') + '</span><span><strong>' + hl(AMS.pages[k].title, q) + '</strong><small>Go to page</small></span></button>' }));
    group('Students', st, (s) => ({ go: '#students/' + s.id, html: '<button type="button" class="search__item" role="option" data-i="' + items.length + '">' + UI.avatar(s.name, s.gender) + '<span><strong>' + hl(s.name, q) + '</strong><small>' + hl(s.admNo, q) + ' · ' + UI.classLabel(s.cls, s.section) + ' · ' + hl(s.guardian, q) + '</small></span></button>' }));
    group('Teachers', te, (t) => ({ go: '#teachers/' + t.id, html: '<button type="button" class="search__item" role="option" data-i="' + items.length + '">' + UI.avatar(t.name, t.gender) + '<span><strong>' + hl(t.name, q) + '</strong><small>' + hl(t.subject, q) + ' · ' + esc(t.empId) + '</small></span></button>' }));
    group('Staff', sf, (s) => ({ go: '#staff', html: '<button type="button" class="search__item" role="option" data-i="' + items.length + '">' + UI.avatar(s.name) + '<span><strong>' + hl(s.name, q) + '</strong><small>' + hl(s.role, q) + ' · ' + hl(s.department, q) + '</small></span></button>' }));
    results.innerHTML = html || '<div class="search__empty">No matches for “' + esc(q) + '”</div>';
    results.hidden = false; focusIdx = -1;
  }
  function choose(i) {
    const it = items[i]; if (!it) return;
    results.hidden = true; input.value = ''; input.blur();
    if (location.hash === it.go) render(false); else location.hash = it.go;
  }
  input.addEventListener('input', () => search(input.value));
  input.addEventListener('focus', () => { if (input.value.trim().length > 1) search(input.value); });
  input.addEventListener('keydown', (e) => {
    const btns = $$('.search__item', results);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!btns.length) return; focusIdx = (focusIdx + (e.key === 'ArrowDown' ? 1 : -1) + btns.length) % btns.length; btns.forEach((b, i) => b.classList.toggle('is-focus', i === focusIdx)); btns[focusIdx].scrollIntoView({ block: 'nearest' }); }
    if (e.key === 'Enter') { e.preventDefault(); choose(focusIdx > -1 ? focusIdx : 0); }
    if (e.key === 'Escape') { results.hidden = true; input.blur(); }
  });
  results.addEventListener('mousedown', (e) => { const b = e.target.closest('[data-i]'); if (b) { e.preventDefault(); choose(+b.dataset.i); } });
  input.addEventListener('blur', () => setTimeout(() => { results.hidden = true; }, 150));
  document.addEventListener('keydown', (e) => { if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && $('#modal').hidden) { e.preventDefault(); input.focus(); } });

  /* ---------------- Dropdowns ---------------- */
  function dropdown(btn, menu) {
    const close = () => { menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
    btn.addEventListener('click', (e) => { e.stopPropagation(); const open = menu.hidden; $$('.dropdown__menu').forEach((m) => { m.hidden = true; }); $$('[aria-haspopup]').forEach((b) => b.setAttribute('aria-expanded', 'false')); if (open) { menu.hidden = false; btn.setAttribute('aria-expanded', 'true'); } });
    document.addEventListener('click', (e) => { if (!menu.hidden && !menu.contains(e.target)) close(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { close(); btn.focus(); } });
    menu.addEventListener('click', (e) => { if (e.target.closest('a, .dropdown__item')) close(); });
  }
  dropdown($('#notif-btn'), $('#notif-panel'));
  dropdown($('#profile-btn'), $('#profile-menu'));

  /* ---------------- Notifications (sample) ---------------- */
  AMS.renderNotifs = function () {
    const list = S.db.notifications;
    $('#notif-list').innerHTML = list.map((n) => '<li class="' + (n.unread ? 'is-unread' : '') + '" data-n="' + n.id + '"><span class="notif__icon">' + icon(n.icon) + '</span><div><strong>' + esc(n.title) + '</strong><p>' + esc(n.text) + '</p><time>' + esc(n.time) + '</time></div></li>').join('');
    $('#notif-dot').classList.toggle('is-hidden', !list.some((n) => n.unread));
  };
  AMS.renderNotifs();
  $('#notif-read').addEventListener('click', (e) => { e.stopPropagation(); S.db.notifications.forEach((n) => { n.unread = false; }); S.save(); AMS.renderNotifs(); UI.toast('All caught up', 'Notifications marked as read.', 'info'); });
  $('#notif-list').addEventListener('click', (e) => { e.stopPropagation(); const li = e.target.closest('[data-n]'); if (!li) return; const n = S.db.notifications.find((x) => x.id === li.dataset.n); n.unread = false; S.save(); AMS.renderNotifs(); });

  /* ---------------- Academic year ---------------- */
  AMS.syncYear = function () {
    const st = S.db.settings; const sel = $('#year-select');
    sel.innerHTML = st.years.map((y) => '<option' + (y === st.academicYear ? ' selected' : '') + '>' + esc(y) + '</option>').join('');
    $('#year-banner').hidden = true;
  };
  AMS.syncYear();
  $('#year-select').addEventListener('change', (e) => {
    const isCurrent = e.target.value === S.db.settings.academicYear;
    $('#year-banner').hidden = isCurrent;
    UI.toast(isCurrent ? 'Current academic year' : 'Archived year selected', isCurrent ? e.target.value : 'Archived records need the future backend.', isCurrent ? 'success' : 'warn');
  });

  /* ---------------- Logout ---------------- */
  async function logout() {
    $$('.dropdown__menu').forEach((m) => { m.hidden = true; });
    const ok = await UI.confirm({ title: 'Log out?', text: 'You will return to the admin login page. Demo data stays saved in this browser.', okLabel: 'Log out', danger: false, iconName: 'logout' });
    if (!ok) return;
    global.AuthDemo.logout();
    body.style.transition = 'opacity .35s'; body.style.opacity = '0';
    setTimeout(() => location.replace('admin-login.html'), 300);
  }
  $('#logout-btn').addEventListener('click', logout);
  $('#profile-logout').addEventListener('click', logout);

  /* ---------------- Keep in sync across tabs ---------------- */
  global.addEventListener('storage', (e) => { if (e.key === 'ams_demo_v1' && e.newValue) { S.load(); AMS.refresh(); AMS.renderNotifs(); } });

  /* ---------------- Boot ---------------- */
  render(false);
  setTimeout(() => $('#boot').classList.add('is-done'), 450);
  if (!sessionStorage.getItem('ams_welcomed')) { sessionStorage.setItem('ams_welcomed', '1'); setTimeout(() => UI.toast('Welcome, ' + session.name, 'Demo mode: sample data is stored only in this browser.', 'info', 5000), 900); }
})(window);
