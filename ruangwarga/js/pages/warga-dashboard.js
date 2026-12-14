Layout.init().then(async (user) => {
  UI.$('#hello').textContent = 'Halo, ' + user.name.split(' ')[0];
  try {
    const [s, notif] = await Promise.all([API.wargaSummary(), API.notifications({ per_page: 5 })]);
    const link = st => UI.url('warga/laporan-saya.html?status=' + st);
    const b = s.by_status;
    UI.$('#stats').innerHTML = [
      UI.statCard('Total laporan', s.total, null, UI.url('warga/laporan-saya.html')),
      UI.statCard('Terverifikasi', b.verified, 'blue', link('verified')),
      UI.statCard('Sedang ditangani', b.in_progress + b.under_review, 'indigo', link('in_progress,under_review')),
      UI.statCard('Selesai', b.completed, 'green', link('completed'))
    ].join('');

    UI.$('#notif').innerHTML = notif.data.length ? '<ul class="list">' + notif.data.map(n => `
      <li class="list-item ${n.read_at ? '' : 'unread'}"><span class="ic">${UI.icon('bell')}</span>
        <div class="grow"><div class="bold small">${UI.esc(n.title)}</div><div class="small">${UI.esc(n.message)}</div><div class="xs muted">${UI.fmtRel(n.created_at)}</div></div></li>`).join('') + '</ul>'
      : UI.empty('Belum ada notifikasi.', 'bell');
  } catch (e) { UI.handleError(e); }
});
