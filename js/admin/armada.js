// Armada & kerusakan (admin)
var sesi = wajibLogin('admin');
var tampilanLaporanArmada = 'aktif';
if (sesi) {
  pasangAtasKantor('admin', 'armada');
  judulHalaman('Armada & kerusakan');
  tampilStatistikArmada();
  el('tablaporanaktif').addEventListener('click', function () { pilihLaporanArmada('aktif'); });
  el('tablaporanselesai').addEventListener('click', function () { pilihLaporanArmada('selesai'); });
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
  ['aktif', 'selesai'].forEach(function (tampilan) {
    var tombol = el('tablaporan' + tampilan), dipilih = tampilan === tampilanLaporanArmada;
    tombol.setAttribute('aria-pressed', String(dipilih));
    tombol.classList.toggle('aktif', dipilih);
  });
  var dipilih = tampilanLaporanArmada === 'selesai' ? selesai : aktif;
  el('daftarlaporanarmada').setAttribute('aria-labelledby', 'tablaporan' + tampilanLaporanArmada);
  el('daftarlaporanarmada').innerHTML = dipilih.length ? dipilih.map(kartuKerusakan).join('') :
    '<p class="kartu kosong">' + (tampilanLaporanArmada === 'selesai' ? 'Belum ada laporan yang selesai.' : 'Tidak ada laporan kerusakan aktif.') + '</p>';
  el('ringkasanlaporan').textContent = dipilih.length + ' laporan ' + (tampilanLaporanArmada === 'selesai' ? 'selesai' : 'aktif') + ' ditampilkan.';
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
