/* Admin views (+ shared components used by Manajemen) */
(function () {
  'use strict';
  const S = Store;
  const ADMIN = () => S.db.users.admin.name;

  /* ================= Shared ================= */
  const Shared = {};

  /* attendance series for last N days (all workers) */
  Shared.attendanceSeries = function (days) {
    const labels = [], hadir = [], telat = [], izin = [], alpa = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = U.addDays(U.today(), -i);
      if (!S.db.schedules[U.monthKey(d)]) continue;
      let h = 0, t = 0, z = 0, a = 0;
      S.db.workers.forEach(function (w) {
        const st = S.dayStatus(w.id, d);
        if (st === 'hadir') h++; else if (st === 'terlambat') t++; else if (st === 'izin' || st === 'sakit') z++; else if (st === 'alpha') a++;
      });
      labels.push(Number(d.slice(8)) + '/' + Number(d.slice(5, 7)));
      hadir.push(h); telat.push(t); izin.push(z); alpa.push(a);
    }
    return { labels: labels, series: [
      { name: 'Hadir', color: '#16A34A', values: hadir },
      { name: 'Terlambat', color: '#F59E0B', values: telat },
      { name: 'Izin / sakit', color: '#8B5CF6', values: izin },
      { name: 'Alpa', color: '#DC2626', values: alpa }
    ] };
  };
  Shared.todaySummary = function () {
    const r = { scheduled: 0, present: 0, late: 0, notYet: 0, leave: 0 };
    S.db.workers.forEach(function (w) {
      const st = S.dayStatus(w.id, U.today());
      if (['hadir', 'terlambat', 'belum', 'izin', 'sakit'].indexOf(st) >= 0) r.scheduled++;
      if (st === 'hadir') r.present++;
      if (st === 'terlambat') { r.present++; r.late++; }
      if (st === 'belum') r.notYet++;
      if (st === 'izin' || st === 'sakit') r.leave++;
    });
    return r;
  };
  Shared.fleetBar = function () {
    const c = { operational: 0, maintenance: 0, damaged: 0, inactive: 0 };
    S.db.equipment.forEach((e) => c[e.status]++);
    const total = S.db.equipment.length;
    const col = { operational: '#16A34A', maintenance: '#D97706', damaged: '#DC2626', inactive: '#64748B' };
    return '<div class="stackbar" role="img" aria-label="Status armada: ' + Object.keys(c).map((k) => c[k] + ' ' + U.badgeLabel(k)).join(', ') + '">' +
      Object.keys(c).map((k) => '<span style="width:' + (c[k] / total * 100) + '%;background:' + col[k] + '"></span>').join('') + '</div>' +
      '<div class="legend mt-8">' + Object.keys(c).map((k) => '<span><i style="background:' + col[k] + '"></i>' + U.badgeLabel(k) + ' · <b>' + c[k] + '</b></span>').join('') + '</div>';
  };
  Shared.activity = function (n) {
    const items = S.db.activity.slice(0, n || 6);
    if (!items.length) return '<div class="empty-state"><p>Belum ada aktivitas.</p></div>';
    return '<ul class="activity">' + items.map((a) => '<li><span class="avatar">' + U.initials(a.actor) + '</span><div><p><strong>' + U.esc(a.actor) + '</strong> ' + U.esc(a.text) + '</p><time datetime="' + new Date(a.at).toISOString() + '">' + U.fmtDateTime(a.at) + '</time></div></li>').join('') + '</ul>';
  };

  const FLOW = ['dilaporkan', 'diteruskan', 'perbaikan', 'verifikasi', 'selesai'];
  const FLOW_LABEL = { dilaporkan: 'Dilaporkan', diteruskan: 'Manajemen', perbaikan: 'Perbaikan', verifikasi: 'Verifikasi', selesai: 'Selesai' };
  Shared.damageCard = function (r, role) {
    const u = S.unit(r.unitId), w = S.worker(r.workerId);
    const idx = FLOW.indexOf(r.status);
    const flow = '<div class="flow" aria-label="Tahap: ' + U.badgeLabel(r.status) + '">' + FLOW.map((f, i) => '<span class="' + (i < idx ? 'done' : i === idx ? 'on' : '') + '">' + FLOW_LABEL[f] + '</span>' + (i < FLOW.length - 1 ? U.icon('chevronRight', 12) : '')).join('') + '</div>';
    let actions = '';
    if (role === 'admin' && r.status === 'dilaporkan') actions = '<button type="button" class="btn btn-primary btn-sm" data-dmg="forward" data-id="' + r.id + '">' + U.icon('send', 16) + 'Teruskan ke Manajemen</button>';
    if (role === 'admin' && r.status === 'perbaikan') actions = '<button type="button" class="btn btn-success btn-sm" data-dmg="done" data-id="' + r.id + '">' + U.icon('check', 16) + 'Tandai selesai diperbaiki</button>';
    if (role === 'manajemen' && r.status === 'diteruskan') actions = '<button type="button" class="btn btn-primary btn-sm" data-dmg="order" data-id="' + r.id + '">' + U.icon('wrench', 16) + 'Perintahkan perbaikan</button>';
    if (role === 'manajemen' && r.status === 'verifikasi') actions = '<button type="button" class="btn btn-secondary btn-sm" data-dmg="returnBack" data-id="' + r.id + '">Kembalikan</button><button type="button" class="btn btn-success btn-sm" data-dmg="approve" data-id="' + r.id + '">' + U.icon('check', 16) + 'Setujui hasil</button>';
    return '<article class="card" aria-labelledby="dm-' + r.id + '"><div class="card-head"><div><h3 id="dm-' + r.id + '">' + r.id + ' · ' + r.unitId + ' <span class="caption">' + U.esc(u ? u.model : '') + '</span></h3><p>Dilaporkan ' + U.esc(w.name) + ' · ' + U.fmtDate(r.date) + (r.priority ? ' · Prioritas <b>' + U.esc(r.priority) + '</b>' : '') + '</p></div>' + U.badge(r.status) + '</div>' +
      '<div class="card-body"><div class="grid grid-main" style="gap:16px"><div class="stack-16">' + flow +
      '<ul style="margin:0;padding-left:18px" class="stack-8">' + r.issues.map((i) => '<li><b>' + U.esc(i.item) + '</b> — ' + U.badge(i.state === 'hilang' ? 'pending' : 'rejected', i.state === 'hilang' ? 'Hilang' : 'Rusak') + '<br><span class="text-secondary">' + U.esc(i.note) + '</span></li>').join('') + '</ul>' +
      (r.instruction ? '<p class="caption">Instruksi manajemen: <b>' + U.esc(r.instruction) + '</b></p>' : '') +
      (r.repairNote ? '<p class="caption">Hasil perbaikan: <b>' + U.esc(r.repairNote) + '</b>' + (r.repairCost ? ' · biaya ' + U.rp(r.repairCost) : '') + '</p>' : '') +
      '<details><summary class="caption" style="cursor:pointer">Riwayat proses (' + r.timeline.length + ')</summary><ul class="timeline mt-16">' + r.timeline.map((t) => '<li><strong>' + U.esc(t.by) + '</strong> — ' + U.esc(t.action) + '<time>' + U.fmtDateTime(t.at) + '</time></li>').join('') + '</ul></details>' +
      '</div>' + (r.photo ? '<div><img src="' + r.photo + '" alt="Foto bukti laporan ' + r.id + '" style="border-radius:6px;width:100%;max-height:180px;object-fit:cover"></div>' : '') + '</div></div>' +
      (actions ? '<div class="card-foot">' + actions + '</div>' : '') + '</article>';
  };
  Shared.bindDamage = function (root, actor) {
    root.addEventListener('click', function (e) {
      const b = e.target.closest('[data-dmg]');
      if (!b) return;
      const id = b.dataset.id, act = b.dataset.dmg;
      const done = (res, msg) => { if (res.ok) { U.toast(msg); App.refresh(); } else U.toast(res.msg, 'error'); };
      if (act === 'forward') {
        U.confirm({ title: 'Teruskan ke Manajemen?', message: 'Laporan ' + id + ' akan dikirim ke Manajemen untuk keputusan perbaikan.', okText: 'Teruskan', onOk: () => done(S.damageAction(id, 'forward', actor), 'Laporan diteruskan ke Manajemen.') });
      } else if (act === 'order') {
        U.openModal({
          title: 'Perintahkan perbaikan — ' + id,
          body: '<form id="order-form" novalidate><div class="field"><label for="instruction">Instruksi ke Admin <span class="req" aria-hidden="true">*</span></label><textarea id="instruction" name="instruction" rows="3" placeholder="mis. Ganti ban belakang kanan di workshop, gunakan stok gudang" aria-describedby="instruction-err"></textarea><p class="field-error" id="instruction-err" role="alert"></p></div>' +
            '<div class="field"><label for="priority">Prioritas <span class="req" aria-hidden="true">*</span></label><select id="priority" name="priority" aria-describedby="priority-err"><option value="">— Pilih —</option><option>Tinggi</option><option>Sedang</option><option>Rendah</option></select><p class="field-error" id="priority-err" role="alert"></p></div></form>',
          footer: '<button type="button" class="btn btn-secondary" data-close-modal>Batal</button><button type="submit" form="order-form" class="btn btn-primary">Kirim perintah</button>',
          onOpen: function (m) {
            const f = U.$('#order-form', m);
            const rules = { instruction: (v) => (v.length < 10 ? 'Instruksi minimal 10 karakter.' : ''), priority: (v) => (v ? '' : 'Pilih prioritas.') };
            U.liveValidate(f, rules);
            f.addEventListener('submit', function (ev) {
              ev.preventDefault();
              if (!U.validate(f, rules)) return;
              const ins = f.elements.instruction.value.trim(), pr = f.elements.priority.value;
              U.closeModal();
              done(S.damageAction(id, 'order', actor, ins, { instruction: ins, priority: pr }), 'Perintah perbaikan dikirim ke Admin.');
            });
          }
        });
      } else if (act === 'done') {
        U.openModal({
          title: 'Perbaikan selesai — ' + id,
          body: '<form id="done-form" novalidate><div class="field"><label for="repairNote">Tindakan perbaikan <span class="req" aria-hidden="true">*</span></label><textarea id="repairNote" name="repairNote" rows="3" placeholder="mis. Ban diganti baru merek X, sudah diuji jalan" aria-describedby="repairNote-err"></textarea><p class="field-error" id="repairNote-err" role="alert"></p></div>' +
            '<div class="field"><label for="repairCost">Biaya perbaikan (Rp) <span class="req" aria-hidden="true">*</span></label><input type="number" id="repairCost" name="repairCost" min="0" step="1000" inputmode="numeric" placeholder="mis. 1500000" aria-describedby="repairCost-err"><p class="field-error" id="repairCost-err" role="alert"></p></div></form>',
          footer: '<button type="button" class="btn btn-secondary" data-close-modal>Batal</button><button type="submit" form="done-form" class="btn btn-success">Kirim untuk verifikasi</button>',
          onOpen: function (m) {
            const f = U.$('#done-form', m);
            const rules = { repairNote: (v) => (v.length < 10 ? 'Jelaskan tindakan perbaikan (min. 10 karakter).' : ''), repairCost: (v) => (v === '' ? 'Isi biaya (0 jika tanpa biaya).' : Number(v) < 0 ? 'Biaya tidak boleh negatif.' : Number(v) > 1e10 ? 'Nilai terlalu besar.' : '') };
            U.liveValidate(f, rules);
            f.addEventListener('submit', function (ev) {
              ev.preventDefault();
              if (!U.validate(f, rules)) return;
              const note = f.elements.repairNote.value.trim(), cost = Number(f.elements.repairCost.value);
              U.closeModal();
              done(S.damageAction(id, 'done', actor, note, { repairNote: note, repairCost: cost }), 'Perbaikan dikirim ke Manajemen untuk verifikasi.');
            });
          }
        });
      } else if (act === 'approve') {
        U.confirm({ title: 'Setujui hasil perbaikan?', message: 'Unit akan kembali berstatus <b>Operasional</b> dan dapat dijadwalkan.', okText: 'Setujui', onOk: () => done(S.damageAction(id, 'approve', actor), 'Perbaikan disetujui. Unit kembali operasional.') });
      } else if (act === 'returnBack') {
        U.confirm({ title: 'Kembalikan perbaikan?', message: 'Laporan kembali ke tahap perbaikan. Jelaskan alasannya kepada Admin.', okText: 'Kembalikan', danger: true, note: { label: 'Alasan', required: true, placeholder: 'mis. Spion masih goyang, mohon dikencangkan' },
          onOk: (note) => done(S.damageAction(id, 'returnBack', actor, note), 'Perbaikan dikembalikan ke Admin.') });
      }
    });
  };

  Shared.tabs = function (id, tabs, active) {
    return '<div class="tabs" role="tablist" aria-label="' + U.esc(id) + '">' + tabs.map((t) => '<button type="button" role="tab" class="tab" data-tab="' + t.key + '" aria-selected="' + (t.key === active) + '" tabindex="' + (t.key === active ? 0 : -1) + '">' + U.esc(t.label) + (t.count !== undefined ? '<span class="count">' + t.count + '</span>' : '') + '</button>').join('') + '</div>';
  };
  /* tab keyboard + click; onChange(key) */
  Shared.bindTabs = function (root, onChange) {
    const list = U.$('[role=tablist]', root);
    if (!list) return;
    list.addEventListener('click', (e) => { const b = e.target.closest('[role=tab]'); if (b) onChange(b.dataset.tab); });
    list.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const tabs = U.$$('[role=tab]', list);
      const i = tabs.indexOf(document.activeElement);
      const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
      n.focus(); onChange(n.dataset.tab);
    });
  };
  Shared.csv = function (filename, header, rows) {
    const q = (v) => '"' + String(v).replace(/"/g, '""') + '"';
    const text = '﻿' + [header].concat(rows).map((r) => r.map(q).join(';')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
    a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    U.toast('File ' + filename + ' diunduh.', 'info');
  };
  Shared.viewImage = function (src, title) {
    U.openModal({ title: title, size: 'lg', body: '<img src="' + src + '" alt="' + U.esc(title) + '" style="width:100%;border-radius:8px">', footer: '<button type="button" class="btn btn-primary" data-close-modal>Tutup</button>' });
  };

  /* ================= Admin: Dashboard ================= */
  function dashboard(el) {
    const db = S.db;
    const t = Shared.todaySummary();
    const lv = db.leaves.filter((l) => l.status === 'pending').length;
    const dmg = db.equipment.filter((e) => e.status === 'damaged' || e.status === 'maintenance').length;
    const sio = db.workers.filter((w) => ['expiring', 'expired'].indexOf(S.certStatus(w)) >= 0).length;
    const att = Shared.attendanceSeries(14);
    const todo = [];
    if (lv) todo.push(['file', lv + ' pengajuan izin menunggu persetujuan', '#/admin/izin', 'warn']);
    db.damage.filter((d) => d.status === 'dilaporkan').forEach((d) => todo.push(['wrench', 'Laporan ' + d.id + ' (' + d.unitId + ') belum diteruskan', '#/admin/alat', 'danger']));
    db.damage.filter((d) => d.status === 'perbaikan').forEach((d) => todo.push(['wrench', d.unitId + ' sedang diperbaiki — tandai selesai bila rampung', '#/admin/alat', '']));
    const crs = db.certRequests.filter((r) => r.status === 'pending').length;
    if (crs) todo.push(['award', crs + ' pembaruan SIO perlu diverifikasi', '#/admin/sertifikat', '']);
    const lastMk = U.addMonths(U.monthKey(U.today()), -1);
    const lp = S.payroll(lastMk);
    if (!lp || lp.status === 'rejected') todo.push(['wallet', 'Penggajian ' + U.fmtMonth(lastMk) + (lp ? ' ditolak — ajukan ulang' : ' belum diajukan'), '#/admin/gaji/' + lastMk, 'danger']);
    if (!db.schedules[U.addMonths(U.monthKey(U.today()), 1)]) todo.push(['calendar', 'Jadwal ' + U.fmtMonth(U.addMonths(U.monthKey(U.today()), 1)) + ' belum dibuat', '#/admin/jadwal/' + U.addMonths(U.monthKey(U.today()), 1), '']);

    el.innerHTML = App.pageHead('Dashboard Admin', U.fmtDateLong(U.today()) + ' · ringkasan operasional hari ini', '<a class="btn btn-primary" href="#/admin/jadwal">' + U.icon('calendar', 18) + 'Kelola jadwal</a>') +
      '<div class="grid grid-4">' +
      App.stat('users', 'Hadir hari ini', t.present + ' <small class="caption">/ ' + t.scheduled + ' terjadwal</small>', t.late + ' terlambat · ' + t.notYet + ' belum absen', 'highlight', '#/admin/absensi') +
      App.stat('file', 'Izin menunggu', lv, t.leave + ' operator izin/sakit hari ini', 'amber', '#/admin/izin') +
      App.stat('wrench', 'Unit rusak / perbaikan', dmg + ' <small class="caption">/ ' + db.equipment.length + '</small>', db.damage.filter((d) => d.status === 'dilaporkan').length + ' laporan baru', 'red', '#/admin/alat') +
      App.stat('award', 'SIO perlu perhatian', sio, 'Segera habis ≤ ' + db.settings.certWarnDays + ' hari / kedaluwarsa', 'purple', '#/admin/sertifikat') +
      '</div>' +
      '<div class="grid grid-main mt-24">' +
      '<section class="card" aria-labelledby="h-ch"><div class="card-head"><div><h2 id="h-ch" style="font-size:16px">Kehadiran 14 hari terakhir</h2><p>Jumlah operator per status</p></div></div><div class="card-body">' + App.barChart(att.labels, att.series, { stacked: true, label: 'Grafik kehadiran 14 hari terakhir' }) + '</div></section>' +
      '<section class="card" aria-labelledby="h-todo"><div class="card-head"><h2 id="h-todo" style="font-size:16px">Perlu tindakan</h2><span class="badge badge-danger">' + todo.length + '</span></div>' +
      (todo.length ? '<ul class="activity">' + todo.map((x) => '<li><span class="notif-item" style="display:flex;gap:12px;align-items:flex-start"><span class="notif-ic ' + x[3] + '">' + U.icon(x[0], 16) + '</span><a href="' + x[2] + '">' + U.esc(x[1]) + '</a></span></li>').join('') + '</ul>' : '<div class="empty-state">' + U.icon('checkCircle', 32) + '<p>Semua beres!</p></div>') + '</section>' +
      '</div>' +
      '<div class="grid grid-2 mt-24">' +
      '<section class="card card-pad" aria-labelledby="h-fl"><h2 id="h-fl" style="font-size:16px" class="mb-16">Status armada (' + db.equipment.length + ' unit)</h2>' + Shared.fleetBar() + '</section>' +
      '<section class="card" aria-labelledby="h-act"><div class="card-head"><h2 id="h-act" style="font-size:16px">Aktivitas terbaru</h2></div>' + Shared.activity(5) + '</section>' +
      '</div>';
  }

  /* ================= Admin: Jadwal ================= */
  const schedState = { type: '', q: '' };
  function jadwal(el, args, readonly) {
    const mk = args[0] && /^\d{4}-\d{2}$/.test(args[0]) ? args[0] : U.monthKey(U.today());
    const sched = S.db.schedules[mk];
    const today = U.today();
    const dates = U.monthDates(mk);
    const workers = S.db.workers.filter((w) => (!schedState.type || w.type === schedState.type) && (!schedState.q || (w.name + ' ' + w.id).toLowerCase().indexOf(schedState.q.toLowerCase()) >= 0));

    let grid = '';
    let stats = '';
    if (!sched) {
      grid = '<div class="empty-state">' + U.icon('calendar', 32) + '<p>Jadwal ' + U.fmtMonth(mk) + ' belum dibuat.</p><button type="button" class="btn btn-primary" id="gen-btn">' + U.icon('refresh', 16) + 'Generate jadwal otomatis</button></div>';
    } else {
      const perDay = dates.map((d) => S.db.workers.filter((w) => S.isWorkCell(sched.cells[w.id][d]) && !S.leaveOn(w.id, d)).length);
      const avg = Math.round(perDay.reduce((a, b) => a + b, 0) / perDay.length);
      const we = dates.filter(U.isWeekend);
      const weAvg = we.length ? Math.round(we.reduce((a, d) => a + perDay[dates.indexOf(d)], 0) / we.length) : 0;
      const blocked = S.db.workers.filter((w) => dates.some((d) => sched.cells[w.id][d] === 'X')).length;
      const standby = dates.reduce((a, d) => a + S.db.workers.filter((w) => sched.cells[w.id][d] === 'C').length, 0);
      stats = '<div class="grid grid-4 mb-16">' +
        App.stat('users', 'Rata-rata operator / hari', avg, 'dari ' + S.db.workers.length + ' operator', '') +
        App.stat('calendar', 'Rata-rata Sabtu–Minggu', weAvg, 'dibayar lembur ×' + S.db.settings.overtimeMultiplier, 'amber') +
        App.stat('alert', 'Tidak dapat dijadwalkan', blocked, 'SIO kedaluwarsa', 'red') +
        App.stat('truck', 'Slot standby', standby, 'tanpa unit (unit rusak/kurang)', 'purple') + '</div>';

      grid = '<div class="sched-wrap" tabindex="0" role="region" aria-label="Tabel jadwal ' + U.fmtMonth(mk) + ', dapat digulir"><table class="sched"><caption class="sr-only">Jadwal kerja ' + U.fmtMonth(mk) + '. Klik sel hari mendatang untuk mengubah kerja/libur.</caption><thead><tr><th class="name-col" scope="col">Operator</th>' +
        dates.map((d) => '<th scope="col" class="' + (U.isWeekend(d) ? 'we ' : '') + (d === today ? 'today' : '') + '"><abbr title="' + U.fmtDateLong(d) + '" style="text-decoration:none">' + U.DAYS_S[U.dow(d)] + '<br>' + Number(d.slice(8)) + '</abbr></th>').join('') + '</tr></thead><tbody>' +
        workers.map(function (w) {
          return '<tr><th scope="row" class="name-col">' + U.esc(w.name) + '<small>' + w.id + ' · ' + S.typeName(w.type) + (S.certStatus(w) === 'expired' ? ' · <span class="text-danger">SIO habis</span>' : '') + '</small></th>' +
            dates.map(function (d) {
              const c = sched.cells[w.id][d];
              const st = S.dayStatus(w.id, d);
              let cls = '', txt = '';
              if (c === 'X') { cls = 'blocked'; txt = '✕'; }
              else if (c === 'L') { cls = 'off'; txt = 'L'; }
              else { txt = c === 'C' ? 'SB' : c.replace('-', '<br>'); }
              if (st === 'izin') { cls = 'leave'; txt = 'IZ'; }
              if (st === 'sakit') { cls = 'sick'; txt = 'SK'; }
              if (st === 'alpha') { cls = 'absent'; txt = 'A'; }
              if (U.isWeekend(d) && S.isWorkCell(c)) cls += ' we';
              const label = w.name + ', ' + U.fmtDate(d) + ': ' + (c === 'X' ? 'tidak dapat dijadwalkan (SIO)' : c === 'L' ? 'libur' : st === 'izin' || st === 'sakit' || st === 'alpha' ? U.badgeLabel(st) : 'kerja, unit ' + (c === 'C' ? 'standby' : c));
              const editable = !readonly && d >= today && c !== 'X' && st !== 'izin' && st !== 'sakit';
              return '<td>' + (editable
                ? '<button type="button" class="sched-cell ' + cls + '" data-w="' + w.id + '" data-d="' + d + '" aria-label="' + U.esc(label) + '. Tekan untuk ubah.">' + txt + '</button>'
                : '<span class="sched-cell past ' + cls + '" style="display:grid;place-items:center" title="' + U.esc(label) + '">' + txt + '</span>') + '</td>';
            }).join('') + '</tr>';
        }).join('') +
        '</tbody><tfoot><tr><th scope="row" class="name-col">Operator bertugas</th>' + perDay.map((n) => '<td>' + n + '</td>').join('') + '</tr></tfoot></table></div>';
    }

    const typeOpts = '<option value="">Semua jenis alat</option>' + S.EQUIP_TYPES.map((t) => '<option value="' + t.code + '"' + (schedState.type === t.code ? ' selected' : '') + '>' + t.name + '</option>').join('');
    el.innerHTML = App.pageHead('Penjadwalan Operator', 'Rotasi otomatis 5 hari kerja / 2 hari libur untuk ' + S.db.workers.length + ' operator — hari libur bergeser tiap minggu agar giliran lembur Sabtu–Minggu adil. Operator dengan SIO kedaluwarsa tidak dijadwalkan.',
      (sched && !readonly ? '<button type="button" class="btn btn-secondary" id="gen-btn">' + U.icon('refresh', 16) + 'Generate ulang</button>' : '')) +
      stats +
      '<section class="card"><div class="toolbar">' +
      '<div class="field"><label for="month">Bulan</label><input type="month" id="month" value="' + mk + '"></div>' +
      '<div class="field"><label for="ftype">Jenis alat</label><select id="ftype">' + typeOpts + '</select></div>' +
      '<div class="field search"><label for="fq">Cari operator</label><div style="position:relative">' + U.icon('search', 18) + '<input type="search" id="fq" placeholder="Nama atau ID" value="' + U.esc(schedState.q) + '" style="padding-left:38px"></div></div>' +
      '</div>' +
      '<div class="legend" style="padding:12px 24px"><span><i style="background:var(--cal-work)"></i>Kerja (kode unit)</span><span><i style="background:var(--th-bg)"></i>L = Libur</span><span><i style="background:var(--cal-work);box-shadow:inset 0 -3px 0 var(--chart-2)"></i>Akhir pekan (lembur)</span><span><i style="background:var(--st-izin-bg)"></i>IZ = Izin</span><span><i style="background:var(--st-sakit-bg)"></i>SK = Sakit</span><span><i style="background:var(--st-danger-bg)"></i>A = Alpa</span><span><i style="background:#FEE2E2"></i>✕ = SIO habis</span><span>SB = Standby</span></div>' +
      grid + '</section>';

    U.$('#month', el).addEventListener('change', function () { if (this.value) location.hash = '#/' + App.session.role + '/' + (readonly ? 'jadwal' : 'jadwal') + '/' + this.value; });
    U.$('#ftype', el).addEventListener('change', function () { schedState.type = this.value; App.refresh(); });
    let tmr;
    U.$('#fq', el).addEventListener('input', function () { clearTimeout(tmr); const v = this.value; tmr = setTimeout(() => { schedState.q = v; App.refresh(); setTimeout(() => { const i = U.$('#fq'); if (i) { i.focus(); i.setSelectionRange(v.length, v.length); } }, 0); }, 300); });
    const gen = U.$('#gen-btn', el);
    if (gen) gen.addEventListener('click', function () {
      const doGen = () => { S.generateSchedule(mk, { keepPast: true }); S.log(ADMIN(), 'membuat jadwal ' + U.fmtMonth(mk), '#/pekerja/jadwal'); S.save(); U.toast('Jadwal ' + U.fmtMonth(mk) + ' berhasil dibuat.'); App.refresh(); };
      if (sched) U.confirm({ title: 'Generate ulang jadwal?', message: 'Jadwal mulai hari ini sampai akhir ' + U.fmtMonth(mk) + ' akan dibuat ulang (perubahan manual hilang). Hari yang sudah lewat tidak berubah.', okText: 'Generate ulang', onOk: doGen });
      else doGen();
    });
    el.addEventListener('click', function (e) {
      const b = e.target.closest('button.sched-cell');
      if (!b) return;
      const res = S.toggleCell(b.dataset.w, b.dataset.d);
      if (!res.ok) { U.toast(res.msg, 'error'); return; }
      U.toast(S.worker(b.dataset.w).name + ' · ' + U.fmtDate(b.dataset.d) + ': ' + (res.value === 'L' ? 'libur' : 'kerja (' + (res.value === 'C' ? 'standby' : res.value) + ')'), 'info');
      const key = b.dataset.w + b.dataset.d;
      App.refresh();
      const nb = U.$$('button.sched-cell').find((x) => x.dataset.w + x.dataset.d === key);
      if (nb) nb.focus();
    });
  }

  /* ================= Admin: Izin ================= */
  const izinState = { tab: 'pending', q: '' };
  function izin(el) {
    const all = S.db.leaves.slice().sort((a, b) => (a.status === 'pending' ? -1 : 0) - (b.status === 'pending' ? -1 : 0) || b.createdAt - a.createdAt);
    const count = (s) => all.filter((l) => s === 'all' || l.status === s).length;
    const list = all.filter((l) => (izinState.tab === 'all' || l.status === izinState.tab) && (!izinState.q || S.worker(l.workerId).name.toLowerCase().indexOf(izinState.q.toLowerCase()) >= 0));
    const rows = list.map(function (l) {
      const w = S.worker(l.workerId);
      const q = S.quotaInfo(w.id, l.start.slice(0, 4));
      return [
        App.person(w),
        U.badge(l.type) + (l.type === 'sakit' ? '<br><span class="caption">tidak pakai kuota</span>' : ''),
        '<span class="nowrap">' + U.fmtDate(l.start) + (l.days > 1 ? ' – ' + U.fmtDate(l.end) : '') + '</span><br><span class="caption">' + l.days + ' hari</span>',
        '<span style="display:block;max-width:260px">' + U.esc(l.reason) + '</span>',
        l.attachment ? '<button type="button" class="btn btn-ghost btn-sm" data-view="' + l.id + '">' + U.icon('eye', 16) + 'Surat</button>' : '<span class="caption">—</span>',
        l.type === 'izin' ? q.used + '/' + q.quota + ' terpakai' : '<span class="caption">n/a</span>',
        U.badge(l.status) + (l.note ? '<br><span class="caption">' + U.esc(l.note) + '</span>' : ''),
        l.status === 'pending' ? '<div class="cell-actions"><button type="button" class="btn btn-success btn-sm" data-approve="' + l.id + '">' + U.icon('check', 16) + 'Setujui</button><button type="button" class="btn btn-secondary btn-sm" data-reject="' + l.id + '">Tolak</button></div>' : '<span class="caption">' + U.fmtDateTime(l.decidedAt) + '</span>'
      ];
    });
    el.innerHTML = App.pageHead('Persetujuan Izin', 'Izin pribadi memakai kuota (' + S.db.settings.leaveQuota + ' hari/tahun, ditetapkan Manajemen). Izin sakit wajib surat dokter dan tidak memakai kuota.') +
      '<section class="card">' + Shared.tabs('Filter status izin', [{ key: 'pending', label: 'Menunggu', count: count('pending') }, { key: 'approved', label: 'Disetujui', count: count('approved') }, { key: 'rejected', label: 'Ditolak', count: count('rejected') }, { key: 'all', label: 'Semua', count: count('all') }], izinState.tab) +
      '<div class="toolbar"><div class="field search"><label for="iq" class="sr-only">Cari operator</label><div style="position:relative">' + U.icon('search', 18) + '<input type="search" id="iq" placeholder="Cari nama operator" value="' + U.esc(izinState.q) + '" style="padding-left:38px"></div></div></div>' +
      U.table([{ label: 'Operator' }, { label: 'Jenis' }, { label: 'Tanggal' }, { label: 'Alasan' }, { label: 'Lampiran' }, { label: 'Kuota' }, { label: 'Status' }, { label: 'Aksi' }], rows, { empty: 'Tidak ada pengajuan pada filter ini.', caption: 'Daftar pengajuan izin' }) + '</section>';

    Shared.bindTabs(el, (k) => { izinState.tab = k; App.refresh(); const t = U.$('[role=tab][aria-selected=true]'); if (t) t.focus(); });
    let tmr;
    U.$('#iq', el).addEventListener('input', function () { clearTimeout(tmr); const v = this.value; tmr = setTimeout(() => { izinState.q = v; App.refresh(); const i = U.$('#iq'); i.focus(); i.setSelectionRange(v.length, v.length); }, 300); });
    el.addEventListener('click', function (e) {
      const v = e.target.closest('[data-view]'), a = e.target.closest('[data-approve]'), r = e.target.closest('[data-reject]');
      if (v) { const l = S.db.leaves.find((x) => x.id === v.dataset.view); Shared.viewImage(l.attachment, 'Surat dokter — ' + S.worker(l.workerId).name); }
      if (a) {
        const l = S.db.leaves.find((x) => x.id === a.dataset.approve);
        U.confirm({ title: 'Setujui izin?', message: '<b>' + U.esc(S.worker(l.workerId).name) + '</b> — ' + U.badgeLabel(l.type) + ' ' + l.days + ' hari (' + U.fmtDate(l.start) + (l.days > 1 ? ' – ' + U.fmtDate(l.end) : '') + '). Hari tersebut tidak dibayar' + (l.type === 'izin' ? ' dan kuota berkurang ' + l.days + ' hari' : '') + '.', okText: 'Setujui',
          onOk: () => { const res = S.decideLeave(l.id, true, '', ADMIN()); if (res.ok) { U.toast('Izin disetujui.'); App.refresh(); } else U.toast(res.msg, 'error'); } });
      }
      if (r) {
        const l = S.db.leaves.find((x) => x.id === r.dataset.reject);
        U.confirm({ title: 'Tolak izin?', message: 'Berikan alasan agar <b>' + U.esc(S.worker(l.workerId).name) + '</b> memahami keputusan ini.', okText: 'Tolak izin', danger: true, note: { label: 'Alasan penolakan', required: true, placeholder: 'mis. Bertepatan dengan target pengerjaan' },
          onOk: (note) => { const res = S.decideLeave(l.id, false, note, ADMIN()); if (res.ok) { U.toast('Izin ditolak.', 'info'); App.refresh(); } else U.toast(res.msg, 'error'); } });
      }
    });
  }

  /* ================= Rekap absensi (admin & manajemen) ================= */
  const recapState = { q: '', type: '', sort: 'name' };
  function absensi(el, args) {
    const role = App.session.role;
    const mk = args[0] && /^\d{4}-\d{2}$/.test(args[0]) ? args[0] : U.monthKey(U.today());
    if (!S.db.schedules[mk]) {
      el.innerHTML = App.pageHead('Rekap Absensi', '') + '<div class="card card-pad"><div class="empty-state">' + U.icon('calendar', 32) + '<p>Belum ada jadwal untuk ' + U.fmtMonth(mk) + '.</p><a class="btn btn-secondary" href="#/' + role + '/absensi/' + U.monthKey(U.today()) + '">Ke bulan ini</a></div></div>';
      return;
    }
    let data = S.db.workers.map(function (w) {
      const r = S.monthRecap(w.id, mk);
      const q = S.quotaInfo(w.id, mk.slice(0, 4));
      const rate = r.scheduled ? Math.round((r.hadir + r.terlambat) / r.scheduled * 100) : 0;
      return { w: w, r: r, q: q, rate: rate };
    });
    data = data.filter((x) => (!recapState.type || x.w.type === recapState.type) && (!recapState.q || (x.w.name + ' ' + x.w.id).toLowerCase().indexOf(recapState.q.toLowerCase()) >= 0));
    const sorters = { name: (a, b) => a.w.name.localeCompare(b.w.name), alpha: (a, b) => b.r.alpha - a.r.alpha, late: (a, b) => b.r.terlambat - a.r.terlambat, rate: (a, b) => a.rate - b.rate };
    data.sort(sorters[recapState.sort]);
    const tot = data.reduce((a, x) => { ['hadir', 'terlambat', 'izin', 'sakit', 'alpha', 'scheduled', 'weekendWork'].forEach((k) => { a[k] = (a[k] || 0) + x.r[k]; }); return a; }, {});
    const rate = tot.scheduled ? Math.round((tot.hadir + tot.terlambat) / tot.scheduled * 100) : 0;

    el.innerHTML = App.pageHead(role === 'admin' ? 'Rekap Absensi' : 'Ringkasan Absensi', 'Jumlah hadir, terlambat, izin, sakit, dan alpa per operator — dasar perhitungan gaji. Hanya hari yang sudah berlalu yang dihitung.',
      '<button type="button" class="btn btn-secondary" id="csv-btn">' + U.icon('upload', 16) + 'Ekspor CSV</button>') +
      '<div class="grid grid-4 mb-16">' +
      App.stat('chart', 'Tingkat kehadiran', rate + '%', U.fmtMonth(mk), 'highlight') +
      App.stat('clock', 'Total terlambat', tot.terlambat || 0, 'hari-orang', 'amber') +
      App.stat('file', 'Izin + sakit', (tot.izin || 0) + (tot.sakit || 0), (tot.izin || 0) + ' izin · ' + (tot.sakit || 0) + ' sakit', 'purple') +
      App.stat('xCircle', 'Total alpa', tot.alpha || 0, 'hari-orang tanpa keterangan', 'red') + '</div>' +
      '<section class="card"><div class="toolbar">' +
      '<div class="field"><label for="rmonth">Bulan</label><input type="month" id="rmonth" value="' + mk + '"></div>' +
      '<div class="field"><label for="rtype">Jenis alat</label><select id="rtype"><option value="">Semua</option>' + S.EQUIP_TYPES.map((t) => '<option value="' + t.code + '"' + (recapState.type === t.code ? ' selected' : '') + '>' + t.name + '</option>').join('') + '</select></div>' +
      '<div class="field"><label for="rsort">Urutkan</label><select id="rsort">' + [['name', 'Nama A–Z'], ['alpha', 'Alpa terbanyak'], ['late', 'Terlambat terbanyak'], ['rate', 'Kehadiran terendah']].map((o) => '<option value="' + o[0] + '"' + (recapState.sort === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select></div>' +
      '<div class="field search"><label for="rq">Cari</label><div style="position:relative">' + U.icon('search', 18) + '<input type="search" id="rq" placeholder="Nama atau ID" value="' + U.esc(recapState.q) + '" style="padding-left:38px"></div></div></div>' +
      U.table([{ label: 'Operator' }, { label: 'Terjadwal', cls: 'num' }, { label: 'Hadir', cls: 'num' }, { label: 'Terlambat', cls: 'num' }, { label: 'Lembur (Sab/Min)', cls: 'num' }, { label: 'Izin', cls: 'num' }, { label: 'Sakit', cls: 'num' }, { label: 'Alpa', cls: 'num' }, { label: 'Sisa kuota', cls: 'num' }, { label: 'Kehadiran', cls: 'num' }],
        data.map((x) => [App.person(x.w), x.r.scheduled, x.r.hadir, x.r.terlambat ? '<span style="color:var(--st-warning);font-weight:600">' + x.r.terlambat + '</span>' : 0, x.r.weekendWork, x.r.izin, x.r.sakit, x.r.alpha ? '<span class="text-danger" style="font-weight:600">' + x.r.alpha + '</span>' : 0, x.q.remaining + '/' + x.q.quota, '<span class="badge ' + (x.rate >= 90 ? 'badge-success' : x.rate >= 75 ? 'badge-warning' : 'badge-danger') + '">' + x.rate + '%</span>']),
        { empty: 'Tidak ada operator yang cocok.', caption: 'Rekap absensi ' + U.fmtMonth(mk) }) + '</section>';

    U.$('#rmonth', el).addEventListener('change', function () { if (this.value) location.hash = '#/' + role + '/absensi/' + this.value; });
    U.$('#rtype', el).addEventListener('change', function () { recapState.type = this.value; App.refresh(); });
    U.$('#rsort', el).addEventListener('change', function () { recapState.sort = this.value; App.refresh(); });
    let tmr;
    U.$('#rq', el).addEventListener('input', function () { clearTimeout(tmr); const v = this.value; tmr = setTimeout(() => { recapState.q = v; App.refresh(); const i = U.$('#rq'); i.focus(); i.setSelectionRange(v.length, v.length); }, 300); });
    U.$('#csv-btn', el).addEventListener('click', () => Shared.csv('rekap-absensi-' + mk + '.csv', ['ID', 'Nama', 'Jenis alat', 'Terjadwal', 'Hadir', 'Terlambat', 'Lembur', 'Izin', 'Sakit', 'Alpa', 'Sisa kuota', 'Kehadiran %'],
      data.map((x) => [x.w.id, x.w.name, S.typeName(x.w.type), x.r.scheduled, x.r.hadir, x.r.terlambat, x.r.weekendWork, x.r.izin, x.r.sakit, x.r.alpha, x.q.remaining, x.rate])));
  }

  /* ================= Payroll table (shared) ================= */
  Shared.payrollTable = function (p) {
    const rows = p.lines.map((l) => [
      App.person(S.worker(l.workerId)), l.workDays, l.weekendDays, l.lateDays, l.izin + l.sakit + l.alpha,
      U.rp(l.base), U.rp(l.overtime), l.deduction ? '<span class="text-danger">−' + U.rp(l.deduction) + '</span>' : U.rp(0), '<b>' + U.rp(l.total) + '</b>'
    ]);
    const sum = (k) => p.lines.reduce((a, l) => a + l[k], 0);
    let h = U.table([{ label: 'Operator' }, { label: 'Hari kerja', cls: 'num' }, { label: 'Sab/Min', cls: 'num' }, { label: 'Telat', cls: 'num' }, { label: 'Tidak masuk', cls: 'num' }, { label: 'Upah pokok', cls: 'num' }, { label: 'Lembur', cls: 'num' }, { label: 'Potongan', cls: 'num' }, { label: 'Total', cls: 'num' }], rows, { caption: 'Rincian gaji ' + U.fmtMonth(p.period) });
    h = h.replace('</tbody></table>', '</tbody><tfoot><tr><td data-label="Total">Total ' + p.lines.length + ' operator</td><td class="num" data-label="Hari kerja">' + sum('workDays') + '</td><td class="num" data-label="Sab/Min">' + sum('weekendDays') + '</td><td class="num" data-label="Telat">' + sum('lateDays') + '</td><td class="num" data-label="Tidak masuk">' + (sum('izin') + sum('sakit') + sum('alpha')) + '</td><td class="num" data-label="Upah pokok">' + U.rp(sum('base')) + '</td><td class="num" data-label="Lembur">' + U.rp(sum('overtime')) + '</td><td class="num text-danger" data-label="Potongan">−' + U.rp(sum('deduction')) + '</td><td class="num" data-label="Total">' + U.rp(p.total) + '</td></tr></tfoot></table>');
    return h;
  };
  Shared.policy = function (s) {
    return '<dl class="kv"><dt>Upah harian</dt><dd>' + U.rp(s.dailyWage) + '</dd><dt>Lembur Sabtu/Minggu</dt><dd>×' + s.overtimeMultiplier + ' (' + U.rp(s.dailyWage * s.overtimeMultiplier) + '/hari)</dd><dt>Potongan terlambat</dt><dd>' + s.lateDeductionPct + '% upah hari itu</dd><dt>Sakit</dt><dd>' + (s.sickPaid ? 'Dibayar' : 'Tidak dibayar') + '</dd><dt>Izin / alpa</dt><dd>Tidak dibayar</dd></dl>';
  };

  /* ================= Admin: Gaji ================= */
  function gaji(el, args) {
    const cur = U.monthKey(U.today());
    const mk = args[0] && /^\d{4}-\d{2}$/.test(args[0]) ? args[0] : U.addMonths(cur, -1);
    const existing = S.payroll(mk);
    const hasSched = !!S.db.schedules[mk];
    const running = mk >= cur;
    const p = existing && existing.status !== 'rejected' ? existing : (hasSched ? S.computePayroll(mk) : null);
    const canSubmit = hasSched && !running && (!existing || existing.status === 'rejected');
    let status = '';
    if (existing) status = '<div class="alert ' + (existing.status === 'approved' ? 'alert-success' : existing.status === 'rejected' ? 'alert-danger' : 'alert-warning') + ' mb-16">' + U.icon(existing.status === 'approved' ? 'checkCircle' : existing.status === 'rejected' ? 'xCircle' : 'clock') + '<div><strong>' +
      (existing.status === 'pending' ? 'Diajukan ' + U.fmtDateTime(existing.submittedAt) + ' — menunggu persetujuan Manajemen' : existing.status === 'approved' ? 'Disetujui Manajemen ' + U.fmtDateTime(existing.decidedAt) + ' — siap dibayarkan' : 'Ditolak Manajemen: ' + U.esc(existing.note)) +
      '</strong>' + (existing.status === 'rejected' ? 'Perbaiki data (absensi/kebijakan) lalu ajukan ulang. Angka di bawah adalah perhitungan terbaru.' : 'Angka dikunci pada saat pengajuan.') + '</div></div>';
    else if (running) status = '<div class="alert alert-info mb-16">' + U.icon('info') + '<div><strong>Periode berjalan</strong>Ini estimasi sampai hari ini. Pengajuan dapat dilakukan setelah ' + U.fmtMonth(mk) + ' berakhir.</div></div>';

    el.innerHTML = App.pageHead('Penggajian', 'Gaji bulanan dihitung otomatis dari rekap absensi, lalu diajukan ke Manajemen untuk disetujui.',
      '<input type="month" id="gmonth" value="' + mk + '" aria-label="Pilih periode" style="width:auto">' + (p ? '<button type="button" class="btn btn-secondary" id="gcsv">' + U.icon('upload', 16) + 'CSV</button>' : '') +
      '<button type="button" class="btn btn-primary" id="gsubmit"' + (canSubmit ? '' : ' disabled aria-disabled="true"') + '>' + U.icon('send', 16) + (existing && existing.status === 'rejected' ? 'Ajukan ulang' : 'Ajukan ke Manajemen') + '</button>') +
      status +
      (p ? '<div class="grid grid-4 mb-16">' +
        App.stat('wallet', 'Total gaji ' + U.fmtMonth(mk), U.rp(p.total), p.lines.length + ' operator', 'highlight') +
        App.stat('calendar', 'Total lembur', U.rp(p.lines.reduce((a, l) => a + l.overtime, 0)), p.lines.reduce((a, l) => a + l.weekendDays, 0) + ' hari-orang Sab/Min', 'amber') +
        App.stat('clock', 'Potongan terlambat', U.rp(p.lines.reduce((a, l) => a + l.deduction, 0)), p.lines.reduce((a, l) => a + l.lateDays, 0) + ' kali terlambat', 'red') +
        App.stat('xCircle', 'Hari tidak dibayar', p.lines.reduce((a, l) => a + l.izin + l.alpha + (S.db.settings.sickPaid ? 0 : l.sakit), 0), 'izin, alpa' + (S.db.settings.sickPaid ? '' : ', sakit'), 'purple') + '</div>' +
        '<div class="grid grid-main"><section class="card"><div class="card-head"><h2 style="font-size:16px">Rincian per operator</h2></div>' + Shared.payrollTable(p) + '</section>' +
        '<aside class="card card-pad"><h2 style="font-size:16px" class="mb-16">Kebijakan yang dipakai</h2>' + Shared.policy(p.settingsSnapshot || S.db.settings) + '<p class="caption mt-16">Rumus: Σ(hari kerja × upah) + Σ(hari Sab/Min × upah × pengali) − Σ(potongan telat).</p></aside></div>'
        : '<div class="card card-pad"><div class="empty-state">' + U.icon('wallet', 32) + '<p>Tidak ada data jadwal untuk ' + U.fmtMonth(mk) + '.</p></div></div>');

    U.$('#gmonth', el).addEventListener('change', function () { if (this.value) location.hash = '#/admin/gaji/' + this.value; });
    const csv = U.$('#gcsv', el);
    if (csv) csv.addEventListener('click', () => Shared.csv('gaji-' + mk + '.csv', ['ID', 'Nama', 'Hari kerja', 'Sab/Min', 'Telat', 'Izin', 'Sakit', 'Alpa', 'Upah pokok', 'Lembur', 'Potongan', 'Total'], p.lines.map((l) => [l.workerId, l.name, l.workDays, l.weekendDays, l.lateDays, l.izin, l.sakit, l.alpha, Math.round(l.base), Math.round(l.overtime), Math.round(l.deduction), Math.round(l.total)])));
    U.$('#gsubmit', el).addEventListener('click', function () {
      if (this.disabled) return;
      U.confirm({ title: 'Ajukan gaji ' + U.fmtMonth(mk) + '?', message: 'Total <b>' + U.rp(p.total) + '</b> untuk ' + p.lines.length + ' operator akan dikirim ke Manajemen. Angka akan dikunci.', okText: 'Ajukan',
        onOk: () => { const r = S.submitPayroll(mk, ADMIN()); if (r.ok) { U.toast('Penggajian diajukan ke Manajemen.'); App.refresh(); } else U.toast(r.msg, 'error'); } });
    });
  }

  /* ================= Admin: Sertifikat ================= */
  const certState = { tab: 'requests', filter: '', q: '' };
  function sertifikat(el) {
    const db = S.db;
    const counts = { valid: 0, expiring: 0, expired: 0, review: 0 };
    db.workers.forEach((w) => counts[S.certStatus(w)]++);
    const pend = db.certRequests.filter((r) => r.status === 'pending');
    let content = '';
    if (certState.tab === 'requests') {
      content = U.table([{ label: 'Operator' }, { label: 'SIO lama' }, { label: 'SIO baru' }, { label: 'Dokumen' }, { label: 'Diajukan' }, { label: 'Aksi' }],
        pend.map(function (r) {
          const w = S.worker(r.workerId);
          return [App.person(w), U.esc(w.sio.number) + '<br><span class="caption">s.d. ' + U.fmtDate(w.sio.expiry) + '</span> ' + U.badge(w.sio.expiry < U.today() ? 'expired' : 'expiring'), '<b>' + U.esc(r.number) + '</b><br><span class="caption">s.d. ' + U.fmtDate(r.expiry) + '</span>',
            '<button type="button" class="btn btn-ghost btn-sm" data-doc="' + r.id + '">' + U.icon('eye', 16) + 'Lihat</button>', U.fmtDateTime(r.createdAt),
            '<div class="cell-actions"><button type="button" class="btn btn-success btn-sm" data-ok="' + r.id + '">' + U.icon('check', 16) + 'Verifikasi</button><button type="button" class="btn btn-secondary btn-sm" data-no="' + r.id + '">Tolak</button></div>'];
        }), { empty: 'Tidak ada pengajuan pembaruan SIO.', emptyIcon: 'award' });
    } else if (certState.tab === 'all') {
      const list = db.workers.filter((w) => (!certState.filter || S.certStatus(w) === certState.filter) && (!certState.q || w.name.toLowerCase().indexOf(certState.q.toLowerCase()) >= 0))
        .sort((a, b) => a.sio.expiry.localeCompare(b.sio.expiry));
      content = '<div class="toolbar"><div class="field"><label for="cf">Status</label><select id="cf"><option value="">Semua</option>' + ['expired', 'expiring', 'review', 'valid'].map((s) => '<option value="' + s + '"' + (certState.filter === s ? ' selected' : '') + '>' + U.badgeLabel(s) + '</option>').join('') + '</select></div>' +
        '<div class="field search"><label for="cq">Cari</label><div style="position:relative">' + U.icon('search', 18) + '<input type="search" id="cq" value="' + U.esc(certState.q) + '" placeholder="Nama operator" style="padding-left:38px"></div></div></div>' +
        U.table([{ label: 'Operator' }, { label: 'Nomor SIO' }, { label: 'Berlaku s.d.' }, { label: 'Sisa', cls: 'num' }, { label: 'Status' }],
          list.map((w) => { const left = U.diffDays(U.today(), w.sio.expiry); return [App.person(w), U.esc(w.sio.number), U.fmtDate(w.sio.expiry), left < 0 ? '<span class="text-danger">−' + Math.abs(left) + ' hr</span>' : left + ' hr', U.badge(S.certStatus(w))]; }), { empty: 'Tidak ada operator.' });
    } else {
      content = '<form id="guide-form" class="card-body" novalidate><div class="field"><label for="guide">Langkah pembaruan SIO (satu langkah per baris) <span class="req" aria-hidden="true">*</span></label><textarea id="guide" name="guide" rows="9" aria-describedby="guide-hint guide-err">' + U.esc(db.settings.sioGuide.join('\n')) + '</textarea><p class="hint" id="guide-hint">Ditampilkan ke operator di menu Sertifikat SIO. Minimal 3 langkah.</p><p class="field-error" id="guide-err" role="alert"></p></div><button type="submit" class="btn btn-primary">' + U.icon('check', 16) + 'Simpan panduan</button></form>';
    }
    el.innerHTML = App.pageHead('Sertifikat SIO Operator', 'Verifikasi pembaruan Surat Izin Operator. Operator dengan SIO kedaluwarsa otomatis tidak dijadwalkan; peringatan muncul ' + db.settings.certWarnDays + ' hari sebelum habis.') +
      '<div class="grid grid-4 mb-16">' + App.stat('checkCircle', 'Berlaku', counts.valid, '', 'green') + App.stat('alert', 'Segera habis', counts.expiring, '≤ ' + db.settings.certWarnDays + ' hari', 'amber') + App.stat('xCircle', 'Kedaluwarsa', counts.expired, 'tidak dapat dijadwalkan', 'red') + App.stat('clock', 'Sedang ditinjau', counts.review, '', '') + '</div>' +
      '<section class="card">' + Shared.tabs('Sertifikat', [{ key: 'requests', label: 'Pengajuan pembaruan', count: pend.length }, { key: 'all', label: 'Semua operator', count: db.workers.length }, { key: 'guide', label: 'Panduan pembaruan' }], certState.tab) + content + '</section>';

    Shared.bindTabs(el, (k) => { certState.tab = k; App.refresh(); const t = U.$('[role=tab][aria-selected=true]'); if (t) t.focus(); });
    const cf = U.$('#cf', el); if (cf) cf.addEventListener('change', function () { certState.filter = this.value; App.refresh(); });
    const cq = U.$('#cq', el); let tmr;
    if (cq) cq.addEventListener('input', function () { clearTimeout(tmr); const v = this.value; tmr = setTimeout(() => { certState.q = v; App.refresh(); const i = U.$('#cq'); i.focus(); i.setSelectionRange(v.length, v.length); }, 300); });
    const gf = U.$('#guide-form', el);
    if (gf) {
      const rules = { guide: (v) => (v.split('\n').filter((s) => s.trim()).length < 3 ? 'Minimal 3 langkah.' : '') };
      U.liveValidate(gf, rules);
      gf.addEventListener('submit', function (e) { e.preventDefault(); if (!U.validate(gf, rules)) return; db.settings.sioGuide = gf.elements.guide.value.split('\n').map((s) => s.trim()).filter(Boolean); S.log(ADMIN(), 'memperbarui panduan SIO'); S.save(); U.toast('Panduan disimpan dan tampil di akun operator.'); });
    }
    el.addEventListener('click', function (e) {
      const d = e.target.closest('[data-doc]'), ok = e.target.closest('[data-ok]'), no = e.target.closest('[data-no]');
      if (d) { const r = db.certRequests.find((x) => x.id === d.dataset.doc); Shared.viewImage(r.file, 'SIO baru — ' + S.worker(r.workerId).name); }
      if (ok) { const r = db.certRequests.find((x) => x.id === ok.dataset.ok); U.confirm({ title: 'Verifikasi SIO?', message: 'SIO <b>' + U.esc(r.number) + '</b> (berlaku s.d. ' + U.fmtDate(r.expiry) + ') akan menjadi SIO aktif <b>' + U.esc(S.worker(r.workerId).name) + '</b>, dan operator dapat dijadwalkan kembali.', okText: 'Verifikasi', onOk: () => { S.decideCert(r.id, true, '', ADMIN()); U.toast('SIO diverifikasi.'); App.refresh(); } }); }
      if (no) { const r = db.certRequests.find((x) => x.id === no.dataset.no); U.confirm({ title: 'Tolak pembaruan SIO?', message: 'Operator perlu mengunggah ulang dokumen yang benar.', okText: 'Tolak', danger: true, note: { label: 'Alasan', required: true, placeholder: 'mis. Foto buram, nomor tidak terbaca' }, onOk: (n) => { S.decideCert(r.id, false, n, ADMIN()); U.toast('Pengajuan ditolak.', 'info'); App.refresh(); } }); }
    });
  }

  /* ================= Admin: Alat & kerusakan ================= */
  const alatState = { tab: 'active' };
  function alat(el) {
    const db = S.db;
    const active = db.damage.filter((d) => d.status !== 'selesai');
    const done = db.damage.filter((d) => d.status === 'selesai');
    let content;
    if (alatState.tab === 'fleet') {
      const today = U.today();
      const opOf = (uid) => { const w = db.workers.find((x) => S.cell(x.id, today) === uid); return w ? w.name : '-'; };
      content = U.table([{ label: 'Unit' }, { label: 'Jenis' }, { label: 'Model' }, { label: 'Meter terakhir', cls: 'num' }, { label: 'Operator hari ini' }, { label: 'Status' }],
        db.equipment.map((e) => ['<b>' + e.id + '</b>', S.typeName(e.type), U.esc(e.model), U.num(e.meter), U.esc(opOf(e.id)), U.badge(e.status)]), { caption: 'Daftar armada' });
    } else {
      const list = alatState.tab === 'active' ? active : done;
      content = '<div class="card-body stack-16">' + (list.length ? list.map((r) => Shared.damageCard(r, 'admin')).join('') : '<div class="empty-state">' + U.icon('checkCircle', 32) + '<p>Tidak ada laporan.</p></div>') + '</div>';
    }
    el.innerHTML = App.pageHead('Alat & Kerusakan', 'Laporan otomatis dari checklist operator. Alur: Dilaporkan → diteruskan ke Manajemen → perintah perbaikan → Admin memperbaiki → verifikasi Manajemen.') +
      '<section class="card card-pad mb-16"><h2 style="font-size:16px" class="mb-16">Status armada</h2>' + Shared.fleetBar() + '</section>' +
      '<section class="card" id="dmg-root">' + Shared.tabs('Alat', [{ key: 'active', label: 'Laporan aktif', count: active.length }, { key: 'done', label: 'Selesai', count: done.length }, { key: 'fleet', label: 'Armada', count: db.equipment.length }], alatState.tab) + content + '</section>';
    Shared.bindTabs(el, (k) => { alatState.tab = k; App.refresh(); const t = U.$('[role=tab][aria-selected=true]'); if (t) t.focus(); });
    Shared.bindDamage(U.$('#dmg-root', el), ADMIN());
  }

  window.Shared = Shared;
  window.Views = window.Views || {};
  window.Views.admin = { dashboard: dashboard, jadwal: jadwal, izin: izin, absensi: absensi, gaji: gaji, sertifikat: sertifikat, alat: alat };
})();
