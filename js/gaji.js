// Kalkulator murni: data diberikan pemanggil, tidak menulis localStorage atau mengubah cache.
// Nominal dibulatkan ke rupiah terdekat per komponen harian, lalu dijumlahkan.
function hitungGajiBulan(bulan, data, tanggalAcuan) {
  tanggalAcuan = tanggalAcuan || hariIni();
  function tanggalValid(tanggal) {
    return typeof tanggal === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(tanggal) && keISO(dariISO(tanggal)) === tanggal;
  }
  if (typeof bulan !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(bulan) || !tanggalValid(bulan + '-01') || !tanggalValid(tanggalAcuan)) {
    throw new Error('Bulan atau tanggal acuan penggajian tidak valid.');
  }
  if (bulan > bulanDari(tanggalAcuan)) throw new Error('Bulan penggajian belum dimulai.');
  if (!data || !Array.isArray(data.operator) || !Array.isArray(data.absen) || !Array.isArray(data.izin) || !data.jadwal || !data.kebijakan) {
    throw new Error('Data penggajian tidak lengkap.');
  }
  var k = data.kebijakan;
  if (!Number.isSafeInteger(k.upahHarian) || k.upahHarian < 0 || !Number.isFinite(k.pengaliLembur) || k.pengaliLembur < 1 ||
      !Number.isFinite(k.potonganTelat) || k.potonganTelat < 0 || k.potonganTelat > 100 || typeof k.sakitDibayar !== 'boolean') {
    throw new Error('Kebijakan penggajian tidak valid.');
  }
  function nominal(nilai) {
    var hasil = Math.round(nilai);
    if (!Number.isSafeInteger(hasil) || hasil < 0) throw new Error('Nominal penggajian melampaui batas rupiah yang aman.');
    return hasil;
  }
  var upahAkhirPekan = nominal(k.upahHarian * k.pengaliLembur);
  var potonganHarian = nominal(k.upahHarian * k.potonganTelat / 100);
  var kebijakan = { upahHarian: k.upahHarian, pengaliLembur: k.pengaliLembur, potonganTelat: k.potonganTelat, sakitDibayar: k.sakitDibayar };
  var daftarId = new Set();
  data.operator.forEach(function (op) {
    if (!op || typeof op.id !== 'string' || !op.id || daftarId.has(op.id)) throw new Error('ID operator penggajian kosong atau duplikat.');
    daftarId.add(op.id);
  });
  var absen = new Map();
  data.absen.forEach(function (a) {
    if (!a || !daftarId.has(a.opId) || typeof a.tanggal !== 'string' || bulanDari(a.tanggal) !== bulan) return;
    if (!tanggalValid(a.tanggal) || (a.status !== 'hadir' && a.status !== 'terlambat')) throw new Error('Catatan absen penggajian tidak valid.');
    var kunci = a.opId + ':' + a.tanggal;
    if (absen.has(kunci)) throw new Error('Catatan absen penggajian duplikat: ' + a.opId + ', ' + a.tanggal + '.');
    absen.set(kunci, a);
  });
  var izin = data.izin.filter(function (i) { return i && daftarId.has(i.opId) && i.status === 'disetujui'; });
  izin.forEach(function (i) {
    if (!tanggalValid(i.mulai) || !tanggalValid(i.sampai) || i.sampai < i.mulai || (i.jenis !== 'pribadi' && i.jenis !== 'sakit')) {
      throw new Error('Catatan izin disetujui tidak valid.');
    }
  });
  var tanggal = semuaTanggal(bulan).filter(function (tgl) { return tgl <= tanggalAcuan; });
  var masalah = [], jadwal = data.jadwal[bulan] || {};
  var kolomJumlah = ['hariBiasa', 'hariAkhirPekan', 'terlambat', 'izin', 'sakit', 'alpa', 'sakitDibayar', 'tidakMasuk', 'libur', 'nonaktif', 'belum', 'upahPokok', 'lembur', 'upahSakit', 'potongan', 'total'];
  function ringkasanKosong() {
    var hasil = {};
    kolomJumlah.forEach(function (nama) { hasil[nama] = 0; });
    return hasil;
  }
  var rincian = data.operator.map(function (op) {
    var baris = Object.assign({ opId: op.id, nama: op.nama || op.id, jenis: op.jenis || '', rincian: [] }, ringkasanKosong());
    tanggal.forEach(function (tgl) {
      var sel = jadwal[op.id] && jadwal[op.id][tgl];
      if (typeof sel !== 'string' || !/^(C|L|X|[A-Z]{2,4}-\d{2,})$/.test(sel)) {
        masalah.push({ opId: op.id, tanggal: tgl, pesan: 'Jadwal tidak tersedia atau tidak valid.' });
        return;
      }
      var catatan = absen.get(op.id + ':' + tgl), status, penghasilan = 0, potongan = 0;
      if (!apakahKerja(sel)) status = sel === 'X' ? 'nonaktif' : 'libur';
      else {
        var cuti = izin.filter(function (i) { return i.opId === op.id && i.mulai <= tgl && i.sampai >= tgl; });
        if (cuti.length > 1 || (cuti.length && catatan)) {
          masalah.push({ opId: op.id, tanggal: tgl, pesan: 'Catatan izin dan absensi bertentangan.' });
          return;
        }
        status = cuti.length ? (cuti[0].jenis === 'sakit' ? 'sakit' : 'izin') : catatan ? catatan.status : tgl < tanggalAcuan ? 'alpa' : 'belum';
      }
      if (status === 'hadir' || status === 'terlambat') {
        if (akhirPekan(tgl)) { baris.hariAkhirPekan++; penghasilan = upahAkhirPekan; baris.lembur = nominal(baris.lembur + penghasilan); }
        else { baris.hariBiasa++; penghasilan = k.upahHarian; baris.upahPokok = nominal(baris.upahPokok + penghasilan); }
        if (status === 'terlambat') { baris.terlambat++; potongan = potonganHarian; baris.potongan = nominal(baris.potongan + potongan); }
      } else {
        baris[status]++;
        if (status === 'sakit' && k.sakitDibayar) {
          baris.sakitDibayar++;
          penghasilan = k.upahHarian;
          baris.upahSakit = nominal(baris.upahSakit + penghasilan);
        } else if (status === 'izin' || status === 'alpa' || status === 'sakit') baris.tidakMasuk++;
      }
      baris.total = nominal(baris.total + penghasilan - potongan);
      baris.rincian.push({ tanggal: tgl, status: status, penghasilan: penghasilan, potongan: potongan, total: penghasilan - potongan });
    });
    return baris;
  });
  var ringkasan = ringkasanKosong();
  rincian.forEach(function (baris) {
    kolomJumlah.forEach(function (nama) { ringkasan[nama] = nominal(ringkasan[nama] + baris[nama]); });
  });
  var selesai = bulan < bulanDari(tanggalAcuan), lengkap = masalah.length === 0 && rincian.length > 0;
  return {
    bulan: bulan, tanggalAcuan: tanggalAcuan, selesai: selesai, lengkap: lengkap, dapatDiajukan: selesai && lengkap,
    kebijakan: kebijakan, jumlahOperator: rincian.length, rincian: rincian, ringkasan: ringkasan, total: ringkasan.total, masalah: masalah
  };
}

// Tampilan bersama menggunakan angka dari hasil/snapshot, bukan menghitung ulang sumbernya.
function tampilTabelGaji(hasil, wadah) {
  var bidang = ['hariBiasa', 'hariAkhirPekan', 'terlambat', 'tidakMasuk', 'upahPokok', 'lembur', 'upahSakit', 'potongan', 'total'];
  var jumlah = {}, id = new Set();
  bidang.forEach(function (nama) { jumlah[nama] = 0; });
  if (!Array.isArray(hasil.rincian) || hasil.rincian.length !== hasil.jumlahOperator) throw new Error('Rincian operator gaji tidak lengkap.');
  hasil.rincian.forEach(function (r) {
    if (!r || typeof r.opId !== 'string' || !r.opId || id.has(r.opId) ||
        !bidang.every(function (nama) { return Number.isSafeInteger(r[nama]) && r[nama] >= 0; }) ||
        r.total !== r.upahPokok + r.lembur + r.upahSakit - r.potongan || (!hasil.kebijakan.sakitDibayar && r.upahSakit !== 0)) throw new Error('Rincian operator gaji tidak valid.');
    id.add(r.opId);
    bidang.forEach(function (nama) {
      jumlah[nama] += r[nama];
      if (!Number.isSafeInteger(jumlah[nama])) throw new Error('Jumlah rincian gaji melampaui batas angka yang aman.');
    });
  });
  if (!bidang.every(function (nama) { return jumlah[nama] === hasil.ringkasan[nama]; })) {
    throw new Error('Jumlah rincian operator tidak sesuai ringkasan gaji.');
  }
  var kolom = [['Operator'], ['Hari biasa', 'angka'], ['Sab/Min', 'angka'], ['Terlambat', 'angka'], ['Tidak masuk', 'angka'], ['Upah pokok', 'angka'], ['Lembur', 'angka']];
  if (hasil.kebijakan.sakitDibayar) kolom.push(['Upah sakit', 'angka']);
  kolom.push(['Potongan', 'angka potongantabelgaji'], ['Total', 'angka totaltabelgaji']);
  function sel(r, pertama) {
    var isi = [pertama, String(r.hariBiasa), String(r.hariAkhirPekan), String(r.terlambat), String(r.tidakMasuk), rupiah(r.upahPokok), rupiah(r.lembur)];
    if (hasil.kebijakan.sakitDibayar) isi.push(rupiah(r.upahSakit));
    isi.push(rupiah(-r.potongan), rupiah(r.total));
    return isi;
  }
  var baris = hasil.rincian.slice().sort(function (a, b) { return b.total - a.total || a.opId.localeCompare(b.opId); }).map(function (r) {
    var isi = sel(r, '<span class="orang"><b>' + aman(r.nama || r.opId) + '</b><small>' + aman(r.opId) + ' · ' + aman(namaJenis(r.jenis)) + '</small></span>');
    return isi.map(function (teks, i) { return i ? '<span>' + aman(teks) + '</span>' : teks; });
  });
  wadah.innerHTML = tabel(kolom, baris, 'Belum ada operator untuk periode ini.');
  var hasilTabel = wadah.querySelector('table');
  if (!hasilTabel) return;
  hasilTabel.classList.add('bisatumpuk');
  hasilTabel.setAttribute('aria-describedby', 'kebijakangaji');
  var caption = hasilTabel.createCaption();
  caption.className = 'sembunyi';
  caption.textContent = 'Rincian gaji ' + namaBulan(hasil.bulan) + '. Hari biasa dan Sab/Min dihitung terpisah. Tidak masuk adalah hari yang tidak dibayar.';
  var total = sel(hasil.ringkasan, 'Total ' + hasil.jumlahOperator + ' operator');
  var footer = hasilTabel.createTFoot().insertRow();
  total.forEach(function (teks, i) {
    var cell = document.createElement(i ? 'td' : 'th');
    if (!i) cell.setAttribute('scope', 'row');
    cell.setAttribute('data-label', kolom[i][0]);
    cell.className = kolom[i][1] || '';
    var isi = document.createElement('span');
    isi.textContent = teks;
    cell.appendChild(isi);
    footer.appendChild(cell);
  });
}
