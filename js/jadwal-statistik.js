// angka ringkas jadwal satu bulan (dipakai halaman jadwal admin)

function statistikJadwal(bulan) {
  var d = ambilData(), tanggal = semuaTanggal(bulan), akhir = tanggal[tanggal.length - 1];
  var jadwal = d.jadwal[bulan];

  var sioPenuh = d.operator.filter(function (o) { return o.sio.sampai >= akhir; }).length;

  // berapa orang masuk tiap hari (termasuk cadangan)
  var perHari = tanggal.map(function (tgl) {
    return d.operator.filter(function (o) { return apakahKerja(jadwal[o.id][tgl]); }).length;
  });
  var total = perHari.reduce(function (a, b) { return a + b; }, 0);

  // shift lembur per operator yang bisa dijadwalkan
  var lemburTiapOrang = d.operator.filter(function (o) {
    return tanggal.some(function (tgl) { return jadwal[o.id][tgl] !== 'X'; });
  }).map(function (o) {
    return tanggal.filter(function (tgl) { return jadwalLembur(d, o.id, tgl); }).length;
  });

  var cadangan = 0;
  tanggal.forEach(function (tgl) { d.operator.forEach(function (o) { if (jadwal[o.id][tgl] === 'C') cadangan++; }); });

  return {
    sioPenuh: sioPenuh,
    jumlahOperator: d.operator.length,
    rataMasuk: total / tanggal.length,
    minMasuk: Math.min.apply(null, perHari),
    maksMasuk: Math.max.apply(null, perHari),
    minLembur: lemburTiapOrang.length ? Math.min.apply(null, lemburTiapOrang) : 0,
    maksLembur: lemburTiapOrang.length ? Math.max.apply(null, lemburTiapOrang) : 0,
    slotCadangan: cadangan
  };
}

// 34.4 -> "34,4"
function desimal(n) { return (Math.round(n * 10) / 10).toLocaleString('id-ID'); }
