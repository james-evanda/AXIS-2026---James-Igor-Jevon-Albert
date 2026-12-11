// Ringkasan (manajemen)
var sesi = wajibLogin('manajemen');
if (sesi) {
  pasangAtasKantor('manajemen', 'ringkasan');
  judulHalaman('Ringkasan');
  el('tanggalringkasan').textContent = tglPanjang(hariIni());
  tampilRingkasan();
  el('lihatgrafik').addEventListener('click', function () { gantiTampilan(false); });
  el('lihattabel').addEventListener('click', function () { gantiTampilan(true); });
}

function stat(label, nilai, warna, ket) {
  return '<div class="stat"><small>' + label + '</small><b' + (warna ? ' class="' + warna + '"' : '') + '>' + nilai + '</b>' +
    (ket ? '<small>' + ket + '</small>' : '') + '</div>';
}

function tampilPerhatian() {
  var daftar = perluPerhatian();
  el('daftarperhatian').innerHTML = daftar.length ? daftar.map(function (p) {
    return '<li class="perhatian ' + p.warna + '"><div><b>' + aman(p.teks) + '</b><p>' + aman(p.detail) + '</p></div>' +
      (p.tautan ? '<a class="tombol kedua" href="' + p.tautan + '">Buka</a>' : '') + '</li>';
  }).join('') : '<li class="kosong">Tidak ada yang perlu diputuskan sekarang.</li>';
}

function tampilHariIni() {
  var h = kehadiranTanggal(hariIni()), masuk = h.hadir + h.terlambat;
  el('stathariini').innerHTML =
    stat('Sudah absen', masuk + ' / ' + h.terjadwal, '', 'dari yang dijadwalkan') +
    stat('Terlambat', h.terlambat, h.terlambat ? 'kuning' : '') +
    stat('Belum absen', h.belum, '', 'jam masuk ' + ambilData().kebijakan.jamMasuk) +
    stat('Izin / sakit', h.izin);
}

function tampilArmada() {
  var a = ringkasanArmada();
  el('statarmada').innerHTML =
    stat('Siap pakai', a.siap + ' / ' + a.total) +
    stat('Rusak', a.rusak, a.rusak ? 'merah' : '') +
    stat('Diperbaiki', a.diperbaiki, a.diperbaiki ? 'kuning' : '') +
    stat('Laporan aktif', a.laporanAktif);
}

// grafik batang bertumpuk, satu batang satu hari. skala tetap dari 0 sampai yang dijadwalkan terbanyak
function tampilGrafik() {
  var data = kehadiranTerakhir(14);
  var maks = Math.max.apply(null, data.map(function (h) { return h.terjadwal; })) || 1;
  var urutan = [['alpa', 'Alpa'], ['izin', 'Izin/sakit'], ['terlambat', 'Terlambat'], ['hadir', 'Hadir']];
  el('grafikhadir').innerHTML = '<div class="sumbuy" aria-hidden="true"><span>' + maks + '</span><span>' + Math.round(maks / 2) + '</span><span>0</span></div>' +
    '<ol class="batanghadir" aria-label="Grafik kehadiran 14 hari, detail angka ada di tampilan tabel">' + data.map(function (h) {
      var masuk = h.hadir + h.terlambat, persen = h.terjadwal ? Math.round(masuk / h.terjadwal * 100) : 0;
      var ket = tglPanjang(h.tanggal) + ': hadir ' + h.hadir + ', terlambat ' + h.terlambat + ', izin/sakit ' + h.izin + ', alpa ' + h.alpa + ' dari ' + h.terjadwal + ' terjadwal';
      var d = dariISO(h.tanggal);
      return '<li tabindex="0" aria-label="' + aman(ket) + '">' +
        '<div class="tumpukbatang" style="height:calc((100% - 22px) * ' + (h.terjadwal / maks).toFixed(3) + ')">' +
        urutan.map(function (u) {
          return h[u[0]] ? '<span class="' + u[0] + '" style="flex-grow:' + h[u[0]] + '"></span>' : '';
        }).join('') + '</div>' +
        '<div class="infobatang" role="tooltip"><b>' + aman(tglLengkap(h.tanggal)) + '</b>' +
        urutan.slice().reverse().map(function (u) { return '<span><i class="' + u[0] + '"></i>' + u[1] + ' <b>' + h[u[0]] + '</b></span>'; }).join('') +
        '<span>Masuk ' + persen + '%</span></div>' +
        '<small class="' + (akhirPekan(h.tanggal) ? 'sabmin' : '') + '">' + d.getDate() + '/' + (d.getMonth() + 1) + '</small></li>';
    }).join('') + '</ol>';

  el('tabelhadir').innerHTML = tabel(
    [['Tanggal'], ['Hadir'], ['Terlambat'], ['Izin / sakit'], ['Alpa'], ['Terjadwal'], ['Masuk']],
    data.map(function (h) {
      var masuk = h.hadir + h.terlambat;
      return [aman(tglPanjang(h.tanggal)), h.hadir, h.terlambat, h.izin, h.alpa, h.terjadwal, (h.terjadwal ? Math.round(masuk / h.terjadwal * 100) : 0) + '%'];
    }), '');
}

function gantiTampilan(tabelDipilih) {
  el('grafikhadir').hidden = tabelDipilih;
  document.querySelector('.legendagrafik').hidden = tabelDipilih;
  el('tabelhadir').hidden = !tabelDipilih;
  [['lihatgrafik', !tabelDipilih], ['lihattabel', tabelDipilih]].forEach(function (x) {
    el(x[0]).classList.toggle('aktif', x[1]);
    el(x[0]).setAttribute('aria-pressed', x[1]);
  });
}

function tampilBulan() {
  var bulan = bulanDari(hariIni()), r = ringkasanBulan(bulan);
  el('judulbulan').textContent = namaBulan(bulan) + ' sampai kemarin';
  el('statbulan').innerHTML =
    stat('Tingkat kehadiran', String(r.persenHadir).replace('.', ',') + '%') +
    stat('Terlambat', r.terlambat, r.terlambat ? 'kuning' : '', 'kali') +
    stat('Alpa', r.alpa, r.alpa ? 'merah' : '', 'hari') +
    stat('Shift akhir pekan', r.akhirPekan, '', 'hari lembur');
  el('daftartelat').innerHTML = r.seringTelat.length ? r.seringTelat.map(function (x) {
    return '<li><span>' + aman(x.op.nama) + ' <small class="kecil">' + aman(namaJenis(x.op.jenis)) + '</small></span><b>' + x.terlambat + '×</b></li>';
  }).join('') : '<li class="kosong">Belum ada yang terlambat bulan ini.</li>';
}

function tampilBiaya() {
  var bulan = bulanDari(hariIni()), kira = perkiraanGaji(bulan), akhir = gajiTerakhir(), k = ambilData().kebijakan;
  var isi = '<div class="barisstat duastat">' +
    (kira.ok ? stat('Perkiraan gaji ' + namaBulan(bulan), rupiah(kira.total), '', 'dihitung dari absensi sampai hari ini') : stat('Perkiraan gaji ' + namaBulan(bulan), '-', '', aman(kira.pesan))) +
    (akhir ? stat('Gaji ' + namaBulan(akhir.bulan), rupiah(akhir.total), '', pill(akhir.status)) : stat('Gaji terakhir', '-', '', 'belum ada yang diajukan')) +
    '</div>' +
    '<ul class="rincianbiaya"><li><span>Upah harian</span><b>' + rupiah(k.upahHarian) + '</b></li>' +
    '<li><span>Lembur Sabtu dan Minggu</span><b>×' + String(k.pengaliLembur).replace('.', ',') + '</b></li>' +
    '<li><span>Potongan terlambat</span><b>' + k.potonganTelat + '% upah harian</b></li></ul>' +
    '<a href="kebijakan.html" class="kecil">Ubah di Kebijakan</a>';
  el('isibiaya').innerHTML = isi;
}

function tampilRingkasan() {
  tampilPerhatian();
  tampilHariIni();
  tampilArmada();
  tampilGrafik();
  tampilBulan();
  tampilBiaya();
}
