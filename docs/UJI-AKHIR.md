# Verifikasi Akhir ALBERA

Dokumen ini mencatat hasil verifikasi ALBERA. Bagian setelah hasil terbaru menyimpan bukti pemeriksaan historis dan konteks revisi yang diuji.

## Verifikasi integrasi main

Integrasi menggabungkan Micro-edit 48 (`2b0d723`) dengan PR demo (`3e86290`). Suite lengkap pada Node.js v26.9.0 lulus **133 tes**, dengan 0 gagal, 0 dilewati, dan 0 TODO. Cakupan meliputi migrasi riwayat dan lampiran, kegagalan penyimpanan, alur B2B hingga perpanjangan, serta absensi GPS dan mode simulasi.

Mode simulasi tetap terbatas pada pos contoh aktif. Tes mencakup perubahan pos melalui tab lain sebelum absen disimpan. Bukti GPS dan bukti simulasi memakai pemeriksaan radius yang sama dan disimpan dengan penanda sumber yang berbeda.

### Catatan pengujian browser pada PR demo

Tim melaporkan bahwa pada pemeriksaan 23 Desember 2026, browser menolak absen saat posisi sekitar 42 km dari pos, akurasi sekitar 800 m, atau izin lokasi ditolak. Absen mode simulasi berhasil dan diberi penanda. Tim juga melaporkan pemeriksaan 29 layar peran pada lebar 360 dan 1280 px. Catatan tersebut berasal dari PR demo. Pemeriksaan integrasi saat ini memakai tes otomatis dan pemeriksaan statis.

## Verifikasi Micro-edit 48

Revisi aplikasi `2eb9b11` pada `feature/b2b-expand-final`. Verifikasi memakai Node.js v26.9.0 dan Python 3.14.6.

```sh
node --test --test-isolation=none tests/antrian.test.js tests/gaji.test.js tests/regresi.test.js tests/kontrak.test.js
```

| Pemeriksaan | Hasil |
| --- | --- |
| Suite regresi lengkap | 132 lulus, 0 gagal, 0 dilewati, 0 TODO. |
| Alur B2B otomatis | Pendaftaran mitra, kontrak dan penugasan, SIO, geofence, verifikasi Partner, perbaikan dan invoice, tarif posisi, laporan proyek, perpanjangan, isolasi antar-Partner, serta pelestarian riwayat. Geolokasi dan aktivasi akun mitra menggunakan fixture pengujian. |
| Migrasi dan penyimpanan | Data lama dan riwayat tetap terbaca. Tes mensimulasikan data rusak, batas lampiran, kuota penuh, dan percobaan ulang. |
| Sintaks dan referensi | 71 file JavaScript aplikasi dan tes lulus pemeriksaan sintaks. Pada 30 halaman HTML, 410 referensi lokal diselesaikan dan label formulir statis menunjuk ke ID yang tersedia. |
| Deploy statis lokal | Konfigurasi JSON dan pola izin file diperiksa. Server HTTP loopback menyajikan 110 file yang diizinkan dengan isi yang sama. Tiga file yang dikecualikan dan satu rute yang tidak ada mengembalikan 404. |
| Hosting dan perangkat | URL Vercel publik tidak dapat dijangkau dari lingkungan pemeriksaan ini. Pemeriksaan ini tidak mengulang pengujian visual browser, ponsel fisik, atau perangkat pembaca layar. |

Tes otomatis memakai skrip aplikasi asli dan fixture terisolasi. Hasil HTTP lokal memeriksa file dan rute statis. Pemeriksaan akses publik tetap mengikuti [panduan deployment](DEPLOYMENT.md#pemeriksaan-preview-yang-diperlukan).

## 1. Status dan baseline historis

- Tanggal baseline: **15 Desember 2026 (WIB)**.
- Branch saat pemeriksaan: `feature/tidy`.
- Tutorial sudah ditarik; pengujian browser pada versi sebelum tutorial tidak otomatis dianggap lulus untuk versi ini.
- Status: **Belum diuji**, **Lulus**, **Gagal**, atau **Terhalang**. Hanya hasil yang benar-benar diperiksa yang boleh ditandai Lulus.
- **Regresi micro-edit 6: Lulus setelah 6a/6b.** Pada tahap tersebut 63 tes lulus, 0 gagal, 0 TODO. Lima blocker B01–B05 ditutup oleh micro-edit 6a/6b (bagian 7).
- Hasil parsial pemeriksaan komponen responsif bersama dicatat di bagian 7. Skenario luas R01–R05 tetap **Belum diuji** sampai seluruh cakupannya selesai. Tidak ada klaim pengujian ponsel fisik atau deployment dari hasil tes Node.

| ID | Pemeriksaan otomatis | Hasil aktual | Status |
| --- | --- | --- | --- |
| A01 | Suite penggajian `tests/gaji.test.js` | 38 tes lulus pada baseline | Lulus |
| A02 | Suite antrian `tests/antrian.test.js` | 8 tes lulus pada baseline | Lulus |
| A03 | Sintaks seluruh skrip aplikasi dan referensi aset/halaman | 47 skrip aplikasi dan 215 referensi lokal HTML diperiksa pada `c96f644`; tidak ada sintaks salah atau file hilang | Lulus |
| A04 | Suite tambahan `tests/regresi.test.js` | 17 tes lulus, termasuk B01–B05 tanpa penanda TODO (micro-edit 6a/6b) | Lulus |

Perintah yang digunakan pada baseline historis:

```sh
node --test --test-isolation=none tests/antrian.test.js tests/gaji.test.js tests/regresi.test.js
```

Opsi tanpa isolasi menghindari pembatasan subprocess pada lingkungan pemeriksaan ini. Tes memakai fixture terisolasi, bukan data browser pengguna. Suite antrian menggunakan tanggal acuan tetap; tanggal aktual di UI tetap perlu diuji.

## 2. Lingkungan dan cara mencatat hasil

Gunakan profil browser khusus pengujian. Jalankan aplikasi lewat server statis, misalnya `python -m http.server 8000`, lalu buka `http://localhost:8000`. Gunakan tombol Coba cepat untuk tiap peran; jangan menyalin kata sandi ke laporan atau README.

Catat tanggal, revisi Git, browser/versi, ukuran viewport, peran, langkah reproduksi, hasil aktual, status, dan bukti untuk setiap pemeriksaan. Catat hasil per browser dan ukuran yang diuji; satu hasil tidak mewakili semua lingkungan.

| Lingkungan | Cakupan yang direncanakan | Status |
| --- | --- | --- |
| Emulasi layar HP | Lebar 320, 375, 390, dan 430 px; portrait serta satu ukuran landscape | Komponen bersama diperiksa; cakupan lengkap belum diuji (bagian 7) |
| Tablet | Lebar 768 px | Komponen bersama diperiksa; cakupan lengkap belum diuji (bagian 7) |
| Desktop | Lebar 1440 px; bandingkan dengan Figma v3 | Komponen bersama diperiksa; perbandingan visual lengkap belum diuji |
| Keyboard | Tab, Shift+Tab, Enter, Space, dan Escape pada browser desktop | Cakupan komponen bersama diperiksa pada micro-edit 4 (bagian 7); bukan audit seluruh kontrol |
| Browser kedua | Ulangi alur kritis pada engine berbeda jika tersedia; catat nama dan versi | Belum diuji |
| Ponsel fisik | Catat perangkat, OS, browser, upload foto, serta perilaku keyboard layar | Belum diuji |

Tes fisik hanya boleh ditandai Lulus setelah dicoba pada perangkat nyata. Jika perangkat tidak tersedia, catat Terhalang beserta alasannya; jangan menggantinya dengan hasil emulasi.

## 3. Alur fungsional lintas peran

Gunakan data demo yang konsisten. Reset hanya pada profil pengujian saat skenario memerlukan kondisi awal. Untuk transaksi gaji, pilih bulan yang sudah berakhir dan periksa rincian sebelum konfirmasi.

| ID | Langkah pemeriksaan | Kriteria lulus | Status |
| --- | --- | --- | --- |
| F01 | Masuk sebagai Operator, Admin, dan Manajemen; keluar; coba halaman peran lain | Halaman awal dan pembatasan peran benar; keluar kembali ke login | Lulus pada cakupan bagian 7 |
| F02 | Kirim login/form dengan isian kosong atau salah | Pesan jelas terkait field; tidak ada perubahan data | Lulus pada cakupan bagian 7 |
| F03 | Operator membuka Hari ini dan absen di pos kumpul | Unit, pos, peringatan SIO, urutan kerja, dan ringkasan tampil; waktu/status absen sesuai kebijakan; absen tidak duplikat | Lulus pada cakupan bagian 7 |
| F04 | Cek awal/akhir dengan meter lebih rendah, foto, dan checklist Rusak/Hilang | Meter tidak turun; foto diproses; keterangan wajib; temuan menjadi laporan kerusakan | Lulus setelah 6a/6b (bagian 7) |
| F05 | Buat izin pribadi dan sakit; Admin menyetujui/menolak | H-1 dan jatah pribadi diperiksa; sakit wajib surat tanpa mengurangi jatah; alasan penolakan wajib | Lulus pada cakupan bagian 7 |
| F06 | Unggah SIO; Admin melihat dokumen lalu memverifikasi/menolak | Nomor/tanggal/dokumen diperiksa; keputusan dan peringatan benar; jadwal mengikuti masa berlaku baru | Lulus setelah 6a/6b (bagian 7) |
| F07 | Lihat kalender; buat jadwal bulan depan; ubah sel yang diizinkan | Rotasi, libur, cadangan, unit siap, dan batas SIO benar; jadwal yang sudah ada tidak tertimpa dari antrian | Lulus setelah 6a/6b (bagian 7) |
| F08 | Periksa dan ajukan gaji; Manajemen menolak; Admin revisi dan ajukan ulang | Angka sesuai kebijakan; catatan wajib; snapshot dan riwayat revisi terjaga; rekap parsial tidak dapat diajukan | Lulus pada cakupan bagian 7 |
| F09 | Manajemen menyetujui gaji; Admin menandai dibayar | Status berubah berurutan; pembayaran hanya tersedia setelah persetujuan; angka yang disetujui tetap terkunci | Lulus pada cakupan bagian 7 |
| F10 | Teruskan kerusakan, beri instruksi/prioritas, ajukan hasil/biaya, kembalikan lalu setujui | Validasi tiap tahap bekerja; alasan, foto, dan riwayat dapat ditinjau; unit siap hanya jika memenuhi syarat | Lulus pada cakupan bagian 7 |
| F11 | Buka Perlu diproses/Persetujuan; selesaikan tugas dari tiap fitur | Urutan, jumlah, badge, aksi, tautan bulan, dan kondisi kosong konsisten dengan record terbaru | Lulus pada cakupan bagian 7 |
| F12 | Ubah kebijakan; baca Ringkasan dan Audit; ekspor CSV Audit | Validasi kebijakan benar; ringkasan sesuai data; audit merekam pelaku/waktu dan CSV sesuai filter | Lulus setelah 6a/6b (bagian 7) |
| F13 | Simpan, muat ulang halaman, lalu buka kembali | Data dan status tersimpan pada origin browser yang sama; tidak muncul keputusan duplikat | Lulus pada cakupan bagian 7 |
| F14 | Ubah data dari tab kedua saat antrian terbuka dan saat dialog/tutorial aktif | Antrian/badge diperbarui; refresh menunggu interaksi selesai; input, fokus, dan rincian terbuka tetap aman | Lulus pada cakupan bagian 7 |
| F15 | Simulasikan save gagal, sesi berubah, dan aksi dari record lama | Tidak ada sukses palsu, perubahan parsial, keputusan ganda, atau reset data diam-diam | Lulus setelah 6a/6b (bagian 7) |

## 4. Responsif dan konsistensi Figma

Pertahankan styling v3 yang telah disepakati: IBM Plex Sans/Mono, token warna yang dipakai aplikasi, hierarki teks, kartu, tombol, dan spacing yang ada. Perbedaan dengan dokumen warna lama dicatat; jangan mengganti tema secara menyeluruh saat merapikan.

| ID | Langkah pemeriksaan | Kriteria lulus | Status |
| --- | --- | --- | --- |
| R01 | Buka login dan seluruh 21 halaman peran pada ukuran di bagian 2 | Teks terbaca, kontrol terjangkau, tidak ada overflow halaman yang tidak disengaja | Belum diuji |
| R02 | Bandingkan layar yang tersedia dengan Figma v3 | Warna, tipografi, spacing, hirarki, dan susunan komponen mengikuti acuan; nilai demo tetap dinamis | Belum diuji |
| R03 | Uji nama/alasan panjang, pesan salah, daftar kosong, dan foto/dokumen | Konten membungkus dengan benar; gambar proporsional; pesan tidak menutup kontrol | Belum diuji |
| R04 | Uji tabel jadwal, rekap, payroll, audit, dan grafik | Scroll horizontal hanya di area yang ditujukan; header/label tetap membantu membaca; rincian dapat diakses | Belum diuji |
| R05 | Uji navigasi tetap dan form panjang di HP/landscape | Tombol akhir, field, dan menu bawah tidak tertutup; keyboard layar diuji terpisah di perangkat nyata | Belum diuji |

## 5. Keyboard, dialog, dan tutorial

| ID | Langkah pemeriksaan | Kriteria lulus | Status |
| --- | --- | --- | --- |
| K01 | Gunakan skip link dan telusuri halaman dengan Tab/Shift+Tab | Fokus terlihat, urutan masuk akal, dan konten utama dapat dicapai | Belum diuji |
| K02 | Operasikan menu, tab, tombol, dan rincian dengan keyboard | Enter/Space bekerja sesuai jenis kontrol; tidak ada fungsi penting yang hanya dapat diklik mouse | Belum diuji |
| K03 | Buka dialog; kelilingi kontrol; tutup dengan Batal/Escape | Fokus tetap di dialog, tidak berpindah ke latar, dan kembali ke pemicu atau fallback yang terlihat | Belum diuji |
| K04 | Kirim form tidak valid lalu perbaiki | Field pertama yang salah mendapat fokus; label dan pesan terkait; nilai yang masih dibutuhkan tidak hilang | Belum diuji |
| K05 | Fokuskan area tabel/grafik yang dapat digulir | Konten dapat dijangkau tanpa menjebak fokus atau memerlukan mouse | Belum diuji |
| T01 | Login pertama untuk masing-masing peran; selesai/lewati; login ulang | Tutorial sesuai peran muncul sekali, status tersimpan, dan tidak muncul ulang tanpa permintaan | Lulus pada cakupan micro-edit 5 (bagian 7) |
| T02 | Buka menu akun → Lihat tutorial dari halaman awal dan halaman lain | Menu tersedia; pindah ke halaman awal dan tutorial dimulai dengan benar | Lulus pada cakupan micro-edit 5 (bagian 7) |
| T03 | Gunakan Lanjut, Kembali, Lewati, dan Selesai | Urutan/konten benar, kontrol awal/akhir sesuai, dan elemen asli disorot | Lulus pada cakupan micro-edit 5 (bagian 7) |
| T04 | Uji target tersembunyi/antrian kosong, scroll, resize, dan landscape | Target yang tidak tersedia dilewati; sorotan dan kartu tetap terlihat tanpa menutup kontrol penting | Lulus pada cakupan micro-edit 5 (bagian 7) |
| T05 | Navigasikan tutorial dengan keyboard lalu Escape/Selesai | Fokus terkandung dalam tutorial; halaman latar tidak aktif; setelah tutup halaman dapat digunakan lagi | Lulus pada cakupan micro-edit 5 (bagian 7) |
| T06 | Ubah data dari tab kedua saat tutorial aktif, lalu tutup tutorial | Refresh dilanjutkan dengan aman; sorotan tidak merusak halaman atau kehilangan fokus | Lulus pada cakupan micro-edit 5 (bagian 7) |

## 6. README dan deployment

Gunakan struktur 11 bagian README yang ada bersama `PANDUAN-PENGGUNAAN.md`. Jangan mengarang nama tim, nama anggota yang boleh dipublikasikan, atau tautan karya. Hasil pengujian lama pada README/checklist pengumpulan perlu dicocokkan dengan hasil final di dokumen ini.

| ID | Langkah pemeriksaan | Kriteria lulus | Status |
| --- | --- | --- | --- |
| D01 | Tinjau README terhadap aplikasi dan template yang tersedia | Fitur, teknologi, sumber data, setup, pengujian, akun demo, atribusi, dan keterbatasan ditulis akurat; CSV dijelaskan sebagai fitur Audit | Lulus untuk konten teknis micro-edit 7; identitas tim belum dikonfirmasi |
| D02 | Ikuti petunjuk menjalankan aplikasi dari profil baru | Halaman dan data demo dapat dibuka tanpa build; instruksi server dan test dapat diikuti | Lulus pada origin pengujian baru (micro-edit 7); profil browser terpisah belum diuji |
| D03 | Tinjau konfigurasi dan isi deployment statis | File runtime lengkap; route multipage, query bulan/tutorial, dan path aset terjaga; tidak memakai fallback SPA yang salah | Lulus pada pemeriksaan lokal micro-edit 8; Vercel aktual belum diuji |
| D04 | Setelah micro-edit preview disetujui, uji URL Vercel preview | Login, seluruh role, deep link, reload, font/aset, dokumen, dan tutorial berjalan di origin baru | Belum diuji |
| D05 | Setelah micro-edit produksi disetujui, uji URL publik | Versi yang ditinjau tersedia dan alur kritis dapat dicoba dari sesi baru | Belum diuji |
| D06 | Finalisasi tautan dan status pengumpulan | Tautan yang dicantumkan benar-benar diuji; item yang belum selesai tidak dicentang | Belum diuji |

Deployment dilakukan hanya pada micro-edit deployment yang disetujui. Pembuatan video/PDF dan pengiriman formulir kompetisi tidak termasuk checklist implementasi Bagian 11 ini; keberadaan serta akses tautannya tetap dicatat jika diberikan.

## 7. Temuan dan penutupan

| ID skenario | Lingkungan/revisi | Hasil aktual dan bukti | Status | Temuan/perbaikan |
| --- | --- | --- | --- | --- |
| R01, subset login dan shell | 15 Desember 2026; `7c3267c`; Codex in-app browser; ukuran di bawah | Login, Hari ini Operator, dan Perlu diproses Admin: lebar dokumen sama dengan lebar area isi viewport pada tujuh ukuran. Kartu antrian dengan judul/alasan demo panjang membungkus di layar sempit. | Lulus untuk subset | Halaman lain dan kondisi konten ekstrem tetap perlu pemeriksaan berikutnya. |
| R04, subset tabel jadwal | Lingkungan sama; Admin → Jadwal | Tabel 1.255 px berada dalam `.gulirjadwal` yang dapat digulir; tidak menambah lebar dokumen pada tujuh ukuran. | Lulus untuk subset | Payroll, audit, dan tabel lain belum tercakup. |
| R04, subset grafik | Lingkungan sama; Admin → Perlu diproses | Grafik 14 hari memakai wadah scroll sendiri pada layar sempit; tidak menyebabkan overflow halaman. | Lulus untuk subset | Navigasi keyboard area grafik diperiksa pada micro-edit 4. |
| R05, subset dialog bersama | Lingkungan sama; Admin → Perlu diproses → Tolak izin Sutrisno | Dialog, area isi, dan footer berada di dalam viewport pada tujuh ukuran; landscape 844×390 membatasi tinggi dialog menjadi 350 px, dengan isi dapat digulir. Ditutup lewat Batal tanpa menyimpan keputusan. | Lulus untuk subset | Form lain dan keyboard layar belum tercakup. |
| R01/R05, dropdown bersama | `7c3267c` + perubahan `css/umum.css`; origin baru `127.0.0.1:8776`; browser sama | Sebelum perbaikan, notifikasi Admin pada 320 px memiliki batas kiri −59 px sehingga judul dan teks terpotong. Setelah perbaikan, batas kiri/kanan menjadi 12/293 px pada area isi 305 px. Notifikasi dan akun Admin/Operator tetap di dalam viewport pada tujuh ukuran; notifikasi Manajemen juga lulus tujuh ukuran. | Lulus untuk subset setelah perbaikan | Pada breakpoint ≤760 px, dropdown ditambatkan ke topbar dan dibatasi lebarnya dengan inset 12 px. Cache CSS lama di origin awal dihindari dengan origin pengujian baru. |
| R01/R05, subset tracker | Origin baru; Operator → Gaji | Dokumen dan tracker tidak meluber pada tujuh ukuran; pada 320 px, lebar isi/scroll tracker sama-sama 239 px. Shell Hari ini menempatkan menu bawah di dalam viewport pada tujuh ukuran. | Lulus untuk subset | Alur Operator lengkap dan form panjang dijadwalkan pada micro-edit 3. |

Ukuran aktual: **320×740, 375×812, 390×844, 430×932, 768×1024, 1440×1000, dan 844×390** (CSS px). Ini emulasi viewport pada satu browser, bukan ponsel fisik atau pengujian engine kedua. Bukti di atas berupa pengukuran DOM terhadap batas viewport, wadah scroll, dan dialog, disertai inspeksi screenshot dropdown sebelum/sesudah. Tutorial dilewati melalui tombol Lewati untuk membuka komponen; perilaku tutorial belum dinyatakan lulus. Styling Figma v3 yang sudah ada dipertahankan; audit visual semua layar tetap terbuka di R02.

Verifikasi ulang otomatis setelah perubahan CSS: **46 tes lulus** (38 penggajian dan 8 antrian) pada 15 Desember 2026 menggunakan perintah di bagian 1.

### Micro-edit 3 — Alur Operator di HP

Pemeriksaan **15 Desember 2026 (WIB)** pada `df8af77` dan perubahan `css/operator.css` di working tree. Browser: Codex in-app browser; nomor versi tidak tersedia dari antarmuka pengujian. Ini emulasi viewport, bukan perangkat fisik. Ukuran: **320×740, 375×812, 390×844, 430×932, 768×1024, 1440×1000, dan 844×390** CSS px.

Data contoh dibuat pada origin pengujian terpisah `http://127.0.0.1:8783` dan `http://localhost:8783`. Verifikasi CSS setelah perbaikan memakai origin baru `http://127.0.0.1:8784`: reload pada origin lama masih menunjukkan `overflow-wrap: normal`, sedangkan origin baru menunjukkan `anywhere`. Origin lama `:8776` mengalami dependensi login tidak termuat (`ambilSesi` tidak tersedia); hal ini tidak terulang pada origin baru. Tidak ada perubahan kode login berdasarkan hasil cache tersebut. Foto uji adalah JPG sintetis 640×480 bertuliskan ALBERA TEST, bukan dokumen pribadi atau foto lapangan.

| ID skenario | Langkah dan hasil aktual | Status / batas cakupan |
| --- | --- | --- |
| F03, F13 — Absen Operator | Budi masuk lewat Coba cepat. Cek alat sebelum absen menampilkan penghalang dan tautan Absen. Mengirim absen tanpa pernyataan memunculkan pesan dan memfokuskan checkbox. Setelah dicentang, absen pukul 14:54 tersimpan sebagai Terlambat, muncul di riwayat setelah reload, form kirim disembunyikan, dan Hari ini menjadi 1 dari 3. | Lulus untuk alur Operator yang dicoba; pergantian hari, cadangan, dan aksi lintas tab belum dicakup di sini. |
| F04 — Cek awal/akhir | Meter 1 pada cek awal dan 2.831 pada cek akhir ditolak terhadap batas 2.832. Foto kosong serta checklist kosong ditandai. JPG menghasilkan pratinjau. Semua baik mengisi 10 item; pilihan Rusak dan Hilang masing-masing mewajibkan keterangan minimal 5 karakter. Cek awal meter 2.832 dengan dua temuan menampilkan konfirmasi laporan `KR-0106`; cek akhir meter 2.840 terkirim. Hari ini menjadi 3 dari 3; laporan yang dibuka kembali memuat kedua foto, dua temuan awal, dan jam operasi 8. | Lulus untuk alur Operator; pemrosesan laporan oleh Admin/Manajemen tetap bagian regresi lintas peran. |
| F05 — Izin pribadi | Form kosong menandai tanggal/alasan. Tanggal hari ini ditolak dengan pesan H-1. Pengajuan 16 Desember selama satu hari tersimpan sebagai Menunggu dan sisa jatah berubah dari 4 menjadi 3. | Lulus untuk pengajuan Operator; keputusan Admin belum diperiksa dalam micro-edit ini. |
| F05 — Izin sakit | Pengajuan 17 Desember tanpa surat ditolak. Foto JPG diproses, pratinjau tampil, Hapus foto menghilangkan pratinjau, lalu foto dapat dipilih ulang. Pengajuan terkirim dan tampil di riwayat; sisa jatah pribadi tetap 3. | Lulus untuk pengajuan Operator; foto sintetis hanya membuktikan alur upload. |
| F06, F13 — SIO | Form kosong menandai nomor/tanggal/foto; nomor berformat salah ditolak. Nomor `SIO/EXC/2026/4421`, tanggal 15 Desember 2031, dan JPG membuka dialog. Batal mempertahankan nilai; Kirim menampilkan status Sedang ditinjau serta dokumen, menyembunyikan form, dan memfokuskan judul hasil. Reload mempertahankan pengajuan dan SIO aktif lama. | Lulus untuk pengajuan Operator; keputusan verifikasi dan pembaruan jadwal oleh Admin belum dicakup. |
| F07, R03 — Jadwal dan keadaan kosong | Kalender Desember menampilkan absen hari ini sebagai Telat; rekap menampilkan 9 Hadir, 2 Terlambat, 3 Akhir pekan, dan 1 Alpa. Tautan Januari membawa query `bulan=2027-01`, menampilkan pesan jadwal belum dibuat, serta menyembunyikan rekap. | Lulus untuk pembacaan jadwal Operator. |
| F08, R04 — Gaji Operator | November ditampilkan sebagai perhitungan sementara belum diajukan, dengan tracker dan total Rp6.675.000. Estimasi Desember setelah absen menjadi Rp3.600.000 (Rp2.400.000 + Rp1.350.000 − Rp150.000). Label menyatakan angka dapat berubah dan pekerjaan mendatang belum dihitung. | Lulus untuk tampilan data contoh ini; status payroll lain tetap dicakup suite otomatis dan regresi berikutnya. |
| R01/R05 — Tujuh layar Operator | Hari ini, Absen tersimpan, Cek alat selesai, Izin, Jadwal, Gaji, dan SIO ditinjau diperiksa pada tujuh ukuran (49 kombinasi). Lebar dokumen sama dengan area isi viewport dan menu bawah berada di dalam viewport. Form Absen dengan pesan kesalahan juga lulus tujuh ukuran; tombol aksi berada di atas menu bawah. | Lulus untuk subset Operator/kondisi yang dicatat; R01 seluruh peran tetap Belum diuji. |
| R03/R05 — Nama file panjang, temuan dan pesan form | Sebelum perbaikan, JPG bernama `bukti-pengujian-mobile-` + 110 huruf `x` + `.jpg` pada Cek alat memperlebar dokumen menjadi 874 px pada viewport 320 px (area isi 305 px). Perbaikan di `css/operator.css` memberi teks pratinjau `min-width: 0` dan `overflow-wrap: anywhere`, serta mencegah thumbnail menyusut, khusus `.hp`. Setelah perbaikan, form Cek alat dengan temuan/kesalahan, form SIO dengan kesalahan, dan form sakit dengan alasan panjang masing-masing lulus tujuh ukuran: lebar dokumen = area isi, thumbnail 96 px, tombol dan menu bawah di dalam viewport. Screenshot 320 px memperlihatkan nama file membungkus tanpa scrollbar horizontal. | Lulus setelah perbaikan. Tidak ada perubahan controller atau styling peran kantor. |

Alur utama di atas dijalankan pada 390×844; kondisi form tambahan dan pengukuran responsif diulang pada tujuh ukuran sebagaimana disebut dalam tabel. Pengukuran memakai batas DOM, lebar dokumen/viewport, serta inspeksi screenshot sebelum/sesudah. Tutorial dilewati melalui Lewati; pemeriksaan tutorial lengkap tetap micro-edit 5. Keyboard layar, kamera ponsel, engine browser kedua, dan perangkat fisik **belum diuji**. Hasil ini tidak menutup seluruh F03–F08, R01–R05, maupun regresi lintas peran.

Verifikasi otomatis setelah perbaikan: **46/46 tes lulus** (38 penggajian, 8 antrian); `git diff --check` lulus. Tidak menambah tes yang hanya menyalin aturan CSS; bukti regresi perbaikan adalah reproduksi dan pengukuran browser di atas.

### Micro-edit 4 — Keyboard dan aksesibilitas form bersama

Pemeriksaan **15 Desember 2026 (WIB)** pada `3d2f473` dan perubahan `js/umum.js` di working tree. Codex in-app browser, nomor versi tidak tersedia; viewport desktop bawaan memiliki area isi **1265×720**, ditambah emulasi **390×844** untuk navigasi Operator dan area scroll, serta **768×1024** untuk inspeksi fokus dialog. Origin sebelum perbaikan `http://127.0.0.1:8785`, origin baru setelah perbaikan `http://localhost:8785` agar skrip tidak memakai cache lama. Tutorial tiap peran dilewati lewat Lewati; audit tutorial tetap micro-edit 5.

| ID skenario | Langkah, hasil dan temuan | Status / batas cakupan |
| --- | --- | --- |
| K01 — Skip link dan fokus | Pada Admin → Perlu diproses, Manajemen → Persetujuan, dan Operator → Hari ini, Enter pada Langsung ke isi lalu Tab mencapai kontrol pertama di konten utama (Lihat foto, Kembalikan hasil, dan Perpanjang). Fokus keyboard memakai outline biru 3 px. Screenshot dialog Jadwal pada 768 px menunjukkan indikator fokus radio terlihat. Login langsung memulai Tab pada ID pengguna; tidak memiliki navigasi berulang. | Lulus untuk shell tiga peran dan login yang diperiksa. |
| K02 — Menu dan kontrol bawaan | Coba cepat/masuk/keluar dapat dijalankan dengan Enter/Space. Menu akun dan notifikasi membuka fokus ke item pertama; Escape menutup dan mengembalikan fokus ke pemicu, dengan `aria-expanded=false`. Tombol filter Audit Manajemen mengubah `aria-pressed=true`; Space membuka rincian grafik (`details`). ArrowRight mengganti radio sakit dibayar pada Kebijakan dan jenis sakit pada Izin; jenis sakit menampilkan upload surat. Space mencentang pernyataan absen. Perubahan Kebijakan tidak disimpan. | Lulus untuk jenis kontrol yang dicoba; bukan pemeriksaan setiap tombol pada 21 halaman. |
| K03 — Fokus awal dialog Jadwal | Reproduksi: buka sel Budi, 16 Desember, saat tidak ada unit kosong. Sebelum perbaikan, fokus awal diarahkan ke radio Kerja dengan unit yang disabled; fokus tetap di sel latar dan Tab terus ke sel lain. `kontrolModal()` sekarang menyaring kontrol disabled, hidden/inert, tidak terlihat, dan tabindex negatif untuk fokus awal serta siklus Tab. Setelah perbaikan, fokus awal berada pada Cadangan yang enabled; delapan Tab tetap di dialog dan Escape kembali ke sel pemicu. | Lulus setelah perbaikan; tidak menyimpan perubahan jadwal. |
| K03 — Pemicu dialog tersembunyi | Reproduksi: Akun → Reset data demo → Escape. Sebelum perbaikan, pemicu Reset sudah berada dalam dropdown tersembunyi dan fokus berakhir pada body. Dialog kini menyimpan tombol akun sebagai fallback; dropdown ditutup setelah konteks fokus ditangkap. Escape pada Admin serta Batal dengan Space pada Operator mengembalikan fokus ke tombol akun yang terlihat. Jika pemicu dan fallback sudah tidak tersedia, helper memakai main sebagai tujuan fokus. | Lulus setelah perbaikan untuk pemicu tersembunyi; fallback main ditinjau di kode, belum direproduksi dengan penghapusan elemen dalam browser. Tidak menjalankan Reset. |
| K03 — Dialog review dan konfirmasi | Dialog Tolak izin, foto/dokumen SIO, Ajukan gaji, dan Perintahkan perbaikan membuka fokus di dalam dialog. Tab/Shift+Tab yang dicoba tetap di dalam, termasuk pembungkusan batas; Escape/Batal mengembalikan fokus ke pemicu. Konfirmasi gaji memulai fokus pada Batal; tujuh Tab tetap terkandung. Dialog tetap memiliki nama melalui `aria-labelledby=judulmodal`. | Lulus untuk dialog yang dicoba; tidak mengajukan gaji atau mengirim keputusan perbaikan. |
| K04 — Kesalahan form dan perbaikan input | Login kosong memfokuskan ID dan menandai ID/kata sandi dengan `aria-invalid` serta pesan terkait. Tolak izin kosong memfokuskan alasan dan menampilkan pesan minimal 5 karakter; mengetik alasan valid menghapus `aria-invalid`, lalu Batal mempertahankan record. Perintah perbaikan kosong menandai instruksi/prioritas dan memfokuskan instruksi. Jatah izin −1 pada Kebijakan ditolak, difokuskan, dan pesan terhubung lewat `aria-describedby`; mengembalikan nilai 5 membersihkan tanda salah. Absen tanpa pernyataan memfokuskan checkbox; Space membersihkan tanda salah. | Lulus untuk contoh input teks, angka, select dan checkbox yang dicoba. Pemeriksaan upload dari micro-edit 3 tetap berlaku; pembacaan aktual oleh screen reader belum diuji. |
| K05 — Area scroll | Pada 390×844, tabel Jadwal (1.255 px di wadah 349 px) dapat difokuskan; delapan ArrowRight menggeser `scrollLeft` dari 0 ke 320, lalu Tab masuk ke sel yang dapat diedit. Grafik kehadiran (560 px di wadah 313 px) digeser menjadi `scrollLeft=247`; Tab keluar ke rincian per hari. Wadah sudah mempunyai tabindex, role region, dan nama. Audit pada 768 px berbentuk daftar tanpa area horizontal yang meluber. | Lulus untuk area Jadwal/grafik yang diperiksa. |

Perubahan hanya pada helper dialog bersama dan urutan penutupan dropdown saat membuka konfirmasi Reset. Tidak mengubah styling, aturan bisnis, atau tutorial. Bukti berupa pengamatan fokus aktif, atribut aksesibilitas, pengukuran scroll, urutan keypress, dan screenshot. Ini pemeriksaan keyboard pada satu browser, **bukan klaim audit aksesibilitas menyeluruh**, screen reader, browser kedua, atau keyboard layar perangkat fisik. K01–K05 pada checklist umum tetap terbuka untuk kontrol/kondisi yang belum dicakup tabel ini.

Verifikasi setelah perubahan: sintaks `js/umum.js` lulus, **46/46 tes regresi lulus** (38 penggajian, 8 antrian), dan `git diff --check` lulus. Regresi fokus diperiksa langsung di browser dengan skenario gagal sebelum perbaikan dan hasil setelah perbaikan di atas.

### Micro-edit 5 — Integrasi tutorial

Pemeriksaan **15 Desember 2026 (WIB)** pada `19f21f2` dan perubahan `js/tutorial.js` di working tree. Browser: Codex in-app browser; versi tidak ditampilkan oleh alat. Origin baseline `http://127.0.0.1:8786`; pengujian setelah perbaikan memakai origin baru `http://localhost:8786` agar skrip tidak memakai cache lama. Semua transaksi hanya memakai data demo pada kedua origin pengujian tersebut.

| ID skenario | Langkah dan hasil aktual | Status / batas cakupan |
| --- | --- | --- |
| Integrasi 21 halaman | Pemeriksaan sumber HTML memastikan seluruh 7 halaman Operator, 8 Admin, dan 6 Manajemen memuat `tutorial.js` tepat sekali, setelah `umum.js`/`data.js` dan sebelum controller peran. Menu Lihat tutorial tersedia pada tiga peran. | Lulus untuk pemeriksaan sumber; tidak mengklaim membuka tutorial dari setiap halaman. |
| T01 — Pertama masuk dan persistensi | Pada origin baru, masing-masing peran menampilkan tutorial sesuai peran: Operator 10 langkah, Admin 8, Manajemen 6 pada data awal. Operator/Admin diselesaikan, Manajemen dilewati; reload atau keluar/masuk kembali tidak membuka tutorial otomatis. Pada origin setelah perbaikan, ketiga peran juga berhasil mencapai Selesai. Status per peran tetap terpisah. | Lulus pada browser/origin yang diuji. |
| T02 — Buka ulang | Akun → Lihat tutorial membuka ulang dari halaman awal ketiga peran. Dari Operator → Gaji, Admin → Jejak audit, dan Manajemen → Ringkasan, aksi tersebut berpindah ke halaman awal peran, membuka langkah pertama, lalu membersihkan query `tutorial=1` dari URL. | Lulus untuk tiga halaman asal tersebut. |
| T03 — Kontrol dan urutan | Mulai/Lanjut mencapai semua langkah dan Selesai. Kembali mengembalikan langkah Operator dari 10 ke 9. ArrowLeft/ArrowRight pada Manajemen berpindah 2 → 1 → 2. Kembali tersembunyi di awal, Lewati tersembunyi pada langkah terakhir, dan tombol akhir bertuliskan Selesai. | Lulus untuk urutan yang tersedia pada data uji. |
| T04 — Target tersembunyi/kosong | Admin melewati Antrian kosong saat masih ada item. Manajemen melewati Persetujuan gaji saat tidak ada payroll diajukan, serta melewati pesan kosong saat masih ada kerusakan. Setelah kedua tugas Manajemen diproses lewat UI, 0 keputusan menunggumu menghasilkan langkah Tidak ada yang menunggu dengan sorotan terlihat. Pengajuan gaji November melalui Admin kemudian menambahkan langkah Persetujuan gaji pada Manajemen (7 langkah), dengan target dan sorotan terlihat. | Lulus untuk kondisi tersebut; keadaan seluruh antrian Admin kosong belum dibuat dalam browser. |
| T04 — Posisi, scroll dan resize | Setelah perbaikan, setiap langkah pada data awal diperiksa di **320×740, 375×812, 390×844, 430×932, 768×1024, 1440×1000, dan 844×390**: 70 kombinasi Operator, 56 Admin, 42 Manajemen. Seluruh kartu dan tombol yang terlihat berada di dalam viewport. Langkah Persetujuan gaji diperiksa pada tujuh ukuran tambahan (total **175 kombinasi**). Perpindahan ke target memindahkan scroll halaman/menu; screenshot 390 px memperlihatkan kartu kerusakan asli disorot dan kartu tutorial di bawahnya, dengan tombol terlihat. | Lulus untuk ukuran/konten uji. Ini emulasi viewport pada satu browser, bukan perangkat fisik. |
| T05 — Keyboard dan fokus kembali | Fokus awal berada pada Mulai/Lanjut; Tab/Shift+Tab tetap di kartu, termasuk pembungkusan ke Kembali pada langkah terakhir. Elemen halaman latar memiliki atribut inert selama tutorial; atribut dilepas setelah tutup dan halaman dapat digunakan lagi. Reproduksi cacat: pada Operator, buka ulang lewat menu akun lalu Escape; sebelum perbaikan fokus berakhir pada body karena Lihat tutorial sudah tersembunyi. Tutorial sekarang menyimpan tombol akun sebelum dropdown ditutup, serta memeriksa target dengan helper `bisaDifokuskan()` sebelum mengembalikan fokus. Setelah perbaikan, Escape mengembalikan fokus ke akun Operator/Manajemen, Lewati ke akun Admin, dan Selesai pada tutorial Operator yang dibuka ulang juga kembali ke akun. Tutorial otomatis selesai memfokuskan judul halaman. | Lulus setelah perbaikan untuk kasus yang dicoba; tidak melakukan pengujian screen reader. |
| T06 — Refresh eksternal Admin | Saat tutorial menyorot Antrian, tab kedua meneruskan `KR-0101` melalui UI. Tab kedua berubah 12 → 11 tugas; tab tutorial tetap 12 dengan target lama masih ada. Escape menutup tutorial, lalu daftar/badge berubah menjadi 11, target lama hilang, dan fokus berada pada `judulantrian`. | Lulus sebelum perubahan fokus tutorial; perilaku antrian tidak diubah. |
| T06 — Refresh eksternal Manajemen | Saat tutorial menyorot Kerusakan alat, tab kedua mengembalikan hasil `KR-0104` dengan alasan uji. Tab kedua berubah 2 → 1 keputusan; tab tutorial tetap 2 sampai ditutup. Setelah Lewati, daftar/badge menjadi 1 dan fokus berada pada `judulpersetujuan`. Pengujian diulang setelah perbaikan dengan penutupan lewat Selesai: refresh kembali menunggu, lalu dilanjutkan dengan fokus pada judul terbaru dan latar tidak inert. | Lulus sebelum/sesudah perbaikan. |

Perubahan hanya memperbaiki target pengembalian fokus di `js/tutorial.js`; tidak mengubah konten langkah, CSS, data awal repository, atau mekanisme refresh antrian. Foto/sorotan diperiksa secara visual dan posisi kartu/tombol melalui batas DOM; jumlah langkah menyesuaikan target yang tersedia. Pengujian pada ponsel fisik, browser kedua, pembacaan screen reader, serta kegagalan penyimpanan status tutorial **belum diuji**. Hasil tutorial tidak menutup regresi fungsional menyeluruh pada micro-edit 6.

Verifikasi otomatis setelah perbaikan: sintaks `js/tutorial.js` lulus, pemeriksaan integrasi **21/21 halaman** lulus, **46/46 tes regresi** lulus (38 penggajian dan 8 antrian), serta `git diff --check` lulus. Regresi pengembalian fokus dibuktikan dengan reproduksi sebelum perbaikan dan pemeriksaan browser setelahnya.

### Micro-edit 6 — Regresi fungsional

Pemeriksaan **15 Desember 2026 (WIB)** pada `c96f644`. Tidak mengubah skrip runtime pada micro-edit ini. Browser: Codex in-app browser, versi tidak ditampilkan alat; origin baru `http://127.0.0.1:8787`, memakai data demo dan viewport desktop bawaan. Tutorial dilewati lewat UI. Pengujian Node memakai fixture terisolasi dan tanggal acuan **2026-12-15** pada suite baru; bukan manipulasi storage browser pengguna.

**Hasil keseluruhan: belum lulus.** Ke-46 tes lama tetap lulus. Ditambahkan 8 tes yang lulus untuk risiko integrasi yang belum dicakup, serta 5 tes TODO yang mengeksekusi dan mereproduksi cacat nyata. Total **59 tes: 54 lulus, 5 TODO gagal, 0 skipped**. Penanda TODO membuat Node mengembalikan exit code 0; jangan memakai exit code itu sebagai persetujuan final. Hapus penanda TODO setelah perbaikan yang sesuai lulus.

| Skenario | Bukti dan hasil aktual | Status / batas cakupan |
| --- | --- | --- |
| F01/F02 — Sesi dan form | Login/keluar tiga peran bekerja. Operator yang membuka `/admin/gaji.html` dialihkan ke Hari ini Operator. Alasan penolakan izin, SIO, dan gaji kosong ditolak lewat UI; field terkait mendapat pesan. Suite lama/baru memeriksa sesi salah atau berubah pada aksi yang dilindungi. | Lulus untuk cakupan ini; bukan audit autentikasi produksi. |
| F05/F13 — Izin lintas peran | Budi mengirim izin pribadi 16 Desember. Admin menolak dengan alasan; Operator kemudian melihat status Ditolak dan alasan yang sama. Admin juga menyetujui izin sakit demo `IZ007`. Tes baru memeriksa H-1, wajib surat sakit, reservasi jatah, write gagal/rollback, retry satu record, audit eksternal tetap ada, dan keputusan dari record lama ditolak. | Lulus untuk skenario tersebut; upload sakit baru sudah dicoba pada micro-edit 3. |
| F06/F07 — SIO dan rotasi | Admin membuka dokumen `AS001` (gambar tersedia), memverifikasi Eko, lalu menolak `AS002` dengan alasan wajib. Tugas selesai hilang dari antrian. Pembuatan Januari 2027 dari antrian juga menghilangkan tugas jadwal. Tes baru memastikan verifikasi mengisi sel X mendatang tanpa mengubah sejarah/non-X; rotasi 50 operator tidak menduplikasi unit per hari, hanya memakai unit siap sesuai jenis, mematuhi libur dan batas SIO. | Lulus untuk keputusan SIO dan generator antrian. Jalur unggah SIO serta edit jadwal lama masih memiliki blocker di bawah. |
| F08/F09/F13 — Siklus gaji | Lewat UI: ajukan November Rp348.975.000 untuk 50 operator → Manajemen menolak dengan catatan → Admin Hitung ulang → pratinjau revisi 2 → ajukan ulang → Manajemen setujui → Admin tandai dibayar. Status dibayar dan total sama setelah reload. Operator Budi melihat slip dibayar Rp6.675.000, dengan waktu pengajuan, keputusan, dan pembayaran. Riwayat revisi/snapshot, data parsial, stale action, sesi dan gagal simpan dicakup 38 tes penggajian. | Lulus pada data/skenario yang diuji. Ini pencatatan pembayaran demo, bukan transaksi uang nyata. |
| F10 — Siklus kerusakan | Lewat UI: `KR-0101` diteruskan → instruksi/prioritas Tinggi → hasil awal Rp850.000 → dikembalikan dengan alasan → hasil baru Rp900.000 → disetujui. Tab Selesai menampilkan hasil akhir serta riwayat lengkap yang tetap menyimpan hasil/biaya awal dan alasan pengembalian. Ringkasan unit siap berubah 31 → 32. Tes baru memeriksa rollback hasil/unit/riwayat/audit saat write gagal, retry satu write, dan aksi lama ditolak. | Lulus untuk siklus tersebut dan kasus tambahan dalam suite. |
| F11/F12 — Antrian dan Audit | Tugas izin, SIO, jadwal, gaji, dan kerusakan berpindah/hilang setelah aksi yang tepat. Audit menampilkan pengajuan/penolakan izin serta kelima tahap gaji, dengan pelaku dan peran yang benar. Filter `gaji` menghasilkan 5 dari 5 aktivitas. UI ekspor memunculkan CSV diunduh; alat browser tidak memberikan file yang bisa diperiksa. Tes Blob memverifikasi BOM UTF-8, tanda kutip/koma/baris baru, filter peran/pencarian, nama file, serta semua 45 hasil filter meski batas tampilan 1. | Lulus untuk UI/filter dan isi Blob; isi file hasil unduhan browser tidak diverifikasi. Penyimpanan Kebijakan lama masih memiliki blocker. |
| F14/F15 — Dialog dari tab lama | Tab pertama membuka Tolak `IZ008` dan mengetik draf. Tab kedua menyetujui record yang sama. Selama dialog terbuka, draf dan fokus textarea tab pertama tetap ada. Percobaan menolak ditolak dengan pesan sudah diproses; dialog menutup, task hilang, dan antrian berubah 4 → 3. Tes baru juga memeriksa aksi terlindungi terhadap storage rusak/sesi berubah tanpa reset/write. Tutorial dan cross-tab antrian diuji pada micro-edit 5. | Lulus untuk jalur terlindungi ini. Tidak menggeneralisasi ke jalur lama yang masih memakai cache. |

#### Blocker yang direproduksi

Jalankan suite di bagian 1. Lima tes bernama `BLOCKER:` dalam `tests/regresi.test.js` merupakan reproduksi yang dapat diulang. Untuk simulasi write gagal, fixture menolak `localStorage.setItem` seperti kondisi kuota penuh. Pemeriksaan tambahan membuktikan **tidak ada write tersimpan, tetapi cache sudah berubah dan helper mengembalikan sukses** pada empat jalur berikut. Tidak ada data browser pengguna yang diubah oleh simulasi ini.

| ID | Reproduksi dan hasil yang diharapkan | Hasil aktual / file terkait | Status |
| --- | --- | --- | --- |
| B01 | Operator telah absen; kirim cek awal valid saat write ditolak. Harus memberi gagal, mempertahankan form dan data/cache semula, serta tidak melanjutkan alur sukses. | `simpanCekAwal()` tetap mengembalikan laporan; cache laporan/meter/audit berubah. `js/cekalat.js` memakai `simpanData()` yang menelan error; controller `js/operator/cekalat.js` akan melanjutkan toast sukses/redirect setelah helper kembali. | Lulus (6a/6b) |
| B02 | Kirim SIO valid saat write ditolak. Harus mengembalikan gagal tanpa pengajuan/audit parsial dan mempertahankan form. | `kirimAjuanSIO()` mengembalikan `ok:true`; cache pengajuan/audit berubah. Controller akan mereset form dan menampilkan sukses. File: `js/sio.js`, `js/operator/sio-unggah.js`, dan helper simpan pada `js/data.js`. | Lulus (6a/6b) |
| B03 | Cache tab pertama sudah dimuat; storage menerima audit baru dari tab lain; tab pertama mengirim SIO. Audit baru harus tetap tersimpan. | Pengajuan sukses tetapi entry audit eksternal hilang, karena seluruh cache lama ditulis ulang oleh `kirimAjuanSIO()`. File: `js/sio.js`. | Lulus (6a/6b) |
| B04 | Admin mengubah sel Budi 16 Desember menjadi Cadangan ketika write ditolak. Harus mengembalikan gagal dan memulihkan sel/audit/cache. | `ubahSelJadwal()` mengembalikan `ok:true`; cache jadwal/audit berubah, storage tetap lama. File: `js/jadwal.js`, controller `js/admin/jadwal-ubah.js`. Generator khusus antrian yang sudah atomik tidak memiliki hasil ini. | Lulus (6a/6b) |
| B05 | Manajemen mengubah upah harian menjadi Rp310.000 ketika write ditolak. Harus mengembalikan gagal dan menjaga kebijakan/audit/cache semula. | `simpanKebijakan()` mengembalikan `ok:true`; cache kebijakan/audit berubah, storage tetap lama. File: `js/kebijakan.js`, controller `js/manajemen/kebijakan.js`. | Lulus (6a/6b) |

Ini temuan pada jalur penyimpanan lama, bukan kegagalan yang disebabkan perubahan CSS/fokus micro-edit 2–5. Sesuai rencana untuk memisahkan temuan yang tidak berkaitan menjadi micro-edit yang dapat ditinjau, perbaikan runtime tidak dibundel dengan laporan verifikasi ini.

#### Usulan follow-up untuk menutup micro-edit 6

| Micro-edit | Tujuan dan file yang diperkirakan | Verifikasi wajib / keluaran |
| --- | --- | --- |
| **6a — Penyimpanan Operator** | Perbaiki cek awal/akhir dan pengajuan SIO: baca data terbaru, periksa sesi/tahap/duplikasi, simpan perubahan bersama audit, pulihkan cache jika gagal, dan pertahankan input dengan pesan gagal. File utama `js/cekalat.js`, `js/operator/cekalat.js`, `js/sio.js`, controller SIO bila diperlukan, serta `tests/regresi.test.js`. Tidak mengubah keputusan SIO Admin yang sudah dilindungi. | B01–B03 lulus tanpa TODO; tambah cek akhir gagal simpan, retry, duplikasi dan sesi/tab lama. Verifikasi ulang form sukses/gagal dan alur Operator → Admin. |
| **6b — Penyimpanan kantor lama** | Perbaiki edit/generasi ulang jadwal dan penyimpanan Kebijakan, dengan data terbaru, otorisasi, rollback, dan penolakan aksi usang. File utama `js/jadwal.js`, `js/kebijakan.js`, controller terkait bila diperlukan, serta `tests/regresi.test.js`. | B04–B05 lulus tanpa TODO; perluas uji jadwal buat ulang, stale form, sesi berubah, dan retry. Seluruh suite harus lulus tanpa TODO sebelum micro-edit 6 ditutup. |

Pemeriksaan statis: **47 skrip aplikasi** lulus `node --check`; **215 referensi src/href lokal pada HTML** memiliki target file. Pemeriksaan ini tidak memvalidasi anchor, sumber eksternal, atau hosting. Perangkat fisik, engine browser kedua, dan deployment tetap belum diuji. README pada micro-edit 7 mencatat keadaan saat ini beserta blocker; penutupan regresi tetap menunggu perbaikan 6a/6b.

### Micro-edit 7 — README sesuai kondisi aplikasi

Pemeriksaan **15 Desember 2026 (WIB)** pada `49e6260` dan perubahan dokumentasi di working tree. Sebelas bagian bernomor README dipertahankan sesuai template yang tersedia. Konten dicocokkan dengan implementasi, LICENSE, panduan penggunaan template, dan hasil micro-edit 2–6.

| Pemeriksaan | Hasil aktual | Status / batas cakupan |
| --- | --- | --- |
| Fitur dan arsitektur | README menjelaskan 7/8/6 halaman per peran, HTML/CSS/JavaScript tanpa build, data simulasi 50 operator/36 unit, penyimpanan dan sesi lokal, tanggal perangkat, serta batas autentikasi di sisi klien. Tutorial, antrian, revisi/snapshot gaji, dan pembayaran sebagai pencatatan status dijelaskan. CSV disebut khusus fitur Audit. | Lulus untuk konten teknis yang ditinjau. |
| Hasil dan keterbatasan | Placeholder pengujian diganti hasil aktual, termasuk emulasi viewport dan cakupan keyboard. README menyebut 54 lulus dan 5 TODO yang gagal, menautkan B01–B05, serta menjelaskan exit code 0 bukan kelulusan final. Klaim lama bahwa seluruh kerangka halaman sudah lulus mobile dihapus. | Lulus; blocker regresi tetap terbuka. |
| Setup lokal | Perintah README `python -m http.server 8000 --bind 127.0.0.1` dijalankan dari root. Pada origin baru `http://127.0.0.1:8000`, login memuat 50 operator/36 unit. Coba cepat → Masuk pada Operator, Admin, dan Manajemen membuka halaman awal yang tepat dan tutorial per peran. Lewati, Keluar, pindah peran, serta buka ulang tutorial Operator dari menu akun bekerja. | Lulus pada Codex in-app browser; memakai origin baru dalam browser pengujian, bukan membuat profil browser baru. |
| Perintah tes | Perintah lengkap tiga suite pada README dijalankan ulang menggunakan Node.js v26.9.0: 59 tes, 54 lulus, 5 TODO gagal, 0 skipped. Python yang dipakai untuk server: 3.14.6. | Sesuai hasil README; tidak mengubah status regresi menjadi lulus. |
| Struktur dan tautan lokal | Pemeriksaan dokumen mempertahankan bagian 1–11 berurutan; 6 tautan Markdown lokal beserta anchor yang dirujuk ditemukan. Placeholder tautan palsu dan instruksi produksi `vercel --prod` dihapus; hosting, video, PDF, dan akses publik repository ditulis belum diverifikasi/belum diberikan. | Lulus untuk struktur dan tautan lokal; tautan eksternal tidak diuji pada micro-edit ini. |
| Identitas dan pengumpulan | Nama tim dan nama anggota yang disetujui untuk publikasi belum diberikan; README menyatakan belum dikonfirmasi. Identitas tidak disimpulkan dari nama repository atau copyright LICENSE. Checklist pengumpulan lama ditautkan dengan keterangan masih perlu diselaraskan pada tahap final. | Belum lengkap untuk identitas tim; bukan hambatan untuk meninjau perubahan teknis README. |

Perubahan pada micro-edit ini hanya `README.md` dan catatan ini. Tidak menyiapkan konfigurasi hosting atau menjalankan deployment. `git diff --check` lulus. Setelah 6a/6b ditangani, hasil dan status pada README perlu dicocokkan kembali; informasi tim serta tautan karya perlu dilengkapi ketika tersedia.

### Micro-edit 8 — Persiapan Vercel statis

Pemeriksaan **15 Desember 2026 (WIB)** pada `64bebc9` dan perubahan konfigurasi/dokumentasi di working tree. Menambahkan `vercel.json`, `.vercelignore`, dan [panduan deployment](DEPLOYMENT.md); README menautkan panduan tersebut. Nilai ditinjau terhadap dokumentasi resmi [konfigurasi](https://vercel.com/docs/project-configuration/vercel-json), [build statis](https://vercel.com/docs/builds/configure-a-build#skip-build-step), dan [allowlist](https://vercel.com/docs/deployments/vercel-ignore#allowlist).

| Pemeriksaan | Hasil aktual | Status / batas cakupan |
| --- | --- | --- |
| Konfigurasi | JSON valid secara sintaks dan nilai ditinjau: Other, instalasi/build kosong, output root, `.html` dipertahankan, tanpa trailing slash atau fallback SPA. | Lulus lokal; bukan validasi schema/deployment oleh Vercel. |
| Isi terpilih | Matcher Git memakai `.vercelignore` sebagai exclude file dan dibandingkan dengan salinan sementara: 80 file, terdiri atas 22 HTML, 47 JS, 9 CSS, konfigurasi dan license. Docs/tests/README tidak termasuk. Seluruh 215 referensi lokal HTML tetap ditemukan. | Lulus untuk pola dan file saat ini; matcher/platform Vercel aktual diperiksa pada micro-edit 9. |
| HTTP lokal | Salinan sementara dilayani Python pada `127.0.0.1:8790`. Ke-80 file memberi 200 dengan isi identik; `/` serta query gaji, Jadwal dan tutorial memberi 200; file hilang, README, dokumen uji, dan tes regresi memberi 404. | Lulus untuk server statis lokal. Python tidak menafsirkan konfigurasi Vercel. |
| Browser lokal | Direct visit ke Gaji Admin tanpa sesi menuju login. Setelah login Admin, tautan gaji dari antrian membuka `?bulan=2026-11`; reload mempertahankan pilihan November. Lihat tutorial dari Gaji kembali ke halaman awal Admin dan menampilkan tutorial. | Lulus pada Codex in-app browser, origin baru, file terpilih; bukan hasil hosted preview. |
| Instruksi tahap berikut | Panduan mencantumkan pengaturan proyek, linking, target preview eksplisit, kebutuhan pemilik/project yang disetujui, dan pemeriksaan deep link, 404, aset, data origin baru, serta tutorial. | Disiapkan untuk micro-edit 9. Vercel CLI tidak dipasang/dijalankan; tidak menghubungkan akun, mengubah project, atau membuat deployment. |

Lima blocker B01–B05 tetap terbuka; micro-edit ini tidak mengubah runtime atau menutup kesiapan aplikasi. URL preview/produksi dan perilaku CDN Vercel belum diverifikasi. Tidak menambah tes aplikasi untuk perubahan konfigurasi ini; bukti yang relevan adalah parsing konfigurasi, pemeriksaan file/referensi, HTTP lokal, dan alur browser di atas. `git diff --check` lulus.

### Micro-edit 6a/6b — Penyimpanan atomik

Pemeriksaan **15 Desember 2026 (WIB)** pada `07c29e2` dan perubahan di working tree. Kelima jalur memakai helper baru `simpanAtomik(ubah)` di `js/data.js`. Helper membaca data terbaru dari storage (bukan cache tab), menjalankan perubahan, menyimpan perubahan dan audit dalam satu `setItem`, dan mengembalikan cache bila write ditolak. Validasi yang menolak (`{ ok: false }`) tidak menulis apa pun. Fungsi lama `simpanData()` tidak diubah.

| ID | Perbaikan | Verifikasi | Status |
| --- | --- | --- | --- |
| B01 | `simpanCekAwal()` dan `simpanCekAkhir()` memakai `simpanAtomik`; kiriman ganda dari tab lain ditolak. Controller `js/operator/cekalat.js` menampilkan pesan gagal, mempertahankan form, dan mengaktifkan ulang tombol. | Tes B01, retry/duplikasi, dan cek akhir gagal simpan lulus. Browser: write ditolak → toast "Data belum tersimpan", tetap di halaman, tombol aktif; retry → satu laporan tersimpan lalu kembali ke Hari ini. | Lulus |
| B02 | `kirimAjuanSIO()` memakai `simpanAtomik` dan mengembalikan `ok: false` dengan pesan bila write gagal. | Tes B02 lulus. Browser: form unggah tetap tampil dengan nomor yang sudah diketik; tidak ada ajuan menunggu di cache. | Lulus |
| B03 | Ajuan SIO ditulis di atas data terbaru, sehingga audit dari tab lain tetap ada. | Tes B03 lulus. | Lulus |
| B04 | `ubahSelJadwal()` dan `buatRotasiBulan()` memakai `simpanAtomik`; controller buat ulang rotasi menampilkan pesan gagal. | Tes B04 dan buat ulang rotasi gagal/retry lulus. Browser: dialog ubah sel tetap terbuka dan sel tidak berubah saat write ditolak. | Lulus |
| B05 | `simpanKebijakan()` memakai `simpanAtomik`. | Tes B05 dan tes kebijakan/jadwal dari cache lama lulus. Browser: isian tetap 310000, storage tetap 300000, status "1 perubahan belum disimpan"; retry tersimpan. | Lulus |

Suite lengkap (`node --test` ketiga file, Node.js v22): **63 tes — 63 lulus, 0 gagal, 0 TODO.** Penanda TODO pada kelima tes B01–B05 dihapus. Alur normal jadwal, SIO, dan Kebijakan diuji ulang di browser (Chromium headless, 360 dan 1280 px) tanpa error console. Perangkat fisik dan engine browser kedua belum diuji.

### Progres micro-edit

| Micro-edit | Status |
| --- | --- |
| 1 — Checklist verifikasi akhir | Approved |
| 2 — Layout responsif komponen bersama | Awaiting Review |
| 3 — Alur Operator di HP | Approved |
| 4 — Keyboard dan aksesibilitas form bersama | Approved |
| 5 — Integrasi tutorial | Approved |
| 6 — Regresi fungsional | Lulus — 5 blocker ditutup oleh 6a/6b |
| 6a — Penyimpanan Operator | Awaiting Review — B01–B03 lulus |
| 6b — Penyimpanan kantor lama | Awaiting Review — B04–B05 lulus |
| 7 — README sesuai template | Approved untuk konten teknis — identitas tim belum dikonfirmasi |
| 8 — Persiapan Vercel statis | Awaiting Review — konfigurasi diperiksa lokal |
| 9 — Deployment preview | Pending |
| 10 — Deployment produksi | Pending |
| 11 — Tautan dan checklist final | Pending |

Temuan harus menyebut langkah reproduksi, hasil yang diharapkan, hasil aktual, file terkait, dan verifikasi setelah perbaikan. Pisahkan temuan yang tidak saling berkaitan menjadi micro-edit tersendiri untuk disetujui. Jika tidak ditemukan cacat, catat hasil pemeriksaan tanpa perubahan kosmetik tambahan.

Bagian 11 siap ditutup setelah pemeriksaan yang disepakati lulus, temuan terselesaikan atau hambatannya dijelaskan, README sesuai kondisi sebenarnya, dan deployment yang disetujui telah diverifikasi. Catat hasil ponsel fisik secara terpisah dari emulasi dan jangan menyebut hasil yang belum diuji sebagai lulus.
