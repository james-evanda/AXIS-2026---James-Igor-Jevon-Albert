// Model antrian murni: memakai data dari pemanggil, tanpa membaca cache atau menyimpan data.
// Memerlukan helper tanggal umum.js; antrian Admin juga memakai kalkulator murni gaji.js.
// ID antrian tetap sama saat status berubah. Isi record dibaca lagi saat aksi dijalankan.
function urutkanAntrian(daftar) {
  var terlihat = new Set();
  return daftar.filter(function (item) {
    if (terlihat.has(item.id)) return false;
    terlihat.add(item.id);
    return true;
  }).sort(function (a, b) {
    if (a.prioritas !== b.prioritas) return a.prioritas - b.prioritas;
    if (a.tanggal !== b.tanggal) return a.tanggal < b.tanggal ? -1 : 1;
    if (a.dibuat !== b.dibuat) return a.dibuat - b.dibuat;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });
}

function itemAntrian(jenis, recordId, status, aksi, prioritas, tanggal, dibuat) {
  return {
    id: jenis + ':' + recordId, jenis: jenis, recordId: recordId,
    status: status, aksi: aksi, prioritas: prioritas,
    tanggal: tanggal || '', dibuat: Number.isFinite(dibuat) ? dibuat : 0
  };
}

// Urgensi Admin: kerusakan baru, izin hari ini/lewat, izin mendatang,
// hasil perbaikan, SIO, gaji, lalu jadwal bulan depan yang belum ada.
function hitungAntrianAdmin(data, tanggalAcuan) {
  tanggalAcuan = tanggalAcuan || hariIni();
  var daftar = [], bulanIni = bulanDari(tanggalAcuan);
  data.kerusakan.forEach(function (laporan) {
    if (laporan.status !== 'dilaporkan' && laporan.status !== 'perbaikan') return;
    var baru = laporan.status === 'dilaporkan';
    var riwayat = laporan.riwayat || [];
    daftar.push(itemAntrian('kerusakan', laporan.id, laporan.status,
      baru ? 'teruskan' : 'ajukanhasil', baru ? 0 : 3,
      laporan.tanggal, riwayat.length ? riwayat[0].waktu : 0));
  });
  data.izin.forEach(function (izin) {
    if (izin.status !== 'menunggu') return;
    daftar.push(itemAntrian('izin', izin.id, izin.status, 'tinjau',
      izin.mulai <= tanggalAcuan ? 1 : 2, izin.mulai, izin.dibuat));
  });
  data.ajuanSIO.forEach(function (ajuan) {
    if (ajuan.status !== 'menunggu') return;
    daftar.push(itemAntrian('sio', ajuan.id, ajuan.status, 'tinjau', 4, '', ajuan.dibuat));
  });
  data.gaji.forEach(function (gaji) {
    if (gaji.bulan >= bulanIni) return;
    var aksi = { dihitung: 'periksa', ditolak: 'revisi', disetujui: 'bayar' };
    if (!Object.prototype.hasOwnProperty.call(aksi, gaji.status)) return;
    daftar.push(itemAntrian('gaji', gaji.bulan, gaji.status, aksi[gaji.status], 5,
      gaji.bulan + '-01', gaji.dibuat));
  });
  // Seperti halaman Gaji, tawarkan bulan lalu bila belum ada rekap tersimpan.
  // Jangan menyebut siap diajukan sebelum kalkulator memastikan data lengkap.
  var bulanLalu = tambahBulan(bulanIni, -1);
  if (!data.gaji.some(function (gaji) { return gaji.bulan === bulanLalu; })) {
    var rekap = hitungGajiBulan(bulanLalu, data, tanggalAcuan);
    if (rekap.dapatDiajukan) daftar.push(itemAntrian('gaji', bulanLalu, 'dihitung', 'periksa', 5, bulanLalu + '-01', 0));
  }
  var bulanDepan = tambahBulan(bulanIni, 1);
  if (!Object.prototype.hasOwnProperty.call(data.jadwal, bulanDepan)) {
    daftar.push(itemAntrian('jadwal', bulanDepan, 'belum', 'buat', 6, bulanDepan + '-01', 0));
  }
  return urutkanAntrian(daftar);
}

// Susunan Manajemen mengikuti v3: kartu gaji, verifikasi hasil, kerusakan diteruskan.
function hitungAntrianManajemen(data) {
  var daftar = [];
  data.gaji.forEach(function (gaji) {
    if (gaji.status !== 'diajukan') return;
    daftar.push(itemAntrian('gaji', gaji.bulan, gaji.status, 'tinjau', 0, '', gaji.diajukan));
  });
  data.kerusakan.forEach(function (laporan) {
    if (laporan.status !== 'diteruskan' && laporan.status !== 'verifikasi') return;
    var verifikasi = laporan.status === 'verifikasi';
    var riwayat = laporan.riwayat || [];
    daftar.push(itemAntrian('kerusakan', laporan.id, laporan.status,
      verifikasi ? 'verifikasi' : 'perbaiki', verifikasi ? 1 : 2,
      laporan.tanggal, riwayat.length ? riwayat[0].waktu : 0));
  });
  return urutkanAntrian(daftar);
}
