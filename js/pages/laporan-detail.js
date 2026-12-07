Layout.init().then(async (user) => {
  const root = UI.$('#detail');
  const code = UI.qs('code');
  if (!code) { root.innerHTML = UI.errorBox('Kode laporan tidak ada di URL.'); return; }
  const pubHref = r => UI.url('laporan-detail.html?code=' + encodeURIComponent(r.report_code));

  let r;
  try { r = await API.report(code); }
  catch (e) { root.innerHTML = UI.empty(e.status === 404 ? 'Laporan tidak ditemukan.' : e.message, 'search'); return; }
  document.title = r.title + ' · ' + APP_CONFIG.APP_NAME;

  // Publik: catatan internal & nama pengubah status disembunyikan
  const histories = (r.histories || []).map(h => Object.assign({}, h, { note: null, changer: null }));
  const isOwner = user && r.reporter && r.reporter.id === user.id;

  function followBtn() {
    if (isOwner) return `<a class="btn" href="${UI.url('warga/laporan-detail.html?code=' + encodeURIComponent(r.report_code))}">${UI.icon('eye')}Lihat di dashboard</a>`;
    if (!user) return `<a class="btn btn-accent" href="${UI.url('login.html?next=' + encodeURIComponent(location.pathname + location.search))}">${UI.icon('star')}Ikuti laporan</a>`;
    return r.is_followed
      ? `<button class="btn" id="followBtn" data-busy-text="…">${UI.icon('check')}Mengikuti</button>`
      : `<button class="btn btn-accent" id="followBtn" data-busy-text="…">${UI.icon('star')}Ikuti laporan</button>`;
  }

  function render() {
    root.innerHTML = `
      <a class="back-link" href="${UI.url('laporan.html')}">${UI.icon('back')}Kembali ke daftar</a>
      ${ReportView.header(r)}
      ${ReportView.duplicateAlert(r, pubHref)}
      <div class="split">
        <div class="stack">
          <div class="card"><div class="card-head"><h3>Foto kerusakan</h3><span class="small muted">${r.images.length} foto</span></div><div class="card-body">${UI.gallery(r.images)}</div></div>
          <div class="card"><div class="card-head"><h3>Deskripsi</h3></div><div class="card-body">${ReportView.description(r)}<hr>${ReportView.info(r, { officer: false })}</div></div>
          <div class="card"><div class="card-head"><h3>Riwayat status</h3></div><div class="card-body">${UI.timeline(histories)}</div></div>
        </div>
        <div class="stack">
          <div class="card"><div class="card-body">
            <div class="section-title">Status saat ini</div>
            <div class="mb-2">${UI.badge(r.status)}</div>
            <div id="followBox">${followBtn()}</div>
            <p class="small muted mt-1 mb-0"><span id="fcount">${r.followers_count}</span> orang mengikuti laporan ini. Pengikut mendapat notifikasi setiap status berubah.</p>
          </div></div>
          ${ReportView.mapCard(r)}
        </div>
      </div>`;
    ReportView.mountMap(r);
    bindFollow();
  }

  function bindFollow() {
    const btn = UI.$('#followBtn'); if (!btn) return;
    btn.addEventListener('click', async () => {
      UI.setBusy(btn, true);
      try {
        if (r.is_followed) { await API.unfollow(r.report_code); r.is_followed = false; r.followers_count--; UI.toast('Berhenti mengikuti laporan.'); }
        else { await API.follow(r.report_code); r.is_followed = true; r.followers_count++; UI.toast('Anda mengikuti laporan ini.', 'success'); }
        UI.$('#followBox').innerHTML = followBtn(); UI.$('#fcount').textContent = r.followers_count; bindFollow();
      } catch (e) { UI.setBusy(btn, false); UI.handleError(e); }
    });
  }
  render();
});
