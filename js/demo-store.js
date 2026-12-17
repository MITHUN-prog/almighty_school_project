/* ==========================================================================
   Almighty School – DEMO DATA STORE (frontend only)
   --------------------------------------------------------------------------
   • Every record created here is FICTIONAL SAMPLE DATA for demonstration.
     None of it describes real students, staff, fees or results.
   • Data is kept in this browser's localStorage only (key: ams_demo_v1).
   • FUTURE BACKEND: replace the functions in the `api` object below with
     calls to the school's server (fetch('/api/students') …). Every screen in
     the dashboard reads and writes through these functions only, so nothing
     else has to change.
   ========================================================================== */
(function (global) {
  'use strict';

  const KEY = 'ams_demo_v1';
  const VERSION = 5;

  /* ---------- constants ---------- */
  const CLASSES = ['LKG', 'UKG', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  const SECTIONS = ['A', 'B'];
  const SUBJECTS = ['Tamil', 'English', 'Mathematics', 'Science', 'Social Science', 'Computer Science', 'Physical Education', 'Art & Craft'];
  const CORE_SUBJECTS = ['Tamil', 'English', 'Mathematics', 'Science', 'Social Science'];
  const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const PERIODS = [
    { n: 1, t: '09:00 – 09:45' }, { n: 2, t: '09:45 – 10:30' }, { n: 3, t: '10:45 – 11:30' }, { n: 4, t: '11:30 – 12:15' },
    { n: 5, t: '01:00 – 01:45' }, { n: 6, t: '01:45 – 02:30' }, { n: 7, t: '02:45 – 03:30' }
  ];
  const ANNUAL_FEE = { LKG: 18000, UKG: 18000, I: 22000, II: 22000, III: 22000, IV: 24000, V: 24000, VI: 27000, VII: 27000, VIII: 27000, IX: 31000, X: 31000, XI: 36000, XII: 36000 };

  /* ---------- deterministic random (same demo data on every fresh start) ---------- */
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  let R = rng(20261215);
  const pick = (a) => a[Math.floor(R() * a.length)];
  const int = (a, b) => Math.floor(R() * (b - a + 1)) + a;
  const pad = (n, l = 2) => String(n).padStart(l, '0');
  const iso = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const uid = (p) => p + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  // Fictional names used only to make demo screens readable.
  const BOYS = ['Arun', 'Karthik', 'Vignesh', 'Surya', 'Pranav', 'Hari', 'Dinesh', 'Ashwin', 'Gokul', 'Naveen', 'Rahul', 'Sanjay', 'Vishal', 'Aadhav', 'Kavin', 'Nithin', 'Rohit', 'Saran', 'Tharun', 'Yuvan', 'Madhan', 'Bharath', 'Kishore', 'Lokesh', 'Ajay', 'Deepak', 'Mukesh', 'Sabari', 'Jeeva', 'Adithya'];
  const GIRLS = ['Priya', 'Divya', 'Kavya', 'Harini', 'Sneha', 'Swetha', 'Nandhini', 'Keerthana', 'Aishwarya', 'Janani', 'Meena', 'Pooja', 'Sowmya', 'Deepika', 'Yazhini', 'Anitha', 'Lakshmi', 'Monika', 'Abinaya', 'Sangeetha', 'Varsha', 'Ishwarya', 'Kaviya', 'Madhu', 'Nila', 'Oviya', 'Ramya', 'Shalini', 'Tharani', 'Vaishnavi'];
  const PARENTS_M = ['Murugan', 'Senthil', 'Rajesh', 'Kumar', 'Selvam', 'Ganesh', 'Ravi', 'Saravanan', 'Prakash', 'Balaji', 'Mani', 'Ramesh', 'Suresh', 'Anand', 'Velu', 'Siva', 'Kannan', 'Mohan'];
  const PARENTS_F = ['Lakshmi', 'Selvi', 'Revathi', 'Kala', 'Malathi', 'Uma', 'Geetha', 'Vasuki', 'Chitra', 'Jaya'];
  const INITIALS = 'ABGKMNPRSTV'.split('');
  const AREAS = ['Sample Street', 'Demo Nagar', 'Example Colony', 'Test Road', 'Placeholder Layout'];

  function phone() { return '9' + pad(int(0, 99999999), 9).slice(0, 9); }

  /* ---------- seed generation ---------- */
  function seed() {
    R = rng(20261215);
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const yearStart = new Date(today.getMonth() >= 5 ? today.getFullYear() : today.getFullYear() - 1, 5, 3); // June
    const ay = yearStart.getFullYear() + '–' + String(yearStart.getFullYear() + 1).slice(2);

    /* Teachers */
    const teacherNames = [['Revathi', 'F'], ['Senthil Kumar', 'M'], ['Anitha', 'F'], ['Prabhu', 'M'], ['Kalaivani', 'F'], ['Ramesh', 'M'], ['Sumathi', 'F'], ['Jayakumar', 'M'],
      ['Malar', 'F'], ['Vijay', 'M'], ['Deepa', 'F'], ['Saravanan', 'M'], ['Geetha', 'F'], ['Muthu', 'M'], ['Bhuvana', 'F'], ['Karthikeyan', 'M'], ['Shanthi', 'F'], ['Arul', 'M'],
      ['Padma', 'F'], ['Elango', 'M'], ['Vasanthi', 'F'], ['Balu', 'M'], ['Indira', 'F'], ['Gopal', 'M']];
    const tSubjects = ['Tamil', 'English', 'Mathematics', 'Science', 'Social Science', 'Mathematics', 'English', 'Science', 'Tamil', 'Computer Science', 'Social Science', 'Physical Education',
      'Mathematics', 'Science', 'English', 'Tamil', 'Art & Craft', 'Computer Science', 'Social Science', 'Mathematics', 'English', 'Science', 'Tamil', 'Physical Education'];
    const quals = ['M.A., B.Ed.', 'M.Sc., B.Ed.', 'B.Sc., B.Ed.', 'B.A., B.Ed.', 'M.Sc., M.Phil.', 'B.P.Ed.', 'MCA', 'B.F.A.'];
    const teachers = teacherNames.map(([n, g], i) => {
      const sub = tSubjects[i];
      const start = i < 6 ? 4 : i < 14 ? 2 : 0;
      const assigned = [CLASSES[(i * 3 + 2) % 14], CLASSES[(i * 3 + 4) % 14], CLASSES[(i * 3 + 6) % 14]].map((c) => c + '-' + SECTIONS[i % 2]);
      return {
        id: 'T' + pad(i + 1, 3), empId: 'AMS-T' + pad(101 + i, 3), name: (g === 'F' ? 'Mrs. ' : 'Mr. ') + n + ' ' + pick(INITIALS) + '.', gender: g === 'F' ? 'Female' : 'Male',
        subject: sub, classes: assigned.join(', '), qualification: sub === 'Physical Education' ? 'B.P.Ed.' : sub === 'Computer Science' ? 'MCA' : sub === 'Art & Craft' ? 'B.F.A.' : pick(quals.slice(0, 5)),
        phone: phone(), email: n.toLowerCase().replace(/\s/g, '') + '@example.edu', joinDate: iso(new Date(2010 + int(start, 15), int(0, 11), int(1, 28))),
        status: i === 7 ? 'On Leave' : i % 9 === 8 ? 'Part-time' : 'Full-time', experience: int(2, 22)
      };
    });

    /* Classes & sections */
    const classes = [];
    CLASSES.forEach((c, ci) => SECTIONS.forEach((s, si) => {
      const t = teachers[(ci * 2 + si) % teachers.length];
      classes.push({ id: 'C' + c + s, cls: c, section: s, classTeacher: t.id, room: (ci < 2 ? 'KG-' : ci < 7 ? 'P-' : 'S-') + pad(ci * 2 + si + 1), capacity: ci < 2 ? 30 : 40 });
    }));

    /* Students */
    const students = [];
    let adm = 1001;
    CLASSES.forEach((c, ci) => SECTIONS.forEach((s) => {
      const count = int(8, 13);
      for (let k = 0; k < count; k++) {
        const g = R() < 0.5 ? 'Male' : 'Female';
        const first = g === 'Male' ? pick(BOYS) : pick(GIRLS);
        const dad = pick(PARENTS_M);
        const age = 4 + ci;
        const newAdm = R() < 0.08;
        const fee = ANNUAL_FEE[c];
        const paidRatio = R() < 0.62 ? 1 : R() < 0.6 ? 0.5 + R() * 0.3 : R() * 0.4;
        const useMother = R() < 0.25;
        students.push({
          id: 'S' + adm, admNo: 'AMS/' + (newAdm ? yearStart.getFullYear() : yearStart.getFullYear() - int(1, Math.max(1, ci))) + '/' + adm,
          name: first + ' ' + dad.charAt(0) + '.', gender: g, dob: iso(new Date(today.getFullYear() - age - 1, int(0, 11), int(1, 28))),
          cls: c, section: s, roll: k + 1,
          guardian: useMother ? pick(PARENTS_F) : dad, relation: useMother ? 'Mother' : 'Father', occupation: pick(['Business', 'Farmer', 'Teacher', 'Engineer', 'Self-employed', 'Government Service', 'Private Service']),
          phone: phone(), email: first.toLowerCase() + adm + '@example.com', address: int(1, 120) + ', ' + pick(AREAS) + ', Manapparai',
          bloodGroup: pick(['A+', 'B+', 'O+', 'AB+', 'O-', 'B-']),
          status: R() < 0.03 ? 'Inactive' : 'Active', admittedOn: iso(newAdm ? addDays(yearStart, int(-40, 40)) : new Date(yearStart.getFullYear() - int(1, 3), 5, int(1, 20))),
          isNew: newAdm, feeTotal: fee, feePaid: Math.round(fee * paidRatio / 100) * 100
        });
        adm++;
      }
    }));

    /* Fee payments (history derived from paid amounts) */
    const payments = [];
    let rc = 5001;
    students.forEach((st) => {
      let left = st.feePaid;
      const parts = left >= st.feeTotal ? int(1, 3) : int(1, 2);
      for (let p = 0; p < parts && left > 0; p++) {
        const amt = p === parts - 1 ? left : Math.round(left / (parts - p) / 100) * 100;
        const daysSince = Math.max(1, Math.floor((today - yearStart) / 864e5));
        payments.push({ id: 'P' + rc, receipt: 'RC-' + rc, studentId: st.id, amount: amt, date: iso(addDays(yearStart, int(0, daysSince - 1))), mode: pick(['Cash', 'UPI', 'UPI', 'Bank Transfer', 'Cheque']), term: pick(['Term I', 'Term II', 'Term III']) });
        left -= amt; rc++;
      }
    });

    /* Attendance – daily school-wide % for each school day since June, and today's per-student marks */
    const attendanceDaily = [];
    for (let d = new Date(yearStart); d <= today; d = addDays(d, 1)) {
      if (d.getDay() === 0) continue;                                   // Sundays off
      const m = d.getMonth();
      const base = m === 9 || m === 10 ? 89 : m === 11 ? 91 : 93;    // monsoon dip (illustrative)
      attendanceDaily.push({ date: iso(d), pct: Math.min(99, Math.max(80, base + (R() - 0.5) * 7)) });
    }
    const marksToday = {};
    students.forEach((s) => { if (s.status === 'Active') marksToday[s.id] = R() < 0.92 ? 'P' : R() < 0.6 ? 'A' : 'L'; });
    const attendance = { daily: attendanceDaily, marks: { [iso(today)]: marksToday } };

    /* Examinations */
    const exams = [];
    const examDefs = [{ name: 'Quarterly Examination', off: -70, done: true }, { name: 'Half-Yearly Examination', off: 6, done: false }, { name: 'Unit Test III', off: 48, done: false }];
    let eid = 1;
    examDefs.forEach((ex) => CORE_SUBJECTS.forEach((sub, si) => {
      exams.push({ id: 'E' + pad(eid++, 3), name: ex.name, classes: 'I – XII', subject: sub, date: iso(addDays(today, ex.off + si * (si > 1 ? 2 : 1))), time: '10:00 – 12:30', maxMarks: ex.name.indexOf('Unit') === 0 ? 50 : 100, status: ex.done ? 'Completed' : 'Scheduled' });
    }));
    // Marks of the completed exam for classes I–XII
    const marks = {};
    students.forEach((s) => {
      if (CLASSES.indexOf(s.cls) < 2) return;
      const ability = 45 + R() * 50;
      marks[s.id] = {};
      CORE_SUBJECTS.forEach((sub) => { marks[s.id][sub] = Math.max(18, Math.min(100, Math.round(ability + (R() - 0.5) * 26 + (sub === 'Tamil' ? 4 : sub === 'Mathematics' ? -3 : 0)))); });
    });

    /* Timetable */
    const timetable = {};
    const subjFor = (ci) => ci < 2 ? ['English', 'Tamil', 'Mathematics', 'Art & Craft', 'Physical Education', 'English', 'Tamil'] : SUBJECTS;
    classes.forEach((cl, k) => {
      const ci = CLASSES.indexOf(cl.cls);
      const grid = {};
      DAYS.forEach((d, di) => {
        grid[d] = PERIODS.map((p, pi) => {
          if (d === 'Saturday' && pi > 3) return null;
          const subs = subjFor(ci);
          const sub = subs[(pi + di * 2 + k) % subs.length];
          const tList = teachers.filter((t) => t.subject === sub);
          const t = tList.length ? tList[(ci + di) % tList.length] : teachers[0];
          return { subject: sub, teacher: t.id };
        });
      });
      timetable[cl.id] = grid;
    });

    /* Homework */
    const hwTitles = { Tamil: 'Write a short essay', English: 'Grammar worksheet', Mathematics: 'Exercise problems', Science: 'Draw and label the diagram', 'Social Science': 'Map work', 'Computer Science': 'Practice program' };
    const homework = [];
    for (let h = 0; h < 18; h++) {
      const cl = pick(classes.slice(4));
      const sub = pick(Object.keys(hwTitles));
      const given = addDays(today, -int(0, 6));
      const t = teachers.find((x) => x.subject === sub) || teachers[0];
      homework.push({ id: 'H' + pad(h + 1, 3), cls: cl.cls, section: cl.section, subject: sub, title: hwTitles[sub] + ' (sample)', details: 'Demo assignment created for this prototype.', assignedOn: iso(given), dueOn: iso(addDays(given, int(1, 5))), teacher: t.id, status: R() < 0.35 ? 'Reviewed' : 'Open' });
    }

    /* Events */
    const events = [
      { title: 'Half-Yearly Examinations Begin', off: 6, cat: 'Academic', venue: 'All classrooms', time: '10:00 AM' },
      { title: 'Christmas Celebration', off: 9, cat: 'Celebration', venue: 'School Auditorium', time: '10:30 AM' },
      { title: 'Winter Break', off: 12, cat: 'Holiday', venue: '—', time: 'All day' },
      { title: 'Pongal Celebration', off: 29, cat: 'Celebration', venue: 'School Grounds', time: '09:30 AM' },
      { title: 'Annual Sports Day', off: 44, cat: 'Sports', venue: 'School Grounds', time: '08:30 AM' },
      { title: 'Science Exhibition', off: 58, cat: 'Academic', venue: 'Science Block', time: '10:00 AM' },
      { title: 'Parent–Teacher Meeting', off: 18, cat: 'Meeting', venue: 'Respective classrooms', time: '10:00 AM' },
      { title: 'Annual Day', off: 75, cat: 'Celebration', venue: 'School Auditorium', time: '05:30 PM' },
      { title: 'Independence Day', off: -122, cat: 'Celebration', venue: 'School Grounds', time: '08:00 AM' }
    ].map((e, i) => ({ id: 'EV' + pad(i + 1, 3), title: e.title, date: iso(addDays(today, e.off)), time: e.time, venue: e.venue, category: e.cat, description: 'All students and parents are welcome. Contact the school office for details.', public: e.off > 0 && i !== 6 }));

    /* Announcements */
    const announcements = [
      { title: 'Half-yearly examination timetable', body: 'The examination timetable has been shared with all classes. Students should prepare accordingly.', audience: 'All', priority: 'High', off: -1, pub: true, pin: true },
      { title: 'Uniform reminder', body: 'Students are reminded to wear the complete school uniform on all working days.', audience: 'Students', priority: 'Normal', off: -3, pub: true },
      { title: 'Admissions enquiry open', body: 'Admission enquiries for the next academic year are welcome at the school office.', audience: 'Parents', priority: 'Normal', off: -5, pub: true },
      { title: 'Staff meeting on Saturday', body: 'All teaching staff to assemble in the staff room after school hours.', audience: 'Teachers', priority: 'Normal', off: -2, pub: true, priv: true },
      { title: 'Draft: Sports day volunteers', body: 'Looking for parent volunteers for Sports Day. (Draft, not published)', audience: 'Parents', priority: 'Low', off: 0, pub: false }
    ].map((a, i) => ({ id: 'AN' + pad(i + 1, 3), title: a.title, body: a.body, audience: a.audience, priority: a.priority, date: iso(addDays(today, a.off)), published: a.pub, public: a.pub && !a.priv && a.audience !== 'Teachers', pinned: !!a.pin }));

    /* Non-teaching staff */
    const staffDefs = [['Office Administrator', 'Administration'], ['Accountant', 'Accounts'], ['Accounts Assistant', 'Accounts'], ['Librarian', 'Library'], ['Lab Assistant', 'Science Lab'], ['Lab Assistant', 'Computer Lab'],
      ['Receptionist', 'Front Office'], ['Driver', 'Transport'], ['Driver', 'Transport'], ['Driver', 'Transport'], ['Bus Attendant', 'Transport'], ['Security Guard', 'Security'], ['Security Guard', 'Security'],
      ['Housekeeping', 'Maintenance'], ['Housekeeping', 'Maintenance'], ['Electrician', 'Maintenance'], ['Nurse', 'Health Room'], ['Ayah', 'Kindergarten']];
    const staffNames = ['Ravi', 'Kala', 'Mani', 'Jaya', 'Siva', 'Uma', 'Prema', 'Velu', 'Kannan', 'Raja', 'Chitra', 'Murugesan', 'Selvaraj', 'Pushpa', 'Valli', 'Ganesan', 'Sheela', 'Amudha'];
    const staff = staffDefs.map(([role, dept], i) => ({ id: 'ST' + pad(i + 1, 3), empId: 'AMS-S' + pad(201 + i, 3), name: staffNames[i] + ' ' + pick(INITIALS) + '.', role, department: dept, phone: phone(), joinDate: iso(new Date(2012 + int(0, 13), int(0, 11), int(1, 28))), shift: dept === 'Security' ? pick(['Day', 'Night']) : 'Day', status: i === 9 ? 'On Leave' : 'Active' }));

    /* Admissions per month (new students by admittedOn) are derived; enquiries are sample counts */
    const notifications = [
      { id: 'N1', icon: 'user-plus', title: 'New admission enquiry', text: 'A parent submitted an enquiry for Class VI (sample).', time: '10 min ago', unread: true },
      { id: 'N2', icon: 'rupee', title: 'Fee payment recorded', text: 'Receipt generated for a Class IX student (sample).', time: '1 hour ago', unread: true },
      { id: 'N3', icon: 'cal-check', title: 'Attendance submitted', text: 'Class V-A attendance was submitted (sample).', time: '2 hours ago', unread: true },
      { id: 'N4', icon: 'exam', title: 'Exam schedule published', text: 'Half-yearly timetable is now visible to classes.', time: 'Yesterday', unread: false },
      { id: 'N5', icon: 'megaphone', title: 'Announcement published', text: 'Uniform reminder sent to students.', time: '3 days ago', unread: false }
    ];

    const settings = {
      schoolName: 'The Almighty Matriculation School', location: 'Manapparai, Tamil Nadu', academicYear: ay, years: [ay, (yearStart.getFullYear() - 1) + '–' + String(yearStart.getFullYear()).slice(2)],
      phone: '[Add phone number]', email: 'almightyschooltrichy@gmail.com', address: 'Viralimalai - Manapparai Rd, Anna Nagar, Manapparai, Tamil Nadu 621306', principal: "[Principal's Name]",
      workingDays: 'Monday – Saturday', schoolHours: '09:00 AM – 03:30 PM', currency: '₹', attendanceAlert: 85
    };

    return { version: VERSION, seededAt: iso(today), yearStart: iso(yearStart), settings, students, teachers, staff, classes, payments, attendance, exams, marks, timetable, homework, events, announcements, notifications };
  }

  /* ---------- persistence ---------- */
  let db = null;
  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) { const parsed = JSON.parse(raw); if (parsed && parsed.version === VERSION) { db = parsed; ensureToday(); return db; } }
    } catch (e) { /* storage blocked or corrupt – fall back to fresh seed */ }
    db = seed(); save(); return db;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* storage full or blocked: keep in memory */ } }
  function ensureToday() {
    // Keep the demo "alive": if opened on a later day, add today's attendance at a plausible level.
    const t = iso(new Date());
    if (!db.attendance.marks[t]) {
      const m = {};
      db.students.forEach((s) => { if (s.status === 'Active') m[s.id] = Math.random() < 0.92 ? 'P' : 'A'; });
      db.attendance.marks[t] = m;
      if (!db.attendance.daily.find((d) => d.date === t) && new Date().getDay() !== 0) db.attendance.daily.push({ date: t, pct: 92 });
      save();
    }
  }

  /* ---------- API (swap for real backend calls later) ---------- */
  const api = {
    get db() { return db || load(); },
    load, save,
    reset() { try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ } db = seed(); save(); return db; },
    list(col) { return api.db[col]; },
    find(col, id) { return api.db[col].find((r) => r.id === id); },
    create(col, rec) { rec.id = rec.id || uid(col.slice(0, 2).toUpperCase()); api.db[col].unshift(rec); save(); return rec; },
    update(col, id, patch) { const r = api.find(col, id); if (r) { Object.assign(r, patch); save(); } return r; },
    remove(col, id) { const list = api.db[col]; const i = list.findIndex((r) => r.id === id); if (i > -1) { list.splice(i, 1); save(); return true; } return false; },
    uid, iso, addDays,
    CLASSES, SECTIONS, SUBJECTS, CORE_SUBJECTS, DAYS, PERIODS, ANNUAL_FEE
  };

  global.AMSStore = api;
})(window);
