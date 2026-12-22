function pasangDokumenKepatuhan(sesi) {
  var wadah = el('dokumenkepatuhan'), awal = ambilData();
  var jenis = daftarJenisDokumen(awal);
  var bisaDiajukan = jenis.filter(function (j) { return j.id !== 'SIO' && pemilikPengajuanDokumen(awal, sesi, j).length; });
  function opsi(daftar) {
    return daftar.map(function (x) { return '<option value="' + aman(x.id) + '">' + aman(x.nama) + '</option>'; }).join('');
  }
  wadah.innerHTML =
    '<div class="kepalakartu"><h2 id="juduldokumenkepatuhan" tabindex="-1">Daftar dokumen</h2></div>' +
    '<div class="isikartu tumpuk"><div class="isian"><label for="filterjenisdokumen">Jenis dokumen</label><select id="filterjenisdokumen">' +
    '<option value="">Semua jenis dokumen</option>' + opsi(jenis) + '</select></div>' +
    '<div class="isian"><label for="caridokumen">Cari dokumen</label><input type="search" id="caridokumen" placeholder="Nomor atau nama pemilik"></div>' +
    '<button type="button" class="tombol kedua" id="tambahdokumen"' + (bisaDiajukan.length ? '' : ' disabled') + '>Unggah dokumen lain</button></div>' +
    '<div id="hasildokumenkepatuhan"></div>';

  function namaJenisDokumen(id) {
    var cocok = jenis.find(function (j) { return j.id === id; });
    return cocok ? cocok.nama : id;
  }
  function namaPemilik(dok) {
    var p = dok.pemilik;
    var pemilik = p.tipe === 'personel' ? cariOperator(p.id) : p.tipe === 'alat' ? cariUnit(p.id) : null;
    return pemilik && pemilik.nama ? pemilik.nama + ' · ' + p.id : p.id;
  }
  function statusDokumen(dok) {
    return dok.statusVerifikasi === 'disetujui' ? pill('disetujui', 'Terverifikasi') :
      dok.statusVerifikasi === 'tercatat' ? pill('nonaktif', 'Tercatat') : pill(dok.statusVerifikasi);
  }
  function tampil() {
    var cari = el('caridokumen').value.trim().toLowerCase(), tipe = el('filterjenisdokumen').value;
    var daftar = dokumenUntukSesi(ambilData(), sesi).filter(function (dok) {
      return (!tipe || dok.jenisId === tipe) && (!cari || (dok.nomor + ' ' + namaPemilik(dok)).toLowerCase().includes(cari));
    });
    el('hasildokumenkepatuhan').innerHTML = daftar.length ? '<ul class="daftar">' + daftar.map(function (dok) {
      return '<li><span><b>' + aman(namaJenisDokumen(dok.jenisId) + ' · ' + dok.nomor) + '</b><small>' +
        aman(namaPemilik(dok)) + '</small></span><span>' + statusDokumen(dok) +
        ' <button type="button" class="tombol tautan" data-lihat-dokumen="' + aman(dok.id) +
        '" aria-haspopup="dialog">Lihat<span class="sembunyi"> ' + aman(dok.nomor) + '</span></button></span></li>';
    }).join('') + '</ul>' : '<p class="kosong">Tidak ada dokumen yang cocok.</p>';
  }
  el('filterjenisdokumen').addEventListener('change', tampil);
  el('caridokumen').addEventListener('input', tampil);
  el('hasildokumenkepatuhan').addEventListener('click', function (e) {
    var tombol = e.target.closest('button[data-lihat-dokumen]');
    if (!tombol) return;
    var dok = dokumenUntukSesi(ambilData(), sesi).find(function (d) { return d.id === tombol.dataset.lihatDokumen; });
    if (!dok) return;
    var lampiran = dok.lampiran;
    var tinjau = sesi.peran === 'admin' && dok.jenisId !== 'SIO' && dok.statusVerifikasi === 'menunggu';
    bukaModal(namaJenisDokumen(dok.jenisId) + ' · ' + dok.nomor,
      '<div class="tumpuk"><p>' + statusDokumen(dok) + '</p><p>Pemilik: ' + aman(namaPemilik(dok)) +
      '<br>Penerbit: ' + aman(dok.penerbit || 'Belum tercatat') +
      '<br>Tanggal terbit: ' + aman(tglLengkap(dok.terbit)) +
      '<br>Berlaku sampai: ' + aman(dok.berlakuSampai ? tglLengkap(dok.berlakuSampai) : 'Tidak tercatat') + '</p>' +
      (dok.catatan ? '<p>' + aman(dok.catatan) + '</p>' : '') +
      (typeof lampiran === 'string' && /^data:image\/(jpeg|png|svg\+xml)[;,]/.test(lampiran) ?
        '<img class="gambarpenuh" src="' + aman(lampiran) + '" alt="Foto dokumen ' + aman(dok.nomor) + '">' :
        '<p class="petunjuk">Lampiran belum tersedia.</p>') + '</div>',
      tinjau ? '<button type="button" id="tolakdokumenkepatuhan" class="tombol kedua">Tolak</button>' +
        '<button type="button" id="setujuidokumenkepatuhan" class="tombol utama">Verifikasi</button>' : '', true);
    if (!tinjau) return;
    function putuskan(setuju) {
      tutupModal();
      konfirmasi(setuju ? 'Verifikasi dokumen?' : 'Tolak dokumen?', 'Dokumen ' + aman(dok.nomor) + ' · ' + aman(namaPemilik(dok)),
        setuju ? 'Verifikasi' : 'Tolak', function (alasan) {
          try { putuskanDokumenKepatuhan(dok.id, setuju, alasan); }
          catch (err) { kabari(err.message, 'gagal'); return; }
          tampil();
          el('juduldokumenkepatuhan').focus();
          pasangAtasKantor('admin', 'sio');
          kabari(setuju ? 'Dokumen terverifikasi.' : 'Dokumen ditolak.');
        }, setuju ? {} : { alasan: 'Alasan penolakan' });
    }
    el('setujuidokumenkepatuhan').addEventListener('click', function () { putuskan(true); });
    el('tolakdokumenkepatuhan').addEventListener('click', function () { putuskan(false); });
  });
  el('tambahdokumen').addEventListener('click', function () {
    bukaModal('Unggah dokumen', '<form id="formdokumenkepatuhan" class="tumpuk">' +
      '<div class="isian"><label for="jenisdokumenbaru">Jenis dokumen</label><select id="jenisdokumenbaru" name="jenisId">' + opsi(bisaDiajukan) + '</select></div>' +
      '<div class="isian"><label for="pemilikdokumenbaru">Pemilik</label><select id="pemilikdokumenbaru" name="pemilikId" required></select></div>' +
      '<div class="isian"><label for="nomordokumenbaru">Nomor dokumen</label><input id="nomordokumenbaru" name="nomor" maxlength="80" required></div>' +
      '<div class="isian"><label for="penerbitdokumenbaru">Penerbit</label><input id="penerbitdokumenbaru" name="penerbit" maxlength="120" required></div>' +
      '<div class="isian"><label for="terbitdokumenbaru">Tanggal terbit</label><input type="date" id="terbitdokumenbaru" name="terbit" required></div>' +
      '<div class="isian"><label for="berlakudokumenbaru">Berlaku sampai (opsional)</label><input type="date" id="berlakudokumenbaru" name="berlakuSampai"></div>' +
      '<div class="isian"><label for="fotodokumenbaru">Foto dokumen</label><input type="file" id="fotodokumenbaru" accept="image/*" required aria-describedby="salahfotodokumenbaru">' +
      '<p class="pesansalah" id="salahfotodokumenbaru"></p><div class="pratinjau" id="pratinjaudokumenbaru" hidden></div></div></form>',
      '<button type="submit" form="formdokumenkepatuhan" class="tombol utama">Kirim untuk verifikasi</button>');
    var form = el('formdokumenkepatuhan');
    function isiPemilik() {
      var kategori = bisaDiajukan.find(function (j) { return j.id === form.elements.jenisId.value; });
      form.elements.pemilikId.innerHTML = opsi(pemilikPengajuanDokumen(ambilData(), sesi, kategori));
    }
    form.elements.jenisId.addEventListener('change', isiPemilik);
    isiPemilik();
    pasangFoto('fotodokumenbaru', 'pratinjaudokumenbaru');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var isian = Object.fromEntries(new FormData(form));
      isian.lampiran = el('fotodokumenbaru').dataFoto;
      try { kirimDokumenKepatuhan(sesi, isian); }
      catch (err) { kabari(err.message, 'gagal'); return; }
      tutupModal();
      el('filterjenisdokumen').value = isian.jenisId;
      el('caridokumen').value = '';
      tampil();
      el('juduldokumenkepatuhan').focus();
      if (sesi.peran === 'admin') pasangAtasKantor('admin', 'sio');
      kabari('Dokumen dikirim untuk verifikasi.');
    });
  });
  tampil();
  return tampil;
}
