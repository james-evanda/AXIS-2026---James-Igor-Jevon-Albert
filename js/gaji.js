// Kalkulator murni: data diberikan pemanggil, tidak menulis localStorage atau mengubah cache.
// Nominal dibulatkan ke rupiah terdekat per komponen harian, lalu dijumlahkan.
function hitungGajiBulan(bulan, data, tanggalAcuan) {
  tanggalAcuan = tanggalAcuan || hariIni();
  function tanggalValid(tanggal) {
    return typeof tanggal === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(tanggal) && keISO(dariISO(tanggal)) === tanggal;
  }
  if (typeof bulan !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(bulan) || !tanggalValid(bulan + '-01') || !tanggalValid(tanggalAcuan)) {
    throw new Error('Bulan atau tanggal acuan penggajian tidak valid.');
  }
  if (bulan > bulanDari(tanggalAcuan)) throw new Error('Bulan penggajian belum dimulai.');
  if (!data || !Array.isArray(data.operator) || !Array.isArray(data.absen) || !Array.isArray(data.izin) || !data.jadwal || !data.kebijakan) {
    throw new Error('Data penggajian tidak lengkap.');
  }
  var k = data.kebijakan;
  if (!Number.isSafeInteger(k.upahHarian) || k.upahHarian < 0 || !Number.isFinite(k.pengaliLembur) || k.pengaliLembur < 1 ||
      !Number.isFinite(k.potonganTelat) || k.potonganTelat < 0 || k.potonganTelat > 100 || typeof k.sakitDibayar !== 'boolean') {
    throw new Error('Kebijakan penggajian tidak valid.');
  }
  function nominal(nilai) {
    var hasil = Math.round(nilai);
    if (!Number.isSafeInteger(hasil) || hasil < 0) throw new Error('Nominal penggajian melampaui batas rupiah yang aman.');
    return hasil;
  }
  var kebijakan = { upahHarian: k.upahHarian, pengaliLembur: k.pengaliLembur, potonganTelat: k.potonganTelat, sakitDibayar: k.sakitDibayar };
  var daftarId = new Set();
  data.operator.forEach(function (op) {
    if (!op || typeof op.id !== 'string' || !op.id || daftarId.has(op.id)) throw new Error('ID operator penggajian kosong atau duplikat.');
    daftarId.add(op.id);
  });
  var absen = new Map();
  data.absen.forEach(function (a) {
    if (!a || !daftarId.has(a.opId) || typeof a.tanggal !== 'string' || bulanDari(a.tanggal) !== bulan) return;
    if (!tanggalValid(a.tanggal) || (a.status !== 'hadir' && a.status !== 'terlambat')) throw new Error('Catatan absen penggajian tidak valid.');
    var kunci = a.opId + ':' + a.tanggal;
    if (absen.has(kunci)) throw new Error('Catatan absen penggajian duplikat: ' + a.opId + ', ' + a.tanggal + '.');
    absen.set(kunci, a);
  });
  var izin = data.izin.filter(function (i) { return i && daftarId.has(i.opId) && i.status === 'disetujui'; });
  izin.forEach(function (i) {
    if (!tanggalValid(i.mulai) || !tanggalValid(i.sampai) || i.sampai < i.mulai || (i.jenis !== 'pribadi' && i.jenis !== 'sakit')) {
      throw new Error('Catatan izin disetujui tidak valid.');
    }
  });
  var tanggal = semuaTanggal(bulan).filter(function (tgl) { return tgl <= tanggalAcuan; });
  var masalah = [], jadwal = data.jadwal[bulan] || {};
  var kolomJumlah = ['hariBiasa', 'hariLembur', 'terlambat', 'izin', 'sakit', 'alpa', 'sakitDibayar', 'tidakMasuk', 'libur', 'nonaktif', 'belum', 'upahPokok', 'lembur', 'upahSakit', 'potongan', 'total'];
  function ringkasanKosong() {
    var hasil = {};
    kolomJumlah.forEach(function (nama) { hasil[nama] = 0; });
    return hasil;
  }
  var rincian = data.operator.map(function (op) {
    var profil = profilPosisiKerja(op, data);
    var baris = Object.assign({
      opId: op.id, nama: op.nama || op.id, jenis: op.jenis || '', rincian: [],
      posisiKerja: profil.posisi ? profil.posisi.nama : null,
      divisi: profil.divisi ? profil.divisi.nama : null
    }, ringkasanKosong());
    tanggal.forEach(function (tgl) {
      var sel = jadwal[op.id] && jadwal[op.id][tgl];
      if (typeof sel !== 'string' || !/^(C|L|X|[A-Z]{2,4}-\d{2,})$/.test(sel)) {
        masalah.push({ opId: op.id, tanggal: tgl, pesan: 'Jadwal tidak tersedia atau tidak valid.' });
        return;
      }
      var tarif = tarifHarianPada(data, op, tgl), upahHarian = tarif.upahHarian;
      var upahLembur = nominal(upahHarian * k.pengaliLembur);
      var catatan = absen.get(op.id + ':' + tgl), status, penghasilan = 0, potongan = 0;
      if (!apakahKerja(sel)) status = sel === 'X' ? 'nonaktif' : 'libur';
      else {
        var cuti = izin.filter(function (i) { return i.opId === op.id && i.mulai <= tgl && i.sampai >= tgl; });
        if (cuti.length > 1 || (cuti.length && catatan)) {
          masalah.push({ opId: op.id, tanggal: tgl, pesan: 'Catatan izin dan absensi bertentangan.' });
          return;
        }
        status = cuti.length ? (cuti[0].jenis === 'sakit' ? 'sakit' : 'izin') : catatan ? catatan.status : tgl < tanggalAcuan ? 'alpa' : 'belum';
      }
      if (status === 'hadir' || status === 'terlambat') {
        if (jadwalLembur(data, op.id, tgl)) { baris.hariLembur++; penghasilan = upahLembur; baris.lembur = nominal(baris.lembur + penghasilan); }
        else { baris.hariBiasa++; penghasilan = upahHarian; baris.upahPokok = nominal(baris.upahPokok + penghasilan); }
        if (status === 'terlambat') {
          baris.terlambat++;
          potongan = nominal(upahHarian * k.potonganTelat / 100);
          baris.potongan = nominal(baris.potongan + potongan);
        }
      } else {
        baris[status]++;
        if (status === 'sakit' && k.sakitDibayar) {
          baris.sakitDibayar++;
          penghasilan = upahHarian;
          baris.upahSakit = nominal(baris.upahSakit + penghasilan);
        } else if (status === 'izin' || status === 'alpa' || status === 'sakit') baris.tidakMasuk++;
      }
      baris.total = nominal(baris.total + penghasilan - potongan);
      baris.rincian.push({ tanggal: tgl, status: status, upahHarian: upahHarian, tarifMulai: tarif.mulai,
        penghasilan: penghasilan, potongan: potongan, total: penghasilan - potongan });
    });
    return baris;
  });
  var ringkasan = ringkasanKosong();
  rincian.forEach(function (baris) {
    kolomJumlah.forEach(function (nama) { ringkasan[nama] = nominal(ringkasan[nama] + baris[nama]); });
  });
  var selesai = bulan < bulanDari(tanggalAcuan), lengkap = masalah.length === 0 && rincian.length > 0;
  return {
    bulan: bulan, tanggalAcuan: tanggalAcuan, selesai: selesai, lengkap: lengkap, dapatDiajukan: selesai && lengkap,
    kebijakan: kebijakan, jumlahOperator: rincian.length, rincian: rincian, ringkasan: ringkasan, total: ringkasan.total, masalah: masalah
  };
}

function ajukanGajiBulan(bulan, idAdmin, rekapDitinjau) {
  var aktif = ambilSesi();
  if (!aktif || aktif.peran !== 'admin' || aktif.id !== idAdmin) throw new Error('Sesi Admin telah berubah. Masuk kembali sebelum mengajukan gaji.');
  var mentah, terbaru;
  try { mentah = localStorage.getItem(KUNCI_DATA); terbaru = JSON.parse(mentah); }
  catch (err) { throw new Error('Data gaji tidak dapat dibaca. Muat ulang halaman sebelum mencoba lagi.'); }
  if (!terbaru || !Array.isArray(terbaru.gaji) || !Array.isArray(terbaru.audit) || !terbaru.akun || !terbaru.akun.admin) {
    throw new Error('Data gaji tidak tersedia atau tidak lengkap. Muat ulang halaman sebelum mencoba lagi.');
  }
  var admin = terbaru.akun.admin;
  if (aktif.id !== admin.id) throw new Error('Akun tidak berwenang mengajukan gaji.');
  dataSekarang = terbaru;
  if (terbaru.gaji.some(function (g) { return g.bulan === bulan; })) throw new Error('Rekap bulan ini sudah tersimpan. Pengajuan tidak boleh diduplikasi atau ditimpa.');
  var hasil = hitungGajiBulan(bulan, terbaru);
  if (!hasil.selesai) throw new Error('Pengajuan hanya tersedia setelah bulan penggajian berakhir.');
  if (!hasil.dapatDiajukan) throw new Error('Rekap belum lengkap. Periksa jadwal, absensi, dan daftar operator sebelum mengajukan.');
  if (typeof rekapDitinjau !== 'string' || JSON.stringify(hasil) !== rekapDitinjau) {
    throw new Error('Rekap berubah sejak ditinjau. Periksa angka terbaru dan konfirmasikan kembali pengajuan.');
  }
  var sekarang = Date.now();
  var pengajuan = Object.assign({}, hasil, {
    id: 'GJ-' + bulan, status: 'diajukan', revisi: 1, dibuat: sekarang, diajukan: sekarang,
    diajukanOleh: { id: admin.id, nama: admin.nama }, diputus: null, dibayar: null, catatan: '',
    riwayat: [{ waktu: sekarang, oleh: admin.nama, teks: 'Mengajukan gaji ' + bulan + ' untuk ' + hasil.jumlahOperator + ' operator.' }]
  });
  terbaru.gaji.push(pengajuan);
  try {
    catat(admin.nama, 'admin', 'Mengajukan gaji ' + bulan + ' (' + pengajuan.id + ') untuk ' + hasil.jumlahOperator + ' operator: ' + rupiah(hasil.total) + '.');
    // Angka, kebijakan, identitas, riwayat, dan audit disimpan dalam satu write.
    localStorage.setItem(KUNCI_DATA, JSON.stringify(terbaru));
  } catch (err) {
    dataSekarang = JSON.parse(mentah);
    throw new Error('Pengajuan gaji belum tersimpan. Penyimpanan browser tidak tersedia atau penuh. Coba lagi setelah tersedia ruang.');
  }
  return pengajuan;
}

function bacaGajiDitolak(bulan, idAdmin) {
  var aktif = ambilSesi();
  if (!aktif || aktif.peran !== 'admin' || aktif.id !== idAdmin) throw new Error('Sesi Admin telah berubah. Masuk kembali sebelum memperbaiki gaji.');
  var mentah, data;
  try { mentah = localStorage.getItem(KUNCI_DATA); data = JSON.parse(mentah); }
  catch (err) { throw new Error('Data gaji tidak dapat dibaca. Muat ulang halaman sebelum mencoba lagi.'); }
  if (!data || !Array.isArray(data.gaji) || !Array.isArray(data.audit) || !data.akun || !data.akun.admin) throw new Error('Data gaji tidak tersedia atau tidak lengkap.');
  if (aktif.id !== data.akun.admin.id) throw new Error('Akun tidak berwenang memperbaiki gaji.');
  dataSekarang = data;
  var cocok = data.gaji.filter(function (g) { return g.bulan === bulan; }), g = cocok[0];
  if (cocok.length !== 1 || g.status !== 'ditolak') throw new Error('Hanya gaji ditolak yang dapat dihitung dan diajukan ulang. Periksa status terbaru.');
  periksaRekapGaji(g);
  if (!Number.isSafeInteger(g.revisi) || g.revisi < 1 || !Number.isSafeInteger(g.revisi + 1) || !Array.isArray(g.riwayat) ||
      (g.arsipRevisi !== undefined && !Array.isArray(g.arsipRevisi))) throw new Error('Riwayat revisi gaji tidak valid.');
  var arsip = g.arsipRevisi || [];
  if (arsip.length !== g.revisi - 1) throw new Error('Riwayat revisi gaji tidak lengkap.');
  arsip.forEach(function (lama, i) {
    periksaRekapGaji(lama);
    if (lama.bulan !== bulan || lama.revisi !== i + 1 || lama.status !== 'ditolak') throw new Error('Urutan arsip revisi gaji tidak valid.');
  });
  return { mentah: mentah, data: data, gaji: g };
}

function siapkanRevisiGaji(bulan, idAdmin) {
  var sumber = bacaGajiDitolak(bulan, idAdmin);
  return { sebelumnya: JSON.stringify(sumber.gaji), hasil: hitungGajiBulan(bulan, sumber.data) };
}

function ajukanUlangGajiBulan(bulan, idAdmin, rekapDitinjau, revisiDitinjau) {
  var sumber = bacaGajiDitolak(bulan, idAdmin), data = sumber.data, lama = sumber.gaji;
  if (JSON.stringify(lama) !== revisiDitinjau) throw new Error('Revisi gaji berubah sejak ditinjau. Periksa kembali status dan catatan Manajemen.');
  var hasil = hitungGajiBulan(bulan, data);
  if (!hasil.dapatDiajukan) throw new Error('Rekap belum lengkap atau bulan belum berakhir. Periksa sumber data sebelum mengajukan ulang.');
  if (JSON.stringify(hasil) !== rekapDitinjau) throw new Error('Perhitungan berubah sejak ditinjau. Hitung ulang dan periksa angka terbaru sebelum mengajukan.');
  // Arsip berisi satu snapshot per revisi, tanpa menyalin ulang arsip di dalam arsip.
  var arsip = Object.assign({}, lama);
  delete arsip.arsipRevisi;
  var admin = data.akun.admin, sekarang = Date.now(), revisi = lama.revisi + 1;
  var baru = Object.assign({}, hasil, {
    id: lama.id, status: 'diajukan', revisi: revisi, dibuat: lama.dibuat, diajukan: sekarang,
    diajukanOleh: { id: admin.id, nama: admin.nama }, diputus: null, diputusOleh: null, dibayar: null, catatan: '',
    arsipRevisi: (lama.arsipRevisi || []).concat(arsip),
    riwayat: lama.riwayat.concat({ waktu: sekarang, oleh: admin.nama, teks: 'Mengajukan ulang gaji ' + bulan + ', revisi ' + revisi + '.' })
  });
  data.gaji[data.gaji.indexOf(lama)] = baru;
  try {
    catat(admin.nama, 'admin', 'Mengajukan ulang gaji ' + bulan + ' (' + baru.id + '), revisi ' + revisi + ': ' + rupiah(baru.total) + ' untuk ' + baru.jumlahOperator + ' operator.');
    localStorage.setItem(KUNCI_DATA, JSON.stringify(data));
  } catch (err) {
    dataSekarang = JSON.parse(sumber.mentah);
    throw new Error('Pengajuan ulang belum tersimpan. Penyimpanan browser tidak tersedia atau penuh. Coba lagi setelah tersedia ruang.');
  }
  return baru;
}

function kolomHariLembur(baris) {
  return Object.hasOwn(baris, 'hariLembur') ? 'hariLembur' : 'hariAkhirPekan';
}

// Validasi snapshot juga dipakai sebelum keputusan, tanpa DOM atau perhitungan ulang.
function periksaRekapGaji(hasil) {
  var r = hasil && hasil.ringkasan, k = hasil && hasil.kebijakan;
  if (!r || !k || !Number.isSafeInteger(hasil.jumlahOperator) || hasil.jumlahOperator < 0 ||
      !/^\d{4}-(0[1-9]|1[0-2])$/.test(hasil.bulan) || hasil.total !== r.total ||
      !Number.isSafeInteger(k.upahHarian) || k.upahHarian < 0 || !Number.isFinite(k.pengaliLembur) || k.pengaliLembur < 1 ||
      !Number.isFinite(k.potonganTelat) || k.potonganTelat < 0 || k.potonganTelat > 100 || typeof k.sakitDibayar !== 'boolean') {
    throw new Error('Rekap gaji tidak lengkap atau tidak valid.');
  }
  var bidang = ['hariBiasa', kolomHariLembur(r), 'terlambat', 'tidakMasuk', 'upahPokok', 'lembur', 'upahSakit', 'potongan', 'total'];
  var jumlah = {}, id = new Set();
  bidang.forEach(function (nama) { jumlah[nama] = 0; });
  if (!Array.isArray(hasil.rincian) || hasil.rincian.length !== hasil.jumlahOperator) throw new Error('Rincian operator gaji tidak lengkap.');
  hasil.rincian.forEach(function (r) {
    if (!r || typeof r.opId !== 'string' || !r.opId || id.has(r.opId) ||
        !bidang.every(function (nama) { return Number.isSafeInteger(r[nama]) && r[nama] >= 0; }) ||
        r.total !== r.upahPokok + r.lembur + r.upahSakit - r.potongan || (!hasil.kebijakan.sakitDibayar && r.upahSakit !== 0)) throw new Error('Rincian operator gaji tidak valid.');
    id.add(r.opId);
    bidang.forEach(function (nama) {
      jumlah[nama] += r[nama];
      if (!Number.isSafeInteger(jumlah[nama])) throw new Error('Jumlah rincian gaji melampaui batas angka yang aman.');
    });
  });
  if (!bidang.every(function (nama) { return jumlah[nama] === hasil.ringkasan[nama]; })) {
    throw new Error('Jumlah rincian operator tidak sesuai ringkasan gaji.');
  }
}

function setujuiGajiBulan(bulan, idManajemen, rekapDitinjau) {
  return simpanKeputusanGaji(bulan, idManajemen, rekapDitinjau, 'disetujui', '');
}

function tolakGajiBulan(bulan, idManajemen, rekapDitinjau, catatan) {
  return simpanKeputusanGaji(bulan, idManajemen, rekapDitinjau, 'ditolak', catatan);
}

function simpanKeputusanGaji(bulan, idManajemen, rekapDitinjau, status, catatan) {
  if (status !== 'disetujui' && status !== 'ditolak') throw new Error('Keputusan gaji tidak valid.');
  var aktif = ambilSesi();
  if (!aktif || aktif.peran !== 'manajemen' || aktif.id !== idManajemen) throw new Error('Sesi Manajemen telah berubah. Masuk kembali sebelum memproses gaji.');
  catatan = typeof catatan === 'string' ? catatan.trim() : '';
  if (status === 'ditolak' && catatan.length < 5) throw new Error('Tulis catatan penolakan minimal 5 karakter.');
  var mentah, terbaru;
  try { mentah = localStorage.getItem(KUNCI_DATA); terbaru = JSON.parse(mentah); }
  catch (err) { throw new Error('Data gaji tidak dapat dibaca. Muat ulang halaman sebelum mencoba lagi.'); }
  if (!terbaru || !Array.isArray(terbaru.gaji) || !Array.isArray(terbaru.audit) || !terbaru.akun || !terbaru.akun.manajemen) {
    throw new Error('Data gaji tidak tersedia atau tidak lengkap.');
  }
  var akun = terbaru.akun.manajemen;
  if (aktif.id !== akun.id) throw new Error('Akun tidak berwenang memproses gaji.');
  dataSekarang = terbaru;
  var cocok = terbaru.gaji.filter(function (g) { return g.bulan === bulan; }), g = cocok[0];
  if (cocok.length !== 1 || g.status !== 'diajukan') {
    var berubah = new Error('Pengajuan sudah berubah atau tidak tersedia. Periksa kembali daftar gaji.');
    berubah.gajiBerubah = true;
    throw berubah;
  }
  periksaRekapGaji(g);
  if (!g.jumlahOperator || !g.lengkap || !g.selesai || g.bulan >= bulanDari(hariIni()) || !Array.isArray(g.riwayat)) throw new Error('Pengajuan gaji belum lengkap atau bulannya belum berakhir.');
  if (typeof rekapDitinjau !== 'string' || JSON.stringify(g) !== rekapDitinjau) {
    var kedaluwarsa = new Error('Pengajuan berubah sejak ditinjau. Periksa kembali rincian dan konfirmasikan ulang keputusan.');
    kedaluwarsa.gajiBerubah = true;
    throw kedaluwarsa;
  }
  g.status = status;
  g.catatan = status === 'ditolak' ? catatan : '';
  g.diputus = Date.now();
  g.diputusOleh = { id: akun.id, nama: akun.nama };
  var teks = (status === 'ditolak' ? 'Menolak' : 'Menyetujui') + ' gaji ' + bulan;
  var alasan = status === 'ditolak' ? ' Catatan: ' + catatan : '';
  g.riwayat.push({ waktu: g.diputus, oleh: akun.nama, teks: teks + '.' + alasan });
  try {
    catat(akun.nama, 'manajemen', teks + ' (' + g.id + ') untuk ' + g.jumlahOperator + ' operator: ' + rupiah(g.total) + '.' + alasan);
    localStorage.setItem(KUNCI_DATA, JSON.stringify(terbaru));
  } catch (err) {
    dataSekarang = JSON.parse(mentah);
    throw new Error('Keputusan gaji belum tersimpan. Penyimpanan browser tidak tersedia atau penuh. Coba lagi setelah tersedia ruang.');
  }
  return g;
}

function tandaiGajiDibayar(bulan, idAdmin, rekapDitinjau) {
  var aktif = ambilSesi();
  if (!aktif || aktif.peran !== 'admin' || aktif.id !== idAdmin) throw new Error('Sesi Admin telah berubah. Masuk kembali sebelum mencatat pembayaran.');
  var mentah, terbaru;
  try { mentah = localStorage.getItem(KUNCI_DATA); terbaru = JSON.parse(mentah); }
  catch (err) { throw new Error('Data gaji tidak dapat dibaca. Muat ulang halaman sebelum mencoba lagi.'); }
  if (!terbaru || !Array.isArray(terbaru.gaji) || !Array.isArray(terbaru.audit) || !terbaru.akun || !terbaru.akun.admin) throw new Error('Data gaji tidak tersedia atau tidak lengkap.');
  var admin = terbaru.akun.admin;
  if (aktif.id !== admin.id) throw new Error('Akun tidak berwenang mencatat pembayaran gaji.');
  dataSekarang = terbaru;
  var cocok = terbaru.gaji.filter(function (g) { return g.bulan === bulan; }), g = cocok[0];
  if (cocok.length !== 1 || g.status !== 'disetujui') throw new Error('Hanya gaji disetujui yang dapat ditandai dibayar. Periksa status terbaru.');
  periksaRekapGaji(g);
  if (!g.jumlahOperator || !g.lengkap || !g.selesai || g.bulan >= bulanDari(hariIni()) || !Array.isArray(g.riwayat) ||
      !Number.isFinite(g.diputus) || g.diputus <= 0 || !Number.isFinite(new Date(g.diputus).getTime()) ||
      !g.diputusOleh || typeof g.diputusOleh.id !== 'string' || !g.diputusOleh.id || g.dibayar != null) {
    throw new Error('Data persetujuan atau pembayaran gaji tidak valid. Periksa kembali rekap.');
  }
  if (typeof rekapDitinjau !== 'string' || JSON.stringify(g) !== rekapDitinjau) throw new Error('Rekap berubah sejak ditinjau. Periksa kembali rincian dan konfirmasikan ulang pembayaran.');
  g.status = 'dibayar';
  g.dibayar = Date.now();
  g.dibayarOleh = { id: admin.id, nama: admin.nama };
  g.riwayat.push({ waktu: g.dibayar, oleh: admin.nama, teks: 'Menandai gaji ' + bulan + ' sudah dibayar.' });
  try {
    catat(admin.nama, 'admin', 'Menandai gaji ' + bulan + ' (' + g.id + '), revisi ' + g.revisi + ' sudah dibayar: ' + rupiah(g.total) + ' untuk ' + g.jumlahOperator + ' operator.');
    localStorage.setItem(KUNCI_DATA, JSON.stringify(terbaru));
  } catch (err) {
    dataSekarang = JSON.parse(mentah);
    throw new Error('Status pembayaran belum tersimpan. Penyimpanan browser tidak tersedia atau penuh. Coba lagi setelah tersedia ruang.');
  }
  return g;
}

function rincianTarifGaji(baris, kebijakan) {
  var hariLembur = baris[kolomHariLembur(baris)], tarif = new Map();
  (baris.rincian || []).forEach(function (hari) {
    var dibayar = hari.status === 'hadir' || hari.status === 'terlambat' || (hari.status === 'sakit' && kebijakan.sakitDibayar);
    if (!dibayar || !Number.isSafeInteger(hari.upahHarian)) return;
    var kunci = JSON.stringify([hari.upahHarian, hari.tarifMulai]);
    if (!tarif.has(kunci)) tarif.set(kunci, { upah: hari.upahHarian, mulai: hari.tarifMulai, hari: 0 });
    tarif.get(kunci).hari++;
  });
  var hariKerja = baris.hariBiasa + hariLembur;
  var daftar = Array.from(tarif.values()).map(function (t) {
    return rupiah(t.upah) + ' · ' + t.hari + ' hari (' + (t.mulai ? 'berlaku sejak ' + tglLengkap(t.mulai) : 'tarif umum') + ')';
  });
  if (!daftar.length && hariKerja + (baris.sakitDibayar || 0) > 0 && !Object.hasOwn(baris, 'posisiKerja')) {
    daftar.push(rupiah(kebijakan.upahHarian) + ' · tarif umum tersimpan');
  }
  return {
    posisi: baris.posisiKerja || 'Belum tercatat', divisi: baris.divisi || 'Belum tercatat',
    hariKerja: hariKerja, tarif: daftar.length ? daftar : ['Belum ada tarif yang tercatat untuk hari dibayar']
  };
}

function tampilRincianTarifGaji(baris, kebijakan) {
  var info = rincianTarifGaji(baris, kebijakan);
  return '<dl class="rinciantarifgaji"><div><dt>Divisi</dt><dd>' + aman(info.divisi) + '</dd></div>' +
    '<div><dt>Posisi kerja</dt><dd>' + aman(info.posisi) + '</dd></div>' +
    '<div><dt>Hari kerja dibayar</dt><dd>' + angka(info.hariKerja) + ' hari</dd></div>' +
    '<div><dt>Tarif harian</dt><dd>' + info.tarif.map(function (t) { return aman(t); }).join('<br>') + '</dd></div></dl>';
}

// Tampilan bersama menggunakan angka dari hasil/snapshot, bukan menghitung ulang sumbernya.
function tampilTabelGaji(hasil, wadah, opsi) {
  opsi = opsi || {};
  periksaRekapGaji(hasil);
  var kolom = [['Operator'], ['Hari biasa', 'angka'], ['Hari lembur', 'angka'], ['Terlambat', 'angka'], ['Tidak masuk', 'angka'], ['Upah pokok', 'angka'], ['Lembur', 'angka']];
  if (hasil.kebijakan.sakitDibayar) kolom.push(['Upah sakit', 'angka']);
  kolom.push(['Potongan', 'angka potongantabelgaji'], ['Total', 'angka totaltabelgaji']);
  if (opsi.ringkas) kolom = kolom.slice(0, 5).concat([['Total', 'angka totaltabelgaji']]);
  function sel(r, pertama) {
    var hariLembur = String(r[kolomHariLembur(r)]);
    if (opsi.ringkas) return [pertama, String(r.hariBiasa), hariLembur, String(r.terlambat), String(r.tidakMasuk), rupiah(r.total)];
    var isi = [pertama, String(r.hariBiasa), hariLembur, String(r.terlambat), String(r.tidakMasuk), rupiah(r.upahPokok), rupiah(r.lembur)];
    if (hasil.kebijakan.sakitDibayar) isi.push(rupiah(r.upahSakit));
    isi.push(rupiah(-r.potongan), rupiah(r.total));
    return isi;
  }
  var urutan = hasil.rincian.slice().sort(function (a, b) { return b.total - a.total || a.opId.localeCompare(b.opId); });
  if (opsi.ringkas) urutan = urutan.slice(0, 5);
  var baris = urutan.map(function (r) {
    var isi = sel(r, '<span class="orang"><b>' + aman(r.nama || r.opId) + '</b><small>' + aman(r.opId) + ' · ' + aman(namaJenis(r.jenis)) + '</small></span>' +
      '<details class="detailtarifgaji"><summary>Rincian tarif dan posisi<span class="sembunyi"> ' + aman(r.nama || r.opId) + '</span></summary>' +
      tampilRincianTarifGaji(r, hasil.kebijakan) + '</details>');
    return isi.map(function (teks, i) { return i ? '<span>' + aman(teks) + '</span>' : teks; });
  });
  wadah.innerHTML = tabel(kolom, baris, 'Belum ada operator untuk periode ini.');
  var hasilTabel = wadah.querySelector('table');
  if (!hasilTabel) return;
  hasilTabel.classList.add('bisatumpuk');
  hasilTabel.setAttribute('aria-describedby', opsi.petunjuk || 'kebijakangaji');
  if (opsi.ringkas) hasilTabel.classList.add('tabelringkasgaji');
  var caption = hasilTabel.createCaption();
  caption.className = 'sembunyi';
  caption.textContent = (opsi.ringkas ? 'Pratinjau maksimal 5 operator. ' : '') + 'Rincian gaji ' + namaBulan(hasil.bulan) + '. Hari biasa dan hari lembur dihitung terpisah. Tidak masuk adalah hari yang tidak dibayar.';
  if (opsi.ringkas) return;
  var total = sel(hasil.ringkasan, 'Total ' + hasil.jumlahOperator + ' operator');
  var footer = hasilTabel.createTFoot().insertRow();
  total.forEach(function (teks, i) {
    var cell = document.createElement(i ? 'td' : 'th');
    if (!i) cell.setAttribute('scope', 'row');
    cell.setAttribute('data-label', kolom[i][0]);
    cell.className = kolom[i][1] || '';
    var isi = document.createElement('span');
    isi.textContent = teks;
    cell.appendChild(isi);
    footer.appendChild(cell);
  });
}
