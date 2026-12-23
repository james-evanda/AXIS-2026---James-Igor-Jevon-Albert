// Model antrian murni: memakai data dari pemanggil, tanpa membaca cache atau menyimpan data.
// Memerlukan helper tanggal umum.js; antrian Admin juga memakai kalkulator murni gaji.js.
// ID antrian tetap sama saat status berubah. Isi record dibaca lagi saat aksi dijalankan.
function urutkanAntrian(daftar) {
  var terlihat = new Set();
  return daftar.filter(function (item) {
    if (terlihat.has(item.id)) return false;
    terlihat.add(item.id);
    return true;
  }).sort(function (a, b) {
    if (a.prioritas !== b.prioritas) return a.prioritas - b.prioritas;
    if (a.tanggal !== b.tanggal) return a.tanggal < b.tanggal ? -1 : 1;
    if (a.dibuat !== b.dibuat) return a.dibuat - b.dibuat;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });
}

function itemAntrian(jenis, recordId, status, aksi, prioritas, tanggal, dibuat) {
  return {
    id: jenis + ':' + recordId, jenis: jenis, recordId: recordId,
    status: status, aksi: aksi, prioritas: prioritas,
    tanggal: tanggal || '', dibuat: Number.isFinite(dibuat) ? dibuat : 0
  };
}

// Urgensi Admin: kerusakan baru, izin hari ini/lewat, izin mendatang,
// hasil perbaikan, SIO, gaji, lalu jadwal bulan depan yang belum ada.
function hitungAntrianAdmin(data, tanggalAcuan) {
  tanggalAcuan = tanggalAcuan || hariIni();
  var daftar = [], bulanIni = bulanDari(tanggalAcuan);
  data.kerusakan.forEach(function (laporan) {
    if (laporan.status !== 'dilaporkan' && laporan.status !== 'perbaikan') return;
    var baru = laporan.status === 'dilaporkan';
    var riwayat = laporan.riwayat || [];
    daftar.push(itemAntrian('kerusakan', laporan.id, laporan.status,
      baru ? 'teruskan' : 'ajukanhasil', baru ? 0 : 3,
      laporan.tanggal, riwayat.length ? riwayat[0].waktu : 0));
  });
  data.izin.forEach(function (izin) {
    if (izin.status !== 'menunggu') return;
    daftar.push(itemAntrian('izin', izin.id, izin.status, 'tinjau',
      izin.mulai <= tanggalAcuan ? 1 : 2, izin.mulai, izin.dibuat));
  });
  data.ajuanSIO.forEach(function (ajuan) {
    if (ajuan.status !== 'menunggu') return;
    daftar.push(itemAntrian('sio', ajuan.id, ajuan.status, 'tinjau', 4, '', ajuan.dibuat));
  });
  data.gaji.forEach(function (gaji) {
    if (gaji.bulan >= bulanIni) return;
    var aksi = { dihitung: 'periksa', ditolak: 'revisi', disetujui: 'bayar' };
    if (!Object.prototype.hasOwnProperty.call(aksi, gaji.status)) return;
    daftar.push(itemAntrian('gaji', gaji.bulan, gaji.status, aksi[gaji.status], 5,
      gaji.bulan + '-01', gaji.dibuat));
  });
  // Seperti halaman Gaji, tawarkan bulan lalu bila belum ada rekap tersimpan.
  // Jangan menyebut siap diajukan sebelum kalkulator memastikan data lengkap.
  var bulanLalu = tambahBulan(bulanIni, -1);
  if (!data.gaji.some(function (gaji) { return gaji.bulan === bulanLalu; })) {
    var rekap = hitungGajiBulan(bulanLalu, data, tanggalAcuan);
    if (rekap.dapatDiajukan) daftar.push(itemAntrian('gaji', bulanLalu, 'dihitung', 'periksa', 5, bulanLalu + '-01', 0));
  }
  var bulanDepan = tambahBulan(bulanIni, 1);
  if (!Object.prototype.hasOwnProperty.call(data.jadwal, bulanDepan)) {
    daftar.push(itemAntrian('jadwal', bulanDepan, 'belum', 'buat', 6, bulanDepan + '-01', 0));
  }
  // laporan harian ke partner: yang ditolak harus diperbaiki, lalu yang hari ini belum dikirim
  var laporan = data.laporanHarian || [];
  laporan.forEach(function (l) {
    var k = (data.kontrak || []).find(function (kontrak) { return kontrak.id === l.kontrakId; });
    if (!k || !['aktif', 'dihentikan'].includes(k.status) || l.tanggal > tanggalAcuan || l.tanggal < k.mulai ||
        l.tanggal > k.sampai || (k.terminasi && l.tanggal >= k.terminasi.tanggal)) return;
    if (l.status === 'ditolak') daftar.push(itemAntrian('laporan', l.kontrakId + '|' + l.tanggal, 'ditolak', 'perbaiki', 1, l.tanggal, l.diputus));
  });
  (data.kontrak || []).forEach(function (k) {
    if (k.status !== 'aktif' || tanggalAcuan < k.mulai || tanggalAcuan > k.sampai) return;
    if (laporan.some(function (l) { return l.kontrakId === k.id && l.tanggal === tanggalAcuan; })) return;
    daftar.push(itemAntrian('laporan', k.id + '|' + tanggalAcuan, 'belum', 'kirim', 2, tanggalAcuan, 0));
  });
  return urutkanAntrian(daftar);
}

// Susunan Manajemen mengikuti v3: kartu gaji, verifikasi hasil, kerusakan diteruskan.
function hitungAntrianManajemen(data) {
  var daftar = [];
  data.gaji.forEach(function (gaji) {
    if (gaji.status !== 'diajukan') return;
    daftar.push(itemAntrian('gaji', gaji.bulan, gaji.status, 'tinjau', 0, '', gaji.diajukan));
  });
  data.kerusakan.forEach(function (laporan) {
    if (laporan.status !== 'diteruskan' && laporan.status !== 'verifikasi') return;
    var verifikasi = laporan.status === 'verifikasi';
    var riwayat = laporan.riwayat || [];
    daftar.push(itemAntrian('kerusakan', laporan.id, laporan.status,
      verifikasi ? 'verifikasi' : 'perbaiki', verifikasi ? 1 : 2,
      laporan.tanggal, riwayat.length ? riwayat[0].waktu : 0));
  });
  // kontrak partner: baru, atau perubahan kontrak yang sudah aktif
  (data.kontrak || []).forEach(function (k) {
    var usulan = k.status === 'aktif' && k.usulan;
    if (k.status !== 'diajukan' && !usulan) return;
    var status = !usulan ? 'baru' : usulan.perpanjanganPartner ? 'perpanjangan' : 'perubahan';
    daftar.push(itemAntrian('kontrak', k.id, status, 'tinjau', 3, '', usulan ? usulan.diajukan : k.diajukan));
  });
  if ((data.laporanHarian || []).length) {
    laporanTidakSesuai(data).forEach(function (l) {
      var item = itemAntrian('selisih-kontrak', l.id, l.status, 'lihat', 4, l.tanggal);
      item.laporan = l;
      daftar.push(item);
    });
  }
  keputusanAbsensiBelumSelesai(data).forEach(function (v) {
    var k = (data.kontrak || []).find(function (x) { return x.id === v.kontrakId && x.partnerId === v.partnerId; });
    if (!k || v.tanggal > hariIni() || !kontrakJalan(k, v.tanggal)) return;
    var item = itemAntrian('selisih-absensi', JSON.stringify(identitasKeputusanAbsensi(v)), v.status, 'tinjau', 4, v.tanggal, v.waktu);
    item.keputusan = v;
    item.proyek = k.proyek;
    daftar.push(item);
  });
  return urutkanAntrian(daftar);
}

function tautanSelisihAbsensi(item) {
  return 'absensi.html?tinjau=' + encodeURIComponent(kunciKeputusanAbsensi(item.keputusan));
}

// Satu pemasangan per halaman kantor. Halaman fitur hanya memperbarui badge;
// dua halaman antrian memberikan callback untuk memperbarui isi juga.
var pembaruanAntrian = null;
function pasangPembaruanAntrian(peran, tampil) {
  if (pembaruanAntrian) {
    if (tampil) pembaruanAntrian.tampil = tampil;
    return;
  }
  var mentah = null;
  try { mentah = localStorage.getItem(KUNCI_DATA); } catch (err) { /* coba lagi saat fokus kembali */ }
  pembaruanAntrian = { peran: peran, id: ambilSesi().id, tampil: tampil, mentah: mentah, hari: hariIni(), tertunda: false };
  window.addEventListener('storage', function (e) {
    if (e.key === KUNCI_DATA || e.key === 'albera:sesi' || e.key === null) perbaruiAntrianKantor();
  });
  window.addEventListener('focus', perbaruiAntrianKantor);
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) perbaruiAntrianKantor();
  });
  // Penutupan modal/menu bisa terjadi dalam handler klik atau submit yang sama.
  function lanjutkan() {
    if (pembaruanAntrian.tertunda) setTimeout(perbaruiAntrianKantor, 0);
  }
  document.addEventListener('click', lanjutkan);
  document.addEventListener('keydown', lanjutkan);
}

function perbaruiAntrianKantor() {
  var p = pembaruanAntrian, sesiAktif = ambilSesi();
  if (!p) return;
  if (!sesiAktif || sesiAktif.peran !== p.peran || sesiAktif.id !== p.id) {
    location.href = '../index.html'; return;
  }
  var mentah;
  try { mentah = localStorage.getItem(KUNCI_DATA); }
  catch (err) { return; }
  if (mentah === p.mentah && hariIni() === p.hari && !p.tertunda) return;
  if (el('modal') || el('tutorial') || document.querySelector('.drop:not([hidden])')) {
    p.tertunda = true; return;
  }
  var d, antrian;
  try {
    d = JSON.parse(mentah);
    if (!d || !d.akun || !d.akun[p.peran] || !d.jadwal || !d.kebijakan ||
        !['operator', 'unit', 'izin', 'absen', 'ajuanSIO', 'gaji', 'kerusakan', 'audit'].every(function (k) { return Array.isArray(d[k]); })) return;
    if (d.akun[p.peran].id !== sesiAktif.id) { location.href = '../index.html'; return; }
    antrian = p.peran === 'admin' ? hitungAntrianAdmin(d) : hitungAntrianManajemen(d);
  } catch (err) { return; }
  var fokus = document.activeElement, notifLama = p.notif || [];
  var id = fokus.id, label = fokus.getAttribute('aria-label'), href = fokus.getAttribute('href');
  var terbuka = Array.from(document.querySelectorAll('details[open]')).map(function (detail) {
    var kartu = detail.closest('article');
    return [kartu ? kartu.getAttribute('aria-label') : '', detail.className].join('|');
  });
  dataSekarang = d;
  p.mentah = mentah;
  p.hari = hariIni();
  p.tertunda = false;
  if (p.tampil) {
    p.tampil();
    Array.from(document.querySelectorAll('details')).forEach(function (detail) {
      var kartu = detail.closest('article');
      if (terbuka.indexOf([kartu ? kartu.getAttribute('aria-label') : '', detail.className].join('|')) >= 0) detail.open = true;
    });
    if (!document.body.contains(fokus)) {
      var pengganti = id ? el(id) : null;
      if (!pengganti && label) pengganti = Array.from(document.querySelectorAll('[aria-label]')).find(function (node) { return node.getAttribute('aria-label') === label; });
      if (!pengganti && href) pengganti = Array.from(document.querySelectorAll('a[href]')).find(function (node) { return node.getAttribute('href') === href; });
      (pengganti || el(p.peran === 'admin' ? 'judulantrian' : 'judulpersetujuan')).focus();
    }
  }
  // Mengubah badge di tempat menjaga isian, filter, dan fokus halaman fitur lain.
  MENU[p.peran].forEach(function (menu) {
    var link = document.querySelector('.barismenu a[href="' + menu[0] + '.html"]');
    if (!link) return;
    var jumlah = menu[2] ? menu[2](d, antrian) : 0, badge = link.querySelector('.angkamerah');
    if (!jumlah) { if (badge) badge.remove(); return; }
    if (!badge) { badge = document.createElement('span'); badge.className = 'angkamerah'; link.appendChild(badge); }
    badge.textContent = jumlah;
  });
  perbaruiLonceng(p, notifLama, antrian);
}

// Isi lonceng ikut diperbarui. Laporan yang tidak sesuai kontrak langsung dikabarkan.
function perbaruiLonceng(p, lama, antrian) {
  var wadah = el('bungkusnotif');
  if (!wadah) return;
  var fokus = wadah.contains(document.activeElement);
  p.notif = daftarNotif(p.peran, antrian);
  wadah.outerHTML = tombolNotif(p.notif);
  if (fokus) document.querySelector('.lonceng').focus();
  p.notif.forEach(function (n) {
    if (!n.kode || lama.some(function (x) { return x.kode === n.kode; })) return;
    document.querySelector('.lonceng').classList.add('bunyi');
    kabari(n.judul + '. Buka lonceng untuk melihat.', 'gagal');
  });
}
