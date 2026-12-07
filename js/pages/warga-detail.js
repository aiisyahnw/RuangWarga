Layout.init().then(async () => {
  const C = APP_CONFIG;
  const root = UI.$('#detail');
  const code = UI.qs('code');
  let r;
  try { r = await API.myReport(code); }
  catch (e) {
    // bukan laporan milik sendiri (mis. dari notifikasi laporan yang diikuti) -> buka halaman publik
    if (e.status === 404 && code) { location.replace(UI.url('laporan-detail.html?code=' + encodeURIComponent(code))); return; }
    root.innerHTML = UI.errorBox(e); return;
  }
  const left = C.MAX_RESUBMIT - r.resubmission_count;
  const lastNote = r.histories.filter(h => h.note && h.changer && h.changer.role === 'admin').pop();

  let revisePanel = '';
  if (r.status === 'needs_revision') {
    revisePanel = `<div class="card highlight mb-2"><div class="card-body">
      <div class="flex between flex-wrap">
        <div><div class="bold">Laporan Anda perlu direvisi</div>
        <div class="small muted">Sisa kesempatan kirim ulang: <strong>${left}</strong> dari ${C.MAX_RESUBMIT}</div></div>
        ${left > 0 ? `<a class="btn btn-accent" href="${UI.url('warga/edit-laporan.html?code=' + encodeURIComponent(r.report_code))}">${UI.icon('edit')}Edit &amp; Kirim Ulang</a>` : '<span class="badge b-red plain">Kesempatan habis</span>'}
      </div>
      ${lastNote ? `<div class="note mt-1" style="background:#fff8ef;border-left:3px solid var(--c-accent);padding:.6rem .8rem;border-radius:0 6px 6px 0"><strong>Catatan admin:</strong> ${UI.esc(lastNote.note)}</div>` : ''}
    </div></div>`;
  } else if (['rejected', 'duplicate'].includes(r.status) && lastNote) {
    revisePanel = `<div class="alert ${r.status === 'rejected' ? 'alert-danger' : 'alert-info'} mb-2">${UI.icon('info')}<div><strong>Catatan admin:</strong> ${UI.esc(lastNote.note)}</div></div>`;
  }

  root.innerHTML = `
    <a class="back-link" href="${UI.url('warga/laporan-saya.html')}">${UI.icon('back')}Laporan Saya</a>
    ${ReportView.header(r, `<a class="btn" href="${UI.url('laporan-detail.html?code=' + encodeURIComponent(r.report_code))}">${UI.icon('globe')}Halaman publik</a>`)}
    ${revisePanel}
    ${ReportView.duplicateAlert(r, o => UI.url('laporan-detail.html?code=' + encodeURIComponent(o.report_code)))}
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
