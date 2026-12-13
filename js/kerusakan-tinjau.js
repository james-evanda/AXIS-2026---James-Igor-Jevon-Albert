// Dialog Admin bersama; transisi dan validasi tetap ditangani kerusakan.js.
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

function bukaHasilPerbaikan(id, idAdmin, selesai) {
  bukaModal('Ajukan hasil perbaikan', '<p class="teksbantu">Laporan ' + aman(id) + '. Hasil akan diperiksa Manajemen. Unit belum boleh kembali beroperasi.</p>' +
    '<form id="formhasilperbaikan" novalidate><div class="isian"><label for="hasilperbaikan">Tindakan / hasil perbaikan <span class="wajib">*</span></label>' +
    '<textarea id="hasilperbaikan" name="hasil" rows="4" required autofocus aria-describedby="salahhasil" placeholder="Jelaskan tindakan yang dilakukan dan hasil pengujian"></textarea><p class="pesansalah" id="salahhasil"></p></div>' +
    '<div class="isian"><label for="biayaperbaikan">Biaya perbaikan (Rp) <span class="wajib">*</span></label>' +
    '<input id="biayaperbaikan" name="biaya" type="number" min="0" max="9007199254740991" step="1" inputmode="numeric" required aria-describedby="petunjukbiaya salahbiaya" placeholder="Contoh: 850000">' +
    '<p class="petunjuk" id="petunjukbiaya">Rupiah bulat tanpa pemisah ribuan. Isi 0 jika tidak ada biaya.</p><p class="pesansalah" id="salahbiaya"></p></div></form>',
    '<button type="button" class="tombol kedua" onclick="tutupModal()">Batal</button><button type="submit" form="formhasilperbaikan" class="tombol utama">Ajukan hasil perbaikan</button>');
  var form = el('formhasilperbaikan');
  var aturan = {
    hasil: function (nilai) { return nilai.length < 5 ? 'Tulis hasil perbaikan, minimal 5 karakter.' : ''; },
    biaya: function (nilai) { return nilai === '' || !Number.isSafeInteger(Number(nilai)) || Number(nilai) < 0 ? 'Isi biaya berupa rupiah bulat, minimal 0.' : ''; }
  };
  pantauForm(form, aturan);
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!cekForm(form, aturan)) return;
    try {
      simpanTransisiKerusakan(id, 'ajukanhasil', idAdmin, { hasil: form.elements.hasil.value, biaya: Number(form.elements.biaya.value) });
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
