const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// Jalankan skrip browser asli tanpa DOM, storage, atau ketergantungan tambahan.
const app = vm.createContext({ document: { addEventListener() {} } });
for (const file of ['js/umum.js', 'js/data.js', 'js/gaji.js']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), app, { filename: file });
}
const hitung = (d, bulan = '2026-11', acuan = '2026-12-10') => app.hitungGajiBulan(bulan, d, acuan);
function contoh(bulan = '2026-11') {
  const hari = Object.fromEntries(Array.from(app.semuaTanggal(bulan), t => [t, 'L']));
  return { operator: [{ id: 'OP001', nama: 'Budi', jenis: 'EXC' }], jadwal: { [bulan]: { OP001: hari } }, absen: [], izin: [],
    kebijakan: { upahHarian: 300000, pengaliLembur: 1.5, potonganTelat: 25, sakitDibayar: false } };
}
function masuk(d, tanggal, status = 'hadir', opId = 'OP001') {
  d.jadwal[tanggal.slice(0, 7)][opId][tanggal] = 'EXC-01';
  d.absen.push({ opId, tanggal, status });
}
function cuti(d, mulai, jenis = 'pribadi', status = 'disetujui', sampai = mulai) {
  d.jadwal[mulai.slice(0, 7)].OP001[mulai] = 'EXC-01';
  d.izin.push({ opId: 'OP001', mulai, sampai, jenis, status });
}

test('hari biasa dan akhir pekan dihitung terpisah; telat dipotong dari upah dasar', () => {
  const d = contoh();
  masuk(d, '2026-11-02'); masuk(d, '2026-11-03', 'terlambat');
  masuk(d, '2026-11-07'); masuk(d, '2026-11-08', 'terlambat');
  const r = hitung(d).rincian[0];
  assert.equal(r.hariBiasa, 2); assert.equal(r.hariAkhirPekan, 2); assert.equal(r.terlambat, 2);
  assert.equal(r.upahPokok, 600000); assert.equal(r.lembur, 900000); assert.equal(r.potongan, 150000);
  assert.equal(r.total, 1350000);
});

test('izin pribadi, sakit tanpa bayaran, dan alpa tidak dibayar; libur dan X bukan alpa', () => {
  const d = contoh(); cuti(d, '2026-11-02'); cuti(d, '2026-11-03', 'sakit');
  d.jadwal['2026-11'].OP001['2026-11-04'] = 'C'; d.jadwal['2026-11'].OP001['2026-11-05'] = 'X';
  const r = hitung(d).rincian[0];
  assert.equal(r.izin, 1); assert.equal(r.sakit, 1); assert.equal(r.alpa, 1);
  assert.equal(r.nonaktif, 1); assert.equal(r.libur, 26); assert.equal(r.tidakMasuk, 3); assert.equal(r.total, 0);
});

test('sakit dibayar pada hari kerja memakai upah dasar, termasuk akhir pekan tanpa pengali', () => {
  const d = contoh(); d.kebijakan.sakitDibayar = true;
  cuti(d, '2026-11-02', 'sakit'); cuti(d, '2026-11-07', 'sakit');
  const r = hitung(d).rincian[0];
  assert.equal(r.upahSakit, 600000); assert.equal(r.sakitDibayar, 2); assert.equal(r.lembur, 0);
  assert.equal(r.tidakMasuk, 0); assert.equal(r.total, 600000);
});

test('izin menunggu/ditolak tidak menggantikan absen dan izin pada hari libur tidak dibayar', () => {
  const d = contoh(); cuti(d, '2026-11-02', 'pribadi', 'menunggu'); masuk(d, '2026-11-02');
  cuti(d, '2026-11-03', 'sakit', 'ditolak'); masuk(d, '2026-11-03');
  cuti(d, '2026-11-07', 'sakit'); d.jadwal['2026-11'].OP001['2026-11-07'] = 'L'; d.kebijakan.sakitDibayar = true;
  assert.equal(hitung(d).total, 600000);
});

test('estimasi hanya sampai hari acuan; hari ini tanpa absen belum alpa; absen masa depan diabaikan', () => {
  const d = contoh('2026-12'); masuk(d, '2026-12-09'); masuk(d, '2026-12-11');
  d.jadwal['2026-12'].OP001['2026-12-10'] = 'EXC-01';
  const r = hitung(d, '2026-12', '2026-12-10');
  assert.equal(r.total, 300000); assert.equal(r.rincian[0].belum, 1); assert.equal(r.rincian[0].alpa, 0);
  assert.equal(r.selesai, false); assert.equal(r.dapatDiajukan, false); assert.equal(r.rincian[0].rincian.length, 10);
  masuk(d, '2026-12-10', 'terlambat'); assert.equal(hitung(d, '2026-12', '2026-12-10').total, 525000);
});

test('jadwal historis hilang/tidak valid membuat perhitungan parsial dan menghalangi pengajuan', () => {
  const d = contoh(); masuk(d, '2026-11-02'); delete d.jadwal['2026-11'].OP001['2026-11-02'];
  const r = hitung(d); assert.equal(r.total, 0); assert.equal(r.lengkap, false); assert.equal(r.dapatDiajukan, false);
  assert.equal(r.masalah[0].tanggal, '2026-11-02'); assert.equal(r.rincian[0].alpa, 0);
  d.jadwal = {}; assert.equal(hitung(d).masalah.length, 30);
});

test('izin disetujui yang bertumpuk atau bertentangan dengan absen tidak dibayar diam-diam', () => {
  const d = contoh(); cuti(d, '2026-11-02'); masuk(d, '2026-11-02');
  assert.equal(hitung(d).lengkap, false); assert.equal(hitung(d).total, 0);
  d.absen = []; cuti(d, '2026-11-02', 'sakit'); assert.equal(hitung(d).lengkap, false);
});

test('pembulatan rupiah harian konsisten dan kebijakan nol sah', () => {
  const d = contoh(); d.kebijakan.upahHarian = 300001; masuk(d, '2026-11-07', 'terlambat');
  assert.equal(hitung(d).total, 375002);
  d.kebijakan.upahHarian = 0; assert.equal(hitung(d).total, 0);
});

test('tahun kabisat, pergantian tahun, dan batas akhir bulan', () => {
  const d = contoh('2024-02'); masuk(d, '2024-02-29');
  assert.equal(hitung(d, '2024-02', '2024-03-01').rincian[0].rincian.length, 29);
  assert.equal(hitung(d, '2024-02', '2024-03-01').dapatDiajukan, true);
  const akhir = contoh('2026-12'); masuk(akhir, '2026-12-31');
  assert.equal(hitung(akhir, '2026-12', '2027-01-01').total, 300000);
  assert.equal(hitung(akhir, '2026-12', '2026-12-31').dapatDiajukan, false);
});

test('50 operator, jumlah baris, rincian harian dan komponen total saling cocok; data tidak berubah', () => {
  const d = contoh(); const jadwal = d.jadwal['2026-11'].OP001; d.operator = []; d.jadwal['2026-11'] = {};
  for (let i = 1; i <= 50; i++) {
    const id = 'OP' + String(i).padStart(3, '0'); d.operator.push({ id, nama: 'Operator ' + i, jenis: 'EXC' });
    d.jadwal['2026-11'][id] = { ...jadwal }; masuk(d, '2026-11-02', 'hadir', id); masuk(d, '2026-11-07', 'terlambat', id);
  }
  const sebelum = JSON.stringify(d), hasil = hitung(d);
  assert.equal(hasil.jumlahOperator, 50); assert.equal(hasil.total, 33750000); assert.equal(hasil.dapatDiajukan, true);
  for (const r of hasil.rincian) {
    assert.equal(r.total, r.upahPokok + r.lembur + r.upahSakit - r.potongan);
    assert.equal(r.total, r.rincian.reduce((n, h) => n + h.total, 0));
  }
  assert.equal(hasil.total, hasil.rincian.reduce((n, r) => n + r.total, 0));
  assert.equal(JSON.stringify(d), sebelum);
  hasil.kebijakan.upahHarian = 1; hasil.rincian[0].nama = 'Diubah'; assert.equal(JSON.stringify(d), sebelum);
});

test('input, kebijakan, nominal tidak aman, dan absen duplikat ditolak', () => {
  assert.throws(() => hitung(contoh(), '2026-13'), /tidak valid/);
  assert.throws(() => hitung(contoh(), '2026-11', '2026-02-30'), /tidak valid/);
  assert.throws(() => hitung(contoh(), '2027-01'), /belum dimulai/);
  assert.throws(() => hitung({}), /tidak lengkap/);
  for (const [key, value] of [['upahHarian', -1], ['pengaliLembur', NaN], ['potonganTelat', 101], ['sakitDibayar', 'false']]) {
    const d = contoh(); d.kebijakan[key] = value; assert.throws(() => hitung(d), /tidak valid/);
  }
  const besar = contoh(); besar.kebijakan.upahHarian = Number.MAX_SAFE_INTEGER; assert.throws(() => hitung(besar), /batas rupiah/);
  besar.kebijakan.pengaliLembur = 1; besar.kebijakan.potonganTelat = 0;
  masuk(besar, '2026-11-02'); masuk(besar, '2026-11-03'); assert.throws(() => hitung(besar), /batas rupiah/);
  const d = contoh(); masuk(d, '2026-11-02'); masuk(d, '2026-11-02'); assert.throws(() => hitung(d), /duplikat/);
  const kosong = contoh(); kosong.operator = []; assert.equal(hitung(kosong).dapatDiajukan, false);
});

test('data demo proyek yang sudah ditarik tetap lengkap, tanpa perubahan data/cache atau pembuatan payroll', () => {
  const hariAsli = app.hariIni;
  app.hariIni = () => '2026-12-10';
  try {
    const d = app.buatDataContoh(), sebelum = JSON.stringify(d), cache = app.dataSekarang;
    const lalu = hitung(d), berjalan = hitung(d, '2026-12');
    assert.equal(lalu.jumlahOperator, 50); assert.equal(lalu.dapatDiajukan, true);
    assert.equal(lalu.masalah.length, 0); assert.ok(lalu.total > 0);
    assert.equal(berjalan.jumlahOperator, 50); assert.equal(berjalan.dapatDiajukan, false);
    assert.equal(JSON.stringify(d), sebelum); assert.equal(app.dataSekarang, cache); assert.equal(d.gaji.length, 0);
  } finally { app.hariIni = hariAsli; }
});
