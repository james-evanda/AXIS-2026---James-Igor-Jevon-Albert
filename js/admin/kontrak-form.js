// form kontrak (admin): kontrak baru, perbaikan yang ditolak, atau ubah / perpanjang
var kontrakDiubah = null;

function bukaFormKontrak(id) {
  var d = dataKontrak(), k = id ? cariKontrak(id) : null, aktif = !!k && k.status === 'aktif', hari = hariIni();
  var lokasi = k && lokasiKontrak(d, k.lokasi, k.lokasiId);
  var pilihanLokasi = daftarLokasiAbsensi().filter(function (p) { return p.aktif || (lokasi && p.id === lokasi.id); });
  kontrakDiubah = k;
  function pilihan(daftar, terpilih) {
    return daftar.map(function (x) { return '<option value="' + aman(x[0]) + '"' + (x[0] === terpilih ? ' selected' : '') + '>' + aman(x[1]) + '</option>'; }).join('');
  }
  var kunci = aktif ? ' disabled' : ''; // partner, lokasi, dan tanggal mulai tidak bisa diganti di tengah kontrak
  function isian(nama, label, kontrol, lebar) {
    return '<div class="isian' + (lebar ? ' lebar' : '') + '"><label for="' + nama + '">' + label + ' <span class="wajib">*</span></label>' + kontrol + '<p class="pesansalah" id="salah' + nama + '"></p></div>';
  }
  function atribut(nama) { return ' id="' + nama + '" name="' + nama + '" aria-describedby="salah' + nama + '"'; }
  var isi = '<form id="formkontrak" class="formkontrak" novalidate>' +
    (k && k.catatan ? '<div class="catatan merah lebar">' + ikon('awas', 18) + '<p><b>Catatan Manajemen</b>' + aman(k.catatan) + '</p></div>' : '') +
    (aktif ? '<div class="catatan biru lebar">' + ikon('info', 18) + '<p>Kontrak lama tetap berlaku sampai Manajemen menyetujui perubahan ini.</p></div>' : '') +
    isian('partnerId', 'Perusahaan partner', '<select' + atribut('partnerId') + kunci + '><option value="">Pilih partner</option>' + pilihan(d.partner.map(function (p) { return [p.id, p.perusahaan]; }), k && k.partnerId) + '</select>') +
    isian('lokasi', 'Lokasi kerja', '<select' + atribut('lokasi') + kunci + '><option value="">Pilih lokasi</option>' +
      pilihan(pilihanLokasi.map(function (p) { return [p.id, p.nama + ', ' + p.proyek + (p.aktif ? '' : ' · Nonaktif')]; }), lokasi && lokasi.id) + '</select>') +
    isian('proyek', 'Pekerjaan', '<input type="text"' + atribut('proyek') + ' value="' + aman(k ? k.proyek : '') + '" placeholder="Contoh: Galian saluran tahap 1" autocomplete="off">', true) +
    '<div class="isian lebar"><label for="lingkupLayanan">Lingkup layanan</label><textarea id="lingkupLayanan" rows="3">' + aman(k && k.lingkupLayanan || '') + '</textarea></div>' +
    '<div class="isian"><label for="manajerId">Manajer internal</label><select id="manajerId"><option value="' +
    aman(d.akun.manajemen.id) + '">' + aman(d.akun.manajemen.nama) + '</option></select></div>' +
    '<div class="isian"><label for="dokumenKontrak">Dokumen kontrak (opsional)</label><input type="file" id="dokumenKontrak" accept="application/pdf,image/jpeg,image/png">' +
    '<p class="petunjuk">PDF, JPG, atau PNG, maksimal 1 MB.' + (k && k.dokumenKontrak ? ' Tersimpan: ' + aman(k.dokumenKontrak.nama) : '') + '</p></div>' +
    isian('mulai', 'Mulai', '<input type="date"' + atribut('mulai') + kunci + ' value="' + (k ? k.mulai : hari) + '">') +
    isian('sampai', 'Berakhir', '<input type="date"' + atribut('sampai') + ' value="' + (k ? k.sampai : '') + '">') +
    '<div class="lebar"><h3>Kebutuhan per hari</h3><div class="bungkustabel"><table class="tabel tabelkebutuhan" aria-describedby="salahkebutuhan"><thead><tr><th scope="col">Jenis alat</th><th scope="col">Orang</th><th scope="col">Unit</th></tr></thead><tbody>' +
    JENIS_ALAT.map(function (j) {
      var b = (k && k.kebutuhan.find(function (x) { return x.jenis === j.kode; })) || { orang: 0, unit: 0 };
      function angkaIsi(apa, maks) {
        return '<input type="number" min="0" max="' + maks + '" step="1" inputmode="numeric" data-' + apa + '="' + j.kode + '" value="' + b[apa] + '" aria-label="' + (apa === 'orang' ? 'Orang ' : 'Unit ') + aman(j.nama) + ' per hari">';
      }
      return '<tr><th scope="row">' + aman(j.nama) + '</th><td>' + angkaIsi('orang', j.operator) + '</td><td>' + angkaIsi('unit', j.unit) + '</td></tr>';
    }).join('') + '</tbody></table></div><p class="pesansalah" id="salahkebutuhan" role="alert"></p></div></form>';
  bukaModal(!k ? 'Buat kontrak' : aktif ? 'Ubah atau perpanjang ' + k.id : 'Perbaiki ' + k.id, isi,
    '<button type="button" class="tombol kedua" onclick="tutupModal()">Batal</button><button type="submit" form="formkontrak" class="tombol utama">Ajukan ke Manajemen</button>', true);
  el('formkontrak').addEventListener('submit', simpanFormKontrak);
  // tanda merah hilang begitu isiannya diganti
  el('formkontrak').addEventListener('input', function (e) {
    if (e.target.name) tandaiSalah(e.target, ''); else el('salahkebutuhan').textContent = '';
  });
}

function bacaFormKontrak() {
  var f = el('formkontrak').elements;
  var lokasi = lokasiKontrak(dataKontrak(), '', f.lokasi.value);
  function nilai(apa, kode) {
    var v = document.querySelector('#formkontrak [data-' + apa + '="' + kode + '"]').value.trim();
    return v === '' ? 0 : Number(v);
  }
  return {
    partnerId: f.partnerId.value, lokasiId: f.lokasi.value, lokasi: lokasi ? lokasi.nama + ', ' + lokasi.proyek : '',
    proyek: f.proyek.value.trim(), mulai: f.mulai.value, sampai: f.sampai.value,
    lingkupLayanan: el('lingkupLayanan').value, manajerId: el('manajerId').value,
    kebutuhan: JENIS_ALAT.map(function (j) { return { jenis: j.kode, orang: nilai('orang', j.kode), unit: nilai('unit', j.kode) }; })
  };
}

async function simpanFormKontrak(e) {
  e.preventDefault();
  var form = el('formkontrak'), isi = bacaFormKontrak();
  var salah = periksaIsianKontrak(isi, dataKontrak(), kontrakDiubah), pertama = null;
  ['partnerId', 'lokasi', 'proyek', 'mulai', 'sampai'].forEach(function (nama) {
    tandaiSalah(form.elements[nama], salah[nama] || '');
    if (salah[nama] && !pertama) pertama = form.elements[nama];
  });
  el('salahkebutuhan').textContent = salah.kebutuhan || '';
  if (!pertama && salah.kebutuhan) pertama = form.querySelector('[data-orang]');
  if (pertama) { pertama.focus(); return; }

  var lampiran = el('dokumenKontrak').files[0], id = kontrakDiubah && kontrakDiubah.id;
  if (form.dataset.menyimpan) return;
  if (lampiran) {
    if (!['application/pdf', 'image/jpeg', 'image/png'].includes(lampiran.type) || !lampiran.size || lampiran.size > BATAS_DOKUMEN_KONTRAK) {
      kabari('Pilih PDF, JPG, atau PNG maksimal 1 MB.', 'gagal'); return;
    }
    form.dataset.menyimpan = 'true';
    try {
      var src = await new Promise(function (resolve, reject) {
        var baca = new FileReader();
        baca.onload = function () { resolve(baca.result); };
        baca.onerror = reject;
        baca.readAsDataURL(lampiran);
      });
      if (!form.isConnected || el('dokumenKontrak').files[0] !== lampiran) return;
      isi.dokumenKontrak = { nama: lampiran.name, src: src };
    } catch (err) { kabari('Dokumen kontrak tidak dapat dibaca.', 'gagal'); return; }
    finally { delete form.dataset.menyimpan; }
  }
  var hasil = ajukanKontrak(isi, id);
  if (!hasil.ok) { kabari(hasil.pesan, 'gagal'); return; }
  tutupModal(true);
  kabari(hasil.kontrak.id + ' diajukan ke Manajemen.');
  tampilHalamanKontrak();
  el('judulkontrak').focus();
}
