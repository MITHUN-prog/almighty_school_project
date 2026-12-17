/* ==========================================================================
   Almighty School – admin login page interactions
   Uses AuthDemo (js/auth-demo.js) for the demonstration login.
   ========================================================================== */
(function () {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const form = $('#login-form');
  const userId = $('#user-id');
  const pw = $('#password');
  const remember = $('#remember');
  const alertBox = $('#login-alert');
  const btn = $('#login-btn');
  const card = $('#login-card');

  /* Remembered user ID */
  const savedId = window.AuthDemo.rememberedId();
  if (savedId) { userId.value = savedId; remember.checked = true; }

  /* Show / hide password */
  const toggle = $('#toggle-pw');
  toggle.addEventListener('click', () => {
    const show = pw.type === 'password';
    pw.type = show ? 'text' : 'password';
    toggle.setAttribute('aria-pressed', String(show));
    toggle.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    toggle.innerHTML = window.icon(show ? 'eye-off' : 'eye');
    pw.focus();
  });

  /* Caps lock hint */
  pw.addEventListener('keyup', (e) => { if (e.getModifierState) $('#caps-warn').hidden = !e.getModifierState('CapsLock'); });

  /* Demo credential fill */
  $('#fill-demo').addEventListener('click', () => {
    const u = window.AuthDemo.DEMO_USERS[0];
    userId.value = u.userId; pw.value = u.password;
    clearErrors(); btn.focus();
  });

  function setError(input, el, msg) {
    input.closest('.field').classList.toggle('has-error', !!msg);
    $(el).textContent = msg || '';
  }
  function clearErrors() { setError(userId, '#user-id-error', ''); setError(pw, '#password-error', ''); alertBox.hidden = true; }
  [userId, pw].forEach((i) => i.addEventListener('input', () => { i.closest('.field').classList.remove('has-error'); alertBox.hidden = true; }));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearErrors();
    let bad = false;
    if (!userId.value.trim()) { setError(userId, '#user-id-error', 'Please enter your User ID.'); bad = true; }
    if (!pw.value) { setError(pw, '#password-error', 'Please enter your password.'); bad = true; }
    if (bad) { (userId.value.trim() ? pw : userId).focus(); shake(); return; }

    btn.disabled = true;
    const label = btn.querySelector('.btn__label');
    const original = label.textContent;
    label.textContent = 'Signing in…';
    btn.querySelector('.arrow').outerHTML = '<span class="spinner arrow"></span>';
    try {
      await window.AuthDemo.login(userId.value, pw.value, remember.checked);
      label.textContent = 'Welcome! Opening dashboard…';
      card.classList.add('is-success');
      setTimeout(() => { document.body.classList.add('is-leaving'); }, 350);
      setTimeout(() => { window.location.href = 'admin-dashboard.html'; }, reduceMotion ? 100 : 850);
    } catch (err) {
      alertBox.innerHTML = window.icon('x-circle') + '<span>' + err.message + '</span>';
      alertBox.hidden = false;
      label.textContent = original;
      btn.querySelector('.spinner').outerHTML = window.icon('arrow-right', 'arrow');
      btn.disabled = false;
      shake(); pw.select();
    }
  });
  function shake() { card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake'); }

  /* Forgot password placeholder */
  const dlg = $('#forgot-dialog');
  $('#forgot-link').addEventListener('click', (e) => { e.preventDefault(); dlg.hidden = false; requestAnimationFrame(() => dlg.classList.add('is-open')); $('#forgot-close').focus(); });
  function closeDlg() { dlg.classList.remove('is-open'); setTimeout(() => { dlg.hidden = true; }, 250); $('#forgot-link').focus(); }
  $('#forgot-close').addEventListener('click', closeDlg);
  dlg.addEventListener('click', (e) => { if (e.target === dlg) closeDlg(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !dlg.hidden) closeDlg(); });

  $('#year').textContent = new Date().getFullYear();

  /* Animated particle network in the background */
  const canvas = $('#particles');
  if (canvas && !reduceMotion) {
    const ctx = canvas.getContext('2d');
    let w, h, pts = [];
    function size() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(Math.min(70, (w * h) / 22000));
      pts = Array.from({ length: n }, () => ({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - 0.5) * 0.3, vy: (Math.random() - 0.5) * 0.3, r: Math.random() * 1.6 + 0.6, g: Math.random() < 0.25 }));
    }
    function tick() {
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > w) p.vx *= -1;
        if (p.y < 0 || p.y > h) p.vy *= -1;
        for (let j = i + 1; j < pts.length; j++) {
          const q = pts[j]; const dx = p.x - q.x; const dy = p.y - q.y; const d = dx * dx + dy * dy;
          if (d < 16000) { ctx.strokeStyle = 'rgba(160, 200, 255,' + (0.14 * (1 - d / 16000)) + ')'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); }
        }
        ctx.fillStyle = p.g ? 'rgba(242, 198, 83, .85)' : 'rgba(255, 255, 255, .55)';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      }
      requestAnimationFrame(tick);
    }
    size(); tick();
    let t; window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(size, 150); });
  }
})();
