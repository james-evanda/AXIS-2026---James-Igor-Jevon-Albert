// Komponen laporan kerusakan yang dipakai halaman Admin dan Manajemen.
var TAHAP_KERUSAKAN = ['dilaporkan', 'diteruskan', 'perbaikan', 'verifikasi', 'selesai'];
var LABEL_TAHAP_KERUSAKAN = ['Dilaporkan', 'Diteruskan Admin', 'Perbaikan', 'Verifikasi', 'Selesai'];

function kartuKerusakan(laporan) {
  var unit = cariUnit(laporan.unitId), operator = cariOperator(laporan.opId);
  var posisi = TAHAP_KERUSAKAN.indexOf(laporan.status);
  var temuan = (laporan.temuan || []).map(function (item) {
    return '<li><span>' + aman(item.item) + '</span>' +
      (item.kondisi === 'hilang' ? pill('menunggu', 'Hilang') : pill(item.kondisi, item.kondisi === 'rusak' ? 'Rusak' : item.kondisi)) + '</li>';
  }).join('');
  return '<article class="kartu laporankerusakan' + (laporan.status === 'selesai' ? ' laporanselesai' : '') + '" aria-label="Laporan ' + aman(laporan.id) + '">' +
    '<div class="kepalakartu"><div class="judullaporankerusakan"><h2>' + aman(laporan.unitId) +
    (unit ? ' · ' + aman(unit.model) : '') + '</h2><span class="kecil">' + aman(laporan.id) + '</span></div>' + pill(laporan.status) + '</div>' +
    '<div class="isikartu tumpuk">' + (posisi >= 0 ? tracker(LABEL_TAHAP_KERUSAKAN, posisi) : '<p class="petunjuk">Tahap laporan belum dikenali.</p>') +
    '<p class="teksbantu">Dilaporkan oleh ' + aman(operator ? operator.nama : laporan.opId) + ' pada <time datetime="' + aman(laporan.tanggal) + '">' + aman(tglLengkap(laporan.tanggal)) + '</time>.</p>' +
    (temuan ? '<ul class="temuanlaporan">' + temuan + '</ul>' : '<p class="petunjuk">Belum ada temuan pada laporan ini.</p>') + '</div></article>';
}
