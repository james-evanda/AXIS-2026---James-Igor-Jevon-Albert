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
  pasangTinjauKerusakanManajemen(el('daftarkerusakanmanajemen'), sesi.id, selesaiTinjauKerusakanManajemen);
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

function selesaiTinjauKerusakanManajemen() {
  tampilKerusakanManajemen();
  pasangAtasKantor('manajemen', 'kerusakan');
  el('tabkerusakan' + tampilanKerusakanManajemen).focus();
}
