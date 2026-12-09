// form unggah SIO baru (operator)

var aturanSIO = {
  nomor: function (v) { return cekNomorSIO(v, cariOperator(sesi.id)); },
  sampai: function (v) { return cekTanggalSIO(v, cariOperator(sesi.id)); },
  foto: function (files) {
    if (!files || !files.length) return 'Foto SIO wajib diunggah.';
    if (!el('fotosio').dataFoto) return 'Foto masih diproses atau gagal. Coba pilih ulang.';
    return '';
  }
};

function pasangFormSIO() {
  var form = el('formsio');
  el('ikonfotosio').innerHTML = ikon('kamera', 26);
  el('sampaisiobaru').min = tambahHari(hariIni(), 1);
  pasangFoto('fotosio', 'pratinjausio');
  pantauForm(form, aturanSIO);
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!cekForm(form, aturanSIO)) return;
    var nomor = form.nomor.value.trim().toUpperCase(), sampai = form.sampai.value;
    konfirmasi('Kirim SIO baru?',
      'Nomor <b class="mono">' + aman(nomor) + '</b>, berlaku sampai <b>' + aman(tglLengkap(sampai)) + '</b>. Admin akan mengecek foto dan datanya.',
      'Kirim', function () {
        var hasil = kirimAjuanSIO(sesi.id, nomor, sampai, el('fotosio').dataFoto);
        if (!hasil.ok) { kabari(hasil.pesan, 'gagal'); return; }
        form.reset();
        el('pratinjausio').hidden = true;
        kabari('SIO baru terkirim. Tunggu verifikasi Admin.');
        tampilHalamanSIO();
        el('judulditinjau').focus();
      });
  });
}
