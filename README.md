# RuangWarga — Frontend (HTML/CSS/JS)

Frontend statis RuangWarga, sistem pelaporan kerusakan fasilitas umum. Tanpa build tool atau framework: cukup HTML, CSS, dan JavaScript biasa. Peta memakai Leaflet (CDN).

## Menjalankan

```bash
# dari folder ini
python -m http.server 5500
# buka http://localhost:5500
```
Bisa juga lewat Live Server di VS Code. Jangan dibuka langsung via `file://` (drag ke browser): peta OpenStreetMap tidak akan tampil.

### Akun demo (mode mock)
Semua password: `password`

| Peran | Email |
|---|---|
| Warga | warga@demo.id, andi@demo.id |
| Petugas | petugas@demo.id (Kebayoran Baru), petugas2@demo.id (Setiabudi) |
| Admin | admin@demo.id |

Reset data demo: buka console browser, lalu jalankan `DB.reset()`.

## Mode mock vs Laravel

Atur di `js/config.js`:

- `USE_MOCK: true`: data disimpan di localStorage (`js/mock-db.js`). Semua alur bisa dicoba tanpa backend.
- `USE_MOCK: false`: semua request dikirim ke `API_BASE` dengan header `Authorization: Bearer <token>` (Sanctum).

## ⚠️ Asumsi yang perlu dicocokkan dengan backend

**6 nilai status** (`reports.status`) dan alurnya ada di `APP_CONFIG.STATUSES` / `TRANSITIONS`:

| Nilai | Label | Berikutnya |
|---|---|---|
| `submitted` | Menunggu Verifikasi | verified, rejected (admin) |
| `verified` | Terverifikasi | in_progress (saat admin menugaskan petugas) |
| `rejected` | Ditolak | — (alasan wajib diisi, termasuk untuk laporan dobel atau di luar kewenangan) |
| `in_progress` | Sedang Ditangani | under_review (petugas kirim bukti) |
| `under_review` | Review Bukti | completed (bukti disetujui) / in_progress (bukti ditolak) |
| `completed` | Selesai | — |

Nama peran di tabel `roles.name`: `admin`, `petugas`, `warga`. Kalau nilai di backend berbeda, cukup ubah di `config.js`.

## Peran

| Peran | Yang bisa dilakukan |
|---|---|
| Warga | Buat laporan, pantau status, ikuti laporan orang lain |
| Admin | Verifikasi/tolak laporan, tugaskan petugas, cek bukti penyelesaian, kelola akun petugas |
| Petugas | Kerjakan tugas dari admin, kirim bukti penyelesaian |

Kategori dan wilayah diisi lewat seeder (data awal), tidak diatur dari halaman admin.

## Struktur

```
index.html, laporan.html, laporan-detail.html, login.html, register.html,
lupa-password.html, reset-password.html
warga/    dashboard, buat-laporan, laporan-saya, laporan-detail, diikuti, notifikasi, profil
petugas/  dashboard, tugas, tugas-detail, notifikasi, profil
admin/    dashboard, laporan, laporan-detail, petugas, notifikasi, profil
css/      base.css, layout.css, components.css
js/       config.js, mock-db.js, api.js, auth.js, ui.js, layout.js
js/components/  map.js, uploader.js, region-select.js, report-view.js
js/pages/       satu file JS per halaman (atau per kelompok halaman)
```

Setiap HTML hanya berisi `<div id="content">`. `layout.js` membungkusnya dengan navbar atau sidebar sesuai atribut `<body data-layout data-role data-nav>`, sekaligus mengecek login dan peran (guard).

## Kontrak API untuk Laravel

Format daftar ber-pagination: `{ data: [...], meta: { page, per_page, total, last_page } }`.
Error validasi: status 422 `{ message, errors: { field: ["pesan"] } }`, langsung ditampilkan di bawah input.
Upload memakai `multipart/form-data` dengan field `images[]`.

| Method | Endpoint | Keterangan |
|---|---|---|
| POST | /login, /register, /logout | balikan `{ token, user: { id, name, email, phone, role } }` |
| POST | /forgot-password, /reset-password | |
| GET/PUT | /me · PUT /me/password | profil |
| GET | /stats | statistik publik |
| GET | /categories?all=1 · /regions | master |
| GET | /reports?q&category_id&region_id&status&page · /reports/{code} | publik, termasuk `histories`, `images`, `is_followed` |
| POST/DELETE | /reports/{code}/follow | ikuti / berhenti |
| GET | /me/followed-reports · /me/summary · /me/reports · /me/reports/{code} | warga |
| POST | /me/reports | buat laporan |
| GET | /notifications?unread · /notifications/unread-count | |
| POST | /notifications/{id}/read · /notifications/read-all | |
| GET | /officer/summary · /officer/assignments?scope=active\|history · /officer/assignments/{id} · /officer/assignments/by-report/{code} | petugas |
| POST | /officer/assignments/{id}/evidences | `action_description`, `images[]` |
| GET | /admin/stats · /admin/reports?q&status&category_id&region_id · /admin/reports/{code} | admin (detail termasuk `evidences` + foto privat) |
| POST | /admin/reports/{code}/verify\|reject | `{ note }` (wajib untuk reject) |
| POST | /admin/reports/{code}/assignments | `{ officer_id, notes }` (nonaktifkan penugasan lama) |
| GET | /admin/officers | petugas aktif |
| POST | /admin/evidences/{id}/review | `{ approve, review_notes }` |
| GET/POST/PUT | /admin/users?role=petugas · /admin/users/{id} · PUT /admin/users/{id}/active | kelola akun petugas, tanpa delete |
| GET | /admin/roles | read-only |

Foto bukti (`evidence_images`) ada di disk privat, jadi backend sebaiknya mengembalikan URL bertanda tangan (`temporaryUrl`) di field `path`.

## Pembaruan Maps (perbaikan frontend)

Pembaruan pada paket ini mencakup:
- Validasi latitude/longitude sebelum marker ditampilkan atau koordinat disimpan.
- Penanganan laporan tanpa koordinat valid pada peta sebaran.
- Pesan error ketika Leaflet/tile peta tidak tersedia.
- Kontrol pilihan basemap peta jalan dan satelit (Esri).
- Pencarian alamat/tempat pada form laporan menggunakan Nominatim (OpenStreetMap), dibatasi ke Indonesia dan hanya dipanggil setelah pengguna menekan Cari.
- Informasi akurasi GPS pada notifikasi lokasi.
- Validasi wajib titik lokasi sebelum laporan dikirim.
- Perbaikan resize peta saat berpindah tampilan daftar/peta.

### Catatan pengujian
- Jalankan aplikasi melalui server lokal (misalnya VS Code Live Server atau `python -m http.server`), bukan `file://`.
- Peta, pencarian alamat, dan GPS memerlukan internet. GPS browser umumnya memerlukan HTTPS atau localhost serta izin lokasi.
- Pencarian alamat memakai layanan publik Nominatim. Gunakan secara wajar; untuk penggunaan produksi dengan trafik tinggi, siapkan layanan geocoding sendiri atau provider dengan SLA.
- Basemap satelit menggunakan Esri World Imagery. Periksa ketentuan penggunaan/atribusi Esri sebelum deployment publik.
- `USE_MOCK: true` tetap dipertahankan. Paket ini memperbaiki frontend; belum menguji integrasi backend Laravel atau validasi server-side.
