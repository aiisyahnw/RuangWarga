/** Helper UI bersama: ikon, format, badge, toast, modal, timeline, pagination, galeri, form. */
(function () {
  const C = window.APP_CONFIG;

  const ICONS = {
    home: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8"/>',
    star: '<path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    map: '<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15M15 6v15"/>',
    pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
    edit: '<path d="M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    trash: '<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
    external: '<path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4M12 17h.01"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
    inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
    clipboard: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/>',
    layers: '<path d="m12 2 10 5-10 5L2 7z"/><path d="m2 17 10 5 10-5M2 12l10 5 10-5"/>',
    chart: '<path d="M3 3v18h18"/><path d="M18 17V9M13 17V5M8 17v-3"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    back: '<path d="m12 19-7-7 7-7M19 12H5"/>',
    chevron: '<path d="m9 18 6-6-6-6"/>',
    refresh: '<path d="M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5"/>',
    locate: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/><circle cx="12" cy="12" r="8"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    send: '<path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/>',
    eye: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>',
    briefcase: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/>',
    tag: '<path d="M12 2H2v10l9.29 9.29a1 1 0 0 0 1.41 0l8.59-8.59a1 1 0 0 0 0-1.41z"/><circle cx="7" cy="7" r="1.5"/>',
    globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20"/>',
    restore: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
    power: '<path d="M18.36 6.64a9 9 0 1 1-12.73 0M12 2v10"/>'
  };

  const UI = {
    icon(name, cls) { return `<svg class="i ${cls || ''}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ''}</svg>`; },
    esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); },
    $(sel, root) { return (root || document).querySelector(sel); },
    $$(sel, root) { return Array.from((root || document).querySelectorAll(sel)); },
    root() { return document.body.dataset.root || ''; },
    url(p) { return this.root() + p; },
    qs(k) { return new URLSearchParams(location.search).get(k); },
    debounce(fn, ms) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms || 300); }; },

    fmtDate(iso, withTime) {
      if (!iso) return '-';
      const d = new Date(iso);
      const o = { day: 'numeric', month: 'short', year: 'numeric' };
      if (withTime !== false) { o.hour = '2-digit'; o.minute = '2-digit'; }
      return d.toLocaleString('id-ID', o);
    },
    fmtRel(iso) {
      if (!iso) return '-';
      const s = (Date.now() - new Date(iso).getTime()) / 1000;
      if (s < 60) return 'baru saja';
      if (s < 3600) return Math.floor(s / 60) + ' menit lalu';
      if (s < 86400) return Math.floor(s / 3600) + ' jam lalu';
      if (s < 86400 * 7) return Math.floor(s / 86400) + ' hari lalu';
      return this.fmtDate(iso, false);
    },
    fmtSize(b) { if (b == null) return '-'; if (b < 1024) return b + ' B'; if (b < 1048576) return (b / 1024).toFixed(0) + ' KB'; return (b / 1048576).toFixed(1) + ' MB'; },
    initials(name) { return String(name || '?').split(/\s+/).slice(0, 2).map(s => s[0]).join('').toUpperCase(); },
    regionText(r) { return r && r.region_path ? r.region_path.map(x => x.name).slice(-2).join(', ') : (r && r.region ? r.region.name : '-'); },

    status(s) { return C.STATUSES[s] || { label: s, color: 'gray' }; },
    badge(s) { const st = this.status(s); return `<span class="badge b-${st.color}">${this.esc(st.label)}</span>`; },
    reviewBadge(s) { const st = C.REVIEW_STATUSES[s] || { label: s, color: 'gray' }; return `<span class="badge b-${st.color}">${st.label}</span>`; },
    statusOptions(selected, withAll) {
      return (withAll !== false ? '<option value="">Semua status</option>' : '') +
        Object.entries(C.STATUSES).map(([k, v]) => `<option value="${k}" ${k === selected ? 'selected' : ''}>${v.label}</option>`).join('');
    },

    // ---------- feedback ----------
    toast(msg, type) {
      let box = this.$('.toasts');
      if (!box) { box = document.createElement('div'); box.className = 'toasts'; document.body.appendChild(box); }
      const t = document.createElement('div');
      t.className = 'toast ' + (type || '');
      const ic = { success: 'check', error: 'alert', warning: 'alert' }[type] || 'info';
      t.innerHTML = this.icon(ic) + '<span>' + this.esc(msg) + '</span>';
      box.appendChild(t);
      setTimeout(() => { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; setTimeout(() => t.remove(), 300); }, 3500);
    },
    loading(text) { return `<div class="loading"><span class="spinner"></span>${this.esc(text || 'Memuat…')}</div>`; },
    empty(text, icon) { return `<div class="empty">${this.icon(icon || 'inbox')}<div>${this.esc(text || 'Belum ada data.')}</div></div>`; },
    errorBox(e) { return `<div class="alert alert-danger">${this.icon('alert')}<div>${this.esc(e && e.message ? e.message : e)}</div></div>`; },
    handleError(e) {
      if (!e || e.status !== 422) console.error(e);
      if (e && e.status === 401) { Auth.clear(); Auth.loginRedirect(); return; }
      this.toast(e && e.message ? e.message : 'Terjadi kesalahan.', 'error');
    },
    setBusy(btn, busy) {
      if (!btn) return;
      if (busy) { btn.dataset.html = btn.innerHTML; btn.disabled = true; btn.classList.add('is-busy'); btn.innerHTML = '<span class="spinner"></span>' + (btn.dataset.busyText || 'Memproses…'); }
      else { btn.disabled = false; btn.classList.remove('is-busy'); if (btn.dataset.html) btn.innerHTML = btn.dataset.html; }
    },

    // ---------- modal ----------
    /**
     * UI.modal({ title, body, confirmText, cancelText, danger, size:'lg', onOpen(el), onConfirm(el) })
     * onConfirm boleh async; return false = modal tetap terbuka. Resolve true jika dikonfirmasi.
     */
    modal(opt) {
      return new Promise(resolve => {
        const wrap = document.createElement('div');
        wrap.className = 'modal-backdrop';
        wrap.innerHTML = `<div class="modal ${opt.size || ''}" role="dialog" aria-modal="true">
          <div class="modal-head"><h3>${this.esc(opt.title || '')}</h3><button class="btn btn-ghost btn-icon" data-x aria-label="Tutup">${this.icon('x')}</button></div>
          <div class="modal-body">${opt.body || ''}</div>
          ${opt.hideFooter ? '' : `<div class="modal-foot">
            <button class="btn" data-x>${this.esc(opt.cancelText || 'Batal')}</button>
            ${opt.confirmText === null ? '' : `<button class="btn ${opt.danger ? 'btn-danger' : 'btn-primary'}" data-ok>${this.esc(opt.confirmText || 'Simpan')}</button>`}
          </div>`}</div>`;
        document.body.appendChild(wrap);
        const el = wrap.querySelector('.modal');
        const close = (v) => { wrap.remove(); document.removeEventListener('keydown', onKey); resolve(v); };
        const onKey = (e) => { if (e.key === 'Escape') close(false); };
        document.addEventListener('keydown', onKey);
        wrap.addEventListener('mousedown', e => { if (e.target === wrap) close(false); });
        wrap.querySelectorAll('[data-x]').forEach(b => b.addEventListener('click', () => close(false)));
        const ok = wrap.querySelector('[data-ok]');
        const submit = async () => {
          if (!opt.onConfirm) return close(true);
          UI.setBusy(ok, true);
          try { const r = await opt.onConfirm(el); if (r === false) { UI.setBusy(ok, false); return; } close(true); }
          catch (e) { UI.setBusy(ok, false); if (e && e.errors) UI.showErrors(el, e.errors); UI.handleError(e); }
        };
        if (ok) ok.addEventListener('click', submit);
        const form = el.querySelector('form');
        if (form) form.addEventListener('submit', e => { e.preventDefault(); submit(); });
        if (opt.onOpen) opt.onOpen(el, close);
        const first = el.querySelector('input:not([type=hidden]),select,textarea');
        const f = first || ok; if (f) setTimeout(() => f.focus(), 30);
      });
    },
    confirm(title, message, opt) {
      return this.modal(Object.assign({ title, body: `<p class="mb-0">${message}</p>`, confirmText: 'Ya, lanjutkan' }, opt || {}));
    },

    // ---------- form ----------
    formData(form) {
      const o = {};
      new FormData(form).forEach((v, k) => { o[k] = typeof v === 'string' ? v.trim() : v; });
      this.$$('input[type=checkbox][name]', form).forEach(c => { o[c.name] = c.checked; });
      return o;
    },
    clearErrors(form) {
      this.$$('.err', form).forEach(e => e.remove());
      this.$$('.invalid', form).forEach(e => e.classList.remove('invalid'));
    },
    showErrors(form, errors) {
      this.clearErrors(form);
      Object.entries(errors || {}).forEach(([k, msg]) => {
        const m = Array.isArray(msg) ? msg[0] : msg;
        const input = form.querySelector(`[name="${k}"]`) || form.querySelector(`[data-field="${k}"]`);
        const field = input ? (input.closest('.field') || input.parentElement) : null;
        if (input && input.classList) input.classList.add('invalid');
        if (field) field.insertAdjacentHTML('beforeend', `<div class="err">${this.esc(m)}</div>`);
      });
      const firstErr = form.querySelector('.invalid, .err');
      if (firstErr) firstErr.scrollIntoView({ behavior: 'smooth', block: 'center' });
    },

    // ---------- komponen ----------
    timeline(histories) {
      if (!histories || !histories.length) return this.empty('Belum ada riwayat status.', 'clock');
      return '<ul class="timeline">' + histories.slice().reverse().map(h => {
        const st = this.status(h.new_status);
        const same = h.old_status === h.new_status;
        return `<li>
          <span class="node dot-${st.color}"></span>
          <div class="when">${this.fmtDate(h.created_at)}${h.changer ? ' · oleh ' + this.esc(h.changer.name) + ' <span class="muted">(' + this.esc(C.ROLE_LABELS[h.changer.role] || h.changer.role) + ')</span>' : ''}</div>
          <div class="change">${h.old_status && !same ? this.badge(h.old_status) + this.icon('chevron') : ''}${this.badge(h.new_status)}${same ? ' <span class="small muted">(pembaruan)</span>' : ''}${!h.old_status ? ' <span class="small muted">Laporan dibuat</span>' : ''}</div>
          ${h.note ? `<div class="note">${this.esc(h.note)}</div>` : ''}
        </li>`;
      }).join('') + '</ul>';
    },
    pagination(el, meta, onPage) {
      if (!meta || meta.total === 0) { el.innerHTML = ''; return; }
      const { page, last_page, total, per_page } = meta;
      const from = (page - 1) * per_page + 1, to = Math.min(page * per_page, total);
      const pages = [];
      for (let i = 1; i <= last_page; i++) if (i === 1 || i === last_page || Math.abs(i - page) <= 1) pages.push(i); else if (pages[pages.length - 1] !== '…') pages.push('…');
      el.innerHTML = `<div class="pagination"><span class="small muted">Menampilkan ${from}–${to} dari ${total}</span>
        <div class="pages"><button data-p="${page - 1}" ${page <= 1 ? 'disabled' : ''} aria-label="Sebelumnya">‹</button>
        ${pages.map(p => p === '…' ? '<button disabled>…</button>' : `<button data-p="${p}" class="${p === page ? 'active' : ''}">${p}</button>`).join('')}
        <button data-p="${page + 1}" ${page >= last_page ? 'disabled' : ''} aria-label="Berikutnya">›</button></div></div>`;
      this.$$('button[data-p]', el).forEach(b => b.addEventListener('click', () => onPage(+b.dataset.p)));
    },
    gallery(images, emptyText) {
      if (!images || !images.length) return `<p class="muted small">${emptyText || 'Tidak ada foto.'}</p>`;
      return '<div class="gallery">' + images.map(i => `<img src="${this.esc(i.path || i.url)}" alt="Foto" loading="lazy" data-lightbox>`).join('') + '</div>';
    },
    reportCard(r, href) {
      return `<a class="report-card" href="${href}">
        <img class="thumb" src="${this.esc(r.thumbnail || DB_PLACEHOLDER)}" alt="" loading="lazy">
        <div class="body">
          <div class="flex between"><span class="tag">${this.esc(r.category ? r.category.name : '-')}</span><span class="xs muted mono">${this.esc(r.report_code)}</span></div>
          <div class="title">${this.esc(r.title)}</div>
          <div class="meta">${this.icon('pin')}<span class="truncate">${this.esc(this.regionText(r))}</span></div>
          <div class="foot">${this.badge(r.status)}<span class="xs muted">${this.fmtRel(r.created_at)}</span></div>
        </div></a>`;
    },
    statCard(label, value, color, href) {
      const inner = `<div class="card stat"><div class="label">${color ? `<span class="dot dot-${color}"></span>` : ''}${this.esc(label)}</div><div class="value">${value}</div></div>`;
      return href ? `<a class="stat-link" href="${href}">${inner}</a>` : inner;
    },
    async categoryOptions(selected, placeholder, all) {
      const cats = await API.categories(all);
      return `<option value="">${placeholder || 'Semua kategori'}</option>` + cats.map(c => `<option value="${c.id}" ${+selected === c.id ? 'selected' : ''}>${this.esc(c.name)}${c.is_active === false ? ' (nonaktif)' : ''}</option>`).join('');
    },
    async regionOptions(selected, placeholder, types) {
      const regs = await API.regions();
      const byParent = {}; regs.forEach(r => (byParent[r.parent_id || 0] = byParent[r.parent_id || 0] || []).push(r));
      const out = [];
      const walk = (pid, depth) => (byParent[pid] || []).sort((a, b) => a.name.localeCompare(b.name)).forEach(r => {
        if (!types || types.includes(r.type)) out.push(`<option value="${r.id}" ${+selected === r.id ? 'selected' : ''}>${'  '.repeat(depth)}${this.esc(r.name)}</option>`);
        walk(r.id, depth + 1);
      });
      walk(0, 0);
      return `<option value="">${placeholder || 'Semua wilayah'}</option>` + out.join('');
    }
  };

  const DB_PLACEHOLDER = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="250"><rect width="400" height="250" fill="#e6ebe9"/><text x="200" y="132" text-anchor="middle" font-family="sans-serif" font-size="14" fill="#8a9792">Tanpa foto</text></svg>');

  // Lightbox untuk semua gambar ber-atribut data-lightbox
  document.addEventListener('click', e => {
    const img = e.target.closest('img[data-lightbox]');
    if (!img) return;
    const lb = document.createElement('div');
    lb.className = 'lightbox';
    lb.innerHTML = `<img src="${img.src}" alt="">`;
    lb.addEventListener('click', () => lb.remove());
    document.addEventListener('keydown', function k(ev) { if (ev.key === 'Escape') { lb.remove(); document.removeEventListener('keydown', k); } });
    document.body.appendChild(lb);
  });

  window.UI = UI;
})();
