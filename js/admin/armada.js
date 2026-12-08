// Armada & kerusakan (admin)
var sesi = wajibLogin('admin');
if (sesi) {
  pasangAtasKantor('admin', 'armada');
  judulHalaman('Armada & kerusakan');
}
