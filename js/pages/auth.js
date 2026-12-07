/** Login, registrasi, lupa password, reset password. Halaman ditentukan oleh body[data-page]. */
Layout.init().then(() => {
  const page = document.body.dataset.page;
  const form = UI.$('form');

  function safeNext(role) {
    const next = UI.qs('next');
    // hanya izinkan path relatif di situs sendiri, dan sesuai peran
    if (next && next.startsWith('/') && !next.startsWith('//') && (next.includes('/' + role + '/') || !/\/(warga|petugas|admin)\//.test(next))) return next;
    return UI.url(Auth.dashboardPath(role));
  }

  async function submit(fn) {
    const btn = form.querySelector('[type=submit]');
    UI.clearErrors(form);
    UI.setBusy(btn, true);
    try { await fn(UI.formData(form)); }
    catch (e) { UI.setBusy(btn, false); if (e.errors) UI.showErrors(form, e.errors); UI.handleError(e); }
  }

  if (page === 'login') {
    if (APP_CONFIG.USE_MOCK) {
      const demo = UI.$('#demo');
      demo.classList.remove('hidden');
      demo.addEventListener('click', e => {
        const b = e.target.closest('[data-email]'); if (!b) return;
        form.email.value = b.dataset.email; form.password.value = 'password';
      });
    }
    form.addEventListener('submit', e => {
      e.preventDefault();
      submit(async d => {
        const res = await API.login(d.email, d.password, d.remember);
        Auth.set(res, d.remember);
        location.href = safeNext(res.user.role);
      });
    });
  }

  if (page === 'register') {
    form.addEventListener('submit', e => {
      e.preventDefault();
      submit(async d => {
        const res = await API.register(d);
        Auth.set(res, false);
        UI.toast('Registrasi berhasil. Selamat datang!', 'success');
        setTimeout(() => location.href = UI.url('warga/dashboard.html'), 400);
      });
    });
  }

  if (page === 'forgot') {
    form.addEventListener('submit', e => {
      e.preventDefault();
      submit(async d => {
        if (!/^\S+@\S+\.\S+$/.test(d.email)) throw new ApiError('Periksa isian.', 422, { email: 'Format email tidak valid.' });
        const res = await API.forgotPassword(d.email);
        UI.$('#done').innerHTML = `<div class="alert alert-success">${UI.icon('check')}<div>${UI.esc(res.message)}${res.demo_link ? `<div class="mt-1 small">Mode demo: <a href="${UI.url(res.demo_link)}">buka link reset</a></div>` : ''}</div></div>`;
        form.classList.add('hidden');
      });
    });
  }

  if (page === 'reset') {
    const token = UI.qs('token'), email = UI.qs('email');
    if (!token || !email) { UI.$('#done').innerHTML = UI.errorBox('Link reset tidak valid. Silakan minta link baru.'); form.classList.add('hidden'); return; }
    form.email.value = email;
    form.addEventListener('submit', e => {
      e.preventDefault();
      submit(async d => {
        await API.resetPassword(Object.assign(d, { token, email }));
        UI.toast('Password berhasil diubah. Silakan masuk.', 'success');
        setTimeout(() => location.href = UI.url('login.html'), 600);
      });
    });
  }

  // tombol tampil/sembunyi password
  UI.$$('[data-toggle-pw]').forEach(b => b.addEventListener('click', () => {
    const i = b.parentElement.querySelector('input'); i.type = i.type === 'password' ? 'text' : 'password';
    b.textContent = i.type === 'password' ? 'Tampilkan' : 'Sembunyikan';
  }));
});
