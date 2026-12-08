// Ajukan izin (operator)
var sesi = wajibLogin('operator');
if (sesi) {
  pasangAtasOperator('izin');
  judulHalaman('Ajukan izin');
}
