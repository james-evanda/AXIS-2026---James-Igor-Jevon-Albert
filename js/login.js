// halaman login

// kalau sudah login, langsung ke halamannya
var sesiLama = ambilSesi();
if (sesiLama) location.href = halamanAwal(sesiLama.peran);

el('namaapp').textContent = NAMA_APP;
el('namaapp2').textContent = NAMA_APP;
el('ikon1').innerHTML = ikon('kamera', 16);
el('ikon2').innerHTML = ikon('sertif', 16);
el('ikon3').innerHTML = ikon('dompet', 16);

// angka ringkas di kiri
var d = dataKontrak(); // sekalian menyiapkan akun partner
el('jmlOperator').textContent = d.operator.length;
el('jmlUnit').textContent = d.unit.length;
el('jmlSiap').textContent = d.unit.filter(function (u) { return u.status === 'siap'; }).length;
el('jmlJadwal').textContent = d.operator.filter(function (o) { return apakahKerja(selJadwal(o.id, hariIni())); }).length;

var form = el('formlogin');
var aturan = {
  idpengguna: function (v) { return v ? '' : 'Isi ID pengguna dulu.'; },
  sandi: function (v) { return v ? '' : 'Isi kata sandi dulu.'; }
};
pantauForm(form, aturan);

form.addEventListener('submit', function (e) {
  e.preventDefault();
  if (!cekForm(form, aturan)) return;
  var hasil = cekLogin(form.idpengguna.value, form.sandi.value);
  if (!hasil.ok) {
    var input = hasil.field === 'id' ? form.idpengguna : form.sandi;
    tandaiSalah(input, hasil.pesan);
    input.focus();
    return;
  }
  simpanSesi(hasil.sesi);
  location.href = halamanAwal(hasil.sesi.peran);
});

// tombol coba cepat: isi otomatis biar juri ga perlu ngetik
function isiDemo(id) {
  form.idpengguna.value = id;
  form.sandi.value = SANDI_DEMO;
  tandaiSalah(form.idpengguna, '');
  tandaiSalah(form.sandi, '');
  form.querySelector('button[type=submit]').focus();
}
