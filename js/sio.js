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
  try {
    return simpanAtomik(function (d) {
      var op = cariOperator(opId);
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
      return { ok: true };
    });
  } catch (err) { return { ok: false, pesan: err.message }; }
}

// sel 'X' (SIO habis) dari hari ini sampai tanggal berlaku baru diisi ulang:
// ikut rotasi libur, kalau kerja cari unit kosong, kalau gak ada jadi cadangan
function isiUlangJadwal(op, data) {
  var d = data || ambilData(), hari = hariIni(), urutan = d.operator.indexOf(op);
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

// Tetap mengembalikan { ok, pesan } agar halaman SIO lama bisa memakai helper ini.
function verifikasiSIO(idAjuan, oleh) {
  return simpanKeputusanSIO(idAjuan, oleh, 'disetujui');
}

function tolakSIO(idAjuan, oleh, alasan) {
  return simpanKeputusanSIO(idAjuan, oleh, 'ditolak', alasan);
}

function simpanKeputusanSIO(idAjuan, oleh, status, alasan) {
  var aktif = ambilSesi();
  if (!aktif || aktif.peran !== 'admin') return { ok: false, pesan: 'Sesi Admin telah berubah. Masuk kembali sebelum memproses SIO.' };
  var d;
  try { d = JSON.parse(localStorage.getItem(KUNCI_DATA)); }
  catch (err) { return { ok: false, pesan: 'Data SIO tidak dapat dibaca. Muat ulang halaman sebelum mencoba lagi.' }; }
  if (!d || !Array.isArray(d.ajuanSIO) || !Array.isArray(d.operator) || !Array.isArray(d.audit) || !d.akun || !d.akun.admin) {
    return { ok: false, pesan: 'Data SIO tidak tersedia atau tidak lengkap. Muat ulang halaman sebelum mencoba lagi.' };
  }
  var admin = d.akun.admin;
  if (aktif.id !== admin.id || oleh !== admin.nama) return { ok: false, pesan: 'Akun tidak berwenang memproses SIO. Muat ulang halaman sebelum mencoba lagi.' };
  if (status !== 'disetujui' && status !== 'ditolak') return { ok: false, pesan: 'Keputusan SIO tidak dikenali.' };
  var cocok = d.ajuanSIO.filter(function (a) { return a.id === idAjuan; }), a = cocok[0];
  if (cocok.length !== 1 || a.status !== 'menunggu') {
    dataSekarang = d;
    return { ok: false, pesan: 'Ajuan ini sudah diproses atau tidak tersedia. Periksa kembali daftar SIO.' };
  }
  var op = d.operator.find(function (o) { return o.id === a.opId; });
  if (!op || !op.sio) return { ok: false, pesan: 'Operator pada pengajuan tidak ditemukan atau data SIO lama tidak lengkap.' };
  var teks;
  if (status === 'disetujui') {
    if (!d.jadwal || typeof d.jadwal !== 'object' || Array.isArray(d.jadwal) || !Array.isArray(d.unit)) {
      return { ok: false, pesan: 'Data jadwal atau armada tidak lengkap. SIO belum diverifikasi.' };
    }
    if (typeof a.nomor !== 'string' || typeof a.sampai !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(a.sampai) || keISO(dariISO(a.sampai)) !== a.sampai) {
      return { ok: false, pesan: 'Nomor atau tanggal SIO baru tidak valid. Periksa kembali pengajuan.' };
    }
    var salah = cekNomorSIO(a.nomor, op) || cekTanggalSIO(a.sampai, op);
    if (salah) return { ok: false, pesan: salah };
    if (typeof a.foto !== 'string' || !/^data:image\/(jpeg|png|svg\+xml)[;,]/.test(a.foto)) {
      return { ok: false, pesan: 'Foto SIO belum tersedia atau formatnya tidak valid. Periksa dokumen sebelum memverifikasi.' };
    }
    var lama = op.sio.nomor;
    op.riwayatSIO = (Array.isArray(op.riwayatSIO) ? op.riwayatSIO : []).concat(op.sio);
    op.sio = { nomor: a.nomor.trim().toUpperCase(), sampai: a.sampai };
    // Hitung ulang hanya sel X hari ini/ke depan pada salinan data terbaru.
    try { isiUlangJadwal(op, d); }
    catch (err) { return { ok: false, pesan: 'Jadwal tidak dapat diisi ulang. SIO belum diverifikasi; periksa data jadwal.' }; }
    teks = 'Memverifikasi SIO ' + op.nama + ': ' + lama + ' diganti ' + op.sio.nomor;
  } else {
    alasan = typeof alasan === 'string' ? alasan.trim() : '';
    if (alasan.length < 5) return { ok: false, pesan: 'Tulis alasan penolakan minimal 5 karakter.' };
    a.catatan = alasan;
    teks = 'Menolak SIO baru ' + op.nama + ': ' + alasan;
  }
  a.status = status;
  a.diputus = Date.now();
  a.diputusOleh = admin.id;
  d.audit.unshift({ waktu: a.diputus, pelaku: admin.nama, peran: 'admin', teks: teks });
  d.audit = d.audit.slice(0, 300);
  try {
    // Satu write menyimpan keputusan, SIO operator, jadwal, dan audit bersama.
    localStorage.setItem(KUNCI_DATA, JSON.stringify(d));
  } catch (err) {
    return { ok: false, pesan: 'Keputusan SIO belum tersimpan. Penyimpanan browser tidak tersedia atau penuh. Coba lagi setelah tersedia ruang.' };
  }
  dataSekarang = d;
  return status === 'disetujui' ? { ok: true, op: op } : { ok: true };
}

function statistikSIO() {
  var hasil = { habis: 0, segera: 0, ditinjau: 0, berlaku: 0 };
  ambilData().operator.forEach(function (o) { hasil[statusSIO(o)]++; });
  return hasil;
}
