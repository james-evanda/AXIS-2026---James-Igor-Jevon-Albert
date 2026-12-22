function sasaranPersyaratanSertifikasi(data, cakupan) {
  if (cakupan === 'posisi') return data.posisiKerja || POSISI_KERJA_CONTOH;
  if (cakupan === 'alat') return JENIS_ALAT.map(function (j) { return { id: j.kode, nama: j.nama }; });
  return [];
}

function pilihanPersyaratanSertifikasi(data, cakupan) {
  var pemilik = cakupan === 'posisi' ? ['personel'] : cakupan === 'alat' ? ['personel', 'alat'] : [];
  var pilihan = [];
  daftarJenisDokumen(data).forEach(function (jenis) {
    pemilik.forEach(function (tipe) {
      if (jenis.tipePemilik.indexOf(tipe) >= 0) {
        pilihan.push({ jenisId: jenis.id, tipePemilik: tipe, nama: jenis.nama + ' · ' + (tipe === 'alat' ? 'Unit alat' : 'Personel') });
      }
    });
  });
  return pilihan;
}

function bacaPersyaratanSertifikasi(data, cakupan, sasaranId) {
  var daftar = Array.isArray(data.persyaratanSertifikasi) ? data.persyaratanSertifikasi : [];
  var aturan = daftar.find(function (r) { return r.cakupan === cakupan && r.sasaranId === sasaranId; });
  return aturan ? aturan.dokumen : [];
}

function kunciPersyaratanSertifikasi(dok) {
  return JSON.stringify([dok.jenisId, dok.tipePemilik]);
}

function simpanPersyaratanSertifikasi(cakupan, sasaranId, lama, baru, idManajemen) {
  return simpanAtomik(function (data) {
    var aktif = ambilSesi(), akun = data.akun.manajemen;
    if (!aktif || aktif.peran !== 'manajemen' || aktif.id !== idManajemen || akun.id !== idManajemen) {
      throw galatPengguna('Sesi Manajemen tidak aktif.');
    }
    var sasaran = sasaranPersyaratanSertifikasi(data, cakupan).find(function (s) { return s.id === sasaranId; });
    if (!sasaran) throw galatPengguna('Pilih posisi kerja atau kategori alat yang tersedia.');
    var pilihan = new Map(pilihanPersyaratanSertifikasi(data, cakupan).map(function (p) { return [kunciPersyaratanSertifikasi(p), p]; }));
    var terkini = bacaPersyaratanSertifikasi(data, cakupan, sasaranId).map(kunciPersyaratanSertifikasi).sort();
    if (JSON.stringify(terkini) !== JSON.stringify(lama.map(kunciPersyaratanSertifikasi).sort())) {
      throw galatPengguna('Persyaratan sudah diubah di tab lain. Muat ulang halaman sebelum menyimpan.');
    }
    var kunci = Array.from(new Set(baru.map(kunciPersyaratanSertifikasi))).sort();
    if (kunci.some(function (id) { return !pilihan.has(id); })) throw galatPengguna('Jenis dokumen atau pemiliknya tidak sesuai dengan sasaran.');
    if (JSON.stringify(terkini) === JSON.stringify(kunci)) return { ok: false, pesan: 'Belum ada yang diubah.' };

    var dokumen = kunci.map(function (id) {
      var p = pilihan.get(id);
      return { jenisId: p.jenisId, tipePemilik: p.tipePemilik };
    });
    var daftar = (data.persyaratanSertifikasi || []).filter(function (r) { return r.cakupan !== cakupan || r.sasaranId !== sasaranId; });
    if (dokumen.length) daftar.push({ cakupan: cakupan, sasaranId: sasaranId, dokumen: dokumen });
    data.persyaratanSertifikasi = daftar;
    function label(ids) {
      return ids.map(function (id) {
        var p = pilihan.get(id);
        return p ? p.nama : JSON.parse(id).join(' · ');
      }).join(', ') || 'Tidak ada';
    }
    catat(akun.nama, 'manajemen', 'Mengubah persyaratan sertifikasi ' + sasaran.nama +
      ' (' + sasaranId + '): ' + label(terkini) + ' → ' + label(kunci));
    return { ok: true };
  });
}
