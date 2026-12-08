// Komponen laporan kerusakan yang dipakai halaman Admin dan Manajemen.
var TAHAP_KERUSAKAN = ['dilaporkan', 'diteruskan', 'perbaikan', 'verifikasi', 'selesai'];
var LABEL_TAHAP_KERUSAKAN = ['Dilaporkan', 'Diteruskan Admin', 'Perbaikan', 'Verifikasi', 'Selesai'];

function kartuKerusakan(laporan, opsi) {
  opsi = opsi || {};
  var unit = cariUnit(laporan.unitId), operator = cariOperator(laporan.opId);
  var posisi = TAHAP_KERUSAKAN.indexOf(laporan.status);
  var temuan = (laporan.temuan || []).map(function (item) {
    return '<li><span>' + aman(item.item) + (item.ket ? '<small>' + aman(item.ket) + '</small>' : '') + '</span>' +
      (item.kondisi === 'hilang' ? pill('menunggu', 'Hilang') : pill(item.kondisi, item.kondisi === 'rusak' ? 'Rusak' : item.kondisi)) + '</li>';
  }).join('');
  return '<article class="kartu laporankerusakan' + (laporan.status === 'selesai' ? ' laporanselesai' : '') + '" aria-label="Laporan ' + aman(laporan.id) + '">' +
    '<div class="kepalakartu"><div class="judullaporankerusakan"><h2>' + aman(laporan.unitId) +
    (unit ? ' · ' + aman(unit.model) : '') + '</h2><span class="kecil">' + aman(laporan.id) + '</span></div>' + pill(laporan.status) + '</div>' +
    '<div class="isikartu tumpuk">' + (posisi >= 0 ? tracker(LABEL_TAHAP_KERUSAKAN, posisi) : '<p class="petunjuk">Tahap laporan belum dikenali.</p>') +
    '<p class="teksbantu">Dilaporkan oleh ' + aman(operator ? operator.nama : laporan.opId) + ' pada <time datetime="' + aman(laporan.tanggal) + '">' + aman(tglLengkap(laporan.tanggal)) + '</time>.</p>' +
    '<div class="detaillaporankerusakan"><div class="tumpuk">' +
    (temuan ? '<ul class="temuanlaporan">' + temuan + '</ul>' : '<p class="petunjuk">Belum ada temuan pada laporan ini.</p>') +
    rincianPerbaikan(laporan) +
    '<div class="aksilaporankerusakan">' +
    (laporan.foto ? '<button type="button" class="tombol kedua" data-foto-kerusakan="' + aman(laporan.id) + '">Lihat foto<span class="sembunyi"> laporan ' + aman(laporan.id) + '</span></button>' : '<p class="petunjuk">Foto bukti belum tersedia.</p>') +
    (opsi.teruskan && laporan.status === 'dilaporkan' ? '<button type="button" class="tombol utama" data-teruskan-kerusakan="' + aman(laporan.id) + '">Teruskan ke Manajemen<span class="sembunyi"> laporan ' + aman(laporan.id) + '</span></button>' : '') + '</div>' +
    '</div>' + riwayatKerusakan(laporan) + '</div></div></article>';
}

// Transisi dibatasi per aksi; aksi berikutnya ditambahkan saat micro-edit terkait disetujui.
function simpanTransisiKerusakan(id, aksi, idSesi) {
  var aktif = ambilSesi();
  if (aksi !== 'teruskan') throw new Error('Aksi laporan tidak dikenali.');
  if (!aktif || aktif.peran !== 'admin' || aktif.id !== idSesi) {
    throw new Error('Sesi Admin sudah berubah. Muat ulang halaman sebelum melanjutkan.');
  }
  var mentah = localStorage.getItem(KUNCI_DATA), terbaru;
  try { terbaru = mentah ? JSON.parse(mentah) : null; }
  catch (err) { throw new Error('Data tidak dapat dibaca. Muat ulang halaman sebelum mencoba lagi.'); }
  if (!terbaru || !Array.isArray(terbaru.kerusakan) || !Array.isArray(terbaru.unit) ||
      !Array.isArray(terbaru.audit) || !terbaru.akun || !terbaru.akun.admin) {
    throw new Error('Data tidak tersedia atau tidak lengkap. Muat ulang halaman sebelum mencoba lagi.');
  }
  if (aktif.id !== terbaru.akun.admin.id) throw new Error('Aksi ini hanya dapat dilakukan oleh Admin.');
  var laporan = terbaru.kerusakan.find(function (l) { return l.id === id; });
  if (!laporan || laporan.status !== 'dilaporkan') {
    dataSekarang = terbaru;
    throw new Error('Laporan sudah berubah atau tidak tersedia. Periksa kembali daftar laporan.');
  }
  var unit = terbaru.unit.find(function (u) { return u.id === laporan.unitId; });
  if (!unit) throw new Error('Unit pada laporan tidak ditemukan. Muat ulang halaman sebelum melanjutkan.');
  var sebelum = JSON.parse(mentah), pelaku = terbaru.akun.admin.nama;
  laporan.status = 'diteruskan';
  laporan.riwayat = (laporan.riwayat || []).concat({ waktu: Date.now(), oleh: pelaku, teks: 'Meneruskan laporan ke Manajemen' });
  dataSekarang = terbaru;
  try {
    catat(pelaku, 'admin', 'Meneruskan laporan ' + laporan.id + ' (' + laporan.unitId + ') ke Manajemen');
    // Satu write menyimpan laporan, riwayat, audit, dan status unit tanpa mengubahnya.
    localStorage.setItem(KUNCI_DATA, JSON.stringify(terbaru));
  } catch (err) {
    dataSekarang = sebelum;
    throw new Error('Perubahan belum tersimpan. Penyimpanan browser tidak tersedia atau penuh. Coba lagi setelah tersedia ruang.');
  }
}

function rincianPerbaikan(laporan) {
  var isi = '';
  if (laporan.instruksi || laporan.prioritas) {
    isi += '<div class="catatan biru"><div><b>Instruksi perbaikan</b>' +
      (laporan.instruksi ? '<p>' + aman(laporan.instruksi) + '</p>' : '') +
      (laporan.prioritas ? '<p>Prioritas: ' + aman(laporan.prioritas) + '</p>' : '') + '</div></div>';
  }
  var adaBiaya = typeof laporan.biaya === 'number' && Number.isFinite(laporan.biaya) && laporan.biaya >= 0;
  if (laporan.hasil || adaBiaya) {
    isi += '<div class="catatan hijau">' + ikon('centang', 18) + '<div><b>Hasil perbaikan</b>' +
      (laporan.hasil ? '<p>' + aman(laporan.hasil) + '</p>' : '') +
      '<p>' + (adaBiaya ? 'Biaya: ' + aman(rupiah(laporan.biaya)) : 'Biaya belum dicatat.') + '</p></div></div>';
  }
  return isi;
}

function riwayatKerusakan(laporan) {
  var riwayat = (laporan.riwayat || []).slice().sort(function (a, b) {
    return (Number.isFinite(a.waktu) ? a.waktu : Infinity) - (Number.isFinite(b.waktu) ? b.waktu : Infinity);
  });
  return '<section class="riwayatkerusakan" aria-label="Riwayat proses laporan ' + aman(laporan.id) + '"><h3>Riwayat proses</h3>' +
    (riwayat.length ? '<ol>' + riwayat.map(function (r) {
      var tanggal = new Date(r.waktu), valid = Number.isFinite(r.waktu) && Number.isFinite(tanggal.getTime());
      return '<li><p>' + aman(r.oleh || 'Pelaku tidak tercatat') + ': ' + aman(r.teks || 'Keterangan belum tersedia') + '</p>' +
        (valid ? '<time datetime="' + tanggal.toISOString() + '">' + aman(waktu(r.waktu)) + '</time>' : '<small>Waktu tidak tercatat</small>') + '</li>';
    }).join('') + '</ol>' : '<p class="petunjuk">Belum ada riwayat proses.</p>') + '</section>';
}

// Delegasi tetap bekerja ketika kartu diganti lewat tab Admin atau Manajemen.
document.addEventListener('click', function (e) {
  var tombol = e.target.closest('[data-foto-kerusakan]');
  if (!tombol) return;
  var laporan = ambilData().kerusakan.find(function (l) { return l.id === tombol.getAttribute('data-foto-kerusakan'); });
  if (!laporan || !laporan.foto) { kabari('Foto bukti belum tersedia.', 'info'); return; }
  lihatGambar(aman(laporan.foto), 'Foto laporan ' + laporan.id + ' · ' + laporan.unitId);
  var modal = el('modal');
  modal.querySelector('img').addEventListener('error', function () {
    if (!document.body.contains(modal)) return;
    modal.querySelector('.isimodal').innerHTML = '<p class="teksbantu" role="status">Foto bukti tidak dapat dimuat.</p>';
  });
});
