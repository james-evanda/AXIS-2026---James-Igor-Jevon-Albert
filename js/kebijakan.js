// aturan isian kebijakan + simpan
// angka disimpan sebagai number (bukan string) karena dipakai hitungGajiBulan

var BATAS_KEBIJAKAN = {
  jatahIzin: { min: 0, maks: 30 },
  peringatanSIO: { min: 7, maks: 180 },
  upahHarian: { min: 50000, maks: 5000000 },
  pengaliLembur: { min: 1, maks: 3 },
  potonganTelat: { min: 0, maks: 100 }
};

// "1,5" atau "1.5" -> 1.5, "300.000" -> 300000
function bacaAngka(teks, desimal) {
  teks = String(teks).trim().replace(/\s/g, '');
  if (!teks) return NaN;
  if (desimal) return /^\d+([.,]\d{1,2})?$/.test(teks) ? Number(teks.replace(',', '.')) : NaN;
  teks = teks.replace(/\./g, '');
  return /^\d+$/.test(teks) ? Number(teks) : NaN;
}

function cekBulat(nama, label) {
  return function (v) {
    var n = bacaAngka(v), b = BATAS_KEBIJAKAN[nama];
    if (String(v).trim() === '') return label + ' wajib diisi.';
    if (isNaN(n)) return 'Isi dengan angka bulat, tanpa huruf.';
    if (n < b.min || n > b.maks) return 'Isi antara ' + angka(b.min) + ' dan ' + angka(b.maks) + '.';
    return '';
  };
}

var aturanKebijakan = {
  jatahIzin: cekBulat('jatahIzin', 'Jatah izin'),
  jamMasuk: function (v) {
    if (!v) return 'Jam masuk wajib diisi.';
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(v)) return 'Format jam salah, contoh 07:00.';
    if (v < '05:00' || v > '10:00') return 'Jam masuk proyek antara 05:00 dan 10:00.';
    return '';
  },
  peringatanSIO: cekBulat('peringatanSIO', 'Peringatan SIO'),
  upahHarian: cekBulat('upahHarian', 'Upah harian'),
  pengaliLembur: function (v) {
    var n = bacaAngka(v, true), b = BATAS_KEBIJAKAN.pengaliLembur;
    if (String(v).trim() === '') return 'Pengali lembur wajib diisi.';
    if (isNaN(n)) return 'Isi angka, contoh 1,5.';
    if (n < b.min || n > b.maks) return 'Isi antara 1 dan 3.';
    return '';
  },
  potonganTelat: cekBulat('potonganTelat', 'Potongan terlambat')
};

function kebijakanDariForm(form) {
  return {
    jatahIzin: bacaAngka(form.jatahIzin.value),
    jamMasuk: form.jamMasuk.value,
    peringatanSIO: bacaAngka(form.peringatanSIO.value),
    upahHarian: bacaAngka(form.upahHarian.value),
    pengaliLembur: bacaAngka(form.pengaliLembur.value, true),
    potonganTelat: bacaAngka(form.potonganTelat.value),
    sakitDibayar: form.sakitDibayar.value === 'ya'
  };
}

var LABEL_KEBIJAKAN = {
  jatahIzin: ['Jatah izin', function (v) { return v + ' hari'; }],
  jamMasuk: ['Jam masuk', function (v) { return v; }],
  peringatanSIO: ['Peringatan SIO', function (v) { return v + ' hari'; }],
  upahHarian: ['Upah harian', function (v) { return rupiah(v); }],
  pengaliLembur: ['Lembur', function (v) { return '×' + String(v).replace('.', ','); }],
  potonganTelat: ['Potongan terlambat', function (v) { return v + '%'; }],
  sakitDibayar: ['Sakit dengan surat dokter', function (v) { return v ? 'tetap dibayar' : 'tidak dibayar'; }]
};

// daftar perubahan: [{nama, label, lama, baru}]
function bedaKebijakan(lama, baru) {
  return Object.keys(LABEL_KEBIJAKAN).filter(function (k) { return lama[k] !== baru[k]; }).map(function (k) {
    var l = LABEL_KEBIJAKAN[k];
    return { nama: k, label: l[0], lama: l[1](lama[k]), baru: l[1](baru[k]) };
  });
}

function simpanKebijakan(baru, oleh) {
  try {
    return simpanAtomik(function (d) {
      var beda = bedaKebijakan(d.kebijakan, baru);
      if (!beda.length) return { ok: false, pesan: 'Belum ada yang diubah.' };
      Object.keys(baru).forEach(function (k) { d.kebijakan[k] = baru[k]; });
      catat(oleh, 'manajemen', 'Mengubah kebijakan: ' + beda.map(function (b) { return b.label.toLowerCase() + ' ' + b.lama + ' → ' + b.baru; }).join('; '));
      return { ok: true, beda: beda };
    });
  } catch (err) { return { ok: false, pesan: err.message }; }
}
