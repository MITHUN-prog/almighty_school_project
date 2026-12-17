/* ==========================================================================
   Almighty School dashboard – shared UI toolkit (vanilla JS)
   Helpers, formatting, toasts, modals, confirm dialogs, form builder,
   data table, chart helpers, count-up animation and CSV export.
   Exposed as window.UI.
   ========================================================================== */
(function (global) {
  'use strict';

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const icon = (n, c) => global.icon(n, c);
  const reduceMotion = global.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const MONTHS_FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const toDate = (s) => (s instanceof Date ? s : new Date(String(s) + 'T00:00:00'));
  const fmtDate = (s) => { if (!s) return '—'; const d = toDate(s); return isNaN(d) ? '—' : d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear(); };
  const fmtMoney = (n) => '₹' + Math.round(n || 0).toLocaleString('en-IN');
  const fmtCompact = (n) => n >= 1e7 ? '₹' + (n / 1e7).toFixed(2) + ' Cr' : n >= 1e5 ? '₹' + (n / 1e5).toFixed(2) + ' L' : fmtMoney(n);
  const fmtNum = (n) => Math.round(n || 0).toLocaleString('en-IN');
  const pct = (a, b) => (b ? (a / b) * 100 : 0);
  const initials = (name) => String(name || '?').replace(/^(Mr|Mrs|Ms|Dr)\.\s*/i, '').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  const avatar = (name, gender) => '<span class="avatar' + (gender === 'Female' ? ' avatar--f' : '') + '">' + esc(initials(name)) + '</span>';
  const who = (name, sub, gender) => '<div class="who">' + avatar(name, gender) + '<div><strong>' + esc(name) + '</strong><small>' + esc(sub || '') + '</small></div></div>';
  const badge = (text, kind) => '<span class="badge' + (kind ? ' badge--' + kind : '') + '">' + esc(text) + '</span>';
  const statusKind = (s) => ({ Active: 'ok', 'Full-time': 'ok', Paid: 'ok', Completed: 'ok', Reviewed: 'ok', Published: 'ok', Present: 'ok',
    'Part-time': 'gold', Partial: 'warn', 'On Leave': 'warn', Open: 'warn', Scheduled: '', Draft: 'muted', Late: 'warn',
    Inactive: 'muted', Unpaid: 'danger', Absent: 'danger', Overdue: 'danger', Transferred: 'muted' }[s] || '');
  const classLabel = (c, s) => (c === 'LKG' || c === 'UKG' ? c : 'Class ' + c) + (s ? ' – ' + s : '');

  /* ---------------- Toasts ---------------- */
  function toast(title, text, type = 'success', ms = 3600) {
    const wrap = $('#toasts');
    const icons = { success: 'check', error: 'x', info: 'info', warn: 'info' };
    const el = document.createElement('div');
    el.className = 'toast toast--' + type;
    el.setAttribute('role', type === 'error' ? 'alert' : 'status');
    el.innerHTML = '<span class="toast__icon">' + icon(icons[type] || 'check') + '</span><div><strong>' + esc(title) + '</strong>' + (text ? '<p>' + esc(text) + '</p>' : '') + '</div><span class="toast__bar" style="animation-duration:' + ms + 'ms"></span>';
    wrap.appendChild(el);
    const kill = () => { el.classList.add('is-leaving'); setTimeout(() => el.remove(), 300); };
    const t = setTimeout(kill, ms);
    el.addEventListener('click', () => { clearTimeout(t); kill(); });
    while (wrap.children.length > 4) wrap.firstElementChild.remove();
  }

  /* ---------------- Modal ---------------- */
  let modalState = null;
  function openModal({ title, iconName, body, size, footer, onOpen, bare }) {
    closeModal(true);
    const root = $('#modal');
    const lastFocus = document.activeElement;
    root.innerHTML = '<div class="modal__dialog' + (size ? ' modal__dialog--' + size : '') + '">' +
      (bare ? '' : '<div class="modal__head"><h2 id="modal-title">' + (iconName ? '<span class="hi">' + icon(iconName) + '</span>' : '') + esc(title) + '</h2><button type="button" class="modal__close" data-close aria-label="Close">' + icon('x') + '</button></div>') +
      '<div class="modal__body' + (bare ? ' modal__body--bare' : '') + '">' + body + '</div>' +
      (footer ? '<div class="modal__foot">' + footer + '</div>' : '') + '</div>';
    if (bare) root.setAttribute('aria-label', title); else root.removeAttribute('aria-label');
    root.hidden = false;
    document.body.classList.add('modal-open');
    requestAnimationFrame(() => root.classList.add('is-open'));
    const onKey = (e) => {
      if (e.key === 'Escape') closeModal();
      if (e.key === 'Tab') { // focus trap
        const f = $$('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])', root).filter((x) => !x.disabled && x.offsetParent !== null);
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    };
    const onClick = (e) => { if (e.target === root || e.target.closest('[data-close]')) closeModal(); };
    document.addEventListener('keydown', onKey);
    root.addEventListener('click', onClick);
    modalState = { root, lastFocus, onKey, onClick, onClose: null };
    if (onOpen) onOpen(root);
    const first = $('input:not([type=hidden]), select, textarea', $('.modal__body', root)) || $('.modal__foot .btn:last-child', root) || $('[data-close]', root);
    if (first) setTimeout(() => first.focus(), 60);
    return { el: root, close: closeModal, setClose(fn) { modalState.onClose = fn; } };
  }
  function closeModal(silent) {
    if (!modalState) return;
    const { root, lastFocus, onKey, onClick, onClose } = modalState;
    document.removeEventListener('keydown', onKey);
    root.removeEventListener('click', onClick);
    modalState = null;
    root.classList.remove('is-open');
    document.body.classList.remove('modal-open');
    if (silent === true) { root.hidden = true; root.innerHTML = ''; }
    else setTimeout(() => { if (!modalState) { root.hidden = true; root.innerHTML = ''; } }, 250);
    if (onClose) onClose();
    if (lastFocus && silent !== true && document.contains(lastFocus)) lastFocus.focus();
  }

  function confirmDialog({ title, text, okLabel = 'Delete', danger = true, iconName = 'trash' }) {
    return new Promise((resolve) => {
      let answered = false;
      const m = openModal({ title, bare: true, size: 'sm',
        body: '<div class="confirm"><div class="confirm__icon"' + (danger ? '' : ' style="background:var(--info-bg);color:var(--royal-600)"') + '>' + icon(iconName) + '</div><h2 id="modal-title">' + esc(title) + '</h2><p>' + esc(text) + '</p></div>',
        footer: '<button type="button" class="btn btn--outline" data-close>Cancel</button><button type="button" class="btn ' + (danger ? 'btn--danger' : 'btn--royal') + '" data-ok>' + esc(okLabel) + '</button>'
      });
      m.setClose(() => { if (!answered) resolve(false); });
      $('[data-ok]', m.el).addEventListener('click', () => { answered = true; closeModal(); resolve(true); });
    });
  }

  /* ---------------- Form builder ----------------
     fields: [{ name, label, type: text|email|tel|number|date|time|select|textarea|switch, options, required, span, hint, min, max }] */
  function fieldHtml(f, v) {
    const id = 'f_' + f.name;
    const req = f.required ? ' <span class="req">*</span>' : '';
    const val = v == null ? (f.default != null ? f.default : '') : v;
    let input;
    if (f.type === 'select') {
      const opts = (typeof f.options === 'function' ? f.options() : f.options).map((o) => { const ov = typeof o === 'object' ? o.value : o; const ol = typeof o === 'object' ? o.label : o; return '<option value="' + esc(ov) + '"' + (String(ov) === String(val) ? ' selected' : '') + '>' + esc(ol) + '</option>'; }).join('');
      input = '<select id="' + id + '" name="' + f.name + '"' + (f.required ? ' required' : '') + '>' + (f.placeholder ? '<option value="">' + esc(f.placeholder) + '</option>' : '') + opts + '</select>';
    } else if (f.type === 'textarea') {
      input = '<textarea id="' + id + '" name="' + f.name + '"' + (f.required ? ' required' : '') + ' rows="' + (f.rows || 4) + '">' + esc(val) + '</textarea>';
    } else if (f.type === 'switch') {
      return '<div class="f' + (f.span ? ' span-2' : '') + '"><label class="switch"><input type="checkbox" name="' + f.name + '"' + (val ? ' checked' : '') + '><span class="switch__track"></span>' + esc(f.label) + '</label>' + (f.hint ? '<span class="f__hint">' + esc(f.hint) + '</span>' : '') + '</div>';
    } else {
      input = '<input id="' + id + '" name="' + f.name + '" type="' + (f.type || 'text') + '" value="' + esc(val) + '"' + (f.required ? ' required' : '') + (f.min != null ? ' min="' + f.min + '"' : '') + (f.max != null ? ' max="' + f.max + '"' : '') + (f.placeholder ? ' placeholder="' + esc(f.placeholder) + '"' : '') + (f.type === 'number' ? ' step="' + (f.step || 1) + '"' : '') + '>';
    }
    return '<div class="f' + (f.span ? ' span-2' : '') + '"><label for="' + id + '">' + esc(f.label) + req + '</label>' + input + (f.hint ? '<span class="f__hint">' + esc(f.hint) + '</span>' : '') + '<span class="f__err"></span></div>';
  }
  function readForm(form, fields) {
    const out = {};
    fields.forEach((f) => {
      const el = form.elements[f.name];
      if (!el) return;
      if (f.type === 'switch') out[f.name] = el.checked;
      else if (f.type === 'number') out[f.name] = el.value === '' ? '' : Number(el.value);
      else out[f.name] = el.value.trim();
    });
    return out;
  }
  function validateForm(form, fields) {
    let firstBad = null;
    fields.forEach((f) => {
      const el = form.elements[f.name]; if (!el || f.type === 'switch') return;
      const v = el.value.trim(); let msg = '';
      if (f.required && v === '') msg = 'Required';
      else if (f.type === 'email' && v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) msg = 'Enter a valid email';
      else if (f.type === 'tel' && v && !/^[+\d][\d\s-]{6,}$/.test(v)) msg = 'Enter a valid phone number';
      else if (f.type === 'number' && v !== '' && ((f.min != null && Number(v) < f.min) || (f.max != null && Number(v) > f.max))) msg = 'Must be between ' + f.min + ' and ' + f.max;
      else if (f.validate) msg = f.validate(v, form) || '';
      const wrap = el.closest('.f'); wrap.classList.toggle('has-error', !!msg); $('.f__err', wrap).textContent = msg;
      if (msg && !firstBad) firstBad = el;
    });
    if (firstBad) firstBad.focus();
    return !firstBad;
  }
  function formModal({ title, iconName, fields, values = {}, submitLabel = 'Save', size, intro, onSubmit }) {
    const body = (intro ? '<p style="color:var(--muted);margin-bottom:16px;font-size:.88rem">' + intro + '</p>' : '') + '<form class="form-grid" id="modal-form" novalidate>' + fields.map((f) => fieldHtml(f, values[f.name])).join('') + '<button type="submit" hidden></button></form>';
    const m = openModal({ title, iconName, size, body, footer: '<button type="button" class="btn btn--outline" data-close>Cancel</button><button type="button" class="btn btn--gold" data-submit>' + icon('check') + esc(submitLabel) + '</button>' });
    const form = $('#modal-form', m.el);
    const submit = () => {
      if (!validateForm(form, fields)) return;
      const btn = $('[data-submit]', m.el);
      btn.disabled = true; btn.innerHTML = '<span class="spinner" style="border-color:rgba(7,26,61,.25);border-top-color:var(--navy-900)"></span> Saving…';
      setTimeout(() => { // tiny delay = loading feedback
        const res = onSubmit(readForm(form, fields), form);
        if (res === false) { btn.disabled = false; btn.innerHTML = icon('check') + esc(submitLabel); return; }
        closeModal();
      }, reduceMotion ? 0 : 380);
    };
    $('[data-submit]', m.el).addEventListener('click', submit);
    form.addEventListener('submit', (e) => { e.preventDefault(); submit(); });
    $$('input, select, textarea', form).forEach((el) => el.addEventListener('input', () => { const w = el.closest('.f'); if (w) { w.classList.remove('has-error'); const er = $('.f__err', w); if (er) er.textContent = ''; } }));
    return m;
  }

  /* ---------------- Data table ----------------
     new DataTable(container, { columns, rows: () => [], search: [keys], filters: [{key,label,options}],
       pageSize, actions: (row) => html, onAction(name,row), onRowClick(row), toolbarExtra, empty, exportName }) */
  class DataTable {
    constructor(el, opt) {
      this.el = el; this.o = Object.assign({ pageSize: 10, search: [], filters: [] }, opt);
      this.q = ''; this.f = {}; this.page = 1; this.sort = this.o.sort || null; this.dir = this.o.dir || 1;
      (this.o.filters || []).forEach((f) => { this.f[f.key] = f.value || ''; });
      this.build(); this.render();
    }
    build() {
      const o = this.o;
      const filters = o.filters.map((f) => '<select data-filter="' + f.key + '" aria-label="' + esc(f.label) + '"><option value="">' + esc(f.label) + '</option>' + (typeof f.options === 'function' ? f.options() : f.options).map((x) => { const v = typeof x === 'object' ? x.value : x; const l = typeof x === 'object' ? x.label : x; return '<option value="' + esc(v) + '"' + (String(this.f[f.key]) === String(v) ? ' selected' : '') + '>' + esc(l) + '</option>'; }).join('') + '</select>').join('');
      this.el.innerHTML = '<div class="toolbar">' + (o.search.length ? '<label class="toolbar__search">' + icon('search') + '<span class="sr-only">Search</span><input type="search" placeholder="' + esc(o.searchPlaceholder || 'Search…') + '" data-q></label>' : '') + filters +
        '<span class="toolbar__spacer"></span><span class="toolbar__count" data-count></span>' + (o.exportName ? '<button type="button" class="btn btn--outline btn--sm" data-export>' + icon('download') + 'CSV</button>' : '') + (o.toolbarExtra || '') + '</div>' +
        '<div class="table-wrap"><table class="table table--cards"><thead><tr>' + o.columns.map((c, i) => '<th' + (c.sortable !== false && c.key ? ' class="sortable" data-sort="' + i + '"' : '') + (c.num ? ' style="text-align:right"' : '') + ' scope="col">' + esc(c.label) + (c.sortable !== false && c.key ? '<span class="sort">↕</span>' : '') + '</th>').join('') + (o.actions ? '<th style="text-align:right" scope="col"><span class="sr-only">Actions</span></th>' : '') + '</tr></thead><tbody></tbody></table></div><div class="pager" data-pager></div>';
      const q = $('[data-q]', this.el);
      if (q) q.addEventListener('input', () => { this.q = q.value.trim().toLowerCase(); this.page = 1; this.render(); });
      $$('[data-filter]', this.el).forEach((s) => s.addEventListener('change', () => { this.f[s.dataset.filter] = s.value; this.page = 1; this.render(); }));
      $$('[data-sort]', this.el).forEach((th) => th.addEventListener('click', () => { const i = +th.dataset.sort; if (this.sort === i) this.dir *= -1; else { this.sort = i; this.dir = 1; } this.render(); }));
      const ex = $('[data-export]', this.el);
      if (ex) ex.addEventListener('click', () => this.exportCsv());
      $('tbody', this.el).addEventListener('click', (e) => {
        const btn = e.target.closest('[data-act]');
        const tr = e.target.closest('tr[data-id]');
        if (!tr) return;
        const row = this.current.find((r) => String(r.id) === tr.dataset.id);
        if (btn) { e.stopPropagation(); this.o.onAction && this.o.onAction(btn.dataset.act, row); return; }
        if (this.o.onRowClick && !e.target.closest('a, button, input, select')) this.o.onRowClick(row);
      });
    }
    filtered() {
      let rows = this.o.rows().slice();
      Object.keys(this.f).forEach((k) => { const v = this.f[k]; if (v !== '') { const fdef = this.o.filters.find((x) => x.key === k); rows = rows.filter((r) => (fdef && fdef.test ? fdef.test(r, v) : String(r[k]) === String(v))); } });
      if (this.q) rows = rows.filter((r) => this.o.search.some((k) => String(typeof k === 'function' ? k(r) : r[k]).toLowerCase().includes(this.q)));
      if (this.sort != null) {
        const c = this.o.columns[this.sort]; const get = c.sortVal || ((r) => r[c.key]);
        rows.sort((a, b) => { const x = get(a); const y = get(b); return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), undefined, { numeric: true })) * this.dir; });
      }
      return rows;
    }
    render() {
      const rows = this.filtered();
      const pages = Math.max(1, Math.ceil(rows.length / this.o.pageSize));
      this.page = Math.min(this.page, pages);
      const slice = rows.slice((this.page - 1) * this.o.pageSize, this.page * this.o.pageSize);
      this.current = slice;
      const tbody = $('tbody', this.el);
      const cols = this.o.columns;
      tbody.innerHTML = slice.length ? slice.map((r) => '<tr data-id="' + esc(r.id) + '"' + (this.o.onRowClick ? ' class="is-clickable"' : '') + '>' + cols.map((c, i) => '<td data-label="' + esc(c.label) + '"' + (i === 0 ? ' class="cell-main"' : c.num ? ' class="num"' : '') + '>' + (c.render ? c.render(r) : esc(r[c.key])) + '</td>').join('') + (this.o.actions ? '<td class="cell-actions"><div class="row-actions">' + this.o.actions(r) + '</div></td>' : '') + '</tr>').join('')
        : '<tr><td colspan="' + (cols.length + 1) + '"><div class="empty">' + icon('search') + '<strong>' + esc(this.o.empty || 'No records found') + '</strong>Try a different search or filter.</div></td></tr>';
      $$('[data-sort]', this.el).forEach((th) => { const on = +th.dataset.sort === this.sort; th.classList.toggle('is-sorted', on); $('.sort', th).textContent = on ? (this.dir > 0 ? '↑' : '↓') : '↕'; th.setAttribute('aria-sort', on ? (this.dir > 0 ? 'ascending' : 'descending') : 'none'); });
      const total = this.o.rows().length;
      $('[data-count]', this.el).textContent = rows.length === total ? fmtNum(total) + ' records' : fmtNum(rows.length) + ' of ' + fmtNum(total) + ' records';
      const pager = $('[data-pager]', this.el);
      if (pages <= 1) { pager.innerHTML = rows.length ? '<span>Showing all ' + rows.length + '</span>' : ''; return; }
      const start = (this.page - 1) * this.o.pageSize + 1;
      let btns = '<button type="button" data-p="' + (this.page - 1) + '"' + (this.page === 1 ? ' disabled' : '') + ' aria-label="Previous page">' + icon('chev-left') + '</button>';
      const win = [];
      for (let p = 1; p <= pages; p++) if (p === 1 || p === pages || Math.abs(p - this.page) <= 1) win.push(p);
      win.forEach((p, i) => { if (i && p - win[i - 1] > 1) btns += '<button type="button" disabled>…</button>'; btns += '<button type="button" data-p="' + p + '"' + (p === this.page ? ' class="is-active" aria-current="page"' : '') + '>' + p + '</button>'; });
      btns += '<button type="button" data-p="' + (this.page + 1) + '"' + (this.page === pages ? ' disabled' : '') + ' aria-label="Next page">' + icon('chev-right') + '</button>';
      pager.innerHTML = '<span>Showing ' + start + '–' + (start + slice.length - 1) + ' of ' + rows.length + '</span><div class="pager__btns">' + btns + '</div>';
      $$('[data-p]', pager).forEach((b) => b.addEventListener('click', () => { this.page = +b.dataset.p; this.render(); }));
    }
    exportCsv() {
      const cols = this.o.columns.filter((c) => c.csv !== false && (c.key || c.csvVal));
      const rows = this.filtered().map((r) => cols.map((c) => (c.csvVal ? c.csvVal(r) : r[c.key])));
      downloadCsv(this.o.exportName, [cols.map((c) => c.label)].concat(rows));
    }
  }

  /* ---------------- CSV ---------------- */
  function downloadCsv(name, rows) {
    const csv = rows.map((r) => r.map((v) => { const s = String(v == null ? '' : v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(',')).join('\r\n');
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name.replace(/\s+/g, '-').toLowerCase() + '-demo-' + new Date().toISOString().slice(0, 10) + '.csv';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast('CSV exported', a.download + ' (' + (rows.length - 1) + ' rows, demo data)');
  }

  /* ---------------- Count-up animation ---------------- */
  function countUp(el, to, { prefix = '', suffix = '', decimals = 0, money = false, dur = 1400 } = {}) {
    const fmt = (v) => prefix + (money ? Math.round(v).toLocaleString('en-IN') : v.toLocaleString('en-IN', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })) + suffix;
    if (reduceMotion) { el.textContent = fmt(to); return; }
    const t0 = performance.now();
    const step = (t) => { const p = Math.min(1, (t - t0) / dur); const e = 1 - Math.pow(1 - p, 4); el.textContent = fmt(to * e); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }

  /* ---------------- Charts ----------------
     Categorical order (validated for colour-vision deficiency, fixed order):
     royal, gold, bright blue, violet. Text never uses series colours. */
  const C = { royal: '#1F4FBF', gold: '#E0A526', bright: '#38A3F1', violet: '#7A5AC8', navy: '#0B2559', ok: '#138A5B', warn: '#C98A0B', danger: '#C2362F', grid: '#EDF2F9', text: '#64738C', ink: '#0E1E3A' };
  const SERIES = [C.royal, C.gold, C.bright, C.violet];
  const charts = new Set();
  function setChartDefaults() {
    if (!global.Chart) return;
    const d = global.Chart.defaults;
    d.font.family = '"Plus Jakarta Sans", system-ui, sans-serif';
    d.font.size = 12; d.color = C.text; d.borderColor = C.grid;
    d.animation.duration = reduceMotion ? 0 : 900;
    d.plugins.legend.labels.usePointStyle = true; d.plugins.legend.labels.pointStyle = 'rectRounded'; d.plugins.legend.labels.boxWidth = 10; d.plugins.legend.labels.boxHeight = 10; d.plugins.legend.labels.padding = 16; d.plugins.legend.labels.color = '#33435F';
    d.plugins.legend.position = 'top'; d.plugins.legend.align = 'end';
    Object.assign(d.plugins.tooltip, { backgroundColor: '#071A3D', titleColor: '#fff', bodyColor: 'rgba(255,255,255,.85)', padding: 12, cornerRadius: 10, boxPadding: 6, usePointStyle: true, titleFont: { weight: '700' } });
    d.elements.bar.borderRadius = 4; d.elements.bar.borderSkipped = 'start';
    d.elements.line.borderWidth = 2; d.elements.line.tension = 0.35;
    d.elements.point.radius = 0; d.elements.point.hoverRadius = 5; d.elements.point.hitRadius = 14;
    d.interaction = { mode: 'index', intersect: false };
    d.maintainAspectRatio = false;
  }
  function chart(canvas, cfg) {
    if (!global.Chart) { canvas.parentElement.innerHTML = '<div class="empty">' + icon('chart') + '<strong>Chart library not loaded</strong>Check assets/vendor/chart.umd.min.js</div>'; return null; }
    const old = global.Chart.getChart(canvas); if (old) old.destroy();
    const c = new global.Chart(canvas, cfg);
    charts.add(c);
    return c;
  }
  function destroyCharts() { charts.forEach((c) => c.destroy()); charts.clear(); }
  const axis = (extra) => Object.assign({ grid: { color: C.grid, drawTicks: false }, border: { display: false }, ticks: { padding: 8 } }, extra || {});
  const noGrid = (extra) => Object.assign({ grid: { display: false }, border: { display: false }, ticks: { padding: 6 } }, extra || {});
  const moneyTick = (v) => (v >= 1e5 ? '₹' + (v / 1e5).toFixed(1) + 'L' : v >= 1e3 ? '₹' + (v / 1e3).toFixed(0) + 'k' : '₹' + v);

  /* ---------------- Page chrome helpers ---------------- */
  function pageHead({ title, sub, crumbs, actions, demo = true }) {
    return '<div class="page-head"><div><div class="crumbs">' + icon('home') + '<span>Admin</span>' + (crumbs || []).map((c) => icon('chev-right') + '<span>' + esc(c) + '</span>').join('') + '</div><h1>' + esc(title) + (demo ? ' <span class="demo-tag">Demo data</span>' : '') + '</h1>' + (sub ? '<p>' + esc(sub) + '</p>' : '') + '</div>' + (actions ? '<div class="page-head__actions">' + actions + '</div>' : '') + '</div>';
  }
  function statCard({ label, value, iconName, tone, meta, id, feature }) {
    return '<div class="stat' + (feature ? ' stat--feature' : '') + '"><span class="stat__icon' + (tone ? ' stat__icon--' + tone : '') + '">' + icon(iconName) + '</span><div><div class="stat__label">' + esc(label) + '</div><div class="stat__value"' + (id ? ' id="' + id + '"' : '') + '>' + esc(value) + '</div>' + (meta ? '<div class="stat__meta">' + meta + '</div>' : '') + '</div></div>';
  }
  function tabs(list, active) { return '<div class="tabs" role="tablist">' + list.map((t) => '<button type="button" role="tab" data-tab="' + t.id + '" aria-selected="' + (t.id === active) + '"' + (t.id === active ? ' class="is-active"' : '') + '>' + (t.icon ? icon(t.icon) : '') + esc(t.label) + '</button>').join('') + '</div>'; }
  function bindTabs(root, onChange) {
    $$('[data-tab]', root).forEach((b) => b.addEventListener('click', () => {
      $$('[data-tab]', root).forEach((x) => { x.classList.toggle('is-active', x === b); x.setAttribute('aria-selected', String(x === b)); });
      onChange(b.dataset.tab);
    }));
  }
  const skeleton = () => '<div class="skel-grid"><div class="skel s1"></div><div class="grid grid--stats"><div class="skel s2"></div><div class="skel s2"></div><div class="skel s2"></div><div class="skel s2"></div></div><div class="skel s3"></div></div>';

  global.UI = { $, $$, esc, icon, MONTHS, MONTHS_FULL, toDate, fmtDate, fmtMoney, fmtCompact, fmtNum, pct, initials, avatar, who, badge, statusKind, classLabel,
    toast, openModal, closeModal, confirm: confirmDialog, formModal, DataTable, downloadCsv, countUp, chart, destroyCharts, setChartDefaults, C, SERIES, axis, noGrid, moneyTick,
    pageHead, statCard, tabs, bindTabs, skeleton, reduceMotion };
})(window);
