/** Halaman notifikasi bersama untuk semua peran. */
Layout.init().then(async (user) => {
  const list = UI.$('#list'), pag = UI.$('#pager');
  const state = { page: 1, unread: false };

  function linkFor(n) {
    if (!n.report_code) return null;
    const c = encodeURIComponent(n.report_code);
    if (user.role === 'admin') return UI.url('admin/laporan-detail.html?code=' + c);
    if (user.role === 'petugas') return UI.url('petugas/tugas-detail.html?code=' + c);
    return UI.url('warga/laporan-detail.html?code=' + c);
  }

  async function load() {
    list.innerHTML = UI.loading();
    try {
      const res = await API.notifications({ page: state.page, unread: state.unread ? 1 : '' });
      list.innerHTML = res.data.length ? '<ul class="list">' + res.data.map(n => {
        const href = linkFor(n);
        return `<li class="list-item ${n.read_at ? '' : 'unread'}">
          <span class="ic">${UI.icon('bell')}</span>
          <div class="grow">
            <div class="flex between"><span class="bold">${UI.esc(n.title)}</span><span class="xs muted nowrap">${UI.fmtRel(n.created_at)}</span></div>
            <div class="small">${UI.esc(n.message)}</div>
            <div class="flex mt-1">
              ${href ? `<a class="btn btn-sm" href="${href}" data-open="${n.id}" data-read="${n.read_at ? 1 : 0}">${UI.icon('eye')}Lihat laporan</a>` : ''}
              ${n.read_at ? '<span class="xs muted">Dibaca</span>' : `<button class="btn btn-ghost btn-sm" data-mark="${n.id}">${UI.icon('check')}Tandai dibaca</button>`}
            </div>
          </div></li>`;
      }).join('') + '</ul>' : UI.empty(state.unread ? 'Tidak ada notifikasi yang belum dibaca.' : 'Belum ada notifikasi.', 'bell');
      UI.pagination(pag, res.meta, p => { state.page = p; load(); });
    } catch (e) { list.innerHTML = UI.errorBox(e); }
  }

  list.addEventListener('click', async e => {
    const m = e.target.closest('[data-mark]');
    if (m) { await API.markRead(+m.dataset.mark).catch(UI.handleError); load(); Layout.refreshBell(); return; }
    const o = e.target.closest('[data-open]');
    if (o && o.dataset.read === '0') { e.preventDefault(); await API.markRead(+o.dataset.open).catch(() => {}); location.href = o.href; }
  });
  const markAll = UI.$('#markAll');
  markAll.addEventListener('click', async () => {
    UI.setBusy(markAll, true);
    try { await API.markAllRead(); UI.toast('Semua notifikasi ditandai dibaca.', 'success'); load(); Layout.refreshBell(); } catch (err) { UI.handleError(err); }
    UI.setBusy(markAll, false);
  });
  UI.$$('#seg button').forEach(b => b.addEventListener('click', () => {
    UI.$$('#seg button').forEach(x => x.classList.toggle('active', x === b));
    state.unread = b.dataset.v === 'unread'; state.page = 1; load();
  }));
  load();
});
