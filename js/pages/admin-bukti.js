Layout.init().then(async () => {
  const rows = UI.$('#rows'), pag = UI.$('#pager');
  let page = 1;
  async function load() {
    rows.innerHTML = `<tr><td colspan="6">${UI.loading()}</td></tr>`;
    try {
      const res = await API.pendingEvidences({ page });
      UI.$('#count').textContent = res.meta.total + ' menunggu';
      rows.innerHTML = res.data.length ? res.data.map(e => {
        const href = UI.url('admin/laporan-detail.html?code=' + encodeURIComponent(e.report.report_code)) + '#bukti';
        return `<tr>
          <td class="mono small nowrap">${UI.esc(e.report.report_code)}</td>
          <td><a class="bold" href="${href}">${UI.esc(e.report.title)}</a><div class="xs muted">${UI.esc(UI.regionText(e.report))}</div></td>
          <td class="small">${UI.esc(e.officer.name)}</td>
          <td class="small" style="max-width:280px">${UI.esc(e.action_description.length > 90 ? e.action_description.slice(0, 90) + '…' : e.action_description)}<div class="xs muted">${e.images_count} foto</div></td>
          <td class="small nowrap">${UI.fmtDate(e.created_at)}<div class="xs muted">${UI.fmtRel(e.created_at)}</div></td>
          <td class="actions"><a class="btn btn-primary btn-sm" href="${href}">Review</a></td></tr>`;
      }).join('') : `<tr><td colspan="6">${UI.empty('Semua bukti sudah direview.', 'check')}</td></tr>`;
      UI.pagination(pag, res.meta, p => { page = p; load(); });
    } catch (e) { rows.innerHTML = `<tr><td colspan="6">${UI.errorBox(e)}</td></tr>`; }
  }
  load();
});
