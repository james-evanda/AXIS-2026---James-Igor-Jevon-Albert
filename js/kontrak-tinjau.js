// tinjau kontrak (manajemen). dipakai halaman Kontrak dan Persetujuan

function kontrakMenunggu(d, antrian) {
  return (antrian || hitungAntrianManajemen(d)).filter(function (item) {
    return item.jenis === 'kontrak';
  }).map(function (item) {
    return d.kontrak.find(function (k) { return k.id === item.recordId; });
  });
}

function kartuSelisihKontrak(l, tombol) {
  var tahap = { menunggu: 'Menunggu partner', ditolak: 'Menunggu perbaikan Admin', disetujui: 'Tetap disetujui partner' };
  return kartuAntrian({
    warna: 'merah', kategori: tahap[l.status] + ' · ' + tglLengkap(l.tanggal),
    judul: aman(l.perusahaan), detail: l.isi, tombol: tombol
  });
}

function kartuTinjauKontrak(k) {
  var u = k.usulan;
  return kartuAntrian({
    warna: 'ungu', kategori: (u && u.perpanjanganPartner ? 'Permintaan perpanjangan Partner' : u ? 'Perubahan kontrak' : 'Kontrak baru') + ' · ' + namaPerusahaan(k.partnerId),
    judul: aman(k.id + ' · ' + (u || k).proyek),
    detail: u ? 'Berakhir ' + tglLengkap(k.sampai) + ' jadi ' + tglLengkap(u.sampai) + '. Per hari: ' + teksKebutuhan(u.kebutuhan) + '.' :
      masaKontrak(k.mulai, k.sampai) + '. Per hari: ' + teksKebutuhan(k.kebutuhan) + '.',
    tombol: '<button type="button" class="tombol utama" data-tinjau-kontrak="' + k.id + '" aria-haspopup="dialog" aria-label="Tinjau ' + k.id + '">Tinjau</button>'
  });
}

// selesai() dipanggil setelah diputuskan, buat gambar ulang halaman
function tinjauKontrak(id, selesai) {
  var k = cariKontrak(id), u = k && k.usulan;
  if (!k || (!u && k.status !== 'diajukan')) { kabari('Pengajuan ini sudah diputuskan.', 'info'); selesai(); return; }
  var versi = u ? u.diajukan : k.diajukan;
  function rincian(x) {
    return '<dl><dt>Pekerjaan</dt><dd>' + aman(x.proyek) + '</dd><dt>Masa</dt><dd>' + masaKontrak(k.mulai, x.sampai) + '</dd><dt>Per hari</dt><dd>' + aman(teksKebutuhan(x.kebutuhan)) + '</dd></dl>' +
      rincianMetadataKontrak(Object.assign({}, k, x), dataKontrak());
  }
  // unit yang tersisa kalau kontrak ini jalan, biar kelihatan armadanya cukup
  var baru = u || k, d = dataKontrak();
  var sisa = baru.kebutuhan.filter(function (b) { return b.unit; }).map(function (b) {
    var j = JENIS_ALAT.find(function (x) { return x.kode === b.jenis; });
    return j.nama + ' ' + (j.unit - unitTerjanji(d, b.jenis, k.mulai, baru.sampai, k.id) - b.unit) + ' dari ' + j.unit;
  });
  bukaModal('Tinjau ' + k.id,
    '<div class="tumpuk"><p><b>' + aman(namaPerusahaan(k.partnerId)) + '</b><br><span class="teksbantu">' + aman(k.lokasi) + '</span></p>' +
    (u && u.perpanjanganPartner ? '<dl><dt>Diajukan oleh</dt><dd>' + aman(u.perpanjanganPartner.nama) +
      '</dd><dt>Alasan perpanjangan</dt><dd>' + aman(u.perpanjanganPartner.alasan) + '</dd></dl>' : '') +
    (u ? '<div class="banding2"><div><h3>Sekarang</h3>' + rincian(k) + '</div><div><h3>Diusulkan</h3>' + rincian(u) + '</div></div>' : '<div class="banding2">' + rincian(k) + '</div>') +
    (sisa.length ? '<p class="catatan biru">' + ikon('info', 18) + '<span>Unit yang tersisa untuk kontrak lain: ' + aman(sisa.join(', ')) + '.</span></p>' : '') +
    '<div class="isian"><label for="catatankontrak">Catatan (wajib kalau ditolak)</label><textarea id="catatankontrak" rows="2" aria-describedby="salahcatatankontrak"></textarea><p class="pesansalah" id="salahcatatankontrak" role="alert"></p></div></div>',
    '<button type="button" class="tombol kedua" id="tolakkontrak">Tolak</button><button type="button" class="tombol utama" id="setujuikontrak">Setujui</button>', true);
  function putuskan(setuju) {
    var catatan = el('catatankontrak');
    if (!setuju && catatan.value.trim().length < 5) { tandaiSalah(catatan, 'Tulis alasan penolakan, minimal 5 huruf.'); catatan.focus(); return; }
    var hasil = putuskanKontrak(id, setuju, catatan.value, versi);
    if (!hasil.ok) { el('salahcatatankontrak').textContent = hasil.pesan; return; }
    tutupModal(true);
    kabari(id + (setuju ? ' disetujui.' : u && u.perpanjanganPartner ? ' ditolak.' : ' ditolak. Admin bisa memperbaiki dan mengajukan ulang.'));
    selesai();
  }
  el('setujuikontrak').addEventListener('click', function () { putuskan(true); });
  el('tolakkontrak').addEventListener('click', function () { putuskan(false); });
}
