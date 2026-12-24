# Deployment statis Vercel

ALBERA disajikan sebagai situs statis. Catatan tim menyebutkan bahwa produksi dideploy otomatis dari branch `main` ke [ALBERA di Vercel](https://albera-app.vercel.app). Verifikasi integrasi ini memeriksa aset dan konfigurasi secara lokal. Akses publik serta revisi yang sedang disajikan perlu diperiksa pada deployment yang dituju.

## Konfigurasi proyek

Root proyek adalah folder repository yang berisi `index.html` dan `vercel.json`.

| Pengaturan | Nilai |
| --- | --- |
| Framework Preset | Other (`framework: null`) |
| Install Command | Kosong (`installCommand: ""`) |
| Build Command | Kosong (`buildCommand: ""`) |
| Output Directory | `.` |
| Clean URLs | `false` (ekstensi `.html` dipertahankan) |
| Trailing Slash | `false` |

Nilai tersebut ditetapkan dalam [vercel.json](../vercel.json), dengan referensi schema resmi. Proyek HTML/CSS/JavaScript ini disajikan langsung. Konfigurasi tidak memakai rewrite SPA, redirect buatan, framework, atau build dependency. Lihat [pengaturan JSON Vercel](https://vercel.com/docs/project-configuration/vercel-json) dan [pengaturan build situs statis](https://vercel.com/docs/builds/configure-a-build#skip-build-step).

[.vercelignore](../.vercelignore) mengizinkan `index.html`, direktori `operator/`, `admin/`, `manajemen/`, `partner/`, `css/`, dan `js/`, serta `vercel.json` dan `LICENSE`. Tes, dokumentasi, README, dan file kerja lokal dikecualikan. [Panduan .vercelignore](https://vercel.com/docs/deployments/vercel-ignore)

## Preview deployment

Untuk membuat preview melalui CLI, masuk ke akun Vercel yang memiliki akses ke proyek, lalu jalankan dari root repository.

```sh
vercel link
vercel deploy
```

Pilih tim dan proyek yang sesuai saat linking. Catat URL preview dan revisi Git yang diuji. File `.vercel/` hasil linking diabaikan oleh Git. [Vercel link](https://vercel.com/docs/cli/link) · [Vercel deploy](https://vercel.com/docs/cli/deploy)

## Pemeriksaan preview yang diperlukan

1. Buka `/` pada sesi baru. Uji Coba cepat, halaman awal, keluar, dan pembatasan akses untuk Operator, Admin, Manajemen, dan Partner.
2. Buka langsung halaman bertingkat, misalnya `/admin/gaji.html`, setelah masuk dengan peran yang sesuai; reload harus tetap menampilkan halaman tersebut. Sebelum login, aplikasi boleh mengalihkan ke login sesuai guard yang ada.
3. Ikuti tautan gaji dari antrian; `?bulan=YYYY-MM` harus memilih bulan yang sama setelah reload. Periksa pula query bulan pada Jadwal.
4. Dari halaman lain, pilih Akun → Lihat tutorial. Pastikan kembali ke halaman awal peran dengan tutorial terbuka; query pemicu kemudian dibersihkan oleh aplikasi.
5. Periksa HTML, CSS, dan skrip relatif di semua direktori peran, termasuk `js/tutorial.js` dan `css/tutorial.css`. Uji font, foto/dokumen, dan alur utama. Font Google tetap merupakan sumber eksternal.
6. URL yang tidak ada harus menghasilkan 404, bukan halaman login berstatus 200 akibat fallback SPA. Pastikan `README.md`, `docs/UJI-AKHIR.md`, dan `tests/regresi.test.js` tidak disajikan dari deployment.
7. Uji origin baru dan dua tab pada origin yang sama. Data lokal tidak berpindah otomatis antara localhost, preview, dan produksi. Catat hasil nyata; jangan memindahkan status pengujian lokal menjadi hasil hosting.
8. Untuk absensi GPS, gunakan URL HTTPS pada preview atau produksi dan izinkan akses lokasi. Uji posisi di dalam dan di luar radius. Pada pos contoh yang aktif, coba **Pakai lokasi simulasi** dan periksa penanda pada bukti absensi serta audit.

## Bukti lokal micro-edit 8

- JSON diparse dan nilai konfigurasi diperiksa terhadap dokumentasi; tidak menjalankan validasi/build di layanan Vercel.
- Pola ignore diperiksa dengan matcher Git yang memakai `.vercelignore` sebagai exclude file; hasil dibandingkan dengan salinan sementara berisi hanya file terpilih: **80 file** (22 HTML, 47 JavaScript, 9 CSS, konfigurasi, dan license).
- **215 referensi lokal HTML** ditemukan dalam salinan tersebut. Server statis Python pada origin pengujian `http://127.0.0.1:8790` mengembalikan isi identik untuk 80 file; root dan tiga URL query memberi 200. Empat URL file hilang/terkecuali memberi 404.
- Browser pada salinan tersebut: direct nested entry tanpa sesi menuju login; login Admin dan tautan gaji November 2026 mempertahankan query bulan setelah reload; Lihat tutorial dari Gaji kembali ke Perlu diproses dan membuka tutorial.

Salinan sementara hanya dipakai untuk verifikasi, bukan output build proyek. Python tidak membaca `vercel.json` atau meniru CDN Vercel. Pengujian parser/pola, HTTP lokal, dan browser ini belum membuktikan deployment Git/CLI, redirect platform, cache, atau akses publik. Semuanya tetap harus diperiksa pada preview aktual.
