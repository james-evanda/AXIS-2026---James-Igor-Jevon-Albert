var LABEL_VERIFIKASI_ABSENSI_PARTNER = {
  belum: 'Belum dikirim', menunggu: 'Menunggu verifikasi', disetujui: 'Terverifikasi',
  ditolak: 'Ditolak', tinjau: 'Perlu ditinjau'
};

function absensiPartnerPada(data, sesi, tanggal) {
  var cakupan = cakupanPartner(data, sesi), hasil = [];
  var tugasHari = penugasanKontrakPada(data, tanggal);
  var jadwal = data.jadwal[bulanDari(tanggal)] || {};
  cakupan.kontrak.forEach(function (k) {
    var tugas = tugasHari.filter(function (p) { return p.kontrakId === k.id; });
    var laporan = cakupan.laporan.find(function (l) { return l.kontrakId === k.id && l.tanggal === tanggal; });
    var dilaporkan = laporan ? laporan.orang : [];
    var id = new Set(tugas.map(function (p) { return p.opId; }));
    dilaporkan.forEach(function (o) { id.add(o.opId); });
    id.forEach(function (opId) {
      var penugasan = tugasHari.find(function (p) { return p.opId === opId; });
      if (penugasan && penugasan.kontrakId !== k.id) return;
      var op = data.operator.find(function (o) { return o.id === opId; });
      if (!op) return;
      var orang = dilaporkan.find(function (o) { return o.opId === opId; });
      var lokasi = lokasiKontrak(data, k.lokasi, penugasan ? penugasan.lokasiId : k.lokasiId);
      var absen = data.absen.find(function (a) {
        if (a.opId !== opId || a.tanggal !== tanggal || (orang && a.jam !== orang.jam)) return false;
        if (a.buktiLokasi && a.buktiLokasi.lokasiId) return lokasi && a.buktiLokasi.lokasiId === lokasi.id;
        var lama = lokasiKontrak(data, a.pos);
        return a.pos === k.lokasi || (lama && lokasi && lama.id === lokasi.id);
      });
      var bukti = absen && absen.buktiLokasi;
      var sel = (jadwal[opId] || {})[tanggal];
      var verifikasi = !orang ? 'belum' : laporan.status === 'ditolak' ? (orang.cek === 'tidak' ? 'ditolak' : 'tinjau') : laporan.status;
      var profil = profilPosisiKerja(op, data);
      hasil.push({
        opId: opId, nama: op.nama, posisi: profil.posisi && profil.posisi.nama,
        kontrakId: k.id, proyek: k.proyek, shift: sel === 'C' ? 'Cadangan' : sel === 'L' ? 'Libur' : apakahKerja(sel) ? 'Shift kerja' : 'Tidak dijadwalkan',
        jam: absen ? absen.jam : orang && orang.jam,
        status: absen ? absen.status : orang ? 'tercatat' : 'belum',
        lokasi: bukti && bukti.status === 'dalam_radius' && Number.isFinite(bukti.jarakMeter) ?
          { pos: absen.pos, jarakMeter: bukti.jarakMeter, akurasiMeter: bukti.akurasiMeter } : null,
        verifikasi: verifikasi
      });
    });
  });
  return hasil.sort(function (a, b) { return a.nama.localeCompare(b.nama); });
}

function pasangAbsensiPartner(sesi) {
  var data = dataKontrak(), scope = cakupanPartner(data, sesi);
  if (!scope.perusahaan) return;
  el('perusahaanabsensipartner').textContent = scope.perusahaan.perusahaan;
  var form = el('filterabsensipartner'), tanggal = el('tanggalabsensipartner');
  var proyek = el('proyekabsensipartner'), status = el('statusabsensipartner'), cari = el('cariabsensipartner');
  tanggal.value = tanggal.max = hariIni();
  proyek.innerHTML = opsiPosisiKerja(scope.kontrak.map(function (k) { return { id: k.id, nama: k.proyek + ' · ' + k.id }; }), 'Semua proyek');
  status.innerHTML = opsiPosisiKerja(Object.keys(LABEL_VERIFIKASI_ABSENSI_PARTNER).map(function (id) {
    return { id: id, nama: LABEL_VERIFIKASI_ABSENSI_PARTNER[id] };
  }), 'Semua status');
  function tampil() {
    var aktif = ambilSesi(), kata = cari.value.trim().toLowerCase();
    var daftar = tanggal.value && tanggal.value <= hariIni() && aktif && aktif.id === sesi.id ?
      absensiPartnerPada(dataKontrak(), aktif, tanggal.value).filter(function (r) {
        return (!proyek.value || r.kontrakId === proyek.value) && (!status.value || r.verifikasi === status.value) &&
          (!kata || (r.nama + ' ' + r.opId).toLowerCase().includes(kata));
      }) : [];
    var wadah = el('hasilabsensipartner');
    wadah.innerHTML = tabel([['Karyawan'], ['Posisi'], ['Proyek'], ['Shift'], ['Waktu'], ['Kehadiran'], ['Bukti lokasi'], ['Verifikasi']], daftar.map(function (r) {
      var lokasi = r.lokasi;
      return [aman(r.nama + ' · ' + r.opId), aman(r.posisi || 'Belum tercatat'), aman(r.proyek), aman(r.shift), aman(r.jam || '—'),
        aman(r.status === 'tercatat' ? 'Tercatat di laporan' : r.status === 'belum' ? 'Belum ada absen' : labelStatus(r.status)),
        lokasi ? aman(lokasi.pos || 'Pos kontrak') + '<br>' + angka(lokasi.jarakMeter) + ' m dari pos' +
          (Number.isFinite(lokasi.akurasiMeter) ? ' · akurasi ±' + angka(lokasi.akurasiMeter) + ' m' : '') : 'Tanpa bukti lokasi',
        aman(LABEL_VERIFIKASI_ABSENSI_PARTNER[r.verifikasi])];
    }), 'Tidak ada catatan kehadiran yang cocok.');
    var tabelHasil = wadah.querySelector('table');
    if (tabelHasil) tabelHasil.classList.add('bisatumpuk');
    el('jumlahabsensipartner').textContent = angka(daftar.length) + ' catatan';
  }
  form.addEventListener('submit', function (e) { e.preventDefault(); tampil(); });
  form.addEventListener('change', tampil);
  cari.addEventListener('input', tampil);
  tampil();
}

var sesi = wajibPartner();
if (sesi) {
  pasangAtasPartner('absensi');
  pasangAbsensiPartner(sesi);
}
