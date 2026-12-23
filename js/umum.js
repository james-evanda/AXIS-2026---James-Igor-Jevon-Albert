// fungsi-fungsi yang dipakai semua halaman

var NAMA_APP = 'ALBERA'; // ganti nama aplikasi di sini aja

// ---------- tanggal ----------
function duaDigit(n) { return String(n).padStart(2, '0'); }
function keISO(d) { return d.getFullYear() + '-' + duaDigit(d.getMonth() + 1) + '-' + duaDigit(d.getDate()); }
function dariISO(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
function hariIni() { return keISO(new Date()); }
function tambahHari(iso, n) { var d = dariISO(iso); d.setDate(d.getDate() + n); return keISO(d); }
function selisihHari(a, b) { return Math.round((dariISO(b) - dariISO(a)) / 86400000); }
function bulanDari(iso) { return iso.slice(0, 7); }
function tambahBulan(bln, n) { var p = bln.split('-'); var d = new Date(+p[0], +p[1] - 1 + n, 1); return d.getFullYear() + '-' + duaDigit(d.getMonth() + 1); }
function jumlahHari(bln) { var p = bln.split('-'); return new Date(+p[0], +p[1], 0).getDate(); }
function semuaTanggal(bln) { var a = []; for (var i = 1; i <= jumlahHari(bln); i++) a.push(bln + '-' + duaDigit(i)); return a; }
function hariKe(iso) { return dariISO(iso).getDay(); }
function rentang(a, b) { var hasil = [], x = a; while (x <= b) { hasil.push(x); x = tambahHari(x, 1); } return hasil; }

var NAMA_BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
var BULAN_PENDEK = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
var NAMA_HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
var HARI_PENDEK = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

function tglPendek(iso) { if (!iso) return '-'; var d = dariISO(iso); return d.getDate() + ' ' + BULAN_PENDEK[d.getMonth()]; }
function tglLengkap(iso) { if (!iso) return '-'; var d = dariISO(iso); return d.getDate() + ' ' + BULAN_PENDEK[d.getMonth()] + ' ' + d.getFullYear(); }
function tglPanjang(iso) { var d = dariISO(iso); return NAMA_HARI[d.getDay()] + ', ' + d.getDate() + ' ' + NAMA_BULAN[d.getMonth()] + ' ' + d.getFullYear(); }
function namaBulan(bln) { var p = bln.split('-'); return NAMA_BULAN[+p[1] - 1] + ' ' + p[0]; }
function jamSekarang() { var d = new Date(); return duaDigit(d.getHours()) + ':' + duaDigit(d.getMinutes()); }
function waktu(ms) { var d = new Date(ms); return d.getDate() + ' ' + BULAN_PENDEK[d.getMonth()] + ' ' + d.getFullYear() + ', ' + duaDigit(d.getHours()) + ':' + duaDigit(d.getMinutes()); }
function rentangTgl(a, b) { return a === b ? tglPendek(a) : tglPendek(a) + ' s.d. ' + tglPendek(b); }

// ---------- angka ----------
function rupiah(n) { var x = Math.round(n || 0); return (x < 0 ? '-Rp' : 'Rp') + Math.abs(x).toLocaleString('id-ID'); }
function angka(n) { return Math.round(n || 0).toLocaleString('id-ID'); }

// biar teks dari input user ga jadi html
function aman(t) {
  if (t === null || t === undefined) return '';
  return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function inisial(nama) { return nama.split(' ').slice(0, 2).map(function (s) { return s[0]; }).join('').toUpperCase(); }
function el(id) { return document.getElementById(id); }

// ---------- ikon (garis, ambil dari lucide) ----------
var IKON = {
  rumah: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
  kalender: '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
  berkas: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>',
  dompet: '<path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4z"/>',
  sertif: '<circle cx="12" cy="8" r="6"/><path d="M15.48 12.89 17 22l-5-3-5 3 1.52-9.11"/>',
  lonceng: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  awas: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
  kamera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
  centang: '<polyline points="20 6 9 17 4 12"/>',
  kiri: '<polyline points="15 18 9 12 15 6"/>',
  kanan: '<polyline points="9 18 15 12 9 6"/>',
  jam: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  silang: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
  info: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>',
  cari: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
  keluar: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
  bantuan: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
  unggah: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
  ulang: '<polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>'
};
function ikon(nama, ukuran) {
  var s = ukuran || 20;
  return '<svg class="ikon" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (IKON[nama] || '') + '</svg>';
}

// ---------- pill status ----------
var WARNA_PILL = {
  hadir: ['hijau', 'Hadir'], terlambat: ['kuning', 'Terlambat'], izin: ['biru', 'Izin'], sakit: ['ungu', 'Sakit'], alpa: ['merah', 'Alpa'],
  libur: ['abu', 'Libur'], belum: ['biru', 'Belum absen'], terjadwal: ['biru', 'Terjadwal'], nonaktif: ['abu', 'Tidak dijadwalkan'],
  menunggu: ['kuning', 'Menunggu'], disetujui: ['hijau', 'Disetujui'], ditolak: ['merah', 'Ditolak'],
  berlaku: ['hijau', 'Berlaku'], segera: ['kuning', 'Segera habis'], habis: ['merah', 'Kedaluwarsa'], ditinjau: ['biru', 'Sedang ditinjau'],
  siap: ['hijau', 'Siap pakai'], rusak: ['merah', 'Rusak'], diperbaiki: ['kuning', 'Dalam perbaikan'], mati: ['abu', 'Nonaktif'],
  dilaporkan: ['merah', 'Dilaporkan'], diteruskan: ['kuning', 'Diteruskan Admin'], perbaikan: ['biru', 'Perbaikan'], verifikasi: ['ungu', 'Menunggu verifikasi'], selesai: ['hijau', 'Selesai'],
  dihitung: ['abu', 'Belum diajukan'], diajukan: ['kuning', 'Menunggu Manajemen'], dibayar: ['hijau', 'Sudah dibayar'], berjalan: ['biru', 'Berjalan']
};
function pill(kunci, teks) {
  var w = WARNA_PILL[kunci] || ['abu', kunci];
  return '<span class="pill ' + w[0] + '">' + aman(teks || w[1]) + '</span>';
}
function labelAlat(kode, teks) {
  return /^EXC(?:-|$)/.test(kode)
    ? '<span class="indikator-exc">' + aman(teks) + '</span>'
    : aman(teks);
}
function labelStatus(kunci) { return (WARNA_PILL[kunci] || [0, kunci])[1]; }

function labelPosisiKerja(profil) {
  return profil.posisi ? profil.posisi.nama + (profil.divisi ? ' · ' + profil.divisi.nama : '') : 'Posisi belum ditetapkan';
}

function opsiPosisiKerja(daftar, semua) {
  return '<option value="">' + aman(semua) + '</option>' + daftar.filter(Boolean).map(function (item) {
    return '<option value="' + aman(item.id) + '">' + aman(item.nama) + '</option>';
  }).join('');
}

function cocokPosisiKerja(profil, divisiId, posisiId) {
  return (!divisiId || (profil.divisi && profil.divisi.id === divisiId)) &&
    (!posisiId || (profil.posisi && profil.posisi.id === posisiId));
}

// ---------- toast ----------
function kabari(pesan, jenis) {
  var wadah = el('wadahtoast');
  if (!wadah) { wadah = document.createElement('div'); wadah.id = 'wadahtoast'; wadah.className = 'wadahtoast'; wadah.setAttribute('aria-live', 'polite'); document.body.appendChild(wadah); }
  var t = document.createElement('div');
  t.className = 'toast ' + (jenis || 'sukses');
  t.setAttribute('role', jenis === 'gagal' ? 'alert' : 'status');
  t.innerHTML = ikon(jenis === 'gagal' ? 'awas' : jenis === 'info' ? 'info' : 'centang', 18) + '<span>' + aman(pesan) + '</span>';
  wadah.appendChild(t);
  setTimeout(function () { t.classList.add('hilang'); }, 3500);
  setTimeout(function () { t.remove(); }, 3900);
}

// ---------- modal / dialog ----------
var fokusSebelum = null, fokusCadangan = null;
function bisaDifokuskan(elemen) {
  return !!elemen && document.body.contains(elemen) && !elemen.matches(':disabled') &&
    !elemen.closest('[hidden], [inert]') && elemen.getClientRects().length > 0 &&
    getComputedStyle(elemen).visibility !== 'hidden';
}
function kontrolModal(m) {
  return Array.from(m.querySelectorAll('button, input:not([type="hidden"]), select, textarea, a[href], summary, [tabindex]')).filter(function (elemen) {
    var ringkasan = elemen.tagName === 'SUMMARY' && !elemen.hasAttribute('tabindex') &&
      elemen.parentElement.querySelector('summary') === elemen;
    return (elemen.tabIndex >= 0 || ringkasan) && bisaDifokuskan(elemen);
  });
}
function bukaModal(judul, isi, tombol, besar) {
  var modalLama = el('modal'), aktif = document.activeElement;
  // Saat satu dialog membuka dialog lain, simpan pemicu di halaman.
  var gantiModal = modalLama && modalLama.contains(aktif);
  var asal = gantiModal ? fokusSebelum : aktif;
  var drop = asal && asal.closest('.bungkusdrop');
  var cadangan = gantiModal ? fokusCadangan : drop ? drop.querySelector('button[aria-controls]') : null;
  tutupModal(true);
  fokusSebelum = asal;
  fokusCadangan = cadangan;
  var m = document.createElement('div');
  m.id = 'modal';
  m.innerHTML = '<div class="latarmodal" onclick="tutupModal()"></div>' +
    '<div class="kotakmodal' + (besar ? ' besar' : '') + '" role="dialog" aria-modal="true" aria-labelledby="judulmodal">' +
    '<div class="kepalamodal"><h2 id="judulmodal">' + aman(judul) + '</h2><button type="button" class="tombolikon" onclick="tutupModal()" aria-label="Tutup">' + ikon('silang') + '</button></div>' +
    '<div class="isimodal">' + isi + '</div>' + (tombol ? '<div class="kakimodal">' + tombol + '</div>' : '') + '</div>';
  document.body.appendChild(m);
  document.body.classList.add('kunciscroll');
  var bisaFokus = kontrolModal(m);
  var pertama = bisaFokus.filter(function (elemen) { return elemen.hasAttribute('autofocus'); })[0] || bisaFokus[1] || bisaFokus[0];
  if (pertama) pertama.focus();
  m.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { e.preventDefault(); tutupModal(); }
    if (e.key === 'Tab') {
      var f = kontrolModal(m);
      if (!f.length) return;
      if (f.indexOf(document.activeElement) < 0) { e.preventDefault(); (e.shiftKey ? f[f.length - 1] : f[0]).focus(); }
      else if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });
}
function tutupModal(diam) {
  var m = el('modal');
  if (!m) return;
  m.remove();
  document.body.classList.remove('kunciscroll');
  if (!diam) {
    var tujuan = bisaDifokuskan(fokusSebelum) ? fokusSebelum : bisaDifokuskan(fokusCadangan) ? fokusCadangan : document.querySelector('main');
    if (tujuan) {
      if (tujuan.tagName === 'MAIN' && !tujuan.hasAttribute('tabindex')) tujuan.setAttribute('tabindex', '-1');
      tujuan.focus();
    }
  }
  fokusSebelum = fokusCadangan = null;
}

// konfirmasi, bisa minta alasan wajib
var aksiKonfirmasi = null;
function konfirmasi(judul, pesan, teksTombol, aksi, opsi) {
  opsi = opsi || {};
  aksiKonfirmasi = aksi;
  var catatan = '';
  if (opsi.alasan) {
    catatan = '<div class="isian"><label for="alasankonfirmasi">' + aman(opsi.alasan) + ' <span class="wajib">*</span></label>' +
      '<textarea id="alasankonfirmasi" rows="3" placeholder="' + aman(opsi.contoh || '') + '" aria-describedby="salahkonfirmasi"></textarea>' +
      '<p class="pesansalah" id="salahkonfirmasi"></p></div>';
  }
  bukaModal(judul, '<p class="teksbantu">' + pesan + '</p>' + catatan,
    '<button type="button" class="tombol kedua" onclick="tutupModal()">Batal</button>' +
    '<button type="button" class="tombol ' + (opsi.bahaya ? 'bahaya' : 'utama') + '" onclick="jalankanKonfirmasi(' + (opsi.alasan ? 'true' : 'false') + ')">' + aman(teksTombol) + '</button>');
}
function jalankanKonfirmasi(perluAlasan) {
  var alasan = '';
  if (perluAlasan) {
    var t = el('alasankonfirmasi');
    alasan = t.value.trim();
    if (alasan.length < 5) { tandaiSalah(t, 'Tulis alasannya, minimal 5 huruf.'); t.focus(); return; }
  }
  var aksi = aksiKonfirmasi;
  tutupModal();
  if (aksi) aksi(alasan);
}

function lihatGambar(src, judul) {
  bukaModal(judul, '<img src="' + src + '" alt="' + aman(judul) + '" class="gambarpenuh">', '<button type="button" class="tombol utama" onclick="tutupModal()">Tutup</button>', true);
}

// ---------- validasi form ----------
function tandaiSalah(input, pesan) {
  var idSalah = (input.getAttribute('aria-describedby') || '').split(' ').filter(function (x) { return /salah/i.test(x); })[0];
  var tempat = idSalah ? el(idSalah) : null;
  var bungkus = input.closest('.isian');
  if (pesan) {
    input.setAttribute('aria-invalid', 'true');
    if (bungkus) bungkus.classList.add('ada-salah');
    if (tempat) tempat.textContent = pesan;
  } else {
    input.removeAttribute('aria-invalid');
    if (bungkus) bungkus.classList.remove('ada-salah');
    if (tempat) tempat.textContent = '';
  }
}
// aturan: { namaField: function(nilai, form) { return 'pesan salah' atau '' } }
function cekForm(form, aturan) {
  var pertama = null;
  for (var nama in aturan) {
    var input = form.elements[nama];
    if (!input) continue;
    var satu = input.length && !input.tagName ? input[0] : input;
    var nilai = input.type === 'file' ? input.files : String(input.value || '').trim();
    var pesan = aturan[nama](nilai, form);
    tandaiSalah(satu, pesan);
    if (pesan && !pertama) pertama = satu;
  }
  if (pertama) { pertama.focus(); kabari('Ada isian yang belum benar. Cek yang ditandai merah.', 'gagal'); return false; }
  return true;
}
// hapus tanda merah pas user mulai benerin
function pantauForm(form, aturan) {
  function cek(e) {
    var nama = e.target.name;
    if (!nama || !aturan[nama] || e.target.getAttribute('aria-invalid') !== 'true') return;
    var nilai = e.target.type === 'file' ? e.target.files : e.target.value.trim();
    tandaiSalah(e.target, aturan[nama](nilai, form));
  }
  form.addEventListener('input', cek);
  form.addEventListener('change', cek);
}

// kecilin foto biar localStorage ga penuh
function fotoJpegTersimpan(src) {
  return typeof src === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(src);
}

function kecilkanFoto(file) {
  return new Promise(function (berhasil, gagal) {
    if (!file || !/^image\//.test(file.type)) { gagal(new Error('File harus foto (JPG atau PNG).')); return; }
    if (file.size > 10 * 1024 * 1024) { gagal(new Error('Ukuran foto maksimal 10 MB.')); return; }
    var baca = new FileReader();
    baca.onerror = function () { gagal(new Error('Foto tidak bisa dibaca.')); };
    baca.onload = function () {
      var img = new Image();
      img.onload = function () {
        var maks = 720, w = img.width, h = img.height;
        if (w > maks || h > maks) { var r = Math.min(maks / w, maks / h); w = Math.round(w * r); h = Math.round(h * r); }
        var c = document.createElement('canvas'); c.width = w; c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        berhasil(c.toDataURL('image/jpeg', 0.6));
      };
      img.onerror = function () { gagal(new Error('Foto tidak bisa dibaca.')); };
      img.src = baca.result;
    };
    baca.readAsDataURL(file);
  });
}
// pasang ke input file: hasilnya disimpan di input.dataFoto
function pasangFoto(idInput, idPratinjau) {
  var input = el(idInput), pv = el(idPratinjau);
  input.addEventListener('change', function () {
    input.dataFoto = null;
    pv.hidden = true;
    tandaiSalah(input, '');
    var f = input.files[0];
    if (!f) return;
    kecilkanFoto(f).then(function (data) {
      if (input.files[0] !== f) return;
      input.dataFoto = data;
      tandaiSalah(input, '');
      pv.hidden = false;
      pv.innerHTML = '<img src="' + data + '" alt="Pratinjau foto"><span>' + aman(f.name) + '<br><small>' + Math.round(data.length * 0.75 / 1024) + ' KB</small></span>';
    }).catch(function (err) { if (input.files[0] === f) tandaiSalah(input, err.message); });
  });
}

// ---------- login & kerangka halaman ----------
function ambilSesi() { try { return JSON.parse(localStorage.getItem('albera:sesi') || 'null'); } catch (e) { return null; } }
function simpanSesi(s) { if (s) localStorage.setItem('albera:sesi', JSON.stringify(s)); else localStorage.removeItem('albera:sesi'); }

// Dipanggil sebelum memasang halaman. Sesi akun yang sudah tidak aktif dibersihkan.
function wajibLogin(peran) {
  var s = ambilSesi();
  if (!s || s.peran !== peran) { location.href = '../index.html'; return null; }
  if (!akunSesi(ambilData(), s)) { keluar(); return null; }
  return s;
}
function keluar() { simpanSesi(null); location.href = '../index.html'; }

var MENU = {
  admin: [
    ['perlu-diproses', 'Perlu diproses', function (d, antrian) { return (antrian || hitungAntrianAdmin(d)).length; }],
    ['jadwal', 'Jadwal'], ['absensi', 'Absensi'],
    ['izin', 'Izin', function (d) { return d.izin.filter(function (x) { return x.status === 'menunggu'; }).length; }],
    ['gaji', 'Gaji', function (d, antrian) { return (antrian || hitungAntrianAdmin(d)).filter(function (item) { return item.jenis === 'gaji'; }).length; }],
    ['armada', 'Armada', function (d) { return d.kerusakan.filter(function (x) { return x.status === 'dilaporkan' || x.status === 'perbaikan'; }).length; }],
    ['sio', 'Sertifikasi', function (d) {
      return d.ajuanSIO.filter(function (x) { return x.status === 'menunggu'; }).length +
        (d.dokumenKepatuhan || []).filter(function (x) { return x.statusVerifikasi === 'menunggu'; }).length;
    }],
    ['kontrak', 'Kontrak', function (d, antrian) { return (antrian || hitungAntrianAdmin(d)).filter(function (item) { return item.jenis === 'laporan'; }).length; }],
    ['audit', 'Jejak audit']
  ],
  manajemen: [
    ['persetujuan', 'Persetujuan', function (d, antrian) { return (antrian || hitungAntrianManajemen(d)).length; }],
    ['ringkasan', 'Ringkasan'],
    ['kerusakan', 'Kerusakan alat', function (d) { return d.kerusakan.filter(function (x) { return x.status === 'diteruskan' || x.status === 'verifikasi'; }).length; }],
    ['kontrak', 'Kontrak', function (d, antrian) { return (antrian || hitungAntrianManajemen(d)).filter(function (item) { return item.jenis === 'kontrak'; }).length; }],
    ['absensi', 'Absensi'], ['audit', 'Jejak audit'], ['kebijakan', 'Kebijakan']
  ],
  operator: [['hariini', 'Hari ini', 'rumah'], ['jadwal', 'Jadwal', 'kalender'], ['izin', 'Izin', 'berkas'], ['gaji', 'Gaji', 'dompet'], ['sio', 'Sertifikasi', 'sertif']]
};

// topbar untuk admin & manajemen
function pasangAtasKantor(peran, aktif) {
  var d = ambilData();
  var akun = d.akun[peran];
  var antrian = peran === 'admin' ? hitungAntrianAdmin(d) : hitungAntrianManajemen(d);
  pasangPembaruanAntrian(peran);
  var menu = MENU[peran].map(function (m) {
    var n = m[2] ? m[2](d, antrian) : 0;
    return '<a href="' + m[0] + '.html" class="menuatas' + (m[0] === aktif ? ' aktif" aria-current="page' : '') + '">' + m[1] + (n ? ' <span class="angkamerah">' + n + '</span>' : '') + '</a>';
  }).join('');
  var notif = daftarNotif(peran, antrian);
  pembaruanAntrian.notif = notif;
  el('atas').innerHTML =
    '<div class="isiatas">' +
    '<a class="namaapp" href="' + berandaPeran(peran) + '">' + aman(NAMA_APP) + '</a>' +
    '<nav class="barismenu" aria-label="Menu ' + peran + '">' + menu + '</nav>' +
    tombolNotif(notif) +
    '<div class="bungkusdrop"><button type="button" class="tombolakun" onclick="bukaDrop(\'dropakun\', this)" aria-expanded="false" aria-controls="dropakun">' + aman(akun.pendek) + '</button>' +
    '<div class="drop" id="dropakun" hidden>' +
    '<p class="judulDrop">' + aman(akun.nama) + '<br><small>' + aman(akun.jabatan) + '</small></p>' +
    tombolTutorial() +
    '<button type="button" onclick="resetDemo()">' + ikon('ulang', 18) + 'Reset data demo</button>' +
    '<button type="button" onclick="keluar()">' + ikon('keluar', 18) + 'Keluar</button>' +
    '</div></div></div>';
  var menuAtas = el('atas').querySelector('.barismenu');
  var bagianAktif = menuAtas.querySelector('[aria-current]');
  if (bagianAktif && menuAtas.scrollWidth > menuAtas.clientWidth) {
    menuAtas.scrollLeft = bagianAktif.getBoundingClientRect().left - menuAtas.getBoundingClientRect().left;
  }
}

// tombol tutorial cuma muncul kalau js/tutorial.js sudah ada (fitur/tutorial)
function tombolTutorial() {
  return typeof mulaiTutorial === 'function' ? '<button type="button" onclick="mulaiTutorial(true)">' + ikon('bantuan', 18) + 'Lihat tutorial</button>' : '';
}

// topbar + menu bawah untuk operator (tampilan hp)
function pasangAtasOperator(aktif) {
  var d = ambilData();
  var s = ambilSesi();
  var op = cariOperator(s.id);
  var notif = daftarNotif('operator');
  el('atas').innerHTML =
    '<div class="isiatas">' +
    '<a class="namaapp" href="' + berandaPeran('operator') + '">' + aman(NAMA_APP) + '</a><span class="spasi"></span>' +
    tombolNotif(notif) +
    '<div class="bungkusdrop"><button type="button" class="bulatakun" onclick="bukaDrop(\'dropakun\', this)" aria-expanded="false" aria-controls="dropakun" aria-label="Akun ' + aman(op.nama) + '"><span class="lingkaran">' + inisial(op.nama) + '</span></button>' +
    '<div class="drop" id="dropakun" hidden>' +
    '<p class="judulDrop">' + aman(op.nama) + '<br><small>' + op.id + ' · ' + namaJenis(op.jenis) + '</small></p>' +
    tombolTutorial() +
    '<button type="button" onclick="resetDemo()">' + ikon('ulang', 18) + 'Reset data demo</button>' +
    '<button type="button" onclick="keluar()">' + ikon('keluar', 18) + 'Keluar</button>' +
    '</div></div></div>';
  var bawah = el('menubawah');
  if (bawah) {
    bawah.innerHTML = MENU.operator.map(function (m) {
      var lokasi = m[0] === aktif ? 'page' : m[0] === 'hariini' && ['absen', 'cekalat'].includes(aktif) ? 'location' : '';
      return '<a href="' + m[0] + '.html" class="tabbawah' + (lokasi ? ' aktif" aria-current="' + lokasi : '') + '">' + ikon(m[2], 22) + '<span>' + m[1] + '</span></a>';
    }).join('');
  }
}

function tombolNotif(notif) {
  var isi = notif.length ? notif.map(function (n) {
    return '<a href="' + n.link + '" class="itemnotif"><span class="titik ' + n.warna + '"></span><span><b>' + aman(n.judul) + '</b><small>' + aman(n.teks) + '</small></span></a>';
  }).join('') : '<p class="kosongnotif">Belum ada yang baru.</p>';
  return '<div class="bungkusdrop" id="bungkusnotif"><button type="button" class="tombolikon lonceng" onclick="bukaDrop(\'dropnotif\', this)" aria-expanded="false" aria-controls="dropnotif" aria-label="Notifikasi, ' + notif.length + ' item">' + ikon('lonceng', 20) + (notif.length ? '<span class="titikmerah"></span>' : '') + '</button>' +
    '<div class="drop lebar" id="dropnotif" hidden><p class="judulDrop">Notifikasi</p>' + isi + '</div></div>';
}

function bukaDrop(id, tombol) {
  var d = el(id);
  var buka = d.hidden;
  tutupSemuaDrop();
  d.hidden = !buka;
  tombol.setAttribute('aria-expanded', String(buka));
  if (buka) { var f = d.querySelector('a, button'); if (f) f.focus(); }
}
function tutupSemuaDrop() {
  document.querySelectorAll('.drop').forEach(function (x) { x.hidden = true; });
  document.querySelectorAll('[aria-controls^="drop"]').forEach(function (x) { x.setAttribute('aria-expanded', 'false'); });
}
document.addEventListener('click', function (e) { if (!e.target.closest('.bungkusdrop')) tutupSemuaDrop(); });
document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape' && !el('modal') && !el('tutorial')) {
    var buka = document.querySelector('.drop:not([hidden])');
    if (buka) { tutupSemuaDrop(); var t = buka.parentNode.querySelector('button'); if (t) t.focus(); }
  }
});

function resetDemo() {
  konfirmasi('Reset data demo?', 'Semua perubahan dihapus dan data contoh 50 operator dibuat ulang.', 'Reset', function () {
    resetData(); kabari('Data demo sudah direset.'); setTimeout(function () { location.reload(); }, 600);
  }, { bahaya: true });
  tutupSemuaDrop();
}

// notifikasi diambil dari data, beda tiap peran
function daftarNotif(peran, antrian) {
  var d = ambilData(), hasil = [];
  if (peran === 'operator') {
    var op = cariOperator(ambilSesi().id);
    var st = statusSIO(op);
    if (statusHari(op.id, hariIni()) === 'belum') hasil.push({ warna: 'biru', judul: 'Kamu belum absen', teks: 'Absen di pos kumpul sebelum berangkat.', link: 'absen.html' });
    if (st === 'segera') hasil.push({ warna: 'kuning', judul: 'SIO segera habis', teks: 'Berlaku sampai ' + tglLengkap(op.sio.sampai) + '.', link: 'sio.html' });
    if (st === 'habis') hasil.push({ warna: 'merah', judul: 'SIO sudah habis', teks: 'Kamu tidak bisa dijadwalkan.', link: 'sio.html' });
    d.izin.filter(function (x) { return x.opId === op.id && x.diputus; }).slice(0, 3).forEach(function (x) {
      hasil.push({ warna: x.status === 'disetujui' ? 'hijau' : 'merah', judul: 'Izin ' + labelStatus(x.status).toLowerCase(), teks: rentangTgl(x.mulai, x.sampai), link: 'izin.html' });
    });
  } else if (peran === 'admin') {
    var nIzin = d.izin.filter(function (x) { return x.status === 'menunggu'; }).length;
    var nRusak = d.kerusakan.filter(function (x) { return x.status === 'dilaporkan'; }).length;
    var nSIO = d.ajuanSIO.filter(function (x) { return x.status === 'menunggu'; }).length;
    if (nIzin) hasil.push({ warna: 'kuning', judul: nIzin + ' izin menunggu', teks: 'Setujui atau tolak.', link: 'izin.html' });
    if (nRusak) hasil.push({ warna: 'merah', judul: nRusak + ' kerusakan baru', teks: 'Teruskan ke Manajemen.', link: 'armada.html' });
    if (nSIO) hasil.push({ warna: 'biru', judul: nSIO + ' SIO baru diunggah', teks: 'Perlu diverifikasi.', link: 'sio.html' });
    if ((d.laporanHarian || []).length) {
      (antrian || hitungAntrianAdmin(d)).filter(function (item) { return item.jenis === 'laporan' && item.status === 'ditolak'; }).forEach(function (item) {
        var l = d.laporanHarian.find(function (x) { return x.kontrakId + '|' + x.tanggal === item.recordId; });
        hasil.push({ warna: 'merah', judul: 'Partner menolak laporan ' + tglPendek(l.tanggal), teks: l.catatan,
          link: 'kontrak.html?kirim=' + encodeURIComponent(item.recordId) });
      });
    }
  } else {
    antrian = antrian || hitungAntrianManajemen(d);
    // yang tidak sesuai kontrak paling atas. kode dipakai untuk tahu mana yang baru masuk
    antrian.filter(function (item) { return item.jenis === 'selisih-kontrak'; }).sort(function (a, b) {
      return b.tanggal.localeCompare(a.tanggal) || a.recordId.localeCompare(b.recordId);
    }).forEach(function (item) {
      var l = item.laporan;
      hasil.push({ warna: 'merah', judul: l.perusahaan + ' tidak sesuai kontrak', teks: tglPendek(l.tanggal) + '. ' + l.isi, link: 'kontrak.html?laporan=' + encodeURIComponent(l.id), kode: [l.id, l.status, l.revisi].join('|') });
    });
    antrian.filter(function (item) { return item.jenis === 'selisih-absensi'; }).forEach(function (item) {
      var v = item.keputusan;
      hasil.push({ warna: 'merah', judul: v.status === 'ditolak' ? 'Absensi ditolak Partner' : 'Absensi perlu ditinjau',
        teks: item.proyek + ' · ' + v.opId + ' · ' + tglPendek(v.tanggal),
        link: tautanSelisihAbsensi(item), kode: 'selisih-absensi:' + kunciKeputusanAbsensi(v) });
    });
    d.gaji.filter(function (x) { return x.status === 'diajukan'; }).forEach(function (g) { hasil.push({ warna: 'kuning', judul: 'Gaji ' + namaBulan(g.bulan) + ' diajukan', teks: rupiah(g.total), link: 'persetujuan.html' }); });
    d.kerusakan.filter(function (x) { return x.status === 'diteruskan' || x.status === 'verifikasi'; }).forEach(function (k) { hasil.push({ warna: k.status === 'diteruskan' ? 'merah' : 'ungu', judul: k.unitId + ' · ' + labelStatus(k.status), teks: k.temuan[0].item, link: 'kerusakan.html' }); });
    antrian.filter(function (item) { return item.jenis === 'kontrak'; }).forEach(function (item) {
      var label = { baru: 'Kontrak baru', perubahan: 'Perubahan kontrak', perpanjangan: 'Perpanjangan Partner' };
      hasil.push({ warna: 'kuning', judul: label[item.status] + ' · ' + item.recordId,
        teks: 'Menunggu persetujuanmu.', link: 'persetujuan.html#bagianpersetujuankontrak' });
    });
    hasil = hasil.concat(notifMasaKontrak(d, d.kontrak || []));
  }
  return hasil;
}

// kartu antrian (dipakai admin & manajemen)
function kartuAntrian(a) {
  return '<li class="antrian ' + a.warna + '">' +
    '<div class="isiantrian"><p class="kategori">' + aman(a.kategori) + '</p><h3>' + a.judul + '</h3><p class="teksbantu">' + aman(a.detail) + '</p></div>' +
    '<div class="aksiantrian">' + a.tombol + '</div></li>';
}

// tabel biasa, di hp jadi kartu
function tabel(kolom, baris, kosong) {
  if (!baris.length) return '<div class="kosong">' + aman(kosong || 'Belum ada data.') + '</div>';
  return '<div class="bungkustabel"><table class="tabel"><thead><tr>' + kolom.map(function (k) { return '<th scope="col"' + (k[1] ? ' class="' + k[1] + '"' : '') + '>' + aman(k[0]) + '</th>'; }).join('') + '</tr></thead><tbody>' +
    baris.map(function (b) { return '<tr>' + b.map(function (isi, i) { return '<td data-label="' + aman(kolom[i][0]) + '"' + (kolom[i][1] ? ' class="' + kolom[i][1] + '"' : '') + '>' + (isi === '' ? '-' : isi) + '</td>'; }).join('') + '</tr>'; }).join('') +
    '</tbody></table></div>';
}

// tracker langkah (gaji & kerusakan)
function tracker(langkah, posisi) {
  return '<ol class="tracker" aria-label="Tahap ' + (posisi + 1) + ' dari ' + langkah.length + '">' + langkah.map(function (l, i) {
    return '<li class="' + (i < posisi ? 'lewat' : i === posisi ? 'sekarang' : '') + '"><span class="garis"></span>' + aman(l) + '</li>';
  }).join('') + '</ol>';
}

function judulHalaman(judul) { document.title = judul + ' · ' + NAMA_APP; }
