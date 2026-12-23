// Persetujuan (manajemen)
var sesi = wajibLogin('manajemen');
var gajiDitinjau = {};
if (sesi) {
  dataKontrak(); // data lama di browser belum punya kontrak
  pasangAtasKantor('manajemen', 'persetujuan');
  judulHalaman('Persetujuan');
  pasangTinjauKerusakanManajemen(el('daftarpersetujuankerusakan'), sesi.id, selesaiTinjauKerusakanPersetujuan);
  el('daftarpersetujuangaji').addEventListener('click', function (e) {
    var tombol = e.target.closest('[data-setujui-gaji]');
    if (tombol) { konfirmasiSetujuiGaji(tombol.getAttribute('data-setujui-gaji')); return; }
    var tolak = e.target.closest('[data-tolak-gaji]');
    if (tolak) bukaTolakGaji(tolak.getAttribute('data-tolak-gaji'));
  });
  el('daftarpersetujuankontrak').addEventListener('click', function (e) {
    var tinjau = e.target.closest('[data-tinjau-kontrak]');
    if (tinjau) tinjauKontrak(tinjau.dataset.tinjauKontrak, function () {
      tampilPersetujuan();
      pasangAtasKantor('manajemen', 'persetujuan');
      el('judulpersetujuan').focus();
    });
  });
  tampilPersetujuan();
  pasangPembaruanAntrian('manajemen', function () { tampilPersetujuan(); pasangAtasKantor('manajemen', 'persetujuan'); });
}

function selesaiTinjauKerusakanPersetujuan(id) {
  tampilPersetujuan();
  pasangAtasKantor('manajemen', 'persetujuan');
  var tombol = Array.from(el('daftarpersetujuankerusakan').querySelectorAll('[data-perbaiki-kerusakan], [data-setujui-kerusakan]')).find(function (b) {
    return b.getAttribute('data-perbaiki-kerusakan') === id || b.getAttribute('data-setujui-kerusakan') === id;
  });
  (tombol || el('judulpersetujuan')).focus();
}

function tampilPersetujuan() {
  var data = ambilData(), antrian = hitungAntrianManajemen(data);
  el('tanggalpersetujuan').textContent = tglPanjang(hariIni());
  var selisih = antrian.filter(function (item) { return item.jenis === 'selisih-kontrak'; });
  el('judulpersetujuan').textContent = (antrian.length - selisih.length) + ' keputusan menunggumu' +
    (selisih.length ? ' · ' + selisih.length + ' laporan tidak sesuai' : '');
  el('kosongpersetujuan').hidden = antrian.length > 0;
  var kerusakan = antrian.filter(function (item) { return item.jenis === 'kerusakan'; });
  el('bagianpersetujuankerusakan').hidden = kerusakan.length === 0;
  el('daftarpersetujuankerusakan').innerHTML = kerusakan.map(function (item) {
    return kartuPersetujuanKerusakan(item, data);
  }).join('');
  var kontrak = kontrakMenunggu(data, antrian);
  el('bagianpersetujuankontrak').hidden = kontrak.length === 0;
  el('daftarpersetujuankontrak').innerHTML = kontrak.map(kartuTinjauKontrak).join('');
  el('bagianpersetujuanselisih').hidden = selisih.length === 0;
  el('daftarpersetujuanselisih').innerHTML = selisih.map(function (item) {
    return kartuSelisihKontrak(item.laporan, '<a class="tombol kedua" href="kontrak.html?laporan=' +
      encodeURIComponent(item.recordId) + '">Lihat laporan</a>');
  }).join('');
  var absensi = antrian.filter(function (item) { return item.jenis === 'selisih-absensi'; });
  el('bagianpersetujuanabsensi').hidden = absensi.length === 0;
  el('daftarpersetujuanabsensi').innerHTML = absensi.map(function (item) {
    var v = item.keputusan, op = data.operator.find(function (o) { return o.id === v.opId; });
    return kartuAntrian({
      warna: 'merah', kategori: v.status === 'ditolak' ? 'Absensi ditolak Partner' : 'Absensi perlu ditinjau',
      judul: aman(op ? op.nama + ' · ' + op.id : v.opId),
      detail: item.proyek + ' · ' + tglLengkap(v.tanggal) + ' · ' + v.jamAbsen + (v.catatan ? ' · ' + v.catatan : ''),
      tombol: '<a class="tombol utama" href="' + tautanSelisihAbsensi(item) + '">Tinjau absensi</a>'
    });
  }).join('');
  tampilPersetujuanGaji();
}

// Aksi memakai dialog dan validasi yang sama dengan halaman Kerusakan alat.
function kartuPersetujuanKerusakan(item, data) {
  var laporan = data.kerusakan.find(function (l) { return l.id === item.recordId; });
  var verifikasi = laporan.status === 'verifikasi';
  var op = data.operator.find(function (o) { return o.id === laporan.opId; });
  var temuan = (laporan.temuan || []).map(function (t) { return t.ket || t.item; }).join(' ');
  var judul = laporan.unitId + ' · ' + (verifikasi ? laporan.hasil || 'Hasil perbaikan menunggu verifikasi' : temuan || 'Laporan kerusakan');
  var detail = verifikasi ? 'Biaya ' + rupiah(laporan.biaya) + '. Hasil menunggu verifikasi Manajemen.' :
    'Dilaporkan ' + (op ? op.nama : laporan.opId) + '. Laporan ' + laporan.id + ' diteruskan Admin untuk keputusan perbaikan.';
  var nama = laporan.id + ' · ' + laporan.unitId;
  var tombol = tombolBuktiPerbaikan(laporan) + (verifikasi ? '<button type="button" class="tombol kedua" data-kembalikan-kerusakan="' + aman(laporan.id) +
    '" aria-haspopup="dialog" aria-label="Kembalikan hasil ' + aman(nama) + '">Kembalikan</button>' +
    '<button type="button" class="tombol utama" data-setujui-kerusakan="' + aman(laporan.id) +
    '" aria-haspopup="dialog" aria-label="Setujui hasil ' + aman(nama) + '">Setujui hasil</button>' :
    '<button type="button" class="tombol utama" data-perbaiki-kerusakan="' + aman(laporan.id) +
    '" aria-haspopup="dialog" aria-label="Perintahkan perbaikan ' + aman(nama) + '">Perintahkan perbaikan</button>');
  return kartuAntrian({
    warna: verifikasi ? 'biru' : 'merah',
    kategori: verifikasi ? 'Perbaikan selesai · menunggu verifikasimu' : 'Kerusakan diteruskan Admin · ' + tglLengkap(laporan.tanggal),
    judul: aman(judul), detail: detail,
    tombol: tombol
  });
}

function tampilPersetujuanGaji() {
  var daftar = el('daftarpersetujuangaji');
  daftar.replaceChildren();
  gajiDitinjau = {};
  var pengajuan = ambilData().gaji.filter(function (g) { return g.status === 'diajukan'; }).slice().sort(function (a, b) { return (a.diajukan || 0) - (b.diajukan || 0); });
  el('jumlahpersetujuangaji').textContent = pengajuan.length + ' pengajuan gaji menunggu persetujuan.';
  el('bagianpersetujuangaji').hidden = pengajuan.length === 0;
  if (!pengajuan.length) return;
  pengajuan.forEach(function (g, i) {
    var kartu = document.createElement('article');
    kartu.className = 'kartu gajiadmin';
    kartu.setAttribute('aria-label', 'Pengajuan gaji ' + g.bulan);
    daftar.appendChild(kartu);
    try {
      periksaRekapGaji(g);
      if (!g.jumlahOperator || !g.lengkap || !g.selesai || g.bulan >= bulanDari(hariIni()) || !Array.isArray(g.riwayat)) throw new Error('Pengajuan belum lengkap atau bulan belum berakhir.');
      if (pengajuan.filter(function (lain) { return lain.bulan === g.bulan; }).length !== 1) throw new Error('Ada pengajuan gaji duplikat untuk bulan ini.');
      var petunjuk = 'kebijakanpersetujuangaji' + i, k = g.kebijakan, r = g.ringkasan;
      kartu.innerHTML = '<div class="kepalakartu"><div><h3>Gaji ' + aman(namaBulan(g.bulan)) + '</h3>' +
        '<p class="petunjuk">Diajukan ' + aman(g.diajukanOleh ? g.diajukanOleh.nama : 'Admin') +
        (Number.isFinite(g.diajukan) && Number.isFinite(new Date(g.diajukan).getTime()) ? ', ' + aman(waktu(g.diajukan)) : '') + '</p>' +
        '<p><b>' + aman(rupiah(g.total)) + '</b> untuk ' + aman(g.jumlahOperator) + ' operator</p></div>' +
        '<div class="aksipersetujuangaji"><button type="button" class="tombol kedua" data-tolak-gaji="' + aman(g.bulan) + '" aria-haspopup="dialog" aria-label="Tolak gaji ' + aman(namaBulan(g.bulan)) + ' dengan catatan">Tolak dengan catatan</button>' +
        '<button type="button" class="tombol utama" data-setujui-gaji="' + aman(g.bulan) + '" aria-haspopup="dialog" aria-label="Setujui gaji ' + aman(namaBulan(g.bulan)) + '">Setujui gaji</button></div></div>' +
        '<dl class="angkagaji"><div><dt>Upah hari biasa</dt><dd>' + aman(rupiah(r.upahPokok)) + '</dd></div>' +
        '<div><dt>Lembur (×' + aman(String(k.pengaliLembur).replace('.', ',')) + ')</dt><dd>' + aman(rupiah(r.lembur)) + '</dd></div>' +
        '<div><dt>Potongan terlambat (' + aman(k.potonganTelat) + '%)</dt><dd>' + aman(rupiah(-r.potongan)) + '</dd></div>' +
        '<div><dt>Hari tidak dibayar</dt><dd>' + aman(r.tidakMasuk) + ' hari</dd></div>' +
        (k.sakitDibayar ? '<div><dt>Upah sakit</dt><dd>' + aman(rupiah(r.upahSakit)) + '</dd></div>' : '') + '</dl>' +
        '<p class="petunjuk kebijakangaji" id="' + petunjuk + '">Tarif umum ' + aman(rupiah(k.upahHarian)) + ' · Sakit ' + (k.sakitDibayar ? 'dibayar sesuai upah dasar' : 'tidak dibayar') + '. Angka berasal dari pengajuan tersimpan.</p>' +
        '<div class="pratinjaugajimanajemen"></div><details class="rincianpersetujuangaji"><summary>Lihat rincian ' + aman(g.jumlahOperator) + ' operator</summary><div class="tabelpersetujuangaji"></div></details>';
      tampilTabelGaji(g, kartu.querySelector('.pratinjaugajimanajemen'), { ringkas: true, petunjuk: petunjuk });
      tampilTabelGaji(g, kartu.querySelector('.tabelpersetujuangaji'), { petunjuk: petunjuk });
      gajiDitinjau[g.bulan] = JSON.stringify(g);
    } catch (err) {
      var pesan = document.createElement('p');
      pesan.className = 'isikartu';
      pesan.setAttribute('role', 'status');
      pesan.textContent = 'Pengajuan ' + g.bulan + ' belum dapat ditinjau: ' + err.message;
      kartu.replaceChildren(pesan);
    }
  });
}

function bukaTolakGaji(bulan) {
  var g = ambilData().gaji.find(function (item) { return item.bulan === bulan; }), ditinjau = gajiDitinjau[bulan];
  if (!g || !ditinjau) return;
  bukaModal('Tolak pengajuan gaji?', '<p class="teksbantu">Gaji ' + aman(namaBulan(bulan)) + ': ' + aman(rupiah(g.total)) + ' untuk ' + aman(g.jumlahOperator) +
    ' operator. Catatan akan terlihat oleh Admin dan operator. Angka yang diajukan tetap disimpan.</p>' +
    '<form id="formtolakgaji" novalidate><div class="isian"><label for="catatantolakgaji">Catatan penolakan <span class="wajib">*</span></label>' +
    '<textarea id="catatantolakgaji" name="catatan" rows="4" required minlength="5" autofocus aria-describedby="petunjuktolakgaji salahtolakgaji"></textarea>' +
    '<p class="petunjuk" id="petunjuktolakgaji">Minimal 5 karakter. Jelaskan bagian yang perlu diperiksa atau diperbaiki.</p><p class="pesansalah" id="salahtolakgaji"></p></div>' +
    '<p class="pesansalah" id="gagaltolakgaji" role="alert"></p></form>',
    '<button type="button" class="tombol kedua" onclick="tutupModal()">Batal</button><button type="submit" form="formtolakgaji" class="tombol bahaya" id="simpantolakgaji">Tolak pengajuan</button>');
  var form = el('formtolakgaji'), mengirim = false;
  var aturan = { catatan: function (nilai) { return nilai.length < 5 ? 'Tulis catatan penolakan minimal 5 karakter.' : ''; } };
  pantauForm(form, aturan);
  form.addEventListener('input', function () { el('gagaltolakgaji').textContent = ''; });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (mengirim || !cekForm(form, aturan)) return;
    mengirim = true;
    el('simpantolakgaji').disabled = true;
    try { tolakGajiBulan(bulan, sesi.id, ditinjau, form.elements.catatan.value); }
    catch (err) {
      if (err.gajiBerubah) {
        tutupModal();
        tampilPersetujuan();
        pasangAtasKantor('manajemen', 'persetujuan');
        el('judulpersetujuan').focus();
        kabari(err.message, 'gagal');
      } else {
        el('gagaltolakgaji').textContent = err.message;
        mengirim = false;
        el('simpantolakgaji').disabled = false;
      }
      return;
    }
    tutupModal();
    tampilPersetujuan();
    pasangAtasKantor('manajemen', 'persetujuan');
    el('judulpersetujuan').focus();
    kabari('Gaji ' + namaBulan(bulan) + ' dikembalikan dengan catatan.', 'sukses');
  });
}

function konfirmasiSetujuiGaji(bulan) {
  var g = ambilData().gaji.find(function (item) { return item.bulan === bulan; }), ditinjau = gajiDitinjau[bulan];
  if (!g || !ditinjau) return;
  konfirmasi('Setujui pengajuan gaji?', 'Gaji ' + aman(namaBulan(bulan)) + ': ' + aman(rupiah(g.total)) + ' untuk ' + aman(g.jumlahOperator) +
    ' operator. Persetujuan memakai angka yang diajukan Admin. Pembayaran tetap dicatat oleh Admin setelah disetujui.', 'Setujui gaji', function () {
    var pesan, gagal = false;
    try { setujuiGajiBulan(bulan, sesi.id, ditinjau); pesan = 'Gaji ' + namaBulan(bulan) + ' disetujui. Menunggu pembayaran oleh Admin.'; }
    catch (err) { pesan = err.message; gagal = true; }
    tampilPersetujuan();
    pasangAtasKantor('manajemen', 'persetujuan');
    var tombol = Array.from(el('daftarpersetujuangaji').querySelectorAll('[data-setujui-gaji]')).find(function (b) { return b.getAttribute('data-setujui-gaji') === bulan; });
    if (tombol) tombol.focus();
    else { el('judulpersetujuan').focus(); }
    kabari(pesan, gagal ? 'gagal' : 'sukses');
  });
}
