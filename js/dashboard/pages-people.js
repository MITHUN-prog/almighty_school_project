/* ==========================================================================
   Almighty School dashboard – Overview, Students, Teachers, Classes,
   Parents and Staff pages. All data is DEMO data from AMSStore.
   ========================================================================== */
(function (global) {
  'use strict';
  const AMS = global.AMS = global.AMS || { pages: {} };
  const UI = global.UI;
  const S = () => global.AMSStore;
  const { $, $$, esc, icon, fmtDate, fmtMoney, fmtCompact, fmtNum, pct, who, badge, statusKind, classLabel } = UI;

  /* ---------------- shared data helpers ---------------- */
  const D = AMS.data = {
    students: () => S().list('students'),
    active: () => S().list('students').filter((s) => s.status === 'Active'),
    teacher: (id) => S().find('teachers', id),
    teacherName: (id) => { const t = S().find('teachers', id); return t ? t.name : '—'; },
    todayIso: () => S().iso(new Date()),
    feeStatus: (s) => (s.feePaid >= s.feeTotal ? 'Paid' : s.feePaid > 0 ? 'Partial' : 'Unpaid'),
    classOpts: () => S().CLASSES.map((c) => ({ value: c, label: classLabel(c) })),
    sectionOpts: () => Array.from(new Set(S().list('classes').map((c) => c.section))).sort(),
    attendanceFor(date) {
      const marks = S().db.attendance.marks[date] || {};
      const ids = Object.keys(marks);
      const present = ids.filter((k) => marks[k] === 'P' || marks[k] === 'L').length;
      return { marked: ids.length, present, absent: ids.filter((k) => marks[k] === 'A').length, late: ids.filter((k) => marks[k] === 'L').length, pct: ids.length ? (present / ids.length) * 100 : 0 };
    },
    monthlyAttendance() {
      const by = {};
      S().db.attendance.daily.forEach((d) => { const k = d.date.slice(0, 7); (by[k] = by[k] || []).push(d.pct); });
      return Object.keys(by).sort().map((k) => ({ key: k, label: UI.MONTHS[+k.slice(5) - 1] + ' ' + k.slice(2, 4), pct: by[k].reduce((a, b) => a + b, 0) / by[k].length }));
    },
    monthlyFees() {
      const by = {};
      S().list('payments').forEach((p) => { const k = p.date.slice(0, 7); by[k] = (by[k] || 0) + p.amount; });
      return Object.keys(by).sort().map((k) => ({ key: k, label: UI.MONTHS[+k.slice(5) - 1] + ' ' + k.slice(2, 4), amount: by[k] }));
    },
    subjectAverages(list) {
      const marks = S().db.marks; const out = {};
      S().CORE_SUBJECTS.forEach((sub) => { const v = (list || D.students()).map((s) => marks[s.id] && marks[s.id][sub]).filter((x) => x != null); out[sub] = v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0; });
      return out;
    },
    grade(p) { return p >= 91 ? 'A1' : p >= 81 ? 'A2' : p >= 71 ? 'B1' : p >= 61 ? 'B2' : p >= 51 ? 'C1' : p >= 41 ? 'C2' : p >= 35 ? 'D' : 'E'; },
    studentPct(id) { const m = S().db.marks[id]; if (!m) return null; const v = Object.values(m); return v.reduce((a, b) => a + b, 0) / v.length; }
  };

  function nextAdmNo() {
    const nums = D.students().map((s) => +String(s.admNo).split('/').pop()).filter((n) => !isNaN(n));
    return 'AMS/' + new Date().getFullYear() + '/' + (Math.max(1000, ...nums) + 1);
  }

  /* ========================================================================
     DASHBOARD OVERVIEW
     ======================================================================== */
  AMS.pages.dashboard = {
    title: 'Dashboard',
    render(view) {
      const db = S().db;
      const today = new Date();
      const st = D.active();
      const att = D.attendanceFor(D.todayIso());
      const collected = db.payments.reduce((a, p) => a + p.amount, 0);
      const pending = st.reduce((a, s) => a + Math.max(0, s.feeTotal - s.feePaid), 0);
      const newAdm = st.filter((s) => s.isNew).length;
      const session = global.AMS_SESSION || { name: 'Administrator' };
      const hour = today.getHours();
      const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
      const upcoming = db.events.filter((e) => e.date >= D.todayIso()).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4);
      const anns = db.announcements.filter((a) => a.published).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4);

      view.innerHTML =
        '<section class="welcome"><div><h1>' + greet + ', <em>' + esc(session.role || session.name) + '</em></h1><p>Here is what is happening at The Almighty Matriculation School today.</p></div>' +
        '<div class="welcome__date">' + icon('calendar') + '<div><strong>' + today.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + '</strong><small>Academic year ' + esc(db.settings.academicYear) + ' · <span class="demo-tag" style="margin-left:4px">Demo data</span></small></div></div></section>' +
        '<div class="grid grid--stats">' +
        UI.statCard({ label: 'Total Students', value: '0', iconName: 'grad', id: 'k-stu', meta: '<span>' + st.filter((s) => s.gender === 'Male').length + ' boys · ' + st.filter((s) => s.gender === 'Female').length + ' girls</span>', feature: true }) +
        UI.statCard({ label: 'Total Teachers', value: '0', iconName: 'teacher', tone: 'gold', id: 'k-tea', meta: db.teachers.filter((t) => t.status === 'On Leave').length + ' on leave today' }) +
        UI.statCard({ label: 'Total Staff', value: '0', iconName: 'briefcase', tone: 'bright', id: 'k-stf', meta: 'Non-teaching staff' }) +
        UI.statCard({ label: 'Total Classes', value: '0', iconName: 'layers', tone: 'navy', id: 'k-cls', meta: S().CLASSES.length + ' grades · sections' }) +
        UI.statCard({ label: "Today's Attendance", value: '0%', iconName: 'cal-check', tone: 'ok', id: 'k-att', meta: fmtNum(att.present) + ' present · ' + fmtNum(att.absent) + ' absent' }) +
        UI.statCard({ label: 'Fee Collection', value: '₹0', iconName: 'wallet', id: 'k-fee', meta: 'Collected this year' }) +
        UI.statCard({ label: 'Pending Fees', value: '₹0', iconName: 'rupee', tone: 'danger', id: 'k-pen', meta: st.filter((s) => s.feePaid < s.feeTotal).length + ' students with dues' }) +
        UI.statCard({ label: 'New Admissions', value: '0', iconName: 'user-plus', tone: 'gold', id: 'k-new', meta: 'This academic year' }) +
        '</div>' +

        '<div class="grid grid--21">' +
        card('Student strength by class', 'Active students in each class', '<div class="chart-box"><canvas id="c-strength" aria-label="Bar chart of student strength by class"></canvas></div>') +
        card('Boys vs Girls', 'Gender distribution of active students', '<div class="chart-box"><canvas id="c-gender" aria-label="Doughnut chart of boys and girls"></canvas><div class="donut-center"><strong>' + fmtNum(st.length) + '</strong><small>students</small></div></div>') +
        '</div>' +

        '<div class="grid grid--2">' +
        card('Monthly attendance trend', 'Average daily attendance per month', '<div class="chart-box"><canvas id="c-att"></canvas></div>') +
        card('Fee collection overview', 'Collections received per month', '<div class="chart-box"><canvas id="c-fee"></canvas></div>') +
        '</div>' +

        '<div class="grid grid--3">' +
        card('Academic performance', 'Average marks by subject, Quarterly exam', '<div class="chart-box chart-box--sm"><canvas id="c-perf"></canvas></div>') +
        card('Admissions statistics', 'New admissions by month', '<div class="chart-box chart-box--sm"><canvas id="c-adm"></canvas></div>') +
        card('Fee status', 'Students by payment status', '<div class="chart-box chart-box--sm"><canvas id="c-feestat"></canvas></div>') +
        '</div>' +

        card('Class-wise student distribution', 'Students in each section', '<div class="chart-box"><canvas id="c-dist"></canvas></div>') +

        '<div class="grid grid--3">' +
        card('Upcoming events', '', upcoming.map((e) => { const d = UI.toDate(e.date); return '<div class="list-row"><div class="date-chip"><strong>' + d.getDate() + '</strong><small>' + UI.MONTHS[d.getMonth()] + '</small></div><div class="list-row__main"><strong>' + esc(e.title) + '</strong><small>' + esc(e.time + ' · ' + e.venue) + '</small></div>' + badge(e.category, 'plain') + '</div>'; }).join('') + '<a class="link-btn" href="#events">View calendar →</a>') +
        card('Recent announcements', '', anns.map((a) => '<div class="list-row"><span class="notif__icon">' + icon('megaphone') + '</span><div class="list-row__main"><strong>' + esc(a.title) + '</strong><small>' + fmtDate(a.date) + ' · ' + esc(a.audience) + '</small></div>' + (a.priority === 'High' ? badge('High', 'danger') : '') + '</div>').join('') + '<a class="link-btn" href="#announcements">All announcements →</a>') +
        card('Quick actions', '', '<div class="quick">' +
          '<button type="button" data-quick="student"><span class="qi">' + icon('user-plus') + '</span>Add student</button>' +
          '<a href="#attendance"><span class="qi">' + icon('cal-check') + '</span>Mark attendance</a>' +
          '<a href="#fees"><span class="qi">' + icon('wallet') + '</span>Record fee</a>' +
          '<a href="#announcements"><span class="qi">' + icon('megaphone') + '</span>New notice</a>' +
          '<a href="#exams"><span class="qi">' + icon('exam') + '</span>Exam results</a>' +
          '<a href="#reports"><span class="qi">' + icon('report') + '</span>Reports</a></div>') +
        '</div>';

      UI.countUp($('#k-stu'), st.length);
      UI.countUp($('#k-tea'), db.teachers.length);
      UI.countUp($('#k-stf'), db.staff.length);
      UI.countUp($('#k-cls'), db.classes.length);
      UI.countUp($('#k-att'), att.pct, { suffix: '%', decimals: 1 });
      $('#k-fee').title = fmtMoney(collected); UI.countUp($('#k-fee'), collected / 1e5, { prefix: '₹', suffix: ' L', decimals: 2 });
      $('#k-pen').title = fmtMoney(pending); UI.countUp($('#k-pen'), pending / 1e5, { prefix: '₹', suffix: ' L', decimals: 2 });
      UI.countUp($('#k-new'), newAdm);
      $('[data-quick="student"]', view).addEventListener('click', () => studentForm());

      const C = UI.C;
      const classes = S().CLASSES;
      const byClass = classes.map((c) => st.filter((s) => s.cls === c).length);
      UI.chart($('#c-strength'), { type: 'bar', data: { labels: classes, datasets: [{ label: 'Students', data: byClass, backgroundColor: C.royal, hoverBackgroundColor: C.navy, maxBarThickness: 34 }] },
        options: { plugins: { legend: { display: false } }, scales: { x: UI.noGrid(), y: UI.axis({ beginAtZero: true, ticks: { precision: 0, padding: 8 } }) } } });
      UI.chart($('#c-gender'), { type: 'doughnut', data: { labels: ['Boys', 'Girls'], datasets: [{ data: [st.filter((s) => s.gender === 'Male').length, st.filter((s) => s.gender === 'Female').length], backgroundColor: [C.royal, C.gold], borderColor: '#fff', borderWidth: 3, hoverOffset: 6 }] },
        options: { cutout: '68%', interaction: { mode: 'nearest', intersect: true }, plugins: { legend: { position: 'bottom', align: 'center' }, tooltip: { callbacks: { label: (c) => ' ' + c.label + ': ' + c.raw + ' (' + pct(c.raw, st.length).toFixed(1) + '%)' } } } } });
      const ma = D.monthlyAttendance();
      UI.chart($('#c-att'), { type: 'line', data: { labels: ma.map((m) => m.label), datasets: [{ label: 'Attendance %', data: ma.map((m) => +m.pct.toFixed(1)), borderColor: C.royal, backgroundColor: 'rgba(31,79,191,.08)', fill: true, pointRadius: 3, pointBackgroundColor: '#fff', pointBorderWidth: 2 }] },
        options: { plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => ' Attendance: ' + c.raw + '%' } } }, scales: { x: UI.noGrid(), y: UI.axis({ min: 75, max: 100, ticks: { callback: (v) => v + '%', padding: 8 } }) } } });
      const mf = D.monthlyFees();
      UI.chart($('#c-fee'), { type: 'bar', data: { labels: mf.map((m) => m.label), datasets: [{ label: 'Collected', data: mf.map((m) => m.amount), backgroundColor: C.gold, hoverBackgroundColor: '#C08A12', maxBarThickness: 38 }] },
        options: { plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => ' Collected: ' + fmtMoney(c.raw) } } }, scales: { x: UI.noGrid(), y: UI.axis({ beginAtZero: true, ticks: { callback: UI.moneyTick, padding: 8 } }) } } });
      const avg = D.subjectAverages(st);
      UI.chart($('#c-perf'), { type: 'bar', data: { labels: Object.keys(avg).map((s) => s.replace('Social Science', 'Social Sci.')), datasets: [{ label: 'Average %', data: Object.values(avg).map((v) => +v.toFixed(1)), backgroundColor: C.royal, maxBarThickness: 26 }] },
        options: { indexAxis: 'y', plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => ' Average: ' + c.raw + '%' } } }, scales: { x: UI.axis({ min: 0, max: 100, ticks: { callback: (v) => v + '%' } }), y: UI.noGrid() } } });
      const admBy = {};
      st.filter((s) => s.isNew).forEach((s) => { const k = s.admittedOn.slice(0, 7); admBy[k] = (admBy[k] || 0) + 1; });
      const admKeys = Object.keys(admBy).sort();
      UI.chart($('#c-adm'), { type: 'bar', data: { labels: admKeys.map((k) => UI.MONTHS[+k.slice(5) - 1] + ' ' + k.slice(2, 4)), datasets: [{ label: 'New admissions', data: admKeys.map((k) => admBy[k]), backgroundColor: C.bright, maxBarThickness: 30 }] },
        options: { plugins: { legend: { display: false } }, scales: { x: UI.noGrid(), y: UI.axis({ beginAtZero: true, ticks: { precision: 0 } }) } } });
      const fs = ['Paid', 'Partial', 'Unpaid'].map((k) => st.filter((s) => D.feeStatus(s) === k).length);
      UI.chart($('#c-feestat'), { type: 'doughnut', data: { labels: ['Paid', 'Partial', 'Unpaid'], datasets: [{ data: fs, backgroundColor: [C.ok, C.warn, C.danger], borderColor: '#fff', borderWidth: 3 }] },
        options: { cutout: '62%', interaction: { mode: 'nearest', intersect: true }, plugins: { legend: { position: 'right', align: 'center' } } } });
      UI.chart($('#c-dist'), { type: 'bar', data: { labels: classes.map((c) => classLabel(c).replace('Class ', '')), datasets: S().SECTIONS.map((sec, i) => ({ label: 'Section ' + sec, data: classes.map((c) => st.filter((s) => s.cls === c && s.section === sec).length), backgroundColor: UI.SERIES[i], borderColor: '#fff', borderWidth: { top: 2 }, maxBarThickness: 40 })) },
        options: { scales: { x: Object.assign(UI.noGrid(), { stacked: true }), y: UI.axis({ stacked: true, beginAtZero: true, ticks: { precision: 0 } }) } } });
    }
  };
  function card(title, sub, body, extra) {
    return '<section class="card' + (extra || '') + '"><div class="card__head"><h2>' + esc(title) + '</h2>' + (sub ? '<p>' + esc(sub) + '</p>' : '') + '</div><div class="card__body">' + body + '</div></section>';
  }
  AMS.card = card;

  /* ========================================================================
     STUDENTS
     ======================================================================== */
  const studentFields = () => [
    { name: 'name', label: 'Student name', required: true },
    { name: 'admNo', label: 'Admission number', required: true, validate: (v, f) => { const dup = D.students().find((s) => s.admNo === v && s.id !== f.dataset.id); return dup ? 'Already used by ' + dup.name : ''; } },
    { name: 'gender', label: 'Gender', type: 'select', options: ['Male', 'Female'], required: true },
    { name: 'dob', label: 'Date of birth', type: 'date', required: true },
    { name: 'cls', label: 'Class', type: 'select', options: D.classOpts, required: true },
    { name: 'section', label: 'Section', type: 'select', options: D.sectionOpts, required: true },
    { name: 'admittedOn', label: 'Admission date', type: 'date', required: true },
    { name: 'status', label: 'Status', type: 'select', options: ['Active', 'Inactive', 'Transferred'], required: true },
    { name: 'guardian', label: 'Parent / guardian name', required: true },
    { name: 'relation', label: 'Relationship', type: 'select', options: ['Father', 'Mother', 'Guardian'], required: true },
    { name: 'phone', label: 'Contact phone', type: 'tel', required: true },
    { name: 'email', label: 'Email', type: 'email' },
    { name: 'occupation', label: 'Parent occupation' },
    { name: 'bloodGroup', label: 'Blood group', type: 'select', options: ['', 'A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'] },
    { name: 'address', label: 'Address', type: 'textarea', span: true, rows: 2 }
  ];
  function studentForm(student, after) {
    const isEdit = !!student;
    const m = UI.formModal({
      title: isEdit ? 'Edit student' : 'Add new student', iconName: isEdit ? 'edit' : 'user-plus', size: 'lg', submitLabel: isEdit ? 'Save changes' : 'Add student',
      intro: isEdit ? '' : 'Creates a demo record in this browser. FUTURE BACKEND: this will be saved to the school database.',
      fields: studentFields(),
      values: student || { admNo: nextAdmNo(), admittedOn: D.todayIso(), status: 'Active', relation: 'Father', section: 'A' },
      onSubmit(v) {
        if (isEdit) { S().update('students', student.id, v); UI.toast('Student updated', v.name + ' · ' + classLabel(v.cls, v.section)); }
        else {
          const roll = D.students().filter((s) => s.cls === v.cls && s.section === v.section).length + 1;
          S().create('students', Object.assign({ id: 'S' + Date.now().toString(36), roll, isNew: true, feeTotal: S().ANNUAL_FEE[v.cls] || 0, feePaid: 0 }, v));
          UI.toast('Student added', v.name + ' joined ' + classLabel(v.cls, v.section));
        }
        (after || AMS.refresh)();
      }
    });
    if (isEdit) $('#modal-form', m.el).dataset.id = student.id;
  }
  AMS.studentForm = studentForm;

  function studentProfile(s) {
    const pctVal = D.studentPct(s.id);
    const marks = S().db.marks[s.id];
    const pays = S().list('payments').filter((p) => p.studentId === s.id);
    const todayMark = (S().db.attendance.marks[D.todayIso()] || {})[s.id];
    const fsx = D.feeStatus(s);
    const body = '<div class="profile-head"><span class="avatar avatar--lg' + (s.gender === 'Female' ? ' avatar--f' : '') + '">' + esc(UI.initials(s.name)) + '</span><div><h3>' + esc(s.name) + '</h3><p>' + esc(s.admNo) + ' · ' + classLabel(s.cls, s.section) + ' · Roll ' + esc(s.roll) + '</p>' + badge(s.status, statusKind(s.status)) + ' ' + badge('Demo record', 'gold') + '</div></div>' +
      '<dl class="dl"><div><dt>Gender</dt><dd>' + esc(s.gender) + '</dd></div><div><dt>Date of birth</dt><dd>' + fmtDate(s.dob) + '</dd></div><div><dt>Admission date</dt><dd>' + fmtDate(s.admittedOn) + '</dd></div><div><dt>Blood group</dt><dd>' + esc(s.bloodGroup || '—') + '</dd></div></dl>' +
      '<p class="section-label">Parent / guardian</p><dl class="dl"><div><dt>' + esc(s.relation) + '</dt><dd>' + esc(s.guardian) + '</dd></div><div><dt>Occupation</dt><dd>' + esc(s.occupation || '—') + '</dd></div><div><dt>Phone</dt><dd>' + esc(s.phone) + '</dd></div><div><dt>Email</dt><dd>' + esc(s.email || '—') + '</dd></div><div style="grid-column:1/-1"><dt>Address</dt><dd>' + esc(s.address || '—') + '</dd></div></dl>' +
      '<p class="section-label">Academics, attendance &amp; fees</p><dl class="dl"><div><dt>Today</dt><dd>' + (todayMark ? badge({ P: 'Present', A: 'Absent', L: 'Late' }[todayMark], statusKind({ P: 'Present', A: 'Absent', L: 'Late' }[todayMark])) : '—') + '</dd></div>' +
      '<div><dt>Quarterly exam</dt><dd>' + (pctVal != null ? pctVal.toFixed(1) + '% · Grade ' + D.grade(pctVal) : 'Not applicable') + '</dd></div>' +
      '<div><dt>Annual fee</dt><dd>' + fmtMoney(s.feeTotal) + '</dd></div><div><dt>Paid / Balance</dt><dd>' + fmtMoney(s.feePaid) + ' / ' + fmtMoney(s.feeTotal - s.feePaid) + ' ' + badge(fsx, statusKind(fsx)) + '</dd></div></dl>' +
      (marks ? '<p class="section-label">Subject marks</p><div class="legend">' + Object.keys(marks).map((k) => '<span><strong style="color:var(--navy-900)">' + esc(k) + ':</strong> ' + marks[k] + '</span>').join('') + '</div>' : '') +
      (pays.length ? '<p class="section-label">Payment history</p>' + pays.map((p) => '<div class="list-row"><div class="list-row__main"><strong>' + fmtMoney(p.amount) + '</strong><small>' + esc(p.receipt + ' · ' + p.mode + ' · ' + p.term) + '</small></div><small>' + fmtDate(p.date) + '</small></div>').join('') : '');
    const m = UI.openModal({ title: 'Student profile', iconName: 'id-card', size: 'lg', body, footer: '<button type="button" class="btn btn--outline" data-close>Close</button><button type="button" class="btn btn--royal" data-edit>' + icon('edit') + 'Edit student</button>' });
    $('[data-edit]', m.el).addEventListener('click', () => { UI.closeModal(true); studentForm(s); });
  }
  AMS.studentProfile = studentProfile;

  async function deleteStudent(s) {
    const ok = await UI.confirm({ title: 'Delete student?', text: 'This permanently removes ' + s.name + ' (' + s.admNo + ') and their demo fee records from this browser.' });
    if (!ok) return;
    S().remove('students', s.id);
    S().db.payments = S().db.payments.filter((p) => p.studentId !== s.id);
    delete S().db.marks[s.id];
    S().save();
    UI.toast('Student deleted', s.name + ' was removed.', 'info');
    AMS.refresh();
  }

  AMS.pages.students = {
    title: 'Student Management',
    render(view, param) {
      const all = D.students(); const act = D.active();
      view.innerHTML = UI.pageHead({ title: 'Student Management', crumbs: ['People', 'Students'], sub: 'Search, filter and manage student records.', actions: '<button type="button" class="btn btn--gold" id="add-stu">' + icon('user-plus') + 'Add new student</button>' }) +
        '<div class="grid grid--stats">' +
        UI.statCard({ label: 'Total students', value: fmtNum(all.length), iconName: 'grad', feature: true, meta: fmtNum(act.length) + ' active' }) +
        UI.statCard({ label: 'Boys', value: fmtNum(act.filter((s) => s.gender === 'Male').length), iconName: 'user', meta: pct(act.filter((s) => s.gender === 'Male').length, act.length).toFixed(1) + '% of active' }) +
        UI.statCard({ label: 'Girls', value: fmtNum(act.filter((s) => s.gender === 'Female').length), iconName: 'user', tone: 'gold', meta: pct(act.filter((s) => s.gender === 'Female').length, act.length).toFixed(1) + '% of active' }) +
        UI.statCard({ label: 'New admissions', value: fmtNum(act.filter((s) => s.isNew).length), iconName: 'user-plus', tone: 'bright', meta: 'This academic year' }) +
        '</div><section class="card"><div id="stu-table"></div></section>';
      $('#add-stu').addEventListener('click', () => studentForm());
      new UI.DataTable($('#stu-table'), {
        rows: D.students, pageSize: 12, exportName: 'students', searchPlaceholder: 'Search name, admission no., parent or phone…',
        search: ['name', 'admNo', 'guardian', 'phone'],
        filters: [{ key: 'cls', label: 'All classes', options: D.classOpts }, { key: 'section', label: 'All sections', options: D.sectionOpts }, { key: 'status', label: 'Any status', options: ['Active', 'Inactive', 'Transferred'] }, { key: 'gender', label: 'Any gender', options: ['Male', 'Female'] }],
        columns: [
          { label: 'Student', key: 'name', render: (s) => who(s.name, s.admNo, s.gender), csvVal: (s) => s.name + ' (' + s.admNo + ')' },
          { label: 'Class', key: 'cls', sortVal: (s) => S().CLASSES.indexOf(s.cls) * 10 + s.section.charCodeAt(0), render: (s) => '<strong style="color:var(--navy-900)">' + classLabel(s.cls, s.section) + '</strong>', csvVal: (s) => classLabel(s.cls, s.section) },
          { label: 'Parent / Guardian', key: 'guardian', render: (s) => esc(s.guardian) + '<br><span class="muted">' + esc(s.relation) + '</span>', csvVal: (s) => s.guardian + ' (' + s.relation + ')' },
          { label: 'Contact', key: 'phone', render: (s) => esc(s.phone) + '<br><span class="muted">' + esc(s.email || '') + '</span>' },
          { label: 'Fees', key: 'feePaid', sortVal: (s) => s.feePaid / s.feeTotal, render: (s) => badge(D.feeStatus(s), statusKind(D.feeStatus(s))), csvVal: D.feeStatus },
          { label: 'Status', key: 'status', render: (s) => badge(s.status, statusKind(s.status)) }
        ],
        actions: () => '<button type="button" data-act="view" aria-label="View profile" title="View profile">' + icon('eye') + '</button><button type="button" data-act="edit" aria-label="Edit" title="Edit">' + icon('edit') + '</button><button type="button" class="danger" data-act="delete" aria-label="Delete" title="Delete">' + icon('trash') + '</button>',
        onAction: (a, s) => (a === 'view' ? studentProfile(s) : a === 'edit' ? studentForm(s) : deleteStudent(s)),
        onRowClick: studentProfile
      });
      if (param) { const s = S().find('students', param); if (s) studentProfile(s); }
    }
  };

  /* ========================================================================
     TEACHERS
     ======================================================================== */
  const teacherFields = () => [
    { name: 'name', label: 'Full name', required: true, placeholder: 'e.g. Mrs. Sample Name' },
    { name: 'empId', label: 'Employee ID', required: true },
    { name: 'gender', label: 'Gender', type: 'select', options: ['Female', 'Male'], required: true },
    { name: 'subject', label: 'Main subject', type: 'select', options: S().SUBJECTS, required: true },
    { name: 'classes', label: 'Assigned classes', span: true, hint: 'Comma separated, e.g. VI-A, VII-B', required: true },
    { name: 'qualification', label: 'Qualification', required: true },
    { name: 'experience', label: 'Experience (years)', type: 'number', min: 0, max: 50 },
    { name: 'phone', label: 'Phone', type: 'tel', required: true },
    { name: 'email', label: 'Email', type: 'email', required: true },
    { name: 'joinDate', label: 'Joining date', type: 'date', required: true },
    { name: 'status', label: 'Employment status', type: 'select', options: ['Full-time', 'Part-time', 'On Leave', 'Inactive'], required: true }
  ];
  function teacherForm(t) {
    UI.formModal({ title: t ? 'Edit teacher' : 'Add teacher', iconName: t ? 'edit' : 'user-plus', size: 'lg', submitLabel: t ? 'Save changes' : 'Add teacher', fields: teacherFields(),
      values: t || { empId: 'AMS-T' + (101 + S().list('teachers').length + Math.floor(Math.random() * 50)), status: 'Full-time', joinDate: D.todayIso(), experience: 0 },
      onSubmit(v) {
        if (t) { S().update('teachers', t.id, v); UI.toast('Teacher updated', v.name); }
        else { S().create('teachers', Object.assign({ id: 'T' + Date.now().toString(36) }, v)); UI.toast('Teacher added', v.name + ' · ' + v.subject); }
        AMS.refresh();
      } });
  }
  function teacherLoad(id) {
    let n = 0; const tt = S().db.timetable;
    Object.keys(tt).forEach((c) => Object.values(tt[c]).forEach((day) => day.forEach((p) => { if (p && p.teacher === id) n++; })));
    return n;
  }
  function teacherProfile(t) {
    const ct = S().list('classes').filter((c) => c.classTeacher === t.id).map((c) => classLabel(c.cls, c.section));
    const body = '<div class="profile-head"><span class="avatar avatar--lg' + (t.gender === 'Female' ? ' avatar--f' : '') + '">' + esc(UI.initials(t.name)) + '</span><div><h3>' + esc(t.name) + '</h3><p>' + esc(t.empId) + ' · ' + esc(t.subject) + '</p>' + badge(t.status, statusKind(t.status)) + ' ' + badge('Demo record', 'gold') + '</div></div>' +
      '<dl class="dl"><div><dt>Qualification</dt><dd>' + esc(t.qualification) + '</dd></div><div><dt>Experience</dt><dd>' + esc(t.experience || 0) + ' years</dd></div><div><dt>Joined</dt><dd>' + fmtDate(t.joinDate) + '</dd></div><div><dt>Weekly periods</dt><dd>' + teacherLoad(t.id) + ' (from timetable)</dd></div>' +
      '<div><dt>Assigned classes</dt><dd>' + esc(t.classes) + '</dd></div><div><dt>Class teacher of</dt><dd>' + esc(ct.join(', ') || '—') + '</dd></div><div><dt>Phone</dt><dd>' + esc(t.phone) + '</dd></div><div><dt>Email</dt><dd>' + esc(t.email) + '</dd></div></dl>';
    const m = UI.openModal({ title: 'Teacher profile', iconName: 'teacher', size: 'lg', body, footer: '<a class="btn btn--outline" href="#timetable/teacher/' + esc(t.id) + '" data-close>' + icon('table') + 'View timetable</a><button type="button" class="btn btn--royal" data-edit>' + icon('edit') + 'Edit teacher</button>' });
    $('[data-edit]', m.el).addEventListener('click', () => { UI.closeModal(true); teacherForm(t); });
  }
  AMS.teacherProfile = teacherProfile;

  AMS.pages.teachers = {
    title: 'Teacher Management',
    render(view, param) {
      const ts = S().list('teachers');
      view.innerHTML = UI.pageHead({ title: 'Teacher Management', crumbs: ['People', 'Teachers'], sub: 'Teacher directory, subject allocation and assigned classes.', actions: '<button type="button" class="btn btn--gold" id="add-t">' + icon('user-plus') + 'Add teacher</button>' }) +
        '<div class="grid grid--stats">' +
        UI.statCard({ label: 'Total teachers', value: ts.length, iconName: 'teacher', feature: true }) +
        UI.statCard({ label: 'Full-time', value: ts.filter((t) => t.status === 'Full-time').length, iconName: 'check-circle', tone: 'ok' }) +
        UI.statCard({ label: 'Part-time', value: ts.filter((t) => t.status === 'Part-time').length, iconName: 'clock', tone: 'gold' }) +
        UI.statCard({ label: 'On leave', value: ts.filter((t) => t.status === 'On Leave').length, iconName: 'info', tone: 'warn' }) +
        '</div>' + UI.tabs([{ id: 'dir', label: 'Teacher directory', icon: 'users' }, { id: 'alloc', label: 'Subject allocation', icon: 'book' }], 'dir') + '<div id="t-body"></div>';
      $('#add-t').addEventListener('click', () => teacherForm());
      const body = $('#t-body');
      const showDir = () => {
        body.innerHTML = '<section class="card"><div id="t-table"></div></section>';
        new UI.DataTable($('#t-table'), {
          rows: () => S().list('teachers'), exportName: 'teachers', search: ['name', 'empId', 'subject', 'classes', 'phone'], searchPlaceholder: 'Search name, subject or class…',
          filters: [{ key: 'subject', label: 'All subjects', options: S().SUBJECTS }, { key: 'status', label: 'Any status', options: ['Full-time', 'Part-time', 'On Leave', 'Inactive'] }],
          columns: [
            { label: 'Teacher', key: 'name', render: (t) => who(t.name, t.empId + ' · ' + t.qualification, t.gender), csvVal: (t) => t.name },
            { label: 'Employee ID', key: 'empId', render: (t) => '<span class="muted">' + esc(t.empId) + '</span>' },
            { label: 'Subject', key: 'subject', render: (t) => badge(t.subject, 'plain') },
            { label: 'Assigned classes', key: 'classes' },
            { label: 'Contact', key: 'phone', render: (t) => esc(t.phone) + '<br><span class="muted">' + esc(t.email) + '</span>' },
            { label: 'Status', key: 'status', render: (t) => badge(t.status, statusKind(t.status)) }
          ],
          actions: () => '<button type="button" data-act="view" aria-label="View" title="View">' + icon('eye') + '</button><button type="button" data-act="edit" aria-label="Edit" title="Edit">' + icon('edit') + '</button><button type="button" class="danger" data-act="delete" aria-label="Delete" title="Delete">' + icon('trash') + '</button>',
          onRowClick: teacherProfile,
          onAction: async (a, t) => {
            if (a === 'view') return teacherProfile(t);
            if (a === 'edit') return teacherForm(t);
            if (await UI.confirm({ title: 'Delete teacher?', text: 'Remove ' + t.name + ' from the demo directory? Timetable periods assigned to them will show as unassigned.' })) { S().remove('teachers', t.id); UI.toast('Teacher deleted', t.name, 'info'); AMS.refresh(); }
          }
        });
      };
      const showAlloc = () => {
        const subs = S().SUBJECTS;
        body.innerHTML = '<div class="grid grid--3">' + subs.map((sub) => {
          const list = S().list('teachers').filter((t) => t.subject === sub);
          return card(sub, list.length + ' teacher' + (list.length === 1 ? '' : 's'), list.length ? list.map((t) => '<div class="list-row">' + UI.avatar(t.name, t.gender) + '<div class="list-row__main"><strong>' + esc(t.name) + '</strong><small>' + esc(t.classes) + '</small></div><button type="button" class="link-btn" data-edit-t="' + esc(t.id) + '">Edit</button></div>').join('') : '<div class="empty" style="padding:20px">No teacher allocated</div>');
        }).join('') + '</div>';
        $$('[data-edit-t]', body).forEach((b) => b.addEventListener('click', () => teacherForm(S().find('teachers', b.dataset.editT))));
      };
      UI.bindTabs(view, (id) => (id === 'dir' ? showDir() : showAlloc()));
      showDir();
      if (param) { const t = S().find('teachers', param); if (t) teacherProfile(t); }
    }
  };

  /* ========================================================================
     CLASSES & SECTIONS
     ======================================================================== */
  function sectionForm(c) {
    const isEdit = !!c;
    UI.formModal({ title: isEdit ? 'Edit ' + classLabel(c.cls, c.section) : 'Add section', iconName: 'layers', submitLabel: isEdit ? 'Save' : 'Add section',
      fields: [
        { name: 'cls', label: 'Class', type: 'select', options: D.classOpts, required: true },
        { name: 'section', label: 'Section', required: true, validate: (v, f) => (!isEdit && S().list('classes').find((x) => x.cls === f.elements.cls.value && x.section === v.toUpperCase()) ? 'This section already exists' : '') },
        { name: 'classTeacher', label: 'Class teacher', type: 'select', options: () => S().list('teachers').map((t) => ({ value: t.id, label: t.name + ' (' + t.subject + ')' })), required: true },
        { name: 'room', label: 'Room', required: true },
        { name: 'capacity', label: 'Capacity', type: 'number', min: 1, max: 80, required: true }
      ],
      values: c || { section: 'C', capacity: 40 },
      onSubmit(v) {
        v.section = v.section.toUpperCase();
        if (isEdit) { S().update('classes', c.id, v); UI.toast('Section updated', classLabel(v.cls, v.section)); }
        else {
          const rec = S().create('classes', Object.assign({ id: 'C' + v.cls + v.section }, v));
          const grid = {}; S().DAYS.forEach((d) => { grid[d] = S().PERIODS.map(() => null); });
          S().db.timetable[rec.id] = grid; S().save();
          UI.toast('Section added', classLabel(v.cls, v.section));
        }
        AMS.refresh();
      } });
  }
  AMS.pages.classes = {
    title: 'Classes & Sections',
    render(view) {
      const cls = S().list('classes'); const st = D.active();
      const totalCap = cls.reduce((a, c) => a + c.capacity, 0);
      view.innerHTML = UI.pageHead({ title: 'Classes & Sections', crumbs: ['People', 'Classes'], sub: 'Class strength, class teachers and rooms.', actions: '<button type="button" class="btn btn--gold" id="add-sec">' + icon('plus') + 'Add section</button>' }) +
        '<div class="grid grid--stats">' + UI.statCard({ label: 'Grades', value: S().CLASSES.length, iconName: 'layers', feature: true }) + UI.statCard({ label: 'Sections', value: cls.length, iconName: 'building' }) +
        UI.statCard({ label: 'Seats filled', value: pct(st.length, totalCap).toFixed(0) + '%', iconName: 'users', tone: 'gold', meta: fmtNum(st.length) + ' of ' + fmtNum(totalCap) + ' seats' }) + UI.statCard({ label: 'Avg. class size', value: (st.length / cls.length).toFixed(1), iconName: 'chart', tone: 'bright' }) + '</div>' +
        '<section class="card"><div class="toolbar"><label class="toolbar__search">' + icon('search') + '<input type="search" id="cls-q" placeholder="Search class or teacher…" aria-label="Search classes"></label><span class="toolbar__spacer"></span></div><div class="table-wrap"><table class="table table--cards"><thead><tr><th>Class</th><th>Class teacher</th><th>Room</th><th>Strength</th><th>Boys / Girls</th><th><span class="sr-only">Actions</span></th></tr></thead><tbody id="cls-body"></tbody></table></div></section>';
      const draw = () => {
        const q = ($('#cls-q').value || '').toLowerCase();
        const rows = S().list('classes').slice().sort((a, b) => S().CLASSES.indexOf(a.cls) - S().CLASSES.indexOf(b.cls) || a.section.localeCompare(b.section))
          .filter((c) => !q || (classLabel(c.cls, c.section) + ' ' + D.teacherName(c.classTeacher)).toLowerCase().includes(q));
        $('#cls-body').innerHTML = rows.map((c) => {
          const kids = st.filter((s) => s.cls === c.cls && s.section === c.section);
          const p = pct(kids.length, c.capacity);
          return '<tr data-id="' + c.id + '"><td class="cell-main"><div class="who"><span class="avatar">' + esc(c.cls.length > 3 ? c.cls.slice(0, 3) : c.cls) + '</span><div><strong>' + classLabel(c.cls, c.section) + '</strong><small>Section ' + esc(c.section) + '</small></div></div></td><td data-label="Class teacher">' + esc(D.teacherName(c.classTeacher)) + '</td><td data-label="Room">' + esc(c.room) + '</td>' +
            '<td data-label="Strength" style="min-width:160px"><div style="display:flex;justify-content:space-between;font-size:.8rem;margin-bottom:4px"><strong style="color:var(--navy-900)">' + kids.length + ' / ' + c.capacity + '</strong><span class="muted">' + p.toFixed(0) + '%</span></div><div class="progress' + (p > 95 ? ' progress--danger' : '') + '"><span style="width:' + Math.min(100, p) + '%"></span></div></td>' +
            '<td data-label="Boys / Girls">' + kids.filter((k) => k.gender === 'Male').length + ' / ' + kids.filter((k) => k.gender === 'Female').length + '</td>' +
            '<td class="cell-actions"><div class="row-actions"><a class="btn btn--soft btn--sm" href="#timetable/class/' + c.id + '">' + icon('table') + 'Timetable</a><button type="button" data-act="edit" aria-label="Edit section">' + icon('edit') + '</button><button type="button" class="danger" data-act="del" aria-label="Delete section">' + icon('trash') + '</button></div></td></tr>';
        }).join('') || '<tr><td colspan="6"><div class="empty">No classes match.</div></td></tr>';
      };
      draw();
      $('#cls-q').addEventListener('input', draw);
      $('#add-sec').addEventListener('click', () => sectionForm());
      $('#cls-body').addEventListener('click', async (e) => {
        const b = e.target.closest('[data-act]'); if (!b) return;
        const c = S().find('classes', b.closest('tr').dataset.id);
        if (b.dataset.act === 'edit') return sectionForm(c);
        const n = st.filter((s) => s.cls === c.cls && s.section === c.section).length;
        if (n) { UI.toast('Section has students', 'Move or remove the ' + n + ' students in ' + classLabel(c.cls, c.section) + ' first.', 'error'); return; }
        if (await UI.confirm({ title: 'Delete section?', text: 'Remove ' + classLabel(c.cls, c.section) + ' and its timetable?' })) { S().remove('classes', c.id); delete S().db.timetable[c.id]; S().save(); UI.toast('Section deleted', classLabel(c.cls, c.section), 'info'); AMS.refresh(); }
      });
    }
  };

  /* ========================================================================
     PARENT INFORMATION (derived from student records)
     ======================================================================== */
  function parentRows() {
    const map = {};
    D.students().forEach((s) => {
      const k = s.phone;
      if (!map[k]) map[k] = { id: 'G' + k, name: s.guardian, relation: s.relation, phone: s.phone, email: s.email, occupation: s.occupation, address: s.address, children: [] };
      map[k].children.push(s);
    });
    return Object.values(map);
  }
  AMS.pages.parents = {
    title: 'Parent Information',
    render(view) {
      const rows = parentRows();
      view.innerHTML = UI.pageHead({ title: 'Parent Information', crumbs: ['Communication', 'Parents'], sub: 'Parent and guardian contacts, linked to student records.' }) +
        '<div class="grid grid--stats">' + UI.statCard({ label: 'Parent / guardian records', value: fmtNum(rows.length), iconName: 'family', feature: true }) + UI.statCard({ label: 'Fathers', value: rows.filter((r) => r.relation === 'Father').length, iconName: 'user' }) +
        UI.statCard({ label: 'Mothers', value: rows.filter((r) => r.relation === 'Mother').length, iconName: 'user', tone: 'gold' }) + UI.statCard({ label: 'With email', value: rows.filter((r) => r.email).length, iconName: 'mail', tone: 'bright' }) + '</div>' +
        '<section class="card"><div id="p-table"></div></section><p class="chart-note" style="padding:12px 4px">' + icon('info') + 'Messaging parents by SMS or email requires a future backend service. Contact links below open your own phone or mail app.</p>';
      new UI.DataTable($('#p-table'), {
        rows: parentRows, exportName: 'parents', search: ['name', 'phone', 'email', (r) => r.children.map((c) => c.name).join(' ')], searchPlaceholder: 'Search parent, child or phone…',
        filters: [{ key: 'relation', label: 'Any relation', options: ['Father', 'Mother', 'Guardian'] }, { key: 'cls', label: 'Child in class', options: D.classOpts, test: (r, v) => r.children.some((c) => c.cls === v) }],
        columns: [
          { label: 'Parent / Guardian', key: 'name', render: (r) => who(r.name, r.relation + (r.occupation ? ' · ' + r.occupation : '')), csvVal: (r) => r.name },
          { label: 'Children', key: 'children', sortVal: (r) => r.children.length, render: (r) => r.children.map((c) => '<a href="#students/' + esc(c.id) + '" class="badge badge--plain" style="margin:2px">' + esc(c.name) + ' · ' + esc(c.cls + '-' + c.section) + '</a>').join(''), csvVal: (r) => r.children.map((c) => c.name + ' (' + c.cls + '-' + c.section + ')').join('; ') },
          { label: 'Phone', key: 'phone', render: (r) => '<a href="tel:' + esc(r.phone) + '" style="color:var(--royal-600);font-weight:600">' + esc(r.phone) + '</a>' },
          { label: 'Email', key: 'email', render: (r) => (r.email ? '<a href="mailto:' + esc(r.email) + '">' + esc(r.email) + '</a>' : '—') },
          { label: 'Address', key: 'address', render: (r) => '<span class="muted">' + esc(r.address) + '</span>' }
        ],
        actions: () => '<button type="button" data-act="edit" aria-label="Edit contact" title="Edit contact">' + icon('edit') + '</button>',
        onAction: (a, r) => UI.formModal({ title: 'Edit parent contact', iconName: 'family', intro: 'Updates the contact on all linked student records (' + r.children.length + ').',
          fields: [{ name: 'name', label: 'Name', required: true }, { name: 'relation', label: 'Relationship', type: 'select', options: ['Father', 'Mother', 'Guardian'] }, { name: 'phone', label: 'Phone', type: 'tel', required: true }, { name: 'email', label: 'Email', type: 'email' }, { name: 'occupation', label: 'Occupation' }, { name: 'address', label: 'Address', type: 'textarea', span: true, rows: 2 }],
          values: r, onSubmit(v) { r.children.forEach((c) => S().update('students', c.id, { guardian: v.name, relation: v.relation, phone: v.phone, email: v.email, occupation: v.occupation, address: v.address })); UI.toast('Contact updated', v.name); AMS.refresh(); } })
      });
    }
  };

  /* ========================================================================
     STAFF (non-teaching)
     ======================================================================== */
  const DEPTS = ['Administration', 'Accounts', 'Library', 'Science Lab', 'Computer Lab', 'Front Office', 'Transport', 'Security', 'Maintenance', 'Health Room', 'Kindergarten'];
  function staffForm(s) {
    UI.formModal({ title: s ? 'Edit staff member' : 'Add staff member', iconName: 'briefcase', submitLabel: s ? 'Save changes' : 'Add staff',
      fields: [{ name: 'name', label: 'Full name', required: true }, { name: 'empId', label: 'Employee ID', required: true }, { name: 'role', label: 'Role', required: true }, { name: 'department', label: 'Department', type: 'select', options: DEPTS, required: true },
        { name: 'phone', label: 'Phone', type: 'tel', required: true }, { name: 'joinDate', label: 'Joining date', type: 'date', required: true }, { name: 'shift', label: 'Shift', type: 'select', options: ['Day', 'Night'] }, { name: 'status', label: 'Status', type: 'select', options: ['Active', 'On Leave', 'Inactive'] }],
      values: s || { empId: 'AMS-S' + (201 + S().list('staff').length + Math.floor(Math.random() * 50)), joinDate: D.todayIso(), shift: 'Day', status: 'Active' },
      onSubmit(v) { if (s) { S().update('staff', s.id, v); UI.toast('Staff updated', v.name); } else { S().create('staff', Object.assign({ id: 'ST' + Date.now().toString(36) }, v)); UI.toast('Staff added', v.name + ' · ' + v.role); } AMS.refresh(); } });
  }
  AMS.pages.staff = {
    title: 'Staff Management',
    render(view) {
      const sf = S().list('staff');
      const depts = Array.from(new Set(sf.map((s) => s.department)));
      view.innerHTML = UI.pageHead({ title: 'Staff Management', crumbs: ['Administration', 'Staff'], sub: 'Non-teaching staff directory.', actions: '<button type="button" class="btn btn--gold" id="add-sf">' + icon('user-plus') + 'Add staff</button>' }) +
        '<div class="grid grid--stats">' + UI.statCard({ label: 'Total staff', value: sf.length, iconName: 'briefcase', feature: true }) + UI.statCard({ label: 'Departments', value: depts.length, iconName: 'building' }) +
        UI.statCard({ label: 'Active', value: sf.filter((s) => s.status === 'Active').length, iconName: 'check-circle', tone: 'ok' }) + UI.statCard({ label: 'On leave', value: sf.filter((s) => s.status === 'On Leave').length, iconName: 'info', tone: 'warn' }) + '</div>' +
        '<section class="card"><div id="sf-table"></div></section>';
      $('#add-sf').addEventListener('click', () => staffForm());
      new UI.DataTable($('#sf-table'), {
        rows: () => S().list('staff'), exportName: 'staff', search: ['name', 'empId', 'role', 'department', 'phone'],
        filters: [{ key: 'department', label: 'All departments', options: DEPTS }, { key: 'status', label: 'Any status', options: ['Active', 'On Leave', 'Inactive'] }],
        columns: [
          { label: 'Staff member', key: 'name', render: (s) => who(s.name, s.empId), csvVal: (s) => s.name },
          { label: 'Role', key: 'role' }, { label: 'Department', key: 'department', render: (s) => badge(s.department, 'plain') },
          { label: 'Phone', key: 'phone' }, { label: 'Shift', key: 'shift' }, { label: 'Joined', key: 'joinDate', render: (s) => fmtDate(s.joinDate) },
          { label: 'Status', key: 'status', render: (s) => badge(s.status, statusKind(s.status)) }
        ],
        actions: () => '<button type="button" data-act="edit" aria-label="Edit">' + icon('edit') + '</button><button type="button" class="danger" data-act="delete" aria-label="Delete">' + icon('trash') + '</button>',
        onAction: async (a, s) => { if (a === 'edit') return staffForm(s); if (await UI.confirm({ title: 'Delete staff member?', text: 'Remove ' + s.name + ' (' + s.role + ') from the demo directory?' })) { S().remove('staff', s.id); UI.toast('Staff deleted', s.name, 'info'); AMS.refresh(); } }
      });
    }
  };
})(window);
