// topbar dan notifikasi partner
var MENU_PARTNER = [['persetujuan', 'Persetujuan'], ['kontrak', 'Kontrak'], ['riwayat', 'Riwayat']];

// cuma kontrak yang sudah disetujui Manajemen yang boleh dilihat partner
function kontrakPartner(partnerId) {
  return dataKontrak().kontrak.filter(function (k) { return k.partnerId === partnerId && ['aktif', 'dihentikan'].includes(k.status); })
    .sort(function (a, b) { return a.sampai < b.sampai ? 1 : -1; });
}

// laporan milik partner, yang terbaru di atas
function laporanPartner(partnerId) {
  var id = kontrakPartner(partnerId).map(function (k) { return k.id; });
  return dataKontrak().laporanHarian.filter(function (l) { return id.indexOf(l.kontrakId) >= 0; })
    .sort(function (a, b) { return a.tanggal < b.tanggal ? 1 : a.tanggal > b.tanggal ? -1 : a.kontrakId < b.kontrakId ? -1 : 1; });
}
function laporanMenunggu(partnerId) {
  return laporanPartner(partnerId).filter(function (l) { return l.status === 'menunggu'; }).reverse(); // yang paling lama dicek duluan
}

function notifPartner(partnerId) {
  var hasil = laporanMenunggu(partnerId).map(function (l) {
    return { warna: 'kuning', judul: 'Laporan ' + tglPendek(l.tanggal) + ' perlu dicek', teks: l.orang.length + ' orang, ' + l.alat.length + ' unit', link: 'persetujuan.html?laporan=' + l.id };
  });
  kontrakPartner(partnerId).filter(function (k) { return statusKontrak(k) === 'segera'; }).forEach(function (k) {
    hasil.push({ warna: 'merah', judul: k.id + ' segera berakhir', teks: 'Sampai ' + tglLengkap(k.sampai) + '.', link: 'kontrak.html' });
  });
  return hasil;
}

function pasangAtasPartner(aktif) {
  var p = cariPartner(ambilSesi().id), menunggu = laporanMenunggu(p.id).length;
  el('atas').innerHTML =
    '<div class="isiatas">' +
    '<a class="namaapp" href="persetujuan.html">' + aman(NAMA_APP) + '</a>' +
    '<nav class="barismenu menupartner" aria-label="Menu partner">' + MENU_PARTNER.map(function (m) {
      return '<a href="' + m[0] + '.html" class="menuatas' + (m[0] === aktif ? ' aktif" aria-current="page' : '') + '">' + m[1] +
        (m[0] === 'persetujuan' && menunggu ? ' <span class="angkamerah">' + menunggu + '</span>' : '') + '</a>';
    }).join('') + '</nav>' +
    tombolNotif(notifPartner(p.id)) +
    '<div class="bungkusdrop"><button type="button" class="bulatakun" onclick="bukaDrop(\'dropakun\', this)" aria-expanded="false" aria-controls="dropakun" aria-label="Akun ' + aman(p.nama) + '"><span class="lingkaran">' + inisial(p.nama) + '</span></button>' +
    '<div class="drop" id="dropakun" hidden>' +
    '<p class="judulDrop">' + aman(p.nama) + '<br><small>' + aman(p.jabatan + ', ' + p.perusahaan) + '</small></p>' +
    tombolTutorial() +
    '<button type="button" onclick="resetDemo()">' + ikon('ulang', 18) + 'Reset data demo</button>' +
    '<button type="button" onclick="keluar()">' + ikon('keluar', 18) + 'Keluar</button>' +
    '</div></div></div>';
}

// partner yang datanya hilang (misal habis reset) dilempar ke login
function wajibPartner() {
  var s = wajibLogin('partner');
  if (s && !cariPartner(s.id)) { keluar(); return null; }
  return s;
}
