// Kebijakan (manajemen)
var sesi = wajibLogin('manajemen');
if (sesi) {
  pasangAtasKantor('manajemen', 'kebijakan');
  judulHalaman('Kebijakan');
  pasangFormKebijakan();
  pasangFormLokasiAbsensi();
  pasangFormPersyaratanSertifikasi();
  pasangFormTarifHarian();
  pasangFormPeringatanKontrak();
}

function pasangFormPeringatanKontrak() {
  var input = el('peringatankontrak'), lama = hariPeringatanKontrak(ambilData());
  input.value = lama;
  el('formperingatankontrak').addEventListener('submit', function (e) {
    e.preventDefault();
    try {
      var hasil = simpanPeringatanKontrak(input.valueAsNumber, lama);
      if (!hasil.ok) { kabari(hasil.pesan); return; }
      lama = hariPeringatanKontrak(ambilData());
      pasangAtasKantor('manajemen', 'kebijakan');
      kabari('Peringatan kontrak disimpan.');
    } catch (err) { kabari(err.message, 'gagal'); }
  });
}

function pasangFormTarifHarian() {
  var form = el('formtarifharian'), divisi = el('divisitarif'), posisi = el('posisitarif'), mulai = el('mulaitarif');
  var nominal = el('nominaltarif'), filter = el('filterdivisitarif'), cari = el('caritarif'), wadah = el('daftartarifharian');
  var d = ambilData(), sebelumnya = null, baris = [];
  divisi.innerHTML = opsiPosisiKerja(d.divisi, 'Pilih divisi');
  filter.innerHTML = opsiPosisiKerja(d.divisi, 'Semua divisi');
  function isiPosisi() {
    posisi.innerHTML = opsiPosisiKerja(d.posisiKerja.filter(function (p) { return p.divisiId === divisi.value; }), 'Pilih posisi');
  }
  function batalEdit() {
    sebelumnya = null;
    divisi.disabled = posisi.disabled = mulai.readOnly = false;
  }
  function tampil() {
    var data = ambilData(), kata = cari.value.trim().toLowerCase();
    baris = (data.tarifHarian || []).filter(function (t) {
      var p = d.posisiKerja.find(function (x) { return x.id === t.posisiKerjaId && x.divisiId === t.divisiId; });
      return p && (!filter.value || filter.value === t.divisiId) && p.nama.toLowerCase().includes(kata);
    }).sort(function (a, b) { return b.mulai.localeCompare(a.mulai); });
    wadah.innerHTML = tabel([['Divisi'], ['Posisi kerja'], ['Mulai berlaku'], ['Tarif harian'], ['Aksi']], baris.map(function (t, i) {
      return [aman(d.divisi.find(function (x) { return x.id === t.divisiId; }).nama),
        aman(d.posisiKerja.find(function (x) { return x.id === t.posisiKerjaId; }).nama),
        aman(tglLengkap(t.mulai)), rupiah(t.upahHarian),
        '<button type="button" class="tombol tautan" data-edit-tarif="' + i + '">Ubah tarif</button>'];
    }), 'Tidak ada tarif untuk filter ini.');
  }
  divisi.addEventListener('change', isiPosisi);
  filter.addEventListener('change', tampil);
  cari.addEventListener('input', tampil);
  form.addEventListener('reset', function () {
    batalEdit();
    posisi.innerHTML = opsiPosisiKerja([], 'Pilih posisi');
  });
  wadah.addEventListener('click', function (e) {
    var tombol = e.target.closest('[data-edit-tarif]');
    if (!tombol) return;
    var t = baris[Number(tombol.dataset.editTarif)];
    divisi.value = t.divisiId;
    isiPosisi();
    posisi.value = t.posisiKerjaId;
    mulai.value = t.mulai;
    nominal.value = t.upahHarian;
    sebelumnya = t.upahHarian;
    divisi.disabled = posisi.disabled = mulai.readOnly = true;
    nominal.focus();
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    try {
      var hasil = simpanTarifHarian({
        divisiId: divisi.value, posisiKerjaId: posisi.value, mulai: mulai.value, upahHarian: bacaAngka(nominal.value)
      }, sebelumnya, sesi.id);
      if (!hasil.ok) { kabari(hasil.pesan); return; }
      form.reset();
      tampil();
      kabari('Tarif harian disimpan.');
    } catch (err) { kabari(err.message, 'gagal'); }
  });
  isiPosisi();
  tampil();
}

function pasangFormPersyaratanSertifikasi() {
  var form = el('formpersyaratansertifikasi'), cakupan = el('cakupanpersyaratan'), sasaran = el('sasaranpersyaratan');
  var wadah = el('pilihandokumenwajib'), lama = [], pilihan = [];
  function isiDokumen() {
    var data = ambilData();
    lama = bacaPersyaratanSertifikasi(data, cakupan.value, sasaran.value);
    pilihan = pilihanPersyaratanSertifikasi(data, cakupan.value);
    var aktif = new Set(lama.map(kunciPersyaratanSertifikasi));
    wadah.innerHTML = sasaran.value ? pilihan.map(function (p, i) {
      return '<label><input type="checkbox" name="dokumen" value="' + i + '"' +
        (aktif.has(kunciPersyaratanSertifikasi(p)) ? ' checked' : '') + '> ' + aman(p.nama) + '</label>';
    }).join('') || '<p class="petunjuk">Tidak ada jenis dokumen untuk sasaran ini.</p>' : '';
    el('simpanpersyaratan').disabled = !sasaran.value;
  }
  function isiSasaran() {
    var daftar = sasaranPersyaratanSertifikasi(ambilData(), cakupan.value);
    sasaran.innerHTML = opsiPosisiKerja(daftar, 'Pilih sasaran');
    isiDokumen();
  }
  isiSasaran();
  cakupan.addEventListener('change', isiSasaran);
  sasaran.addEventListener('change', isiDokumen);
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var baru = new FormData(form).getAll('dokumen').map(function (i) { return pilihan[Number(i)]; });
    try {
      var hasil = simpanPersyaratanSertifikasi(cakupan.value, sasaran.value, lama, baru, sesi.id);
      if (!hasil.ok) { kabari(hasil.pesan); return; }
      isiDokumen();
      kabari('Persyaratan sertifikasi disimpan.');
    } catch (err) {
      kabari(err.message, 'gagal');
    }
  });
}

function pasangFormLokasiAbsensi() {
  var form = el('formlokasiabsensi'), pilih = el('pilihlokasiabsensi'), lama;
  var bidang = Object.keys(aturanLokasiAbsensi);
  function isiLokasi() {
    var pos = daftarLokasiAbsensi().find(function (l) { return l && l.id === pilih.value; });
    lama = pos ? Object.assign({}, pos) : null;
    el('isianlokasiabsensi').disabled = !lama;
    if (!lama) return;
    bidang.forEach(function (k) {
      form.elements[k].value = lama[k];
      tandaiSalah(form.elements[k], '');
    });
    form.elements.aktif.checked = lama.aktif === true;
  }
  function isiPilihan(id) {
    pilih.innerHTML = daftarLokasiAbsensi().filter(function (pos) { return pos && pos.id; }).map(function (pos) {
      var label = pos.nama + ', ' + pos.proyek + (pos.aktif ? '' : ' · Nonaktif') + (pos.simulasi ? ' · Simulasi' : '');
      return '<option value="' + aman(pos.id) + '">' + aman(label) + '</option>';
    }).join('') || '<option value="">Belum ada lokasi</option>';
    if (id) pilih.value = id;
    isiLokasi();
  }

  isiPilihan();
  pilih.addEventListener('change', isiLokasi);
  pantauForm(form, aturanLokasiAbsensi);
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!lama || !cekForm(form, aturanLokasiAbsensi)) return;
    var baru = { aktif: form.elements.aktif.checked };
    bidang.forEach(function (k) { baru[k] = form.elements[k].value.trim(); });
    try {
      var hasil = simpanLokasiAbsensi(lama.id, lama, baru, sesi.id);
      if (!hasil.ok) { kabari(hasil.pesan); return; }
      isiPilihan(lama.id);
      kabari('Lokasi absensi disimpan.');
    } catch (err) {
      kabari(err.message, 'gagal');
    }
  });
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
