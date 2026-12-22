// Absen (operator)
var sesi = wajibLogin('operator');
var tanggalFormAbsen = '', mengirimAbsen = false;
var AKURASI_ABSEN_MAKS = 50;
var permintaanLokasiAbsen = 0;
if (sesi) {
  pasangAtasOperator('hariini');
  judulHalaman('Absen');
  el('kembaliabsen').insertAdjacentHTML('afterbegin', ikon('kiri', 16));
  el('posabsen').innerHTML = POS_KUMPUL.map(function (pos) {
    return '<option value="' + aman(pos) + '">' + aman(pos) + '</option>';
  }).join('');
  el('ceklokasiabsen').addEventListener('click', cekLokasiAbsen);
  el('posabsen').addEventListener('change', function () {
    permintaanLokasiAbsen++;
    el('ceklokasiabsen').disabled = false;
    el('hasillokasiabsen').textContent = '';
    tampilPetaAbsen(lokasiPosAbsen());
  });
  pantauForm(el('formabsen'), aturanAbsen());
  el('formabsen').addEventListener('submit', kirimAbsen);
  tampilFormAbsen();
  setInterval(function () { el('jamabsen').textContent = jamSekarang(); }, 30000);
}

function cekLokasiAbsen() {
  var tombol = el('ceklokasiabsen'), hasil = el('hasillokasiabsen');
  if (tombol.disabled) return;
  if (!window.isSecureContext || !navigator.geolocation) {
    hasil.textContent = 'Pemeriksaan lokasi memerlukan HTTPS atau localhost dan peramban yang mendukung geolokasi.';
    return;
  }
  var lokasi = lokasiPosAbsen();
  var req = ++permintaanLokasiAbsen;
  function tampilHasil(pesan) {
    if (req !== permintaanLokasiAbsen) return;
    hasil.textContent = pesan;
    tombol.disabled = false;
  }
  tombol.disabled = true;
  hasil.textContent = 'Mendeteksi lokasi…';
  tampilPetaAbsen(lokasi);
  navigator.geolocation.getCurrentPosition(function (posisi) {
    if (req !== permintaanLokasiAbsen) return;
    var coords = posisi.coords;
    var titik = { lintang: coords.latitude, bujur: coords.longitude };
    var validasi = validasiGeofenceAbsensi(titik, lokasi);
    tampilPetaAbsen(lokasi, titik);
    if (validasi.jarakMeter === null) {
      tampilHasil(validasi.status === 'posisi_tidak_valid' ? 'Koordinat perangkat tidak valid.' : 'Lokasi pos kumpul tidak tersedia atau tidak aktif.');
    } else if (!Number.isFinite(coords.accuracy) || coords.accuracy < 0 || coords.accuracy > AKURASI_ABSEN_MAKS) {
      tampilHasil('Lokasi terdeteksi, tetapi akurasinya belum memadai. Coba lagi di area terbuka (maksimal ' + AKURASI_ABSEN_MAKS + ' m).');
    } else {
      tampilHasil((validasi.layak ? 'Kamu berada dalam jangkauan pos.' : 'Kamu berada di luar jangkauan pos.') +
        ' Jarak ' + angka(validasi.jarakMeter) + ' m · radius ' + angka(lokasi.radiusMeter) + ' m · akurasi ±' + angka(coords.accuracy) + ' m.');
    }
  }, function (err) {
    var pesan = {
      1: 'Izin lokasi ditolak. Izinkan akses lokasi di pengaturan peramban, lalu coba lagi.',
      2: 'Lokasi perangkat tidak tersedia. Aktifkan layanan lokasi, lalu coba lagi.',
      3: 'Waktu pemeriksaan lokasi habis. Coba lagi.'
    };
    tampilHasil(pesan[err.code] || pesan[2]);
  }, { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 });
}

function lokasiPosAbsen() {
  var pos = el('posabsen').value;
  return daftarLokasiAbsensi().find(function (l) { return l && l.nama + ', ' + l.proyek === pos; });
}

function aturanAbsen() {
  return {
    pos: function (nilai) { return POS_KUMPUL.indexOf(nilai) < 0 ? 'Pilih pos kumpul yang tersedia.' : ''; },
    siap: function () { return el('siapabsen').checked ? '' : 'Centang pernyataan setelah kamu berada di pos kumpul dan siap bekerja.'; }
  };
}

function alasanTidakAbsen(hari) {
  var sel = selJadwal(sesi.id, hari), status = statusHari(sesi.id, hari);
  if (status === 'izin' || status === 'sakit') return 'Izin kamu hari ini sudah disetujui. Kamu tidak perlu absen.';
  if (sel === 'X') return 'Kamu tidak dijadwalkan hari ini. Periksa status SIO dan hubungi Admin.';
  if (sel === 'L') return 'Hari ini jadwal libur kamu. Kamu tidak perlu absen.';
  if (!apakahKerja(sel)) return 'Jadwal hari ini belum tersedia. Hubungi Admin sebelum absen.';
  return '';
}

function tampilFormAbsen() {
  var hari = hariIni(), sel = selJadwal(sesi.id, hari), absen = absenPada(sesi.id, hari);
  var alasan = alasanTidakAbsen(hari), status = el('statusabsen');
  tanggalFormAbsen = hari;
  el('langkahabsen').textContent = 'Langkah 1 dari 3' + (sel === 'C' ? ' · Cadangan' : apakahKerja(sel) ? ' · ' + sel : '');
  el('tekspernyataan').textContent = 'Saya sedang di pos kumpul dan siap ' +
    (sel === 'C' ? 'bertugas sebagai cadangan.' : 'berangkat dengan unit ' + sel + '.');
  el('jamabsen').textContent = jamSekarang();
  el('formabsen').hidden = !!absen || !!alasan;
  if (!absen && !alasan) tampilPetaAbsen(lokasiPosAbsen());
  el('kirimabsen').hidden = !!absen || !!alasan;
  el('selesaiabsen').hidden = !absen && !alasan;
  status.hidden = !absen && !alasan;
  if (absen) {
    status.className = 'kartu buktiabsen';
    status.innerHTML = '<h2>Absen hari ini sudah tercatat</h2><p>' + pill(absen.status) + '</p>' +
      '<p>' + aman(tglPanjang(absen.tanggal)) + ' · <b>' + aman(absen.jam) + '</b></p><p>' + aman(absen.pos) + '</p>';
  } else if (alasan) {
    status.className = 'catatan biru';
    status.textContent = alasan;
  }
  tampilRiwayatAbsen();
}

function tampilRiwayatAbsen() {
  var hari = hariIni(), bulan = bulanDari(hari);
  el('judulriwayatabsen').textContent = 'Riwayat ' + namaBulan(bulan);
  var baris = semuaTanggal(bulan).filter(function (tanggal) {
    if (tanggal > hari) return false;
    var status = statusHari(sesi.id, tanggal);
    // Hari ini belum menjadi alpa; tampilkan setelah absen atau izin disetujui.
    if (tanggal === hari) return !!absenPada(sesi.id, tanggal) || status === 'izin' || status === 'sakit';
    return !!selJadwal(sesi.id, tanggal) || !!absenPada(sesi.id, tanggal) || !!izinPada(sesi.id, tanggal);
  }).reverse().map(function (tanggal) {
    var absen = absenPada(sesi.id, tanggal), status = statusHari(sesi.id, tanggal);
    return '<li><div class="tanggalriwayat"><time datetime="' + tanggal + '">' +
      aman(HARI_PENDEK[hariKe(tanggal)] + ', ' + tglPendek(tanggal)) + '</time>' +
      (absen ? '<small>' + aman(absen.jam) + ' · ' + aman(absen.pos) + '</small>' : '') +
      '</div>' + pill(status) + '</li>';
  });
  el('isiriwayatabsen').innerHTML = baris.length ? '<ul class="daftar">' + baris.join('') + '</ul>' :
    '<p class="kosong">Belum ada riwayat absensi bulan ini.</p>';
}

function kirimAbsen(e) {
  e.preventDefault();
  if (mengirimAbsen) return;
  var aktif = ambilSesi();
  if (!aktif || aktif.id !== sesi.id || aktif.peran !== 'operator') {
    location.href = '../index.html';
    return;
  }
  mengirimAbsen = true;
  el('kirimabsen').disabled = true;
  try {
    // Ambil keadaan terbaru agar jadwal, izin, dan absen dari tab lain ikut diperiksa.
    var mentah = localStorage.getItem(KUNCI_DATA);
    if (!mentah) throw new Error('Data demo berubah. Muat ulang halaman sebelum mencoba lagi.');
    var terbaru = JSON.parse(mentah);
    if (!terbaru || !Array.isArray(terbaru.absen) || !Array.isArray(terbaru.audit) || !terbaru.jadwal) {
      throw new Error('Data tidak dapat dibaca. Muat ulang halaman sebelum mencoba lagi.');
    }
    dataSekarang = terbaru;
    var sekarang = new Date(), hari = keISO(sekarang);
    if (hari !== tanggalFormAbsen) {
      el('siapabsen').checked = false;
      tampilFormAbsen();
      kabari('Tanggal sudah berganti. Periksa kembali jadwal dan pernyataan kamu.', 'info');
      return;
    }
    if (absenPada(sesi.id, hari) || alasanTidakAbsen(hari)) {
      tampilFormAbsen();
      el('statusabsen').focus();
      return;
    }
    if (!cekForm(el('formabsen'), aturanAbsen())) return;
    var jam = duaDigit(sekarang.getHours()) + ':' + duaDigit(sekarang.getMinutes());
    var absen = { opId: sesi.id, tanggal: hari, jam: jam, pos: el('posabsen').value,
      status: jam > terbaru.kebijakan.jamMasuk ? 'terlambat' : 'hadir' };
    var auditLama = terbaru.audit.slice();
    terbaru.absen.push(absen);
    catat(sesi.nama, sesi.peran, 'Absen di ' + absen.pos + ' pukul ' + jam + ' (' + labelStatus(absen.status) + ')');
    try {
      // simpanData() tidak mengembalikan hasil; di sini kegagalan harus membatalkan absen dan audit.
      localStorage.setItem(KUNCI_DATA, JSON.stringify(terbaru));
    } catch (err) {
      terbaru.absen.pop();
      terbaru.audit = auditLama;
      throw new Error('Absen belum tersimpan. Penyimpanan browser tidak tersedia atau penuh. Coba lagi setelah tersedia ruang.');
    }
    tampilFormAbsen();
    pasangAtasOperator('hariini');
    el('statusabsen').focus();
    kabari('Absen berhasil dicatat pukul ' + jam + '.');
  } catch (err) {
    kabari(err instanceof SyntaxError ? 'Data tidak dapat dibaca. Muat ulang halaman sebelum mencoba lagi.' : err.message, 'gagal');
  } finally {
    mengirimAbsen = false;
    el('kirimabsen').disabled = false;
  }
}
