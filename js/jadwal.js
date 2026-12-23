// jadwal kerja: bulan yang bisa dilihat, isi sel, ubah sel, buat rotasi
// rotasinya sendiri ada di data.js (buatJadwal + liburRotasi)

// bulan yang ditampilkan: bulan ini dan bulan depan
function daftarBulanJadwal() {
  var ini = bulanDari(hariIni());
  return [ini, tambahBulan(ini, 1)];
}

// ambil ?bulan=2026-12 dari url, kalau ga valid pakai bulan ini
function bulanDariUrl() {
  var b = new URLSearchParams(location.search).get('bulan');
  return daftarBulanJadwal().indexOf(b) >= 0 ? b : bulanDari(hariIni());
}

function adaJadwal(bulan) { return !!ambilData().jadwal[bulan]; }

// tampilan satu sel jadwal: kelas warna, teks pendek, label buat screen reader
function isiSel(opId, tgl) {
  var sel = selJadwal(opId, tgl), status = statusHari(opId, tgl);
  var kodeUnit = function () { return sel === 'C' ? 'CAD' : sel.replace('-', '\n'); };
  if (!sel) return { kelas: 'kosong', teks: '', label: 'belum ada jadwal' };
  if (status === 'izin') return { kelas: 'izin', teks: 'I', label: 'izin' };
  if (status === 'sakit') return { kelas: 'izin', teks: 'S', label: 'sakit' };
  var kendala = alasanSertifikasiJadwal(opId, tgl);
  if (sel === 'X') return { kelas: 'sio', teks: '–', label: kendala || 'SIO habis, tidak bisa dijadwalkan' };
  if (sel === 'L') return { kelas: 'libur', teks: 'L', label: 'libur' };
  if (status === 'alpa') return { kelas: 'alpa', teks: 'A', label: 'alpa' };
  var lembur = jadwalLembur(ambilData(), opId, tgl);
  var label = sel === 'C' ? 'cadangan' : 'kerja dengan ' + sel;
  var d = ambilData();
  var tugas = penugasanKontrakPada(d, tgl).find(function (p) { return p.opId === opId; });
  var kontrak = tugas && d.kontrak.find(function (k) { return k.id === tugas.kontrakId; });
  if (kontrak) label += ' · ' + kontrak.proyek + ' (' + kontrak.id + ')';
  if (lembur) label += ', shift lembur';
  if (status === 'hadir' || status === 'terlambat') return { kelas: lembur ? 'lembur' : 'hadir', teks: kodeUnit(), label: label + ', ' + labelStatus(status).toLowerCase() };
  if (sel === 'C') return { kelas: lembur ? 'lembur' : 'cadangan', teks: 'CAD', label: label + (kendala ? ' · ' + kendala : '') };
  return { kelas: lembur ? 'lembur' : 'kerja', teks: kodeUnit(), label: label };
}

// sel yang boleh diubah admin: hari ini ke depan, bukan SIO habis, bukan yang sudah izin/sakit
function bisaDiubah(opId, tgl) {
  if (tgl < hariIni()) return false;
  var sel = selJadwal(opId, tgl), status = statusHari(opId, tgl);
  if (!sel || (sel === 'X' && !alasanSertifikasiJadwal(opId, tgl)) || status === 'izin' || status === 'sakit') return false;
  if (tgl === hariIni() && absenPada(opId, tgl)) return false;
  return true;
}

// unit jenis yang sama, siap pakai, dan belum dipegang orang lain di tanggal itu
function kandidatUnitJadwal(opId, tgl) {
  var d = ambilData(), op = cariOperator(opId), jadwal = d.jadwal[bulanDari(tgl)];
  var dipakai = {};
  d.operator.forEach(function (o) { if (o.id !== opId && jadwal[o.id]) dipakai[jadwal[o.id][tgl]] = o; });
  return d.unit.filter(function (u) { return u.jenis === op.jenis && u.status === 'siap' && !dipakai[u.id]; });
}

// nilai: kode unit, 'C' (cadangan), atau 'L' (libur)
function ubahSelJadwal(opId, tgl, nilai, oleh, lembur) {
  try {
    return simpanAtomik(function () {
      if (!bisaDiubah(opId, tgl)) return { ok: false, pesan: 'Jadwal di tanggal ini tidak bisa diubah.' };
      var op = cariOperator(opId), d = ambilData(), lama = d.jadwal[bulanDari(tgl)][opId][tgl];
      var kendala = nilai !== 'L' && kendalaSertifikasiJadwal(d, op, tgl);
      if (kendala) return { ok: false, pesan: kendala };
      if (nilai !== 'C' && nilai !== 'L') {
        var unit = kandidatUnitJadwal(opId, tgl).find(function (u) { return u.id === nilai; });
        if (!unit) return { ok: false, pesan: nilai + ' sudah dipakai operator lain atau sedang tidak siap.' };
        kendala = kendalaSertifikasiJadwal(d, op, tgl, unit);
        if (kendala) return { ok: false, pesan: kendala };
      }
      var lemburLama = jadwalLembur(d, opId, tgl);
      var lemburBaru = apakahKerja(nilai) && (lembur === undefined ? lemburLama : lembur === true);
      if (lemburLama !== lemburBaru) {
        var sesi = ambilSesi(), admin = d.akun.admin;
        if (!sesi || sesi.peran !== 'admin' || sesi.id !== admin.id) {
          return { ok: false, pesan: 'Sesi Admin diperlukan untuk mengubah shift lembur.' };
        }
        oleh = admin.nama;
      }
      if (lemburBaru) {
        var semua = d.lemburJadwal || (d.lemburJadwal = {});
        (semua[opId] || (semua[opId] = {}))[tgl] = true;
      } else if (d.lemburJadwal && d.lemburJadwal[opId]) delete d.lemburJadwal[opId][tgl];
      d.jadwal[bulanDari(tgl)][opId][tgl] = nilai;
      catatAlasanSertifikasiJadwal(d, opId, tgl, '');
      var teks = function (v) { return v === 'L' ? 'libur' : v === 'C' ? 'cadangan' : v; };
      catat(oleh, 'admin', 'Mengubah jadwal ' + op.nama + ' ' + tglLengkap(tgl) + ': ' +
        teks(lama) + (lemburLama ? ' (lembur)' : '') + ' jadi ' + teks(nilai) + (lemburBaru ? ' (lembur)' : ''));
      return { ok: true };
    });
  } catch (err) { return { ok: false, pesan: err.message }; }
}

// buat (atau buat ulang) rotasi satu bulan. hari yang sudah lewat tidak diubah
function buatRotasiBulan(bulan, oleh) {
  try {
    return simpanAtomik(function () {
      var ulang = adaJadwal(bulan);
      buatJadwal(bulan, true);
      catat(oleh, 'admin', (ulang ? 'Membuat ulang' : 'Membuat') + ' jadwal ' + namaBulan(bulan));
      return { ok: true };
    });
  } catch (err) { return { ok: false, pesan: err.message }; }
}

// Aksi antrian hanya membuat bulan depan yang belum ada, tanpa menimpa jadwal.
function buatJadwalBulanBerikut(bulan, idAdmin) {
  var aktif = ambilSesi();
  if (!aktif || aktif.peran !== 'admin' || aktif.id !== idAdmin) {
    return { ok: false, pesan: 'Sesi Admin telah berubah. Masuk kembali sebelum membuat jadwal.' };
  }
  if (bulan !== tambahBulan(bulanDari(hariIni()), 1)) {
    return { ok: false, pesan: 'Antrian ini hanya dapat membuat jadwal bulan depan. Periksa periode terbaru.' };
  }
  var terbaru;
  try { terbaru = JSON.parse(localStorage.getItem(KUNCI_DATA)); }
  catch (err) { return { ok: false, pesan: 'Data jadwal tidak dapat dibaca. Muat ulang halaman sebelum mencoba lagi.' }; }
  if (!terbaru || !terbaru.jadwal || typeof terbaru.jadwal !== 'object' || Array.isArray(terbaru.jadwal) ||
      !Array.isArray(terbaru.operator) || !Array.isArray(terbaru.unit) || !Array.isArray(terbaru.audit) || !terbaru.akun || !terbaru.akun.admin) {
    return { ok: false, pesan: 'Data jadwal tidak tersedia atau tidak lengkap. Muat ulang halaman sebelum mencoba lagi.' };
  }
  if (terbaru.akun.admin.id !== idAdmin) return { ok: false, pesan: 'Akun tidak berwenang membuat jadwal.' };
  if (Object.prototype.hasOwnProperty.call(terbaru.jadwal, bulan)) {
    dataSekarang = terbaru;
    return { ok: false, pesan: 'Jadwal ' + namaBulan(bulan) + ' sudah dibuat. Jadwal yang ada tidak diubah.' };
  }
  // Generator dan catat memakai cache bersama; pulihkan cache jika perhitungan/save gagal.
  var sebelum = dataSekarang;
  dataSekarang = terbaru;
  try {
    buatJadwal(bulan, true);
    catat(terbaru.akun.admin.nama, 'admin', 'Membuat jadwal ' + namaBulan(bulan));
    localStorage.setItem(KUNCI_DATA, JSON.stringify(terbaru));
  } catch (err) {
    dataSekarang = sebelum;
    return { ok: false, pesan: 'Jadwal belum tersimpan. Periksa data dan ruang penyimpanan browser, lalu coba lagi.' };
  }
  return { ok: true };
}
