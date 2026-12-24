const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// Storage dan sesi terisolasi; tidak menyentuh origin browser pengguna.
function lingkungan() {
  const state = { raw: null, sesi: { id: 'OP001', peran: 'operator' }, gagal: false, writes: 0, csv: null };
  const anchor = { click() {}, remove() {} };
  const ctx = vm.createContext({
    document: { addEventListener() {}, createElement() { return anchor; }, body: { appendChild() {} } },
    Blob, URL: { createObjectURL(blob) { state.csv = blob; return 'blob:test'; } },
    localStorage: {
      getItem(k) { return k === 'albera:sesi' ? JSON.stringify(state.sesi) : state.raw; },
      setItem(k, value) { assert.equal(k, 'albera:data'); if (state.gagal) throw Error('quota'); state.raw = value; state.writes++; }
    }
  });
  for (const name of ['umum', 'data', 'absensi', 'lokasi-absensi', 'izin', 'cekalat', 'laporanrusak', 'sio', 'persyaratan-sertifikasi', 'jadwal', 'kerusakan', 'kebijakan', 'audit']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', name + '.js'), 'utf8'), ctx, { filename: name });
  }
  ctx.hariIni = () => '2026-12-15';
  ctx.kabari = () => {};
  state.raw = JSON.stringify(ctx.buatDataContoh());
  ctx.dataSekarang = JSON.parse(state.raw);
  const data = () => JSON.parse(state.raw);
  const login = peran => { state.sesi = { id: data().akun[peran].id, peran }; };
  return { ctx, state, data, login, anchor };
}
const pribadi = { jenis: 'pribadi', mulai: '2026-12-16', sampai: '2026-12-16', alasan: 'Acara keluarga untuk pengujian.', surat: null };
const foto = 'data:image/jpeg;base64,AA==';

test('foto di atas 10 MiB ditolak sebelum dibaca', async () => {
  const e = lingkungan();
  e.ctx.FileReader = function () { assert.fail('Foto yang terlalu besar tidak boleh dibaca'); };
  await assert.rejects(e.ctx.kecilkanFoto({ type: 'image/jpeg', size: 10 * 1024 * 1024 + 1 }), /maksimal 10 MB/);
});

test('lokasi absensi contoh terstruktur dan data lama tetap terbaca tanpa penulisan', () => {
  const e = lingkungan(), c = e.ctx, lama = e.data();
  const lokasi = lama.lokasiAbsensi;
  assert.equal(lokasi.length, 3);
  assert.equal(new Set(lokasi.map(pos => pos.id)).size, lokasi.length);
  assert.deepEqual(lokasi.map(pos => pos.nama + ', ' + pos.proyek), Array.from(c.POS_KUMPUL));
  assert.ok(lokasi.every(pos => Number.isFinite(pos.lintang) && Number.isFinite(pos.bujur) &&
    pos.radiusMeter > 0 && pos.aktif === true && pos.simulasi === true));

  delete lama.lokasiAbsensi;
  const sebelum = JSON.stringify(lama);
  e.state.raw = sebelum;
  c.dataSekarang = null;
  assert.equal(JSON.stringify(c.daftarLokasiAbsensi()), JSON.stringify(lokasi));
  assert.equal(JSON.stringify(c.ambilData().absen), JSON.stringify(lama.absen));
  assert.equal(e.state.raw, sebelum);
  assert.equal(e.state.writes, 0);

  lama.lokasiAbsensi = [{ ...lokasi[0], aktif: false, radiusMeter: 300 }];
  e.state.raw = JSON.stringify(lama);
  c.dataSekarang = null;
  assert.equal(JSON.stringify(c.daftarLokasiAbsensi()), JSON.stringify(lama.lokasiAbsensi));
});

test('pengaturan lokasi absensi: otorisasi, validasi, audit, dan bukti historis', () => {
  const e = lingkungan(), c = e.ctx, d = e.data();
  const lama = d.lokasiAbsensi[0];
  const baru = { ...lama, nama: 'Pos Workshop', lintang: '-6.3', radiusMeter: '200', aktif: false };
  d.absen[0].buktiLokasi = { lokasiId: lama.id, radiusMeter: lama.radiusMeter };
  delete d.lokasiAbsensi;
  e.state.raw = JSON.stringify(d);
  c.dataSekarang = null;
  const sebelum = e.state.raw;
  assert.throws(() => c.simpanLokasiAbsensi(lama.id, lama, baru, 'MGR01'), /Sesi Manajemen/);
  e.login('manajemen');
  for (const invalid of [{ lintang: '' }, { bujur: 181 }, { radiusMeter: 0 }, { aktif: 'false' }]) {
    assert.throws(() => c.simpanLokasiAbsensi(lama.id, lama, { ...baru, ...invalid }, 'MGR01'));
  }
  e.state.gagal = true;
  assert.throws(() => c.simpanLokasiAbsensi(lama.id, lama, baru, 'MGR01'), /belum tersimpan/);
  assert.equal(e.state.raw, sebelum);
  assert.equal(c.daftarLokasiAbsensi()[0].radiusMeter, 150);

  e.state.gagal = false;
  assert.equal(c.simpanLokasiAbsensi(lama.id, lama, baru, 'MGR01').ok, true);
  assert.equal(e.state.writes, 1);
  const setelah = e.data();
  assert.equal(setelah.lokasiAbsensi.length, 3);
  assert.deepEqual(setelah.lokasiAbsensi[0], { ...baru, lintang: -6.3, radiusMeter: 200 });
  assert.deepEqual(setelah.absen, d.absen);
  assert.equal(setelah.audit[0].pelaku, d.akun.manajemen.nama);
  assert.match(setelah.audit[0].teks, /POS-UTAMA.*radius \(m\) 150 → 200.*true → false/);
  assert.throws(() => c.simpanLokasiAbsensi(lama.id, lama, baru, 'MGR01'), /di tab lain/);
  assert.equal(e.state.writes, 1);
});

test('tarif harian mengikuti tanggal berlaku dan memakai upah global jika belum dikonfigurasi', () => {
  const e = lingkungan(), c = e.ctx, d = e.data();
  const op = d.operator.find(o => o.jenis === 'EXC'), lain = d.operator.find(o => o.jenis === 'VR');
  const cari = (tgl, orang = op) => c.tarifHarianPada(d, orang, tgl).upahHarian;
  assert.equal(cari('2026-11-30'), d.kebijakan.upahHarian);
  assert.equal(cari('2026-12-01'), 325000);
  assert.equal(cari('2026-12-15', lain), d.kebijakan.upahHarian);
  d.tarifHarian.unshift({ divisiId: 'OPERASIONAL', posisiKerjaId: 'OP-EXC', mulai: '2027-01-01', upahHarian: 350000 });
  d.tarifHarian.push({ divisiId: 'PEMELIHARAAN', posisiKerjaId: 'OP-EXC', mulai: '2026-12-15', upahHarian: 900000 });
  d.tarifHarian.push({ divisiId: 'OPERASIONAL', posisiKerjaId: 'OP-EXC', mulai: '2026-12-32', upahHarian: 900000 });
  const sebelum = JSON.stringify(d);
  assert.equal(cari('2026-12-31'), 325000);
  assert.equal(cari('2027-01-01'), 350000);
  assert.equal(cari('2027-01-02', { ...op, posisiKerjaId: null }), d.kebijakan.upahHarian);
  assert.equal(JSON.stringify(d), sebelum);
  delete d.tarifHarian;
  assert.equal(cari('2027-01-01'), d.kebijakan.upahHarian);
  assert.equal(e.state.writes, 0);
});

test('manajemen mengatur tarif efektif dengan audit tanpa mengubah snapshot gaji', () => {
  const e = lingkungan(), c = e.ctx, d = e.data();
  const tarif = { divisiId: 'OPERASIONAL', posisiKerjaId: 'OP-EXC', mulai: '2027-01-01', upahHarian: 350000 };
  d.gaji = [{ bulan: '2026-11', status: 'dibayar', total: 300000 }];
  e.state.raw = JSON.stringify(d);
  const sebelum = e.state.raw;
  assert.throws(() => c.simpanTarifHarian(tarif, null, 'MGR01'), /Sesi Manajemen/);
  e.login('manajemen');
  for (const invalid of [{ divisiId: 'PEMELIHARAAN' }, { mulai: '2027-02-30' }, { upahHarian: 350000.5 }]) {
    assert.throws(() => c.simpanTarifHarian({ ...tarif, ...invalid }, null, 'MGR01'));
  }
  e.state.gagal = true;
  assert.throws(() => c.simpanTarifHarian(tarif, null, 'MGR01'), /belum tersimpan/);
  assert.equal(e.state.raw, sebelum);
  e.state.gagal = false;
  assert.equal(c.simpanTarifHarian(tarif, null, 'MGR01').ok, true);
  assert.match(e.data().audit[0].teks, /2027-01-01: Rp325\.000 → Rp350\.000/);
  assert.throws(() => c.simpanTarifHarian(tarif, null, 'MGR01'), /sudah ada atau berubah/);
  assert.equal(c.simpanTarifHarian({ ...tarif, upahHarian: 360000 }, 350000, 'MGR01').ok, true);
  const hasil = e.data();
  assert.match(hasil.audit[0].teks, /2027-01-01: Rp350\.000 → Rp360\.000/);
  assert.deepEqual(hasil.gaji, d.gaji);
  assert.deepEqual(hasil.kebijakan, d.kebijakan);
  assert.equal(e.state.writes, 2);
});

test('posisi kerja operator lama dipetakan tanpa mengubah penugasan, SIO, atau riwayat', () => {
  const e = lingkungan(), c = e.ctx, lama = e.data();
  const awal = lama.operator;
  assert.equal(awal.length, 50);
  assert.ok(awal.every(op => lama.posisiKerja.some(p => p.id === op.posisiKerjaId && p.jenisAlat === op.jenis)));
  assert.ok(lama.posisiKerja.every(p => lama.divisi.some(d => d.id === p.divisiId)));

  delete lama.divisi;
  delete lama.posisiKerja;
  for (const op of lama.operator) delete op.posisiKerjaId;
  const mentah = JSON.stringify(lama);
  e.state.raw = mentah;
  c.dataSekarang = null;
  const dibaca = JSON.parse(JSON.stringify(c.ambilData()));
  assert.equal(dibaca.operator.length, 50);
  assert.equal(dibaca.operator[0].posisiKerjaId, 'OP-EXC');
  assert.equal(dibaca.operator.find(op => op.jenis === 'VR').posisiKerjaId, 'OP-VR');
  assert.deepEqual(dibaca.operator.map(({ posisiKerjaId, ...op }) => op), lama.operator);
  assert.deepEqual(dibaca.jadwal, lama.jadwal);
  assert.deepEqual(dibaca.absen, lama.absen);
  assert.deepEqual(dibaca.akun, lama.akun);
  assert.equal(e.state.raw, mentah);
  assert.equal(e.state.writes, 0);

  e.state.gagal = true;
  assert.throws(() => c.simpanAtomik(() => {}), /belum tersimpan/);
  assert.equal(e.state.raw, mentah);
  e.state.gagal = false;
  c.simpanAtomik(() => {});
  assert.deepEqual(e.data(), dibaca);
  assert.equal(e.state.writes, 1);
});

test('posisi yang sudah dikonfigurasi dan operator tanpa kategori tetap dipertahankan', () => {
  const e = lingkungan(), c = e.ctx, d = e.data();
  d.divisi = [{ id: 'LAPANGAN', nama: 'Lapangan' }];
  d.posisiKerja = [{ id: 'OP-KHUSUS', divisiId: 'LAPANGAN', nama: 'Operator Khusus', jenisAlat: 'EXC' }];
  d.operator[0].posisiKerjaId = 'OP-KHUSUS';
  delete d.operator[1].posisiKerjaId;
  delete d.operator[2].posisiKerjaId;
  d.operator[2].jenis = 'LAIN';
  d.operator[3].posisiKerjaId = null;
  e.state.raw = JSON.stringify(d);
  c.dataSekarang = null;
  const hasil = JSON.parse(JSON.stringify(c.ambilData()));
  assert.deepEqual(hasil.divisi, d.divisi);
  assert.deepEqual(hasil.posisiKerja, d.posisiKerja);
  assert.deepEqual(hasil.operator.slice(0, 4).map(op => op.posisiKerjaId), ['OP-KHUSUS', 'OP-KHUSUS', null, null]);
  assert.equal(e.state.writes, 0);
});

test('filter jadwal menggabungkan divisi, posisi, jenis alat, dan pencarian operator', () => {
  const e = lingkungan(), c = e.ctx, d = e.data();
  const sebelum = e.state.raw;
  d.operator[0].posisiKerjaId = 'SITE-SPV';
  d.operator[1].posisiKerjaId = null;
  c.dataSekarang = d;
  const filter = {
    jenisjadwal: { value: 'EXC' }, carijadwal: { value: 'op001' },
    divisijadwal: { value: 'MANAJEMEN-SITE' }, posisijadwal: { value: 'SITE-SPV' },
  };
  c.el = id => filter[id];
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/admin/jadwal-grid.js'), 'utf8'), c);
  assert.deepEqual(Array.from(c.operatorTerfilter(), op => op.id), ['OP001']);
  filter.posisijadwal.value = 'OP-EXC';
  assert.equal(c.operatorTerfilter().length, 0);
  filter.posisijadwal.value = '';
  filter.jenisjadwal.value = 'DT';
  assert.equal(c.operatorTerfilter().length, 0);
  assert.equal(c.labelPosisiKerja(c.profilPosisiKerja(d.operator[1], d)), 'Posisi belum ditetapkan');
  assert.equal(c.labelPosisiKerja(c.profilPosisiKerja({ jenis: 'EXC' }, {})), 'Operator Excavator · Operasional');
  assert.equal(e.state.raw, sebelum);
});

test('dokumen kepatuhan membedakan pemilik dan memuat SIO lama tanpa menulis ulang storage', () => {
  const e = lingkungan(), c = e.ctx, d = e.data();
  delete d.jenisDokumen;
  delete d.dokumenKepatuhan;
  d.ajuanSIO[0].status = 'ditolak';
  d.ajuanSIO[0].catatan = 'Dokumen tidak terbaca';
  d.ajuanSIO[0].diputus = 100;
  const sebelum = JSON.stringify(d);
  const dokumen = c.daftarDokumenKepatuhan(d);
  assert.equal(dokumen.filter(a => a.aktif).length, 50);
  assert.equal(dokumen.find(a => a.aktif).statusVerifikasi, 'tercatat');
  const ditolak = dokumen.find(a => a.id === 'SIO-AJUAN-AS001');
  assert.equal(ditolak.statusVerifikasi, 'ditolak');
  assert.equal(ditolak.catatan, 'Dokumen tidak terbaca');
  assert.equal(ditolak.diputus, 100);
  assert.equal(ditolak.lampiran, d.ajuanSIO[0].foto);
  assert.equal(JSON.stringify(d), sebelum);
  assert.equal(e.state.writes, 0);

  const izinAlat = { id: 'D-1', jenisId: 'SILO', nomor: 'UJI-01', penerbit: 'Penerbit uji', terbit: '2026-12-01', jenisAlat: 'EXC' };
  assert.throws(() => c.buatDokumenKepatuhan(d, { ...izinAlat, pemilik: { tipe: 'personel', id: 'OP001' } }), /tidak sesuai/);
  const silo = c.buatDokumenKepatuhan(d, { ...izinAlat, pemilik: { tipe: 'alat', id: 'EXC-01' } });
  assert.equal(silo.pemilik.id, 'EXC-01');
  assert.equal(silo.berlakuSampai, null);
  assert.equal(silo.statusVerifikasi, 'menunggu');
  d.jenisDokumen = [{ id: 'IZIN-SITE', nama: 'Izin Site Uji', tipePemilik: ['perusahaan'] }];
  const izin = c.buatDokumenKepatuhan(d, { id: 'D-2', jenisId: 'IZIN-SITE', nomor: 'UJI-02', pemilik: { tipe: 'perusahaan', id: 'PT-UJI' } });
  d.dokumenKepatuhan = [silo, izin];
  assert.deepEqual(Array.from(c.daftarDokumenKepatuhan(d).slice(0, 2)), [silo, izin]);
});

test('pengajuan dan verifikasi sertifikasi mengikuti jenis pemilik dan peran', () => {
  const e = lingkungan(), c = e.ctx;
  const op = { id: 'OP001', peran: 'operator' }, admin = { id: 'ADM01', peran: 'admin' };
  const isian = { jenisId: 'BNSP', pemilikId: 'OP001', nomor: 'UJI-01', penerbit: 'Penerbit uji', terbit: '2026-12-10', berlakuSampai: '', lampiran: foto };
  const sebelum = e.state.raw;
  assert.throws(() => c.kirimDokumenKepatuhan(op, { ...isian, pemilikId: 'OP002' }), /Pemilik dokumen tidak tersedia/);
  assert.throws(() => c.kirimDokumenKepatuhan(op, { ...isian, jenisId: 'SILO' }), /Pemilik dokumen tidak tersedia/);
  assert.throws(() => c.kirimDokumenKepatuhan(op, { ...isian, jenisId: 'SIO' }), /formulir pembaruan/);
  e.state.gagal = true;
  assert.throws(() => c.kirimDokumenKepatuhan(op, isian), /belum tersimpan/);
  assert.equal(e.state.raw, sebelum);
  e.state.gagal = false;
  const baru = c.kirimDokumenKepatuhan(op, isian);
  assert.equal(baru.posisiKerjaId, 'OP-EXC');
  assert.equal(baru.berlakuSampai, null);
  assert.throws(() => c.kirimDokumenKepatuhan(op, isian), /sudah tercatat/);
  assert.throws(() => c.putuskanDokumenKepatuhan(baru.id, true), /Sesi Admin/);
  assert.ok(!c.dokumenUntukSesi(e.data(), { id: 'OP002', peran: 'operator' }).some(d => d.id === baru.id));

  e.login('admin');
  const alat = c.kirimDokumenKepatuhan(admin, { ...isian, jenisId: 'SILO', pemilikId: 'EXC-01' });
  const perusahaan = c.kirimDokumenKepatuhan(admin, { ...isian, jenisId: 'K3', pemilikId: 'ALBERA' });
  assert.equal(alat.pemilik.tipe, 'alat');
  assert.equal(alat.jenisAlat, 'EXC');
  assert.equal(perusahaan.pemilik.tipe, 'perusahaan');
  assert.ok(!c.dokumenUntukSesi(e.data(), op).some(d => d.id === alat.id || d.id === perusahaan.id));
  assert.equal(c.putuskanDokumenKepatuhan(baru.id, true).statusVerifikasi, 'disetujui');
  assert.equal(c.putuskanDokumenKepatuhan(alat.id, false, 'Nomor pada foto tidak terbaca').statusVerifikasi, 'ditolak');
  assert.throws(() => c.putuskanDokumenKepatuhan(baru.id, true), /sudah diproses/);
  assert.deepEqual(e.data().ajuanSIO, JSON.parse(sebelum).ajuanSIO);
  assert.deepEqual(e.data().jadwal, JSON.parse(sebelum).jadwal);
});

test('persyaratan sertifikasi tersimpan per sasaran dan perubahan tercatat', () => {
  const e = lingkungan(), c = e.ctx;
  const sio = { jenisId: 'SIO', tipePemilik: 'personel' }, silo = { jenisId: 'SILO', tipePemilik: 'alat' };
  const posisi = 'OP-EXC', alat = 'EXC', sebelum = e.state.raw;
  const simpanPosisi = (lama, baru) => c.simpanPersyaratanSertifikasi('posisi', posisi, lama, baru, 'MGR01');
  assert.throws(() => simpanPosisi([], [sio]), /Sesi Manajemen/);
  e.login('manajemen');
  assert.throws(() => simpanPosisi([], [silo]), /tidak sesuai/);
  assert.throws(() => c.simpanPersyaratanSertifikasi('alat', 'TIDAK-ADA', [], [silo], 'MGR01'), /Pilih posisi/);
  e.state.gagal = true;
  assert.throws(() => simpanPosisi([], [sio]), /belum tersimpan/);
  assert.equal(e.state.raw, sebelum);
  e.state.gagal = false;
  assert.equal(simpanPosisi([], [sio, sio]).ok, true);
  assert.equal(c.simpanPersyaratanSertifikasi('alat', alat, [], [silo], 'MGR01').ok, true);
  assert.deepEqual(e.data().persyaratanSertifikasi, [
    { cakupan: 'posisi', sasaranId: posisi, dokumen: [sio] },
    { cakupan: 'alat', sasaranId: alat, dokumen: [silo] },
  ]);
  assert.throws(() => simpanPosisi([], []), /di tab lain/);
  assert.equal(simpanPosisi([sio], [sio]).ok, false);
  assert.equal(simpanPosisi([sio], []).ok, true);
  const d = e.data();
  assert.equal(d.persyaratanSertifikasi.length, 1);
  assert.deepEqual(Array.from(c.bacaPersyaratanSertifikasi(d, 'alat', alat)), [silo]);
  assert.match(d.audit[0].teks, /OP-EXC.*SIO.*Tidak ada/);
  assert.deepEqual(d.jadwal, JSON.parse(sebelum).jadwal);
  assert.equal(e.state.writes, 3);
});

test('penugasan baru memeriksa dokumen personel dan unit pada tanggal kerja', () => {
  const e = lingkungan(), c = e.ctx, d = e.data();
  const tanggal = '2026-12-16', bulan = '2026-12';
  const unit = d.unit.find(u => u.id === 'EXC-01');
  unit.status = 'siap';
  for (const jadwal of Object.values(d.jadwal[bulan])) {
    if (jadwal[tanggal] === unit.id) jadwal[tanggal] = 'C';
  }
  d.jadwal[bulan].OP001[tanggal] = 'C';
  d.persyaratanSertifikasi = [
    { cakupan: 'posisi', sasaranId: 'OP-EXC', dokumen: [{ jenisId: 'BNSP', tipePemilik: 'personel' }] },
    { cakupan: 'alat', sasaranId: 'EXC', dokumen: [{ jenisId: 'SILO', tipePemilik: 'alat' }] },
  ];
  const personel = { jenisId: 'BNSP', pemilik: { tipe: 'personel', id: 'OP001' }, statusVerifikasi: 'menunggu', berlakuSampai: tanggal };
  const silo = { jenisId: 'SILO', pemilik: { tipe: 'alat', id: unit.id }, statusVerifikasi: 'disetujui', berlakuSampai: '2026-12-15' };
  d.dokumenKepatuhan = [];
  const setData = () => { e.state.raw = JSON.stringify(d); };
  const tugaskan = () => c.ubahSelJadwal('OP001', tanggal, unit.id, d.akun.admin.nama);
  setData();
  assert.match(tugaskan().pesan, /BNSP.*belum tersedia/);
  d.dokumenKepatuhan = [personel, silo];
  setData();
  assert.match(tugaskan().pesan, /BNSP.*belum terverifikasi/);
  personel.statusVerifikasi = 'disetujui';
  setData();
  assert.match(tugaskan().pesan, /SILO\) EXC-01 kedaluwarsa/);
  assert.equal(e.state.writes, 0);
  silo.berlakuSampai = tanggal;
  setData();
  assert.equal(tugaskan().ok, true);
  assert.equal(e.data().jadwal[bulan].OP001[tanggal], unit.id);
});

test('rotasi dan pengisian ulang setelah verifikasi SIO mempertahankan blokir dokumen lain', () => {
  const e = lingkungan(), c = e.ctx, d = e.data();
  d.persyaratanSertifikasi = [
    { cakupan: 'posisi', sasaranId: 'OP-EXC', dokumen: [{ jenisId: 'BNSP', tipePemilik: 'personel' }] },
    { cakupan: 'alat', sasaranId: 'BLD', dokumen: [{ jenisId: 'SILO', tipePemilik: 'alat' }] },
  ];
  const bulan = '2026-12';
  d.jadwal[bulan].OP001['2026-12-14'] = 'EXC-01';
  const opId = d.ajuanSIO[0].opId;
  const urutan = d.operator.findIndex(op => op.id === opId);
  const tgl = c.semuaTanggal(bulan).find(t => t >= '2026-12-15' && !c.liburRotasi(urutan, t));
  d.jadwal[bulan][opId][tgl] = 'X';
  e.state.raw = JSON.stringify(d);
  e.login('admin');
  assert.equal(c.verifikasiSIO('AS001', d.akun.admin.nama).ok, true);
  assert.equal(e.data().jadwal[bulan][opId][tgl], 'X');
  assert.match(c.alasanSertifikasiJadwal(opId, tgl), /BNSP.*belum tersedia/);
  assert.equal(c.buatRotasiBulan(bulan, d.akun.admin.nama).ok, true);
  const hasil = e.data();
  assert.equal(hasil.jadwal[bulan].OP001['2026-12-14'], 'EXC-01');
  assert.ok(Object.values(hasil.jadwal[bulan].OP001).slice(14).every(sel => sel === 'X' || sel === 'L'));
  assert.ok(Object.values(hasil.alasanSertifikasiJadwal).some(hari => Object.values(hari).some(alasan => /SILO\) BLD-/.test(alasan))));
});

test('jadwal Sabtu dan Minggu memakai status biasa kecuali shift ditandai lembur oleh Admin', () => {
  const e = lingkungan(), c = e.ctx, d = e.data();
  const sabtu = '2026-12-19', minggu = '2026-12-20', kerja = '2026-12-21';
  for (const tgl of [sabtu, minggu, kerja]) d.jadwal['2026-12'].OP001[tgl] = 'C';
  d.lemburJadwal = { OP001: { '2026-12-14': true } };
  e.state.raw = JSON.stringify(d);
  c.dataSekarang = null;
  assert.deepEqual({ ...c.isiSel('OP001', sabtu) }, { ...c.isiSel('OP001', minggu) });
  assert.equal(c.ubahSelJadwal('OP001', minggu, 'C', 'Rina', true).ok, false);
  assert.equal(e.state.writes, 0);
  e.login('admin');
  assert.equal(c.ubahSelJadwal('OP001', minggu, 'C', d.akun.admin.nama, true).ok, true);
  assert.equal(c.ubahSelJadwal('OP001', kerja, 'C', d.akun.admin.nama, true).ok, true);
  assert.equal(c.isiSel('OP001', sabtu).kelas, 'cadangan');
  assert.equal(c.isiSel('OP001', minggu).kelas, 'lembur');
  assert.equal(c.isiSel('OP001', kerja).kelas, 'lembur');
  assert.match(e.data().audit[0].teks, /jadi cadangan \(lembur\)/);
  assert.equal(c.ubahSelJadwal('OP001', minggu, 'L', d.akun.admin.nama, true).ok, true);
  assert.equal(e.data().lemburJadwal.OP001[minggu], undefined);
  assert.equal(c.buatRotasiBulan('2026-12', d.akun.admin.nama).ok, true);
  assert.equal(e.data().lemburJadwal.OP001['2026-12-14'], true);
  assert.equal(c.jadwalLembur(e.data(), 'OP001', kerja), c.apakahKerja(e.data().jadwal['2026-12'].OP001[kerja]));
});

test('geofence absensi menghitung jarak dan menerima posisi tepat di radius', () => {
  const validasi = lingkungan().ctx.validasiGeofenceAbsensi;
  const lokasi = { lintang: 0, bujur: 0, aktif: true, radiusMeter: 112000 };
  const posisi = { lintang: 1, bujur: 0 };
  const hasil = validasi(posisi, lokasi);
  assert.ok(Math.abs(hasil.jarakMeter - 111194.927) < 0.001);
  assert.equal(hasil.status, 'dalam_radius');
  assert.equal(validasi(lokasi, lokasi).jarakMeter, 0);
  assert.equal(validasi(posisi, { ...lokasi, radiusMeter: hasil.jarakMeter }).layak, true);
  assert.equal(validasi(posisi, { ...lokasi, radiusMeter: hasil.jarakMeter - 0.01 }).status, 'luar_radius');
  const lintasTanggal = validasi({ lintang: 0, bujur: -179.5 }, { ...lokasi, bujur: 179.5 });
  assert.ok(Math.abs(lintasTanggal.jarakMeter - hasil.jarakMeter) < 0.001);
});

test('geofence absensi menolak lokasi dan posisi yang tidak bisa dipakai', () => {
  const validasi = lingkungan().ctx.validasiGeofenceAbsensi;
  const posisi = { lintang: 0, bujur: 0 };
  const lokasi = { ...posisi, aktif: true, radiusMeter: 150 };
  const kasus = [
    [posisi, null, 'lokasi_tidak_tersedia'],
    [posisi, { ...lokasi, aktif: false }, 'lokasi_nonaktif'],
    [posisi, { ...lokasi, bujur: 181 }, 'lokasi_tidak_valid'],
    [posisi, { ...lokasi, radiusMeter: 0 }, 'lokasi_tidak_valid'],
    [posisi, { ...lokasi, radiusMeter: Infinity }, 'lokasi_tidak_valid'],
    [null, lokasi, 'posisi_tidak_tersedia'],
    [{ ...posisi, lintang: -91 }, lokasi, 'posisi_tidak_valid'],
    [{ ...posisi, lintang: '0' }, lokasi, 'posisi_tidak_valid'],
    [{ ...posisi, bujur: NaN }, lokasi, 'posisi_tidak_valid'],
  ];
  for (const [p, l, status] of kasus) {
    assert.deepEqual({ ...validasi(p, l) }, { layak: false, status, jarakMeter: null });
  }
});

test('cek lokasi operator: status izin, akurasi, dan jangkauan ditampilkan tanpa menyimpan absen', async () => {
  const e = lingkungan(), c = e.ctx;
  const lokasi = e.data().lokasiAbsensi[0];
  const tombol = { disabled: false }, hasil = { textContent: '' };
  const elemen = {
    ceklokasiabsen: tombol, hasillokasiabsen: hasil,
    posabsen: { value: c.POS_KUMPUL[0] }, kirimabsen: { disabled: true },
    petalokasiabsen: {}, legendapetalokasi: {}, ringkasanpetalokasi: {}, statuspetalokasi: {},
  };
  c.wajibLogin = () => null;
  c.el = id => elemen[id];
  c.window = { isSecureContext: false };
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/operator/absen-peta.js'), 'utf8'), c);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/operator/absen.js'), 'utf8'), c);
  c.sesi = e.state.sesi;
  await c.cekLokasiAbsen();
  assert.match(hasil.textContent, /HTTPS atau localhost/);

  let berhasil, gagal;
  c.window.isSecureContext = true;
  c.navigator = { geolocation: { getCurrentPosition(ok, error, opsi) {
    berhasil = ok;
    gagal = error;
    assert.equal(opsi.maximumAge, 0);
    assert.ok(opsi.timeout > 0);
  } } };
  for (const [code, pesan] of [[1, /Izin lokasi ditolak/], [2, /tidak tersedia/], [3, /waktu.*habis/i]]) {
    const req = c.cekLokasiAbsen();
    assert.equal(tombol.disabled, true);
    gagal({ code });
    await req;
    assert.equal(elemen.kirimabsen.disabled, true);
    assert.match(hasil.textContent, pesan);
    assert.equal(tombol.disabled, false);
  }
  for (const [geser, accuracy, pesan] of [[0, 50, /dalam jangkauan/], [0.01, 10, /luar jangkauan/], [0, 51, /akurasinya belum memadai/]]) {
    const req = c.cekLokasiAbsen();
    berhasil({ coords: { latitude: lokasi.lintang + geser, longitude: lokasi.bujur, accuracy } });
    await req;
    assert.match(hasil.textContent, pesan);
    assert.equal(elemen.kirimabsen.disabled, geser !== 0 || accuracy > 50);
    assert.equal(tombol.disabled, false);
  }
  assert.equal(e.state.writes, 0);
  assert.equal(elemen.petalokasiabsen.hidden, true);
  assert.match(elemen.ringkasanpetalokasi.textContent, /radius 150 m/);
  assert.match(elemen.statuspetalokasi.textContent, /Peta tidak dapat dimuat/);
});

test('peta absen: titik tengah diatur sebelum batas dihitung, dan gagal peta tidak menghentikan absen', () => {
  const e = lingkungan(), c = e.ctx, lokasi = e.data().lokasiAbsensi[0], elemen = {};
  let tengah = null, rusak = false;
  c.el = id => elemen[id] || (elemen[id] = {});
  c.console = { error() {} };
  c.getComputedStyle = () => ({ getPropertyValue: () => '#000' });
  const batas = { extend() {}, pad: () => batas };
  const lapisan = { addTo: () => lapisan, bindTooltip: () => lapisan, on: () => lapisan, remove() {}, clearLayers() {},
    getBounds() { if (!tengah) throw new Error('Set map center and zoom first'); return batas; } };
  const peta = { setView(titik) { tengah = titik; return peta; }, invalidateSize() { if (rusak) throw new Error('peta rusak'); }, fitBounds() {} };
  c.L = { map: () => peta, layerGroup: () => lapisan, circle: () => lapisan, circleMarker: () => lapisan, tileLayer: () => lapisan };
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/operator/absen-peta.js'), 'utf8'), c);

  c.tampilPetaAbsen(lokasi);
  assert.equal(elemen.petalokasiabsen.hidden, false);
  assert.equal(elemen.statuspetalokasi.textContent, '');
  assert.equal(tengah[0], lokasi.lintang);

  rusak = true;
  assert.doesNotThrow(() => c.tampilPetaAbsen(lokasi));
  assert.equal(elemen.petalokasiabsen.hidden, true);
  assert.match(elemen.statuspetalokasi.textContent, /Peta tidak dapat dimuat/);
});

test('lokasi simulasi: absen demo tersimpan tanpa GPS dan ditandai, tapi ditolak untuk pos asli', async () => {
  const e = lingkungan(), c = e.ctx, d = e.data(), lokasi = d.lokasiAbsensi[0];
  c.Date = class extends Date { constructor() { super(2026, 11, 15, 8); } };
  const elemen = { kirimabsen: {}, ceklokasiabsen: {}, hasillokasiabsen: {}, statusabsen: { focus() {} }, posabsen: {} };
  c.wajibLogin = () => null;
  c.el = id => elemen[id];
  c.cekForm = () => true;
  c.pasangAtasOperator = () => {};
  c.tampilPetaAbsen = () => {};
  c.window = { isSecureContext: true };
  c.navigator = { geolocation: { getCurrentPosition() { assert.fail('GPS tidak boleh diminta saat simulasi'); } } };
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/operator/absen.js'), 'utf8'), c);
  c.sesi = e.state.sesi;
  c.tanggalFormAbsen = '2026-12-15';
  c.tampilFormAbsen = () => { c.lokasiAbsenLayak = false; };
  // pos yang bukan contoh tidak boleh disimulasikan
  d.lokasiAbsensi[0].simulasi = false;
  e.state.raw = JSON.stringify(d);
  c.dataSekarang = d;
  await c.cekLokasiAbsen(true);
  assert.match(elemen.hasillokasiabsen.textContent, /hanya tersedia untuk pos contoh/);
  assert.equal(elemen.kirimabsen.disabled, true);

  d.lokasiAbsensi[0].simulasi = true;
  e.state.raw = JSON.stringify(d);
  await c.cekLokasiAbsen(true);
  assert.match(elemen.hasillokasiabsen.textContent, /^Lokasi simulasi\. Kamu berada dalam jangkauan/);

  // Perubahan dari tab lain harus diperiksa lagi sebelum menulis absensi.
  const dikonfigurasi = e.data();
  dikonfigurasi.lokasiAbsensi[0].nama = 'Pos operasional';
  e.state.raw = JSON.stringify(dikonfigurasi);
  await c.kirimAbsen({ preventDefault() {} });
  assert.match(elemen.hasillokasiabsen.textContent, /Pos absensi berubah/);
  assert.equal(e.state.writes, 0);
  await c.cekLokasiAbsen(true);
  assert.match(elemen.hasillokasiabsen.textContent, /hanya tersedia untuk pos contoh/);
  e.state.raw = JSON.stringify(d);
  c.dataSekarang = d;
  await c.cekLokasiAbsen(true);
  assert.match(elemen.hasillokasiabsen.textContent, /^Lokasi simulasi\./);
  await c.kirimAbsen({ preventDefault() {} });
  const absen = e.data().absen.find(a => a.opId === 'OP001' && a.tanggal === '2026-12-15');
  assert.equal(absen.buktiLokasi.simulasi, true);
  assert.equal(absen.buktiLokasi.lokasiId, lokasi.id);
  assert.match(e.data().audit[0].teks, /lokasi simulasi/);
  assert.match(c.rincianLokasiAbsensi(absen, e.data()), /Lokasi simulasi/);
});

test('kirim absen: posisi terbaru dan pos yang ditugaskan menentukan bukti tersimpan', async () => {
  const e = lingkungan(), c = e.ctx, d = e.data();
  const lokasi = d.lokasiAbsensi[1];
  d.operator.find(op => op.id === 'OP001').lokasiAbsensiId = lokasi.id;
  e.state.raw = JSON.stringify(d);
  c.dataSekarang = d;
  c.Date = class extends Date { constructor() { super(2026, 11, 15, 8); } };
  const elemen = {
    kirimabsen: {}, ceklokasiabsen: {}, hasillokasiabsen: {}, statusabsen: { focus() {} },
    posabsen: { value: c.POS_KUMPUL[0] },
  };
  c.wajibLogin = () => null;
  c.el = id => elemen[id];
  c.cekForm = () => true;
  c.pasangAtasOperator = () => {};
  c.tampilPetaAbsen = () => {};
  c.window = { isSecureContext: true };
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/operator/absen.js'), 'utf8'), c);
  c.sesi = e.state.sesi;
  c.tanggalFormAbsen = '2026-12-15';
  c.tampilFormAbsen = () => { c.lokasiAbsenLayak = false; };
  const waktu = 1797314400000;
  let geser = 0.01, requests = 0;
  c.navigator = { geolocation: { getCurrentPosition(ok) {
    requests++;
    ok({ timestamp: waktu, coords: { latitude: lokasi.lintang + geser, longitude: lokasi.bujur, accuracy: 12 } });
  } } };
  const kirim = () => c.kirimAbsen({ preventDefault() {} });
  await kirim();
  assert.equal(requests, 0);
  c.lokasiAbsenLayak = true;
  await kirim();
  assert.equal(requests, 1);
  assert.match(elemen.hasillokasiabsen.textContent, /luar jangkauan/);
  assert.equal(e.state.writes, 0);
  assert.equal(elemen.kirimabsen.disabled, true);

  geser = 0;
  await c.cekLokasiAbsen();
  e.state.gagal = true;
  await kirim();
  assert.equal(e.state.writes, 0);
  assert.equal(c.absenPada('OP001', '2026-12-15'), null);
  e.state.gagal = false;
  await kirim();
  assert.equal(requests, 4);
  const absen = e.data().absen.find(a => a.opId === 'OP001' && a.tanggal === '2026-12-15');
  assert.equal(absen.pos, c.POS_KUMPUL[1]);
  assert.equal(absen.status, 'terlambat');
  assert.deepEqual(absen.buktiLokasi, {
    lokasiId: lokasi.id, lintang: lokasi.lintang, bujur: lokasi.bujur,
    akurasiMeter: 12, jarakMeter: 0, radiusMeter: lokasi.radiusMeter, status: 'dalam_radius', waktu,
  });
  c.lokasiAbsenLayak = true;
  await kirim();
  assert.equal(e.state.writes, 1);
});

test('resolusi internal terpisah dari keputusan Partner, absensi dan gaji', () => {
  const e = lingkungan(), c = e.ctx, d = e.data();
  const absen = { opId: 'OP001', tanggal: '2026-12-15', jam: '07:00', pos: 'Pos uji', status: 'hadir' };
  const keputusan = { partnerId: 'PTN01', kontrakId: 'KTR-UJI', opId: absen.opId, tanggal: absen.tanggal,
    jamAbsen: absen.jam, revisi: 2, status: 'ditolak', catatan: 'Catatan partner', oleh: 'PTN01', waktu: 1797292800000 };
  d.absen.push(absen);
  d.verifikasiAbsensiPartner = [{ ...keputusan, revisi: 1, status: 'tinjau' }, keputusan];
  d.gaji = [{ bulan: '2026-11', status: 'dibayar', total: 300000 }];
  e.state.raw = JSON.stringify(d);
  const kunci = c.kunciKeputusanAbsensi(keputusan);
  const simpan = () => c.simpanResolusiAbsensi(kunci, 'absen_dikonfirmasi', 'Supervisor mengonfirmasi absen');
  assert.throws(simpan, /Sesi Admin atau Manajemen/);
  e.login('admin');
  assert.throws(() => c.simpanResolusiAbsensi(c.kunciKeputusanAbsensi(d.verifikasiAbsensiPartner[0]), 'absen_dikonfirmasi', 'Catatan valid'), /sudah berubah/);
  assert.equal(simpan().oleh, 'ADM01');
  e.login('manajemen');
  assert.throws(simpan, /telah diselesaikan/);
  const simpanan = e.data();
  assert.deepEqual(simpanan.absen, d.absen);
  assert.deepEqual(simpanan.gaji, d.gaji);
  assert.deepEqual(simpanan.verifikasiAbsensiPartner, d.verifikasiAbsensiPartner);
  assert.match(c.rincianLokasiAbsensi(absen, simpanan), /Catatan partner.*Resolusi internal.*Supervisor mengonfirmasi absen/);
  assert.match(simpanan.audit[0].teks, /Menyelesaikan selisih absensi/);
});

test('rincian absensi: bukti tersimpan dan catatan lama dibedakan pada bulan operator yang dipilih', () => {
  const e = lingkungan(), c = e.ctx, d = e.data();
  d.lokasiAbsensi[0].radiusMeter = 999;
  d.absen = [
    { opId: 'OP001', tanggal: '2026-12-14', jam: '06:30', pos: 'Pos lama' },
    { opId: 'OP001', tanggal: '2026-12-15', jam: '07:00', pos: 'Pos <lama>', buktiLokasi: {
      lokasiId: 'POS-UTAMA', lintang: -6.295, bujur: 107.168, radiusMeter: 150,
      jarakMeter: 12, akurasiMeter: 8, status: 'dalam_radius', waktu: Date.UTC(2026, 11, 15),
    } },
    { opId: 'OP001', tanggal: '2026-11-15', jam: '06:15', pos: 'Pos bulan lain' },
    { opId: 'OP002', tanggal: '2026-12-15', jam: '06:15', pos: 'Pos operator lain' },
  ];
  c.dataSekarang = d;
  let isi;
  c.bukaModal = (judul, html) => { isi = html; };
  c.bukaRincianAbsensi('OP001', '2026-12');
  assert.match(isi, /Operator Excavator · Operasional/);
  assert.match(isi, /Bukti lokasi tercatat/);
  assert.match(isi, /Tanpa bukti lokasi/);
  assert.match(isi, /Pos &lt;lama&gt;/);
  assert.match(isi, /150 m/);
  assert.match(isi, /-6\.295000, 107\.168000/);
  assert.match(isi, /12\.0 m/);
  assert.match(isi, /8\.0 m/);
  assert.match(isi, /datetime="2026-12-15T00:00:00\.000Z"/);
  assert.doesNotMatch(isi, /999 m|Pos bulan lain|Pos operator lain/);
  assert.equal(e.state.writes, 0);
});

test('izin: write gagal mempertahankan data/cache; retry satu record dan audit terbaru tetap ada', () => {
  const e = lingkungan(), { ctx: c, state: s } = e;
  const before = s.raw, cache = JSON.stringify(c.dataSekarang);
  s.gagal = true;
  assert.throws(() => c.simpanPengajuanIzin('OP001', pribadi), /belum tersimpan/);
  assert.equal(s.raw, before); assert.equal(JSON.stringify(c.dataSekarang), cache);
  const external = e.data(); external.audit.unshift({ waktu: Date.now(), pelaku: 'Uji', peran: 'admin', teks: 'external marker' }); s.raw = JSON.stringify(external);
  s.gagal = false;
  const izin = c.simpanPengajuanIzin('OP001', pribadi);
  assert.equal(e.data().izin.filter(i => i.id === izin.id).length, 1);
  assert.ok(e.data().audit.some(a => a.teks === 'external marker'));
  assert.equal(s.writes, 1);
  assert.throws(() => c.simpanPengajuanIzin('OP001', pribadi), /bertumpang tindih/);
  assert.equal(s.writes, 1);
});

test('izin: H-1, surat sakit, reservasi jatah, dan sesi diperiksa sebelum penyimpanan', () => {
  const e = lingkungan(), c = e.ctx;
  assert.ok(c.periksaPengajuanIzin('OP001', { ...pribadi, mulai: '2026-12-15', sampai: '2026-12-15' }).salah.mulai);
  assert.ok(c.periksaPengajuanIzin('OP001', { ...pribadi, jenis: 'sakit' }).salah.surat);
  c.simpanPengajuanIzin('OP001', pribadi);
  assert.equal(c.jatahIzin('OP001', '2026').sisa, 3);
  e.state.sesi = { id: 'OP002', peran: 'operator' };
  assert.throws(() => c.simpanPengajuanIzin('OP001', { ...pribadi, mulai: '2026-12-17', sampai: '2026-12-17' }), /Sesi/);
  assert.equal(e.state.writes, 1);
});

test('keputusan izin: save gagal tidak meninggalkan keputusan; aksi lama tidak menduplikasi audit', () => {
  const e = lingkungan(), c = e.ctx; e.login('admin');
  const before = e.state.raw; e.state.gagal = true;
  assert.throws(() => c.setujuiPengajuanIzin('IZ008', 'ADM01'), /belum tersimpan/);
  assert.equal(e.state.raw, before); assert.equal(JSON.stringify(c.dataSekarang), before);
  assert.throws(() => c.tolakPengajuanIzin('IZ009', 'ADM01', 'Periksa tanggal kembali.'), /belum tersimpan/);
  assert.equal(e.state.raw, before);
  e.state.gagal = false;
  c.setujuiPengajuanIzin('IZ008', 'ADM01'); const saved = e.state.raw;
  assert.throws(() => c.tolakPengajuanIzin('IZ008', 'ADM01', 'Aksi dari tab lama.'), /sudah diproses/);
  assert.equal(e.state.raw, saved); assert.equal(e.state.writes, 1);
});

test('kerusakan: save hasil gagal mengembalikan unit, riwayat dan audit; retry dan aksi lama aman', () => {
  const e = lingkungan(), c = e.ctx; e.login('admin');
  const before = e.state.raw; e.state.gagal = true;
  const hasil = { hasil: 'Lampu dan spion diganti, uji selesai.', biaya: 850000, bukti: { alasanTanpaInvoice: 'Suku cadang dari stok internal' } };
  assert.throws(() => c.simpanTransisiKerusakan('KR-0103', 'ajukanhasil', 'ADM01', hasil), /belum tersimpan/);
  assert.equal(e.state.raw, before); assert.equal(JSON.stringify(c.dataSekarang), before);
  e.state.gagal = false;
  c.simpanTransisiKerusakan('KR-0103', 'ajukanhasil', 'ADM01', hasil); const saved = e.state.raw;
  assert.throws(() => c.simpanTransisiKerusakan('KR-0103', 'ajukanhasil', 'ADM01', hasil), /sudah berubah/);
  assert.equal(e.state.raw, saved); assert.equal(e.state.writes, 1);
});

test('bukti pemeliharaan memisahkan foto awal, perbaikan, dan riwayat pengajuan', () => {
  const e = lingkungan(), c = e.ctx;
  const laporan = e.data().kerusakan.find(l => l.status === 'perbaikan');
  const awal = c.buktiPemeliharaan(laporan);
  assert.equal(awal.awal.foto[0], laporan.foto);
  assert.equal(awal.awal.waktu, null);
  assert.equal(awal.perbaikan.length, 0);
  const baru = c.laporanDariTemuan('OP001', 'EXC-01', { 'Oli mesin': { kondisi: 'rusak', ket: 'Oli bocor' } }, 'awal', foto);
  assert.equal(c.buktiPemeliharaan(baru).awal.foto[0], foto);
  assert.equal(baru.bukti.awal.oleh, 'OP001');
  assert.equal(baru.bukti.awal.waktu, baru.riwayat[0].waktu);

  e.login('admin');
  c.simpanTransisiKerusakan(laporan.id, 'ajukanhasil', 'ADM01', { hasil: 'Sudah diperbaiki', biaya: 0, bukti: { alasanTanpaInvoice: 'Perbaikan internal tanpa biaya' } });
  const baca = () => e.data().kerusakan.find(l => l.id === laporan.id);
  const pertama = baca().bukti.perbaikan[0];
  assert.deepEqual(pertama.fotoSesudah, []);
  assert.deepEqual(pertama.fotoPenggantian, []);
  assert.equal(pertama.invoice, null);
  assert.equal(pertama.alasanTanpaInvoice, 'Perbaikan internal tanpa biaya');
  e.login('manajemen');
  c.simpanTransisiKerusakan(laporan.id, 'kembalikan', 'MGR01', { alasan: 'Periksa kembali hasil' });
  e.login('admin');
  const pdf = Buffer.from('%PDF-1.7');
  const invoice = { lampiran: { nama: 'contoh.pdf', tipe: 'application/pdf', ukuran: pdf.length, src: 'data:application/pdf;base64,' + pdf.toString('base64') }, nomor: 'INV-UJI', tanggal: '2026-12-15', vendor: 'Vendor uji', jumlah: 500 };
  c.simpanTransisiKerusakan(laporan.id, 'ajukanhasil', 'ADM01', {
    hasil: 'Selesai diperiksa ulang', biaya: 500,
    bukti: { fotoSesudah: [foto], fotoPenggantian: ['data:image/jpeg;base64,AQ=='], invoice },
  });
  const akhir = baca();
  assert.equal(c.buktiPemeliharaan(akhir).awal.foto[0], laporan.foto);
  assert.match(c.rincianInvoicePerbaikan(akhir), /INV-UJI.*Vendor uji.*Rp500.*contoh\.pdf · 1 KB/);
  assert.match(c.isiBuktiPerbaikan(akhir, 'bandingkan'), /Sebelum perbaikan.*Sesudah perbaikan.*INV-UJI.*Unduh PDF invoice/);
  assert.match(c.isiBuktiPerbaikan(akhir, 'invoice'), /download="contoh.pdf"/);
  assert.deepEqual(akhir.bukti.perbaikan[0], pertama);
  assert.deepEqual(akhir.bukti.perbaikan[1], {
    fotoSesudah: [foto], fotoPenggantian: ['data:image/jpeg;base64,AQ=='], invoice, alasanTanpaInvoice: '',
    hasil: 'Selesai diperiksa ulang', biaya: 500, waktu: akhir.riwayat.at(-1).waktu, oleh: 'ADM01',
  });
});

test('penampil bukti menunjukkan lampiran historis yang tidak tersedia tanpa menyalin foto awal', () => {
  const e = lingkungan(), c = e.ctx;
  const laporan = e.data().kerusakan.find(l => l.status === 'selesai');
  assert.match(c.tombolBuktiPerbaikan(laporan), /Lihat Foto Sebelum.*Lihat Foto Sesudah.*Lihat Bukti Invoice.*Bandingkan bukti/);
  assert.match(c.isiBuktiPerbaikan(laporan, 'sebelum'), /data:image\/svg\+xml/);
  assert.match(c.isiBuktiPerbaikan(laporan, 'sesudah'), /Foto bukti belum tersedia/);
  assert.doesNotMatch(c.isiBuktiPerbaikan(laporan, 'sesudah'), /<img/);
  assert.match(c.isiBuktiPerbaikan(laporan, 'invoice'), /Lampiran invoice tidak tersedia/);
});

test('invoice perbaikan: pilihan wajib, lampiran dibatasi, dan pengecualian diaudit saat disetujui', () => {
  const e = lingkungan(), c = e.ctx;
  e.login('admin');
  const sebelum = e.state.raw;
  const simpan = bukti => c.simpanTransisiKerusakan('KR-0103', 'ajukanhasil', 'ADM01', { hasil: 'Perbaikan internal selesai', biaya: 0, bukti });
  const pdf = Buffer.from('%PDF-1.7');
  const invoice = { nomor: 'INV-UJI', vendor: 'Vendor uji', tanggal: '2026-12-15', jumlah: 0 };
  const lampiran = { nama: 'uji.pdf', tipe: 'application/pdf', ukuran: pdf.length, src: 'data:application/pdf;base64,' + pdf.toString('base64') };
  assert.throws(() => simpan({}), /Lampirkan invoice atau isi alasan/);
  assert.throws(() => simpan({ invoice: { ...invoice, tanggal: '2026-02-30', lampiran } }), /tanggal yang valid/);
  assert.throws(() => simpan({ invoice: { ...invoice, lampiran: { ...lampiran, src: 'data:text/html;base64,AA==' } } }), /JPG, PNG, atau PDF/);
  const besar = Buffer.concat([pdf, Buffer.alloc(1024 * 1024)]);
  assert.throws(() => simpan({ invoice: { ...invoice, lampiran: { ...lampiran, ukuran: besar.length, src: 'data:application/pdf;base64,' + besar.toString('base64') } } }), /melebihi 1 MB/);
  assert.equal(e.state.raw, sebelum);
  assert.equal(e.state.writes, 0);

  simpan({ alasanTanpaInvoice: 'Perbaikan internal tanpa biaya', fotoSesudah: [foto] });
  const laporan = () => e.data().kerusakan.find(l => l.id === 'KR-0103');
  assert.equal(laporan().status, 'verifikasi');
  assert.match(c.rincianInvoicePerbaikan(laporan()), /Pengecualian tanpa invoice/);
  assert.equal(laporan().bukti.perbaikan[0].invoice, null);
  e.login('manajemen');
  c.simpanTransisiKerusakan('KR-0103', 'setujui', 'MGR01');
  assert.match(e.data().audit[0].teks, /Menyetujui hasil perbaikan dan pengecualian tanpa invoice/);
});

test('persetujuan perbaikan menolak bukti tidak lengkap dan menerima revisi terbaru', () => {
  const e = lingkungan(), c = e.ctx;
  const id = 'KR-0103';
  const baca = () => e.data().kerusakan.find(l => l.id === id);
  const hasil = { hasil: 'Perbaikan internal selesai', biaya: 0, bukti: { alasanTanpaInvoice: 'Perbaikan internal tanpa biaya' } };
  e.login('admin');
  c.simpanTransisiKerusakan(id, 'ajukanhasil', 'ADM01', hasil);
  e.login('manajemen');
  const sebelum = e.state.raw;
  assert.throws(() => c.simpanTransisiKerusakan(id, 'setujui', 'MGR01'), /Foto setelah perbaikan wajib/);
  assert.equal(e.state.raw, sebelum);
  c.simpanTransisiKerusakan(id, 'kembalikan', 'MGR01', { alasan: 'Lengkapi foto setelah perbaikan', jumlahPengajuan: 1 });
  assert.match(baca().riwayat.at(-1).teks, /Lengkapi foto setelah perbaikan/);
  const revisiAwal = baca().bukti.perbaikan[0];
  e.login('admin');
  hasil.bukti.fotoSesudah = [foto];
  c.simpanTransisiKerusakan(id, 'ajukanhasil', 'ADM01', hasil);
  e.login('manajemen');
  assert.throws(() => c.simpanTransisiKerusakan(id, 'setujui', 'MGR01', { jumlahPengajuan: 1 }), /Pengajuan perbaikan sudah berubah/);
  const lengkap = e.state.raw;
  const rusak = e.data();
  rusak.kerusakan.find(l => l.id === id).bukti.perbaikan[1].alasanTanpaInvoice = '';
  e.state.raw = JSON.stringify(rusak);
  assert.throws(() => c.simpanTransisiKerusakan(id, 'setujui', 'MGR01'), /Lampirkan invoice atau isi alasan/);
  const tanpaFotoAwal = JSON.parse(lengkap);
  tanpaFotoAwal.kerusakan.find(l => l.id === id).bukti.awal = { foto: [] };
  e.state.raw = JSON.stringify(tanpaFotoAwal);
  assert.throws(() => c.simpanTransisiKerusakan(id, 'setujui', 'MGR01'), /Foto sebelum perbaikan belum tersedia/);
  e.state.raw = lengkap;
  c.simpanTransisiKerusakan(id, 'setujui', 'MGR01', { jumlahPengajuan: 2 });
  const laporan = baca();
  assert.equal(laporan.status, 'selesai');
  assert.deepEqual(laporan.bukti.perbaikan[0], revisiAwal);
  assert.deepEqual(laporan.bukti.perbaikan[1].persetujuan, { waktu: laporan.riwayat.at(-1).waktu, oleh: 'MGR01' });
});

test('persetujuan lama tanpa skema bukti tetap memakai alur historis', () => {
  const e = lingkungan(), c = e.ctx;
  e.login('manajemen');
  const laporan = e.data().kerusakan.find(l => l.status === 'verifikasi' && !l.bukti);
  c.simpanTransisiKerusakan(laporan.id, 'setujui', 'MGR01');
  const tersimpan = e.data().kerusakan.find(l => l.id === laporan.id);
  assert.equal(tersimpan.status, 'selesai');
  assert.equal(tersimpan.bukti, undefined);
});

test('hasil perbaikan: setiap komponen hilang memerlukan foto yang sudah terpasang', () => {
  const e = lingkungan(), c = e.ctx, d = e.data();
  const laporan = d.kerusakan.find(l => l.status === 'perbaikan');
  laporan.temuan = [{ item: 'Spion', kondisi: 'hilang' }, { item: 'APAR', kondisi: 'hilang' }];
  e.state.raw = JSON.stringify(d);
  e.login('admin');
  const ajukan = fotoPenggantian => c.simpanTransisiKerusakan(laporan.id, 'ajukanhasil', 'ADM01', {
    hasil: 'Komponen selesai dipasang', biaya: 500, bukti: { fotoSesudah: [foto], fotoPenggantian, alasanTanpaInvoice: 'Komponen dari stok internal' },
  });
  const spion = { item: 'Spion', src: 'data:image/jpeg;base64,AQ==' };
  const apar = { item: 'APAR', src: 'data:image/jpeg;base64,Ag==' };
  const sebelum = e.state.raw;
  assert.throws(() => ajukan([]), /foto setiap komponen/);
  assert.throws(() => ajukan([spion, spion]), /foto setiap komponen/);
  assert.throws(() => ajukan([spion, { ...apar, src: 'bukan foto' }]), /Foto hasil atau penggantian tidak valid/);
  assert.equal(e.state.raw, sebelum);
  assert.equal(e.state.writes, 0);
  ajukan([spion, apar]);
  const tersimpan = e.data().kerusakan.find(l => l.id === laporan.id);
  assert.equal(tersimpan.status, 'verifikasi');
  assert.deepEqual(tersimpan.bukti.perbaikan[0].fotoPenggantian, [spion, apar]);
  assert.deepEqual(tersimpan.bukti.perbaikan[0].fotoSesudah, [foto]);
});

test('verifikasi SIO: write gagal utuh; retry mengisi jadwal mendatang tanpa mengubah sejarah', () => {
  const e = lingkungan(), c = e.ctx; e.login('admin');
  const before = e.state.raw, old = e.data(); e.state.gagal = true;
  assert.equal(c.verifikasiSIO('AS001', old.akun.admin.nama).ok, false);
  assert.equal(e.state.raw, before); assert.equal(JSON.stringify(c.dataSekarang), before);
  e.state.gagal = false;
  assert.equal(c.verifikasiSIO('AS001', old.akun.admin.nama).ok, true);
  const saved = e.data(), opId = old.ajuanSIO.find(a => a.id === 'AS001').opId;
  assert.equal(saved.operator.find(o => o.id === opId).sio.nomor, 'SIO/EXC/2026/7781');
  const dokumen = c.daftarDokumenKepatuhan(saved).filter(a => a.pemilik.id === opId);
  assert.equal(dokumen.filter(a => a.aktif).length, 1);
  const aktif = dokumen.find(a => a.aktif);
  assert.equal(aktif.id, 'SIO-AJUAN-AS001');
  assert.equal(aktif.statusVerifikasi, 'disetujui');
  assert.equal(aktif.diputusOleh, 'ADM01');
  assert.equal(aktif.lampiran, old.ajuanSIO[0].foto);
  assert.equal(dokumen.find(a => !a.aktif).nomor, old.operator.find(o => o.id === opId).sio.nomor);
  for (const [bulan, jadwal] of Object.entries(old.jadwal)) {
    for (const [tanggal, sel] of Object.entries(jadwal[opId])) {
      if (tanggal < '2026-12-15' || sel !== 'X') assert.equal(saved.jadwal[bulan][opId][tanggal], sel);
      else assert.notEqual(saved.jadwal[bulan][opId][tanggal], 'X');
    }
  }
  assert.equal(c.verifikasiSIO('AS001', old.akun.admin.nama).ok, false);
  assert.equal(e.state.writes, 1);
});

test('rotasi bulan depan: unit siap tidak ganda, libur dan batas SIO berlaku untuk 50 operator', () => {
  const e = lingkungan(); e.login('admin');
  assert.equal(e.ctx.buatJadwalBulanBerikut('2027-01', 'ADM01').ok, true);
  const d = e.data(), month = d.jadwal['2027-01'];
  assert.equal(Object.keys(month).length, 50);
  for (const date of e.ctx.semuaTanggal('2027-01')) {
    const used = new Set();
    d.operator.forEach((op, index) => {
      const value = month[op.id][date];
      if (date > op.sio.sampai) { assert.equal(value, 'X'); return; }
      if (e.ctx.liburRotasi(index, date)) { assert.equal(value, 'L'); return; }
      if (value === 'C') return;
      const unit = d.unit.find(u => u.id === value);
      assert.ok(unit); assert.equal(unit.status, 'siap'); assert.equal(unit.jenis, op.jenis);
      assert.equal(used.has(value), false); used.add(value);
    });
  }
});

test('CSV Audit mengekspor semua hasil filter, BOM, tanda kutip, koma dan baris baru', async () => {
  const e = lingkungan(), c = e.ctx;
  const d = e.data();
  d.audit = Array.from({ length: 45 }, (_, i) => ({ waktu: Date.now() + i, peran: 'admin', pelaku: 'Rina "Uji", Admin', teks: 'gaji, catatan "uji"\nbaris kedua' }));
  d.audit.push({ waktu: Date.now(), peran: 'operator', pelaku: 'Budi', teks: 'gaji dikecualikan' });
  c.dataSekarang = d;
  c.saringAudit = { peran: 'admin', rentang: '', cari: 'GAJI', batas: 1 };
  c.unduhAudit();
  const bytes = new Uint8Array(await e.state.csv.arrayBuffer());
  assert.deepEqual([...bytes.slice(0, 3)], [239, 187, 191]);
  const csv = Buffer.from(bytes).toString('utf8');
  assert.equal((csv.match(/baris kedua/g) || []).length, 45);
  assert.ok(csv.includes('"Rina ""Uji"", Admin"'));
  assert.ok(csv.includes('"gaji, catatan ""uji""\nbaris kedua"'));
  assert.ok(!csv.includes('dikecualikan'));
  assert.equal(e.anchor.download, 'jejak-audit-2026-12-15.csv');
});

test('aksi terlindungi menolak storage rusak dan sesi berubah tanpa reset atau write', () => {
  const e = lingkungan(), c = e.ctx; e.login('admin');
  e.state.raw = '{';
  assert.throws(() => c.setujuiPengajuanIzin('IZ008', 'ADM01'), /tidak dapat dibaca/);
  assert.throws(() => c.simpanTransisiKerusakan('KR-0101', 'teruskan', 'ADM01'), /tidak dapat dibaca/);
  assert.equal(c.verifikasiSIO('AS001', 'Rina Kusumawati').ok, false);
  assert.equal(e.state.raw, '{'); assert.equal(e.state.writes, 0);
  e.state.sesi = { id: 'MGR01', peran: 'manajemen' };
  assert.throws(() => c.setujuiPengajuanIzin('IZ008', 'ADM01'), /Sesi/);
});

// Reproduksi cacat yang ditemukan pada micro-edit 6. TODO sengaja terbuka:
// exit code hijau Node tidak berarti verifikasi final lulus (lihat UJI-AKHIR.md).
test('B01 cek awal: gagal simpan menolak sukses dan tidak mengubah cache', () => {
  const e = lingkungan(), d = e.data();
  d.absen.push({ opId: 'OP001', tanggal: '2026-12-15', jam: '06:30', status: 'hadir', pos: 'Pos uji' });
  e.state.raw = JSON.stringify(d); e.ctx.dataSekarang = JSON.parse(e.state.raw);
  const before = e.state.raw; e.state.gagal = true;
  const cek = Object.fromEntries(e.ctx.CHECKLIST.map(k => [k, { kondisi: 'baik', ket: '' }]));
  const meter = d.unit.find(u => u.id === 'EXC-01').meter + 1;
  assert.throws(() => e.ctx.simpanCekAwal('OP001', 'EXC-01', { meter, foto, cek }), /belum tersimpan/);
  assert.equal(e.state.raw, before); assert.equal(JSON.stringify(e.ctx.dataSekarang), before);
});
test('B02 unggah SIO: gagal simpan mengembalikan ok=false', () => {
  const e = lingkungan(), before = e.state.raw; e.state.gagal = true;
  assert.equal(e.ctx.kirimAjuanSIO('OP001', 'SIO/EXC/2026/4421', '2031-12-15', foto).ok, false);
  assert.equal(e.state.raw, before); assert.equal(JSON.stringify(e.ctx.dataSekarang), before);
});
test('B03 unggah SIO: cache lama tetap mempertahankan audit tab lain', () => {
  const e = lingkungan(), d = e.data(); d.audit.unshift({ waktu: Date.now(), pelaku: 'Uji', peran: 'admin', teks: 'external marker' }); e.state.raw = JSON.stringify(d);
  assert.equal(e.ctx.kirimAjuanSIO('OP001', 'SIO/EXC/2026/4421', '2031-12-15', foto).ok, true);
  assert.ok(e.data().audit.some(a => a.teks === 'external marker'));
});
test('B04 ubah sel jadwal: gagal simpan mengembalikan ok=false', () => {
  const e = lingkungan(); e.login('admin'); const before = e.state.raw; e.state.gagal = true;
  assert.equal(e.ctx.ubahSelJadwal('OP001', '2026-12-16', 'C', 'Rina Kusumawati').ok, false);
  assert.equal(e.state.raw, before); assert.equal(JSON.stringify(e.ctx.dataSekarang), before);
});
test('B05 kebijakan: gagal simpan mengembalikan ok=false', () => {
  const e = lingkungan(); e.login('manajemen'); const before = e.state.raw; e.state.gagal = true;
  assert.equal(e.ctx.simpanKebijakan({ ...e.ctx.ambilData().kebijakan, upahHarian: 310000 }, 'Hendra Wijaya').ok, false);
  assert.equal(e.state.raw, before); assert.equal(JSON.stringify(e.ctx.dataSekarang), before);
});

// ---------- tambahan setelah perbaikan B01–B05 ----------
const cekBaik = c => Object.fromEntries(c.CHECKLIST.map(k => [k, { kondisi: 'baik', ket: '' }]));
function sudahAbsen(e) {
  const d = e.data();
  d.absen.push({ opId: 'OP001', tanggal: '2026-12-15', jam: '06:30', status: 'hadir', pos: 'Pos uji' });
  e.state.raw = JSON.stringify(d); e.ctx.dataSekarang = JSON.parse(e.state.raw);
  return e;
}

test('cek awal: retry setelah gagal tersimpan satu kali; kiriman ganda dari tab lain ditolak', () => {
  const e = sudahAbsen(lingkungan()), c = e.ctx;
  const meter = e.data().unit.find(u => u.id === 'EXC-01').meter + 1;
  e.state.gagal = true;
  assert.throws(() => c.simpanCekAwal('OP001', 'EXC-01', { meter, foto, cek: cekBaik(c) }), /belum tersimpan/);
  e.state.gagal = false;
  c.simpanCekAwal('OP001', 'EXC-01', { meter, foto, cek: cekBaik(c) });
  assert.equal(e.data().laporanKerja.filter(l => l.opId === 'OP001' && l.tanggal === '2026-12-15').length, 1);
  assert.throws(() => c.simpanCekAwal('OP001', 'EXC-01', { meter, foto, cek: cekBaik(c) }), /sudah tercatat/);
  assert.equal(e.state.writes, 1);
});

test('cek awal dan akhir: temuan hilang tersimpan tanpa keterangan', () => {
  const e = sudahAbsen(lingkungan()), c = e.ctx;
  const [hilang, rusak] = c.CHECKLIST;
  const awal = cekBaik(c), akhir = cekBaik(c);
  awal[hilang] = { kondisi: 'hilang' };
  akhir[hilang] = { kondisi: 'hilang', ket: 'Teks tersisa dari pilihan sebelumnya' };
  const ketRusak = 'Ada retakan pada komponen';
  awal[rusak] = akhir[rusak] = { kondisi: 'rusak', ket: ketRusak };
  const riwayat = e.data().kerusakan.find(l => l.temuan.some(t => t.kondisi === 'hilang' && t.ket));
  const meter = e.data().unit.find(u => u.id === 'EXC-01').meter + 1;
  const cekAwal = c.simpanCekAwal('OP001', 'EXC-01', { meter, foto, cek: awal });
  const cekAkhir = c.simpanCekAkhir('OP001', { meter: meter + 1, foto, cek: akhir });
  const d = e.data();
  const lap = d.laporanKerja.find(l => l.id === cekAwal.laporan.id);
  assert.equal(lap.awal.cek[hilang].ket, '');
  assert.equal(lap.akhir.cek[hilang].ket, '');
  for (const hasil of [cekAwal, cekAkhir]) {
    const report = d.kerusakan.find(l => l.id === hasil.kerusakan.id);
    assert.equal(report.temuan.find(t => t.item === hilang).ket, '');
    assert.equal(report.temuan.find(t => t.item === rusak).ket, ketRusak);
  }
  assert.deepEqual(d.kerusakan.find(l => l.id === riwayat.id), riwayat);
});

test('foto temuan terkait komponen dan unit pada cek awal serta cek akhir', () => {
  const e = sudahAbsen(lingkungan()), c = e.ctx;
  const [hilang, rusak, baik] = c.CHECKLIST;
  const fotoHilang = 'data:image/jpeg;base64,AQ==', fotoRusak = 'data:image/jpeg;base64,Ag==';
  const cek = cekBaik(c);
  cek[hilang] = { kondisi: 'hilang', foto: fotoHilang };
  cek[rusak] = { kondisi: 'rusak', ket: 'Bagian retak', foto: fotoRusak };
  cek[baik].foto = fotoHilang;
  const meter = e.data().unit.find(u => u.id === 'EXC-01').meter + 1;
  c.simpanCekAwal('OP001', 'EXC-01', { meter, foto, cek });
  const sebelum = e.state.raw;
  const akhir = { ...cek, [hilang]: { kondisi: 'hilang', foto: 'bukan foto' } };
  assert.throws(() => c.simpanCekAkhir('OP001', { meter: meter + 1, foto, cek: akhir }), /Foto temuan tidak valid/);
  assert.equal(e.state.raw, sebelum);
  c.simpanCekAkhir('OP001', { meter: meter + 1, foto, cek });
  const d = e.data();
  const laporan = d.kerusakan.filter(l => l.opId === 'OP001' && l.tanggal === '2026-12-15');
  assert.equal(laporan.length, 2);
  for (const l of laporan) {
    assert.equal(l.unitId, 'EXC-01');
    assert.deepEqual(l.bukti.awal.foto, [{ item: hilang, src: fotoHilang }, { item: rusak, src: fotoRusak }]);
    assert.equal(l.temuan.find(t => t.item === hilang).ket, '');
    const galeri = c.isiBuktiPerbaikan(l, 'sebelum');
    assert.ok(galeri.includes('src="' + fotoHilang + '"') && galeri.includes('src="' + fotoRusak + '"'));
  }
  const kerja = d.laporanKerja.find(l => l.opId === 'OP001' && l.tanggal === '2026-12-15');
  assert.equal(kerja.awal.foto, foto);
  assert.equal(kerja.akhir.cek[hilang].foto, undefined);
});

test('cek akhir: gagal simpan tidak mengubah laporan, meter, atau cache', () => {
  const e = sudahAbsen(lingkungan()), c = e.ctx;
  const meter = e.data().unit.find(u => u.id === 'EXC-01').meter + 1;
  c.simpanCekAwal('OP001', 'EXC-01', { meter, foto, cek: cekBaik(c) });
  const before = e.state.raw; e.state.gagal = true;
  assert.throws(() => c.simpanCekAkhir('OP001', { meter: meter + 8, foto, cek: cekBaik(c) }), /belum tersimpan/);
  assert.equal(e.state.raw, before); assert.equal(JSON.stringify(c.dataSekarang), before);
});

test('jadwal: buat ulang rotasi yang gagal tersimpan tidak mengubah cache', () => {
  const e = lingkungan(); e.login('admin');
  const before = e.state.raw; e.state.gagal = true;
  assert.equal(e.ctx.buatRotasiBulan('2026-12', 'Rina Kusumawati').ok, false);
  assert.equal(e.state.raw, before); assert.equal(JSON.stringify(e.ctx.dataSekarang), before);
  e.state.gagal = false;
  assert.equal(e.ctx.buatRotasiBulan('2026-12', 'Rina Kusumawati').ok, true);
  assert.ok(e.data().audit[0].teks.includes('jadwal Desember 2026'));
});

test('kebijakan dan jadwal: simpan dari cache lama mempertahankan audit tab lain', () => {
  const e = lingkungan(); e.login('manajemen');
  const d = e.data(); d.audit.unshift({ waktu: Date.now(), pelaku: 'Uji', peran: 'admin', teks: 'external marker' }); e.state.raw = JSON.stringify(d);
  assert.equal(e.ctx.simpanKebijakan({ ...e.ctx.ambilData().kebijakan, upahHarian: 310000 }, 'Hendra Wijaya').ok, true);
  assert.equal(e.ctx.ubahSelJadwal('OP001', '2026-12-16', 'C', 'Rina Kusumawati').ok, true);
  const akhir = e.data();
  assert.equal(akhir.kebijakan.upahHarian, 310000);
  assert.equal(akhir.jadwal['2026-12'].OP001['2026-12-16'], 'C');
  assert.ok(akhir.audit.some(a => a.teks === 'external marker'));
});
