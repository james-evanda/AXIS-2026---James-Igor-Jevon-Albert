// Kerusakan alat (manajemen)
var sesi = wajibLogin('manajemen');
if (sesi) {
  pasangAtasKantor('manajemen', 'kerusakan');
  judulHalaman('Kerusakan alat');
}
