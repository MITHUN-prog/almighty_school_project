/* ==========================================================================
   Almighty School dashboard – Fees, Events & Calendar, Announcements,
   Reports & Analytics, School Settings. All data is DEMO data.
   ========================================================================== */
(function (global) {
  'use strict';
  const AMS = global.AMS;
  const UI = global.UI;
  const D = AMS.data;
  const S = () => global.AMSStore;
  const { $, $$, esc, icon, fmtDate, fmtMoney, fmtCompact, fmtNum, pct, who, badge, statusKind, classLabel } = UI;
  const card = AMS.card;
  const studentOf = (id) => S().find('students', id);

  /* ========================================================================
     FEES MANAGEMENT
     ======================================================================== */
  let feeTab = 'records';
  function recordPayment(student) {
    const pending = D.active().filter((s) => s.feePaid < s.feeTotal).sort((a, b) => S().CLASSES.indexOf(a.cls) - S().CLASSES.indexOf(b.cls) || a.name.localeCompare(b.name));
    const list = student && pending.indexOf(student) === -1 ? [student].concat(pending) : pending;
    if (!list.length) { UI.toast('No pending fees', 'All active students have paid in full.', 'info'); return; }
    const sel = student || list[0];
    const m = UI.formModal({ title: 'Record fee payment', iconName: 'wallet', submitLabel: 'Record payment',
      intro: 'Demo receipt only. FUTURE BACKEND: online payments need a payment gateway and server-side receipts.',
      fields: [
        { name: 'studentId', label: 'Student', type: 'select', span: true, required: true, options: list.map((s) => ({ value: s.id, label: s.name + ' · ' + s.cls + '-' + s.section + ' · balance ' + fmtMoney(s.feeTotal - s.feePaid) })) },
        { name: 'amount', label: 'Amount (₹)', type: 'number', min: 1, max: 500000, required: true, validate: (v, f) => { const s = studentOf(f.elements.studentId.value); return s && Number(v) > s.feeTotal - s.feePaid ? 'More than the balance of ' + fmtMoney(s.feeTotal - s.feePaid) : ''; } },
        { name: 'date', label: 'Payment date', type: 'date', required: true, max: D.todayIso() },
        { name: 'mode', label: 'Payment mode', type: 'select', options: ['Cash', 'UPI', 'Bank Transfer', 'Cheque'], required: true },
        { name: 'term', label: 'Term', type: 'select', options: ['Term I', 'Term II', 'Term III'], required: true }
      ],
      values: { studentId: sel.id, amount: sel.feeTotal - sel.feePaid, date: D.todayIso(), mode: 'UPI', term: 'Term II' },
      onSubmit(v) {
        const s = studentOf(v.studentId);
        const nums = S().list('payments').map((p) => +String(p.receipt).replace(/\D/g, '')).filter((n) => !isNaN(n));
        const rc = (Math.max(5000, ...nums) + 1);
        const p = S().create('payments', { id: 'P' + rc, receipt: 'RC-' + rc, studentId: s.id, amount: v.amount, date: v.date, mode: v.mode, term: v.term });
        S().update('students', s.id, { feePaid: s.feePaid + v.amount });
        UI.toast('Payment recorded', fmtMoney(v.amount) + ' from ' + s.name + ' · ' + p.receipt);
        AMS.refresh();
        setTimeout(() => receipt(p), 450);
      } });
    const ss = $('[name=studentId]', m.el); const amt = $('[name=amount]', m.el);
    ss.addEventListener('change', () => { const s = studentOf(ss.value); amt.value = s.feeTotal - s.feePaid; });
  }
  function receipt(p) {
    const s = studentOf(p.studentId);
    UI.openModal({ title: 'Fee receipt', iconName: 'rupee', body:
      '<div style="border:1.5px dashed var(--sky-200);border-radius:16px;padding:22px"><div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:16px"><div style="display:flex;gap:12px;align-items:center"><span class="crest">A</span><div><strong style="font-family:var(--font-serif);font-size:1.1rem;color:var(--navy-900)">The Almighty Matriculation School</strong><br><small style="color:var(--muted)">Manapparai</small></div></div><span class="demo-tag">Demo receipt</span></div>' +
      '<dl class="dl"><div><dt>Receipt no.</dt><dd>' + esc(p.receipt) + '</dd></div><div><dt>Date</dt><dd>' + fmtDate(p.date) + '</dd></div><div><dt>Student</dt><dd>' + esc(s ? s.name : 'Removed student') + '</dd></div><div><dt>Class</dt><dd>' + (s ? classLabel(s.cls, s.section) : '—') + '</dd></div><div><dt>Admission no.</dt><dd>' + esc(s ? s.admNo : '—') + '</dd></div><div><dt>Term / Mode</dt><dd>' + esc(p.term + ' · ' + p.mode) + '</dd></div></dl>' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:18px;padding:14px 16px;border-radius:12px;background:var(--navy-900);color:#fff"><span>Amount received</span><strong style="font-size:1.4rem;color:var(--gold-400)">' + fmtMoney(p.amount) + '</strong></div>' +
      (s ? '<p style="font-size:.8rem;color:var(--muted);margin-top:10px">Balance after this payment: ' + fmtMoney(s.feeTotal - s.feePaid) + '. Not valid as an official receipt.</p>' : '') + '</div>',
    footer: '<button type="button" class="btn btn--outline" data-close>Close</button><button type="button" class="btn btn--royal" onclick="window.print()">' + icon('printer') + 'Print</button>' });
  }
  AMS.pages.fees = {
    title: 'Fees Management',
    render(view) {
      const st = D.active(); const pays = S().list('payments');
      const expected = st.reduce((a, s) => a + s.feeTotal, 0);
      const collected = pays.reduce((a, p) => a + p.amount, 0);
      const pending = st.reduce((a, s) => a + Math.max(0, s.feeTotal - s.feePaid), 0);
      const thisMonth = pays.filter((p) => p.date.slice(0, 7) === D.todayIso().slice(0, 7)).reduce((a, p) => a + p.amount, 0);
      view.innerHTML = UI.pageHead({ title: 'Fees Management', crumbs: ['Academics', 'Fees'], sub: 'Collections, outstanding balances and payment history.', actions: '<button type="button" class="btn btn--gold" id="rec-pay">' + icon('plus') + 'Record payment</button>' }) +
        '<div class="grid grid--stats">' + UI.statCard({ label: 'Total fees collected', value: fmtCompact(collected), iconName: 'wallet', feature: true, meta: pays.length + ' receipts' }) +
        UI.statCard({ label: 'Pending fees', value: fmtCompact(pending), iconName: 'rupee', tone: 'danger', meta: st.filter((s) => s.feePaid < s.feeTotal).length + ' students' }) +
        UI.statCard({ label: 'Collection rate', value: pct(expected - pending, expected).toFixed(1) + '%', iconName: 'trend', tone: 'ok', meta: 'of ' + fmtCompact(expected) + ' expected' }) +
        UI.statCard({ label: 'This month', value: fmtCompact(thisMonth), iconName: 'calendar', tone: 'gold', meta: UI.MONTHS_FULL[new Date().getMonth()] }) + '</div>' +
        '<div class="grid grid--21">' + card('Monthly collections', 'Fees received per month', '<div class="chart-box"><canvas id="f-month"></canvas></div>') + card('Payment status', 'Active students by fee status', '<div class="chart-box"><canvas id="f-status"></canvas></div>') + '</div>' +
        card('Outstanding fee overview', 'Pending balance by class', '<div class="chart-box"><canvas id="f-out"></canvas></div>') +
        '<div style="margin-top:20px">' + UI.tabs([{ id: 'records', label: 'Student fee records', icon: 'users' }, { id: 'history', label: 'Payment history', icon: 'clock' }], feeTab) + '</div><section class="card"><div id="f-table"></div></section>';
      $('#rec-pay').addEventListener('click', () => recordPayment());
      const C = UI.C;
      const mf = D.monthlyFees();
      UI.chart($('#f-month'), { type: 'bar', data: { labels: mf.map((m) => m.label), datasets: [{ label: 'Collected', data: mf.map((m) => m.amount), backgroundColor: C.royal, maxBarThickness: 40 }] }, options: { plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => ' ' + fmtMoney(c.raw) } } }, scales: { x: UI.noGrid(), y: UI.axis({ beginAtZero: true, ticks: { callback: UI.moneyTick } }) } } });
      const fs = ['Paid', 'Partial', 'Unpaid'].map((k) => st.filter((s) => D.feeStatus(s) === k).length);
      UI.chart($('#f-status'), { type: 'doughnut', data: { labels: ['Paid', 'Partial', 'Unpaid'], datasets: [{ data: fs, backgroundColor: [C.ok, C.warn, C.danger], borderColor: '#fff', borderWidth: 3 }] }, options: { cutout: '64%', interaction: { mode: 'nearest', intersect: true }, plugins: { legend: { position: 'bottom', align: 'center' } } } });
      const cls = S().CLASSES;
      UI.chart($('#f-out'), { type: 'bar', data: { labels: cls.map((c) => classLabel(c).replace('Class ', '')), datasets: [{ label: 'Collected', data: cls.map((c) => st.filter((s) => s.cls === c).reduce((a, s) => a + s.feePaid, 0)), backgroundColor: C.royal, borderColor: '#fff', borderWidth: { top: 2 }, maxBarThickness: 40 }, { label: 'Outstanding', data: cls.map((c) => st.filter((s) => s.cls === c).reduce((a, s) => a + s.feeTotal - s.feePaid, 0)), backgroundColor: C.gold, maxBarThickness: 40 }] },
        options: { plugins: { tooltip: { callbacks: { label: (c) => ' ' + c.dataset.label + ': ' + fmtMoney(c.raw) } } }, scales: { x: Object.assign(UI.noGrid(), { stacked: true }), y: UI.axis({ stacked: true, ticks: { callback: UI.moneyTick } }) } } });

      const showRecords = () => new UI.DataTable($('#f-table'), {
        rows: D.active, exportName: 'fee-records', search: ['name', 'admNo'], sort: 4, dir: -1,
        filters: [{ key: 'cls', label: 'All classes', options: D.classOpts }, { key: 'status', label: 'Any fee status', options: ['Paid', 'Partial', 'Unpaid'], test: (s, v) => D.feeStatus(s) === v }],
        columns: [{ label: 'Student', key: 'name', render: (s) => who(s.name, s.admNo, s.gender), csvVal: (s) => s.name }, { label: 'Class', key: 'cls', sortVal: (s) => S().CLASSES.indexOf(s.cls), render: (s) => classLabel(s.cls, s.section), csvVal: (s) => s.cls + '-' + s.section },
          { label: 'Annual fee', key: 'feeTotal', num: true, render: (s) => fmtMoney(s.feeTotal) }, { label: 'Paid', key: 'feePaid', num: true, render: (s) => fmtMoney(s.feePaid) },
          { label: 'Balance', key: 'balance', num: true, sortVal: (s) => s.feeTotal - s.feePaid, render: (s) => '<strong style="color:' + (s.feeTotal - s.feePaid > 0 ? 'var(--danger)' : 'var(--ok)') + '">' + fmtMoney(s.feeTotal - s.feePaid) + '</strong>', csvVal: (s) => s.feeTotal - s.feePaid },
          { label: 'Progress', key: 'prog', sortable: false, csv: false, render: (s) => { const p = pct(s.feePaid, s.feeTotal); return '<div class="progress' + (p >= 100 ? ' progress--ok' : p > 0 ? ' progress--gold' : ' progress--danger') + '" style="min-width:90px"><span style="width:' + Math.max(3, p) + '%"></span></div>'; } },
          { label: 'Status', key: 'status', sortVal: D.feeStatus, render: (s) => badge(D.feeStatus(s), statusKind(D.feeStatus(s))), csvVal: D.feeStatus }],
        actions: (s) => (s.feePaid < s.feeTotal ? '<button type="button" data-act="pay" aria-label="Record payment" title="Record payment">' + icon('plus') + '</button>' : '') + '<button type="button" data-act="view" aria-label="Payment history" title="Payment history">' + icon('eye') + '</button>',
        onAction: (a, s) => (a === 'pay' ? recordPayment(s) : AMS.studentProfile(s))
      });
      const showHistory = () => new UI.DataTable($('#f-table'), {
        rows: () => S().list('payments'), exportName: 'payment-history', search: ['receipt', (p) => (studentOf(p.studentId) || {}).name || ''], sort: 3, dir: -1,
        filters: [{ key: 'mode', label: 'Any mode', options: ['Cash', 'UPI', 'Bank Transfer', 'Cheque'] }, { key: 'term', label: 'Any term', options: ['Term I', 'Term II', 'Term III'] }, { key: 'month', label: 'Any month', options: () => D.monthlyFees().map((m) => ({ value: m.key, label: m.label })), test: (p, v) => p.date.slice(0, 7) === v }],
        columns: [{ label: 'Receipt', key: 'receipt', render: (p) => '<strong style="color:var(--navy-900)">' + esc(p.receipt) + '</strong>' }, { label: 'Student', key: 'studentId', sortVal: (p) => (studentOf(p.studentId) || {}).name || '', render: (p) => { const s = studentOf(p.studentId); return s ? esc(s.name) + '<br><span class="muted">' + classLabel(s.cls, s.section) + '</span>' : '<span class="muted">Removed</span>'; }, csvVal: (p) => (studentOf(p.studentId) || {}).name || '' },
          { label: 'Amount', key: 'amount', num: true, render: (p) => '<strong>' + fmtMoney(p.amount) + '</strong>' }, { label: 'Date', key: 'date', render: (p) => fmtDate(p.date) }, { label: 'Mode', key: 'mode', render: (p) => badge(p.mode, 'plain') }, { label: 'Term', key: 'term' }],
        actions: () => '<button type="button" data-act="receipt" aria-label="View receipt" title="View receipt">' + icon('eye') + '</button><button type="button" class="danger" data-act="void" aria-label="Void receipt" title="Void receipt">' + icon('trash') + '</button>',
        onRowClick: receipt,
        onAction: async (a, p) => {
          if (a === 'receipt') return receipt(p);
          if (await UI.confirm({ title: 'Void receipt?', text: 'Void ' + p.receipt + ' for ' + fmtMoney(p.amount) + '? The amount is added back to the student balance.', okLabel: 'Void receipt' })) {
            const s = studentOf(p.studentId); if (s) S().update('students', s.id, { feePaid: Math.max(0, s.feePaid - p.amount) });
            S().remove('payments', p.id); UI.toast('Receipt voided', p.receipt, 'info'); AMS.refresh();
          }
        }
      });
      UI.bindTabs(view, (t) => { feeTab = t; (t === 'records' ? showRecords : showHistory)(); });
      (feeTab === 'records' ? showRecords : showHistory)();
    }
  };

  /* ========================================================================
     EVENTS & CALENDAR
     ======================================================================== */
  const CATS = ['Academic', 'Celebration', 'Sports', 'Meeting', 'Holiday', 'Other'];
  const catColor = { Academic: '#1F4FBF', Celebration: '#E0A526', Sports: '#38A3F1', Meeting: '#7A5AC8', Holiday: '#64738C', Other: '#0B2559' };
  let calMonth = null;
  function eventForm(ev, date) {
    UI.formModal({ title: ev ? 'Edit event' : 'Add event', iconName: 'calendar', submitLabel: ev ? 'Save' : 'Add event', size: 'lg',
      fields: [{ name: 'title', label: 'Event title', required: true, span: true }, { name: 'date', label: 'Date', type: 'date', required: true }, { name: 'time', label: 'Time', required: true, placeholder: '10:00 AM' },
        { name: 'venue', label: 'Venue', required: true }, { name: 'category', label: 'Category', type: 'select', options: CATS, required: true }, { name: 'description', label: 'Description', type: 'textarea', span: true, rows: 3 },
        { name: 'public', label: 'Show on the public website', type: 'switch', span: true, hint: 'Demo: appears in Events & Announcements on index.html in this browser.' }],
      values: ev || { date: date || D.todayIso(), time: '10:00 AM', category: 'Academic', public: true },
      onSubmit(v) { if (ev) { S().update('events', ev.id, v); UI.toast('Event updated', v.title); } else { S().create('events', Object.assign({ id: 'EV' + Date.now().toString(36) }, v)); UI.toast('Event added', v.title + ' · ' + fmtDate(v.date)); } AMS.refresh(); } });
  }
  AMS.pages.events = {
    title: 'Events & Calendar',
    render(view) {
      calMonth = calMonth || D.todayIso().slice(0, 7);
      const t = D.todayIso();
      const evs = S().list('events');
      const upcoming = evs.filter((e) => e.date >= t).sort((a, b) => a.date.localeCompare(b.date));
      view.innerHTML = UI.pageHead({ title: 'Events & Calendar', crumbs: ['Communication', 'Events'], sub: 'Academic calendar, school events and important dates.', actions: '<button type="button" class="btn btn--gold" id="add-ev">' + icon('plus') + 'Add event</button>' }) +
        '<div class="grid grid--stats">' + UI.statCard({ label: 'Upcoming events', value: upcoming.length, iconName: 'calendar', feature: true }) + UI.statCard({ label: 'This month', value: evs.filter((e) => e.date.slice(0, 7) === t.slice(0, 7)).length, iconName: 'cal-check' }) +
        UI.statCard({ label: 'Holidays ahead', value: upcoming.filter((e) => e.category === 'Holiday').length, iconName: 'sun', tone: 'gold' }) + UI.statCard({ label: 'On public website', value: evs.filter((e) => e.public && e.date >= t).length, iconName: 'globe', tone: 'bright' }) + '</div>' +
        '<div class="grid grid--21"><section class="card"><div class="card__head"><h2>Academic calendar</h2><div class="cal__nav"><button type="button" id="ev-prev" aria-label="Previous month">' + icon('chev-left') + '</button><strong id="ev-title"></strong><button type="button" id="ev-next" aria-label="Next month">' + icon('chev-right') + '</button><button type="button" class="btn btn--soft btn--sm" id="ev-today">Today</button></div></div><div class="card__body"><div class="cal cal--big" id="ev-cal"></div>' +
        '<div class="heat-legend">' + CATS.map((c) => '<i style="background:' + catColor[c] + ';width:10px;height:10px;border-radius:50%"></i>' + c).join(' ') + '</div></div></section>' +
        card('Important dates', 'Upcoming events in order', '<div id="ev-list"></div>') + '</div>';
      const drawCal = () => {
        const [y, mo] = calMonth.split('-').map(Number);
        $('#ev-title').textContent = UI.MONTHS_FULL[mo - 1] + ' ' + y;
        const first = new Date(y, mo - 1, 1); const startDow = (first.getDay() + 6) % 7; const days = new Date(y, mo, 0).getDate();
        let html = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => '<div class="cal__dow">' + d + '</div>').join('');
        for (let i = 0; i < startDow; i++) html += '<div></div>';
        for (let d = 1; d <= days; d++) {
          const iso = y + '-' + String(mo).padStart(2, '0') + '-' + String(d).padStart(2, '0');
          const list = S().list('events').filter((e) => e.date === iso);
          html += '<button type="button" class="cal__day' + (list.length ? ' has-events' : '') + (iso === t ? ' is-today' : '') + (new Date(y, mo - 1, d).getDay() === 0 ? ' is-off' : '') + '" data-date="' + iso + '" aria-label="' + fmtDate(iso) + (list.length ? ', ' + list.length + ' event(s)' : '') + '">' + d +
            list.slice(0, 2).map((e) => '<span class="evt" style="background:' + catColor[e.category] + '22;color:var(--navy-900);border-left:3px solid ' + catColor[e.category] + '">' + esc(e.title) + '</span>').join('') + (list.length ? '<span class="cal__dots">' + list.map((e) => '<i style="background:' + catColor[e.category] + '"></i>').join('') + '</span>' : '') + '</button>';
        }
        $('#ev-cal').innerHTML = html;
      };
      const drawList = () => {
        const up = S().list('events').filter((e) => e.date >= t).sort((a, b) => a.date.localeCompare(b.date));
        $('#ev-list').innerHTML = up.length ? up.map((e) => { const d = UI.toDate(e.date); return '<div class="list-row"><div class="date-chip" style="background:' + catColor[e.category] + '1f"><strong>' + d.getDate() + '</strong><small>' + UI.MONTHS[d.getMonth()] + '</small></div><div class="list-row__main"><strong>' + esc(e.title) + '</strong><small>' + esc(e.category + ' · ' + e.time + ' · ' + e.venue) + (e.public ? ' · On website' : '') + '</small></div><div class="row-actions"><button type="button" data-ev-edit="' + e.id + '" aria-label="Edit ' + esc(e.title) + '">' + icon('edit') + '</button><button type="button" class="danger" data-ev-del="' + e.id + '" aria-label="Delete ' + esc(e.title) + '">' + icon('trash') + '</button></div></div>'; }).join('') : '<div class="empty">' + icon('calendar') + '<strong>No upcoming events</strong></div>';
      };
      drawCal(); drawList();
      const shift = (n) => { const [y, m] = calMonth.split('-').map(Number); const d = new Date(y, m - 1 + n, 1); calMonth = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); drawCal(); };
      $('#ev-prev').addEventListener('click', () => shift(-1)); $('#ev-next').addEventListener('click', () => shift(1));
      $('#ev-today').addEventListener('click', () => { calMonth = t.slice(0, 7); drawCal(); });
      $('#add-ev').addEventListener('click', () => eventForm());
      $('#ev-cal').addEventListener('click', (e) => {
        const b = e.target.closest('[data-date]'); if (!b) return;
        const list = S().list('events').filter((x) => x.date === b.dataset.date);
        if (!list.length) return eventForm(null, b.dataset.date);
        const m = UI.openModal({ title: fmtDate(b.dataset.date), iconName: 'calendar', body: list.map((x) => '<div class="list-row"><span class="notif__icon" style="background:' + catColor[x.category] + '1f;color:' + catColor[x.category] + '">' + icon('calendar') + '</span><div class="list-row__main"><strong>' + esc(x.title) + '</strong><small>' + esc(x.category + ' · ' + x.time + ' · ' + x.venue) + '</small><p style="font-size:.84rem;color:var(--ink-soft);margin-top:4px">' + esc(x.description) + '</p></div><button type="button" class="btn btn--soft btn--sm" data-e="' + x.id + '">' + icon('edit') + 'Edit</button></div>').join(''),
          footer: '<button type="button" class="btn btn--outline" data-close>Close</button><button type="button" class="btn btn--royal" data-new>' + icon('plus') + 'Add event on this day</button>' });
        $$('[data-e]', m.el).forEach((x) => x.addEventListener('click', () => { UI.closeModal(true); eventForm(S().find('events', x.dataset.e)); }));
        $('[data-new]', m.el).addEventListener('click', () => { UI.closeModal(true); eventForm(null, b.dataset.date); });
      });
      $('#ev-list').addEventListener('click', async (e) => {
        const ed = e.target.closest('[data-ev-edit]'); const de = e.target.closest('[data-ev-del]');
        if (ed) eventForm(S().find('events', ed.dataset.evEdit));
        if (de) { const ev = S().find('events', de.dataset.evDel); if (await UI.confirm({ title: 'Delete event?', text: 'Delete "' + ev.title + '" on ' + fmtDate(ev.date) + '?' })) { S().remove('events', ev.id); UI.toast('Event deleted', ev.title, 'info'); AMS.refresh(); } }
      });
    }
  };

  /* ========================================================================
     ANNOUNCEMENTS
     ======================================================================== */
  let annFilter = 'all';
  let annEditing = null;
  AMS.pages.announcements = {
    title: 'Announcements',
    render(view) {
      view.innerHTML = UI.pageHead({ title: 'Announcements', crumbs: ['Communication', 'Announcements'], sub: 'Create, publish and manage school notices.' }) +
        '<div class="grid grid--12"><section class="card"><div class="card__head"><h2 id="ann-form-title">' + icon('megaphone') + 'Create announcement</h2></div><div class="card__body"><form id="ann-form" class="form-grid" novalidate>' +
        '<div class="f span-2"><label for="a-title">Title <span class="req">*</span></label><input id="a-title" name="title" required maxlength="120"><span class="f__err"></span></div>' +
        '<div class="f span-2"><label for="a-body">Message <span class="req">*</span></label><textarea id="a-body" name="body" rows="5" required maxlength="800"></textarea><span class="f__hint" id="a-count">0 / 800</span><span class="f__err"></span></div>' +
        '<div class="f"><label for="a-aud">Audience</label><select id="a-aud" name="audience"><option>All</option><option>Parents</option><option>Students</option><option>Teachers</option></select></div>' +
        '<div class="f"><label for="a-pri">Priority</label><select id="a-pri" name="priority"><option>Normal</option><option>High</option><option>Low</option></select></div>' +
        '<div class="f span-2" style="gap:12px"><label class="switch"><input type="checkbox" name="pinned"><span class="switch__track"></span>Pin to top</label><label class="switch"><input type="checkbox" name="public" checked><span class="switch__track"></span>Show on public website notice board</label></div>' +
        '<div class="span-2" style="display:flex;gap:10px;flex-wrap:wrap"><button type="submit" class="btn btn--gold" data-publish="1">' + icon('send') + '<span id="a-pub-label">Publish notice</span></button><button type="button" class="btn btn--outline" id="a-draft">Save as draft</button><button type="button" class="btn btn--outline" id="a-cancel" hidden>Cancel edit</button></div>' +
        '<p class="f__hint span-2">' + icon('info') + ' Demo: published notices appear in this dashboard and, if selected, on the public website in this browser. Sending SMS, email or app notifications requires the future backend.</p></form></div></section>' +
        '<section class="card"><div class="toolbar"><div class="pill-toggle" role="group" aria-label="Filter announcements"><button type="button" data-af="all">All</button><button type="button" data-af="pub">Published</button><button type="button" data-af="draft">Drafts</button><button type="button" data-af="web">On website</button></div><span class="toolbar__spacer"></span><span class="toolbar__count" id="ann-count"></span></div><div id="ann-list"></div></section></div>';
      const form = $('#ann-form');
      const count = () => { $('#a-count').textContent = form.body.value.length + ' / 800'; };
      form.body.addEventListener('input', count);
      const draw = () => {
        $$('[data-af]', view).forEach((b) => b.classList.toggle('is-active', b.dataset.af === annFilter));
        let list = S().list('announcements').slice().sort((a, b) => (b.pinned - a.pinned) || b.date.localeCompare(a.date));
        if (annFilter === 'pub') list = list.filter((a) => a.published); if (annFilter === 'draft') list = list.filter((a) => !a.published); if (annFilter === 'web') list = list.filter((a) => a.published && a.public);
        $('#ann-count').textContent = list.length + ' notices';
        $('#ann-list').innerHTML = list.length ? list.map((a) => '<article class="ann" data-id="' + a.id + '"><span class="ann__icon ann__icon--' + esc(a.priority) + '">' + icon(a.pinned ? 'pinned' : 'megaphone') + '</span><div class="ann__main"><h3>' + esc(a.title) + (a.pinned ? badge('Pinned', 'navy') : '') + (a.priority === 'High' ? badge('High priority', 'danger') : '') + '</h3><p>' + esc(a.body) + '</p><div class="ann__meta">' + badge(a.published ? 'Published' : 'Draft', a.published ? 'ok' : 'muted') + badge(a.audience, 'plain') + (a.published && a.public ? badge('On website', 'gold') : '') + '<span>' + fmtDate(a.date) + '</span></div></div>' +
          '<div class="ann__actions"><label class="switch" title="Published"><input type="checkbox" data-toggle="published"' + (a.published ? ' checked' : '') + '><span class="switch__track"></span><span class="sr-only">Published</span></label><div class="row-actions"><button type="button" data-a="pin" aria-label="' + (a.pinned ? 'Unpin' : 'Pin') + '" title="' + (a.pinned ? 'Unpin' : 'Pin') + '">' + icon('pinned') + '</button><button type="button" data-a="web" aria-label="Toggle website" title="' + (a.public ? 'Hide from website' : 'Show on website') + '">' + icon('globe') + '</button><button type="button" data-a="edit" aria-label="Edit">' + icon('edit') + '</button><button type="button" class="danger" data-a="del" aria-label="Delete">' + icon('trash') + '</button></div></div></article>').join('')
          : '<div class="empty">' + icon('megaphone') + '<strong>No announcements here</strong>Create one using the form.</div>';
      };
      const resetForm = () => { annEditing = null; form.reset(); count(); $('#ann-form-title').innerHTML = icon('megaphone') + 'Create announcement'; $('#a-pub-label').textContent = 'Publish notice'; $('#a-cancel').hidden = true; };
      const save = (publish) => {
        let ok = true;
        ['title', 'body'].forEach((n) => { const el = form[n]; const bad = !el.value.trim(); el.closest('.f').classList.toggle('has-error', bad); $('.f__err', el.closest('.f')).textContent = bad ? 'Required' : ''; if (bad && ok) { el.focus(); ok = false; } });
        if (!ok) return;
        const v = { title: form.title.value.trim(), body: form.body.value.trim(), audience: form.audience.value, priority: form.priority.value, pinned: form.pinned.checked, public: form.public.checked, published: publish };
        if (annEditing) { S().update('announcements', annEditing, v); UI.toast(publish ? 'Announcement updated' : 'Draft saved', v.title); }
        else { S().create('announcements', Object.assign({ id: 'AN' + Date.now().toString(36), date: D.todayIso() }, v)); UI.toast(publish ? 'Notice published' : 'Draft saved', v.title + (publish && v.public ? ' · visible on website' : '')); }
        resetForm(); draw();
      };
      form.addEventListener('submit', (e) => { e.preventDefault(); save(true); });
      $('#a-draft').addEventListener('click', () => save(false));
      $('#a-cancel').addEventListener('click', resetForm);
      $$('[data-af]', view).forEach((b) => b.addEventListener('click', () => { annFilter = b.dataset.af; draw(); }));
      $('#ann-list').addEventListener('change', (e) => { const t = e.target.closest('[data-toggle]'); if (!t) return; const id = t.closest('[data-id]').dataset.id; S().update('announcements', id, { published: t.checked }); UI.toast(t.checked ? 'Published' : 'Moved to drafts', S().find('announcements', id).title, 'info'); draw(); });
      $('#ann-list').addEventListener('click', async (e) => {
        const b = e.target.closest('[data-a]'); if (!b) return;
        const a = S().find('announcements', b.closest('[data-id]').dataset.id);
        if (b.dataset.a === 'pin') { S().update('announcements', a.id, { pinned: !a.pinned }); draw(); }
        if (b.dataset.a === 'web') { S().update('announcements', a.id, { public: !a.public }); UI.toast(a.public ? 'Shown on website' : 'Hidden from website', a.title, 'info'); draw(); }
        if (b.dataset.a === 'edit') { annEditing = a.id; form.title.value = a.title; form.body.value = a.body; form.audience.value = a.audience; form.priority.value = a.priority; form.pinned.checked = a.pinned; form.public.checked = a.public; count(); $('#ann-form-title').innerHTML = icon('edit') + 'Edit announcement'; $('#a-pub-label').textContent = 'Update & publish'; $('#a-cancel').hidden = false; form.title.focus(); form.scrollIntoView({ behavior: UI.reduceMotion ? 'auto' : 'smooth', block: 'start' }); }
        if (b.dataset.a === 'del' && await UI.confirm({ title: 'Delete announcement?', text: 'Delete "' + a.title + '"? This cannot be undone.' })) { S().remove('announcements', a.id); if (annEditing === a.id) resetForm(); UI.toast('Announcement deleted', a.title, 'info'); draw(); }
      });
      draw();
    }
  };

  /* ========================================================================
     REPORTS & ANALYTICS
     ======================================================================== */
  let rep = { type: 'strength', from: null, to: null, cls: '' };
  const REPORTS = [
    { id: 'strength', label: 'Student strength', icon: 'users', dated: false },
    { id: 'attendance', label: 'Attendance', icon: 'cal-check', dated: true },
    { id: 'fees', label: 'Fee collection', icon: 'wallet', dated: true },
    { id: 'academic', label: 'Academic performance', icon: 'award', dated: false },
    { id: 'admissions', label: 'Admissions', icon: 'user-plus', dated: true },
    { id: 'teachers', label: 'Teachers', icon: 'teacher', dated: false }
  ];
  function buildReport() {
    const C = UI.C; const from = rep.from; const to = rep.to;
    const inRange = (d) => d >= from && d <= to;
    const st = D.active().filter((s) => !rep.cls || s.cls === rep.cls);
    const clsList = rep.cls ? [rep.cls] : S().CLASSES;
    switch (rep.type) {
      case 'strength': {
        const rows = clsList.map((c) => { const k = st.filter((s) => s.cls === c); return [classLabel(c), k.length, k.filter((s) => s.gender === 'Male').length, k.filter((s) => s.gender === 'Female').length, S().SECTIONS.map((x) => x + ': ' + k.filter((s) => s.section === x).length).join('  ')]; });
        return { kpis: [['Students', fmtNum(st.length)], ['Boys', fmtNum(st.filter((s) => s.gender === 'Male').length)], ['Girls', fmtNum(st.filter((s) => s.gender === 'Female').length)], ['Classes', clsList.length]],
          head: ['Class', 'Students', 'Boys', 'Girls', 'Sections'], rows, num: [1, 2, 3],
          chart: { type: 'bar', data: { labels: clsList.map((c) => classLabel(c).replace('Class ', '')), datasets: [{ label: 'Boys', data: rows.map((r) => r[2]), backgroundColor: C.royal, borderColor: '#fff', borderWidth: { top: 2 }, maxBarThickness: 40 }, { label: 'Girls', data: rows.map((r) => r[3]), backgroundColor: C.gold, maxBarThickness: 40 }] }, options: { scales: { x: Object.assign(UI.noGrid(), { stacked: true }), y: UI.axis({ stacked: true, ticks: { precision: 0 } }) } } } };
      }
      case 'attendance': {
        const days = S().db.attendance.daily.filter((d) => inRange(d.date));
        const rows = days.slice().reverse().map((d) => { const a = D.attendanceFor(d.date); return [fmtDate(d.date), UI.toDate(d.date).toLocaleDateString('en-IN', { weekday: 'short' }), d.pct.toFixed(1) + '%', a.marked ? a.present : '—', a.marked ? a.absent : '—']; });
        const avg = days.reduce((a, d) => a + d.pct, 0) / (days.length || 1);
        return { kpis: [['Working days', days.length], ['Average', avg.toFixed(1) + '%'], ['Best day', days.length ? Math.max(...days.map((d) => d.pct)).toFixed(1) + '%' : '—'], ['Below ' + S().db.settings.attendanceAlert + '%', days.filter((d) => d.pct < S().db.settings.attendanceAlert).length + ' days']],
          head: ['Date', 'Day', 'Attendance', 'Present (register)', 'Absent (register)'], rows, num: [2, 3, 4], note: 'Daily school-wide percentage. Per-student counts are shown only for dates with saved registers.',
          chart: { type: 'line', data: { labels: days.map((d) => UI.toDate(d.date).getDate() + ' ' + UI.MONTHS[UI.toDate(d.date).getMonth()]), datasets: [{ label: 'Attendance %', data: days.map((d) => +d.pct.toFixed(1)), borderColor: C.royal, backgroundColor: 'rgba(31,79,191,.08)', fill: true }] }, options: { plugins: { legend: { display: false } }, scales: { x: UI.noGrid({ ticks: { maxTicksLimit: 12 } }), y: UI.axis({ min: 75, max: 100, ticks: { callback: (v) => v + '%' } }) } } } };
      }
      case 'fees': {
        const pays = S().list('payments').filter((p) => inRange(p.date) && (!rep.cls || (studentOf(p.studentId) || {}).cls === rep.cls)).sort((a, b) => b.date.localeCompare(a.date));
        const total = pays.reduce((a, p) => a + p.amount, 0);
        const byMode = {}; pays.forEach((p) => { byMode[p.mode] = (byMode[p.mode] || 0) + p.amount; });
        const modes = Object.keys(byMode);
        return { kpis: [['Collected', fmtMoney(total)], ['Receipts', pays.length], ['Average receipt', fmtMoney(total / (pays.length || 1))], ['Outstanding now', fmtCompact(st.reduce((a, s) => a + s.feeTotal - s.feePaid, 0))]],
          head: ['Receipt', 'Date', 'Student', 'Class', 'Mode', 'Term', 'Amount (₹)'], rows: pays.map((p) => { const s = studentOf(p.studentId) || {}; return [p.receipt, fmtDate(p.date), s.name || '—', s.cls ? s.cls + '-' + s.section : '—', p.mode, p.term, p.amount]; }), num: [6],
          chart: { type: 'bar', data: { labels: modes, datasets: [{ label: 'Collected', data: modes.map((m) => byMode[m]), backgroundColor: C.royal, maxBarThickness: 60 }] }, options: { indexAxis: 'y', plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => ' ' + fmtMoney(c.raw) } } }, scales: { x: UI.axis({ ticks: { callback: UI.moneyTick } }), y: UI.noGrid() } } } };
      }
      case 'academic': {
        const g = st.filter((s) => S().db.marks[s.id]);
        const rows = clsList.filter((c) => S().CLASSES.indexOf(c) >= 2).map((c) => { const k = g.filter((s) => s.cls === c); const ps = k.map((s) => D.studentPct(s.id)); const avg = D.subjectAverages(k); return [classLabel(c), k.length, (ps.reduce((a, b) => a + b, 0) / (ps.length || 1)).toFixed(1)].concat(S().CORE_SUBJECTS.map((s) => avg[s].toFixed(1)), [pct(ps.filter((p) => p >= 35).length, ps.length).toFixed(1) + '%']); });
        const all = g.map((s) => D.studentPct(s.id));
        const avg = D.subjectAverages(g);
        return { kpis: [['Assessed', g.length], ['Average', (all.reduce((a, b) => a + b, 0) / (all.length || 1)).toFixed(1) + '%'], ['Pass rate', pct(all.filter((p) => p >= 35).length, all.length).toFixed(1) + '%'], ['A1 grades', all.filter((p) => p >= 91).length]],
          head: ['Class', 'Students', 'Average %'].concat(S().CORE_SUBJECTS, ['Pass rate']), rows, num: [1, 2, 3, 4, 5, 6, 7], note: 'Quarterly Examination (demo marks). LKG and UKG are not graded.',
          chart: { type: 'bar', data: { labels: Object.keys(avg), datasets: [{ label: 'Average %', data: Object.values(avg).map((v) => +v.toFixed(1)), backgroundColor: C.royal, maxBarThickness: 46 }] }, options: { plugins: { legend: { display: false } }, scales: { x: UI.noGrid(), y: UI.axis({ min: 0, max: 100 }) } } } };
      }
      case 'admissions': {
        const adm = D.students().filter((s) => s.isNew && inRange(s.admittedOn) && (!rep.cls || s.cls === rep.cls)).sort((a, b) => b.admittedOn.localeCompare(a.admittedOn));
        const by = {}; adm.forEach((s) => { const k = s.admittedOn.slice(0, 7); by[k] = (by[k] || 0) + 1; }); const keys = Object.keys(by).sort();
        return { kpis: [['New admissions', adm.length], ['Boys', adm.filter((s) => s.gender === 'Male').length], ['Girls', adm.filter((s) => s.gender === 'Female').length], ['Classes', new Set(adm.map((s) => s.cls)).size]],
          head: ['Admission No.', 'Student', 'Class', 'Gender', 'Admitted on', 'Guardian', 'Phone'], rows: adm.map((s) => [s.admNo, s.name, s.cls + '-' + s.section, s.gender, fmtDate(s.admittedOn), s.guardian, s.phone]), num: [],
          chart: { type: 'bar', data: { labels: keys.map((k) => UI.MONTHS[+k.slice(5) - 1] + ' ' + k.slice(2, 4)), datasets: [{ label: 'Admissions', data: keys.map((k) => by[k]), backgroundColor: C.bright, maxBarThickness: 50 }] }, options: { plugins: { legend: { display: false } }, scales: { x: UI.noGrid(), y: UI.axis({ beginAtZero: true, ticks: { precision: 0 } }) } } } };
      }
      case 'teachers': {
        const ts = S().list('teachers');
        const subs = S().SUBJECTS.filter((s) => ts.some((t) => t.subject === s));
        let load = {}; Object.keys(S().db.timetable).forEach((c) => Object.values(S().db.timetable[c]).forEach((d) => d.forEach((p) => { if (p) load[p.teacher] = (load[p.teacher] || 0) + 1; })));
        return { kpis: [['Teachers', ts.length], ['Full-time', ts.filter((t) => t.status === 'Full-time').length], ['Avg. experience', (ts.reduce((a, t) => a + (+t.experience || 0), 0) / (ts.length || 1)).toFixed(1) + ' yrs'], ['Avg. weekly periods', (Object.values(load).reduce((a, b) => a + b, 0) / (ts.length || 1)).toFixed(1)]],
          head: ['Employee ID', 'Teacher', 'Subject', 'Qualification', 'Experience', 'Weekly periods', 'Status'], rows: ts.map((t) => [t.empId, t.name, t.subject, t.qualification, (t.experience || 0) + ' yrs', load[t.id] || 0, t.status]), num: [5],
          chart: { type: 'bar', data: { labels: subs, datasets: [{ label: 'Teachers', data: subs.map((s) => ts.filter((t) => t.subject === s).length), backgroundColor: C.royal, maxBarThickness: 40 }] }, options: { plugins: { legend: { display: false } }, scales: { x: UI.noGrid(), y: UI.axis({ beginAtZero: true, ticks: { precision: 0 } }) } } } };
      }
    }
    return null;
  }
  AMS.pages.reports = {
    title: 'Reports & Analytics',
    render(view) {
      const ys = S().db.yearStart;
      rep.from = rep.from || ys; rep.to = rep.to || D.todayIso();
      view.innerHTML = UI.pageHead({ title: 'Reports & Analytics', crumbs: ['Administration', 'Reports'], sub: 'Generate, filter and export school reports.', actions: '<button type="button" class="btn btn--outline" id="r-print">' + icon('printer') + 'Print</button><button type="button" class="btn btn--gold" id="r-csv">' + icon('download') + 'Export CSV</button>' }) +
        UI.tabs(REPORTS.map((r) => ({ id: r.id, label: r.label, icon: r.icon })), rep.type) +
        '<section class="card"><div class="toolbar"><label style="display:flex;align-items:center;gap:8px;font-size:.8rem;font-weight:700;color:var(--muted)" class="r-dated">From <input type="date" id="r-from" value="' + rep.from + '" max="' + D.todayIso() + '"></label><label style="display:flex;align-items:center;gap:8px;font-size:.8rem;font-weight:700;color:var(--muted)" class="r-dated">To <input type="date" id="r-to" value="' + rep.to + '" max="' + D.todayIso() + '"></label>' +
        '<div class="pill-toggle r-dated" role="group" aria-label="Quick ranges"><button type="button" data-range="7">7 days</button><button type="button" data-range="30">30 days</button><button type="button" data-range="year">This year</button></div>' +
        '<select id="r-cls" aria-label="Class"><option value="">All classes</option>' + D.classOpts().map((o) => '<option value="' + o.value + '"' + (o.value === rep.cls ? ' selected' : '') + '>' + o.label + '</option>').join('') + '</select><span class="toolbar__spacer"></span><span class="demo-tag">Demo data</span></div>' +
        '<div class="card__body" id="r-body"></div></section>';
      const draw = () => {
        const def = REPORTS.find((r) => r.id === rep.type);
        $$('.r-dated', view).forEach((x) => { x.style.display = def.dated ? '' : 'none'; });
        $('#r-cls').style.display = rep.type === 'teachers' ? 'none' : '';
        UI.destroyCharts();
        const r = buildReport(); rep.last = r;
        $('#r-body').innerHTML = '<h2 style="font-family:var(--font-serif);font-size:1.4rem;color:var(--navy-900);margin-bottom:4px">' + esc(def.label) + ' report</h2><p style="color:var(--muted);font-size:.84rem;margin-bottom:18px">' + (def.dated ? fmtDate(rep.from) + ' – ' + fmtDate(rep.to) : 'Academic year ' + esc(S().db.settings.academicYear)) + (rep.cls && rep.type !== 'teachers' ? ' · ' + classLabel(rep.cls) : '') + ' · generated ' + new Date().toLocaleString('en-IN') + '</p>' +
          '<div class="report-kpis">' + r.kpis.map((k) => '<div class="report-kpi"><small>' + esc(k[0]) + '</small><strong>' + esc(k[1]) + '</strong></div>').join('') + '</div>' +
          '<div class="chart-box" style="margin-bottom:20px"><canvas id="r-chart"></canvas></div>' + (r.note ? '<p class="chart-note" style="padding:0 0 12px">' + icon('info') + esc(r.note) + '</p>' : '') +
          '<div class="table-wrap" style="max-height:440px;overflow:auto;border:1px solid var(--line);border-radius:14px"><table class="table table--cards"><thead><tr>' + r.head.map((h, i) => '<th' + (r.num.indexOf(i) > -1 ? ' class="num"' : '') + '>' + esc(h) + '</th>').join('') + '</tr></thead><tbody>' +
          (r.rows.length ? r.rows.map((row) => '<tr>' + row.map((c, i) => '<td data-label="' + esc(r.head[i]) + '"' + (i === 0 ? ' class="cell-main"' : r.num.indexOf(i) > -1 ? ' class="num"' : '') + '>' + (i === 0 ? '<strong style="color:var(--navy-900)">' + esc(c) + '</strong>' : typeof c === 'number' && r.head[i].indexOf('₹') > -1 ? fmtMoney(c) : esc(c)) + '</td>').join('') + '</tr>').join('') : '<tr><td colspan="' + r.head.length + '"><div class="empty">No records in this range.</div></td></tr>') + '</tbody></table></div>' +
          '<p class="chart-note" style="padding:10px 0 0">' + icon('info') + r.rows.length + ' rows. Scheduled and emailed reports need the future backend.</p>';
        if (r.rows.length || rep.type !== 'fees') UI.chart($('#r-chart'), r.chart);
      };
      UI.bindTabs(view, (t) => { rep.type = t; draw(); });
      $('#r-from').addEventListener('change', (e) => { rep.from = e.target.value || ys; if (rep.from > rep.to) { rep.to = rep.from; $('#r-to').value = rep.to; } draw(); });
      $('#r-to').addEventListener('change', (e) => { rep.to = e.target.value || D.todayIso(); if (rep.to < rep.from) { rep.from = rep.to; $('#r-from').value = rep.from; } draw(); });
      $('#r-cls').addEventListener('change', (e) => { rep.cls = e.target.value; draw(); });
      $$('[data-range]', view).forEach((b) => b.addEventListener('click', () => { rep.to = D.todayIso(); rep.from = b.dataset.range === 'year' ? ys : S().iso(S().addDays(new Date(), -(+b.dataset.range - 1))); $('#r-from').value = rep.from; $('#r-to').value = rep.to; draw(); }));
      $('#r-csv').addEventListener('click', () => { const r = rep.last; UI.downloadCsv(rep.type + '-report', [r.head].concat(r.rows)); });
      $('#r-print').addEventListener('click', () => global.print());
      draw();
    }
  };

  /* ========================================================================
     SCHOOL SETTINGS
     ======================================================================== */
  AMS.pages.settings = {
    title: 'School Settings',
    render(view) {
      const st = S().db.settings;
      view.innerHTML = UI.pageHead({ title: 'School Settings', crumbs: ['Administration', 'Settings'], sub: 'School profile, academic preferences and demo data management.', demo: false }) +
        '<div class="grid grid--2"><section class="card"><div class="card__head"><h2>' + icon('building') + 'School profile</h2></div><div class="card__body"><form id="set-form" class="form-grid" novalidate>' +
        [['schoolName', 'School name', true], ['location', 'Location', true], ['address', 'Address', false, true], ['phone', 'Office phone'], ['email', 'Office email'], ['principal', "Principal's name"], ['workingDays', 'Working days'], ['schoolHours', 'School hours']]
          .map(([n, l, req, span]) => '<div class="f' + (span ? ' span-2' : '') + '"><label for="s-' + n + '">' + l + (req ? ' <span class="req">*</span>' : '') + '</label><input id="s-' + n + '" name="' + n + '" value="' + esc(st[n]) + '"' + (req ? ' required' : '') + '><span class="f__err"></span></div>').join('') +
        '<div class="f"><label for="s-year">Current academic year</label><select id="s-year" name="academicYear">' + st.years.map((y) => '<option' + (y === st.academicYear ? ' selected' : '') + '>' + esc(y) + '</option>').join('') + '</select></div>' +
        '<div class="f"><label for="s-alert">Low attendance alert (%)</label><input id="s-alert" name="attendanceAlert" type="number" min="50" max="100" value="' + esc(st.attendanceAlert) + '"><span class="f__hint">Classes below this are highlighted in gold.</span></div>' +
        '<div class="span-2"><button type="submit" class="btn btn--gold">' + icon('check') + 'Save settings</button></div></form></div></section>' +
        '<div><section class="card"><div class="card__head"><h2>' + icon('shield') + 'Demo data &amp; session</h2></div><div class="card__body"><p style="color:var(--muted);font-size:.88rem;margin-bottom:16px">All records in this prototype are fictional sample data stored in this browser (localStorage). Nothing is sent to a server.</p>' +
        '<div style="display:flex;flex-wrap:wrap;gap:10px"><button type="button" class="btn btn--outline" id="exp-json">' + icon('download') + 'Download demo data (JSON)</button><button type="button" class="btn btn--danger" id="reset-demo">' + icon('refresh') + 'Reset demo data</button></div></div></section>' +
        '<section class="card"><div class="card__head"><h2>' + icon('settings') + 'Ready for a real backend</h2><p>Features that are demonstration-only today</p></div><div class="card__body"><ul class="ready">' +
        [['Secure login', 'Replace js/auth-demo.js with server authentication, hashed passwords, roles and session cookies.'], ['Database', 'Replace the AMSStore functions in js/demo-store.js with API calls. Every screen already reads and writes through them.'],
          ['Fee payments', 'Online payments need a payment gateway, server-generated receipts and reconciliation.'], ['Notifications', 'SMS, email and app alerts for parents need a messaging service.'],
          ['Public website content', 'Events and notices now sync only within this browser; a backend will publish them for all visitors.'], ['Admissions enquiries', 'The website enquiry form needs a form or email service to deliver submissions.'], ['Backups & audit log', 'Server-side backups, change history and user permissions.']]
          .map(([t, d]) => '<li>' + icon('info') + '<div><strong>' + esc(t) + '</strong><span>' + esc(d) + '</span></div></li>').join('') + '</ul></div></section></div></div>';
      $('#set-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const f = e.target; let ok = true;
        $$('[required]', f).forEach((el) => { const bad = !el.value.trim(); el.closest('.f').classList.toggle('has-error', bad); $('.f__err', el.closest('.f')).textContent = bad ? 'Required' : ''; if (bad) ok = false; });
        if (!ok) return;
        $$('input, select', f).forEach((el) => { st[el.name] = el.type === 'number' ? Number(el.value) : el.value.trim(); });
        S().save(); AMS.syncYear(); UI.toast('Settings saved', 'School profile updated.');
      });
      $('#exp-json').addEventListener('click', () => {
        const blob = new Blob([JSON.stringify(S().db, null, 2)], { type: 'application/json' });
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'almighty-demo-data-' + D.todayIso() + '.json'; document.body.appendChild(a); a.click(); a.remove();
        UI.toast('Demo data downloaded', a.download);
      });
      $('#reset-demo').addEventListener('click', async () => {
        if (await UI.confirm({ title: 'Reset all demo data?', text: 'Every change made in this browser (students, fees, attendance, notices…) will be replaced with the original sample data.', okLabel: 'Reset data', iconName: 'refresh' })) {
          S().reset(); AMS.syncYear(); AMS.renderNotifs(); UI.toast('Demo data reset', 'Original sample data restored.', 'info'); AMS.refresh();
        }
      });
    }
  };
})(window);
