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
}

function pasangFormIzin() {
  var form = el('formizin'), mengirim = false, memprosesFoto = false, versiFoto = 0, pesanFoto = '';
  var surat = form.elements.surat;
  function isian() {
    return { jenis: form.elements.jenis.value, mulai: form.elements.mulai.value, sampai: form.elements.sampai.value, alasan: form.elements.alasan.value, surat: surat.dataFoto || null };
  }
  var aturan = {};
  ['jenis', 'mulai', 'sampai', 'alasan', 'surat'].forEach(function (nama) {
    aturan[nama] = function () {
      if (nama === 'surat' && isian().jenis === 'sakit' && pesanFoto) return pesanFoto;
      return periksaPengajuanIzin(sesi.id, isian()).salah[nama] || '';
    };
  });
  function perbarui() {
    var nilai = isian(), valid = tanggalIzinValid(nilai.mulai), sakit = nilai.jenis === 'sakit';
    form.elements.mulai.min = sakit ? hariIni() : tambahHari(hariIni(), 1);
    form.elements.sampai.min = valid && nilai.mulai >= form.elements.mulai.min ? nilai.mulai : form.elements.mulai.min;
    form.elements.sampai.max = valid ? nilai.mulai.slice(0, 4) + '-12-31' : '';
    tampilJatahIzin(valid ? nilai.mulai.slice(0, 4) : null);
    var rentangValid = valid && tanggalIzinValid(nilai.sampai) && nilai.sampai >= nilai.mulai && nilai.sampai.slice(0, 4) === nilai.mulai.slice(0, 4);
    el('durasiizin').textContent = rentangValid ? (selisihHari(nilai.mulai, nilai.sampai) + 1) + (sakit ? ' hari izin sakit · tidak memotong jatah pribadi.' : ' hari izin pribadi · memakai jatah ' + nilai.mulai.slice(0, 4) + '.') : 'Pilih tanggal dalam satu tahun untuk melihat jumlah hari.';
    el('petunjukjenisizin').textContent = (sakit ? 'Tidak memotong jatah pribadi. Mulai hari ini atau setelahnya; wajib foto surat dokter.' : 'Pakai jatah, minimal H-1.') + ' Hitungan termasuk tanggal mulai dan sampai. Pisahkan pengajuan jika melewati pergantian tahun.';
    el('bungkussuratizin').hidden = !sakit;
    surat.disabled = !sakit;
    surat.required = sakit;
    el('kirimizin').disabled = mengirim || (sakit ? memprosesFoto : jatahIzin(sesi.id, valid ? nilai.mulai.slice(0, 4) : null).sisa <= 0);
  }
  function hapusFoto() {
    versiFoto++;
    memprosesFoto = false;
    pesanFoto = '';
    surat.value = '';
    surat.dataFoto = null;
    el('pratinjausuratizin').replaceChildren();
    el('pratinjausuratizin').hidden = true;
    el('hapussuratizin').hidden = true;
    el('statussuratizin').textContent = '';
    tandaiSalah(surat, '');
  }
  surat.addEventListener('change', function () {
    var file = surat.files[0], versi = ++versiFoto;
    surat.dataFoto = null;
    memprosesFoto = false;
    pesanFoto = '';
    el('pratinjausuratizin').replaceChildren();
    el('pratinjausuratizin').hidden = true;
    el('hapussuratizin').hidden = !file;
    el('statussuratizin').textContent = '';
    tandaiSalah(surat, '');
    if (!file) { perbarui(); return; }
    if (!/^image\/(jpeg|png)$/.test(file.type)) {
      pesanFoto = 'File harus foto JPG atau PNG.';
      tandaiSalah(surat, pesanFoto);
      perbarui();
      return;
    }
    memprosesFoto = true;
    el('statussuratizin').textContent = 'Memproses foto…';
    perbarui();
    kecilkanFoto(file).then(function (foto) {
      if (versi !== versiFoto) return;
      surat.dataFoto = foto;
      var gambar = document.createElement('img'), keterangan = document.createElement('span');
      gambar.src = foto;
      gambar.alt = 'Pratinjau surat dokter';
      keterangan.textContent = file.name + ' · ' + Math.round(foto.length * 0.75 / 1024) + ' KB';
      el('pratinjausuratizin').replaceChildren(gambar, keterangan);
      el('pratinjausuratizin').hidden = false;
      el('statussuratizin').textContent = 'Foto siap dikirim. Periksa keterbacaan surat.';
      tandaiSalah(surat, '');
    }).catch(function (err) {
      if (versi !== versiFoto) return;
      el('statussuratizin').textContent = '';
      pesanFoto = err.message;
      tandaiSalah(surat, pesanFoto);
    }).finally(function () {
      if (versi !== versiFoto) return;
      memprosesFoto = false;
      perbarui();
    });
  });
  el('hapussuratizin').addEventListener('click', function () { hapusFoto(); perbarui(); surat.focus(); });
  pantauForm(form, aturan);
  form.addEventListener('input', function () { el('salahpengajuanizin').textContent = ''; perbarui(); });
  form.addEventListener('change', function (e) {
    if (e.target.name === 'jenis') {
      hapusFoto();
      ['mulai', 'sampai'].forEach(function (nama) {
        if (form.elements[nama].getAttribute('aria-invalid') === 'true') tandaiSalah(form.elements[nama], aturan[nama]());
      });
    }
    perbarui();
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (mengirim || (isian().jenis === 'sakit' && memprosesFoto) || !cekForm(form, aturan)) return;
    mengirim = true;
    el('kirimizin').disabled = true;
    el('salahpengajuanizin').textContent = '';
    try {
      var pengajuan = simpanPengajuanIzin(sesi.id, isian());
      form.reset();
      hapusFoto();
      ['mulai', 'sampai', 'alasan'].forEach(function (nama) { tandaiSalah(form.elements[nama], ''); });
      tampilRiwayatIzin();
      kabari('Pengajuan izin ' + pengajuan.jenis + ' terkirim ke Admin.', 'sukses');
    } catch (err) {
      if (err.field) {
        var input = err.field === 'jenis' ? form.elements.jenis[0] : form.elements[err.field];
        tandaiSalah(input, err.message);
        input.focus();
      }
      el('salahpengajuanizin').textContent = err.message;
    } finally {
      mengirim = false;
      perbarui();
    }
  });
  perbarui();
}
