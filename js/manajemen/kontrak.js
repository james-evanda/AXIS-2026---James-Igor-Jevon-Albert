// Kontrak partner (manajemen)
var sesi = wajibLogin('manajemen');
if (sesi) {
  dataKontrak(); // lengkapi dulu, supaya angka di menu benar
  judulHalaman('Kontrak');
  tampilHalamanKontrak();
  el('tambahmitra').addEventListener('click', function () { bukaProfilMitra(); });
  el('tambahkontrak').addEventListener('click', function () { bukaFormKontrak(); });
  el('daftarmitra').addEventListener('click', function (e) {
    var tombol = e.target.closest('[data-profil-mitra]');
    if (tombol) bukaProfilMitra(tombol.dataset.profilMitra);
  });
  el('daftarkontrakmanajemen').addEventListener('click', function (e) {
    var tombol = e.target.closest('[data-lihat-kontrak], [data-edit-kontrak], [data-hentikan-kontrak]');
    if (!tombol) return;
    if (tombol.dataset.editKontrak) { bukaFormKontrak(tombol.dataset.editKontrak); return; }
    if (tombol.dataset.hentikanKontrak) { bukaPenghentianKontrak(tombol.dataset.hentikanKontrak); return; }
    var k = cariKontrak(tombol.dataset.lihatKontrak);
    if (k) bukaModal(k.nomor + ' · ' + namaPerusahaan(k.partnerId),
      '<div class="tumpuk"><p>' + pillKontrak(k) + ' · ' + aman(k.proyek) + '</p><p>' + aman(k.lokasi) + ' · ' +
      masaKontrak(k.mulai, k.sampai) + ' · Sisa ' + progresKontrak(k).sisaHari + ' hari</p>' +
      rincianMetadataKontrak(k, dataKontrak()) +
      (k.terminasi ? '<p>Dihentikan ' + aman(tglLengkap(k.terminasi.tanggal)) + ' · ' + aman(k.terminasi.alasan) + '</p>' : '') + '</div>');
  });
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

function bukaPenghentianKontrak(id) {
  var k = cariKontrak(id);
  if (!bisaHentikanKontrak(k)) { kabari('Kontrak ini tidak dapat dihentikan.', 'gagal'); return; }
  var snapshot = JSON.stringify(k);
  konfirmasi('Hentikan kontrak?', 'Kontrak ' + aman(k.nomor) + ' berhenti berlaku mulai hari ini. Riwayat kontrak dan laporan tetap tersedia.' +
    (k.usulan ? ' Usulan perubahan yang menunggu akan dibatalkan.' : ''), 'Hentikan kontrak', function (alasan) {
    var hasil = hentikanKontrak(id, alasan, snapshot);
    if (!hasil.ok) { kabari(hasil.pesan, 'gagal'); return; }
    tampilHalamanKontrak();
    el('judulkontrak').focus();
    kabari('Kontrak dihentikan.');
  }, { alasan: 'Alasan penghentian', bahaya: true });
}

function bukaProfilMitra(id) {
  var p = id ? cariPartner(id) : {};
  if (!p) return;
  var bidang = { perusahaan: 'Nama perusahaan', industri: 'Industri', alamat: 'Alamat', kontak: 'Kontak', emailKontak: 'Email', teleponKontak: 'Telepon' };
  bukaModal(id ? 'Profil partner · ' + id : 'Tambah partner', '<form id="formprofilmitra" class="tumpuk">' +
    Object.keys(bidang).map(function (k) {
      return '<div class="isian"><label for="mitra-' + k + '">' + bidang[k] + '</label><input id="mitra-' + k +
        '" name="' + k + '" value="' + aman(p[k] || '') + '" maxlength="160" required></div>';
    }).join('') + '<div class="isian"><label for="mitrastatus">Status kemitraan</label><select name="statusKemitraan" id="mitrastatus">' +
    ['prospek', 'aktif', 'nonaktif'].map(function (s) { return '<option' + (s === p.statusKemitraan ? ' selected' : '') + '>' + s + '</option>'; }).join('') +
    '</select></div>' + (p.dibuat ? '<p class="petunjuk">Dibuat ' + aman(tglLengkap(p.dibuat)) + '</p>' : '') + '</form>',
    '<button class="tombol utama" type="submit" form="formprofilmitra">Simpan profil</button>');
  var form = el('formprofilmitra');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var hasil = simpanProfilPartner(id, Object.fromEntries(new FormData(form)), p);
    if (!hasil.ok) { kabari(hasil.pesan, 'gagal'); return; }
    tutupModal(true);
    tampilHalamanKontrak();
    el('judulkontrak').focus();
    kabari('Profil partner disimpan.');
  });
}

function tampilHalamanKontrak() {
  pasangAtasKantor('manajemen', 'kontrak');
  var d = dataKontrak(), menunggu = kontrakMenunggu(d), beda = laporanTidakSesuai(d);
  el('daftarmitra').innerHTML = tabel([['Perusahaan'], ['Industri'], ['Kontak'], ['Status'], ['Aksi']], d.partner.map(function (p) {
    return [aman(p.perusahaan), aman(p.industri || '—'), aman(p.kontak || '—'), aman(p.statusKemitraan.replace('_', ' ')),
      '<button type="button" class="tombol tautan" data-profil-mitra="' + aman(p.id) + '">Lihat atau ubah profil</button>'];
  }), 'Belum ada perusahaan partner.');
  el('daftarkontrakmanajemen').innerHTML = tabel([['Kontrak'], ['Proyek'], ['Durasi'], ['Sisa'], ['Status'], ['Aksi']], d.kontrak.map(function (k) {
    var id = aman(k.id);
    return [aman(k.nomor) + '<br>' + aman(namaPerusahaan(k.partnerId, d)), aman(k.proyek + ' · ' + k.lokasi),
      masaKontrak(k.mulai, k.sampai), angka(progresKontrak(k).sisaHari) + ' hari', pillKontrak(k),
      '<button type="button" class="tombol tautan" data-lihat-kontrak="' + id + '">Lihat</button>' +
      (k.usulan || !['aktif', 'ditolak', 'draf'].includes(k.status) || statusKontrak(k) === 'berakhir' ? '' :
        ' <button type="button" class="tombol tautan" data-edit-kontrak="' + id + '">Ubah</button>') +
      (bisaHentikanKontrak(k) ? ' <button type="button" class="tombol tautan" data-hentikan-kontrak="' + id + '">Hentikan</button>' : '')];
  }), 'Belum ada kontrak.');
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
