// ubah satu sel jadwal lewat dialog: kerja dengan unit, cadangan, atau libur

var selDiubah = null;

function bukaUbahSel(opId, tgl) {
  var op = cariOperator(opId), sekarang = selJadwal(opId, tgl);
  var d = ambilData(), kendala = kendalaSertifikasiJadwal(d, op, tgl);
  var pilihan = kendala ? { tersedia: [], kendala: [kendala] } :
    pilihUnitBersertifikasi(d, op, tgl, kandidatUnitJadwal(opId, tgl));
  var unit = pilihan.tersedia;
  selDiubah = { opId: opId, tgl: tgl };
  var pilihanUnit = unit.map(function (u) {
    return '<option value="' + u.id + '"' + (u.id === sekarang ? ' selected' : '') + '>' + u.id + ' · ' + aman(u.model) + '</option>';
  }).join('');
  var mode = sekarang === 'L' ? 'L' : sekarang === 'C' ? 'C' : sekarang === 'X' ? '' : 'unit';
  var isi =
    '<p class="teksbantu"><b>' + aman(op.nama) + '</b> · ' + aman(namaJenis(op.jenis)) + '<br>' +
    aman(labelPosisiKerja(profilPosisiKerja(op, d))) + '<br>' + aman(tglPanjang(tgl)) + '</p>' +
    '<fieldset class="pilihansel" style="margin-top:16px"><legend class="sembunyi">Jadwal baru</legend>' +
    '<label><input type="radio" name="jenissel" value="unit"' + (mode === 'unit' ? ' checked' : '') + (unit.length ? '' : ' disabled') + '> Kerja dengan unit</label>' +
    (unit.length ? '<select id="unitsel" aria-label="Pilih unit">' + pilihanUnit + '</select>' : '') +
    (pilihan.kendala.length ? '<ul class="petunjuk">' + pilihan.kendala.map(function (pesan) { return '<li>' + aman(pesan) + '</li>'; }).join('') + '</ul>' :
      !unit.length ? '<p class="petunjuk">Tidak ada unit ' + aman(namaJenis(op.jenis)) + ' yang kosong di tanggal ini.</p>' : '') +
    '<label><input type="radio" name="jenissel" value="C"' + (mode === 'C' ? ' checked' : '') + (kendala ? ' disabled' : '') + '> Cadangan (masuk, belum pegang unit)</label>' +
    '<label><input type="radio" name="jenissel" value="L"' + (mode === 'L' ? ' checked' : '') + '> Libur</label>' +
    '</fieldset><div class="isian"><label><input type="checkbox" id="lembursel"' +
    (jadwalLembur(d, opId, tgl) ? ' checked' : '') + '> Jadwalkan shift lembur</label>' +
    '<p class="petunjuk">Berlaku untuk shift kerja atau cadangan dengan kehadiran tercatat.</p></div>';
  bukaModal('Ubah jadwal', isi,
    '<button type="button" class="tombol kedua" onclick="tutupModal()">Batal</button>' +
    '<button type="button" class="tombol utama" onclick="simpanUbahSel()">Simpan</button>');
  var lembur = el('lembursel');
  lembur.disabled = mode === 'L' || !!kendala;
  document.querySelectorAll('input[name=jenissel]').forEach(function (input) {
    input.addEventListener('change', function () { lembur.disabled = input.value === 'L'; });
  });
}

function simpanUbahSel() {
  var pilih = document.querySelector('input[name=jenissel]:checked');
  if (!pilih || pilih.disabled) { kabari('Pilih jadwal yang tersedia.', 'gagal'); return; }
  var nilai = pilih.value === 'unit' ? el('unitsel').value : pilih.value;
  var hasil = ubahSelJadwal(selDiubah.opId, selDiubah.tgl, nilai, ambilData().akun.admin.nama, el('lembursel').checked);
  if (!hasil.ok) { kabari(hasil.pesan, 'gagal'); return; }
  var simpan = selDiubah;
  tutupModal(true);
  kabari('Jadwal ' + cariOperator(simpan.opId).nama + ' ' + tglPendek(simpan.tgl) + ' diubah.');
  tampilHalamanJadwal();
  // balikin fokus ke sel yang tadi diklik
  var tombol = document.querySelector('.seljadwal[data-op="' + simpan.opId + '"][data-tgl="' + simpan.tgl + '"]');
  if (tombol) tombol.focus();
}
