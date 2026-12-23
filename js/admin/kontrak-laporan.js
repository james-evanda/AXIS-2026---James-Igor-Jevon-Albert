// kirim laporan harian ke partner (admin): pilih orang dan alat yang ada di lokasi
var laporanDisusun = null;

function kartuLaporanHari(k) {
  var hari = hariIni(), l = laporanPada(k.id, hari), r = rancangLaporan(k, hari), isi;
  var ada = l ? bandingkanLaporan(l.orang, l.alat, l.kebutuhan) :
    bandingkanLaporan(r.orang.filter(function (o) { return o.pilih; }), r.alat.filter(function (a) { return a.pilih; }), k.kebutuhan);
  var nama = namaPerusahaan(k.partnerId);
  isi = tabelBanding(ada);
  if (l && l.catatan) isi += '<div class="catatan merah">' + ikon('awas', 18) + '<p><b>Ditolak partner</b>' + aman(l.catatan) + '</p></div>';
  if (!l && !r.orang.length) isi += '<p class="petunjuk">Belum ada yang absen di lokasi ini hari ini.</p>';
  var bisa = l ? l.status === 'ditolak' : r.orang.length > 0;
  isi += '<div class="aksitabel">' + (l ? '<button type="button" class="tombol kedua" onclick="lihatLaporan(\'' + l.id + '\')" aria-haspopup="dialog">Lihat laporan</button>' : '') +
    (bisa ? '<button type="button" class="tombol utama" data-kirim="' + k.id + '|' + hari + '" aria-haspopup="dialog" aria-label="' + aman((l ? 'Perbaiki dan kirim ulang' : 'Periksa dan kirim') + ' ke ' + nama) + '">' + (l ? 'Perbaiki' : 'Periksa & kirim') + '</button>' : '') + '</div>';
  return '<article class="kartu" aria-label="Laporan hari ini ' + aman(nama) + '"><div class="kepalakartu"><div><h3>' + aman(nama) + '</h3><p class="teksbantu">' + aman(k.lokasi) + '</p></div>' + pillLaporan(l && l.status) + '</div><div class="isikartu">' + isi + '</div></article>';
}

// laporan hari-hari sebelumnya yang masih ditolak
function tampilPerluPerbaikan() {
  var hari = hariIni();
  var d = dataKontrak();
  var daftar = d.laporanHarian.filter(function (l) {
    var k = d.kontrak.find(function (x) { return x.id === l.kontrakId; });
    return l.status === 'ditolak' && l.tanggal !== hari && k && kontrakJalan(k, l.tanggal);
  });
  el('kartuperbaikan').hidden = !daftar.length;
  el('daftarperbaikan').innerHTML = daftar.map(function (l) {
    var k = cariKontrak(l.kontrakId);
    return kartuAntrian({
      warna: 'merah', kategori: 'Ditolak · ' + tglLengkap(l.tanggal), judul: aman(namaPerusahaan(k.partnerId)), detail: l.catatan,
      tombol: '<button type="button" class="tombol kedua" onclick="lihatLaporan(\'' + l.id + '\')" aria-haspopup="dialog">Lihat</button>' +
        '<button type="button" class="tombol utama" data-kirim="' + l.kontrakId + '|' + l.tanggal + '" aria-haspopup="dialog" aria-label="Perbaiki laporan ' + aman(tglLengkap(l.tanggal)) + '">Perbaiki</button>'
    });
  }).join('');
}

function bukaKirimLaporan(kontrakId, tgl) {
  var k = cariKontrak(kontrakId), lama = laporanPada(kontrakId, tgl);
  if (!k || !kontrakJalan(k, tgl)) { kabari('Kontrak ini tidak berjalan di tanggal itu.', 'gagal'); return; }
  if (lama && lama.status !== 'ditolak') { kabari('Laporan ini sudah dikirim ke partner.', 'info'); return; }
  var r = rancangLaporan(k, tgl);
  if (!r.orang.length) { kabari('Belum ada yang absen di lokasi ini.', 'gagal'); return; }
  laporanDisusun = { kontrak: k, tgl: tgl, rancangan: r, lama: lama };

  // kirim ulang: mulai dari pilihan lama, yang ditandai "tidak ada" dilepas
  function dipilih(daftarLama, kunci, id, bawaan) {
    if (!lama) return bawaan;
    var x = daftarLama.find(function (y) { return y[kunci] === id; });
    return !!x && x.cek !== 'tidak';
  }
  function ditandaiTidak(daftarLama, kunci, id) {
    return lama && daftarLama.some(function (y) { return y[kunci] === id && y.cek === 'tidak'; });
  }
  function baris(jenis, id, nama, ket, centang, tidak, mono) {
    return '<label><input type="checkbox" name="' + jenis + '" value="' + id + '"' + (centang ? ' checked' : '') + '><span><b' + (mono ? ' class="mono"' : '') + '>' + aman(nama) + '</b><small>' + aman(ket) + '</small></span>' +
      (tidak ? '<span class="pill merah">Kata partner tidak ada</span>' : '') + '</label>';
  }
  var isi = '<form id="formlaporan" novalidate class="tumpuk">' +
    (lama ? '<div class="catatan merah">' + ikon('awas', 18) + '<p><b>Alasan partner</b>' + aman(lama.catatan) + '</p></div>' : '') +
    '<p class="teksbantu">Yang muncul di sini cuma orang yang absen di ' + aman(k.lokasi) + ' dan unit di jadwalnya. Permintaan kontrak: ' + aman(teksKebutuhan(k.kebutuhan)) + '.</p>' +
    '<div id="bandingkirim" aria-live="polite"></div>' +
    '<div class="duadaftar">' +
    '<fieldset class="pilihkirim"><legend>Orang</legend>' + r.orang.map(function (o) {
      return baris('orang', o.opId, cariOperator(o.opId).nama, namaJenis(o.jenis) + ' · ' + (o.unitId || 'tanpa unit') + ' · absen ' + o.jam,
        dipilih(lama && lama.orang, 'opId', o.opId, o.pilih), ditandaiTidak(lama && lama.orang, 'opId', o.opId));
    }).join('') + '</fieldset>' +
    '<fieldset class="pilihkirim"><legend>Alat</legend>' + (r.alat.map(function (a) {
      return baris('alat', a.unitId, a.unitId, namaJenis(a.jenis), dipilih(lama && lama.alat, 'unitId', a.unitId, a.pilih), ditandaiTidak(lama && lama.alat, 'unitId', a.unitId), true);
    }).join('') || '<p class="kosong">Tidak ada unit siap.</p>') + '</fieldset></div>' +
    (lama ? '<div class="isian"><label for="penjelasanlaporan">Penjelasan perbaikan <span class="wajib">*</span></label><textarea id="penjelasanlaporan" name="penjelasan" rows="2" placeholder="Contoh: Diganti Rahmat Lubis dengan DT-04." aria-describedby="salahpenjelasan"></textarea><p class="pesansalah" id="salahpenjelasan"></p></div>' : '') +
    '<p class="pesansalah" id="salahlaporan" role="alert"></p></form>';
  bukaModal((lama ? 'Perbaiki laporan ' : 'Kirim laporan ') + tglLengkap(tgl) + ' · ' + namaPerusahaan(k.partnerId), isi,
    '<button type="button" class="tombol kedua" onclick="tutupModal()">Batal</button><button type="submit" form="formlaporan" class="tombol utama">Kirim ke partner</button>', true);
  var form = el('formlaporan');
  form.addEventListener('change', tampilBandingKirim);
  form.addEventListener('submit', simpanKirimLaporan);
  if (lama) pantauForm(form, aturanLaporan);
  tampilBandingKirim();
}

var aturanLaporan = { penjelasan: function (v) { return v.length < 5 ? 'Tulis apa yang diperbaiki, minimal 5 huruf.' : ''; } };

function pilihanLaporan() {
  function ambil(nama) {
    return Array.prototype.map.call(document.querySelectorAll('#formlaporan input[name=' + nama + ']:checked'), function (x) { return x.value; });
  }
  return { orang: ambil('orang'), alat: ambil('alat') };
}

function tampilBandingKirim() {
  var p = pilihanLaporan(), r = laporanDisusun.rancangan;
  el('bandingkirim').innerHTML = tabelBanding(bandingkanLaporan(
    r.orang.filter(function (o) { return p.orang.indexOf(o.opId) >= 0; }),
    r.alat.filter(function (a) { return p.alat.indexOf(a.unitId) >= 0; }), laporanDisusun.kontrak.kebutuhan));
}

function simpanKirimLaporan(e) {
  e.preventDefault();
  var form = el('formlaporan'), l = laporanDisusun;
  if (l.lama && !cekForm(form, aturanLaporan)) return;
  var hasil = kirimLaporan(l.kontrak.id, l.tgl, pilihanLaporan(), l.lama ? form.elements.penjelasan.value : '');
  if (!hasil.ok) { el('salahlaporan').textContent = hasil.pesan; return; }
  tutupModal(true);
  kabari('Laporan ' + tglLengkap(l.tgl) + ' dikirim ke ' + namaPerusahaan(l.kontrak.partnerId) + '.');
  tampilHalamanKontrak();
  el('judulkontrak').focus();
}
