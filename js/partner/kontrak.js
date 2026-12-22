// Kontrak (partner): masa kerja sama, kebutuhan, dan progresnya
var sesi = wajibPartner();
if (sesi) {
  pasangAtasPartner('kontrak');
  judulHalaman('Kontrak');
  var daftar = kontrakPartner(sesi.id);
  el('daftarkontrak').innerHTML = daftar.length ? daftar.map(kartuKontrakPartner).join('') :
    '<p class="kartu kosong">Belum ada kontrak aktif untuk perusahaanmu.</p>';
}

function kartuKontrakPartner(k) {
  var p = progresKontrak(k), st = statusKontrak(k), idJudul = 'judul' + k.id;
  return '<article class="kartu" aria-labelledby="' + idJudul + '">' +
    '<div class="kepalakartu"><div><h2 id="' + idJudul + '">' + aman(k.proyek) + '</h2><p class="teksbantu"><span class="mono">' + aman(k.id) + '</span> · ' + aman(k.lokasi) + '</p></div>' + pillKontrak(k) + '</div>' +
    '<div class="isikartu tumpuk">' +
    (k.terminasi ? '<p class="teksbantu">Dihentikan ' + aman(tglLengkap(k.terminasi.tanggal)) + ' · ' + aman(k.terminasi.alasan) + '</p>' : '') +
    (st === 'segera' ? '<div class="catatan kuning">' + ikon('awas', 18) + '<p>Kerja sama berakhir ' + tglLengkap(k.sampai) + ', sisa ' + p.sisaHari + ' hari. Hubungi Admin kalau mau diperpanjang.</p></div>' : '') +
    '<p>' + ikon('kalender', 18) + ' ' + masaKontrak(k.mulai, k.sampai) + '</p>' +
    progresKontrakHTML(p) +
    tabel([['Jenis alat'], ['Per hari', 'angka'], ['Orang-hari terpenuhi', 'angka'], ['Unit-hari terpenuhi', 'angka']], p.jenis.map(function (j) {
      return ['<b>' + aman(namaJenis(j.jenis)) + '</b>', j.mintaOrang + ' orang, ' + j.mintaUnit + ' unit',
        angka(j.orang) + ' / ' + angka(j.targetOrang), angka(j.unit) + ' / ' + angka(j.targetUnit)];
    })).replace('class="tabel"', 'class="tabel bisatumpuk"') +
    '<p class="kecil">Dihitung dari ' + p.disetujui + ' laporan yang kamu setujui. ' + (p.menunggu ? p.menunggu + ' laporan masih menunggu. ' : '') + (p.ditolak ? p.ditolak + ' laporan sedang diperbaiki Admin.' : '') + '</p>' +
    '<p><a href="riwayat.html?kontrak=' + k.id + '">Lihat laporan harian kontrak ini</a></p>' +
    '</div></article>';
}
