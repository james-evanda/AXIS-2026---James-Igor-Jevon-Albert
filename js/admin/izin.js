// Persetujuan izin (admin)
var sesi = wajibLogin('admin');
var tampilanIzinAdmin = 'menunggu';
if (sesi) {
  pasangAtasKantor('admin', 'izin');
  judulHalaman('Persetujuan izin');
  ['menunggu', 'disetujui', 'ditolak', 'semua'].forEach(function (status) {
    el('tabizin' + status).addEventListener('click', function () {
      tampilanIzinAdmin = status;
      tampilIzinAdmin();
    });
  });
  el('daftarizinadmin').addEventListener('click', function (e) {
    var tombol = e.target.closest('[data-surat-izin]');
    if (tombol) { bukaSuratIzin(tombol.getAttribute('data-surat-izin')); return; }
    var setujui = e.target.closest('[data-setujui-izin]');
    if (setujui) { konfirmasiSetujuiIzin(setujui.getAttribute('data-setujui-izin')); return; }
    var tolak = e.target.closest('[data-tolak-izin]');
    if (tolak) bukaTolakIzin(tolak.getAttribute('data-tolak-izin'));
  });
  tampilIzinAdmin();
}

function tampilIzinAdmin() {
  var d = ambilData(), label = { menunggu: 'Menunggu', disetujui: 'Disetujui', ditolak: 'Ditolak', semua: 'Semua' };
  el('petunjukizinadmin').textContent = 'Izin pribadi memakai jatah ' + d.kebijakan.jatahIzin + ' hari per tahun dan diajukan minimal H-1. Izin sakit wajib surat dokter dan tidak memakai jatah.';
  Object.keys(label).forEach(function (status) {
    el('jumlahizin' + status).textContent = status === 'semua' ? d.izin.length : d.izin.filter(function (izin) { return izin.status === status; }).length;
    el('tabizin' + status).setAttribute('aria-pressed', String(status === tampilanIzinAdmin));
  });
  var pengajuan = d.izin.filter(function (izin) { return tampilanIzinAdmin === 'semua' || izin.status === tampilanIzinAdmin; }).sort(function (a, b) {
    // Antrian menunggu: yang lebih dulu diajukan lebih dulu tampil. Riwayat: terbaru dulu.
    return tampilanIzinAdmin === 'menunggu' ? (a.dibuat || 0) - (b.dibuat || 0) : (b.dibuat || 0) - (a.dibuat || 0);
  });
  var kolom = [['Operator'], ['Jenis'], ['Tanggal'], ['Alasan'], ['Lampiran'], ['Jatah'], ['Status'], ['Aksi']];
  var baris = pengajuan.map(function (izin) {
    var op = cariOperator(izin.opId), sakit = izin.jenis === 'sakit';
    var tanggal = '<time datetime="' + aman(izin.mulai) + '">' + aman(tglLengkap(izin.mulai)) + '</time>' +
      (izin.sampai !== izin.mulai ? ' s.d. <time datetime="' + aman(izin.sampai) + '">' + aman(tglLengkap(izin.sampai)) + '</time>' : '');
    var tahun = izin.mulai.slice(0, 4), jatah = jatahIzin(izin.opId, tahun);
    return [
      '<span class="orang"><b>' + aman(op ? op.nama : 'Operator tidak ditemukan') + '</b><small>' + aman(izin.opId) +
        (op ? ' · ' + aman(namaJenis(op.jenis)) : '') + '</small></span>',
      pill(sakit ? 'sakit' : 'izin', sakit ? 'Sakit' : 'Pribadi'),
      '<span>' + tanggal + '<small class="rincianizinadmin">' + aman(izin.hari) + ' hari</small></span>',
      '<span class="alasanizinadmin">' + aman(izin.alasan) +
        (izin.status === 'ditolak' ? '<small class="penolakanizinadmin">Alasan penolakan: ' + aman(izin.catatan || 'Belum dicatat.') + '</small>' : '') + '</span>',
      sakit ? (izin.surat ? '<button type="button" class="tombol tautan lihatsuratizin" data-surat-izin="' + aman(izin.id) +
        '" aria-haspopup="dialog" aria-label="Lihat surat dokter ' + aman(op ? op.nama : izin.opId) + ' · ' + aman(izin.id) + '">Surat dokter</button>' :
        '<span>Surat dokter belum tersedia</span>') : '<span>—</span>',
      sakit ? '<span>Tidak dipotong</span>' : '<span>' + aman(jatah.terpakai) + '/' + aman(jatah.jatah) +
        '<small class="rincianizinadmin">' + aman(tahun) + ' · ' + aman(jatah.menunggu) + ' hari menunggu</small></span>',
      pill(izin.status),
      izin.status === 'menunggu' ? '<span class="aksiizinadmin"><button type="button" class="tombol kedua tolakizinadmin" data-tolak-izin="' + aman(izin.id) +
        '" aria-haspopup="dialog" aria-label="Tolak izin ' + aman(op ? op.nama : izin.opId) + ' · ' + aman(izin.id) + '">Tolak</button>' +
        '<button type="button" class="tombol utama setujuiizinadmin" data-setujui-izin="' + aman(izin.id) +
        '" aria-haspopup="dialog" aria-label="Setujui izin ' + aman(op ? op.nama : izin.opId) + ' · ' + aman(izin.id) + '">Setujui</button></span>' : '<span>—</span>'
    ];
  });
  var kosong = { menunggu: 'Tidak ada pengajuan izin yang menunggu.', disetujui: 'Belum ada pengajuan izin yang disetujui.', ditolak: 'Belum ada pengajuan izin yang ditolak.', semua: 'Belum ada pengajuan izin.' };
  el('daftarizinadmin').setAttribute('aria-labelledby', 'tabizin' + tampilanIzinAdmin);
  el('daftarizinadmin').innerHTML = tabel(kolom, baris, kosong[tampilanIzinAdmin]);
  var hasil = el('daftarizinadmin').querySelector('table');
  if (hasil) {
    hasil.classList.add('bisatumpuk');
    hasil.setAttribute('aria-describedby', 'petunjukjatahadmin');
    var caption = hasil.createCaption();
    caption.className = 'sembunyi';
    caption.textContent = 'Pengajuan izin operator · ' + label[tampilanIzinAdmin];
  }
  el('ringkasanizinadmin').textContent = pengajuan.length + ' pengajuan ditampilkan · ' + label[tampilanIzinAdmin] + '.';
}

function konfirmasiSetujuiIzin(id) {
  var izin = ambilData().izin.find(function (i) { return i.id === id; });
  if (!izin || izin.status !== 'menunggu') { kabari('Pengajuan sudah diproses atau tidak tersedia.', 'info'); return; }
  var op = cariOperator(izin.opId);
  konfirmasi('Setujui pengajuan izin?', 'Izin ' + aman(izin.jenis) + ' ' + aman(id) + ' · ' + aman(op ? op.nama : izin.opId) +
    ', ' + aman(tglLengkap(izin.mulai)) + ' s.d. ' + aman(tglLengkap(izin.sampai)) + ' (' + aman(izin.hari) + ' hari).' +
    (izin.jenis === 'sakit' ? ' Pastikan surat dokter sudah diperiksa. Izin sakit tidak memotong jatah pribadi.' : ' Hari yang dicadangkan akan menjadi izin pribadi disetujui.'), 'Setujui', function () {
    var pesan, gagal = false;
    try { setujuiPengajuanIzin(id, sesi.id); pesan = 'Pengajuan ' + id + ' berhasil disetujui.'; }
    catch (err) { pesan = err.message; gagal = true; }
    tampilIzinAdmin();
    pasangAtasKantor('admin', 'izin');
    var tombol = Array.from(el('daftarizinadmin').querySelectorAll('[data-setujui-izin]')).find(function (b) { return b.getAttribute('data-setujui-izin') === id; });
    (tombol || el('tabizin' + tampilanIzinAdmin)).focus();
    kabari(pesan, gagal ? 'gagal' : 'sukses');
  });
}

function bukaTolakIzin(id) {
  var izin = ambilData().izin.find(function (i) { return i.id === id; });
  if (!izin || izin.status !== 'menunggu') { kabari('Pengajuan sudah diproses atau tidak tersedia.', 'info'); return; }
  var op = cariOperator(izin.opId);
  bukaModal('Tolak pengajuan izin?', '<p class="teksbantu">Izin ' + aman(izin.jenis) + ' ' + aman(id) + ' · ' + aman(op ? op.nama : izin.opId) +
    ', ' + aman(tglLengkap(izin.mulai)) + ' s.d. ' + aman(tglLengkap(izin.sampai)) + '. Alasan akan terlihat oleh operator.' +
    (izin.jenis === 'pribadi' ? ' Jatah yang dicadangkan akan dilepas.' : '') + '</p>' +
    '<form id="formtolakizin" novalidate><div class="isian"><label for="alasantolakizin">Alasan penolakan <span class="wajib">*</span></label>' +
    '<textarea id="alasantolakizin" name="alasan" rows="3" required minlength="5" autofocus aria-describedby="petunjuktolakizin salahtolakizin"></textarea>' +
    '<p class="petunjuk" id="petunjuktolakizin">Minimal 5 karakter. Jelaskan alasan agar operator dapat menindaklanjuti.</p>' +
    '<p class="pesansalah" id="salahtolakizin"></p></div><p class="pesansalah" id="gagaltolakizin" role="alert"></p></form>',
    '<button type="button" class="tombol kedua" onclick="tutupModal()">Batal</button><button type="submit" form="formtolakizin" class="tombol bahaya" id="simpantolakizin">Tolak pengajuan</button>');
  var form = el('formtolakizin'), mengirim = false;
  var aturan = { alasan: function (nilai) { return nilai.length < 5 ? 'Tulis alasan penolakan minimal 5 karakter.' : ''; } };
  pantauForm(form, aturan);
  form.addEventListener('input', function () { el('gagaltolakizin').textContent = ''; });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (mengirim || !cekForm(form, aturan)) return;
    mengirim = true;
    el('simpantolakizin').disabled = true;
    try { tolakPengajuanIzin(id, sesi.id, form.elements.alasan.value); }
    catch (err) {
      if (err.izinBerubah) {
        tutupModal();
        tampilIzinAdmin();
        pasangAtasKantor('admin', 'izin');
        el('tabizin' + tampilanIzinAdmin).focus();
        kabari(err.message, 'gagal');
      } else {
        el('gagaltolakizin').textContent = err.message;
        mengirim = false;
        el('simpantolakizin').disabled = false;
      }
      return;
    }
    tutupModal();
    tampilIzinAdmin();
    pasangAtasKantor('admin', 'izin');
    el('tabizin' + tampilanIzinAdmin).focus();
    kabari('Pengajuan ' + id + ' ditolak. Alasan sudah tercatat.', 'sukses');
  });
}

function bukaSuratIzin(id) {
  var akun = ambilSesi();
  if (!akun || akun.peran !== 'admin' || akun.id !== sesi.id) {
    kabari('Sesi Admin telah berubah. Masuk kembali untuk melihat surat dokter.', 'gagal');
    return;
  }
  // Baca ulang agar tombol lama tidak membuka lampiran yang sudah diganti atau dihapus.
  var terbaru;
  try { terbaru = JSON.parse(localStorage.getItem(KUNCI_DATA)); }
  catch (err) { kabari('Data izin tidak dapat dibaca. Muat ulang halaman sebelum mencoba lagi.', 'gagal'); return; }
  var izin = terbaru && Array.isArray(terbaru.izin) ? terbaru.izin.find(function (i) { return i.id === id; }) : null;
  if (!izin || izin.jenis !== 'sakit' || !izin.surat) {
    kabari('Surat dokter belum tersedia. Muat ulang daftar untuk melihat data terbaru.', 'info');
    return;
  }
  var op = Array.isArray(terbaru.operator) ? terbaru.operator.find(function (o) { return o.id === izin.opId; }) : null;
  var judul = 'Surat dokter · ' + (op ? op.nama : izin.opId) + ' · ' + izin.id;
  var pesan = '<p class="teksbantu" role="status">Foto surat dokter tidak dapat dimuat. Tutup dialog dan minta operator memeriksa foto surat.</p>';
  if (typeof izin.surat !== 'string' || !/^data:image\/(jpeg|png|svg\+xml)[;,]/.test(izin.surat)) {
    bukaModal(judul, pesan, '<button type="button" class="tombol utama" onclick="tutupModal()">Tutup</button>', true);
    return;
  }
  lihatGambar(aman(izin.surat), judul);
  var modal = el('modal'), gambar = modal.querySelector('img');
  function gagalMemuat() {
    if (document.body.contains(modal)) modal.querySelector('.isimodal').innerHTML = pesan;
  }
  gambar.addEventListener('error', gagalMemuat);
  if (gambar.complete && !gambar.naturalWidth) gagalMemuat();
}
