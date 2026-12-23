// topbar dan notifikasi partner
var MENU_PARTNER = [['ringkasan', 'Ringkasan'], ['absensi', 'Absensi'], ['alat', 'Alat'], ['persetujuan', 'Persetujuan'], ['kontrak', 'Kontrak'], ['riwayat', 'Riwayat']];
var halamanAntrianPartner, pemilikAntrianPartner;

// cuma kontrak yang sudah disetujui Manajemen yang boleh dilihat partner
function kontrakPartner(partnerId) {
  var s = ambilSesi();
  return cakupanPartner(dataKontrak(), s && s.id === partnerId ? s : null).kontrak
    .sort(function (a, b) { return a.sampai < b.sampai ? 1 : -1; });
}

// laporan milik partner, yang terbaru di atas
function laporanPartner(partnerId) {
  var s = ambilSesi();
  return cakupanPartner(dataKontrak(), s && s.id === partnerId ? s : null).laporan
    .sort(function (a, b) { return a.tanggal < b.tanggal ? 1 : a.tanggal > b.tanggal ? -1 : a.kontrakId < b.kontrakId ? -1 : 1; });
}
function laporanMenunggu(partnerId) {
  var kontrak = kontrakPartner(partnerId);
  return laporanPartner(partnerId).filter(function (l) {
    return l.status === 'menunggu' && l.tanggal <= hariIni() && kontrak.some(function (k) {
      return k.id === l.kontrakId && kontrakJalan(k, l.tanggal);
    });
  }).reverse(); // yang paling lama dicek duluan
}

function notifPartner(partnerId, absensi) {
  var hasil = laporanMenunggu(partnerId).map(function (l) {
    return { warna: 'kuning', judul: 'Laporan ' + tglPendek(l.tanggal) + ' perlu dicek', teks: l.orang.length + ' orang, ' + l.alat.length + ' unit', link: 'persetujuan.html?laporan=' + encodeURIComponent(l.id) };
  });
  return hasil.concat(absensi.map(function (a) {
    return { warna: 'kuning', judul: 'Absensi perlu ditinjau · ' + a.proyek,
      teks: a.jumlah + ' catatan · ' + tglPendek(a.tanggal),
      link: 'absensi.html?tanggal=' + encodeURIComponent(a.tanggal) + '&proyek=' + encodeURIComponent(a.kontrakId) + '&status=tinjau' };
  }), notifMasaKontrak(dataKontrak(), kontrakPartner(partnerId)));
}

function pasangAtasPartner(aktif) {
  var data = dataKontrak(), sesiAktif = ambilSesi();
  var p = cakupanPartner(data, sesiAktif).perusahaan;
  if (!p) { keluar(); return; }
  var menunggu = laporanMenunggu(p.id).length;
  var absensi = absensiPerluTinjauPartner(data, sesiAktif, hariIni());
  if (!halamanAntrianPartner) window.addEventListener('storage', perbaruiAntrianPartner);
  halamanAntrianPartner = aktif;
  pemilikAntrianPartner = p.id;
  el('atas').innerHTML =
    '<div class="isiatas">' +
    '<a class="namaapp" href="' + berandaPeran('partner') + '">' + aman(NAMA_APP) + '</a>' +
    '<nav class="barismenu menupartner" aria-label="Menu partner">' + MENU_PARTNER.map(function (m) {
      var jumlah = m[0] === 'persetujuan' ? menunggu : m[0] === 'absensi' ? absensi.length : 0;
      return '<a href="' + m[0] + '.html" class="menuatas' + (m[0] === aktif ? ' aktif" aria-current="page' : '') + '">' + m[1] +
        (jumlah ? ' <span class="angkamerah">' + jumlah + '</span>' : '') + '</a>';
    }).join('') + '</nav>' +
    tombolNotif(notifPartner(p.id, absensi)) +
    '<div class="bungkusdrop"><button type="button" class="bulatakun" onclick="bukaDrop(\'dropakun\', this)" aria-expanded="false" aria-controls="dropakun" aria-label="Akun ' + aman(p.nama) + '"><span class="lingkaran">' + inisial(p.nama) + '</span></button>' +
    '<div class="drop" id="dropakun" hidden>' +
    '<p class="judulDrop">' + aman(p.nama) + '<br><small>' + aman(p.jabatan + ', ' + p.perusahaan) + '</small></p>' +
    tombolTutorial() +
    '<button type="button" onclick="keluar()">' + ikon('keluar', 18) + 'Keluar</button>' +
    '</div></div></div>';
}

function perbaruiAntrianPartner(e) {
  if (e.key === 'albera:sesi' || e.key === null) {
    var aktif = ambilSesi();
    if (!aktif || aktif.peran !== 'partner' || aktif.id !== pemilikAntrianPartner || !akunSesi(ambilData(), aktif)) {
      location.href = '../index.html';
      return;
    }
  }
  if (e.key !== KUNCI_DATA || !e.newValue) return;
  var terbaru;
  try {
    terbaru = JSON.parse(e.newValue);
    if (!terbaru || !terbaru.jadwal ||
        !['partner', 'kontrak', 'laporanHarian', 'operator', 'absen'].every(function (k) { return Array.isArray(terbaru[k]); })) return;
  } catch (err) { return; }
  dataSekarang = siapkanPosisiKerja(terbaru);
  var fokus = el('atas').contains(document.activeElement) ? document.activeElement : null;
  var href = fokus && fokus.getAttribute('href');
  var kontrol = fokus && (fokus.getAttribute('aria-controls') || (fokus.closest('#dropnotif') && 'dropnotif'));
  if (halamanAntrianPartner === 'persetujuan') perbaruiPersetujuanPartner();
  else pasangAtasPartner(halamanAntrianPartner);
  if (fokus) {
    var pengganti = Array.from(el('atas').querySelectorAll('a, button')).find(function (b) {
      return (href && b.getAttribute('href') === href) || (kontrol && b.getAttribute('aria-controls') === kontrol);
    });
    if (pengganti) pengganti.focus();
  }
}

// partner yang datanya hilang (misal habis reset) dilempar ke login
function wajibPartner() {
  var s = ambilSesi();
  if (s && s.peran === 'partner') dataKontrak();
  return wajibLogin('partner');
}
