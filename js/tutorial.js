// tutorial setelah login untuk Operator, Admin, Manajemen, dan Partner
// muncul sekali per peran di halaman awal; bisa dibuka lagi dari menu akun ("Lihat tutorial")
// file ini harus dimuat sebelum script halaman, supaya tombolnya ikut muncul di menu akun

var KUNCI_TUTORIAL = 'albera:tutorial';

// tiap langkah: sasaran (selector, boleh kosong = kartu di tengah), judul, isi
// langkah yang sasarannya tidak ada / tersembunyi dilewati otomatis
function langkahTutorial(peran) {
  var d = ambilData(), s = ambilSesi();
  var nama = peran === 'operator' ? cariOperator(s.id).nama : peran === 'partner' ? cariPartner(s.id).nama : d.akun[peran].nama;
  var depan = nama.split(' ')[0];
  if (peran === 'operator') return [
    { judul: 'Selamat datang, ' + depan, isi: 'Kenalan dulu sama ' + NAMA_APP + ' sebentar, kurang dari satu menit. Kamu bisa lewati kapan saja.' },
    { sasaran: '#tugashari', judul: 'Tugas hari ini', isi: 'Unit, pos kumpul, dan jam masukmu hari ini. Absen sebelum ' + d.kebijakan.jamMasuk + ' supaya tidak tercatat terlambat.' },
    { sasaran: '#langkahhari', judul: 'Absen dan cek alat', isi: 'Pilih Cek lokasi saya dan absen di dalam radius pos. Pada pos contoh, Pakai lokasi simulasi bisa digunakan untuk demo dan dicatat sebagai simulasi. Lakukan cek awal dan akhir alat serta lampirkan foto temuan.' },
    { sasaran: '#aksihari', judul: 'Tombol langkah berikutnya', isi: 'Tombol ini selalu menunjukkan apa yang harus kamu kerjakan sekarang.' },
    { sasaran: '.menubawah a[href="jadwal.html"]', judul: 'Jadwal', isi: 'Lihat hari kerja, hari libur, dan unit yang kamu pegang sampai bulan depan. Penugasan proyek dapat menentukan pos absenmu, jadi cek pos yang ditampilkan sebelum berangkat.' },
    { sasaran: '.menubawah a[href="izin.html"]', judul: 'Izin', isi: 'Izin pribadi diajukan paling lambat H-1. Izin sakit wajib surat dokter dan tidak memotong jatah ' + d.kebijakan.jatahIzin + ' hari.' },
    { sasaran: '.menubawah a[href="gaji.html"]', judul: 'Gaji', isi: 'Periksa tarif harian sesuai posisi dan tanggal berlakunya, serta rincian upah, lembur, dan potongan terlambat. Lihat juga status persetujuan dan pembayaran bulan yang dipilih.' },
    { sasaran: '.menubawah a[href="sio.html"]', judul: 'Sertifikasi', isi: 'Lihat status SIO dan unggah pembaruan atau dokumen kepatuhan yang dibutuhkan. Jadwal kerja mengikuti sertifikasi yang berlaku pada tanggal kerja.' },
    { sasaran: '.lonceng', judul: 'Notifikasi', isi: 'Kabar izin disetujui, SIO diverifikasi, dan pengingat lain muncul di sini.' },
    { sasaran: '.bulatakun', judul: 'Menu akun', isi: 'Tutorial ini bisa dibuka lagi dari sini kalau kamu lupa.' }
  ];
  if (peran === 'admin') return [
    { judul: 'Selamat datang, ' + depan, isi: 'Halaman Perlu diproses mengumpulkan semua yang menunggu tindakanmu, jadi kamu tidak perlu buka menu satu per satu.' },
    { sasaran: '#daftarantrianadmin > li', judul: 'Antrian', isi: 'Izin, kerusakan, SIO baru, gaji, jadwal, dan laporan harian kontrak diurutkan menurut prioritas. Buka tindakan dari kartunya.' },
    { sasaran: '#kosongantrian', judul: 'Antrian kosong', isi: 'Kalau semua sudah ditangani, pesan ini yang muncul. Item baru masuk otomatis.' },
    { sasaran: '#panelantrian', judul: 'Lapangan pagi ini', isi: 'Siapa yang sudah absen, terlambat, dan belum datang hari ini.' },
    { sasaran: '.barismenu a[href="absensi.html"]', judul: 'Absensi', isi: 'Buka rincian operator untuk memeriksa pos, jarak, dan bukti lokasi. Catat resolusi internal jika Partner menandai selisih. Keputusan Partner tersimpan terpisah dari catatan absen dan gaji.' },
    { sasaran: '.barismenu a[href="jadwal.html"]', judul: 'Jadwal', isi: 'Buat rotasi bulanan dan sesuaikan per sel. Periksa kelayakan sertifikasi pada tanggal kerja sebelum menempatkan operator pada unit.' },
    { sasaran: '.barismenu a[href="armada.html"]', judul: 'Armada dan perbaikan', isi: 'Teruskan laporan kerusakan ke Manajemen. Saat mengirim hasil perbaikan, sertakan foto sesudah, bukti komponen pengganti bila diperlukan, dan invoice atau alasan pengecualian.' },
    { sasaran: '.barismenu a[href="gaji.html"]', judul: 'Gaji', isi: 'Periksa absensi, jadwal, dan tarif posisi sebelum mengajukan rekap. Perbaiki sesuai catatan jika ditolak dan catat pembayaran setelah disetujui.' },
    { sasaran: '.barismenu a[href="sio.html"]', judul: 'Sertifikasi', isi: 'Tinjau pengajuan SIO dan dokumen kepatuhan. Periksa masa berlaku karena sertifikasi menentukan kelayakan penjadwalan.' },
    { sasaran: '.barismenu a[href="kontrak.html"]', judul: 'Kontrak', isi: 'Ajukan kontrak atau perubahan ke Manajemen. Kirim laporan orang dan alat di proyek untuk diperiksa Partner, lalu perbaiki dan kirim ulang jika ditolak.' },
    { sasaran: '.barismenu a[href="audit.html"]', judul: 'Jejak audit', isi: 'Semua aktivitas tercatat di sini dan tidak bisa diubah.' },
    { sasaran: '.tombolakun', judul: 'Menu akun', isi: 'Tutorial ini bisa dibuka lagi dari sini.' }
  ];
  if (peran === 'partner') return langkahTutorialPartner(depan);
  return [
    { judul: 'Selamat datang, ' + depan, isi: 'Keputusan yang perlu persetujuanmu dikumpulkan di halaman ini.' },
    { sasaran: '.barismenu a[href="persetujuan.html"]', judul: 'Persetujuan gaji', isi: 'Periksa rekap dan rincian tarif posisi yang diajukan Admin. Setujui atau tolak dengan catatan. Admin mencatat pembayaran setelah persetujuan.' },
    { sasaran: '.barismenu a[href="kerusakan.html"]', judul: 'Kerusakan alat', isi: 'Beri instruksi perbaikan. Periksa foto sebelum dan sesudah, bukti penggantian bila ada, serta invoice atau pengecualiannya sebelum menyetujui hasil.' },
    { sasaran: '.barismenu a[href="kontrak.html"]', judul: 'Kontrak Partner', isi: 'Tinjau kontrak baru, perubahan, dan permintaan perpanjangan. Buka detail kontrak untuk melihat ringkasan proyek dan menugaskan operator, unit, serta pos absen.' },
    { sasaran: '.barismenu a[href="absensi.html"]', judul: 'Selisih absensi', isi: 'Buka tugas selisih absensi dari Persetujuan untuk memeriksa bukti dan keputusan Partner. Catat resolusi internal setelah peninjauan. Catatan awal tetap tersimpan.' },
    { sasaran: '#kosongpersetujuan', judul: 'Tidak ada yang menunggu', isi: 'Kalau semua sudah diputuskan, pesan ini yang muncul.' },
    { sasaran: '.barismenu a[href="ringkasan.html"]', judul: 'Ringkasan', isi: 'Kehadiran, kondisi armada, dan perkiraan biaya gaji dalam satu halaman.' },
    { sasaran: '.barismenu a[href="kebijakan.html"]', judul: 'Kebijakan', isi: 'Atur radius pos absensi, persyaratan sertifikasi, aturan izin dan gaji, tarif posisi beserta tanggal berlaku, dan pengingat akhir kontrak.' },
    { sasaran: '.barismenu a[href="audit.html"]', judul: 'Jejak audit', isi: 'Semua keputusan Admin dan operator tercatat di sini.' },
    { sasaran: '.tombolakun', judul: 'Menu akun', isi: 'Tutorial ini bisa dibuka lagi dari sini.' }
  ];
}

function langkahTutorialPartner(depan) {
  return [
    { judul: 'Selamat datang, ' + depan, isi: 'Pantau proyek perusahaanmu, tinjau absensi, dan periksa laporan orang serta alat dari Admin.' },
    { sasaran: '.barismenu a[href="ringkasan.html"]', judul: 'Ringkasan', isi: 'Lihat kontrak aktif, penugasan operator dan unit hari ini, kehadiran dalam laporan, dan pemeliharaan terkait proyek.' },
    { sasaran: '.barismenu a[href="absensi.html"]', judul: 'Verifikasi absensi', isi: 'Saring menurut tanggal, proyek, karyawan, atau status. Periksa jam dan bukti lokasi, termasuk penanda Lokasi simulasi pada data demo. Setujui, tolak dengan alasan, atau tandai untuk ditinjau.' },
    { sasaran: '.barismenu a[href="alat.html"]', judul: 'Alat proyek', isi: 'Lihat kesiapan unit, status cek awal atau akhir, dan progres pemeliharaan. Foto perbaikan dapat dilihat setelah buktinya disetujui.' },
    { sasaran: '#judullaporan', judul: 'Persetujuan laporan harian', isi: 'Periksa orang dan unit yang dilaporkan Admin. Tandai Ada atau Tidak ada. Setujui setelah semua ditandai Ada, atau tolak dengan alasan agar Admin dapat memperbaikinya.' },
    { sasaran: '#kartubanding', judul: 'Bandingkan dengan kontrak', isi: 'Jumlah tercatat dibandingkan dengan kebutuhan kontrak. Selisih ikut tersimpan saat laporan diputuskan.' },
    { sasaran: '.barismenu a[href="kontrak.html"]', judul: 'Kontrak dan perpanjangan', isi: 'Lihat masa berlaku, lingkup layanan, dan ringkasan operasional setiap proyek. Ajukan tanggal baru dan alasan sebelum masa berakhir. Tanggal berubah setelah Manajemen menyetujui.' },
    { sasaran: '.barismenu a[href="riwayat.html"]', judul: 'Riwayat', isi: 'Saring laporan harian menurut kontrak dan status untuk melihat keputusan sebelumnya.' },
    { sasaran: '.lonceng', judul: 'Notifikasi', isi: 'Lihat laporan yang menunggu, absensi yang perlu ditinjau, dan kontrak yang mendekati akhir masa berlaku.' },
    { sasaran: '.bulatakun', judul: 'Menu akun', isi: 'Buka Lihat tutorial kapan saja untuk mengulang panduan.' }
  ];
}

// ---------- catatan sudah pernah lihat ----------
function sudahLihatTutorial(peran) {
  try { return !!JSON.parse(localStorage.getItem(KUNCI_TUTORIAL) || '{}')[peran]; } catch (e) { return true; }
}
function tandaiTutorial(peran) {
  try {
    var c = JSON.parse(localStorage.getItem(KUNCI_TUTORIAL) || '{}');
    c[peran] = true;
    localStorage.setItem(KUNCI_TUTORIAL, JSON.stringify(c));
  } catch (e) { /* storage penuh/diblok: tutorial muncul lagi, tidak apa-apa */ }
}

// ---------- mesin tutorial ----------
var tur = null;

function kelihatan(x) {
  if (!x || x.hidden || x.closest('[hidden]')) return false;
  var r = x.getBoundingClientRect();
  return r.width > 0 && r.height > 0;
}

function mulaiTutorial(paksa) {
  var s = ambilSesi();
  if (!s || tur) return;
  var fokusAwal = document.activeElement;
  var drop = fokusAwal && fokusAwal.closest('.bungkusdrop');
  // Item Lihat tutorial akan tersembunyi; kembalikan fokus ke tombol akunnya.
  if (drop) fokusAwal = drop.querySelector('button[aria-controls]') || fokusAwal;
  if (typeof tutupSemuaDrop === 'function') tutupSemuaDrop();
  var awal = berandaPeran(s.peran);
  if (!awal) return;
  // di vercel alamatnya bisa tanpa .html, jadi bandingkan tanpa akhiran
  var diAwal = location.pathname.split('/').pop().replace(/\.html$/, '') === awal.replace(/\.html$/, '');
  if (!paksa && (!diAwal || sudahLihatTutorial(s.peran))) return;
  // tutorial jalan di halaman awal; dari halaman lain pindah dulu
  if (!diAwal) { location.href = awal + '?tutorial=1'; return; }
  var langkah = langkahTutorial(s.peran).filter(function (l) {
    return !l.sasaran || kelihatan(document.querySelector(l.sasaran));
  });
  tur = { peran: s.peran, langkah: langkah, ke: 0, fokusAwal: fokusAwal };
  buatKotakTutorial();
  tampilLangkah();
}

function buatKotakTutorial() {
  var akar = document.createElement('div');
  akar.id = 'tutorial';
  akar.className = 'tutorial';
  akar.innerHTML =
    '<div class="sorottutorial" aria-hidden="true"></div>' +
    '<div class="kartututorial" role="dialog" aria-modal="true" aria-labelledby="judultutorial" aria-describedby="isitutorial">' +
    '<p class="nomortutorial" id="nomortutorial"></p>' +
    '<h2 id="judultutorial" tabindex="-1"></h2>' +
    '<p id="isitutorial"></p>' +
    '<div class="titiktutorial" id="titiktutorial" aria-hidden="true"></div>' +
    '<div class="aksitutorial">' +
    '<button type="button" class="tombol teks" id="lewatitutorial">Lewati</button>' +
    '<span class="spasi"></span>' +
    '<button type="button" class="tombol kedua" id="kembalitutorial">Kembali</button>' +
    '<button type="button" class="tombol utama" id="lanjuttutorial">Lanjut</button>' +
    '</div></div>';
  document.body.appendChild(akar);
  // bagian lain halaman tidak bisa diklik / difokus selama tutorial
  Array.prototype.forEach.call(document.body.children, function (c) { if (c !== akar) c.inert = true; });
  el('lewatitutorial').addEventListener('click', function () { selesaiTutorial(); });
  el('kembalitutorial').addEventListener('click', function () { geserTutorial(-1); });
  el('lanjuttutorial').addEventListener('click', function () { geserTutorial(1); });
  document.addEventListener('keydown', tombolTutorial_);
  window.addEventListener('resize', aturPosisi);
  window.addEventListener('scroll', aturPosisi, true);
}

function tombolTutorial_(e) {
  if (!tur) return;
  if (e.key === 'Escape') { e.preventDefault(); selesaiTutorial(); }
  else if (e.key === 'ArrowRight') geserTutorial(1);
  else if (e.key === 'ArrowLeft') geserTutorial(-1);
  else if (e.key === 'Tab') {
    // fokus muter di dalam kartu
    var b = Array.prototype.slice.call(document.querySelectorAll('.kartututorial button:not([hidden])'));
    var i = b.indexOf(document.activeElement);
    if (e.shiftKey && i <= 0) { e.preventDefault(); b[b.length - 1].focus(); }
    else if (!e.shiftKey && i === b.length - 1) { e.preventDefault(); b[0].focus(); }
  }
}

function geserTutorial(arah) {
  var ke = tur.ke + arah;
  if (ke < 0) return;
  if (ke >= tur.langkah.length) { selesaiTutorial(); return; }
  tur.ke = ke;
  tampilLangkah();
}

function tampilLangkah() {
  var l = tur.langkah[tur.ke], jumlah = tur.langkah.length, terakhir = tur.ke === jumlah - 1;
  el('nomortutorial').textContent = 'Langkah ' + (tur.ke + 1) + ' dari ' + jumlah;
  el('judultutorial').textContent = l.judul;
  el('isitutorial').textContent = l.isi;
  el('titiktutorial').innerHTML = tur.langkah.map(function (x, i) { return '<i' + (i === tur.ke ? ' class="aktif"' : '') + '></i>'; }).join('');
  el('kembalitutorial').hidden = tur.ke === 0;
  el('lewatitutorial').hidden = terakhir;
  el('lanjuttutorial').textContent = terakhir ? 'Selesai' : tur.ke === 0 ? 'Mulai' : 'Lanjut';
  tur.sasaran = l.sasaran ? document.querySelector(l.sasaran) : null;
  if (tur.sasaran) {
    var pelan = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    tur.sasaran.scrollIntoView({ block: 'center', inline: 'center', behavior: pelan ? 'smooth' : 'auto' });
  }
  aturPosisi();
  // posisi dicek lagi setelah scroll halus selesai
  setTimeout(aturPosisi, 350);
  el('lanjuttutorial').focus();
}

function aturPosisi() {
  if (!tur) return;
  var akar = el('tutorial'), sorot = akar.querySelector('.sorottutorial'), kartu = akar.querySelector('.kartututorial');
  var lebar = window.innerWidth, tinggi = window.innerHeight, jarak = 12;
  var r = tur.sasaran && kelihatan(tur.sasaran) ? tur.sasaran.getBoundingClientRect() : null;
  // sasaran keluar layar (misal menu yang digeser): tampil di tengah saja
  if (r && (r.right < 0 || r.left > lebar || r.bottom < 0 || r.top > tinggi)) r = null;
  akar.classList.toggle('tengah', !r);
  sorot.hidden = !r;
  kartu.style.left = kartu.style.top = '';
  if (!r) return;
  var pad = 6, t = Math.max(r.top - pad, 4), b = Math.min(r.bottom + pad, tinggi - 4);
  sorot.style.left = Math.max(r.left - pad, 4) + 'px';
  sorot.style.top = t + 'px';
  sorot.style.width = (Math.min(r.right + pad, lebar - 4) - Math.max(r.left - pad, 4)) + 'px';
  sorot.style.height = Math.max(b - t, 0) + 'px';
  if (lebar <= 640) {
    // hp: kartu menempel di bawah, atau di atas kalau sasarannya di bawah
    akar.classList.toggle('kartuatas', r.top + r.height / 2 > tinggi / 2);
    return;
  }
  var kw = kartu.offsetWidth, kh = kartu.offsetHeight;
  var atas = r.bottom + jarak + kh <= tinggi ? r.bottom + jarak : r.top - jarak - kh;
  if (atas < jarak) atas = Math.min(Math.max(jarak, tinggi - kh - jarak), r.bottom + jarak);
  kartu.style.top = atas + 'px';
  kartu.style.left = Math.min(Math.max(jarak, r.left + r.width / 2 - kw / 2), lebar - kw - jarak) + 'px';
}

function selesaiTutorial() {
  if (!tur) return;
  tandaiTutorial(tur.peran);
  var fokus = tur.fokusAwal;
  tur = null;
  document.removeEventListener('keydown', tombolTutorial_);
  window.removeEventListener('resize', aturPosisi);
  window.removeEventListener('scroll', aturPosisi, true);
  el('tutorial').remove();
  Array.prototype.forEach.call(document.body.children, function (c) { c.inert = false; });
  if (fokus !== document.body && bisaDifokuskan(fokus)) fokus.focus();
  else { var h = document.querySelector('main h1'); if (h) { h.setAttribute('tabindex', '-1'); h.focus(); } }
}

// ---------- pasang ----------
(function () {
  // css tutorial dimuat dari sini, jadi tiap halaman cukup tambah satu baris <script>
  var tautan = document.createElement('link');
  tautan.rel = 'stylesheet';
  tautan.href = document.currentScript.src.replace(/js\/tutorial\.js.*$/, 'css/tutorial.css');
  document.head.appendChild(tautan);

  window.addEventListener('load', function () {
    var diminta = /[?&]tutorial=1/.test(location.search);
    if (diminta) history.replaceState(null, '', location.pathname);
    // tunggu sebentar supaya isi halaman (antrian, kartu) sudah digambar
    setTimeout(function () { mulaiTutorial(diminta); }, 300);
  });
})();
