// Absensi (manajemen)
var sesi = wajibLogin('manajemen');
if (sesi) {
  pasangAtasKantor('manajemen', 'absensi');
  judulHalaman('Absensi');
  pasangRekapAbsensi();
  var tinjau = new URLSearchParams(location.search).get('tinjau');
  if (tinjau) {
    var tugas = hitungAntrianManajemen(ambilData()).find(function (item) {
      return item.jenis === 'selisih-absensi' && kunciKeputusanAbsensi(item.keputusan) === tinjau;
    });
    if (tugas) bukaRincianAbsensi(tugas.keputusan.opId, bulanDari(tugas.tanggal), tugas.tanggal);
    else kabari('Selisih absensi ini sudah berubah atau telah diselesaikan.', 'info');
  }
}
