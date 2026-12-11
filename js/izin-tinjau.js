// Dialog tinjau izin bersama. Pemanggil memberikan ID Admin dan callback untuk menyegarkan halaman.
function konfirmasiSetujuiIzin(id, idAdmin, selesai) {
  var izin = ambilData().izin.find(function (i) { return i.id === id; });
  if (!izin || izin.status !== 'menunggu') { selesai(id); kabari('Pengajuan sudah diproses atau tidak tersedia.', 'info'); return; }
  var op = cariOperator(izin.opId);
  konfirmasi('Setujui pengajuan izin?', 'Izin ' + aman(izin.jenis) + ' ' + aman(id) + ' · ' + aman(op ? op.nama : izin.opId) +
    ', ' + aman(tglLengkap(izin.mulai)) + ' s.d. ' + aman(tglLengkap(izin.sampai)) + ' (' + aman(izin.hari) + ' hari).' +
    (izin.jenis === 'sakit' ? ' Pastikan surat dokter sudah diperiksa. Izin sakit tidak memotong jatah pribadi.' : ' Hari yang dicadangkan akan menjadi izin pribadi disetujui.'), 'Setujui', function () {
    var pesan, gagal = false;
    try { setujuiPengajuanIzin(id, idAdmin); pesan = 'Pengajuan ' + id + ' berhasil disetujui.'; }
    catch (err) { pesan = err.message; gagal = true; }
    selesai(id);
    kabari(pesan, gagal ? 'gagal' : 'sukses');
  });
}

function bukaTolakIzin(id, idAdmin, selesai) {
  var izin = ambilData().izin.find(function (i) { return i.id === id; });
  if (!izin || izin.status !== 'menunggu') { selesai(id); kabari('Pengajuan sudah diproses atau tidak tersedia.', 'info'); return; }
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
    try { tolakPengajuanIzin(id, idAdmin, form.elements.alasan.value); }
    catch (err) {
      if (err.izinBerubah) {
        tutupModal();
        selesai(id);
        kabari(err.message, 'gagal');
      } else {
        el('gagaltolakizin').textContent = err.message;
        mengirim = false;
        el('simpantolakizin').disabled = false;
      }
      return;
    }
    tutupModal();
    selesai(id);
    kabari('Pengajuan ' + id + ' ditolak. Alasan sudah tercatat.', 'sukses');
  });
}

function bukaSuratIzin(id, idAdmin) {
  var akun = ambilSesi();
  if (!akun || akun.peran !== 'admin' || akun.id !== idAdmin) {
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
