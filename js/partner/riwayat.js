// Riwayat laporan harian (partner)
var sesi = wajibPartner();
var LANGKAH_RIWAYAT = 15;
var saringRiwayat = { status: '', kontrak: '', batas: LANGKAH_RIWAYAT };
var STATUS_RIWAYAT = [['', 'Semua'], ['menunggu', 'Menunggu'], ['disetujui', 'Disetujui'], ['ditolak', 'Ditolak']];

if (sesi) {
  pasangAtasPartner('riwayat');
  judulHalaman('Riwayat');
  var diminta = (/[?&]kontrak=([^&]+)/.exec(location.search) || [])[1] || '';
  var punya = kontrakPartner(sesi.id);
  if (punya.some(function (k) { return k.id === diminta; })) saringRiwayat.kontrak = diminta;
  el('kontrakriwayat').innerHTML = '<option value="">Semua kontrak</option>' + punya.map(function (k) {
    return '<option value="' + k.id + '"' + (k.id === saringRiwayat.kontrak ? ' selected' : '') + '>' + aman(k.id + ' · ' + k.proyek) + '</option>';
  }).join('');
  el('kontrakriwayat').addEventListener('change', function () { saringRiwayat.kontrak = this.value; saringRiwayat.batas = LANGKAH_RIWAYAT; tampilRiwayat(); });
  el('statusriwayat').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    saringRiwayat.status = b.dataset.status;
    saringRiwayat.batas = LANGKAH_RIWAYAT;
    tampilRiwayat();
    el('statusriwayat').querySelector('[aria-pressed=true]').focus();
  });
  el('lebihriwayat').addEventListener('click', function () { saringRiwayat.batas += LANGKAH_RIWAYAT; tampilRiwayat(); });
  tampilRiwayat();
}

function tampilRiwayat() {
  var semua = laporanPartner(sesi.id).filter(function (l) { return !saringRiwayat.kontrak || l.kontrakId === saringRiwayat.kontrak; });
  el('statusriwayat').innerHTML = STATUS_RIWAYAT.map(function (s) {
    var n = semua.filter(function (l) { return !s[0] || l.status === s[0]; }).length, ini = saringRiwayat.status === s[0];
    return '<button type="button" data-status="' + s[0] + '" aria-pressed="' + ini + '"' + (ini ? ' class="aktif"' : '') + '>' + s[1] + ' (' + n + ')</button>';
  }).join('');
  var cocok = semua.filter(function (l) { return !saringRiwayat.status || l.status === saringRiwayat.status; });
  el('jumlahriwayat').textContent = 'Menampilkan ' + Math.min(cocok.length, saringRiwayat.batas) + ' dari ' + cocok.length + ' laporan';
  el('tabelriwayat').innerHTML = tabelLaporan(cocok.slice(0, saringRiwayat.batas), 'Tidak ada laporan yang cocok.');
  el('lebihriwayat').hidden = cocok.length <= saringRiwayat.batas;
}
