// Hari ini (operator)
var sesi = wajibLogin('operator');
if (sesi) {
  pasangAtasOperator('hariini');
  judulHalaman('Hari ini');
  tampilRingkasanHari();
  tampilSaldoHari();
  tampilAlurHari();
  setInterval(function () {
    var jam = el('jamabsenhari');
    if (jam) jam.textContent = jamSekarang();
  }, 30000);
}

function tampilSaldoHari() {
  var izin = jatahIzin(sesi.id), rekap = rekapBulan(sesi.id, bulanDari(hariIni()));
  el('sisaizinhari').textContent = izin.sisa;
  el('jatahizinhari').textContent = 'dari ' + izin.jatah + ' hari';
  el('masukhari').textContent = rekap.hadir + rekap.terlambat;
  el('alpahari').textContent = 'hari, ' + rekap.alpa + ' alpa';
}

function tampilAlurHari() {
  var hari = hariIni(), sel = selJadwal(sesi.id, hari), status = statusHari(sesi.id, hari);
  var kerja = apakahKerja(sel) && status !== 'izin' && status !== 'sakit';
  var absen = absenPada(sesi.id, hari), sudahAbsen = !!absen;
  var bisaCek = kerja && sudahAbsen && sel !== 'C' && !!cariUnit(sel);
  // status cek alat diambil dari laporan kerja (js/cekalat.js)
  var lap = laporanKerjaPada(sesi.id, hari);
  var sudahAwal = !!lap, sudahAkhir = !!(lap && lap.akhir);
  var langkah = [
    { judul: 'Absen di pos kumpul', detail: sudahAbsen ? labelStatus(absen.status) + ' · ' + absen.jam : kerja ? 'Sekarang' : 'Tidak perlu absen hari ini',
      href: kerja ? 'absen.html' : '', selesai: sudahAbsen, aktif: kerja && !sudahAbsen },
    { judul: 'Cek alat sebelum kerja', detail: sudahAwal ? 'Selesai · ' + lap.awal.jam + ' · meter ' + angka(lap.awal.meter) : !kerja ? 'Tidak ada tugas kerja hari ini' : sel === 'C' ? 'Menunggu penugasan unit' : !sudahAbsen ? 'Absen terlebih dahulu' : 'Foto meter + 10 item kondisi',
      href: bisaCek && !sudahAwal ? 'cekalat.html' : '', selesai: sudahAwal, aktif: bisaCek && !sudahAwal },
    { judul: 'Cek alat setelah kerja', detail: sudahAkhir ? 'Selesai · ' + lap.akhir.jam + ' · meter ' + angka(lap.akhir.meter) : !kerja ? 'Tidak ada tugas kerja hari ini' : sel === 'C' ? 'Menunggu penugasan unit' : sudahAwal ? 'Sebelum pulang' : 'Sebelum pulang · menunggu cek awal',
      href: sudahAwal ? 'cekalat.html' : '', selesai: sudahAkhir, aktif: sudahAwal && !sudahAkhir }
  ];
  var jumlahSelesai = langkah.filter(function (l) { return l.selesai; }).length;
  el('judulalurhari').textContent = 'Urutan kerja · ' + jumlahSelesai + ' dari 3';
  el('langkahhari').innerHTML = langkah.map(function (l, i) {
    var isi = '<span class="nomorlangkah">' + (l.selesai ? ikon('centang', 16) + '<span class="sembunyi">Selesai</span>' : i + 1) + '</span>' +
      '<span class="tekslangkah"><b>' + aman(l.judul) + '</b><small>' + aman(l.detail) + '</small></span>' +
      (l.href ? ikon('kanan', 16) : '');
    return '<li class="' + (l.aktif ? 'langkahaktif' : l.selesai ? 'langkahselesai' : '') + '">' +
      (l.href ? '<a href="' + l.href + '"' + (l.aktif ? ' aria-current="step"' : '') + '>' + isi + '</a>' : '<div class="langkahterkunci">' + isi + '</div>') + '</li>';
  }).join('');

  var href = !kerja ? 'jadwal.html' : !sudahAbsen ? 'absen.html' : bisaCek ? 'cekalat.html' : 'absen.html';
  var teks = !kerja ? 'Lihat jadwal' : !sudahAbsen ? 'Absen sekarang · <span id="jamabsenhari">' + aman(jamSekarang()) + '</span>' :
    !bisaCek ? 'Lihat absen hari ini' : !sudahAwal ? 'Cek alat sebelum kerja' : !sudahAkhir ? 'Cek alat setelah kerja' : 'Lihat laporan alat hari ini';
  el('aksihari').innerHTML = '<a class="tombol utama penuh" href="' + href + '">' + teks + '</a>';
}

function tampilRingkasanHari() {
  var d = ambilData(), op = cariOperator(sesi.id), hari = hariIni();
  var sel = selJadwal(op.id, hari), status = statusHari(op.id, hari);
  var unit = apakahKerja(sel) && sel !== 'C' ? cariUnit(sel) : null;
  var jam = new Date().getHours();
  var salam = jam < 11 ? 'Pagi' : jam < 15 ? 'Siang' : jam < 18 ? 'Sore' : 'Malam';
  var pesan = 'Jadwal kamu hari ini belum tersedia.';
  var judul = 'Belum ada jadwal', keterangan = 'Hubungi Admin untuk memastikan penugasan hari ini.';
  var kerja = apakahKerja(sel) && status !== 'izin' && status !== 'sakit';

  if (status === 'izin' || status === 'sakit') {
    pesan = status === 'sakit' ? 'Kamu izin sakit hari ini.' : 'Izin kamu hari ini sudah disetujui.';
    judul = status === 'sakit' ? 'Izin sakit' : 'Izin disetujui';
    keterangan = 'Kamu tidak perlu absen atau berangkat kerja hari ini.';
  } else if (sel === 'X') {
    pesan = 'Kamu tidak dijadwalkan hari ini.';
    judul = 'Tidak dijadwalkan';
    keterangan = alasanSertifikasiJadwal(op.id, hari) || 'Periksa status SIO kamu dan hubungi Admin untuk penugasan berikutnya.';
  } else if (sel === 'L') {
    pesan = 'Hari ini jadwal libur kamu.';
    judul = 'Libur';
    keterangan = 'Kamu tidak perlu absen hari ini. Lihat Jadwal untuk penugasan berikutnya.';
  } else if (sel === 'C') {
    pesan = 'Kamu bertugas sebagai cadangan hari ini.';
    judul = 'Cadangan';
    keterangan = 'Belum ada unit yang ditugaskan. Tunggu arahan Admin di pos kumpul.';
  } else if (unit) {
    pesan = 'Kamu pegang ' + unit.id + ' hari ini.';
    judul = unit.id;
    keterangan = '';
  }

  el('tanggalhari').textContent = NAMA_HARI[hariKe(hari)] + ', ' + dariISO(hari).getDate() + ' ' +
    NAMA_BULAN[dariISO(hari).getMonth()] + ' · masuk ' + d.kebijakan.jamMasuk;
  el('sapaanhari').textContent = salam + ', ' + op.nama.split(' ')[0] + '. ' + pesan;
  el('tugashari').innerHTML = '<div class="kepalatugas"><h2' + (unit && kerja ? ' class="mono"' : '') + '>' +
    (unit && kerja ? labelAlat(unit.jenis, judul) : aman(judul)) + '</h2>' + (unit && kerja ? '<p>' + aman(unit.model) + '</p>' : '') + '</div>' +
    (keterangan ? '<p class="keterangantugas">' + aman(keterangan) + '</p>' : '') +
    (kerja ? '<p class="postugas">' + ikon('pin', 16) + '<span>Kumpul di ' +
      aman((absenPada(op.id, hari) || {}).pos || POS_KUMPUL[0]) + '</span></p>' : '');

  var sio = statusSIO(op), peringatan = el('peringatansio');
  peringatan.hidden = sio === 'berlaku';
  if (!peringatan.hidden) {
    var teks = sio === 'habis' ? 'SIO kamu sudah habis ' + tglPendek(op.sio.sampai) + '. Kamu tidak bisa dijadwalkan.' :
      sio === 'ditinjau' ? 'SIO baru kamu sedang ditinjau Admin. Masa berlaku SIO saat ini sampai ' + tglPendek(op.sio.sampai) + '.' :
      'SIO kamu habis ' + tglPendek(op.sio.sampai) + '. Lewat dari itu, kamu tidak bisa dijadwalkan.';
    peringatan.className = 'catatan peringatansio ' + (sio === 'habis' ? 'merah' : sio === 'ditinjau' ? 'biru' : 'kuning');
    peringatan.innerHTML = ikon(sio === 'ditinjau' ? 'info' : 'awas', 18) + '<p>' + aman(teks) +
      '</p><a class="tombol tautan" href="sio.html">' + (sio === 'ditinjau' ? 'Lihat SIO' : 'Perpanjang') + '</a>';
  }
}
