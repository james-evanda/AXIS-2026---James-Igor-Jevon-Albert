// Absen (operator)
var sesi = wajibLogin('operator');
var tanggalFormAbsen = '', mengirimAbsen = false;
var AKURASI_ABSEN_MAKS = 50;
var lokasiAbsenLayak = false;
var pakaiSimulasi = false; // cuma untuk pos contoh, supaya demo bisa dicoba dari mana saja
if (sesi) {
  pasangAtasOperator('absen');
  judulHalaman('Absen');
  el('kembaliabsen').insertAdjacentHTML('afterbegin', ikon('kiri', 16));
  el('ceklokasiabsen').addEventListener('click', function () { cekLokasiAbsen(false); });
  el('simulasilokasi').addEventListener('click', function () { cekLokasiAbsen(true); });
  pantauForm(el('formabsen'), aturanAbsen());
  el('formabsen').addEventListener('submit', kirimAbsen);
  tampilFormAbsen();
  setInterval(function () { el('jamabsen').textContent = jamSekarang(); }, 30000);
}

function mintaPosisiAbsen() {
  return new Promise(function (resolve, reject) {
    if (!window.isSecureContext || !navigator.geolocation) {
      reject(new Error('Pemeriksaan lokasi memerlukan HTTPS atau localhost dan peramban yang mendukung geolokasi.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(resolve, function (err) {
      var pesan = {
        1: 'Izin lokasi ditolak. Izinkan akses lokasi di pengaturan peramban, lalu coba lagi.',
        2: 'Lokasi perangkat tidak tersedia. Aktifkan layanan lokasi, lalu coba lagi.',
        3: 'Waktu pemeriksaan lokasi habis. Coba lagi.'
      };
      reject(new Error(pesan[err.code] || pesan[2]));
    }, { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 });
  });
}

function bolehSimulasiLokasi(lokasi) {
  return !!lokasi && lokasi.aktif && lokasi.simulasi === true && LOKASI_ABSENSI_CONTOH.some(function (contoh) {
    return ['id', 'nama', 'proyek', 'lintang', 'bujur'].every(function (k) { return lokasi[k] === contoh[k]; });
  });
}

function posisiAbsen(lokasi) {
  if (!pakaiSimulasi) return mintaPosisiAbsen();
  if (!bolehSimulasiLokasi(lokasi)) return Promise.reject(new Error('Lokasi simulasi hanya tersedia untuk pos contoh.'));
  var geser = Math.min(0.00018, lokasi.radiusMeter / 225000);
  return Promise.resolve({
    lokasiSimulasiId: lokasi.id, timestamp: Date.now(),
    coords: { latitude: lokasi.lintang + geser, longitude: lokasi.bujur, accuracy: 10 }
  });
}

function periksaLokasiAbsen(posisi, lokasi) {
  var simulasi = !!posisi.lokasiSimulasiId;
  if (simulasi && (!bolehSimulasiLokasi(lokasi) || lokasi.id !== posisi.lokasiSimulasiId)) {
    throw new Error('Pos absensi berubah. Periksa ulang lokasi sebelum absen.');
  }
  var coords = posisi.coords;
  var titik = { lintang: coords.latitude, bujur: coords.longitude };
  var validasi = validasiGeofenceAbsensi(titik, lokasi);
  if (validasi.jarakMeter === null) {
    throw new Error(validasi.status === 'posisi_tidak_valid' ? 'Koordinat perangkat tidak valid.' : 'Lokasi pos kumpul tidak tersedia atau tidak aktif.');
  }
  tampilPetaAbsen(lokasi, titik);
  if (!Number.isFinite(coords.accuracy) || coords.accuracy < 0 || coords.accuracy > AKURASI_ABSEN_MAKS) {
    throw new Error('Lokasi terdeteksi, tetapi akurasinya belum memadai. Coba lagi di area terbuka (maksimal ' + AKURASI_ABSEN_MAKS + ' m).');
  }
  var pesan = (validasi.layak ? 'Kamu berada dalam jangkauan pos.' : 'Kamu berada di luar jangkauan pos.') +
    ' Jarak ' + angka(validasi.jarakMeter) + ' m · radius ' + angka(lokasi.radiusMeter) + ' m · akurasi ±' + angka(coords.accuracy) + ' m.';
  if (simulasi) pesan = 'Lokasi simulasi. ' + pesan;
  el('hasillokasiabsen').textContent = pesan;
  if (!validasi.layak) throw new Error(pesan);
  var bukti = {
    lokasiId: lokasi.id, lintang: titik.lintang, bujur: titik.bujur,
    akurasiMeter: coords.accuracy, jarakMeter: validasi.jarakMeter, radiusMeter: lokasi.radiusMeter,
    status: validasi.status, waktu: posisi.timestamp
  };
  if (simulasi) bukti.simulasi = true;
  return bukti;
}

function lokasiPosAbsen() {
  var op = sesi && cariOperator(sesi.id);
  if (!op) return null;
  var tugas = penugasanKontrakPada(ambilData(), hariIni()).find(function (p) { return p.opId === op.id; });
  var id = tugas ? tugas.lokasiId : op.lokasiAbsensiId || 'POS-UTAMA';
  return daftarLokasiAbsensi().find(function (l) { return l && l.id === id; });
}

async function cekLokasiAbsen(simulasi) {
  var tombol = el('ceklokasiabsen'), hasil = el('hasillokasiabsen');
  if (tombol.disabled || mengirimAbsen) return;
  pakaiSimulasi = simulasi === true;
  lokasiAbsenLayak = false;
  el('kirimabsen').disabled = true;
  tombol.disabled = true;
  hasil.textContent = 'Mendeteksi lokasi…';
  try {
    var lokasi = lokasiPosAbsen();
    if (!validasiGeofenceAbsensi(lokasi, lokasi).layak) throw new Error('Lokasi pos kumpul tidak tersedia atau tidak aktif.');
    tampilPetaAbsen(lokasi);
    periksaLokasiAbsen(await posisiAbsen(lokasi), lokasi);
    lokasiAbsenLayak = true;
  } catch (err) {
    hasil.textContent = err.message;
  } finally {
    tombol.disabled = false;
    el('kirimabsen').disabled = !lokasiAbsenLayak;
  }
}

function aturanAbsen() {
  return {
    siap: function () { return el('siapabsen').checked ? '' : 'Centang pernyataan setelah kamu berada di pos kumpul dan siap bekerja.'; }
  };
}

function alasanTidakAbsen(hari) {
  var sel = selJadwal(sesi.id, hari), status = statusHari(sesi.id, hari);
  if (status === 'izin' || status === 'sakit') return 'Izin kamu hari ini sudah disetujui. Kamu tidak perlu absen.';
  if (sel === 'X') return 'Kamu tidak dijadwalkan hari ini. ' +
    (alasanSertifikasiJadwal(sesi.id, hari) || 'Periksa status SIO dan hubungi Admin.');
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
  lokasiAbsenLayak = false;
  el('kirimabsen').disabled = true;
  if (!absen && !alasan) {
    var lokasi = lokasiPosAbsen();
    el('posabsen').value = lokasi ? lokasi.nama + ', ' + lokasi.proyek : 'Tidak tersedia';
    el('hasillokasiabsen').textContent = validasiGeofenceAbsensi(lokasi, lokasi).layak ? '' : 'Lokasi pos kumpul tidak tersedia atau tidak aktif.';
    tampilPetaAbsen(lokasi);
    el('kotaksimulasi').hidden = !bolehSimulasiLokasi(lokasi);
  }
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

async function kirimAbsen(e) {
  e.preventDefault();
  if (mengirimAbsen || !lokasiAbsenLayak || !cekForm(el('formabsen'), aturanAbsen())) return;
  var aktif = ambilSesi();
  if (!aktif || aktif.id !== sesi.id || aktif.peran !== 'operator') {
    location.href = '../index.html';
    return;
  }
  mengirimAbsen = true;
  el('kirimabsen').disabled = true;
  el('ceklokasiabsen').disabled = true;
  lokasiAbsenLayak = false;
  el('hasillokasiabsen').textContent = 'Memeriksa ulang lokasi…';
  try {
    var posisi;
    try { posisi = await posisiAbsen(lokasiPosAbsen()); }
    catch (err) {
      el('hasillokasiabsen').textContent = err.message;
      return;
    }
    aktif = ambilSesi();
    if (!aktif || aktif.id !== sesi.id || aktif.peran !== 'operator') {
      location.href = '../index.html';
      return;
    }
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
    var lokasi = lokasiPosAbsen(), bukti;
    el('posabsen').value = lokasi ? lokasi.nama + ', ' + lokasi.proyek : 'Tidak tersedia';
    try { bukti = periksaLokasiAbsen(posisi, lokasi); }
    catch (err) {
      el('hasillokasiabsen').textContent = err.message;
      return;
    }
    lokasiAbsenLayak = true;
    if (!cekForm(el('formabsen'), aturanAbsen())) return;
    var jam = duaDigit(sekarang.getHours()) + ':' + duaDigit(sekarang.getMinutes());
    var absen = { opId: sesi.id, tanggal: hari, jam: jam, pos: lokasi.nama + ', ' + lokasi.proyek, buktiLokasi: bukti,
      status: jam > terbaru.kebijakan.jamMasuk ? 'terlambat' : 'hadir' };
    var auditLama = terbaru.audit.slice();
    terbaru.absen.push(absen);
    catat(sesi.nama, sesi.peran, 'Absen di ' + absen.pos + ' pukul ' + jam + ' (' + labelStatus(absen.status) + (bukti.simulasi ? ', lokasi simulasi' : '') + ')');
    try {
      // simpanData() tidak mengembalikan hasil; di sini kegagalan harus membatalkan absen dan audit.
      localStorage.setItem(KUNCI_DATA, JSON.stringify(terbaru));
    } catch (err) {
      terbaru.absen.pop();
      terbaru.audit = auditLama;
      throw new Error('Absen belum tersimpan. Penyimpanan browser tidak tersedia atau penuh. Coba lagi setelah tersedia ruang.');
    }
    tampilFormAbsen();
    pasangAtasOperator('absen');
    el('statusabsen').focus();
    kabari('Absen berhasil dicatat pukul ' + jam + '.');
  } catch (err) {
    kabari(err instanceof SyntaxError ? 'Data tidak dapat dibaca. Muat ulang halaman sebelum mencoba lagi.' : err.message, 'gagal');
  } finally {
    mengirimAbsen = false;
    el('ceklokasiabsen').disabled = false;
    el('kirimabsen').disabled = !lokasiAbsenLayak;
  }
}
