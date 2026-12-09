// Persetujuan izin (admin)
var sesi = wajibLogin('admin');
var tampilanIzinAdmin = 'menunggu';
if (sesi) {
  pasangAtasKantor('admin', 'izin');
  judulHalaman('Persetujuan izin');
  ['menunggu', 'disetujui', 'ditolak', 'semua'].forEach(function (status) {
    el('tabizin' + status).addEventListener('click', function () {
      tampilanIzinAdmin = status;
      tampilIzinAdmin();
    });
  });
  tampilIzinAdmin();
}

function tampilIzinAdmin() {
  var d = ambilData(), label = { menunggu: 'Menunggu', disetujui: 'Disetujui', ditolak: 'Ditolak', semua: 'Semua' };
  el('petunjukizinadmin').textContent = 'Izin pribadi memakai jatah ' + d.kebijakan.jatahIzin + ' hari per tahun dan diajukan minimal H-1. Izin sakit wajib surat dokter dan tidak memakai jatah.';
  Object.keys(label).forEach(function (status) {
    el('jumlahizin' + status).textContent = status === 'semua' ? d.izin.length : d.izin.filter(function (izin) { return izin.status === status; }).length;
    el('tabizin' + status).setAttribute('aria-pressed', String(status === tampilanIzinAdmin));
  });
  var pengajuan = d.izin.filter(function (izin) { return tampilanIzinAdmin === 'semua' || izin.status === tampilanIzinAdmin; }).sort(function (a, b) {
    // Antrian menunggu: yang lebih dulu diajukan lebih dulu tampil. Riwayat: terbaru dulu.
    return tampilanIzinAdmin === 'menunggu' ? (a.dibuat || 0) - (b.dibuat || 0) : (b.dibuat || 0) - (a.dibuat || 0);
  });
  var kolom = [['Operator'], ['Jenis'], ['Tanggal'], ['Alasan'], ['Lampiran'], ['Jatah'], ['Status']];
  var baris = pengajuan.map(function (izin) {
    var op = cariOperator(izin.opId), sakit = izin.jenis === 'sakit';
    var tanggal = '<time datetime="' + aman(izin.mulai) + '">' + aman(tglLengkap(izin.mulai)) + '</time>' +
      (izin.sampai !== izin.mulai ? ' s.d. <time datetime="' + aman(izin.sampai) + '">' + aman(tglLengkap(izin.sampai)) + '</time>' : '');
    var tahun = izin.mulai.slice(0, 4), jatah = jatahIzin(izin.opId, tahun);
    return [
      '<span class="orang"><b>' + aman(op ? op.nama : 'Operator tidak ditemukan') + '</b><small>' + aman(izin.opId) +
        (op ? ' · ' + aman(namaJenis(op.jenis)) : '') + '</small></span>',
      pill(sakit ? 'sakit' : 'izin', sakit ? 'Sakit' : 'Pribadi'),
      '<span>' + tanggal + '<small class="rincianizinadmin">' + aman(izin.hari) + ' hari</small></span>',
      '<span class="alasanizinadmin">' + aman(izin.alasan) +
        (izin.status === 'ditolak' ? '<small class="penolakanizinadmin">Alasan penolakan: ' + aman(izin.catatan || 'Belum dicatat.') + '</small>' : '') + '</span>',
      '<span>' + (sakit ? (izin.surat ? 'Surat dokter tersedia' : 'Surat dokter belum tersedia') : '—') + '</span>',
      sakit ? '<span>Tidak dipotong</span>' : '<span>' + aman(jatah.terpakai) + '/' + aman(jatah.jatah) +
        '<small class="rincianizinadmin">' + aman(tahun) + ' · ' + aman(jatah.menunggu) + ' hari menunggu</small></span>',
      pill(izin.status)
    ];
  });
  var kosong = { menunggu: 'Tidak ada pengajuan izin yang menunggu.', disetujui: 'Belum ada pengajuan izin yang disetujui.', ditolak: 'Belum ada pengajuan izin yang ditolak.', semua: 'Belum ada pengajuan izin.' };
  el('daftarizinadmin').setAttribute('aria-labelledby', 'tabizin' + tampilanIzinAdmin);
  el('daftarizinadmin').innerHTML = tabel(kolom, baris, kosong[tampilanIzinAdmin]);
  var hasil = el('daftarizinadmin').querySelector('table');
  if (hasil) {
    hasil.classList.add('bisatumpuk');
    hasil.setAttribute('aria-describedby', 'petunjukjatahadmin');
    var caption = hasil.createCaption();
    caption.className = 'sembunyi';
    caption.textContent = 'Pengajuan izin operator · ' + label[tampilanIzinAdmin];
  }
  el('ringkasanizinadmin').textContent = pengajuan.length + ' pengajuan ditampilkan · ' + label[tampilanIzinAdmin] + '.';
}
