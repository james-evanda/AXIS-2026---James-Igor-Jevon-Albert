// Perlu diproses (admin)
var sesi = wajibLogin('admin');
if (sesi) {
  judulHalaman('Perlu diproses');
  dataKontrak(); // data lama di browser belum punya kontrak
  tampilAntrianAdmin();
  tampilPanelAntrianAdmin();
  pasangPembaruanAntrian('admin', function () { tampilAntrianAdmin(); tampilPanelAntrianAdmin(); });
  pasangTinjauSIO(el('daftarantrianadmin'), sesi.id, selesaiTinjauSIOAntrian);
  el('daftarantrianadmin').addEventListener('click', function (e) {
    var jadwal = e.target.closest('[data-buat-jadwal]');
    if (jadwal) { konfirmasiJadwalAntrian(jadwal.getAttribute('data-buat-jadwal')); return; }
    var teruskan = e.target.closest('[data-teruskan-kerusakan]');
    if (teruskan) { konfirmasiTeruskanKerusakan(teruskan.getAttribute('data-teruskan-kerusakan'), sesi.id, selesaiTinjauKerusakanAntrian); return; }
    var hasil = e.target.closest('[data-hasil-kerusakan]');
    if (hasil) { bukaHasilPerbaikan(hasil.getAttribute('data-hasil-kerusakan'), sesi.id, selesaiTinjauKerusakanAntrian); return; }
    var surat = e.target.closest('[data-surat-izin]');
    if (surat) { bukaSuratIzin(surat.getAttribute('data-surat-izin'), sesi.id); return; }
    var setujui = e.target.closest('[data-setujui-izin]');
    if (setujui) { konfirmasiSetujuiIzin(setujui.getAttribute('data-setujui-izin'), sesi.id, selesaiTinjauIzinAntrian); return; }
    var tolak = e.target.closest('[data-tolak-izin]');
    if (tolak) bukaTolakIzin(tolak.getAttribute('data-tolak-izin'), sesi.id, selesaiTinjauIzinAntrian);
  });
}

function konfirmasiJadwalAntrian(bulan) {
  konfirmasi('Buat jadwal ' + namaBulan(bulan) + '?',
    'Rotasi 5 kerja, 2 libur akan dibuat untuk semua operator. Operator dengan SIO habis tidak dijadwalkan; penempatan mengikuti unit siap pakai. Jadwal yang sudah ada tidak ditimpa.',
    'Buat jadwal', function () {
      var hasil = buatJadwalBulanBerikut(bulan, sesi.id);
      tampilAntrianAdmin();
      tampilPanelAntrianAdmin();
      var tombol = el('daftarantrianadmin').querySelector('[data-buat-jadwal]');
      (tombol || el('judulantrian')).focus();
      kabari(hasil.ok ? 'Jadwal ' + namaBulan(bulan) + ' sudah dibuat.' : hasil.pesan, hasil.ok ? 'sukses' : 'gagal');
    });
}

function selesaiTinjauSIOAntrian(id) {
  tampilAntrianAdmin();
  tampilPanelAntrianAdmin();
  var tombol = Array.from(el('daftarantrianadmin').querySelectorAll('[data-verifikasi-sio]')).find(function (b) {
    return b.getAttribute('data-verifikasi-sio') === id;
  });
  (tombol || el('judulantrian')).focus();
}

function selesaiTinjauKerusakanAntrian(id) {
  tampilAntrianAdmin();
  tampilPanelAntrianAdmin();
  var tombol = Array.from(el('daftarantrianadmin').querySelectorAll('[data-teruskan-kerusakan], [data-hasil-kerusakan]')).find(function (b) {
    return b.getAttribute('data-teruskan-kerusakan') === id || b.getAttribute('data-hasil-kerusakan') === id;
  });
  (tombol || el('judulantrian')).focus();
}

function selesaiTinjauIzinAntrian(id) {
  tampilAntrianAdmin();
  tampilPanelAntrianAdmin();
  var tombol = Array.from(el('daftarantrianadmin').querySelectorAll('[data-setujui-izin]')).find(function (b) {
    return b.getAttribute('data-setujui-izin') === id;
  });
  (tombol || el('judulantrian')).focus();
}

function tampilPanelAntrianAdmin() {
  try {
    var data = ambilData(), hari = hariIni(), armada = ringkasanArmada();
    tampilLapanganPagi();
    tampilGrafikKehadiran();
    el('judularmadaantrian').textContent = 'Armada · ' + armada.total + ' unit';
    ['siap', 'diperbaiki', 'rusak', 'mati'].forEach(function (status) {
      el('antrianarmada' + status).textContent = armada[status];
    });
    el('kosongarmadaantrian').hidden = armada.total > 0;
    var batas = data.kebijakan.peringatanSIO;
    var segera = data.operator.filter(function (op) {
      var sisa = selisihHari(hari, op.sio.sampai);
      return sisa >= 0 && sisa <= batas;
    }).sort(function (a, b) {
      return a.sio.sampai < b.sio.sampai ? -1 : a.sio.sampai > b.sio.sampai ? 1 : a.id.localeCompare(b.id);
    });
    el('judulsioantrian').textContent = 'SIO habis dalam ' + batas + ' hari';
    el('daftarsioantrian').textContent = segera.length ? segera.map(function (op) {
      return op.nama + ' (' + tglLengkap(op.sio.sampai) + ')';
    }).join(', ') + '.' : 'Tidak ada SIO yang akan habis dalam ' + batas + ' hari.';
    el('grafikantrian').hidden = false;
    el('panelantrian').hidden = false;
    el('galatpanelantrian').hidden = true;
  } catch (err) {
    el('grafikantrian').hidden = true;
    el('panelantrian').hidden = true;
    el('galatpanelantrian').textContent = 'Ringkasan operasional tidak dapat ditampilkan. Muat ulang halaman untuk mencoba lagi.';
    el('galatpanelantrian').hidden = false;
  }
}

function tampilAntrianAdmin() {
  var hari = hariIni();
  el('tanggalantrian').textContent = tglPanjang(hari);
  try {
    var data = ambilData(), daftar = hitungAntrianAdmin(data, hari);
    var kartu = daftar.map(function (item) { return kartuAntrianAdmin(item, data); }).join('');
    pasangAtasKantor('admin', 'perlu-diproses');
    el('judulantrian').textContent = daftar.length + ' hal menunggu keputusanmu';
    el('daftarantrianadmin').innerHTML = kartu;
    el('daftarantrianadmin').hidden = daftar.length === 0;
    el('kosongantrian').hidden = daftar.length > 0;
    el('galatantrian').hidden = true;
  } catch (err) {
    el('judulantrian').textContent = 'Perlu diproses';
    el('daftarantrianadmin').innerHTML = '';
    el('daftarantrianadmin').hidden = true;
    el('kosongantrian').hidden = true;
    el('galatantrian').textContent = 'Antrian tidak dapat ditampilkan. Muat ulang halaman untuk mencoba lagi.';
    el('galatantrian').hidden = false;
  }
}

// Izin dan kerusakan memakai dialog bersama; fitur lain membuka halaman yang sudah ada.
function kartuAntrianAdmin(item, data) {
  var warna, kategori, judul, detail, link, label, tombol, kelasTombol = 'kedua';
  function namaOperator(id) {
    var op = data.operator.find(function (o) { return o.id === id; });
    return op ? op.nama : 'Operator ' + id;
  }
  if (item.jenis === 'kerusakan') {
    var laporan = data.kerusakan.find(function (l) { return l.id === item.recordId; });
    var baru = laporan.status === 'dilaporkan';
    warna = baru ? 'merah' : 'biru';
    kategori = baru ? 'Kerusakan baru · ' + tglLengkap(laporan.tanggal) : 'Perbaikan diperintahkan Manajemen';
    var temuan = (laporan.temuan || []).map(function (t) { return t.ket || t.item; }).join(' ');
    judul = laporan.unitId + ' · ' + (baru ? temuan || 'Laporan kerusakan' : laporan.instruksi || temuan || 'Perbaikan alat');
    detail = baru ? 'Dilaporkan ' + namaOperator(laporan.opId) + '. Laporan ' + laporan.id + '.' :
      'Prioritas ' + (laporan.prioritas || 'belum ditentukan') + '. Ajukan hasil setelah perbaikan dan pengujian selesai.';
    link = 'armada.html#daftarlaporanarmada';
    label = 'Lihat laporan';
    var namaLaporan = laporan.id + ' · ' + laporan.unitId;
    tombol = (baru && laporan.foto ? '<button type="button" class="tombol kedua" data-foto-kerusakan="' + aman(laporan.id) +
      '" aria-haspopup="dialog" aria-label="Lihat foto laporan ' + aman(namaLaporan) + '">Lihat foto</button>' : '') +
      '<button type="button" class="tombol utama" ' + (baru ? 'data-teruskan-kerusakan' : 'data-hasil-kerusakan') + '="' + aman(laporan.id) +
      '" aria-haspopup="dialog" aria-label="' + aman((baru ? 'Teruskan ke Manajemen' : 'Tandai selesai') + ': ' + namaLaporan) + '">' +
      (baru ? 'Teruskan ke Manajemen' : 'Tandai selesai') + '</button>';
  } else if (item.jenis === 'izin') {
    var izin = data.izin.find(function (i) { return i.id === item.recordId; });
    var sakit = izin.jenis === 'sakit';
    warna = sakit ? 'ungu' : 'oranye';
    kategori = 'Izin ' + (sakit ? 'sakit' : 'pribadi') + ' · ' +
      (izin.mulai === hariIni() && izin.sampai === izin.mulai ? 'hari ini' : rentangTgl(izin.mulai, izin.sampai)) +
      ' (' + izin.hari + ' hari)';
    judul = namaOperator(izin.opId) + ' · ' + izin.alasan;
    detail = sakit ? (izin.surat ? 'Surat dokter terlampir.' : 'Surat dokter belum tersedia.') + ' Tidak memotong jatah izin.' :
      'Pengajuan menunggu persetujuan. Izin pribadi yang disetujui memakai jatah tahunan.';
    link = 'izin.html#daftarizinadmin';
    label = 'Lihat pengajuan';
    var nama = namaOperator(izin.opId) + ' · ' + izin.id;
    tombol = (sakit && izin.surat ? '<button type="button" class="tombol kedua" data-surat-izin="' + aman(izin.id) +
      '" aria-haspopup="dialog" aria-label="Lihat surat dokter ' + aman(nama) + '">Surat dokter</button>' : '') +
      '<button type="button" class="tombol kedua" data-tolak-izin="' + aman(izin.id) +
      '" aria-haspopup="dialog" aria-label="Tolak izin ' + aman(nama) + '">Tolak</button>' +
      '<button type="button" class="tombol utama" data-setujui-izin="' + aman(izin.id) +
      '" aria-haspopup="dialog" aria-label="Setujui izin ' + aman(nama) + '">Setujui</button>';
  } else if (item.jenis === 'sio') {
    var ajuan = data.ajuanSIO.find(function (a) { return a.id === item.recordId; });
    warna = 'biru';
    kategori = 'SIO baru diunggah';
    judul = namaOperator(ajuan.opId) + ' · ' + ajuan.nomor;
    detail = 'SIO baru berlaku sampai ' + tglLengkap(ajuan.sampai) + '. Menunggu verifikasi dokumen.';
    link = 'sio.html#judulantriansio';
    label = 'Lihat pengajuan SIO';
    tombol = tombolTinjauSIO(ajuan, namaOperator(ajuan.opId));
  } else if (item.jenis === 'gaji') {
    var gaji = data.gaji.find(function (g) { return g.bulan === item.recordId; });
    var rekap = gaji || hitungGajiBulan(item.recordId, data, hariIni());
    var status = { dihitung: 'siap diperiksa', ditolak: 'perlu direvisi', disetujui: 'menunggu pembayaran' };
    warna = 'hitam';
    kategori = 'Gaji';
    judul = 'Gaji ' + namaBulan(item.recordId) + ' ' + status[item.status];
    detail = 'Total ' + rupiah(rekap.total) + ' untuk ' + rekap.jumlahOperator + ' operator. ' +
      (item.status === 'ditolak' ? 'Catatan Manajemen: ' + (gaji.catatan || 'Lihat rincian pengajuan.') : 'Periksa rincian pada halaman Gaji.');
    link = 'gaji.html?bulan=' + encodeURIComponent(item.recordId);
    label = { dihitung: 'Periksa & ajukan', ditolak: 'Periksa revisi', disetujui: 'Periksa pembayaran' }[item.status];
    kelasTombol = 'utama';
  } else if (item.jenis === 'jadwal') {
    warna = 'abu';
    kategori = 'Jadwal';
    judul = 'Jadwal ' + namaBulan(item.recordId) + ' belum dibuat';
    detail = 'Rotasi 5 kerja, 2 libur. Penjadwalan mengikuti masa berlaku SIO dan ketersediaan unit.';
    link = 'jadwal.html?bulan=' + encodeURIComponent(item.recordId);
    label = 'Lihat jadwal';
    tombol = '<button type="button" class="tombol utama" data-buat-jadwal="' + aman(item.recordId) +
      '" aria-haspopup="dialog" aria-label="Buat jadwal ' + aman(namaBulan(item.recordId)) + '">Buat jadwal</button>';
  }
  if (item.jenis === 'laporan') { // laporan harian ke partner, recordId = kontrak|tanggal
    var bagian = item.recordId.split('|'), ditolak = item.status === 'ditolak';
    var kontrak = data.kontrak.find(function (k) { return k.id === bagian[0]; });
    warna = ditolak ? 'merah' : 'biru';
    kategori = (ditolak ? 'Laporan ditolak partner · ' : 'Laporan harian belum dikirim · ') + tglLengkap(bagian[1]);
    judul = namaPerusahaan(kontrak.partnerId, data) + ' · ' + kontrak.proyek;
    detail = ditolak ? data.laporanHarian.find(function (l) { return l.kontrakId === bagian[0] && l.tanggal === bagian[1]; }).catatan :
      'Cocokkan orang dan alat di ' + kontrak.lokasi + ' dengan kontrak, lalu kirim ke partner.';
    link = 'kontrak.html?kirim=' + encodeURIComponent(item.recordId);
    label = ditolak ? 'Perbaiki' : 'Periksa & kirim';
    kelasTombol = 'utama';
  }
  return kartuAntrian({
    warna: warna, kategori: kategori, judul: aman(judul), detail: detail,
    tombol: tombol || '<a class="tombol ' + kelasTombol + '" href="' + aman(link) + '" aria-label="' + aman(label + ': ' + judul) + '">' + aman(label) + '</a>'
  });
}
