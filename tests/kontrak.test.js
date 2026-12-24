const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// Storage dan sesi terisolasi; tidak menyentuh origin browser pengguna.
const HARI = '2026-12-22', T = 'KTR-2026-014', Q = 'KTR-2026-015', BARU = 'KTR-2027-016';
function lingkungan() {
  const state = { raw: null, sesi: null, gagal: false };
  const ctx = vm.createContext({
    document: { addEventListener() {} },
    localStorage: {
      getItem: k => k === 'albera:sesi' ? JSON.stringify(state.sesi) : state.raw,
      setItem(k, v) { if (state.gagal) throw Error('quota'); state.raw = v; },
      removeItem(k) { if (k === 'albera:sesi') state.sesi = null; }
    }
  });
  for (const n of ['umum', 'data', 'gaji', 'antrian', 'kontrak', 'kebijakan']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', n + '.js'), 'utf8'), ctx, { filename: n });
  }
  ctx.hariIni = () => HARI;
  ctx.kabari = () => {};
  ctx.dataKontrak();
  const data = () => JSON.parse(state.raw);
  return { ctx, state, data, login: (id, peran) => { state.sesi = { id, peran }; }, laporan: (k, t) => data().laporanHarian.find(l => l.kontrakId === k && l.tanggal === t) };
}
const semuaCek = (l, nilai = 'ada') => ({
  orang: Object.fromEntries(l.orang.map(o => [o.opId, nilai])), alat: Object.fromEntries(l.alat.map(a => [a.unitId, nilai]))
});
const pilihan = r => ({ orang: r.orang.filter(o => o.pilih).map(o => o.opId), alat: r.alat.filter(a => a.pilih).map(a => a.unitId) });
const isian = (x = {}) => ({ partnerId: 'PTN01', proyek: 'Galian saluran tahap 1', lokasi: 'Pos Kumpul Utama, Workshop Cikarang', mulai: HARI, sampai: '2027-02-28', kebutuhan: [{ jenis: 'EXC', orang: 2, unit: 2 }], ...x });

test('data contoh: laporan cuma berisi orang yang absen di lokasi kontrak, tanpa orang atau unit ganda', () => {
  const d = lingkungan().data();
  for (const l of d.laporanHarian) {
    const k = d.kontrak.find(x => x.id === l.kontrakId);
    for (const o of l.orang) assert.ok(d.absen.some(a => a.opId === o.opId && a.tanggal === l.tanggal && a.pos === k.lokasi));
    assert.equal(new Set(l.orang.map(o => o.opId)).size, l.orang.length);
    assert.equal(new Set(l.alat.map(a => a.unitId)).size, l.alat.length);
  }
});

test('laporan kontrak mengaitkan bukti lokasi berdasarkan ID setelah pos diganti nama', () => {
  const e = lingkungan(), d = e.data();
  const k = d.kontrak.find(x => x.id === T);
  const pos = d.lokasiAbsensi.find(x => x.id === 'POS-B');
  pos.nama = 'Pos masuk baru';
  d.absen = [
    { opId: 'OP001', tanggal: HARI, jam: '07:00', pos: pos.nama + ', ' + pos.proyek, buktiLokasi: { lokasiId: pos.id } },
    { opId: 'OP002', tanggal: HARI, jam: '07:01', pos: k.lokasi },
    { opId: 'OP003', tanggal: HARI, jam: '07:02', pos: k.lokasi, buktiLokasi: { lokasiId: 'POS-C' } },
  ];
  const orang = e.ctx.rancangLaporan(k, HARI, d).orang;
  assert.deepEqual(Array.from(orang, o => o.opId).sort(), ['OP001', 'OP002']);
  const tabrakan = e.ctx.periksaIsianKontrak(isian({ lokasiId: pos.id, lokasi: pos.nama + ', ' + pos.proyek }), d);
  assert.match(tabrakan.lokasi, new RegExp(T));
  e.state.raw = JSON.stringify(d);
  e.login('ADM01', 'admin');
  const lokasi = d.lokasiAbsensi.find(x => x.id === 'POS-UTAMA');
  lokasi.nama = 'Pos workshop baru';
  e.state.raw = JSON.stringify(d);
  const hasil = e.ctx.ajukanKontrak(isian({ lokasiId: lokasi.id, lokasi: lokasi.nama + ', ' + lokasi.proyek }));
  assert.equal(hasil.ok, true);
  assert.equal(hasil.kontrak.lokasiId, lokasi.id);
});

test('data lama tanpa kontrak dilengkapi tanpa mengubah isi lainnya; akun partner bisa login', () => {
  const e = lingkungan(), lama = e.data();
  delete lama.kontrak; delete lama.partner; delete lama.laporanHarian;
  e.state.raw = JSON.stringify(lama); e.ctx.dataSekarang = null;
  e.ctx.dataKontrak();
  const baru = e.data();
  assert.equal(baru.partner.length, 3);
  assert.deepEqual(baru.absen, lama.absen); assert.deepEqual(baru.audit, lama.audit);
  assert.equal(e.ctx.cekLogin('ptn01', 'demo2026').sesi.peran, 'partner');
  assert.equal(e.ctx.halamanAwal('partner'), 'partner/persetujuan.html');
});

test('migrasi kontrak bisa diulang setelah kuota penuh dan mempertahankan riwayat serta lampiran', () => {
  const e = lingkungan(), c = e.ctx, lama = e.data();
  const k = lama.kontrak.find(x => x.id === T);
  delete k.nomor;
  k.dokumenKontrak = { nama: 'kontrak-lama.pdf', src: 'data:application/pdf;base64,JVBERi0xLjc=' };
  k.riwayatPerpanjangan = [{ status: 'disetujui', sampaiDiusulkan: k.sampai }];
  lama.laporanKerja[0] = { id: 'LK-HISTORIS', awal: { foto: 'data:image/jpeg;base64,AA==' } };
  const sebelum = JSON.stringify(lama);
  e.state.raw = sebelum;
  c.dataSekarang = null;
  e.state.gagal = true;
  assert.equal(c.cariKontrak(T).nomor, T);
  assert.equal(e.state.raw, sebelum);

  e.state.gagal = false;
  c.dataSekarang = null;
  c.dataKontrak();
  assert.deepEqual(e.data(), { ...lama, kontrak: lama.kontrak.map(x => x.id === T ? { ...x, nomor: T } : x) });
  const sesudah = e.state.raw;
  c.dataSekarang = null;
  c.dataKontrak();
  assert.equal(e.state.raw, sesudah);
});

test('data tersimpan yang rusak tidak diganti saat memuat atau mengubah kontrak', () => {
  const e = lingkungan(), c = e.ctx, data = e.data();
  e.login('ADM01', 'admin');
  for (const mentah of ['{', '', 'null', JSON.stringify({ operator: [] }),
    JSON.stringify({ ...data, partner: {} }), JSON.stringify({ ...data, kontrak: [null] })]) {
    e.state.raw = mentah;
    assert.equal(c.ajukanKontrak(isian()).ok, false);
    assert.equal(e.state.raw, mentah);
    c.dataSekarang = null;
    assert.throws(() => c.dataKontrak(), /tidak dapat dibaca/);
    assert.equal(e.state.raw, mentah);
    e.state.raw = JSON.stringify(data);
    c.dataSekarang = null;
    c.dataKontrak();
  }
});

test('migrasi kontrak menggunakan data terbaru ketika cache berasal dari versi sebelum perubahan tab lain', () => {
  const e = lingkungan(), c = e.ctx, lama = e.data();
  delete lama.kontrak[0].nomor;
  c.dataSekarang = JSON.parse(JSON.stringify(lama));
  lama.audit.unshift({ waktu: 1, oleh: 'Admin', teks: 'Perubahan dari tab lain' });
  e.state.raw = JSON.stringify(lama);
  c.dataKontrak();
  assert.deepEqual(e.data().audit, lama.audit);
  assert.equal(e.data().kontrak[0].nomor, lama.kontrak[0].id);
});

test('penyimpanan kontrak memeriksa format dan batas lampiran berdasarkan ukuran hasil dekode', () => {
  const e = lingkungan(), c = e.ctx;
  e.login('ADM01', 'admin');
  const buatDokumen = ukuran => {
    const isi = Buffer.alloc(ukuran);
    isi.write('%PDF-1.7');
    return { nama: 'kontrak.pdf', src: 'data:application/pdf;base64,' + isi.toString('base64') };
  };
  const sebelum = e.state.raw;
  assert.match(c.ajukanKontrak(isian({ dokumenKontrak: buatDokumen(1024 * 1024 + 1) })).pesan, /maksimal 1 MB/);
  assert.match(c.ajukanKontrak(isian({ dokumenKontrak: { nama: 'kontrak.pdf', src: 'data:application/pdf;base64,AAA' } })).pesan, /PDF, JPG, atau PNG/);
  assert.equal(e.state.raw, sebelum);
  const dokumen = buatDokumen(1024 * 1024);
  e.state.gagal = true;
  assert.equal(c.ajukanKontrak(isian({ dokumenKontrak: dokumen })).ok, false);
  assert.equal(e.state.raw, sebelum);
  e.state.gagal = false;
  const hasil = c.ajukanKontrak(isian({ dokumenKontrak: dokumen }));
  assert.equal(hasil.ok, true);
  assert.deepEqual(e.data().kontrak.find(x => x.id === hasil.kontrak.id).dokumenKontrak, dokumen);
});

test('profil perusahaan partner melengkapi data lama tanpa mengganti akun dan riwayat kontrak', () => {
  const e = lingkungan(), d = e.data();
  assert.ok(d.partner.every(p => p.simulasi && p.emailKontak.endsWith('@example.com') && p.dibuat === HARI));
  d.partner[0] = { id: 'PTN01', perusahaan: d.partner[0].perusahaan, nama: 'Kontak lama', jabatan: 'Site Manager', emailKontak: 'tersimpan@example.com' };
  d.partner.push({ id: 'PTN99', perusahaan: 'Perusahaan tersimpan', nama: 'Kontak tersimpan' });
  const sebelum = JSON.parse(JSON.stringify(d));
  e.state.raw = JSON.stringify(d);
  e.ctx.dataSekarang = null;
  e.ctx.dataKontrak();
  const setelah = e.data(), profil = setelah.partner[0];
  assert.equal(profil.id, 'PTN01');
  assert.equal(profil.nama, 'Kontak lama');
  assert.equal(profil.kontak, 'Kontak lama');
  assert.equal(profil.emailKontak, 'tersimpan@example.com');
  assert.equal(profil.industri, 'Konstruksi jalan');
  assert.equal(profil.dibuat, null);
  assert.equal(setelah.partner.at(-1).simulasi, false);
  assert.equal(setelah.partner.at(-1).alamat, null);
  assert.deepEqual(setelah.kontrak, sebelum.kontrak);
  assert.deepEqual(setelah.laporanHarian, sebelum.laporanHarian);
  assert.equal(e.ctx.lengkapiDataKontrak(setelah), false);
  assert.equal(e.ctx.cekLogin('ptn01', 'demo2026').sesi.id, 'PTN01');
});

test('metadata kontrak lama dilengkapi dan perubahan metadata berlaku setelah persetujuan', () => {
  const e = lingkungan(), c = e.ctx, d = e.data();
  const k = d.kontrak.find(x => x.id === T);
  for (const key of ['nomor', 'lingkupLayanan', 'dokumenKontrak', 'manajerId']) delete k[key];
  const riwayat = JSON.stringify(k.riwayat);
  e.state.raw = JSON.stringify(d);
  c.dataSekarang = null;
  const lama = c.cariKontrak(T);
  assert.equal(lama.nomor, T);
  assert.equal(lama.dokumenKontrak, null);
  assert.equal(lama.manajerId, null);
  assert.equal(JSON.stringify(lama.riwayat), riwayat);
  const dokumenKontrak = { nama: 'uji.pdf', src: 'data:application/pdf;base64,JVBERi0xLjc=' };
  e.login('ADM01', 'admin');
  const hasil = c.ajukanKontrak({ ...lama, lingkupLayanan: 'Penggalian dan angkut material', dokumenKontrak, manajerId: 'MGR01' }, T);
  assert.equal(hasil.ok, true);
  assert.equal(hasil.kontrak.lingkupLayanan, null);
  assert.equal(hasil.kontrak.usulan.lingkupLayanan, 'Penggalian dan angkut material');
  e.login('MGR01', 'manajemen');
  assert.equal(c.putuskanKontrak(T, true, '', hasil.kontrak.usulan.diajukan).ok, true);
  const setelah = e.data().kontrak.find(x => x.id === T);
  assert.equal(setelah.nomor, T);
  assert.equal(setelah.manajerId, 'MGR01');
  assert.deepEqual(setelah.dokumenKontrak, dokumenKontrak);
  assert.equal(setelah.lingkupLayanan, 'Penggalian dan angkut material');
  assert.equal(setelah.status, 'aktif');
});

test('Manajemen mengelola profil dan mengajukan kontrak melalui alur yang sama', () => {
  const e = lingkungan(), c = e.ctx;
  const isi = { perusahaan: 'Mitra Uji', industri: 'Konstruksi', alamat: 'Lokasi uji', kontak: 'Kontak uji',
    emailKontak: 'mitra@example.com', teleponKontak: '+1 202-555-0104', statusKemitraan: 'prospek' };
  e.login('ADM01', 'admin');
  assert.equal(c.simpanProfilPartner(null, isi).ok, false);
  e.login('MGR01', 'manajemen');
  const dibuat = c.simpanProfilPartner(null, isi).partner;
  assert.equal(dibuat.akunAktif, false);
  assert.equal(c.cekLogin(dibuat.id, 'demo2026').ok, false);
  assert.equal(c.simpanProfilPartner(dibuat.id, { ...isi, kontak: 'Kontak baru' }, dibuat).ok, true);
  assert.equal(c.simpanProfilPartner(dibuat.id, isi, dibuat).ok, false);
  const hasil = c.ajukanKontrak(isian({ partnerId: dibuat.id, lingkupLayanan: 'Galian material' }));
  assert.equal(hasil.ok, true);
  assert.equal(hasil.kontrak.status, 'diajukan');
  assert.equal(hasil.kontrak.partnerId, dibuat.id);
  assert.equal(e.data().audit[0].peran, 'manajemen');
});

test('penghentian memerlukan Manajemen dan alasan serta mempertahankan riwayat kontrak', () => {
  const e = lingkungan(), c = e.ctx;
  e.login('ADM01', 'admin');
  const lama = c.cariKontrak(T);
  const usulan = c.ajukanKontrak({ ...lama, sampai: '2027-06-30' }, T).kontrak.usulan;
  const snapshot = JSON.stringify(c.cariKontrak(T)), sebelum = e.state.raw;
  assert.equal(c.hentikanKontrak(T, 'Proyek dihentikan', snapshot).ok, false);
  e.login('MGR01', 'manajemen');
  assert.equal(c.hentikanKontrak(T, '  ', snapshot).ok, false);
  assert.equal(c.hentikanKontrak(T, 'Proyek dihentikan', '{}').ok, false);
  assert.equal(e.state.raw, sebelum);
  assert.equal(c.hentikanKontrak(T, 'Proyek dihentikan', snapshot).ok, true);
  const k = e.data().kontrak.find(x => x.id === T);
  assert.equal(k.status, 'dihentikan');
  assert.equal(k.terminasi.oleh, 'MGR01');
  assert.equal(k.terminasi.usulanDibatalkan.diajukan, usulan.diajukan);
  assert.equal(k.usulan, null);
  assert.equal(c.kontrakJalan(k, HARI), false);
  assert.equal(c.kontrakJalan(k, '2026-12-21'), true);
  assert.deepEqual(e.data().laporanHarian, JSON.parse(sebelum).laporanHarian);
  assert.match(e.data().audit[0].teks, /Proyek dihentikan/);
  assert.equal(c.putuskanKontrak(T, true, '', usulan.diajukan).ok, false);
  e.login('ADM01', 'admin');
  assert.equal(c.ajukanKontrak(isian(), T).ok, false);
  assert.equal(c.ajukanKontrak(isian({ mulai: '2027-02-30' })).ok, false);
});

test('penugasan kontrak mencegah konflik operator dan unit serta membatasi rancangan laporan', () => {
  const e = lingkungan(), c = e.ctx, d = e.data();
  const a = { opId: 'OP001', unitId: 'EXC-01', mulai: HARI, sampai: '2026-12-24' };
  d.jadwal['2026-12'].OP001[HARI] = 'EXC-01';
  d.unit.find(u => u.id === 'EXC-01').status = 'siap';
  d.absen = [
    { opId: 'OP001', tanggal: HARI, jam: '07:00', buktiLokasi: { lokasiId: 'POS-B' } },
    { opId: 'OP002', tanggal: HARI, jam: '07:00', buktiLokasi: { lokasiId: 'POS-B' } }
  ];
  e.state.raw = JSON.stringify(d);
  e.login('ADM01', 'admin');
  assert.equal(c.tambahPenugasanKontrak(T, a).ok, false);
  e.login('MGR01', 'manajemen');
  assert.equal(c.tambahPenugasanKontrak('KTR-2026-016', a).ok, false);
  assert.equal(c.tambahPenugasanKontrak(T, { ...a, mulai: '2026-12-21' }).ok, false);
  assert.equal(c.tambahPenugasanKontrak(T, a).ok, true);
  assert.match(c.tambahPenugasanKontrak(Q, { ...a, unitId: 'EXC-02' }).pesan, /bertumpang tindih/);
  assert.match(c.tambahPenugasanKontrak(Q, { ...a, opId: 'OP002' }).pesan, /bertumpang tindih/);
  assert.equal(c.tambahPenugasanKontrak(Q, { ...a, mulai: '2026-12-25', sampai: '2026-12-25' }).ok, true);
  const setelah = e.data();
  assert.deepEqual(setelah.jadwal, d.jadwal);
  assert.deepEqual(setelah.laporanHarian, d.laporanHarian);
  const tugas = c.penugasanKontrakPada(setelah, HARI);
  assert.equal(tugas.length, 1);
  assert.equal(tugas[0].lokasiId, 'POS-B');
  const r = c.rancangLaporan(setelah.kontrak.find(k => k.id === T), HARI, setelah);
  assert.deepEqual(Array.from(r.orang, o => o.opId), ['OP001']);
  assert.deepEqual(Array.from(r.alat, u => u.unitId), ['EXC-01']);
});

test('akses Partner mengikuti perusahaan sesi untuk kontrak, laporan, dan penugasan', () => {
  const e = lingkungan(), c = e.ctx, d = e.data();
  const sesi = c.cekLogin('PTN01', 'demo2026').sesi;
  assert.equal(sesi.partnerId, 'PTN01');
  d.penugasanKontrak = [{ kontrakId: T, opId: 'OP001' }, { kontrakId: Q, opId: 'OP002' }];
  const cakupan = c.cakupanPartner(d, sesi);
  assert.deepEqual(Array.from(cakupan.kontrak, k => k.id), [T]);
  assert.ok(cakupan.laporan.length && cakupan.laporan.every(l => l.kontrakId === T));
  assert.deepEqual(Array.from(cakupan.penugasan, p => p.opId), ['OP001']);
  assert.equal(c.cakupanPartner(d, { ...sesi, partnerId: 'PTN02' }).kontrak.length, 0);
  e.login('PTN01', 'partner');
  const l = d.laporanHarian.find(x => x.kontrakId === T && x.status === 'menunggu');
  d.partner.find(p => p.id === 'PTN01').akunAktif = false;
  e.state.raw = JSON.stringify(d);
  assert.equal(c.cakupanPartner(d, sesi).laporan.length, 0);
  assert.match(c.putuskanLaporan(l.id, true, semuaCek(l), '', l.revisi).pesan, /Sesi Partner tidak aktif/);
  c.location = {};
  assert.equal(c.wajibLogin('admin'), null);
  assert.equal(c.wajibLogin('manajemen'), null);
  assert.equal(c.location.href, '../index.html');
});

test('ringkasan partner hanya memakai kontrak, kehadiran, penugasan dan pemeliharaan perusahaannya', () => {
  const e = lingkungan(), c = e.ctx, d = e.data();
  c.wajibPartner = () => null;
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/partner/ringkasan.js'), 'utf8'), c);
  d.penugasanKontrak = [
    { kontrakId: T, opId: 'OP001', unitId: 'EXC-01', mulai: HARI, sampai: HARI },
    { kontrakId: Q, opId: 'OP002', unitId: 'EXC-02', mulai: HARI, sampai: HARI }
  ];
  d.laporanHarian = [
    { kontrakId: T, tanggal: HARI, status: 'menunggu', orang: [{ opId: 'OP001' }, { opId: 'OP003', cek: 'tidak' }], alat: [] },
    { kontrakId: Q, tanggal: HARI, status: 'menunggu', orang: [{ opId: 'OP002' }], alat: [] }
  ];
  d.kerusakan = [
    { id: 'R1', unitId: 'EXC-01', tanggal: HARI, status: 'selesai', biaya: 500, foto: 'internal' },
    { id: 'R2', unitId: 'EXC-02', tanggal: HARI, status: 'selesai' },
    { id: 'R3', unitId: 'EXC-03', tanggal: HARI, status: 'selesai' }
  ];
  const r = c.ringkasanPartnerPada(d, { id: 'PTN01', peran: 'partner' }, HARI);
  assert.deepEqual(Array.from(r.kontrak, k => k.id), [T]);
  assert.deepEqual(Array.from(r.tugas, p => p.opId), ['OP001']);
  assert.equal(r.hadir, 1);
  assert.equal(r.menunggu, 1);
  assert.deepEqual(Array.from(r.kerusakan, x => ({ ...x })), [{ id: 'R1', unitId: 'EXC-01', tanggal: HARI, status: 'selesai' }]);
});

test('ringkasan operasional menghitung absensi, unit dan pemeliharaan hanya untuk proyek yang boleh diakses', () => {
  const e = lingkungan(), c = e.ctx, d = e.data();
  const k = d.kontrak.find(x => x.id === T);
  d.penugasanKontrak = ['OP001', 'OP002', 'OP003', 'OP004', 'OP005'].map((opId, i) => ({
    kontrakId: i === 4 ? Q : T, opId, unitId: 'EXC-0' + (i + 1), mulai: HARI, sampai: HARI
  }));
  for (const p of d.penugasanKontrak) d.jadwal['2026-12'][p.opId][HARI] = 'C';
  d.jadwal['2026-12'].OP004[HARI] = 'L';
  d.izin = [{ opId: 'OP003', mulai: HARI, sampai: HARI, status: 'disetujui' }];
  d.absen = [{ opId: 'OP001', tanggal: HARI, jam: '07:00', pos: k.lokasi, status: 'hadir' }];
  d.laporanHarian = [{ kontrakId: T, tanggal: HARI, status: 'menunggu',
    orang: [{ opId: 'OP001', jam: '07:00' }], alat: [{ unitId: 'EXC-01' }] }];
  d.verifikasiAbsensiPartner = [
    { kontrakId: T, partnerId: 'PTN01', opId: 'OP001', tanggal: HARI, jamAbsen: '07:00', status: 'disetujui' },
    { kontrakId: T, partnerId: 'PTN02', opId: 'OP001', tanggal: HARI, jamAbsen: '07:00', status: 'ditolak' }
  ];
  d.unit.forEach(u => { u.status = u.id === 'EXC-02' ? 'diperbaiki' : 'siap'; });
  d.kerusakan = [
    { unitId: 'EXC-01', tanggal: HARI, status: 'selesai', biaya: 12345 },
    { unitId: 'EXC-02', tanggal: HARI, status: 'perbaikan' },
    { unitId: 'EXC-05', tanggal: HARI, status: 'selesai' }
  ];
  const partner = { id: 'PTN01', peran: 'partner' }, manajer = { id: d.akun.manajemen.id, peran: 'manajemen' };
  const hasil = c.ringkasanOperasionalKontrak(d, partner, T, HARI);
  assert.deepEqual({ ...hasil }, {
    durasi: c.selisihHari(k.mulai, k.sampai) + 1, berjalan: true, operator: 4, cakupanAbsensi: 2,
    hadir: 1, terverifikasi: 1, selisih: 1, unit: 4, unitSiap: 3, pemeliharaan: 2, pemeliharaanSelesai: 1
  });
  assert.deepEqual(c.ringkasanOperasionalKontrak(d, manajer, T, HARI), hasil);
  assert.equal(c.ringkasanOperasionalKontrak(d, partner, Q, HARI), null);
  assert.equal(c.ringkasanOperasionalKontrak(d, { ...manajer, id: 'PTN01' }, T, HARI), null);
  assert.ok(c.ringkasanOperasionalKontrak(d, manajer, Q, HARI));
  k.status = 'dihentikan';
  k.terminasi = { tanggal: HARI };
  assert.deepEqual({ ...c.ringkasanOperasionalKontrak(d, partner, T, HARI) },
    { durasi: c.selisihHari(k.mulai, HARI), berjalan: false });
});

test('monitor absensi partner menggabungkan bukti pos, shift, dan keputusan yang sesuai perusahaan', () => {
  const e = lingkungan(), c = e.ctx, d = e.data();
  c.wajibPartner = () => null;
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/partner/absensi.js'), 'utf8'), c);
  d.penugasanKontrak = [
    { kontrakId: T, opId: 'OP001', mulai: HARI, sampai: HARI, lokasiId: 'POS-B' },
    { kontrakId: Q, opId: 'OP002', mulai: HARI, sampai: HARI, lokasiId: 'POS-C' }
  ];
  d.jadwal['2026-12'].OP001[HARI] = 'C';
  d.absen = [{ opId: 'OP001', tanggal: HARI, jam: '07:30', status: 'terlambat', pos: 'Pos B',
    buktiLokasi: { lokasiId: 'POS-B', status: 'dalam_radius', jarakMeter: 9, akurasiMeter: 4, lintang: -6 } }];
  d.laporanHarian = [{ kontrakId: T, tanggal: HARI, status: 'ditolak', orang: [
    { opId: 'OP001', jam: '07:30', cek: 'ada' }, { opId: 'OP002', jam: '07:35', cek: 'tidak' }
  ] }];
  const daftar = c.absensiPartnerPada(d, { id: 'PTN01', peran: 'partner' }, HARI);
  assert.deepEqual(Array.from(daftar, r => r.opId), ['OP001']);
  const r = daftar[0];
  assert.equal(r.shift, 'Cadangan');
  assert.equal(r.status, 'terlambat');
  assert.equal(r.verifikasi, 'tinjau');
  assert.deepEqual({ ...r.lokasi }, { pos: 'Pos B', jarakMeter: 9, akurasiMeter: 4 });
  d.absen[0].buktiLokasi.lokasiId = 'POS-C';
  assert.equal(c.absensiPartnerPada(d, { id: 'PTN01', peran: 'partner' }, HARI)[0].lokasi, null);
});

test('keputusan absensi Partner disimpan terpisah dan hanya bisa dibuat untuk perusahaannya', () => {
  const e = lingkungan(), c = e.ctx, d = e.data();
  d.penugasanKontrak = [{ kontrakId: T, opId: 'OP001', mulai: HARI, sampai: HARI, lokasiId: 'POS-B' }];
  d.absen = [{ opId: 'OP001', tanggal: HARI, jam: '07:30', status: 'terlambat', pos: d.kontrak.find(k => k.id === T).lokasi }];
  d.laporanHarian = [];
  e.state.raw = JSON.stringify(d);
  const kunci = { kontrakId: T, opId: 'OP001', tanggal: HARI, jamAbsen: '07:30', revisi: 0 };
  e.login('PTN02', 'partner');
  assert.equal(c.putuskanAbsensiPartner(kunci, 'disetujui', '').ok, false);
  e.login('PTN01', 'partner');
  assert.equal(c.putuskanAbsensiPartner(kunci, 'ditolak', '').ok, false);
  assert.equal(c.putuskanAbsensiPartner(kunci, 'tinjau', 'Perlu konfirmasi').ok, true);
  assert.equal(c.putuskanAbsensiPartner(kunci, 'disetujui', '').ok, false);
  assert.equal(c.putuskanAbsensiPartner({ ...kunci, revisi: 1 }, 'ditolak', 'Tidak berada di area kerja').ok, true);
  const hasil = e.data();
  assert.deepEqual(hasil.absen, d.absen);
  assert.deepEqual(hasil.laporanHarian, d.laporanHarian);
  assert.deepEqual(hasil.verifikasiAbsensiPartner.map(v => v.status), ['tinjau', 'ditolak']);
  assert.equal(hasil.verifikasiAbsensiPartner[1].oleh, 'PTN01');
  assert.equal(c.absensiPartnerPada(hasil, e.state.sesi, HARI)[0].verifikasi, 'ditolak');
});

test('tindak lanjut absensi Partner dikelompokkan per proyek dan tanggal, lalu hilang setelah diputuskan', () => {
  const e = lingkungan(), c = e.ctx, d = e.data();
  const partner = { id: 'PTN01', peran: 'partner' };
  const pos = d.kontrak.find(k => k.id === T).lokasi;
  d.laporanHarian = [];
  d.penugasanKontrak = ['OP001', 'OP002'].map(opId => ({ kontrakId: T, opId, mulai: HARI, sampai: HARI }));
  d.absen = ['OP001', 'OP002'].map(opId => ({ opId, tanggal: HARI, jam: '07:00', status: 'hadir', pos }));
  d.verifikasiAbsensiPartner = ['OP001', 'OP002'].map(opId => ({
    kontrakId: T, partnerId: 'PTN01', opId, tanggal: HARI, jamAbsen: '07:00', status: 'tinjau'
  }));
  const daftar = () => Array.from(c.absensiPerluTinjauPartner(d, partner, HARI), item => [item.kontrakId, item.tanggal, item.jumlah]);
  assert.deepEqual(daftar(), [[T, HARI, 2]]);
  assert.equal(c.absensiPerluTinjauPartner(d, { ...partner, id: 'PTN02' }, HARI).length, 0);
  d.verifikasiAbsensiPartner.push({ ...d.verifikasiAbsensiPartner[0], status: 'disetujui' });
  assert.deepEqual(daftar(), [[T, HARI, 1]]);
  d.absen[1].jam = '07:01';
  assert.deepEqual(daftar(), []);
});

test('selisih absensi masuk antrian Manajemen dan resolusi internal menutup tindak lanjut Partner', () => {
  const e = lingkungan(), c = e.ctx, d = e.data();
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/absensi.js'), 'utf8'), c);
  const pos = d.kontrak.find(k => k.id === T).lokasi;
  d.laporanHarian = [];
  d.penugasanKontrak = [{ kontrakId: T, opId: 'OP001', unitId: 'EXC-01', mulai: HARI, sampai: HARI }];
  d.absen = [{ opId: 'OP001', tanggal: HARI, jam: '07:00', status: 'hadir', pos }];
  e.state.raw = JSON.stringify(d);
  const partner = { id: 'PTN01', peran: 'partner' };
  const kunci = { kontrakId: T, opId: 'OP001', tanggal: HARI, jamAbsen: '07:00' };
  const tugas = () => c.hitungAntrianManajemen(e.data()).filter(item => item.jenis === 'selisih-absensi');
  const tindakLanjut = () => c.absensiPerluTinjauPartner(e.data(), partner, HARI);
  const notifikasi = () => c.daftarNotif('manajemen').filter(n => n.kode && n.kode.startsWith('selisih-absensi:'));
  e.login(partner.id, partner.peran);
  const pertama = c.putuskanAbsensiPartner({ ...kunci, revisi: 0 }, 'tinjau', 'Perlu konfirmasi');
  assert.equal(pertama.ok, true);
  assert.equal(tugas().length, 1);
  assert.equal(tindakLanjut().length, 1);
  const idTugas = tugas()[0].id;
  const kedua = c.putuskanAbsensiPartner({ ...kunci, revisi: 1 }, 'tinjau', 'Perlu bukti tambahan');
  assert.equal(kedua.ok, true);
  assert.deepEqual(Array.from(tugas(), item => [item.id, item.keputusan.revisi]), [[idTugas, 2]]);
  assert.equal(notifikasi().length, 1);
  assert.equal(new URL(notifikasi()[0].link, 'https://example.test/').searchParams.get('tinjau'),
    c.kunciKeputusanAbsensi(kedua.keputusan));
  assert.equal(c.absensiPerluTinjauPartner(e.data(), { ...partner, id: 'PTN02' }, HARI).length, 0);

  e.login('MGR01', 'manajemen');
  const sebelum = e.data();
  assert.throws(() => c.simpanResolusiAbsensi(c.kunciKeputusanAbsensi(pertama.keputusan),
    'absen_dikonfirmasi', 'Supervisor mengonfirmasi absen'), /sudah berubah/);
  c.simpanResolusiAbsensi(c.kunciKeputusanAbsensi(kedua.keputusan), 'absen_dikonfirmasi', 'Supervisor mengonfirmasi absen');
  const selesai = e.data();
  assert.equal(tugas().length, 0);
  assert.equal(tindakLanjut().length, 0);
  assert.equal(notifikasi().length, 0);
  assert.deepEqual(selesai.absen, sebelum.absen);
  assert.deepEqual(selesai.verifikasiAbsensiPartner, sebelum.verifikasiAbsensiPartner);
  assert.deepEqual(selesai.gaji, sebelum.gaji);
  assert.equal(c.absensiPartnerPada(selesai, partner, HARI)[0].diselesaikanInternal, true);

  e.login(partner.id, partner.peran);
  assert.equal(c.putuskanAbsensiPartner({ ...kunci, revisi: 2 }, 'ditolak', 'Bukti baru tidak sesuai').ok, true);
  assert.deepEqual(Array.from(tugas(), item => [item.id, item.status]), [[idTugas, 'ditolak']]);
  assert.equal(c.absensiPartnerPada(e.data(), partner, HARI)[0].diselesaikanInternal, false);
});

test('alat Partner menampilkan bukti foto disetujui tanpa dokumen dan biaya internal', () => {
  const e = lingkungan(), c = e.ctx, d = e.data();
  c.wajibPartner = () => null;
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/partner/alat.js'), 'utf8'), c);
  d.penugasanKontrak = [
    { kontrakId: T, opId: 'OP001', unitId: 'EXC-01', mulai: HARI, sampai: HARI },
    { kontrakId: Q, opId: 'OP002', unitId: 'EXC-02', mulai: HARI, sampai: HARI }
  ];
  d.laporanKerja = [{ unitId: 'EXC-01', tanggal: HARI, awal: {} }];
  d.laporanHarian = [
    { kontrakId: T, tanggal: HARI, alat: [{ unitId: 'EXC-03' }] },
    { kontrakId: Q, tanggal: HARI, alat: [{ unitId: 'EXC-04' }] }
  ];
  const foto = 'data:image/jpeg;base64,AA==';
  const bukti = { awal: { foto: [foto] }, perbaikan: [
    { fotoSesudah: ['data:image/jpeg;base64,AQ=='], invoice: { vendor: 'Internal' }, persetujuan: { oleh: 'MGR01' } },
    { fotoSesudah: ['data:image/jpeg;base64,Ag=='] }
  ] };
  d.kerusakan = [
    { id: 'R1', unitId: 'EXC-01', tanggal: HARI, status: 'selesai', biaya: 500, bukti },
    { id: 'R2', unitId: 'EXC-01', tanggal: HARI, status: 'verifikasi', bukti },
    { id: 'R3', unitId: 'EXC-02', tanggal: HARI, status: 'selesai', bukti }
  ];
  const alat = c.alatPartnerPada(d, { id: 'PTN01', peran: 'partner' }, HARI);
  assert.deepEqual(Array.from(alat, u => u.id), ['EXC-01', 'EXC-03']);
  assert.equal(alat[0].inspeksi, 'Cek awal tercatat');
  const [selesai, menunggu] = alat[0].laporan;
  assert.equal(selesai.sebelum[0].src, foto);
  assert.equal(selesai.sesudah[0].src, 'data:image/jpeg;base64,AQ==');
  assert.equal(menunggu.sesudah.length, 0);
  assert.doesNotMatch(JSON.stringify(alat), /invoice|Internal|biaya|MGR01/);
});

test('rincian kontrak Partner hanya memuat syarat disetujui dan penugasan milik perusahaan', () => {
  const e = lingkungan(), c = e.ctx, d = e.data();
  c.wajibPartner = () => null;
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/partner/kontrak.js'), 'utf8'), c);
  const k = d.kontrak.find(x => x.id === T);
  k.nomor = 'UJI-014';
  k.lingkupLayanan = 'Lingkup disetujui';
  k.usulan = { lingkupLayanan: 'Usulan internal' };
  k.dokumenKontrak = { nama: 'internal.pdf' };
  k.status = 'dihentikan';
  k.terminasi = { tanggal: '2026-12-23' };
  d.penugasanKontrak = [
    { kontrakId: T, opId: 'OP001', unitId: 'EXC-01', mulai: HARI, sampai: '2026-12-24' },
    { kontrakId: Q, opId: 'OP002', unitId: 'EXC-02', mulai: HARI, sampai: '2026-12-24' }
  ];
  const sesi = { id: 'PTN01', peran: 'partner' };
  const detail = c.detailKontrakPartner(d, sesi, T);
  assert.equal(detail.nomor, 'UJI-014');
  assert.equal(detail.lingkup, 'Lingkup disetujui');
  assert.equal(detail.manajer, d.akun.manajemen.nama);
  assert.deepEqual(Array.from(detail.penugasan, p => [p.unitId, p.sampai]), [['EXC-01', HARI]]);
  assert.equal(c.detailKontrakPartner(d, sesi, Q), null);
  assert.doesNotMatch(JSON.stringify(detail), /internal\.pdf|Usulan internal/);
});

test('batas pengingat kontrak dapat diubah dan kontrak berakhir menolak penugasan baru', () => {
  const e = lingkungan(), c = e.ctx, d = e.data();
  delete d.kebijakan.peringatanKontrak;
  const kontrak = d.kontrak.find(k => k.id === Q);
  assert.equal(c.hariPeringatanKontrak(d), 30);
  assert.equal(c.statusKontrak(kontrak, d), 'segera');
  e.state.raw = JSON.stringify(d);
  e.login('ADM01', 'admin');
  assert.throws(() => c.simpanPeringatanKontrak(5, 30), /Sesi Manajemen/);
  e.login('MGR01', 'manajemen');
  assert.throws(() => c.simpanPeringatanKontrak(366, 30), /0 dan 365/);
  assert.equal(c.simpanPeringatanKontrak(5, 30).ok, true);
  assert.equal(c.statusKontrak(kontrak, e.data()), 'aktif');
  const terbaru = e.data(), habis = terbaru.kontrak.find(k => k.id === Q);
  habis.sampai = '2026-12-21';
  e.state.raw = JSON.stringify(terbaru);
  assert.equal(c.statusKontrak(habis, terbaru), 'berakhir');
  assert.match(c.notifMasaKontrak(terbaru, [habis])[0].judul, /sudah berakhir/);
  assert.equal(c.tambahPenugasanKontrak(Q, { opId: 'OP001', unitId: 'EXC-01', mulai: HARI, sampai: HARI }).ok, false);
  assert.deepEqual(e.data().laporanHarian, d.laporanHarian);
});

test('perbandingan: selisih orang dan unit disebut, yang ditandai tidak ada tidak dihitung', () => {
  const c = lingkungan().ctx, butuh = [{ jenis: 'EXC', orang: 2, unit: 1 }];
  const orang = [{ jenis: 'EXC', cek: 'ada' }, { jenis: 'EXC', cek: '' }], alat = [{ jenis: 'EXC', cek: 'ada' }];
  assert.equal(c.teksSelisih(c.bandingkanLaporan(orang, alat, butuh)), '');
  orang[1].cek = 'tidak';
  assert.equal(c.teksSelisih(c.bandingkanLaporan(orang, alat, butuh)), 'kurang 1 orang Excavator');
  assert.match(c.teksSelisih(c.bandingkanLaporan(orang, alat.concat({ jenis: 'DT', cek: 'ada' }), butuh)), /lebih 1 unit Dump Truck/);
});

test('partner menyetujui: semua harus ditandai ada, progres naik, tidak bisa dua kali', () => {
  const e = lingkungan(), c = e.ctx, l = e.laporan(T, HARI);
  const sebelum = c.progresKontrak(c.cariKontrak(T)).orang;
  e.login('PTN01', 'partner');
  assert.equal(c.putuskanLaporan(l.id, true, { orang: {}, alat: {} }, '', 0).ok, false);
  assert.equal(c.putuskanLaporan(l.id, true, semuaCek(l), '', 0).ok, true);
  assert.equal(e.laporan(T, HARI).status, 'disetujui');
  assert.ok(c.progresKontrak(c.cariKontrak(T)).orang > sebelum);
  assert.equal(e.data().audit[0].peran, 'partner');
  assert.equal(c.putuskanLaporan(l.id, true, semuaCek(l), '', 0).ok, false);
});

test('partner lain dan peran lain tidak bisa memutuskan laporan', () => {
  const e = lingkungan(), l = e.laporan(T, HARI), sebelum = e.state.raw;
  e.login('PTN02', 'partner');
  assert.match(e.ctx.putuskanLaporan(l.id, true, semuaCek(l), '', 0).pesan, /bukan milik/);
  e.login('ADM01', 'admin');
  assert.match(e.ctx.putuskanLaporan(l.id, true, semuaCek(l), '', 0).pesan, /Sesi/);
  assert.equal(e.state.raw, sebelum);
});

test('tolak lalu perbaiki: alasan dan penjelasan wajib, revisi lama tidak bisa diputuskan', () => {
  const e = lingkungan(), c = e.ctx, l = e.laporan(T, HARI);
  e.login('PTN01', 'partner');
  assert.equal(c.putuskanLaporan(l.id, false, semuaCek(l, 'tidak'), 'x', 0).ok, false);
  assert.equal(c.putuskanLaporan(l.id, false, semuaCek(l, 'tidak'), 'DT belum datang.', 0).ok, true);
  assert.ok(c.hitungAntrianAdmin(e.data(), HARI).some(i => i.id === 'laporan:' + T + '|' + HARI));
  e.login('ADM01', 'admin');
  const p = pilihan(c.rancangLaporan(c.cariKontrak(T), HARI));
  assert.match(c.kirimLaporan(T, HARI, p, '').pesan, /penjelasan/);
  assert.equal(c.kirimLaporan(T, HARI, p, 'DT sudah sampai.').ok, true);
  const ulang = e.laporan(T, HARI);
  assert.equal(ulang.revisi, 1); assert.equal(ulang.status, 'menunggu'); assert.ok(ulang.orang.every(o => o.cek === ''));
  assert.equal(e.data().laporanHarian.filter(x => x.kontrakId === T && x.tanggal === HARI).length, 1);
  e.login('PTN01', 'partner');
  assert.match(c.putuskanLaporan(l.id, true, semuaCek(ulang), '', 0).pesan, /berubah/);
  assert.equal(c.putuskanLaporan(l.id, true, semuaCek(ulang), '', 1).ok, true);
});

test('admin kirim laporan hari ini: orang di luar lokasi, hari depan, dan kiriman ganda ditolak', () => {
  const e = lingkungan(), c = e.ctx;
  e.login('ADM01', 'admin');
  const p = pilihan(c.rancangLaporan(c.cariKontrak(Q), HARI));
  assert.equal(c.kirimLaporan(Q, HARI, { orang: ['OP001'], alat: [] }).ok, false);
  assert.equal(c.kirimLaporan(Q, HARI, { orang: [], alat: [] }).ok, false);
  assert.equal(c.kirimLaporan(Q, '2026-12-23', p).ok, false);
  assert.equal(c.kirimLaporan(Q, HARI, p).ok, true);
  assert.equal(c.kirimLaporan(Q, HARI, p).ok, false);
  assert.ok(!c.hitungAntrianAdmin(e.data(), HARI).some(i => i.id === 'laporan:' + Q + '|' + HARI));
});

test('laporan yang gagal tersimpan tidak mengubah cache', () => {
  const e = lingkungan(), l = e.laporan(T, HARI), sebelum = e.state.raw;
  e.login('PTN01', 'partner'); e.state.gagal = true;
  assert.match(e.ctx.putuskanLaporan(l.id, true, semuaCek(l), '', 0).pesan, /belum tersimpan/);
  assert.equal(e.state.raw, sebelum); assert.equal(JSON.stringify(e.ctx.dataSekarang), sebelum);
});

test('kontrak baru: validasi isian, lokasi bentrok, dan sisa unit', () => {
  const e = lingkungan(), c = e.ctx, cek = x => c.periksaIsianKontrak(isian(x), e.data(), null);
  assert.deepEqual(Object.keys(cek()), []);
  assert.ok(cek({ partnerId: '' }).partnerId); assert.ok(cek({ proyek: 'a' }).proyek);
  assert.ok(cek({ sampai: '2026-12-01' }).sampai); assert.match(cek({ lokasi: 'Pos Kumpul B, Gerbang Proyek Tol' }).lokasi, /KTR-2026-014/);
  assert.match(cek({ kebutuhan: [{ jenis: 'EXC', orang: 1, unit: 2 }] }).kebutuhan, /lebih banyak/);
  assert.match(cek({ kebutuhan: [{ jenis: 'EXC', orang: 12, unit: 12 }] }).kebutuhan, /sisa 7 unit/);
  assert.match(cek({ kebutuhan: [{ jenis: 'EXC', orang: 1.5, unit: 1 }] }).kebutuhan, /angka bulat/);
  assert.match(cek({ kebutuhan: [{ jenis: 'EXC', orang: 0, unit: 0 }] }).kebutuhan, /minimal satu/);
});

test('kontrak baru: Admin ajukan, Manajemen tolak lalu setujui, baru berlaku setelah disetujui', () => {
  const e = lingkungan(), c = e.ctx;
  e.login('ADM01', 'admin');
  const id = c.ajukanKontrak(isian()).kontrak.id;
  assert.equal(id, 'KTR-2026-017');
  assert.equal(c.ajukanKontrak(isian(), id).ok, false);
  assert.equal(c.kontrakJalan(c.cariKontrak(id), HARI), false);
  assert.equal(c.putuskanKontrak(id, true, '', c.cariKontrak(id).diajukan).ok, false);
  e.login('MGR01', 'manajemen');
  assert.equal(c.putuskanKontrak(id, false, '', c.cariKontrak(id).diajukan).ok, false);
  assert.equal(c.putuskanKontrak(id, false, 'Durasinya kependekan.', c.cariKontrak(id).diajukan).ok, true);
  e.login('ADM01', 'admin');
  assert.equal(c.ajukanKontrak(isian({ sampai: '2027-03-31' }), id).ok, true);
  e.login('MGR01', 'manajemen');
  assert.equal(c.putuskanKontrak(id, true, '', 1).ok, false);
  assert.equal(c.putuskanKontrak(id, true, '', c.cariKontrak(id).diajukan).ok, true);
  assert.equal(c.kontrakJalan(c.cariKontrak(id), HARI), true);
});

test('perpanjangan: kontrak lama berlaku sampai disetujui, laporan lama memakai kebutuhan lama', () => {
  const e = lingkungan(), c = e.ctx, k = c.cariKontrak(T), kebutuhanLama = JSON.stringify(e.laporan(T, HARI).kebutuhan);
  const ubah = { ...k, sampai: '2027-06-30', kebutuhan: [{ jenis: 'EXC', orang: 4, unit: 4 }] };
  e.login('ADM01', 'admin');
  assert.match(c.ajukanKontrak({ ...k, kebutuhan: k.kebutuhan }, T).pesan, /Belum ada yang diubah/);
  assert.equal(c.ajukanKontrak(ubah, T).ok, true);
  assert.equal(c.cariKontrak(T).sampai, '2027-03-31');
  assert.ok(c.hitungAntrianManajemen(e.data()).some(i => i.id === 'kontrak:' + T && i.status === 'perubahan'));
  e.login('MGR01', 'manajemen');
  assert.equal(c.putuskanKontrak(T, true, '', c.cariKontrak(T).usulan.diajukan).ok, true);
  assert.equal(c.cariKontrak(T).sampai, '2027-06-30'); assert.equal(c.cariKontrak(T).usulan, null);
  assert.equal(JSON.stringify(e.laporan(T, HARI).kebutuhan), kebutuhanLama);
  // KTR-015 tidak bisa diperpanjang karena lokasinya sudah dipesan kontrak berikutnya
  e.login('ADM01', 'admin');
  assert.match(c.ajukanKontrak({ ...c.cariKontrak(Q), sampai: '2027-03-01' }, Q).pesan, new RegExp(BARU));
});

test('persetujuan perpanjangan menolak operator atau unit yang ditugaskan ulang setelah kontrak dipersingkat', () => {
  for (const sumberDaya of [{ opId: 'OP001', unitId: 'EXC-02' }, { opId: 'OP002', unitId: 'EXC-01' }]) {
    const e = lingkungan(), c = e.ctx;
    const akhirAwal = c.cariKontrak(T).sampai;
    const tanggalBentrok = '2026-12-24';
    e.login('MGR01', 'manajemen');
    assert.equal(c.tambahPenugasanKontrak(T, {
      opId: 'OP001', unitId: 'EXC-01', mulai: HARI, sampai: tanggalBentrok
    }).ok, true);
    assert.equal(c.ajukanKontrak({ ...c.cariKontrak(T), sampai: HARI }, T).ok, true);
    assert.equal(c.putuskanKontrak(T, true, '', c.cariKontrak(T).usulan.diajukan).ok, true);

    e.login('PTN01', 'partner');
    assert.equal(c.ajukanPerpanjanganPartner(T, akhirAwal, 'Pekerjaan masih berlangsung').ok, true);
    const versi = c.cariKontrak(T).usulan.diajukan;
    e.login('MGR01', 'manajemen');
    assert.equal(c.tambahPenugasanKontrak(Q, {
      ...sumberDaya, mulai: tanggalBentrok, sampai: tanggalBentrok
    }).ok, true);
    const sebelum = e.state.raw;
    const hasil = c.putuskanKontrak(T, true, '', versi);
    assert.equal(hasil.ok, false);
    assert.match(hasil.pesan, /bertumpang tindih dengan KTR-2026-015/);
    assert.equal(e.state.raw, sebelum);
    assert.equal(c.cariKontrak(T).sampai, HARI);
    assert.equal(c.cariKontrak(T).usulan.diajukan, versi);
    assert.deepEqual(Array.from(c.penugasanKontrakPada(e.data(), tanggalBentrok), p => p.kontrakId), [Q]);

    assert.equal(c.putuskanKontrak(T, false, 'Penugasan bertumpang tindih', versi).ok, true);
    e.login('PTN01', 'partner');
    const akhirTanpaBentrok = '2026-12-23';
    assert.equal(c.ajukanPerpanjanganPartner(T, akhirTanpaBentrok, 'Selesaikan pekerjaan sebelum penugasan lain').ok, true);
    e.login('MGR01', 'manajemen');
    assert.equal(c.putuskanKontrak(T, true, '', c.cariKontrak(T).usulan.diajukan).ok, true);
    assert.deepEqual(Array.from(c.penugasanKontrakPada(e.data(), akhirTanpaBentrok), p => p.kontrakId), [T]);
  }
});

test('Partner meminta perpanjangan untuk perusahaan sendiri dan Manajemen mencatat setiap keputusan', () => {
  const e = lingkungan(), c = e.ctx, awal = c.cariKontrak(T);
  const alasan = 'Pekerjaan masih berlangsung';
  e.login('PTN01', 'partner');
  assert.equal(c.ajukanPerpanjanganPartner(Q, '2027-06-30', alasan).ok, false);
  assert.equal(c.ajukanPerpanjanganPartner(T, awal.sampai, alasan).ok, false);
  assert.equal(c.ajukanPerpanjanganPartner(T, '2027-04-31', alasan).ok, false);
  assert.equal(c.ajukanPerpanjanganPartner(T, '2027-04-30', '').ok, false);
  assert.equal(c.ajukanPerpanjanganPartner(T, '2027-04-30', alasan).ok, true);
  const pertama = c.cariKontrak(T).usulan.diajukan;
  assert.equal(c.cariKontrak(T).sampai, awal.sampai);
  assert.equal(c.ajukanPerpanjanganPartner(T, '2027-05-31', alasan).ok, false);
  assert.ok(c.hitungAntrianManajemen(e.data()).some(i => i.id === 'kontrak:' + T));
  const tugas = () => c.hitungAntrianManajemen(e.data()).filter(i => i.id === 'kontrak:' + T);
  assert.deepEqual(Array.from(tugas(), i => i.status), ['perpanjangan']);
  assert.equal(c.daftarNotif('manajemen').filter(n => n.judul === 'Perpanjangan Partner · ' + T).length, 1);
  assert.equal(c.putuskanKontrak(T, true, '', pertama).ok, false);
  e.login('MGR01', 'manajemen');
  assert.equal(c.putuskanKontrak(T, false, 'Perlu penjadwalan ulang', pertama).ok, true);
  assert.equal(tugas().length, 0);
  assert.equal(c.cariKontrak(T).sampai, awal.sampai);
  e.login('PTN01', 'partner');
  assert.equal(c.ajukanPerpanjanganPartner(T, '2027-05-31', alasan).ok, true);
  e.login('MGR01', 'manajemen');
  assert.equal(c.putuskanKontrak(T, true, '', pertama).ok, false);
  assert.equal(c.putuskanKontrak(T, true, '', c.cariKontrak(T).usulan.diajukan).ok, true);
  e.login('PTN01', 'partner');
  assert.equal(c.ajukanPerpanjanganPartner(T, '2027-06-30', alasan).ok, true);
  e.login('MGR01', 'manajemen');
  assert.equal(c.putuskanKontrak(T, true, '', c.cariKontrak(T).usulan.diajukan).ok, true);
  const akhir = e.data().kontrak.find(k => k.id === T);
  assert.equal(akhir.sampai, '2027-06-30');
  assert.equal(akhir.usulan, null);
  assert.deepEqual(akhir.masaAsli, { mulai: awal.mulai, sampai: awal.sampai });
  assert.deepEqual(akhir.riwayatPerpanjangan.map(r => [r.status, r.periodeSebelumnya.sampai, r.sampaiDiusulkan]), [
    ['ditolak', awal.sampai, '2027-04-30'],
    ['disetujui', awal.sampai, '2027-05-31'],
    ['disetujui', '2027-05-31', '2027-06-30']
  ]);
  assert.equal(akhir.riwayatPerpanjangan[0].catatan, 'Perlu penjadwalan ulang');
  assert.equal(akhir.riwayatPerpanjangan[2].permintaanPartner.alasan, alasan);
  assert.deepEqual(akhir.kebutuhan, JSON.parse(JSON.stringify(awal.kebutuhan)));
});

test('alur B2B dari pendaftaran mitra sampai perpanjangan menjaga isolasi dan riwayat proyek', async () => {
  const e = lingkungan(), c = e.ctx, awal = e.data();
  const muat = nama => vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', nama + '.js'), 'utf8'), c, { filename: nama });
  for (const nama of ['lokasi-absensi', 'absensi', 'sio', 'jadwal', 'cekalat', 'laporanrusak', 'kerusakan']) muat(nama);
  c.wajibPartner = () => null;
  muat('partner/ringkasan');
  muat('partner/alat');
  const simpanOK = hasil => { assert.equal(hasil.ok, true, hasil.pesan); return hasil; };
  const opId = 'OP001', unitId = 'EXC-01', bulan = '2026-12', akhir = '2027-01-10';
  const fotoAwal = 'data:image/jpeg;base64,AA==', fotoSesudah = 'data:image/jpeg;base64,AQ==';
  const profil = c.profilPosisiKerja(awal.operator.find(o => o.id === opId), awal);
  const mitraLain = { id: 'PTN02', peran: 'partner' };

  e.login('MGR01', 'manajemen');
  const partner = simpanOK(c.simpanProfilPartner(null, {
    perusahaan: 'PT Mitra Integrasi', industri: 'Konstruksi', alamat: 'Workshop Cikarang',
    kontak: 'Pengawas Proyek', emailKontak: 'pengawas@example.test', teleponKontak: '+62 812 555 0100', statusKemitraan: 'aktif'
  })).partner;
  assert.equal(partner.akunAktif, false);
  e.login('ADM01', 'admin');
  const kontrak = simpanOK(c.ajukanKontrak(isian({
    partnerId: partner.id, proyek: 'Pekerjaan integrasi ALBERA', sampai: akhir,
    kebutuhan: [{ jenis: 'EXC', orang: 1, unit: 1 }]
  }))).kontrak;
  assert.equal(c.kontrakJalan(kontrak, HARI), false);
  e.login('MGR01', 'manajemen');
  simpanOK(c.putuskanKontrak(kontrak.id, true, '', kontrak.diajukan));
  const tugas = simpanOK(c.tambahPenugasanKontrak(kontrak.id, { opId, unitId, mulai: HARI, sampai: akhir })).tugas;
  const tarif = 375000;
  simpanOK(c.simpanTarifHarian({ divisiId: profil.divisi.id, posisiKerjaId: profil.posisi.id, mulai: HARI, upahHarian: tarif }, null, 'MGR01'));

  // Akun mitra baru memerlukan aktivasi di luar alur demo. Siapkan kredensial dan kondisi awal pengujian.
  const siap = e.data();
  const akun = siap.partner.find(p => p.id === partner.id);
  Object.assign(akun, { akunAktif: true, nama: akun.kontak, jabatan: 'Pengawas Proyek' });
  siap.operator.find(o => o.id === opId).sio.sampai = '2026-12-21';
  siap.ajuanSIO = siap.ajuanSIO.filter(a => a.opId !== opId);
  siap.absen = siap.absen.filter(a => a.opId !== opId || a.tanggal !== HARI);
  siap.izin = siap.izin.filter(i => i.opId !== opId || i.mulai > HARI || i.sampai < HARI);
  siap.laporanKerja = siap.laporanKerja.filter(l => l.opId !== opId || l.tanggal !== HARI);
  siap.kerusakan = siap.kerusakan.filter(l => l.unitId !== unitId || l.status === 'selesai');
  siap.unit.find(u => u.id === unitId).status = 'siap';
  Object.values(siap.jadwal[bulan]).forEach(j => { if (j[HARI] === unitId) j[HARI] = 'C'; });
  siap.jadwal[bulan][opId][HARI] = 'X';
  e.state.raw = JSON.stringify(siap);
  c.dataSekarang = null;
  e.login('ADM01', 'admin');
  const sebelumSertifikasi = c.ubahSelJadwal(opId, HARI, unitId, awal.akun.admin.nama);
  assert.equal(sebelumSertifikasi.ok, false);
  assert.match(c.kendalaSertifikasiJadwal(siap, siap.operator.find(o => o.id === opId), HARI), /SIO/i);
  e.state.sesi = simpanOK(c.cekLogin(opId, 'demo2026')).sesi;
  simpanOK(c.kirimAjuanSIO(opId, 'SIO/EXC/2026/9847', '2027-12-22', fotoAwal));
  const sio = e.data().ajuanSIO.find(a => a.opId === opId && a.status === 'menunggu');
  e.login('ADM01', 'admin');
  simpanOK(c.verifikasiSIO(sio.id, awal.akun.admin.nama));
  assert.equal(c.kendalaSertifikasiJadwal(c.ambilData(), c.cariOperator(opId), HARI), '');
  simpanOK(c.ubahSelJadwal(opId, HARI, unitId, awal.akun.admin.nama, false));
  assert.equal(c.selJadwal(opId, HARI), unitId);

  const lokasi = e.data().lokasiAbsensi.find(l => l.id === tugas.lokasiId);
  const elemen = { kirimabsen: {}, ceklokasiabsen: {}, hasillokasiabsen: {}, statusabsen: { focus() {} }, posabsen: {} };
  c.wajibLogin = () => null;
  c.el = id => elemen[id];
  c.cekForm = () => true;
  c.pasangAtasOperator = () => {};
  c.tampilPetaAbsen = () => {};
  c.Date = class extends Date {
    constructor(...args) { super(...(args.length ? args : [2026, 11, 22, 6, 45])); }
  };
  c.window = { isSecureContext: true };
  let geser = 0.02;
  c.navigator = { geolocation: { getCurrentPosition(ok) {
    ok({ timestamp: new c.Date().getTime(), coords: { latitude: lokasi.lintang + geser, longitude: lokasi.bujur, accuracy: 10 } });
  } } };
  muat('operator/absen');
  e.state.sesi = simpanOK(c.cekLogin(opId, 'demo2026')).sesi;
  c.sesi = e.state.sesi;
  c.tanggalFormAbsen = HARI;
  c.tampilFormAbsen = () => {};
  await c.cekLokasiAbsen();
  assert.equal(elemen.kirimabsen.disabled, true);
  assert.match(elemen.hasillokasiabsen.textContent, /luar jangkauan/);
  assert.equal(c.absenPada(opId, HARI), null);
  geser = 0;
  await c.cekLokasiAbsen();
  assert.equal(elemen.kirimabsen.disabled, false, elemen.hasillokasiabsen.textContent);
  await c.kirimAbsen({ preventDefault() {} });
  const absen = e.data().absen.find(a => a.opId === opId && a.tanggal === HARI);
  assert.equal(absen.buktiLokasi.lokasiId, tugas.lokasiId);
  assert.equal(absen.buktiLokasi.status, 'dalam_radius');
  assert.equal(absen.status, 'hadir');

  e.login('ADM01', 'admin');
  const laporan = simpanOK(c.kirimLaporan(kontrak.id, HARI, { orang: [opId], alat: [unitId] })).laporan;
  e.state.sesi = simpanOK(c.cekLogin(partner.id, 'demo2026')).sesi;
  const sesiMitra = e.state.sesi;
  assert.equal(c.absensiPartnerPada(e.data(), sesiMitra, HARI)[0].jam, absen.jam);
  simpanOK(c.putuskanAbsensiPartner({ kontrakId: kontrak.id, opId, tanggal: HARI, jamAbsen: absen.jam, revisi: 0 }, 'disetujui', 'Hadir di lokasi'));
  simpanOK(c.putuskanLaporan(laporan.id, true, semuaCek(laporan), '', laporan.revisi));

  e.login(opId, 'operator');
  const { kerusakan } = c.simpanCekAwal(opId, unitId, {
    meter: c.cariUnit(unitId).meter + 1, foto: fotoAwal, cek: { 'Oli mesin': { kondisi: 'rusak', ket: 'Ada kebocoran' } }
  });
  assert.equal(c.cariUnit(unitId).status, 'rusak');
  e.login('ADM01', 'admin');
  c.simpanTransisiKerusakan(kerusakan.id, 'teruskan', 'ADM01');
  e.login('MGR01', 'manajemen');
  c.simpanTransisiKerusakan(kerusakan.id, 'perbaiki', 'MGR01', { instruksi: 'Perbaiki kebocoran oli', prioritas: 'Tinggi' });
  const pdf = Buffer.from('%PDF-1.7');
  const invoice = { nomor: 'INV-INTEGRASI', vendor: 'Bengkel Uji', tanggal: HARI, jumlah: 500000,
    lampiran: { nama: 'invoice.pdf', tipe: 'application/pdf', ukuran: pdf.length, src: 'data:application/pdf;base64,' + pdf.toString('base64') } };
  e.login('ADM01', 'admin');
  c.simpanTransisiKerusakan(kerusakan.id, 'ajukanhasil', 'ADM01', {
    hasil: 'Kebocoran sudah diperbaiki', biaya: invoice.jumlah, bukti: { fotoSesudah: [fotoSesudah], invoice }
  });
  assert.equal(c.alatPartnerPada(e.data(), sesiMitra, HARI).find(u => u.id === unitId).laporan.find(l => l.id === kerusakan.id).sesudah.length, 0);
  e.login('MGR01', 'manajemen');
  c.simpanTransisiKerusakan(kerusakan.id, 'setujui', 'MGR01', { jumlahPengajuan: 1 });

  const operasional = e.data();
  const barisGaji = c.hitungGajiBulan(bulan, operasional, HARI).rincian.find(o => o.opId === opId);
  assert.equal(barisGaji.posisiKerja, profil.posisi.nama);
  assert.equal(barisGaji.rincian.find(r => r.tanggal === HARI).penghasilan, tarif);
  const dashboard = c.ringkasanPartnerPada(operasional, sesiMitra, HARI);
  assert.equal(dashboard.hadir, 1);
  assert.equal(dashboard.tugas[0].unitId, unitId);
  const ringkasan = c.ringkasanOperasionalKontrak(operasional, sesiMitra, kontrak.id, HARI);
  assert.equal(ringkasan.terverifikasi, 1);
  assert.equal(ringkasan.unitSiap, 1);
  const alatMitra = c.alatPartnerPada(operasional, sesiMitra, HARI).find(u => u.id === unitId);
  const bukti = alatMitra.laporan.find(l => l.id === kerusakan.id);
  assert.equal(bukti.sesudah[0].src, fotoSesudah);
  assert.doesNotMatch(JSON.stringify(alatMitra), /invoice\.pdf|INV-INTEGRASI|Bengkel Uji/);
  assert.equal(c.ringkasanOperasionalKontrak(operasional, mitraLain, kontrak.id, HARI), null);
  assert.equal(c.cakupanPartner(operasional, mitraLain).laporan.some(l => l.id === laporan.id), false);
  assert.equal(c.absensiPartnerPada(operasional, mitraLain, HARI).some(a => a.opId === opId), false);
  assert.equal(c.alatPartnerPada(operasional, mitraLain, HARI).some(u => u.id === unitId), false);

  e.state.sesi = sesiMitra;
  simpanOK(c.ajukanPerpanjanganPartner(kontrak.id, '2027-01-24', 'Pekerjaan tambahan telah disepakati'));
  assert.equal(c.cariKontrak(kontrak.id).sampai, akhir);
  e.login('MGR01', 'manajemen');
  simpanOK(c.putuskanKontrak(kontrak.id, true, '', c.cariKontrak(kontrak.id).usulan.diajukan));
  const akhirData = e.data(), diperpanjang = c.cariKontrak(kontrak.id);
  assert.equal(diperpanjang.sampai, '2027-01-24');
  assert.equal(diperpanjang.masaAsli.sampai, akhir);
  assert.equal(diperpanjang.riwayatPerpanjangan[0].status, 'disetujui');
  for (const bidang of ['absen', 'verifikasiAbsensiPartner', 'laporanHarian', 'penugasanKontrak', 'laporanKerja', 'kerusakan', 'tarifHarian']) {
    assert.deepEqual(akhirData[bidang], operasional[bidang], bidang);
  }
  assert.deepEqual(c.hitungGajiBulan(bulan, akhirData, HARI).rincian.find(o => o.opId === opId), barisGaji);
});

test('halaman partner: file ada, tidak memuat antrian kantor, dan ikut terbit di Vercel', () => {
  const root = path.join(__dirname, '..');
  for (const n of ['persetujuan', 'kontrak', 'riwayat']) {
    const src = [...fs.readFileSync(path.join(root, 'partner', n + '.html'), 'utf8').matchAll(/(?:src|href)="(\.\.\/[^"]+)"/g)].map(m => m[1]);
    src.forEach(s => assert.ok(fs.existsSync(path.resolve(root, 'partner', s)), s));
    assert.ok(!src.includes('../js/antrian.js'));
  }
  assert.match(fs.readFileSync(path.join(root, '.vercelignore'), 'utf8'), /^!partner\/\*\*$/m);
});

test('notif Manajemen: muncul saat tidak sesuai kontrak, hilang setelah diperbaiki', () => {
  const e = lingkungan(), c = e.ctx, id = e.laporan(T, HARI).id;
  const muncul = () => c.daftarNotif('manajemen').filter(n => n.kode && n.kode.startsWith(id));
  // samakan isi kontrak dengan laporan, jadi awalnya pas
  c.simpanKontrakAtomik(d => {
    const l = d.laporanHarian.find(x => x.id === id);
    l.kebutuhan = c.bandingkanLaporan(l.orang, l.alat, []).map(b => ({ jenis: b.jenis, orang: b.adaOrang, unit: b.adaUnit }));
    return { ok: true };
  });
  assert.equal(muncul().length, 0);
  const l = e.laporan(T, HARI), cek = semuaCek(l), hilang = l.alat[0];
  cek.alat[hilang.unitId] = 'tidak';
  e.login('PTN01', 'partner');
  assert.equal(c.putuskanLaporan(id, false, cek, 'Unit belum sampai.', 0).ok, true);
  assert.equal(muncul().length, 1);
  assert.equal(c.hitungAntrianManajemen(e.data()).filter(i => i.id === 'selisih-kontrak:' + id).length, 1);
  assert.equal(c.daftarNotif('admin').filter(n => n.link === 'kontrak.html?kirim=' + encodeURIComponent(T + '|' + HARI)).length, 1);
  assert.match(muncul()[0].teks, /Ditolak partner: Unit belum sampai\. Kurang 1 unit/);
  assert.equal(c.daftarNotif('manajemen')[0].kode.startsWith(id), true);
  // Admin kirim ulang sesuai kebutuhan laporan
  c.simpanKontrakAtomik(d => { d.kontrak.find(k => k.id === T).kebutuhan = l.kebutuhan; return { ok: true }; });
  e.login('ADM01', 'admin');
  assert.equal(c.kirimLaporan(T, HARI, pilihan(c.rancangLaporan(c.cariKontrak(T), HARI)), 'Unit sudah di lokasi.').ok, true);
  assert.equal(muncul().length, 0);
  assert.equal(c.hitungAntrianManajemen(e.data()).some(i => i.id === 'selisih-kontrak:' + id), false);
  assert.equal(c.daftarNotif('admin').some(n => n.link === 'kontrak.html?kirim=' + encodeURIComponent(T + '|' + HARI)), false);
});

test('halaman Manajemen memuat aturan kontrak untuk notifikasi', () => {
  const dir = path.join(__dirname, '..', 'manajemen');
  for (const f of fs.readdirSync(dir)) assert.match(fs.readFileSync(path.join(dir, f), 'utf8'), /js\/kontrak\.js/);
});

test('navigasi tiap peran memakai beranda login dan menandai satu halaman atau bagian aktif', () => {
  const e = lingkungan(), c = e.ctx, root = path.join(__dirname, '..');
  const atas = { querySelector: () => ({ querySelector: () => null }) }, bawah = {};
  c.el = id => id === 'atas' ? atas : bawah;
  c.window = { addEventListener() {} };
  c.pasangPembaruanAntrian = () => { c.pembaruanAntrian = {}; };
  vm.runInContext(fs.readFileSync(path.join(root, 'js/partner/atas.js'), 'utf8'), c);
  const tabelMenu = [
    ['admin', 'ADM01', c.MENU.admin, () => c.pasangAtasKantor('admin', 'kontrak'), 'kontrak'],
    ['manajemen', 'MGR01', c.MENU.manajemen, () => c.pasangAtasKantor('manajemen', 'kebijakan'), 'kebijakan'],
    ['partner', 'PTN01', c.MENU_PARTNER, () => c.pasangAtasPartner('alat'), 'alat'],
    ['operator', 'OP001', c.MENU.operator, () => c.pasangAtasOperator('jadwal'), 'jadwal']
  ];
  for (const [peran, id, menu, pasang, aktif] of tabelMenu) {
    e.login(id, peran);
    pasang();
    assert.ok(atas.innerHTML.includes('class="namaapp" href="' + c.berandaPeran(peran) + '"'));
    assert.ok(fs.existsSync(path.join(root, c.halamanAwal(peran))));
    const html = peran === 'operator' ? bawah.innerHTML : atas.innerHTML;
    assert.deepEqual(Array.from(html.matchAll(/href="([^"]+)" class="(?:menuatas|tabbawah) aktif" aria-current="page"/g), m => m[1]), [aktif + '.html']);
    for (const [tautan] of menu) {
      assert.ok(html.includes('href="' + tautan + '.html" class='));
      assert.ok(fs.existsSync(path.join(root, peran, tautan + '.html')));
    }
  }
  for (const anak of ['absen', 'cekalat']) {
    c.pasangAtasOperator(anak);
    assert.match(bawah.innerHTML, /href="hariini\.html" class="tabbawah aktif" aria-current="location"/);
    assert.doesNotMatch(bawah.innerHTML, /aria-current="page"/);
  }
});

test('penjaga navigasi menolak peran yang salah dan menghapus sesi akun yang tidak berlaku', () => {
  const e = lingkungan(), c = e.ctx;
  c.location = {};
  for (const [id, peran] of [['ADM01', 'admin'], ['MGR01', 'manajemen'], ['OP001', 'operator'], ['PTN01', 'partner']]) {
    e.login(id, peran);
    assert.equal(c.wajibLogin(peran).id, id);
    assert.equal(c.wajibLogin(peran === 'admin' ? 'partner' : 'admin'), null);
    assert.equal(e.state.sesi.id, id);
    e.login('TIDAK-ADA', peran);
    assert.equal(c.wajibLogin(peran), null);
    assert.equal(e.state.sesi, null);
  }
  e.login('PTN01', 'partner');
  c.ambilData().partner.find(p => p.id === 'PTN01').akunAktif = false;
  assert.equal(c.wajibLogin('partner'), null);
  assert.equal(c.location.href, '../index.html');
});
