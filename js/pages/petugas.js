/** Halaman petugas: dashboard, daftar tugas, detail tugas + kirim bukti. body[data-page] menentukan bagian yang jalan. */
Layout.init().then(async (user) => {
  const page = document.body.dataset.page;
  const taskHref = a => UI.url('petugas/tugas-detail.html?id=' + a.id);

  function lastEvBadge(ev) { return ev ? UI.reviewBadge(ev.review_status) : '<span class="xs muted">Belum ada bukti</span>'; }

  // ================= DASHBOARD =================
  if (page === 'dashboard') {
    try {
      const [s, tasks] = await Promise.all([API.officerSummary(), API.myAssignments({ scope: 'active', per_page: 5 })]);
      const sw = UI.$('#avail');
      sw.checked = !!s.officer.is_available;
      const label = () => UI.$('#availLabel').textContent = sw.checked ? 'Tersedia menerima tugas' : 'Tidak tersedia';
      label();
      sw.addEventListener('change', async () => {
        sw.disabled = true;
        try { await API.setAvailability(sw.checked); label(); UI.toast(sw.checked ? 'Status: tersedia.' : 'Status: tidak tersedia.', 'success'); }
        catch (e) { sw.checked = !sw.checked; UI.handleError(e); }
        sw.disabled = false;
      });
      UI.$('#stats').innerHTML = [
        UI.statCard('Tugas aktif', s.active, 'indigo', UI.url('petugas/tugas.html')),
        UI.statCard('Menunggu review', s.waiting_review, 'cyan', UI.url('petugas/tugas.html')),
        UI.statCard('Perlu kirim ulang', s.need_resend, 'red', UI.url('petugas/tugas.html')),
        UI.statCard('Selesai', s.completed, 'green', UI.url('petugas/tugas.html?scope=history'))
      ].join('');
      UI.$('#profile').innerHTML = `<dl class="kv">
        <dt>Nama</dt><dd>${UI.esc(user.name)}</dd>
        <dt>NIP</dt><dd class="mono">${UI.esc(s.officer.employee_number)}</dd>
        <dt>Unit kerja</dt><dd>${UI.esc(s.officer.work_unit)}</dd>
        <dt>Wilayah</dt><dd>${UI.esc(s.officer.region ? s.officer.region.name : '-')}</dd></dl>`;
      UI.$('#tasks').innerHTML = tasks.data.length ? '<ul class="list">' + tasks.data.map(a => `
        <li class="list-item ${a.last_evidence && a.last_evidence.review_status === 'rejected' && a.report.status === 'in_progress' ? 'unread' : ''}">
          <span class="ic">${UI.icon('clipboard')}</span>
          <div class="grow"><a class="bold" href="${taskHref(a)}">${UI.esc(a.report.title)}</a>
            <div class="small muted">${UI.esc(a.report.report_code)} · ${UI.esc(UI.regionText(a.report))}</div>
            <div class="mt-1 flex flex-wrap">${UI.badge(a.report.status)} ${lastEvBadge(a.last_evidence)}</div></div>
          <a class="btn btn-sm" href="${taskHref(a)}">Buka</a></li>`).join('') + '</ul>' : UI.empty('Tidak ada tugas aktif.', 'clipboard');
    } catch (e) { UI.handleError(e); }
  }

  // ================= DAFTAR TUGAS =================
  if (page === 'tugas') {
    const state = { scope: UI.qs('scope') === 'history' ? 'history' : 'active', page: 1 };
    const rows = UI.$('#rows'), pag = UI.$('#pager');
    const tabs = UI.$$('#tabs button');
    async function load() {
      tabs.forEach(b => b.classList.toggle('active', b.dataset.scope === state.scope));
      rows.innerHTML = `<tr><td colspan="6">${UI.loading()}</td></tr>`;
      try {
        const res = await API.myAssignments(state);
        rows.innerHTML = res.data.length ? res.data.map(a => `<tr>
          <td class="mono small nowrap">${UI.esc(a.report.report_code)}</td>
          <td><a class="bold" href="${taskHref(a)}">${UI.esc(a.report.title)}</a><div class="xs muted">${UI.esc(a.report.category ? a.report.category.name : '')}</div></td>
          <td class="small">${UI.esc(UI.regionText(a.report))}${a.report.address ? `<div class="xs muted">${UI.esc(a.report.address)}</div>` : ''}</td>
          <td class="small" style="max-width:220px">${UI.esc(a.notes || '-')}</td>
          <td class="small nowrap">${UI.fmtDate(a.assigned_at)}</td>
          <td>${UI.badge(a.report.status)}<div class="mt-1">${lastEvBadge(a.last_evidence)}</div>${!a.is_active ? '<div class="xs muted mt-1">Penugasan dicabut</div>' : ''}</td>
        </tr>`).join('') : `<tr><td colspan="6">${UI.empty(state.scope === 'active' ? 'Tidak ada tugas aktif.' : 'Belum ada riwayat tugas.', 'clipboard')}</td></tr>`;
        UI.pagination(pag, res.meta, p => { state.page = p; load(); });
      } catch (e) { rows.innerHTML = `<tr><td colspan="6">${UI.errorBox(e)}</td></tr>`; }
    }
    tabs.forEach(b => b.addEventListener('click', () => { state.scope = b.dataset.scope; state.page = 1; load(); }));
    load();
  }

  // ================= DETAIL TUGAS =================
  if (page === 'tugas-detail') {
    const root = UI.$('#detail');
    const id = UI.qs('id') || UI.qs('code');
    async function render() {
      let a;
      try { a = await API.assignment(id); } catch (e) { root.innerHTML = UI.errorBox(e); return; }
      const r = a.report;
      const canSubmit = a.is_active && r.status === 'in_progress';
      const last = a.evidences[0];
      let formNote = '';
      if (last && last.review_status === 'rejected') formNote = `<div class="alert alert-danger mb-2">${UI.icon('alert')}<div>Bukti sebelumnya ditolak: <strong>${UI.esc(last.review_notes || '')}</strong>. Silakan kirim bukti baru.</div></div>`;

      root.innerHTML = `
        <a class="back-link" href="${UI.url('petugas/tugas.html')}">${UI.icon('back')}Tugas Saya</a>
        ${ReportView.header(r, `<a class="btn btn-primary" target="_blank" rel="noopener" href="${MapUI.gmapsUrl(r.latitude, r.longitude)}">${UI.icon('external')}Buka di Google Maps</a>`)}
        ${!a.is_active ? `<div class="alert alert-warning mb-2">${UI.icon('info')}<div>Penugasan ini sudah tidak aktif.</div></div>` : ''}
        <div class="split">
          <div class="stack">
            <div class="card"><div class="card-head"><h3>Catatan penugasan</h3><span class="small muted">dari ${UI.esc(a.assigner)} · ${UI.fmtDate(a.assigned_at)}</span></div>
              <div class="card-body">${a.notes ? `<p class="mb-0" style="white-space:pre-line">${UI.esc(a.notes)}</p>` : '<p class="muted mb-0">Tidak ada catatan.</p>'}</div></div>
            <div class="card"><div class="card-head"><h3>Detail laporan</h3></div><div class="card-body">${ReportView.description(r)}<hr>${ReportView.info(r, { officer: false })}<hr><div class="section-title">Foto kerusakan</div>${UI.gallery(r.images)}</div></div>
            ${canSubmit ? `<div class="card" id="evForm"><div class="card-head"><h3>Kirim bukti penyelesaian</h3></div><div class="card-body">
              ${formNote}
              <form id="evidenceForm" novalidate>
                <div class="field"><label class="req" for="action_description">Deskripsi tindakan</label>
                  <textarea class="textarea" id="action_description" name="action_description" placeholder="Contoh: Menambal lubang dengan aspal dingin seluas 1,5 m²…"></textarea></div>
                <div class="field" data-field="images"><label class="req">Foto bukti</label><div id="evUploader"></div>
                  <div class="hint">Foto bukti disimpan privat dan hanya dapat dilihat admin dan petugas.</div></div>
                <button class="btn btn-primary" type="submit" data-busy-text="Mengirim…">${UI.icon('send')}Kirim bukti</button>
              </form></div></div>` : ''}
            <div class="card"><div class="card-head"><h3>Riwayat kiriman bukti</h3><span class="small muted">${a.evidences.length} kiriman</span></div>
              <div class="card-body">${a.evidences.length ? a.evidences.map(e => ReportView.evidenceItem(e)).join('') : '<p class="muted mb-0">Belum ada bukti yang dikirim.</p>'}</div></div>
          </div>
          <div class="stack">
            <div class="card"><div class="card-body"><div class="section-title">Status</div>${UI.badge(r.status)}
              ${r.status === 'under_review' ? '<p class="small muted mt-1 mb-0">Bukti sedang direview admin.</p>' : ''}</div></div>
            ${ReportView.mapCard(r)}
            <div class="card"><div class="card-head"><h3>Riwayat status</h3></div><div class="card-body">${UI.timeline(r.histories)}</div></div>
          </div>
        </div>`;
      ReportView.mountMap(r);

      if (canSubmit) {
        const form = UI.$('#evidenceForm');
        const up = Uploader.create(UI.$('#evUploader'));
        form.addEventListener('submit', async e => {
          e.preventDefault();
          const btn = form.querySelector('[type=submit]');
          UI.clearErrors(form);
          const d = UI.formData(form); d.images = up.getNew();
          if (!(await UI.confirm('Kirim bukti penyelesaian?', 'Status laporan akan berubah menjadi "Review Bukti" dan admin akan meninjau kiriman Anda.'))) return;
          UI.setBusy(btn, true);
          try { await API.submitEvidence(a.id, d); UI.toast('Bukti terkirim.', 'success'); render(); window.scrollTo({ top: 0 }); }
          catch (err) { UI.setBusy(btn, false); if (err.errors) UI.showErrors(form, err.errors); UI.handleError(err); }
        });
      }
    }
    render();
  }
});
