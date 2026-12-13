// Tinjau SIO bersama untuk halaman SIO dan antrian Admin.
function tombolTinjauSIO(ajuan, nama) {
  return [['dokumen', 'Lihat dokumen', 'kedua'], ['tolak', 'Tolak', 'kedua'], ['verifikasi', 'Verifikasi', 'utama']].map(function (aksi) {
    return '<button type="button" class="tombol ' + aksi[2] + '" data-' + aksi[0] + '-sio="' + aman(ajuan.id) +
      '" aria-haspopup="dialog" aria-label="' + aman(aksi[1] + ' SIO ' + nama + ' · ' + ajuan.id) + '">' + aksi[1] + '</button>';
  }).join('');
}

function pasangTinjauSIO(wadah, idAdmin, selesai) {
  wadah.addEventListener('click', function (e) {
    var dokumen = e.target.closest('[data-dokumen-sio]');
    if (dokumen) { lihatDokumenSIO(dokumen.getAttribute('data-dokumen-sio'), idAdmin, selesai); return; }
    var verifikasi = e.target.closest('[data-verifikasi-sio]');
    if (verifikasi) { mintaVerifikasiSIO(verifikasi.getAttribute('data-verifikasi-sio'), idAdmin, selesai); return; }
    var tolak = e.target.closest('[data-tolak-sio]');
    if (tolak) mintaTolakSIO(tolak.getAttribute('data-tolak-sio'), idAdmin, selesai);
  });
}

function bacaTinjauanSIO(id, idAdmin, selesai) {
  var sesiAktif = ambilSesi(), d;
  if (!sesiAktif || sesiAktif.peran !== 'admin' || sesiAktif.id !== idAdmin) {
    kabari('Sesi Admin telah berubah. Masuk kembali untuk meninjau SIO.', 'gagal'); return null;
  }
  try { d = JSON.parse(localStorage.getItem(KUNCI_DATA)); }
  catch (err) { kabari('Data SIO tidak dapat dibaca. Muat ulang halaman sebelum mencoba lagi.', 'gagal'); return null; }
  if (!d || !d.akun || !d.akun.admin || d.akun.admin.id !== idAdmin || !Array.isArray(d.ajuanSIO) || !Array.isArray(d.operator)) {
    kabari('Data atau akun Admin tidak tersedia. Muat ulang halaman sebelum mencoba lagi.', 'gagal'); return null;
  }
  var daftar = d.ajuanSIO.filter(function (a) { return a.id === id; }), a = daftar[0];
  if (daftar.length !== 1 || a.status !== 'menunggu') {
    dataSekarang = d;
    selesai(id);
    kabari('Ajuan ini sudah diproses atau tidak tersedia. Daftar SIO telah diperbarui.', 'info'); return null;
  }
  var op = d.operator.find(function (o) { return o.id === a.opId; });
  if (!op) { kabari('Operator pada pengajuan tidak ditemukan. Periksa kembali data operator.', 'gagal'); return null; }
  return { ajuan: a, operator: op, admin: d.akun.admin };
}

function lihatDokumenSIO(id, idAdmin, selesai) {
  var tinjau = bacaTinjauanSIO(id, idAdmin, selesai);
  if (!tinjau) return;
  var a = tinjau.ajuan;
  var pesan = '<p class="teksbantu" role="status">Foto SIO tidak tersedia atau tidak dapat dimuat. Tutup dialog dan minta operator memeriksa dokumennya.</p>';
  var judul = 'SIO baru ' + tinjau.operator.nama + ' (' + a.nomor + ')';
  if (typeof a.foto !== 'string' || !/^data:image\/(jpeg|png|svg\+xml)[;,]/.test(a.foto)) {
    bukaModal(judul, pesan, '<button type="button" class="tombol utama" onclick="tutupModal()">Tutup</button>', true); return;
  }
  lihatGambar(aman(a.foto), judul);
  var modal = el('modal'), gambar = modal.querySelector('img');
  function gagalMemuat() { if (document.body.contains(modal)) modal.querySelector('.isimodal').innerHTML = pesan; }
  gambar.addEventListener('error', gagalMemuat);
  if (gambar.complete && !gambar.naturalWidth) gagalMemuat();
}

function mintaVerifikasiSIO(id, idAdmin, selesai) {
  var tinjau = bacaTinjauanSIO(id, idAdmin, selesai);
  if (!tinjau) return;
  var a = tinjau.ajuan, op = tinjau.operator;
  konfirmasi('Verifikasi SIO ' + op.nama + '?',
    'Pastikan nomor <b class="mono">' + aman(a.nomor) + '</b> dan tanggal <b>' + aman(tglLengkap(a.sampai)) + '</b> sama dengan foto. ' +
    'Setelah diverifikasi, SIO lama diganti dan ' + aman(op.nama) + ' bisa dijadwalkan lagi.', 'Verifikasi', function () {
      var hasil = verifikasiSIO(id, tinjau.admin.nama);
      selesai(id);
      kabari(hasil.ok ? 'SIO ' + op.nama + ' diverifikasi. Jadwalnya sudah diisi lagi.' : hasil.pesan, hasil.ok ? 'sukses' : 'gagal');
    });
}

function mintaTolakSIO(id, idAdmin, selesai) {
  var tinjau = bacaTinjauanSIO(id, idAdmin, selesai);
  if (!tinjau) return;
  bukaModal('Tolak SIO ' + tinjau.operator.nama + '?', '<p class="teksbantu">Operator akan melihat alasanmu dan bisa mengunggah ulang.</p>' +
    '<form id="formtolaksio" novalidate><div class="isian"><label for="alasantolaksio">Alasan penolakan <span class="wajib">*</span></label>' +
    '<textarea id="alasantolaksio" name="alasan" rows="3" required minlength="5" autofocus aria-describedby="petunjuktolaksio salahtolaksio"></textarea>' +
    '<p class="petunjuk" id="petunjuktolaksio">Minimal 5 karakter. Contoh: Foto buram, nomor tidak terbaca.</p><p class="pesansalah" id="salahtolaksio"></p></div>' +
    '<p class="pesansalah" id="gagaltolaksio" role="alert"></p></form>',
    '<button type="button" class="tombol kedua" onclick="tutupModal()">Batal</button><button type="submit" form="formtolaksio" class="tombol bahaya" id="simpantolaksio">Tolak SIO</button>');
  var form = el('formtolaksio'), mengirim = false;
  var aturan = { alasan: function (nilai) { return nilai.length < 5 ? 'Tulis alasan penolakan minimal 5 karakter.' : ''; } };
  pantauForm(form, aturan);
  form.addEventListener('input', function () { el('gagaltolaksio').textContent = ''; });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (mengirim || !cekForm(form, aturan)) return;
    mengirim = true;
    el('simpantolaksio').disabled = true;
    var hasil = tolakSIO(id, tinjau.admin.nama, form.elements.alasan.value);
    if (!hasil.ok) {
      var a = ambilData().ajuanSIO.find(function (ajuan) { return ajuan.id === id; });
      if (!a || a.status !== 'menunggu') { tutupModal(); selesai(id); kabari(hasil.pesan, 'gagal'); return; }
      el('gagaltolaksio').textContent = hasil.pesan;
      mengirim = false;
      el('simpantolaksio').disabled = false;
      return;
    }
    tutupModal();
    selesai(id);
    kabari('SIO ' + tinjau.operator.nama + ' ditolak.', 'sukses');
  });
}
