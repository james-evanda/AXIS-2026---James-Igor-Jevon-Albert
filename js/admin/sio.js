// SIO operator (admin)
var sesi = wajibLogin('admin');
var filterSIO = '';
var tampilDokumenSertifikasi;
var PILIHAN_FILTER_SIO = [['', 'Semua'], ['habis', 'Kedaluwarsa'], ['segera', 'Segera habis'], ['ditinjau', 'Ditinjau'], ['berlaku', 'Berlaku']];

if (sesi) {
  pasangAtasKantor('admin', 'sio');
  judulHalaman('Sertifikasi');
  tampilDokumenSertifikasi = pasangDokumenKepatuhan(sesi);
  pasangTinjauSIO(el('antriansio'), sesi.id, selesaiTinjauSIOAdmin);
  el('ketsio').textContent = 'Verifikasi pembaruan Surat Izin Operator dan bantu operator memperbaruinya. Peringatan muncul ' +
    ambilData().kebijakan.peringatanSIO + ' hari sebelum habis.';
  el('ikoncarisio').innerHTML = ikon('cari', 18);
  el('filtersio').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    filterSIO = b.dataset.status;
    tampilTabelSIO();
  });
  el('carisio').addEventListener('input', tampilTabelSIO);
  tampilHalamanSIO();
}

function tampilStatistikSIO() {
  var s = statistikSIO();
  el('stathabis').textContent = s.habis;
  el('statsegera').textContent = s.segera;
  el('statditinjau').textContent = s.ditinjau;
  el('statberlaku').textContent = s.berlaku;
  return s;
}

function tampilTabelSIO() {
  var s = statistikSIO(), cari = el('carisio').value.trim().toLowerCase();
  var d = ambilData();
  el('filtersio').innerHTML = PILIHAN_FILTER_SIO.map(function (p) {
    var n = p[0] ? s[p[0]] : ambilData().operator.length;
    return '<button type="button" data-status="' + p[0] + '" aria-pressed="' + (filterSIO === p[0]) + '"' + (filterSIO === p[0] ? ' class="aktif"' : '') + '>' + p[1] + ' (' + n + ')</button>';
  }).join('');

  var daftar = d.operator.map(function (o) {
    return { op: o, info: infoSIO(o), posisi: labelPosisiKerja(profilPosisiKerja(o, d)) };
  })
    .filter(function (x) {
      if (filterSIO && x.info.status !== filterSIO) return false;
      if (!cari) return true;
      return (x.op.nama + ' ' + x.op.id + ' ' + x.info.nomor + ' ' + x.posisi).toLowerCase().indexOf(cari) >= 0;
    })
    .sort(function (a, b) { return a.info.sampai < b.info.sampai ? -1 : 1; });

  var batas = ambilData().kebijakan.peringatanSIO;
  el('jumlahsio').textContent = 'Menampilkan ' + daftar.length + ' operator, urut dari yang paling cepat habis';
  el('tabelsio').innerHTML = tabel(
    [['Operator'], ['Jenis alat'], ['Nomor SIO'], ['Berlaku sampai'], ['Sisa'], ['Status']],
    daftar.map(function (x) {
      var warna = x.info.sisa < 0 ? 'merah' : x.info.sisa <= batas ? 'kuning' : '';
      return [
        '<b>' + aman(x.op.nama) + '</b><br><small class="kecil">' + aman(x.op.id + ' · ' + x.posisi) + '</small>',
        aman(x.info.jenis),
        '<span class="mono">' + aman(x.info.nomor) + '</span>',
        aman(tglLengkap(x.info.sampai)),
        '<span class="sisasio ' + warna + '">' + aman(teksSisa(x.info.sisa)) + '</span>',
        pill(x.info.status)
      ];
    }),
    'Tidak ada operator yang cocok dengan filter.');
}

function tampilHalamanSIO() {
  tampilStatistikSIO();
  tampilAntrianSIO();
  tampilTabelSIO();
  tampilDokumenSertifikasi();
}
