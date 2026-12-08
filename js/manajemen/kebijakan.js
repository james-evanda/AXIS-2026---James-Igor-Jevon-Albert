// Kebijakan (manajemen)
var sesi = wajibLogin('manajemen');
if (sesi) {
  pasangAtasKantor('manajemen', 'kebijakan');
  judulHalaman('Kebijakan');
}
