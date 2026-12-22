const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const scripts = ['umum', 'data', 'gaji', 'izin', 'sio', 'kerusakan', 'jadwal', 'antrian'];
const plain = value => JSON.parse(JSON.stringify(value));

// Skrip aplikasi asli, storage terisolasi, tanpa paket atau browser tambahan.
function lingkungan(document = { addEventListener() {} }) {
  const state = { raw: null, sesi: { id: 'ADM01', peran: 'admin' }, gagalSimpan: false, writes: 0, hari: '2026-12-13' };
  const events = {}, timers = [];
  const ctx = vm.createContext({
    document, location: { href: '' },
    window: { addEventListener(name, fn) { (events[name] ||= []).push(fn); } },
    setTimeout(fn) { timers.push(fn); },
    localStorage: {
      getItem(key) { return key === 'albera:sesi' ? JSON.stringify(state.sesi) : state.raw; },
      setItem(key, value) {
        if (state.gagalSimpan) throw new Error('storage full');
        assert.equal(key, 'albera:data');
        state.raw = value; state.writes++;
      }
    }
  });
  scripts.forEach(name => vm.runInContext(fs.readFileSync(path.join(root, 'js', name + '.js'), 'utf8'), ctx));
  ctx.hariIni = () => state.hari;
  state.raw = JSON.stringify(ctx.buatDataContoh());
  const data = () => JSON.parse(state.raw);
  const login = peran => { state.sesi = { id: data().akun[peran].id, peran }; };
  const admin = () => plain(ctx.hitungAntrianAdmin(data(), state.hari));
  const manajemen = () => plain(ctx.hitungAntrianManajemen(data()));
  return { ctx, state, data, login, admin, manajemen, events, timers };
}

test('data demo: satu antrian per tugas, urutan stabil, badge sama dengan daftar, tanpa mutasi', () => {
  const e = lingkungan(), before = e.state.raw;
  const admin = e.admin(), manajemen = e.manajemen();
  assert.equal(admin.length, 10);
  assert.equal(manajemen.length, 2);
  assert.deepEqual(admin.map(a => a.jenis), ['kerusakan', 'izin', 'izin', 'izin', 'izin', 'kerusakan', 'sio', 'sio', 'gaji', 'jadwal']);
  assert.deepEqual(manajemen.map(a => a.status), ['verifikasi', 'diteruskan']);
  assert.equal(new Set(admin.map(a => a.id)).size, admin.length);
  const d = e.data();
  assert.equal(e.ctx.MENU.admin[0][2](d, admin), admin.length);
  assert.equal(e.ctx.MENU.manajemen[0][2](d, manajemen), manajemen.length);
  assert.equal(e.ctx.MENU.admin.find(m => m[0] === 'gaji')[2](d, admin), 1);
  d.izin.reverse(); d.kerusakan.reverse(); d.ajuanSIO.reverse();
  assert.deepEqual(plain(e.ctx.hitungAntrianAdmin(d, e.state.hari)), admin);
  assert.equal(e.state.raw, before);
  assert.equal(e.state.writes, 0);
});

test('izin dan SIO selesai menghilangkan tugas; penolakan SIO tidak mengganti dokumen lama', () => {
  const e = lingkungan(), { ctx } = e;
  ctx.setujuiPengajuanIzin('IZ008', 'ADM01');
  ctx.tolakPengajuanIzin('IZ009', 'ADM01', 'Tanggal perlu disesuaikan');
  assert.equal(e.admin().filter(a => a.jenis === 'izin').length, 2);
  const old = JSON.stringify(e.data().operator.find(o => o.id === 'OP011').sio);
  assert.equal(ctx.verifikasiSIO('AS001', 'Rina Kusumawati').ok, true);
  assert.equal(ctx.tolakSIO('AS002', 'Rina Kusumawati', 'Foto tidak terbaca').ok, true);
  assert.equal(e.admin().some(a => a.jenis === 'sio'), false);
  assert.equal(JSON.stringify(e.data().operator.find(o => o.id === 'OP011').sio), old);
  assert.equal(e.state.writes, 4);
  assert.equal(e.data().audit.length, 8);
});

test('siklus kerusakan memindahkan tugas antarperan, termasuk pengembalian dan pengajuan ulang', () => {
  const e = lingkungan(), { ctx } = e;
  const punya = (role, status) => e[role]().some(a => a.recordId === 'KR-0101' && a.status === status);
  const bukti = { alasanTanpaInvoice: 'APAR dari stok internal', fotoSesudah: ['data:image/jpeg;base64,AQ=='], fotoPenggantian: [{ item: 'APAR (pemadam)', src: 'data:image/jpeg;base64,AA==' }] };
  ctx.simpanTransisiKerusakan('KR-0101', 'teruskan', 'ADM01');
  assert.equal(punya('admin', 'dilaporkan'), false);
  assert.equal(punya('manajemen', 'diteruskan'), true);
  e.login('manajemen');
  ctx.simpanTransisiKerusakan('KR-0101', 'perbaiki', 'MGR01', { instruksi: 'Ganti seal dan pasang APAR', prioritas: 'Tinggi' });
  assert.equal(punya('admin', 'perbaikan'), true);
  assert.equal(punya('manajemen', 'diteruskan'), false);
  e.login('admin');
  ctx.simpanTransisiKerusakan('KR-0101', 'ajukanhasil', 'ADM01', { hasil: 'Seal diganti dan APAR dipasang', biaya: 850000, bukti });
  assert.equal(punya('manajemen', 'verifikasi'), true);
  e.login('manajemen');
  ctx.simpanTransisiKerusakan('KR-0101', 'kembalikan', 'MGR01', { alasan: 'Perlu uji kebocoran sekali lagi' });
  assert.equal(punya('admin', 'perbaikan'), true);
  e.login('admin');
  ctx.simpanTransisiKerusakan('KR-0101', 'ajukanhasil', 'ADM01', { hasil: 'Uji kebocoran selesai dan aman', biaya: 850000, bukti });
  e.login('manajemen');
  ctx.simpanTransisiKerusakan('KR-0101', 'setujui', 'MGR01');
  assert.equal(e.admin().some(a => a.recordId === 'KR-0101'), false);
  assert.equal(e.manajemen().some(a => a.recordId === 'KR-0101'), false);
  assert.equal(e.data().unit.find(u => u.id === 'EXC-07').status, 'siap');
  assert.equal(e.data().kerusakan.find(k => k.id === 'KR-0101').riwayat.length, 7);
});

test('gaji melewati review, persetujuan dan pembayaran; antrian mengikuti pemilik tindakan', () => {
  const e = lingkungan(), { ctx } = e;
  const history = JSON.stringify(e.data().jadwal['2026-11']);
  const review = ctx.hitungGajiBulan('2026-11', e.data(), e.state.hari);
  ctx.ajukanGajiBulan('2026-11', 'ADM01', JSON.stringify(review));
  assert.equal(e.admin().some(a => a.jenis === 'gaji'), false);
  assert.equal(e.manajemen().filter(a => a.jenis === 'gaji').length, 1);
  e.login('manajemen');
  ctx.setujuiGajiBulan('2026-11', 'MGR01', JSON.stringify(e.data().gaji[0]));
  assert.equal(e.manajemen().some(a => a.jenis === 'gaji'), false);
  assert.equal(e.admin().find(a => a.jenis === 'gaji').aksi, 'bayar');
  e.login('admin');
  ctx.tandaiGajiDibayar('2026-11', 'ADM01', JSON.stringify(e.data().gaji[0]));
  assert.equal(e.admin().some(a => a.jenis === 'gaji'), false);
  assert.equal(JSON.stringify(e.data().jadwal['2026-11']), history);
});

test('jadwal tahun berikutnya: tidak menimpa data dari tab lain; save gagal aman untuk retry', () => {
  const e = lingkungan(), { ctx } = e, before = e.state.raw;
  const cache = JSON.stringify(ctx.dataSekarang);
  e.state.gagalSimpan = true;
  assert.equal(ctx.buatJadwalBulanBerikut('2027-01', 'ADM01').ok, false);
  assert.equal(e.state.raw, before);
  assert.equal(JSON.stringify(ctx.dataSekarang), cache);
  e.state.gagalSimpan = false;
  assert.equal(ctx.buatJadwalBulanBerikut('2027-01', 'ADM01').ok, true);
  const saved = e.state.raw;
  assert.equal(ctx.buatJadwalBulanBerikut('2027-01', 'ADM01').ok, false);
  assert.equal(e.state.raw, saved);
  assert.equal(e.admin().some(a => a.jenis === 'jadwal'), false);
  assert.equal(e.state.writes, 1);
  e.state.hari = '2027-01-01';
  assert.equal(ctx.buatJadwalBulanBerikut('2027-01', 'ADM01').ok, false);
  assert.equal(e.admin().find(a => a.jenis === 'jadwal').recordId, '2027-02');
});

test('gaji parsial tidak ditawarkan; keputusan SIO gagal dan sesi salah tidak menghapus tugas', () => {
  const e = lingkungan(), { ctx } = e;
  const d = e.data(); delete d.jadwal['2026-11'].OP001['2026-11-01'];
  e.state.raw = JSON.stringify(d);
  assert.equal(e.admin().some(a => a.jenis === 'gaji'), false);
  e.state.gagalSimpan = true;
  assert.equal(ctx.verifikasiSIO('AS001', 'Rina Kusumawati').ok, false);
  assert.equal(e.admin().filter(a => a.jenis === 'sio').length, 2);
  e.state.gagalSimpan = false;
  e.login('manajemen');
  assert.equal(ctx.verifikasiSIO('AS001', 'Rina Kusumawati').ok, false);
  assert.equal(ctx.buatJadwalBulanBerikut('2027-01', 'ADM01').ok, false);
  assert.throws(() => ctx.simpanTransisiKerusakan('KR-0101', 'teruskan', 'ADM01'), /Sesi/);
  assert.equal(e.state.writes, 0);
});

test('refresh tertunda melindungi dialog, memulihkan fokus, dan tidak mereset data rusak', () => {
  const listeners = {}, nodes = {}, links = {};
  let modal = false, renders = 0;
  function node(id = '') {
    return { id, getAttribute() { return null; }, focus() { document.activeElement = this; },
      querySelector() { return this.badge || null; }, appendChild(badge) { this.badge = badge; badge.remove = () => { this.badge = null; }; } };
  }
  nodes.action = node('action');
  const document = {
    activeElement: nodes.action, hidden: false,
    body: { contains(n) { return !n.removed; } },
    addEventListener(k, fn) { (listeners[k] ||= []).push(fn); },
    getElementById(id) { return id === 'modal' ? (modal ? {} : null) : nodes[id] || null; },
    querySelector(selector) { const m = selector.match(/href="([^"]+)"/); return m ? links[m[1]] : null; },
    querySelectorAll() { return []; }, createElement() { return node(); }
  };
  const e = lingkungan(document), { ctx } = e;
  ctx.MENU.admin.forEach(m => { links[m[0] + '.html'] = node(); });
  ctx.pasangPembaruanAntrian('admin', () => {
    renders++; document.activeElement.removed = true; nodes.action = node('action');
  });
  modal = true;
  ctx.setujuiPengajuanIzin('IZ008', 'ADM01');
  e.events.storage[0]({ key: 'albera:data' });
  assert.equal(renders, 0);
  assert.equal(ctx.pembaruanAntrian.tertunda, true);
  modal = false;
  listeners.click.at(-1)(); e.timers.splice(0).forEach(fn => fn());
  assert.equal(renders, 1);
  assert.equal(document.activeElement, nodes.action);
  assert.equal(links['perlu-diproses.html'].badge.textContent, 9);
  const cache = ctx.dataSekarang, writes = e.state.writes;
  e.state.raw = '{'; ctx.perbaruiAntrianKantor();
  assert.equal(renders, 1);
  assert.equal(ctx.dataSekarang, cache);
  assert.equal(e.state.writes, writes);
  e.state.sesi = { id: 'OTHER', peran: 'admin' };
  ctx.perbaruiAntrianKantor();
  assert.equal(ctx.location.href, '../index.html');
});

test('semua halaman kantor memuat dependensi antrian tepat sekali dan sebelum controller', () => {
  for (const role of ['admin', 'manajemen']) {
    for (const name of fs.readdirSync(path.join(root, role)).filter(n => n.endsWith('.html'))) {
      const html = fs.readFileSync(path.join(root, role, name), 'utf8');
      const src = [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);
      assert.equal(src.filter(s => s === '../js/antrian.js').length, 1, role + '/' + name);
      assert.ok(src.indexOf('../js/antrian.js') < src.findIndex(s => s.startsWith('../js/' + role + '/')), name);
      if (role === 'admin') assert.ok(src.indexOf('../js/gaji.js') < src.indexOf('../js/antrian.js'), name);
      src.forEach(s => assert.ok(fs.existsSync(path.resolve(root, role, s)), s));
    }
  }
});
