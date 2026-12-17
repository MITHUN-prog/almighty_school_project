/* ==========================================================================
   Almighty School dashboard – Attendance, Examinations & Results,
   Timetable, Homework. All data is DEMO data from AMSStore.
   ========================================================================== */
(function (global) {
  'use strict';
  const AMS = global.AMS;
  const UI = global.UI;
  const D = AMS.data;
  const S = () => global.AMSStore;
  const { $, $$, esc, icon, fmtDate, fmtNum, pct, who, badge, statusKind, classLabel } = UI;
  const card = AMS.card;
  const sortClasses = (list) => list.slice().sort((a, b) => S().CLASSES.indexOf(a.cls) - S().CLASSES.indexOf(b.cls) || a.section.localeCompare(b.section));
  const classSelect = (id, value, withAll) => '<select id="' + id + '" aria-label="Class and section">' + (withAll ? '<option value="">All classes</option>' : '') + sortClasses(S().list('classes')).map((c) => '<option value="' + c.id + '"' + (c.id === value ? ' selected' : '') + '>' + classLabel(c.cls, c.section) + '</option>').join('') + '</select>';

  /* ========================================================================
     ATTENDANCE
     ======================================================================== */
  const heat = (p) => (p == null ? null : p >= 95 ? '#1F4FBF' : p >= 90 ? '#5B84D6' : p >= 85 ? '#A9C1EC' : '#F6D27A');
  let attState = { date: null, classId: null, month: null };

  AMS.pages.attendance = {
    title: 'Attendance',
    render(view) {
      const today = D.todayIso();
      attState.date = attState.date || today;
      attState.classId = attState.classId || sortClasses(S().list('classes'))[4].id;
      attState.month = attState.month || today.slice(0, 7);
      view.innerHTML = UI.pageHead({ title: 'Attendance', crumbs: ['Academics', 'Attendance'], sub: 'Daily overview, class registers and attendance history.',
        actions: '<label class="toolbar" style="padding:0;border:0"><span class="sr-only">Date</span><input type="date" id="att-date" value="' + attState.date + '" max="' + today + '"></label><button type="button" class="btn btn--outline" id="att-export">' + icon('download') + 'Export day</button>' }) +
        '<div class="grid grid--stats" id="att-stats"></div>' +
        '<div class="grid grid--21">' + card('Class-wise attendance', 'Percentage present (including late) for the selected date', '<div class="chart-box"><canvas id="att-chart"></canvas></div>') +
        '<section class="card"><div class="card__head"><h2>Attendance calendar</h2><div class="cal__nav"><button type="button" id="cal-prev" aria-label="Previous month">' + icon('chev-left') + '</button><strong id="cal-title"></strong><button type="button" id="cal-next" aria-label="Next month">' + icon('chev-right') + '</button></div></div><div class="card__body"><div class="cal" id="att-cal"></div>' +
        '<div class="heat-legend"><span>School-wide daily %:</span><i style="background:#1F4FBF"></i>95+<i style="background:#5B84D6"></i>90–95<i style="background:#A9C1EC"></i>85–90<i style="background:#F6D27A"></i>below 85<i style="background:repeating-linear-gradient(45deg,#fff 0 4px,#EDF2F9 4px 5px)"></i>Holiday</div></div></section></div>' +
        '<section class="card"><div class="card__head"><h2 id="reg-title">Class register</h2><div class="page-head__actions">' + classSelect('att-class', attState.classId) + '<button type="button" class="btn btn--soft btn--sm" id="all-present">' + icon('check') + 'Mark all present</button><button type="button" class="btn btn--gold btn--sm" id="save-att">' + icon('check-circle') + 'Save register</button></div></div><div id="roster"></div></section>' +
        '<section class="card"><div class="card__head"><h2>Attendance records</h2><p>Summary of every class for the selected date</p></div><div class="card__body card__body--flush"><div class="table-wrap"><table class="table table--cards"><thead><tr><th>Class</th><th class="num">Students</th><th class="num">Present</th><th class="num">Late</th><th class="num">Absent</th><th>Attendance</th></tr></thead><tbody id="att-records"></tbody></table></div></div></section>';

      let draft = {};
      const marksFor = (date) => S().db.attendance.marks[date] || {};
      const classKids = (cid) => { const c = S().find('classes', cid); return D.active().filter((s) => s.cls === c.cls && s.section === c.section).sort((a, b) => a.roll - b.roll); };

      function drawStats() {
        const a = D.attendanceFor(attState.date);
        $('#att-stats').innerHTML = a.marked
          ? UI.statCard({ label: 'Attendance', value: a.pct.toFixed(1) + '%', iconName: 'cal-check', feature: true, meta: fmtDate(attState.date) }) + UI.statCard({ label: 'Present', value: fmtNum(a.present - a.late), iconName: 'check-circle', tone: 'ok' }) + UI.statCard({ label: 'Absent', value: fmtNum(a.absent), iconName: 'x-circle', tone: 'danger' }) + UI.statCard({ label: 'Late arrivals', value: fmtNum(a.late), iconName: 'clock', tone: 'warn' })
          : UI.statCard({ label: 'Attendance', value: '—', iconName: 'cal-check', feature: true, meta: 'No registers saved for ' + fmtDate(attState.date) }) + UI.statCard({ label: 'Present', value: '—', iconName: 'check-circle', tone: 'ok' }) + UI.statCard({ label: 'Absent', value: '—', iconName: 'x-circle', tone: 'danger' }) + UI.statCard({ label: 'Late arrivals', value: '—', iconName: 'clock', tone: 'warn' });
      }
      function classRows() {
        const m = marksFor(attState.date);
        return sortClasses(S().list('classes')).map((c) => {
          const kids = D.active().filter((s) => s.cls === c.cls && s.section === c.section);
          const marked = kids.filter((k) => m[k.id]);
          const p = marked.filter((k) => m[k.id] === 'P').length; const l = marked.filter((k) => m[k.id] === 'L').length; const ab = marked.filter((k) => m[k.id] === 'A').length;
          return { c, total: kids.length, marked: marked.length, present: p, late: l, absent: ab, pct: marked.length ? pct(p + l, marked.length) : null };
        });
      }
      function drawChart() {
        const rows = classRows().filter((r) => r.pct != null);
        const box = $('#att-chart').parentElement;
        if (!rows.length) { box.innerHTML = '<div class="empty">' + icon('cal-check') + '<strong>No registers saved for this date</strong>Select a class below and save its register.</div>'; return; }
        if (!$('#att-chart')) box.innerHTML = '<canvas id="att-chart"></canvas>';
        UI.chart($('#att-chart'), { type: 'bar', data: { labels: rows.map((r) => r.c.cls + '-' + r.c.section), datasets: [{ label: 'Attendance %', data: rows.map((r) => +r.pct.toFixed(1)), backgroundColor: rows.map((r) => (r.pct < (S().db.settings.attendanceAlert || 85) ? UI.C.gold : UI.C.royal)), maxBarThickness: 22 }] },
          options: { plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => ' ' + c.raw + '% present (' + rows[c.dataIndex].present + ' P, ' + rows[c.dataIndex].late + ' L, ' + rows[c.dataIndex].absent + ' A)' } } }, scales: { x: UI.noGrid({ ticks: { autoSkip: false, maxRotation: 60, font: { size: 10 } } }), y: UI.axis({ min: 0, max: 100, ticks: { callback: (v) => v + '%' } }) } } });
      }
      function drawCalendar() {
        const [y, mo] = attState.month.split('-').map(Number);
        $('#cal-title').textContent = UI.MONTHS_FULL[mo - 1] + ' ' + y;
        const daily = {}; S().db.attendance.daily.forEach((d) => { daily[d.date] = d.pct; });
        const first = new Date(y, mo - 1, 1); const startDow = (first.getDay() + 6) % 7; const days = new Date(y, mo, 0).getDate();
        let html = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => '<div class="cal__dow">' + d + '</div>').join('');
        for (let i = 0; i < startDow; i++) html += '<div></div>';
        for (let d = 1; d <= days; d++) {
          const iso = y + '-' + String(mo).padStart(2, '0') + '-' + String(d).padStart(2, '0');
          const dow = new Date(y, mo - 1, d).getDay();
          const p = daily[iso];
          const future = iso > D.todayIso();
          const col = heat(p);
          const style = col ? ' style="background:' + col + ';color:' + (p >= 90 ? '#fff' : '#0E1E3A') + '"' : '';
          const cls = 'cal__day' + (dow === 0 ? ' is-off' : '') + (iso === D.todayIso() ? ' is-today' : '') + (future ? ' is-out' : '') + (iso === attState.date ? ' is-selected' : '');
          html += '<button type="button" class="' + cls + '" data-date="' + iso + '"' + style + (future ? ' disabled' : '') + ' aria-label="' + fmtDate(iso) + (p != null ? ', ' + p.toFixed(1) + '% attendance' : dow === 0 ? ', holiday' : '') + '">' + d + (p != null ? '<small>' + p.toFixed(0) + '%</small>' : '') + '</button>';
        }
        $('#att-cal').innerHTML = html;
      }
      function drawRoster() {
        const c = S().find('classes', attState.classId);
        const kids = classKids(attState.classId);
        const saved = marksFor(attState.date);
        draft = {}; kids.forEach((k) => { draft[k.id] = saved[k.id] || 'P'; });
        const isSaved = kids.some((k) => saved[k.id]);
        $('#reg-title').innerHTML = 'Class register · ' + classLabel(c.cls, c.section) + ' ' + (isSaved ? badge('Saved', 'ok') : badge('Not yet saved', 'warn'));
        $('#roster').innerHTML = kids.length ? '<div class="roster">' + kids.map((k) => '<div class="roster__item is-' + draft[k.id] + '" data-sid="' + k.id + '"><div class="who">' + UI.avatar(k.name, k.gender) + '<div><strong>' + esc(k.name) + '</strong><small>Roll ' + k.roll + '</small></div></div><div class="pal" role="group" aria-label="Attendance for ' + esc(k.name) + '">' +
          ['P', 'L', 'A'].map((v) => '<button type="button" data-v="' + v + '" aria-pressed="' + (draft[k.id] === v) + '" title="' + { P: 'Present', L: 'Late', A: 'Absent' }[v] + '"' + (draft[k.id] === v ? ' class="on-' + v + '"' : '') + '>' + v + '</button>').join('') + '</div></div>').join('') + '</div>'
          : '<div class="empty">' + icon('users') + '<strong>No active students in this class</strong></div>';
      }
      function drawRecords() {
        $('#att-records').innerHTML = classRows().map((r) => '<tr><td class="cell-main"><strong style="color:var(--navy-900)">' + classLabel(r.c.cls, r.c.section) + '</strong></td><td data-label="Students" class="num">' + r.total + '</td><td data-label="Present" class="num">' + (r.marked ? r.present : '—') + '</td><td data-label="Late" class="num">' + (r.marked ? r.late : '—') + '</td><td data-label="Absent" class="num">' + (r.marked ? r.absent : '—') + '</td>' +
          '<td data-label="Attendance" style="min-width:150px">' + (r.pct != null ? '<div style="display:flex;align-items:center;gap:10px"><div class="progress' + (r.pct < 85 ? ' progress--warn' : '') + '" style="flex:1"><span style="width:' + r.pct + '%"></span></div><strong style="color:var(--navy-900);font-size:.8rem">' + r.pct.toFixed(0) + '%</strong></div>' : badge('Not marked', 'muted')) + '</td></tr>').join('');
      }
      function all() { drawStats(); drawChart(); drawCalendar(); drawRoster(); drawRecords(); }
      all();

      $('#att-date').addEventListener('change', (e) => { if (!e.target.value) return; attState.date = e.target.value; attState.month = attState.date.slice(0, 7); all(); });
      $('#att-class').addEventListener('change', (e) => { attState.classId = e.target.value; drawRoster(); });
      $('#cal-prev').addEventListener('click', () => { const [y, m] = attState.month.split('-').map(Number); const d = new Date(y, m - 2, 1); attState.month = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); drawCalendar(); });
      $('#cal-next').addEventListener('click', () => { const [y, m] = attState.month.split('-').map(Number); const d = new Date(y, m, 1); attState.month = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); drawCalendar(); });
      $('#att-cal').addEventListener('click', (e) => { const b = e.target.closest('[data-date]'); if (!b || b.disabled) return; attState.date = b.dataset.date; $('#att-date').value = attState.date; drawStats(); drawChart(); drawRoster(); drawRecords(); drawCalendar(); });
      $('#roster').addEventListener('click', (e) => {
        const b = e.target.closest('[data-v]'); if (!b) return;
        const item = b.closest('[data-sid]'); draft[item.dataset.sid] = b.dataset.v;
        item.className = 'roster__item is-' + b.dataset.v;
        $$('[data-v]', item).forEach((x) => { x.className = x === b ? 'on-' + x.dataset.v : ''; x.setAttribute('aria-pressed', String(x === b)); });
      });
      $('#all-present').addEventListener('click', () => { Object.keys(draft).forEach((k) => { draft[k] = 'P'; }); $$('.roster__item').forEach((it) => { it.className = 'roster__item is-P'; $$('[data-v]', it).forEach((x) => { x.className = x.dataset.v === 'P' ? 'on-P' : ''; x.setAttribute('aria-pressed', String(x.dataset.v === 'P')); }); }); UI.toast('All marked present', 'Remember to save the register.', 'info'); });
      $('#save-att').addEventListener('click', () => {
        if (!Object.keys(draft).length) return;
        const db = S().db;
        db.attendance.marks[attState.date] = Object.assign(db.attendance.marks[attState.date] || {}, draft);
        const a = D.attendanceFor(attState.date);
        const day = db.attendance.daily.find((d) => d.date === attState.date);
        if (day) day.pct = a.pct; else if (UI.toDate(attState.date).getDay() !== 0) { db.attendance.daily.push({ date: attState.date, pct: a.pct }); db.attendance.daily.sort((x, y) => x.date.localeCompare(y.date)); }
        S().save();
        const c = S().find('classes', attState.classId);
        const ab = Object.values(draft).filter((v) => v === 'A').length;
        UI.toast('Register saved', classLabel(c.cls, c.section) + ' · ' + (Object.keys(draft).length - ab) + ' present, ' + ab + ' absent');
        drawStats(); drawChart(); drawCalendar(); drawRoster(); drawRecords();
      });
      $('#att-export').addEventListener('click', () => {
        const m = marksFor(attState.date);
        const rows = [['Date', 'Admission No.', 'Student', 'Class', 'Section', 'Status']];
        sortClasses(S().list('classes')).forEach((c) => classKids(c.id).forEach((k) => { if (m[k.id]) rows.push([attState.date, k.admNo, k.name, c.cls, c.section, { P: 'Present', A: 'Absent', L: 'Late' }[m[k.id]]]); }));
        if (rows.length === 1) { UI.toast('Nothing to export', 'No registers saved for ' + fmtDate(attState.date), 'warn'); return; }
        UI.downloadCsv('attendance-' + attState.date, rows);
      });
    }
  };

  /* ========================================================================
     EXAMINATIONS & RESULTS
     ======================================================================== */
  let examTab = 'schedule';
  let resultClass = null;
  function examForm(ex) {
    UI.formModal({ title: ex ? 'Edit exam' : 'Schedule exam', iconName: 'exam', submitLabel: ex ? 'Save' : 'Add to schedule',
      fields: [{ name: 'name', label: 'Examination', required: true, placeholder: 'e.g. Half-Yearly Examination' }, { name: 'subject', label: 'Subject', type: 'select', options: S().SUBJECTS, required: true },
        { name: 'classes', label: 'Classes', required: true, placeholder: 'e.g. I – XII' }, { name: 'date', label: 'Date', type: 'date', required: true }, { name: 'time', label: 'Time', required: true, placeholder: '10:00 – 12:30' },
        { name: 'maxMarks', label: 'Maximum marks', type: 'number', min: 1, max: 200, required: true }, { name: 'status', label: 'Status', type: 'select', options: ['Scheduled', 'Completed', 'Postponed'] }],
      values: ex || { time: '10:00 – 12:30', maxMarks: 100, status: 'Scheduled', classes: 'I – XII' },
      onSubmit(v) { if (ex) { S().update('exams', ex.id, v); UI.toast('Exam updated', v.name + ' · ' + v.subject); } else { S().create('exams', Object.assign({ id: 'E' + Date.now().toString(36) }, v)); UI.toast('Exam scheduled', v.name + ' · ' + v.subject + ' on ' + fmtDate(v.date)); } AMS.refresh(); } });
  }
  AMS.pages.exams = {
    title: 'Examinations & Results',
    render(view) {
      const graded = D.active().filter((s) => S().db.marks[s.id]);
      const pcts = graded.map((s) => D.studentPct(s.id));
      const passRate = pct(pcts.filter((p) => p >= 35).length, pcts.length);
      const upcoming = S().list('exams').filter((e) => e.status === 'Scheduled' && e.date >= D.todayIso()).sort((a, b) => a.date.localeCompare(b.date));
      view.innerHTML = UI.pageHead({ title: 'Examinations & Results', crumbs: ['Academics', 'Examinations'], sub: 'Exam schedule, marks entry and performance analytics.', actions: '<button type="button" class="btn btn--gold" id="add-exam">' + icon('plus') + 'Schedule exam</button>' }) +
        '<div class="grid grid--stats">' + UI.statCard({ label: 'Upcoming papers', value: upcoming.length, iconName: 'calendar', feature: true, meta: upcoming[0] ? 'Next: ' + fmtDate(upcoming[0].date) : 'None scheduled' }) +
        UI.statCard({ label: 'Students assessed', value: fmtNum(graded.length), iconName: 'users', meta: 'Quarterly examination' }) +
        UI.statCard({ label: 'Average score', value: (pcts.reduce((a, b) => a + b, 0) / (pcts.length || 1)).toFixed(1) + '%', iconName: 'chart', tone: 'gold' }) +
        UI.statCard({ label: 'Pass rate', value: passRate.toFixed(1) + '%', iconName: 'award', tone: 'ok', meta: 'Pass mark 35%' }) + '</div>' +
        UI.tabs([{ id: 'schedule', label: 'Examination schedule', icon: 'calendar' }, { id: 'results', label: 'Student marks', icon: 'clipboard' }, { id: 'analytics', label: 'Performance analytics', icon: 'chart' }], examTab) + '<div id="ex-body"></div>';
      $('#add-exam').addEventListener('click', () => examForm());
      const body = $('#ex-body');
      const show = (t) => { examTab = t; UI.destroyCharts(); (t === 'schedule' ? schedule : t === 'results' ? results : analytics)(body); };
      UI.bindTabs(view, show); show(examTab);
    }
  };
  function schedule(body) {
    body.innerHTML = '<section class="card"><div id="ex-table"></div></section>';
    new UI.DataTable($('#ex-table'), {
      rows: () => S().list('exams'), exportName: 'exam-schedule', search: ['name', 'subject'], sort: 3, dir: 1,
      filters: [{ key: 'name', label: 'All exams', options: () => Array.from(new Set(S().list('exams').map((e) => e.name))) }, { key: 'status', label: 'Any status', options: ['Scheduled', 'Completed', 'Postponed'] }],
      columns: [{ label: 'Examination', key: 'name', render: (e) => '<strong style="color:var(--navy-900)">' + esc(e.name) + '</strong><br><span class="muted">' + esc(e.classes) + '</span>' }, { label: 'Subject', key: 'subject', render: (e) => badge(e.subject, 'plain') },
        { label: 'Classes', key: 'classes' }, { label: 'Date', key: 'date', render: (e) => fmtDate(e.date) }, { label: 'Time', key: 'time' }, { label: 'Max marks', key: 'maxMarks', num: true }, { label: 'Status', key: 'status', render: (e) => badge(e.status, statusKind(e.status) || (e.status === 'Postponed' ? 'warn' : '')) }],
      actions: () => '<button type="button" data-act="edit" aria-label="Edit">' + icon('edit') + '</button><button type="button" class="danger" data-act="delete" aria-label="Delete">' + icon('trash') + '</button>',
      onAction: async (a, e) => { if (a === 'edit') return examForm(e); if (await UI.confirm({ title: 'Remove exam?', text: 'Remove ' + e.name + ' – ' + e.subject + ' (' + fmtDate(e.date) + ') from the schedule?' })) { S().remove('exams', e.id); UI.toast('Exam removed', e.subject, 'info'); AMS.refresh(); } }
    });
  }
  function results(body) {
    const opts = sortClasses(S().list('classes')).filter((c) => S().CLASSES.indexOf(c.cls) >= 2);
    resultClass = resultClass && opts.find((c) => c.id === resultClass) ? resultClass : (opts[8] || opts[0]).id;
    body.innerHTML = '<section class="card"><div class="toolbar"><select id="res-class" aria-label="Class">' + opts.map((c) => '<option value="' + c.id + '"' + (c.id === resultClass ? ' selected' : '') + '>' + classLabel(c.cls, c.section) + '</option>').join('') + '</select><span class="badge badge--plain">Quarterly Examination · max 100 per subject</span><span class="toolbar__spacer"></span><span class="toolbar__count">Click a row to enter or edit marks</span><button type="button" class="btn btn--outline btn--sm" id="res-csv">' + icon('download') + 'CSV</button></div><div class="table-wrap"><table class="table table--cards" id="res-table"></table></div></section>';
    const subs = S().CORE_SUBJECTS;
    const draw = () => {
      const c = S().find('classes', resultClass);
      const kids = D.active().filter((s) => s.cls === c.cls && s.section === c.section);
      const rows = kids.map((k) => { const m = S().db.marks[k.id] || {}; const vals = subs.map((s) => m[s]); const has = vals.every((v) => v != null); const tot = has ? vals.reduce((a, b) => a + b, 0) : null; return { k, m, tot, p: has ? tot / subs.length : null }; })
        .sort((a, b) => (b.tot || -1) - (a.tot || -1));
      rows.forEach((r, i) => { r.rank = r.tot != null ? i + 1 : '—'; });
      $('#res-table').innerHTML = '<thead><tr><th>Rank</th><th>Student</th>' + subs.map((s) => '<th class="num">' + esc(s.replace('Social Science', 'Soc. Sci.')) + '</th>').join('') + '<th class="num">Total</th><th class="num">%</th><th>Grade</th></tr></thead><tbody>' +
        rows.map((r) => '<tr class="is-clickable" data-id="' + r.k.id + '"><td data-label="Rank"><strong style="color:var(--navy-900)">' + r.rank + '</strong></td><td class="cell-main">' + who(r.k.name, r.k.admNo, r.k.gender) + '</td>' + subs.map((s) => '<td class="num" data-label="' + esc(s) + '"' + (r.m[s] != null && r.m[s] < 35 ? ' style="color:var(--danger);font-weight:700"' : '') + '>' + (r.m[s] != null ? r.m[s] : '—') + '</td>').join('') +
          '<td class="num" data-label="Total"><strong>' + (r.tot != null ? r.tot : '—') + '</strong></td><td class="num" data-label="%">' + (r.p != null ? r.p.toFixed(1) : '—') + '</td><td data-label="Grade">' + (r.p != null ? badge(D.grade(r.p), r.p >= 35 ? (r.p >= 81 ? 'ok' : '') : 'danger') : badge('Pending', 'muted')) + '</td></tr>').join('') + '</tbody>';
      return rows;
    };
    let rows = draw();
    $('#res-class').addEventListener('change', (e) => { resultClass = e.target.value; rows = draw(); });
    $('#res-table').addEventListener('click', (e) => {
      const tr = e.target.closest('tr[data-id]'); if (!tr) return;
      const k = S().find('students', tr.dataset.id); const m = S().db.marks[k.id] || {};
      UI.formModal({ title: 'Marks · ' + k.name, iconName: 'clipboard', submitLabel: 'Save marks', intro: 'Quarterly Examination. Enter marks out of 100.',
        fields: subs.map((s) => ({ name: s, label: s, type: 'number', min: 0, max: 100, required: true })), values: m,
        onSubmit(v) { S().db.marks[k.id] = v; S().save(); UI.toast('Marks saved', k.name + ' · ' + (Object.values(v).reduce((a, b) => a + b, 0) / subs.length).toFixed(1) + '%'); rows = draw(); } });
    });
    $('#res-csv').addEventListener('click', () => { const c = S().find('classes', resultClass); UI.downloadCsv('results-' + c.cls + '-' + c.section, [['Rank', 'Admission No.', 'Student'].concat(subs, ['Total', 'Percentage', 'Grade'])].concat(rows.map((r) => [r.rank, r.k.admNo, r.k.name].concat(subs.map((s) => (r.m[s] != null ? r.m[s] : '')), [r.tot, r.p != null ? r.p.toFixed(1) : '', r.p != null ? D.grade(r.p) : ''])))); });
  }
  function analytics(body) {
    const graded = D.active().filter((s) => S().db.marks[s.id]);
    const C = UI.C;
    body.innerHTML = '<div class="grid grid--2">' + card('Subject-wise performance', 'Average marks across all assessed students', '<div class="chart-box"><canvas id="an-sub"></canvas></div>') + card('Grade distribution', 'Number of students by overall grade', '<div class="chart-box"><canvas id="an-grade"></canvas></div>') + '</div>' +
      '<div class="grid grid--21">' + card('Class-wise results', 'Average score and pass rate by class', '<div class="chart-box"><canvas id="an-class"></canvas></div>') + card('Top performers', 'Highest overall percentage', '<div id="an-top"></div>') + '</div>';
    const avg = D.subjectAverages(graded);
    const passBy = S().CORE_SUBJECTS.map((s) => pct(graded.filter((g) => S().db.marks[g.id][s] >= 35).length, graded.length));
    UI.chart($('#an-sub'), { type: 'bar', data: { labels: Object.keys(avg), datasets: [{ label: 'Average %', data: Object.values(avg).map((v) => +v.toFixed(1)), backgroundColor: C.royal, maxBarThickness: 36 }, { label: 'Pass rate %', data: passBy.map((v) => +v.toFixed(1)), backgroundColor: C.gold, maxBarThickness: 36 }] },
      options: { scales: { x: UI.noGrid(), y: UI.axis({ min: 0, max: 100, ticks: { callback: (v) => v + '%' } }) } } });
    const grades = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'D', 'E'];
    UI.chart($('#an-grade'), { type: 'bar', data: { labels: grades, datasets: [{ label: 'Students', data: grades.map((g) => graded.filter((s) => D.grade(D.studentPct(s.id)) === g).length), backgroundColor: grades.map((g) => (g === 'E' ? C.danger : C.bright)), maxBarThickness: 40 }] },
      options: { plugins: { legend: { display: false } }, scales: { x: UI.noGrid(), y: UI.axis({ beginAtZero: true, ticks: { precision: 0 } }) } } });
    const cls = S().CLASSES.slice(2);
    const by = cls.map((c) => { const g = graded.filter((s) => s.cls === c); const ps = g.map((s) => D.studentPct(s.id)); return { avg: ps.reduce((a, b) => a + b, 0) / (ps.length || 1), pass: pct(ps.filter((p) => p >= 35).length, ps.length) }; });
    UI.chart($('#an-class'), { type: 'line', data: { labels: cls.map((c) => 'Class ' + c), datasets: [{ label: 'Average %', data: by.map((b) => +b.avg.toFixed(1)), borderColor: C.royal, backgroundColor: C.royal, pointRadius: 4, pointBackgroundColor: '#fff', pointBorderWidth: 2 }, { label: 'Pass rate %', data: by.map((b) => +b.pass.toFixed(1)), borderColor: C.gold, backgroundColor: C.gold, pointRadius: 4, pointBackgroundColor: '#fff', pointBorderWidth: 2, borderDash: [6, 4] }] },
      options: { scales: { x: UI.noGrid(), y: UI.axis({ min: 0, max: 100, ticks: { callback: (v) => v + '%' } }) } } });
    const top = graded.map((s) => ({ s, p: D.studentPct(s.id) })).sort((a, b) => b.p - a.p).slice(0, 7);
    $('#an-top').innerHTML = top.map((t, i) => '<div class="list-row"><span class="avatar' + (i < 3 ? '' : ' avatar--round') + '" style="' + (i < 3 ? 'background:var(--grad-gold);color:var(--navy-900)' : '') + '">' + (i + 1) + '</span><div class="list-row__main"><strong>' + esc(t.s.name) + '</strong><small>' + classLabel(t.s.cls, t.s.section) + '</small></div><strong style="color:var(--navy-900)">' + t.p.toFixed(1) + '%</strong></div>').join('');
  }

  /* ========================================================================
     TIMETABLE
     ======================================================================== */
  let ttState = { mode: 'class', classId: null, teacherId: null };
  const subjIdx = (s) => Math.max(0, S().SUBJECTS.indexOf(s)) % 8;
  AMS.pages.timetable = {
    title: 'Timetable',
    render(view, param) {
      if (param) { const [mode, id] = param.split('/'); if (mode === 'teacher' && id) { ttState.mode = 'teacher'; ttState.teacherId = id; } if (mode === 'class' && id) { ttState.mode = 'class'; ttState.classId = id; } }
      ttState.classId = ttState.classId && S().find('classes', ttState.classId) ? ttState.classId : sortClasses(S().list('classes'))[8].id;
      ttState.teacherId = ttState.teacherId && S().find('teachers', ttState.teacherId) ? ttState.teacherId : S().list('teachers')[0].id;
      view.innerHTML = UI.pageHead({ title: 'Timetable', crumbs: ['Academics', 'Timetable'], sub: 'Weekly period-wise schedule with subject and teacher allocation.', actions: '<button type="button" class="btn btn--outline" id="tt-print">' + icon('printer') + 'Print</button><button type="button" class="btn btn--outline" id="tt-csv">' + icon('download') + 'CSV</button>' }) +
        '<section class="card"><div class="toolbar"><div class="pill-toggle" role="group" aria-label="View by"><button type="button" data-mode="class">By class</button><button type="button" data-mode="teacher">By teacher</button></div><span id="tt-select"></span><span class="toolbar__spacer"></span><span class="toolbar__count" id="tt-info"></span></div><div class="card__body" style="overflow-x:auto"><div id="tt-grid"></div></div><p class="chart-note">' + icon('info') + '<span id="tt-hint"></span></p></section>';
      const draw = () => {
        $$('[data-mode]', view).forEach((b) => b.classList.toggle('is-active', b.dataset.mode === ttState.mode));
        const P = S().PERIODS; const days = S().DAYS;
        let html = '<table class="tt"><thead><tr><th></th>' + P.map((p, i) => '<th>Period ' + p.n + '<small>' + p.t + '</small></th>' + (i === 1 ? '<th aria-hidden="true"></th>' : i === 3 ? '<th aria-hidden="true"></th>' : '')).join('') + '</tr></thead><tbody>';
        if (ttState.mode === 'class') {
          $('#tt-select').innerHTML = classSelect('tt-class', ttState.classId);
          $('#tt-class').addEventListener('change', (e) => { ttState.classId = e.target.value; draw(); });
          const grid = S().db.timetable[ttState.classId] || {};
          days.forEach((d, di) => {
            html += '<tr><td class="tt__day">' + d.slice(0, 3) + '</td>';
            P.forEach((p, pi) => {
              const cell = grid[d] && grid[d][pi];
              const sat = d === 'Saturday' && pi > 3;
              html += '<td>' + (sat ? '<div class="tt__cell tt__cell--empty" style="cursor:default">Half day</div>' : cell ? '<button type="button" class="tt__cell subj-' + subjIdx(cell.subject) + '" data-d="' + d + '" data-p="' + pi + '"><strong>' + esc(cell.subject) + '</strong><small>' + esc(D.teacherName(cell.teacher)) + '</small></button>' : '<button type="button" class="tt__cell tt__cell--empty" data-d="' + d + '" data-p="' + pi + '">+ Assign</button>') + '</td>';
              if (pi === 1 || pi === 3) html += di === 0 ? '<td rowspan="6"><div class="tt__break" style="height:100%;min-height:420px">' + (pi === 1 ? 'Short break' : 'Lunch') + '</div></td>' : '';
            });
            html += '</tr>';
          });
          const c = S().find('classes', ttState.classId);
          $('#tt-info').textContent = classLabel(c.cls, c.section) + ' · Class teacher: ' + D.teacherName(c.classTeacher);
          $('#tt-hint').textContent = 'Click any period to change the subject or teacher. Teacher clashes across classes are blocked automatically.';
        } else {
          $('#tt-select').innerHTML = '<select id="tt-teacher" aria-label="Teacher">' + S().list('teachers').map((t) => '<option value="' + t.id + '"' + (t.id === ttState.teacherId ? ' selected' : '') + '>' + esc(t.name + ' · ' + t.subject) + '</option>').join('') + '</select>';
          $('#tt-teacher').addEventListener('change', (e) => { ttState.teacherId = e.target.value; draw(); });
          let load = 0;
          days.forEach((d, di) => {
            html += '<tr><td class="tt__day">' + d.slice(0, 3) + '</td>';
            P.forEach((p, pi) => {
              let found = null;
              Object.keys(S().db.timetable).forEach((cid) => { const c = S().db.timetable[cid][d] && S().db.timetable[cid][d][pi]; if (c && c.teacher === ttState.teacherId) found = { cid, c }; });
              if (found) load++;
              const cl = found && S().find('classes', found.cid);
              html += '<td>' + (found ? '<a class="tt__cell subj-' + subjIdx(found.c.subject) + '" href="#timetable/class/' + found.cid + '"><strong>' + esc(cl ? classLabel(cl.cls, cl.section) : found.cid) + '</strong><small>' + esc(found.c.subject) + '</small></a>' : '<div class="tt__cell tt__cell--empty" style="cursor:default">Free</div>') + '</td>';
              if (pi === 1 || pi === 3) html += di === 0 ? '<td rowspan="6"><div class="tt__break" style="height:100%;min-height:420px">' + (pi === 1 ? 'Short break' : 'Lunch') + '</div></td>' : '';
            });
            html += '</tr>';
          });
          $('#tt-info').textContent = load + ' periods per week';
          $('#tt-hint').textContent = 'Teacher allocation view (read-only). Click a period to open that class timetable.';
        }
        $('#tt-grid').innerHTML = html + '</tbody></table>';
      };
      draw();
      $$('[data-mode]', view).forEach((b) => b.addEventListener('click', () => { ttState.mode = b.dataset.mode; draw(); }));
      $('#tt-grid').addEventListener('click', (e) => {
        const b = e.target.closest('button[data-d]'); if (!b) return;
        const d = b.dataset.d; const pi = +b.dataset.p;
        const grid = S().db.timetable[ttState.classId];
        const cur = grid[d][pi] || {};
        const m = UI.formModal({ title: d + ' · Period ' + (pi + 1), iconName: 'table', submitLabel: 'Save period', intro: S().PERIODS[pi].t,
          fields: [{ name: 'subject', label: 'Subject', type: 'select', options: [''].concat(S().SUBJECTS), hint: 'Leave empty to make this a free period' },
            { name: 'teacher', label: 'Teacher', type: 'select', options: () => [{ value: '', label: '—' }].concat(S().list('teachers').map((t) => ({ value: t.id, label: t.name + ' (' + t.subject + ')' }))) }],
          values: cur,
          onSubmit(v) {
            if (!v.subject) { grid[d][pi] = null; S().save(); UI.toast('Period cleared', d + ', period ' + (pi + 1), 'info'); draw(); return; }
            if (!v.teacher) { UI.toast('Choose a teacher', 'A subject period needs a teacher.', 'error'); return false; }
            const clash = Object.keys(S().db.timetable).find((cid) => cid !== ttState.classId && S().db.timetable[cid][d] && S().db.timetable[cid][d][pi] && S().db.timetable[cid][d][pi].teacher === v.teacher);
            if (clash) { const c = S().find('classes', clash); UI.toast('Teacher clash', D.teacherName(v.teacher) + ' already teaches ' + (c ? classLabel(c.cls, c.section) : clash) + ' in this period.', 'error', 5000); return false; }
            grid[d][pi] = { subject: v.subject, teacher: v.teacher }; S().save(); UI.toast('Timetable updated', d + ', period ' + (pi + 1) + ': ' + v.subject); draw();
          } });
        // Suggest matching teachers when the subject changes
        const subSel = $('[name=subject]', m.el); const tSel = $('[name=teacher]', m.el);
        subSel.addEventListener('change', () => { const match = S().list('teachers').find((t) => t.subject === subSel.value); if (match && !tSel.value) tSel.value = match.id; });
      });
      $('#tt-print').addEventListener('click', () => global.print());
      $('#tt-csv').addEventListener('click', () => {
        const rows = [['Day'].concat(S().PERIODS.map((p) => 'P' + p.n + ' ' + p.t))];
        S().DAYS.forEach((d) => {
          if (ttState.mode === 'class') rows.push([d].concat(S().PERIODS.map((p, pi) => { const c = S().db.timetable[ttState.classId][d][pi]; return c ? c.subject + ' (' + D.teacherName(c.teacher) + ')' : ''; })));
          else rows.push([d].concat(S().PERIODS.map((p, pi) => { let o = ''; Object.keys(S().db.timetable).forEach((cid) => { const c = S().db.timetable[cid][d][pi]; if (c && c.teacher === ttState.teacherId) o = cid.slice(1) + ' ' + c.subject; }); return o; })));
        });
        UI.downloadCsv('timetable-' + (ttState.mode === 'class' ? ttState.classId : ttState.teacherId), rows);
      });
    }
  };

  /* ========================================================================
     HOMEWORK & ASSIGNMENTS
     ======================================================================== */
  function hwStatus(h) { return h.status === 'Reviewed' ? 'Reviewed' : h.dueOn < D.todayIso() ? 'Overdue' : 'Open'; }
  function hwForm(h) {
    UI.formModal({ title: h ? 'Edit assignment' : 'New assignment', iconName: 'pen', submitLabel: h ? 'Save' : 'Assign', size: 'lg',
      fields: [{ name: 'title', label: 'Title', required: true, span: true }, { name: 'cls', label: 'Class', type: 'select', options: D.classOpts, required: true }, { name: 'section', label: 'Section', type: 'select', options: D.sectionOpts, required: true },
        { name: 'subject', label: 'Subject', type: 'select', options: S().SUBJECTS, required: true }, { name: 'teacher', label: 'Teacher', type: 'select', options: () => S().list('teachers').map((t) => ({ value: t.id, label: t.name })), required: true },
        { name: 'assignedOn', label: 'Assigned on', type: 'date', required: true }, { name: 'dueOn', label: 'Due date', type: 'date', required: true, validate: (v, f) => (v < f.elements.assignedOn.value ? 'Due date is before the assigned date' : '') },
        { name: 'details', label: 'Instructions', type: 'textarea', span: true }, { name: 'status', label: 'Status', type: 'select', options: ['Open', 'Reviewed'] }],
      values: h || { assignedOn: D.todayIso(), dueOn: S().iso(S().addDays(new Date(), 2)), status: 'Open', section: 'A' },
      onSubmit(v) { if (h) { S().update('homework', h.id, v); UI.toast('Assignment updated', v.title); } else { S().create('homework', Object.assign({ id: 'H' + Date.now().toString(36) }, v)); UI.toast('Homework assigned', v.title + ' · ' + classLabel(v.cls, v.section)); } AMS.refresh(); } });
  }
  AMS.pages.homework = {
    title: 'Homework & Assignments',
    render(view) {
      const hw = S().list('homework');
      const t = D.todayIso();
      view.innerHTML = UI.pageHead({ title: 'Homework & Assignments', crumbs: ['Academics', 'Homework'], sub: 'Assign, track and review homework across classes.', actions: '<button type="button" class="btn btn--gold" id="add-hw">' + icon('plus') + 'New assignment</button>' }) +
        '<div class="grid grid--stats">' + UI.statCard({ label: 'Total assignments', value: hw.length, iconName: 'pen', feature: true }) + UI.statCard({ label: 'Due today', value: hw.filter((h) => h.dueOn === t && h.status !== 'Reviewed').length, iconName: 'clock', tone: 'gold' }) +
        UI.statCard({ label: 'Overdue', value: hw.filter((h) => hwStatus(h) === 'Overdue').length, iconName: 'info', tone: 'danger' }) + UI.statCard({ label: 'Reviewed', value: hw.filter((h) => h.status === 'Reviewed').length, iconName: 'check-circle', tone: 'ok' }) + '</div>' +
        '<section class="card"><div id="hw-table"></div></section><p class="chart-note" style="padding:12px 4px">' + icon('info') + 'Student submissions and parent notifications need the future backend and a parent/student app.</p>';
      $('#add-hw').addEventListener('click', () => hwForm());
      new UI.DataTable($('#hw-table'), {
        rows: () => S().list('homework'), exportName: 'homework', search: ['title', 'subject', (h) => D.teacherName(h.teacher)], sort: 4, dir: 1,
        filters: [{ key: 'cls', label: 'All classes', options: D.classOpts }, { key: 'subject', label: 'All subjects', options: S().SUBJECTS }, { key: 'status', label: 'Any status', options: ['Open', 'Overdue', 'Reviewed'], test: (h, v) => hwStatus(h) === v }],
        columns: [{ label: 'Assignment', key: 'title', render: (h) => '<strong style="color:var(--navy-900)">' + esc(h.title) + '</strong><br><span class="muted">' + esc(h.details || '') + '</span>' }, { label: 'Class', key: 'cls', render: (h) => classLabel(h.cls, h.section), csvVal: (h) => h.cls + '-' + h.section },
          { label: 'Subject', key: 'subject', render: (h) => badge(h.subject, 'plain') }, { label: 'Teacher', key: 'teacher', render: (h) => esc(D.teacherName(h.teacher)), csvVal: (h) => D.teacherName(h.teacher) },
          { label: 'Due', key: 'dueOn', render: (h) => fmtDate(h.dueOn) + '<br><span class="muted">Set ' + fmtDate(h.assignedOn) + '</span>' }, { label: 'Status', key: 'status', sortVal: hwStatus, render: (h) => badge(hwStatus(h), statusKind(hwStatus(h))), csvVal: hwStatus }],
        actions: (h) => (h.status !== 'Reviewed' ? '<button type="button" data-act="review" aria-label="Mark reviewed" title="Mark reviewed">' + icon('check-circle') + '</button>' : '') + '<button type="button" data-act="edit" aria-label="Edit">' + icon('edit') + '</button><button type="button" class="danger" data-act="delete" aria-label="Delete">' + icon('trash') + '</button>',
        onAction: async (a, h) => {
          if (a === 'review') { S().update('homework', h.id, { status: 'Reviewed' }); UI.toast('Marked as reviewed', h.title); return AMS.refresh(); }
          if (a === 'edit') return hwForm(h);
          if (await UI.confirm({ title: 'Delete assignment?', text: 'Delete "' + h.title + '" for ' + classLabel(h.cls, h.section) + '?' })) { S().remove('homework', h.id); UI.toast('Assignment deleted', h.title, 'info'); AMS.refresh(); }
        }
      });
    }
  };
})(window);
