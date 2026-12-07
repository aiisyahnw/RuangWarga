/**
 * Konfigurasi aplikasi.
 * USE_MOCK = true  -> data disimpan di localStorage browser (untuk demo/desain tanpa backend).
 * USE_MOCK = false -> semua request dikirim ke Laravel di API_BASE (lihat README untuk daftar endpoint).
 */
window.APP_CONFIG = {
  APP_NAME: 'LaporFasum',
  USE_MOCK: true,
  API_BASE: 'http://localhost:8000/api',

  MAX_RESUBMIT: 2,               // reports.resubmission_count maksimal
  MAX_PHOTOS: 5,                 // foto per laporan / bukti
  MAX_FILE_SIZE: 5 * 1024 * 1024, // 5 MB
  ALLOWED_MIME: ['image/jpeg', 'image/png', 'image/webp'],
  TITLE_MAX: 150,
  PER_PAGE: 9,

  MAP_CENTER: [-6.2425, 106.8237], // Jakarta Selatan
  MAP_ZOOM: 13,
  // Tile peta. Server tile OpenStreetMap memblokir (403) request tanpa Referer,
  // misalnya saat file dibuka via file://, jadi dipakai CARTO Voyager (data OSM, gratis, tanpa API key).
  MAP_TILE_URL: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
  MAP_TILE_ATTR: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',

  /**
   * ASUMSI 8 STATUS LAPORAN (nilai tidak tercantum di ERD — sesuaikan dengan backend).
   * color = nama kelas badge di components.css (b-*)
   */
  STATUSES: {
    submitted:      { label: 'Menunggu Verifikasi', color: 'amber' },
    needs_revision: { label: 'Perlu Revisi',        color: 'orange' },
    verified:       { label: 'Terverifikasi',       color: 'blue' },
    rejected:       { label: 'Ditolak',             color: 'red' },
    duplicate:      { label: 'Duplikat',            color: 'gray' },
    in_progress:    { label: 'Sedang Ditangani',    color: 'indigo' },
    under_review:   { label: 'Review Bukti',        color: 'cyan' },
    completed:      { label: 'Selesai',             color: 'green' }
  },

  /**
   * Alur perpindahan status (asumsi):
   *  submitted      -> verified | rejected | needs_revision | duplicate   (admin)
   *  needs_revision -> submitted                                          (warga kirim ulang, maks MAX_RESUBMIT)
   *  verified       -> in_progress                                        (admin menugaskan petugas)
   *  in_progress    -> under_review                                       (petugas kirim bukti)
   *  under_review   -> completed (bukti disetujui) | in_progress (bukti ditolak)  (admin)
   */
  TRANSITIONS: {
    submitted: ['verified', 'rejected', 'needs_revision', 'duplicate'],
    needs_revision: ['submitted'],
    verified: ['in_progress'],
    in_progress: ['under_review'],
    under_review: ['completed', 'in_progress'],
    rejected: [], duplicate: [], completed: []
  },

  // status yang dianggap "sedang diproses" untuk statistik
  PROCESSING: ['verified', 'in_progress', 'under_review'],

  REVIEW_STATUSES: {
    pending:  { label: 'Menunggu Review', color: 'amber' },
    approved: { label: 'Disetujui',       color: 'green' },
    rejected: { label: 'Ditolak',         color: 'red' }
  },

  ROLE_LABELS: { admin: 'Admin', petugas: 'Petugas Lapangan', warga: 'Warga' }
};
