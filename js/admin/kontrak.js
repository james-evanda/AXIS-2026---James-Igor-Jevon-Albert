// Kontrak partner (admin)
var sesi = wajibLogin('admin');
if (sesi) {
  dataKontrak(); // lengkapi dulu, supaya angka di menu benar
  judulHalaman('Kontrak');
  tampilHalamanKontrak();
  el('isi').addEventListener('click', function (e) {
    var kirim = e.target.closest('[data-kirim]'), ubah = e.target.closest('[data-ubah]'), lihat = e.target.closest('[data-lihat]');
    if (kirim) bukaKirimLaporan.apply(null, kirim.dataset.kirim.split('|'));
    else if (ubah) bukaFormKontrak(ubah.dataset.ubah);
    else if (lihat) lihatKontrak(lihat.dataset.lihat);
  });
  el('buatkontrak').addEventListener('click', function () { bukaFormKontrak(); });
  // dibuka dari kartu di Perlu diproses: kontrak.html?kirim=KTR-..|2026-12-22
  var diminta = new URLSearchParams(location.search).get('kirim');
  if (diminta) {
    history.replaceState(null, '', location.pathname);
    bukaKirimLaporan.apply(null, diminta.split('|'));
  }
  pasangPembaruanAntrian('admin', tampilHalamanKontrak);
}

function tampilHalamanKontrak() {
  pasangAtasKantor('admin', 'kontrak');
  var hari = hariIni(), semua = dataKontrak().kontrak;
  var jalan = semua.filter(function (k) { return kontrakJalan(k, hari); });
  el('laporanhari').innerHTML = jalan.length ? jalan.map(kartuLaporanHari).join('') : '<p class="kartu kosong">Tidak ada kontrak yang berjalan hari ini.</p>';
  tampilPerluPerbaikan();
  el('tabelkontrak').innerHTML = tabel([['Kontrak'], ['Partner'], ['Masa kerja sama'], ['Progres orang'], ['Status'], ['Aksi']],
    semua.slice().sort(function (a, b) { return a.sampai < b.sampai ? 1 : -1; }).map(function (k) {
      var menunggu = k.status === 'diajukan' || k.usulan, p = progresKontrak(k);
      return [
        '<span><b class="mono">' + aman(k.id) + '</b><br><small>' + aman(k.proyek) + '</small></span>', aman(namaPerusahaan(k.partnerId)),
        aman(tglLengkap(k.mulai) + ' s.d. ' + tglLengkap(k.sampai)), k.status === 'aktif' ? p.persenOrang + '% (waktu ' + p.persenWaktu + '%)' : '-',
        '<span>' + pillKontrak(k) + (k.usulan ? ' <span class="pill kuning">Perubahan diajukan</span>' : '') + '</span>',
        '<span class="aksitabel"><button type="button" class="tombol tautan" data-lihat="' + k.id + '" aria-haspopup="dialog" aria-label="Lihat ' + k.id + '">Lihat</button>' +
        (menunggu || !['aktif', 'ditolak', 'draf'].includes(k.status) || statusKontrak(k) === 'berakhir' ? '' : '<button type="button" class="tombol tautan" data-ubah="' + k.id + '" aria-haspopup="dialog" aria-label="' + (k.status === 'ditolak' ? 'Perbaiki ' : 'Ubah atau perpanjang ') + k.id + '">' + (k.status === 'ditolak' ? 'Perbaiki' : 'Ubah / perpanjang') + '</button>') + '</span>'
      ];
    }), 'Belum ada kontrak.').replace('class="tabel"', 'class="tabel bisatumpuk"');
}

function lihatKontrak(id) {
  var k = cariKontrak(id);
  var laporan = dataKontrak().laporanHarian.filter(function (l) { return l.kontrakId === id; }).sort(function (a, b) { return a.tanggal < b.tanggal ? 1 : -1; });
  bukaModal(k.id + ' · ' + namaPerusahaan(k.partnerId),
    '<div class="tumpuk detaillaporan"><p>' + pillKontrak(k) + ' ' + aman(k.proyek) + '</p>' +
    (k.catatan ? '<div class="catatan merah">' + ikon('awas', 18) + '<p><b>Catatan Manajemen</b>' + aman(k.catatan) + '</p></div>' : '') +
    '<p class="teksbantu">' + aman(k.lokasi) + '<br>' + masaKontrak(k.mulai, k.sampai) + '<br>Per hari: ' + aman(teksKebutuhan(k.kebutuhan)) + '</p>' +
    rincianMetadataKontrak(k, dataKontrak()) +
    (['aktif', 'dihentikan'].includes(k.status) ? progresKontrakHTML(progresKontrak(k)) + '<div><h3>7 laporan terakhir</h3>' + tabelLaporan(laporan.slice(0, 7), 'Belum ada laporan.') + '</div>' : '') +
    '<div><h3>Riwayat kontrak</h3>' + riwayatHTML(k.riwayat) + '</div></div>',
    '<button type="button" class="tombol utama" onclick="tutupModal()">Tutup</button>', true);
}
