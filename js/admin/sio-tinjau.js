// antrian SIO baru: lihat dokumen, verifikasi, atau tolak

function tampilAntrianSIO() {
  var daftar = ajuanMenunggu();
  el('judulantriansio').textContent = 'Menunggu verifikasi (' + daftar.length + ')';
  if (!daftar.length) {
    el('antriansio').innerHTML = '<div class="kosong">Tidak ada SIO baru yang perlu diverifikasi.</div>';
    return;
  }
  el('antriansio').innerHTML = '<ul class="daftarantrian antriansio">' + daftar.map(function (a) {
    var op = cariOperator(a.opId), habis = op.sio.sampai < hariIni();
    return '<li class="antrian biru">' +
      '<div class="isiantrian">' +
      '<span class="kategori">Diunggah ' + aman(tglPendek(keISO(new Date(a.dibuat)))) + '</span>' +
      '<h3>' + aman(op.nama) + ' · ' + aman(namaJenis(op.jenis)) + '</h3>' +
      '<p>SIO lama <span class="mono">' + aman(op.sio.nomor) + '</span> ' + (habis ? 'sudah habis ' : 'habis ') + aman(tglLengkap(op.sio.sampai)) + '. ' +
      'SIO baru <span class="mono">' + aman(a.nomor) + '</span> berlaku sampai ' + aman(tglLengkap(a.sampai)) + '.</p>' +
      '</div>' +
      '<div class="aksiantrian">' +
      tombolTinjauSIO(a, op.nama) +
      '</div></li>';
  }).join('') + '</ul>';
}

function selesaiTinjauSIOAdmin() {
  tampilHalamanSIO();
  el('judulantriansio').focus();
}
