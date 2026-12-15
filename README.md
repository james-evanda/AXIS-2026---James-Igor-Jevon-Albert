# ALBERA — Sistem Manajemen Operator Alat Berat

> AXIS 2026 | Frontend Development Competition | GALAKSI 2026

**Kategori:** B — Organizational Management & Governance

**Tim:** Belum dikonfirmasi untuk publikasi.

**Perguruan Tinggi:** BINUS University

**Status proyek:** Prototipe frontend; verifikasi akhir masih memiliki **5 blocker penyimpanan**. Deployment belum diverifikasi. Lihat [catatan verifikasi](docs/UJI-AKHIR.md#micro-edit-6--regresi-fungsional).

## 1. Ringkasan Proyek

Perusahaan penyedia jasa alat berat masih banyak mencatat absensi operator, kondisi unit, izin, masa berlaku SIO (Surat Izin Operator), dan gaji lewat kertas, chat, atau spreadsheet terpisah. Akibatnya kerusakan atau komponen yang hilang sulit dilacak ke operator dan tanggalnya, operator dengan SIO kedaluwarsa masih bisa terjadwal, dan hitungan gaji rawan salah.

ALBERA menyatukan alur tersebut untuk tiga peran. **Operator** absen di pos kumpul, memotret kilometer/hour meter dan mengisi checklist kondisi alat sebelum dan sesudah kerja, mengajukan izin, dan mengunggah SIO baru. **Admin** menyusun jadwal rotasi, memproses izin dan SIO, merekap absensi, mengajukan gaji, dan mencatat hasil perbaikan. **Manajemen** meninjau gaji, memerintahkan serta memverifikasi perbaikan, dan menetapkan kebijakan. Status, riwayat proses, dan jejak audit membantu menelusuri aktivitas pada data demo.

Aplikasi memakai data simulasi dalam browser. Batas penyimpanan dan hasil pengujian dijelaskan pada bagian 4 dan 7.

## 2. Kategori Studi Kasus

**Kategori terpilih:** B. Organizational Management & Governance. Aplikasi berisi pengajuan layanan (izin, pembaruan SIO, laporan kerusakan), persetujuan antarperan, serta pemantauan administrasi absensi, jadwal, armada, penggajian, dan perbaikan.

## 3. Fitur Utama

| No. | Fitur | Peran pengguna | Keterangan |
| --- | --- | --- | --- |
| 1 | Navigasi dan antrian tugas | Semua peran | Menu dan notifikasi sesuai peran; Perlu diproses untuk Admin dan Persetujuan untuk Manajemen mengumpulkan tugas yang memerlukan tindakan |
| 2 | Pencarian dan filter | Admin, Manajemen | Penyaringan sesuai halaman, termasuk operator, absensi, izin, SIO, dan aktivitas audit |
| 3 | Absensi di pos kumpul | Operator | Absen sebelum berangkat; lewat jam masuk otomatis tercatat terlambat |
| 4 | Cek awal dan akhir alat | Operator → Admin | Foto meter diperkecil di browser dan checklist 10 item; temuan Rusak/Hilang menjadi laporan kerusakan |
| 5 | Izin dan sakit | Operator → Admin | Pribadi minimal H-1; pengajuan menunggu mencadangkan jatah tahunan; sakit wajib surat dokter dan tidak memakai jatah pribadi; keputusan tampil di riwayat |
| 6 | Sertifikat SIO | Operator → Admin | Panduan perpanjangan, unggah dan review dokumen; peringatan mengikuti kebijakan (awal 30 hari); SIO kedaluwarsa membatasi jadwal |
| 7 | Penjadwalan rotasi | Admin | Rotasi 5 hari kerja / 2 libur untuk 50 operator; kelompok libur bergeser tiap minggu; unit siap, cadangan, dan masa berlaku SIO diperhitungkan; tersedia edit sel yang diizinkan |
| 8 | Penggajian bulanan | Admin → Manajemen → Admin | Upah, lembur akhir pekan, dan potongan; pengajuan mengunci snapshot; penolakan dengan catatan dapat direvisi; persetujuan diikuti pencatatan dibayar oleh Admin |
| 9 | Kerusakan dan perbaikan | Operator → Admin → Manajemen | Dilaporkan → diteruskan → perbaikan → verifikasi → selesai; hasil dapat dikembalikan dengan alasan, dengan riwayat tindakan dan biaya |
| 10 | Kebijakan | Manajemen | Jatah izin, jam masuk, upah harian, pengali lembur, potongan terlambat, peringatan SIO, dan pembayaran hari sakit |
| 11 | Ringkasan dan Audit | Admin, Manajemen sesuai halaman | Ringkasan operasional untuk Manajemen; Audit berisi aktivitas yang dapat dicari/disaring. **Ekspor CSV tersedia pada halaman Jejak audit**, mengikuti filter |
| 12 | Tutorial per peran | Semua peran | Muncul pada halaman awal saat pertama digunakan per peran di origin browser tersebut; dapat dilewati, diselesaikan, dan dibuka ulang dari menu akun |

Fitur di atas tersedia pada prototipe. Lima kasus penyimpanan yang masih gagal dicantumkan di bagian 7; keberadaan fitur tidak berarti seluruh kondisi kegagalannya sudah lulus.

## 4. Teknologi yang Digunakan

- Frontend: HTML5, CSS3, dan JavaScript tanpa framework atau proses build. Satu file HTML per layar.
- Sumber data: simulasi **50 operator dan 36 unit alat berat**, dibuat otomatis berdasarkan tanggal perangkat, dengan jadwal/riwayat bulan berjalan dan bulan sebelumnya.
- Penyimpanan: `localStorage` untuk data demo, sesi, dan status tutorial. Tidak ada API, database server, atau sinkronisasi antarperangkat.
- Tipografi: IBM Plex Sans dan IBM Plex Mono dari Google Fonts, dengan font sistem sebagai fallback. Styling mengikuti implementasi Figma v3 yang telah disepakati.
- Hosting: konfigurasi statis Vercel telah disiapkan; deployment dan URL publik belum diverifikasi. Lihat [panduan deployment](docs/DEPLOYMENT.md).

Struktur folder:

```text
index.html              halaman login
operator/               7 layar Operator dengan layout HP
admin/                  8 layar Admin
manajemen/              6 layar Manajemen
css/                    style bersama, peran, fitur, dan tutorial
js/umum.js              tanggal, rupiah, validasi, dialog, menu, dan foto
js/data.js              data contoh, penyimpanan, dan aturan dasar
js/<fitur>.js           logika bersama fitur dan antrian
js/tutorial.js          tutorial dan pengelolaan fokusnya
js/<peran>/<layar>.js    kode tiap layar
tests/                  tes Node dengan data/storage terisolasi
docs/UJI-AKHIR.md       bukti pengujian, batas cakupan, dan blocker terbuka
docs/                   panduan penggunaan template dan pengumpulan
```

Data dibagi oleh tab pada **origin yang sama** (protokol, host, dan port yang sama). `localhost`, `127.0.0.1`, port lain, dan URL hosting memiliki penyimpanan berbeda. Menghapus data situs atau memakai profil baru memulai data demo baru. Tanggal/jam mengikuti perangkat/browser; total demo dapat berubah menurut waktu dan aktivitas yang dicoba.

Login dan pembatasan peran berjalan di sisi klien untuk demonstrasi. Tidak ada autentikasi atau otorisasi server; data dan sesi lokal dapat diubah melalui browser. Foto diperkecil di browser lalu disimpan bersama data, sehingga tetap memakai kuota `localStorage`. Gunakan data contoh, bukan dokumen pribadi atau data operasional.

## 5. Alur Pengguna

1. **Operator** melihat tiga langkah hari ini: absen di pos kumpul, cek awal alat, lalu cek akhir. Temuan Rusak/Hilang membuat laporan kerusakan dan menandai unit rusak.
2. **Operator** mengajukan izin pribadi atau sakit. **Admin** menyetujui atau menolak dengan alasan; Operator melihat keputusan di riwayat dan notifikasi.
3. **Admin** meneruskan kerusakan. **Manajemen** memberi instruksi dan prioritas. Admin mengajukan hasil beserta tindakan dan biaya. Manajemen menyetujui atau mengembalikannya dengan alasan; unit menjadi siap jika tidak nonaktif dan tidak memiliki laporan lain yang belum selesai.
4. **Operator** mengunggah SIO baru. **Admin** melihat dokumen, lalu memverifikasi atau menolak dengan alasan. Verifikasi mengganti SIO aktif dan mengisi ulang jadwal mendatang yang sebelumnya terhalang SIO.
5. Untuk bulan yang sudah berakhir, **Admin** memeriksa Penggajian dan mengajukannya. **Manajemen** menyetujui atau menolak dengan catatan. Admin dapat menghitung pratinjau revisi dan mengajukan ulang; riwayat revisi tetap disimpan. Setelah disetujui, Admin mencatat status dibayar. Aplikasi mencatat status pembayaran, tanpa mentransfer uang.
6. **Manajemen** melihat Ringkasan dan mengatur Kebijakan. Kedua peran kantor dapat meninjau Jejak audit dan mengunduh hasil filter sebagai CSV.

## 6. Menjalankan Karya

Prasyarat: browser modern dengan JavaScript dan `localStorage` aktif, serta server statis. Contoh berikut memakai Python 3. Aplikasi tidak memerlukan instalasi paket atau proses build; Node.js hanya diperlukan untuk tes pada bagian 7.

1. Buka terminal pada root repository, yaitu folder yang berisi `index.html`.
2. Jalankan:

   ```sh
   python -m http.server 8000 --bind 127.0.0.1
   ```

3. Buka [http://127.0.0.1:8000](http://127.0.0.1:8000) pada browser. Jika port digunakan, pilih port lain pada perintah dan URL yang sama.
4. Pada **Coba cepat**, pilih **Operator**, **Admin**, atau **Manajemen**, lalu klik **Masuk**. Ikuti tutorial atau pilih **Lewati** untuk mencoba alur utama.
5. Untuk mencoba peran lain dengan data yang sama, pilih **Keluar** dari menu akun, lalu masuk sebagai peran berikutnya pada origin yang sama.

Gunakan URL HTTP dari server statis agar perilaku halaman dan penyimpanan konsisten. Google Fonts memerlukan koneksi internet; font sistem dipakai jika font tersebut tidak tersedia.

Untuk membuka tutorial lagi, pilih **Akun → Lihat tutorial**. Dari halaman lain, aplikasi kembali ke halaman awal peran dan memulai tutorial. Status selesai/lewati disimpan per peran pada origin tersebut.

**Reset data demo** pada menu akun menghapus perubahan data dan status tutorial di origin aktif, lalu membuat contoh baru. Gunakan saat ingin mengulang demonstrasi dari awal. Hentikan server dengan `Ctrl+C` setelah selesai.

[Konfigurasi dan instruksi preview Vercel](docs/DEPLOYMENT.md) tersedia untuk tahap deployment yang disetujui. Pemeriksaan saat ini bersifat lokal; URL preview dan produksi belum tersedia pada dokumentasi ini.

## 7. Pengujian Fungsional

Jalankan dari root repository dengan Node.js yang mendukung opsi berikut. Lingkungan verifikasi memakai **Node.js v26.9.0**; contoh server lokal diperiksa dengan **Python 3.14.6**.

```sh
node --test --test-isolation=none tests/antrian.test.js tests/gaji.test.js tests/regresi.test.js
```

Tes memakai skrip aplikasi asli dengan fixture storage/sesi terisolasi, tanpa mengubah data browser. Opsi tanpa isolasi dipakai untuk menghindari pembatasan subprocess pada lingkungan verifikasi.

**Hasil tercatat 15 Desember 2026: 59 tes — 54 lulus dan 5 TODO yang gagal.** Ke-46 tes lama tetap lulus; suite regresi menambah 8 tes lulus dan 5 reproduksi blocker. Node mengembalikan exit code 0 karena penanda TODO; ini **bukan hasil seluruh tes lulus**. Lihat baris `BLOCKER:` dan [rincian verifikasi akhir](docs/UJI-AKHIR.md#micro-edit-6--regresi-fungsional).

| Skenario | Hasil yang diharapkan | Hasil aktual tercatat | Status |
| --- | --- | --- | --- |
| Alur lintas peran | Pengajuan, keputusan, revisi, dan riwayat sesuai data | Browser: izin, keputusan SIO, pembuatan jadwal, siklus perbaikan, serta gaji sampai dibayar; angka dan riwayat diperiksa setelah reload | Lulus pada cakupan yang dicatat |
| Form dan keyboard | Pesan terkait field; fokus dapat dioperasikan dan dikembalikan | Contoh form, menu, dialog, skip link, dan area scroll pada tiga peran diperiksa; fokus dialog diperbaiki pada micro-edit 4 | Lulus pada cakupan yang dicatat |
| Responsif dan tutorial | Kontrol terlihat pada viewport yang diuji | Tujuh layar Operator diperiksa pada tujuh ukuran; tutorial tiga peran mencakup 175 kombinasi langkah/viewport | Lulus pada konten/ukuran yang dicatat |
| Sintaks dan referensi lokal | Skrip valid, file lokal ditemukan | 47 skrip aplikasi dan 215 referensi lokal HTML diperiksa | Lulus |
| Gagal simpan dan data usang | Tidak ada sukses palsu atau hilangnya perubahan tab lain | Lima reproduksi cacat masih gagal; rincian di bawah | **Gagal / blocker terbuka** |
| Ponsel fisik, browser kedua, dan hosting | Alur kritis bekerja pada lingkungan tersebut | Belum diverifikasi; emulasi viewport tidak mewakili perangkat fisik | Belum diuji |

**Blocker terbuka:** cek awal alat, unggah SIO, edit sel jadwal, dan perubahan Kebijakan dapat melaporkan sukses saat write storage gagal; pengajuan SIO dari cache lama juga dapat menghapus audit yang dibuat tab lain. [Temuan B01–B05 dan usulan micro-edit 6a/6b](docs/UJI-AKHIR.md#blocker-yang-direproduksi) mencatat reproduksi, file terkait, dan verifikasi yang diperlukan. Perbaikan tersebut belum diterapkan. Pemeriksaan ini belum menutup verifikasi akhir atau kesiapan deployment.

## 8. Tautan Karya

- **Website yang sudah di-deploy:** Belum dicatat atau diverifikasi.
- **Repository source code:** [AXIS-2026---James-Igor-Jevon-Albert](https://github.com/james-evanda/AXIS-2026---James-Igor-Jevon-Albert). Akses publik untuk juri belum diverifikasi.
- **Video demo (maksimal 3 menit):** Tautan belum diberikan.
- **Dokumen ringkasan PDF (3 sampai 5 halaman):** Tautan atau file belum diberikan.

[Checklist pengumpulan](docs/CHECKLIST-PENGUMPULAN.md) masih perlu diselaraskan pada tahap final, termasuk verifikasi akses tautan. Acuan hasil teknis terbaru adalah [UJI-AKHIR.md](docs/UJI-AKHIR.md).

## 9. Akun Demonstrasi untuk Juri

Halaman login menyediakan **Coba cepat**, yang mengisi formulir secara otomatis. Pilih peran, lalu klik **Masuk**.

| Peran | Akun contoh | Halaman awal |
| --- | --- | --- |
| Operator | Budi Santoso — `OP001` | Hari ini |
| Admin Operasional | Rina Kusumawati — `ADM01` | Perlu diproses |
| Manajemen | Hendra Wijaya — `MGR01` | Persetujuan |

Gunakan browser dan origin yang sama saat berpindah peran agar pengajuan dan keputusan memakai data demo yang sama. Kata sandi tidak dicantumkan di README; Coba cepat sudah menyediakan pengisian untuk demonstrasi. Mekanisme ini merupakan login demo di sisi klien sebagaimana dijelaskan pada bagian 4.

## 10. Tim Pengembang

Nama tim dan daftar anggota yang disetujui untuk publikasi belum dikonfirmasi. Informasi tersebut perlu dilengkapi oleh tim sebelum pengumpulan.

## 11. Lisensi dan Atribusi

- Kode sumber: MIT License (lihat [LICENSE](LICENSE)).
- Ikon: [Lucide](https://lucide.dev), ISC License, disalin sebagai SVG inline.
- Font: [IBM Plex Sans dan IBM Plex Mono](https://github.com/IBM/plex), SIL Open Font License 1.1, dimuat dari Google Fonts.
- Seluruh nama operator, nomor SIO, unit alat berat, dan angka lain di aplikasi adalah data simulasi.

---

**AXIS 2026**  
*Where Innovation Meets Web Technology.*
