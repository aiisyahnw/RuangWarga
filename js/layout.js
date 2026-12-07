/**
 * Membangun kerangka halaman berdasarkan atribut <body>:
 *   data-layout = public | auth | app
 *   data-role   = warga | petugas | admin   (khusus app, dipakai untuk guard)
 *   data-nav    = kunci menu aktif
 *   data-title  = judul di topbar
 *   data-root   = prefix path ke root ("" atau "../")
 * Isi halaman ditulis di <div id="content"> lalu dipindahkan ke dalam kerangka.
 */
(function () {
  const C = window.APP_CONFIG;

  const MENUS = {
    warga: [
      { key: 'dashboard', href: 'warga/dashboard.html', icon: 'home', label: 'Dashboard' },
      { key: 'buat', href: 'warga/buat-laporan.html', icon: 'plus', label: 'Buat Laporan' },
      { key: 'laporan', href: 'warga/laporan-saya.html', icon: 'file', label: 'Laporan Saya' },
      { key: 'diikuti', href: 'warga/diikuti.html', icon: 'star', label: 'Laporan Diikuti' },
      { key: 'notifikasi', href: 'warga/notifikasi.html', icon: 'bell', label: 'Notifikasi', badge: true },
      { key: 'profil', href: 'warga/profil.html', icon: 'user', label: 'Profil' }
    ],
    petugas: [
      { key: 'dashboard', href: 'petugas/dashboard.html', icon: 'home', label: 'Dashboard' },
      { key: 'tugas', href: 'petugas/tugas.html', icon: 'clipboard', label: 'Tugas Saya' },
      { key: 'notifikasi', href: 'petugas/notifikasi.html', icon: 'bell', label: 'Notifikasi', badge: true },
      { key: 'profil', href: 'petugas/profil.html', icon: 'user', label: 'Profil' }
    ],
    admin: [
      { key: 'dashboard', href: 'admin/dashboard.html', icon: 'chart', label: 'Dashboard' },
      { key: 'laporan', href: 'admin/laporan.html', icon: 'file', label: 'Manajemen Laporan' },
      { key: 'bukti', href: 'admin/bukti.html', icon: 'clipboard', label: 'Review Bukti' },
      { key: 'pengguna', href: 'admin/pengguna.html', icon: 'users', label: 'Pengguna' },
      { key: 'master', href: 'admin/master.html', icon: 'layers', label: 'Master Data' },
      { key: 'notifikasi', href: 'admin/notifikasi.html', icon: 'bell', label: 'Notifikasi', badge: true },
      { key: 'profil', href: 'admin/profil.html', icon: 'user', label: 'Profil' }
    ]
  };

  const brand = (href) => `<a class="brand" href="${href}"><span class="brand-mark">${UI.icon('pin')}</span>${C.APP_NAME}</a>`;

  function takeContent() {
    const c = document.getElementById('content');
    const frag = document.createDocumentFragment();
    if (c) while (c.firstChild) frag.appendChild(c.firstChild);
    if (c) c.remove();
    return frag;
  }

  async function bellHtml(role) {
    let n = 0;
    try { n = await API.unreadCount(); } catch (e) { /* abaikan */ }
    return { n, html: `<a class="bell" href="${UI.url(role + '/notifikasi.html')}" title="Notifikasi" aria-label="Notifikasi">${UI.icon('bell')}${n ? `<span class="num">${n > 99 ? '99+' : n}</span>` : ''}</a>` };
  }

  const Layout = {
    menus: MENUS,

    async init() {
      const b = document.body;
      const layout = b.dataset.layout || 'public';
      if (layout === 'app') return this.app();
      if (layout === 'auth') return this.auth();
      return this.public();
    },

    async public() {
      const content = takeContent();
      const user = Auth.user();
      const nav = document.body.dataset.nav;
      let right = `<a class="btn btn-ghost" href="${UI.url('login.html')}">Masuk</a><a class="btn btn-primary" href="${UI.url('register.html')}">Daftar</a>`;
      if (user) {
        const bell = await bellHtml(user.role);
        right = `${bell.html}<a class="btn btn-primary" href="${UI.url(Auth.dashboardPath(user.role))}">${UI.icon('home')}Dashboard</a>`;
      }
      document.body.insertAdjacentHTML('afterbegin', `
        <header class="pub-nav"><div class="container">
          ${brand(UI.url('index.html'))}
          <nav class="links">
            <a href="${UI.url('index.html')}" class="${nav === 'beranda' ? 'active' : ''}">Beranda</a>
            <a href="${UI.url('laporan.html')}" class="${nav === 'laporan' ? 'active' : ''}">Jelajah Laporan</a>
          </nav>
          <div class="actions">${right}</div>
        </div></header>
        <main id="page"></main>
        <footer class="pub-footer"><div class="container flex between flex-wrap">
          <span>© ${new Date().getFullYear()} ${C.APP_NAME} — Kanal pelaporan kerusakan fasilitas umum.</span>
          <span><a href="${UI.url('laporan.html')}">Jelajah laporan</a> · <a href="${UI.url('warga/buat-laporan.html')}">Buat laporan</a></span>
        </div></footer>`);
      document.getElementById('page').appendChild(content);
      return user;
    },

    async auth() {
      const user = Auth.user();
      if (user && document.body.dataset.guest !== 'allow') { location.href = UI.url(Auth.dashboardPath(user.role)); return new Promise(() => {}); }
      const content = takeContent();
      document.body.insertAdjacentHTML('afterbegin', `
        <div class="auth-wrap">
          <aside class="auth-side">
            ${brand(UI.url('index.html'))}
            <div><h2>Lihat kerusakan? Laporkan, pantau, sampai selesai.</h2>
            <p>Setiap laporan punya kode dan riwayat status yang bisa dipantau siapa saja, dari verifikasi sampai bukti perbaikan.</p></div>
            <div class="small" style="opacity:.7">© ${new Date().getFullYear()} ${C.APP_NAME}</div>
          </aside>
          <main class="auth-main"><div class="auth-card" id="page"></div></main>
        </div>`);
      document.getElementById('page').appendChild(content);
      return null;
    },

    async app() {
      const b = document.body;
      const need = b.dataset.role;
      const user = Auth.user();
      if (!user) { Auth.loginRedirect(); return new Promise(() => {}); }
      if (need && user.role !== need) { location.href = UI.url(Auth.dashboardPath(user.role)); return new Promise(() => {}); }

      const content = takeContent();
      const nav = b.dataset.nav;
      const bell = await bellHtml(user.role);
      const items = MENUS[user.role] || [];
      b.insertAdjacentHTML('afterbegin', `
        <div class="app">
          <aside class="sidebar" id="sidebar">
            ${brand(UI.url('index.html'))}
            <div class="role-tag">${C.ROLE_LABELS[user.role] || user.role}</div>
            <ul class="side-menu">
              ${items.map(m => `<li><a href="${UI.url(m.href)}" class="${m.key === nav ? 'active' : ''}">${UI.icon(m.icon)}<span>${m.label}</span>${m.badge && bell.n ? `<span class="count">${bell.n}</span>` : ''}</a></li>`).join('')}
            </ul>
            <div class="side-foot">
              <a href="${UI.url('laporan.html')}">${UI.icon('globe')}Jelajah Laporan Publik</a>
              <a href="#" data-logout>${UI.icon('logout')}Keluar</a>
            </div>
          </aside>
          <div class="main">
            <header class="topbar">
              <button class="btn btn-ghost btn-icon menu-btn" data-menu aria-label="Menu">${UI.icon('menu')}</button>
              <div class="title">${UI.esc(b.dataset.title || '')}</div>
              <div class="right">
                ${bell.html}
                <a class="user-chip" href="${UI.url(user.role + '/profil.html')}" style="color:inherit;text-decoration:none">
                  <span class="avatar">${UI.initials(user.name)}</span>
                  <span class="meta"><span class="nm" data-user-name>${UI.esc(user.name)}</span><br><span class="rl">${C.ROLE_LABELS[user.role]}</span></span>
                </a>
              </div>
            </header>
            <div class="content" id="page"></div>
          </div>
        </div>`);
      document.getElementById('page').appendChild(content);
      UI.$('[data-menu]').addEventListener('click', () => b.classList.toggle('side-open'));
      b.addEventListener('click', e => { if (b.classList.contains('side-open') && !e.target.closest('.sidebar') && !e.target.closest('[data-menu]')) b.classList.remove('side-open'); });
      UI.$('[data-logout]').addEventListener('click', e => { e.preventDefault(); Auth.logout(); });
      if (b.dataset.title) document.title = b.dataset.title + ' · ' + C.APP_NAME;
      return user;
    },

    // panggil setelah notifikasi dibaca
    async refreshBell() {
      const user = Auth.user(); if (!user) return;
      const bell = await bellHtml(user.role);
      UI.$$('.bell').forEach(el => el.outerHTML = bell.html);
      UI.$$('.side-menu .count').forEach(el => el.remove());
      if (bell.n) { const a = UI.$('.side-menu a[href$="notifikasi.html"]'); if (a) a.insertAdjacentHTML('beforeend', `<span class="count">${bell.n}</span>`); }
    }
  };

  window.Layout = Layout;
})();
