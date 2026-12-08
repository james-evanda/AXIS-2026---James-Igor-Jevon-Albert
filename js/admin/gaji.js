// Penggajian (admin)
var sesi = wajibLogin('admin');
if (sesi) {
  pasangAtasKantor('admin', 'gaji');
  judulHalaman('Penggajian');
}
