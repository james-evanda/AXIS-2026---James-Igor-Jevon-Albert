// Absensi (admin)
var sesi = wajibLogin('admin');
if (sesi) {
  pasangAtasKantor('admin', 'absensi');
  judulHalaman('Absensi');
  pasangRekapAbsensi();
  // Tautan dari dashboard Admin membuka daftar yang belum absen hari ini.
  if (new URLSearchParams(location.search).get('status') === 'belum') {
    el('statusabsensi').value = 'belum';
    tampilRekapAbsensi();
    el('statusabsensi').focus();
  }
}
