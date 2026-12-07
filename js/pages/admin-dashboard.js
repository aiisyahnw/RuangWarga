Layout.init().then(async () => {
  const C = APP_CONFIG;
  const hbars = (rows) => {
    const max = Math.max(1, ...rows.map(r => r.value));
    return '<div class="hbars">' + rows.map(r => `<div class="hbar"><span class="lbl" title="${UI.esc(r.label)}">${UI.esc(r.label)}</span><span class="trk"><span class="fill" style="width:${(r.value / max) * 100}%;display:block"></span></span><span class="val">${r.value}</span></div>`).join('') + '</div>';
  };
  const vbars = (rows) => {
    const max = Math.max(1, ...rows.map(r => r.value));
    return '<div class="vbars">' + rows.map(r => `<div class="vbar"><span class="val">${r.value}</span><span class="fill" style="height:${(r.value / max) * 80}%"></span><span class="lbl">${UI.esc(r.label)}</span></div>`).join('') + '</div>';
  };
  const HEX = { amber: '#c98a00', orange: '#d4621c', blue: '#2b6fd6', red: '#c8372d', gray: '#7b878b', indigo: '#5b49c9', cyan: '#138a9c', green: '#1f8a4c' };

  try {
    const s = await API.adminStats();
    const link = st => UI.url('admin/laporan.html?status=' + st);
    UI.$('#stats').innerHTML = Object.entries(C.STATUSES).map(([k, v]) => UI.statCard(v.label, s.by_status[k], v.color, link(k))).join('');
    UI.$('#total').textContent = s.total + ' laporan aktif';
    UI.$('#dist').innerHTML = '<div class="stackbar">' + Object.entries(C.STATUSES).map(([k, v]) => s.by_status[k] ? `<span title="${v.label}: ${s.by_status[k]}" style="width:${s.by_status[k] / Math.max(1, s.total) * 100}%;background:${HEX[v.color]}"></span>` : '').join('') + '</div>';
    UI.$('#byCat').innerHTML = hbars(s.by_category);
    UI.$('#byRegion').innerHTML = hbars(s.by_region);
    UI.$('#byMonth').innerHTML = vbars(s.by_month);

    UI.$('#queue').innerHTML = s.queue.length ? '<ul class="list">' + s.queue.map(r => `
      <li class="list-item"><span class="ic" style="background:var(--s-amber-bg);color:var(--s-amber-fg)">${UI.icon('file')}</span>
        <div class="grow"><a class="bold" href="${UI.url('admin/laporan-detail.html?code=' + encodeURIComponent(r.report_code))}">${UI.esc(r.title)}</a>
        <div class="small muted">${UI.esc(r.report_code)} · ${UI.esc(r.category ? r.category.name : '')} · ${UI.fmtRel(r.created_at)}${r.resubmission_count ? ' · <strong>kiriman ulang</strong>' : ''}</div></div></li>`).join('') + '</ul>'
      : UI.empty('Tidak ada laporan yang menunggu verifikasi.', 'check');
    UI.$('#evq').innerHTML = s.evidence_queue.length ? '<ul class="list">' + s.evidence_queue.map(e => `
      <li class="list-item"><span class="ic" style="background:var(--s-cyan-bg);color:var(--s-cyan-fg)">${UI.icon('clipboard')}</span>
        <div class="grow"><a class="bold" href="${UI.url('admin/laporan-detail.html?code=' + encodeURIComponent(e.report.report_code))}#bukti">${UI.esc(e.report.title)}</a>
        <div class="small muted">${UI.esc(e.officer.name)} · ${UI.fmtRel(e.created_at)}</div></div></li>`).join('') + '</ul>'
      : UI.empty('Tidak ada bukti yang menunggu review.', 'check');
    UI.$('#evCount').textContent = s.evidence_pending;
  } catch (e) { UI.handleError(e); }
});
