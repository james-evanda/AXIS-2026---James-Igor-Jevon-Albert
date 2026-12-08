// Jadwal saya (operator)
var sesi = wajibLogin('operator');
if (sesi) {
  pasangAtasOperator('jadwal');
  judulHalaman('Jadwal saya');
}
