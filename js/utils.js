/* utilities: DOM helpers, date & money format, icons, toast, modal, image compression */
(function () {
  'use strict';

  const U = {};
  /* Nama aplikasi: ganti di satu tempat ini saja */
  U.APP_NAME = '[Nama App]';

  /* ---------- HTML escaping ---------- */
  U.esc = function (v) {
    if (v === null || v === undefined) return '';
    return String(v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  U.$ = (sel, root) => (root || document).querySelector(sel);
  U.$$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  U.uid = (prefix) => (prefix || 'id') + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  /* ---------- Dates (local time, YYYY-MM-DD strings) ---------- */
  const pad = (n) => String(n).padStart(2, '0');
  U.pad = pad;
  U.toISO = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  U.parseISO = (s) => {
    const [y, m, d] = s.split('-').map(Number);
    return new Date(y, m - 1, d);
  };
  U.today = () => U.toISO(new Date());
  U.addDays = (iso, n) => {
    const d = U.parseISO(iso);
    d.setDate(d.getDate() + n);
    return U.toISO(d);
  };
  U.monthKey = (iso) => iso.slice(0, 7);
  U.daysInMonth = (mk) => {
    const [y, m] = mk.split('-').map(Number);
    return new Date(y, m, 0).getDate();
  };
  U.monthDates = (mk) => {
    const n = U.daysInMonth(mk);
    const out = [];
    for (let i = 1; i <= n; i++) out.push(mk + '-' + pad(i));
    return out;
  };
  U.addMonths = (mk, n) => {
    const [y, m] = mk.split('-').map(Number);
    const d = new Date(y, m - 1 + n, 1);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1);
  };
  U.dow = (iso) => U.parseISO(iso).getDay(); // 0 = Minggu
  U.isWeekend = (iso) => {
    const d = U.dow(iso);
    return d === 0 || d === 6;
  };
  U.diffDays = (a, b) => Math.round((U.parseISO(b) - U.parseISO(a)) / 86400000);
  U.daysBetween = (start, end) => {
    const out = [];
    let cur = start;
    while (cur <= end) {
      out.push(cur);
      cur = U.addDays(cur, 1);
    }
    return out;
  };

  const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const MONTHS_S = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const DAYS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const DAYS_S = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
  U.DAYS_S = DAYS_S;

  U.fmtDate = (iso) => {
    if (!iso) return '-';
    const d = U.parseISO(iso);
    return d.getDate() + ' ' + MONTHS_S[d.getMonth()] + ' ' + d.getFullYear();
  };
  U.fmtDateLong = (iso) => {
    const d = U.parseISO(iso);
    return DAYS[d.getDay()] + ', ' + d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear();
  };
  U.fmtMonth = (mk) => {
    const [y, m] = mk.split('-').map(Number);
    return MONTHS[m - 1] + ' ' + y;
  };
  U.fmtDateTime = (ts) => {
    if (!ts) return '-';
    const d = new Date(ts);
    return d.getDate() + ' ' + MONTHS_S[d.getMonth()] + ' ' + d.getFullYear() + ', ' + pad(d.getHours()) + '.' + pad(d.getMinutes());
  };
  U.nowTime = () => {
    const d = new Date();
    return pad(d.getHours()) + ':' + pad(d.getMinutes());
  };

  /* ---------- Money ---------- */
  U.rp = (n) => 'Rp' + Math.round(n || 0).toLocaleString('id-ID');
  U.num = (n) => Math.round(n || 0).toLocaleString('id-ID');

  /* ---------- Seeded PRNG (deterministic demo data) ---------- */
  U.rng = function (seed) {
    let s = seed >>> 0;
    return function () {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  /* ---------- Icons (Lucide, ISC License — inline subset) ---------- */
  const ICONS = {
    home: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
    clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    clipboard: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
    award: '<circle cx="12" cy="8" r="6"/><path d="M15.48 12.89 17 22l-5-3-5 3 1.52-9.11"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    wallet: '<path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4z"/>',
    wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
    alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
    menu: '<line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>',
    x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    chevronDown: '<polyline points="6 9 12 15 18 9"/>',
    chevronLeft: '<polyline points="15 18 9 12 15 6"/>',
    chevronRight: '<polyline points="9 18 15 12 9 6"/>',
    truck: '<path d="M10 17h4V5H2v12h3"/><path d="M20 17h2v-3.34a4 4 0 0 0-1.17-2.83L19 9h-5"/><path d="M14 17h1"/><circle cx="7.5" cy="17.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>',
    camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
    search: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
    chart: '<line x1="12" y1="20" x2="12" y2="10"/><line x1="18" y1="20" x2="18" y2="4"/><line x1="6" y1="20" x2="6" y2="16"/>',
    info: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>',
    checkCircle: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>',
    xCircle: '<circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>',
    refresh: '<polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>',
    send: '<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>',
    pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    briefcase: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
    plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
    eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
    hardhat: '<path d="M2 18a1 1 0 0 0 1 1h18a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1H3a1 1 0 0 0-1 1v2z"/><path d="M10 10V5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v5"/><path d="M4 15v-3a6 6 0 0 1 6-6"/><path d="M14 6a6 6 0 0 1 6 6v3"/>',
    gauge: '<path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>',
    play: '<polygon points="6 3 20 12 6 21 6 3"/>',
    flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/>',
    list: '<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>'
  };
  U.icon = function (name, size, extraClass) {
    const s = size || 20;
    return '<svg class="icon ' + (extraClass || '') + '" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + (ICONS[name] || '') + '</svg>';
  };

  /* ---------- Status badges ---------- */
  const BADGES = {
    hadir: ['success', 'Hadir'],
    terlambat: ['warning', 'Terlambat'],
    izin: ['izin', 'Izin'],
    sakit: ['sakit', 'Sakit'],
    alpha: ['danger', 'Alpa'],
    libur: ['muted', 'Libur'],
    belum: ['info', 'Belum absen'],
    terjadwal: ['info', 'Terjadwal'],
    nonaktif: ['muted', 'Tidak dijadwalkan'],
    pending: ['warning', 'Menunggu'],
    approved: ['success', 'Disetujui'],
    rejected: ['danger', 'Ditolak'],
    draft: ['muted', 'Draf'],
    valid: ['success', 'Berlaku'],
    expiring: ['warning', 'Segera habis'],
    expired: ['danger', 'Kedaluwarsa'],
    review: ['info', 'Sedang ditinjau'],
    operational: ['success', 'Operasional'],
    damaged: ['danger', 'Rusak'],
    maintenance: ['warning', 'Perbaikan'],
    inactive: ['muted', 'Nonaktif'],
    dilaporkan: ['danger', 'Dilaporkan'],
    diteruskan: ['warning', 'Menunggu Manajemen'],
    perbaikan: ['info', 'Dalam perbaikan'],
    verifikasi: ['warning', 'Menunggu verifikasi'],
    selesai: ['success', 'Selesai']
  };
  U.badge = function (key, labelOverride) {
    const b = BADGES[key] || ['muted', key];
    return '<span class="badge badge-' + b[0] + '"><span class="badge-dot" aria-hidden="true"></span>' + U.esc(labelOverride || b[1]) + '</span>';
  };
  U.badgeLabel = (key) => (BADGES[key] ? BADGES[key][1] : key);

  /* ---------- Toast (aria-live) ---------- */
  U.toast = function (msg, type) {
    const wrap = document.getElementById('toasts');
    if (!wrap) return;
    const t = document.createElement('div');
    const kind = type || 'success';
    const ic = kind === 'error' ? 'xCircle' : kind === 'warning' ? 'alert' : kind === 'info' ? 'info' : 'checkCircle';
    t.className = 'toast toast-' + kind;
    t.setAttribute('role', kind === 'error' ? 'alert' : 'status');
    t.innerHTML = U.icon(ic, 20) + '<span>' + U.esc(msg) + '</span>';
    wrap.appendChild(t);
    setTimeout(() => t.classList.add('toast-hide'), 3600);
    setTimeout(() => t.remove(), 4000);
  };

  /* ---------- Modal with focus trap ---------- */
  let lastFocus = null;
  U.openModal = function (opts) {
    U.closeModal(true);
    lastFocus = document.activeElement;
    const root = document.getElementById('modal-root');
    const size = opts.size ? ' modal-' + opts.size : '';
    root.innerHTML =
      '<div class="modal-overlay" data-close-modal></div>' +
      '<div class="modal' + size + '" role="dialog" aria-modal="true" aria-labelledby="modal-title">' +
      '<div class="modal-head"><h2 id="modal-title">' + U.esc(opts.title) + '</h2>' +
      '<button type="button" class="icon-btn" data-close-modal aria-label="Tutup dialog">' + U.icon('x') + '</button></div>' +
      '<div class="modal-body">' + opts.body + '</div>' +
      (opts.footer ? '<div class="modal-foot">' + opts.footer + '</div>' : '') +
      '</div>';
    root.hidden = false;
    document.body.classList.add('no-scroll');
    const modal = root.querySelector('.modal');
    const focusables = () => U.$$('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex="0"]', modal);
    root.onkeydown = function (e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        U.closeModal();
      } else if (e.key === 'Tab') {
        const f = focusables();
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    U.$$('[data-close-modal]', root).forEach((el) => el.addEventListener('click', () => U.closeModal()));
    const first = modal.querySelector('[autofocus]') || focusables()[1] || focusables()[0];
    if (first) first.focus();
    if (opts.onOpen) opts.onOpen(modal);
    return modal;
  };
  U.closeModal = function (silent) {
    const root = document.getElementById('modal-root');
    if (!root || root.hidden) return;
    root.hidden = true;
    root.innerHTML = '';
    root.onkeydown = null;
    document.body.classList.remove('no-scroll');
    if (!silent && lastFocus && document.body.contains(lastFocus)) lastFocus.focus();
  };

  /* Simple confirm dialog, optional required note */
  U.confirm = function (opts) {
    const noteField = opts.note
      ? '<div class="field"><label for="confirm-note">' + U.esc(opts.note.label) + (opts.note.required ? ' <span class="req" aria-hidden="true">*</span>' : '') + '</label>' +
        '<textarea id="confirm-note" rows="3" ' + (opts.note.required ? 'required aria-required="true"' : '') + ' aria-describedby="confirm-note-err" placeholder="' + U.esc(opts.note.placeholder || '') + '"></textarea>' +
        '<p class="field-error" id="confirm-note-err" role="alert"></p></div>'
      : '';
    U.openModal({
      title: opts.title,
      body: '<p class="text-secondary">' + opts.message + '</p>' + noteField,
      footer:
        '<button type="button" class="btn btn-secondary" data-close-modal>Batal</button>' +
        '<button type="button" class="btn ' + (opts.danger ? 'btn-danger' : 'btn-primary') + '" id="confirm-ok">' + U.esc(opts.okText || 'Ya, lanjutkan') + '</button>',
      onOpen: function (modal) {
        U.$('#confirm-ok', modal).addEventListener('click', function () {
          let note = '';
          if (opts.note) {
            const ta = U.$('#confirm-note', modal);
            note = ta.value.trim();
            if (opts.note.required && note.length < 5) {
              U.setError(ta, 'Wajib diisi, minimal 5 karakter.');
              ta.focus();
              return;
            }
          }
          U.closeModal();
          opts.onOk(note);
        });
      }
    });
  };

  /* ---------- Form validation helpers ---------- */
  U.setError = function (input, msg) {
    const ids = (input.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean);
    const errId = ids.find((i) => /-err$/.test(i)) || ids[0];
    const err = errId ? document.getElementById(errId) : null;
    const wrap = input.closest('.field');
    if (msg) {
      input.setAttribute('aria-invalid', 'true');
      if (wrap) wrap.classList.add('has-error');
      if (err) err.textContent = msg;
    } else {
      input.removeAttribute('aria-invalid');
      if (wrap) wrap.classList.remove('has-error');
      if (err) err.textContent = '';
    }
  };
  /* rules: { fieldName: (value, form) => errorMessage|'' } */
  U.validate = function (form, rules) {
    let firstBad = null;
    Object.keys(rules).forEach(function (name) {
      const input = form.elements[name];
      if (!input) return;
      const el = input.length && !input.tagName ? input[0] : input;
      const value = input.type === 'file' ? input.files : (input.value !== undefined ? input.value : '');
      const msg = rules[name](typeof value === 'string' ? value.trim() : value, form);
      U.setError(el, msg);
      if (msg && !firstBad) firstBad = el;
    });
    if (firstBad) {
      firstBad.focus();
      U.toast('Periksa kembali isian yang ditandai merah.', 'error');
      return false;
    }
    return true;
  };
  /* live re-validation on input */
  U.liveValidate = function (form, rules) {
    form.addEventListener('input', function (e) {
      const name = e.target.name;
      if (!name || !rules[name]) return;
      if (e.target.getAttribute('aria-invalid') !== 'true') return;
      const val = e.target.type === 'file' ? e.target.files : e.target.value.trim();
      U.setError(e.target, rules[name](val, form));
    });
    form.addEventListener('change', function (e) {
      const name = e.target.name;
      if (!name || !rules[name] || e.target.getAttribute('aria-invalid') !== 'true') return;
      const val = e.target.type === 'file' ? e.target.files : e.target.value.trim();
      U.setError(e.target, rules[name](val, form));
    });
  };

  /* ---------- Image compression (keeps localStorage small) ---------- */
  U.compressImage = function (file, maxSize, quality) {
    return new Promise(function (resolve, reject) {
      if (!file || !/^image\//.test(file.type)) {
        reject(new Error('File harus berupa gambar (JPG/PNG).'));
        return;
      }
      const reader = new FileReader();
      reader.onload = function () {
        const img = new Image();
        img.onload = function () {
          const max = maxSize || 640;
          let w = img.width, h = img.height;
          if (w > h && w > max) { h = Math.round(h * max / w); w = max; }
          else if (h >= w && h > max) { w = Math.round(w * max / h); h = max; }
          const c = document.createElement('canvas');
          c.width = w; c.height = h;
          c.getContext('2d').drawImage(img, 0, 0, w, h);
          resolve(c.toDataURL('image/jpeg', quality || 0.6));
        };
        img.onerror = () => reject(new Error('Gambar tidak dapat dibaca.'));
        img.src = reader.result;
      };
      reader.onerror = () => reject(new Error('Gagal membaca file.'));
      reader.readAsDataURL(file);
    });
  };

  /* Placeholder "photo" for seed data (inline SVG, no network) */
  U.placeholderImg = function (label, color) {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200"><rect width="320" height="200" fill="' + (color || '#DBEAFE') + '"/>' +
      '<text x="160" y="105" font-family="Inter,Arial" font-size="16" fill="#1E293B" text-anchor="middle">' + U.esc(label) + '</text></svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  };

  U.initials = (name) => name.split(' ').filter(Boolean).slice(0, 2).map((s) => s[0]).join('').toUpperCase();

  /* Responsive table helper: cols [{label, cls}], rows [[cellHTML...]] */
  U.table = function (cols, rows, opts) {
    opts = opts || {};
    if (!rows.length) {
      return '<div class="empty-state">' + U.icon(opts.emptyIcon || 'list', 32) + '<p>' + U.esc(opts.empty || 'Belum ada data.') + '</p></div>';
    }
    let h = '<div class="table-wrap' + (opts.stack === false ? '' : ' table-stack') + '"><table class="table">';
    if (opts.caption) h += '<caption class="sr-only">' + U.esc(opts.caption) + '</caption>';
    h += '<thead><tr>' + cols.map((c) => '<th scope="col" class="' + (c.cls || '') + '">' + U.esc(c.label) + '</th>').join('') + '</tr></thead><tbody>';
    rows.forEach(function (r) {
      h += '<tr>' + r.map((cell, i) => '<td data-label="' + U.esc(cols[i].label) + '" class="' + (cols[i].cls || '') + '">' + (cell === '' || cell === null || cell === undefined ? '-' : cell) + '</td>').join('') + '</tr>';
    });
    return h + '</tbody></table></div>';
  };

  window.U = U;
})();
