function koordinatAbsensiValid(pos) {
  return !!pos &&
    Number.isFinite(pos.lintang) && Math.abs(pos.lintang) <= 90 &&
    Number.isFinite(pos.bujur) && Math.abs(pos.bujur) <= 180;
}

function validasiGeofenceAbsensi(posisi, lokasi) {
  if (!lokasi) return { layak: false, status: 'lokasi_tidak_tersedia', jarakMeter: null };
  if (lokasi.aktif !== true) return { layak: false, status: 'lokasi_nonaktif', jarakMeter: null };
  if (!koordinatAbsensiValid(lokasi) || !Number.isFinite(lokasi.radiusMeter) || lokasi.radiusMeter <= 0) {
    return { layak: false, status: 'lokasi_tidak_valid', jarakMeter: null };
  }
  if (!posisi) return { layak: false, status: 'posisi_tidak_tersedia', jarakMeter: null };
  if (!koordinatAbsensiValid(posisi)) return { layak: false, status: 'posisi_tidak_valid', jarakMeter: null };

  var rad = Math.PI / 180;
  var dLintang = (posisi.lintang - lokasi.lintang) * rad;
  var dBujur = (posisi.bujur - lokasi.bujur) * rad;
  var a = Math.sin(dLintang / 2) ** 2 +
    Math.cos(lokasi.lintang * rad) * Math.cos(posisi.lintang * rad) * Math.sin(dBujur / 2) ** 2;
  var jarak = 2 * 6371000 * Math.asin(Math.sqrt(Math.min(1, a)));
  var layak = jarak <= lokasi.radiusMeter;
  return { layak: layak, status: layak ? 'dalam_radius' : 'luar_radius', jarakMeter: jarak };
}

// Rekap absensi bersama untuk halaman kantor. Tidak mengubah jadwal atau data tersimpan.
function statusAbsensiPada(opId, tanggal) {
  if (!selJadwal(opId, tanggal) && !absenPada(opId, tanggal) && !izinPada(opId, tanggal)) return 'tanpajadwal';
  return statusHari(opId, tanggal);
}

function rekapAbsensiBulan(opId, bulan) {
  var hasil = { hadir: 0, terlambat: 0, izin: 0, sakit: 0, alpa: 0 }, hari = hariIni();
  semuaTanggal(bulan).forEach(function (tanggal) {
    if (tanggal > hari) return;
    var status = statusAbsensiPada(opId, tanggal);
    if (Object.prototype.hasOwnProperty.call(hasil, status)) hasil[status]++;
  });
  return hasil;
}

function hitungLapanganPagi() {
  var hari = hariIni(), hasil = { terjadwal: 0, sudah: 0, terlambat: 0, belum: 0 };
  ambilData().operator.forEach(function (op) {
    if (!apakahKerja(selJadwal(op.id, hari))) return;
    var status = statusAbsensiPada(op.id, hari);
    if (status === 'izin' || status === 'sakit') return;
    hasil.terjadwal++;
    if (status === 'hadir' || status === 'terlambat') {
      hasil.sudah++;
      if (status === 'terlambat') hasil.terlambat++;
    } else {
      hasil.belum++;
    }
  });
  return hasil;
}

function tampilLapanganPagi() {
  var hasil = hitungLapanganPagi();
  ['terjadwal', 'sudah', 'terlambat', 'belum'].forEach(function (kunci) {
    el('lapangan' + kunci).textContent = hasil[kunci];
  });
  el('kosonglapangan').hidden = hasil.terjadwal > 0;
}

function dataKehadiran14Hari() {
  var d = ambilData(), hari = hariIni();
  return rentang(tambahHari(hari, -14), tambahHari(hari, -1)).map(function (tanggal) {
    var hasil = { tanggal: tanggal, hadir: 0, terlambat: 0, izin: 0, alpa: 0 };
    d.operator.forEach(function (op) {
      var status = statusAbsensiPada(op.id, tanggal);
      if (status === 'sakit') status = 'izin';
      if (Object.prototype.hasOwnProperty.call(hasil, status)) hasil[status]++;
    });
    return hasil;
  });
}

function keputusanPartnerUntukAbsen(data, absen) {
  return (data.verifikasiAbsensiPartner || []).filter(function (v) {
    return v.opId === absen.opId && v.tanggal === absen.tanggal && v.jamAbsen === absen.jam;
  });
}

function kunciKeputusanAbsensi(v) {
  return JSON.stringify([v.partnerId, v.kontrakId, v.opId, v.tanggal, v.jamAbsen, v.revisi]);
}

function simpanResolusiAbsensi(kunci, hasil, catatan) {
  return simpanAtomik(function (data) {
    var sesi = ambilSesi();
    var akun = sesi && ['admin', 'manajemen'].includes(sesi.peran) && data.akun[sesi.peran];
    if (!akun || akun.id !== sesi.id) throw galatPengguna('Sesi Admin atau Manajemen diperlukan.');
    var v = (data.verifikasiAbsensiPartner || []).find(function (x) { return kunciKeputusanAbsensi(x) === kunci; });
    if (!v || !['ditolak', 'tinjau'].includes(v.status)) throw galatPengguna('Keputusan ini tidak memerlukan penyelesaian.');
    var absen = data.absen.find(function (a) { return a.opId === v.opId && a.tanggal === v.tanggal && a.jam === v.jamAbsen; });
    var terbaru = absen && keputusanPartnerUntukAbsen(data, absen).filter(function (x) {
      return x.kontrakId === v.kontrakId && x.partnerId === v.partnerId;
    }).at(-1);
    var daftar = data.resolusiAbsensi || [];
    if (terbaru !== v || daftar.some(function (r) { return r.kunci === kunci; })) throw galatPengguna('Keputusan sudah berubah atau telah diselesaikan.');
    catatan = typeof catatan === 'string' ? catatan.trim() : '';
    if (!['absen_dikonfirmasi', 'selisih_dikonfirmasi'].includes(hasil) || catatan.length < 5 || catatan.length > 300) {
      throw galatPengguna('Pilih hasil peninjauan dan isi catatan 5–300 karakter.');
    }
    var resolusi = { kunci: kunci, hasil: hasil, catatan: catatan, oleh: akun.id, peran: sesi.peran, waktu: Date.now() };
    data.resolusiAbsensi = daftar.concat(resolusi);
    catat(akun.nama, sesi.peran, 'Menyelesaikan selisih absensi ' + v.opId + ' · ' + v.tanggal + ' (' + v.kontrakId + '): ' + catatan);
    return resolusi;
  });
}

function rincianKeputusanPartner(data, absen) {
  var daftar = keputusanPartnerUntukAbsen(data, absen);
  return daftar.map(function (v, i) {
    var kunci = kunciKeputusanAbsensi(v);
    var resolusi = (data.resolusiAbsensi || []).find(function (r) { return r.kunci === kunci; });
    var terbaru = !daftar.slice(i + 1).some(function (x) { return x.kontrakId === v.kontrakId && x.partnerId === v.partnerId; });
    var label = { disetujui: 'Terverifikasi', ditolak: 'Ditolak', tinjau: 'Perlu ditinjau' };
    var hasil = { absen_dikonfirmasi: 'Absensi dikonfirmasi', selisih_dikonfirmasi: 'Selisih dikonfirmasi' };
    var p = (data.partner || []).find(function (x) { return x.id === v.partnerId; });
    return '<dt>Keputusan Partner · Revisi ' + aman(v.revisi) + '</dt><dd>' +
      aman(label[v.status] + ' · ' + (p ? p.perusahaan : v.partnerId) + ' · ' + v.kontrakId + ' · ' + v.oleh + ' · ' + waktu(v.waktu)) +
      (v.catatan ? '<br>' + aman(v.catatan) : '') + '</dd>' +
      (resolusi ? '<dt>Resolusi internal</dt><dd>' + aman(hasil[resolusi.hasil] + ' · ' + resolusi.oleh + ' · ' + waktu(resolusi.waktu)) +
        '<br>' + aman(resolusi.catatan) + '</dd>' : terbaru && ['ditolak', 'tinjau'].includes(v.status) ?
        '<dd><button class="tombol tautan" type="button" data-resolusi-absensi="' + aman(kunci) + '">Catat resolusi internal</button></dd>' : '');
  }).join('');
}

function rincianLokasiAbsensi(absen, data) {
  var bukti = absen.buktiLokasi;
  var lengkap = bukti && bukti.status === 'dalam_radius' && typeof bukti.lokasiId === 'string' && bukti.lokasiId &&
    koordinatAbsensiValid(bukti) && Number.isFinite(bukti.radiusMeter) && bukti.radiusMeter > 0 &&
    Number.isFinite(bukti.jarakMeter) && bukti.jarakMeter >= 0 && bukti.jarakMeter <= bukti.radiusMeter &&
    Number.isFinite(bukti.akurasiMeter) && bukti.akurasiMeter >= 0 &&
    Number.isFinite(bukti.waktu) && Number.isFinite(new Date(bukti.waktu).getTime());
  var rincian = '<dt>Pos kumpul</dt><dd>' + aman(absen.pos || 'Tidak tercatat') + '</dd>';
  if (lengkap) {
    rincian += '<dt>ID lokasi</dt><dd>' + aman(bukti.lokasiId) + '</dd>' +
      '<dt>Koordinat tercatat</dt><dd>' + bukti.lintang.toFixed(6) + ', ' + bukti.bujur.toFixed(6) + '</dd>' +
      '<dt>Radius saat absen</dt><dd>' + bukti.radiusMeter + ' m</dd>' +
      '<dt>Jarak dari pos</dt><dd>' + bukti.jarakMeter.toFixed(1) + ' m</dd>' +
      '<dt>Akurasi lokasi</dt><dd>±' + bukti.akurasiMeter.toFixed(1) + ' m</dd>' +
      '<dt>Waktu pengambilan lokasi</dt><dd><time datetime="' + new Date(bukti.waktu).toISOString() + '">' +
      aman(waktu(bukti.waktu)) + '</time></dd>';
  }
  return '<details class="rincianlokasiabsensi"><summary>' + aman(tglLengkap(absen.tanggal) + ' · ' + absen.jam) + ' ' +
    (lengkap ? pill('berjalan', 'Bukti lokasi tercatat') : pill('nonaktif', 'Tanpa bukti lokasi')) +
    '</summary><dl>' + rincian + rincianKeputusanPartner(data, absen) + '</dl></details>';
}

function bukaRincianAbsensi(opId, bulan) {
  var op = cariOperator(opId);
  if (!op) return;
  var d = ambilData();
  var catatan = d.absen.filter(function (a) {
    return a.opId === opId && a.tanggal.slice(0, 7) === bulan;
  }).sort(function (a, b) { return b.tanggal.localeCompare(a.tanggal); });
  var isi = '<p class="petunjuk">' + aman(namaBulan(bulan)) + '</p><p class="teksbantu">' +
    aman(labelPosisiKerja(profilPosisiKerja(op, d))) + '</p>' +
    (catatan.length ? catatan.map(function (a) { return rincianLokasiAbsensi(a, d); }).join('') : '<p class="kosong">Belum ada catatan absen pada bulan ini.</p>');
  bukaModal('Rincian absensi · ' + op.nama, isi);
  if (isi.includes('data-resolusi-absensi=')) el('modal').addEventListener('click', function (e) {
    var tombol = e.target.closest('[data-resolusi-absensi]');
    if (tombol) bukaResolusiAbsensi(tombol.dataset.resolusiAbsensi, opId, bulan);
  });
}

function bukaResolusiAbsensi(kunci, opId, bulan) {
  bukaModal('Catat resolusi internal', '<form id="formresolusiabsensi" class="tumpuk">' +
    '<div class="isian"><label for="hasilresolusiabsensi">Hasil peninjauan</label><select id="hasilresolusiabsensi" name="hasil" required>' +
    '<option value="">Pilih hasil</option><option value="absen_dikonfirmasi">Absensi dikonfirmasi</option>' +
    '<option value="selisih_dikonfirmasi">Selisih dikonfirmasi</option></select></div>' +
    '<div class="isian"><label for="catatanresolusiabsensi">Catatan peninjauan</label><textarea id="catatanresolusiabsensi" name="catatan" rows="3" minlength="5" maxlength="300" required></textarea></div></form>',
    '<button class="tombol kedua" type="button" id="kembalikerincianabsensi">Kembali</button>' +
    '<button class="tombol utama" type="submit" form="formresolusiabsensi">Simpan resolusi</button>');
  el('kembalikerincianabsensi').addEventListener('click', function () { bukaRincianAbsensi(opId, bulan); });
  var form = el('formresolusiabsensi');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    try { simpanResolusiAbsensi(kunci, form.elements.hasil.value, form.elements.catatan.value); }
    catch (err) { kabari(err.message, 'gagal'); return; }
    bukaRincianAbsensi(opId, bulan);
    kabari('Resolusi internal disimpan.');
  });
}

function tampilGrafikKehadiran() {
  var data = dataKehadiran14Hari(), kunci = ['hadir', 'terlambat', 'izin', 'alpa'];
  var label = ['Hadir', 'Terlambat', 'Izin / sakit', 'Alpa'];
  var maksimum = Math.max.apply(null, [1].concat(data.map(function (h) { return h.hadir + h.terlambat + h.izin + h.alpa; })));
  el('rentanggrafikabsensi').textContent = tglLengkap(data[0].tanggal) + ' – ' + tglLengkap(data[13].tanggal) + ' · Semua operator';
  el('batanggrafikabsensi').innerHTML = data.map(function (h) {
    var tanggal = dariISO(h.tanggal);
    return '<div class="harigrafik"><div class="tumpukangrafik">' + kunci.map(function (k) {
      return '<span class="segmengrafik grafik' + k + '" style="height:' + (h[k] / maksimum * 160) + 'px"></span>';
    }).join('') + '</div><span>' + tanggal.getDate() + '/' + (tanggal.getMonth() + 1) + '</span></div>';
  }).join('');
  el('legendagrafikabsensi').innerHTML = kunci.map(function (k, i) {
    return '<li><span class="warnagrafik grafik' + k + '" aria-hidden="true"></span>' + label[i] + '</li>';
  }).join('');
  el('kosonggrafikabsensi').hidden = data.some(function (h) { return h.hadir + h.terlambat + h.izin + h.alpa > 0; });
  el('rinciangrafikabsensi').innerHTML = tabel([['Tanggal'], ['Hadir', 'angka'], ['Terlambat', 'angka'], ['Izin / sakit', 'angka'], ['Alpa', 'angka']], data.map(function (h) {
    return [aman(tglPanjang(h.tanggal)), String(h.hadir), String(h.terlambat), String(h.izin), String(h.alpa)];
  }));
  var caption = el('rinciangrafikabsensi').querySelector('table').createCaption();
  caption.className = 'sembunyi';
  caption.textContent = 'Rincian kehadiran semua operator selama 14 hari sebelum hari ini';
}

function pasangRekapAbsensi() {
  var d = ambilData(), bulan = bulanDari(hariIni());
  var daftarBulan = Object.keys(d.jadwal);
  if (daftarBulan.indexOf(bulan) < 0) daftarBulan.push(bulan);
  daftarBulan.sort().reverse();
  var status = ['hadir', 'terlambat', 'belum', 'izin', 'sakit', 'libur', 'nonaktif', 'tanpajadwal'];
  el('rekapabsensi').innerHTML =
    '<div class="ikhtisarabsensi"><section class="kartu lapanganabsensi" aria-labelledby="judullapangan"><div class="kepalakartu"><h2 id="judullapangan">Lapangan pagi ini</h2></div>' +
    '<div class="isikartu"><dl class="angkalapangan" aria-label="Semua operator hari ini; terlambat termasuk sudah absen">' +
    '<div><dt>Terjadwal</dt><dd id="lapanganterjadwal"></dd></div><div><dt>Sudah absen</dt><dd id="lapangansudah"></dd></div>' +
    '<div><dt>Terlambat</dt><dd class="telatlapangan" id="lapanganterlambat"></dd></div><div><dt>Belum absen</dt><dd class="belumlapangan" id="lapanganbelum"></dd></div></dl>' +
    '<p class="petunjuk" id="kosonglapangan" hidden>Tidak ada operator yang perlu absen hari ini.</p>' +
    '<button class="tombol tautan" type="button" id="lihatbelumabsen">Lihat siapa yang belum absen</button></div></section>' +
    '<section class="kartu grafikabsensi" aria-labelledby="judulgrafikabsensi"><div class="kepalakartu"><h2 id="judulgrafikabsensi">Kehadiran 14 hari terakhir</h2></div>' +
    '<div class="isikartu"><p class="petunjuk" id="rentanggrafikabsensi"></p>' +
    '<div class="gulirgrafik" tabindex="0" role="region" aria-label="Grafik kehadiran; geser horizontal untuk melihat semua tanggal" aria-describedby="rentanggrafikabsensi petunjukgrafikabsensi">' +
    '<div class="batanggrafik" id="batanggrafikabsensi" aria-hidden="true"></div></div>' +
    '<ul class="legendagrafik" id="legendagrafikabsensi" aria-label="Kategori kehadiran"></ul>' +
    '<p class="petunjuk" id="kosonggrafikabsensi" hidden>Belum ada data kehadiran pada rentang ini.</p>' +
    '<details class="rinciangrafik"><summary id="petunjukgrafikabsensi">Lihat rincian per hari</summary><div id="rinciangrafikabsensi"></div></details></div></section></div>' +
    '<form class="kartu isikartu filterabsensi" id="filterabsensi" aria-label="Filter rekap absensi">' +
    '<div class="isian"><label for="bulanabsensi">Bulan rekap</label><select id="bulanabsensi" name="bulan">' +
    daftarBulan.map(function (b) { return '<option value="' + b + '"' + (b === bulan ? ' selected' : '') + '>' + aman(namaBulan(b)) + '</option>'; }).join('') + '</select></div>' +
    '<div class="isian"><label for="jenisabsensi">Jenis alat</label><select id="jenisabsensi" name="jenis"><option value="">Semua jenis alat</option>' +
    JENIS_ALAT.map(function (j) { return '<option value="' + aman(j.kode) + '">' + aman(j.nama) + '</option>'; }).join('') + '</select></div>' +
    '<div class="isian"><label for="divisiabsensi">Divisi</label><select id="divisiabsensi" name="divisi">' +
    opsiPosisiKerja(d.divisi || DIVISI_CONTOH, 'Semua divisi') + '</select></div>' +
    '<div class="isian"><label for="posisiabsensi">Posisi kerja</label><select id="posisiabsensi" name="posisi">' +
    opsiPosisiKerja(d.posisiKerja || POSISI_KERJA_CONTOH, 'Semua posisi') + '</select></div>' +
    '<div class="isian"><label for="statusabsensi">Status hari ini</label><select id="statusabsensi" name="status"><option value="">Semua status</option>' +
    status.map(function (s) { return '<option value="' + s + '">' + aman(s === 'tanpajadwal' ? 'Belum ada jadwal' : labelStatus(s)) + '</option>'; }).join('') + '</select></div>' +
    '<div class="isian cariabsensi"><label for="cariabsensi">Cari operator</label><div class="kolomcari">' + ikon('cari', 18) +
    '<input id="cariabsensi" name="cari" type="text" placeholder="Nama atau ID operator" autocomplete="off"></div></div>' +
    '<button class="tombol kedua" type="reset">Reset filter</button></form>' +
    '<section class="kartu" aria-labelledby="judulrekapabsensi"><div class="kepalakartu"><h2 id="judulrekapabsensi"></h2>' +
    '<p class="kecil" id="jumlahrekapabsensi" role="status" aria-live="polite"></p></div>' +
    '<p class="petunjuk catatanrekap" id="petunjukrekapabsensi">Total bulanan hanya mencakup tanggal yang sudah lewat dan status yang sudah tercatat hari ini. Status hari ini tidak mengikuti bulan rekap.</p>' +
    '<div id="tabelrekapabsensi"></div></section>';
  el('lihatbelumabsen').addEventListener('click', function () {
    el('bulanabsensi').value = bulanDari(hariIni());
    el('jenisabsensi').value = '';
    el('divisiabsensi').value = '';
    el('posisiabsensi').value = '';
    el('cariabsensi').value = '';
    el('statusabsensi').value = 'belum';
    tampilRekapAbsensi();
    el('statusabsensi').focus();
  });
  var form = el('filterabsensi');
  el('tabelrekapabsensi').addEventListener('click', function (e) {
    var tombol = e.target.closest('button[data-rincian-absensi]');
    if (tombol) bukaRincianAbsensi(tombol.dataset.rincianAbsensi, el('bulanabsensi').value);
  });
  form.addEventListener('submit', function (e) { e.preventDefault(); });
  form.addEventListener('input', function (e) { if (e.target.name === 'cari') tampilRekapAbsensi(); });
  form.addEventListener('change', tampilRekapAbsensi);
  form.addEventListener('reset', function (e) {
    e.preventDefault();
    el('bulanabsensi').value = bulanDari(hariIni());
    el('jenisabsensi').value = '';
    el('divisiabsensi').value = '';
    el('posisiabsensi').value = '';
    el('statusabsensi').value = '';
    el('cariabsensi').value = '';
    tampilRekapAbsensi();
  });
  tampilGrafikKehadiran();
  tampilRekapAbsensi();
}

function tampilRekapAbsensi() {
  tampilLapanganPagi();
  var d = ambilData(), bulan = el('bulanabsensi').value, hari = hariIni();
  var jenis = el('jenisabsensi').value, status = el('statusabsensi').value;
  var divisi = el('divisiabsensi').value, posisi = el('posisiabsensi').value;
  var cari = el('cariabsensi').value.trim().toLowerCase();
  var operator = d.operator.filter(function (op) {
    return (!jenis || op.jenis === jenis) && (!status || statusAbsensiPada(op.id, hari) === status) &&
      cocokPosisiKerja(profilPosisiKerja(op, d), divisi, posisi) &&
      (!cari || op.nama.toLowerCase().indexOf(cari) >= 0 || op.id.toLowerCase().indexOf(cari) >= 0);
  });
  var kolom = [['Operator'], ['Jenis alat'], ['Status hari ini'], ['Hadir', 'angka'], ['Terlambat', 'angka'], ['Izin', 'angka'], ['Sakit', 'angka'], ['Alpa', 'angka'], ['Rincian']];
  var baris = operator.map(function (op) {
    var r = rekapAbsensiBulan(op.id, bulan), st = statusAbsensiPada(op.id, hari);
    return ['<span class="orang"><b>' + aman(op.nama) + '</b><small>' + aman(op.id) + ' · ' +
      aman(labelPosisiKerja(profilPosisiKerja(op, d))) + '</small></span>',
      aman(namaJenis(op.jenis)), st === 'tanpajadwal' ? pill('nonaktif', 'Belum ada jadwal') : pill(st),
      String(r.hadir), String(r.terlambat), String(r.izin), String(r.sakit), String(r.alpa),
      '<button type="button" class="tombol tautan" data-rincian-absensi="' + aman(op.id) + '">Lihat rincian' +
      '<span class="sembunyi"> ' + aman(op.nama) + '</span></button>'];
  });
  el('judulrekapabsensi').textContent = 'Rekap ' + namaBulan(bulan);
  el('jumlahrekapabsensi').textContent = operator.length + ' dari ' + d.operator.length + ' operator';
  el('tabelrekapabsensi').innerHTML = tabel(kolom, baris, 'Tidak ada operator yang cocok dengan filter.');
  var hasil = el('tabelrekapabsensi').querySelector('table');
  if (hasil) {
    hasil.classList.add('bisatumpuk');
    hasil.setAttribute('aria-describedby', 'petunjukrekapabsensi');
    var caption = hasil.createCaption();
    caption.className = 'sembunyi';
    caption.textContent = 'Rekap absensi ' + namaBulan(bulan) + '; status hari ini ' + tglLengkap(hari);
  }
}
