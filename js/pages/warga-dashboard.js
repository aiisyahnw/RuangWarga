Layout.init().then(async (user) => {
  UI.$('#hello').textContent = 'Halo, ' + user.name.split(' ')[0];
  const C = APP_CONFIG;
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

    const rev = UI.$('#revisi');
    if (s.needs_revision.length) {
      rev.classList.remove('hidden');
      rev.querySelector('.list').innerHTML = s.needs_revision.map(r => `
        <li class="list-item"><span class="ic" style="background:var(--s-orange-bg);color:var(--s-orange-fg)">${UI.icon('edit')}</span>
          <div class="grow"><div class="bold">${UI.esc(r.title)}</div><div class="small muted">${UI.esc(r.report_code)} · sisa ${C.MAX_RESUBMIT - r.resubmission_count} kesempatan kirim ulang</div></div>
          <a class="btn btn-accent btn-sm" href="${UI.url('warga/laporan-detail.html?code=' + encodeURIComponent(r.report_code))}">Lihat catatan</a></li>`).join('');
    }

    UI.$('#notif').innerHTML = notif.data.length ? '<ul class="list">' + notif.data.map(n => `
      <li class="list-item ${n.read_at ? '' : 'unread'}"><span class="ic">${UI.icon('bell')}</span>
        <div class="grow"><div class="bold small">${UI.esc(n.title)}</div><div class="small">${UI.esc(n.message)}</div><div class="xs muted">${UI.fmtRel(n.created_at)}</div></div></li>`).join('') + '</ul>'
      : UI.empty('Belum ada notifikasi.', 'bell');
  } catch (e) { UI.handleError(e); }
});
