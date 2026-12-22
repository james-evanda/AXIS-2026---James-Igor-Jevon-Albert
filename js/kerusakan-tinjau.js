// Dialog Admin dan Manajemen bersama; transisi dan validasi tetap ditangani kerusakan.js.
function konfirmasiTeruskanKerusakan(id, idAdmin, selesai) {
  konfirmasi('Teruskan laporan ke Manajemen?', 'Laporan ' + aman(id) + ' akan dikirim untuk keputusan perbaikan. Unit tetap belum siap pakai.', 'Teruskan', function () {
    var pesan, gagal = false;
    try {
      simpanTransisiKerusakan(id, 'teruskan', idAdmin);
      pesan = 'Laporan ' + id + ' berhasil diteruskan ke Manajemen.';
    } catch (err) { pesan = err.message; gagal = true; }
    selesai(id);
    kabari(pesan, gagal ? 'gagal' : 'sukses');
  });
}

function isianInvoicePerbaikan() {
  return '<section class="tumpuk" aria-labelledby="judulinvoiceperbaikan"><h3 id="judulinvoiceperbaikan">Invoice perbaikan</h3>' +
    '<label><input id="tanpainvoiceperbaikan" type="checkbox"> Ajukan pengecualian tanpa invoice</label>' +
    '<div class="isian" id="isianalasantanpainvoice" hidden><label for="alasantanpainvoice">Alasan pengecualian</label>' +
    '<textarea id="alasantanpainvoice" rows="2" maxlength="300" aria-describedby="petunjukpengecualian salahalasantanpainvoice"></textarea>' +
    '<p class="petunjuk" id="petunjukpengecualian">Manajemen akan meninjau alasan ini saat memverifikasi hasil perbaikan.</p>' +
    '<p class="pesansalah" id="salahalasantanpainvoice"></p></div>' +
    '<div class="tumpuk" id="isianinvoice">' +
    '<div class="isian"><label for="lampiraninvoice">Lampiran invoice</label>' +
    '<input type="file" id="lampiraninvoice" accept="image/jpeg,image/png,application/pdf" aria-describedby="petunjuklampiraninvoice salahlampiraninvoice">' +
    '<p class="petunjuk" id="petunjuklampiraninvoice">JPG, PNG, atau PDF. Maksimal 1 MB.</p>' +
    '<p class="petunjuk" id="namalampiraninvoice" role="status"></p><p class="pesansalah" id="salahlampiraninvoice"></p></div>' +
    '<div class="isian"><label for="nomorinvoice">Nomor invoice</label><input id="nomorinvoice" maxlength="80"></div>' +
    '<div class="isian"><label for="vendorinvoice">Pemasok</label><input id="vendorinvoice" maxlength="120"></div>' +
    '<div class="isian"><label for="tanggalinvoice">Tanggal invoice</label><input id="tanggalinvoice" type="date"></div>' +
    '<div class="isian"><label for="jumlahinvoice">Nominal invoice (Rp)</label><input id="jumlahinvoice" type="number" min="0" step="1"></div>' +
    '</div></section>';
}

function pasangInvoicePerbaikan() {
  var fileInput = el('lampiraninvoice'), tanpa = el('tanpainvoiceperbaikan');
  tanpa.addEventListener('change', function () {
    el('isianinvoice').hidden = tanpa.checked;
    el('isianalasantanpainvoice').hidden = !tanpa.checked;
  });
  fileInput.addEventListener('change', function () {
    fileInput.dataInvoice = null;
    el('namalampiraninvoice').textContent = '';
    tandaiSalah(fileInput, '');
    var file = fileInput.files[0];
    if (!file) return;
    if (!Object.hasOwn(TIPE_LAMPIRAN_INVOICE, file.type) || !file.size || file.size > BATAS_LAMPIRAN_INVOICE) {
      tandaiSalah(fileInput, 'Pilih JPG, PNG, atau PDF dengan ukuran maksimal 1 MB.');
      return;
    }
    var baca = new FileReader();
    baca.onload = function () {
      if (fileInput.files[0] !== file) return;
      fileInput.dataInvoice = { nama: file.name, tipe: file.type, ukuran: file.size, src: baca.result };
      el('namalampiraninvoice').textContent = file.name + ' · ' + angka(Math.ceil(file.size / 1024)) + ' KB';
    };
    baca.onerror = function () {
      if (fileInput.files[0] === file) tandaiSalah(fileInput, 'Lampiran invoice tidak dapat dibaca.');
    };
    baca.readAsDataURL(file);
  });
}

function invoicePerbaikanDariForm() {
  if (el('tanpainvoiceperbaikan').checked) {
    var input = el('alasantanpainvoice');
    var alasan = input.value.trim();
    if (alasan.length < 5) {
      tandaiSalah(input, 'Isi alasan pengecualian, minimal 5 karakter.');
      input.focus();
      return null;
    }
    tandaiSalah(input, '');
    return { alasanTanpaInvoice: alasan };
  }
  var fileInput = el('lampiraninvoice');
  if (!fileInput.dataInvoice) {
    if (fileInput.getAttribute('aria-invalid') !== 'true') tandaiSalah(fileInput, 'Pilih lampiran atau tunggu hingga file selesai dibaca.');
    fileInput.focus();
    return null;
  }
  var jumlah = el('jumlahinvoice').value;
  return { invoice: {
    nomor: el('nomorinvoice').value,
    vendor: el('vendorinvoice').value,
    tanggal: el('tanggalinvoice').value,
    jumlah: jumlah === '' ? NaN : Number(jumlah),
    lampiran: fileInput.dataInvoice
  } };
}

function bukaHasilPerbaikan(id, idAdmin, selesai) {
  var laporan = ambilData().kerusakan.find(function (l) { return l.id === id; });
  if (!laporan) { kabari('Laporan tidak tersedia.', 'gagal'); return; }
  var hilang = komponenHilang(laporan);
  var foto = [{ id: 'fotosesudah', label: 'Foto setelah perbaikan (wajib untuk persetujuan)' }].concat(hilang.map(function (item, i) {
    return { id: 'fotopenggantian' + i, label: 'Foto komponen terpasang · ' + item, item: item };
  }));
  bukaModal('Ajukan hasil perbaikan', '<p class="teksbantu">Laporan ' + aman(id) + '. Hasil akan diperiksa Manajemen. Unit belum boleh kembali beroperasi.</p>' +
    '<form id="formhasilperbaikan" novalidate><div class="isian"><label for="hasilperbaikan">Tindakan / hasil perbaikan <span class="wajib">*</span></label>' +
    '<textarea id="hasilperbaikan" name="hasil" rows="4" required autofocus aria-describedby="salahhasil" placeholder="Jelaskan tindakan yang dilakukan dan hasil pengujian"></textarea><p class="pesansalah" id="salahhasil"></p></div>' +
    '<div class="isian"><label for="biayaperbaikan">Biaya perbaikan (Rp) <span class="wajib">*</span></label>' +
    '<input id="biayaperbaikan" name="biaya" type="number" min="0" max="9007199254740991" step="1" inputmode="numeric" required aria-describedby="petunjukbiaya salahbiaya" placeholder="Contoh: 850000">' +
    '<p class="petunjuk" id="petunjukbiaya">Rupiah bulat tanpa pemisah ribuan. Isi 0 jika tidak ada biaya.</p><p class="pesansalah" id="salahbiaya"></p></div>' +
    foto.map(function (f) {
      return '<div class="isian"><label for="' + f.id + '">' + aman(f.label) +
        (f.item ? ' <span class="wajib">*</span>' : '') + '</label>' +
        '<input id="' + f.id + '" name="' + f.id + '" type="file" accept="image/*" aria-describedby="salah' + f.id + '"' +
        (f.item ? ' required' : '') + '><p class="pesansalah" id="salah' + f.id + '"></p>' +
        '<div class="pratinjau" id="pratinjau' + f.id + '" hidden></div>' +
        '<button type="button" class="tombol tautan" id="hapus' + f.id + '" hidden>Hapus foto<span class="sembunyi"> ' + aman(f.label) + '</span></button></div>';
    }).join('') + isianInvoicePerbaikan() + '</form>',
    '<button type="button" class="tombol kedua" onclick="tutupModal()">Batal</button><button type="submit" form="formhasilperbaikan" class="tombol utama">Ajukan hasil perbaikan</button>');
  var form = el('formhasilperbaikan');
  pasangInvoicePerbaikan();
  var aturan = {
    hasil: function (nilai) { return nilai.length < 5 ? 'Tulis hasil perbaikan, minimal 5 karakter.' : ''; },
    biaya: function (nilai) { return nilai === '' || !Number.isSafeInteger(Number(nilai)) || Number(nilai) < 0 ? 'Isi biaya berupa rupiah bulat, minimal 0.' : ''; }
  };
  foto.forEach(function (f) {
    var input = el(f.id), hapus = el('hapus' + f.id), pratinjau = 'pratinjau' + f.id;
    pasangFoto(f.id, pratinjau);
    input.addEventListener('change', function () { hapus.hidden = !input.files.length; });
    hapus.addEventListener('click', function () {
      input.value = '';
      input.dataFoto = null;
      el(pratinjau).hidden = hapus.hidden = true;
      tandaiSalah(input, '');
      input.focus();
    });
    aturan[f.id] = function (files) {
      if (!files.length) return f.item ? 'Lampirkan foto komponen pengganti yang sudah terpasang.' : '';
      return input.dataFoto ? '' : 'Foto masih diproses atau gagal. Pilih ulang atau hapus foto.';
    };
  });
  pantauForm(form, aturan);
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!cekForm(form, aturan)) return;
    var bukti = invoicePerbaikanDariForm();
    if (!bukti) return;
    try {
      var sesudah = el('fotosesudah').dataFoto;
      bukti.fotoSesudah = sesudah ? [sesudah] : [];
      bukti.fotoPenggantian = foto.slice(1).map(function (f) { return { item: f.item, src: el(f.id).dataFoto }; });
      simpanTransisiKerusakan(id, 'ajukanhasil', idAdmin, {
        hasil: form.elements.hasil.value, biaya: Number(form.elements.biaya.value),
        bukti: bukti
      });
    } catch (err) {
      if (err.laporanBerubah) {
        tutupModal();
        selesai(id);
      }
      kabari(err.message, 'gagal');
      return;
    }
    tutupModal();
    selesai(id);
    kabari('Hasil perbaikan laporan ' + id + ' berhasil diajukan untuk verifikasi.');
  });
}

function pasangTinjauKerusakanManajemen(wadah, idManajemen, selesai) {
  wadah.addEventListener('click', function (e) {
    var perbaiki = e.target.closest('[data-perbaiki-kerusakan]');
    if (perbaiki) { bukaPerintahPerbaikan(perbaiki.getAttribute('data-perbaiki-kerusakan'), idManajemen, selesai); return; }
    var setujui = e.target.closest('[data-setujui-kerusakan]');
    if (setujui) { setujuiHasilPerbaikan(setujui.getAttribute('data-setujui-kerusakan'), idManajemen, selesai); return; }
    var kembalikan = e.target.closest('[data-kembalikan-kerusakan]');
    if (kembalikan) kembalikanHasilPerbaikan(kembalikan.getAttribute('data-kembalikan-kerusakan'), idManajemen, selesai);
  });
}

function setujuiHasilPerbaikan(id, idManajemen, selesai) {
  var laporan = ambilData().kerusakan.find(function (l) { return l.id === id; });
  var kiriman = laporan && pengajuanPerbaikanTerakhir(laporan);
  var jumlahPengajuan = laporan ? buktiPemeliharaan(laporan).perbaikan.length : 0;
  var pengecualian = kiriman && kiriman.alasanTanpaInvoice;
  if (laporan) {
    try { periksaBuktiPersetujuan(laporan, kiriman); }
    catch (err) {
      kabari(err.message + ' Kembalikan hasil ke Admin jika bukti perlu dilengkapi.', 'gagal');
      return;
    }
  }
  konfirmasi(pengecualian ? 'Setujui hasil dan pengecualian invoice?' : 'Setujui hasil perbaikan?',
    'Laporan ' + aman(id) + ' akan ditandai selesai. Unit hanya siap pakai jika tidak nonaktif dan tidak ada laporan lain yang belum selesai.' +
    (pengecualian ? '<br><strong>Alasan pengecualian:</strong> ' + aman(pengecualian) : ''), 'Setujui hasil', function () {
    var pesan, gagal = false;
    try {
      simpanTransisiKerusakan(id, 'setujui', idManajemen, { jumlahPengajuan: jumlahPengajuan });
      pesan = 'Hasil perbaikan laporan ' + id + ' berhasil disetujui.';
    } catch (err) { pesan = err.message; gagal = true; }
    selesai(id);
    kabari(pesan, gagal ? 'gagal' : 'sukses');
  });
}

function kembalikanHasilPerbaikan(id, idManajemen, selesai) {
  var laporan = ambilData().kerusakan.find(function (l) { return l.id === id; });
  var jumlahPengajuan = laporan ? buktiPemeliharaan(laporan).perbaikan.length : 0;
  konfirmasi('Kembalikan hasil perbaikan?', 'Laporan ' + aman(id) + ' akan dikembalikan ke Admin untuk diperbaiki lagi. Unit tetap belum siap pakai.', 'Kembalikan', function (alasan) {
    var pesan, gagal = false;
    try {
      simpanTransisiKerusakan(id, 'kembalikan', idManajemen, { alasan: alasan, jumlahPengajuan: jumlahPengajuan });
      pesan = 'Hasil perbaikan laporan ' + id + ' dikembalikan ke Admin untuk diperbaiki lagi.';
    } catch (err) { pesan = err.message; gagal = true; }
    selesai(id);
    kabari(pesan, gagal ? 'gagal' : 'sukses');
  }, { alasan: 'Alasan pengembalian', contoh: 'Jelaskan hasil yang belum sesuai dan perbaikan yang diperlukan' });
}

function bukaPerintahPerbaikan(id, idManajemen, selesai) {
  bukaModal('Perintahkan perbaikan', '<p class="teksbantu">Laporan ' + aman(id) + '. Unit tetap belum siap pakai sampai hasil perbaikan disetujui.</p>' +
    '<form id="formperintahperbaikan" novalidate><div class="isian"><label for="instruksiperbaikan">Instruksi perbaikan <span class="wajib">*</span></label>' +
    '<textarea id="instruksiperbaikan" name="instruksi" rows="4" required autofocus aria-describedby="salahinstruksi" placeholder="Jelaskan tindakan perbaikan yang harus dilakukan"></textarea><p class="pesansalah" id="salahinstruksi"></p></div>' +
    '<div class="isian"><label for="prioritasperbaikan">Prioritas <span class="wajib">*</span></label><select id="prioritasperbaikan" name="prioritas" required aria-describedby="salahprioritas"><option value="">Pilih prioritas</option>' +
    PRIORITAS_KERUSAKAN.map(function (p) { return '<option value="' + p + '">' + p + '</option>'; }).join('') + '</select><p class="pesansalah" id="salahprioritas"></p></div></form>',
    '<button type="button" class="tombol kedua" onclick="tutupModal()">Batal</button><button type="submit" form="formperintahperbaikan" class="tombol utama">Perintahkan perbaikan</button>');
  var form = el('formperintahperbaikan');
  var aturan = {
    instruksi: function (nilai) { return nilai.length < 5 ? 'Tulis instruksi perbaikan, minimal 5 karakter.' : ''; },
    prioritas: function (nilai) { return PRIORITAS_KERUSAKAN.indexOf(nilai) < 0 ? 'Pilih prioritas yang tersedia.' : ''; }
  };
  pantauForm(form, aturan);
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!cekForm(form, aturan)) return;
    try {
      simpanTransisiKerusakan(id, 'perbaiki', idManajemen, { instruksi: form.elements.instruksi.value, prioritas: form.elements.prioritas.value });
    } catch (err) {
      if (err.laporanBerubah) {
        tutupModal();
        selesai(id);
      }
      kabari(err.message, 'gagal');
      return;
    }
    tutupModal();
    selesai(id);
    kabari('Perintah perbaikan untuk laporan ' + id + ' berhasil disimpan.');
  });
}
