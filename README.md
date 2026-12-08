# ALBERA — Sistem Manajemen Operator Alat Berat

> AXIS 2026 | Frontend Development Competition | GALAKSI 2026

**Kategori:** B — Organizational Management & Governance

**Tim:** [Nama Tim]

**Perguruan Tinggi:** BINUS University

**Status proyek:** Dalam pengembangan

## 1. Ringkasan Proyek

Perusahaan penyedia jasa alat berat masih banyak mencatat absensi operator, kondisi unit, izin, masa berlaku SIO (Surat Izin Operator), dan gaji lewat kertas, chat, atau spreadsheet terpisah. Akibatnya kerusakan atau komponen yang hilang sulit dilacak ke operator dan tanggalnya, operator dengan SIO kedaluwarsa masih bisa terjadwal, dan hitungan gaji (lembur akhir pekan, potongan terlambat, hari tidak masuk) rawan salah.

Aplikasi ini menyatukan alur tersebut untuk tiga peran. **Operator** absen di titik kumpul, memotret kilometer/hour meter dan mengisi checklist kondisi alat sebelum dan sesudah kerja, mengajukan izin, dan mengunggah SIO baru. **Admin** menyusun jadwal rotasi 50 operator, menyetujui izin, merekap absensi, menghitung gaji, memverifikasi SIO, dan memproses perbaikan. **Manajemen** menyetujui gaji, memerintahkan serta memverifikasi perbaikan, dan menetapkan kebijakan. Setiap langkah tercatat sehingga statusnya bisa dilacak siapa saja yang berwenang.

## 2. Kategori Studi Kasus

Pilih **satu** kategori yang sesuai:

- **A. Business & Enterprise Digitalization:** digitalisasi proses bisnis, produk, transaksi, dan persediaan.
- **B. Organizational Management & Governance:** pengajuan layanan, persetujuan, dan pemantauan administrasi organisasi.
- **C. Collaborative Digital Enterprise Platform:** manajemen proyek, kolaborasi, pembagian tugas, dan ringkasan aktivitas.

**Kategori terpilih:** B. Organizational Management & Governance. Aplikasi ini berisi pengajuan layanan (izin, pembaruan SIO, laporan kerusakan), persetujuan bertingkat dari Operator ke Admin lalu Manajemen, dan pemantauan status administrasi (absensi, jadwal, armada, penggajian, perbaikan).

## 3. Fitur Utama

| No. | Fitur | Peran pengguna | Keterangan |
| --- | --- | --- | --- |
| 1 | Navigasi ke fitur utama | Semua peran | Menu per peran, notifikasi tugas yang perlu tindakan, dapat dipakai dengan papan ketik |
| 2 | Pencarian atau penyaringan data | Admin, Manajemen | Cari dan saring rekap absensi, pengajuan izin, SIO, dan jadwal; urutkan; ekspor CSV |
| 3 | Absensi di titik kumpul | Operator | Absen sebelum berangkat ke lokasi; lewat jam masuk otomatis tercatat terlambat |
| 4 | Laporan kerja alat (cek awal dan akhir) | Operator → Admin | Foto kilometer/hour meter (dikompres otomatis) dan checklist 10 item; temuan Rusak/Hilang otomatis menjadi laporan kerusakan |
| 5 | Izin dan sakit | Operator → Admin | Jatah izin per tahun ditetapkan Manajemen; jatah habis berarti tidak bisa izin; sakit wajib surat dokter dan tidak memotong jatah |
| 6 | Sertifikat SIO | Operator → Admin | Panduan langkah perpanjangan, unggah SIO baru, verifikasi Admin; peringatan 30 hari sebelum habis; SIO kedaluwarsa tidak bisa dijadwalkan |
| 7 | Penjadwalan rotasi | Admin | Generate otomatis 5 hari kerja / 2 libur untuk 50 operator; hari libur bergeser tiap minggu agar giliran Sabtu–Minggu adil; ubah per sel |
| 8 | Penggajian bulanan | Admin → Manajemen | Hari kerja × upah harian, lembur Sabtu–Minggu, potongan terlambat; Manajemen menyetujui atau menolak dengan catatan |
| 9 | Alur kerusakan dan perbaikan | Operator → Admin → Manajemen | Dilaporkan → diteruskan → perintah perbaikan → selesai diperbaiki → verifikasi |
| 10 | Pengaturan kebijakan | Manajemen | Jatah izin, jam masuk, upah harian, pengali lembur, persen potongan terlambat, kebijakan hari sakit |

## 4. Teknologi yang Digunakan

- Teknologi frontend: HTML5, CSS3, dan JavaScript tanpa framework dan tanpa proses build. Satu file HTML per layar.
- Sumber data: data simulasi (50 operator, 36 unit alat berat, riwayat sekitar satu bulan) yang dibuat otomatis lalu disimpan di `localStorage` browser.
- Hosting: [Nama layanan, contoh: Vercel].

Struktur folder:

```
index.html              halaman login
operator/               7 layar operator (tampilan HP)
admin/                  8 layar admin (desktop)
manajemen/              6 layar manajemen (desktop)
css/umum.css            warna, tombol, kartu, form, tabel
css/operator.css        layout HP
css/kantor.css          layout desktop
js/umum.js              fungsi bersama (tanggal, rupiah, validasi, menu)
js/data.js              data contoh dan aturan (jadwal, absensi, jatah izin)
js/<peran>/<layar>.js   kode tiap layar
docs/                   panduan template, pembagian tugas, panduan GitHub
```

## 5. Alur Pengguna

1. **Operator** masuk dan melihat tiga langkah hari ini. Ia absen di pos kumpul, mengisi cek awal alat (foto meter + checklist), bekerja, lalu mengisi cek akhir. Bila ada item **Rusak** atau **Hilang**, sistem langsung membuat laporan kerusakan dan menandai unit rusak.
2. **Operator** mengajukan izin pribadi sambil melihat sisa jatah, atau izin sakit dengan foto surat dokter. **Admin** menyetujui atau menolak dengan alasan; operator melihat hasilnya di riwayat dan notifikasi.
3. **Admin** meneruskan laporan kerusakan. **Manajemen** memberi instruksi perbaikan dan prioritas. **Admin** menandai selesai beserta tindakan dan biaya. **Manajemen** menyetujui hasilnya, lalu unit kembali berstatus operasional.
4. Di akhir bulan, **Admin** membuka Penggajian. Angka terhitung otomatis dari absensi, lalu Admin mengajukannya. **Manajemen** menyetujui, atau menolak dengan catatan agar Admin memperbaiki dan mengajukan ulang.

## 6. Menjalankan Karya

Tidak perlu instalasi atau runtime khusus. Pilih salah satu:

- Buka `index.html` langsung di browser modern (Chrome, Edge, Firefox), atau
- Jalankan server statis dari folder repository, misalnya `python -m http.server 8000`, lalu buka `http://localhost:8000`.

Di halaman login, klik salah satu tombol **Coba cepat** (Operator, Admin, Manajemen) lalu **Masuk**.

Deploy sebagai situs statis, misalnya dengan Vercel: `npm i -g vercel`, lalu `vercel --prod` dari folder repository.

Data contoh dibuat otomatis saat aplikasi pertama kali dibuka. Untuk mengembalikan data ke kondisi awal, buka menu akun lalu pilih **Reset data demo**.

## 7. Pengujian Fungsional

| Skenario | Hasil yang diharapkan | Hasil aktual | Status |
| --- | --- | --- | --- |
| Buka menu utama | Halaman tujuan tampil | [Isi setelah semua fitur selesai] | [Lulus/Belum] |
| Coba fitur utama | Hasil sesuai tugas pengguna | [Isi setelah semua fitur selesai] | [Lulus/Belum] |
| Validasi formulir | Pesan kesalahan tampil di samping field | Login: ID kosong, ID tidak dikenal, kata sandi salah | Lulus |
| Navigasi papan ketik | Fokus dapat diikuti | [Isi setelah semua fitur selesai] | [Lulus/Belum] |
| Tampilan mobile | Antarmuka responsif | Login dan 21 kerangka halaman tanpa scroll horizontal di lebar 390 px | Lulus |

## 8. Tautan Karya

- **Website yang sudah di-deploy:** [https://...]
- **Repository source code:** https://github.com/james-evanda/AXIS-2026---James-Igor-Jevon-Albert
- **Video demo (maksimal 3 menit):** [https://...]
- **Dokumen ringkasan PDF (3 sampai 5 halaman):** [Tautan atau nama file]

Pastikan seluruh tautan dapat diakses oleh dewan juri selama penjurian.

## 9. Akun Demonstrasi untuk Juri

Halaman login menyediakan tombol **Coba cepat** untuk peran Operator (Budi Santoso, OP001), Admin (ADM01), dan Manajemen (MGR01), sehingga juri tidak perlu mengetik kredensial. Kata sandi akun demo dikirim lewat formulir pengumpulan resmi, tidak ditulis di README ini.

## 10. Tim Pengembang

[Nama anggota tim, bila seluruh anggota menyetujui publikasi.]

## 11. Lisensi dan Atribusi

- Kode sumber: MIT License (lihat `LICENSE`).
- Ikon: [Lucide](https://lucide.dev), ISC License, disalin sebagai SVG inline.
- Font: [IBM Plex Sans dan IBM Plex Mono](https://github.com/IBM/plex), SIL Open Font License 1.1, dimuat dari Google Fonts.
- Seluruh nama operator, nomor SIO, unit alat berat, dan angka lain di aplikasi adalah data simulasi.

---

**AXIS 2026**  
*Where Innovation Meets Web Technology.*
