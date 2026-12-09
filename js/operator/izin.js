// Ajukan izin (operator)
var sesi = wajibLogin('operator');
if (sesi) {
  pasangAtasOperator('izin');
  judulHalaman('Ajukan izin');
  el('kembaliizin').insertAdjacentHTML('afterbegin', ikon('kiri', 16));
  tampilJatahIzin();
  tampilRiwayatIzin();
  pasangFormIzin();
}

function tampilRiwayatIzin() {
  var pengajuan = ambilData().izin.filter(function (izin) { return izin.opId === sesi.id; }).sort(function (a, b) {
    return (b.dibuat || 0) - (a.dibuat || 0);
  });
  el('daftarriwayatizin').innerHTML = pengajuan.length ? '<ul>' + pengajuan.map(function (izin) {
    var tanggal = '<time datetime="' + aman(izin.mulai) + '">' + aman(tglLengkap(izin.mulai)) + '</time>' +
      (izin.sampai !== izin.mulai ? ' s.d. <time datetime="' + aman(izin.sampai) + '">' + aman(tglLengkap(izin.sampai)) + '</time>' : '');
    return '<li aria-label="Pengajuan ' + aman(izin.id) + '"><div class="kepalariwayatizin"><h3>' +
      (izin.jenis === 'sakit' ? 'Sakit' : 'Pribadi') + ' · ' + tanggal + '</h3>' + pill(izin.status) + '</div>' +
      '<p class="petunjuk">' + aman(izin.hari) + ' hari</p><p class="alasanriwayatizin">' + aman(izin.alasan) + '</p>' +
      (izin.status === 'ditolak' ? '<p class="penolakanriwayatizin">Alasan penolakan: ' + aman(izin.catatan || 'Belum dicatat.') + '</p>' : '') + '</li>';
  }).join('') + '</ul>' : '<p class="kosong">Belum ada pengajuan izin.</p>';
}

function tampilJatahIzin(tahun) {
  tahun = tahun || hariIni().slice(0, 4);
  var izin = jatahIzin(sesi.id, tahun);
  var terpakai = izin.terpakai + izin.menunggu;
  var persen = izin.jatah > 0 ? Math.min(100, Math.max(0, terpakai / izin.jatah * 100)) : 0;
  el('juduljatahizin').textContent = 'Jatah izin pribadi ' + tahun;
  el('sisajatahizin').textContent = izin.sisa;
  el('totaljatahizin').textContent = 'dari ' + izin.jatah + ' hari';
  el('progresjatahizin').value = persen;
  el('progresjatahizin').setAttribute('aria-valuetext', izin.terpakai + ' hari disetujui, ' + izin.menunggu + ' hari menunggu, sisa ' + izin.sisa + ' dari ' + izin.jatah + ' hari');
  el('rincianjatahizin').textContent = 'Disetujui: ' + izin.terpakai + ' hari · Menunggu: ' + izin.menunggu + ' hari. Pengajuan menunggu ikut mencadangkan jatah.';
  el('habisjatahizin').hidden = izin.sisa > 0;
  el('kirimizin').disabled = izin.sisa <= 0;
}

function pasangFormIzin() {
  var form = el('formizin'), mengirim = false;
  function isian() {
    return { mulai: form.elements.mulai.value, sampai: form.elements.sampai.value, alasan: form.elements.alasan.value };
  }
  var aturan = {};
  ['mulai', 'sampai', 'alasan'].forEach(function (nama) {
    aturan[nama] = function () { return periksaIzinPribadi(sesi.id, isian()).salah[nama] || ''; };
  });
  function perbarui() {
    var nilai = isian(), valid = tanggalIzinValid(nilai.mulai);
    form.elements.mulai.min = tambahHari(hariIni(), 1);
    form.elements.sampai.min = valid && nilai.mulai > hariIni() ? nilai.mulai : form.elements.mulai.min;
    form.elements.sampai.max = valid ? nilai.mulai.slice(0, 4) + '-12-31' : '';
    tampilJatahIzin(valid ? nilai.mulai.slice(0, 4) : null);
    var rentangValid = valid && tanggalIzinValid(nilai.sampai) && nilai.sampai >= nilai.mulai && nilai.sampai.slice(0, 4) === nilai.mulai.slice(0, 4);
    el('durasiizin').textContent = rentangValid ? (selisihHari(nilai.mulai, nilai.sampai) + 1) + ' hari izin pribadi · memakai jatah ' + nilai.mulai.slice(0, 4) + '.' : 'Pilih tanggal dalam satu tahun untuk melihat jumlah hari.';
  }
  pantauForm(form, aturan);
  form.addEventListener('input', function () { el('salahpengajuanizin').textContent = ''; perbarui(); });
  form.addEventListener('change', perbarui);
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (mengirim || !cekForm(form, aturan)) return;
    mengirim = true;
    el('kirimizin').disabled = true;
    el('salahpengajuanizin').textContent = '';
    try {
      simpanIzinPribadi(sesi.id, isian());
      form.reset();
      ['mulai', 'sampai', 'alasan'].forEach(function (nama) { tandaiSalah(form.elements[nama], ''); });
      tampilRiwayatIzin();
      kabari('Pengajuan izin pribadi terkirim ke Admin.', 'sukses');
    } catch (err) {
      if (err.field) { tandaiSalah(form.elements[err.field], err.message); form.elements[err.field].focus(); }
      el('salahpengajuanizin').textContent = err.message;
    } finally {
      mengirim = false;
      perbarui();
    }
  });
  perbarui();
}
