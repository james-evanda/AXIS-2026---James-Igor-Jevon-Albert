// Ringkasan (manajemen)
var sesi = wajibLogin('manajemen');
if (sesi) {
  pasangAtasKantor('manajemen', 'ringkasan');
  judulHalaman('Ringkasan');
}
