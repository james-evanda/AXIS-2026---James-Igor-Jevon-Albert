function alatPartnerPada(data, sesi, tanggal) {
  var scope = cakupanPartner(data, sesi), proyek = new Map();
  function kaitkan(unitId, kontrakId) {
    if (!proyek.has(unitId)) proyek.set(unitId, new Set());
    proyek.get(unitId).add(kontrakId);
  }
  penugasanKontrakPada(data, tanggal).forEach(function (p) {
    if (scope.kontrak.some(function (k) { return k.id === p.kontrakId; })) kaitkan(p.unitId, p.kontrakId);
  });
  scope.laporan.filter(function (l) { return l.tanggal === tanggal; }).forEach(function (l) {
    l.alat.forEach(function (u) {
      if (u.cek !== 'tidak' && unitTerkaitPartner(data, scope, u.unitId, tanggal)) kaitkan(u.unitId, l.kontrakId);
    });
  });
  function fotoPublik(daftar) {
    return (daftar || []).map(function (f) {
      return typeof f === 'string' ? { src: f, item: '' } : { src: f.src, item: f.item || '' };
    }).filter(function (f) { return fotoJpegTersimpan(f.src); });
  }
  return data.unit.filter(function (u) { return proyek.has(u.id); }).map(function (u) {
    var inspeksi = (data.laporanKerja || []).filter(function (l) { return l.unitId === u.id && l.tanggal === tanggal; });
    var laporan = (data.kerusakan || []).filter(function (l) {
      return l.unitId === u.id && l.tanggal <= tanggal && unitTerkaitPartner(data, scope, u.id, l.tanggal);
    }).map(function (l) {
      var bukti = buktiPemeliharaan(l);
      var disetujui = l.status === 'selesai' && bukti.perbaikan.findLast(function (p) { return p.persetujuan; });
      return {
        id: l.id, tanggal: l.tanggal, status: l.status,
        sebelum: disetujui ? fotoPublik(bukti.awal.foto) : [],
        sesudah: disetujui ? fotoPublik(disetujui.fotoSesudah) : [],
        penggantian: disetujui ? fotoPublik(disetujui.fotoPenggantian) : []
      };
    }).sort(function (a, b) { return b.tanggal.localeCompare(a.tanggal); });
    return { id: u.id, jenis: u.jenis, model: u.model, status: u.status,
      proyek: scope.kontrak.filter(function (k) { return proyek.get(u.id).has(k.id); }).map(function (k) { return k.proyek; }),
      inspeksi: inspeksi.some(function (l) { return l.akhir; }) ? 'Cek akhir tercatat' :
        inspeksi.some(function (l) { return l.awal; }) ? 'Cek awal tercatat' : 'Belum ada cek hari ini',
      laporan: laporan };
  });
}

function tampilAlatPartner(sesi) {
  var data = dataKontrak(), p = cakupanPartner(data, sesi).perusahaan;
  if (!p) return;
  var wadah = el('alatpartner');
  el('perusahaanalatpartner').textContent = p.perusahaan + ' · ' + tglPanjang(hariIni());
  var alat = alatPartnerPada(data, sesi, hariIni());
  wadah.innerHTML = alat.length ? alat.map(function (u) {
    return '<section class="kartu"><div class="kepalakartu"><div><h2>' + aman(u.id + ' · ' + u.model) +
      '</h2><p class="teksbantu">' + aman(namaJenis(u.jenis) + ' · ' + u.proyek.join(', ')) + '</p></div>' + pill(u.status) + '</div>' +
      '<div class="isikartu tumpuk"><p>' + aman(u.inspeksi) + '</p><h3>Pemeliharaan</h3>' +
      (u.laporan.length ? '<ul class="daftar">' + u.laporan.map(function (l) {
        return '<li><span>' + aman(l.id + ' · ' + tglLengkap(l.tanggal)) + '</span><span>' + pill(l.status) +
          (l.sebelum.length || l.sesudah.length || l.penggantian.length ? ' <button type="button" class="tombol tautan" aria-haspopup="dialog" data-bukti-alat="' +
            aman(l.id) + '">Lihat bukti disetujui<span class="sembunyi"> · ' + aman(u.id + ' · ' + l.id) + '</span></button>' :
            ' <small>Bukti belum tersedia</small>') + '</span></li>';
      }).join('') + '</ul>' : '<p class="petunjuk">Tidak ada laporan pemeliharaan.</p>') + '</div></section>';
  }).join('') : '<p class="kartu kosong">Belum ada unit proyek yang ditugaskan atau dilaporkan hari ini.</p>';
  wadah.addEventListener('click', function (e) {
    var b = e.target.closest('[data-bukti-alat]');
    if (!b) return;
    var laporan = alatPartnerPada(dataKontrak(), ambilSesi(), hariIni()).flatMap(function (u) { return u.laporan; })
      .find(function (l) { return l.id === b.dataset.buktiAlat; });
    if (!laporan) return;
    var isi = [['Sebelum perbaikan', laporan.sebelum], ['Sesudah perbaikan', laporan.sesudah], ['Komponen pengganti', laporan.penggantian]].map(function (item) {
      return '<section><h3>' + item[0] + '</h3>' + (item[1].map(function (f) {
        return '<figure><img class="gambarpenuh" src="' + aman(f.src) + '" alt="' + aman(f.item ? item[0] + ' · ' + f.item : item[0]) + '">' +
          (f.item ? '<figcaption>' + aman(f.item) + '</figcaption>' : '') + '</figure>';
      }).join('') || '<p class="petunjuk">Foto belum tersedia.</p>') + '</section>';
    }).join('');
    bukaModal('Bukti disetujui · ' + laporan.id, '<div class="tumpuk buktialatpartner">' + isi + '</div>', '', true);
  });
}

var sesi = wajibPartner();
if (sesi) {
  pasangAtasPartner('alat');
  tampilAlatPartner(sesi);
}
