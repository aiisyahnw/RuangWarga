/** Sesi login (token + user) disimpan di localStorage ("ingat saya") atau sessionStorage. */
(function () {
  const KEY = 'laporfasum_session';
  window.Auth = {
    session() {
      const raw = localStorage.getItem(KEY) || sessionStorage.getItem(KEY);
      try { return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
    },
    token() { const s = this.session(); return s && s.token; },
    user() { const s = this.session(); return s && s.user; },
    role() { const u = this.user(); return u && u.role; },
    set(data, remember) {
      this.clear();
      (remember ? localStorage : sessionStorage).setItem(KEY, JSON.stringify({ token: data.token, user: data.user }));
    },
    updateUser(user) {
      const s = this.session(); if (!s) return;
      s.user = Object.assign({}, s.user, user);
      const store = localStorage.getItem(KEY) ? localStorage : sessionStorage;
      store.setItem(KEY, JSON.stringify(s));
    },
    clear() { localStorage.removeItem(KEY); sessionStorage.removeItem(KEY); },
    dashboardPath(role) { return (role || this.role()) + '/dashboard.html'; },
    loginRedirect() {
      const next = location.pathname + location.search;
      location.href = UI.url('login.html?next=' + encodeURIComponent(next));
    },
    async logout() {
      try { await API.logout(); } catch (e) { /* abaikan */ }
      this.clear();
      location.href = UI.url('login.html');
    }
  };
})();
