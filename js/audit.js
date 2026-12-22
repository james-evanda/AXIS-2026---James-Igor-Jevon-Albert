// jejak audit: dipakai halaman admin dan manajemen
// isinya cuma dibaca, tidak bisa diubah dari halaman mana pun

var PERAN_AUDIT = [['', 'Semua'], ['operator', 'Operator'], ['admin', 'Admin'], ['manajemen', 'Manajemen'], ['partner', 'Partner']];
var RENTANG_AUDIT = [['1', 'Hari ini'], ['7', '7 hari'], ['30', '30 hari'], ['', 'Semua waktu']];
var LANGKAH_AUDIT = 40;

var saringAudit = { peran: '', rentang: '7', cari: '', batas: LANGKAH_AUDIT };

function auditTersaring() {
  var awal = saringAudit.rentang ? dariISO(tambahHari(hariIni(), 1 - Number(saringAudit.rentang))).getTime() : 0;
  var cari = saringAudit.cari.toLowerCase();
  return ambilData().audit.filter(function (a) {
    if (a.waktu < awal) return false;
    if (saringAudit.peran && a.peran !== saringAudit.peran) return false;
    return !cari || (a.pelaku + ' ' + a.teks).toLowerCase().indexOf(cari) >= 0;
  }).sort(function (a, b) { return b.waktu - a.waktu; });
}

function jamDari(ms) { var t = new Date(ms); return duaDigit(t.getHours()) + ':' + duaDigit(t.getMinutes()); }

function labelHariAudit(iso) {
  var hari = hariIni();
  if (iso === hari) return 'Hari ini';
  if (iso === tambahHari(hari, -1)) return 'Kemarin';
  return tglPanjang(iso);
}

function tampilDaftarAudit() {
  var semua = auditTersaring(), daftar = semua.slice(0, saringAudit.batas);
  el('jumlahaudit').textContent = semua.length
    ? 'Menampilkan ' + daftar.length + ' dari ' + semua.length + ' aktivitas'
    : '';
  if (!semua.length) {
    el('daftaraudit').innerHTML = '<div class="kosong">Tidak ada aktivitas yang cocok. Coba ganti rentang waktu atau kata pencarian.</div>';
    el('lebihaudit').hidden = true;
    return;
  }
  // kelompokkan per tanggal
  var html = '', tglSebelum = '';
  daftar.forEach(function (a) {
    var tgl = keISO(new Date(a.waktu));
    if (tgl !== tglSebelum) {
      if (tglSebelum) html += '</ol>';
      html += '<h3 class="tanggalaudit">' + aman(labelHariAudit(tgl)) + '</h3><ol class="daftaraudit">';
      tglSebelum = tgl;
    }
    html += '<li class="barisaudit ' + a.peran + '">' +
      '<time datetime="' + new Date(a.waktu).toISOString() + '">' + jamDari(a.waktu) + '</time>' +
      '<div><p><b>' + aman(a.pelaku) + '</b> <span class="peranaudit">' + aman(namaPeran(a.peran)) + '</span></p>' +
      '<p class="teksaudit">' + aman(a.teks) + '</p></div></li>';
  });
  el('daftaraudit').innerHTML = html + '</ol>';
  var sisa = semua.length - daftar.length;
  el('lebihaudit').hidden = sisa <= 0;
  el('lebihaudit').textContent = 'Tampilkan ' + Math.min(sisa, LANGKAH_AUDIT) + ' lagi';
}

function namaPeran(p) {
  var cocok = PERAN_AUDIT.find(function (x) { return x[0] === p; });
  return cocok ? cocok[1] : p;
}

function tampilSaringAudit() {
  var jumlah = {};
  ambilData().audit.forEach(function (a) { jumlah[a.peran] = (jumlah[a.peran] || 0) + 1; });
  el('peranaudit').innerHTML = PERAN_AUDIT.map(function (p) {
    var pilih = saringAudit.peran === p[0];
    return '<button type="button" data-peran="' + p[0] + '" aria-pressed="' + pilih + '"' + (pilih ? ' class="aktif"' : '') + '>' + p[1] + '</button>';
  }).join('');
  el('rentangaudit').innerHTML = RENTANG_AUDIT.map(function (r) {
    return '<option value="' + r[0] + '"' + (saringAudit.rentang === r[0] ? ' selected' : '') + '>' + r[1] + '</option>';
  }).join('');
}

// unduh CSV yang sedang ditampilkan (semua hasil saring, bukan cuma yang kelihatan)
function unduhAudit() {
  var baris = [['Waktu', 'Pelaku', 'Peran', 'Aktivitas']].concat(auditTersaring().map(function (a) {
    return [waktu(a.waktu), a.pelaku, namaPeran(a.peran), a.teks];
  }));
  var csv = baris.map(function (b) {
    return b.map(function (s) { return '"' + String(s).replace(/"/g, '""') + '"'; }).join(',');
  }).join('\r\n');
  var tautan = document.createElement('a');
  tautan.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
  tautan.download = 'jejak-audit-' + hariIni() + '.csv';
  document.body.appendChild(tautan);
  tautan.click();
  tautan.remove();
  kabari('CSV diunduh.');
}

function pasangJejakAudit() {
  el('ikoncariaudit').innerHTML = ikon('cari', 18);
  tampilSaringAudit();
  el('peranaudit').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    saringAudit.peran = b.dataset.peran;
    saringAudit.batas = LANGKAH_AUDIT;
    tampilSaringAudit();
    tampilDaftarAudit();
  });
  el('rentangaudit').addEventListener('change', function () {
    saringAudit.rentang = this.value;
    saringAudit.batas = LANGKAH_AUDIT;
    tampilDaftarAudit();
  });
  el('cariaudit').addEventListener('input', function () {
    saringAudit.cari = this.value.trim();
    saringAudit.batas = LANGKAH_AUDIT;
    tampilDaftarAudit();
  });
  el('lebihaudit').addEventListener('click', function () {
    saringAudit.batas += LANGKAH_AUDIT;
    tampilDaftarAudit();
  });
  el('unduhaudit').addEventListener('click', unduhAudit);
  tampilDaftarAudit();
}
