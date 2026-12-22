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
function tandaiLembur(d, tanggal, opId = 'OP001') {
  const tanda = d.lemburJadwal ||= {};
  (tanda[opId] ||= {})[tanggal] = true;
}

test('lembur mengikuti penandaan shift pada hari apa pun; telat dipotong dari upah dasar', () => {
  const d = contoh();
  masuk(d, '2026-11-02'); masuk(d, '2026-11-03', 'terlambat');
  masuk(d, '2026-11-07'); masuk(d, '2026-11-08', 'terlambat');
  const biasa = hitung(d).rincian[0];
  assert.equal(biasa.hariBiasa, 4); assert.equal(biasa.hariLembur, 0);
  assert.equal(biasa.rincian.find(h => h.tanggal === '2026-11-07').penghasilan, 300000);
  assert.equal(biasa.rincian.find(h => h.tanggal === '2026-11-08').penghasilan, 300000);
  tandaiLembur(d, '2026-11-02'); tandaiLembur(d, '2026-11-08');
  const r = hitung(d).rincian[0];
  assert.equal(r.hariBiasa, 2); assert.equal(r.hariLembur, 2); assert.equal(r.terlambat, 2);
  assert.equal(r.upahPokok, 600000); assert.equal(r.lembur, 900000); assert.equal(r.potongan, 150000);
  assert.equal(r.total, 1350000);
  assert.equal(r.rincian.find(h => h.tanggal === '2026-11-02').penghasilan, 450000);
  assert.equal(r.rincian.find(h => h.tanggal === '2026-11-08').penghasilan, 450000);
  tandaiLembur(d, '2026-11-07');
  assert.equal(hitung(d).rincian[0].rincian.find(h => h.tanggal === '2026-11-07').penghasilan, 450000);
});

test('izin pribadi, sakit tanpa bayaran, dan alpa tidak dibayar; libur dan X bukan alpa', () => {
  const d = contoh(); cuti(d, '2026-11-02'); cuti(d, '2026-11-03', 'sakit');
  d.jadwal['2026-11'].OP001['2026-11-04'] = 'C'; d.jadwal['2026-11'].OP001['2026-11-05'] = 'X';
  const r = hitung(d).rincian[0];
  assert.equal(r.izin, 1); assert.equal(r.sakit, 1); assert.equal(r.alpa, 1);
  assert.equal(r.nonaktif, 1); assert.equal(r.libur, 26); assert.equal(r.tidakMasuk, 3); assert.equal(r.total, 0);
});

test('sakit dibayar pada shift biasa atau shift lembur tetap memakai upah dasar', () => {
  const d = contoh(); d.kebijakan.sakitDibayar = true;
  cuti(d, '2026-11-02', 'sakit'); cuti(d, '2026-11-07', 'sakit');
  tandaiLembur(d, '2026-11-07');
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
  tandaiLembur(d, '2026-11-07');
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
    tandaiLembur(d, '2026-11-07', id);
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

function pengajuan() {
  const d = contoh(); masuk(d, '2026-11-02');
  Object.assign(d, { gaji: [], audit: [], akun: { admin: { id: 'ADM01', nama: 'Rina' }, manajemen: { id: 'MGR01', nama: 'Hendra' } } });
  const state = { raw: JSON.stringify(d), gagal: false, writes: 0, sesi: { id: 'ADM01', peran: 'admin' } };
  const ctx = vm.createContext({ document: { addEventListener() {} }, localStorage: {
    getItem(key) { return key === 'albera:sesi' ? JSON.stringify(state.sesi) : state.raw; },
    setItem(key, value) { if (state.gagal) throw new Error('full'); state.raw = value; state.writes++; }
  } });
  for (const file of ['js/umum.js', 'js/data.js', 'js/gaji.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), ctx);
  ctx.hariIni = () => '2026-12-10';
  const ditinjau = JSON.stringify(ctx.hitungGajiBulan('2026-11', d));
  return { ctx, state, ditinjau, kirim: () => ctx.ajukanGajiBulan('2026-11', 'ADM01', ditinjau) };
}

test('pengajuan menyimpan snapshot, metadata, riwayat dan satu audit dalam satu write', () => {
  const e = pengajuan(), r = e.kirim(), simpan = JSON.parse(e.state.raw);
  assert.equal(e.state.writes, 1); assert.equal(simpan.gaji.length, 1); assert.equal(simpan.audit.length, 1);
  assert.equal(r.status, 'diajukan'); assert.equal(r.total, 300000); assert.equal(r.revisi, 1);
  assert.equal(r.diajukanOleh.id, 'ADM01'); assert.equal(r.diajukanOleh.nama, 'Rina');
  assert.ok(r.diajukan > 0); assert.equal(r.diputus, null); assert.equal(r.dibayar, null);
  assert.equal(r.riwayat.length, 1); assert.match(simpan.audit[0].teks, /GJ-2026-11/);
  simpan.operator[0].nama = 'Diubah'; simpan.kebijakan.upahHarian = 1; simpan.absen = [];
  assert.equal(simpan.gaji[0].rincian[0].nama, 'Budi'); assert.equal(simpan.gaji[0].kebijakan.upahHarian, 300000);
  assert.equal(simpan.gaji[0].total, 300000);
});

test('snapshot lembur lama tetap bisa disetujui dan dibayar tanpa perhitungan ulang', () => {
  const e = pengajuan(), d = JSON.parse(e.state.raw);
  masuk(d, '2026-11-07');
  tandaiLembur(d, '2026-11-07');
  e.state.raw = JSON.stringify(d);
  const pratinjau = JSON.stringify(e.ctx.hitungGajiBulan('2026-11', d));
  const baru = e.ctx.ajukanGajiBulan('2026-11', 'ADM01', pratinjau);
  const lama = JSON.parse(JSON.stringify(baru));
  for (const r of [lama.ringkasan, ...lama.rincian]) {
    r.hariAkhirPekan = r.hariLembur;
    delete r.hariLembur;
  }
  const simpan = JSON.parse(e.state.raw);
  simpan.gaji = [lama];
  delete simpan.lemburJadwal;
  e.state.raw = JSON.stringify(simpan);
  assert.equal(e.ctx.hitungGajiBulan('2026-11', simpan).total, 600000);
  e.state.sesi = { id: 'MGR01', peran: 'manajemen' };
  const setuju = e.ctx.setujuiGajiBulan('2026-11', 'MGR01', JSON.stringify(lama));
  e.state.sesi = { id: 'ADM01', peran: 'admin' };
  const dibayar = e.ctx.tandaiGajiDibayar('2026-11', 'ADM01', JSON.stringify(setuju));
  assert.equal(dibayar.total, 750000);
  assert.deepEqual(JSON.parse(JSON.stringify(dibayar.ringkasan)), lama.ringkasan);
  assert.deepEqual(JSON.parse(JSON.stringify(dibayar.rincian)), lama.rincian);
});

test('tarif posisi efektif per tanggal berlaku untuk upah, lembur, potongan dan sakit; snapshot tetap terkunci', () => {
  const e = pengajuan(), d = JSON.parse(e.state.raw);
  masuk(d, '2026-11-03'); masuk(d, '2026-11-04', 'terlambat');
  tandaiLembur(d, '2026-11-04');
  cuti(d, '2026-11-05', 'sakit');
  d.kebijakan.sakitDibayar = true;
  d.tarifHarian = [
    { divisiId: 'OPERASIONAL', posisiKerjaId: 'OP-EXC', mulai: '2026-11-03', upahHarian: 320000 },
    { divisiId: 'OPERASIONAL', posisiKerjaId: 'OP-EXC', mulai: '2026-11-04', upahHarian: 360000 },
  ];
  e.state.raw = JSON.stringify(d);
  const hitungan = e.ctx.hitungGajiBulan('2026-11', d), r = hitungan.rincian[0];
  assert.equal(r.posisiKerja, 'Operator Excavator');
  assert.equal(r.divisi, 'Operasional');
  assert.equal(r.upahPokok, 620000);
  assert.equal(r.lembur, 540000);
  assert.equal(r.potongan, 90000);
  assert.equal(r.upahSakit, 360000);
  assert.equal(r.rincian[1].tarifMulai, null);
  assert.equal(r.rincian[2].upahHarian, 320000);
  const rincian = e.ctx.tampilRincianTarifGaji(r, hitungan.kebijakan);
  assert.match(rincian, /Operasional.*Operator Excavator.*Hari kerja dibayar.*3 hari/);
  assert.match(rincian, /Rp300\.000.*tarif umum.*Rp320\.000.*3 Nov.*Rp360\.000.*2 hari/);
  const historis = e.ctx.tampilRincianTarifGaji({ hariBiasa: 2, hariAkhirPekan: 1 }, hitungan.kebijakan);
  assert.match(historis, /Belum tercatat.*3 hari.*Rp300\.000 · tarif umum tersimpan/);
  const tinjau = JSON.stringify(hitungan);
  d.tarifHarian[1].upahHarian = 380000;
  e.state.raw = JSON.stringify(d);
  assert.throws(() => e.ctx.ajukanGajiBulan('2026-11', 'ADM01', tinjau), /Rekap berubah/);
  d.tarifHarian[1].upahHarian = 360000;
  e.state.raw = JSON.stringify(d);
  const diajukan = e.ctx.ajukanGajiBulan('2026-11', 'ADM01', tinjau);
  const tersimpan = JSON.parse(e.state.raw);
  tersimpan.tarifHarian[1].upahHarian = 400000;
  e.state.raw = JSON.stringify(tersimpan);
  e.state.sesi = { id: 'MGR01', peran: 'manajemen' };
  const setuju = e.ctx.setujuiGajiBulan('2026-11', 'MGR01', JSON.stringify(diajukan));
  e.state.sesi = { id: 'ADM01', peran: 'admin' };
  const dibayar = e.ctx.tandaiGajiDibayar('2026-11', 'ADM01', JSON.stringify(setuju));
  assert.equal(dibayar.total, 1430000);
  assert.deepEqual(dibayar.rincian, diajukan.rincian);
});

test('pengajuan tidak menduplikasi atau menimpa bulan tersimpan pada status apa pun', () => {
  for (const status of ['dihitung', 'diajukan', 'disetujui', 'ditolak', 'dibayar']) {
    const e = pengajuan(), d = JSON.parse(e.state.raw); d.gaji.push({ bulan: '2026-11', status }); e.state.raw = JSON.stringify(d);
    const sebelum = e.state.raw; assert.throws(e.kirim, /sudah tersimpan/); assert.equal(e.state.raw, sebelum); assert.equal(e.state.writes, 0);
  }
});

test('perubahan kebijakan atau identitas setelah peninjauan perlu konfirmasi ulang', () => {
  for (const ubah of [d => { d.kebijakan.upahHarian = 200000; }, d => { d.operator[0].nama = 'Nama baru'; }, d => { d.absen[0].status = 'terlambat'; }]) {
    const e = pengajuan(), d = JSON.parse(e.state.raw); ubah(d); e.state.raw = JSON.stringify(d);
    assert.throws(e.kirim, /Rekap berubah/); assert.equal(e.state.writes, 0);
  }
});

test('pengajuan memeriksa bulan selesai, kelengkapan, izin Admin, dan data rusak', () => {
  const e = pengajuan();
  assert.throws(() => e.ctx.ajukanGajiBulan('2026-12', 'ADM01', ''), /setelah bulan/);
  assert.throws(() => e.ctx.ajukanGajiBulan('2027-01', 'ADM01', ''), /belum dimulai/);
  assert.throws(() => e.ctx.ajukanGajiBulan('2026-11', 'OP001', e.ditinjau), /Sesi Admin/);
  let d = JSON.parse(e.state.raw); delete d.jadwal['2026-11']; e.state.raw = JSON.stringify(d);
  assert.throws(e.kirim, /belum lengkap/);
  e.state.raw = 'broken'; assert.throws(e.kirim, /tidak dapat dibaca/); assert.equal(e.state.raw, 'broken');
  assert.equal(e.state.writes, 0);
});

test('write gagal mengembalikan cache tanpa payroll atau audit parsial, lalu dapat dicoba lagi', () => {
  const e = pengajuan(), sebelum = e.state.raw; e.state.gagal = true;
  assert.throws(e.kirim, /belum tersimpan/); assert.equal(e.state.raw, sebelum);
  assert.equal(e.ctx.dataSekarang.gaji.length, 0); assert.equal(e.ctx.dataSekarang.audit.length, 0);
  e.state.gagal = false; e.kirim(); assert.equal(e.state.writes, 1);
  assert.throws(e.kirim, /sudah tersimpan/); assert.equal(e.state.writes, 1);
});

function persetujuan() {
  const e = pengajuan(), g = e.kirim();
  e.state.sesi = { id: 'MGR01', peran: 'manajemen' };
  e.snapshot = JSON.stringify(g);
  e.setujui = () => e.ctx.setujuiGajiBulan('2026-11', 'MGR01', e.snapshot);
  return e;
}

test('persetujuan memakai snapshot, mencatat keputusan, dan tidak menandai dibayar', () => {
  const e = persetujuan(), d = JSON.parse(e.state.raw), awal = JSON.parse(e.snapshot);
  d.kebijakan.upahHarian = 1; d.operator = []; d.absen = []; e.state.raw = JSON.stringify(d);
  const hasil = e.setujui(), simpan = JSON.parse(e.state.raw);
  assert.equal(hasil.status, 'disetujui'); assert.ok(hasil.diputus > 0); assert.equal(hasil.diputusOleh.id, 'MGR01');
  assert.equal(hasil.dibayar, null); assert.equal(simpan.audit.length, 2); assert.equal(hasil.riwayat.length, 2);
  assert.equal(e.state.writes, 2);
  for (const key of ['rincian', 'ringkasan', 'kebijakan', 'total', 'diajukan', 'diajukanOleh']) assert.equal(JSON.stringify(hasil[key]), JSON.stringify(awal[key]));
  assert.equal(simpan.operator.length, 0);
});

test('persetujuan memeriksa peran, akun Manajemen, dan status pengajuan terbaru', () => {
  const e = persetujuan(); e.state.sesi = { id: 'ADM01', peran: 'admin' };
  assert.throws(e.setujui, /Sesi Manajemen/);
  e.state.sesi = { id: 'MGR01', peran: 'manajemen' };
  let d = JSON.parse(e.state.raw); d.akun.manajemen.id = 'OTHER'; e.state.raw = JSON.stringify(d);
  assert.throws(e.setujui, /tidak berwenang/);
  for (const status of ['dihitung', 'ditolak', 'disetujui', 'dibayar']) {
    const kasus = persetujuan(), data = JSON.parse(kasus.state.raw); data.gaji[0].status = status; kasus.state.raw = JSON.stringify(data);
    assert.throws(kasus.setujui, /sudah berubah/); assert.equal(kasus.state.writes, 1);
  }
});

test('snapshot berubah, rincian salah, atau bulan duplikat tidak bisa disetujui', () => {
  const e = persetujuan(), d = JSON.parse(e.state.raw); d.gaji[0].revisi = 2; e.state.raw = JSON.stringify(d);
  assert.throws(e.setujui, /berubah sejak ditinjau/);
  const rusak = persetujuan(), data = JSON.parse(rusak.state.raw); data.gaji[0].rincian[0].total++; rusak.state.raw = JSON.stringify(data);
  assert.throws(rusak.setujui, /tidak valid/);
  const duplikat = persetujuan(), dua = JSON.parse(duplikat.state.raw); dua.gaji.push(dua.gaji[0]); duplikat.state.raw = JSON.stringify(dua);
  assert.throws(duplikat.setujui, /sudah berubah/);
});

test('gagal menyimpan keputusan memulihkan status, riwayat dan audit; retry hanya sekali', () => {
  const e = persetujuan(), sebelum = e.state.raw; e.state.gagal = true;
  assert.throws(e.setujui, /belum tersimpan/); assert.equal(e.state.raw, sebelum);
  assert.equal(e.ctx.dataSekarang.gaji[0].status, 'diajukan'); assert.equal(e.ctx.dataSekarang.gaji[0].diputus, null);
  assert.equal(e.ctx.dataSekarang.gaji[0].riwayat.length, 1); assert.equal(e.ctx.dataSekarang.audit.length, 1);
  e.state.gagal = false; e.setujui(); assert.throws(e.setujui, /sudah berubah/); assert.equal(e.state.writes, 2);
});

test('persetujuan tidak mereset penyimpanan rusak atau menerima snapshot kosong', () => {
  const e = persetujuan(); e.state.raw = 'broken'; assert.throws(e.setujui, /tidak dapat dibaca/); assert.equal(e.state.raw, 'broken');
  const kosong = persetujuan(); assert.throws(() => kosong.ctx.setujuiGajiBulan('2026-11', 'MGR01', ''), /berubah sejak ditinjau/);
});

test('penolakan wajib catatan terpangkas, tanpa keputusan atau write untuk isian tidak valid', () => {
  for (const catatan of ['', '    ', ' a ', null, 123]) {
    const e = persetujuan(), sebelum = e.state.raw;
    assert.throws(() => e.ctx.tolakGajiBulan('2026-11', 'MGR01', e.snapshot, catatan), /minimal 5 karakter/);
    assert.equal(e.state.raw, sebelum); assert.equal(e.state.writes, 1);
  }
});

test('penolakan mencatat keputusan dan alasan sambil menjaga semua angka pengajuan', () => {
  const e = persetujuan(), awal = JSON.parse(e.snapshot);
  const g = e.ctx.tolakGajiBulan('2026-11', 'MGR01', e.snapshot, '  Periksa absensi tanggal 2.  ');
  assert.equal(g.status, 'ditolak'); assert.equal(g.catatan, 'Periksa absensi tanggal 2.');
  assert.ok(g.diputus > 0); assert.equal(g.diputusOleh.id, 'MGR01'); assert.equal(g.dibayar, null);
  assert.equal(g.revisi, awal.revisi); assert.equal(g.riwayat.length, 2);
  assert.match(g.riwayat[1].teks, /Periksa absensi tanggal 2/);
  const data = JSON.parse(e.state.raw); assert.equal(data.audit.length, 2); assert.match(data.audit[0].teks, /Menolak gaji/);
  assert.match(data.audit[0].teks, /Periksa absensi tanggal 2/);
  for (const key of ['rincian', 'ringkasan', 'kebijakan', 'total', 'diajukan', 'diajukanOleh']) assert.equal(JSON.stringify(g[key]), JSON.stringify(awal[key]));
  assert.throws(() => e.ctx.tolakGajiBulan('2026-11', 'MGR01', e.snapshot, 'Catatan kedua'), /sudah berubah/);
  assert.equal(e.state.writes, 2);
});

test('penolakan memeriksa sesi dan menandai snapshot atau status yang berubah', () => {
  const e = persetujuan(); e.state.sesi = { id: 'ADM01', peran: 'admin' };
  assert.throws(() => e.ctx.tolakGajiBulan('2026-11', 'MGR01', e.snapshot, 'Catatan valid'), /Sesi Manajemen/);
  for (const status of ['dihitung', 'disetujui', 'dibayar', 'ditolak']) {
    const kasus = persetujuan(), d = JSON.parse(kasus.state.raw); d.gaji[0].status = status; kasus.state.raw = JSON.stringify(d);
    assert.throws(() => kasus.ctx.tolakGajiBulan('2026-11', 'MGR01', kasus.snapshot, 'Catatan valid'), err => err.gajiBerubah === true);
    assert.equal(kasus.state.writes, 1);
  }
  const beda = persetujuan(), d = JSON.parse(beda.state.raw); d.gaji[0].revisi++; beda.state.raw = JSON.stringify(d);
  assert.throws(() => beda.ctx.tolakGajiBulan('2026-11', 'MGR01', beda.snapshot, 'Catatan valid'), err => err.gajiBerubah === true);
});

test('penolakan gagal simpan tidak meninggalkan catatan, keputusan, riwayat atau audit parsial', () => {
  const e = persetujuan(), sebelum = e.state.raw; e.state.gagal = true;
  assert.throws(() => e.ctx.tolakGajiBulan('2026-11', 'MGR01', e.snapshot, 'Periksa kembali rekap'), /belum tersimpan/);
  assert.equal(e.state.raw, sebelum); assert.equal(e.ctx.dataSekarang.gaji[0].status, 'diajukan');
  assert.equal(e.ctx.dataSekarang.gaji[0].catatan, ''); assert.equal(e.ctx.dataSekarang.gaji[0].diputus, null);
  assert.equal(e.ctx.dataSekarang.gaji[0].riwayat.length, 1); assert.equal(e.ctx.dataSekarang.audit.length, 1);
  e.state.gagal = false; e.ctx.tolakGajiBulan('2026-11', 'MGR01', e.snapshot, 'Periksa kembali rekap');
  assert.equal(e.state.writes, 2);
});

function revisiGaji() {
  const e = persetujuan();
  e.ctx.tolakGajiBulan('2026-11', 'MGR01', e.snapshot, 'Periksa absensi tanggal 2.');
  e.state.sesi = { id: 'ADM01', peran: 'admin' };
  e.lama = JSON.parse(e.state.raw).gaji[0];
  e.preview = () => e.ctx.siapkanRevisiGaji('2026-11', 'ADM01');
  e.ulang = p => e.ctx.ajukanUlangGajiBulan('2026-11', 'ADM01', JSON.stringify(p.hasil), p.sebelumnya);
  return e;
}

test('pratinjau revisi memakai data terbaru tanpa mengubah gaji ditolak atau audit', () => {
  const e = revisiGaji(), d = JSON.parse(e.state.raw); d.kebijakan.upahHarian = 200000; e.state.raw = JSON.stringify(d);
  const sebelum = e.state.raw, p = e.preview();
  assert.equal(p.hasil.total, 200000); assert.equal(JSON.parse(p.sebelumnya).total, 300000);
  assert.equal(e.state.raw, sebelum); assert.equal(e.state.writes, 2);
});

test('pengajuan ulang mengarsipkan revisi ditolak lengkap dan menghapus keputusan aktif', () => {
  const e = revisiGaji(), d = JSON.parse(e.state.raw); d.kebijakan.upahHarian = 200000; d.operator[0].nama = 'Budi Baru'; e.state.raw = JSON.stringify(d);
  const hasil = e.ulang(e.preview());
  assert.equal(hasil.status, 'diajukan'); assert.equal(hasil.revisi, 2); assert.equal(hasil.total, 200000);
  assert.equal(hasil.rincian[0].nama, 'Budi Baru'); assert.equal(hasil.id, e.lama.id); assert.equal(hasil.dibuat, e.lama.dibuat);
  assert.equal(hasil.catatan, ''); assert.equal(hasil.diputus, null); assert.equal(hasil.diputusOleh, null); assert.equal(hasil.dibayar, null);
  assert.equal(JSON.stringify(hasil.arsipRevisi[0]), JSON.stringify(e.lama));
  assert.equal(hasil.riwayat.length, 3); assert.equal(JSON.parse(e.state.raw).audit.length, 3);
  assert.equal(JSON.parse(e.state.raw).gaji.length, 1);
});

test('revisi berulang mempertahankan arsip berurutan tanpa arsip bersarang', () => {
  const e = revisiGaji(); e.ulang(e.preview()); e.state.sesi = { id: 'MGR01', peran: 'manajemen' };
  const g = JSON.parse(e.state.raw).gaji[0]; e.ctx.tolakGajiBulan('2026-11', 'MGR01', JSON.stringify(g), 'Periksa rincian sekali lagi.');
  e.state.sesi = { id: 'ADM01', peran: 'admin' }; const hasil = e.ulang(e.preview());
  assert.equal(hasil.revisi, 3); assert.equal(hasil.arsipRevisi.length, 2);
  assert.equal(hasil.arsipRevisi[0].revisi, 1); assert.equal(hasil.arsipRevisi[1].revisi, 2);
  assert.equal(hasil.arsipRevisi[1].arsipRevisi, undefined);
});

test('sumber atau penolakan berubah setelah preview harus ditinjau ulang', () => {
  const e = revisiGaji(), p = e.preview(), d = JSON.parse(e.state.raw); d.kebijakan.upahHarian = 200000; e.state.raw = JSON.stringify(d);
  assert.throws(() => e.ulang(p), /Perhitungan berubah/);
  const lain = revisiGaji(), q = lain.preview(), data = JSON.parse(lain.state.raw); data.gaji[0].catatan = 'Catatan terbaru.'; lain.state.raw = JSON.stringify(data);
  assert.throws(() => lain.ulang(q), /Revisi gaji berubah/);
  assert.equal(e.state.writes, 2); assert.equal(lain.state.writes, 2);
});

test('revisi membatasi status/peran, memblokir data parsial, dan memulihkan kegagalan simpan', () => {
  for (const status of ['diajukan', 'disetujui', 'dibayar', 'dihitung']) {
    const e = revisiGaji(), d = JSON.parse(e.state.raw); d.gaji[0].status = status; e.state.raw = JSON.stringify(d);
    assert.throws(e.preview, /Hanya gaji ditolak/); assert.equal(e.state.writes, 2);
  }
  const salah = revisiGaji(); salah.state.sesi = { id: 'MGR01', peran: 'manajemen' }; assert.throws(salah.preview, /Sesi Admin/);
  const parsial = revisiGaji(), d = JSON.parse(parsial.state.raw); delete d.jadwal['2026-11']; parsial.state.raw = JSON.stringify(d);
  const p = parsial.preview(); assert.equal(p.hasil.lengkap, false); assert.throws(() => parsial.ulang(p), /belum lengkap/);
  const e = revisiGaji(), q = e.preview(), sebelum = e.state.raw; e.state.gagal = true;
  assert.throws(() => e.ulang(q), /belum tersimpan/); assert.equal(e.state.raw, sebelum);
  assert.equal(e.ctx.dataSekarang.gaji[0].status, 'ditolak'); assert.equal(e.ctx.dataSekarang.gaji[0].arsipRevisi, undefined);
  assert.equal(e.ctx.dataSekarang.audit.length, 2); e.state.gagal = false; e.ulang(q); assert.equal(e.state.writes, 3);
});

function pembayaranGaji() {
  const e = persetujuan(); e.setujui();
  e.state.sesi = { id: 'ADM01', peran: 'admin' };
  e.disetujui = JSON.stringify(JSON.parse(e.state.raw).gaji[0]);
  e.bayar = () => e.ctx.tandaiGajiDibayar('2026-11', 'ADM01', e.disetujui);
  return e;
}

test('pembayaran mencatat waktu, Admin, riwayat, dan audit tanpa mengubah snapshot disetujui', () => {
  const e = pembayaranGaji(), awal = JSON.parse(e.disetujui), hasil = e.bayar(), data = JSON.parse(e.state.raw);
  assert.equal(hasil.status, 'dibayar'); assert.ok(hasil.dibayar > 0); assert.equal(hasil.dibayarOleh.id, 'ADM01');
  assert.equal(hasil.dibayarOleh.nama, 'Rina'); assert.equal(hasil.riwayat.length, 3);
  assert.equal(data.audit.length, 3); assert.match(data.audit[0].teks, /sudah dibayar/); assert.equal(e.state.writes, 3);
  for (const key of ['rincian', 'ringkasan', 'kebijakan', 'total', 'revisi', 'diajukan', 'diputus', 'diputusOleh']) assert.equal(JSON.stringify(hasil[key]), JSON.stringify(awal[key]));
  assert.throws(e.bayar, /Hanya gaji disetujui/); assert.equal(e.state.writes, 3);
});

test('pembayaran hanya untuk Admin dan status disetujui dengan persetujuan lengkap', () => {
  const e = pembayaranGaji(); e.state.sesi = { id: 'MGR01', peran: 'manajemen' }; assert.throws(e.bayar, /Sesi Admin/);
  for (const status of ['dihitung', 'diajukan', 'ditolak', 'dibayar']) {
    const kasus = pembayaranGaji(), d = JSON.parse(kasus.state.raw); d.gaji[0].status = status; kasus.state.raw = JSON.stringify(d);
    assert.throws(kasus.bayar, /Hanya gaji disetujui/); assert.equal(kasus.state.writes, 2);
  }
  const rusak = pembayaranGaji(), d = JSON.parse(rusak.state.raw); d.gaji[0].diputusOleh = null; rusak.state.raw = JSON.stringify(d);
  assert.throws(rusak.bayar, /persetujuan.*tidak valid/);
  const akun = pembayaranGaji(), a = JSON.parse(akun.state.raw); a.akun.admin.id = 'OTHER'; akun.state.raw = JSON.stringify(a);
  assert.throws(akun.bayar, /tidak berwenang/);
});

test('pembayaran menolak revisi berubah dan kerusakan data; perubahan sumber tidak menghitung ulang', () => {
  const e = pembayaranGaji(), d = JSON.parse(e.state.raw); d.gaji[0].revisi++; e.state.raw = JSON.stringify(d);
  assert.throws(e.bayar, /berubah sejak ditinjau/);
  const sumber = pembayaranGaji(), data = JSON.parse(sumber.state.raw); data.kebijakan.upahHarian = 1; data.absen = []; sumber.state.raw = JSON.stringify(data);
  assert.equal(sumber.bayar().total, JSON.parse(sumber.disetujui).total);
  const rusak = pembayaranGaji(); rusak.state.raw = 'broken'; assert.throws(rusak.bayar, /tidak dapat dibaca/); assert.equal(rusak.state.raw, 'broken');
});

test('kegagalan menyimpan pembayaran memulihkan status, waktu, riwayat dan audit; retry aman', () => {
  const e = pembayaranGaji(), sebelum = e.state.raw; e.state.gagal = true;
  assert.throws(e.bayar, /belum tersimpan/); assert.equal(e.state.raw, sebelum);
  assert.equal(e.ctx.dataSekarang.gaji[0].status, 'disetujui'); assert.equal(e.ctx.dataSekarang.gaji[0].dibayar, null);
  assert.equal(e.ctx.dataSekarang.gaji[0].dibayarOleh, undefined); assert.equal(e.ctx.dataSekarang.gaji[0].riwayat.length, 2);
  assert.equal(e.ctx.dataSekarang.audit.length, 2); e.state.gagal = false; e.bayar(); assert.equal(e.state.writes, 3);
});

test('pembayaran revisi yang disetujui mempertahankan seluruh arsip revisi ditolak', () => {
  const e = revisiGaji(); e.ulang(e.preview()); e.state.sesi = { id: 'MGR01', peran: 'manajemen' };
  const g = JSON.parse(e.state.raw).gaji[0]; e.ctx.setujuiGajiBulan('2026-11', 'MGR01', JSON.stringify(g));
  e.state.sesi = { id: 'ADM01', peran: 'admin' }; const siap = JSON.parse(e.state.raw).gaji[0];
  const hasil = e.ctx.tandaiGajiDibayar('2026-11', 'ADM01', JSON.stringify(siap));
  assert.equal(hasil.status, 'dibayar'); assert.equal(hasil.revisi, 2);
  assert.equal(JSON.stringify(hasil.arsipRevisi), JSON.stringify(siap.arsipRevisi));
});

test('alur lengkap pengajuan, penolakan, koreksi absensi, revisi, persetujuan dan pembayaran', () => {
  const e = pengajuan(), d = JSON.parse(e.state.raw);
  d.operator[0].sio = { nomor: 'SIO/EXC/2026/1001', sampai: '2027-12-31' };
  d.ajuanSIO = [{ id: 'AS001', opId: 'OP001', status: 'menunggu' }];
  d.izin = [{ id: 'IZ001', opId: 'OP001', jenis: 'pribadi', mulai: '2026-12-20', sampai: '2026-12-20', status: 'menunggu' }];
  d.unit = [{ id: 'EXC-01', status: 'siap' }]; d.kerusakan = []; d.laporanKerja = [];
  e.state.raw = JSON.stringify(d);
  const bidang = ['operator', 'jadwal', 'izin', 'ajuanSIO', 'unit', 'kerusakan', 'laporanKerja', 'kebijakan'];
  function sumberTetap() {
    const data = JSON.parse(e.state.raw);
    for (const key of bidang) assert.equal(JSON.stringify(data[key]), JSON.stringify(d[key]), key);
  }
  let g = e.kirim(); sumberTetap();
  e.state.sesi = { id: 'MGR01', peran: 'manajemen' };
  g = e.ctx.tolakGajiBulan('2026-11', 'MGR01', JSON.stringify(g), 'Periksa jam masuk tanggal 2.'); sumberTetap();
  const ditolak = JSON.parse(JSON.stringify(g)), koreksi = JSON.parse(e.state.raw);
  koreksi.absen[0].status = 'terlambat'; e.state.raw = JSON.stringify(koreksi);
  e.state.sesi = { id: 'ADM01', peran: 'admin' };
  const sebelum = e.state.raw, preview = e.ctx.siapkanRevisiGaji('2026-11', 'ADM01');
  assert.equal(e.state.raw, sebelum); assert.equal(preview.hasil.total, 225000);
  g = e.ctx.ajukanUlangGajiBulan('2026-11', 'ADM01', JSON.stringify(preview.hasil), preview.sebelumnya); sumberTetap();
  e.state.sesi = { id: 'MGR01', peran: 'manajemen' };
  g = e.ctx.setujuiGajiBulan('2026-11', 'MGR01', JSON.stringify(g)); sumberTetap();
  e.state.sesi = { id: 'ADM01', peran: 'admin' };
  g = e.ctx.tandaiGajiDibayar('2026-11', 'ADM01', JSON.stringify(g)); sumberTetap();
  const simpan = JSON.parse(e.state.raw);
  assert.equal(g.status, 'dibayar'); assert.equal(g.total, 225000); assert.equal(g.revisi, 2);
  assert.equal(JSON.stringify(g.arsipRevisi[0]), JSON.stringify(ditolak)); assert.equal(g.arsipRevisi[0].total, 300000);
  assert.equal(g.riwayat.length, 5); assert.equal(simpan.audit.length, 5); assert.equal(e.state.writes, 5);
  assert.equal(simpan.gaji.length, 1); assert.equal(simpan.absen[0].status, 'terlambat');
  assert.equal(g.total, g.rincian.reduce((total, r) => total + r.total, 0));
  assert.ok(g.diajukan <= g.diputus && g.diputus <= g.dibayar);
});

test('arsip payroll bulan lain tetap utuh sepanjang keputusan dan pembayaran bulan terpilih', () => {
  const e = persetujuan(), d = JSON.parse(e.state.raw), oktober = contoh('2026-10');
  const arsip = JSON.parse(JSON.stringify(e.ctx.hitungGajiBulan('2026-10', oktober)));
  Object.assign(arsip, { id: 'GJ-2026-10', status: 'dibayar', revisi: 1 });
  d.gaji.push(arsip); e.state.raw = JSON.stringify(d);
  const disetujui = e.setujui(); e.state.sesi = { id: 'ADM01', peran: 'admin' };
  e.ctx.tandaiGajiDibayar('2026-11', 'ADM01', JSON.stringify(disetujui));
  assert.equal(JSON.stringify(JSON.parse(e.state.raw).gaji.find(g => g.bulan === '2026-10')), JSON.stringify(arsip));
});
