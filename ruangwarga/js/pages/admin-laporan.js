Layout.init().then(async () => {
  const f = UI.$('#filters'), rows = UI.$('#rows'), pag = UI.$('#pager');
  const state = { status: UI.qs('status') || '', category_id: '', region_id: '', q: '', page: 1 };
  f.status.innerHTML = UI.statusOptions(state.status);
  f.category_id.innerHTML = await UI.categoryOptions('', 'Semua kategori', true);
  f.region_id.innerHTML = await UI.regionOptions('');

  async function load() {
    rows.innerHTML = `<tr><td colspan="8">${UI.loading()}</td></tr>`;
    try {
      const res = await API.adminReports(state);
      UI.$('#count').textContent = res.meta.total + ' laporan';
      rows.innerHTML = res.data.length ? res.data.map(r => {
        const href = UI.url('admin/laporan-detail.html?code=' + encodeURIComponent(r.report_code));
        return `<tr>
          <td class="mono small nowrap">${UI.esc(r.report_code)}</td>
          <td><a class="bold" href="${href}">${UI.esc(r.title)}</a><div class="xs muted">oleh ${UI.esc(r.reporter ? r.reporter.name : '-')}</div></td>
          <td class="small">${UI.esc(r.category ? r.category.name : '-')}</td>
          <td class="small">${UI.esc(UI.regionText(r))}</td>
          <td>${UI.badge(r.status)}</td>
          <td class="small">${UI.esc(r.officer_name || '-')}</td>
          <td class="small nowrap">${UI.fmtDate(r.created_at, false)}</td>
          <td class="actions"><a class="btn btn-sm" href="${href}">${r.status === 'submitted' || r.status === 'verified' || r.status === 'under_review' ? 'Tindak lanjuti' : 'Detail'}</a></td></tr>`;
      }).join('') : `<tr><td colspan="8">${UI.empty('Tidak ada laporan dengan filter ini.', 'search')}</td></tr>`;
      UI.pagination(pag, res.meta, p => { state.page = p; load(); });
    } catch (e) { rows.innerHTML = `<tr><td colspan="8">${UI.errorBox(e)}</td></tr>`; }
  }

  const apply = () => { ['status', 'category_id', 'region_id'].forEach(k => state[k] = f[k].value); state.q = f.q.value.trim(); state.page = 1; load(); };
  f.addEventListener('change', e => { if (e.target.name !== 'q') apply(); });
  f.q.addEventListener('input', UI.debounce(apply));
  f.addEventListener('submit', e => { e.preventDefault(); apply(); });
  UI.$('#reset').addEventListener('click', () => { f.reset(); f.status.value = ''; apply(); });

  load();
});
