var petaAbsen, cakupanPetaAbsen, ubinPetaAbsen;

function tampilPetaAbsen(lokasi, posisi) {
  var wadah = el('petalokasiabsen'), status = el('statuspetalokasi');
  var legenda = el('legendapetalokasi'), ringkasan = el('ringkasanpetalokasi');
  var tersedia = lokasi && validasiGeofenceAbsensi(lokasi, lokasi).layak;
  var tampil = tersedia && typeof L !== 'undefined';
  wadah.hidden = legenda.hidden = !tampil;
  ringkasan.textContent = tersedia ? lokasi.nama + ', ' + lokasi.proyek + ' · radius ' +
    angka(lokasi.radiusMeter) + ' m' + (lokasi.simulasi ? ' · lokasi simulasi' : '') : 'Pos kumpul aktif tidak tersedia.';
  if (!tampil) {
    status.textContent = tersedia ? 'Peta tidak dapat dimuat. Hasil pemeriksaan tetap tersedia sebagai teks.' : '';
    return;
  }

  if (!petaAbsen) {
    petaAbsen = L.map(wadah, { scrollWheelZoom: false, maxZoom: 19 });
    cakupanPetaAbsen = L.layerGroup().addTo(petaAbsen);
  }
  petaAbsen.invalidateSize({ pan: false });
  cakupanPetaAbsen.clearLayers();
  var css = getComputedStyle(wadah);
  var biru = css.getPropertyValue('--biru').trim(), hijau = css.getPropertyValue('--hijau').trim();
  var pusat = [lokasi.lintang, lokasi.bujur];
  var lingkaran = L.circle(pusat, { radius: lokasi.radiusMeter, color: biru }).addTo(cakupanPetaAbsen);
  L.circleMarker(pusat, { radius: 5, color: '#fff', fillColor: biru, fillOpacity: 1 })
    .addTo(cakupanPetaAbsen).bindTooltip('Pos kumpul');

  var batas = lingkaran.getBounds();
  if (koordinatAbsensiValid(posisi)) {
    var titik = [posisi.lintang, posisi.bujur];
    L.circleMarker(titik, { radius: 7, color: '#fff', fillColor: hijau, fillOpacity: 1 })
      .addTo(cakupanPetaAbsen).bindTooltip('Posisi kamu');
    batas.extend(titik);
  }
  if (ubinPetaAbsen) ubinPetaAbsen.remove();
  status.textContent = '';
  // batasi permintaan ubin ke sekitar pos kumpul
  ubinPetaAbsen = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    bounds: lingkaran.getBounds().pad(2),
    noWrap: true,
    attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  }).on('tileerror', function () {
    status.textContent = 'Peta dasar tidak tersedia. Titik dan lingkaran jangkauan tetap ditampilkan.';
  }).addTo(petaAbsen);
  petaAbsen.fitBounds(batas, { padding: [20, 20], maxZoom: 17 });
}
