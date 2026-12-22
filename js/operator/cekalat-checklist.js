// bagian 2: checklist 10 kondisi alat (Baik / Rusak / Hilang)

var PILIHAN_KONDISI = [['baik', 'Baik'], ['rusak', 'Rusak'], ['hilang', 'Hilang']];

function tampilChecklist() {
  el('daftarcek').innerHTML = CHECKLIST.map(function (item, i) {
    var pilihan = PILIHAN_KONDISI.map(function (p) {
      var id = 'cek' + i + p[0];
      return '<input type="radio" name="cek' + i + '" id="' + id + '" value="' + p[0] + '"><label class="' + p[0] + '" for="' + id + '">' + p[1] + '</label>';
    }).join('');
    return '<li class="isian" id="item' + i + '">' +
      '<fieldset aria-describedby="salahcek' + i + '"><legend>' + aman(item) + '</legend>' +
      '<div class="pilihkondisi">' + pilihan + '</div></fieldset>' +
      '<div class="ketcek" id="bungkusket' + i + '" hidden>' +
      '<label for="ket' + i + '">Apa yang kamu temukan? (wajib)</label>' +
      '<input type="text" id="ket' + i + '" name="ket' + i + '" maxlength="120" placeholder="contoh: track kiri aus dan kendor" aria-describedby="salahket' + i + '">' +
      '<p class="pesansalah" id="salahket' + i + '"></p></div>' +
      '<div class="ketcek isian" id="bungkusfototemuan' + i + '" hidden>' +
      '<label for="fototemuan' + i + '">Foto temuan (opsional)<span class="sembunyi"> · ' + aman(item) + '</span></label>' +
      '<input type="file" id="fototemuan' + i + '" accept="image/*" aria-describedby="petunjukfototemuan' + i + ' salahfototemuan' + i + '">' +
      '<p class="petunjuk" id="petunjukfototemuan' + i + '"></p>' +
      '<p class="pesansalah" id="salahfototemuan' + i + '"></p>' +
      '<div class="pratinjau" id="pratinjautemuan' + i + '" hidden></div>' +
      '<button type="button" class="tombol tautan" id="hapusfototemuan' + i + '" hidden>Hapus foto<span class="sembunyi"> ' + aman(item) + '</span></button></div>' +
      '<p class="pesansalah" id="salahcek' + i + '"></p></li>';
  }).join('');

  CHECKLIST.forEach(function (item, i) {
    var input = el('fototemuan' + i), hapus = el('hapusfototemuan' + i);
    pasangFoto(input.id, 'pratinjautemuan' + i);
    input.addEventListener('change', function () { hapus.hidden = !input.files.length; });
    hapus.addEventListener('click', function () {
      hapusFotoTemuan(i);
      input.focus();
    });
  });
  el('daftarcek').addEventListener('change', function (e) {
    var cocok = /^cek(\d+)$/.exec(e.target.name);
    if (!cocok) return;
    var i = cocok[1];
    var perluKet = e.target.value === 'rusak';
    el('bungkusket' + i).hidden = !perluKet;
    el('bungkusfototemuan' + i).hidden = e.target.value === 'baik';
    hapusFotoTemuan(i);
    el('petunjukfototemuan' + i).textContent = e.target.value === 'hilang'
      ? 'Foto area komponen yang hilang atau titik pemasangan yang kosong.'
      : 'Foto bagian komponen yang rusak.';
    el('salahcek' + i).textContent = '';
    el('item' + i).classList.remove('ada-salah');
    if (perluKet) el('ket' + i).focus();
    else tandaiSalah(el('ket' + i), '');
    perbaruiProgres();
  });
  el('daftarcek').addEventListener('input', function (e) {
    if (/^ket\d+$/.test(e.target.name) && e.target.value.trim().length >= 5) tandaiSalah(e.target, '');
  });

  el('semuabaik').addEventListener('click', function () {
    CHECKLIST.forEach(function (item, i) {
      el('cek' + i + 'baik').checked = true;
      el('bungkusket' + i).hidden = true;
      el('bungkusfototemuan' + i).hidden = true;
      hapusFotoTemuan(i);
      el('salahcek' + i).textContent = '';
      el('item' + i).classList.remove('ada-salah');
    });
    perbaruiProgres();
    kabari('Semua item ditandai Baik. Cek lagi sebelum kirim ya.', 'info');
  });
  perbaruiProgres();
}

function hapusFotoTemuan(i) {
  var input = el('fototemuan' + i);
  input.value = '';
  input.dataFoto = null;
  tandaiSalah(input, '');
  el('pratinjautemuan' + i).hidden = true;
  el('hapusfototemuan' + i).hidden = true;
}

function nilaiChecklist() {
  var form = el('formcek'), hasil = {};
  CHECKLIST.forEach(function (item, i) {
    var kondisi = form.elements['cek' + i].value;
    if (!kondisi) return;
    hasil[item] = { kondisi: kondisi, ket: kondisi === 'rusak' ? el('ket' + i).value.trim() : '' };
    var foto = el('fototemuan' + i).dataFoto;
    if (kondisi !== 'baik' && foto) hasil[item].foto = foto;
  });
  return hasil;
}

function perbaruiProgres() {
  var isi = nilaiChecklist();
  var sudah = Object.keys(isi).length;
  var temuan = Object.keys(isi).filter(function (k) { return isi[k].kondisi !== 'baik'; }).length;
  el('progrescek').textContent = sudah + ' dari ' + CHECKLIST.length + ' sudah dicek' + (temuan ? ' · ' + temuan + ' temuan' : '');
  var info = el('infotemuan');
  info.hidden = !temuan;
  info.textContent = temuan + ' temuan akan dikirim ke Admin bersama foto temuan yang kamu lampirkan.';
}

// balikin elemen pertama yang salah, atau null kalau aman
function cekChecklist() {
  var form = el('formcek'), pertama = null;
  CHECKLIST.forEach(function (item, i) {
    var kondisi = form.elements['cek' + i].value;
    var ket = el('ket' + i);
    el('salahcek' + i).textContent = '';
    el('item' + i).classList.remove('ada-salah');
    if (!kondisi) {
      el('salahcek' + i).textContent = 'Pilih kondisi ' + item + '.';
      el('item' + i).classList.add('ada-salah');
      pertama = pertama || el('cek' + i + 'baik');
    } else if (kondisi === 'rusak' && ket.value.trim().length < 5) {
      tandaiSalah(ket, 'Jelaskan temuannya, minimal 5 huruf.');
      pertama = pertama || ket;
    } else {
      tandaiSalah(ket, '');
    }
    var inputFoto = el('fototemuan' + i);
    if (kondisi && kondisi !== 'baik' && inputFoto.files.length && !inputFoto.dataFoto) {
      if (inputFoto.getAttribute('aria-invalid') !== 'true') tandaiSalah(inputFoto, 'Foto masih diproses. Tunggu atau hapus foto.');
      pertama = pertama || inputFoto;
    }
  });
  return pertama;
}
