// Cek alat (operator): cek awal sebelum kerja, cek akhir sebelum pulang
var sesi = wajibLogin('operator');
if (sesi) {
  pasangAtasOperator('hariini');
  bukaHalamanCek();
}

function bukaHalamanCek() {
  var hari = hariIni(), tahap = tahapCekAlat(sesi.id);
  var sel = selJadwal(sesi.id, hari), unit = cariUnit(sel);
  var lap = laporanKerjaPada(sesi.id, hari);

  if (tahap === 'tidakbisa') {
    judulHalaman('Cek alat');
    var alasan = alasanTidakBisaCek(sesi.id);
    el('tidakbisacek').hidden = false;
    el('tidakbisacek').innerHTML = ikon('info', 18) + '<p>' + aman(alasan.teks) + '</p>';
    el('balikcek').hidden = false;
    el('balikcek').href = alasan.link;
    el('balikcek').textContent = alasan.tombol;
    return;
  }

  if (tahap === 'selesai') {
    judulHalaman('Laporan alat hari ini');
    el('langkahcek').textContent = 'Selesai · ' + lap.unitId + ', ' + unit.model;
    el('judulcek').textContent = 'Laporan alat hari ini';
    tampilRingkasan(lap, unit);
    el('balikcek').hidden = false;
    return;
  }

  var awal = tahap === 'awal';
  var judul = awal ? 'Cek alat sebelum kerja' : 'Cek alat setelah kerja';
  judulHalaman(judul);
  el('judulcek').textContent = judul;
  el('langkahcek').textContent = 'Langkah ' + (awal ? 2 : 3) + ' dari 3 · ' + unit.id + ', ' + unit.model;
  el('kirimcek').textContent = awal ? 'Kirim cek awal' : 'Kirim cek akhir';
  el('formcek').hidden = false;
  el('kirimcek').hidden = false;

  pasangMeter(unit.id, awal ? null : lap);
  tampilChecklist();

  var form = el('formcek');
  var aturan = { meter: cekMeter, foto: cekFoto };
  pantauForm(form, aturan);
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    kirimCek(awal, unit, form, aturan);
  });
}

function kirimCek(awal, unit, form, aturan) {
  // cek meter & foto dulu, lalu checklist
  var okAtas = cekForm(form, aturan);
  var salahCek = cekChecklist();
  if (!okAtas) return;
  if (salahCek) {
    salahCek.focus();
    kabari('Lengkapi checklist kondisi alat dulu.', 'gagal');
    return;
  }
  var isi = { meter: Number(form.meter.value), foto: el('fotometer').dataFoto, cek: nilaiChecklist() };
  var tombol = el('kirimcek'), hasil;
  // form tetap terisi kalau gagal, jadi operator tinggal tekan kirim lagi
  tombol.disabled = true;
  try { hasil = awal ? simpanCekAwal(sesi.id, unit.id, isi) : simpanCekAkhir(sesi.id, isi); }
  catch (err) { kabari(err.message, 'gagal'); tombol.disabled = false; return; }

  if (hasil.kerusakan) kabari(hasil.kerusakan.temuan.length + ' temuan sudah dikirim ke Admin (' + hasil.kerusakan.id + ').', 'info');
  else kabari(awal ? 'Cek awal terkirim. Hati-hati di lapangan.' : 'Cek akhir terkirim. Terima kasih, selamat istirahat.');
  setTimeout(function () { location.href = 'hariini.html'; }, 900);
}

// tampilan kalau cek awal & akhir sudah beres
function tampilRingkasan(lap, unit) {
  var bagian = function (judul, isi) {
    var temuan = ambilTemuan(isi.cek);
    return '<section class="kartu ringkasancek" aria-label="' + judul + '">' +
      '<div class="kepalakartu"><h2>' + judul + '</h2><span class="kecil">Pukul ' + aman(isi.jam) + '</span></div>' +
      '<ul class="daftar">' +
      '<li><span>Meter</span><b class="mono">' + angka(isi.meter) + '</b></li>' +
      '<li><span>Kondisi</span>' + (temuan.length ? pill('rusak', temuan.length + ' temuan') : pill('siap', 'Semua baik')) + '</li>' +
      temuan.map(function (t) { return '<li><span>' + aman(t.item) + '<small>' + aman(t.ket) + '</small></span>' + pill(t.kondisi === 'hilang' ? 'segera' : 'rusak', t.kondisi === 'hilang' ? 'Hilang' : 'Rusak') + '</li>'; }).join('') +
      '</ul>' + (isi.foto ? '<div class="isikartu"><img class="fotocek" src="' + isi.foto + '" alt="Foto panel meter ' + judul.toLowerCase() + '"></div>' : '') +
      '</section>';
  };
  el('ringkasancek').hidden = false;
  el('ringkasancek').innerHTML =
    '<div class="catatan hijau">' + ikon('centang', 18) + '<p><b>Laporan ' + aman(unit.id) + ' lengkap</b>Jam operasi hari ini: ' + angka(lap.akhir.meter - lap.awal.meter) + '.</p></div>' +
    '<div class="tumpukcek">' + bagian('Cek awal', lap.awal) + bagian('Cek akhir', lap.akhir) + '</div>';
}
