// Gaji saya (operator)
var sesi = wajibLogin('operator');
if (sesi) {
  if (cariOperator(sesi.id)) pasangAtasOperator('gaji');
  judulHalaman('Gaji saya');
  tampilGajiLalu();
  tampilEstimasiGaji();
}

function tampilEstimasiGaji() {
  var bulan = bulanDari(hariIni()), isi = el('isiestimasigaji');
  el('judulestimasigaji').textContent = 'Estimasi ' + namaBulan(bulan);
  el('statusestimasigaji').replaceChildren();
  isi.replaceChildren();
  try {
    var d = ambilData(), op = cariOperator(sesi.id);
    if (!op) throw new Error('Data operator tidak ditemukan. Hubungi Admin untuk memeriksa akun kamu.');
    var hasil = hitungGajiBulan(bulan, Object.assign({}, d, { operator: [op] })), r = hasil.rincian[0];
    el('statusestimasigaji').innerHTML = hasil.lengkap ? pill('berjalan') : pill('menunggu', 'Data belum lengkap');
    var baris = [
      ['Hari kerja biasa · ' + r.hariBiasa + ' hari', rupiah(r.upahPokok)],
      ['Lembur · ' + r[kolomHariLembur(r)] + ' hari', rupiah(r.lembur)],
      ['Potongan terlambat · ' + r.terlambat + ' kali', rupiah(-r.potongan)]
    ];
    if (hasil.kebijakan.sakitDibayar) baris.push(['Sakit dibayar · ' + r.sakitDibayar + ' hari', rupiah(r.upahSakit)]);
    baris.push(['Total sementara', rupiah(r.total)]);
    isi.innerHTML = tampilRincianTarifGaji(r, hasil.kebijakan) + '<dl class="rincianslip">' + baris.map(function (b) {
      return '<div><dt>' + aman(b[0]) + '</dt><dd>' + aman(b[1]) + '</dd></div>';
    }).join('') + '</dl><p class="petunjuk">Dihitung sampai <time datetime="' + aman(hasil.tanggalAcuan) + '">' +
      aman(tglLengkap(hasil.tanggalAcuan)) + '</time>. Angka dapat berubah mengikuti absensi dan kebijakan. Pekerjaan mendatang belum dihitung.</p>' +
      (!hasil.lengkap ? '<p class="pesanslip" role="status">Data jadwal atau absensi belum lengkap. Estimasi masih parsial; hubungi Admin untuk pemeriksaan.</p>' : '');
  } catch (err) {
    el('statusestimasigaji').innerHTML = pill('nonaktif', 'Belum tersedia');
    var pesan = document.createElement('p');
    pesan.className = 'pesanslip';
    pesan.setAttribute('role', 'status');
    pesan.textContent = err.message;
    isi.replaceChildren(pesan);
  }
}

function tampilGajiLalu() {
  var bulan = tambahBulan(bulanDari(hariIni()), -1), isi = el('isigajilalu');
  el('judulgajilalu').textContent = 'Slip ' + namaBulan(bulan);
  el('statusgajilalu').replaceChildren();
  isi.replaceChildren();
  try {
    var d = ambilData(), op = cariOperator(sesi.id), simpan = cariGaji(bulan), hasil, lengkap;
    if (!op) throw new Error('Data operator tidak ditemukan. Hubungi Admin untuk memeriksa akun kamu.');
    if (simpan) {
      hasil = simpan;
      lengkap = true;
    } else {
      // Pratinjau hanya menghitung operator yang masuk, tanpa mengubah daftar operator asli.
      hasil = hitungGajiBulan(bulan, Object.assign({}, d, { operator: [op] }));
      lengkap = hasil.lengkap;
      el('judulgajilalu').textContent = 'Perhitungan ' + namaBulan(bulan);
    }
    if (!Array.isArray(hasil.rincian)) throw new Error('Rincian slip belum lengkap. Hubungi Admin untuk memeriksa rekap gaji.');
    var punya = hasil.rincian.filter(function (r) { return r && r.opId === sesi.id; });
    if (!punya.length) throw new Error('Belum ada slip untuk akun kamu pada periode ini. Hubungi Admin untuk memeriksa rekap gaji.');
    var r = punya[0], k = hasil.kebijakan, status = simpan ? simpan.status : 'dihitung';
    var tahap = { dihitung: 0, diajukan: 1, disetujui: 2, dibayar: 3, ditolak: 0 };
    if (punya.length !== 1 || !Object.prototype.hasOwnProperty.call(tahap, status) || !k ||
        !['hariBiasa', kolomHariLembur(r), 'terlambat', 'tidakMasuk', 'sakitDibayar', 'upahPokok', 'lembur', 'upahSakit', 'potongan', 'total'].every(function (nama) {
          return Number.isSafeInteger(r[nama]) && r[nama] >= 0;
        }) || r.total !== r.upahPokok + r.lembur + r.upahSakit - r.potongan ||
        !Number.isSafeInteger(k.upahHarian) || k.upahHarian < 0 || !Number.isFinite(k.pengaliLembur) || k.pengaliLembur < 1 ||
        !Number.isFinite(k.potonganTelat) || k.potonganTelat < 0 || k.potonganTelat > 100 || typeof k.sakitDibayar !== 'boolean' ||
        (!k.sakitDibayar && (r.upahSakit !== 0 || r.sakitDibayar !== 0))) {
      throw new Error('Angka slip tidak valid. Hubungi Admin untuk memeriksa rekap gaji.');
    }
    el('statusgajilalu').innerHTML = lengkap ? pill(status) : pill('menunggu', 'Data belum lengkap');
    var pesan = simpan ? {
      dihitung: 'Rekap sudah dihitung, belum diajukan ke Manajemen.',
      diajukan: 'Sudah diajukan Admin. Menunggu persetujuan Manajemen.',
      disetujui: 'Sudah disetujui Manajemen. Menunggu pembayaran.',
      dibayar: 'Sudah dibayar.',
      ditolak: 'Dikembalikan oleh Manajemen. Catatan: ' + (simpan.catatan || 'Belum dicatat.')
    }[status] : lengkap ? 'Belum ada slip tersimpan. Ini perhitungan sementara dari absensi dan kebijakan saat ini, belum diajukan.' :
      'Data jadwal atau absensi belum lengkap. Angka masih parsial; hubungi Admin untuk pemeriksaan.';
    var waktuStatus = '';
    if (simpan) {
      [['diajukan', 'Diajukan'], ['diputus', status === 'ditolak' ? 'Dikembalikan' : 'Diputuskan'], ['dibayar', 'Dibayar']].forEach(function (item) {
        var nilai = simpan[item[0]], tanggal = new Date(nilai);
        if (typeof nilai === 'number' && nilai > 0 && Number.isFinite(tanggal.getTime())) {
          waktuStatus += '<p class="petunjuk">' + item[1] + ' <time datetime="' + tanggal.toISOString() + '">' + aman(waktu(nilai)) + '</time>.</p>';
        }
      });
    }
    var baris = [
      ['Hari kerja biasa · ' + r.hariBiasa + ' hari', rupiah(r.upahPokok)],
      ['Lembur · ' + r[kolomHariLembur(r)] + ' hari', rupiah(r.lembur)],
      ['Potongan terlambat · ' + r.terlambat + ' kali', rupiah(-r.potongan)]
    ];
    if (k.sakitDibayar) baris.push(['Sakit dibayar · ' + r.sakitDibayar + ' hari', rupiah(r.upahSakit)]);
    baris.push(['Tidak masuk · ' + r.tidakMasuk + ' hari', 'Tidak dibayar']);
    baris.push([simpan && status !== 'ditolak' ? 'Total' : 'Total sementara', rupiah(r.total)]);
    isi.classList.toggle('slipdibayar', status === 'dibayar');
    isi.innerHTML = (lengkap ? tracker(['Dihitung', 'Diajukan', 'Disetujui', 'Dibayar'], tahap[status]) : '') +
      '<p class="pesanslip">' + aman(pesan) + '</p>' + waktuStatus + tampilRincianTarifGaji(r, k) + '<dl class="rincianslip">' + baris.map(function (b) {
        return '<div><dt>' + aman(b[0]) + '</dt><dd>' + aman(b[1]) + '</dd></div>';
      }).join('') + '</dl><p class="petunjuk aturanslip">Tarif umum ' + aman(rupiah(k.upahHarian)) + ' · Lembur ×' +
      aman(String(k.pengaliLembur).replace('.', ',')) + ' · Potongan telat ' + aman(k.potonganTelat) + '% dari upah dasar.</p>';
  } catch (err) {
    el('statusgajilalu').innerHTML = pill('nonaktif', 'Belum tersedia');
    var pesanError = document.createElement('p');
    pesanError.className = 'pesanslip';
    pesanError.setAttribute('role', 'status');
    pesanError.textContent = err.message;
    isi.replaceChildren(pesanError);
  }
}
