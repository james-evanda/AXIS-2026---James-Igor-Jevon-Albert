// Jadwal operator (admin)
var sesi = wajibLogin('admin');
if (sesi) {
  pasangAtasKantor('admin', 'jadwal');
  judulHalaman('Jadwal operator');
}
