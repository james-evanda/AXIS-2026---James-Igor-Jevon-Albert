// potongan tampilan kontrak yang dipakai partner, admin, dan manajemen

var PILL_KONTRAK = {
  diajukan: ['kuning', 'Menunggu Manajemen'], ditolak: ['merah', 'Ditolak Manajemen'], belummulai: ['biru', 'Belum mulai'],
  aktif: ['hijau', 'Aktif'], segera: ['kuning', 'Segera berakhir'], berakhir: ['abu', 'Berakhir'],
  draf: ['abu', 'Draf'], dihentikan: ['abu', 'Dihentikan']
};
function pillKontrak(k) {
  var p = PILL_KONTRAK[statusKontrak(k)] || ['abu', 'Status belum diketahui'];
  return '<span class="pill ' + p[0] + '">' + p[1] + '</span>';
}

var PILL_LAPORAN = { menunggu: ['kuning', 'Menunggu partner'], disetujui: ['hijau', 'Disetujui'], ditolak: ['merah', 'Ditolak'] };
function pillLaporan(status) {
  var p = PILL_LAPORAN[status] || ['abu', 'Belum dikirim'];
  return '<span class="pill ' + p[0] + '">' + p[1] + '</span>';
}

function masaKontrak(mulai, sampai) {
  return tglLengkap(mulai) + ' s.d. ' + tglLengkap(sampai) + ' (' + (selisihHari(mulai, sampai) + 1) + ' hari)';
}

// daftar label dan nilai. nilai sudah berupa html yang aman
function rincianHTML(baris) {
  return '<dl class="rinciankontrak">' + baris.map(function (b) {
    return '<div><dt>' + aman(b[0]) + '</dt><dd>' + b[1] + '</dd></div>';
  }).join('') + '</dl>';
}

function ringkasanOperasionalKontrakHTML(r, tanggal) {
  if (!r) return '';
  function rasio(jumlah, total) {
    return total ? Math.round(jumlah / total * 100) + '% (' + angka(jumlah) + ' dari ' + angka(total) + ')' : 'Belum ada data';
  }
  var metrik = [['Durasi efektif kontrak', angka(r.durasi) + ' hari']];
  if (r.berjalan) {
    metrik.push(
      ['Kehadiran dari cakupan absensi', rasio(r.hadir, r.cakupanAbsensi)],
      ['Kehadiran terverifikasi dari catatan hadir', rasio(r.terverifikasi, r.hadir)],
      ['Ketidaksesuaian absensi', r.cakupanAbsensi ? angka(r.selisih) + ' belum hadir, ditolak, atau perlu ditinjau' : 'Belum ada data'],
      ['Operator ditugaskan', angka(r.operator) + ' orang'],
      ['Unit siap dari unit proyek', angka(r.unitSiap) + ' dari ' + angka(r.unit) + ' unit'],
      ['Pemeliharaan proyek selesai', angka(r.pemeliharaanSelesai) + ' dari ' + angka(r.pemeliharaan) + ' laporan']
    );
  }
  return '<section><h3>Ringkasan operasional</h3><p class="teksbantu">' + tglLengkap(tanggal) +
    (r.berjalan ? ' · Cakupan absensi mencakup operator yang dijadwalkan bekerja di proyek dan catatan hadir proyek.' :
      ' · Kontrak tidak berjalan pada tanggal ini.') + '</p>' + rincianHTML(metrik.map(function (m) { return [m[0], aman(m[1])]; })) + '</section>';
}

function rincianMetadataKontrak(k, data) {
  var file = k.dokumenKontrak;
  var tautan = file && typeof file.src === 'string' &&
    /^data:(application\/pdf|image\/(jpeg|png));base64,[A-Za-z0-9+/]+={0,2}$/.test(file.src)
    ? '<a download="' + aman(file.nama) + '" href="' + aman(file.src) + '">' + aman(file.nama) + '</a>' : 'Belum tersedia';
  return rincianHTML([
    ['Lingkup layanan', aman(k.lingkupLayanan || 'Belum tercatat')],
    ['Manajer internal', aman(k.manajerId === data.akun.manajemen.id ? data.akun.manajemen.nama : k.manajerId || 'Belum ditetapkan')],
    ['Dokumen kontrak', tautan]
  ]);
}

// "3 orang + 3 unit Excavator, 2 orang + 2 unit Dump Truck"
function teksKebutuhan(kebutuhan) {
  return kebutuhan.map(function (b) { return b.orang + ' orang + ' + b.unit + ' unit ' + namaJenis(b.jenis); }).join(', ');
}

// tabel kontrak vs lokasi. yang tidak pas ditulis kurang/lebih berapa
function tabelBanding(banding) {
  function sel(ada, minta) {
    var beda = ada - minta;
    return ada + ' dari ' + minta + (beda ? ' <span class="beda">' + (beda > 0 ? 'lebih ' : 'kurang ') + Math.abs(beda) + '</span>' : '');
  }
  return '<div class="bungkustabel"><table class="tabel tabelbanding"><thead><tr><th scope="col">Jenis alat</th><th scope="col">Orang</th><th scope="col">Unit</th></tr></thead><tbody>' +
    banding.map(function (b) {
      return '<tr><th scope="row">' + aman(namaJenis(b.jenis)) + '</th><td>' + sel(b.adaOrang, b.mintaOrang) + '</td><td>' + sel(b.adaUnit, b.mintaUnit) + '</td></tr>';
    }).join('') + '</tbody></table></div>';
}

function barisProgres(label, persen, keterangan, warna) {
  return '<div class="barprogres"><div><span>' + aman(label) + '</span><b>' + persen + '%</b></div>' +
    '<div class="relprogres" role="progressbar" aria-label="' + aman(label) + '" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + persen + '"><i class="' + (warna || '') + '" style="width:' + persen + '%"></i></div>' +
    '<small>' + aman(keterangan) + '</small></div>';
}

function progresKontrakHTML(p) {
  return '<div class="gridprogres">' +
    barisProgres('Masa kontrak', p.persenWaktu, 'Hari ke-' + p.hariBerjalan + ' dari ' + p.totalHari + ', sisa ' + p.sisaHari + ' hari', 'waktu') +
    barisProgres('Orang terpenuhi', p.persenOrang, angka(p.orang) + ' dari ' + angka(p.targetOrang) + ' orang-hari') +
    barisProgres('Alat terpenuhi', p.persenUnit, angka(p.unit) + ' dari ' + angka(p.targetUnit) + ' unit-hari') +
    '</div>';
}

// daftar orang dan alat di satu laporan (cuma dibaca)
function isiLaporanHTML(lap) {
  function tanda(cek) {
    return cek === 'ada' ? '<span class="pill hijau">Ada</span>' : cek === 'tidak' ? '<span class="pill merah">Tidak ada</span>' : '<span class="pill abu">Belum dicek</span>';
  }
  return '<div class="duadaftar"><div><h3>Orang (' + lap.orang.length + ')</h3><ul>' + lap.orang.map(function (o) {
      var op = cariOperator(o.opId);
      return '<li><span><b>' + aman(op ? op.nama : o.opId) + '</b><small>' + aman(namaJenis(o.jenis)) + ' · absen ' + aman(o.jam) + '</small></span>' + tanda(o.cek) + '</li>';
    }).join('') + '</ul></div><div><h3>Alat (' + lap.alat.length + ')</h3><ul>' + lap.alat.map(function (a) {
      var u = cariUnit(a.unitId);
      return '<li><span><b class="mono">' + aman(a.unitId) + '</b><small>' + aman(u ? u.model : namaJenis(a.jenis)) + '</small></span>' + tanda(a.cek) + '</li>';
    }).join('') + '</ul></div></div>';
}

function riwayatHTML(riwayat) {
  return '<ol class="riwayatkontrak">' + riwayat.slice().reverse().map(function (r) {
    return '<li><p>' + aman(r.teks) + '</p><small>' + aman(r.oleh) + ', ' + waktu(r.waktu) + '</small></li>';
  }).join('') + '</ol>';
}

// dialog detail laporan, dibuka dari tabel riwayat
function lihatLaporan(id) {
  var l = cariLaporan(id), selisih = teksSelisih(bandingkanLaporan(l.orang, l.alat, l.kebutuhan));
  bukaModal('Laporan ' + tglLengkap(l.tanggal),
    '<div class="tumpuk detaillaporan"><p>' + pillLaporan(l.status) + ' <span class="teksbantu">' + aman(selisih ? 'Selisih dengan kontrak: ' + selisih + '.' : 'Sesuai dengan kontrak.') + '</span></p>' +
    (l.catatan ? '<div class="catatan merah">' + ikon('awas', 18) + '<p><b>Alasan ditolak</b>' + aman(l.catatan) + '</p></div>' : '') +
    tabelBanding(bandingkanLaporan(l.orang, l.alat, l.kebutuhan)) + isiLaporanHTML(l) +
    '<div><h3>Riwayat</h3>' + riwayatHTML(l.riwayat) + '</div></div>',
    '<button type="button" class="tombol utama" onclick="tutupModal()">Tutup</button>', true);
}

// tabel laporan, dipakai halaman riwayat partner dan detail kontrak admin
function tabelLaporan(daftar, kosong) {
  return tabel([['Tanggal'], ['Kontrak'], ['Orang'], ['Alat'], ['Dibanding kontrak'], ['Status'], ['Aksi']], daftar.map(function (l) {
    var selisih = teksSelisih(bandingkanLaporan(l.orang, l.alat, l.kebutuhan));
    return [
      aman(tglLengkap(l.tanggal)), '<span class="mono">' + aman(l.kontrakId) + '</span>', l.orang.length, l.alat.length,
      selisih ? aman(selisih[0].toUpperCase() + selisih.slice(1)) : 'Sesuai', pillLaporan(l.status),
      '<button type="button" class="tombol tautan" onclick="lihatLaporan(\'' + l.id + '\')" aria-haspopup="dialog" aria-label="Lihat laporan ' + aman(tglLengkap(l.tanggal) + ' ' + l.kontrakId) + '">Lihat</button>'
    ];
  }), kosong).replace('class="tabel"', 'class="tabel bisatumpuk"');
}
