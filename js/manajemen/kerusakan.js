// Kerusakan alat (manajemen)
var sesi = wajibLogin('manajemen');
var tampilanKerusakanManajemen = 'keputusan';
var KELOMPOK_KERUSAKAN_MANAJEMEN = {
  keputusan: { status: ['diteruskan', 'verifikasi'], label: 'Perlu keputusan', kosong: 'Tidak ada laporan yang perlu keputusan.' },
  proses: { status: ['dilaporkan', 'perbaikan'], label: 'Sedang diproses', kosong: 'Tidak ada laporan yang sedang diproses.' },
  selesai: { status: ['selesai'], label: 'Selesai', kosong: 'Belum ada laporan yang selesai.' }
};
if (sesi) {
  pasangAtasKantor('manajemen', 'kerusakan');
  judulHalaman('Kerusakan alat');
  Object.keys(KELOMPOK_KERUSAKAN_MANAJEMEN).forEach(function (tampilan) {
    el('tabkerusakan' + tampilan).addEventListener('click', function () {
      tampilanKerusakanManajemen = tampilan;
      tampilKerusakanManajemen();
    });
  });
  el('daftarkerusakanmanajemen').addEventListener('click', function (e) {
    var tombol = e.target.closest('[data-perbaiki-kerusakan]');
    if (tombol) bukaPerintahPerbaikan(tombol.getAttribute('data-perbaiki-kerusakan'));
    var setujui = e.target.closest('[data-setujui-kerusakan]');
    if (setujui) setujuiHasilPerbaikan(setujui.getAttribute('data-setujui-kerusakan'));
    var kembalikan = e.target.closest('[data-kembalikan-kerusakan]');
    if (kembalikan) kembalikanHasilPerbaikan(kembalikan.getAttribute('data-kembalikan-kerusakan'));
  });
  tampilKerusakanManajemen();
}

function tampilKerusakanManajemen() {
  var laporan = ambilData().kerusakan, dipilih = [];
  Object.keys(KELOMPOK_KERUSAKAN_MANAJEMEN).forEach(function (tampilan) {
    var kelompok = KELOMPOK_KERUSAKAN_MANAJEMEN[tampilan];
    var isi = laporan.filter(function (l) { return kelompok.status.indexOf(l.status) >= 0; });
    var aktif = tampilan === tampilanKerusakanManajemen, tombol = el('tabkerusakan' + tampilan);
    el('jumlahkerusakan' + tampilan).textContent = isi.length;
    tombol.setAttribute('aria-pressed', String(aktif));
    tombol.classList.toggle('aktif', aktif);
    if (aktif) dipilih = isi;
  });
  var kelompok = KELOMPOK_KERUSAKAN_MANAJEMEN[tampilanKerusakanManajemen];
  el('daftarkerusakanmanajemen').setAttribute('aria-labelledby', 'tabkerusakan' + tampilanKerusakanManajemen);
  el('daftarkerusakanmanajemen').innerHTML = dipilih.length ? dipilih.map(function (l) { return kartuKerusakan(l, { perbaiki: true, setujui: true, kembalikan: true }); }).join('') :
    '<p class="kartu kosong">' + aman(kelompok.kosong) + '</p>';
  el('ringkasankerusakanmanajemen').textContent = kelompok.label + ': ' + dipilih.length + ' laporan ditampilkan.';
}

function setujuiHasilPerbaikan(id) {
  konfirmasi('Setujui hasil perbaikan?', 'Laporan ' + aman(id) + ' akan ditandai selesai. Unit hanya siap pakai jika tidak nonaktif dan tidak ada laporan lain yang belum selesai.', 'Setujui hasil', function () {
    var pesan, gagal = false;
    try {
      simpanTransisiKerusakan(id, 'setujui', sesi.id);
      pesan = 'Hasil perbaikan laporan ' + id + ' berhasil disetujui.';
    } catch (err) { pesan = err.message; gagal = true; }
    tampilKerusakanManajemen();
    pasangAtasKantor('manajemen', 'kerusakan');
    el('tabkerusakan' + tampilanKerusakanManajemen).focus();
    kabari(pesan, gagal ? 'gagal' : 'sukses');
  });
}

function kembalikanHasilPerbaikan(id) {
  konfirmasi('Kembalikan hasil perbaikan?', 'Laporan ' + aman(id) + ' akan dikembalikan ke Admin untuk diperbaiki lagi. Unit tetap belum siap pakai.', 'Kembalikan', function (alasan) {
    var pesan, gagal = false;
    try {
      simpanTransisiKerusakan(id, 'kembalikan', sesi.id, { alasan: alasan });
      pesan = 'Hasil perbaikan laporan ' + id + ' dikembalikan ke Admin untuk diperbaiki lagi.';
    } catch (err) { pesan = err.message; gagal = true; }
    tampilKerusakanManajemen();
    pasangAtasKantor('manajemen', 'kerusakan');
    el('tabkerusakan' + tampilanKerusakanManajemen).focus();
    kabari(pesan, gagal ? 'gagal' : 'sukses');
  }, { alasan: 'Alasan pengembalian', contoh: 'Jelaskan hasil yang belum sesuai dan perbaikan yang diperlukan' });
}

function bukaPerintahPerbaikan(id) {
  bukaModal('Perintahkan perbaikan', '<p class="teksbantu">Laporan ' + aman(id) + '. Unit tetap belum siap pakai sampai hasil perbaikan disetujui.</p>' +
    '<form id="formperintahperbaikan" novalidate><div class="isian"><label for="instruksiperbaikan">Instruksi perbaikan <span class="wajib">*</span></label>' +
    '<textarea id="instruksiperbaikan" name="instruksi" rows="4" required autofocus aria-describedby="salahinstruksi" placeholder="Jelaskan tindakan perbaikan yang harus dilakukan"></textarea><p class="pesansalah" id="salahinstruksi"></p></div>' +
    '<div class="isian"><label for="prioritasperbaikan">Prioritas <span class="wajib">*</span></label><select id="prioritasperbaikan" name="prioritas" required aria-describedby="salahprioritas"><option value="">Pilih prioritas</option>' +
    PRIORITAS_KERUSAKAN.map(function (p) { return '<option value="' + p + '">' + p + '</option>'; }).join('') + '</select><p class="pesansalah" id="salahprioritas"></p></div></form>',
    '<button type="button" class="tombol kedua" onclick="tutupModal()">Batal</button><button type="submit" form="formperintahperbaikan" class="tombol utama">Perintahkan perbaikan</button>');
  var form = el('formperintahperbaikan');
  var aturan = {
    instruksi: function (nilai) { return nilai.length < 5 ? 'Tulis instruksi perbaikan, minimal 5 karakter.' : ''; },
    prioritas: function (nilai) { return PRIORITAS_KERUSAKAN.indexOf(nilai) < 0 ? 'Pilih prioritas yang tersedia.' : ''; }
  };
  pantauForm(form, aturan);
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!cekForm(form, aturan)) return;
    try {
      simpanTransisiKerusakan(id, 'perbaiki', sesi.id, { instruksi: form.elements.instruksi.value, prioritas: form.elements.prioritas.value });
    } catch (err) {
      if (err.laporanBerubah) {
        tutupModal();
        tampilKerusakanManajemen();
        pasangAtasKantor('manajemen', 'kerusakan');
        el('tabkerusakan' + tampilanKerusakanManajemen).focus();
      }
      kabari(err.message, 'gagal');
      return;
    }
    tutupModal();
    tampilKerusakanManajemen();
    pasangAtasKantor('manajemen', 'kerusakan');
    el('tabkerusakan' + tampilanKerusakanManajemen).focus();
    kabari('Perintah perbaikan untuk laporan ' + id + ' berhasil disimpan.');
  });
}
