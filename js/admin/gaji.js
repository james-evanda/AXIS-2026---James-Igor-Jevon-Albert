// Penggajian (admin)
var sesi = wajibLogin('admin');
var rekapGajiDitinjau = null;
var pratinjauRevisiGaji = null;
var pembayaranGajiDitinjau = null;
if (sesi) {
  pasangAtasKantor('admin', 'gaji');
  judulHalaman('Penggajian');
  el('bulangaji').value = bulanAwalGajiAdmin();
  ['gajibulanlalu', 'gajibulanini'].forEach(function (id, i) {
    el(id).addEventListener('click', function () {
      pratinjauRevisiGaji = null;
      el('bulangaji').value = tambahBulan(bulanDari(hariIni()), i === 0 ? -1 : 0);
      tampilGajiAdmin();
    });
  });
  el('bulangaji').addEventListener('change', function () { pratinjauRevisiGaji = null; tampilGajiAdmin(); });
  el('ajukangaji').addEventListener('click', konfirmasiAjukanGaji);
  el('bayargaji').addEventListener('click', konfirmasiBayarGaji);
  el('hitungulanggaji').addEventListener('click', function () {
    try { pratinjauRevisiGaji = siapkanRevisiGaji(el('bulangaji').value, sesi.id); }
    catch (err) { pratinjauRevisiGaji = null; kabari(err.message, 'gagal'); }
    tampilGajiAdmin();
  });
  el('batalrevisigaji').addEventListener('click', function () { pratinjauRevisiGaji = null; tampilGajiAdmin(); el('hitungulanggaji').focus(); });
  tampilGajiAdmin();
}

// Tautan antrian hanya memilih periode; peninjauan dan konfirmasi tetap di halaman ini.
function bulanAwalGajiAdmin() {
  var kini = bulanDari(hariIni()), bulan = new URLSearchParams(location.search).get('bulan');
  if (bulan && /^\d{4}-(0[1-9]|1[0-2])$/.test(bulan) && Number(bulan.slice(0, 4)) > 0 && bulan <= kini) return bulan;
  return tambahBulan(kini, -1);
}

function tampilGajiAdmin() {
  pembayaranGajiDitinjau = null;
  el('bayargaji').hidden = true;
  rekapGajiDitinjau = null;
  el('ajukangaji').hidden = true;
  el('ajukangaji').textContent = 'Ajukan ke Manajemen';
  el('hitungulanggaji').hidden = true;
  el('batalrevisigaji').hidden = true;
  el('riwayatrevisigaji').hidden = true;
  el('riwayatrevisigaji').replaceChildren();
  var bulan = el('bulangaji').value, kini = bulanDari(hariIni()), lalu = tambahBulan(kini, -1);
  el('bulangaji').max = kini;
  ['gajibulanlalu', 'gajibulanini'].forEach(function (id, i) {
    var periode = i === 0 ? lalu : kini, aktif = bulan === periode;
    el(id).textContent = namaBulan(periode) + (i === 1 ? ' (berjalan)' : '');
    el(id).setAttribute('aria-pressed', String(aktif));
    el(id).classList.toggle('aktif', aktif);
  });
  el('ringkasangaji').hidden = true;
  el('rincianoperatorgaji').replaceChildren();
  el('trackergaji').replaceChildren();
  el('keterangangaji').className = 'catatan kuning keterangangaji';
  el('keterangangaji').setAttribute('role', 'status');
  try {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(bulan) || bulan > kini) throw new Error('Pilih bulan yang valid, paling lambat bulan berjalan.');
    var d = ambilData(), tersimpan = cariGaji(bulan);
    if (pratinjauRevisiGaji && (!tersimpan || tersimpan.status !== 'ditolak' || pratinjauRevisiGaji.hasil.bulan !== bulan || pratinjauRevisiGaji.sebelumnya !== JSON.stringify(tersimpan))) pratinjauRevisiGaji = null;
    var revisi = pratinjauRevisiGaji, hasil = revisi ? revisi.hasil : tersimpan || hitungGajiBulan(bulan, d);
    var r = hasil.ringkasan, k = hasil.kebijakan, status = tersimpan && !revisi ? tersimpan.status : 'dihitung';
    var tahap = { dihitung: 0, diajukan: 1, disetujui: 2, dibayar: 3, ditolak: 0 };
    if (!Object.prototype.hasOwnProperty.call(tahap, status) || !r || !k || !Number.isSafeInteger(hasil.jumlahOperator) || hasil.jumlahOperator < 0 ||
        !['upahPokok', 'lembur', 'potongan', 'upahSakit', 'tidakMasuk', 'total'].every(function (nama) { return Number.isSafeInteger(r[nama]) && r[nama] >= 0; }) ||
        hasil.total !== r.total || r.total !== r.upahPokok + r.lembur + r.upahSakit - r.potongan ||
        !Number.isSafeInteger(k.upahHarian) || k.upahHarian < 0 || !Number.isFinite(k.pengaliLembur) || k.pengaliLembur < 1 ||
        !Number.isFinite(k.potonganTelat) || k.potonganTelat < 0 || k.potonganTelat > 100 || typeof k.sakitDibayar !== 'boolean') {
      throw new Error('Rekap gaji tidak lengkap atau tidak valid. Periksa data sebelum melanjutkan.');
    }
    var lengkap = tersimpan && !revisi ? true : hasil.lengkap;
    tampilTabelGaji(hasil, el('rincianoperatorgaji'));
    el('trackergaji').innerHTML = lengkap ? tracker(['Dihitung', 'Diajukan Admin', 'Disetujui Manajemen', 'Dibayar'], tahap[status]) : '';
    el('trackergaji').classList.toggle('gajidibayar', status === 'dibayar');
    el('judulringkasangaji').textContent = (revisi ? 'Pratinjau revisi ' + (tersimpan.revisi + 1) + ' · ' : bulan === kini && !tersimpan ? 'Estimasi ' : 'Rekap ') + namaBulan(bulan);
    el('totalgaji').textContent = rupiah(hasil.total);
    el('jumlahoperatorgaji').textContent = 'untuk ' + hasil.jumlahOperator + ' operator' + (!lengkap ? ' · data belum lengkap' : '');
    el('statusgaji').innerHTML = !lengkap ? pill('menunggu', 'Data belum lengkap') : revisi ? pill('dihitung', 'Pratinjau, belum disimpan') : bulan === kini && !tersimpan ? pill('berjalan', 'Estimasi berjalan') : pill(status);
    el('upahpokokgaji').textContent = rupiah(r.upahPokok);
    el('lemburgaji').textContent = rupiah(r.lembur);
    el('potongangaji').textContent = rupiah(-r.potongan);
    el('tidakmasukgaji').textContent = r.tidakMasuk + ' hari';
    el('labellemburgaji').textContent = 'Lembur Sabtu–Minggu (×' + String(k.pengaliLembur).replace('.', ',') + ')';
    el('labelpotongangaji').textContent = 'Potongan terlambat (' + k.potonganTelat + '%)';
    el('ringkasansakitgaji').hidden = !k.sakitDibayar;
    el('upahsakitgaji').textContent = rupiah(r.upahSakit);
    el('kebijakangaji').textContent = 'Upah harian ' + rupiah(k.upahHarian) + ' · Sakit ' + (k.sakitDibayar ? 'dibayar sesuai upah dasar' : 'tidak dibayar') + '.';
    var judul, pesan;
    if (revisi) {
      judul = lengkap ? 'Pratinjau revisi siap ditinjau' : 'Pratinjau revisi belum lengkap';
      pesan = 'Catatan Manajemen: ' + (tersimpan.catatan || 'Belum dicatat.') + '\nRekap ditolak tetap tersimpan. Periksa seluruh rincian baru sebelum mengajukan ulang.' + (!lengkap ? '\nData jadwal atau absensi masih bermasalah; pengajuan ulang belum tersedia.' : '');
    } else if (tersimpan) {
      judul = 'Rekap ' + namaBulan(bulan) + ' · ' + labelStatus(status);
      pesan = status === 'ditolak' ? 'Catatan Manajemen: ' + (hasil.catatan || 'Belum dicatat.') + '\nAngka yang ditinjau tetap disimpan. Periksa catatan sebelum perbaikan.' : 'Menampilkan angka dan kebijakan dari rekap tersimpan.';
      if (status === 'disetujui') pesan = 'Sudah disetujui Manajemen. Tandai dibayar setelah pembayaran selesai; angka yang disetujui tetap terkunci.';
      if (status === 'dibayar') {
        pesan = 'Sudah dibayar' + (Number.isFinite(hasil.dibayar) && Number.isFinite(new Date(hasil.dibayar).getTime()) ? ' ' + waktu(hasil.dibayar) : '') +
          (hasil.dibayarOleh ? ' · Dicatat oleh ' + hasil.dibayarOleh.nama : '') + '. Angka dan riwayat revisi tetap tersimpan.';
        el('keterangangaji').className = 'catatan hijau keterangangaji';
      }
    } else if (!hasil.jumlahOperator) {
      judul = 'Belum ada operator'; pesan = 'Belum ada operator untuk dihitung pada periode ini.';
    } else if (!lengkap) {
      judul = 'Rekap belum lengkap'; pesan = hasil.masalah.length + ' catatan jadwal atau absensi perlu diperiksa. Angka di bawah masih parsial dan belum dapat diajukan.';
    } else if (bulan === kini) {
      judul = 'Estimasi ' + namaBulan(bulan) + ' masih berjalan'; pesan = 'Dihitung sampai ' + tglLengkap(hasil.tanggalAcuan) + '. Pekerjaan mendatang belum dihitung. Pengajuan hanya tersedia setelah bulan berakhir.';
    } else {
      judul = 'Rekap ' + namaBulan(bulan) + ' lengkap, belum diajukan'; pesan = 'Periksa rincian di bawah. Setelah diajukan, angka dan kebijakan dikunci untuk ditinjau Manajemen.';
    }
    el('judulpesangaji').textContent = judul;
    el('pesangaji').textContent = pesan;
    if (tersimpan) tampilRiwayatRevisiGaji(tersimpan);
    el('ringkasangaji').hidden = false;
    el('hitungulanggaji').hidden = !tersimpan || tersimpan.status !== 'ditolak';
    el('batalrevisigaji').hidden = !revisi;
    if (tersimpan && !revisi && status === 'disetujui') {
      pembayaranGajiDitinjau = tersimpan;
      el('bayargaji').hidden = false;
    }
    if ((!tersimpan || revisi) && hasil.dapatDiajukan) {
      rekapGajiDitinjau = hasil;
      el('ajukangaji').hidden = false;
      if (revisi) el('ajukangaji').textContent = 'Ajukan ulang ke Manajemen';
    }
  } catch (err) {
    el('judulpesangaji').textContent = 'Rekap belum dapat ditampilkan';
    el('pesangaji').textContent = err.message;
    el('keterangangaji').className = 'catatan merah keterangangaji';
    el('keterangangaji').setAttribute('role', 'alert');
  }
}

function konfirmasiBayarGaji() {
  if (!pembayaranGajiDitinjau) return;
  var g = pembayaranGajiDitinjau, ditinjau = JSON.stringify(g), bulan = g.bulan;
  konfirmasi('Tandai gaji sudah dibayar?', 'Gaji ' + aman(namaBulan(bulan)) + ': ' + aman(rupiah(g.total)) + ' untuk ' + aman(g.jumlahOperator) +
    ' operator. Pastikan pembayaran telah selesai. Tindakan ini mencatat status pembayaran dan tidak mengubah angka yang disetujui.', 'Tandai dibayar', function () {
    var pesan, gagal = false;
    try { tandaiGajiDibayar(bulan, sesi.id, ditinjau); pesan = 'Gaji ' + namaBulan(bulan) + ' ditandai sudah dibayar.'; }
    catch (err) { pesan = err.message; gagal = true; }
    tampilGajiAdmin();
    pasangAtasKantor('admin', 'gaji');
    (el('bayargaji').hidden ? el('bulangaji') : el('bayargaji')).focus();
    kabari(pesan, gagal ? 'gagal' : 'sukses');
  });
}

function konfirmasiAjukanGaji() {
  if (!rekapGajiDitinjau) return;
  var bulan = rekapGajiDitinjau.bulan, ditinjau = JSON.stringify(rekapGajiDitinjau), revisi = pratinjauRevisiGaji;
  var lama = revisi ? JSON.parse(revisi.sebelumnya) : null;
  konfirmasi(revisi ? 'Ajukan ulang gaji ke Manajemen?' : 'Ajukan gaji ke Manajemen?', 'Gaji ' + aman(namaBulan(bulan)) + ': ' + aman(rupiah(rekapGajiDitinjau.total)) +
    (lama ? ' (sebelumnya ' + aman(rupiah(lama.total)) + ', revisi ' + aman(lama.revisi) + ' → ' + aman(lama.revisi + 1) + ')' : '') +
    ' untuk ' + aman(rekapGajiDitinjau.jumlahOperator) + ' operator. Angka, rincian absensi, identitas operator, dan kebijakan akan dikunci. Pengajuan ini belum menandai gaji disetujui atau dibayar.', 'Ajukan', function () {
    var pesan, gagal = false;
    try {
      if (revisi) ajukanUlangGajiBulan(bulan, sesi.id, ditinjau, revisi.sebelumnya);
      else ajukanGajiBulan(bulan, sesi.id, ditinjau);
      pratinjauRevisiGaji = null;
      pesan = 'Gaji ' + namaBulan(bulan) + ' diajukan ke Manajemen.';
    } catch (err) { pesan = err.message; gagal = true; }
    tampilGajiAdmin();
    pasangAtasKantor('admin', 'gaji');
    (el('ajukangaji').hidden ? el('bulangaji') : el('ajukangaji')).focus();
    kabari(pesan, gagal ? 'gagal' : 'sukses');
  });
}

function tampilRiwayatRevisiGaji(g) {
  var wadah = el('riwayatrevisigaji'), arsip = g.arsipRevisi || [];
  if (!Array.isArray(arsip)) throw new Error('Riwayat revisi gaji tidak valid.');
  if (!arsip.length) return;
  arsip.forEach(function (lama, i) {
    periksaRekapGaji(lama);
    var detail = document.createElement('details'), petunjuk = 'petunjukarsipgaji' + i;
    var tanggal = '';
    [['diajukan', 'Diajukan'], ['diputus', 'Ditolak']].forEach(function (item) {
      var nilai = lama[item[0]];
      if (typeof nilai === 'number' && nilai > 0 && Number.isFinite(new Date(nilai).getTime())) tanggal += '\n' + item[1] + ' ' + waktu(nilai) + '.';
    });
    detail.innerHTML = '<summary>Revisi ' + aman(lama.revisi) + ' · ' + aman(labelStatus(lama.status)) + ' · ' + aman(rupiah(lama.total)) + '</summary>' +
      '<p class="petunjuk catatanarsipgaji" id="' + petunjuk + '">Catatan Manajemen: ' + aman(lama.catatan || 'Belum dicatat.') +
      aman(tanggal) + '\nUpah harian ' + aman(rupiah(lama.kebijakan.upahHarian)) + ' · Lembur ×' + aman(lama.kebijakan.pengaliLembur) + ' · Potongan telat ' + aman(lama.kebijakan.potonganTelat) + '%.</p><div></div>';
    tampilTabelGaji(lama, detail.querySelector('div'), { petunjuk: petunjuk });
    wadah.appendChild(detail);
  });
  wadah.hidden = false;
}
