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

function pasangRekapAbsensi() {
  var d = ambilData(), bulan = bulanDari(hariIni());
  var daftarBulan = Object.keys(d.jadwal);
  if (daftarBulan.indexOf(bulan) < 0) daftarBulan.push(bulan);
  daftarBulan.sort().reverse();
  var status = ['hadir', 'terlambat', 'belum', 'izin', 'sakit', 'libur', 'nonaktif', 'tanpajadwal'];
  el('rekapabsensi').innerHTML =
    '<section class="kartu lapanganabsensi" aria-labelledby="judullapangan"><div class="kepalakartu"><h2 id="judullapangan">Lapangan pagi ini</h2></div>' +
    '<div class="isikartu"><dl class="angkalapangan" aria-label="Semua operator hari ini; terlambat termasuk sudah absen">' +
    '<div><dt>Terjadwal</dt><dd id="lapanganterjadwal"></dd></div><div><dt>Sudah absen</dt><dd id="lapangansudah"></dd></div>' +
    '<div><dt>Terlambat</dt><dd class="telatlapangan" id="lapanganterlambat"></dd></div><div><dt>Belum absen</dt><dd class="belumlapangan" id="lapanganbelum"></dd></div></dl>' +
    '<p class="petunjuk" id="kosonglapangan" hidden>Tidak ada operator yang perlu absen hari ini.</p>' +
    '<button class="tombol tautan" type="button" id="lihatbelumabsen">Lihat siapa yang belum absen</button></div></section>' +
    '<form class="kartu isikartu filterabsensi" id="filterabsensi" aria-label="Filter rekap absensi">' +
    '<div class="isian"><label for="bulanabsensi">Bulan rekap</label><select id="bulanabsensi" name="bulan">' +
    daftarBulan.map(function (b) { return '<option value="' + b + '"' + (b === bulan ? ' selected' : '') + '>' + aman(namaBulan(b)) + '</option>'; }).join('') + '</select></div>' +
    '<div class="isian"><label for="jenisabsensi">Jenis alat</label><select id="jenisabsensi" name="jenis"><option value="">Semua jenis alat</option>' +
    JENIS_ALAT.map(function (j) { return '<option value="' + aman(j.kode) + '">' + aman(j.nama) + '</option>'; }).join('') + '</select></div>' +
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
    el('cariabsensi').value = '';
    el('statusabsensi').value = 'belum';
    tampilRekapAbsensi();
    el('statusabsensi').focus();
  });
  var form = el('filterabsensi');
  form.addEventListener('submit', function (e) { e.preventDefault(); });
  form.addEventListener('input', function (e) { if (e.target.name === 'cari') tampilRekapAbsensi(); });
  form.addEventListener('change', tampilRekapAbsensi);
  form.addEventListener('reset', function (e) {
    e.preventDefault();
    el('bulanabsensi').value = bulanDari(hariIni());
    el('jenisabsensi').value = '';
    el('statusabsensi').value = '';
    el('cariabsensi').value = '';
    tampilRekapAbsensi();
  });
  tampilRekapAbsensi();
}

function tampilRekapAbsensi() {
  tampilLapanganPagi();
  var d = ambilData(), bulan = el('bulanabsensi').value, hari = hariIni();
  var jenis = el('jenisabsensi').value, status = el('statusabsensi').value;
  var cari = el('cariabsensi').value.trim().toLowerCase();
  var operator = d.operator.filter(function (op) {
    return (!jenis || op.jenis === jenis) && (!status || statusAbsensiPada(op.id, hari) === status) &&
      (!cari || op.nama.toLowerCase().indexOf(cari) >= 0 || op.id.toLowerCase().indexOf(cari) >= 0);
  });
  var kolom = [['Operator'], ['Jenis alat'], ['Status hari ini'], ['Hadir', 'angka'], ['Terlambat', 'angka'], ['Izin', 'angka'], ['Sakit', 'angka'], ['Alpa', 'angka']];
  var baris = operator.map(function (op) {
    var r = rekapAbsensiBulan(op.id, bulan), st = statusAbsensiPada(op.id, hari);
    return ['<span class="orang"><b>' + aman(op.nama) + '</b><small>' + aman(op.id) + '</small></span>',
      aman(namaJenis(op.jenis)), st === 'tanpajadwal' ? pill('nonaktif', 'Belum ada jadwal') : pill(st),
      String(r.hadir), String(r.terlambat), String(r.izin), String(r.sakit), String(r.alpa)];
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
