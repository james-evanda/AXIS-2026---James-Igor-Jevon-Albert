// Armada & kerusakan (admin)
var sesi = wajibLogin('admin');
if (sesi) {
  pasangAtasKantor('admin', 'armada');
  judulHalaman('Armada & kerusakan');
  tampilStatistikArmada();
}

function tampilStatistikArmada() {
  var unit = ambilData().unit;
  var jumlah = { siap: 0, diperbaiki: 0, rusak: 0, mati: 0 };
  unit.forEach(function (u) {
    if (Object.prototype.hasOwnProperty.call(jumlah, u.status)) jumlah[u.status]++;
  });
  Object.keys(jumlah).forEach(function (status) {
    el('armada' + status).textContent = jumlah[status];
  });
  el('armadakosong').hidden = unit.length > 0;
}
