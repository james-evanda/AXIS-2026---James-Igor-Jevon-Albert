// tutorial setelah login, beda isi untuk operator, admin, dan manajemen
// muncul sekali per peran di halaman awal; bisa dibuka lagi dari menu akun ("Lihat tutorial")
// file ini harus dimuat sebelum script halaman, supaya tombolnya ikut muncul di menu akun

var KUNCI_TUTORIAL = 'albera:tutorial';

var HALAMAN_AWAL = { operator: 'hariini.html', admin: 'perlu-diproses.html', manajemen: 'persetujuan.html', partner: 'persetujuan.html' };

// tiap langkah: sasaran (selector, boleh kosong = kartu di tengah), judul, isi
// langkah yang sasarannya tidak ada / tersembunyi dilewati otomatis
function langkahTutorial(peran) {
  var d = ambilData(), s = ambilSesi();
  var nama = peran === 'operator' ? cariOperator(s.id).nama : peran === 'partner' ? cariPartner(s.id).nama : d.akun[peran].nama;
  var depan = nama.split(' ')[0];
  if (peran === 'operator') return [
    { judul: 'Selamat datang, ' + depan, isi: 'Kenalan dulu sama ' + NAMA_APP + ' sebentar, kurang dari satu menit. Kamu bisa lewati kapan saja.' },
    { sasaran: '#tugashari', judul: 'Tugas hari ini', isi: 'Unit, pos kumpul, dan jam masukmu hari ini. Absen sebelum ' + d.kebijakan.jamMasuk + ' supaya tidak tercatat terlambat.' },
    { sasaran: '#langkahhari', judul: 'Urutan kerja', isi: 'Absen di pos kumpul, cek alat sebelum dipakai, lalu cek akhir setelah selesai. Kerusakan yang kamu temukan otomatis jadi laporan ke Admin.' },
    { sasaran: '#aksihari', judul: 'Tombol langkah berikutnya', isi: 'Tombol ini selalu menunjukkan apa yang harus kamu kerjakan sekarang.' },
    { sasaran: '.menubawah a[href="jadwal.html"]', judul: 'Jadwal', isi: 'Hari kerja, hari libur, dan unit yang kamu pegang sampai bulan depan.' },
    { sasaran: '.menubawah a[href="izin.html"]', judul: 'Izin', isi: 'Izin pribadi diajukan paling lambat H-1. Izin sakit wajib surat dokter dan tidak memotong jatah ' + d.kebijakan.jatahIzin + ' hari.' },
    { sasaran: '.menubawah a[href="gaji.html"]', judul: 'Gaji', isi: 'Rincian upah, lembur Sabtu dan Minggu, dan potongan terlambat tiap bulan.' },
    { sasaran: '.menubawah a[href="sio.html"]', judul: 'SIO', isi: 'Kalau SIO hampir habis, unggah yang baru di sini. Tanpa SIO yang berlaku, kamu tidak bisa dijadwalkan.' },
    { sasaran: '.lonceng', judul: 'Notifikasi', isi: 'Kabar izin disetujui, SIO diverifikasi, dan pengingat lain muncul di sini.' },
    { sasaran: '.bulatakun', judul: 'Menu akun', isi: 'Tutorial ini bisa dibuka lagi dari sini kalau kamu lupa.' }
  ];
  if (peran === 'admin') return [
    { judul: 'Selamat datang, ' + depan, isi: 'Halaman Perlu diproses mengumpulkan semua yang menunggu tindakanmu, jadi kamu tidak perlu buka menu satu per satu.' },
    { sasaran: '#daftarantrianadmin > li', judul: 'Antrian', isi: 'Izin, kerusakan, SIO baru, gaji, dan jadwal, urut dari yang paling mendesak. Yang paling atas dikerjakan duluan, langsung dari kartunya.' },
    { sasaran: '#kosongantrian', judul: 'Antrian kosong', isi: 'Kalau semua sudah ditangani, pesan ini yang muncul. Item baru masuk otomatis.' },
    { sasaran: '#panelantrian', judul: 'Lapangan pagi ini', isi: 'Siapa yang sudah absen, terlambat, dan belum datang hari ini.' },
    { sasaran: '.barismenu a[href="jadwal.html"]', judul: 'Jadwal', isi: 'Buat rotasi 5 hari kerja dan 2 hari libur sebulan sekali klik, lalu ubah per sel kalau perlu.' },
    { sasaran: '.barismenu a[href="gaji.html"]', judul: 'Gaji', isi: 'Gaji dihitung dari absensi. Periksa, lalu ajukan ke Manajemen untuk disetujui.' },
    { sasaran: '.barismenu a[href="sio.html"]', judul: 'SIO operator', isi: 'Verifikasi SIO baru dari operator. Operator dengan SIO habis tidak masuk jadwal.' },
    { sasaran: '.barismenu a[href="kontrak.html"]', judul: 'Kontrak', isi: 'Kirim orang dan alat di lokasi ke partner tiap hari, dan urus kontrak kerja samanya.' },
    { sasaran: '.barismenu a[href="audit.html"]', judul: 'Jejak audit', isi: 'Semua aktivitas tercatat di sini dan tidak bisa diubah.' },
    { sasaran: '.tombolakun', judul: 'Menu akun', isi: 'Tutorial ini bisa dibuka lagi dari sini.' }
  ];
  if (peran === 'partner') return [
    { judul: 'Selamat datang, ' + depan, isi: 'Di sini kamu memastikan orang dan alat di lokasimu sesuai dengan kontrak, setiap hari.' },
    { sasaran: '#kartubanding', judul: 'Kontrak dan lokasi', isi: 'Kiri jumlah yang ada, kanan jumlah yang diminta kontrak. Angkanya ikut berubah waktu kamu menandai.' },
    { sasaran: '#daftarcek li', judul: 'Cek satu per satu', isi: 'Lihat orang atau alatnya di lokasi, lalu tandai Ada atau Tidak ada.' },
    { sasaran: '#bawahlaporan > div', judul: 'Setujui atau tolak', isi: 'Kalau ada yang tidak sesuai, tolak dengan alasan. Admin akan memperbaiki dan mengirim ulang.' },
    { sasaran: '#kosonglaporan', judul: 'Tidak ada yang menunggu', isi: 'Laporan baru muncul di sini setelah Admin mengirimnya.' },
    { sasaran: '.barismenu a[href="kontrak.html"]', judul: 'Kontrak', isi: 'Masa kerja sama, sisa hari, dan berapa persen kontrak yang sudah terpenuhi.' },
    { sasaran: '.barismenu a[href="riwayat.html"]', judul: 'Riwayat', isi: 'Semua laporan harian beserta keputusanmu.' },
    { sasaran: '.bulatakun', judul: 'Menu akun', isi: 'Tutorial ini bisa dibuka lagi dari sini.' }
  ];
  return [
    { judul: 'Selamat datang, ' + depan, isi: 'Keputusan yang perlu persetujuanmu dikumpulkan di halaman ini.' },
    { sasaran: '#daftarpersetujuangaji > *', judul: 'Persetujuan gaji', isi: 'Periksa rincian gaji yang diajukan Admin, lalu setujui atau tolak dengan catatan.' },
    { sasaran: '#daftarpersetujuankerusakan > li', judul: 'Kerusakan alat', isi: 'Perintahkan perbaikan, lalu verifikasi hasilnya sebelum unit dipakai lagi.' },
    { sasaran: '#daftarpersetujuankontrak > li', judul: 'Kontrak partner', isi: 'Tinjau kontrak baru atau perubahannya sebelum berlaku.' },
    { sasaran: '#kosongpersetujuan', judul: 'Tidak ada yang menunggu', isi: 'Kalau semua sudah diputuskan, pesan ini yang muncul.' },
    { sasaran: '.barismenu a[href="ringkasan.html"]', judul: 'Ringkasan', isi: 'Kehadiran, kondisi armada, dan perkiraan biaya gaji dalam satu halaman.' },
    { sasaran: '.barismenu a[href="kebijakan.html"]', judul: 'Kebijakan', isi: 'Atur jatah izin, jam masuk, upah harian, lembur, dan potongan terlambat.' },
    { sasaran: '.barismenu a[href="audit.html"]', judul: 'Jejak audit', isi: 'Semua keputusan Admin dan operator tercatat di sini.' },
    { sasaran: '.tombolakun', judul: 'Menu akun', isi: 'Tutorial ini bisa dibuka lagi dari sini.' }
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
  var awal = HALAMAN_AWAL[s.peran];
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
