// Hari ini (operator)
var sesi = wajibLogin('operator');
if (sesi) {
  pasangAtasOperator('hariini');
  judulHalaman('Hari ini');
  tampilRingkasanHari();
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
    keterangan = 'Periksa status SIO kamu dan hubungi Admin untuk penugasan berikutnya.';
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
    aman(judul) + '</h2>' + (unit && kerja ? '<p>' + aman(unit.model) + '</p>' : '') + '</div>' +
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
