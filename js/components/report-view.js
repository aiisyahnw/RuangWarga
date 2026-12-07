/** Potongan tampilan detail laporan yang dipakai ulang di halaman publik, warga, petugas, dan admin. */
(function () {
  window.ReportView = {
    header(r, extra) {
      return `<div class="page-head">
        <div>
          <div class="flex flex-wrap" style="gap:.5rem;margin-bottom:.4rem"><span class="mono small muted">${UI.esc(r.report_code)}</span>${UI.badge(r.status)}<span class="tag">${UI.esc(r.category ? r.category.name : '-')}</span>${r.deleted_at ? '<span class="badge b-red plain">Dihapus</span>' : ''}</div>
          <h1>${UI.esc(r.title)}</h1>
          <p>Dilaporkan ${UI.fmtDate(r.created_at)}${r.reporter ? ' oleh ' + UI.esc(r.reporter.name) : ''}</p>
        </div>
        <div class="flex flex-wrap">${extra || ''}</div>
      </div>`;
    },

    info(r, opts) {
      opts = opts || {};
      const path = (r.region_path || []).map(x => UI.esc(x.name)).join(' › ');
      return `<dl class="kv">
        <dt>Kategori</dt><dd>${UI.esc(r.category ? r.category.name : '-')}</dd>
        <dt>Wilayah</dt><dd>${path || '-'}</dd>
        <dt>Alamat</dt><dd>${UI.esc(r.address || '-')}</dd>
        <dt>Koordinat</dt><dd class="mono small">${(+r.latitude).toFixed(6)}, ${(+r.longitude).toFixed(6)}</dd>
        ${opts.reporterContact && r.reporter ? `<dt>Pelapor</dt><dd>${UI.esc(r.reporter.name)}<div class="small muted">${UI.esc(r.reporter.email || '')}${r.reporter.phone ? ' · ' + UI.esc(r.reporter.phone) : ''}</div></dd>` : ''}
        ${opts.officer !== false && r.assignment ? `<dt>Petugas</dt><dd>${UI.esc(r.assignment.officer.name)}</dd>` : ''}
        <dt>Kirim ulang</dt><dd>${r.resubmission_count || 0} dari ${APP_CONFIG.MAX_RESUBMIT} kali</dd>
        <dt>Diperbarui</dt><dd>${UI.fmtDate(r.updated_at)}</dd>
      </dl>`;
    },

    description(r) {
      return `<p style="white-space:pre-line" class="mb-0">${UI.esc(r.description)}</p>`;
    },

    duplicateAlert(r, href) {
      if (!r.duplicate_of) return '';
      return `<div class="alert alert-info mb-2">${UI.icon('copy')}<div>Laporan ini ditandai duplikat dari <a href="${href(r.duplicate_of)}"><strong>${UI.esc(r.duplicate_of.report_code)}</strong> — ${UI.esc(r.duplicate_of.title)}</a>.</div></div>`;
    },

    mapCard(r) {
      return `<div class="card"><div class="card-head"><h3>Lokasi</h3><a class="btn btn-sm" target="_blank" rel="noopener" href="${MapUI.gmapsUrl(r.latitude, r.longitude)}">${UI.icon('external')}Google Maps</a></div>
        <div class="card-body"><div class="map" id="map"></div>${r.address ? `<div class="coords">${UI.icon('pin')} ${UI.esc(r.address)}</div>` : ''}</div></div>`;
    },

    mountMap(r) { const el = document.getElementById('map'); if (el) MapUI.viewer(el, r.latitude, r.longitude, r.title); },

    evidenceItem(e, opts) {
      opts = opts || {};
      return `<div class="evidence" data-ev="${e.id}">
        <div class="head"><div class="flex flex-wrap">${UI.reviewBadge(e.review_status)}<span class="small muted">Dikirim ${UI.fmtDate(e.created_at)}${opts.showOfficer && e.officer ? ' oleh ' + UI.esc(e.officer.name) : ''}</span></div></div>
        <p class="mb-1" style="white-space:pre-line">${UI.esc(e.action_description)}</p>
        ${UI.gallery(e.images, 'Tanpa foto bukti.')}
        ${e.review_notes ? `<div class="alert ${e.review_status === 'rejected' ? 'alert-danger' : 'alert-success'} mt-1">${UI.icon(e.review_status === 'rejected' ? 'alert' : 'check')}<div><strong>Catatan review${e.reviewer ? ' (' + UI.esc(e.reviewer) + ')' : ''}:</strong> ${UI.esc(e.review_notes)}<div class="xs">${UI.fmtDate(e.reviewed_at)}</div></div></div>` : ''}
        ${opts.reviewActions && e.review_status === 'pending' ? `<div class="flex mt-1"><button class="btn btn-primary btn-sm" data-approve="${e.id}">${UI.icon('check')}Setujui</button><button class="btn btn-outline-danger btn-sm" data-reject="${e.id}">${UI.icon('x')}Tolak</button></div>` : ''}
      </div>`;
    }
  };
})();
