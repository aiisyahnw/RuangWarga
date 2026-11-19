RuangWarga — file perbaikan

Isi folder:
- index.html
- ruangwarga.css

Cara menjalankan di VS Code:
1. Simpan kedua file di folder yang sama.
2. Buka folder tersebut di VS Code.
3. Klik kanan index.html → Open with Live Server.
4. Pastikan komputer terhubung ke internet karena Tailwind CDN dan Google Fonts dimuat online.

Perbaikan utama:
- Urutan pemuatan Tailwind diperbaiki: CDN dimuat lebih dulu, lalu konfigurasi tema Tailwind.
- Link CSS lokal dipastikan mengarah ke ./ruangwarga.css.
- CSS dasar halaman dipertahankan sebagai fallback.

Catatan:
Halaman ini masih menggunakan utility class Tailwind dari CDN. Jika internet/CDN diblokir, tampilan utility Tailwind tidak akan muncul.
