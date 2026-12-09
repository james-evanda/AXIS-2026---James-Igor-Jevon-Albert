// logika SIO yang dipakai halaman operator dan admin

var POLA_NOMOR_SIO = /^SIO\/[A-Z]{2,4}\/\d{4}\/\d{3,6}$/;

// ringkasan SIO satu operator buat ditampilkan
function infoSIO(op) {
  var sisa = selisihHari(hariIni(), op.sio.sampai);
  return { nomor: op.sio.nomor, jenis: namaJenis(op.jenis), sampai: op.sio.sampai, sisa: sisa, status: statusSIO(op) };
}

function teksSisa(sisa) {
  if (sisa < 0) return 'Lewat ' + (-sisa) + ' hari';
  if (sisa === 0) return 'Habis hari ini';
  return sisa + ' hari';
}

// ajuan terakhir milik operator (yang paling baru dibuat)
function ajuanTerakhir(opId) {
  var punya = ambilData().ajuanSIO.filter(function (a) { return a.opId === opId; });
  punya.sort(function (a, b) { return b.dibuat - a.dibuat; });
  return punya[0] || null;
}

function ajuanMenunggu() {
  return ambilData().ajuanSIO.filter(function (a) { return a.status === 'menunggu'; })
    .sort(function (a, b) { return a.dibuat - b.dibuat; });
}

// cek isian unggah SIO, balikin pesan salah per field
function cekNomorSIO(nomor, op) {
  nomor = nomor.trim().toUpperCase();
  if (!nomor) return 'Nomor SIO wajib diisi.';
  if (!POLA_NOMOR_SIO.test(nomor)) return 'Format nomor salah. Contoh: SIO/EXC/2026/4421';
  if (nomor === op.sio.nomor) return 'Nomor ini sama dengan SIO lama.';
  return '';
}
function cekTanggalSIO(tgl, op) {
  var hari = hariIni();
  if (!tgl) return 'Tanggal berlaku wajib diisi.';
  if (tgl <= hari) return 'Tanggal harus setelah hari ini.';
  if (tgl <= op.sio.sampai) return 'Harus lebih lama dari SIO sekarang (' + tglLengkap(op.sio.sampai) + ').';
  if (selisihHari(hari, tgl) > 365 * 5 + 31) return 'SIO berlaku paling lama 5 tahun. Cek lagi tanggalnya.';
  return '';
}

function kirimAjuanSIO(opId, nomor, sampai, foto) {
  var d = ambilData(), op = cariOperator(opId);
  if (d.ajuanSIO.some(function (a) { return a.opId === opId && a.status === 'menunggu'; })) {
    return { ok: false, pesan: 'Masih ada SIO yang sedang ditinjau.' };
  }
  var salah = cekNomorSIO(nomor, op) || cekTanggalSIO(sampai, op) || (foto ? '' : 'Foto SIO wajib diunggah.');
  if (salah) return { ok: false, pesan: salah };
  d.ajuanSIO.push({
    id: 'AS' + String(d.ajuanSIO.length + 1).padStart(3, '0') + '-' + Date.now().toString(36),
    opId: opId, nomor: nomor.trim().toUpperCase(), sampai: sampai, foto: foto,
    status: 'menunggu', dibuat: Date.now(), catatan: ''
  });
  catat(op.nama, 'operator', 'Mengunggah SIO baru ' + nomor.trim().toUpperCase());
  simpanData();
  return { ok: true };
}

// sel 'X' (SIO habis) dari hari ini sampai tanggal berlaku baru diisi ulang:
// ikut rotasi libur, kalau kerja cari unit kosong, kalau gak ada jadi cadangan
function isiUlangJadwal(op) {
  var d = ambilData(), hari = hariIni(), urutan = d.operator.indexOf(op);
  Object.keys(d.jadwal).forEach(function (bulan) {
    var j = d.jadwal[bulan];
    if (!j[op.id]) return;
    Object.keys(j[op.id]).forEach(function (tgl) {
      if (tgl < hari || tgl > op.sio.sampai || j[op.id][tgl] !== 'X') return;
      if (liburRotasi(urutan, tgl)) { j[op.id][tgl] = 'L'; return; }
      var dipakai = {};
      Object.keys(j).forEach(function (id) { dipakai[j[id][tgl]] = true; });
      var unit = d.unit.find(function (u) { return u.jenis === op.jenis && u.status === 'siap' && !dipakai[u.id]; });
      j[op.id][tgl] = unit ? unit.id : 'C';
    });
  });
}

function verifikasiSIO(idAjuan, oleh) {
  var d = ambilData(), a = d.ajuanSIO.find(function (x) { return x.id === idAjuan; });
  if (!a || a.status !== 'menunggu') return { ok: false, pesan: 'Ajuan ini sudah diproses.' };
  var op = cariOperator(a.opId);
  var lama = op.sio.nomor;
  op.sio = { nomor: a.nomor, sampai: a.sampai };
  a.status = 'disetujui';
  a.diputus = Date.now();
  isiUlangJadwal(op);
  catat(oleh, 'admin', 'Memverifikasi SIO ' + op.nama + ': ' + lama + ' diganti ' + a.nomor);
  simpanData();
  return { ok: true, op: op };
}

function tolakSIO(idAjuan, oleh, alasan) {
  var d = ambilData(), a = d.ajuanSIO.find(function (x) { return x.id === idAjuan; });
  if (!a || a.status !== 'menunggu') return { ok: false, pesan: 'Ajuan ini sudah diproses.' };
  a.status = 'ditolak';
  a.catatan = alasan;
  a.diputus = Date.now();
  catat(oleh, 'admin', 'Menolak SIO baru ' + cariOperator(a.opId).nama + ': ' + alasan);
  simpanData();
  return { ok: true };
}

function statistikSIO() {
  var hasil = { habis: 0, segera: 0, ditinjau: 0, berlaku: 0 };
  ambilData().operator.forEach(function (o) { hasil[statusSIO(o)]++; });
  return hasil;
}
