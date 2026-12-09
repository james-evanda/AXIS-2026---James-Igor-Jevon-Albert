// antrian SIO baru: lihat dokumen, verifikasi, atau tolak

function namaAdmin() { return ambilData().akun.admin.nama; }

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
      '<button type="button" class="tombol kedua" onclick="lihatDokumenSIO(\'' + a.id + '\')">Lihat dokumen</button>' +
      '<button type="button" class="tombol kedua" onclick="mintaTolakSIO(\'' + a.id + '\')">Tolak</button>' +
      '<button type="button" class="tombol utama" onclick="mintaVerifikasiSIO(\'' + a.id + '\')">Verifikasi</button>' +
      '</div></li>';
  }).join('') + '</ul>';
}

function cariAjuan(id) { return ambilData().ajuanSIO.find(function (a) { return a.id === id; }); }

function lihatDokumenSIO(id) {
  var a = cariAjuan(id), op = cariOperator(a.opId);
  lihatGambar(a.foto, 'SIO baru ' + op.nama + ' (' + a.nomor + ')');
}

function mintaVerifikasiSIO(id) {
  var a = cariAjuan(id), op = cariOperator(a.opId);
  konfirmasi('Verifikasi SIO ' + op.nama + '?',
    'Pastikan nomor <b class="mono">' + aman(a.nomor) + '</b> dan tanggal <b>' + aman(tglLengkap(a.sampai)) + '</b> sama dengan foto. ' +
    'Setelah diverifikasi, SIO lama diganti dan ' + aman(op.nama) + ' bisa dijadwalkan lagi.',
    'Verifikasi', function () {
      var hasil = verifikasiSIO(id, namaAdmin());
      if (!hasil.ok) { kabari(hasil.pesan, 'gagal'); return; }
      kabari('SIO ' + op.nama + ' diverifikasi. Jadwalnya sudah diisi lagi.');
      tampilHalamanSIO();
      el('judulantriansio').focus();
    });
}

function mintaTolakSIO(id) {
  var a = cariAjuan(id), op = cariOperator(a.opId);
  konfirmasi('Tolak SIO ' + op.nama + '?',
    'Operator akan melihat alasanmu dan bisa mengunggah ulang.',
    'Tolak', function (alasan) {
      var hasil = tolakSIO(id, namaAdmin(), alasan);
      if (!hasil.ok) { kabari(hasil.pesan, 'gagal'); return; }
      kabari('SIO ' + op.nama + ' ditolak.');
      tampilHalamanSIO();
      el('judulantriansio').focus();
    }, { alasan: 'Alasan penolakan', contoh: 'Contoh: Foto buram, nomor tidak terbaca.', bahaya: true });
}
