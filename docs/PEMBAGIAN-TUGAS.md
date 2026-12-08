# Pembagian Tugas (2 orang)

Acuan desain: Figma halaman **v3 - Final Design**.
Deadline pengumpulan: **Rabu, 9 Desember 2026, 23.59 WIB**.

## Aturan main

- `main` hanya diisi lewat Pull Request. Jangan push langsung ke `main`.
- Satu fitur = satu branch: `fitur/nama-fitur`.
- Teman yang tidak mengerjakan fitur itu yang mereview PR, lalu merge.
- Commit pendek dan jelas, contoh: `tambah halaman izin operator`.
- Nama class dan fungsi pakai Bahasa Indonesia, satu file HTML per layar.

## Langkah 0: Fondasi (sudah dibuat)

Branch: `fitur/fondasi-baru`. Harus masuk `main` dulu sebelum fitur lain dimulai. Cara push dan PR ada di `docs/PANDUAN-GITHUB.md`.

| File | Isi |
| --- | --- |
| `css/umum.css` | Warna v3, tombol, kartu, pill status, form, tabel, antrian, tracker, toast, modal |
| `css/operator.css` | Layout HP: topbar putih, menu bawah 5 tab, tombol utama menempel di bawah |
| `css/kantor.css` | Layout desktop Admin dan Manajemen |
| `js/umum.js` | Tanggal, rupiah, ikon, pill, toast, dialog konfirmasi, validasi form, foto, topbar dan menu |
| `js/data.js` | Data contoh 50 operator dan 36 unit, login, jadwal rotasi, status hari, rekap, jatah izin |
| `index.html` + `css/login.css` + `js/login.js` | Login ID + kata sandi, tombol Coba cepat |
| `operator/*.html`, `admin/*.html`, `manajemen/*.html` | Kerangka 20 halaman, masing-masing sudah punya topbar dan menu |
| `js/operator/*.js`, `js/admin/*.js`, `js/manajemen/*.js` | Satu file JS per halaman, isi kodenya di sini |

Tiap kerangka menampilkan kotak "Halaman ini belum dibuat" berisi nama branch dan pemiliknya. Ganti kotak itu dengan isi halaman sesuai Figma v3.

## Orang 1

| Urutan | Branch | Halaman | Catatan |
| --- | --- | --- | --- |
| 1 | `fitur/absensi` | `operator/hariini.html`, `operator/absen.html`, `admin/absensi.html`, `manajemen/absensi.html` | Absen di pos kumpul, status terlambat, 3 langkah kerja hari ini, rekap per operator |
| 2 | `fitur/cek-alat` | `operator/cekalat.html` | Angka meter + foto + checklist 10 item. Rusak/Hilang otomatis jadi laporan kerusakan |
| 3 | `fitur/kerusakan` | `admin/armada.html`, `manajemen/kerusakan.html` | Alur Dilaporkan → Diteruskan → Perbaikan → Verifikasi → Selesai |
| 4 | `fitur/jadwal` | `operator/jadwal.html`, `admin/jadwal.html` | Rotasi 5 kerja 2 libur, 7 grup, geser tiap minggu, SIO habis tidak dijadwalkan |

## Orang 2

| Urutan | Branch | Halaman | Catatan |
| --- | --- | --- | --- |
| 1 | `fitur/izin` | `operator/izin.html`, `admin/izin.html` | Jatah izin (diatur Manajemen), pribadi min. H-1, sakit wajib surat dokter dan tidak memotong jatah |
| 2 | `fitur/sio` | `operator/sio.html`, `admin/sio.html` | Panduan perpanjang, unggah SIO baru, verifikasi, peringatan 30 hari |
| 3 | `fitur/gaji` | `operator/gaji.html`, `admin/gaji.html` | Dihitung → Diajukan → Disetujui → Dibayar; lembur Sab/Min ×1,5; potong telat 25% |
| 4 | `fitur/kebijakan-audit` | `manajemen/kebijakan.html`, `manajemen/ringkasan.html`, `admin/audit.html`, `manajemen/audit.html` | Form kebijakan, ringkasan angka, daftar jejak aktivitas |

## Terakhir (setelah semua fitur di atas masuk `main`)

| Branch | Halaman | Siapa |
| --- | --- | --- |
| `fitur/antrian` | `admin/perlu-diproses.html`, `manajemen/persetujuan.html` | Orang 2 (mengumpulkan item dari izin, SIO, gaji, kerusakan, jadwal) |
| `fitur/tutorial` | `js/tutorial.js` + tombol "Lihat tutorial" di menu akun | Orang 1 (tutorial setelah login, beda tiap peran) |
| `fitur/rapikan` | README, uji di HP, uji keyboard, deploy Vercel | Berdua |

Beban kira-kira seimbang: Orang 1 memegang fitur yang logikanya berat (jadwal, cek alat), Orang 2 memegang lebih banyak halaman tapi logikanya lebih ringan.

## Jadwal kerja

| Waktu | Target |
| --- | --- |
| Selasa malam | `fitur/fondasi-baru` masuk `main` |
| Rabu pagi | Fitur 1–2 masing-masing masuk `main` |
| Rabu siang | Fitur 3–4 masing-masing masuk `main` |
| Rabu sore | Antrian, tutorial, deploy |
| Rabu malam | Video, PDF, kirim form sebelum 23.59 |

## Perintah Git per fitur

Langkah lengkapnya ada di `docs/PANDUAN-GITHUB.md` (Langkah 7).

## Supaya tidak bentrok

- `js/umum.js`, `js/data.js`, dan `css/umum.css` hanya diubah lewat PR kecil tersendiri, dan kabari teman dulu.
- Logika per fitur taruh di file sendiri, misalnya `js/izin.js` atau langsung di `js/operator/izin.js`, bukan ditumpuk di `data.js`.
- Fungsi `hitungAntrianAdmin` (fitur antrian) dan `mulaiTutorial` (fitur tutorial) sudah dipanggil `js/umum.js` kalau ada, jadi cukup dibuat di file baru dan dipasang di halaman.
- Satu orang satu halaman. Kalau perlu mengubah halaman milik teman, minta dia saja.
