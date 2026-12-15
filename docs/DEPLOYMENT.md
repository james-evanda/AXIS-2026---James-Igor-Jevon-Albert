# Deployment statis Vercel

Persiapan micro-edit 8, **15 Desember 2026**. Konfigurasi tersedia; belum ada deployment Vercel yang dibuat atau diuji. Lima blocker penyimpanan pada [UJI-AKHIR.md](UJI-AKHIR.md#blocker-yang-direproduksi) tetap terbuka. Persiapan hosting tidak menutup regresi aplikasi.

## Konfigurasi proyek

Root proyek adalah folder repository yang berisi `index.html` dan `vercel.json`.

| Pengaturan | Nilai |
| --- | --- |
| Framework Preset | Other (`framework: null`) |
| Install Command | Kosong (`installCommand: ""`) |
| Build Command | Kosong (`buildCommand: ""`) |
| Output Directory | `.` |
| Clean URLs | `false`; pertahankan ekstensi `.html` |
| Trailing Slash | `false` |

Nilai tersebut ditetapkan dalam [vercel.json](../vercel.json), dengan referensi schema resmi. Proyek HTML/CSS/JavaScript ini disajikan langsung. Konfigurasi tidak memakai rewrite SPA, redirect buatan, framework, atau build dependency. Lihat [pengaturan JSON Vercel](https://vercel.com/docs/project-configuration/vercel-json) dan [pengaturan build situs statis](https://vercel.com/docs/builds/configure-a-build#skip-build-step).

[.vercelignore](../.vercelignore) memakai allowlist: `index.html`, direktori `operator/`, `admin/`, `manajemen/`, `css/`, `js/`, serta `vercel.json` dan `LICENSE`. `tests/`, `docs/`, README, dan file kerja lokal tidak termasuk. Jika runtime kelak memakai direktori aset baru, tambahkan direktori itu beserta isinya ke allowlist dan periksa kembali referensi. Pola ini mengikuti [panduan .vercelignore](https://vercel.com/docs/deployments/vercel-ignore#allowlist).

## Persiapan preview — micro-edit 9

Sebelum menjalankan deployment, konfirmasikan akun/team pemilik dan project Vercel yang dituju, revisi yang akan diuji, serta persetujuan deployment preview. Data tersebut belum ditentukan pada micro-edit 8. Jangan menganggap preview yang berhasil terbit berarti blocker aplikasi sudah selesai.

Dengan Vercel CLI resmi tersedia dan akun sudah masuk, jalankan dari root repository pada tahap preview yang disetujui:

```sh
vercel link
vercel deploy --environment=preview
```

Saat linking, pilih akun/team dan project yang telah disetujui. Periksa pengaturan proyek pada tabel di atas. Perintah `link` menghubungkan direktori lokal ke project; opsi deployment memilih lingkungan preview. Rujukan: [vercel link](https://vercel.com/docs/cli/link), [vercel deploy — environment](https://vercel.com/docs/cli/deploy#environment). Perintah ini disiapkan sebagai instruksi; CLI belum dijalankan atau dipasang dalam micro-edit 8. File `.vercel/` hasil linking sudah diabaikan oleh Git.

Catat URL preview aktual dan revisi Git di `UJI-AKHIR.md`. Publikasi produksi tetap tahap micro-edit 10 setelah hasil preview ditinjau dan deployment produksi disetujui.

## Pemeriksaan preview yang diperlukan

1. Buka `/` pada sesi baru; data demo dan Coba cepat harus tersedia. Uji halaman awal ketiga peran, logout, dan pembatasan peran.
2. Buka langsung halaman bertingkat, misalnya `/admin/gaji.html`, setelah masuk dengan peran yang sesuai; reload harus tetap menampilkan halaman tersebut. Sebelum login, aplikasi boleh mengalihkan ke login sesuai guard yang ada.
3. Ikuti tautan gaji dari antrian; `?bulan=YYYY-MM` harus memilih bulan yang sama setelah reload. Periksa pula query bulan pada Jadwal.
4. Dari halaman lain, pilih Akun → Lihat tutorial. Pastikan kembali ke halaman awal peran dengan tutorial terbuka; query pemicu kemudian dibersihkan oleh aplikasi.
5. Periksa HTML, CSS, dan skrip relatif di semua direktori peran, termasuk `js/tutorial.js` dan `css/tutorial.css`. Uji font, foto/dokumen, dan alur utama. Font Google tetap merupakan sumber eksternal.
6. URL yang tidak ada harus menghasilkan 404, bukan halaman login berstatus 200 akibat fallback SPA. Pastikan `README.md`, `docs/UJI-AKHIR.md`, dan `tests/regresi.test.js` tidak disajikan dari deployment.
7. Uji origin baru dan dua tab pada origin yang sama. Data lokal tidak berpindah otomatis antara localhost, preview, dan produksi. Catat hasil nyata; jangan memindahkan status pengujian lokal menjadi hasil hosting.

## Bukti lokal micro-edit 8

- JSON diparse dan nilai konfigurasi diperiksa terhadap dokumentasi; tidak menjalankan validasi/build di layanan Vercel.
- Pola ignore diperiksa dengan matcher Git yang memakai `.vercelignore` sebagai exclude file; hasil dibandingkan dengan salinan sementara berisi hanya file terpilih: **80 file** (22 HTML, 47 JavaScript, 9 CSS, konfigurasi, dan license).
- **215 referensi lokal HTML** ditemukan dalam salinan tersebut. Server statis Python pada origin pengujian `http://127.0.0.1:8790` mengembalikan isi identik untuk 80 file; root dan tiga URL query memberi 200. Empat URL file hilang/terkecuali memberi 404.
- Browser pada salinan tersebut: direct nested entry tanpa sesi menuju login; login Admin dan tautan gaji November 2026 mempertahankan query bulan setelah reload; Lihat tutorial dari Gaji kembali ke Perlu diproses dan membuka tutorial.

Salinan sementara hanya dipakai untuk verifikasi, bukan output build proyek. Python tidak membaca `vercel.json` atau meniru CDN Vercel. Pengujian parser/pola, HTTP lokal, dan browser ini belum membuktikan deployment Git/CLI, redirect platform, cache, atau akses publik. Semuanya tetap harus diperiksa pada preview aktual.
