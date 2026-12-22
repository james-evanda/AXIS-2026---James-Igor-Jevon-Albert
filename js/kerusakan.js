// Komponen laporan kerusakan yang dipakai halaman Admin dan Manajemen.
var TAHAP_KERUSAKAN = ['dilaporkan', 'diteruskan', 'perbaikan', 'verifikasi', 'selesai'];
var LABEL_TAHAP_KERUSAKAN = ['Dilaporkan', 'Diteruskan Admin', 'Perbaikan', 'Verifikasi', 'Selesai'];
var PRIORITAS_KERUSAKAN = ['Rendah', 'Sedang', 'Tinggi'];
var BATAS_LAMPIRAN_INVOICE = 1024 * 1024;
var TIPE_LAMPIRAN_INVOICE = { 'image/jpeg': '/9j/', 'image/png': 'iVBORw0KGgo', 'application/pdf': 'JVBERi0' };

function periksaInvoicePerbaikan(kiriman) {
  var alasan = typeof kiriman.alasanTanpaInvoice === 'string' ? kiriman.alasanTanpaInvoice.trim() : '';
  var invoice = kiriman.invoice;
  if (!invoice) {
    if (alasan.length < 5 || alasan.length > 300) throw new Error('Lampirkan invoice atau isi alasan pengecualian (5–300 karakter).');
    return { invoice: null, alasanTanpaInvoice: alasan };
  }
  if (alasan) throw new Error('Pilih lampiran invoice atau pengecualian.');
  var nomor = typeof invoice.nomor === 'string' ? invoice.nomor.trim() : '';
  var vendor = typeof invoice.vendor === 'string' ? invoice.vendor.trim() : '';
  var tgl = invoice.tanggal;
  if (!nomor || nomor.length > 80 || !vendor || vendor.length > 120 ||
      typeof tgl !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(tgl) || keISO(dariISO(tgl)) !== tgl ||
      !Number.isSafeInteger(invoice.jumlah) || invoice.jumlah < 0) {
    throw new Error('Isi nomor invoice, pemasok, tanggal yang valid, dan nominal rupiah bulat.');
  }
  var file = invoice.lampiran;
  var format = file && typeof file.src === 'string' && /^data:([^;,]+);base64,([A-Za-z0-9+/]+={0,2})$/.exec(file.src);
  var tipe = format && TIPE_LAMPIRAN_INVOICE[format[1]];
  var isi = format && format[2];
  if (!tipe || format[1] !== file.tipe || !isi.startsWith(tipe) || isi.length % 4 ||
      typeof file.nama !== 'string' || !file.nama.trim() || file.nama.length > 255) {
    throw new Error('Lampiran invoice harus berupa JPG, PNG, atau PDF yang valid.');
  }
  var ukuran = isi.length / 4 * 3 - (isi.endsWith('==') ? 2 : isi.endsWith('=') ? 1 : 0);
  if (ukuran !== file.ukuran || ukuran > BATAS_LAMPIRAN_INVOICE) throw new Error('Ukuran lampiran invoice tidak valid atau melebihi 1 MB.');
  return {
    invoice: { nomor: nomor, vendor: vendor, tanggal: tgl, jumlah: invoice.jumlah,
      lampiran: { nama: file.nama, tipe: file.tipe, ukuran: ukuran, src: file.src } },
    alasanTanpaInvoice: ''
  };
}

function pengajuanPerbaikanTerakhir(laporan) {
  var daftar = buktiPemeliharaan(laporan).perbaikan;
  return daftar[daftar.length - 1];
}

function rincianInvoicePerbaikan(laporan) {
  var kiriman = pengajuanPerbaikanTerakhir(laporan);
  if (!kiriman) return '';
  if (kiriman.alasanTanpaInvoice) {
    return '<div class="catatan kuning"><div><b>Pengecualian tanpa invoice</b><p>' + aman(kiriman.alasanTanpaInvoice) + '</p></div></div>';
  }
  var invoice = kiriman.invoice, file = invoice && invoice.lampiran;
  if (!file) return '';
  return '<div class="catatan biru"><div><b>Invoice ' + aman(invoice.nomor) + '</b><p>' +
    aman(invoice.vendor) + ' · ' + aman(tglLengkap(invoice.tanggal)) + ' · ' + rupiah(invoice.jumlah) +
    '</p><p>' + aman(file.nama) + (Number.isFinite(file.ukuran) ? ' · ' + angka(Math.ceil(file.ukuran / 1024)) + ' KB' : '') + '</p></div></div>';
}

function komponenHilang(laporan) {
  return (laporan.temuan || []).filter(function (t) { return t.kondisi === 'hilang'; })
    .map(function (t) { return t.item; });
}

function periksaFotoPerbaikan(laporan, fotoSesudah, fotoPenggantian) {
  var hilang = komponenHilang(laporan);
  if (!Array.isArray(fotoSesudah) || !fotoSesudah.every(fotoJpegTersimpan) ||
      !Array.isArray(fotoPenggantian) || !fotoPenggantian.every(function (f) {
        return hilang.length ? f && hilang.indexOf(f.item) >= 0 && fotoJpegTersimpan(f.src) : fotoJpegTersimpan(f);
      })) {
    throw new Error('Foto hasil atau penggantian tidak valid. Pilih ulang foto.');
  }
  if (hilang.some(function (item) {
    return !fotoPenggantian.some(function (f) { return f.item === item; });
  })) {
    throw new Error('Lampirkan foto setiap komponen pengganti yang sudah terpasang.');
  }
}

function periksaBuktiPersetujuan(laporan, pengajuan) {
  if (!pengajuan) {
    if (laporan.bukti) throw new Error('Bukti pengajuan perbaikan belum tersedia.');
    return;
  }
  var awal = laporan.bukti.awal;
  if (awal && (!Array.isArray(awal.foto) || !awal.foto.some(function (f) {
    return fotoJpegTersimpan(typeof f === 'string' ? f : f && f.src);
  }))) {
    throw new Error('Foto sebelum perbaikan belum tersedia.');
  }
  if (!Array.isArray(pengajuan.fotoSesudah) || !pengajuan.fotoSesudah.length) {
    throw new Error('Foto setelah perbaikan wajib tersedia sebelum hasil disetujui.');
  }
  periksaFotoPerbaikan(laporan, pengajuan.fotoSesudah, pengajuan.fotoPenggantian);
  periksaInvoicePerbaikan(pengajuan);
}

var LABEL_BUKTI_PERBAIKAN = {
  sebelum: 'Lihat Foto Sebelum',
  sesudah: 'Lihat Foto Sesudah',
  penggantian: 'Lihat Bukti Penggantian',
  invoice: 'Lihat Bukti Invoice',
  bandingkan: 'Bandingkan bukti'
};

function tombolBuktiPerbaikan(laporan) {
  var bagian = ['sebelum'];
  if (pengajuanPerbaikanTerakhir(laporan) || laporan.hasil || laporan.status === 'selesai' || laporan.status === 'verifikasi') {
    bagian.push('sesudah');
    if (komponenHilang(laporan).length) bagian.push('penggantian');
    bagian.push('invoice', 'bandingkan');
  }
  return bagian.map(function (jenis) {
    return '<button type="button" class="tombol kedua" data-bukti-kerusakan="' + aman(laporan.id) +
      '" data-jenis-bukti="' + jenis + '" aria-haspopup="dialog">' + LABEL_BUKTI_PERBAIKAN[jenis] +
      '<span class="sembunyi"> laporan ' + aman(laporan.id) + '</span></button>';
  }).join('');
}

function galeriBuktiPerbaikan(daftar) {
  var galeri = (Array.isArray(daftar) ? daftar : []).map(function (foto) {
    var src = typeof foto === 'string' ? foto : foto && foto.src;
    if (!src || !/^data:image\/(?:jpeg|png|svg\+xml)[;,]/.test(src)) return '';
    var label = typeof foto === 'object' && foto.item ? foto.item : 'Foto bukti';
    return '<figure class="fotobuktiperbaikan"><img class="gambarpenuh" src="' + aman(src) +
      '" alt="' + aman(label) + '"><figcaption>' + aman(label) + '</figcaption></figure>';
  }).join('');
  return galeri || '<p class="petunjuk">Foto bukti belum tersedia.</p>';
}

function lampiranInvoicePerbaikan(laporan, kiriman) {
  var ringkasan = rincianInvoicePerbaikan(laporan);
  var file = kiriman.invoice && kiriman.invoice.lampiran;
  if (file && typeof file.src === 'string') {
    if (/^data:application\/pdf;base64,[A-Za-z0-9+/]+={0,2}$/.test(file.src)) {
      return ringkasan + '<a class="tombol kedua" href="' + aman(file.src) + '" download="' + aman(file.nama || 'invoice.pdf') + '">Unduh PDF invoice</a>';
    }
    if (/^data:image\/(jpeg|png);base64,/.test(file.src)) return ringkasan + galeriBuktiPerbaikan([file.src]);
  }
  return ringkasan + '<p class="petunjuk">Lampiran invoice tidak tersedia.</p>';
}

function isiBuktiPerbaikan(laporan, jenis) {
  var kiriman = pengajuanPerbaikanTerakhir(laporan) || {};
  var sebelum = function () { return galeriBuktiPerbaikan(buktiPemeliharaan(laporan).awal.foto); };
  var sesudah = function () { return galeriBuktiPerbaikan(kiriman.fotoSesudah); };
  if (jenis === 'sebelum') return sebelum();
  if (jenis === 'sesudah') return sesudah();
  if (jenis === 'penggantian') return galeriBuktiPerbaikan(kiriman.fotoPenggantian);
  if (jenis === 'invoice') return lampiranInvoicePerbaikan(laporan, kiriman);
  return '<div class="bandingbuktiperbaikan"><section><h3>Sebelum perbaikan</h3>' + sebelum() +
    '</section><section><h3>Sesudah perbaikan</h3>' + sesudah() + '</section></div>' +
    (komponenHilang(laporan).length ? '<section><h3>Bukti penggantian</h3>' + galeriBuktiPerbaikan(kiriman.fotoPenggantian) + '</section>' : '') +
    '<section><h3>Bukti invoice</h3>' + lampiranInvoicePerbaikan(laporan, kiriman) + '</section>';
}

function kartuKerusakan(laporan, opsi) {
  opsi = opsi || {};
  var unit = cariUnit(laporan.unitId), operator = cariOperator(laporan.opId);
  var posisi = TAHAP_KERUSAKAN.indexOf(laporan.status);
  var temuan = (laporan.temuan || []).map(function (item) {
    return '<li><span>' + aman(item.item) + (item.ket ? '<small>' + aman(item.ket) + '</small>' : '') + '</span>' +
      (item.kondisi === 'hilang' ? pill('menunggu', 'Hilang') : pill(item.kondisi, item.kondisi === 'rusak' ? 'Rusak' : item.kondisi)) + '</li>';
  }).join('');
  return '<article class="kartu laporankerusakan' + (laporan.status === 'selesai' ? ' laporanselesai' : '') + '" aria-label="Laporan ' + aman(laporan.id) + '">' +
    '<div class="kepalakartu"><div class="judullaporankerusakan"><h2>' + labelAlat(laporan.unitId, laporan.unitId) +
    (unit ? ' · ' + aman(unit.model) : '') + '</h2><span class="kecil">' + aman(laporan.id) + '</span></div>' + pill(laporan.status) + '</div>' +
    '<div class="isikartu tumpuk">' + (posisi >= 0 ? tracker(LABEL_TAHAP_KERUSAKAN, posisi) : '<p class="petunjuk">Tahap laporan belum dikenali.</p>') +
    '<p class="teksbantu">Dilaporkan oleh ' + aman(operator ? operator.nama : laporan.opId) + ' pada <time datetime="' + aman(laporan.tanggal) + '">' + aman(tglLengkap(laporan.tanggal)) + '</time>.</p>' +
    '<div class="detaillaporankerusakan"><div class="tumpuk">' +
    (temuan ? '<ul class="temuanlaporan">' + temuan + '</ul>' : '<p class="petunjuk">Belum ada temuan pada laporan ini.</p>') +
    rincianPerbaikan(laporan) +
    '<div class="aksilaporankerusakan">' +
    tombolBuktiPerbaikan(laporan) +
    (opsi.teruskan && laporan.status === 'dilaporkan' ? '<button type="button" class="tombol utama" data-teruskan-kerusakan="' + aman(laporan.id) + '">Teruskan ke Manajemen<span class="sembunyi"> laporan ' + aman(laporan.id) + '</span></button>' : '') +
    (opsi.perbaiki && laporan.status === 'diteruskan' ? '<button type="button" class="tombol utama" data-perbaiki-kerusakan="' + aman(laporan.id) + '">Perintahkan perbaikan<span class="sembunyi"> laporan ' + aman(laporan.id) + '</span></button>' : '') +
    (opsi.hasil && laporan.status === 'perbaikan' ? '<button type="button" class="tombol utama" data-hasil-kerusakan="' + aman(laporan.id) + '">Ajukan hasil perbaikan<span class="sembunyi"> laporan ' + aman(laporan.id) + '</span></button>' : '') +
    (opsi.kembalikan && laporan.status === 'verifikasi' ? '<button type="button" class="tombol kedua" data-kembalikan-kerusakan="' + aman(laporan.id) + '">Kembalikan<span class="sembunyi"> laporan ' + aman(laporan.id) + '</span></button>' : '') +
    (opsi.setujui && laporan.status === 'verifikasi' ? '<button type="button" class="tombol utama" data-setujui-kerusakan="' + aman(laporan.id) + '">Setujui hasil<span class="sembunyi"> laporan ' + aman(laporan.id) + '</span></button>' : '') + '</div>' +
    '</div>' + riwayatKerusakan(laporan) + '</div></div></article>';
}

// Transisi dibatasi menurut peran dan tahap laporan.
function simpanTransisiKerusakan(id, aksi, idSesi, isian) {
  var aturan = {
    teruskan: { peran: 'admin', awal: 'dilaporkan', akhir: 'diteruskan' },
    perbaiki: { peran: 'manajemen', awal: 'diteruskan', akhir: 'perbaikan' },
    ajukanhasil: { peran: 'admin', awal: 'perbaikan', akhir: 'verifikasi' },
    setujui: { peran: 'manajemen', awal: 'verifikasi', akhir: 'selesai' },
    kembalikan: { peran: 'manajemen', awal: 'verifikasi', akhir: 'perbaikan' }
  };
  var aturanAksi = Object.prototype.hasOwnProperty.call(aturan, aksi) ? aturan[aksi] : null;
  if (!aturanAksi) throw new Error('Aksi laporan tidak dikenali.');
  var aktif = ambilSesi();
  if (!aktif || aktif.peran !== aturanAksi.peran || aktif.id !== idSesi) {
    throw new Error('Sesi pengguna sudah berubah. Muat ulang halaman sebelum melanjutkan.');
  }
  var mentah = localStorage.getItem(KUNCI_DATA), terbaru;
  try { terbaru = mentah ? JSON.parse(mentah) : null; }
  catch (err) { throw new Error('Data tidak dapat dibaca. Muat ulang halaman sebelum mencoba lagi.'); }
  if (!terbaru || !Array.isArray(terbaru.kerusakan) || !Array.isArray(terbaru.unit) ||
      !Array.isArray(terbaru.audit) || !terbaru.akun || !terbaru.akun[aturanAksi.peran]) {
    throw new Error('Data tidak tersedia atau tidak lengkap. Muat ulang halaman sebelum mencoba lagi.');
  }
  var akun = terbaru.akun[aturanAksi.peran];
  if (aktif.id !== akun.id) throw new Error('Akun tidak berwenang melakukan aksi ini.');
  var laporan = terbaru.kerusakan.find(function (l) { return l.id === id; });
  if (!laporan || laporan.status !== aturanAksi.awal) {
    dataSekarang = terbaru;
    var salah = new Error('Laporan sudah berubah atau tidak tersedia. Periksa kembali daftar laporan.');
    salah.laporanBerubah = true;
    throw salah;
  }
  var unit = terbaru.unit.find(function (u) { return u.id === laporan.unitId; });
  if (!unit) throw new Error('Unit pada laporan tidak ditemukan. Muat ulang halaman sebelum melanjutkan.');
  isian = isian || {};
  var pengajuan;
  if (aksi === 'setujui' || aksi === 'kembalikan') {
    var daftarPengajuan = buktiPemeliharaan(laporan).perbaikan;
    if (isian.jumlahPengajuan !== undefined && isian.jumlahPengajuan !== daftarPengajuan.length) {
      dataSekarang = terbaru;
      var berubah = new Error('Pengajuan perbaikan sudah berubah. Buka kembali bukti terbaru.');
      berubah.laporanBerubah = true;
      throw berubah;
    }
    pengajuan = daftarPengajuan[daftarPengajuan.length - 1];
    if (aksi === 'setujui') periksaBuktiPersetujuan(laporan, pengajuan);
  }
  var instruksi = typeof isian.instruksi === 'string' ? isian.instruksi.trim() : '';
  if (aksi === 'perbaiki' && (instruksi.length < 5 || PRIORITAS_KERUSAKAN.indexOf(isian.prioritas) < 0)) {
    throw new Error('Isi instruksi minimal 5 karakter dan pilih prioritas yang tersedia.');
  }
  var hasil = typeof isian.hasil === 'string' ? isian.hasil.trim() : '';
  if (aksi === 'ajukanhasil' && (hasil.length < 5 || !Number.isSafeInteger(isian.biaya) || isian.biaya < 0)) {
    throw new Error('Isi hasil perbaikan minimal 5 karakter dan biaya berupa rupiah bulat, minimal 0.');
  }
  var kiriman = isian.bukti || {};
  var fotoSesudah = kiriman.fotoSesudah || [], fotoPenggantian = kiriman.fotoPenggantian || [];
  var buktiInvoice;
  if (aksi === 'ajukanhasil') {
    periksaFotoPerbaikan(laporan, fotoSesudah, fotoPenggantian);
    buktiInvoice = periksaInvoicePerbaikan(kiriman);
  }
  var alasan = typeof isian.alasan === 'string' ? isian.alasan.trim() : '';
  if (aksi === 'kembalikan' && alasan.length < 5) throw new Error('Tulis alasan pengembalian, minimal 5 karakter.');
  var sebelum = JSON.parse(mentah), pelaku = akun.nama, waktu = Date.now();
  var teks = 'Meneruskan laporan ke Manajemen';
  laporan.status = aturanAksi.akhir;
  if (aksi === 'perbaiki') {
    laporan.instruksi = instruksi;
    laporan.prioritas = isian.prioritas;
    teks = 'Memerintahkan perbaikan: ' + instruksi + ' Prioritas: ' + isian.prioritas + '.';
  }
  if (aksi === 'ajukanhasil') {
    laporan.hasil = hasil;
    laporan.biaya = isian.biaya;
    var bukti = buktiPemeliharaan(laporan);
    laporan.bukti = Object.assign({}, laporan.bukti, {
      perbaikan: bukti.perbaikan.concat({
        fotoSesudah: fotoSesudah,
        fotoPenggantian: fotoPenggantian,
        invoice: buktiInvoice.invoice, alasanTanpaInvoice: buktiInvoice.alasanTanpaInvoice,
        hasil: hasil, biaya: isian.biaya, waktu: waktu, oleh: akun.id
      })
    });
    teks = 'Mengajukan hasil perbaikan untuk verifikasi: ' + hasil + ' Biaya: ' + rupiah(isian.biaya) + '.';
    if (buktiInvoice.alasanTanpaInvoice) teks += ' Pengecualian tanpa invoice: ' + buktiInvoice.alasanTanpaInvoice;
  }
  if (aksi === 'setujui') {
    if (pengajuan) pengajuan.persetujuan = { waktu: waktu, oleh: akun.id };
    teks = 'Menyetujui hasil perbaikan' + (pengajuan && pengajuan.alasanTanpaInvoice ? ' dan pengecualian tanpa invoice' : '');
  }
  if (aksi === 'kembalikan') {
    teks = 'Mengembalikan hasil perbaikan. Alasan: ' + alasan + '\nHasil pengajuan sebelumnya: ' + (laporan.hasil || 'Belum dicatat') +
      '\nBiaya pengajuan sebelumnya: ' + (Number.isFinite(laporan.biaya) && laporan.biaya >= 0 ? rupiah(laporan.biaya) : 'Belum dicatat') + '.';
  }
  if (aksi === 'perbaiki' || aksi === 'ajukanhasil' || aksi === 'setujui' || aksi === 'kembalikan') {
    if (unit.status !== 'mati') {
      var belumDitangani = terbaru.kerusakan.some(function (l) {
        return l.unitId === unit.id && (l.status === 'dilaporkan' || l.status === 'diteruskan');
      });
      var masihAktif = terbaru.kerusakan.some(function (l) { return l.unitId === unit.id && l.status !== 'selesai'; });
      unit.status = belumDitangani ? 'rusak' : aksi === 'setujui' && !masihAktif ? 'siap' : 'diperbaiki';
    }
  }
  laporan.riwayat = (laporan.riwayat || []).concat({ waktu: waktu, oleh: pelaku, teks: teks });
  dataSekarang = terbaru;
  try {
    catat(pelaku, aturanAksi.peran, teks + ' — ' + laporan.id + ' (' + laporan.unitId + ')');
    // Satu write menyimpan laporan, riwayat, audit, dan status unit.
    localStorage.setItem(KUNCI_DATA, JSON.stringify(terbaru));
  } catch (err) {
    dataSekarang = sebelum;
    throw new Error('Perubahan belum tersimpan. Penyimpanan browser tidak tersedia atau penuh. Coba lagi setelah tersedia ruang.');
  }
}

function rincianPerbaikan(laporan) {
  var isi = '';
  if (laporan.instruksi || laporan.prioritas) {
    isi += '<div class="catatan biru"><div><b>Instruksi perbaikan</b>' +
      (laporan.instruksi ? '<p>' + aman(laporan.instruksi) + '</p>' : '') +
      (laporan.prioritas ? '<p>Prioritas: ' + aman(laporan.prioritas) + '</p>' : '') + '</div></div>';
  }
  var adaBiaya = typeof laporan.biaya === 'number' && Number.isFinite(laporan.biaya) && laporan.biaya >= 0;
  if (laporan.hasil || adaBiaya) {
    var sebelumnya = laporan.status === 'perbaikan';
    isi += '<div class="catatan ' + (sebelumnya ? 'kuning' : 'hijau') + '">' + ikon(sebelumnya ? 'info' : 'centang', 18) + '<div><b>' +
      (sebelumnya ? 'Hasil pengajuan sebelumnya' : 'Hasil perbaikan') + '</b>' +
      (laporan.hasil ? '<p>' + aman(laporan.hasil) + '</p>' : '') +
      '<p>' + (adaBiaya ? 'Biaya: ' + aman(rupiah(laporan.biaya)) : 'Biaya belum dicatat.') + '</p></div></div>';
  }
  return isi + rincianInvoicePerbaikan(laporan);
}

function riwayatKerusakan(laporan) {
  var riwayat = (laporan.riwayat || []).slice().sort(function (a, b) {
    return (Number.isFinite(a.waktu) ? a.waktu : Infinity) - (Number.isFinite(b.waktu) ? b.waktu : Infinity);
  });
  return '<section class="riwayatkerusakan" aria-label="Riwayat proses laporan ' + aman(laporan.id) + '"><h3>Riwayat proses</h3>' +
    (riwayat.length ? '<ol>' + riwayat.map(function (r) {
      var tanggal = new Date(r.waktu), valid = Number.isFinite(r.waktu) && Number.isFinite(tanggal.getTime());
      return '<li><p>' + aman(r.oleh || 'Pelaku tidak tercatat') + ': ' + aman(r.teks || 'Keterangan belum tersedia') + '</p>' +
        (valid ? '<time datetime="' + tanggal.toISOString() + '">' + aman(waktu(r.waktu)) + '</time>' : '<small>Waktu tidak tercatat</small>') + '</li>';
    }).join('') + '</ol>' : '<p class="petunjuk">Belum ada riwayat proses.</p>') + '</section>';
}

// Delegasi tetap bekerja ketika kartu diganti lewat tab Admin atau Manajemen.
document.addEventListener('click', function (e) {
  var tombol = e.target.closest('[data-bukti-kerusakan]');
  if (!tombol) return;
  var laporan = ambilData().kerusakan.find(function (l) { return l.id === tombol.dataset.buktiKerusakan; });
  var jenis = tombol.dataset.jenisBukti;
  if (!laporan || !Object.hasOwn(LABEL_BUKTI_PERBAIKAN, jenis)) { kabari('Bukti laporan belum tersedia.', 'info'); return; }
  var judul = LABEL_BUKTI_PERBAIKAN[jenis] + ' · ' + laporan.id + ' · ' + laporan.unitId;
  bukaModal(judul, '<div class="tumpuk">' + isiBuktiPerbaikan(laporan, jenis) + '</div>', '', true);
  var modal = el('modal');
  modal.querySelectorAll('img').forEach(function (img) {
    function tampilGagal() {
      var pesan = document.createElement('p');
      pesan.className = 'teksbantu';
      pesan.setAttribute('role', 'status');
      pesan.textContent = 'Foto bukti tidak dapat dimuat.';
      img.replaceWith(pesan);
    }
    if (img.complete && !img.naturalWidth) tampilGagal();
    else img.addEventListener('error', tampilGagal, { once: true });
  });
});
