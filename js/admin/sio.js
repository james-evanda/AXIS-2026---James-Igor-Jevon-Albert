// SIO operator (admin)
var sesi = wajibLogin('admin');
if (sesi) {
  pasangAtasKantor('admin', 'sio');
  judulHalaman('SIO operator');
}
