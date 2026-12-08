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
      '<p class="pesansalah" id="salahcek' + i + '"></p></li>';
  }).join('');

  el('daftarcek').addEventListener('change', function (e) {
    var cocok = /^cek(\d+)$/.exec(e.target.name);
    if (!cocok) return;
    var i = cocok[1];
    var adaMasalah = e.target.value !== 'baik';
    el('bungkusket' + i).hidden = !adaMasalah;
    el('salahcek' + i).textContent = '';
    el('item' + i).classList.remove('ada-salah');
    if (adaMasalah) el('ket' + i).focus();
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
      el('salahcek' + i).textContent = '';
      el('item' + i).classList.remove('ada-salah');
    });
    perbaruiProgres();
    kabari('Semua item ditandai Baik. Cek lagi sebelum kirim ya.', 'info');
  });
  perbaruiProgres();
}

function nilaiChecklist() {
  var form = el('formcek'), hasil = {};
  CHECKLIST.forEach(function (item, i) {
    var kondisi = form.elements['cek' + i].value;
    if (kondisi) hasil[item] = { kondisi: kondisi, ket: kondisi === 'baik' ? '' : el('ket' + i).value.trim() };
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
  info.textContent = temuan + ' temuan akan langsung dikirim ke Admin bersama fotomu.';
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
    } else if (kondisi !== 'baik' && ket.value.trim().length < 5) {
      tandaiSalah(ket, 'Jelaskan temuannya, minimal 5 huruf.');
      pertama = pertama || ket;
    } else {
      tandaiSalah(ket, '');
    }
  });
  return pertama;
}
