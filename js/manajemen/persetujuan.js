// Persetujuan (manajemen)
var sesi = wajibLogin('manajemen');
if (sesi) {
  pasangAtasKantor('manajemen', 'persetujuan');
  judulHalaman('Persetujuan');
}
