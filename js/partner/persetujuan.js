// Persetujuan laporan harian (partner)
// partner jalan di lokasi, tandai tiap orang dan alat "Ada" / "Tidak ada", lalu setujui atau tolak
var sesi = wajibPartner();
var laporanAktif = null; // laporan yang sedang dicek
var tandaCek = { orang: {}, alat: {} };

if (sesi) {
  judulHalaman('Persetujuan');
  el('daftarcek').addEventListener('change', function (e) {
    if (e.target.type !== 'radio') return;
    tandaCek[e.target.dataset.jenis][e.target.dataset.id] = e.target.value;
    tampilHasilCek();
  });
  el('daftarcek').addEventListener('click', function (e) {
    var b = e.target.closest('[data-semua]');
    if (b) tandaiSemua(b.dataset.semua);
  });
  el('pilihlaporan').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (b) { bukaLaporan(b.dataset.laporan); el('judullaporan').focus(); }
  });
  el('setujuilaporan').addEventListener('click', mintaSetuju);
  el('tolaklaporan').addEventListener('click', mintaTolak);
  bukaLaporan((/[?&]laporan=([^&]+)/.exec(location.search) || [])[1]);
}

function bukaLaporan(id) {
  var menunggu = laporanMenunggu(sesi.id);
  pasangAtasPartner('persetujuan');
  laporanAktif = menunggu.find(function (l) { return l.id === id; }) || menunggu[0] || null;
  tandaCek = { orang: {}, alat: {} };
  el('isilaporan').hidden = !laporanAktif;
  el('bawahlaporan').hidden = !laporanAktif;
  el('kosonglaporan').hidden = !!laporanAktif;
  tampilPilihanLaporanPartner(menunggu);
  if (!laporanAktif) {
    el('judullaporan').textContent = 'Semua laporan sudah dicek';
    el('ketlaporan').textContent = 'Laporan baru masuk setelah Admin mengirim data hari itu.';
    return;
  }
  var l = laporanAktif, k = kontrakPartner(sesi.id).find(function (kontrak) { return kontrak.id === l.kontrakId; });
  if (!k) return;
  el('judullaporan').textContent = 'Cek lokasi ' + tglPanjang(l.tanggal);
  el('ketlaporan').textContent = k.proyek + ' · ' + k.lokasi + ' · ' + k.id;
  el('penjelasanadmin').hidden = !l.penjelasan;
  el('penjelasanadmin').innerHTML = l.penjelasan ? ikon('info', 18) + '<p><b>Dikirim ulang oleh Admin (perbaikan ke-' + l.revisi + ')</b>' + aman(l.penjelasan) + '</p>' : '';
  el('daftarcek').innerHTML =
    kartuCek('orang', 'Orang di lokasi', l.orang.map(function (o) {
      var op = cariOperator(o.opId);
      return { id: o.opId, nama: op ? op.nama : o.opId, ket: namaJenis(o.jenis) + ' · ' + (o.unitId || 'tanpa unit') + ' · absen ' + o.jam };
    })) +
    kartuCek('alat', 'Alat di lokasi', l.alat.map(function (a) {
      var u = cariUnit(a.unitId);
      return { id: a.unitId, nama: a.unitId, ket: namaJenis(a.jenis) + (u ? ' · ' + u.model : ''), mono: true };
    }));
  tampilHasilCek();
}

function tampilPilihanLaporanPartner(menunggu) {
  el('pilihlaporan').hidden = menunggu.length < 2;
  el('pilihlaporan').innerHTML = menunggu.map(function (l) {
    var ini = laporanAktif && l.id === laporanAktif.id;
    return '<button type="button" data-laporan="' + aman(l.id) + '" aria-pressed="' + Boolean(ini) + '"' +
      (ini ? ' class="aktif"' : '') + '>' + aman(tglPendek(l.tanggal) + ' · ' + l.kontrakId) + '</button>';
  }).join('');
}

function perbaruiPersetujuanPartner() {
  var menunggu = laporanMenunggu(sesi.id), sebelumnya = laporanAktif;
  if (sebelumnya && menunggu.some(function (l) { return l.id === sebelumnya.id && l.revisi === sebelumnya.revisi; })) {
    tampilPilihanLaporanPartner(menunggu);
    pasangAtasPartner('persetujuan');
  } else {
    var fokusLaporan = document.activeElement.closest('#pilihlaporan, #isilaporan, #bawahlaporan');
    bukaLaporan(sebelumnya && sebelumnya.id);
    if (fokusLaporan) el('judullaporan').focus();
  }
}

function kartuCek(jenis, judul, daftar) {
  return '<section class="kartu" aria-labelledby="judul' + jenis + '"><div class="kepalakartu"><h2 id="judul' + jenis + '">' + judul + ' (' + daftar.length + ')</h2>' +
    (daftar.length ? '<button type="button" class="tombol tautan" data-semua="' + jenis + '">Tandai semua ada</button>' : '') + '</div>' +
    (daftar.length ? '<ul class="daftarcek">' + daftar.map(function (x) {
      function pilihan(nilai, teks) {
        return '<label class="' + nilai + '"><input type="radio" name="' + jenis + x.id + '" value="' + nilai + '" data-jenis="' + jenis + '" data-id="' + x.id + '"><span>' + teks + '</span></label>';
      }
      return '<li data-baris="' + jenis + x.id + '"><fieldset><legend><b' + (x.mono ? ' class="mono"' : '') + '>' + aman(x.nama) + '</b><small>' + aman(x.ket) + '</small></legend>' +
        '<div class="pilihcek">' + pilihan('ada', 'Ada') + pilihan('tidak', 'Tidak ada') + '</div></fieldset></li>';
    }).join('') + '</ul>' : '<p class="kosong">Tidak ada yang dilaporkan.</p>') + '</section>';
}

function tandaiSemua(jenis) {
  document.querySelectorAll('input[data-jenis="' + jenis + '"][value=ada]').forEach(function (r, i) {
    r.nextElementSibling.style.transitionDelay = i * 35 + 'ms'; // tercentang beruntun
    setTimeout(function () { r.nextElementSibling.style.transitionDelay = ''; }, 700);
    r.checked = true;
    tandaCek[jenis][r.dataset.id] = 'ada';
  });
  tampilHasilCek();
}

// orang/alat laporan + tanda yang baru dipilih
function denganTanda(daftar, jenis, kunci) {
  return daftar.map(function (x) { return Object.assign({}, x, { cek: tandaCek[jenis][x[kunci]] || '' }); });
}

function hitungCek() {
  var semua = denganTanda(laporanAktif.orang, 'orang', 'opId').concat(denganTanda(laporanAktif.alat, 'alat', 'unitId'));
  return {
    total: semua.length,
    dicek: semua.filter(function (x) { return x.cek; }).length,
    tidak: semua.filter(function (x) { return x.cek === 'tidak'; }).length
  };
}

function tampilHasilCek() {
  var l = laporanAktif, n = hitungCek();
  var banding = bandingkanLaporan(denganTanda(l.orang, 'orang', 'opId'), denganTanda(l.alat, 'alat', 'unitId'), l.kebutuhan);
  var selisih = teksSelisih(banding);
  el('tabelcek').innerHTML = tabelBanding(banding);
  el('hasilcek').className = 'teksbantu';
  el('hasilcek').textContent = selisih ? 'Belum sesuai kontrak: ' + selisih + '.' : 'Jumlah orang dan alat sesuai kontrak.';
  el('majucek').style.transform = 'scaleX(' + (n.total ? n.dicek / n.total : 0) + ')';
  el('majucek').className = 'majucek' + (n.tidak ? ' adatidak' : n.dicek === n.total ? ' lengkap' : '');
  el('jumlahcek').textContent = n.dicek + ' dari ' + n.total + ' dicek' + (n.tidak ? ', ' + n.tidak + ' tidak ada' : '');
}

function mintaSetuju() {
  var n = hitungCek();
  if (n.dicek < n.total) {
    var kosong = Array.prototype.find.call(document.querySelectorAll('[data-baris]'), function (li) { return !li.querySelector('input:checked'); });
    kosong.scrollIntoView({ block: 'center' });
    kosong.querySelector('input').focus();
    kabari('Masih ada ' + (n.total - n.dicek) + ' yang belum dicek.', 'gagal');
    return;
  }
  if (n.tidak) { kabari('Ada ' + n.tidak + ' yang ditandai tidak ada. Tolak laporan supaya Admin memperbaiki.', 'gagal'); el('tolaklaporan').focus(); return; }
  var l = laporanAktif, cek = tandaCek, selisih = teksSelisih(bandingkanLaporan(l.orang, l.alat, l.kebutuhan));
  konfirmasi('Setujui laporan ' + tglPendek(l.tanggal) + '?',
    l.orang.length + ' orang dan ' + l.alat.length + ' unit dihitung ke progres kontrak.' +
    (selisih ? ' <b>Jumlahnya belum sama dengan kontrak: ' + aman(selisih) + '.</b> Selisih ini ikut tercatat.' : ''),
    'Setujui', function () { kirimKeputusan(l, cek, true, ''); });
}

function mintaTolak() {
  var l = laporanAktif, cek = tandaCek;
  var tidak = l.orang.filter(function (o) { return cek.orang[o.opId] === 'tidak'; }).map(function (o) { return cariOperator(o.opId).nama; })
    .concat(l.alat.filter(function (a) { return cek.alat[a.unitId] === 'tidak'; }).map(function (a) { return a.unitId; }));
  konfirmasi('Tolak laporan ' + tglPendek(l.tanggal) + '?',
    (tidak.length ? 'Ditandai tidak ada: <b>' + aman(tidak.join(', ')) + '</b>. ' : '') + 'Admin akan memperbaiki lalu mengirim ulang.',
    'Tolak laporan', function (alasan) { kirimKeputusan(l, cek, false, alasan); },
    { alasan: 'Alasan penolakan', contoh: 'Contoh: DT-04 belum sampai di lokasi.', bahaya: true });
}

function kirimKeputusan(laporan, cek, setuju, catatan) {
  var hasil = putuskanLaporan(laporan.id, setuju, cek, catatan, laporan.revisi);
  if (!hasil.ok) { kabari(hasil.pesan, 'gagal'); return; }
  kabari(setuju ? 'Laporan disetujui.' : 'Laporan ditolak. Admin akan mengirim perbaikan.');
  bukaLaporan();
  el('judullaporan').focus();
}
