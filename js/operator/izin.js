// Ajukan izin (operator)
var sesi = wajibLogin('operator');
if (sesi) {
  pasangAtasOperator('izin');
  judulHalaman('Ajukan izin');
  el('kembaliizin').insertAdjacentHTML('afterbegin', ikon('kiri', 16));
  tampilJatahIzin();
}

function tampilJatahIzin() {
  var tahun = hariIni().slice(0, 4), izin = jatahIzin(sesi.id, tahun);
  var terpakai = izin.terpakai + izin.menunggu;
  var persen = izin.jatah > 0 ? Math.min(100, Math.max(0, terpakai / izin.jatah * 100)) : 0;
  el('juduljatahizin').textContent = 'Jatah izin pribadi ' + tahun;
  el('sisajatahizin').textContent = izin.sisa;
  el('totaljatahizin').textContent = 'dari ' + izin.jatah + ' hari';
  el('progresjatahizin').value = persen;
  el('progresjatahizin').setAttribute('aria-valuetext', izin.terpakai + ' hari disetujui, ' + izin.menunggu + ' hari menunggu, sisa ' + izin.sisa + ' dari ' + izin.jatah + ' hari');
  el('rincianjatahizin').textContent = 'Disetujui: ' + izin.terpakai + ' hari · Menunggu: ' + izin.menunggu + ' hari. Pengajuan menunggu ikut mencadangkan jatah.';
  el('habisjatahizin').hidden = izin.sisa > 0;
}
