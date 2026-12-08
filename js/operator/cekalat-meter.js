// bagian 1: angka meter + foto panel meter

var batasMeter = 0;   // angka minimal yang boleh diisi
var meterAwal = null; // diisi kalau lagi cek akhir

function pasangMeter(unitId, laporan) {
  if (laporan) {
    meterAwal = laporan.awal.meter;
    batasMeter = laporan.awal.meter;
    el('petunjukmeter').textContent = 'Cek awal tadi ' + angka(meterAwal) + '. Angkamu harus sama atau lebih besar.';
  } else {
    batasMeter = meterTerakhir(unitId);
    el('petunjukmeter').textContent = 'Catatan terakhir unit ini ' + angka(batasMeter) + '. Angkamu harus sama atau lebih besar.';
  }
  el('meter').placeholder = 'contoh: ' + (batasMeter + 8);
  el('ikonfoto').innerHTML = ikon('kamera', 26);
  pasangFoto('fotometer', 'pratinjaufoto');

  // cuma boleh angka, titik ribuan dibuang
  el('meter').addEventListener('input', function () {
    var bersih = this.value.replace(/[^0-9]/g, '');
    if (bersih !== this.value) this.value = bersih;
  });
}

function cekMeter(nilai) {
  if (!nilai) return 'Isi angka meter dulu.';
  var n = Number(nilai);
  if (!Number.isInteger(n)) return 'Isi angka bulat tanpa titik atau koma.';
  if (n < batasMeter) return 'Tidak boleh lebih kecil dari ' + angka(batasMeter) + '.';
  if (meterAwal !== null && n - meterAwal > 500) return 'Selisih dengan cek awal lebih dari 500. Cek lagi angkanya.';
  return '';
}

function cekFoto(files) {
  if (!files || !files.length) return 'Ambil foto panel meter dulu.';
  if (!el('fotometer').dataFoto) return 'Foto masih diproses atau gagal. Coba pilih ulang.';
  return '';
}
