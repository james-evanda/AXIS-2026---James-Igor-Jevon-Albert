// Jejak audit (admin)
var sesi = wajibLogin('admin');
if (sesi) {
  pasangAtasKantor('admin', 'audit');
  judulHalaman('Jejak audit');
  pasangJejakAudit();
}
