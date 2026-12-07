/**
 * Lapisan API. Setiap method punya dua jalur:
 *  - mock (localStorage, lihat mock-db.js)
 *  - http ke Laravel (endpoint tertulis di samping tiap method; daftar lengkap ada di README)
 * Semua method mengembalikan Promise. Error dilempar sebagai ApiError { message, status, errors }.
 */
(function () {
  const C = window.APP_CONFIG;

  class ApiError extends Error {
    constructor(message, status, errors) { super(message); this.status = status || 400; this.errors = errors || {}; }
  }

  // ---------- HTTP (Laravel) ----------
  function qs(params) {
    const p = new URLSearchParams();
    Object.entries(params || {}).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== '') p.append(k, v); });
    const s = p.toString();
    return s ? '?' + s : '';
  }
  async function http(method, path, body) {
    const headers = { Accept: 'application/json' };
    const token = window.Auth && Auth.token();
    if (token) headers.Authorization = 'Bearer ' + token;
    let payload;
    if (body instanceof FormData) payload = body;
    else if (body !== undefined) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body); }
    let res;
    try { res = await fetch(C.API_BASE + path, { method, headers, body: payload }); }
    catch (e) { throw new ApiError('Tidak dapat terhubung ke server.', 0); }
    const data = await res.json().catch(() => ({}));
    if (res.status === 401 && window.Auth) Auth.clear();
    if (!res.ok) throw new ApiError(data.message || 'Terjadi kesalahan (' + res.status + ').', res.status, data.errors);
    return data;
  }
  // Laravel biasanya membungkus resource dalam { data: ... }
  const unwrap = (r) => (r && r.data !== undefined && !r.meta ? r.data : r);

  // Bangun FormData dari objek + daftar file (untuk upload foto)
  function toForm(obj, files, fileKey) {
    const fd = new FormData();
    Object.entries(obj).forEach(([k, v]) => {
      if (v === undefined || v === null) return;
      if (Array.isArray(v)) v.forEach(x => fd.append(k + '[]', x));
      else fd.append(k, v);
    });
    (files || []).forEach(f => f.file && fd.append((fileKey || 'images') + '[]', f.file));
    return fd;
  }

  // ---------- MOCK ----------
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  const now = () => new Date().toISOString();
  const db = () => DB.load();
  const clone = (o) => JSON.parse(JSON.stringify(o));

  function sessionUser() {
    const s = window.Auth && Auth.session();
    if (!s) return null;
    return db().users.find(u => u.id === s.user.id) || null;
  }
  function roleOf(u) { return db().roles.find(r => r.id === u.role_id).name; }
  function requireUser(...roles) {
    const u = sessionUser();
    if (!u) throw new ApiError('Silakan login terlebih dahulu.', 401);
    if (!u.is_active) throw new ApiError('Akun Anda dinonaktifkan.', 403);
    if (roles.length && !roles.includes(roleOf(u))) throw new ApiError('Anda tidak memiliki akses.', 403);
    return u;
  }
  function publicUser(u) {
    if (!u) return null;
    const d = db();
    const out = { id: u.id, name: u.name, email: u.email, phone: u.phone, is_active: u.is_active, role: roleOf(u), role_id: u.role_id, created_at: u.created_at };
    const off = d.officers.find(o => o.user_id === u.id);
    if (off) out.officer = Object.assign({}, off, { region: d.regions.find(r => r.id === off.region_id) || null });
    return out;
  }
  function regionPath(id) {
    const d = db(); const path = [];
    let r = d.regions.find(x => x.id === id);
    while (r) { path.unshift(r); r = d.regions.find(x => x.id === r.parent_id); }
    return path;
  }
  function descendants(id) {
    const d = db(); const out = [id];
    for (let i = 0; i < out.length; i++) d.regions.filter(r => r.parent_id === out[i]).forEach(r => out.push(r.id));
    return out;
  }
  function paginate(arr, page, per) {
    page = Math.max(1, +page || 1); per = +per || C.PER_PAGE;
    const total = arr.length, last = Math.max(1, Math.ceil(total / per));
    return { data: arr.slice((page - 1) * per, page * per), meta: { page: Math.min(page, last), per_page: per, total, last_page: last } };
  }
  function notify(userId, reportId, title, message) {
    const d = db();
    d.user_notifications.push({ id: DB.nextId('user_notifications'), user_id: userId, report_id: reportId, title, message, read_at: null, created_at: now() });
  }
  function adminIds() { const d = db(); return d.users.filter(u => u.role_id === 1 && u.is_active).map(u => u.id); }
  function officerUser(officerId) { const d = db(); const o = d.officers.find(x => x.id === officerId); return o && d.users.find(u => u.id === o.user_id); }

  function setStatus(r, newStatus, note, byId) {
    const d = db();
    const allowed = C.TRANSITIONS[r.status] || [];
    if (!allowed.includes(newStatus)) throw new ApiError(`Status tidak bisa diubah dari "${C.STATUSES[r.status].label}" ke "${C.STATUSES[newStatus].label}".`, 422);
    d.report_status_histories.push({ id: DB.nextId('report_status_histories'), report_id: r.id, old_status: r.status, new_status: newStatus, note: note || null, changed_by: byId, created_at: now() });
    r.status = newStatus; r.updated_at = now();
    const label = C.STATUSES[newStatus].label;
    if (r.user_id !== byId) notify(r.user_id, r.id, 'Status laporan: ' + label, `Laporan "${r.title}" kini berstatus ${label}.` + (note ? ' Catatan: ' + note : ''));
    d.followed_reports.filter(f => f.report_id === r.id && f.user_id !== r.user_id && f.user_id !== byId)
      .forEach(f => notify(f.user_id, r.id, 'Update laporan yang Anda ikuti', `"${r.title}" kini berstatus ${label}.`));
  }

  function activeAssignment(reportId) { return db().report_assignments.find(a => a.report_id === reportId && a.is_active); }

  function hydrate(r, opts) {
    opts = opts || {};
    const d = db();
    const me = sessionUser();
    const out = clone(r);
    out.category = d.report_categories.find(c => c.id === r.category_id) || null;
    out.region_path = regionPath(r.region_id);
    out.region = out.region_path[out.region_path.length - 1] || null;
    out.images = d.report_images.filter(i => i.report_id === r.id);
    out.thumbnail = out.images[0] ? out.images[0].path : null;
    const rep = d.users.find(u => u.id === r.user_id);
    out.reporter = rep ? { id: rep.id, name: rep.name } : null;
    out.followers_count = d.followed_reports.filter(f => f.report_id === r.id).length;
    out.is_followed = !!(me && d.followed_reports.find(f => f.report_id === r.id && f.user_id === me.id));
    if (r.duplicate_of_id) {
      const o = d.reports.find(x => x.id === r.duplicate_of_id);
      out.duplicate_of = o ? { id: o.id, report_code: o.report_code, title: o.title } : null;
    }
    if (opts.full) {
      out.histories = d.report_status_histories.filter(h => h.report_id === r.id)
        .sort((a, b) => a.created_at.localeCompare(b.created_at))
        .map(h => {
          const u = d.users.find(x => x.id === h.changed_by);
          return Object.assign({}, h, { changer: u ? { name: u.name, role: roleOf(u) } : null });
        });
      const asg = activeAssignment(r.id);
      const ou = asg && officerUser(asg.officer_id);
      out.assignment = asg ? Object.assign({}, asg, { officer: { id: asg.officer_id, name: ou ? ou.name : '-' } }) : null;
    }
    if (opts.admin) {
      out.reporter = rep ? { id: rep.id, name: rep.name, email: rep.email, phone: rep.phone } : null;
      out.assignments = d.report_assignments.filter(a => a.report_id === r.id).sort((a, b) => b.assigned_at.localeCompare(a.assigned_at)).map(a => {
        const ou = officerUser(a.officer_id); const by = d.users.find(u => u.id === a.assigned_by);
        return Object.assign({}, a, { officer: { id: a.officer_id, name: ou ? ou.name : '-' }, assigner: by ? by.name : '-' });
      });
    }
    if (opts.evidences) {
      out.evidences = evidencesFor(r.id);
    }
    return out;
  }
  function evidencesFor(reportId) {
    const d = db();
    return d.resolution_evidences.filter(e => e.report_id === reportId).sort((a, b) => b.created_at.localeCompare(a.created_at)).map(e => {
      const asg = d.report_assignments.find(a => a.id === e.assignment_id);
      const ou = asg && officerUser(asg.officer_id);
      const rv = d.users.find(u => u.id === e.reviewed_by);
      return Object.assign({}, e, { images: d.evidence_images.filter(i => i.evidence_id === e.id), officer: { name: ou ? ou.name : '-' }, reviewer: rv ? rv.name : null });
    });
  }

  function filterReports(list, p) {
    const d = db();
    if (p.q) { const q = p.q.toLowerCase(); list = list.filter(r => r.title.toLowerCase().includes(q) || r.report_code.toLowerCase().includes(q)); }
    if (p.category_id) list = list.filter(r => r.category_id === +p.category_id);
    if (p.region_id) { const ids = descendants(+p.region_id); list = list.filter(r => ids.includes(r.region_id)); }
    if (p.status) { const ss = String(p.status).split(','); list = list.filter(r => ss.includes(r.status)); }
    if (p.date_from) list = list.filter(r => r.created_at.slice(0, 10) >= p.date_from);
    if (p.date_to) list = list.filter(r => r.created_at.slice(0, 10) <= p.date_to);
    const sort = p.sort || 'newest';
    list = list.slice().sort((a, b) => sort === 'oldest' ? a.created_at.localeCompare(b.created_at) : b.created_at.localeCompare(a.created_at));
    return list;
  }

  function validateReport(data, isEdit) {
    const d = db(); const errors = {};
    if (!data.category_id || !d.report_categories.find(c => c.id === +data.category_id && c.is_active)) errors.category_id = 'Pilih kategori.';
    if (!data.region_id) errors.region_id = 'Pilih wilayah sampai tingkat terakhir.';
    else if (d.regions.some(r => r.parent_id === +data.region_id)) errors.region_id = 'Pilih wilayah sampai tingkat terakhir.';
    if (!data.title || !data.title.trim()) errors.title = 'Judul wajib diisi.';
    else if (data.title.length > C.TITLE_MAX) errors.title = `Maksimal ${C.TITLE_MAX} karakter.`;
    if (!data.description || data.description.trim().length < 20) errors.description = 'Deskripsi minimal 20 karakter.';
    if (data.latitude === '' || data.latitude == null || data.longitude === '' || data.longitude == null) errors.location = 'Tentukan lokasi pada peta.';
    const total = (data.images || []).length + (data.keep_image_ids || []).length;
    if (!isEdit && total < 1) errors.images = 'Unggah minimal 1 foto.';
    if (isEdit && total < 1) errors.images = 'Laporan harus memiliki minimal 1 foto.';
    if (Object.keys(errors).length) throw new ApiError('Periksa kembali isian form.', 422, errors);
  }
  function makeCode(id) {
    const t = new Date(); const ymd = String(t.getFullYear()).slice(2) + String(t.getMonth() + 1).padStart(2, '0') + String(t.getDate()).padStart(2, '0');
    return 'LPR-' + ymd + '-' + String(id).padStart(4, '0');
  }

  const mock = {
    // ===== AUTH =====
    async login(email, password) {
      const d = db();
      const u = d.users.find(x => x.email.toLowerCase() === String(email).toLowerCase().trim());
      if (!u || u.password !== password) throw new ApiError('Email atau password salah.', 422, { email: 'Email atau password salah.' });
      if (!u.is_active) throw new ApiError('Akun Anda dinonaktifkan. Hubungi admin.', 403);
      return { token: 'mock-' + u.id + '-' + Date.now(), user: publicUser(u) };
    },
    async register(data) {
      const d = db(); const errors = {};
      if (!data.name || data.name.trim().length < 3) errors.name = 'Nama minimal 3 karakter.';
      if (!/^\S+@\S+\.\S+$/.test(data.email || '')) errors.email = 'Format email tidak valid.';
      else if (d.users.find(u => u.email.toLowerCase() === data.email.toLowerCase())) errors.email = 'Email sudah terdaftar.';
      if (data.phone && !/^[0-9+\-\s]{8,16}$/.test(data.phone)) errors.phone = 'Nomor HP tidak valid.';
      if (!data.password || data.password.length < 8) errors.password = 'Password minimal 8 karakter.';
      if (data.password !== data.password_confirmation) errors.password_confirmation = 'Konfirmasi password tidak sama.';
      if (Object.keys(errors).length) throw new ApiError('Periksa kembali isian form.', 422, errors);
      const u = { id: DB.nextId('users'), role_id: 3, name: data.name.trim(), email: data.email.trim(), phone: data.phone || null, password: data.password, is_active: true, created_at: now() };
      d.users.push(u); DB.save();
      return { token: 'mock-' + u.id + '-' + Date.now(), user: publicUser(u) };
    },
    async forgotPassword(email) {
      const d = db(); const u = d.users.find(x => x.email.toLowerCase() === String(email).toLowerCase());
      const token = Math.random().toString(36).slice(2, 10);
      if (u) { d.password_resets.push({ email: u.email, token, created_at: now() }); DB.save(); }
      // Di mode mock, link reset dikembalikan supaya bisa dicoba tanpa email.
      return { message: 'Jika email terdaftar, link reset password telah dikirim.', demo_link: u ? `reset-password.html?token=${token}&email=${encodeURIComponent(u.email)}` : null };
    },
    async resetPassword(data) {
      const d = db();
      const pr = d.password_resets.find(p => p.token === data.token && p.email.toLowerCase() === String(data.email).toLowerCase());
      if (!pr) throw new ApiError('Link reset tidak valid atau sudah kedaluwarsa.', 422);
      if (!data.password || data.password.length < 8) throw new ApiError('Periksa isian.', 422, { password: 'Password minimal 8 karakter.' });
      if (data.password !== data.password_confirmation) throw new ApiError('Periksa isian.', 422, { password_confirmation: 'Konfirmasi password tidak sama.' });
      d.users.find(u => u.email === pr.email).password = data.password;
      d.password_resets = d.password_resets.filter(p => p !== pr); DB.save();
      return { message: 'Password berhasil diubah.' };
    },
    async me() { return publicUser(requireUser()); },
    async updateProfile(data) {
      const u = requireUser(); const errors = {};
      if (!data.name || data.name.trim().length < 3) errors.name = 'Nama minimal 3 karakter.';
      if (data.phone && !/^[0-9+\-\s]{8,16}$/.test(data.phone)) errors.phone = 'Nomor HP tidak valid.';
      if (Object.keys(errors).length) throw new ApiError('Periksa isian.', 422, errors);
      u.name = data.name.trim(); u.phone = data.phone || null; DB.save();
      return publicUser(u);
    },
    async changePassword(data) {
      const u = requireUser(); const errors = {};
      if (u.password !== data.current_password) errors.current_password = 'Password lama salah.';
      if (!data.password || data.password.length < 8) errors.password = 'Password minimal 8 karakter.';
      if (data.password !== data.password_confirmation) errors.password_confirmation = 'Konfirmasi password tidak sama.';
      if (Object.keys(errors).length) throw new ApiError('Periksa isian.', 422, errors);
      u.password = data.password; DB.save();
      return { message: 'Password berhasil diubah.' };
    },
    async logout() { return { ok: true }; },

    // ===== MASTER (publik) =====
    async categories(all) { const d = db(); return clone(all ? d.report_categories : d.report_categories.filter(c => c.is_active)); },
    async regions() { return clone(db().regions); },
    async roles() { const d = db(); return d.roles.map(r => Object.assign({}, r, { users_count: d.users.filter(u => u.role_id === r.id).length })); },

    // ===== LAPORAN PUBLIK =====
    async publicStats() {
      const rs = db().reports.filter(r => !r.deleted_at);
      return { total: rs.length, completed: rs.filter(r => r.status === 'completed').length, processing: rs.filter(r => C.PROCESSING.includes(r.status)).length, waiting: rs.filter(r => r.status === 'submitted').length };
    },
    async reports(p) {
      p = p || {};
      let list = db().reports.filter(r => !r.deleted_at);
      list = filterReports(list, p);
      if (p.all) return list.map(r => hydrate(r));
      const pg = paginate(list, p.page, p.per_page);
      pg.data = pg.data.map(r => hydrate(r));
      return pg;
    },
    async report(code) {
      const r = db().reports.find(x => x.report_code === code && !x.deleted_at);
      if (!r) throw new ApiError('Laporan tidak ditemukan.', 404);
      const out = hydrate(r, { full: true });
      // catatan internal admin tidak ditampilkan ke publik selain status
      return out;
    },
    async follow(code) {
      const u = requireUser(); const d = db();
      const r = d.reports.find(x => x.report_code === code && !x.deleted_at);
      if (!r) throw new ApiError('Laporan tidak ditemukan.', 404);
      if (!d.followed_reports.find(f => f.user_id === u.id && f.report_id === r.id)) d.followed_reports.push({ user_id: u.id, report_id: r.id, created_at: now() });
      DB.save(); return { followed: true };
    },
    async unfollow(code) {
      const u = requireUser(); const d = db();
      const r = d.reports.find(x => x.report_code === code);
      if (r) d.followed_reports = d.followed_reports.filter(f => !(f.user_id === u.id && f.report_id === r.id));
      DB.save(); return { followed: false };
    },
    async followed(p) {
      const u = requireUser(); const d = db();
      const ids = d.followed_reports.filter(f => f.user_id === u.id).map(f => f.report_id);
      const list = filterReports(d.reports.filter(r => ids.includes(r.id) && !r.deleted_at), {});
      const pg = paginate(list, (p || {}).page, (p || {}).per_page);
      pg.data = pg.data.map(r => hydrate(r)); return pg;
    },

    // ===== WARGA =====
    async wargaSummary() {
      const u = requireUser('warga'); const d = db();
      const mine = d.reports.filter(r => r.user_id === u.id && !r.deleted_at);
      const by = {}; Object.keys(C.STATUSES).forEach(s => by[s] = mine.filter(r => r.status === s).length);
      return { total: mine.length, by_status: by, needs_revision: mine.filter(r => r.status === 'needs_revision').map(r => hydrate(r)), followed: d.followed_reports.filter(f => f.user_id === u.id).length };
    },
    async myReports(p) {
      const u = requireUser('warga'); p = p || {};
      const list = filterReports(db().reports.filter(r => r.user_id === u.id && !r.deleted_at), p);
      const pg = paginate(list, p.page, p.per_page || 10);
      pg.data = pg.data.map(r => hydrate(r)); return pg;
    },
    async myReport(code) {
      const u = requireUser('warga');
      const r = db().reports.find(x => x.report_code === code && x.user_id === u.id && !x.deleted_at);
      if (!r) throw new ApiError('Laporan tidak ditemukan.', 404);
      return hydrate(r, { full: true });
    },
    async createReport(data) {
      const u = requireUser('warga'); validateReport(data, false);
      const d = db(); const id = DB.nextId('reports');
      const r = { id, report_code: makeCode(id), user_id: u.id, category_id: +data.category_id, region_id: +data.region_id, title: data.title.trim(), description: data.description.trim(), latitude: +data.latitude, longitude: +data.longitude, address: data.address || null, status: 'submitted', resubmission_count: 0, duplicate_of_id: null, created_at: now(), updated_at: now(), deleted_at: null };
      d.reports.push(r);
      data.images.forEach(img => d.report_images.push({ id: DB.nextId('report_images'), report_id: id, path: img.dataUrl, mime_type: img.mime_type, file_size: img.file_size, created_at: now() }));
      d.report_status_histories.push({ id: DB.nextId('report_status_histories'), report_id: id, old_status: null, new_status: 'submitted', note: null, changed_by: u.id, created_at: now() });
      adminIds().forEach(a => notify(a, id, 'Laporan baru', `Laporan baru "${r.title}" menunggu verifikasi.`));
      DB.save();
      return hydrate(r);
    },
    async resubmitReport(code, data) {
      const u = requireUser('warga'); const d = db();
      const r = d.reports.find(x => x.report_code === code && x.user_id === u.id && !x.deleted_at);
      if (!r) throw new ApiError('Laporan tidak ditemukan.', 404);
      if (r.status !== 'needs_revision') throw new ApiError('Laporan ini tidak sedang diminta revisi.', 422);
      if (r.resubmission_count >= C.MAX_RESUBMIT) throw new ApiError('Batas kirim ulang sudah habis.', 422);
      validateReport(data, true);
      Object.assign(r, { category_id: +data.category_id, region_id: +data.region_id, title: data.title.trim(), description: data.description.trim(), latitude: +data.latitude, longitude: +data.longitude, address: data.address || null });
      const keep = (data.keep_image_ids || []).map(Number);
      d.report_images = d.report_images.filter(i => i.report_id !== r.id || keep.includes(i.id));
      (data.images || []).forEach(img => d.report_images.push({ id: DB.nextId('report_images'), report_id: r.id, path: img.dataUrl, mime_type: img.mime_type, file_size: img.file_size, created_at: now() }));
      r.resubmission_count++;
      setStatus(r, 'submitted', `Laporan direvisi dan dikirim ulang (ke-${r.resubmission_count}).`, u.id);
      adminIds().forEach(a => notify(a, r.id, 'Laporan dikirim ulang', `"${r.title}" telah direvisi dan menunggu verifikasi.`));
      DB.save();
      return hydrate(r);
    },

    // ===== NOTIFIKASI =====
    async notifications(p) {
      const u = requireUser(); p = p || {}; const d = db();
      let list = d.user_notifications.filter(n => n.user_id === u.id).sort((a, b) => b.created_at.localeCompare(a.created_at));
      if (p.unread) list = list.filter(n => !n.read_at);
      const pg = paginate(list, p.page, p.per_page || 15);
      pg.data = pg.data.map(n => { const r = d.reports.find(x => x.id === n.report_id); return Object.assign({}, n, { report_code: r ? r.report_code : null }); });
      return pg;
    },
    async unreadCount() { const s = window.Auth && Auth.session(); if (!s) return 0; return db().user_notifications.filter(n => n.user_id === s.user.id && !n.read_at).length; },
    async markRead(id) { const u = requireUser(); const n = db().user_notifications.find(x => x.id === id && x.user_id === u.id); if (n && !n.read_at) { n.read_at = now(); DB.save(); } return { ok: true }; },
    async markAllRead() { const u = requireUser(); db().user_notifications.forEach(n => { if (n.user_id === u.id && !n.read_at) n.read_at = now(); }); DB.save(); return { ok: true }; },

    // ===== PETUGAS =====
    async officerSummary() {
      const u = requireUser('petugas'); const d = db();
      const off = d.officers.find(o => o.user_id === u.id);
      const asg = d.report_assignments.filter(a => a.officer_id === off.id && a.is_active);
      const reps = asg.map(a => d.reports.find(r => r.id === a.report_id)).filter(Boolean);
      const needResend = reps.filter(r => {
        if (r.status !== 'in_progress') return false;
        const ev = d.resolution_evidences.filter(e => e.report_id === r.id).sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
        return ev && ev.review_status === 'rejected';
      });
      return {
        officer: Object.assign({}, off, { region: d.regions.find(r => r.id === off.region_id) }),
        active: reps.filter(r => r.status === 'in_progress').length,
        waiting_review: reps.filter(r => r.status === 'under_review').length,
        need_resend: needResend.length,
        completed: d.report_assignments.filter(a => a.officer_id === off.id).map(a => d.reports.find(r => r.id === a.report_id)).filter(r => r && r.status === 'completed').length
      };
    },
    async setAvailability(val) {
      const u = requireUser('petugas'); const off = db().officers.find(o => o.user_id === u.id);
      off.is_available = !!val; DB.save(); return { is_available: off.is_available };
    },
    async myAssignments(p) {
      const u = requireUser('petugas'); p = p || {}; const d = db();
      const off = d.officers.find(o => o.user_id === u.id);
      let list = d.report_assignments.filter(a => a.officer_id === off.id);
      list = list.map(a => {
        const r = d.reports.find(x => x.id === a.report_id);
        const ev = d.resolution_evidences.filter(e => e.assignment_id === a.id).sort((x, y) => y.created_at.localeCompare(x.created_at))[0];
        return Object.assign({}, a, { report: hydrate(r), last_evidence: ev || null });
      }).filter(a => !a.report.deleted_at);
      const isActive = a => a.is_active && ['in_progress', 'under_review'].includes(a.report.status);
      list = p.scope === 'history' ? list.filter(a => !isActive(a)) : list.filter(isActive);
      list.sort((a, b) => b.assigned_at.localeCompare(a.assigned_at));
      return paginate(list, p.page, p.per_page || 10);
    },
    async assignment(id) {
      const u = requireUser('petugas'); const d = db();
      const off = d.officers.find(o => o.user_id === u.id);
      let a;
      if (isNaN(+id)) { // dipanggil dengan report_code (mis. dari notifikasi)
        const rep = d.reports.find(x => x.report_code === id);
        a = rep && d.report_assignments.filter(x => x.report_id === rep.id && x.officer_id === off.id).sort((x, y) => y.assigned_at.localeCompare(x.assigned_at))[0];
      } else a = d.report_assignments.find(x => x.id === +id && x.officer_id === off.id);
      if (!a) throw new ApiError('Tugas tidak ditemukan.', 404);
      const r = d.reports.find(x => x.id === a.report_id);
      const by = d.users.find(x => x.id === a.assigned_by);
      return Object.assign({}, a, { assigner: by ? by.name : '-', report: hydrate(r, { full: true }), evidences: evidencesFor(r.id).filter(e => e.assignment_id === a.id) });
    },
    async submitEvidence(assignmentId, data) {
      const u = requireUser('petugas'); const d = db();
      const off = d.officers.find(o => o.user_id === u.id);
      const a = d.report_assignments.find(x => x.id === +assignmentId && x.officer_id === off.id);
      if (!a || !a.is_active) throw new ApiError('Tugas tidak aktif.', 422);
      const r = d.reports.find(x => x.id === a.report_id);
      if (r.status !== 'in_progress') throw new ApiError('Bukti hanya bisa dikirim saat laporan sedang ditangani.', 422);
      const errors = {};
      if (!data.action_description || data.action_description.trim().length < 10) errors.action_description = 'Jelaskan tindakan minimal 10 karakter.';
      if (!data.images || !data.images.length) errors.images = 'Unggah minimal 1 foto bukti.';
      if (Object.keys(errors).length) throw new ApiError('Periksa isian.', 422, errors);
      const eid = DB.nextId('resolution_evidences');
      d.resolution_evidences.push({ id: eid, assignment_id: a.id, report_id: r.id, action_description: data.action_description.trim(), review_status: 'pending', review_notes: null, reviewed_by: null, reviewed_at: null, created_at: now() });
      data.images.forEach(img => d.evidence_images.push({ id: DB.nextId('evidence_images'), evidence_id: eid, path: img.dataUrl, mime_type: img.mime_type, file_size: img.file_size }));
      setStatus(r, 'under_review', 'Bukti penyelesaian dikirim petugas.', u.id);
      adminIds().forEach(x => notify(x, r.id, 'Bukti menunggu review', `${u.name} mengirim bukti untuk "${r.title}".`));
      DB.save(); return { ok: true };
    },

    // ===== ADMIN =====
    async adminStats() {
      requireUser('admin'); const d = db();
      const rs = d.reports.filter(r => !r.deleted_at);
      const by = {}; Object.keys(C.STATUSES).forEach(s => by[s] = rs.filter(r => r.status === s).length);
      const byCat = d.report_categories.map(c => ({ label: c.name, value: rs.filter(r => r.category_id === c.id).length }));
      const kec = d.regions.filter(r => r.type === 'kecamatan');
      const byRegion = kec.map(k => { const ids = descendants(k.id); return { label: k.name, value: rs.filter(r => ids.includes(r.region_id)).length }; });
      const months = [];
      for (let i = 5; i >= 0; i--) {
        const dt = new Date(); dt.setDate(1); dt.setMonth(dt.getMonth() - i);
        const key = dt.toISOString().slice(0, 7);
        months.push({ label: dt.toLocaleDateString('id-ID', { month: 'short', year: '2-digit' }), value: rs.filter(r => r.created_at.slice(0, 7) === key).length });
      }
      const queue = rs.filter(r => r.status === 'submitted').sort((a, b) => a.created_at.localeCompare(b.created_at)).slice(0, 6).map(r => hydrate(r));
      const evq = d.resolution_evidences.filter(e => e.review_status === 'pending').slice(0, 6).map(e => { const r = d.reports.find(x => x.id === e.report_id); const asg = d.report_assignments.find(a => a.id === e.assignment_id); const ou = asg && officerUser(asg.officer_id); return Object.assign({}, e, { report: { report_code: r.report_code, title: r.title }, officer: { name: ou ? ou.name : '-' } }); });
      return { total: rs.length, by_status: by, by_category: byCat, by_region: byRegion, by_month: months, queue, evidence_queue: evq, evidence_pending: d.resolution_evidences.filter(e => e.review_status === 'pending').length };
    },
    async adminReports(p) {
      requireUser('admin'); p = p || {};
      let list = db().reports;
      if (p.trashed === 'only') list = list.filter(r => r.deleted_at);
      else if (p.trashed !== 'with') list = list.filter(r => !r.deleted_at);
      list = filterReports(list, p);
      const pg = paginate(list, p.page, p.per_page || 10);
      pg.data = pg.data.map(r => { const h = hydrate(r); const a = activeAssignment(r.id); const ou = a && officerUser(a.officer_id); h.officer_name = ou ? ou.name : null; return h; });
      return pg;
    },
    async adminReport(code) {
      requireUser('admin');
      const r = db().reports.find(x => x.report_code === code);
      if (!r) throw new ApiError('Laporan tidak ditemukan.', 404);
      return hydrate(r, { full: true, admin: true, evidences: true });
    },
    async searchReportsForDuplicate(q, excludeCode) {
      requireUser('admin');
      const list = filterReports(db().reports.filter(r => !r.deleted_at && r.report_code !== excludeCode && r.status !== 'duplicate'), { q });
      return list.slice(0, 8).map(r => hydrate(r));
    },
    async changeStatus(code, action, payload) {
      const u = requireUser('admin'); const d = db(); payload = payload || {};
      const r = d.reports.find(x => x.report_code === code && !x.deleted_at);
      if (!r) throw new ApiError('Laporan tidak ditemukan.', 404);
      const map = { verify: 'verified', reject: 'rejected', revise: 'needs_revision', duplicate: 'duplicate' };
      const target = map[action];
      if (!target) throw new ApiError('Aksi tidak dikenal.', 422);
      if (['reject', 'revise', 'duplicate'].includes(action) && !(payload.note || '').trim()) throw new ApiError('Catatan wajib diisi.', 422, { note: 'Catatan wajib diisi.' });
      if (action === 'revise' && r.resubmission_count >= C.MAX_RESUBMIT) throw new ApiError('Kesempatan revisi pelapor sudah habis. Pilih Verifikasi atau Tolak.', 422);
      if (action === 'duplicate') {
        const orig = d.reports.find(x => x.id === +payload.duplicate_of_id);
        if (!orig || orig.id === r.id) throw new ApiError('Pilih laporan asli.', 422, { duplicate_of_id: 'Pilih laporan asli.' });
        r.duplicate_of_id = orig.id;
      }
      setStatus(r, target, payload.note, u.id);
      DB.save(); return hydrate(r);
    },
    async officers(p) {
      requireUser('admin'); p = p || {}; const d = db();
      let list = d.officers.map(o => {
        const u = d.users.find(x => x.id === o.user_id);
        const activeCount = d.report_assignments.filter(a => a.officer_id === o.id && a.is_active && ['in_progress', 'under_review'].includes((d.reports.find(r => r.id === a.report_id) || {}).status)).length;
        return Object.assign({}, o, { name: u.name, is_active: u.is_active, region: d.regions.find(r => r.id === o.region_id), active_tasks: activeCount });
      }).filter(o => o.is_active);
      if (p.region_id) { const path = regionPath(+p.region_id).map(r => r.id); list = list.filter(o => path.includes(o.region_id) || descendants(o.region_id).includes(+p.region_id)); }
      if (p.available) list = list.filter(o => o.is_available);
      return list;
    },
    async assign(code, officerId, notes) {
      const u = requireUser('admin'); const d = db();
      const r = d.reports.find(x => x.report_code === code && !x.deleted_at);
      if (!r) throw new ApiError('Laporan tidak ditemukan.', 404);
      if (!['verified', 'in_progress'].includes(r.status)) throw new ApiError('Penugasan hanya untuk laporan terverifikasi atau sedang ditangani.', 422);
      const off = d.officers.find(o => o.id === +officerId);
      if (!off) throw new ApiError('Pilih petugas.', 422, { officer_id: 'Pilih petugas.' });
      const cur = activeAssignment(r.id);
      if (cur && cur.officer_id === off.id) throw new ApiError('Petugas tersebut sudah ditugaskan.', 422);
      if (cur) { cur.is_active = false; cur.unassigned_at = now(); const ou = officerUser(cur.officer_id); if (ou) notify(ou.id, r.id, 'Penugasan dicabut', `Anda tidak lagi menangani "${r.title}".`); }
      d.report_assignments.push({ id: DB.nextId('report_assignments'), report_id: r.id, officer_id: off.id, assigned_by: u.id, notes: notes || null, assigned_at: now(), is_active: true, unassigned_at: null });
      const ou = officerUser(off.id);
      notify(ou.id, r.id, 'Tugas baru', `Anda ditugaskan menangani "${r.title}".`);
      if (r.status === 'verified') setStatus(r, 'in_progress', `Ditugaskan ke ${ou.name}.`, u.id);
      else d.report_status_histories.push({ id: DB.nextId('report_status_histories'), report_id: r.id, old_status: r.status, new_status: r.status, note: `Petugas diganti menjadi ${ou.name}.`, changed_by: u.id, created_at: now() });
      DB.save(); return { ok: true };
    },
    async pendingEvidences(p) {
      requireUser('admin'); p = p || {}; const d = db();
      const list = d.resolution_evidences.filter(e => e.review_status === 'pending').sort((a, b) => a.created_at.localeCompare(b.created_at)).map(e => {
        const r = d.reports.find(x => x.id === e.report_id); const asg = d.report_assignments.find(a => a.id === e.assignment_id); const ou = asg && officerUser(asg.officer_id);
        return Object.assign({}, e, { report: hydrate(r), officer: { name: ou ? ou.name : '-' }, images_count: d.evidence_images.filter(i => i.evidence_id === e.id).length });
      });
      return paginate(list, p.page, p.per_page || 10);
    },
    async reviewEvidence(id, approve, notes) {
      const u = requireUser('admin'); const d = db();
      const e = d.resolution_evidences.find(x => x.id === +id);
      if (!e || e.review_status !== 'pending') throw new ApiError('Bukti tidak ditemukan atau sudah direview.', 422);
      if (!approve && !(notes || '').trim()) throw new ApiError('Alasan penolakan wajib diisi.', 422, { review_notes: 'Alasan penolakan wajib diisi.' });
      const r = d.reports.find(x => x.id === e.report_id);
      e.review_status = approve ? 'approved' : 'rejected'; e.review_notes = notes || null; e.reviewed_by = u.id; e.reviewed_at = now();
      const asg = d.report_assignments.find(a => a.id === e.assignment_id); const ou = asg && officerUser(asg.officer_id);
      if (approve) { setStatus(r, 'completed', notes || 'Bukti penyelesaian disetujui.', u.id); if (ou) notify(ou.id, r.id, 'Bukti disetujui', `Bukti untuk "${r.title}" disetujui. Laporan selesai.`); }
      else { setStatus(r, 'in_progress', 'Bukti ditolak: ' + notes, u.id); if (ou) notify(ou.id, r.id, 'Bukti ditolak', `Bukti untuk "${r.title}" ditolak: ${notes}`); }
      DB.save(); return { ok: true };
    },
    async deleteReport(code) { requireUser('admin'); const r = db().reports.find(x => x.report_code === code); if (r) { r.deleted_at = now(); DB.save(); } return { ok: true }; },
    async restoreReport(code) { requireUser('admin'); const r = db().reports.find(x => x.report_code === code); if (r) { r.deleted_at = null; DB.save(); } return { ok: true }; },

    // users
    async users(p) {
      requireUser('admin'); p = p || {}; const d = db();
      let list = d.users.slice();
      if (p.role) list = list.filter(u => roleOf(u) === p.role);
      if (p.q) { const q = p.q.toLowerCase(); list = list.filter(u => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)); }
      if (p.status) list = list.filter(u => (p.status === 'active') === !!u.is_active);
      list.sort((a, b) => b.created_at.localeCompare(a.created_at));
      const pg = paginate(list, p.page, p.per_page || 10);
      pg.data = pg.data.map(publicUser); return pg;
    },
    async saveUser(data) {
      requireUser('admin'); const d = db(); const errors = {};
      const isNew = !data.id;
      if (!data.name || data.name.trim().length < 3) errors.name = 'Nama minimal 3 karakter.';
      if (!/^\S+@\S+\.\S+$/.test(data.email || '')) errors.email = 'Format email tidak valid.';
      else if (d.users.find(u => u.email.toLowerCase() === data.email.toLowerCase() && u.id !== +data.id)) errors.email = 'Email sudah dipakai.';
      if (isNew && (!data.password || data.password.length < 8)) errors.password = 'Password minimal 8 karakter.';
      if (!isNew && data.password && data.password.length < 8) errors.password = 'Password minimal 8 karakter.';
      const role = d.roles.find(r => r.id === +data.role_id);
      if (!role) errors.role_id = 'Pilih peran.';
      if (role && role.name === 'petugas') {
        if (!data.employee_number) errors.employee_number = 'NIP wajib diisi.';
        else if (d.officers.find(o => o.employee_number === data.employee_number && o.user_id !== +data.id)) errors.employee_number = 'NIP sudah terdaftar.';
        if (!data.work_unit) errors.work_unit = 'Unit kerja wajib diisi.';
        if (!data.region_id) errors.region_id = 'Pilih wilayah tugas.';
      }
      if (Object.keys(errors).length) throw new ApiError('Periksa isian.', 422, errors);
      let u;
      if (isNew) { u = { id: DB.nextId('users'), created_at: now(), is_active: true }; d.users.push(u); }
      else u = d.users.find(x => x.id === +data.id);
      Object.assign(u, { name: data.name.trim(), email: data.email.trim(), phone: data.phone || null, role_id: +data.role_id });
      if (data.password) u.password = data.password;
      if (role.name === 'petugas') {
        let off = d.officers.find(o => o.user_id === u.id);
        if (!off) { off = { id: DB.nextId('officers'), user_id: u.id, is_available: true }; d.officers.push(off); }
        Object.assign(off, { employee_number: data.employee_number, work_unit: data.work_unit, region_id: +data.region_id });
      }
      DB.save(); return publicUser(u);
    },
    async toggleUser(id, active) {
      const me = requireUser('admin');
      if (+id === me.id) throw new ApiError('Tidak bisa menonaktifkan akun sendiri.', 422);
      const u = db().users.find(x => x.id === +id); u.is_active = !!active; DB.save(); return publicUser(u);
    },

    // categories
    async saveCategory(data) {
      requireUser('admin'); const d = db(); const errors = {};
      if (!data.name || !data.name.trim()) errors.name = 'Nama wajib diisi.';
      const slug = (data.slug || data.name || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      if (d.report_categories.find(c => c.slug === slug && c.id !== +data.id)) errors.slug = 'Slug sudah dipakai.';
      if (Object.keys(errors).length) throw new ApiError('Periksa isian.', 422, errors);
      let c = data.id ? d.report_categories.find(x => x.id === +data.id) : null;
      if (!c) { c = { id: DB.nextId('report_categories') }; d.report_categories.push(c); }
      Object.assign(c, { name: data.name.trim(), slug, description: data.description || null, is_active: !!data.is_active });
      DB.save(); return c;
    },
    async saveRegion(data) {
      requireUser('admin'); const d = db(); const errors = {};
      if (!data.name || !data.name.trim()) errors.name = 'Nama wajib diisi.';
      if (!data.type) errors.type = 'Tipe wajib diisi.';
      if (data.code && d.regions.find(r => r.code === data.code && r.id !== +data.id)) errors.code = 'Kode sudah dipakai.';
      if (data.id && data.parent_id && descendants(+data.id).includes(+data.parent_id)) errors.parent_id = 'Induk tidak valid.';
      if (Object.keys(errors).length) throw new ApiError('Periksa isian.', 422, errors);
      let r = data.id ? d.regions.find(x => x.id === +data.id) : null;
      if (!r) { r = { id: DB.nextId('regions') }; d.regions.push(r); }
      Object.assign(r, { name: data.name.trim(), type: data.type, code: data.code || null, parent_id: data.parent_id ? +data.parent_id : null });
      DB.save(); return r;
    },
    async deleteRegion(id) {
      requireUser('admin'); const d = db();
      if (d.regions.some(r => r.parent_id === +id)) throw new ApiError('Wilayah masih memiliki sub-wilayah.', 422);
      if (d.reports.some(r => r.region_id === +id) || d.officers.some(o => o.region_id === +id)) throw new ApiError('Wilayah masih dipakai oleh laporan/petugas.', 422);
      d.regions = d.regions.filter(r => r.id !== +id); DB.save(); return { ok: true };
    }
  };

  // Simulasi latensi jaringan pada mode mock
  const mocked = {};
  Object.keys(mock).forEach(k => {
    mocked[k] = async (...args) => { await sleep(120 + Math.random() * 180); return mock[k](...args); };
  });

  // ---------- HTTP mapping ----------
  const real = {
    login: (email, password, remember) => http('POST', '/login', { email, password, remember }),
    register: (d) => http('POST', '/register', d),
    forgotPassword: (email) => http('POST', '/forgot-password', { email }),
    resetPassword: (d) => http('POST', '/reset-password', d),
    me: () => http('GET', '/me').then(unwrap),
    updateProfile: (d) => http('PUT', '/me', d).then(unwrap),
    changePassword: (d) => http('PUT', '/me/password', d),
    logout: () => http('POST', '/logout'),

    categories: (all) => http('GET', '/categories' + qs({ all: all ? 1 : '' })).then(unwrap),
    regions: () => http('GET', '/regions').then(unwrap),
    roles: () => http('GET', '/admin/roles').then(unwrap),

    publicStats: () => http('GET', '/stats').then(unwrap),
    reports: (p) => http('GET', '/reports' + qs(p)).then(r => (p && p.all ? unwrap(r) : r)),
    report: (code) => http('GET', '/reports/' + code).then(unwrap),
    follow: (code) => http('POST', `/reports/${code}/follow`),
    unfollow: (code) => http('DELETE', `/reports/${code}/follow`),
    followed: (p) => http('GET', '/me/followed-reports' + qs(p)),

    wargaSummary: () => http('GET', '/me/summary').then(unwrap),
    myReports: (p) => http('GET', '/me/reports' + qs(p)),
    myReport: (code) => http('GET', '/me/reports/' + code).then(unwrap),
    createReport: (d) => http('POST', '/me/reports', toForm(omit(d, ['images']), d.images)).then(unwrap),
    // Laravel tidak membaca multipart pada PUT, jadi pakai POST + _method
    resubmitReport: (code, d) => http('POST', `/me/reports/${code}/resubmit`, toForm(Object.assign(omit(d, ['images']), { _method: 'PUT' }), d.images)).then(unwrap),

    notifications: (p) => http('GET', '/notifications' + qs(p)),
    unreadCount: () => http('GET', '/notifications/unread-count').then(r => r.count),
    markRead: (id) => http('POST', `/notifications/${id}/read`),
    markAllRead: () => http('POST', '/notifications/read-all'),

    officerSummary: () => http('GET', '/officer/summary').then(unwrap),
    setAvailability: (v) => http('PUT', '/officer/availability', { is_available: v }),
    myAssignments: (p) => http('GET', '/officer/assignments' + qs(p)),
    assignment: (id) => http('GET', isNaN(+id) ? '/officer/assignments/by-report/' + id : '/officer/assignments/' + id).then(unwrap),
    submitEvidence: (id, d) => http('POST', `/officer/assignments/${id}/evidences`, toForm({ action_description: d.action_description }, d.images)),

    adminStats: () => http('GET', '/admin/stats').then(unwrap),
    adminReports: (p) => http('GET', '/admin/reports' + qs(p)),
    adminReport: (code) => http('GET', '/admin/reports/' + code).then(unwrap),
    searchReportsForDuplicate: (q, exclude) => http('GET', '/admin/reports' + qs({ q, exclude, per_page: 8 })).then(r => r.data),
    changeStatus: (code, action, payload) => http('POST', `/admin/reports/${code}/${action}`, payload || {}).then(unwrap),
    officers: (p) => http('GET', '/admin/officers' + qs(p)).then(unwrap),
    assign: (code, officer_id, notes) => http('POST', `/admin/reports/${code}/assignments`, { officer_id, notes }),
    pendingEvidences: (p) => http('GET', '/admin/evidences' + qs(Object.assign({ status: 'pending' }, p))),
    reviewEvidence: (id, approve, review_notes) => http('POST', `/admin/evidences/${id}/review`, { approve, review_notes }),
    deleteReport: (code) => http('DELETE', '/admin/reports/' + code),
    restoreReport: (code) => http('POST', `/admin/reports/${code}/restore`),

    users: (p) => http('GET', '/admin/users' + qs(p)),
    saveUser: (d) => d.id ? http('PUT', '/admin/users/' + d.id, d).then(unwrap) : http('POST', '/admin/users', d).then(unwrap),
    toggleUser: (id, active) => http('PUT', `/admin/users/${id}/active`, { is_active: active }).then(unwrap),

    saveCategory: (d) => d.id ? http('PUT', '/admin/categories/' + d.id, d).then(unwrap) : http('POST', '/admin/categories', d).then(unwrap),
    saveRegion: (d) => d.id ? http('PUT', '/admin/regions/' + d.id, d).then(unwrap) : http('POST', '/admin/regions', d).then(unwrap),
    deleteRegion: (id) => http('DELETE', '/admin/regions/' + id)
  };
  function omit(o, keys) { const c = Object.assign({}, o); keys.forEach(k => delete c[k]); return c; }

  window.ApiError = ApiError;
  window.API = C.USE_MOCK ? mocked : real;
})();
