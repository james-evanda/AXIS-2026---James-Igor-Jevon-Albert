// temuan rusak / hilang dari checklist operator langsung jadi laporan kerusakan
// statusnya "dilaporkan", nanti Admin yang meneruskan ke Manajemen (fitur kerusakan)

function laporanDariTemuan(opId, unitId, cek, tahap, foto, isianCek) {
  var temuan = ambilTemuan(cek);
  if (!temuan.length) return null;
  var d = ambilData(), op = cariOperator(opId), waktu = Date.now();
  var fotoTemuan = [];
  temuan.forEach(function (t) {
    var src = isianCek && isianCek[t.item] && isianCek[t.item].foto;
    if (!src || (t.kondisi !== 'rusak' && t.kondisi !== 'hilang')) return;
    if (typeof src !== 'string' || !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(src)) {
      throw galatPengguna('Foto temuan tidak valid. Pilih ulang foto untuk ' + t.item + '.');
    }
    fotoTemuan.push({ item: t.item, src: src });
  });
  var laporan = {
    id: 'KR-' + String(d.kerusakan.length + 101).padStart(4, '0'),
    unitId: unitId, opId: opId, tanggal: hariIni(),
    temuan: temuan, status: 'dilaporkan',
    bukti: { awal: { foto: fotoTemuan.length ? fotoTemuan : foto ? [foto] : [], waktu: waktu, oleh: op.id }, perbaikan: [] },
    riwayat: [{ waktu: waktu, oleh: op.nama, teks: 'Melaporkan ' + temuan.length + ' temuan saat cek ' + tahap }]
  };
  d.kerusakan.unshift(laporan);
  // unit langsung ditandai rusak biar ga dijadwalkan ke orang lain
  cariUnit(unitId).status = 'rusak';
  catat(op.nama, 'operator', 'Melaporkan ' + temuan.length + ' temuan pada ' + unitId + ' (' + laporan.id + ')');
  return laporan;
}
