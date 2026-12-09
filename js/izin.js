// Aturan pengajuan izin, dipakai form dan diperiksa lagi saat penyimpanan.
function tanggalIzinValid(tanggal) {
  return typeof tanggal === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(tanggal) && keISO(dariISO(tanggal)) === tanggal;
}

function periksaPengajuanIzin(opId, isian) {
  var salah = {}, mulai = isian.mulai, sampai = isian.sampai, sakit = isian.jenis === 'sakit';
  if (isian.jenis !== 'pribadi' && !sakit) salah.jenis = 'Pilih jenis izin yang tersedia.';
  if (!tanggalIzinValid(mulai)) salah.mulai = 'Pilih tanggal mulai yang valid.';
  else if (sakit ? mulai < hariIni() : mulai <= hariIni()) salah.mulai = sakit ? 'Izin sakit hanya dapat dimulai hari ini atau setelahnya.' : 'Izin pribadi harus diajukan minimal H-1, mulai besok.';
  if (!tanggalIzinValid(sampai)) salah.sampai = 'Pilih tanggal sampai yang valid.';
  else if (tanggalIzinValid(mulai)) {
    if (sampai < mulai) salah.sampai = 'Tanggal sampai tidak boleh sebelum tanggal mulai.';
    else if (mulai.slice(0, 4) !== sampai.slice(0, 4)) salah.sampai = 'Pisahkan pengajuan untuk setiap tahun.';
  }
  if (typeof isian.alasan !== 'string' || isian.alasan.trim().length < 5) salah.alasan = 'Tulis alasan minimal 5 karakter.';
  if (sakit && (typeof isian.surat !== 'string' || !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(isian.surat))) {
    salah.surat = 'Unggah foto surat dokter yang valid dan tunggu sampai selesai diproses.';
  }
  var hari = 0;
  if (!salah.mulai && !salah.sampai) {
    hari = selisihHari(mulai, sampai) + 1;
    var d = ambilData(), jatah = jatahIzin(opId, mulai.slice(0, 4));
    if (!sakit && hari > jatah.sisa) salah.sampai = 'Pengajuan ' + hari + ' hari melebihi sisa jatah ' + jatah.sisa + ' hari pada ' + mulai.slice(0, 4) + '.';
    else if (d.izin.some(function (izin) {
      return izin.opId === opId && (izin.status === 'menunggu' || izin.status === 'disetujui') && izin.mulai <= sampai && izin.sampai >= mulai;
    })) salah.mulai = 'Tanggal bertumpang tindih dengan izin yang menunggu atau disetujui.';
    else if (d.absen.some(function (absen) { return absen.opId === opId && absen.tanggal >= mulai && absen.tanggal <= sampai; })) {
      salah.mulai = 'Sudah ada catatan absen pada tanggal yang dipilih.';
    }
  }
  return { salah: salah, hari: hari };
}

function simpanPengajuanIzin(opId, isian) {
  var terbaru;
  try { terbaru = JSON.parse(localStorage.getItem(KUNCI_DATA)); }
  catch (err) { throw new Error('Data izin tidak dapat dibaca. Muat ulang halaman sebelum mencoba lagi.'); }
  if (!terbaru || !Array.isArray(terbaru.operator) || !Array.isArray(terbaru.izin) || !Array.isArray(terbaru.absen) ||
      !Array.isArray(terbaru.audit) || !terbaru.kebijakan || !Number.isFinite(terbaru.kebijakan.jatahIzin) || terbaru.kebijakan.jatahIzin < 0) {
    throw new Error('Data izin tidak tersedia atau tidak valid. Muat ulang halaman sebelum mencoba lagi.');
  }
  var akun = ambilSesi(), operator = terbaru.operator.find(function (op) { return op.id === opId; });
  if (!akun || akun.peran !== 'operator' || akun.id !== opId || !operator) {
    throw new Error('Sesi operator telah berubah. Masuk kembali sebelum mengajukan izin.');
  }
  var sebelum = dataSekarang;
  dataSekarang = terbaru;
  var pemeriksaan;
  try { pemeriksaan = periksaPengajuanIzin(opId, isian); }
  catch (err) { dataSekarang = sebelum; throw new Error('Data izin tidak valid. Muat ulang halaman sebelum mencoba lagi.'); }
  var field = Object.keys(pemeriksaan.salah)[0];
  if (field) {
    dataSekarang = sebelum;
    var kesalahan = new Error(pemeriksaan.salah[field]);
    kesalahan.field = field;
    throw kesalahan;
  }
  var nomor = terbaru.izin.reduce(function (maks, izin) {
    return /^IZ\d+$/.test(izin.id) ? Math.max(maks, Number(izin.id.slice(2))) : maks;
  }, 0) + 1;
  var pengajuan = {
    id: 'IZ' + String(nomor).padStart(3, '0'), opId: opId, jenis: isian.jenis,
    mulai: isian.mulai, sampai: isian.sampai, hari: pemeriksaan.hari, alasan: isian.alasan.trim(),
    surat: isian.jenis === 'sakit' ? isian.surat : null, status: 'menunggu', catatan: '', dibuat: Date.now(), diputus: null
  };
  terbaru.izin.push(pengajuan);
  try {
    catat(operator.nama, 'operator', 'Mengajukan izin ' + pengajuan.jenis + ' ' + pengajuan.id + ': ' + pengajuan.mulai + ' s.d. ' + pengajuan.sampai + ' (' + pengajuan.hari + ' hari).');
    // Pengajuan dan audit disimpan bersama. Tidak ada sukses jika write gagal.
    localStorage.setItem(KUNCI_DATA, JSON.stringify(terbaru));
  } catch (err) {
    dataSekarang = sebelum;
    throw new Error('Pengajuan belum tersimpan. Penyimpanan browser tidak tersedia atau penuh. Coba lagi setelah tersedia ruang.');
  }
  return pengajuan;
}

function setujuiPengajuanIzin(id, idAdmin) {
  var aktif = ambilSesi();
  if (!aktif || aktif.peran !== 'admin' || aktif.id !== idAdmin) {
    throw new Error('Sesi Admin telah berubah. Masuk kembali sebelum menyetujui izin.');
  }
  var mentah, terbaru;
  try { mentah = localStorage.getItem(KUNCI_DATA); terbaru = JSON.parse(mentah); }
  catch (err) { throw new Error('Data izin tidak dapat dibaca. Muat ulang halaman sebelum mencoba lagi.'); }
  if (!terbaru || !Array.isArray(terbaru.izin) || !Array.isArray(terbaru.operator) || !Array.isArray(terbaru.absen) ||
      !Array.isArray(terbaru.audit) || !terbaru.akun || !terbaru.akun.admin || !terbaru.kebijakan ||
      !Number.isFinite(terbaru.kebijakan.jatahIzin) || terbaru.kebijakan.jatahIzin < 0) {
    throw new Error('Data izin tidak tersedia atau tidak lengkap. Muat ulang halaman sebelum mencoba lagi.');
  }
  if (aktif.id !== terbaru.akun.admin.id) throw new Error('Akun tidak berwenang menyetujui izin.');
  dataSekarang = terbaru;
  var izin = terbaru.izin.find(function (i) { return i.id === id; });
  if (!izin || izin.status !== 'menunggu') throw new Error('Pengajuan sudah diproses atau tidak tersedia. Periksa kembali daftar izin.');
  var op = terbaru.operator.find(function (o) { return o.id === izin.opId; });
  if (!op) throw new Error('Operator pada pengajuan tidak ditemukan. Periksa kembali data operator.');
  if ((izin.jenis !== 'pribadi' && izin.jenis !== 'sakit') || !tanggalIzinValid(izin.mulai) || !tanggalIzinValid(izin.sampai) ||
      izin.sampai < izin.mulai || izin.mulai.slice(0, 4) !== izin.sampai.slice(0, 4) || izin.hari !== selisihHari(izin.mulai, izin.sampai) + 1) {
    throw new Error('Jenis, tanggal, atau jumlah hari pengajuan tidak valid. Periksa kembali pengajuan.');
  }
  if (izin.jenis === 'pribadi') {
    var jatah = jatahIzin(izin.opId, izin.mulai.slice(0, 4));
    // Pengajuan ini sudah termasuk dalam reservasi menunggu, jangan dihitung dua kali.
    if (jatah.terpakai + jatah.menunggu > jatah.jatah) throw new Error('Jatah izin pribadi tidak mencukupi setelah memperhitungkan seluruh pengajuan menunggu.');
  } else if (typeof izin.surat !== 'string' || !/^data:image\/(jpeg|png|svg\+xml)[;,]/.test(izin.surat)) {
    throw new Error('Izin sakit wajib memiliki foto surat dokter. Periksa lampiran sebelum menyetujui.');
  }
  if (terbaru.izin.some(function (lain) {
    return lain.id !== izin.id && lain.opId === izin.opId && (lain.status === 'menunggu' || lain.status === 'disetujui') && lain.mulai <= izin.sampai && lain.sampai >= izin.mulai;
  })) throw new Error('Tanggal bertumpang tindih dengan izin lain yang menunggu atau disetujui.');
  if (terbaru.absen.some(function (a) { return a.opId === izin.opId && a.tanggal >= izin.mulai && a.tanggal <= izin.sampai; })) {
    throw new Error('Sudah ada catatan absen pada tanggal pengajuan. Izin belum dapat disetujui.');
  }
  izin.status = 'disetujui';
  izin.diputus = Date.now();
  try {
    catat(terbaru.akun.admin.nama, 'admin', 'Menyetujui izin ' + izin.jenis + ' ' + izin.id + ' · ' + op.nama + ' (' + izin.opId + '): ' + izin.mulai + ' s.d. ' + izin.sampai + ' (' + izin.hari + ' hari).');
    localStorage.setItem(KUNCI_DATA, JSON.stringify(terbaru));
  } catch (err) {
    dataSekarang = JSON.parse(mentah);
    throw new Error('Persetujuan belum tersimpan. Penyimpanan browser tidak tersedia atau penuh. Coba lagi setelah tersedia ruang.');
  }
  return izin;
}

function tolakPengajuanIzin(id, idAdmin, alasan) {
  var aktif = ambilSesi();
  if (!aktif || aktif.peran !== 'admin' || aktif.id !== idAdmin) {
    throw new Error('Sesi Admin telah berubah. Masuk kembali sebelum menolak izin.');
  }
  alasan = typeof alasan === 'string' ? alasan.trim() : '';
  if (alasan.length < 5) throw new Error('Tulis alasan penolakan minimal 5 karakter.');
  var mentah, terbaru;
  try { mentah = localStorage.getItem(KUNCI_DATA); terbaru = JSON.parse(mentah); }
  catch (err) { throw new Error('Data izin tidak dapat dibaca. Muat ulang halaman sebelum mencoba lagi.'); }
  if (!terbaru || !Array.isArray(terbaru.izin) || !Array.isArray(terbaru.operator) || !Array.isArray(terbaru.audit) || !terbaru.akun || !terbaru.akun.admin) {
    throw new Error('Data izin tidak tersedia atau tidak lengkap. Muat ulang halaman sebelum mencoba lagi.');
  }
  if (aktif.id !== terbaru.akun.admin.id) throw new Error('Akun tidak berwenang menolak izin.');
  dataSekarang = terbaru;
  var izin = terbaru.izin.find(function (i) { return i.id === id; });
  if (!izin || izin.status !== 'menunggu') {
    var salah = new Error('Pengajuan sudah diproses atau tidak tersedia. Periksa kembali daftar izin.');
    salah.izinBerubah = true;
    throw salah;
  }
  var op = terbaru.operator.find(function (o) { return o.id === izin.opId; });
  // Penolakan tetap tersedia untuk menyelesaikan pengajuan bermasalah atau tanpa lampiran.
  izin.status = 'ditolak';
  izin.catatan = alasan;
  izin.diputus = Date.now();
  try {
    catat(terbaru.akun.admin.nama, 'admin', 'Menolak izin ' + izin.jenis + ' ' + izin.id + ' · ' + (op ? op.nama : izin.opId) + '. Alasan: ' + alasan);
    localStorage.setItem(KUNCI_DATA, JSON.stringify(terbaru));
  } catch (err) {
    dataSekarang = JSON.parse(mentah);
    throw new Error('Penolakan belum tersimpan. Penyimpanan browser tidak tersedia atau penuh. Coba lagi setelah tersedia ruang.');
  }
  return izin;
}
