/**
 * Database tiruan di localStorage. Struktur tabel mengikuti ERD.
 * Hanya dipakai saat APP_CONFIG.USE_MOCK = true.
 * Reset data: buka console lalu jalankan DB.reset()
 */
(function () {
  const KEY = 'laporfasum_db_v1';

  function ago(days, hours) {
    return new Date(Date.now() - (days * 24 + (hours || 0)) * 3600e3).toISOString();
  }

  // Gambar placeholder (SVG) supaya demo tidak butuh file foto
  function ph(label, hue, seed) {
    const s = seed || 0;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue},35%,${48 + (s % 3) * 6}%)"/><stop offset="1" stop-color="hsl(${hue + 20},30%,${30 + (s % 2) * 6}%)"/></linearGradient></defs>
<rect width="800" height="500" fill="url(#g)"/>
<g fill="none" stroke="rgba(255,255,255,.18)" stroke-width="3">
<path d="M0 ${360 + s * 7} Q 200 ${300 - s * 5} 400 ${370 + s * 3} T 800 ${330 + s * 4}"/><circle cx="${560 + s * 20}" cy="${150 + s * 9}" r="${60 + s * 4}"/></g>
<text x="40" y="460" font-family="sans-serif" font-size="30" font-weight="700" fill="rgba(255,255,255,.9)">${String(label).replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text></svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  function seed() {
    const d = {
      roles: [
        { id: 1, name: 'admin', display_name: 'Admin' },
        { id: 2, name: 'petugas', display_name: 'Petugas Lapangan' },
        { id: 3, name: 'warga', display_name: 'Warga' }
      ],
      users: [
        { id: 1, role_id: 1, name: 'Dewi Kartika', email: 'admin@demo.id', phone: '081200000001', password: 'password', is_active: true, created_at: ago(120) },
        { id: 2, role_id: 2, name: 'Budi Santoso', email: 'petugas@demo.id', phone: '081200000002', password: 'password', is_active: true, created_at: ago(100) },
        { id: 3, role_id: 2, name: 'Sari Wulandari', email: 'petugas2@demo.id', phone: '081200000003', password: 'password', is_active: true, created_at: ago(95) },
        { id: 4, role_id: 3, name: 'Rina Marlina', email: 'warga@demo.id', phone: '081300000004', password: 'password', is_active: true, created_at: ago(60) },
        { id: 5, role_id: 3, name: 'Andi Pratama', email: 'andi@demo.id', phone: null, password: 'password', is_active: true, created_at: ago(40) },
        { id: 6, role_id: 2, name: 'Joko Susilo', email: 'petugas3@demo.id', phone: '081200000006', password: 'password', is_active: false, created_at: ago(90) }
      ],
      officers: [
        { id: 1, user_id: 2, employee_number: '198705122010011003', work_unit: 'Suku Dinas Bina Marga', region_id: 2, is_available: true },
        { id: 2, user_id: 3, employee_number: '199102202015032001', work_unit: 'Suku Dinas Sumber Daya Air', region_id: 3, is_available: true },
        { id: 3, user_id: 6, employee_number: '198011052008011002', work_unit: 'Suku Dinas Pertamanan', region_id: 4, is_available: false }
      ],
      regions: [
        { id: 1, parent_id: null, name: 'Jakarta Selatan', type: 'kota', code: '3174' },
        { id: 2, parent_id: 1, name: 'Kebayoran Baru', type: 'kecamatan', code: '3174070' },
        { id: 3, parent_id: 1, name: 'Setiabudi', type: 'kecamatan', code: '3174090' },
        { id: 4, parent_id: 1, name: 'Tebet', type: 'kecamatan', code: '3174010' },
        { id: 5, parent_id: 2, name: 'Senayan', type: 'kelurahan', code: '3174071001' },
        { id: 6, parent_id: 2, name: 'Gandaria Utara', type: 'kelurahan', code: '3174071006' },
        { id: 7, parent_id: 3, name: 'Kuningan Timur', type: 'kelurahan', code: '3174091005' },
        { id: 8, parent_id: 3, name: 'Karet', type: 'kelurahan', code: '3174091003' },
        { id: 9, parent_id: 4, name: 'Tebet Barat', type: 'kelurahan', code: '3174011002' },
        { id: 10, parent_id: 4, name: 'Manggarai', type: 'kelurahan', code: '3174011006' }
      ],
      report_categories: [
        { id: 1, name: 'Jalan Rusak', slug: 'jalan-rusak', description: 'Jalan berlubang, retak, atau amblas.', is_active: true },
        { id: 2, name: 'Lampu Jalan Mati', slug: 'lampu-jalan-mati', description: 'Penerangan jalan umum padam atau rusak.', is_active: true },
        { id: 3, name: 'Saluran Air Tersumbat', slug: 'saluran-air-tersumbat', description: 'Drainase/got tersumbat yang memicu genangan.', is_active: true },
        { id: 4, name: 'Fasilitas Taman & Halte', slug: 'fasilitas-taman-halte', description: 'Bangku, halte, atau fasilitas taman rusak.', is_active: true },
        { id: 5, name: 'Trotoar Rusak', slug: 'trotoar-rusak', description: 'Trotoar pecah atau tidak bisa dilalui.', is_active: true },
        { id: 6, name: 'Rambu Lalu Lintas', slug: 'rambu-lalu-lintas', description: 'Rambu hilang, roboh, atau tertutup.', is_active: false }
      ],
      reports: [], report_images: [], report_status_histories: [], report_assignments: [],
      resolution_evidences: [], evidence_images: [], followed_reports: [], user_notifications: [],
      password_resets: []
    };

    const hues = { 1: 25, 2: 48, 3: 200, 4: 140, 5: 10, 6: 0 };
    let rid = 0, hid = 0, iid = 0, aid = 0, eid = 0, eiid = 0;

    function mk(o, steps) {
      rid++;
      const created = steps[0][3];
      const r = Object.assign({
        id: rid, report_code: 'LPR-' + created.slice(2, 10).replace(/-/g, '') + '-' + String(rid).padStart(4, '0'),
        address: null, status: 'submitted', resubmission_count: 0, duplicate_of_id: null,
        created_at: created, updated_at: created, deleted_at: null
      }, o);
      d.reports.push(r);
      const cat = d.report_categories.find(c => c.id === r.category_id);
      for (let k = 0; k < (o._imgs || 2); k++) {
        d.report_images.push({ id: ++iid, report_id: r.id, path: ph(cat.name, hues[cat.id], rid + k), mime_type: 'image/jpeg', file_size: 420000 + k * 90000, created_at: created });
      }
      delete r._imgs;
      let prev = null;
      steps.forEach(([st, note, by, at]) => {
        d.report_status_histories.push({ id: ++hid, report_id: r.id, old_status: prev, new_status: st, note: note, changed_by: by, created_at: at });
        prev = st; r.status = st; r.updated_at = at;
      });
      return r;
    }
    function assign(r, officerId, notes, at, active) {
      d.report_assignments.push({ id: ++aid, report_id: r.id, officer_id: officerId, assigned_by: 1, notes: notes, assigned_at: at, is_active: active !== false, unassigned_at: active === false ? at : null });
      return aid;
    }
    function evidence(r, asgId, desc, status, notes, at, revAt) {
      d.resolution_evidences.push({ id: ++eid, assignment_id: asgId, report_id: r.id, action_description: desc, review_status: status, review_notes: notes, reviewed_by: status === 'pending' ? null : 1, reviewed_at: revAt || null, created_at: at });
      for (let k = 0; k < 2; k++) d.evidence_images.push({ id: ++eiid, evidence_id: eid, path: ph('Bukti #' + eid, 150, eid + k), mime_type: 'image/jpeg', file_size: 380000 });
    }

    // --- laporan contoh ---
    const r1 = mk({ user_id: 4, category_id: 1, region_id: 5, title: 'Jalan berlubang besar di depan GBK pintu 7', description: 'Lubang sekitar 1 meter dengan kedalaman 20 cm. Sudah ada dua pengendara motor jatuh minggu ini, terutama saat hujan karena lubang tertutup genangan.', latitude: -6.2183, longitude: 106.8016, address: 'Jl. Pintu Satu Senayan, dekat pintu 7', _imgs: 3 },
      [['submitted', null, 4, ago(14)], ['verified', 'Laporan valid, lokasi sesuai.', 1, ago(13, 20)], ['in_progress', 'Ditugaskan ke Budi Santoso.', 1, ago(13, 18)], ['under_review', 'Bukti penyelesaian dikirim petugas.', 2, ago(11)], ['completed', 'Bukti diterima. Lubang sudah ditambal.', 1, ago(10)]]);
    const a1 = assign(r1, 1, 'Bawa aspal dingin, area ramai pagi hari.', ago(13, 18), false);
    evidence(r1, a1, 'Penambalan lubang dengan aspal dingin seluas 1,5 m² dan pemasangan rambu sementara selama 1 hari.', 'approved', 'Pekerjaan rapi.', ago(11), ago(10));

    const r2 = mk({ user_id: 4, category_id: 2, region_id: 7, title: 'Lampu PJU mati sepanjang 200 meter di Jl. Prof. Dr. Satrio', description: 'Sekitar 6 tiang lampu berturut-turut mati sejak 3 hari lalu. Jalanan sangat gelap di malam hari.', latitude: -6.2240, longitude: 106.8290, address: 'Jl. Prof. Dr. Satrio, depan Mal Ambassador' },
      [['submitted', null, 4, ago(6)], ['verified', null, 1, ago(5, 22)], ['in_progress', 'Ditugaskan ke Sari Wulandari.', 1, ago(5, 20)]]);
    assign(r2, 2, 'Koordinasi dengan PLN jika masalah dari jaringan.', ago(5, 20));

    const r3 = mk({ user_id: 5, category_id: 3, region_id: 9, title: 'Got tersumbat sampah, air meluap ke jalan', description: 'Saluran air di pinggir jalan tersumbat sampah plastik dan lumpur. Setiap hujan air meluap ke jalan dan rumah warga.', latitude: -6.2290, longitude: 106.8490, address: 'Jl. Tebet Barat Dalam Raya No. 21' },
      [['submitted', null, 5, ago(9)], ['verified', null, 1, ago(8, 20)], ['in_progress', 'Ditugaskan ke Budi Santoso.', 1, ago(8, 19)], ['under_review', 'Bukti penyelesaian dikirim petugas.', 2, ago(2)]]);
    const a3 = assign(r3, 1, null, ago(8, 19));
    evidence(r3, a3, 'Pengerukan sampah dan lumpur sepanjang 30 meter.', 'rejected', 'Foto belum menunjukkan kondisi setelah dibersihkan sepenuhnya. Mohon lampirkan foto saluran dari dekat.', ago(5), ago(4, 12));
    evidence(r3, a3, 'Pengerukan ulang dan pengangkutan 2 truk sampah. Foto saluran setelah bersih terlampir.', 'pending', null, ago(2));
    d.reports[2].status = 'under_review';

    const r4 = mk({ user_id: 4, category_id: 4, region_id: 6, title: 'Atap halte TransJakarta bocor dan bangku patah', description: 'Atap halte bocor di beberapa titik dan dua bangku patah sehingga penumpang tidak bisa duduk.', latitude: -6.2440, longitude: 106.7930, address: 'Halte Gandaria, Jl. Sultan Iskandar Muda' },
      [['submitted', null, 4, ago(3)], ['needs_revision', 'Mohon lengkapi foto bangku yang patah dan pastikan titik lokasi tepat di halte.', 1, ago(2, 12)]]);

    mk({ user_id: 5, category_id: 1, region_id: 8, title: 'Aspal amblas dekat jembatan Karet', description: 'Permukaan jalan amblas sekitar 10 cm di sisi kiri jalan, berbahaya bagi kendaraan roda dua.', latitude: -6.2150, longitude: 106.8150, address: null },
      [['submitted', null, 5, ago(0, 20)]]);

    mk({ user_id: 4, category_id: 5, region_id: 10, title: 'Trotoar pecah depan Stasiun Manggarai', description: 'Paving block lepas dan pecah, menyulitkan pejalan kaki terutama pengguna kursi roda.', latitude: -6.2098, longitude: 106.8502, address: 'Pintu selatan Stasiun Manggarai' },
      [['submitted', null, 4, ago(1, 4)]]);

    mk({ user_id: 5, category_id: 2, region_id: 7, title: 'Lampu jalan mati di Satrio', description: 'Lampu jalan mati di dekat Mal Ambassador.', latitude: -6.2243, longitude: 106.8293, address: null, duplicate_of_id: 2 },
      [['submitted', null, 5, ago(5)], ['duplicate', 'Sudah dilaporkan sebelumnya dan sedang ditangani.', 1, ago(4, 20)]]);

    mk({ user_id: 5, category_id: 4, region_id: 5, title: 'Coretan di dinding taman', description: 'Ada coretan vandalisme di dinding taman.', latitude: -6.2270, longitude: 106.8000, address: null },
      [['submitted', null, 5, ago(20)], ['rejected', 'Vandalisme bukan termasuk kerusakan fasilitas yang ditangani kanal ini. Silakan laporkan ke kanal Satpol PP.', 1, ago(19)]]);

    const r9 = mk({ user_id: 4, category_id: 3, region_id: 10, title: 'Saluran depan pasar Manggarai mampet', description: 'Saluran mampet menyebabkan bau dan genangan di depan pasar.', latitude: -6.2105, longitude: 106.8470, address: 'Depan Pasar Manggarai' },
      [['submitted', null, 4, ago(30)], ['verified', null, 1, ago(29)], ['in_progress', 'Ditugaskan ke Sari Wulandari.', 1, ago(29)], ['under_review', 'Bukti penyelesaian dikirim petugas.', 3, ago(26)], ['completed', 'Bukti diterima.', 1, ago(25)]]);
    const a9 = assign(r9, 2, null, ago(29), false);
    evidence(r9, a9, 'Pembersihan saluran 50 m dan perbaikan tutup saluran yang patah.', 'approved', null, ago(26), ago(25));

    mk({ user_id: 5, category_id: 5, region_id: 9, title: 'Trotoar tertutup lapak dan rusak', description: 'Trotoar rusak sepanjang 20 meter di Jl. Tebet Raya.', latitude: -6.2330, longitude: 106.8540, address: 'Jl. Tebet Raya' },
      [['submitted', null, 5, ago(4)], ['verified', 'Valid. Menunggu penugasan petugas.', 1, ago(3, 10)]]);

    const r11 = mk({ user_id: 4, category_id: 1, region_id: 6, title: 'Jalan retak memanjang di Jl. Gandaria', description: 'Retakan memanjang sekitar 15 meter.', latitude: -6.2470, longitude: 106.7880, address: null },
      [['submitted', null, 4, ago(45)], ['verified', null, 1, ago(44)], ['in_progress', 'Ditugaskan ke Budi Santoso.', 1, ago(44)], ['under_review', null, 2, ago(41)], ['completed', 'Selesai.', 1, ago(40)]]);
    const a11 = assign(r11, 1, null, ago(44), false);
    evidence(r11, a11, 'Pengisian retakan dengan sealant aspal.', 'approved', null, ago(41), ago(40));

    mk({ user_id: 5, category_id: 2, region_id: 9, title: 'Lampu taman mati (laporan uji)', description: 'Laporan uji coba.', latitude: -6.2310, longitude: 106.8510, address: null, deleted_at: ago(1) },
      [['submitted', null, 5, ago(2)]]);

    // followed & notif
    d.followed_reports.push({ user_id: 4, report_id: 3, created_at: ago(8) }, { user_id: 5, report_id: 2, created_at: ago(5) });
    let nid = 0;
    const n = (u, r, t, m, at, read) => d.user_notifications.push({ id: ++nid, user_id: u, report_id: r, title: t, message: m, read_at: read ? at : null, created_at: at });
    n(4, 1, 'Laporan selesai', 'Laporan "Jalan berlubang besar di depan GBK pintu 7" telah selesai ditangani.', ago(10), true);
    n(4, 2, 'Laporan sedang ditangani', 'Petugas telah ditugaskan untuk laporan Anda.', ago(5, 20), true);
    n(4, 4, 'Laporan perlu direvisi', 'Admin meminta revisi: Mohon lengkapi foto bangku yang patah.', ago(2, 12), false);
    n(4, 3, 'Update laporan yang Anda ikuti', 'Bukti penyelesaian sedang direview admin.', ago(2), false);
    n(2, 3, 'Bukti ditolak', 'Bukti untuk laporan LPR-…-0003 ditolak. Silakan kirim ulang.', ago(4, 12), true);
    n(2, 2, 'Tugas baru', 'Anda ditugaskan pada laporan baru.', ago(5, 20), false);
    n(3, 2, 'Tugas baru', 'Anda ditugaskan menangani "Lampu PJU mati sepanjang 200 meter".', ago(5, 20), false);
    n(1, 3, 'Bukti menunggu review', 'Petugas Budi Santoso mengirim bukti penyelesaian.', ago(2), false);
    n(1, 5, 'Laporan baru', 'Laporan baru "Aspal amblas dekat jembatan Karet" menunggu verifikasi.', ago(0, 20), false);
    return d;
  }

  let cache = null;
  window.DB = {
    load() {
      if (cache) return cache;
      try { cache = JSON.parse(localStorage.getItem(KEY)); } catch (e) { cache = null; }
      if (!cache) { cache = seed(); this.save(); }
      return cache;
    },
    save() {
      try { localStorage.setItem(KEY, JSON.stringify(cache)); }
      catch (e) { console.error(e); throw new Error('Penyimpanan browser penuh. Jalankan DB.reset() di console atau gunakan foto lebih kecil.'); }
    },
    nextId(table) { const t = this.load()[table]; return t.reduce((m, r) => Math.max(m, r.id || 0), 0) + 1; },
    reset() { localStorage.removeItem(KEY); cache = null; this.load(); location.reload(); },
    placeholder: ph
  };
})();
