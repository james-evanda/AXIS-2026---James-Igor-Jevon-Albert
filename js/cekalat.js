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

function cekUntukDisimpan(cek) {
  return Object.fromEntries(Object.entries(cek).map(function (entry) {
    var item = entry[0], hasil = entry[1];
    var catatan = Object.assign({}, hasil);
    delete catatan.foto;
    if (catatan.kondisi === 'hilang') catatan.ket = '';
    return [item, catatan];
  }));
}

// simpan cek awal. isi = { meter, foto, cek: { 'Oli mesin': { kondisi, ket }, ... } }
// dua-duanya dibaca ulang dari storage dan cuma sukses kalau tersimpan (lihat simpanAtomik di data.js)
function simpanCekAwal(opId, unitId, isi) {
  return simpanAtomik(function (d) {
    var op = cariOperator(opId);
    // tab lain bisa saja sudah kirim cek awal duluan
    if (laporanKerjaPada(opId, hariIni())) throw galatPengguna('Cek awal hari ini sudah tercatat. Muat ulang halaman.');
    var lap = {
      id: 'LK' + String(d.laporanKerja.length + 1).padStart(4, '0'),
      opId: opId, tanggal: hariIni(), unitId: unitId,
      awal: { jam: jamSekarang(), meter: isi.meter, foto: isi.foto, cek: cekUntukDisimpan(isi.cek) },
      akhir: null
    };
    d.laporanKerja.push(lap);
    cariUnit(unitId).meter = isi.meter;
    catat(op.nama, 'operator', 'Cek awal ' + unitId + ', meter ' + angka(isi.meter));
    var rusak = laporanDariTemuan(opId, unitId, lap.awal.cek, 'awal', isi.foto, isi.cek);
    return { laporan: lap, kerusakan: rusak };
  });
}

function simpanCekAkhir(opId, isi) {
  return simpanAtomik(function () {
    var lap = laporanKerjaPada(opId, hariIni()), op = cariOperator(opId);
    if (!lap) throw galatPengguna('Cek awal hari ini belum tercatat. Muat ulang halaman.');
    if (lap.akhir) throw galatPengguna('Cek akhir hari ini sudah tercatat. Muat ulang halaman.');
    lap.akhir = { jam: jamSekarang(), meter: isi.meter, foto: isi.foto, cek: cekUntukDisimpan(isi.cek) };
    cariUnit(lap.unitId).meter = isi.meter;
    catat(op.nama, 'operator', 'Cek akhir ' + lap.unitId + ', meter ' + angka(isi.meter) + ' (+' + angka(isi.meter - lap.awal.meter) + ')');
    var rusak = laporanDariTemuan(opId, lap.unitId, lap.akhir.cek, 'akhir', isi.foto, isi.cek);
    return { laporan: lap, kerusakan: rusak };
  });
}

// item yang kondisinya bukan "baik"
function ambilTemuan(cek) {
  return Object.keys(cek).filter(function (item) { return cek[item].kondisi !== 'baik'; }).map(function (item) {
    return { item: item, kondisi: cek[item].kondisi, ket: cek[item].ket };
  });
}
