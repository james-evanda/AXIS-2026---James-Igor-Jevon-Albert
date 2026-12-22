// gerakan yang tidak bisa dari css saja. halaman tetap jalan normal tanpa file ini
(function () {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !Element.prototype.animate) return;
  var HALUS = 'cubic-bezier(.2, .8, .2, 1)';

  document.addEventListener('DOMContentLoaded', function () {
    setTimeout(function () { document.body.classList.add('siap'); }, 1100);
    document.querySelectorAll('.daftarantrian').forEach(function (ul) { posisi.set(ul, catatPosisi(ul)); });
    new MutationObserver(lihatPerubahan).observe(document.body, { childList: true, subtree: true });
    window.addEventListener('resize', function () {
      document.querySelectorAll('.daftarantrian').forEach(function (ul) { posisi.set(ul, catatPosisi(ul)); });
    });
  });

  // ---------- daftar antrian ----------
  // daftar digambar ulang tiap ada keputusan. posisi lama diingat supaya
  // yang selesai bergeser keluar dan sisanya naik mengisi tempatnya
  var posisi = new WeakMap();
  function kunci(li) {
    var k = li.querySelector('.kategori'), h = li.querySelector('h3');
    return (k ? k.textContent : '') + '|' + (h ? h.textContent : '');
  }
  function catatPosisi(ul) {
    return Array.from(ul.children).filter(function (li) { return !li.classList.contains('hantu'); }).map(function (li) {
      return { kunci: kunci(li), li: li, atas: li.offsetTop - ul.offsetTop, tinggi: li.offsetHeight };
    });
  }
  function geserDaftar(ul) {
    var lama = posisi.get(ul) || [], baru = catatPosisi(ul);
    posisi.set(ul, baru);
    if (!lama.length || !baru.length || !lama[0].tinggi) return;
    baru.forEach(function (b) {
      var asal = lama.find(function (x) { return x.kunci === b.kunci; });
      if (!asal) b.li.animate([{ background: '#FFF3CC' }, { background: 'transparent' }], { duration: 1600, easing: 'ease-out' });
      else if (asal.atas !== b.atas) b.li.animate([{ transform: 'translateY(' + (asal.atas - b.atas) + 'px)' }, { transform: 'none' }], { duration: 320, delay: 170, fill: 'backwards', easing: HALUS });
    });
    lama.forEach(function (x) {
      if (baru.some(function (b) { return b.kunci === x.kunci; })) return;
      var hantu = bayangan(x.li);
      hantu.style.cssText = 'position:absolute;left:0;right:0;top:' + x.atas + 'px;height:' + x.tinggi + 'px;background:#fff';
      ul.style.position = 'relative';
      ul.appendChild(hantu);
      hantu.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(48px)' }], { duration: 200, easing: 'ease-out', fill: 'forwards' })
        .onfinish = function () { hantu.remove(); };
    });
  }

  // salinan yang cuma untuk dilihat: tanpa id, tidak bisa diklik atau dibaca pembaca layar
  function bayangan(asli) {
    var s = asli.cloneNode(true);
    [s].concat(Array.from(s.querySelectorAll('*'))).forEach(function (n) { n.removeAttribute('id'); n.removeAttribute('name'); });
    s.classList.add('hantu');
    s.inert = true;
    s.setAttribute('aria-hidden', 'true');
    return s;
  }

  function tutupHalus(modal) {
    if (document.getElementById('modal')) return;
    var s = bayangan(modal);
    s.style.pointerEvents = 'none';
    s.querySelectorAll('.latarmodal, .kotakmodal').forEach(function (n) { n.style.animation = 'none'; });
    document.body.appendChild(s);
    s.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, fill: 'forwards' }).onfinish = function () { s.remove(); };
  }

  function lihatPerubahan(daftar) {
    var ul = new Set();
    daftar.forEach(function (m) {
      var semua = Array.from(m.addedNodes).concat(Array.from(m.removedNodes));
      if (semua.length && semua.every(function (n) { return n.classList && n.classList.contains('hantu'); })) return;
      if (m.target.classList && m.target.classList.contains('daftarantrian')) ul.add(m.target);
      m.removedNodes.forEach(function (n) { if (n.id === 'modal') tutupHalus(n); });
    });
    ul.forEach(geserDaftar);
  }
})();
