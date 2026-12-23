// Kontrak (partner): masa kerja sama, kebutuhan, dan progresnya
var sesi = wajibPartner();
if (sesi) {
  pasangAtasPartner('kontrak');
  judulHalaman('Kontrak');
  var daftar = kontrakPartner(sesi.id);
  var data = dataKontrak();
  el('daftarkontrak').innerHTML = daftar.length ? daftar.map(function (k) {
    return kartuKontrakPartner(k, detailKontrakPartner(data, sesi, k.id));
  }).join('') : '<p class="kartu kosong">Belum ada kontrak yang disetujui untuk perusahaanmu.</p>';
}

function detailKontrakPartner(data, sesi, id) {
  var scope = cakupanPartner(data, sesi);
  var k = scope.kontrak.find(function (kontrak) { return kontrak.id === id; });
  if (!k) return null;
  var akhir = akhirMasaKontrak(k);
  var penugasan = scope.penugasan.filter(function (p) {
    return p.kontrakId === id && p.mulai <= akhir && p.sampai >= k.mulai;
  }).map(function (p) {
    var op = data.operator.find(function (o) { return o.id === p.opId; });
    return { nama: op ? op.nama : p.opId, unitId: p.unitId,
      mulai: p.mulai < k.mulai ? k.mulai : p.mulai, sampai: p.sampai > akhir ? akhir : p.sampai };
  }).sort(function (a, b) { return a.mulai.localeCompare(b.mulai) || a.nama.localeCompare(b.nama); });
  var manajer = data.akun.manajemen;
  return { nomor: k.nomor || k.id, lingkup: k.lingkupLayanan, manajer: k.manajerId === manajer.id ? manajer.nama : null, penugasan: penugasan };
}

function kartuKontrakPartner(k, detail) {
  var p = progresKontrak(k), st = statusKontrak(k), idJudul = 'judul' + k.id;
  return '<article class="kartu" aria-labelledby="' + idJudul + '">' +
    '<div class="kepalakartu"><div><h2 id="' + idJudul + '">' + aman(k.proyek) + '</h2><p class="teksbantu"><span class="mono">' + aman(detail.nomor) + '</span> · ' + aman(k.lokasi) + '</p></div>' + pillKontrak(k) + '</div>' +
    '<div class="isikartu tumpuk">' +
    (k.terminasi ? '<p class="teksbantu">Dihentikan ' + aman(tglLengkap(k.terminasi.tanggal)) + ' · ' + aman(k.terminasi.alasan) + '</p>' : '') +
    (st === 'segera' ? '<div class="catatan kuning">' + ikon('awas', 18) + '<p>Kerja sama berakhir ' + tglLengkap(k.sampai) + ', sisa ' + p.sisaHari + ' hari. Hubungi Admin kalau mau diperpanjang.</p></div>' : '') +
    '<p>' + ikon('kalender', 18) + ' ' + masaKontrak(k.mulai, k.sampai) + ' · Sisa ' + angka(p.sisaHari) + ' hari</p>' +
    '<dl><dt>Lingkup layanan</dt><dd>' + aman(detail.lingkup || 'Belum tercatat') +
    '</dd><dt>Kontak penanggung jawab</dt><dd>' + aman(detail.manajer || 'Belum ditetapkan') + '</dd></dl>' +
    '<details><summary>Lihat penugasan sumber daya</summary>' +
    tabel([['Operator'], ['Unit'], ['Periode']], detail.penugasan.map(function (t) {
      return [aman(t.nama), aman(t.unitId), masaKontrak(t.mulai, t.sampai)];
    }), 'Belum ada penugasan khusus.').replace('class="tabel"', 'class="tabel bisatumpuk"') + '</details>' +
    progresKontrakHTML(p) +
    tabel([['Jenis alat'], ['Per hari', 'angka'], ['Orang-hari terpenuhi', 'angka'], ['Unit-hari terpenuhi', 'angka']], p.jenis.map(function (j) {
      return ['<b>' + aman(namaJenis(j.jenis)) + '</b>', j.mintaOrang + ' orang, ' + j.mintaUnit + ' unit',
        angka(j.orang) + ' / ' + angka(j.targetOrang), angka(j.unit) + ' / ' + angka(j.targetUnit)];
    })).replace('class="tabel"', 'class="tabel bisatumpuk"') +
    '<p class="kecil">Dihitung dari ' + p.disetujui + ' laporan yang kamu setujui. ' + (p.menunggu ? p.menunggu + ' laporan masih menunggu. ' : '') + (p.ditolak ? p.ditolak + ' laporan sedang diperbaiki Admin.' : '') + '</p>' +
    '<p><a href="riwayat.html?kontrak=' + k.id + '">Lihat laporan harian kontrak ini</a></p>' +
    '</div></article>';
}
