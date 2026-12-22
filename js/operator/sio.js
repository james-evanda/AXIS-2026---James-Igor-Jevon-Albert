// Sertifikat SIO (operator)
var sesi = wajibLogin('operator');
var tampilDokumenSertifikasi;
if (sesi) {
  pasangAtasOperator('sio');
  judulHalaman('Sertifikasi');
  tampilDokumenSertifikasi = pasangDokumenKepatuhan(sesi);
  pasangFormSIO();
  tampilHalamanSIO();
}

function tampilPeringatan(op, info, ajuan) {
  var kotak = el('peringatansio'), isi = '', warna = '';
  if (ajuan && ajuan.status === 'menunggu') {
    warna = 'biru';
    isi = '<b>SIO baru sedang ditinjau Admin</b>Dikirim ' + tglLengkap(keISO(new Date(ajuan.dibuat))) + '. Kamu akan dijadwalkan lagi setelah diverifikasi.';
    if (info.status === 'habis') isi = '<b>SIO kamu sudah habis</b>SIO baru sedang ditinjau Admin. Sampai diverifikasi, kamu belum bisa dijadwalkan.';
  } else if (info.status === 'habis') {
    warna = 'merah';
    isi = '<b>SIO kamu sudah habis sejak ' + tglPendek(info.sampai) + '</b>Kamu tidak dijadwalkan sampai SIO baru diunggah dan diverifikasi Admin.';
  } else if (info.status === 'segera') {
    warna = 'kuning';
    isi = 'SIO kamu habis ' + tglPendek(info.sampai) + '. Lewat dari itu, kamu tidak bisa dijadwalkan.';
  }
  if (ajuan && ajuan.status === 'ditolak' && info.status !== 'berlaku') {
    warna = 'merah';
    isi = '<b>SIO baru ditolak Admin</b>Alasan: ' + aman(ajuan.catatan) + ' Perbaiki lalu unggah lagi.';
  }
  kotak.hidden = !isi;
  kotak.innerHTML = isi ? '<div class="catatan ' + warna + '">' + ikon(warna === 'biru' ? 'info' : 'awas', 18) + '<p>' + isi + '</p></div>' : '';
}

function tampilKartuSIO(info) {
  // status SIO yang dipegang sekarang, terlepas dari ajuan yang lagi ditinjau
  var batas = ambilData().kebijakan.peringatanSIO;
  el('statussio').innerHTML = pill(info.sisa < 0 ? 'habis' : info.sisa <= batas ? 'segera' : 'berlaku');
  el('nomorsio').textContent = info.nomor;
  el('jenissio').textContent = info.jenis;
  el('sampaisio').textContent = tglLengkap(info.sampai);
  var sisa = el('sisasio');
  sisa.textContent = teksSisa(info.sisa);
  sisa.className = info.sisa < 0 ? 'merah' : info.sisa <= batas ? 'kuning' : '';
}

function tampilLangkahSIO(ajuan) {
  var menunggu = ajuan && ajuan.status === 'menunggu';
  el('langkahsio').innerHTML = ambilData().langkahSIO.map(function (l, i) {
    // langkah 1-4 dianggap beres kalau SIO baru sudah dikirim
    var lewat = menunggu && i < 4;
    return '<li class="' + (lewat ? 'lewat' : '') + '"><span aria-hidden="true">' + (lewat ? '✓' : i + 1) + '</span><p>' + (lewat ? '<span class="sembunyi">Selesai: </span>' : '') + aman(l) + '</p></li>';
  }).join('');
}

function tampilAjuan(ajuan) {
  var menunggu = ajuan && ajuan.status === 'menunggu';
  el('kartuunggah').hidden = menunggu;
  el('bawahsio').hidden = menunggu;
  el('kartuditinjau').hidden = !menunggu;
  if (!menunggu) return;
  el('pillditinjau').innerHTML = pill('ditinjau');
  el('isiditinjau').innerHTML =
    '<img src="' + ajuan.foto + '" alt="Foto SIO baru yang kamu kirim">' +
    '<ul class="daftar" style="margin:0 -18px">' +
    '<li><span>Nomor</span><b class="mono">' + aman(ajuan.nomor) + '</b></li>' +
    '<li><span>Berlaku sampai</span><b>' + aman(tglLengkap(ajuan.sampai)) + '</b></li>' +
    '<li><span>Dikirim</span><b>' + aman(tglLengkap(keISO(new Date(ajuan.dibuat)))) + '</b></li></ul>';
}

function tampilHalamanSIO() {
  var op = cariOperator(sesi.id), info = infoSIO(op), ajuan = ajuanTerakhir(op.id);
  tampilPeringatan(op, info, ajuan);
  tampilKartuSIO(info);
  tampilLangkahSIO(ajuan);
  tampilAjuan(ajuan);
  tampilDokumenSertifikasi();
}
