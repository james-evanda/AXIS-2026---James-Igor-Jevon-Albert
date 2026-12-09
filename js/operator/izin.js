// Ajukan izin (operator)
var sesi = wajibLogin('operator');
if (sesi) {
  pasangAtasOperator('izin');
  judulHalaman('Ajukan izin');
  el('kembaliizin').insertAdjacentHTML('afterbegin', ikon('kiri', 16));
  tampilJatahIzin();
  tampilRiwayatIzin();
}

function tampilRiwayatIzin() {
  var pengajuan = ambilData().izin.filter(function (izin) { return izin.opId === sesi.id; }).sort(function (a, b) {
    return (b.dibuat || 0) - (a.dibuat || 0);
  });
  el('daftarriwayatizin').innerHTML = pengajuan.length ? '<ul>' + pengajuan.map(function (izin) {
    var tanggal = '<time datetime="' + aman(izin.mulai) + '">' + aman(tglLengkap(izin.mulai)) + '</time>' +
      (izin.sampai !== izin.mulai ? ' s.d. <time datetime="' + aman(izin.sampai) + '">' + aman(tglLengkap(izin.sampai)) + '</time>' : '');
    return '<li aria-label="Pengajuan ' + aman(izin.id) + '"><div class="kepalariwayatizin"><h3>' +
      (izin.jenis === 'sakit' ? 'Sakit' : 'Pribadi') + ' · ' + tanggal + '</h3>' + pill(izin.status) + '</div>' +
      '<p class="petunjuk">' + aman(izin.hari) + ' hari</p><p class="alasanriwayatizin">' + aman(izin.alasan) + '</p>' +
      (izin.status === 'ditolak' ? '<p class="penolakanriwayatizin">Alasan penolakan: ' + aman(izin.catatan || 'Belum dicatat.') + '</p>' : '') + '</li>';
  }).join('') + '</ul>' : '<p class="kosong">Belum ada pengajuan izin.</p>';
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
