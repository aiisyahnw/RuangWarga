Layout.init().then(async () => {
  const C = APP_CONFIG;
  const hbars = (rows) => {
    const max = Math.max(1, ...rows.map(r => r.value));
    return '<div class="hbars">' + rows.map(r => `<div class="hbar"><span class="lbl" title="${UI.esc(r.label)}">${UI.esc(r.label)}</span><span class="trk"><span class="fill" style="width:${(r.value / max) * 100}%;display:block"></span></span><span class="val">${r.value}</span></div>`).join('') + '</div>';
  };

  try {
    const s = await API.adminStats();
    const link = st => UI.url('admin/laporan.html?status=' + st);
    UI.$('#stats').innerHTML = Object.entries(C.STATUSES).map(([k, v]) => UI.statCard(v.label, s.by_status[k], v.color, link(k))).join('');
    UI.$('#total').textContent = s.total + ' laporan aktif';
    UI.$('#byCat').innerHTML = hbars(s.by_category);
    UI.$('#byRegion').innerHTML = hbars(s.by_region);

    UI.$('#queue').innerHTML = s.queue.length ? '<ul class="list">' + s.queue.map(r => `
      <li class="list-item"><span class="ic" style="background:var(--s-amber-bg);color:var(--s-amber-fg)">${UI.icon('file')}</span>
        <div class="grow"><a class="bold" href="${UI.url('admin/laporan-detail.html?code=' + encodeURIComponent(r.report_code))}">${UI.esc(r.title)}</a>
        <div class="small muted">${UI.esc(r.report_code)} · ${UI.esc(r.category ? r.category.name : '')} · ${UI.fmtRel(r.created_at)}</div></div></li>`).join('') + '</ul>'
      : UI.empty('Tidak ada laporan yang menunggu verifikasi.', 'check');
    UI.$('#evq').innerHTML = s.evidence_queue.length ? '<ul class="list">' + s.evidence_queue.map(e => `
      <li class="list-item"><span class="ic" style="background:var(--s-cyan-bg);color:var(--s-cyan-fg)">${UI.icon('clipboard')}</span>
        <div class="grow"><a class="bold" href="${UI.url('admin/laporan-detail.html?code=' + encodeURIComponent(e.report.report_code))}#bukti">${UI.esc(e.report.title)}</a>
        <div class="small muted">${UI.esc(e.officer.name)} · ${UI.fmtRel(e.created_at)}</div></div></li>`).join('') + '</ul>'
      : UI.empty('Tidak ada bukti yang perlu dicek.', 'check');
    UI.$('#evCount').textContent = s.evidence_pending;
  } catch (e) { UI.handleError(e); }
});
