/* ==========================================================================
   Almighty School – DEMONSTRATION LOGIN (frontend only)
   --------------------------------------------------------------------------
   ⚠ THIS IS NOT SECURE AUTHENTICATION.
   The demo credentials live in this public file and the "session" is just a
   flag in the browser's storage. Anyone can read or bypass it. It exists only
   so the dashboard prototype can be demonstrated.

   FUTURE BACKEND: replace AuthDemo.login() with a request to the school's
   server, e.g.
       const res = await fetch('/api/auth/login', { method: 'POST',
         headers: { 'Content-Type': 'application/json' },
         body: JSON.stringify({ userId, password }), credentials: 'include' });
   and let the server set an httpOnly session cookie. Replace getSession()
   and logout() with calls to /api/auth/me and /api/auth/logout.
   ========================================================================== */
(function (global) {
  'use strict';

  const SESSION_KEY = 'ams_demo_session';
  const REMEMBER_KEY = 'ams_demo_remember_id';

  // Demo-only account, shown openly on the login page.
  const DEMO_USERS = [
    { userId: 'admin', password: 'almighty@2026', name: 'School Administrator', role: 'Administrator', initials: 'SA' }
  ];

  function store(remember) { return remember ? localStorage : sessionStorage; }

  const AuthDemo = {
    DEMO_USERS,

    /** Simulates a network login. Resolves with the user or rejects with a message. */
    login(userId, password, remember) {
      return new Promise((resolve, reject) => {
        setTimeout(() => {
          const user = DEMO_USERS.find((u) => u.userId.toLowerCase() === String(userId).trim().toLowerCase() && u.password === password);
          if (!user) { reject(new Error('Incorrect User ID or password. Use the demo credentials shown below the form.')); return; }
          const session = { userId: user.userId, name: user.name, role: user.role, initials: user.initials, at: Date.now(), demo: true };
          try {
            store(remember).setItem(SESSION_KEY, JSON.stringify(session));
            if (remember) localStorage.setItem(REMEMBER_KEY, user.userId); else localStorage.removeItem(REMEMBER_KEY);
          } catch (e) { /* storage blocked: session lasts for this page only */ }
          resolve(session);
        }, 900);
      });
    },

    getSession() {
      try {
        const raw = sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(SESSION_KEY);
        return raw ? JSON.parse(raw) : null;
      } catch (e) { return null; }
    },

    rememberedId() { try { return localStorage.getItem(REMEMBER_KEY) || ''; } catch (e) { return ''; } },

    logout() {
      try { sessionStorage.removeItem(SESSION_KEY); localStorage.removeItem(SESSION_KEY); } catch (e) { /* ignore */ }
    },

    /** Call at the top of protected pages. Redirects to the login page when no demo session exists. */
    guard(loginPage) {
      const s = AuthDemo.getSession();
      if (!s) { global.location.replace(loginPage || 'admin-login.html'); return null; }
      return s;
    }
  };

  global.AuthDemo = AuthDemo;
})(window);
