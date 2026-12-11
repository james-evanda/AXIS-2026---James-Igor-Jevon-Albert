// angka-angka untuk halaman ringkasan manajemen

// status satu hari dikelompokkan jadi 4 warna grafik
var KELOMPOK_HADIR = { hadir: 'hadir', terlambat: 'terlambat', izin: 'izin', sakit: 'izin', alpa: 'alpa' };

function kehadiranTanggal(tgl) {
  var hasil = { tanggal: tgl, hadir: 0, terlambat: 0, izin: 0, alpa: 0, belum: 0, nonaktif: 0, terjadwal: 0 };
  ambilData().operator.forEach(function (o) {
    var st = statusHari(o.id, tgl);
    if (KELOMPOK_HADIR[st]) { hasil[KELOMPOK_HADIR[st]]++; hasil.terjadwal++; }
    else if (st === 'belum') { hasil.belum++; hasil.terjadwal++; }
    else if (st === 'nonaktif') hasil.nonaktif++;
  });
  return hasil;
}

// 14 hari terakhir, tidak termasuk hari ini (hari ini belum selesai)
function kehadiranTerakhir(jumlahHari) {
  var hari = hariIni(), daftar = [];
  for (var i = jumlahHari; i >= 1; i--) daftar.push(kehadiranTanggal(tambahHari(hari, -i)));
  return daftar;
}

function ringkasanArmada() {
  var d = ambilData(), hasil = { siap: 0, rusak: 0, diperbaiki: 0, mati: 0, total: d.unit.length };
  d.unit.forEach(function (u) { if (hasil[u.status] !== undefined) hasil[u.status]++; });
  hasil.laporanAktif = d.kerusakan.filter(function (k) { return k.status !== 'selesai'; }).length;
  return hasil;
}

// rekap bulan berjalan untuk semua operator
function ringkasanBulan(bulan) {
  var total = { hadir: 0, terlambat: 0, izin: 0, sakit: 0, alpa: 0, akhirPekan: 0, terjadwal: 0 }, perOp = [];
  ambilData().operator.forEach(function (o) {
    var r = rekapBulan(o.id, bulan);
    Object.keys(total).forEach(function (k) { total[k] += r[k]; });
    perOp.push({ op: o, terlambat: r.terlambat, alpa: r.alpa });
  });
  var masuk = total.hadir + total.terlambat;
  total.persenHadir = total.terjadwal ? Math.round(masuk / total.terjadwal * 1000) / 10 : 0;
  total.seringTelat = perOp.filter(function (x) { return x.terlambat > 0; })
    .sort(function (a, b) { return b.terlambat - a.terlambat || b.alpa - a.alpa; }).slice(0, 5);
  return total;
}

// perkiraan gaji bulan berjalan, pakai kalkulator gaji punya fitur gaji
function perkiraanGaji(bulan) {
  try {
    var h = hitungGajiBulan(bulan, ambilData());
    return { ok: true, total: h.total, jumlahOperator: h.jumlahOperator };
  } catch (e) {
    return { ok: false, pesan: e.message };
  }
}

function gajiTerakhir() {
  var daftar = ambilData().gaji.slice().sort(function (a, b) { return a.bulan < b.bulan ? 1 : -1; });
  return daftar[0] || null;
}

// hal yang menunggu keputusan manajemen + hal yang perlu diawasi
function perluPerhatian() {
  var d = ambilData(), hari = hariIni(), daftar = [];
  var gajiMenunggu = d.gaji.filter(function (g) { return g.status === 'diajukan'; });
  gajiMenunggu.forEach(function (g) {
    daftar.push({ warna: 'biru', teks: 'Gaji ' + namaBulan(g.bulan) + ' menunggu persetujuan', detail: rupiah(g.total) + ' untuk ' + g.jumlahOperator + ' operator', tautan: 'persetujuan.html' });
  });
  var kerusakan = d.kerusakan.filter(function (k) { return k.status === 'diteruskan' || k.status === 'verifikasi'; });
  if (kerusakan.length) daftar.push({ warna: 'merah', teks: kerusakan.length + ' laporan kerusakan perlu keputusan', detail: kerusakan.map(function (k) { return k.unitId; }).join(', '), tautan: 'kerusakan.html' });
  var sioHabis = d.operator.filter(function (o) { return o.sio.sampai < hari; });
  var sioSegera = d.operator.filter(function (o) { return o.sio.sampai >= hari && selisihHari(hari, o.sio.sampai) <= d.kebijakan.peringatanSIO; });
  if (sioHabis.length) daftar.push({ warna: 'merah', teks: sioHabis.length + ' operator tidak bisa dijadwalkan karena SIO habis', detail: sioHabis.map(function (o) { return o.nama; }).join(', ') });
  if (sioSegera.length) daftar.push({ warna: 'kuning', teks: sioSegera.length + ' SIO habis dalam ' + d.kebijakan.peringatanSIO + ' hari', detail: sioSegera.map(function (o) { return o.nama + ' (' + tglPendek(o.sio.sampai) + ')'; }).join(', ') });
  var izin = d.izin.filter(function (i) { return i.status === 'menunggu'; });
  if (izin.length) daftar.push({ warna: 'abu', teks: izin.length + ' pengajuan izin menunggu Admin', detail: 'Diproses Admin, tidak perlu keputusanmu.' });
  return daftar;
}
