// Jejak audit (manajemen)
var sesi = wajibLogin('manajemen');
if (sesi) {
  pasangAtasKantor('manajemen', 'audit');
  judulHalaman('Jejak audit');
  pasangJejakAudit();
}
