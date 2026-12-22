// Jadwal operator (admin)
var sesi = wajibLogin('admin');
var bulanJadwal = bulanDariUrl();
if (sesi) {
  pasangAtasKantor('admin', 'jadwal');
  judulHalaman('Jadwal operator');
  el('pilihbulan').innerHTML = daftarBulanJadwal().map(function (b) {
    return '<a href="jadwal.html?bulan=' + b + '"' + (b === bulanJadwal ? ' aria-current="page"' : '') + '>' + namaBulan(b) + '</a>';
  }).join('');
  pasangFilterJadwal(bulanJadwal);
  el('gulirjadwal').addEventListener('click', function (e) {
    var sel = e.target.closest('button.seljadwal');
    if (sel) bukaUbahSel(sel.dataset.op, sel.dataset.tgl);
  });
  el('buatulang').addEventListener('click', function () {
    konfirmasi('Buat ulang rotasi ' + namaBulan(bulanJadwal) + '?',
      'Jadwal mulai hari ini sampai akhir bulan dibuat ulang dari rotasi. Penugasan manual diganti. Tanda lembur tetap berlaku untuk shift yang masih dijadwalkan bekerja. Tanggal yang sudah lewat tidak berubah.',
      'Buat ulang', function () { buatRotasi(); });
  });
  tampilHalamanJadwal();
}

function buatRotasi() {
  var hasil = buatRotasiBulan(bulanJadwal, ambilData().akun.admin.nama);
  if (!hasil.ok) { kabari(hasil.pesan, 'gagal'); return; }
  kabari('Jadwal ' + namaBulan(bulanJadwal) + ' sudah dibuat.');
  tampilHalamanJadwal();
}

function tampilHalamanJadwal() {
  var ada = adaJadwal(bulanJadwal);
  el('belumjadwal').hidden = ada;
  el('kartustat').hidden = !ada;
  el('kartujadwal').hidden = !ada;
  if (!ada) {
    el('belumjadwal').innerHTML = '<p>Jadwal ' + aman(namaBulan(bulanJadwal)) + ' belum dibuat.</p>' +
      '<button type="button" class="tombol utama" onclick="buatRotasi()">Buat jadwal ' + aman(namaBulan(bulanJadwal)) + '</button>';
    return;
  }
  var s = statistikJadwal(bulanJadwal);
  el('statsio').textContent = s.sioPenuh + ' / ' + s.jumlahOperator;
  el('statrata').textContent = desimal(s.rataMasuk) + ' orang';
  el('statrentang').textContent = s.minMasuk + ' s.d. ' + s.maksMasuk;
  el('statlembur').textContent = s.minLembur + ' s.d. ' + s.maksLembur + ' hari';
  tampilTabelJadwal(bulanJadwal);
}
