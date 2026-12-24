// kontrak partner: aturan kontrak, laporan harian, dan persetujuan partner
// alurnya:
//   Admin buat kontrak -> Manajemen setujui -> kontrak aktif
//   tiap hari Admin kirim laporan (orang + alat di lokasi) -> Partner cek -> setujui / tolak
//   kalau ditolak, Admin perbaiki lalu kirim ulang
// cocokkan lokasi absensi dengan lokasi kontrak

var BATAS_DOKUMEN_KONTRAK = 1024 * 1024;

// ---------- baca data ----------
// data kontrak ditambahkan belakangan, jadi data lama di browser dilengkapi dulu
function dataKontrak() {
  var d = ambilData();
  if (lengkapiDataKontrak(d)) {
    var hasil = simpanKontrakAtomik(function (terbaru) { return { ok: true, data: terbaru }; });
    if (hasil.ok) return hasil.data;
    kabari(hasil.pesan, 'gagal');
  }
  return d;
}
function simpanKontrakAtomik(ubah) {
  try {
    return simpanAtomik(function (d) { lengkapiDataKontrak(d); return ubah(d); });
  } catch (err) { return { ok: false, pesan: err.message }; }
}
function cariKontrak(id) { return dataKontrak().kontrak.find(function (k) { return k.id === id; }) || null; }
function cariPartner(id) { return dataKontrak().partner.find(function (p) { return p.id === id; }) || null; }
function cariLaporan(id) { return dataKontrak().laporanHarian.find(function (l) { return l.id === id; }) || null; }
function laporanPada(kontrakId, tgl) {
  return dataKontrak().laporanHarian.find(function (l) { return l.kontrakId === kontrakId && l.tanggal === tgl; }) || null;
}

function periksaSesi(peran) {
  var s = ambilSesi();
  if (!s || s.peran !== peran) throw galatPengguna('Sesi sudah berubah. Masuk lagi untuk melanjutkan.');
  return s;
}

function cakupanPartner(data, sesi) {
  var perusahaan = sesi && sesi.peran === 'partner' && akunSesi(data, sesi);
  var kontrak = perusahaan ? (data.kontrak || []).filter(function (k) {
    return k.partnerId === perusahaan.id && ['aktif', 'dihentikan'].includes(k.status);
  }) : [];
  var id = new Set(kontrak.map(function (k) { return k.id; }));
  return {
    perusahaan: perusahaan || null, kontrak: kontrak,
    laporan: (data.laporanHarian || []).filter(function (l) { return id.has(l.kontrakId); }),
    penugasan: (data.penugasanKontrak || []).filter(function (p) { return id.has(p.kontrakId); })
  };
}

function unitTerkaitPartner(data, cakupan, unitId, tanggal) {
  var tugas = penugasanKontrakPada(data, tanggal).filter(function (p) { return p.unitId === unitId; });
  if (tugas.length) return tugas.every(function (p) {
    return cakupan.kontrak.some(function (k) { return k.id === p.kontrakId; });
  });
  var laporan = (data.laporanHarian || []).filter(function (l) {
    return l.tanggal === tanggal && l.alat.some(function (u) { return u.unitId === unitId && u.cek !== 'tidak'; });
  });
  return laporan.length > 0 && laporan.every(function (l) { return cakupan.laporan.includes(l); });
}

function absensiPartnerPada(data, sesi, tanggal) {
  return absensiKontrakPada(data, cakupanPartner(data, sesi), tanggal);
}

function absensiKontrakPada(data, cakupan, tanggal) {
  var hasil = [];
  var resolusi = new Set((data.resolusiAbsensi || []).map(function (r) { return r.kunci; }));
  var tugasHari = penugasanKontrakPada(data, tanggal);
  var jadwal = data.jadwal[bulanDari(tanggal)] || {};
  cakupan.kontrak.forEach(function (k) {
    var tugas = tugasHari.filter(function (p) { return p.kontrakId === k.id; });
    var laporan = cakupan.laporan.find(function (l) { return l.kontrakId === k.id && l.tanggal === tanggal; });
    var dilaporkan = laporan ? laporan.orang : [];
    var id = new Set(tugas.map(function (p) { return p.opId; }));
    dilaporkan.forEach(function (o) { id.add(o.opId); });
    id.forEach(function (opId) {
      var penugasan = tugasHari.find(function (p) { return p.opId === opId; });
      if (penugasan && penugasan.kontrakId !== k.id) return;
      var op = data.operator.find(function (o) { return o.id === opId; });
      if (!op) return;
      var orang = dilaporkan.find(function (o) { return o.opId === opId; });
      var lokasi = lokasiKontrak(data, k.lokasi, penugasan ? penugasan.lokasiId : k.lokasiId);
      var absen = data.absen.find(function (a) {
        if (a.opId !== opId || a.tanggal !== tanggal || (orang && a.jam !== orang.jam)) return false;
        if (a.buktiLokasi && a.buktiLokasi.lokasiId) return lokasi && a.buktiLokasi.lokasiId === lokasi.id;
        var lama = lokasiKontrak(data, a.pos);
        return a.pos === k.lokasi || (lama && lokasi && lama.id === lokasi.id);
      });
      var bukti = absen && absen.buktiLokasi;
      var sel = (jadwal[opId] || {})[tanggal];
      var verifikasi = !orang ? 'belum' : laporan.status === 'ditolak' ? (orang.cek === 'tidak' ? 'ditolak' : 'tinjau') : laporan.status;
      var profil = profilPosisiKerja(op, data);
      var keputusan = (data.verifikasiAbsensiPartner || []).filter(function (v) {
        return v.kontrakId === k.id && v.opId === opId && v.tanggal === tanggal && absen && v.jamAbsen === absen.jam &&
          v.partnerId === k.partnerId;
      }).at(-1);
      hasil.push({
        opId: opId, nama: op.nama, posisi: profil.posisi && profil.posisi.nama,
        kontrakId: k.id, proyek: k.proyek, shift: sel === 'C' ? 'Cadangan' : sel === 'L' ? 'Libur' : apakahKerja(sel) ? 'Shift kerja' : 'Tidak dijadwalkan',
        jam: absen ? absen.jam : orang && orang.jam,
        status: absen ? absen.status : orang ? 'tercatat' : 'belum',
        lokasi: bukti && bukti.status === 'dalam_radius' && Number.isFinite(bukti.jarakMeter) ?
          Object.assign({ pos: absen.pos, jarakMeter: bukti.jarakMeter, akurasiMeter: bukti.akurasiMeter }, bukti.simulasi ? { simulasi: true } : {}) : null,
        verifikasi: keputusan ? keputusan.status : absen && !orang ? 'menunggu' : verifikasi,
        keputusan: keputusan || null, diselesaikanInternal: !!keputusan && resolusi.has(kunciKeputusanAbsensi(keputusan)),
        dapatDitinjau: !!absen
      });
    });
  });
  return hasil.sort(function (a, b) { return a.nama.localeCompare(b.nama); });
}

function putuskanAbsensiPartner(kunci, status, catatan) {
  return simpanKontrakAtomik(function (data) {
    var sesi = periksaSesi('partner'), scope = cakupanPartner(data, sesi);
    if (!scope.perusahaan) throw galatPengguna('Sesi Partner tidak aktif.');
    if (!['disetujui', 'ditolak', 'tinjau'].includes(status)) throw galatPengguna('Keputusan tidak tersedia.');
    catatan = typeof catatan === 'string' ? catatan.trim() : '';
    if (catatan.length > 300 || (status === 'ditolak' && catatan.length < 5)) {
      throw galatPengguna('Alasan penolakan minimal 5 karakter. Catatan maksimal 300 karakter.');
    }
    if (typeof kunci.tanggal !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(kunci.tanggal) || kunci.tanggal > hariIni()) {
      throw galatPengguna('Tanggal kehadiran tidak valid.');
    }
    var baris = absensiPartnerPada(data, sesi, kunci.tanggal).find(function (r) {
      return r.kontrakId === kunci.kontrakId && r.opId === kunci.opId && r.dapatDitinjau && r.jam === kunci.jamAbsen;
    });
    if (!baris) throw galatPengguna('Catatan absensi tidak tersedia untuk perusahaan ini.');
    var revisi = baris.keputusan ? baris.keputusan.revisi : 0;
    if (kunci.revisi !== revisi) throw galatPengguna('Keputusan sudah berubah. Buka ulang catatan.');
    var catatanBaru = {
      partnerId: scope.perusahaan.id, kontrakId: baris.kontrakId, opId: baris.opId, tanggal: kunci.tanggal, jamAbsen: baris.jam,
      status: status, catatan: catatan, oleh: sesi.id, waktu: Date.now(), revisi: revisi + 1
    };
    data.verifikasiAbsensiPartner = (data.verifikasiAbsensiPartner || []).concat(catatanBaru);
    catat(scope.perusahaan.nama, 'partner', 'Meninjau absensi ' + baris.opId + ' · ' + kunci.tanggal +
      ' (' + baris.kontrakId + '): ' + status + (catatan ? ' · ' + catatan : ''));
    return { ok: true, keputusan: catatanBaru };
  });
}

// ---------- status dan progres ----------
function akhirMasaKontrak(k) {
  return k.status === 'dihentikan' && k.terminasi ? tambahHari(k.terminasi.tanggal, -1) : k.sampai;
}

function kontrakJalan(k, tgl) {
  return (k.status === 'aktif' || k.status === 'dihentikan') && k.mulai <= tgl && tgl <= akhirMasaKontrak(k);
}

function ringkasanOperasionalKontrak(data, sesi, id, tanggal) {
  var cakupan;
  if (sesi && sesi.peran === 'manajemen' && sesi.id === data.akun.manajemen.id) {
    cakupan = { kontrak: data.kontrak, laporan: data.laporanHarian };
  } else {
    cakupan = cakupanPartner(data, sesi);
  }
  var k = cakupan.kontrak.find(function (x) { return x.id === id && ['aktif', 'dihentikan'].includes(x.status); });
  if (!k) return null;
  var akhir = akhirMasaKontrak(k);
  var hasil = { durasi: Math.max(0, selisihHari(k.mulai, akhir) + 1), berjalan: kontrakJalan(k, tanggal) };
  if (!hasil.berjalan) return hasil;

  var proyek = { kontrak: [k], laporan: cakupan.laporan.filter(function (l) { return l.kontrakId === id; }) };
  var tugas = penugasanKontrakPada(data, tanggal).filter(function (p) { return p.kontrakId === id; });
  var alat = new Set(tugas.map(function (p) { return p.unitId; }));
  proyek.laporan.filter(function (l) { return l.tanggal === tanggal; }).forEach(function (l) {
    l.alat.forEach(function (u) {
      if (u.cek !== 'tidak' && unitTerkaitPartner(data, proyek, u.unitId, tanggal)) alat.add(u.unitId);
    });
  });
  var unit = data.unit.filter(function (u) { return alat.has(u.id); });
  var pemeliharaan = (data.kerusakan || []).filter(function (r) {
    return r.tanggal <= tanggal && kontrakJalan(k, r.tanggal) && unitTerkaitPartner(data, proyek, r.unitId, r.tanggal);
  });
  var absen = absensiKontrakPada(data, proyek, tanggal).filter(function (r) {
    var hadir = r.status !== 'belum';
    return hadir || (['Shift kerja', 'Cadangan'].includes(r.shift) && !(data.izin || []).some(function (i) {
      return i.opId === r.opId && i.status === 'disetujui' && i.mulai <= tanggal && tanggal <= i.sampai;
    }));
  });
  return Object.assign(hasil, {
    operator: new Set(tugas.map(function (p) { return p.opId; })).size,
    cakupanAbsensi: absen.length,
    hadir: absen.filter(function (r) { return r.status !== 'belum'; }).length,
    terverifikasi: absen.filter(function (r) { return r.status !== 'belum' && r.verifikasi === 'disetujui'; }).length,
    selisih: absen.filter(function (r) { return r.status === 'belum' || ['ditolak', 'tinjau'].includes(r.verifikasi); }).length,
    unit: unit.length,
    unitSiap: unit.filter(function (u) { return u.status === 'siap'; }).length,
    pemeliharaan: pemeliharaan.length,
    pemeliharaanSelesai: pemeliharaan.filter(function (r) { return r.status === 'selesai'; }).length
  });
}

function bisaHentikanKontrak(k) {
  return k && k.status === 'aktif' && k.sampai >= hariIni();
}

function statusKontrak(k, data) {
  var hari = hariIni();
  if (k.status !== 'aktif') return k.status; // diajukan atau ditolak
  if (hari < k.mulai) return 'belummulai';
  if (hari > k.sampai) return 'berakhir';
  return selisihHari(hari, k.sampai) <= hariPeringatanKontrak(data || ambilData()) ? 'segera' : 'aktif';
}

function notifMasaKontrak(data, kontrak) {
  var hari = hariIni(), batas = hariPeringatanKontrak(data);
  return kontrak.filter(function (k) {
    var status = statusKontrak(k, data);
    return status === 'segera' || (status === 'berakhir' && selisihHari(k.sampai, hari) <= batas);
  }).map(function (k) {
    var lewat = k.sampai < hari;
    return { warna: lewat ? 'merah' : 'kuning', judul: (k.nomor || k.id) + (lewat ? ' sudah berakhir' : ' segera berakhir'),
      teks: k.proyek + ' · ' + tglLengkap(k.sampai), link: 'kontrak.html' };
  });
}

// bandingkan yang ada di laporan dengan kebutuhan kontrak, per jenis alat
// yang ditandai "tidak ada" oleh partner tidak dihitung
function bandingkanLaporan(orang, alat, kebutuhan) {
  function hitung(daftar, jenis) {
    return daftar.filter(function (x) { return x.jenis === jenis && x.cek !== 'tidak'; }).length;
  }
  var jenis = kebutuhan.map(function (b) { return b.jenis; });
  orang.concat(alat).forEach(function (x) { if (jenis.indexOf(x.jenis) < 0) jenis.push(x.jenis); });
  return jenis.map(function (kode) {
    var minta = kebutuhan.find(function (b) { return b.jenis === kode; }) || { orang: 0, unit: 0 };
    var adaOrang = hitung(orang, kode), adaUnit = hitung(alat, kode);
    return {
      jenis: kode, mintaOrang: minta.orang, adaOrang: adaOrang, mintaUnit: minta.unit, adaUnit: adaUnit,
      cocok: adaOrang === minta.orang && adaUnit === minta.unit
    };
  });
}

// "kurang 1 orang Excavator, lebih 1 unit Dump Truck". kosong kalau pas
function teksSelisih(banding) {
  var bagian = [];
  banding.forEach(function (b) {
    [['orang', b.adaOrang - b.mintaOrang], ['unit', b.adaUnit - b.mintaUnit]].forEach(function (x) {
      if (x[1]) bagian.push((x[1] < 0 ? 'kurang ' : 'lebih ') + Math.abs(x[1]) + ' ' + x[0] + ' ' + namaJenis(b.jenis));
    });
  });
  return bagian.join(', ');
}

// laporan yang perlu diketahui Manajemen: ditolak partner, atau jumlahnya beda dengan kontrak.
// yang sudah disetujui partner cuma muncul di hari itu, supaya notif tidak menumpuk
function laporanTidakSesuai(d) {
  var hari = hariIni(), hasil = [];
  (d.laporanHarian || []).forEach(function (l) {
    if (l.status === 'disetujui' && l.tanggal !== hari) return;
    var k = d.kontrak.find(function (x) { return x.id === l.kontrakId; });
    var selisih = teksSelisih(bandingkanLaporan(l.orang, l.alat, l.kebutuhan));
    if (!k || !kontrakJalan(k, l.tanggal) || l.tanggal > hari || (l.status !== 'ditolak' && !selisih)) return;
    var isi = selisih ? selisih[0].toUpperCase() + selisih.slice(1) + '.' : '';
    if (l.status === 'ditolak') isi = 'Ditolak partner: ' + l.catatan + (isi ? ' ' + isi : '');
    hasil.push({ id: l.id, tanggal: l.tanggal, status: l.status, revisi: l.revisi, perusahaan: namaPerusahaan(k.partnerId, d), isi: isi });
  });
  return hasil.sort(function (a, b) { return a.tanggal < b.tanggal ? 1 : a.tanggal > b.tanggal ? -1 : a.id < b.id ? -1 : 1; });
}

function absensiPerluTinjauPartner(data, sesi, tanggalAcuan) {
  var scope = cakupanPartner(data, sesi);
  if (!scope.perusahaan) return [];
  var tanggal = new Set(keputusanAbsensiBelumSelesai(data).filter(function (v) {
    return v.partnerId === scope.perusahaan.id && v.status === 'tinjau' && v.tanggal <= tanggalAcuan;
  }).map(function (v) { return v.tanggal; }));
  var hasil = [];
  Array.from(tanggal).sort().forEach(function (tgl) {
    var jumlah = new Map();
    absensiKontrakPada(data, scope, tgl).forEach(function (r) {
      if (!r.keputusan || r.keputusan.status !== 'tinjau' || r.diselesaikanInternal) return;
      jumlah.set(r.kontrakId, (jumlah.get(r.kontrakId) || 0) + 1);
    });
    scope.kontrak.forEach(function (k) {
      if (jumlah.has(k.id) && kontrakJalan(k, tgl)) {
        hasil.push({ kontrakId: k.id, proyek: k.proyek, tanggal: tgl, jumlah: jumlah.get(k.id) });
      }
    });
  });
  return hasil;
}

// progres waktu dan pemenuhan. satuannya orang-hari dan unit-hari,
// cuma dari laporan yang disetujui, dan kelebihan orang tidak menambah progres
function progresKontrak(k) {
  var hari = hariIni(), total = selisihHari(k.mulai, k.sampai) + 1;
  var acuan = k.terminasi && k.terminasi.tanggal <= hari ? akhirMasaKontrak(k) : hari;
  var berjalan = Math.min(total, Math.max(0, selisihHari(k.mulai, acuan) + 1));
  var laporan = dataKontrak().laporanHarian.filter(function (l) { return l.kontrakId === k.id; });
  var setuju = laporan.filter(function (l) { return l.status === 'disetujui'; });
  var hasil = {
    totalHari: total, hariBerjalan: berjalan, sisaHari: k.status === 'dihentikan' ? 0 : Math.max(0, total - berjalan),
    persenWaktu: Math.round(berjalan / total * 100),
    disetujui: setuju.length,
    menunggu: laporan.filter(function (l) { return l.status === 'menunggu'; }).length,
    ditolak: laporan.filter(function (l) { return l.status === 'ditolak'; }).length,
    orang: 0, targetOrang: 0, unit: 0, targetUnit: 0, jenis: []
  };
  k.kebutuhan.forEach(function (b) {
    var j = { jenis: b.jenis, mintaOrang: b.orang, mintaUnit: b.unit, orang: 0, unit: 0, targetOrang: b.orang * total, targetUnit: b.unit * total };
    setuju.forEach(function (l) {
      var ada = bandingkanLaporan(l.orang, l.alat, l.kebutuhan).find(function (x) { return x.jenis === b.jenis; });
      if (!ada) return;
      j.orang += Math.min(ada.adaOrang, ada.mintaOrang);
      j.unit += Math.min(ada.adaUnit, ada.mintaUnit);
    });
    hasil.orang += j.orang; hasil.targetOrang += j.targetOrang;
    hasil.unit += j.unit; hasil.targetUnit += j.targetUnit;
    hasil.jenis.push(j);
  });
  hasil.persenOrang = hasil.targetOrang ? Math.min(100, Math.round(hasil.orang / hasil.targetOrang * 100)) : 0;
  hasil.persenUnit = hasil.targetUnit ? Math.min(100, Math.round(hasil.unit / hasil.targetUnit * 100)) : 0;
  return hasil;
}

// ---------- menyusun laporan harian (admin) ----------
function lokasiKontrak(data, nama, id) {
  var lokasi = Array.isArray(data.lokasiAbsensi) ? data.lokasiAbsensi : LOKASI_ABSENSI_CONTOH;
  if (id) return lokasi.find(function (p) { return p.id === id; });
  var asal = LOKASI_ABSENSI_CONTOH.find(function (p) { return p.nama + ', ' + p.proyek === nama; });
  if (asal) return lokasi.find(function (p) { return p.id === asal.id; });
  return lokasi.find(function (p) { return p.nama + ', ' + p.proyek === nama; });
}

// semua orang yang absen di lokasi kontrak hari itu, plus unit di jadwalnya.
// yang dicentang otomatis cuma sebanyak permintaan kontrak
function rancangLaporan(k, tgl, d) {
  d = d || dataKontrak();
  var jadwal = (d.jadwal[bulanDari(tgl)] || {}), sisa = {};
  var lokasi = lokasiKontrak(d, k.lokasi, k.lokasiId);
  var penugasan = penugasanKontrakPada(d, tgl);
  var roster = penugasan.filter(function (p) { return p.kontrakId === k.id; });
  k.kebutuhan.forEach(function (b) { sisa[b.jenis] = { orang: b.orang, unit: b.unit }; });
  var orang = d.absen.filter(function (a) {
    if (a.tanggal !== tgl) return false;
    var tugas = penugasan.find(function (p) { return p.opId === a.opId; });
    if (tugas ? tugas.kontrakId !== k.id : roster.length) return false;
    var buktiId = a.buktiLokasi && a.buktiLokasi.lokasiId;
    var id = tugas ? tugas.lokasiId : k.lokasiId || (lokasi && lokasi.id);
    if (buktiId && id) return buktiId === id;
    var posLama = !buktiId && lokasiKontrak(d, a.pos);
    return (!tugas && a.pos === k.lokasi) || (posLama && posLama.id === id);
  }).map(function (a) {
    var op = d.operator.find(function (o) { return o.id === a.opId; });
    if (!op) return null;
    var sel = (jadwal[op.id] || {})[tgl];
    var unit = d.unit.find(function (u) { return u.id === sel; });
    if (unit) {
      var tugasUnit = penugasan.find(function (p) { return p.unitId === unit.id; });
      if (tugasUnit ? tugasUnit.kontrakId !== k.id || tugasUnit.opId !== a.opId : roster.length) unit = null;
    }
    // unit yang sedang rusak / diperbaiki tidak mungkin dipakai hari ini
    if (unit && tgl === hariIni() && unit.status !== 'siap') unit = null;
    return { opId: op.id, jenis: op.jenis, jam: a.jam, unitId: unit ? unit.id : '' };
  }).filter(Boolean).sort(function (a, b) {
    if (!!a.unitId !== !!b.unitId) return a.unitId ? -1 : 1; // yang pegang unit didahulukan
    return a.jam < b.jam ? -1 : a.jam > b.jam ? 1 : a.opId < b.opId ? -1 : 1;
  });
  var alat = [];
  orang.forEach(function (o) {
    var s = sisa[o.jenis];
    o.pilih = !!s && s.orang > 0;
    if (o.pilih) s.orang--;
    if (!o.unitId) return;
    var pilihUnit = o.pilih && s.unit > 0;
    if (pilihUnit) s.unit--;
    alat.push({ unitId: o.unitId, jenis: o.jenis, pilih: pilihUnit });
  });
  return { orang: orang, alat: alat };
}

function penugasanBertabrakan(data, calon, kecualiKontrak) {
  return (data.penugasanKontrak || []).find(function (p) {
    if (p.kontrakId === kecualiKontrak || (p.opId !== calon.opId && p.unitId !== calon.unitId)) return false;
    var k = data.kontrak.find(function (x) { return x.id === p.kontrakId; });
    if (!k || !['aktif', 'dihentikan'].includes(k.status)) return false;
    var awal = p.mulai > k.mulai ? p.mulai : k.mulai;
    var akhir = akhirMasaKontrak(k);
    if (p.sampai < akhir) akhir = p.sampai;
    return awal <= akhir && calon.mulai <= akhir && calon.sampai >= awal;
  });
}

function tambahPenugasanKontrak(id, isian) {
  return simpanKontrakAtomik(function (d) {
    var sesi = periksaSesi('manajemen'), akun = d.akun.manajemen;
    if (sesi.id !== akun.id) throw galatPengguna('Sesi Manajemen tidak aktif.');
    var k = d.kontrak.find(function (x) { return x.id === id; });
    if (!bisaHentikanKontrak(k)) throw galatPengguna('Penugasan baru memerlukan kontrak aktif yang belum berakhir.');
    var mulai = isian.mulai, sampai = isian.sampai;
    function valid(tgl) { return typeof tgl === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(tgl) && keISO(dariISO(tgl)) === tgl; }
    if (!valid(mulai) || !valid(sampai) || mulai < hariIni() || mulai < k.mulai || sampai > k.sampai || mulai > sampai) {
      throw galatPengguna('Pilih periode penugasan mulai hari ini atau sesudahnya dalam masa kontrak.');
    }
    var lokasi = lokasiKontrak(d, k.lokasi, k.lokasiId);
    if (!lokasi || !lokasi.aktif) throw galatPengguna('Lokasi absensi kontrak tidak aktif atau tidak tersedia.');
    var op = d.operator.find(function (o) { return o.id === isian.opId; });
    var unit = d.unit.find(function (u) { return u.id === isian.unitId; });
    if (!op || !unit || op.jenis !== unit.jenis || !k.kebutuhan.some(function (b) { return b.jenis === unit.jenis; })) {
      throw galatPengguna('Pilih operator dan unit dengan jenis alat sesuai kebutuhan kontrak.');
    }
    var bentrok = penugasanBertabrakan(d, isian);
    if (bentrok) throw galatPengguna('Operator atau unit sudah ditugaskan pada periode yang bertumpang tindih di ' + bentrok.kontrakId + '.');
    var tugas = { kontrakId: id, opId: op.id, unitId: unit.id, lokasiId: lokasi.id, mulai: mulai, sampai: sampai, dibuat: Date.now(), oleh: akun.id };
    d.penugasanKontrak = (d.penugasanKontrak || []).concat(tugas);
    catat(akun.nama, 'manajemen', 'Menugaskan ' + op.id + ' dan ' + unit.id + ' ke ' + id + ' (' + mulai + ' s.d. ' + sampai + ')');
    return { ok: true, tugas: tugas };
  });
}

// pilihan = { orang: [opId], alat: [unitId] }. penjelasan wajib kalau kirim ulang
function kirimLaporan(kontrakId, tgl, pilihan, penjelasan) {
  return simpanKontrakAtomik(function (d) {
    periksaSesi('admin');
    var k = d.kontrak.find(function (x) { return x.id === kontrakId; });
    if (!k || !kontrakJalan(k, tgl)) return { ok: false, pesan: 'Kontrak ini tidak berjalan di tanggal itu.' };
    if (tgl > hariIni()) return { ok: false, pesan: 'Laporan hari yang belum lewat tidak bisa dikirim.' };
    var lama = d.laporanHarian.find(function (l) { return l.kontrakId === k.id && l.tanggal === tgl; });
    if (lama && lama.status !== 'ditolak') return { ok: false, pesan: 'Laporan tanggal ini sudah dikirim ke partner.' };
    penjelasan = (penjelasan || '').trim();
    if (lama && penjelasan.length < 5) return { ok: false, pesan: 'Tulis penjelasan perbaikannya, minimal 5 huruf.' };

    var ada = rancangLaporan(k, tgl, d);
    var orang = ada.orang.filter(function (o) { return pilihan.orang.indexOf(o.opId) >= 0; });
    var alat = ada.alat.filter(function (a) { return pilihan.alat.indexOf(a.unitId) >= 0; });
    if (orang.length !== pilihan.orang.length || alat.length !== pilihan.alat.length) {
      return { ok: false, pesan: 'Data absensi atau unit berubah. Buka ulang laporan ini.' };
    }
    if (!orang.length) return { ok: false, pesan: 'Pilih minimal satu orang yang ada di lokasi.' };

    var admin = d.akun.admin.nama, sekarang = Date.now();
    var lap = lama || { id: 'LH-' + k.id.slice(-3) + '-' + tgl, kontrakId: k.id, tanggal: tgl, revisi: 0, riwayat: [] };
    lap.kebutuhan = JSON.parse(JSON.stringify(k.kebutuhan)); // dikunci, supaya perubahan kontrak tidak mengubah laporan lama
    lap.orang = orang.map(function (o) { return { opId: o.opId, jenis: o.jenis, jam: o.jam, unitId: o.unitId, cek: '' }; });
    lap.alat = alat.map(function (a) { return { unitId: a.unitId, jenis: a.jenis, cek: '' }; });
    lap.status = 'menunggu';
    lap.catatan = '';
    lap.penjelasan = penjelasan;
    lap.dikirim = sekarang;
    if (lama) lap.revisi++; else d.laporanHarian.push(lap);
    var teks = (lama ? 'Mengirim ulang' : 'Mengirim') + ' laporan ' + tglLengkap(tgl) + ': ' + orang.length + ' orang, ' + alat.length + ' unit';
    lap.riwayat.push({ waktu: sekarang, oleh: admin, teks: teks + (penjelasan ? '. ' + penjelasan : '') });
    catat(admin, 'admin', teks + ' ke ' + namaPerusahaan(k.partnerId, d));
    return { ok: true, laporan: lap };
  });
}

// ---------- keputusan partner ----------
// cek = { orang: {opId: 'ada'|'tidak'}, alat: {unitId: ...} }, revisi = versi yang dilihat partner
function putuskanLaporan(id, setuju, cek, catatan, revisi) {
  return simpanKontrakAtomik(function (d) {
    var s = periksaSesi('partner');
    var cakupan = cakupanPartner(d, s);
    if (!cakupan.perusahaan) return { ok: false, pesan: 'Sesi Partner tidak aktif.' };
    var lap = cakupan.laporan.find(function (l) { return l.id === id; });
    if (!lap) return { ok: false, pesan: 'Laporan ini bukan milik kontrakmu.' };
    var k = cakupan.kontrak.find(function (x) { return x.id === lap.kontrakId; });
    if (lap.status !== 'menunggu' || lap.revisi !== revisi || lap.tanggal > hariIni() || !kontrakJalan(k, lap.tanggal)) {
      return { ok: false, pesan: 'Laporan ini sudah berubah. Muat ulang halaman.' };
    }
    lap.orang.forEach(function (o) { o.cek = cek.orang[o.opId] || ''; });
    lap.alat.forEach(function (a) { a.cek = cek.alat[a.unitId] || ''; });
    var semua = lap.orang.concat(lap.alat);
    catatan = (catatan || '').trim();
    if (setuju && semua.some(function (x) { return x.cek !== 'ada'; })) return { ok: false, pesan: 'Semua orang dan alat harus ditandai "Ada" sebelum disetujui.' };
    if (!setuju && catatan.length < 5) return { ok: false, pesan: 'Tulis alasan penolakan, minimal 5 huruf.' };

    var partner = cakupan.perusahaan;
    lap.status = setuju ? 'disetujui' : 'ditolak';
    lap.catatan = setuju ? '' : catatan;
    lap.diputus = Date.now();
    var teks = (setuju ? 'Menyetujui' : 'Menolak') + ' laporan ' + tglLengkap(lap.tanggal);
    var selisih = setuju ? teksSelisih(bandingkanLaporan(lap.orang, lap.alat, lap.kebutuhan)) : '';
    lap.riwayat.push({ waktu: lap.diputus, oleh: partner.nama, teks: teks + (selisih ? ', ' + selisih : '') + (setuju ? '' : '. ' + catatan) });
    catat(partner.nama, 'partner', teks + ' (' + k.id + ')' + (setuju ? '' : ': ' + catatan));
    return { ok: true, laporan: lap };
  });
}

// ---------- isi kontrak ----------
function namaPerusahaan(partnerId, d) {
  var p = (d || dataKontrak()).partner.find(function (x) { return x.id === partnerId; });
  return p ? p.perusahaan : partnerId;
}

// unit yang sudah dijanjikan ke kontrak lain, di hari paling ramai selama masa itu
function unitTerjanji(d, jenis, mulai, sampai, kecuali) {
  var lain = d.kontrak.filter(function (k) {
    var akhir = akhirMasaKontrak(k);
    return k.id !== kecuali && !['ditolak', 'draf'].includes(k.status) && akhir >= k.mulai && k.mulai <= sampai && akhir >= mulai;
  });
  var titik = [mulai].concat(lain.map(function (k) { return k.mulai; }).filter(function (t) { return t > mulai; }));
  return Math.max.apply(null, titik.map(function (tgl) {
    return lain.reduce(function (n, k) {
      if (tgl < k.mulai || tgl > akhirMasaKontrak(k)) return n;
      var b = k.kebutuhan.find(function (x) { return x.jenis === jenis; });
      return n + (b ? b.unit : 0);
    }, 0);
  }));
}

// balikin { namaField: pesan }. kosong kalau semua benar
function periksaIsianKontrak(isi, d, lama) {
  var salah = {}, hari = hariIni();
  if (!d.partner.some(function (p) { return p.id === isi.partnerId; })) salah.partnerId = 'Pilih perusahaan partner.';
  if ((isi.proyek || '').trim().length < 5) salah.proyek = 'Tulis nama pekerjaan, minimal 5 huruf.';
  var lokasi = lokasiKontrak(d, isi.lokasi, isi.lokasiId);
  var lokasiLama = lama && lokasiKontrak(d, lama.lokasi, lama.lokasiId);
  if (!lokasi || (!lokasi.aktif && (!lokasiLama || lokasiLama.id !== lokasi.id))) salah.lokasi = 'Pilih lokasi kerja.';
  function valid(tgl) { return typeof tgl === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(tgl) && keISO(dariISO(tgl)) === tgl; }
  if (!valid(isi.mulai)) salah.mulai = 'Isi tanggal mulai yang valid.';
  if (!valid(isi.sampai)) salah.sampai = 'Isi tanggal berakhir yang valid.';
  else if (isi.mulai && isi.sampai < isi.mulai) salah.sampai = 'Harus setelah tanggal mulai.';
  else if (isi.sampai < hari) salah.sampai = 'Tanggal berakhir sudah lewat.';

  // satu lokasi cuma boleh satu kontrak dalam waktu yang sama, supaya absen tidak dihitung dua kali
  if (!salah.lokasi && !salah.mulai && !salah.sampai) {
    var tabrakan = d.kontrak.find(function (k) {
      var akhir = akhirMasaKontrak(k);
      if ((lama && k.id === lama.id) || ['ditolak', 'draf'].includes(k.status) || akhir < k.mulai || k.mulai > isi.sampai || akhir < isi.mulai) return false;
      var tempat = lokasiKontrak(d, k.lokasi, k.lokasiId);
      return tempat ? tempat.id === lokasi.id : k.lokasi === isi.lokasi;
    });
    if (tabrakan) salah.lokasi = 'Lokasi ini dipakai ' + tabrakan.id + ' sampai ' + tglLengkap(akhirMasaKontrak(tabrakan)) + '.';
  }

  var pesan = '';
  isi.kebutuhan.forEach(function (b) {
    var j = JENIS_ALAT.find(function (x) { return x.kode === b.jenis; });
    if (pesan) return;
    if (!Number.isInteger(b.orang) || !Number.isInteger(b.unit) || b.orang < 0 || b.unit < 0) pesan = j.nama + ': isi dengan angka bulat.';
    else if (b.unit > b.orang) pesan = j.nama + ': unit tidak boleh lebih banyak dari operatornya.';
    else if (b.orang > j.operator) pesan = j.nama + ': operator kita cuma ' + j.operator + ' orang.';
    else if (b.unit && isi.mulai && isi.sampai) {
      var sisa = j.unit - unitTerjanji(d, b.jenis, isi.mulai, isi.sampai, lama && lama.id);
      if (b.unit > sisa) pesan = j.nama + ': sisa ' + Math.max(0, sisa) + ' unit, sisanya dipakai kontrak lain di masa itu.';
    }
  });
  if (!pesan && !isi.kebutuhan.some(function (b) { return b.orang > 0; })) pesan = 'Isi minimal satu jenis alat.';
  if (pesan) salah.kebutuhan = pesan;
  return salah;
}

function rapikanKebutuhan(daftar) {
  return daftar.filter(function (b) { return b.orang > 0; }).map(function (b) { return { jenis: b.jenis, orang: b.orang, unit: b.unit }; });
}

function nomorKontrakBaru(d) {
  var tahun = hariIni().slice(0, 4), terbesar = 0;
  d.kontrak.forEach(function (k) { terbesar = Math.max(terbesar, Number(k.id.slice(-3)) || 0); });
  return 'KTR-' + tahun + '-' + String(terbesar + 1).padStart(3, '0');
}

function metadataKontrak(k, manajerId) {
  return {
    nomor: k.nomor || k.id,
    lingkupLayanan: k.lingkupLayanan || null,
    dokumenKontrak: k.dokumenKontrak || null,
    manajerId: k.manajerId || manajerId || null
  };
}

// kontrak baru, atau perubahan kontrak lama kalau idLama diisi.
// perubahan kontrak yang sudah aktif disimpan sebagai usulan; yang berlaku tetap yang lama sampai disetujui
function ajukanKontrak(isi, idLama) {
  return simpanKontrakAtomik(function (d) {
    var sesi = ambilSesi();
    if (!sesi || !['admin', 'manajemen'].includes(sesi.peran) || d.akun[sesi.peran].id !== sesi.id) {
      throw galatPengguna('Sesi Admin atau Manajemen diperlukan.');
    }
    var lama = idLama ? d.kontrak.find(function (k) { return k.id === idLama; }) : null;
    if (idLama && !lama) return { ok: false, pesan: 'Kontrak tidak ditemukan.' };
    if (lama && !['aktif', 'ditolak', 'draf'].includes(lama.status)) return { ok: false, pesan: 'Status ini tidak mengizinkan pengajuan ulang.' };
    if (lama && (lama.status === 'diajukan' || lama.usulan)) return { ok: false, pesan: 'Kontrak ini masih menunggu keputusan Manajemen.' };
    if (lama && lama.status === 'aktif') {
      isi.partnerId = lama.partnerId; isi.lokasi = lama.lokasi; isi.lokasiId = lama.lokasiId; isi.mulai = lama.mulai;
    }
    var salah = periksaIsianKontrak(isi, d, lama);
    if (Object.keys(salah).length) return { ok: false, pesan: salah[Object.keys(salah)[0]], salah: salah };

    var pelaku = d.akun[sesi.peran].nama, sekarang = Date.now(), kebutuhan = rapikanKebutuhan(isi.kebutuhan), k = lama;
    if (isi.lingkupLayanan != null && typeof isi.lingkupLayanan !== 'string') return { ok: false, pesan: 'Lingkup layanan harus berupa teks.' };
    if (isi.manajerId && isi.manajerId !== d.akun.manajemen.id) return { ok: false, pesan: 'Pilih manajer internal yang tersedia.' };
    var dokumen = isi.dokumenKontrak;
    if (dokumen != null) {
      var format = typeof dokumen.src === 'string' && /^data:(?:application\/pdf|image\/(?:jpeg|png));base64,([A-Za-z0-9+/]+={0,2})$/.exec(dokumen.src);
      if (typeof dokumen.nama !== 'string' || !dokumen.nama.trim() || !format || format[1].length % 4) {
        return { ok: false, pesan: 'Dokumen kontrak harus berupa PDF, JPG, atau PNG.' };
      }
      var isiBase64 = format[1];
      var ukuran = isiBase64.length / 4 * 3 - (isiBase64.endsWith('==') ? 2 : isiBase64.endsWith('=') ? 1 : 0);
      if (ukuran > BATAS_DOKUMEN_KONTRAK) return { ok: false, pesan: 'Dokumen kontrak maksimal 1 MB.' };
    }
    var metadata = metadataKontrak(lama || {}, d.akun.manajemen.id);
    if (Object.hasOwn(isi, 'lingkupLayanan')) metadata.lingkupLayanan = isi.lingkupLayanan && isi.lingkupLayanan.trim() || null;
    if (Object.hasOwn(isi, 'dokumenKontrak')) metadata.dokumenKontrak = dokumen ? { nama: dokumen.nama.trim(), src: dokumen.src } : null;
    if (isi.manajerId) metadata.manajerId = isi.manajerId;
    if (lama && lama.status === 'aktif') {
      var metadataLama = metadataKontrak(lama);
      var perubahan = Object.keys(metadata).filter(function (bidang) {
        return JSON.stringify(metadata[bidang]) !== JSON.stringify(metadataLama[bidang]);
      });
      if (lama.sampai === isi.sampai && lama.proyek === isi.proyek.trim() && JSON.stringify(lama.kebutuhan) === JSON.stringify(kebutuhan) &&
          !perubahan.length) {
        return { ok: false, pesan: 'Belum ada yang diubah.' };
      }
      lama.usulan = { proyek: isi.proyek.trim(), sampai: isi.sampai, kebutuhan: kebutuhan, diajukan: sekarang };
      perubahan.forEach(function (bidang) { lama.usulan[bidang] = metadata[bidang]; });
      lama.catatan = '';
    } else {
      if (!lama) { k = { id: nomorKontrakBaru(d), riwayat: [], usulan: null }; d.kontrak.push(k); }
      var lokasi = lokasiKontrak(d, isi.lokasi, isi.lokasiId);
      Object.assign(k, { partnerId: isi.partnerId, proyek: isi.proyek.trim(), lokasi: lokasi.nama + ', ' + lokasi.proyek,
        lokasiId: lokasi.id, mulai: isi.mulai, sampai: isi.sampai, kebutuhan: kebutuhan, status: 'diajukan', catatan: '', diajukan: sekarang });
      Object.assign(k, metadata, { nomor: metadata.nomor || k.id });
    }
    var teks = k.usulan ? 'Mengajukan perubahan kontrak' : 'Mengajukan kontrak';
    k.riwayat.push({ waktu: sekarang, oleh: pelaku, teks: teks });
    catat(pelaku, sesi.peran, teks + ' ' + k.id + ' (' + namaPerusahaan(k.partnerId, d) + ')');
    return { ok: true, kontrak: k };
  });
}

function simpanProfilPartner(id, isian, lama) {
  return simpanKontrakAtomik(function (d) {
    var sesi = periksaSesi('manajemen'), akun = d.akun.manajemen;
    if (sesi.id !== akun.id) throw galatPengguna('Sesi Manajemen tidak aktif.');
    var p = id && d.partner.find(function (x) { return x.id === id; });
    if (id && !p) throw galatPengguna('Perusahaan partner tidak ditemukan.');
    var bidang = ['perusahaan', 'industri', 'alamat', 'kontak', 'emailKontak', 'teleponKontak', 'statusKemitraan'];
    if (p && bidang.some(function (k) { return p[k] !== lama[k]; })) throw galatPengguna('Profil telah berubah. Buka kembali data partner.');
    if (bidang.some(function (k) { return typeof isian[k] !== 'string' || !isian[k].trim() || isian[k].length > 160; }) ||
        !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(isian.emailKontak) ||
        !/^\+?[\d ()-]{6,25}$/.test(isian.teleponKontak) ||
        !['prospek', 'aktif', 'nonaktif'].includes(isian.statusKemitraan)) {
      throw galatPengguna('Lengkapi profil, email, nomor telepon, dan status yang valid.');
    }
    if (!p) {
      var terbesar = d.partner.reduce(function (n, x) { return Math.max(n, Number(x.id.replace(/^PTN/, '')) || 0); }, 0);
      p = { id: 'PTN' + String(terbesar + 1).padStart(2, '0'), akunAktif: false, dibuat: hariIni(), simulasi: false };
      d.partner.push(p);
    }
    bidang.forEach(function (k) { p[k] = isian[k].trim(); });
    catat(akun.nama, 'manajemen', (id ? 'Mengubah' : 'Menambahkan') + ' profil partner ' + p.id + ' · ' + p.perusahaan);
    return { ok: true, partner: p };
  });
}

// keputusan Manajemen. versi = waktu pengajuan yang dilihat, supaya tidak menyetujui isi yang sudah diganti
function bisaAjukanPerpanjangan(k) {
  return k && k.status === 'aktif' && k.sampai >= hariIni() && !k.usulan;
}

function ajukanPerpanjanganPartner(id, sampai, alasan) {
  return simpanKontrakAtomik(function (d) {
    var scope = cakupanPartner(d, periksaSesi('partner'));
    var k = scope.kontrak.find(function (x) { return x.id === id; });
    if (!bisaAjukanPerpanjangan(k)) return { ok: false, pesan: 'Kontrak ini tidak dapat diperpanjang atau masih menunggu keputusan Manajemen.' };
    if (typeof sampai !== 'string' || sampai <= k.sampai) return { ok: false, pesan: 'Pilih tanggal setelah akhir kontrak saat ini.' };
    alasan = typeof alasan === 'string' ? alasan.trim() : '';
    if (alasan.length < 5 || alasan.length > 500) return { ok: false, pesan: 'Tulis alasan perpanjangan, 5–500 karakter.' };
    var salah = periksaIsianKontrak(Object.assign({}, k, { sampai: sampai }), d, k);
    if (Object.keys(salah).length) return { ok: false, pesan: salah[Object.keys(salah)[0]] };
    var terakhir = (k.riwayatPerpanjangan || []).at(-1);
    var waktu = Math.max(Date.now(), terakhir ? terakhir.diajukan + 1 : 0);
    var partner = scope.perusahaan;
    k.usulan = {
      proyek: k.proyek, sampai: sampai, kebutuhan: k.kebutuhan, diajukan: waktu,
      perpanjanganPartner: { partnerId: partner.id, nama: partner.nama, alasan: alasan }
    };
    var teks = 'Mengajukan perpanjangan kontrak sampai ' + tglLengkap(sampai);
    k.riwayat.push({ waktu: waktu, oleh: partner.nama, teks: teks });
    catat(partner.nama, 'partner', teks + ' · ' + k.id);
    return { ok: true };
  });
}

function putuskanKontrak(id, setuju, catatan, versi) {
  return simpanKontrakAtomik(function (d) {
    var sesi = periksaSesi('manajemen');
    if (sesi.id !== d.akun.manajemen.id) throw galatPengguna('Sesi Manajemen tidak aktif.');
    var k = d.kontrak.find(function (x) { return x.id === id; });
    var usul = k && k.status === 'aktif' && k.usulan, ajuan = usul ? usul.diajukan : k && k.status === 'diajukan' ? k.diajukan : null;
    if (!ajuan || ajuan !== versi) return { ok: false, pesan: 'Pengajuan ini sudah berubah atau sudah diputuskan. Muat ulang halaman.' };
    catatan = (catatan || '').trim();
    if (!setuju && catatan.length < 5) return { ok: false, pesan: 'Tulis alasan penolakan, minimal 5 huruf.' };
    var periode = { mulai: k.mulai, sampai: k.sampai };
    if (setuju) {
      // kontrak lain bisa saja disetujui duluan, jadi dicek lagi
      var isi = Object.assign({}, k, usul || {});
      var salah = periksaIsianKontrak(isi, d, k);
      if (Object.keys(salah).length) return { ok: false, pesan: 'Belum bisa disetujui. ' + salah[Object.keys(salah)[0]] };
      if (usul) {
        if (usul.sampai > k.sampai) {
          // Periksa bagian penugasan lama yang kembali berlaku dalam masa perpanjangan.
          var mulaiPerpanjangan = tambahHari(k.sampai, 1);
          for (var tugas of d.penugasanKontrak || []) {
            if (tugas.kontrakId !== k.id) continue;
            var mulai = tugas.mulai > mulaiPerpanjangan ? tugas.mulai : mulaiPerpanjangan;
            var sampai = tugas.sampai < usul.sampai ? tugas.sampai : usul.sampai;
            if (mulai > sampai) continue;
            var bentrok = penugasanBertabrakan(d, { opId: tugas.opId, unitId: tugas.unitId, mulai: mulai, sampai: sampai }, k.id);
            if (bentrok) return { ok: false, pesan: 'Perpanjangan mengaktifkan kembali penugasan ' + tugas.opId +
              ' / ' + tugas.unitId + ' yang bertumpang tindih dengan ' + bentrok.kontrakId + '.' };
          }
        }
        if (usul.sampai !== k.sampai && !k.masaAsli) k.masaAsli = periode;
        k.proyek = usul.proyek; k.sampai = usul.sampai; k.kebutuhan = usul.kebutuhan;
        Object.assign(k, metadataKontrak(isi));
      }
      k.status = 'aktif';
    } else if (!usul) k.status = 'ditolak';
    k.usulan = null;
    k.catatan = setuju ? '' : catatan;
    var nama = d.akun.manajemen.nama;
    var waktu = Date.now();
    var perpanjangan = usul && usul.sampai > periode.sampai;
    if (perpanjangan) {
      if (!k.riwayatPerpanjangan) k.riwayatPerpanjangan = [];
      k.riwayatPerpanjangan.push({
        periodeSebelumnya: periode, sampaiDiusulkan: usul.sampai, diajukan: usul.diajukan,
        permintaanPartner: usul.perpanjanganPartner || null,
        status: setuju ? 'disetujui' : 'ditolak', diputus: waktu, oleh: nama, catatan: catatan
      });
    }
    var jenis = perpanjangan ? 'perpanjangan kontrak dari ' + tglLengkap(periode.sampai) + ' sampai ' + tglLengkap(usul.sampai) :
      usul ? 'perubahan kontrak' : 'kontrak';
    var teks = (setuju ? 'Menyetujui ' : 'Menolak ') + jenis;
    k.riwayat.push({ waktu: waktu, oleh: nama, teks: teks + (setuju ? '' : '. ' + catatan) });
    catat(nama, 'manajemen', teks + ' ' + k.id + (setuju ? '' : ': ' + catatan));
    return { ok: true, kontrak: k };
  });
}

function hentikanKontrak(id, alasan, snapshot) {
  return simpanKontrakAtomik(function (d) {
    var sesi = periksaSesi('manajemen'), akun = d.akun.manajemen;
    if (sesi.id !== akun.id) throw galatPengguna('Sesi Manajemen tidak aktif.');
    var k = d.kontrak.find(function (x) { return x.id === id; });
    if (!bisaHentikanKontrak(k) || JSON.stringify(k) !== snapshot) throw galatPengguna('Kontrak telah berubah atau tidak dapat dihentikan.');
    alasan = typeof alasan === 'string' ? alasan.trim() : '';
    if (alasan.length < 5) throw galatPengguna('Isi alasan penghentian minimal 5 karakter.');
    var waktu = Date.now();
    k.terminasi = { tanggal: hariIni(), waktu: waktu, oleh: akun.id, alasan: alasan };
    if (k.usulan) k.terminasi.usulanDibatalkan = k.usulan;
    k.usulan = null;
    k.status = 'dihentikan';
    k.riwayat.push({ waktu: waktu, oleh: akun.nama, teks: 'Menghentikan kontrak: ' + alasan });
    catat(akun.nama, 'manajemen', 'Menghentikan kontrak ' + k.id + ': ' + alasan);
    return { ok: true, kontrak: k };
  });
}

// ---------- data contoh ----------
// dipanggil dengan data yang sudah ada, jadi absen dan jadwalnya ikut dipakai.
// identitas dan kontak perusahaan ini hanya untuk simulasi
var PARTNER_CONTOH = [
  { id: 'PTN01', perusahaan: 'PT Tol Cipta Nusantara', nama: 'Dewi Lestari', jabatan: 'Site Manager',
    industri: 'Konstruksi jalan', alamat: 'Kawasan Proyek Tol Blok B (simulasi)', emailKontak: 'tol@example.com', teleponKontak: '+1 202-555-0101', statusKemitraan: 'aktif' },
  { id: 'PTN02', perusahaan: 'PT Batu Andalan Quarry', nama: 'Farhan Akbar', jabatan: 'Kepala Tambang',
    industri: 'Pertambangan batu', alamat: 'Kawasan Quarry Blok C (simulasi)', emailKontak: 'quarry@example.com', teleponKontak: '+1 202-555-0102', statusKemitraan: 'aktif' },
  { id: 'PTN03', perusahaan: 'PT Griya Cikarang Utama', nama: 'Maya Puspita', jabatan: 'Manajer Proyek',
    industri: 'Pengembangan properti', alamat: 'Kawasan Perumahan Blok C (simulasi)', emailKontak: 'griya@example.com', teleponKontak: '+1 202-555-0103', statusKemitraan: 'prospek' }
];

// balikin true kalau ada yang ditambahkan
function lengkapiDataKontrak(d) {
  ['partner', 'kontrak', 'laporanHarian'].forEach(function (bidang) {
    if (Object.hasOwn(d, bidang) && (!Array.isArray(d[bidang]) || d[bidang].some(function (record) {
      return !record || typeof record !== 'object' || Array.isArray(record);
    }))) throw galatPengguna('Data ' + bidang + ' tersimpan tidak dapat dibaca.');
  });
  var baru = !Array.isArray(d.partner);
  if (baru) {
    d.partner = PARTNER_CONTOH.map(function (p) { return Object.assign({}, p, { dibuat: hariIni() }); });
  }
  var berubah = baru;
  d.partner.forEach(function (p) {
    var demo = PARTNER_CONTOH.find(function (contoh) { return contoh.id === p.id && contoh.perusahaan === p.perusahaan; });
    var tambahan = {
      industri: demo ? demo.industri : null, alamat: demo ? demo.alamat : null,
      kontak: p.nama || null, emailKontak: demo ? demo.emailKontak : null,
      teleponKontak: demo ? demo.teleponKontak : null, statusKemitraan: demo ? demo.statusKemitraan : 'belum_ditetapkan',
      dibuat: null, simulasi: !!demo
    };
    Object.keys(tambahan).forEach(function (k) {
      if (Object.hasOwn(p, k)) return;
      p[k] = tambahan[k];
      berubah = true;
    });
  });
  if (Array.isArray(d.kontrak) || Array.isArray(d.laporanHarian) || !baru) {
    if (!Array.isArray(d.kontrak)) { d.kontrak = []; berubah = true; }
    if (!Array.isArray(d.laporanHarian)) { d.laporanHarian = []; berubah = true; }
    d.kontrak.forEach(function (k) {
      var metadata = metadataKontrak(k);
      Object.keys(metadata).forEach(function (bidang) {
        if (Object.hasOwn(k, bidang)) return;
        k[bidang] = metadata[bidang];
        berubah = true;
      });
    });
    return berubah;
  }
  var hari = hariIni(), awal = tambahBulan(bulanDari(hari), -1) + '-01', sehari = 86400000;
  var admin = d.akun.admin.nama, mgr = d.akun.manajemen.nama;
  function kontrak(nomor, partnerId, proyek, lokasi, mulai, sampai, kebutuhan, status) {
    var dibuat = dariISO(mulai < hari ? tambahHari(mulai, -7) : hari).getTime() - (status === 'diajukan' ? sehari : 0);
    var riwayat = [{ waktu: dibuat, oleh: admin, teks: 'Mengajukan kontrak' }];
    if (status === 'aktif') riwayat.push({ waktu: dibuat + sehari, oleh: mgr, teks: 'Menyetujui kontrak' });
    var id = 'KTR-' + mulai.slice(0, 4) + '-' + nomor;
    return {
      id: id, nomor: id, lingkupLayanan: null, dokumenKontrak: null, manajerId: d.akun.manajemen.id,
      partnerId: partnerId, proyek: proyek, lokasi: lokasi, mulai: mulai, sampai: sampai,
      kebutuhan: kebutuhan.map(function (b) { return { jenis: b[0], orang: b[1], unit: b[2] }; }),
      status: status, catatan: '', usulan: null, diajukan: dibuat, riwayat: riwayat
    };
  }
  var akhir2 = tambahHari(hari, 20);
  d.kontrak = [
    kontrak('014', 'PTN01', 'Galian dan timbunan Tol Ruas 3', POS_KUMPUL[1], awal, tambahHari(tambahBulan(bulanDari(hari), 4) + '-01', -1), [['EXC', 3, 3], ['DT', 2, 2], ['BLD', 1, 1]], 'aktif'),
    kontrak('015', 'PTN02', 'Pengupasan lapisan quarry blok C', POS_KUMPUL[2], awal, akhir2, [['EXC', 2, 2], ['DT', 2, 2]], 'aktif'),
    kontrak('016', 'PTN03', 'Pematangan lahan perumahan tahap 2', POS_KUMPUL[2], tambahHari(akhir2, 1), tambahHari(akhir2, 90), [['EXC', 2, 2], ['BLD', 2, 1], ['VR', 1, 1]], 'diajukan')
  ];
  d.laporanHarian = [];

  d.kontrak.slice(0, 2).forEach(function (k, urutan) {
    var partner = d.partner[urutan];
    rentang(k.mulai, urutan === 0 ? hari : tambahHari(hari, -1)).forEach(function (tgl) {
      var r = rancangLaporan(k, tgl, d);
      var orang = r.orang.filter(function (o) { return o.pilih; }), alat = r.alat.filter(function (a) { return a.pilih; });
      if (!orang.length) return;
      var status = tgl === hari ? 'menunggu' : urutan === 1 && tgl === tambahHari(hari, -1) ? 'ditolak' : 'disetujui';
      var kirim = dariISO(tgl).getTime() + 7.75 * 3600000;
      if (tgl === hari) kirim = Math.min(kirim, Date.now());
      var lap = {
        id: 'LH-' + k.id.slice(-3) + '-' + tgl, kontrakId: k.id, tanggal: tgl, kebutuhan: JSON.parse(JSON.stringify(k.kebutuhan)),
        orang: orang.map(function (o) { return { opId: o.opId, jenis: o.jenis, jam: o.jam, unitId: o.unitId, cek: status === 'menunggu' ? '' : 'ada' }; }),
        alat: alat.map(function (a) { return { unitId: a.unitId, jenis: a.jenis, cek: status === 'menunggu' ? '' : 'ada' }; }),
        status: status, catatan: '', penjelasan: '', revisi: 0, dikirim: kirim,
        riwayat: [{ waktu: kirim, oleh: admin, teks: 'Mengirim laporan ' + tglLengkap(tgl) + ': ' + orang.length + ' orang, ' + alat.length + ' unit' }]
      };
      if (status !== 'menunggu') {
        lap.diputus = kirim + 2 * 3600000;
        if (status === 'ditolak') {
          var hilang = lap.orang[lap.orang.length - 1];
          hilang.cek = 'tidak';
          lap.alat.forEach(function (a) { if (a.unitId === hilang.unitId) a.cek = 'tidak'; });
          var namaHilang = d.operator.find(function (o) { return o.id === hilang.opId; }).nama;
          lap.catatan = namaHilang + ' tidak ada di lokasi waktu dicek jam 09.30.';
        }
        lap.riwayat.push({ waktu: lap.diputus, oleh: partner.nama, teks: (status === 'ditolak' ? 'Menolak' : 'Menyetujui') + ' laporan ' + tglLengkap(tgl) + (lap.catatan ? '. ' + lap.catatan : '') });
      }
      d.laporanHarian.push(lap);
    });
  });
  return true;
}
