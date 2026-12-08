// Sertifikat SIO (operator)
var sesi = wajibLogin('operator');
if (sesi) {
  pasangAtasOperator('sio');
  judulHalaman('Sertifikat SIO');
}
