// Jadwal saya (operator): kalender sebulan + rekap
var sesi = wajibLogin('operator');
if (sesi) {
  pasangAtasOperator('jadwal');
  judulHalaman('Jadwal saya');
  var bulanDipilih = bulanDariUrl();
  tampilPilihBulan(bulanDipilih);
  tampilKalender(bulanDipilih);
  tampilRekapJadwal(bulanDipilih);
}

function tampilPilihBulan(bulan) {
  el('pilihbulan').innerHTML = daftarBulanJadwal().map(function (b) {
    return '<a href="jadwal.html?bulan=' + b + '"' + (b === bulan ? ' aria-current="page"' : '') + '>' + namaBulan(b) + '</a>';
  }).join('');
}

// teks kecil di bawah tanggal
function labelHari(opId, tgl) {
  var sel = selJadwal(opId, tgl), status = statusHari(opId, tgl);
  var lembur = jadwalLembur(ambilData(), opId, tgl);
  if (status === 'hadir') return [lembur ? 'lembur' : 'hadir', 'Hadir'];
  if (status === 'terlambat') return [lembur ? 'lembur' : 'telat', 'Telat'];
  if (status === 'alpa') return ['alpa', 'Alpa'];
  if (status === 'izin') return ['izin', 'Izin'];
  if (status === 'sakit') return ['izin', 'Sakit'];
  if (sel === 'X') return ['sio', alasanSertifikasiJadwal(opId, tgl) ? 'Sertifikasi' : 'SIO'];
  if (sel === 'L' || !sel) return ['', 'Libur'];
  if (sel === 'C') return [lembur ? 'lembur' : 'cadangan', 'Cadangan', 'CAD'];
  return [lembur ? 'lembur' : 'kerja', sel, sel.replace('-', '\n')];
}

function tampilKalender(bulan) {
  el('judulkalender').textContent = namaBulan(bulan);
  if (!adaJadwal(bulan)) {
    el('isikalender').innerHTML = '<div class="kosong">Jadwal ' + aman(namaBulan(bulan)) + ' belum dibuat Admin. Cek lagi nanti.</div>';
    el('kartrekap').hidden = true;
    return;
  }
  var tanggal = semuaTanggal(bulan), hari = hariIni();
  // minggu mulai senin, jadi geser: senin=0 ... minggu=6
  var geser = (hariKe(tanggal[0]) + 6) % 7;
  var urutanHari = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
  var html = urutanHari.map(function (h) { return '<div class="namahari" aria-hidden="true">' + h + '</div>'; }).join('');
  for (var i = 0; i < geser; i++) html += '<div class="harikal kosongkal" aria-hidden="true"></div>';
  var kendala = [];
  tanggal.forEach(function (tgl) {
    var lbl = labelHari(sesi.id, tgl);
    var alasan = alasanSertifikasiJadwal(sesi.id, tgl);
    if (alasan) kendala.push('<li><b>' + aman(tglLengkap(tgl)) + '</b><small>' + aman(alasan) + '</small></li>');
    var lembur = lbl[0] === 'lembur' ? ', shift lembur' : '';
    html += '<div class="harikal' + (tgl === hari ? ' hariini' : '') + '" role="listitem" aria-label="' + aman(tglPanjang(tgl) + ': ' + (lbl[1] === 'SIO' ? 'tidak dijadwalkan, SIO habis' : lbl[1]) + lembur + (tgl === hari ? ', hari ini' : '')) + '">' +
      '<b aria-hidden="true">' + dariISO(tgl).getDate() + '</b><span class="' + lbl[0] + '" aria-hidden="true">' + labelAlat(lbl[1], lbl[2] || lbl[1]) +
      (lembur ? '\nLembur' : '') + '</span></div>';
  });
  el('isikalender').innerHTML = '<div class="kalender" role="list" aria-label="Kalender ' + aman(namaBulan(bulan)) + '">' + html + '</div>' +
    (kendala.length ? '<details class="isikartu"><summary>Kendala sertifikasi</summary><ul class="daftar">' + kendala.join('') + '</ul></details>' : '');
}

function tampilRekapJadwal(bulan) {
  if (!adaJadwal(bulan)) return;
  var r = rekapBulan(sesi.id, bulan);
  el('judulrekapjadwal').textContent = 'Rekap ' + namaBulan(bulan);
  el('rekaphadir').textContent = r.hadir;
  el('rekapterlambat').textContent = r.terlambat;
  el('rekaplembur').textContent = r.lembur;
  el('rekapalpa').textContent = r.alpa;
}
