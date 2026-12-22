// Kontrak partner (manajemen)
var sesi = wajibLogin('manajemen');
if (sesi) {
  dataKontrak(); // lengkapi dulu, supaya angka di menu benar
  judulHalaman('Kontrak');
  tampilHalamanKontrak();
  el('daftartinjau').addEventListener('click', function (e) {
    var b = e.target.closest('[data-tinjau-kontrak]');
    if (b) tinjauKontrak(b.dataset.tinjauKontrak, function () { tampilHalamanKontrak(); el('judulkontrak').focus(); });
  });
  pasangPembaruanAntrian('manajemen', tampilHalamanKontrak);
  // dibuka dari notifikasi
  var laporanDipilih = (/[?&]laporan=([^&]+)/.exec(location.search) || [])[1];
  if (laporanDipilih && cariLaporan(laporanDipilih)) {
    history.replaceState(null, '', 'kontrak.html');
    if (!el('tutorial')) lihatLaporan(laporanDipilih);
  }
}

function tampilHalamanKontrak() {
  pasangAtasKantor('manajemen', 'kontrak');
  var d = dataKontrak(), menunggu = kontrakMenunggu(d), beda = laporanTidakSesuai(d);
  el('kartutidaksesuai').hidden = beda.length === 0;
  el('daftartidaksesuai').innerHTML = beda.map(function (l) {
    var tahap = { menunggu: 'Menunggu partner', ditolak: 'Menunggu perbaikan Admin', disetujui: 'Tetap disetujui partner' };
    return kartuAntrian({
      warna: 'merah', kategori: tahap[l.status] + ' · ' + tglLengkap(l.tanggal), judul: aman(l.perusahaan), detail: l.isi,
      tombol: '<button type="button" class="tombol kedua" onclick="lihatLaporan(\'' + l.id + '\')" aria-haspopup="dialog" aria-label="Lihat laporan ' + aman(l.perusahaan + ' ' + tglLengkap(l.tanggal)) + '">Lihat laporan</button>'
    });
  }).join('');
  el('kosongtinjau').hidden = menunggu.length > 0;
  el('daftartinjau').innerHTML = menunggu.map(kartuTinjauKontrak).join('');
  var aktif = d.kontrak.filter(function (k) { return k.status === 'aktif'; }).sort(function (a, b) { return a.sampai < b.sampai ? -1 : 1; });
  el('kontrakaktif').innerHTML = aktif.length ? aktif.map(function (k) {
    var p = progresKontrak(k);
    return '<article class="kartu" aria-label="' + aman(k.id) + '"><div class="kepalakartu"><div><h3>' + aman(namaPerusahaan(k.partnerId)) + '</h3><p class="teksbantu"><span class="mono">' + aman(k.id) + '</span> · ' + aman(k.proyek) + '</p></div>' + pillKontrak(k) + '</div>' +
      '<div class="isikartu tumpuk"><p class="teksbantu">' + aman(k.lokasi) + ' · ' + masaKontrak(k.mulai, k.sampai) + '</p>' + progresKontrakHTML(p) +
      '<p class="kecil">Laporan harian: ' + p.disetujui + ' disetujui partner, ' + p.menunggu + ' menunggu, ' + p.ditolak + ' ditolak.</p></div></article>';
  }).join('') : '<p class="kartu kosong">Belum ada kontrak aktif.</p>';
}
