// data aplikasi: disimpan di localStorage browser
// data contoh dibuat otomatis waktu pertama kali dibuka

var KUNCI_DATA = 'albera:data';

var JENIS_ALAT = [
  { kode: 'EXC', nama: 'Excavator', model: 'Komatsu PC200-8', unit: 12, operator: 17 },
  { kode: 'DT', nama: 'Dump Truck', model: 'Hino FM 260 JD', unit: 8, operator: 11 },
  { kode: 'BLD', nama: 'Bulldozer', model: 'CAT D6R', unit: 6, operator: 8 },
  { kode: 'WL', nama: 'Wheel Loader', model: 'Komatsu WA200', unit: 5, operator: 7 },
  { kode: 'MG', nama: 'Motor Grader', model: 'CAT 120K', unit: 3, operator: 4 },
  { kode: 'VR', nama: 'Vibro Roller', model: 'Sakai SV512', unit: 2, operator: 3 }
];

var DIVISI_CONTOH = [
  { id: 'OPERASIONAL', nama: 'Operasional' },
  { id: 'MANAJEMEN-SITE', nama: 'Manajemen Site' },
  { id: 'PENGEBORAN', nama: 'Pengeboran' },
  { id: 'PEMELIHARAAN', nama: 'Pemeliharaan' }
];

var POSISI_KERJA_CONTOH = [
  { id: 'OP-EXC', divisiId: 'OPERASIONAL', nama: 'Operator Excavator', jenisAlat: 'EXC' },
  { id: 'OP-DT', divisiId: 'OPERASIONAL', nama: 'Pengemudi Dump Truck', jenisAlat: 'DT' },
  { id: 'OP-BLD', divisiId: 'OPERASIONAL', nama: 'Operator Bulldozer', jenisAlat: 'BLD' },
  { id: 'OP-WL', divisiId: 'OPERASIONAL', nama: 'Operator Wheel Loader', jenisAlat: 'WL' },
  { id: 'OP-MG', divisiId: 'OPERASIONAL', nama: 'Operator Motor Grader', jenisAlat: 'MG' },
  { id: 'OP-VR', divisiId: 'OPERASIONAL', nama: 'Operator Vibro Roller', jenisAlat: 'VR' },
  { id: 'SITE-MGR', divisiId: 'MANAJEMEN-SITE', nama: 'Manajer Site' },
  { id: 'SITE-SPV', divisiId: 'MANAJEMEN-SITE', nama: 'Supervisor Site' },
  { id: 'TRUCK-PUSHER', divisiId: 'MANAJEMEN-SITE', nama: 'Truck Pusher' },
  { id: 'DRILL-OP', divisiId: 'PENGEBORAN', nama: 'Operator Pengeboran' },
  { id: 'DRILL-SPV', divisiId: 'PENGEBORAN', nama: 'Supervisor Pengeboran' },
  { id: 'DRILL-ASST', divisiId: 'PENGEBORAN', nama: 'Asisten Pengeboran' },
  { id: 'MEKANIK', divisiId: 'PEMELIHARAAN', nama: 'Mekanik Alat Berat' },
  { id: 'TEKNISI', divisiId: 'PEMELIHARAAN', nama: 'Teknisi Pemeliharaan' }
];

var JENIS_DOKUMEN_CONTOH = [
  { id: 'SIO', nama: 'Surat Izin Operator (SIO)', tipePemilik: ['personel'] },
  { id: 'BNSP', nama: 'Sertifikat Kompetensi BNSP', tipePemilik: ['personel'] },
  { id: 'K3', nama: 'Sertifikat K3', tipePemilik: ['personel', 'perusahaan'] },
  { id: 'SILO', nama: 'Surat Izin Layak Operasi (SILO)', tipePemilik: ['alat'] },
  { id: 'LAINNYA', nama: 'Sertifikasi atau Izin Lainnya', tipePemilik: ['personel', 'alat', 'perusahaan'] }
];

function salinJenisDokumenContoh() {
  return JENIS_DOKUMEN_CONTOH.map(function (jenis) {
    return Object.assign({}, jenis, { tipePemilik: jenis.tipePemilik.slice() });
  });
}

function daftarJenisDokumen(data) {
  return Array.isArray(data.jenisDokumen) ? data.jenisDokumen : salinJenisDokumenContoh();
}

function buatDokumenKepatuhan(data, isian) {
  var jenis = isian.jenisId === 'SIO' ? JENIS_DOKUMEN_CONTOH[0] :
    daftarJenisDokumen(data).find(function (d) { return d && d.id === isian.jenisId; });
  var pemilik = isian.pemilik;
  if (!jenis || !pemilik || typeof pemilik.id !== 'string' || !pemilik.id ||
      !Array.isArray(jenis.tipePemilik) || jenis.tipePemilik.indexOf(pemilik.tipe) < 0) {
    throw new Error('Jenis dokumen tidak sesuai dengan pemiliknya.');
  }
  return {
    id: isian.id, jenisId: isian.jenisId, pemilik: { tipe: pemilik.tipe, id: pemilik.id },
    nomor: isian.nomor, penerbit: isian.penerbit || null, terbit: isian.terbit || null,
    berlakuSampai: isian.berlakuSampai || null, lampiran: isian.lampiran || null,
    statusVerifikasi: isian.statusVerifikasi || 'menunggu', posisiKerjaId: isian.posisiKerjaId || null,
    jenisAlat: isian.jenisAlat || null, aktif: isian.aktif === true,
    dibuat: isian.dibuat || null, diputus: isian.diputus || null, diputusOleh: isian.diputusOleh || null, catatan: isian.catatan || ''
  };
}

function daftarDokumenKepatuhan(data) {
  var dokumen = Array.isArray(data.dokumenKepatuhan) ? data.dokumenKepatuhan.slice() : [];
  var ajuan = Array.isArray(data.ajuanSIO) ? data.ajuanSIO : [];
  var operator = Array.isArray(data.operator) ? data.operator : [];
  function sio(op, asal, id, aktif, status) {
    return buatDokumenKepatuhan(data, {
      id: id, jenisId: 'SIO', pemilik: { tipe: 'personel', id: op.id },
      nomor: asal.nomor, penerbit: asal.penerbit, terbit: asal.terbit, berlakuSampai: asal.sampai,
      lampiran: asal.foto, aktif: aktif, statusVerifikasi: status,
      jenisAlat: (asal.nomor || '').split('/')[1] || op.jenis,
      dibuat: asal.dibuat, diputus: asal.diputus, diputusOleh: asal.diputusOleh, catatan: asal.catatan
    });
  }
  operator.forEach(function (op) {
    var punya = ajuan.filter(function (a) { return a.opId === op.id; });
    function cocok(a, asal) { return a.status === 'disetujui' && a.nomor === asal.nomor && a.sampai === asal.sampai; }
    punya.forEach(function (a) {
      dokumen.push(sio(op, a, 'SIO-AJUAN-' + a.id, !!op.sio && cocok(a, op.sio), a.status));
    });
    if (op.sio && !punya.some(function (a) { return cocok(a, op.sio); })) {
      dokumen.push(sio(op, op.sio, 'SIO-AKTIF-' + op.id, true, 'tercatat'));
    }
    (Array.isArray(op.riwayatSIO) ? op.riwayatSIO : []).forEach(function (lama, i) {
      if (!punya.some(function (a) { return cocok(a, lama); })) {
        dokumen.push(sio(op, lama, 'SIO-ARSIP-' + op.id + '-' + i, false, 'tercatat'));
      }
    });
  });
  return dokumen;
}

// koordinat dan radius hanya contoh untuk simulasi
var LOKASI_ABSENSI_CONTOH = [
  { id: 'POS-UTAMA', nama: 'Pos Kumpul Utama', proyek: 'Workshop Cikarang', lintang: -6.295, bujur: 107.168, radiusMeter: 150, aktif: true, simulasi: true },
  { id: 'POS-B', nama: 'Pos Kumpul B', proyek: 'Gerbang Proyek Tol', lintang: -6.366, bujur: 107.211, radiusMeter: 200, aktif: true, simulasi: true },
  { id: 'POS-C', nama: 'Pos Kumpul C', proyek: 'Base Camp Quarry', lintang: -6.425, bujur: 107.266, radiusMeter: 250, aktif: true, simulasi: true }
];
var POS_KUMPUL = LOKASI_ABSENSI_CONTOH.map(function (pos) { return pos.nama + ', ' + pos.proyek; });

function salinLokasiAbsensiContoh() {
  return LOKASI_ABSENSI_CONTOH.map(function (pos) { return Object.assign({}, pos); });
}

function daftarLokasiAbsensi() {
  var lokasi = ambilData().lokasiAbsensi;
  return Array.isArray(lokasi) ? lokasi : salinLokasiAbsensiContoh();
}

function penugasanKontrakPada(data, tanggal) {
  return (data.penugasanKontrak || []).filter(function (p) {
    if (tanggal < p.mulai || tanggal > p.sampai) return false;
    return (data.kontrak || []).some(function (k) {
      return k.id === p.kontrakId && tanggal >= k.mulai && tanggal <= k.sampai &&
        (k.status === 'aktif' || (k.status === 'dihentikan' && k.terminasi && tanggal < k.terminasi.tanggal));
    });
  });
}

var CHECKLIST = ['Oli mesin', 'Oli hidrolik', 'Air radiator', 'Ban / track', 'Lampu & sein', 'Kaca & spion', 'Klakson & alarm mundur', 'APAR (pemadam)', 'Bucket / attachment', 'Kebocoran oli / solar'];

var KEBIJAKAN_AWAL = {
  jatahIzin: 5,
  jamMasuk: '07:00',
  peringatanSIO: 30,
  peringatanKontrak: 30,
  upahHarian: 300000,
  pengaliLembur: 1.5,
  potonganTelat: 25,
  sakitDibayar: false
};

function hariPeringatanKontrak(data) {
  var hari = data.kebijakan && data.kebijakan.peringatanKontrak;
  return Number.isInteger(hari) && hari >= 0 && hari <= 365 ? hari : KEBIJAKAN_AWAL.peringatanKontrak;
}

var LANGKAH_SIO = [
  'Siapkan KTP, SIO lama, surat keterangan sehat, dan pas foto 3x4.',
  'Daftar uji kompetensi ulang di lembaga K3 yang ditunjuk Disnaker.',
  'Ikuti uji teori dan praktik sesuai jenis unit.',
  'Terima SIO baru (berlaku 5 tahun), lalu unggah di sini.',
  'Tunggu verifikasi Admin.'
];

// nama operator. 18 pertama sesuai contoh di figma
var DAFTAR_NAMA = [
  'Budi Santoso', 'Slamet Pratama', 'Yusuf Santoso', 'Gilang Siregar', 'Budi Setiawan', 'Dimas Siregar', 'Sutrisno Prasetyo', 'Eko Simanjuntak',
  'Teguh Kurniawan', 'Bayu Simanjuntak', 'Slamet Firmansyah', 'Andi Wibowo', 'Heri Gunawan', 'Iwan Hidayat', 'Aldi Ramadhan', 'Rizky Maulana',
  'Fajar Nugroho', 'Wahyu Lubis', 'Rahmat Lubis', 'Agus Firmansyah', 'Joko Purba', 'Deni Harahap', 'Irfan Hakim', 'Rudi Sitompul',
  'Bambang Saputra', 'Imam Prasetyo', 'Arif Purba', 'Hendra Setiawan', 'Dedi Kurniawan', 'Yoga Pratama', 'Taufik Hidayat', 'Rendi Wijaya',
  'Arif Siregar', 'Ilham Nugroho', 'Wawan Gunawan', 'Robby Harahap', 'Dodi Saputra', 'Feri Ramadhan', 'Asep Sunarya', 'Ujang Hermawan',
  'Kurniawan Lubis', 'Sigit Wibowo', 'Tono Sitompul', 'Agung Prakoso', 'Hadi Susanto', 'Rio Pangaribuan', 'Nanda Pratama', 'Dicky Hutapea',
  'Ari Wicaksono', 'Lutfi Hakim'
];

// angka acak tapi selalu sama tiap reset (biar demo konsisten)
function acakTetap(seed) {
  var s = seed >>> 0;
  return function () {
    s = (s + 0x6d2b79f5) >>> 0;
    var t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

var dataSekarang = null;

function siapkanPosisiKerja(d) {
  if (!Array.isArray(d.operator)) return d;
  if (!Array.isArray(d.divisi)) d.divisi = DIVISI_CONTOH.map(function (divisi) { return Object.assign({}, divisi); });
  if (!Array.isArray(d.posisiKerja)) d.posisiKerja = POSISI_KERJA_CONTOH.map(function (posisi) { return Object.assign({}, posisi); });
  d.operator.forEach(function (op) {
    if (!op || Object.hasOwn(op, 'posisiKerjaId')) return;
    var posisi = profilPosisiKerja(op, d).posisi;
    op.posisiKerjaId = posisi ? posisi.id : null;
  });
  return d;
}

function bacaDataTersimpan() {
  try {
    var mentah = localStorage.getItem(KUNCI_DATA);
    if (mentah === null) return null;
    var data = JSON.parse(mentah);
    if (data && data.akun && data.akun.admin && data.akun.manajemen && data.kebijakan &&
        data.jadwal && typeof data.jadwal === 'object' && !Array.isArray(data.jadwal) &&
        ['operator', 'unit', 'absen', 'audit'].every(function (k) { return Array.isArray(data[k]); })) {
      return data;
    }
  } catch (e) { /* Data asli tetap di penyimpanan. */ }
  throw galatPengguna('Data tersimpan tidak dapat dibaca. Muat ulang halaman sebelum mencoba lagi.');
}

function ambilData() {
  if (dataSekarang) return dataSekarang;
  var tersimpan;
  try { tersimpan = bacaDataTersimpan(); }
  catch (err) { kabari(err.message, 'gagal'); throw err; }
  if (!tersimpan) {
    dataSekarang = buatDataContoh();
    simpanData();
  } else {
    dataSekarang = siapkanPosisiKerja(tersimpan);
    if (!dataSekarang.jadwal[bulanDari(hariIni())]) { buatJadwal(bulanDari(hariIni())); simpanData(); }
  }
  return dataSekarang;
}
function simpanData() {
  try {
    bacaDataTersimpan();
    localStorage.setItem(KUNCI_DATA, JSON.stringify(dataSekarang));
  } catch (e) { kabari(e.pengguna ? e.message : 'Data belum tersimpan. Penyimpanan browser penuh atau tidak tersedia.', 'gagal'); }
}
// ubah data dan simpan sekali, cuma dianggap sukses kalau benar-benar tersimpan.
// ubah(d) jalan di atas data terbaru dari storage (bukan cache lama), jadi perubahan tab lain tidak hilang.
// ubah boleh balikin { ok: false, ... } untuk menolak tanpa menyimpan,
// atau lempar galatPengguna('pesan') untuk pesan yang langsung ditampilkan.
// kalau storage menolak, cache dikembalikan seperti semula lalu error dilempar.
function galatPengguna(pesan) { var e = new Error(pesan); e.pengguna = true; return e; }
function simpanAtomik(ubah) {
  var cadangan = ambilData(), terbaru = bacaDataTersimpan();
  if (!terbaru) throw galatPengguna('Data tersimpan tidak ditemukan. Muat ulang halaman sebelum mencoba lagi.');
  dataSekarang = siapkanPosisiKerja(terbaru);
  try {
    var hasil = ubah(terbaru);
    if (hasil && hasil.ok === false) { dataSekarang = cadangan; return hasil; }
    localStorage.setItem(KUNCI_DATA, JSON.stringify(terbaru));
    return hasil;
  } catch (e) {
    dataSekarang = cadangan;
    if (e && e.pengguna) throw e;
    throw new Error('Data belum tersimpan. Penyimpanan browser penuh atau tidak tersedia. Coba lagi setelah tersedia ruang.');
  }
}

function resetData() {
  localStorage.removeItem(KUNCI_DATA);
  Object.keys(localStorage).filter(function (k) { return k.indexOf('albera:tutorial') === 0; }).forEach(function (k) { localStorage.removeItem(k); });
  dataSekarang = null;
  ambilData();
}

// ---------- cari-cari ----------
function cariOperator(id) { return ambilData().operator.find(function (o) { return o.id === id; }); }
function cariUnit(id) { return ambilData().unit.find(function (u) { return u.id === id; }); }
function namaJenis(kode) { var j = JENIS_ALAT.find(function (x) { return x.kode === kode; }); return j ? j.nama : kode; }
function profilPosisiKerja(op, data) {
  var posisi = Array.isArray(data.posisiKerja) ? data.posisiKerja : POSISI_KERJA_CONTOH;
  var divisi = Array.isArray(data.divisi) ? data.divisi : DIVISI_CONTOH;
  var jabatan = posisi.find(function (p) {
    return p && (Object.hasOwn(op, 'posisiKerjaId') ? p.id === op.posisiKerjaId : op.jenis && p.jenisAlat === op.jenis);
  });
  var bagian = jabatan && divisi.find(function (d) { return d && d.id === jabatan.divisiId; });
  return { posisi: jabatan || null, divisi: bagian || null };
}

function tarifHarianPada(data, op, tanggal) {
  var profil = profilPosisiKerja(op, data), terbaru = null;
  if (profil.posisi && profil.divisi && Array.isArray(data.tarifHarian)) {
    data.tarifHarian.forEach(function (tarif) {
      if (!tarif || tarif.posisiKerjaId !== profil.posisi.id || tarif.divisiId !== profil.divisi.id ||
          typeof tarif.mulai !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(tarif.mulai) ||
          keISO(dariISO(tarif.mulai)) !== tarif.mulai || tarif.mulai > tanggal ||
          !Number.isSafeInteger(tarif.upahHarian) || tarif.upahHarian < 0) return;
      if (!terbaru || tarif.mulai > terbaru.mulai) terbaru = tarif;
    });
  }
  return terbaru || { upahHarian: data.kebijakan.upahHarian, mulai: null };
}

function buktiPemeliharaan(laporan) {
  var bukti = laporan.bukti || {};
  return {
    awal: bukti.awal || {
      foto: typeof laporan.foto === 'string' && laporan.foto ? [laporan.foto] : [],
      waktu: null,
      oleh: null
    },
    perbaikan: Array.isArray(bukti.perbaikan) ? bukti.perbaikan : []
  };
}

function cariGaji(bulan) { return ambilData().gaji.find(function (g) { return g.bulan === bulan; }) || null; }

// catat ke jejak audit
function catat(pelaku, peran, teks) {
  var d = ambilData();
  d.audit.unshift({ waktu: Date.now(), pelaku: pelaku, peran: peran, teks: teks });
  d.audit = d.audit.slice(0, 300);
}

// ---------- login ----------
// semua akun demo pakai kata sandi yang sama
var SANDI_DEMO = 'demo2026';
function cekLogin(id, sandi) {
  var d = ambilData();
  id = id.trim().toUpperCase();
  var peran = null, nama = '';
  if (id === d.akun.admin.id) { peran = 'admin'; nama = d.akun.admin.nama; }
  else if (id === d.akun.manajemen.id) { peran = 'manajemen'; nama = d.akun.manajemen.nama; }
  else { var op = cariOperator(id); if (op) { peran = 'operator'; nama = op.nama; } }
  // akun partner ada di js/kontrak.js
  var pt = (d.partner || []).find(function (p) { return p.id === id && p.akunAktif !== false; });
  if (pt && !peran) { peran = 'partner'; nama = pt.nama; }
  if (!peran) return { ok: false, field: 'id', pesan: 'ID pengguna tidak ditemukan. Cek lagi ID dari Admin.' };
  if (sandi !== SANDI_DEMO) return { ok: false, field: 'sandi', pesan: 'Kata sandi salah.' };
  var sesi = { id: id, peran: peran, nama: nama };
  if (peran === 'partner') sesi.partnerId = pt.id;
  return { ok: true, sesi: sesi };
}
function halamanAwal(peran) {
  var halaman = berandaPeran(peran);
  return halaman ? peran + '/' + halaman : 'index.html';
}

function berandaPeran(peran) {
  switch (peran) {
    case 'operator': return 'hariini.html';
    case 'admin': return 'perlu-diproses.html';
    case 'manajemen':
    case 'partner': return 'persetujuan.html';
    default: return null;
  }
}

function akunSesi(data, sesi) {
  if (!sesi || !sesi.id) return null;
  if (sesi.peran === 'operator') return data.operator.find(function (o) { return o.id === sesi.id; }) || null;
  if (sesi.peran === 'partner') return (data.partner || []).find(function (p) {
    return p.id === sesi.id && p.akunAktif !== false && (sesi.partnerId === undefined || sesi.partnerId === p.id);
  }) || null;
  if (sesi.peran !== 'admin' && sesi.peran !== 'manajemen') return null;
  var akun = data.akun[sesi.peran];
  return akun && akun.id === sesi.id ? akun : null;
}

// ---------- SIO ----------
function statusSIO(op) {
  var d = ambilData(), hari = hariIni();
  if (op.sio.sampai < hari) return 'habis';
  if (d.ajuanSIO.some(function (a) { return a.opId === op.id && a.status === 'menunggu'; })) return 'ditinjau';
  if (selisihHari(hari, op.sio.sampai) <= d.kebijakan.peringatanSIO) return 'segera';
  return 'berlaku';
}

// ---------- jadwal ----------
// 7 grup libur, tiap grup libur 2 hari berurutan.
// tiap minggu giliran libur bergeser satu hari
function mingguKe(iso) { return Math.floor(selisihHari('2023-01-01', iso) / 7); }
function liburRotasi(urutan, iso) {
  var grup = urutan % 7, m = mingguKe(iso), h = hariKe(iso);
  return h === (grup + m) % 7 || h === (grup + m + 1) % 7;
}
function kendalaSertifikasiJadwal(d, op, tgl, unit) {
  if (!unit && op.sio.sampai < tgl) return 'SIO operator kedaluwarsa.';
  var aturan = d.persyaratanSertifikasi;
  if (!Array.isArray(aturan) || !aturan.length) return '';
  var posisi = profilPosisiKerja(op, d).posisi;
  var tipe = unit ? 'alat' : 'personel';
  var jenis = unit ? unit.jenis : op.jenis;
  var wajib = new Set();
  aturan.forEach(function (r) {
    if ((r.cakupan === 'alat' && r.sasaranId === jenis) ||
        (!unit && posisi && r.cakupan === 'posisi' && r.sasaranId === posisi.id)) {
      r.dokumen.forEach(function (p) { if (p.tipePemilik === tipe) wajib.add(p.jenisId); });
    }
  });
  var dokumen = d.dokumenKepatuhan || [], pesan = [];
  wajib.forEach(function (id) {
    if (id === 'SIO' && !unit) return;
    var milik = dokumen.filter(function (dok) {
      return dok.jenisId === id && dok.pemilik.tipe === tipe && dok.pemilik.id === (unit ? unit.id : op.id) &&
        (!dok.jenisAlat || dok.jenisAlat === jenis) && (!dok.posisiKerjaId || (posisi && dok.posisiKerjaId === posisi.id));
    });
    var sah = milik.filter(function (dok) { return dok.statusVerifikasi === 'disetujui' && dok.aktif !== false; });
    if (sah.some(function (dok) { return (!dok.terbit || dok.terbit <= tgl) && (!dok.berlakuSampai || dok.berlakuSampai >= tgl); })) return;
    var nama = daftarJenisDokumen(d).find(function (j) { return j.id === id; });
    var alasan = sah.some(function (dok) { return dok.berlakuSampai && dok.berlakuSampai < tgl; }) ? 'kedaluwarsa' :
      sah.length ? 'belum berlaku' : milik.length ? 'belum terverifikasi' : 'belum tersedia';
    pesan.push((nama ? nama.nama : id) + ' ' + (unit ? unit.id : op.nama) + ' ' + alasan + '.');
  });
  return pesan.join(' ');
}

function pilihUnitBersertifikasi(d, op, tgl, unit) {
  var tersedia = [], kendala = [];
  unit.forEach(function (u) {
    var pesan = kendalaSertifikasiJadwal(d, op, tgl, u);
    if (pesan) kendala.push(pesan);
    else tersedia.push(u);
  });
  return { tersedia: tersedia, kendala: kendala };
}

function alasanSertifikasiJadwal(opId, tgl) {
  var alasan = ambilData().alasanSertifikasiJadwal;
  return alasan && alasan[tgl] && alasan[tgl][opId] || '';
}

function catatAlasanSertifikasiJadwal(d, opId, tgl, pesan) {
  if (pesan) {
    var semua = d.alasanSertifikasiJadwal || (d.alasanSertifikasiJadwal = {});
    var perHari = semua[tgl] || (semua[tgl] = {});
    perHari[opId] = pesan;
  } else if (d.alasanSertifikasiJadwal && d.alasanSertifikasiJadwal[tgl]) {
    delete d.alasanSertifikasiJadwal[tgl][opId];
    if (!Object.keys(d.alasanSertifikasiJadwal[tgl]).length) delete d.alasanSertifikasiJadwal[tgl];
  }
}

// isi sel: kode unit (EXC-01), 'C' cadangan, 'L' libur, 'X' terhalang sertifikasi
function buatJadwal(bulan, simpanYangLewat) {
  var d = dataSekarang, lama = d.jadwal[bulan], hari = hariIni();
  var baru = {};
  d.operator.forEach(function (o) { baru[o.id] = {}; });
  semuaTanggal(bulan).forEach(function (tgl) {
    var stok = {};
    d.unit.forEach(function (u) { if (u.status === 'siap') (stok[u.jenis] = stok[u.jenis] || []).push(u); });
    d.operator.forEach(function (o, i) {
      if (simpanYangLewat && lama && tgl < hari) { baru[o.id][tgl] = lama[o.id][tgl]; return; }
      catatAlasanSertifikasiJadwal(d, o.id, tgl, '');
      if (o.sio.sampai < tgl) { baru[o.id][tgl] = 'X'; return; }
      if (liburRotasi(i, tgl)) { baru[o.id][tgl] = 'L'; return; }
      var kendala = kendalaSertifikasiJadwal(d, o, tgl);
      if (kendala) {
        baru[o.id][tgl] = 'X';
        catatAlasanSertifikasiJadwal(d, o.id, tgl, kendala);
        return;
      }
      var ada = stok[o.jenis] || [];
      var pilihan = pilihUnitBersertifikasi(d, o, tgl, ada);
      var unit = pilihan.tersedia[0];
      baru[o.id][tgl] = unit ? unit.id : 'C';
      if (unit) ada.splice(ada.indexOf(unit), 1);
      else catatAlasanSertifikasiJadwal(d, o.id, tgl, pilihan.kendala[0]);
    });
  });
  if (lama && simpanYangLewat && d.lemburJadwal) {
    d.operator.forEach(function (op) {
      var tanda = d.lemburJadwal[op.id];
      if (!tanda) return;
      Object.keys(tanda).forEach(function (tgl) {
        if (tgl >= hari && bulanDari(tgl) === bulan && !apakahKerja(baru[op.id][tgl])) delete tanda[tgl];
      });
    });
  }
  d.jadwal[bulan] = baru;
  return baru;
}
function selJadwal(opId, tgl) {
  var j = ambilData().jadwal[bulanDari(tgl)];
  return j && j[opId] ? j[opId][tgl] || null : null;
}
function apakahKerja(sel) { return !!sel && sel !== 'L' && sel !== 'X'; }

function jadwalLembur(data, opId, tgl) {
  var jadwal = data.jadwal[bulanDari(tgl)], tanda = data.lemburJadwal && data.lemburJadwal[opId];
  return !!(tanda && tanda[tgl] === true && jadwal && jadwal[opId] && apakahKerja(jadwal[opId][tgl]));
}

// ---------- izin & absen ----------
function izinPada(opId, tgl) {
  return ambilData().izin.find(function (x) { return x.opId === opId && x.status === 'disetujui' && tgl >= x.mulai && tgl <= x.sampai; }) || null;
}
function absenPada(opId, tgl) {
  return ambilData().absen.find(function (a) { return a.opId === opId && a.tanggal === tgl; }) || null;
}

function identitasKeputusanAbsensi(v) {
  return [v.partnerId, v.kontrakId, v.opId, v.tanggal, v.jamAbsen];
}

function kunciKeputusanAbsensi(v) {
  return JSON.stringify(identitasKeputusanAbsensi(v).concat(v.revisi));
}

function keputusanAbsensiBelumSelesai(data) {
  var terbaru = new Map();
  (data.verifikasiAbsensiPartner || []).forEach(function (v) {
    terbaru.set(JSON.stringify(identitasKeputusanAbsensi(v)), v);
  });
  if (!terbaru.size) return [];
  var resolusi = new Set((data.resolusiAbsensi || []).map(function (r) { return r.kunci; }));
  var kehadiran = new Set(data.absen.map(function (a) { return JSON.stringify([a.opId, a.tanggal, a.jam]); }));
  return Array.from(terbaru.values()).filter(function (v) {
    return ['ditolak', 'tinjau'].includes(v.status) && !resolusi.has(kunciKeputusanAbsensi(v)) &&
      kehadiran.has(JSON.stringify([v.opId, v.tanggal, v.jamAbsen]));
  });
}
// status satu operator di satu hari. dipakai absensi, jadwal, gaji
function statusHari(opId, tgl) {
  var sel = selJadwal(opId, tgl), iz = izinPada(opId, tgl);
  if (iz && (apakahKerja(sel) || !sel)) return iz.jenis === 'sakit' ? 'sakit' : 'izin';
  if (sel === 'X') return 'nonaktif';
  if (!apakahKerja(sel)) return 'libur';
  var a = absenPada(opId, tgl);
  if (a) return a.status;
  if (tgl < hariIni()) return 'alpa';
  if (tgl === hariIni()) return 'belum';
  return 'terjadwal';
}
// rekap satu bulan, cuma hari yang sudah lewat (+ hari ini kalau sudah absen)
function rekapBulan(opId, bulan) {
  var r = { hadir: 0, terlambat: 0, izin: 0, sakit: 0, alpa: 0, libur: 0, lembur: 0, terjadwal: 0 };
  semuaTanggal(bulan).forEach(function (tgl) {
    var st = statusHari(opId, tgl);
    if (tgl >= hariIni() && st !== 'hadir' && st !== 'terlambat') return;
    if (r[st] !== undefined) r[st]++;
    if ((st === 'hadir' || st === 'terlambat') && jadwalLembur(ambilData(), opId, tgl)) r.lembur++;
    if (['hadir', 'terlambat', 'izin', 'sakit', 'alpa'].indexOf(st) >= 0) r.terjadwal++;
  });
  return r;
}
function jatahIzin(opId, tahun) {
  var d = ambilData(), th = String(tahun || hariIni().slice(0, 4));
  var punya = d.izin.filter(function (x) { return x.opId === opId && x.jenis === 'pribadi' && x.mulai.slice(0, 4) === th; });
  var terpakai = punya.filter(function (x) { return x.status === 'disetujui'; }).reduce(function (a, x) { return a + x.hari; }, 0);
  var menunggu = punya.filter(function (x) { return x.status === 'menunggu'; }).reduce(function (a, x) { return a + x.hari; }, 0);
  return { jatah: d.kebijakan.jatahIzin, terpakai: terpakai, menunggu: menunggu, sisa: Math.max(0, d.kebijakan.jatahIzin - terpakai - menunggu) };
}

// gambar pengganti untuk data contoh (foto asli diganti kotak bertulisan)
function gambarContoh(teks, warna) {
  var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200"><rect width="320" height="200" fill="' + (warna || '#E8F1FB') + '"/><text x="160" y="105" font-family="Arial" font-size="15" fill="#1B2330" text-anchor="middle">' + aman(teks) + '</text></svg>';
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

// ================= DATA CONTOH =================
function buatDataContoh() {
  var acak = acakTetap(20261208);
  var hari = hariIni();
  var blnIni = bulanDari(hari), blnLalu = tambahBulan(blnIni, -1);
  var d = {
    versi: 3,
    // contoh tarif demo, berlaku mulai bulan data dibuat
    tarifHarian: [
      { divisiId: 'OPERASIONAL', posisiKerjaId: 'OP-EXC', mulai: blnIni + '-01', upahHarian: 325000 },
      { divisiId: 'OPERASIONAL', posisiKerjaId: 'OP-DT', mulai: blnIni + '-01', upahHarian: 310000 }
    ],
    jenisDokumen: salinJenisDokumenContoh(),
    dokumenKepatuhan: [],
    lokasiAbsensi: salinLokasiAbsensiContoh(),
    kebijakan: JSON.parse(JSON.stringify(KEBIJAKAN_AWAL)),
    langkahSIO: LANGKAH_SIO.slice(),
    akun: {
      admin: { id: 'ADM01', nama: 'Rina Kusumawati', pendek: 'Rina K. · Admin', jabatan: 'Admin Operasional' },
      manajemen: { id: 'MGR01', nama: 'Hendra Wijaya', pendek: 'Hendra W. · Manajer Proyek', jabatan: 'Manajer Proyek' }
    },
    operator: [], unit: [], jadwal: {}, absen: [], izin: [], laporanKerja: [], kerusakan: [], ajuanSIO: [], gaji: [], audit: []
  };
  dataSekarang = d;

  JENIS_ALAT.forEach(function (j) {
    for (var i = 1; i <= j.unit; i++) d.unit.push({ id: j.kode + '-' + duaDigit(i), jenis: j.kode, model: j.model, meter: 2000 + Math.floor(acak() * 6000), status: 'siap' });
  });
  d.unit.find(function (u) { return u.id === 'EXC-01'; }).meter = 2832;

  var n = 0;
  JENIS_ALAT.forEach(function (j) {
    for (var i = 0; i < j.operator; i++) {
      var nama = DAFTAR_NAMA[n];
      d.operator.push({
        id: 'OP' + String(n + 1).padStart(3, '0'), nama: nama, jenis: j.kode,
        sio: { nomor: 'SIO/' + j.kode + '/' + (2021 + Math.floor(acak() * 4)) + '/' + String(1000 + (n + 1) * 37).slice(-4), sampai: tambahHari(hari, 365 * (1 + Math.floor(acak() * 4)) + Math.floor(acak() * 200)) }
      });
      n++;
    }
  });
  siapkanPosisiKerja(d);
  // kasus SIO buat demo
  var op = function (i) { return d.operator[i]; };
  op(0).sio.sampai = tambahHari(hari, 20);  // Budi Santoso, segera habis
  op(8).sio.sampai = tambahHari(hari, 4);   // Teguh
  op(7).sio.sampai = tambahHari(hari, 11);  // Eko
  op(3).sio.sampai = tambahHari(hari, 26);  // Gilang
  op(13).sio.sampai = tambahHari(hari, -9); // Iwan, sudah habis
  op(41).sio.sampai = tambahHari(blnIni + '-01', -3);

  buatJadwal(blnLalu);
  buatJadwal(blnIni);
  // Budi Santoso selalu kerja hari ini pakai EXC-01 (biar demo operator jalan)
  var jIni = d.jadwal[blnIni];
  d.operator.forEach(function (o) { if (jIni[o.id][hari] === 'EXC-01') jIni[o.id][hari] = 'C'; });
  jIni.OP001[hari] = 'EXC-01';

  // izin
  function izin(i, jenis, mulai, hariN, status, alasan, catatan) {
    var o = op(i);
    d.izin.push({
      id: 'IZ' + String(d.izin.length + 1).padStart(3, '0'), opId: o.id, jenis: jenis, mulai: mulai, sampai: tambahHari(mulai, hariN - 1), hari: hariN,
      alasan: alasan, surat: jenis === 'sakit' ? gambarContoh('Surat dokter: ' + o.nama, '#F0EAFB') : null,
      status: status, catatan: catatan || '', dibuat: Date.now() - 86400000 * Math.max(1, selisihHari(mulai, hari) + 2), diputus: status === 'menunggu' ? null : Date.now() - 86400000 * Math.max(0, selisihHari(mulai, hari))
    });
  }
  var hl = function (tgl) { return blnLalu + '-' + duaDigit(tgl); };
  izin(0, 'pribadi', hl(10), 1, 'disetujui', 'Acara keluarga di Bandung.');
  izin(4, 'pribadi', hl(4), 2, 'disetujui', 'Mengurus administrasi keluarga.');
  izin(5, 'sakit', hl(13), 2, 'disetujui', 'Demam tinggi.');
  izin(9, 'pribadi', hl(18), 1, 'disetujui', 'Khitanan anak.');
  izin(16, 'pribadi', hl(24), 3, 'disetujui', 'Pulang kampung, orang tua sakit.');
  izin(21, 'pribadi', hl(7), 1, 'ditolak', 'Keperluan pribadi.', 'Bentrok dengan target pengerjaan. Coba ajukan minggu depan.');
  izin(6, 'sakit', hari, 1, 'menunggu', 'Diare dan lemas sejak semalam.');
  izin(2, 'pribadi', tambahHari(hari, 2), 2, 'menunggu', 'Pernikahan sepupu di Yogyakarta.');
  izin(19, 'pribadi', tambahHari(hari, 4), 1, 'menunggu', 'Mengantar anak daftar sekolah.');
  izin(22, 'pribadi', tambahHari(hari, 6), 1, 'menunggu', 'Mengurus perpanjangan SIM dan STNK.');

  // absen dari awal bulan lalu sampai hari ini
  rentang(blnLalu + '-01', hari).forEach(function (tgl) {
    d.operator.forEach(function (o, i) {
      var sel = selJadwal(o.id, tgl);
      if (!apakahKerja(sel) || izinPada(o.id, tgl)) return;
      if (tgl === hari && (i === 0 || i % 3 === 0)) return; // sebagian belum absen hari ini
      var r = acak();
      if (r < 0.035 && tgl !== hari) return; // alpa
      if (i === 0 && (tgl === tambahHari(hari, -3) || tgl === tambahHari(hari, -6))) return; // Budi alpa 2x
      var telat = r > 0.93;
      var menit = telat ? 5 + Math.floor(acak() * 40) : -(5 + Math.floor(acak() * 40));
      var t = new Date(2000, 0, 1, 7, menit);
      d.absen.push({ opId: o.id, tanggal: tgl, jam: duaDigit(t.getHours()) + ':' + duaDigit(t.getMinutes()), pos: POS_KUMPUL[i % 3], status: telat ? 'terlambat' : 'hadir' });
    });
  });

  // kerusakan di tiap tahap alur
  var admin = d.akun.admin.nama, mgr = d.akun.manajemen.nama;
  function rusak(unitId, i, hariLalu, temuan, status, tambahan) {
    var dibuat = Date.now() - hariLalu * 86400000;
    var riwayat = [{ waktu: dibuat, oleh: op(i).nama, teks: 'Melaporkan ' + temuan.length + ' temuan saat cek akhir' }];
    var urutan = ['diteruskan', 'perbaikan', 'verifikasi', 'selesai'];
    var teks = { diteruskan: [admin, 'Meneruskan ke Manajemen'], perbaikan: [mgr, 'Memerintahkan perbaikan'], verifikasi: [admin, 'Menandai perbaikan selesai'], selesai: [mgr, 'Menyetujui hasil perbaikan'] };
    for (var k = 0; k <= urutan.indexOf(status); k++) riwayat.push({ waktu: dibuat + (k + 1) * 7200000, oleh: teks[urutan[k]][0], teks: teks[urutan[k]][1] });
    var lapor = Object.assign({
      id: 'KR-' + String(d.kerusakan.length + 101).padStart(4, '0'), unitId: unitId, opId: op(i).id, tanggal: tambahHari(hari, -hariLalu),
      temuan: temuan, foto: gambarContoh('Foto temuan ' + unitId, '#FDE8E6'), status: status, riwayat: riwayat
    }, tambahan || {});
    d.kerusakan.push(lapor);
    cariUnit(unitId).status = status === 'selesai' ? 'siap' : (status === 'perbaikan' || status === 'verifikasi') ? 'diperbaiki' : 'rusak';
  }
  rusak('EXC-07', 5, 1, [{ item: 'Kebocoran oli / solar', kondisi: 'rusak', ket: 'Oli merembes di silinder boom kiri.' }, { item: 'APAR (pemadam)', kondisi: 'hilang', ket: 'APAR tidak ada di kabin.' }], 'dilaporkan');
  rusak('DT-03', 18, 1, [{ item: 'Ban / track', kondisi: 'rusak', ket: 'Ban belakang kanan sobek sekitar 10 cm.' }], 'diteruskan');
  rusak('BLD-02', 26, 4, [{ item: 'Lampu & sein', kondisi: 'rusak', ket: 'Lampu kerja depan mati.' }, { item: 'Kaca & spion', kondisi: 'rusak', ket: 'Spion kiri retak.' }], 'perbaikan', { instruksi: 'Ganti lampu kerja dan spion kiri.', prioritas: 'Sedang' });
  rusak('WL-04', 36, 6, [{ item: 'Klakson & alarm mundur', kondisi: 'rusak', ket: 'Alarm mundur tidak bunyi.' }], 'verifikasi', { instruksi: 'Perbaiki alarm mundur, wajib K3.', prioritas: 'Tinggi', hasil: 'Modul alarm diganti baru, sudah diuji di workshop.', biaya: 850000 });
  rusak('EXC-03', 9, 15, [{ item: 'Bucket / attachment', kondisi: 'rusak', ket: 'Kuku bucket patah 1 buah.' }], 'selesai', { instruksi: 'Ganti kuku bucket.', prioritas: 'Sedang', hasil: 'Kuku bucket diganti.', biaya: 1200000 });
  cariUnit('MG-03').status = 'mati';

  // ajuan SIO baru
  d.ajuanSIO.push({ id: 'AS001', opId: op(7).id, nomor: 'SIO/EXC/2026/7781', sampai: tambahHari(hari, 365 * 5 - 2), foto: gambarContoh('Scan SIO baru: ' + op(7).nama, '#E4F4E9'), status: 'menunggu', dibuat: Date.now() - 2 * 86400000, catatan: '' });
  d.ajuanSIO.push({ id: 'AS002', opId: op(10).id, nomor: 'SIO/EXC/2026/5530', sampai: tambahHari(hari, 365 * 5 - 12), foto: gambarContoh('Scan SIO baru: ' + op(10).nama, '#E4F4E9'), status: 'menunggu', dibuat: Date.now() - 86400000, catatan: '' });

  d.audit = [
    { waktu: Date.now() - 1800000, pelaku: op(5).nama, peran: 'operator', teks: 'Melaporkan 2 temuan pada EXC-07' },
    { waktu: Date.now() - 3600000, pelaku: op(6).nama, peran: 'operator', teks: 'Mengajukan izin sakit 1 hari' },
    { waktu: Date.now() - 86400000, pelaku: op(10).nama, peran: 'operator', teks: 'Mengunggah SIO baru' },
    { waktu: Date.now() - 86400000 - 3600000, pelaku: admin, peran: 'admin', teks: 'Meneruskan laporan DT-03 ke Manajemen' }
  ];
  return d;
}
