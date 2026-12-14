Layout.init().then(async () => {
  const root = UI.$('#detail');
  const code = UI.qs('code');
  let r;
  try { r = await API.myReport(code); }
  catch (e) {
    // bukan laporan milik sendiri (mis. dari notifikasi laporan yang diikuti) -> buka halaman publik
    if (e.status === 404 && code) { location.replace(UI.url('laporan-detail.html?code=' + encodeURIComponent(code))); return; }
    root.innerHTML = UI.errorBox(e); return;
  }
  const lastNote = r.histories.filter(h => h.note && h.changer && h.changer.role === 'admin').pop();
  const notePanel = r.status === 'rejected' && lastNote
    ? `<div class="alert alert-danger mb-2">${UI.icon('info')}<div><strong>Alasan ditolak:</strong> ${UI.esc(lastNote.note)}</div></div>` : '';

  root.innerHTML = `
    <a class="back-link" href="${UI.url('warga/laporan-saya.html')}">${UI.icon('back')}Laporan Saya</a>
    ${ReportView.header(r, `<a class="btn" href="${UI.url('laporan-detail.html?code=' + encodeURIComponent(r.report_code))}">${UI.icon('globe')}Halaman publik</a>`)}
    ${notePanel}
    <div class="split">
      <div class="stack">
        <div class="card"><div class="card-head"><h3>Foto kerusakan</h3></div><div class="card-body">${UI.gallery(r.images)}</div></div>
        <div class="card"><div class="card-head"><h3>Detail</h3></div><div class="card-body">${ReportView.description(r)}<hr>${ReportView.info(r)}</div></div>
        <div class="card"><div class="card-head"><h3>Riwayat status &amp; catatan</h3></div><div class="card-body">${UI.timeline(r.histories)}</div></div>
      </div>
      <div class="stack">
        <div class="card"><div class="card-body">
          <div class="section-title">Petugas yang ditugaskan</div>
          ${r.assignment ? `<div class="flex"><span class="avatar">${UI.initials(r.assignment.officer.name)}</span><div><div class="bold">${UI.esc(r.assignment.officer.name)}</div><div class="xs muted">Sejak ${UI.fmtDate(r.assignment.assigned_at, false)}</div></div></div>` : '<p class="muted small mb-0">Belum ada petugas.</p>'}
        </div></div>
        ${ReportView.mapCard(r)}
      </div>
    </div>`;
  ReportView.mountMap(r);
});
