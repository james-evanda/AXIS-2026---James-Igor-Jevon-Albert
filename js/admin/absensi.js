// Absensi (admin)
var sesi = wajibLogin('admin');
if (sesi) {
  pasangAtasKantor('admin', 'absensi');
  judulHalaman('Absensi');
  pasangRekapAbsensi();
}
