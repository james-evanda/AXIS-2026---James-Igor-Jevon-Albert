// Perlu diproses (admin)
var sesi = wajibLogin('admin');
if (sesi) {
  judulHalaman('Perlu diproses');
  tampilAntrianAdmin();
}

function tampilAntrianAdmin() {
  var hari = hariIni();
  el('tanggalantrian').textContent = tglPanjang(hari);
  try {
    var data = ambilData(), daftar = hitungAntrianAdmin(data, hari);
    var kartu = daftar.map(function (item) { return kartuAntrianAdmin(item, data); }).join('');
    pasangAtasKantor('admin', 'perlu-diproses');
    el('judulantrian').textContent = daftar.length + ' hal menunggu keputusanmu';
    el('daftarantrianadmin').innerHTML = kartu;
    el('daftarantrianadmin').hidden = daftar.length === 0;
    el('kosongantrian').hidden = daftar.length > 0;
    el('galatantrian').hidden = true;
  } catch (err) {
    el('judulantrian').textContent = 'Perlu diproses';
    el('daftarantrianadmin').innerHTML = '';
    el('daftarantrianadmin').hidden = true;
    el('kosongantrian').hidden = true;
    el('galatantrian').textContent = 'Antrian tidak dapat ditampilkan. Muat ulang halaman untuk mencoba lagi.';
    el('galatantrian').hidden = false;
  }
}

// Link membuka halaman fitur yang sudah ada. Keputusan langsung ditambahkan bertahap.
function kartuAntrianAdmin(item, data) {
  var warna, kategori, judul, detail, link, label;
  function namaOperator(id) {
    var op = data.operator.find(function (o) { return o.id === id; });
    return op ? op.nama : 'Operator ' + id;
  }
  if (item.jenis === 'kerusakan') {
    var laporan = data.kerusakan.find(function (l) { return l.id === item.recordId; });
    var baru = laporan.status === 'dilaporkan';
    warna = baru ? 'merah' : 'biru';
    kategori = baru ? 'Kerusakan baru · ' + tglLengkap(laporan.tanggal) : 'Perbaikan diperintahkan Manajemen';
    var temuan = (laporan.temuan || []).map(function (t) { return t.ket || t.item; }).join(' ');
    judul = laporan.unitId + ' · ' + (baru ? temuan || 'Laporan kerusakan' : laporan.instruksi || temuan || 'Perbaikan alat');
    detail = baru ? 'Dilaporkan ' + namaOperator(laporan.opId) + '. Laporan ' + laporan.id + '.' :
      'Prioritas ' + (laporan.prioritas || 'belum ditentukan') + '. Ajukan hasil setelah perbaikan dan pengujian selesai.';
    link = 'armada.html#daftarlaporanarmada';
    label = 'Lihat laporan';
  } else if (item.jenis === 'izin') {
    var izin = data.izin.find(function (i) { return i.id === item.recordId; });
    var sakit = izin.jenis === 'sakit';
    warna = sakit ? 'ungu' : 'oranye';
    kategori = 'Izin ' + (sakit ? 'sakit' : 'pribadi') + ' · ' +
      (izin.mulai === hariIni() && izin.sampai === izin.mulai ? 'hari ini' : rentangTgl(izin.mulai, izin.sampai)) +
      ' (' + izin.hari + ' hari)';
    judul = namaOperator(izin.opId) + ' · ' + izin.alasan;
    detail = sakit ? (izin.surat ? 'Surat dokter terlampir.' : 'Surat dokter belum tersedia.') + ' Tidak memotong jatah izin.' :
      'Pengajuan menunggu persetujuan. Izin pribadi yang disetujui memakai jatah tahunan.';
    link = 'izin.html#daftarizinadmin';
    label = 'Lihat pengajuan';
  } else if (item.jenis === 'sio') {
    var ajuan = data.ajuanSIO.find(function (a) { return a.id === item.recordId; });
    warna = 'biru';
    kategori = 'SIO baru diunggah';
    judul = namaOperator(ajuan.opId) + ' · ' + ajuan.nomor;
    detail = 'SIO baru berlaku sampai ' + tglLengkap(ajuan.sampai) + '. Menunggu verifikasi dokumen.';
    link = 'sio.html#judulantriansio';
    label = 'Lihat pengajuan SIO';
  } else if (item.jenis === 'gaji') {
    var gaji = data.gaji.find(function (g) { return g.bulan === item.recordId; });
    var rekap = gaji || hitungGajiBulan(item.recordId, data, hariIni());
    var status = { dihitung: 'siap diperiksa', ditolak: 'perlu direvisi', disetujui: 'menunggu pembayaran' };
    warna = 'hitam';
    kategori = 'Gaji';
    judul = 'Gaji ' + namaBulan(item.recordId) + ' ' + status[item.status];
    detail = 'Total ' + rupiah(rekap.total) + ' untuk ' + rekap.jumlahOperator + ' operator. ' +
      (item.status === 'ditolak' ? 'Catatan Manajemen: ' + (gaji.catatan || 'Lihat rincian pengajuan.') : 'Periksa rincian pada halaman Gaji.');
    link = 'gaji.html';
    label = 'Lihat gaji';
  } else if (item.jenis === 'jadwal') {
    warna = 'abu';
    kategori = 'Jadwal';
    judul = 'Jadwal ' + namaBulan(item.recordId) + ' belum dibuat';
    detail = 'Rotasi 5 kerja, 2 libur. Penjadwalan mengikuti masa berlaku SIO dan ketersediaan unit.';
    link = 'jadwal.html?bulan=' + encodeURIComponent(item.recordId);
    label = 'Lihat jadwal';
  }
  return kartuAntrian({
    warna: warna, kategori: kategori, judul: aman(judul), detail: detail,
    tombol: '<a class="tombol kedua" href="' + aman(link) + '" aria-label="' + aman(label + ': ' + judul) + '">' + aman(label) + '</a>'
  });
}
