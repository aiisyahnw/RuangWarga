Layout.init().then(async () => {
  const f = UI.$('#filters'), body = UI.$('#rows'), pag = UI.$('#pager');
  const state = { status: UI.qs('status') || '', q: '', page: 1 };
  f.status.innerHTML = UI.statusOptions(state.status)
    + `<option value="in_progress,under_review" ${state.status === 'in_progress,under_review' ? 'selected' : ''}>Sedang ditangani (semua tahap)</option>`;

  async function load() {
    body.innerHTML = `<tr><td colspan="6">${UI.loading()}</td></tr>`;
    try {
      const res = await API.myReports(state);
      body.innerHTML = res.data.length ? res.data.map(r => {
        const href = UI.url('warga/laporan-detail.html?code=' + encodeURIComponent(r.report_code));
        return `<tr>
          <td class="mono small nowrap">${UI.esc(r.report_code)}</td>
          <td><a href="${href}" class="bold">${UI.esc(r.title)}</a><div class="xs muted">${UI.esc(UI.regionText(r))}</div></td>
          <td>${UI.esc(r.category ? r.category.name : '-')}</td>
          <td>${UI.badge(r.status)}</td>
          <td class="nowrap small">${UI.fmtDate(r.created_at, false)}</td>
          <td class="actions">${r.status === 'needs_revision' ? `<a class="btn btn-accent btn-sm" href="${UI.url('warga/edit-laporan.html?code=' + encodeURIComponent(r.report_code))}">Revisi</a> ` : ''}<a class="btn btn-sm" href="${href}">Detail</a></td>
        </tr>`;
      }).join('') : `<tr><td colspan="6">${UI.empty(state.status || state.q ? 'Tidak ada laporan dengan filter ini.' : 'Anda belum pernah membuat laporan.', 'file')}</td></tr>`;
      UI.pagination(pag, res.meta, p => { state.page = p; load(); });
    } catch (e) { body.innerHTML = `<tr><td colspan="6">${UI.errorBox(e)}</td></tr>`; }
  }
  f.status.addEventListener('change', () => { state.status = f.status.value; state.page = 1; load(); });
  f.q.addEventListener('input', UI.debounce(() => { state.q = f.q.value.trim(); state.page = 1; load(); }));
  f.addEventListener('submit', e => e.preventDefault());
  load();
});
