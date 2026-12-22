// tabel jadwal admin: operator x tanggal, filter jenis alat + cari

var BATAS_BARIS = 12;
var tampilkanSemua = false;

function operatorTerfilter() {
  var jenis = el('jenisjadwal').value, cari = el('carijadwal').value.trim().toLowerCase();
  var divisi = el('divisijadwal').value, posisi = el('posisijadwal').value;
  var d = ambilData();
  return d.operator.filter(function (o) {
    return (!jenis || o.jenis === jenis) && cocokPosisiKerja(profilPosisiKerja(o, d), divisi, posisi) &&
      (!cari || o.nama.toLowerCase().indexOf(cari) >= 0 || o.id.toLowerCase().indexOf(cari) >= 0);
  });
}

function tampilTabelJadwal(bulan) {
  var tanggal = semuaTanggal(bulan), hari = hariIni();
  var d = ambilData();
  var semua = operatorTerfilter();
  var daftar = tampilkanSemua ? semua : semua.slice(0, BATAS_BARIS);

  var kepala = '<tr><th scope="col" class="kolomnama">Operator (' + daftar.length + ' dari ' + semua.length + ')</th>' + tanggal.map(function (tgl) {
    var kelas = (akhirPekan(tgl) ? 'sabmin' : '') + (tgl === hari ? ' hariini' : '');
    return '<th scope="col" class="' + kelas + '"><abbr title="' + aman(tglPanjang(tgl)) + '" style="text-decoration:none">' + HARI_PENDEK[hariKe(tgl)] + '<b>' + dariISO(tgl).getDate() + '</b></abbr></th>';
  }).join('') + '</tr>';

  var badan = daftar.map(function (o) {
    var sel = tanggal.map(function (tgl) {
      var s = isiSel(o.id, tgl);
      var teks = labelAlat(s.teks.replace('\n', '-'), s.teks);
      var label = o.nama + ', ' + tglLengkap(tgl) + ': ' + s.label;
      if (bisaDiubah(o.id, tgl)) {
        return '<td><button type="button" class="seljadwal ' + s.kelas + '" data-op="' + o.id + '" data-tgl="' + tgl + '" title="' + aman(label) + '" aria-label="' + aman(label) + '. Ubah">' + teks + '</button></td>';
      }
      return '<td><span class="seljadwal ' + s.kelas + '" title="' + aman(label) + '">' + teks + '<span class="sembunyi">' + aman(label) + '</span></span></td>';
    }).join('');
    return '<tr><th scope="row" class="kolomnama"><b>' + aman(o.nama) + '</b><small>' + o.id + ' · ' + labelAlat(o.jenis, namaJenis(o.jenis)) +
      '</small><small>' + aman(labelPosisiKerja(profilPosisiKerja(o, d))) + '</small></th>' + sel + '</tr>';
  }).join('');

  el('gulirjadwal').innerHTML = semua.length
    ? '<table class="tabeljadwal"><caption class="sembunyi">Jadwal ' + aman(namaBulan(bulan)) + '</caption><thead>' + kepala + '</thead><tbody>' + badan + '</tbody></table>'
    : '<div class="kosong">Tidak ada operator yang cocok dengan filter.</div>';

  el('jumlahjadwal').textContent = 'Menampilkan ' + daftar.length + ' dari ' + semua.length + ' operator';
  var tombol = el('tampilsemua');
  tombol.hidden = semua.length <= BATAS_BARIS;
  tombol.textContent = tampilkanSemua ? 'Tampilkan ' + BATAS_BARIS + ' saja' : 'Tampilkan semua (' + semua.length + ')';
}

function pasangFilterJadwal(bulan) {
  el('ikoncari').innerHTML = ikon('cari', 18);
  el('jenisjadwal').innerHTML = '<option value="">Semua jenis alat</option>' + JENIS_ALAT.map(function (j) {
    return '<option value="' + j.kode + '">' + aman(j.nama) + '</option>';
  }).join('');
  var d = ambilData();
  el('divisijadwal').innerHTML = opsiPosisiKerja(d.divisi || DIVISI_CONTOH, 'Semua divisi');
  el('posisijadwal').innerHTML = opsiPosisiKerja(d.posisiKerja || POSISI_KERJA_CONTOH, 'Semua posisi');
  ['jenisjadwal', 'divisijadwal', 'posisijadwal'].forEach(function (id) {
    el(id).addEventListener('change', function () { tampilTabelJadwal(bulan); });
  });
  el('carijadwal').addEventListener('input', function () { tampilTabelJadwal(bulan); });
  el('tampilsemua').addEventListener('click', function () {
    tampilkanSemua = !tampilkanSemua;
    tampilTabelJadwal(bulan);
  });
}
