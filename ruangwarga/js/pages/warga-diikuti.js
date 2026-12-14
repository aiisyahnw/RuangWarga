Layout.init().then(async () => {
  const list = UI.$('#list'), pag = UI.$('#pager');
  let page = 1;
  async function load() {
    list.innerHTML = UI.loading();
    try {
      const res = await API.followed({ page, per_page: 10 });
      list.innerHTML = res.data.length ? '<ul class="list">' + res.data.map(r => `
        <li class="list-item">
          <img src="${UI.esc(r.thumbnail || '')}" alt="" style="width:72px;height:56px;object-fit:cover;border-radius:6px;flex:none;background:#e6ebe9">
          <div class="grow">
            <a class="bold" href="${UI.url('laporan-detail.html?code=' + encodeURIComponent(r.report_code))}">${UI.esc(r.title)}</a>
            <div class="small muted">${UI.esc(r.report_code)} · ${UI.esc(r.category ? r.category.name : '')} · ${UI.esc(UI.regionText(r))}</div>
            <div class="mt-1">${UI.badge(r.status)} <span class="xs muted">diperbarui ${UI.fmtRel(r.updated_at)}</span></div>
          </div>
          <button class="btn btn-sm" data-unfollow="${UI.esc(r.report_code)}">${UI.icon('x')}Berhenti mengikuti</button>
        </li>`).join('') + '</ul>'
        : UI.empty('Anda belum mengikuti laporan apa pun. Buka laporan di halaman Jelajah lalu klik "Ikuti".', 'star');
      UI.pagination(pag, res.meta, p => { page = p; load(); });
    } catch (e) { list.innerHTML = UI.errorBox(e); }
  }
  list.addEventListener('click', async e => {
    const b = e.target.closest('[data-unfollow]'); if (!b) return;
    if (!(await UI.confirm('Berhenti mengikuti?', 'Anda tidak akan menerima notifikasi untuk laporan ini lagi.'))) return;
    try { await API.unfollow(b.dataset.unfollow); UI.toast('Berhenti mengikuti laporan.'); load(); } catch (err) { UI.handleError(err); }
  });
  load();
});
