function ringkasanPartnerPada(data, sesi, tanggal) {
  var cakupan = cakupanPartner(data, sesi);
  var kontrak = cakupan.kontrak.filter(function (k) { return kontrakJalan(k, tanggal); });
  var tugas = penugasanKontrakPada(data, tanggal).filter(function (p) {
    return kontrak.some(function (k) { return k.id === p.kontrakId; });
  });
  var laporanHari = cakupan.laporan.filter(function (l) { return l.tanggal === tanggal; });
  var hadir = new Set();
  laporanHari.forEach(function (l) {
    l.orang.forEach(function (o) { if (o.cek !== 'tidak') hadir.add(o.opId); });
  });
  var kerusakan = (data.kerusakan || []).filter(function (r) {
    if (r.tanggal > tanggal) return false;
    var tugasanUnit = penugasanKontrakPada(data, r.tanggal).filter(function (p) { return p.unitId === r.unitId; });
    if (tugasanUnit.length) return tugasanUnit.every(function (p) {
      return cakupan.kontrak.some(function (k) { return k.id === p.kontrakId; });
    });
    var laporanUnit = (data.laporanHarian || []).filter(function (l) {
      return l.tanggal === r.tanggal && l.alat.some(function (u) { return u.unitId === r.unitId && u.cek !== 'tidak'; });
    });
    return laporanUnit.length && laporanUnit.every(function (l) { return cakupan.laporan.includes(l); });
  }).map(function (r) { return { id: r.id, unitId: r.unitId, tanggal: r.tanggal, status: r.status }; });
  return {
    perusahaan: cakupan.perusahaan, kontrak: kontrak, tugas: tugas, hadir: hadir.size,
    adaLaporanHari: laporanHari.length > 0,
    menunggu: cakupan.laporan.filter(function (l) { return l.status === 'menunggu'; }).length,
    kerusakan: kerusakan.sort(function (a, b) { return b.tanggal.localeCompare(a.tanggal); })
  };
}

function tampilRingkasanPartner(sesi) {
  var data = dataKontrak(), hari = hariIni(), r = ringkasanPartnerPada(data, sesi, hari);
  if (!r.perusahaan) return;
  el('perusahaanringkasanpartner').textContent = r.perusahaan.perusahaan + ' · ' + tglPanjang(hari);
  function angkaRingkasan(label, nilai) {
    return '<div class="stat"><small>' + label + '</small><b>' + aman(nilai) + '</b></div>';
  }
  function bagian(judul, isi) {
    return '<section class="kartu"><div class="kepalakartu"><h2>' + judul + '</h2></div>' + isi + '</section>';
  }
  el('ringkasanpartner').innerHTML = '<section class="kartu isikartu tumpuk" aria-label="Kehadiran dan verifikasi"><div class="barisstat">' +
    angkaRingkasan('Orang hadir dalam laporan hari ini', r.adaLaporanHari ? r.hadir : 'Belum ada laporan') +
    angkaRingkasan('Laporan menunggu verifikasi', r.menunggu) +
    '</div><a href="persetujuan.html">Buka persetujuan harian</a></section>' +
    bagian('Kontrak aktif', tabel([['Kontrak'], ['Proyek'], ['Durasi'], ['Sisa']], r.kontrak.map(function (k) {
      return [aman(k.nomor || k.id), aman(k.proyek), masaKontrak(k.mulai, k.sampai), progresKontrak(k).sisaHari + ' hari'];
    }), 'Tidak ada kontrak yang berjalan hari ini.')) +
    bagian('Penugasan hari ini', tabel([['Proyek'], ['Operator'], ['Unit']], r.tugas.map(function (p) {
      var op = data.operator.find(function (o) { return o.id === p.opId; });
      var k = r.kontrak.find(function (x) { return x.id === p.kontrakId; });
      return [aman(k.proyek), aman(op ? op.nama : p.opId), aman(p.unitId)];
    }), 'Belum ada penugasan khusus hari ini.')) +
    bagian('Laporan pemeliharaan terkait', tabel([['Unit'], ['Tanggal'], ['Status']], r.kerusakan.map(function (l) {
      return [aman(l.unitId), aman(tglLengkap(l.tanggal)), pill(l.status)];
    }), 'Tidak ada laporan pemeliharaan untuk unit proyek ini.'));
  el('ringkasanpartner').querySelectorAll('table').forEach(function (t) { t.classList.add('bisatumpuk'); });
}

var sesi = wajibPartner();
if (sesi) {
  pasangAtasPartner('ringkasan');
  tampilRingkasanPartner(sesi);
}
