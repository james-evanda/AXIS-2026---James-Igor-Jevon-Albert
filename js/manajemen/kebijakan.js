// Kebijakan (manajemen)
var sesi = wajibLogin('manajemen');
if (sesi) {
  pasangAtasKantor('manajemen', 'kebijakan');
  judulHalaman('Kebijakan');
  pasangFormKebijakan();
}

function isiFormKebijakan() {
  var k = ambilData().kebijakan, form = el('formkebijakan');
  form.jatahIzin.value = k.jatahIzin;
  form.jamMasuk.value = k.jamMasuk;
  form.peringatanSIO.value = k.peringatanSIO;
  form.upahHarian.value = k.upahHarian;
  form.pengaliLembur.value = String(k.pengaliLembur).replace('.', ',');
  form.potonganTelat.value = k.potonganTelat;
  form.querySelector('input[name=sakitDibayar][value=' + (k.sakitDibayar ? 'ya' : 'tidak') + ']').checked = true;
  Object.keys(aturanKebijakan).forEach(function (n) { tandaiSalah(form.elements[n], ''); });
  tandaiUbahan();
}

// kasih tahu ada perubahan yang belum disimpan
function tandaiUbahan() {
  var form = el('formkebijakan'), status = el('statuskebijakan');
  var bisaDibaca = Object.keys(aturanKebijakan).every(function (n) { return !aturanKebijakan[n](form.elements[n].value.trim()); });
  var lembur = bacaAngka(form.pengaliLembur.value, true);
  el('contohlembur').textContent = isNaN(lembur) ? '…' : String(lembur).replace('.', ',');
  document.querySelectorAll('.pilihsakit label').forEach(function (l) {
    l.classList.toggle('aktif', l.querySelector('input').checked);
  });
  if (!bisaDibaca) { status.textContent = ''; el('batalkebijakan').hidden = false; return; }
  var beda = bedaKebijakan(ambilData().kebijakan, kebijakanDariForm(form));
  el('batalkebijakan').hidden = !beda.length;
  status.textContent = beda.length ? beda.length + ' perubahan belum disimpan' : 'Semua tersimpan';
}

function pasangFormKebijakan() {
  var form = el('formkebijakan');
  isiFormKebijakan();
  pantauForm(form, aturanKebijakan);
  form.addEventListener('input', tandaiUbahan);
  form.addEventListener('change', tandaiUbahan);
  el('batalkebijakan').addEventListener('click', function () {
    isiFormKebijakan();
    kabari('Perubahan dibatalkan.');
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!cekForm(form, aturanKebijakan)) return;
    var baru = kebijakanDariForm(form), beda = bedaKebijakan(ambilData().kebijakan, baru);
    if (!beda.length) { kabari('Belum ada yang diubah.'); return; }
    var nama = ambilData().akun.manajemen.nama;
    konfirmasi('Simpan ' + beda.length + ' perubahan kebijakan?',
      '<ul class="daftarbeda">' + beda.map(function (b) {
        return '<li><span>' + aman(b.label) + '</span><s>' + aman(b.lama) + '</s> → <b>' + aman(b.baru) + '</b></li>';
      }).join('') + '</ul>' +
      '<p class="teksbantu" style="margin-top:12px">Berlaku mulai sekarang. Gaji yang sudah diajukan tetap memakai kebijakan lama.</p>',
      'Simpan', function () {
        var hasil = simpanKebijakan(baru, nama);
        if (!hasil.ok) { kabari(hasil.pesan, 'gagal'); return; }
        kabari('Kebijakan disimpan.');
        isiFormKebijakan();
      });
  });
}
