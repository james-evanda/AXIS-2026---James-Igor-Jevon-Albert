// Penggajian (admin)
var sesi = wajibLogin('admin');
var rekapGajiDitinjau = null;
if (sesi) {
  pasangAtasKantor('admin', 'gaji');
  judulHalaman('Penggajian');
  el('bulangaji').value = tambahBulan(bulanDari(hariIni()), -1);
  ['gajibulanlalu', 'gajibulanini'].forEach(function (id, i) {
    el(id).addEventListener('click', function () {
      el('bulangaji').value = tambahBulan(bulanDari(hariIni()), i === 0 ? -1 : 0);
      tampilGajiAdmin();
    });
  });
  el('bulangaji').addEventListener('change', tampilGajiAdmin);
  el('ajukangaji').addEventListener('click', konfirmasiAjukanGaji);
  tampilGajiAdmin();
}

function tampilGajiAdmin() {
  rekapGajiDitinjau = null;
  el('ajukangaji').hidden = true;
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
    var d = ambilData(), tersimpan = cariGaji(bulan), hasil = tersimpan || hitungGajiBulan(bulan, d);
    var r = hasil.ringkasan, k = hasil.kebijakan, status = tersimpan ? tersimpan.status : 'dihitung';
    var tahap = { dihitung: 0, diajukan: 1, disetujui: 2, dibayar: 3, ditolak: 0 };
    if (!Object.prototype.hasOwnProperty.call(tahap, status) || !r || !k || !Number.isSafeInteger(hasil.jumlahOperator) || hasil.jumlahOperator < 0 ||
        !['upahPokok', 'lembur', 'potongan', 'upahSakit', 'tidakMasuk', 'total'].every(function (nama) { return Number.isSafeInteger(r[nama]) && r[nama] >= 0; }) ||
        hasil.total !== r.total || r.total !== r.upahPokok + r.lembur + r.upahSakit - r.potongan ||
        !Number.isSafeInteger(k.upahHarian) || k.upahHarian < 0 || !Number.isFinite(k.pengaliLembur) || k.pengaliLembur < 1 ||
        !Number.isFinite(k.potonganTelat) || k.potonganTelat < 0 || k.potonganTelat > 100 || typeof k.sakitDibayar !== 'boolean') {
      throw new Error('Rekap gaji tidak lengkap atau tidak valid. Periksa data sebelum melanjutkan.');
    }
    var lengkap = tersimpan ? true : hasil.lengkap;
    tampilTabelGaji(hasil, el('rincianoperatorgaji'));
    el('trackergaji').innerHTML = lengkap ? tracker(['Dihitung', 'Diajukan Admin', 'Disetujui Manajemen', 'Dibayar'], tahap[status]) : '';
    el('trackergaji').classList.toggle('gajidibayar', status === 'dibayar');
    el('judulringkasangaji').textContent = (bulan === kini && !tersimpan ? 'Estimasi ' : 'Rekap ') + namaBulan(bulan);
    el('totalgaji').textContent = rupiah(hasil.total);
    el('jumlahoperatorgaji').textContent = 'untuk ' + hasil.jumlahOperator + ' operator' + (!lengkap ? ' · data belum lengkap' : '');
    el('statusgaji').innerHTML = !lengkap ? pill('menunggu', 'Data belum lengkap') : bulan === kini && !tersimpan ? pill('berjalan', 'Estimasi berjalan') : pill(status);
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
    if (tersimpan) {
      judul = 'Rekap ' + namaBulan(bulan) + ' · ' + labelStatus(status);
      pesan = status === 'ditolak' ? 'Catatan Manajemen: ' + (hasil.catatan || 'Belum dicatat.') + '\nAngka yang ditinjau tetap disimpan. Periksa catatan sebelum perbaikan.' : 'Menampilkan angka dan kebijakan dari rekap tersimpan.';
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
    el('ringkasangaji').hidden = false;
    if (!tersimpan && hasil.dapatDiajukan) {
      rekapGajiDitinjau = hasil;
      el('ajukangaji').hidden = false;
    }
  } catch (err) {
    el('judulpesangaji').textContent = 'Rekap belum dapat ditampilkan';
    el('pesangaji').textContent = err.message;
    el('keterangangaji').className = 'catatan merah keterangangaji';
    el('keterangangaji').setAttribute('role', 'alert');
  }
}

function konfirmasiAjukanGaji() {
  if (!rekapGajiDitinjau) return;
  var bulan = rekapGajiDitinjau.bulan, ditinjau = JSON.stringify(rekapGajiDitinjau);
  konfirmasi('Ajukan gaji ke Manajemen?', 'Gaji ' + aman(namaBulan(bulan)) + ': ' + aman(rupiah(rekapGajiDitinjau.total)) +
    ' untuk ' + aman(rekapGajiDitinjau.jumlahOperator) + ' operator. Angka, rincian absensi, identitas operator, dan kebijakan akan dikunci. Pengajuan ini belum menandai gaji disetujui atau dibayar.', 'Ajukan', function () {
    var pesan, gagal = false;
    try { ajukanGajiBulan(bulan, sesi.id, ditinjau); pesan = 'Gaji ' + namaBulan(bulan) + ' diajukan ke Manajemen.'; }
    catch (err) { pesan = err.message; gagal = true; }
    tampilGajiAdmin();
    pasangAtasKantor('admin', 'gaji');
    (el('ajukangaji').hidden ? el('bulangaji') : el('ajukangaji')).focus();
    kabari(pesan, gagal ? 'gagal' : 'sukses');
  });
}
