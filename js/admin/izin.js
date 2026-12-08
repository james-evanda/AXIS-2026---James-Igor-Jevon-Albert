// Persetujuan izin (admin)
var sesi = wajibLogin('admin');
if (sesi) {
  pasangAtasKantor('admin', 'izin');
  judulHalaman('Persetujuan izin');
}
