/**
 * Detail laporan untuk admin. Alurnya cuma tiga langkah:
 *  1. Laporan baru  -> Verifikasi atau Tolak
 *  2. Terverifikasi -> Tugaskan petugas
 *  3. Review Bukti  -> Setujui (Selesai) atau Tolak (petugas kirim ulang)
 */
Layout.init().then(async () => {
  const root = UI.$('#detail');
  const code = UI.qs('code');
  let r;

  async function reload() {
    try { r = await API.adminReport(code); render(); }
    catch (e) { root.innerHTML = UI.errorBox(e); }
  }

  function actionButtons() {
    if (r.status !== 'submitted') return '';
    return `<button class="btn btn-primary" data-act="verify">${UI.icon('check')}Verifikasi</button>
      <button class="btn btn-outline-danger" data-act="reject">${UI.icon('x')}Tolak</button>`;
  }

  // Petunjuk singkat langkah berikutnya untuk admin
  function nextStep() {
    const msg = {
      submitted: 'Periksa foto dan lokasi, lalu <strong>Verifikasi</strong> atau <strong>Tolak</strong> laporan ini.',
      verified: 'Laporan sudah valid. <strong>Tugaskan petugas</strong> di panel kanan.',
      under_review: 'Petugas sudah mengirim bukti. <strong>Cek bukti</strong> di bawah, lalu setujui atau tolak.'
    }[r.status];
    return msg ? `<div class="alert alert-info mb-2">${UI.icon('info')}<div>${msg}</div></div>` : '';
  }

  function assignPanel() {
    const cur = r.assignment;
    const can = ['verified', 'in_progress'].includes(r.status);
    let html = `<div class="card"><div class="card-head"><h3>Petugas</h3></div><div class="card-body">`;
    if (cur) html += `<div class="flex mb-2"><span class="avatar">${UI.initials(cur.officer.name)}</span><div><div class="bold">${UI.esc(cur.officer.name)}</div><div class="xs muted">Ditugaskan ${UI.fmtDate(cur.assigned_at)}</div></div></div>`;
    if (can) {
      html += `<form id="assignForm" novalidate>
        <div class="field"><label class="req" for="officer_id">${cur ? 'Ganti petugas' : 'Pilih petugas'}</label>
          <select class="select" name="officer_id" id="officer_id"><option value="">Memuat…</option></select></div>
        <div class="field"><label for="notes">Catatan untuk petugas</label><textarea class="textarea" name="notes" id="notes" style="min-height:80px" placeholder="Opsional"></textarea></div>
        <button class="btn btn-primary btn-block" type="submit">${UI.icon('send')}${cur ? 'Ganti Petugas' : 'Tugaskan'}</button>
      </form>`;
    } else if (!cur) {
      html += `<p class="small muted mb-0">${r.status === 'submitted' ? 'Verifikasi laporan dulu sebelum menugaskan petugas.' : 'Tidak ada petugas.'}</p>`;
    }
    return html + '</div></div>';
  }

  function render() {
    document.title = r.report_code + ' · Admin';
    root.innerHTML = `
      <a class="back-link" href="${UI.url('admin/laporan.html')}">${UI.icon('back')}Laporan</a>
      ${ReportView.header(r, actionButtons())}
      ${nextStep()}
      <div class="split">
        <div class="stack">
          <div class="card"><div class="card-head"><h3>Foto kerusakan</h3><span class="small muted">${r.images.length} foto</span></div><div class="card-body">${UI.gallery(r.images)}</div></div>
          <div class="card"><div class="card-head"><h3>Detail laporan</h3></div><div class="card-body">${ReportView.description(r)}<hr>${ReportView.info(r, { reporterContact: true })}</div></div>
          <div class="card" id="bukti"><div class="card-head"><h3>Bukti penyelesaian</h3></div>
            <div class="card-body">${r.evidences.length ? r.evidences.map(e => ReportView.evidenceItem(e, { reviewActions: true, showOfficer: true })).join('') : '<p class="muted mb-0">Belum ada bukti dari petugas.</p>'}</div></div>
          <div class="card"><div class="card-head"><h3>Riwayat status</h3></div><div class="card-body">${UI.timeline(r.histories)}</div></div>
        </div>
        <div class="stack">
          ${assignPanel()}
          ${ReportView.mapCard(r)}
        </div>
      </div>`;
    ReportView.mountMap(r);
    if (UI.$('#assignForm')) initAssign();
    if (location.hash === '#bukti' || r.status === 'under_review') setTimeout(() => UI.$('#bukti').scrollIntoView({ behavior: 'smooth' }), 100);
  }

  async function initAssign() {
    const form = UI.$('#assignForm'), sel = form.officer_id;
    const list = await API.officers({});
    const curId = r.assignment && r.assignment.officer.id;
    // petugas di wilayah yang sama dengan laporan ditaruh paling atas
    const regionIds = (r.region_path || []).map(x => x.id);
    list.sort((a, b) => (regionIds.includes(b.region_id) ? 1 : 0) - (regionIds.includes(a.region_id) ? 1 : 0));
    sel.innerHTML = list.length
      ? '<option value="">Pilih petugas</option>' + list.map(o => `<option value="${o.id}" ${o.id === curId ? 'disabled' : ''}>${UI.esc(o.name)} — ${UI.esc(o.region ? o.region.name : '-')} · ${o.active_tasks} tugas aktif${o.id === curId ? ' (saat ini)' : ''}</option>`).join('')
      : '<option value="">Belum ada petugas. Tambahkan di menu Petugas.</option>';

    form.addEventListener('submit', async e => {
      e.preventDefault();
      const d = UI.formData(form); const btn = form.querySelector('[type=submit]');
      UI.clearErrors(form);
      if (!d.officer_id) { UI.showErrors(form, { officer_id: 'Pilih petugas.' }); return; }
      if (r.assignment && !(await UI.confirm('Ganti petugas?', `Tugas <strong>${UI.esc(r.assignment.officer.name)}</strong> untuk laporan ini akan dicabut.`))) return;
      UI.setBusy(btn, true);
      try { await API.assign(r.report_code, d.officer_id, d.notes); UI.toast('Petugas ditugaskan.', 'success'); reload(); }
      catch (err) { UI.setBusy(btn, false); if (err.errors) UI.showErrors(form, err.errors); UI.handleError(err); }
    });
  }

  const noteField = (label, required) => `<form novalidate><div class="field"><label class="${required ? 'req' : ''}" for="note">${label}</label><textarea class="textarea" name="note" id="note"></textarea></div></form>`;

  async function statusAction(act) {
    const cfg = {
      verify: { title: 'Verifikasi laporan', body: `<p>Laporan dinyatakan valid. Setelah ini, tugaskan petugas.</p>${noteField('Catatan (opsional)', false)}`, confirm: 'Verifikasi' },
      reject: { title: 'Tolak laporan', body: `<p class="small muted">Contoh: laporan tidak jelas, bukan fasilitas umum, sudah pernah dilaporkan, atau di luar kewenangan.</p>${noteField('Alasan penolakan', true)}`, confirm: 'Tolak laporan', danger: true }
    }[act];
    await UI.modal({
      title: cfg.title, body: cfg.body, confirmText: cfg.confirm, danger: cfg.danger,
      onConfirm: async el => {
        const note = el.querySelector('[name=note]').value.trim();
        await API.changeStatus(r.report_code, act, { note });
        UI.toast('Status laporan diperbarui.', 'success'); reload();
      }
    });
  }

  async function reviewAction(id, approve) {
    await UI.modal({
      title: approve ? 'Setujui bukti' : 'Tolak bukti', danger: !approve, confirmText: approve ? 'Setujui & selesaikan' : 'Tolak bukti',
      body: `<p class="small muted">${approve ? 'Laporan akan berstatus Selesai.' : 'Laporan kembali ke Sedang Ditangani dan petugas diminta mengirim bukti baru.'}</p>
        <form novalidate><div class="field"><label class="${approve ? '' : 'req'}" for="review_notes">Catatan</label><textarea class="textarea" name="review_notes" id="review_notes"></textarea></div></form>`,
      onConfirm: async el => {
        await API.reviewEvidence(id, approve, el.querySelector('[name=review_notes]').value.trim());
        UI.toast(approve ? 'Bukti disetujui. Laporan selesai.' : 'Bukti ditolak.', 'success'); reload();
      }
    });
  }

  root.addEventListener('click', e => {
    const a = e.target.closest('[data-act]');
    if (a) return statusAction(a.dataset.act);
    const ap = e.target.closest('[data-approve]'), rj = e.target.closest('[data-reject]');
    if (ap) reviewAction(+ap.dataset.approve, true);
    if (rj) reviewAction(+rj.dataset.reject, false);
  });

  if (!code) { root.innerHTML = UI.errorBox('Kode laporan tidak ada di URL.'); return; }
  reload();
});
