var LABEL_VERIFIKASI_ABSENSI_PARTNER = {
  belum: 'Belum dikirim', menunggu: 'Menunggu verifikasi', disetujui: 'Terverifikasi',
  ditolak: 'Ditolak', tinjau: 'Perlu ditinjau'
};

function buktiAbsensiPartnerHTML(lokasi) {
  return lokasi ? aman(lokasi.pos || 'Pos kontrak') + '<br>' + angka(lokasi.jarakMeter) + ' m dari pos' +
    (Number.isFinite(lokasi.akurasiMeter) ? ' · akurasi ±' + angka(lokasi.akurasiMeter) + ' m' : '') + (lokasi.simulasi ? '<br>Lokasi simulasi' : '') : 'Tanpa bukti lokasi';
}

function bukaVerifikasiAbsensiPartner(baris, tanggal, selesai) {
  var lama = baris.keputusan;
  bukaModal('Verifikasi absensi · ' + baris.nama, '<form id="formverifikasiabsensipartner" class="tumpuk">' +
    '<p>' + aman(baris.proyek + ' · ' + tglLengkap(tanggal) + ' · ' + baris.jam) + '</p>' +
    '<p>' + buktiAbsensiPartnerHTML(baris.lokasi) + '</p>' +
    (lama ? '<p class="petunjuk">Keputusan terakhir: ' + aman(LABEL_VERIFIKASI_ABSENSI_PARTNER[lama.status] +
      ' · ' + waktu(lama.waktu) + (lama.catatan ? ' · ' + lama.catatan : '')) + '</p>' : '') +
    '<div class="isian"><label for="keputusanabsensipartner">Keputusan</label><select id="keputusanabsensipartner" name="status" required>' +
    opsiPosisiKerja(['disetujui', 'ditolak', 'tinjau'].map(function (id) { return { id: id, nama: LABEL_VERIFIKASI_ABSENSI_PARTNER[id] }; }), 'Pilih keputusan') +
    '</select></div><div class="isian"><label for="catatanabsensipartner">Catatan (wajib jika ditolak)</label>' +
    '<textarea id="catatanabsensipartner" name="catatan" maxlength="300" rows="3" aria-describedby="gagalverifikasiabsensi"></textarea></div>' +
    '<p id="gagalverifikasiabsensi" class="pesansalah" role="alert"></p></form>',
    '<button type="submit" class="tombol utama" form="formverifikasiabsensipartner">Simpan keputusan</button>');
  var form = el('formverifikasiabsensipartner');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var hasil = putuskanAbsensiPartner({ kontrakId: baris.kontrakId, opId: baris.opId, tanggal: tanggal,
      jamAbsen: baris.jam, revisi: lama ? lama.revisi : 0 }, form.elements.status.value, form.elements.catatan.value);
    if (!hasil.ok) { el('gagalverifikasiabsensi').textContent = hasil.pesan; return; }
    tutupModal(true);
    selesai();
    el('tanggalabsensipartner').focus();
    kabari('Keputusan absensi disimpan.');
  });
}

function pasangAbsensiPartner(sesi) {
  var data = dataKontrak(), scope = cakupanPartner(data, sesi);
  if (!scope.perusahaan) return;
  el('perusahaanabsensipartner').textContent = scope.perusahaan.perusahaan;
  var form = el('filterabsensipartner'), tanggal = el('tanggalabsensipartner');
  var proyek = el('proyekabsensipartner'), status = el('statusabsensipartner'), cari = el('cariabsensipartner');
  var daftar = [], tanggalTampil;
  tanggal.value = tanggal.max = hariIni();
  proyek.innerHTML = opsiPosisiKerja(scope.kontrak.map(function (k) { return { id: k.id, nama: k.proyek + ' · ' + k.id }; }), 'Semua proyek');
  status.innerHTML = opsiPosisiKerja(Object.keys(LABEL_VERIFIKASI_ABSENSI_PARTNER).map(function (id) {
    return { id: id, nama: LABEL_VERIFIKASI_ABSENSI_PARTNER[id] };
  }), 'Semua status');
  var parameter = new URLSearchParams(location.search), hari = parameter.get('tanggal');
  if (hari && /^\d{4}-\d{2}-\d{2}$/.test(hari) && hari <= tanggal.max && keISO(dariISO(hari)) === hari) tanggal.value = hari;
  if (scope.kontrak.some(function (k) { return k.id === parameter.get('proyek'); })) proyek.value = parameter.get('proyek');
  if (Object.hasOwn(LABEL_VERIFIKASI_ABSENSI_PARTNER, parameter.get('status'))) status.value = parameter.get('status');
  function tampil() {
    var aktif = ambilSesi(), kata = cari.value.trim().toLowerCase();
    tanggalTampil = tanggal.value;
    var catatan = tanggalTampil && tanggalTampil <= hariIni() && aktif && aktif.id === sesi.id ?
      absensiPartnerPada(dataKontrak(), aktif, tanggalTampil) : [];
    daftar = catatan.filter(function (r) {
      return (!proyek.value || r.kontrakId === proyek.value) && (!status.value || r.verifikasi === status.value) &&
        (!kata || (r.nama + ' ' + r.opId).toLowerCase().includes(kata));
    });
    var kosong = !tanggalTampil || tanggalTampil > hariIni() ? 'Pilih tanggal hari ini atau sebelumnya.' :
      catatan.length ? 'Tidak ada catatan yang cocok. Coba ubah filter atau kata pencarian.' :
        'Belum ada catatan kehadiran proyek pada tanggal ini.';
    var wadah = el('hasilabsensipartner');
    wadah.innerHTML = tabel([['Karyawan'], ['Posisi'], ['Proyek'], ['Shift'], ['Waktu'], ['Kehadiran'], ['Bukti lokasi'], ['Verifikasi'], ['Aksi']], daftar.map(function (r, i) {
      return ['<span><b>' + aman(r.nama) + '</b><br><small>' + aman(r.opId) + '</small></span>', aman(r.posisi || 'Belum tercatat'), aman(r.proyek), aman(r.shift), aman(r.jam || '—'),
        aman(r.status === 'tercatat' ? 'Tercatat di laporan' : r.status === 'belum' ? 'Belum ada absen' : labelStatus(r.status)),
        '<span>' + buktiAbsensiPartnerHTML(r.lokasi) + '</span>',
        '<span>' + aman(LABEL_VERIFIKASI_ABSENSI_PARTNER[r.verifikasi]) +
          (r.diselesaikanInternal ? '<br><small>Ditangani internal</small>' : r.keputusan ? '<br><small>Keputusan absensi</small>' : '') + '</span>',
        r.dapatDitinjau ? '<button type="button" class="tombol tautan" aria-haspopup="dialog" data-verifikasi-absensi="' + i +
          '">Tinjau<span class="sembunyi"> absensi ' + aman(r.nama + ' · ' + r.proyek) + '</span></button>' : '—'];
    }), kosong);
    var tabelHasil = wadah.querySelector('table');
    if (tabelHasil) tabelHasil.classList.add('bisatumpuk');
    el('jumlahabsensipartner').textContent = angka(daftar.length) + ' catatan';
  }
  form.addEventListener('submit', function (e) { e.preventDefault(); tampil(); });
  form.addEventListener('change', tampil);
  cari.addEventListener('input', tampil);
  el('hasilabsensipartner').addEventListener('click', function (e) {
    var tombol = e.target.closest('[data-verifikasi-absensi]');
    if (tombol) bukaVerifikasiAbsensiPartner(daftar[Number(tombol.dataset.verifikasiAbsensi)], tanggalTampil, function () {
      tampil();
      pasangAtasPartner('absensi');
    });
  });
  tampil();
}

var sesi = wajibPartner();
if (sesi) {
  pasangAtasPartner('absensi');
  pasangAbsensiPartner(sesi);
}
