// logika SIO yang dipakai halaman operator dan admin

var POLA_NOMOR_SIO = /^SIO\/[A-Z]{2,4}\/\d{4}\/\d{3,6}$/;

function pemilikPengajuanDokumen(data, sesi, jenis) {
  if (sesi.peran === 'operator' && jenis.tipePemilik.indexOf('personel') >= 0) {
    return data.operator.filter(function (op) { return op.id === sesi.id; }).map(function (op) {
      return { tipe: 'personel', id: op.id, nama: op.nama };
    });
  }
  if (sesi.peran !== 'admin' || sesi.id !== data.akun.admin.id) return [];
  var pemilik = [];
  if (jenis.tipePemilik.indexOf('alat') >= 0) {
    pemilik = data.unit.map(function (u) { return { tipe: 'alat', id: u.id, nama: u.id + ' · ' + u.model }; });
  }
  if (jenis.tipePemilik.indexOf('perusahaan') >= 0) pemilik.push({ tipe: 'perusahaan', id: 'ALBERA', nama: 'ALBERA' });
  return pemilik;
}

function dokumenUntukSesi(data, sesi) {
  if (sesi.peran === 'admin' && sesi.id === data.akun.admin.id) return daftarDokumenKepatuhan(data);
  if (sesi.peran !== 'operator') return [];
  return daftarDokumenKepatuhan(data).filter(function (dok) {
    return dok.pemilik.tipe === 'personel' && dok.pemilik.id === sesi.id;
  });
}

function kirimDokumenKepatuhan(sesi, isian) {
  return simpanAtomik(function (data) {
    var aktif = ambilSesi();
    if (!aktif || aktif.id !== sesi.id || aktif.peran !== sesi.peran) throw galatPengguna('Sesi pengguna sudah berubah.');
    var jenis = daftarJenisDokumen(data).find(function (j) { return j && j.id === isian.jenisId; });
    if (!jenis || jenis.id === 'SIO') throw galatPengguna('Pilih jenis dokumen yang tersedia. Gunakan formulir pembaruan untuk SIO.');
    var pemilik = pemilikPengajuanDokumen(data, aktif, jenis).find(function (p) { return p.id === isian.pemilikId; });
    if (!pemilik) throw galatPengguna('Pemilik dokumen tidak tersedia untuk akun ini.');

    var nomor = isian.nomor.trim(), penerbit = isian.penerbit.trim();
    function tanggalValid(tgl) { return /^\d{4}-\d{2}-\d{2}$/.test(tgl) && keISO(dariISO(tgl)) === tgl; }
    if (!nomor || nomor.length > 80 || !penerbit || penerbit.length > 120 ||
        !tanggalValid(isian.terbit) || isian.terbit > hariIni() ||
        (isian.berlakuSampai && (!tanggalValid(isian.berlakuSampai) || isian.berlakuSampai < isian.terbit))) {
      throw galatPengguna('Periksa nomor, penerbit, tanggal terbit, dan tanggal berlaku dokumen.');
    }
    if (!fotoJpegTersimpan(isian.lampiran)) throw galatPengguna('Unggah foto dokumen yang valid.');
    var daftar = Array.isArray(data.dokumenKepatuhan) ? data.dokumenKepatuhan : [];
    if (daftar.some(function (dok) {
      return dok.jenisId === jenis.id && dok.pemilik.tipe === pemilik.tipe && dok.pemilik.id === pemilik.id &&
        dok.nomor.toLowerCase() === nomor.toLowerCase() && dok.statusVerifikasi !== 'ditolak';
    })) throw galatPengguna('Nomor dokumen ini sudah tercatat untuk pemilik tersebut.');
    var op = pemilik.tipe === 'personel' ? cariOperator(pemilik.id) : null;
    var unit = pemilik.tipe === 'alat' ? cariUnit(pemilik.id) : null;
    var waktu = Date.now();
    var dok = buatDokumenKepatuhan(data, {
      id: 'DK-' + waktu.toString(36) + '-' + (daftar.length + 1), jenisId: jenis.id, pemilik: pemilik,
      nomor: nomor, penerbit: penerbit, terbit: isian.terbit, berlakuSampai: isian.berlakuSampai,
      lampiran: isian.lampiran, posisiKerjaId: op && op.posisiKerjaId, jenisAlat: unit ? unit.jenis : op && op.jenis,
      dibuat: waktu
    });
    data.dokumenKepatuhan = daftar.concat(dok);
    catat(op ? op.nama : data.akun.admin.nama, aktif.peran, 'Mengajukan dokumen ' + jenis.nama + ' ' + nomor + ' untuk ' + pemilik.id);
    return dok;
  });
}

function putuskanDokumenKepatuhan(id, setuju, alasan) {
  return simpanAtomik(function (data) {
    var sesi = ambilSesi(), admin = data.akun.admin;
    if (!sesi || sesi.peran !== 'admin' || sesi.id !== admin.id) throw galatPengguna('Sesi Admin tidak aktif.');
    var dok = (data.dokumenKepatuhan || []).find(function (d) { return d.id === id; });
    if (!dok || dok.jenisId === 'SIO' || dok.statusVerifikasi !== 'menunggu') throw galatPengguna('Dokumen sudah diproses atau tidak tersedia.');
    if (!setuju && (typeof alasan !== 'string' || alasan.trim().length < 5)) throw galatPengguna('Isi alasan penolakan minimal 5 karakter.');
    dok.statusVerifikasi = setuju ? 'disetujui' : 'ditolak';
    dok.aktif = setuju;
    dok.catatan = setuju ? '' : alasan.trim();
    dok.diputus = Date.now();
    dok.diputusOleh = admin.id;
    catat(admin.nama, 'admin', (setuju ? 'Memverifikasi dokumen ' : 'Menolak dokumen ') +
      dok.nomor + ' untuk ' + dok.pemilik.id + (dok.catatan ? ': ' + dok.catatan : ''));
    return dok;
  });
}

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
      if (liburRotasi(urutan, tgl)) {
        j[op.id][tgl] = 'L';
        catatAlasanSertifikasiJadwal(d, op.id, tgl, '');
        return;
      }
      var kendala = kendalaSertifikasiJadwal(d, op, tgl);
      if (kendala) { catatAlasanSertifikasiJadwal(d, op.id, tgl, kendala); return; }
      var dipakai = {};
      Object.keys(j).forEach(function (id) { dipakai[j[id][tgl]] = true; });
      var pilihan = pilihUnitBersertifikasi(d, op, tgl, d.unit.filter(function (u) {
        return u.jenis === op.jenis && u.status === 'siap' && !dipakai[u.id];
      }));
      var unit = pilihan.tersedia[0];
      j[op.id][tgl] = unit ? unit.id : 'C';
      catatAlasanSertifikasiJadwal(d, op.id, tgl, unit ? '' : pilihan.kendala[0]);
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
