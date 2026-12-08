// Perlu diproses (admin)
var sesi = wajibLogin('admin');
if (sesi) {
  pasangAtasKantor('admin', 'perlu-diproses');
  judulHalaman('Perlu diproses');
}
