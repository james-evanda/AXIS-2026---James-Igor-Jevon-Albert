// Kontrak (partner): masa kerja sama, kebutuhan, dan progresnya
var sesi = wajibPartner();
if (sesi) {
  pasangAtasPartner('kontrak');
  judulHalaman('Kontrak');
  tampilkanKontrakPartner();
  el('daftarkontrak').addEventListener('submit', function (e) {
    var form = e.target;
    if (!form.dataset.perpanjang) return;
    e.preventDefault();
    var hasil = ajukanPerpanjanganPartner(form.dataset.perpanjang, form.elements.sampai.value, form.elements.alasan.value);
    if (!hasil.ok) { form.querySelector('[role="alert"]').textContent = hasil.pesan; return; }
    tampilkanKontrakPartner();
    el('judul' + form.dataset.perpanjang).focus();
    kabari('Permintaan perpanjangan dikirim ke Manajemen.');
  });
}

function tampilkanKontrakPartner() {
  var daftar = kontrakPartner(sesi.id);
  var data = dataKontrak(), hari = hariIni();
  el('daftarkontrak').innerHTML = daftar.length ? daftar.map(function (k) {
    return kartuKontrakPartner(k, detailKontrakPartner(data, sesi, k.id),
      ringkasanOperasionalKontrakHTML(ringkasanOperasionalKontrak(data, sesi, k.id, hari), hari));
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

function kartuKontrakPartner(k, detail, ringkasan) {
  var p = progresKontrak(k), st = statusKontrak(k), idJudul = 'judul' + k.id;
  return '<article class="kartu" aria-labelledby="' + idJudul + '">' +
    '<div class="kepalakartu"><div><h2 id="' + idJudul + '" tabindex="-1">' + aman(k.proyek) + '</h2><p class="teksbantu"><span class="mono">' + aman(detail.nomor) + '</span> · ' + aman(k.lokasi) + '</p></div>' + pillKontrak(k) + '</div>' +
    '<div class="isikartu tumpuk">' +
    (k.terminasi ? '<p class="teksbantu">Dihentikan ' + aman(tglLengkap(k.terminasi.tanggal)) + ' · ' + aman(k.terminasi.alasan) + '</p>' : '') +
    (st === 'segera' ? '<div class="catatan kuning">' + ikon('awas', 18) + '<p>Kerja sama berakhir ' + tglLengkap(k.sampai) + ', sisa ' + p.sisaHari + ' hari.</p></div>' : '') +
    '<p>' + ikon('kalender', 18) + ' ' + masaKontrak(k.mulai, k.sampai) + ' · Sisa ' + angka(p.sisaHari) + ' hari</p>' +
    perpanjanganKontrakPartnerHTML(k) +
    (ringkasan || '') +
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
    '<p><a href="riwayat.html?kontrak=' + encodeURIComponent(k.id) + '">Lihat laporan harian kontrak ini</a></p>' +
    '</div></article>';
}

function perpanjanganKontrakPartnerHTML(k) {
  var riwayat = (k.riwayatPerpanjangan || []).filter(function (r) {
    return r.status === 'disetujui' || r.permintaanPartner;
  });
  var usulan = k.usulan && k.usulan.perpanjanganPartner ? k.usulan : null;
  var batal = k.terminasi && k.terminasi.usulanDibatalkan;
  var id = aman(k.id);
  return (k.masaAsli ? '<p>Masa kontrak awal ' + masaKontrak(k.masaAsli.mulai, k.masaAsli.sampai) + '</p>' : '') +
    (riwayat.length ? '<details><summary>Riwayat perpanjangan</summary><ul>' + riwayat.map(function (r) {
      return '<li>' + tglLengkap(r.periodeSebelumnya.sampai) + ' → ' + tglLengkap(r.sampaiDiusulkan) +
        (r.status === 'disetujui' ? ' · Disetujui' : ' · Ditolak' + (r.catatan ? ' · ' + aman(r.catatan) : '')) + '</li>';
    }).join('') + '</ul></details>' : '') +
    (usulan ? '<p>Perpanjangan sampai ' + tglLengkap(usulan.sampai) + ' menunggu keputusan Manajemen.</p>' : '') +
    (batal && batal.perpanjanganPartner ? '<p>Permintaan perpanjangan sampai ' + tglLengkap(batal.sampai) + ' dibatalkan saat kontrak dihentikan.</p>' : '') +
    (bisaAjukanPerpanjangan(k) ? '<details><summary>Ajukan perpanjangan</summary><form class="tumpuk" data-perpanjang="' + id +
      '" aria-describedby="gagalperpanjang-' + id + '">' +
      '<div class="isian"><label for="sampai-' + id + '">Tanggal berakhir yang diusulkan</label><input id="sampai-' + id + '" name="sampai" type="date" min="' + tambahHari(k.sampai, 1) + '" required></div>' +
      '<div class="isian"><label for="alasan-' + id + '">Alasan perpanjangan</label><textarea id="alasan-' + id + '" name="alasan" rows="2" minlength="5" maxlength="500" required></textarea></div>' +
      '<p class="pesansalah" role="alert" id="gagalperpanjang-' + id + '"></p><div><button class="tombol utama" type="submit">Kirim permintaan</button></div></form></details>' : '');
}
