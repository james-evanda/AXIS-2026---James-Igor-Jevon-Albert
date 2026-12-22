function pesanAngkaLokasi(v, min, maks, pesan) {
  var n = typeof v === 'number' || (typeof v === 'string' && v.trim()) ? Number(v) : NaN;
  return Number.isFinite(n) && n >= min && n <= maks ? '' : pesan;
}

var aturanLokasiAbsensi = {
  nama: function (v) { return typeof v === 'string' && v.trim() && v.length <= 80 ? '' : 'Isi nama pos, maksimal 80 karakter.'; },
  proyek: function (v) { return typeof v === 'string' && v.trim() && v.length <= 80 ? '' : 'Isi nama proyek atau site, maksimal 80 karakter.'; },
  lintang: function (v) { return pesanAngkaLokasi(v, -90, 90, 'Isi lintang antara -90 dan 90.'); },
  bujur: function (v) { return pesanAngkaLokasi(v, -180, 180, 'Isi bujur antara -180 dan 180.'); },
  radiusMeter: function (v) {
    return pesanAngkaLokasi(v, Number.MIN_VALUE, Number.MAX_VALUE, 'Isi radius lebih dari 0 meter.');
  }
};

function simpanLokasiAbsensi(id, lama, baru, idManajemen) {
  return simpanAtomik(function (d) {
    var aktif = ambilSesi(), akun = d.akun.manajemen;
    if (!aktif || aktif.peran !== 'manajemen' || aktif.id !== idManajemen || akun.id !== idManajemen) {
      throw galatPengguna('Sesi Manajemen tidak aktif.');
    }
    var daftar = daftarLokasiAbsensi();
    var pos = daftar.find(function (l) { return l && l.id === id; });
    if (!pos) throw galatPengguna('Lokasi absensi tidak ditemukan.');

    var bidang = Object.keys(aturanLokasiAbsensi);
    var ubahan = {};
    bidang.forEach(function (k) {
      var nilai = baru[k];
      var pesan = aturanLokasiAbsensi[k](nilai);
      if (pesan) throw galatPengguna(pesan);
      ubahan[k] = k === 'nama' || k === 'proyek' ? nilai.trim() : Number(nilai);
    });
    if (typeof baru.aktif !== 'boolean') throw galatPengguna('Status lokasi tidak valid.');
    ubahan.aktif = baru.aktif;
    bidang.push('aktif');

    if (bidang.some(function (k) { return pos[k] !== lama[k]; })) {
      throw galatPengguna('Lokasi diubah di tab lain. Muat ulang halaman sebelum menyimpan.');
    }
    var beda = bidang.filter(function (k) { return pos[k] !== ubahan[k]; });
    if (!beda.length) return { ok: false, pesan: 'Belum ada yang diubah.' };
    var label = { nama: 'nama pos', proyek: 'proyek', lintang: 'lintang', bujur: 'bujur', radiusMeter: 'radius (m)', aktif: 'status aktif' };
    var rincian = beda.map(function (k) { return label[k] + ' ' + pos[k] + ' → ' + ubahan[k]; });
    Object.assign(pos, ubahan);
    d.lokasiAbsensi = daftar;
    catat(akun.nama, 'manajemen', 'Mengubah lokasi absensi ' + id + ': ' + rincian.join(', '));
    return { ok: true };
  });
}
