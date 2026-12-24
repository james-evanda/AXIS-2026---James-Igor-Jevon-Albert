# ALBERA — Sistem Manajemen Operator Alat Berat

> AXIS 2026 | Frontend Development Competition | GALAKSI 2026

**Kategori:** B — Organizational Management & Governance

**Tim:** Belum dikonfirmasi untuk publikasi.

**Perguruan Tinggi:** BINUS University

**Status proyek:** Prototipe frontend dengan 29 layar untuk empat peran; seluruh 128 tes otomatis lulus. Website live: https://albera-app.vercel.app. Lihat [catatan verifikasi](docs/UJI-AKHIR.md#micro-edit-6--regresi-fungsional).

## 1. Ringkasan Proyek

Perusahaan penyedia jasa alat berat masih banyak mencatat absensi operator, kondisi unit, izin, masa berlaku SIO (Surat Izin Operator), dan gaji lewat kertas, chat, atau spreadsheet terpisah. Akibatnya kerusakan atau komponen yang hilang sulit dilacak ke operator dan tanggalnya, operator dengan SIO kedaluwarsa masih bisa terjadwal, dan hitungan gaji rawan salah.

ALBERA menyatukan alur tersebut untuk empat peran. **Operator** absen di pos kumpul, memotret kilometer/hour meter dan mengisi checklist kondisi alat sebelum dan sesudah kerja, mengajukan izin, dan mengunggah SIO baru. **Admin** menyusun jadwal rotasi, memproses izin dan SIO, merekap absensi, mengajukan gaji, dan mencatat hasil perbaikan. **Manajemen** meninjau gaji, memerintahkan serta memverifikasi perbaikan, menetapkan kebijakan, dan menyetujui kontrak. **Partner**, yaitu perusahaan yang menyewa jasa alat berat, mencocokkan orang dan alat di lokasinya dengan kontrak setiap hari. Status, riwayat proses, dan jejak audit membantu menelusuri aktivitas pada data demo.

Aplikasi memakai data simulasi dalam browser. Batas penyimpanan dan hasil pengujian dijelaskan pada bagian 4 dan 7.

## 2. Kategori Studi Kasus

**Kategori terpilih:** B. Organizational Management & Governance. Aplikasi berisi pengajuan layanan (izin, pembaruan SIO, laporan kerusakan), persetujuan antarperan, serta pemantauan administrasi absensi, jadwal, armada, penggajian, dan perbaikan.

## 3. Fitur Utama

| No. | Fitur | Peran pengguna | Keterangan |
| --- | --- | --- | --- |
| 1 | Navigasi dan antrian tugas | Semua peran | Menu dan notifikasi sesuai peran; Perlu diproses untuk Admin dan Persetujuan untuk Manajemen mengumpulkan tugas yang memerlukan tindakan |
| 2 | Pencarian dan filter | Admin, Manajemen | Penyaringan sesuai halaman, termasuk operator, absensi, izin, SIO, dan aktivitas audit |
| 3 | Absensi di pos kumpul | Operator | Lokasi dicek lewat GPS terhadap radius pos yang ditugaskan (akurasi maksimal 50 m) dan ditampilkan di peta; lewat jam masuk otomatis tercatat terlambat. Untuk demo tersedia **Pakai lokasi simulasi**, dan absennya ditandai sebagai lokasi simulasi |
| 4 | Cek awal dan akhir alat | Operator → Admin | Foto meter diperkecil di browser dan checklist 10 item; temuan Rusak/Hilang menjadi laporan kerusakan |
| 5 | Izin dan sakit | Operator → Admin | Pribadi minimal H-1; pengajuan menunggu mencadangkan jatah tahunan; sakit wajib surat dokter dan tidak memakai jatah pribadi; keputusan tampil di riwayat |
| 6 | SIO dan sertifikat | Operator → Admin | Mencakup SIO, BNSP, dan K3 untuk orang serta SILO untuk alat; panduan perpanjangan, unggah dan review dokumen; peringatan mengikuti kebijakan (awal 30 hari); SIO kedaluwarsa membatasi jadwal |
| 7 | Penjadwalan rotasi | Admin | Rotasi 5 hari kerja / 2 libur untuk 50 operator; kelompok libur bergeser tiap minggu; unit siap, cadangan, dan masa berlaku SIO diperhitungkan; tersedia edit sel yang diizinkan |
| 8 | Penggajian bulanan | Admin → Manajemen → Admin | Upah menurut posisi dan divisi, shift lembur yang ditandai di jadwal, dan potongan; pengajuan mengunci snapshot; penolakan dengan catatan dapat direvisi; persetujuan diikuti pencatatan dibayar oleh Admin |
| 9 | Kerusakan dan perbaikan | Operator → Admin → Manajemen | Dilaporkan → diteruskan → perbaikan → verifikasi → selesai; hasil dapat dikembalikan dengan alasan, dengan riwayat tindakan, biaya, dan bukti atau invoice |
| 10 | Kebijakan | Manajemen | Jatah izin, jam masuk, upah harian, pengali lembur, potongan terlambat, peringatan SIO, dan pembayaran hari sakit |
| 11 | Ringkasan dan Audit | Admin, Manajemen sesuai halaman | Ringkasan operasional untuk Manajemen; Audit berisi aktivitas yang dapat dicari/disaring. **Ekspor CSV tersedia pada halaman Jejak audit**, mengikuti filter |
| 12 | Kontrak partner | Admin → Manajemen | Masa kerja sama, lokasi, serta jumlah orang dan unit per jenis alat; perubahan atau perpanjangan berlaku setelah disetujui; lokasi bentrok dan kekurangan unit ditolak |
| 13 | Pantauan partner | Partner, Manajemen | Partner melihat absensi, alat, dan kontrak miliknya sendiri, serta meninjau tiap absensi; Manajemen dapat menambah perusahaan partner beserta profilnya |
| 14 | Persetujuan harian partner | Admin → Partner | Laporan berisi orang yang absen di lokasi kontrak dan unit di jadwalnya; Partner menandai Ada/Tidak ada, lalu menyetujui atau menolak dengan alasan; laporan yang ditolak diperbaiki dan dikirim ulang; hanya laporan disetujui yang menambah progres kontrak; bila jumlahnya beda dengan kontrak atau Partner menolak, Manajemen langsung mendapat notifikasi |
| 15 | Tutorial per peran | Semua peran | Muncul pada halaman awal saat pertama digunakan per peran di origin browser tersebut; dapat dilewati, diselesaikan, dan dibuka ulang dari menu akun |

Fitur di atas tersedia pada prototipe. Penyimpanan yang gagal (misalnya storage browser penuh) tidak pernah dilaporkan sebagai sukses; rinciannya di bagian 7.

## 4. Teknologi yang Digunakan

- Frontend: HTML5, CSS3, dan JavaScript tanpa framework atau proses build. Satu file HTML per layar.
- Sumber data: simulasi **50 operator dan 36 unit alat berat**, dibuat otomatis berdasarkan tanggal perangkat, dengan jadwal/riwayat bulan berjalan dan bulan sebelumnya.
- Penyimpanan: `localStorage` untuk data demo, sesi, dan status tutorial. Tidak ada API, database server, atau sinkronisasi antarperangkat.
- Tipografi: IBM Plex Sans dan IBM Plex Mono dari Google Fonts, dengan font sistem sebagai fallback. Styling mengikuti implementasi Figma v3 yang telah disepakati.
- Hosting: Vercel (situs statis, tanpa build), dideploy otomatis dari branch `main` ke https://albera-app.vercel.app. Lihat [panduan deployment](docs/DEPLOYMENT.md).

Struktur folder:

```text
index.html              halaman login
operator/               7 layar Operator dengan layout HP
admin/                  9 layar Admin
manajemen/              7 layar Manajemen
partner/                6 layar Partner
css/                    style bersama, peran, fitur, dan tutorial
js/umum.js              tanggal, rupiah, validasi, dialog, menu, dan foto
js/data.js              data contoh, penyimpanan, dan aturan dasar
js/<fitur>.js           logika bersama fitur dan antrian
js/tutorial.js          tutorial dan pengelolaan fokusnya
js/<peran>/<layar>.js    kode tiap layar
tests/                  tes Node dengan data/storage terisolasi
docs/UJI-AKHIR.md       bukti pengujian dan batas cakupan
docs/                   panduan penggunaan template dan pengumpulan
```

Data dibagi oleh tab pada **origin yang sama** (protokol, host, dan port yang sama). `localhost`, `127.0.0.1`, port lain, dan URL hosting memiliki penyimpanan berbeda. Menghapus data situs atau memakai profil baru memulai data demo baru. Tanggal/jam mengikuti perangkat/browser; total demo dapat berubah menurut waktu dan aktivitas yang dicoba.

Login dan pembatasan peran berjalan di sisi klien untuk demonstrasi. Tidak ada autentikasi atau otorisasi server; data dan sesi lokal dapat diubah melalui browser. Foto diperkecil di browser lalu disimpan bersama data, sehingga tetap memakai kuota `localStorage`. Gunakan data contoh, bukan dokumen pribadi atau data operasional.

Halaman Partner menyaring kontrak, laporan, dan penugasan berdasarkan akun perusahaan yang sedang masuk. Halaman Admin dan Manajemen memeriksa perannya masing-masing sebelum menampilkan data. Pembatasan ini hanya berlaku di antarmuka demo karena data lokal masih dapat dibaca melalui alat pengembang browser.

## 5. Alur Pengguna

1. **Operator** melihat tiga langkah hari ini: absen di pos kumpul, cek awal alat, lalu cek akhir. Di layar Absen, pilih **Cek lokasi saya** untuk memakai GPS atau **Pakai lokasi simulasi** jika mencoba dari luar pos. Temuan Rusak/Hilang membuat laporan kerusakan dan menandai unit rusak.
2. **Operator** mengajukan izin pribadi atau sakit. **Admin** menyetujui atau menolak dengan alasan; Operator melihat keputusan di riwayat dan notifikasi.
3. **Admin** meneruskan kerusakan. **Manajemen** memberi instruksi dan prioritas. Admin mengajukan hasil beserta tindakan dan biaya. Manajemen menyetujui atau mengembalikannya dengan alasan; unit menjadi siap jika tidak nonaktif dan tidak memiliki laporan lain yang belum selesai.
4. **Operator** mengunggah SIO baru. **Admin** melihat dokumen, lalu memverifikasi atau menolak dengan alasan. Verifikasi mengganti SIO aktif dan mengisi ulang jadwal mendatang yang sebelumnya terhalang SIO.
5. Untuk bulan yang sudah berakhir, **Admin** memeriksa Penggajian dan mengajukannya. **Manajemen** menyetujui atau menolak dengan catatan. Admin dapat menghitung pratinjau revisi dan mengajukan ulang; riwayat revisi tetap disimpan. Setelah disetujui, Admin mencatat status dibayar. Aplikasi mencatat status pembayaran, tanpa mentransfer uang.
6. **Manajemen** melihat Ringkasan dan mengatur Kebijakan. Kedua peran kantor dapat meninjau Jejak audit dan mengunduh hasil filter sebagai CSV.
7. **Admin** membuat kontrak partner dan **Manajemen** menyetujuinya. Tiap hari Admin mengirim laporan orang dan alat di lokasi. **Partner** mengeceknya terhadap kontrak: setuju menambah progres, tolak mengembalikan laporan ke Admin untuk diperbaiki.

## 6. Menjalankan Karya

Prasyarat: browser modern dengan JavaScript dan `localStorage` aktif, serta server statis. Contoh berikut memakai Python 3. Aplikasi tidak memerlukan instalasi paket atau proses build; Node.js hanya diperlukan untuk tes pada bagian 7.

1. Buka terminal pada root repository, yaitu folder yang berisi `index.html`.
2. Jalankan:

   ```sh
   python -m http.server 8000 --bind 127.0.0.1
   ```

3. Buka [http://127.0.0.1:8000](http://127.0.0.1:8000) pada browser. Jika port digunakan, pilih port lain pada perintah dan URL yang sama.
4. Pada **Coba cepat**, pilih **Operator**, **Admin**, **Manajemen**, atau **Partner**, lalu klik **Masuk**. Ikuti tutorial atau pilih **Lewati** untuk mencoba alur utama.
5. Untuk mencoba peran lain dengan data yang sama, pilih **Keluar** dari menu akun, lalu masuk sebagai peran berikutnya pada origin yang sama.

Gunakan URL HTTP dari server statis agar perilaku halaman dan penyimpanan konsisten. Google Fonts dan peta memerlukan koneksi internet; tanpa koneksi, font sistem dipakai dan hasil cek lokasi tetap tampil sebagai teks.

Untuk membuka tutorial lagi, pilih **Akun → Lihat tutorial**. Dari halaman lain, aplikasi kembali ke halaman awal peran dan memulai tutorial. Status selesai/lewati disimpan per peran pada origin tersebut.

**Reset data demo** pada menu akun menghapus perubahan data dan status tutorial di origin aktif, lalu membuat contoh baru. Gunakan saat ingin mengulang demonstrasi dari awal. Hentikan server dengan `Ctrl+C` setelah selesai.

Versi online: https://albera-app.vercel.app (Vercel, deploy otomatis dari `main`). [Konfigurasi deployment](docs/DEPLOYMENT.md) menjelaskan pengaturan proyek.

## 7. Pengujian Fungsional

Jalankan dari root repository dengan Node.js yang mendukung opsi berikut. Lingkungan verifikasi sebelumnya memakai **Node.js v26.9.0**; hasil 128 tes di bawah dijalankan di Node.js 22 dengan opsi `--experimental-test-isolation=none`. Contoh server lokal diperiksa dengan **Python 3.14.6**.

```sh
node --test --test-isolation=none tests/antrian.test.js tests/gaji.test.js tests/regresi.test.js tests/kontrak.test.js
```

Tes memakai skrip aplikasi asli dengan fixture storage/sesi terisolasi, tanpa mengubah data browser. Opsi tanpa isolasi dipakai untuk menghindari pembatasan subprocess pada lingkungan verifikasi.

**Hasil tercatat 24 Desember 2026: 128 tes, 128 lulus, 0 gagal.** Rinciannya: antrian 8, gaji 40, kontrak partner 34, dan regresi 46. Catatan verifikasi sebelumnya ada di [UJI-AKHIR.md](docs/UJI-AKHIR.md#micro-edit-6a6b--penyimpanan-atomik).

| Skenario | Hasil yang diharapkan | Hasil aktual tercatat | Status |
| --- | --- | --- | --- |
| Alur lintas peran | Pengajuan, keputusan, revisi, dan riwayat sesuai data | Browser: izin, keputusan SIO, pembuatan jadwal, siklus perbaikan, serta gaji sampai dibayar; angka dan riwayat diperiksa setelah reload | Lulus pada cakupan yang dicatat |
| Form dan keyboard | Pesan terkait field; fokus dapat dioperasikan dan dikembalikan | Contoh form, menu, dialog, skip link, dan area scroll pada tiga peran diperiksa; fokus dialog diperbaiki pada micro-edit 4 | Lulus pada cakupan yang dicatat |
| Responsif dan tutorial | Kontrol terlihat pada viewport yang diuji | Tujuh layar Operator diperiksa pada tujuh ukuran; tutorial tiga peran mencakup 175 kombinasi langkah/viewport | Lulus pada konten/ukuran yang dicatat |
| Sintaks dan referensi lokal | Skrip valid, file lokal ditemukan | 47 skrip aplikasi dan 215 referensi lokal HTML diperiksa | Lulus |
| Gagal simpan dan data usang | Tidak ada sukses palsu atau hilangnya perubahan tab lain | B01–B05 lulus di tes otomatis; di browser, write ditolak pada cek awal, unggah SIO, sel jadwal, dan Kebijakan menampilkan pesan gagal, form tetap terisi, dan retry tersimpan satu kali | Lulus |
| Kontrak partner | Partner hanya melihat dan memutuskan kontraknya sendiri; laporan ditolak dapat diperbaiki; progres dihitung dari laporan disetujui | Browser: Partner menolak, Admin memperbaiki, Partner menyetujui; Admin mengajukan kontrak dan perpanjangan, Manajemen menyetujui; diperiksa pada lebar 360, 390, dan 1440 px | Lulus |
| Absen dengan GPS dan simulasi | Di luar radius, akurasi buruk, atau izin ditolak tidak bisa absen; simulasi bisa dan ditandai | 23 Des 2026, browser: posisi 42 km dari pos, akurasi 800 m, dan izin ditolak semuanya mencegah absen; lokasi simulasi berhasil dan tercatat sebagai simulasi | Lulus |
| Semua layar pada dua lebar | Tidak ada error skrip atau halaman yang bergeser ke samping | 23 Des 2026: 29 layar dibuka di 1280 dan 360 px | Lulus |
| Hosting Vercel | Halaman, aset, dan alur login dapat dibuka dari URL publik | 17 Des 2026: halaman awal dan halaman dalam ketiga peran memberi 200 dan tampil tanpa error skrip; login Operator lewat Coba cepat membuka Hari ini beserta tutorial; URL tidak ada, README, docs, tests, dan figma memberi 404 | Lulus |
| Ponsel fisik dan browser kedua | Alur kritis bekerja pada lingkungan tersebut | Belum diverifikasi; emulasi viewport tidak mewakili perangkat fisik | Belum diuji |

**Blocker penyimpanan ditutup:** cek awal/akhir alat, unggah SIO, edit sel dan buat ulang jadwal, serta Kebijakan kini membaca data terbaru, menyimpan perubahan bersama audit dalam satu write, dan mengembalikan cache bila write gagal (helper `simpanAtomik` di `js/data.js`). Rincian ada di [micro-edit 6a/6b](docs/UJI-AKHIR.md#micro-edit-6a6b--penyimpanan-atomik).

## 8. Tautan Karya

- **Website yang sudah di-deploy:** https://albera-app.vercel.app
- **Repository source code:** [AXIS-2026---James-Igor-Jevon-Albert](https://github.com/james-evanda/AXIS-2026---James-Igor-Jevon-Albert). Akses publik untuk juri belum diverifikasi.
- **Video demo (maksimal 3 menit):** Tautan belum diberikan.
- **Dokumen ringkasan PDF (3 sampai 5 halaman):** Tautan atau file belum diberikan.

[Checklist pengumpulan](docs/CHECKLIST-PENGUMPULAN.md) memuat hal yang masih perlu dilengkapi, termasuk verifikasi akses tautan. Acuan hasil teknis terbaru adalah [UJI-AKHIR.md](docs/UJI-AKHIR.md).

## 9. Akun Demonstrasi untuk Juri

Halaman login menyediakan **Coba cepat**, yang mengisi formulir secara otomatis. Pilih peran, lalu klik **Masuk**.

| Peran | Akun contoh | Halaman awal |
| --- | --- | --- |
| Operator | Budi Santoso — `OP001` | Hari ini |
| Admin Operasional | Rina Kusumawati — `ADM01` | Perlu diproses |
| Manajemen | Hendra Wijaya — `MGR01` | Persetujuan |
| Partner | Dewi Lestari, PT Tol Cipta Nusantara — `PTN01` | Persetujuan |

Gunakan browser dan origin yang sama saat berpindah peran agar pengajuan dan keputusan memakai data demo yang sama. Kata sandi tidak dicantumkan di README; Coba cepat sudah menyediakan pengisian untuk demonstrasi. Mekanisme ini merupakan login demo di sisi klien sebagaimana dijelaskan pada bagian 4.

## 10. Tim Pengembang

Nama tim dan daftar anggota yang disetujui untuk publikasi belum dikonfirmasi. Informasi tersebut perlu dilengkapi oleh tim sebelum pengumpulan.

## 11. Lisensi dan Atribusi

- Kode sumber: MIT License (lihat [LICENSE](LICENSE)).
- Ikon: [Lucide](https://lucide.dev), ISC License, disalin sebagai SVG inline.
- Font: [IBM Plex Sans dan IBM Plex Mono](https://github.com/IBM/plex), SIL Open Font License 1.1, dimuat dari Google Fonts.
- Peta: [Leaflet](https://leafletjs.com) 1.9.4, BSD-2-Clause, dimuat dari unpkg; data peta © [kontributor OpenStreetMap](https://www.openstreetmap.org/copyright), ODbL.
- Seluruh nama operator, perusahaan, nomor SIO, unit alat berat, dan angka lain di aplikasi adalah data simulasi.

---

**AXIS 2026**  
*Where Innovation Meets Web Technology.*
