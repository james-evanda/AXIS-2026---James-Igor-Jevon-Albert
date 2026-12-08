// Cek alat (operator)
var sesi = wajibLogin('operator');
if (sesi) {
  pasangAtasOperator('cekalat');
  judulHalaman('Cek alat');
}
