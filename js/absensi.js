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

function pasangRekapAbsensi() {
  var d = ambilData(), bulan = bulanDari(hariIni());
  var daftarBulan = Object.keys(d.jadwal);
  if (daftarBulan.indexOf(bulan) < 0) daftarBulan.push(bulan);
  daftarBulan.sort().reverse();
  var status = ['hadir', 'terlambat', 'belum', 'izin', 'sakit', 'libur', 'nonaktif', 'tanpajadwal'];
  el('rekapabsensi').innerHTML =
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
