# Gatra — Sistem Manajemen Operator Alat Berat

> AXIS 2026 | Frontend Development Competition | GALAKSI 2026

**Kategori:** B — Organizational Management & Governance

**Tim:** InThisTown

**Perguruan Tinggi:** Universitas Bina Nusantara

**Status proyek:** Prototipe frontend dengan 29 layar untuk empat peran; seluruh 134 tes otomatis lulus. Website live: https://gatra-app.vercel.app. [Hasil pengujian](#7-pengujian-fungsional)

## 1. Ringkasan Proyek

Absensi, kondisi alat, izin, dan gaji sering dicatat terpisah, sehingga kerusakan sulit dilacak dan gaji rawan salah hitung. Gatra menyatukannya dalam satu alur persetujuan untuk Operator, Admin, Manajemen, dan Partner.

**Latar belakang**

- Tambang menyerap 45–50% permintaan alat berat di Indonesia pada 2026 [5]. Perusahaan jasa alat berat bekerja di sana sebagai kontraktor yang menyediakan operator dan unit.
- Sekitar 92% korban tewas kecelakaan tambang pada triwulan I 2026 adalah pekerja kontraktor atau subkontraktor [7].
- Pada 2022, penyebab kecelakaan tambang paling dominan adalah pemeriksaan kelayakan unit yang tidak dilakukan (16,28%) [6].
- Cek alat dan jam kerja masih banyak dicatat manual: formulir kertas berisiko hilang [1], pemantauan manual rentan salah catat [2], dan perawatan alat sering tidak terjadwal [3]. Sementara itu, pengawasan tambang mulai diarahkan ke sistem digital [4].
- Wawancara dengan dua perusahaan (inisial PT P dan PT M) menunjukkan hal serupa: pencatatan manual, banyak human error, persetujuan atasan lama, dan Partner baru protes di akhir saat hasil tidak sesuai kontrak.

**Dari masalah ke tujuan**

| Masalah | Tujuan |
| --- | --- |
| Alat dan sertifikat luput diperiksa | Cek alat dan peringatan SIO (Surat Izin Operator): temuan jadi laporan, SIO diingatkan |
| Persetujuan lama karena input manual | Satu alur persetujuan: dari absen sampai gaji, semua tercatat |
| Selisih kontrak baru ketahuan di akhir | Laporan harian terbuka: Partner mengecek langsung di lapangan |

**Studi kasus:** PT Bangun Karya Persada, kontraktor alat berat untuk tambang dan konstruksi dengan 50 operator dan 36 alat berat. Perusahaan ini fiktif, berupa persona dari riset sekunder dan wawancara. Aplikasi hanya menampilkan informasi umum dan tidak merujuk ke PT mana pun.

Gatra memodelkan kerja sama B2B antara penyedia jasa alat berat dan perusahaan yang menyewa operator serta unit untuk proyek. Penyedia mengelola tenaga kerja, unit, kepatuhan, perbaikan, dan gaji. Perusahaan mitra memeriksa pemenuhan layanan menurut kebutuhan kontrak, laporan harian, dan bukti kehadiran di proyeknya.

| Peran | Tanggung jawab |
| --- | --- |
| Operator | Absen di pos yang ditetapkan, cek alat sebelum dan sesudah bekerja, ajukan izin, serta unggah dokumen sertifikasi. |
| Admin | Atur jadwal, tinjau izin dan sertifikasi, teruskan kerusakan, ajukan hasil perbaikan dan gaji, serta kirim laporan harian ke Partner. |
| Manajemen | Kelola profil perusahaan, kontrak, penugasan, dan kebijakan. Tinjau perbaikan, penggajian, perpanjangan kontrak, serta selisih absensi. |
| Partner | Pantau kontrak, absensi, unit, dan pemeliharaan proyek perusahaan sendiri. Verifikasi kehadiran, putuskan laporan harian, dan ajukan perpanjangan. |

**Target KPI**

| Target | Keterangan |
| --- | --- |
| Kecelakaan turun 10% | Unit dicek sebelum kerja. Potensi maksimal 16,28% [6] |
| Salah input dan hitung turun 50% | Dihitung otomatis |
| Proses persetujuan 35% lebih cepat | Keputusan di satu halaman |
| Pemenuhan kontrak 100% | Dicek Partner tiap hari |

Aplikasi memakai data simulasi dalam browser. Batas penyimpanan dan hasil pengujian dijelaskan pada bagian 4 dan 7.

## 2. Kategori Studi Kasus

**Kategori terpilih:** B. Organizational Management & Governance. Aplikasi berisi pengajuan layanan (izin, pembaruan SIO, laporan kerusakan), persetujuan antarperan, serta pemantauan administrasi absensi, jadwal, armada, penggajian, dan perbaikan.

## 3. Fitur Utama

| No. | Fitur | Peran pengguna | Keterangan |
| --- | --- | --- | --- |
| 1 | Navigasi dan antrian tugas | Semua peran | Menu dan notifikasi sesuai peran; Perlu diproses untuk Admin dan Persetujuan untuk Manajemen mengumpulkan tugas yang memerlukan tindakan |
| 2 | Pencarian dan filter | Admin, Manajemen | Penyaringan sesuai halaman, termasuk operator, absensi, izin, SIO, dan aktivitas audit |
| 3 | Absensi berbasis lokasi | Operator | Browser meminta izin geolokasi dan memeriksa radius pos serta akurasi. Batas akurasi 50 m. Pos proyek berlaku saat ada penugasan. **Pakai lokasi simulasi** tersedia untuk pos contoh aktif, dan bukti tersebut diberi label simulasi. |
| 4 | Cek awal dan akhir alat | Operator → Admin | Foto meter diperkecil di browser dan checklist 10 item; temuan Rusak/Hilang menjadi laporan kerusakan |
| 5 | Izin dan sakit | Operator → Admin | Pribadi minimal H-1; pengajuan menunggu mencadangkan jatah tahunan; sakit wajib surat dokter dan tidak memakai jatah pribadi; keputusan tampil di riwayat |
| 6 | Sertifikasi dan kepatuhan | Operator, Admin, Manajemen | SIO serta dokumen BNSP, K3, SILO, dan jenis lainnya. Manajemen menetapkan persyaratan menurut posisi atau jenis alat. Jadwal memeriksa masa berlaku dokumen yang dipersyaratkan. |
| 7 | Penjadwalan rotasi | Admin | Rotasi 5 hari kerja / 2 libur untuk 50 operator; kelompok libur bergeser tiap minggu; unit siap, cadangan, dan masa berlaku SIO diperhitungkan; tersedia edit sel yang diizinkan |
| 8 | Penggajian menurut posisi | Admin → Manajemen → Admin | Perhitungan memilih tarif harian posisi berdasarkan tanggal kerja, dengan tarif umum sebagai cadangan. Slip merinci lembur dan potongan. Pengajuan mengunci rekap yang ditinjau. |
| 9 | Kerusakan dan perbaikan | Operator → Admin → Manajemen | Foto temuan, bukti sebelum dan sesudah, foto komponen yang dipasang bila diperlukan, serta invoice atau alasan pengecualian. Manajemen dapat menyetujui atau mengembalikan hasil. |
| 10 | Kebijakan | Manajemen | Jatah izin, jam masuk, upah harian, pengali lembur, potongan terlambat, peringatan SIO, dan pembayaran hari sakit |
| 11 | Ringkasan dan Audit | Admin, Manajemen sesuai halaman | Ringkasan operasional untuk Manajemen; Audit berisi aktivitas yang dapat dicari/disaring. **Ekspor CSV tersedia pada halaman Jejak audit**, mengikuti filter |
| 12 | Kontrak dan penugasan | Admin, Manajemen, Partner | Simpan lingkup, lokasi, periode, dan kebutuhan proyek. Manajemen menyetujui kontrak dan menugaskan operator serta unit. Perpanjangan Partner berlaku setelah disetujui dan menyimpan periode awal serta riwayat keputusan. |
| 13 | Persetujuan harian partner | Admin → Partner | Laporan berisi orang yang absen di lokasi kontrak dan unit di jadwalnya; Partner menandai Ada/Tidak ada, lalu menyetujui atau menolak dengan alasan; laporan yang ditolak diperbaiki dan dikirim ulang; hanya laporan disetujui yang menambah progres kontrak; bila jumlahnya beda dengan kontrak atau Partner menolak, Manajemen langsung mendapat notifikasi |
| 14 | Tutorial per peran | Semua peran | Muncul pada halaman awal saat pertama digunakan per peran di origin browser tersebut; dapat dilewati, diselesaikan, dan dibuka ulang dari menu akun |
| 15 | SDM dan posisi kerja | Admin, Manajemen | Profil memakai katalog divisi Operasional, Manajemen Site, Pengeboran, dan Pemeliharaan. Contoh posisi meliputi Operator Excavator, Supervisor Site, Operator Pengeboran, dan Mekanik Alat Berat. |
| 16 | Verifikasi absensi Partner | Partner, Admin, Manajemen | Partner meninjau bukti kehadiran individu, menyetujui, menolak dengan alasan, atau menandai untuk ditinjau. Kantor dapat mencatat resolusi secara terpisah. Keputusan Partner tidak langsung mengubah catatan absen atau upah. |
| 17 | Pemantauan proyek | Partner, Manajemen | Ringkasan per kontrak mencakup kebutuhan, kehadiran dan verifikasi, penugasan, ketersediaan alat, dan pemeliharaan. Partner melihat proyek perusahaannya dan bukti perbaikan yang disetujui. |

Pengujian mencakup penolakan penulisan saat kuota penuh, perlindungan data yang tidak dapat dibaca, dan migrasi yang mempertahankan riwayat.

## 4. Teknologi yang Digunakan

- Frontend: HTML5, CSS3, dan JavaScript tanpa framework atau proses build. Satu file HTML per layar.
- Sumber data: simulasi **50 operator dan 36 unit alat berat**, dibuat otomatis berdasarkan tanggal perangkat, dengan jadwal/riwayat bulan berjalan dan bulan sebelumnya.
- Penyimpanan: `localStorage` untuk data demo, sesi, dan status tutorial. Tidak ada API, database server, atau sinkronisasi antarperangkat.
- Tipografi: IBM Plex Sans dan IBM Plex Mono dari Google Fonts, dengan font sistem sebagai fallback. Styling mengikuti implementasi Figma v3 yang telah disepakati.
- Hosting statis: Vercel dengan root repository, tanpa install atau build, dan semua rute mempertahankan ekstensi `.html`.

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
docs/                   panduan penggunaan template dan pengumpulan
```

Data dibagi oleh tab pada **origin yang sama** (protokol, host, dan port yang sama). `localhost`, `127.0.0.1`, port lain, dan URL hosting memiliki penyimpanan berbeda. Menghapus data situs atau memakai profil baru memulai data demo baru. Tanggal/jam mengikuti perangkat/browser; total demo dapat berubah menurut waktu dan aktivitas yang dicoba.

Login dan pembatasan peran berjalan di sisi klien untuk demonstrasi. Aplikasi tidak memiliki autentikasi atau otorisasi server. Data dan sesi lokal dapat dibaca dan diubah melalui alat pengembang browser. Gunakan hanya data simulasi.

Halaman Partner menyaring kontrak, laporan, dan penugasan berdasarkan perusahaan yang terhubung dengan akun demo. Pembuatan profil perusahaan tidak membuat akun masuk baru. Foto diperkecil di browser dan disimpan bersama data. Invoice perbaikan serta dokumen kontrak dibatasi masing-masing hingga 1 MiB per lampiran dan memakai kuota `localStorage` yang sama.

**Dari batasan ke rencana pengembangan**

| Sekarang | Berikutnya |
| --- | --- |
| Data tersimpan di satu browser | Data di server, notifikasi antarperangkat |
| Login dan hak akses diperiksa di browser | Login dan hak akses diperiksa di server |
| Foto memakai ruang penyimpanan browser | Foto dan dokumen disimpan di server |
| Titik pos kumpul masih data contoh | Titik pos sesuai lokasi proyek asli |

## 5. Alur Pengguna

1. **Operator** melihat tiga langkah hari ini: absen di pos kumpul, cek awal alat, lalu cek akhir. Di layar Absen, pilih **Cek lokasi saya** untuk memakai GPS atau **Pakai lokasi simulasi** saat mencoba demo dengan pos contoh aktif. Mode simulasi ditandai pada bukti absensi dan jejak audit. Temuan Rusak/Hilang membuat laporan kerusakan dan menandai unit rusak.
2. **Operator** mengajukan izin pribadi atau sakit. **Admin** menyetujui atau menolak dengan alasan; Operator melihat keputusan di riwayat dan notifikasi.
3. **Admin** meneruskan kerusakan. **Manajemen** memberi instruksi dan prioritas. Admin mengajukan hasil beserta tindakan dan biaya. Manajemen menyetujui atau mengembalikannya dengan alasan; unit menjadi siap jika tidak nonaktif dan tidak memiliki laporan lain yang belum selesai.
4. **Operator** mengunggah SIO baru. **Admin** melihat dokumen, lalu memverifikasi atau menolak dengan alasan. Verifikasi mengganti SIO aktif dan mengisi ulang jadwal mendatang yang sebelumnya terhalang SIO.
5. Untuk bulan yang sudah berakhir, **Admin** memeriksa Penggajian dan mengajukannya. **Manajemen** menyetujui atau menolak dengan catatan. Admin dapat menghitung pratinjau revisi dan mengajukan ulang; riwayat revisi tetap disimpan. Setelah disetujui, Admin mencatat status dibayar. Aplikasi mencatat status pembayaran, tanpa mentransfer uang.
6. **Manajemen** melihat Ringkasan dan mengatur Kebijakan. Kedua peran kantor dapat meninjau Jejak audit dan mengunduh hasil filter sebagai CSV.
7. **Manajemen** mendaftarkan perusahaan mitra. Admin atau Manajemen dapat mengajukan kontrak. Setelah kontrak disetujui, Manajemen menugaskan operator dan unit ke lokasi proyek.
8. **Partner** meninjau kehadiran individu di Absensi dan memutuskan laporan orang serta alat di Persetujuan. Laporan yang ditolak kembali ke Admin untuk diperbaiki. Persetujuan laporan menambah progres kontrak. Selisih absensi individu dapat ditangani kantor melalui resolusi internal.
9. **Partner** memantau proyek dan mengajukan perpanjangan dari Kontrak. Manajemen meninjau permintaan di Persetujuan. Setelah disetujui, tanggal akhir baru berlaku dan periode lama tetap tersedia dalam riwayat.

## 6. Menjalankan Karya

**Langkah mencoba fitur utama** di https://gatra-app.vercel.app:

1. Pilih **Operator** di **Coba cepat**, klik **Masuk**, lalu absen dengan **Pakai lokasi simulasi**.
2. Cek alat: isi meter dan foto, klik **Semua baik**, ubah satu ke **Rusak**, lalu isi temuannya.
3. Keluar, masuk sebagai **Admin**, lalu teruskan laporannya.

**Menjalankan di komputer sendiri**

Prasyarat: browser modern dengan JavaScript dan `localStorage` aktif, serta server statis. Contoh berikut memakai Python 3. Aplikasi tidak memerlukan instalasi paket atau proses build; Node.js hanya diperlukan untuk tes pada bagian 7.

1. Buka terminal pada root repository, yaitu folder yang berisi `index.html`.
2. Jalankan:

   ```sh
   python -m http.server 8000 --bind 127.0.0.1
   ```

3. Buka [http://127.0.0.1:8000](http://127.0.0.1:8000) pada browser. Jika port digunakan, pilih port lain pada perintah dan URL yang sama.
4. Pada **Coba cepat**, pilih **Operator**, **Admin**, **Manajemen**, atau **Partner**, lalu klik **Masuk**. Ikuti tutorial atau pilih **Lewati** untuk mencoba alur utama.
5. Untuk mencoba peran lain dengan data yang sama, pilih **Keluar** dari menu akun, lalu masuk sebagai peran berikutnya pada origin yang sama.

Gunakan loopback untuk uji lokal. Geolokasi absensi membutuhkan konteks aman dan izin lokasi. Gunakan HTTPS untuk akses dari perangkat lain melalui jaringan atau pada hosting. [Persyaratan geolokasi browser](https://developer.mozilla.org/en-US/docs/Web/API/Geolocation/getCurrentPosition)

Google Fonts dan peta memerlukan koneksi internet. Font sistem dan ringkasan jarak berbentuk teks tetap tersedia saat sumber eksternal tidak termuat.

Untuk membuka tutorial lagi, pilih **Akun → Lihat tutorial**. Dari halaman lain, aplikasi kembali ke halaman awal peran dan memulai tutorial. Status selesai/lewati disimpan per peran pada origin tersebut.

**Reset data demo** pada menu akun menghapus perubahan data dan status tutorial di origin aktif, lalu membuat contoh baru. Gunakan saat ingin mengulang demonstrasi dari awal. Hentikan server dengan `Ctrl+C` setelah selesai.

URL hosting tercatat di bagian 8.

## 7. Pengujian Fungsional

Jalankan dari root repository dengan Node.js yang mendukung opsi berikut. Lingkungan verifikasi memakai **Node.js v26.9.0** dan **Python 3.14.6** untuk pemeriksaan server lokal. Pada Node.js 22 yang menggunakan nama opsi eksperimental, ganti `--test-isolation=none` dengan `--experimental-test-isolation=none`.

```sh
node --test --test-isolation=none tests/antrian.test.js tests/gaji.test.js tests/regresi.test.js tests/kontrak.test.js
```

Tes memakai skrip aplikasi asli dengan fixture storage/sesi terisolasi, tanpa mengubah data browser. Opsi tanpa isolasi dipakai untuk menghindari pembatasan subprocess pada lingkungan verifikasi.

**Hasil tercatat 24 Desember 2026:** 134 tes lulus, 0 gagal, 0 dilewati. Cakupan mencakup alur B2B dari pendaftaran perusahaan sampai perpanjangan, isolasi data antar-Partner pada antarmuka, dan pelestarian riwayat setelah perubahan kontrak. Tes alur memakai geolokasi dan aktivasi akun mitra yang disimulasikan.

| Skenario | Hasil yang diharapkan | Hasil aktual tercatat | Status |
| --- | --- | --- | --- |
| Alur lintas peran | Pengajuan, keputusan, revisi, dan riwayat sesuai data | Browser: izin, keputusan SIO, pembuatan jadwal, siklus perbaikan, serta gaji sampai dibayar; angka dan riwayat diperiksa setelah reload | Lulus pada cakupan yang dicatat |
| Form dan keyboard | Pesan terkait field; fokus dapat dioperasikan dan dikembalikan | Contoh form, menu, dialog, skip link, dan area scroll pada tiga peran diperiksa; fokus dialog diperbaiki pada micro-edit 4 | Lulus pada cakupan yang dicatat |
| Responsif dan tutorial | Kontrol terlihat pada viewport yang diuji | Tujuh layar Operator diperiksa pada tujuh ukuran; tutorial tiga peran mencakup 175 kombinasi langkah/viewport | Lulus pada konten/ukuran yang dicatat |
| Sintaks dan referensi lokal | Skrip valid, file lokal ditemukan | 47 skrip aplikasi dan 215 referensi lokal HTML diperiksa | Lulus |
| Gagal simpan dan data usang | Tidak ada sukses palsu atau hilangnya perubahan tab lain | B01–B05 lulus di tes otomatis; di browser, write ditolak pada cek awal, unggah SIO, sel jadwal, dan Kebijakan menampilkan pesan gagal, form tetap terisi, dan retry tersimpan satu kali | Lulus |
| Kontrak partner | Partner hanya melihat dan memutuskan kontraknya sendiri; laporan ditolak dapat diperbaiki; progres dihitung dari laporan disetujui | Browser: Partner menolak, Admin memperbaiki, Partner menyetujui; Admin mengajukan kontrak dan perpanjangan, Manajemen menyetujui; diperiksa pada lebar 360, 390, dan 1440 px | Lulus |
| Absen dengan GPS dan simulasi | Di luar radius, akurasi buruk, atau izin ditolak tidak bisa absen; simulasi bisa dan ditandai | 23 Des 2026, browser: posisi 42 km dari pos, akurasi 800 m, dan izin ditolak semuanya mencegah absen; lokasi simulasi berhasil dan tercatat sebagai simulasi | Lulus |
| Peta absen gagal dimuat | Absen dan mode simulasi tetap berjalan | 24 Des 2026, browser: dengan pustaka peta dan tanpa pustaka peta, absen simulasi berhasil pada 390 px; dengan peta juga pada 1280 px | Lulus |
| Semua layar pada dua lebar | Tidak ada error skrip atau halaman yang bergeser ke samping | 24 Des 2026: 29 layar dibuka di 1280 dan 360 px | Lulus |
| Hosting Vercel | Halaman, aset, dan alur login dapat dibuka dari URL publik | 17 Des 2026: halaman awal dan halaman dalam ketiga peran memberi 200 dan tampil tanpa error skrip; login Operator lewat Coba cepat membuka Hari ini beserta tutorial; URL tidak ada, README, docs, tests, dan figma memberi 404 | Lulus |
| Ponsel fisik dan browser kedua | Alur kritis bekerja pada lingkungan tersebut | Belum diverifikasi; emulasi viewport tidak mewakili perangkat fisik | Belum diuji |

## 8. Tautan Karya

- **Website yang sudah di-deploy:** https://gatra-app.vercel.app
- **Repository source code:** [AXIS-2026---James-Igor-Jevon-Albert](https://github.com/james-evanda/AXIS-2026---James-Igor-Jevon-Albert).
- **Video demo (maksimal 3 menit):** https://bit.ly/GatraVideoDemo
- **Dokumen ringkasan PDF (3 sampai 5 halaman):** Dikirim kepada panitia melalui formulir pengumpulan.
- **Dokumen spesifikasi dan diagram sistem:** https://drive.google.com/file/d/1fElvK_NU7hM0BV58sqXV7ilmdJHFG0TE/view

[Checklist pengumpulan](docs/CHECKLIST-PENGUMPULAN.md) memuat daftar pemeriksaan sebelum pengumpulan. Hasil pengujian ada di [bagian 7](#7-pengujian-fungsional).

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

Tim InThisTown, Program Studi Sistem Informasi, Universitas Bina Nusantara. Data lengkap anggota disampaikan kepada panitia melalui formulir lomba.

## 11. Lisensi dan Atribusi

- Kode sumber: MIT License (lihat [LICENSE](LICENSE)).
- Ikon: [Lucide](https://lucide.dev), ISC License, disalin sebagai SVG inline.
- Font: [IBM Plex Sans dan IBM Plex Mono](https://github.com/IBM/plex), SIL Open Font License 1.1, dimuat dari Google Fonts.
- Peta: [Leaflet](https://leafletjs.com) 1.9.4, BSD-2-Clause, dimuat dari unpkg; data peta © [kontributor OpenStreetMap](https://www.openstreetmap.org/copyright), ODbL.
- Seluruh nama operator, perusahaan, nomor SIO, unit alat berat, dan angka lain di aplikasi adalah data simulasi.

## 12. Referensi

1. Sistem Informasi Monitoring P2H dan Timesheet untuk Hauler dan Loader dengan Metode Web Engineering di PT Kalimantan Prima Persada. ZONAsi: Jurnal Sistem Informasi, 8(1), 2026. https://doi.org/10.31849/jdn8wq60
2. Taufiq, Hertina, & Gunawan. Perancangan Sistem Monitoring Operasional Alat Berat di Pertambangan PT. Pamapersada Nusantara Berbasis Android. Sistemasi, 14(4), 2025. sistemasi.ftik.unisi.ac.id (artikel 5264)
3. Aulia, D., & Putri, R. A. Penerapan Total Productive Maintenance pada Sistem Informasi Pemeliharaan Alat Berat. Academia Open, 10(2), 2025. https://doi.org/10.21070/acopen.10.2025.11863
4. Kementerian ESDM. Dari Perizinan hingga RKAB, ESDM Perkuat Tata Kelola Kegiatan Pertambangan. 12 Juni 2026. esdm.go.id
5. Kontan, dimuat ulang IMA. Potensi Permintaan Alat Berat 2026 Tembus 25.000 Unit (proyeksi PAABI). 14 Januari 2026. ima-api.org
6. Tardeli, dkk. Analisis Kontribusi Human Factors pada Kejadian Kecelakaan Tambang ... Tahun 2022. Jurnal Cahaya Mandalika, 1874–1898.
7. Veritask. Ringkasan Surat Kepala Inspektur Tambang ESDM No. B-3288/MB.07/DBT.KP/2026, 1 April 2026. veritask.ai

---

**AXIS 2026**  
*Where Innovation Meets Web Technology.*
