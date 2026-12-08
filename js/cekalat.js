// data laporan kerja harian: cek alat sebelum (awal) dan sesudah kerja (akhir)
// satu operator cuma punya satu laporan per hari

function laporanKerjaPada(opId, tanggal) {
  return ambilData().laporanKerja.find(function (l) { return l.opId === opId && l.tanggal === tanggal; }) || null;
}

// angka meter terakhir yang tercatat untuk unit itu
function meterTerakhir(unitId) {
  var unit = cariUnit(unitId);
  return unit ? unit.meter : 0;
}

// tahap cek alat hari ini buat operator:
// 'awal'    belum cek awal
// 'akhir'   sudah cek awal, belum cek akhir
// 'selesai' dua-duanya sudah
// 'tidakbisa' kalau belum absen / libur / cadangan / unit ga ada
function tahapCekAlat(opId) {
  var hari = hariIni(), sel = selJadwal(opId, hari), status = statusHari(opId, hari);
  var kerja = apakahKerja(sel) && status !== 'izin' && status !== 'sakit';
  if (!kerja || !absenPada(opId, hari) || sel === 'C' || !cariUnit(sel)) return 'tidakbisa';
  var lap = laporanKerjaPada(opId, hari);
  if (!lap) return 'awal';
  if (!lap.akhir) return 'akhir';
  return 'selesai';
}

// kenapa belum bisa cek alat, buat ditampilin ke operator
function alasanTidakBisaCek(opId) {
  var hari = hariIni(), sel = selJadwal(opId, hari), status = statusHari(opId, hari);
  if (status === 'izin' || status === 'sakit') return { teks: 'Kamu ' + labelStatus(status).toLowerCase() + ' hari ini, jadi tidak perlu cek alat.', link: 'hariini.html', tombol: 'Kembali ke Hari ini' };
  if (!apakahKerja(sel)) return { teks: 'Tidak ada jadwal kerja hari ini.', link: 'jadwal.html', tombol: 'Lihat jadwal' };
  if (!absenPada(opId, hari)) return { teks: 'Absen di pos kumpul dulu, baru cek alat.', link: 'absen.html', tombol: 'Absen sekarang' };
  if (sel === 'C') return { teks: 'Kamu cadangan hari ini dan belum dapat unit. Tunggu arahan Admin.', link: 'hariini.html', tombol: 'Kembali ke Hari ini' };
  return { teks: 'Unit untuk hari ini tidak ditemukan. Hubungi Admin.', link: 'hariini.html', tombol: 'Kembali ke Hari ini' };
}

// simpan cek awal. isi = { meter, foto, cek: { 'Oli mesin': { kondisi, ket }, ... } }
function simpanCekAwal(opId, unitId, isi) {
  var d = ambilData(), op = cariOperator(opId);
  var lap = {
    id: 'LK' + String(d.laporanKerja.length + 1).padStart(4, '0'),
    opId: opId, tanggal: hariIni(), unitId: unitId,
    awal: { jam: jamSekarang(), meter: isi.meter, foto: isi.foto, cek: isi.cek },
    akhir: null
  };
  d.laporanKerja.push(lap);
  cariUnit(unitId).meter = isi.meter;
  catat(op.nama, 'operator', 'Cek awal ' + unitId + ', meter ' + angka(isi.meter));
  var rusak = laporanDariTemuan(opId, unitId, isi.cek, 'awal', isi.foto);
  simpanData();
  return { laporan: lap, kerusakan: rusak };
}

function simpanCekAkhir(opId, isi) {
  var lap = laporanKerjaPada(opId, hariIni()), op = cariOperator(opId);
  lap.akhir = { jam: jamSekarang(), meter: isi.meter, foto: isi.foto, cek: isi.cek };
  cariUnit(lap.unitId).meter = isi.meter;
  catat(op.nama, 'operator', 'Cek akhir ' + lap.unitId + ', meter ' + angka(isi.meter) + ' (+' + angka(isi.meter - lap.awal.meter) + ')');
  var rusak = laporanDariTemuan(opId, lap.unitId, isi.cek, 'akhir', isi.foto);
  simpanData();
  return { laporan: lap, kerusakan: rusak };
}

// item yang kondisinya bukan "baik"
function ambilTemuan(cek) {
  return Object.keys(cek).filter(function (item) { return cek[item].kondisi !== 'baik'; }).map(function (item) {
    return { item: item, kondisi: cek[item].kondisi, ket: cek[item].ket };
  });
}
