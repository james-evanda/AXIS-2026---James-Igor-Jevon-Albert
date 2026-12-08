// Absensi (manajemen)
var sesi = wajibLogin('manajemen');
if (sesi) {
  pasangAtasKantor('manajemen', 'absensi');
  judulHalaman('Absensi');
  pasangRekapAbsensi();
}
