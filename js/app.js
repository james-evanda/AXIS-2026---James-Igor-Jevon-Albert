/* app shell: hash router, layout (navbar + sidebar), login, notifications, charts */
(function () {
  'use strict';
  const S = Store;

  const NAV = {
    pekerja: [
      { path: 'beranda', label: 'Beranda', icon: 'home' },
      { path: 'absen', label: 'Absensi', icon: 'clock' },
      { path: 'kerja', label: 'Laporan Kerja Alat', icon: 'clipboard' },
      { path: 'izin', label: 'Izin & Sakit', icon: 'file' },
      { path: 'jadwal', label: 'Jadwal Saya', icon: 'calendar' },
      { path: 'sertifikat', label: 'Sertifikat SIO', icon: 'award' }
    ],
    admin: [
      { path: 'dashboard', label: 'Dashboard', icon: 'chart' },
      { path: 'jadwal', label: 'Penjadwalan', icon: 'calendar' },
      { path: 'izin', label: 'Persetujuan Izin', icon: 'file', count: () => S.db.leaves.filter((l) => l.status === 'pending').length },
      { path: 'absensi', label: 'Rekap Absensi', icon: 'users' },
      { path: 'gaji', label: 'Penggajian', icon: 'wallet' },
      { path: 'sertifikat', label: 'Sertifikat SIO', icon: 'award', count: () => S.db.certRequests.filter((r) => r.status === 'pending').length },
      { path: 'alat', label: 'Alat & Kerusakan', icon: 'wrench', count: () => S.db.damage.filter((d) => d.status === 'dilaporkan' || d.status === 'perbaikan').length }
    ],
    manajemen: [
      { path: 'dashboard', label: 'Dashboard', icon: 'chart' },
      { path: 'gaji', label: 'Persetujuan Gaji', icon: 'wallet', count: () => S.db.payrolls.filter((p) => p.status === 'pending').length },
      { path: 'kerusakan', label: 'Kerusakan Alat', icon: 'wrench', count: () => S.db.damage.filter((d) => d.status === 'diteruskan' || d.status === 'verifikasi').length },
      { path: 'absensi', label: 'Ringkasan Absensi', icon: 'users' },
      { path: 'pengaturan', label: 'Pengaturan Kebijakan', icon: 'settings' }
    ]
  };
  const ROLE_LABEL = { pekerja: 'Operator Alat Berat', admin: 'Admin Operasional', manajemen: 'Manajemen' };
  const HOME = { pekerja: 'beranda', admin: 'dashboard', manajemen: 'dashboard' };

  const App = { session: null };

  App.me = function () {
    const s = App.session;
    if (!s) return null;
    if (s.role === 'pekerja') {
      const w = S.worker(s.workerId);
      return { name: w.name, title: ROLE_LABEL.pekerja + ' · ' + S.typeName(w.type), worker: w };
    }
    return S.db.users[s.role];
  };

  /* ---------- Notifications (derived from data, per role) ---------- */
  function notifications(role) {
    const db = S.db, out = [];
    if (role === 'pekerja') {
      const w = S.worker(App.session.workerId);
      const cs = S.certStatus(w);
      if (cs === 'expiring') out.push({ lvl: 'warn', icon: 'alert', title: 'SIO segera habis', text: 'Berlaku sampai ' + U.fmtDate(w.sio.expiry) + '. Segera perbarui.', link: '#/pekerja/sertifikat' });
      if (cs === 'expired') out.push({ lvl: 'danger', icon: 'alert', title: 'SIO kedaluwarsa', text: 'Anda tidak dapat dijadwalkan sampai SIO diperbarui.', link: '#/pekerja/sertifikat' });
      db.leaves.filter((l) => l.workerId === w.id && l.status !== 'pending' && l.decidedAt).slice(0, 3).forEach(function (l) {
        out.push({ lvl: l.status === 'approved' ? 'info' : 'danger', icon: 'file', title: 'Izin ' + U.badgeLabel(l.status).toLowerCase(), text: U.fmtDate(l.start) + (l.days > 1 ? ' – ' + U.fmtDate(l.end) : ''), link: '#/pekerja/izin' });
      });
      if (S.dayStatus(w.id, U.today()) === 'belum') out.unshift({ lvl: 'info', icon: 'clock', title: 'Anda belum absen hari ini', text: 'Absen di titik kumpul sebelum berangkat ke lokasi.', link: '#/pekerja/absen' });
    } else if (role === 'admin') {
      const lv = db.leaves.filter((l) => l.status === 'pending').length;
      if (lv) out.push({ lvl: 'warn', icon: 'file', title: lv + ' pengajuan izin menunggu', text: 'Tinjau dan setujui / tolak.', link: '#/admin/izin' });
      const dm = db.damage.filter((d) => d.status === 'dilaporkan').length;
      if (dm) out.push({ lvl: 'danger', icon: 'wrench', title: dm + ' laporan kerusakan baru', text: 'Teruskan ke Manajemen.', link: '#/admin/alat' });
      const rp = db.damage.filter((d) => d.status === 'perbaikan').length;
      if (rp) out.push({ lvl: 'info', icon: 'wrench', title: rp + ' unit dalam perbaikan', text: 'Tandai selesai setelah diperbaiki.', link: '#/admin/alat' });
      const cr = db.certRequests.filter((r) => r.status === 'pending').length;
      if (cr) out.push({ lvl: 'info', icon: 'award', title: cr + ' pembaruan SIO', text: 'Verifikasi dokumen sertifikat.', link: '#/admin/sertifikat' });
      const ex = db.workers.filter((w) => S.certStatus(w) === 'expiring' || S.certStatus(w) === 'expired').length;
      if (ex) out.push({ lvl: 'warn', icon: 'alert', title: ex + ' SIO perlu perhatian', text: 'Segera habis / kedaluwarsa.', link: '#/admin/sertifikat' });
      db.payrolls.filter((p) => p.status === 'rejected').forEach((p) => out.push({ lvl: 'danger', icon: 'wallet', title: 'Gaji ' + U.fmtMonth(p.period) + ' ditolak', text: p.note, link: '#/admin/gaji' }));
    } else {
      const pg = db.payrolls.filter((p) => p.status === 'pending');
      pg.forEach((p) => out.push({ lvl: 'warn', icon: 'wallet', title: 'Gaji ' + U.fmtMonth(p.period) + ' menunggu persetujuan', text: U.rp(p.total) + ' · ' + p.lines.length + ' operator', link: '#/manajemen/gaji' }));
      const fw = db.damage.filter((d) => d.status === 'diteruskan').length;
      if (fw) out.push({ lvl: 'danger', icon: 'wrench', title: fw + ' kerusakan perlu keputusan', text: 'Perintahkan perbaikan ke Admin.', link: '#/manajemen/kerusakan' });
      const vf = db.damage.filter((d) => d.status === 'verifikasi').length;
      if (vf) out.push({ lvl: 'info', icon: 'checkCircle', title: vf + ' perbaikan menunggu verifikasi', text: 'Setujui hasil perbaikan.', link: '#/manajemen/kerusakan' });
    }
    return out;
  }

  /* ---------- Layout ---------- */
  function renderShell(role, active) {
    const me = App.me();
    const notes = notifications(role);
    const nav = NAV[role].map(function (n) {
      const c = n.count ? n.count() : 0;
      const isActive = n.path === active;
      return '<li><a class="nav-link" href="#/' + role + '/' + n.path + '"' + (isActive ? ' aria-current="page"' : '') + ' title="' + U.esc(n.label) + '">' +
        U.icon(n.icon) + '<span class="nav-label">' + U.esc(n.label) + '</span>' + (c ? '<span class="nav-count" aria-label="' + c + ' perlu tindakan">' + c + '</span>' : '') + '</a></li>';
    }).join('');
    const notifList = notes.length
      ? notes.map((n) => '<a class="notif-item" href="' + n.link + '"><span class="notif-ic ' + (n.lvl === 'warn' ? 'warn' : n.lvl === 'danger' ? 'danger' : '') + '">' + U.icon(n.icon, 16) + '</span><span><strong>' + U.esc(n.title) + '</strong><span>' + U.esc(n.text || '') + '</span></span></a>').join('')
      : '<p class="caption" style="padding:12px 10px">Tidak ada notifikasi baru.</p>';

    return '' +
      '<a class="skip-link" href="#main-content">Lewati ke konten utama</a>' +
      '<div class="app' + (localStorage.getItem('albera:collapsed') === '1' ? ' collapsed' : '') + '" id="app-shell">' +
      '<header class="navbar">' +
      '<button type="button" class="icon-btn" id="sidebar-toggle" aria-label="Buka/tutup menu navigasi" aria-controls="sidebar" aria-expanded="false">' + U.icon('menu') + '</button>' +
      '<a class="brand" href="#/' + role + '/' + HOME[role] + '"><span class="brand-mark">' + U.icon('hardhat', 18) + '</span><span>' + U.esc(U.APP_NAME) + '<small>Manajemen Operator Alat Berat</small></span></a>' +
      '<span class="nav-spacer"></span>' +
      '<span class="role-pill">' + U.esc(ROLE_LABEL[role]) + '</span>' +
      '<div class="dropdown">' +
      '<button type="button" class="icon-btn" id="notif-btn" aria-haspopup="true" aria-expanded="false" aria-controls="notif-menu" aria-label="Notifikasi, ' + notes.length + ' item">' + U.icon('bell') + (notes.length ? '<span class="notif-badge" aria-hidden="true">' + notes.length + '</span>' : '') + '</button>' +
      '<div class="dropdown-menu notif-menu" id="notif-menu" hidden><div class="menu-head">Notifikasi</div>' + notifList + '</div></div>' +
      '<div class="dropdown">' +
      '<button type="button" class="profile-btn" id="profile-btn" aria-haspopup="true" aria-expanded="false" aria-controls="profile-menu"><span class="avatar">' + U.initials(me.name) + '</span><span class="profile-name">' + U.esc(me.name) + '<small>' + U.esc(me.title) + '</small></span>' + U.icon('chevronDown', 16) + '</button>' +
      '<div class="dropdown-menu" id="profile-menu" hidden>' +
      '<div class="menu-head">Akun demo</div>' +
      '<button type="button" class="menu-item" data-action="switch-role">' + U.icon('users', 18) + 'Ganti peran / akun</button>' +
      '<button type="button" class="menu-item" data-action="reset-demo">' + U.icon('refresh', 18) + 'Reset data demo</button>' +
      '<button type="button" class="menu-item" data-action="logout">' + U.icon('logout', 18) + 'Keluar</button>' +
      '</div></div>' +
      '</header>' +
      '<nav class="sidebar" id="sidebar" aria-label="Navigasi utama">' +
      '<div class="sidebar-section">Menu ' + U.esc(ROLE_LABEL[role]) + '</div><ul>' + nav + '</ul><hr>' +
      '<button type="button" class="nav-link" id="collapse-btn" style="width:100%;background:none;border:0;cursor:pointer;font:inherit" aria-label="Ciutkan sidebar">' + U.icon('chevronLeft') + '<span class="nav-label">Ciutkan menu</span></button>' +
      '<p class="sidebar-foot">' + U.esc(U.fmtDateLong(U.today())) + '</p>' +
      '</nav>' +
      '<div class="scrim" data-action="close-sidebar"></div>' +
      '<main class="main" id="main-content" tabindex="-1"><div class="page" id="page"></div></main>' +
      '</div>';
  }

  function bindShell() {
    const shell = document.getElementById('app-shell');
    const toggle = document.getElementById('sidebar-toggle');
    toggle.addEventListener('click', function () {
      if (window.innerWidth < 1024) {
        const open = shell.classList.toggle('sidebar-open');
        toggle.setAttribute('aria-expanded', String(open));
        if (open) { const a = U.$('.sidebar .nav-link'); if (a) a.focus(); }
      } else {
        const c = shell.classList.toggle('collapsed');
        try { localStorage.setItem('albera:collapsed', c ? '1' : '0'); } catch (e) { /* ignore */ }
      }
    });
    document.getElementById('collapse-btn').addEventListener('click', function () {
      if (window.innerWidth < 1024) { shell.classList.remove('sidebar-open'); return; }
      const c = shell.classList.toggle('collapsed');
      try { localStorage.setItem('albera:collapsed', c ? '1' : '0'); } catch (e) { /* ignore */ }
    });
    U.$$('[data-action="close-sidebar"]').forEach((el) => el.addEventListener('click', () => { shell.classList.remove('sidebar-open'); toggle.setAttribute('aria-expanded', 'false'); }));

    // dropdowns
    [['notif-btn', 'notif-menu'], ['profile-btn', 'profile-menu']].forEach(function (pair) {
      const btn = document.getElementById(pair[0]);
      const menu = document.getElementById(pair[1]);
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        const willOpen = menu.hidden;
        closeMenus();
        menu.hidden = !willOpen;
        btn.setAttribute('aria-expanded', String(willOpen));
        if (willOpen) { const f = menu.querySelector('a,button'); if (f) f.focus(); }
      });
      menu.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') { closeMenus(); btn.focus(); }
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault();
          const items = U.$$('a,button', menu);
          const i = items.indexOf(document.activeElement);
          const next = e.key === 'ArrowDown' ? (i + 1) % items.length : (i - 1 + items.length) % items.length;
          items[next].focus();
        }
      });
    });
    U.$$('[data-action="logout"]').forEach((b) => b.addEventListener('click', () => { S.setSession(null); App.session = null; location.hash = '#/login'; U.toast('Anda telah keluar.', 'info'); }));
    U.$$('[data-action="switch-role"]').forEach((b) => b.addEventListener('click', () => { S.setSession(null); App.session = null; location.hash = '#/login'; }));
    U.$$('[data-action="reset-demo"]').forEach((b) => b.addEventListener('click', () => {
      closeMenus();
      U.confirm({ title: 'Reset data demo?', message: 'Semua perubahan akan dihapus dan data contoh 50 operator dibuat ulang.', okText: 'Reset data', danger: true, onOk: function () { S.reset(); App.render(); U.toast('Data demo berhasil direset.'); } });
    }));
  }
  function closeMenus() {
    U.$$('.dropdown-menu').forEach((m) => { m.hidden = true; });
    U.$$('#notif-btn,#profile-btn').forEach((b) => b.setAttribute('aria-expanded', 'false'));
  }
  document.addEventListener('click', function (e) { if (!e.target.closest('.dropdown')) closeMenus(); });

  /* ---------- Login (simulated, demo) ---------- */
  function renderLogin() {
    const opts = S.db.workers.map((w) => '<option value="' + w.id + '">' + U.esc(w.name) + ' — ' + w.id + ' (' + S.typeName(w.type) + ')</option>').join('');
    document.title = 'Masuk — ' + U.APP_NAME;
    document.getElementById('root').innerHTML =
      '<main class="login" id="main-content">' +
      '<section class="login-side" aria-labelledby="login-hero">' +
      '<a class="brand" href="#/login"><span class="brand-mark">' + U.icon('hardhat', 18) + '</span><span>' + U.esc(U.APP_NAME) + '<small>Manajemen Operator Alat Berat</small></span></a>' +
      '<div class="stack-16"><h1 id="login-hero">Absensi, kondisi alat, izin, SIO, dan gaji operator — dalam satu alur yang transparan.</h1>' +
      '<p>Operator melapor dari lapangan, Admin memproses, Manajemen menyetujui. Setiap langkah tercatat dan dapat dilacak.</p></div>' +
      '<ul class="login-points">' +
      '<li>' + U.icon('camera') + '<span><strong>Bukti kerja</strong> — foto kilometer/HM + checklist kondisi alat sebelum & sesudah kerja.</span></li>' +
      '<li>' + U.icon('shield') + '<span><strong>Kepatuhan SIO</strong> — peringatan sebelum kedaluwarsa, operator tanpa SIO aktif tidak dijadwalkan.</span></li>' +
      '<li>' + U.icon('wallet') + '<span><strong>Gaji otomatis</strong> — dari kehadiran, lembur akhir pekan, dan potongan terlambat.</span></li>' +
      '</ul>' +
      '<p class="caption" style="color:#94A3B8">AXIS 2026 · Kategori B — Organizational Management &amp; Governance</p>' +
      '</section>' +
      '<section class="login-main"><div class="login-box">' +
      '<h2>Masuk ke ' + U.esc(U.APP_NAME) + '</h2><p class="text-secondary mt-8">Mode demo: pilih peran untuk mencoba alur masing-masing pengguna. Data contoh: 50 operator, 36 unit alat berat.</p>' +
      '<form id="login-form" class="mt-24" novalidate>' +
      '<fieldset style="border:0;padding:0;margin:0"><legend class="label" style="font-weight:500;margin-bottom:8px">Masuk sebagai <span class="req" aria-hidden="true">*</span></legend>' +
      '<div class="role-cards">' +
      roleCard('pekerja', 'hardhat', 'Operator Alat Berat', 'Absen, laporan kondisi alat, izin, SIO') +
      roleCard('admin', 'clipboard', 'Admin Operasional', 'Jadwal, persetujuan izin, gaji, perbaikan') +
      roleCard('manajemen', 'briefcase', 'Manajemen', 'Persetujuan gaji & perbaikan, kebijakan') +
      '</div></fieldset>' +
      '<p class="field-error" id="role-err" role="alert"></p>' +
      '<div class="field mt-16" id="worker-field"><label for="worker-select">Akun operator</label><select id="worker-select" name="worker">' + opts + '</select><p class="hint">Rekomendasi demo: Budi Santoso (OP001) — dijadwalkan kerja hari ini.</p></div>' +
      '<button type="submit" class="btn btn-primary btn-lg btn-block mt-8">Masuk' + U.icon('chevronRight', 18) + '</button>' +
      '<p class="caption mt-16" style="text-align:center">Data tersimpan di browser (localStorage). <button type="button" class="btn btn-ghost btn-sm" id="login-reset">' + U.icon('refresh', 14) + 'Reset data demo</button></p>' +
      '</form></div></section></main>';
    const form = document.getElementById('login-form');
    const wf = document.getElementById('worker-field');
    const sync = () => { wf.hidden = !(form.elements.role.value === 'pekerja'); };
    form.addEventListener('change', sync);
    form.elements.role.value = 'pekerja';
    sync();
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      const role = form.elements.role.value;
      if (!role) { document.getElementById('role-err').textContent = 'Pilih salah satu peran.'; return; }
      App.session = { role: role, workerId: role === 'pekerja' ? form.elements.worker.value : null };
      S.setSession(App.session);
      U.toast('Masuk sebagai ' + (role === 'pekerja' ? S.worker(App.session.workerId).name : S.db.users[role].name));
      location.hash = '#/' + role + '/' + HOME[role];
    });
    document.getElementById('login-reset').addEventListener('click', function () {
      U.confirm({ title: 'Reset data demo?', message: 'Semua perubahan akan dihapus dan data contoh dibuat ulang.', okText: 'Reset', danger: true, onOk: function () { S.reset(); renderLogin(); U.toast('Data demo berhasil direset.'); } });
    });
  }
  function roleCard(val, icon, title, desc) {
    return '<div class="role-card"><input type="radio" name="role" id="role-' + val + '" value="' + val + '"><label for="role-' + val + '"><span class="role-ic">' + U.icon(icon, 22) + '</span><span><strong>' + title + '</strong><span>' + desc + '</span></span></label></div>';
  }

  /* ---------- Router ---------- */
  App.render = function () {
    closeMenus();
    U.closeModal(true);
    const parts = (location.hash.replace(/^#\/?/, '') || 'login').split('/');
    App.session = S.getSession();
    if (parts[0] === 'login' || !App.session) {
      if (parts[0] !== 'login') { location.hash = '#/login'; return; }
      renderLogin();
      return;
    }
    const role = parts[0];
    if (role !== App.session.role) { location.hash = '#/' + App.session.role + '/' + HOME[App.session.role]; return; }
    const page = parts[1] || HOME[role];
    const view = (Views[role] || {})[page];
    if (!view) { location.hash = '#/' + role + '/' + HOME[role]; return; }
    const prevScroll = App._lastRoute === location.hash ? window.scrollY : 0;
    document.getElementById('root').innerHTML = renderShell(role, page);
    bindShell();
    const el = document.getElementById('page');
    const navItem = NAV[role].find((n) => n.path === page);
    document.title = (navItem ? navItem.label : U.APP_NAME) + ' — ' + U.APP_NAME;
    view(el, parts.slice(2));
    if (App._lastRoute !== location.hash) {
      window.scrollTo(0, 0);
      const h1 = el.querySelector('h1');
      if (h1) { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true }); }
    } else {
      window.scrollTo(0, prevScroll);
    }
    App._lastRoute = location.hash;
  };
  /* re-render current route after a data change, keeping scroll */
  App.refresh = function () { App.render(); };

  /* ---------- Shared UI pieces ---------- */
  App.pageHead = function (title, sub, actions) {
    return '<div class="page-head"><div><h1>' + U.esc(title) + '</h1>' + (sub ? '<p>' + sub + '</p>' : '') + '</div>' + (actions ? '<div class="row">' + actions + '</div>' : '') + '</div>';
  };
  App.stat = function (icon, label, value, sub, tone, href) {
    const tag = href ? 'a' : 'div';
    return '<' + tag + (href ? ' href="' + href + '"' : '') + ' class="card stat' + (tone === 'highlight' ? ' highlight' : '') + '"><span class="stat-ic ' + (tone && tone !== 'highlight' ? tone : '') + '">' + U.icon(icon, 22) + '</span><div><p class="stat-label">' + U.esc(label) + '</p><p class="stat-value">' + value + '</p>' + (sub ? '<p class="stat-sub">' + sub + '</p>' : '') + '</div></' + tag + '>';
  };
  App.person = function (w, sub) {
    return '<div class="cell-person"><span class="avatar">' + U.initials(w.name) + '</span><div><strong>' + U.esc(w.name) + '</strong><span>' + U.esc(sub || (w.id + ' · ' + S.typeName(w.type))) + '</span></div></div>';
  };
  App.fileField = function (name, label, required, hint) {
    const id = 'f-' + name;
    return '<div class="field"><span class="label" id="' + id + '-lbl">' + U.esc(label) + (required ? ' <span class="req" aria-hidden="true">*</span>' : '') + '</span>' +
      '<div class="dropzone">' + U.icon('camera', 28) + '<p><strong>Pilih / ambil foto</strong> atau seret ke sini</p><p class="caption">' + U.esc(hint || 'JPG / PNG, maks 10 MB — otomatis dikompres') + '</p>' +
      '<input type="file" id="' + id + '" name="' + name + '" accept="image/*" capture="environment" aria-labelledby="' + id + '-lbl" aria-describedby="' + id + '-err"' + (required ? ' aria-required="true"' : '') + '></div>' +
      '<div class="preview" id="' + id + '-preview" hidden></div>' +
      '<p class="field-error" id="' + id + '-err" role="alert"></p></div>';
  };
  /* binds file input → compress → preview; stores dataURL on input.dataset.value */
  App.bindFile = function (root, name) {
    const input = U.$('#f-' + name, root);
    if (!input) return;
    const pv = U.$('#f-' + name + '-preview', root);
    input.addEventListener('change', function () {
      const f = input.files[0];
      input._data = null;
      if (!f) { pv.hidden = true; return; }
      if (f.size > 10 * 1024 * 1024) { U.setError(input, 'Ukuran file maksimal 10 MB.'); return; }
      U.compressImage(f, 720, 0.6).then(function (data) {
        input._data = data;
        U.setError(input, '');
        pv.hidden = false;
        pv.innerHTML = '<img src="' + data + '" alt="Pratinjau ' + U.esc(f.name) + '"><div><strong>' + U.esc(f.name) + '</strong><p class="caption">Dikompres ke ' + Math.round(data.length * 0.75 / 1024) + ' KB</p></div>';
      }).catch(function (err) { U.setError(input, err.message); });
    });
  };
  App.fileRule = function (label) {
    return function (files, form) {
      const input = form.querySelector('input[type=file][name]');
      if (!files || !files.length) return label + ' wajib diunggah.';
      return '';
    };
  };

  /* SVG bar chart. series: [{name,color,values}], labels: [] */
  App.barChart = function (labels, series, opts) {
    opts = opts || {};
    const W = 640, H = opts.height || 220, pl = 36, pb = 28, pt = 12, pr = 8;
    const stacked = !!opts.stacked;
    const max = opts.max || Math.max(1, ...labels.map((_, i) => stacked ? series.reduce((a, s) => a + s.values[i], 0) : Math.max(...series.map((s) => s.values[i]))));
    const cw = (W - pl - pr) / labels.length;
    const bw = stacked ? Math.min(28, cw * 0.6) : Math.min(16, (cw * 0.7) / series.length);
    let g = '';
    for (let i = 0; i <= 4; i++) {
      const y = pt + (H - pt - pb) * (1 - i / 4);
      g += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y + '" y2="' + y + '" stroke="#E2E8F0"/><text x="' + (pl - 6) + '" y="' + (y + 4) + '" text-anchor="end">' + Math.round(max * i / 4) + (opts.unit || '') + '</text>';
    }
    labels.forEach(function (lab, i) {
      const x0 = pl + cw * i + cw / 2;
      let acc = 0;
      series.forEach(function (s, k) {
        const v = s.values[i];
        const h = (H - pt - pb) * v / max;
        let x, y;
        if (stacked) { x = x0 - bw / 2; y = H - pb - (H - pt - pb) * (acc + v) / max; acc += v; }
        else { x = x0 - (bw * series.length) / 2 + bw * k; y = H - pb - h; }
        g += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + Math.max(0, h).toFixed(1) + '" rx="2" fill="' + s.color + '"><title>' + U.esc(s.name + ' — ' + lab + ': ' + v + (opts.unit || '')) + '</title></rect>';
      });
      if (labels.length <= 16 || i % 2 === 0) g += '<text x="' + x0 + '" y="' + (H - 8) + '" text-anchor="middle">' + U.esc(lab) + '</text>';
    });
    const legend = '<div class="legend mt-8">' + series.map((s) => '<span><i style="background:' + s.color + '"></i>' + U.esc(s.name) + '</span>').join('') + '</div>';
    return '<figure style="margin:0"><svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + U.esc(opts.label || 'Grafik') + '">' + g + '</svg>' + legend + '</figure>';
  };

  /* ---------- Boot ---------- */
  window.addEventListener('hashchange', App.render);
  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      const shell = document.getElementById('app-shell');
      if (shell && shell.classList.contains('sidebar-open')) { shell.classList.remove('sidebar-open'); document.getElementById('sidebar-toggle').focus(); }
    }
  });
  window.addEventListener('DOMContentLoaded', function () {
    S.load();
    App.render();
  });

  window.App = App;
  window.Views = window.Views || {};
})();
