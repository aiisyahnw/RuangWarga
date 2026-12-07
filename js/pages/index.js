Layout.init().then(async () => {
  const stats = UI.$('#stats'), latest = UI.$('#latest');
  try {
    const [s, list] = await Promise.all([API.publicStats(), API.reports({ per_page: 6 })]);
    stats.innerHTML = [
      UI.statCard('Total laporan', s.total),
      UI.statCard('Selesai ditangani', s.completed, 'green'),
      UI.statCard('Sedang diproses', s.processing, 'indigo'),
      UI.statCard('Menunggu verifikasi', s.waiting, 'amber')
    ].join('');
    latest.innerHTML = list.data.length
      ? list.data.map(r => UI.reportCard(r, UI.url('laporan-detail.html?code=' + encodeURIComponent(r.report_code)))).join('')
      : UI.empty('Belum ada laporan.');
  } catch (e) { latest.innerHTML = UI.errorBox(e); }
});
