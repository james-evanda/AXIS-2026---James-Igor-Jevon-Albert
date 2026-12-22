// excavator di halaman login. lengannya mengikuti kursor, diklik = menggali
(function () {
  var svg = document.getElementById('excavator');
  if (!svg) return;
  var ENGSEL = { x: 196, y: 178 }, PANJANG_BOOM = 158, PANJANG_STICK = 112, TANAH = 262;
  var boom = svg.querySelector('#boom'), stick = svg.querySelector('#stick'), bucket = svg.querySelector('#bucket');
  var isi = svg.querySelector('#isibucket'), silinder = svg.querySelector('#silinder'), silinder2 = svg.querySelector('#silinder2');
  var DIAM = { x: 392, y: 196, tekuk: 35, isi: 0 };
  var kini = Object.assign({}, DIAM), tuju = Object.assign({}, DIAM), urutan = [], jalan = false, terakhir = 0;

  function titik(asal, sudut, x, y) {
    return { x: asal.x + x * Math.cos(sudut) - y * Math.sin(sudut), y: asal.y + x * Math.sin(sudut) + y * Math.cos(sudut) };
  }
  function putar(node, p, sudut) { node.setAttribute('transform', 'translate(' + p.x.toFixed(1) + ' ' + p.y.toFixed(1) + ') rotate(' + (sudut * 180 / Math.PI).toFixed(1) + ')'); }
  function garis(node, a, b) { node.setAttribute('x1', a.x); node.setAttribute('y1', a.y); node.setAttribute('x2', b.x); node.setAttribute('y2', b.y); }

  // dua ruas lengan dihitung dari posisi ujungnya (aturan cosinus)
  function gambar() {
    var dx = kini.x - ENGSEL.x, dy = kini.y - ENGSEL.y;
    var jarak = Math.max(90, Math.min(PANJANG_BOOM + PANJANG_STICK - 6, Math.hypot(dx, dy)));
    var arah = Math.atan2(dy, dx);
    var sudutBoom = arah - Math.acos((PANJANG_BOOM * PANJANG_BOOM + jarak * jarak - PANJANG_STICK * PANJANG_STICK) / (2 * PANJANG_BOOM * jarak));
    var siku = titik(ENGSEL, sudutBoom, PANJANG_BOOM, 0);
    var ujung = titik(ENGSEL, arah, jarak, 0);
    var sudutStick = Math.atan2(ujung.y - siku.y, ujung.x - siku.x);
    putar(boom, ENGSEL, sudutBoom);
    putar(stick, siku, sudutStick);
    putar(bucket, ujung, sudutStick + kini.tekuk * Math.PI / 180);
    garis(silinder, { x: 214, y: 204 }, titik(ENGSEL, sudutBoom, 82, -22));
    garis(silinder2, titik(ENGSEL, sudutBoom, 88, -44), titik(siku, sudutStick, -20, -6));
    isi.style.opacity = kini.isi;
  }

  function langkah(waktu) {
    var dt = Math.min(40, waktu - terakhir) / 1000;
    terakhir = waktu;
    var k = 1 - Math.exp(-dt * (urutan.length ? 7 : 5)), sisa = 0;
    ['x', 'y', 'tekuk', 'isi'].forEach(function (n) {
      var beda = tuju[n] - kini[n];
      kini[n] += beda * k;
      sisa = Math.max(sisa, Math.abs(beda) * (n === 'isi' ? 40 : 1));
    });
    gambar();
    if (sisa < 4 && urutan.length) { tuju = Object.assign({}, tuju, urutan.shift()); sisa = 99; }
    if (sisa < .2) { jalan = false; return; }
    requestAnimationFrame(langkah);
  }
  function mulai() {
    if (jalan) return;
    jalan = true;
    terakhir = performance.now();
    requestAnimationFrame(langkah);
  }

  function gali() {
    if (urutan.length) return;
    tuju = { x: 444, y: 200, tekuk: 0, isi: 0 };
    urutan = [{ x: 420, y: TANAH - 40, tekuk: 25 }, { x: 360, y: TANAH - 36, tekuk: 75, isi: 1 }, { x: 350, y: 175, tekuk: 95 }, { x: 430, y: 150, tekuk: 95 }, { x: 440, y: 158, tekuk: 5, isi: 0 }, DIAM];
    mulai();
  }

  gambar();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  svg.classList.add('bisagerak');
  window.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse' || urutan.length) return;
    var r = svg.getBoundingClientRect(), skala = 560 / r.width;
    // kursor jauh di luar gambar tetap diikuti, tapi bucket tidak menembus tanah
    tuju.x = Math.max(330, Math.min(452, (e.clientX - r.left) * skala));
    tuju.y = Math.max(120, Math.min(TANAH - 46, (e.clientY - r.top) * skala));
    tuju.tekuk = 35; tuju.isi = 0;
    mulai();
  });
  svg.addEventListener('click', gali);
  setTimeout(gali, 500);
})();
