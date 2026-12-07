Layout.init().then(async () => {
  const C = APP_CONFIG;
  const root = UI.$('#detail');
  const code = UI.qs('code');
  const aHref = c => UI.url('admin/laporan-detail.html?code=' + encodeURIComponent(c));
  let r;

  async function reload() {
    try { r = await API.adminReport(code); render(); }
    catch (e) { root.innerHTML = UI.errorBox(e); }
  }

  function actionButtons() {
    if (r.deleted_at) return `<button class="btn" data-act="restore">${UI.icon('restore')}Pulihkan</button>`;
    const del = `<button class="btn btn-ghost" data-act="delete" title="Hapus (soft delete)">${UI.icon('trash')}</button>`;
    if (r.status !== 'submitted') return del;
    const canRevise = r.resubmission_count < C.MAX_RESUBMIT;
    return `<button class="btn btn-primary" data-act="verify">${UI.icon('check')}Verifikasi</button>
      <button class="btn" data-act="revise" ${canRevise ? '' : 'disabled title="Kesempatan revisi pelapor sudah habis"'}>${UI.icon('edit')}Minta Revisi</button>
      <button class="btn" data-act="duplicate">${UI.icon('copy')}Tandai Duplikat</button>
      <button class="btn btn-outline-danger" data-act="reject">${UI.icon('x')}Tolak</button>${del}`;
  }

  function assignPanel() {
    const can = !r.deleted_at && ['verified', 'in_progress'].includes(r.status);
    const cur = r.assignment;
    let html = `<div class="card"><div class="card-head"><h3>Penugasan</h3></div><div class="card-body">`;
    if (cur) html += `<div class="section-title">Petugas aktif</div><div class="flex mb-2"><span class="avatar">${UI.initials(cur.officer.name)}</span><div><div class="bold">${UI.esc(cur.officer.name)}</div><div class="xs muted">Sejak ${UI.fmtDate(cur.assigned_at)}</div></div></div>`;
    if (can) {
      html += `<form id="assignForm" novalidate>
        <div class="field"><label class="req" for="officer_id">${cur ? 'Ganti ke petugas' : 'Pilih petugas'}</label>
          <select class="select" name="officer_id" id="officer_id"><option value="">Memuat…</option></select>
          <div class="flex mt-1" style="gap:1rem">
            <label class="check small"><input type="checkbox" id="fRegion" checked>Sesuai wilayah</label>
            <label class="check small"><input type="checkbox" id="fAvail" checked>Hanya yang tersedia</label></div></div>
        <div class="field"><label for="notes">Catatan untuk petugas</label><textarea class="textarea" name="notes" id="notes" style="min-height:80px" placeholder="Opsional"></textarea></div>
        <button class="btn btn-primary btn-block" type="submit">${UI.icon('send')}${cur ? 'Ganti Petugas' : 'Tugaskan'}</button>
        <p class="xs muted mt-1 mb-0">Hanya satu penugasan aktif per laporan. Mengganti petugas akan menonaktifkan penugasan sebelumnya.</p>
      </form>`;
    } else if (!cur) {
      html += `<p class="small muted mb-0">${r.status === 'submitted' ? 'Verifikasi laporan terlebih dahulu sebelum menugaskan petugas.' : 'Penugasan tidak tersedia untuk status ini.'}</p>`;
    } else if (r.status === 'under_review') html += '<p class="small muted mb-0">Penggantian petugas tidak tersedia saat bukti sedang direview.</p>';
    html += '</div>';
    if (r.assignments.length) {
      html += `<div class="card-foot"><div class="section-title">Riwayat penugasan</div><ul class="list">` + r.assignments.map(a => `
        <li style="padding:.35rem 0" class="small"><div class="flex between"><span class="bold">${UI.esc(a.officer.name)}</span>${a.is_active ? '<span class="badge b-green">Aktif</span>' : '<span class="badge b-gray plain">Selesai/dicabut</span>'}</div>
        <div class="xs muted">${UI.fmtDate(a.assigned_at)} · oleh ${UI.esc(a.assigner)}</div>${a.notes ? `<div class="xs">“${UI.esc(a.notes)}”</div>` : ''}</li>`).join('') + '</ul></div>';
    }
    return html + '</div>';
  }

  function render() {
    document.title = r.report_code + ' · Admin';
    root.innerHTML = `
      <a class="back-link" href="${UI.url('admin/laporan.html')}">${UI.icon('back')}Manajemen Laporan</a>
      ${ReportView.header(r, actionButtons())}
      ${r.deleted_at ? `<div class="alert alert-danger mb-2">${UI.icon('trash')}<div>Laporan ini dihapus pada ${UI.fmtDate(r.deleted_at)} dan tidak tampil di publik.</div></div>` : ''}
      ${r.status === 'submitted' && r.resubmission_count ? `<div class="alert alert-info mb-2">${UI.icon('info')}<div>Ini kiriman ulang ke-${r.resubmission_count} dari pelapor.</div></div>` : ''}
      ${ReportView.duplicateAlert(r, o => aHref(o.report_code))}
      <div class="split">
        <div class="stack">
          <div class="card"><div class="card-head"><h3>Foto kerusakan</h3><span class="small muted">${r.images.length} foto</span></div><div class="card-body">${UI.gallery(r.images)}</div></div>
          <div class="card"><div class="card-head"><h3>Detail laporan</h3></div><div class="card-body">${ReportView.description(r)}<hr>${ReportView.info(r, { reporterContact: true })}</div></div>
          <div class="card" id="bukti"><div class="card-head"><h3>Bukti penyelesaian</h3><span class="small muted">${UI.icon('shield')} Foto privat</span></div>
            <div class="card-body">${r.evidences.length ? r.evidences.map(e => ReportView.evidenceItem(e, { reviewActions: !r.deleted_at, showOfficer: true })).join('') : '<p class="muted mb-0">Belum ada bukti dari petugas.</p>'}</div></div>
          <div class="card"><div class="card-head"><h3>Timeline status</h3></div><div class="card-body">${UI.timeline(r.histories)}</div></div>
        </div>
        <div class="stack">
          ${assignPanel()}
          ${ReportView.mapCard(r)}
        </div>
      </div>`;
    ReportView.mountMap(r);
    if (UI.$('#assignForm')) initAssign();
    if (location.hash === '#bukti') setTimeout(() => UI.$('#bukti').scrollIntoView({ behavior: 'smooth' }), 100);
  }

  async function initAssign() {
    const form = UI.$('#assignForm'), sel = form.officer_id, fr = UI.$('#fRegion'), fa = UI.$('#fAvail');
    async function loadOfficers() {
      sel.innerHTML = '<option value="">Memuat…</option>';
      const list = await API.officers({ region_id: fr.checked ? r.region_id : '', available: fa.checked ? 1 : '' });
      const curId = r.assignment && r.assignment.officer.id;
      sel.innerHTML = list.length
        ? '<option value="">Pilih petugas</option>' + list.map(o => `<option value="${o.id}" ${o.id === curId ? 'disabled' : ''}>${UI.esc(o.name)} — ${UI.esc(o.region ? o.region.name : '')} · ${o.active_tasks} tugas aktif${o.is_available ? '' : ' (tidak tersedia)'}${o.id === curId ? ' (saat ini)' : ''}</option>`).join('')
        : '<option value="">Tidak ada petugas yang cocok — ubah filter</option>';
    }
    fr.addEventListener('change', loadOfficers); fa.addEventListener('change', loadOfficers);
    await loadOfficers();
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const d = UI.formData(form); const btn = form.querySelector('[type=submit]');
      UI.clearErrors(form);
      if (!d.officer_id) { UI.showErrors(form, { officer_id: 'Pilih petugas.' }); return; }
      if (r.assignment && !(await UI.confirm('Ganti petugas?', `Penugasan <strong>${UI.esc(r.assignment.officer.name)}</strong> akan dinonaktifkan.`))) return;
      UI.setBusy(btn, true);
      try { await API.assign(r.report_code, d.officer_id, d.notes); UI.toast('Petugas ditugaskan.', 'success'); reload(); }
      catch (err) { UI.setBusy(btn, false); if (err.errors) UI.showErrors(form, err.errors); UI.handleError(err); }
    });
  }

  // ---------- modal aksi status ----------
  const noteField = (label, required, value) => `<form novalidate><div class="field"><label class="${required ? 'req' : ''}" for="note">${label}</label><textarea class="textarea" name="note" id="note">${UI.esc(value || '')}</textarea></div></form>`;

  async function statusAction(act) {
    const cfg = {
      verify: { title: 'Verifikasi laporan', body: `<p>Laporan dinyatakan valid dan siap ditugaskan ke petugas.</p>${noteField('Catatan (opsional)', false)}`, confirm: 'Verifikasi' },
      revise: { title: 'Minta revisi', body: `<p class="small muted">Pelapor bisa mengedit dan mengirim ulang (sisa ${C.MAX_RESUBMIT - r.resubmission_count} kesempatan).</p>${noteField('Apa yang perlu diperbaiki?', true)}`, confirm: 'Kirim permintaan revisi' },
      reject: { title: 'Tolak laporan', body: noteField('Alasan penolakan', true), confirm: 'Tolak laporan', danger: true }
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

  async function duplicateAction() {
    let chosen = null;
    await UI.modal({
      title: 'Tandai sebagai duplikat', size: 'lg', confirmText: 'Tandai duplikat',
      body: `<form novalidate>
        <div class="field" data-field="duplicate_of_id"><label class="req">Cari laporan asli</label>
          <input class="input" name="q" placeholder="Ketik kode atau judul…" autocomplete="off">
          <div id="dupResults" class="mt-1" style="max-height:260px;overflow:auto;border:1px solid var(--c-border);border-radius:8px"></div></div>
        <div class="field"><label class="req" for="note">Catatan</label><textarea class="textarea" name="note" id="note" style="min-height:70px">Laporan ini sudah pernah dilaporkan sebelumnya.</textarea></div>
      </form>`,
      onOpen: el => {
        const inp = el.querySelector('[name=q]'), box = el.querySelector('#dupResults');
        const search = async () => {
          box.innerHTML = UI.loading();
          const list = await API.searchReportsForDuplicate(inp.value.trim(), r.report_code);
          box.innerHTML = list.length ? list.map(x => `<label class="list-item" style="cursor:pointer;padding:.6rem .8rem"><input type="radio" name="dup" value="${x.id}" style="margin-top:4px">
            <div class="grow"><div class="bold small">${UI.esc(x.title)}</div><div class="xs muted">${UI.esc(x.report_code)} · ${UI.esc(x.category ? x.category.name : '')} · ${UI.esc(UI.regionText(x))}</div></div>${UI.badge(x.status)}</label>`).join('') : UI.empty('Tidak ditemukan.', 'search');
        };
        inp.addEventListener('input', UI.debounce(search, 300));
        box.addEventListener('change', e => { if (e.target.name === 'dup') chosen = +e.target.value; });
        inp.value = (r.title.split(' ').slice(0, 2).join(' '));
        search();
      },
      onConfirm: async el => {
        if (!chosen) { UI.showErrors(el.querySelector('form'), { duplicate_of_id: 'Pilih laporan asli.' }); return false; }
        await API.changeStatus(r.report_code, 'duplicate', { note: el.querySelector('[name=note]').value.trim(), duplicate_of_id: chosen });
        UI.toast('Laporan ditandai duplikat.', 'success'); reload();
      }
    });
  }

  async function reviewAction(id, approve) {
    await UI.modal({
      title: approve ? 'Setujui bukti' : 'Tolak bukti', danger: !approve, confirmText: approve ? 'Setujui & selesaikan laporan' : 'Tolak bukti',
      body: `<p class="small muted">${approve ? 'Laporan akan berstatus Selesai.' : 'Laporan kembali ke status Sedang Ditangani dan petugas diminta mengirim bukti baru.'}</p>
        <form novalidate><div class="field"><label class="${approve ? '' : 'req'}" for="review_notes">Catatan review</label><textarea class="textarea" name="review_notes" id="review_notes"></textarea></div></form>`,
      onConfirm: async el => {
        await API.reviewEvidence(id, approve, el.querySelector('[name=review_notes]').value.trim());
        UI.toast(approve ? 'Bukti disetujui. Laporan selesai.' : 'Bukti ditolak.', 'success'); reload();
      }
    });
  }

  root.addEventListener('click', async e => {
    const a = e.target.closest('[data-act]');
    if (a) {
      const act = a.dataset.act;
      if (act === 'duplicate') return duplicateAction();
      if (act === 'delete') {
        if (await UI.confirm('Hapus laporan?', 'Laporan akan disembunyikan (soft delete) dan bisa dipulihkan.', { danger: true, confirmText: 'Hapus' })) {
          try { await API.deleteReport(r.report_code); UI.toast('Laporan dihapus.', 'success'); reload(); } catch (err) { UI.handleError(err); }
        }
        return;
      }
      if (act === 'restore') { try { await API.restoreReport(r.report_code); UI.toast('Laporan dipulihkan.', 'success'); reload(); } catch (err) { UI.handleError(err); } return; }
      return statusAction(act);
    }
    const ap = e.target.closest('[data-approve]'), rj = e.target.closest('[data-reject]');
    if (ap) reviewAction(+ap.dataset.approve, true);
    if (rj) reviewAction(+rj.dataset.reject, false);
  });

  if (!code) { root.innerHTML = UI.errorBox('Kode laporan tidak ada di URL.'); return; }
  reload();
});
