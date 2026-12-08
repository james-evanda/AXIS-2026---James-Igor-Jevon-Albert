// Armada & kerusakan (admin)
var sesi = wajibLogin('admin');
var tampilanLaporanArmada = 'aktif';
if (sesi) {
  pasangAtasKantor('admin', 'armada');
  judulHalaman('Armada & kerusakan');
  tampilStatistikArmada();
  el('tablaporanaktif').addEventListener('click', function () { pilihLaporanArmada('aktif'); });
  el('tablaporanselesai').addEventListener('click', function () { pilihLaporanArmada('selesai'); });
  el('tablaporanunit').addEventListener('click', function () { pilihLaporanArmada('unit'); });
  el('daftarlaporanarmada').addEventListener('click', function (e) {
    var tombolHasil = e.target.closest('[data-hasil-kerusakan]');
    if (tombolHasil) { bukaHasilPerbaikan(tombolHasil.getAttribute('data-hasil-kerusakan')); return; }
    var tombol = e.target.closest('[data-teruskan-kerusakan]');
    if (!tombol) return;
    var id = tombol.getAttribute('data-teruskan-kerusakan');
    konfirmasi('Teruskan laporan ke Manajemen?', 'Laporan ' + aman(id) + ' akan dikirim untuk keputusan perbaikan. Unit tetap belum siap pakai.', 'Teruskan', function () {
      var pesan, gagal = false;
      try {
        simpanTransisiKerusakan(id, 'teruskan', sesi.id);
        pesan = 'Laporan ' + id + ' berhasil diteruskan ke Manajemen.';
      } catch (err) { pesan = err.message; gagal = true; }
      tampilStatistikArmada();
      tampilLaporanArmada();
      pasangAtasKantor('admin', 'armada');
      var kartu = Array.from(el('daftarlaporanarmada').querySelectorAll('.laporankerusakan')).find(function (k) { return k.getAttribute('aria-label') === 'Laporan ' + id; });
      var fokus = kartu ? kartu.querySelector('h2') : el('tablaporan' + tampilanLaporanArmada);
      if (kartu) fokus.setAttribute('tabindex', '-1');
      fokus.focus();
      kabari(pesan, gagal ? 'gagal' : 'sukses');
    });
  });
  tampilLaporanArmada();
}

function pilihLaporanArmada(tampilan) {
  tampilanLaporanArmada = tampilan;
  tampilLaporanArmada();
}

function tampilLaporanArmada() {
  var laporan = ambilData().kerusakan;
  var aktif = laporan.filter(function (l) { return l.status !== 'selesai'; });
  var selesai = laporan.filter(function (l) { return l.status === 'selesai'; });
  el('jumlahaktif').textContent = aktif.length;
  el('jumlahselesai').textContent = selesai.length;
  el('jumlahunit').textContent = ambilData().unit.length;
  ['aktif', 'selesai', 'unit'].forEach(function (tampilan) {
    var tombol = el('tablaporan' + tampilan), dipilih = tampilan === tampilanLaporanArmada;
    tombol.setAttribute('aria-pressed', String(dipilih));
    tombol.classList.toggle('aktif', dipilih);
  });
  el('daftarlaporanarmada').setAttribute('aria-labelledby', 'tablaporan' + tampilanLaporanArmada);
  if (tampilanLaporanArmada === 'unit') {
    tampilDaftarUnitArmada();
    return;
  }
  var dipilih = tampilanLaporanArmada === 'selesai' ? selesai : aktif;
  el('daftarlaporanarmada').innerHTML = dipilih.length ? dipilih.map(function (l) { return kartuKerusakan(l, { teruskan: true, hasil: true }); }).join('') :
    '<p class="kartu kosong">' + (tampilanLaporanArmada === 'selesai' ? 'Belum ada laporan yang selesai.' : 'Tidak ada laporan kerusakan aktif.') + '</p>';
  el('ringkasanlaporan').textContent = dipilih.length + ' laporan ' + (tampilanLaporanArmada === 'selesai' ? 'selesai' : 'aktif') + ' ditampilkan.';
}

function tampilDaftarUnitArmada() {
  var unit = ambilData().unit;
  var kolom = [['Unit'], ['Jenis alat'], ['Model'], ['Meter terakhir', 'angka'], ['Status']];
  var baris = unit.map(function (u) {
    return ['<span class="mono">' + aman(u.id) + '</span>', aman(namaJenis(u.jenis)), aman(u.model),
      Number.isFinite(u.meter) ? aman(u.meter) : '-', pill(u.status)];
  });
  el('daftarlaporanarmada').innerHTML = '<div class="kartu inventarisarmada">' + tabel(kolom, baris, 'Belum ada unit armada.') + '</div>';
  var hasil = el('daftarlaporanarmada').querySelector('table');
  if (hasil) {
    hasil.classList.add('bisatumpuk');
    var caption = hasil.createCaption();
    caption.className = 'sembunyi';
    caption.textContent = 'Daftar unit armada dan catatan meter terakhir';
  }
  el('ringkasanlaporan').textContent = unit.length + ' unit armada ditampilkan.';
}

function tampilStatistikArmada() {
  var unit = ambilData().unit;
  var jumlah = { siap: 0, diperbaiki: 0, rusak: 0, mati: 0 };
  unit.forEach(function (u) {
    if (Object.prototype.hasOwnProperty.call(jumlah, u.status)) jumlah[u.status]++;
  });
  Object.keys(jumlah).forEach(function (status) {
    el('armada' + status).textContent = jumlah[status];
  });
  el('armadakosong').hidden = unit.length > 0;
}

function bukaHasilPerbaikan(id) {
  bukaModal('Ajukan hasil perbaikan', '<p class="teksbantu">Laporan ' + aman(id) + '. Hasil akan diperiksa Manajemen. Unit belum boleh kembali beroperasi.</p>' +
    '<form id="formhasilperbaikan" novalidate><div class="isian"><label for="hasilperbaikan">Tindakan / hasil perbaikan <span class="wajib">*</span></label>' +
    '<textarea id="hasilperbaikan" name="hasil" rows="4" required autofocus aria-describedby="salahhasil" placeholder="Jelaskan tindakan yang dilakukan dan hasil pengujian"></textarea><p class="pesansalah" id="salahhasil"></p></div>' +
    '<div class="isian"><label for="biayaperbaikan">Biaya perbaikan (Rp) <span class="wajib">*</span></label>' +
    '<input id="biayaperbaikan" name="biaya" type="number" min="0" max="9007199254740991" step="1" inputmode="numeric" required aria-describedby="petunjukbiaya salahbiaya" placeholder="Contoh: 850000">' +
    '<p class="petunjuk" id="petunjukbiaya">Rupiah bulat tanpa pemisah ribuan. Isi 0 jika tidak ada biaya.</p><p class="pesansalah" id="salahbiaya"></p></div></form>',
    '<button type="button" class="tombol kedua" onclick="tutupModal()">Batal</button><button type="submit" form="formhasilperbaikan" class="tombol utama">Ajukan hasil perbaikan</button>');
  var form = el('formhasilperbaikan');
  var aturan = {
    hasil: function (nilai) { return nilai.length < 5 ? 'Tulis hasil perbaikan, minimal 5 karakter.' : ''; },
    biaya: function (nilai) { return nilai === '' || !Number.isSafeInteger(Number(nilai)) || Number(nilai) < 0 ? 'Isi biaya berupa rupiah bulat, minimal 0.' : ''; }
  };
  pantauForm(form, aturan);
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!cekForm(form, aturan)) return;
    try {
      simpanTransisiKerusakan(id, 'ajukanhasil', sesi.id, { hasil: form.elements.hasil.value, biaya: Number(form.elements.biaya.value) });
    } catch (err) {
      if (err.laporanBerubah) {
        tutupModal();
        tampilStatistikArmada();
        tampilLaporanArmada();
        pasangAtasKantor('admin', 'armada');
        el('tablaporan' + tampilanLaporanArmada).focus();
      }
      kabari(err.message, 'gagal');
      return;
    }
    tutupModal();
    tampilStatistikArmada();
    tampilLaporanArmada();
    pasangAtasKantor('admin', 'armada');
    var kartu = Array.from(el('daftarlaporanarmada').querySelectorAll('.laporankerusakan')).find(function (k) { return k.getAttribute('aria-label') === 'Laporan ' + id; });
    var fokus = kartu ? kartu.querySelector('h2') : el('tablaporan' + tampilanLaporanArmada);
    if (kartu) fokus.setAttribute('tabindex', '-1');
    fokus.focus();
    kabari('Hasil perbaikan laporan ' + id + ' berhasil diajukan untuk verifikasi.');
  });
}
