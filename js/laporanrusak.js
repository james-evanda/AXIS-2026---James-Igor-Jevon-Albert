// temuan rusak / hilang dari checklist operator langsung jadi laporan kerusakan
// statusnya "dilaporkan", nanti Admin yang meneruskan ke Manajemen (fitur kerusakan)

function laporanDariTemuan(opId, unitId, cek, tahap, foto) {
  var temuan = ambilTemuan(cek);
  if (!temuan.length) return null;
  var d = ambilData(), op = cariOperator(opId), waktu = Date.now();
  var laporan = {
    id: 'KR-' + String(d.kerusakan.length + 101).padStart(4, '0'),
    unitId: unitId, opId: opId, tanggal: hariIni(),
    temuan: temuan, status: 'dilaporkan',
    bukti: { awal: { foto: foto ? [foto] : [], waktu: waktu, oleh: op.id }, perbaikan: [] },
    riwayat: [{ waktu: waktu, oleh: op.nama, teks: 'Melaporkan ' + temuan.length + ' temuan saat cek ' + tahap }]
  };
  d.kerusakan.unshift(laporan);
  // unit langsung ditandai rusak biar ga dijadwalkan ke orang lain
  cariUnit(unitId).status = 'rusak';
  catat(op.nama, 'operator', 'Melaporkan ' + temuan.length + ' temuan pada ' + unitId + ' (' + laporan.id + ')');
  return laporan;
}
