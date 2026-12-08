/* Manajemen views */
(function () {
  'use strict';
  const S = Store;
  const MGR = () => S.db.users.manajemen.name;

  function dashboard(el) {
    const db = S.db;
    const mk = U.monthKey(U.today());
    const pend = db.payrolls.filter((p) => p.status === 'pending');
    let sched = 0, present = 0;
    db.workers.forEach(function (w) { const r = S.monthRecap(w.id, mk); sched += r.scheduled; present += r.hadir + r.terlambat; });
    const rate = sched ? Math.round(present / sched * 100) : 0;
    const op = db.equipment.filter((e) => e.status === 'operational').length;
    const compliant = db.workers.filter((w) => S.certStatus(w) !== 'expired').length;
    const att = Shared.attendanceSeries(14);
    const decide = db.damage.filter((d) => d.status === 'diteruskan' || d.status === 'verifikasi');
    const repairCost = db.damage.filter((d) => d.repairCost && d.status === 'selesai').reduce((a, d) => a + d.repairCost, 0);
    const pipeline = ['dilaporkan', 'diteruskan', 'perbaikan', 'verifikasi', 'selesai'].map((s) => [s, db.damage.filter((d) => d.status === s).length]);

    el.innerHTML = App.pageHead('Dashboard Manajemen', 'Ringkasan keputusan & kinerja operasional · ' + U.fmtDateLong(U.today())) +
      '<div class="grid grid-4">' +
      App.stat('wallet', 'Gaji menunggu persetujuan', pend.length ? U.rp(pend.reduce((a, p) => a + p.total, 0)) : 'Rp0', pend.length ? pend.map((p) => U.fmtMonth(p.period)).join(', ') : 'Tidak ada pengajuan', 'highlight', '#/manajemen/gaji') +
      App.stat('chart', 'Kehadiran bulan ini', rate + '%', present + ' dari ' + sched + ' hari-orang', rate >= 90 ? 'green' : 'amber', '#/manajemen/absensi') +
      App.stat('truck', 'Unit operasional', op + ' <small class="caption">/ ' + db.equipment.length + '</small>', Math.round(op / db.equipment.length * 100) + '% ketersediaan armada', 'purple', '#/manajemen/kerusakan') +
      App.stat('shield', 'Kepatuhan SIO', Math.round(compliant / db.workers.length * 100) + '%', (db.workers.length - compliant) + ' operator SIO kedaluwarsa', compliant === db.workers.length ? 'green' : 'red') +
      '</div>' +
      '<div class="grid grid-main mt-24">' +
      '<section class="card"><div class="card-head"><div><h2 style="font-size:16px">Kehadiran 14 hari terakhir</h2><p>Operator per status</p></div></div><div class="card-body">' + App.barChart(att.labels, att.series, { stacked: true, label: 'Grafik kehadiran' }) + '</div></section>' +
      '<section class="card"><div class="card-head"><h2 style="font-size:16px">Menunggu keputusan Anda</h2><span class="badge badge-danger">' + (decide.length + pend.length) + '</span></div><ul class="activity">' +
      pend.map((p) => '<li><span class="notif-ic warn" style="width:32px;height:32px;border-radius:8px;display:grid;place-items:center;background:var(--st-warning-bg);color:var(--st-warning)">' + U.icon('wallet', 16) + '</span><div><a href="#/manajemen/gaji">Penggajian ' + U.fmtMonth(p.period) + '</a><time>' + U.rp(p.total) + '</time></div></li>').join('') +
      decide.map((d) => '<li><span style="width:32px;height:32px;border-radius:8px;display:grid;place-items:center;background:var(--st-danger-bg);color:var(--st-danger)">' + U.icon('wrench', 16) + '</span><div><a href="#/manajemen/kerusakan">' + d.id + ' · ' + d.unitId + '</a><time>' + U.badgeLabel(d.status) + '</time></div></li>').join('') +
      (decide.length + pend.length ? '' : '<li class="caption">Tidak ada yang menunggu.</li>') + '</ul></section></div>' +
      '<div class="grid grid-2 mt-24">' +
      '<section class="card card-pad"><h2 style="font-size:16px" class="mb-16">Alur perbaikan alat</h2><div class="flow">' + pipeline.map((p, i) => '<span class="' + (p[1] ? 'on' : '') + '">' + U.badgeLabel(p[0]) + ' · ' + p[1] + '</span>' + (i < 4 ? U.icon('chevronRight', 12) : '')).join('') + '</div>' +
      '<div class="mt-24">' + Shared.fleetBar() + '</div><p class="caption mt-16">Biaya perbaikan selesai: <b>' + U.rp(repairCost) + '</b></p></section>' +
      '<section class="card"><div class="card-head"><h2 style="font-size:16px">Aktivitas terbaru</h2></div>' + Shared.activity(6) + '</section></div>';
  }

  const gajiState = { sel: null };
  function gaji(el) {
    const list = S.db.payrolls.slice().sort((a, b) => b.period.localeCompare(a.period));
    if (!list.length) {
      el.innerHTML = App.pageHead('Persetujuan Gaji', '') + '<div class="card card-pad"><div class="empty-state">' + U.icon('wallet', 32) + '<p>Belum ada pengajuan gaji dari Admin.</p></div></div>';
      return;
    }
    const sel = list.find((p) => p.id === gajiState.sel) || list.find((p) => p.status === 'pending') || list[0];
    const s = sel.settingsSnapshot;
    el.innerHTML = App.pageHead('Persetujuan Gaji', 'Tinjau rincian gaji bulanan yang diajukan Admin, lalu setujui atau tolak dengan catatan.') +
      '<div class="row mb-16" role="list" aria-label="Periode">' + list.map((p) => '<button type="button" role="listitem" class="btn ' + (p.id === sel.id ? 'btn-primary' : 'btn-secondary') + ' btn-sm" data-sel="' + p.id + '"' + (p.id === sel.id ? ' aria-current="true"' : '') + '>' + U.fmtMonth(p.period) + ' · ' + U.badgeLabel(p.status) + '</button>').join('') + '</div>' +
      '<div class="grid grid-4 mb-16">' +
      App.stat('wallet', 'Total ' + U.fmtMonth(sel.period), U.rp(sel.total), sel.lines.length + ' operator', 'highlight') +
      App.stat('calendar', 'Lembur Sab/Min', U.rp(sel.lines.reduce((a, l) => a + l.overtime, 0)), sel.lines.reduce((a, l) => a + l.weekendDays, 0) + ' hari-orang', 'amber') +
      App.stat('clock', 'Potongan terlambat', U.rp(sel.lines.reduce((a, l) => a + l.deduction, 0)), sel.lines.reduce((a, l) => a + l.lateDays, 0) + ' kali', 'red') +
      App.stat('users', 'Rata-rata per operator', U.rp(sel.total / sel.lines.length), 'diajukan ' + U.esc(sel.submittedBy || '-'), '') + '</div>' +
      '<div class="grid grid-main"><section class="card"><div class="card-head"><div><h2 style="font-size:16px">Rincian ' + U.fmtMonth(sel.period) + '</h2><p>Diajukan ' + U.fmtDateTime(sel.submittedAt) + '</p></div>' + U.badge(sel.status) + '</div>' + Shared.payrollTable(sel) + '</section>' +
      '<aside class="stack-16"><section class="card card-pad"><h2 style="font-size:16px" class="mb-16">Keputusan</h2>' +
      (sel.status === 'pending'
        ? '<p class="text-secondary mb-16">Setujui agar gaji dapat dibayarkan, atau tolak dengan alasan agar Admin memperbaiki.</p><div class="stack-8"><button type="button" class="btn btn-success btn-block" id="p-ok">' + U.icon('check', 16) + 'Setujui ' + U.rp(sel.total) + '</button><button type="button" class="btn btn-secondary btn-block" id="p-no">Tolak & beri catatan</button></div>'
        : '<div class="alert ' + (sel.status === 'approved' ? 'alert-success' : 'alert-danger') + '">' + U.icon(sel.status === 'approved' ? 'checkCircle' : 'xCircle') + '<div><strong>' + U.badgeLabel(sel.status) + ' ' + U.fmtDateTime(sel.decidedAt) + '</strong>' + U.esc(sel.note || '') + '</div></div>') +
      '</section><section class="card card-pad"><h2 style="font-size:16px" class="mb-16">Kebijakan pada pengajuan</h2>' + Shared.policy(s) + '</section></aside></div>';

    el.addEventListener('click', function (e) { const b = e.target.closest('[data-sel]'); if (b) { gajiState.sel = b.dataset.sel; App.refresh(); } });
    const ok = U.$('#p-ok', el), no = U.$('#p-no', el);
    if (ok) ok.addEventListener('click', () => U.confirm({ title: 'Setujui gaji ' + U.fmtMonth(sel.period) + '?', message: 'Total <b>' + U.rp(sel.total) + '</b> untuk ' + sel.lines.length + ' operator akan disetujui untuk dibayarkan.', okText: 'Setujui', onOk: () => { S.decidePayroll(sel.id, true, '', MGR()); U.toast('Gaji ' + U.fmtMonth(sel.period) + ' disetujui.'); App.refresh(); } }));
    if (no) no.addEventListener('click', () => U.confirm({ title: 'Tolak pengajuan gaji?', message: 'Admin akan menerima catatan Anda dan mengajukan ulang.', okText: 'Tolak', danger: true, note: { label: 'Alasan penolakan', required: true, placeholder: 'mis. Cek ulang alpa OP014 tanggal 12' }, onOk: (n) => { S.decidePayroll(sel.id, false, n, MGR()); U.toast('Pengajuan ditolak dan dikembalikan ke Admin.', 'info'); App.refresh(); } }));
  }

  const dmgState = { tab: 'decide' };
  function kerusakan(el) {
    const db = S.db;
    const groups = {
      decide: db.damage.filter((d) => d.status === 'diteruskan' || d.status === 'verifikasi'),
      progress: db.damage.filter((d) => d.status === 'dilaporkan' || d.status === 'perbaikan'),
      done: db.damage.filter((d) => d.status === 'selesai')
    };
    const list = groups[dmgState.tab];
    el.innerHTML = App.pageHead('Kerusakan Alat', 'Terima laporan kerusakan dari Admin, perintahkan perbaikan, lalu verifikasi hasilnya sebelum unit kembali beroperasi.') +
      '<section class="card" id="dmg-root">' + Shared.tabs('Kerusakan', [{ key: 'decide', label: 'Perlu keputusan', count: groups.decide.length }, { key: 'progress', label: 'Sedang diproses', count: groups.progress.length }, { key: 'done', label: 'Selesai', count: groups.done.length }], dmgState.tab) +
      '<div class="card-body stack-16">' + (list.length ? list.map((r) => Shared.damageCard(r, 'manajemen')).join('') : '<div class="empty-state">' + U.icon('checkCircle', 32) + '<p>Tidak ada laporan di sini.</p></div>') + '</div></section>';
    Shared.bindTabs(el, (k) => { dmgState.tab = k; App.refresh(); const t = U.$('[role=tab][aria-selected=true]'); if (t) t.focus(); });
    Shared.bindDamage(U.$('#dmg-root', el), MGR());
  }

  function pengaturan(el) {
    const s = S.db.settings;
    const f = (name, label, type, attrs, hint, val) => '<div class="field"><label for="' + name + '">' + label + ' <span class="req" aria-hidden="true">*</span></label><input type="' + type + '" id="' + name + '" name="' + name + '" value="' + U.esc(val !== undefined ? val : s[name]) + '" ' + attrs + ' aria-describedby="' + name + '-hint ' + name + '-err"><p class="hint" id="' + name + '-hint">' + hint + '</p><p class="field-error" id="' + name + '-err" role="alert"></p></div>';
    el.innerHTML = App.pageHead('Pengaturan Kebijakan', 'Kebijakan ini dipakai untuk kuota izin, absensi, peringatan SIO, dan perhitungan gaji. Gaji yang sudah diajukan tidak berubah.') +
      '<form id="set-form" class="card" novalidate><div class="card-body">' +
      '<h2 style="font-size:16px" class="mb-16">Izin & absensi</h2><div class="form-grid">' +
      f('leaveQuota', 'Kuota izin pribadi per tahun (hari)', 'number', 'min="0" max="30" step="1" inputmode="numeric"', 'Jika habis, operator tidak dapat mengajukan izin. Sakit dengan surat dokter tidak dihitung.') +
      f('workStart', 'Jam masuk', 'time', '', 'Absen setelah jam ini tercatat terlambat.') +
      f('certWarnDays', 'Peringatan SIO sebelum habis (hari)', 'number', 'min="7" max="120" step="1" inputmode="numeric"', 'Operator & Admin mendapat peringatan.') +
      '</div><h2 style="font-size:16px" class="mb-16 mt-8">Penggajian</h2><div class="form-grid">' +
      f('dailyWage', 'Upah harian (Rp)', 'number', 'min="50000" max="5000000" step="1000" inputmode="numeric"', 'Sama untuk semua jenis alat.') +
      f('overtimeMultiplier', 'Pengali lembur Sabtu/Minggu', 'number', 'min="1" max="3" step="0.1" inputmode="decimal"', 'mis. 1,5 = upah × 1,5') +
      f('lateDeductionPct', 'Potongan terlambat (% upah harian)', 'number', 'min="0" max="100" step="1" inputmode="numeric"', 'Dipotong dari upah hari keterlambatan.') +
      '<div class="field"><span class="label">Sakit dengan surat dokter</span><label class="switch"><input type="checkbox" name="sickPaid" id="sickPaid"' + (s.sickPaid ? ' checked' : '') + '><span class="track" aria-hidden="true"></span><span>Tetap dibayar</span></label><p class="hint">Bila nonaktif, hari sakit tidak dibayar.</p></div>' +
      '</div><div class="alert alert-info">' + U.icon('info') + '<div><strong>Pratinjau</strong><span id="preview" aria-live="polite"></span></div></div></div>' +
      '<div class="card-foot"><button type="button" class="btn btn-ghost" id="set-reset">Kembalikan bawaan</button><button type="submit" class="btn btn-primary">' + U.icon('check', 16) + 'Simpan kebijakan</button></div></form>';

    const form = U.$('#set-form', el);
    const between = (lo, hi, label, int) => (v) => { if (v === '') return label + ' wajib diisi.'; const n = Number(v); if (!Number.isFinite(n)) return 'Masukkan angka.'; if (int && !Number.isInteger(n)) return 'Harus bilangan bulat.'; if (n < lo || n > hi) return 'Nilai harus antara ' + U.num(lo) + ' dan ' + U.num(hi) + '.'; return ''; };
    const rules = {
      leaveQuota: between(0, 30, 'Kuota', true), certWarnDays: between(7, 120, 'Hari peringatan', true), dailyWage: between(50000, 5000000, 'Upah', true),
      overtimeMultiplier: between(1, 3, 'Pengali'), lateDeductionPct: between(0, 100, 'Potongan', true),
      workStart: (v) => (/^\d{2}:\d{2}$/.test(v) ? '' : 'Isi jam masuk (JJ:MM).')
    };
    const prev = function () {
      const w = Number(form.elements.dailyWage.value) || 0, m = Number(form.elements.overtimeMultiplier.value) || 0, p = Number(form.elements.lateDeductionPct.value) || 0;
      U.$('#preview', form).textContent = ' Hari kerja biasa ' + U.rp(w) + ' · Sabtu/Minggu ' + U.rp(w * m) + ' · terlambat di hari biasa dibayar ' + U.rp(w * (1 - p / 100)) + '.';
    };
    form.addEventListener('input', prev); prev();
    U.liveValidate(form, rules);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!U.validate(form, rules)) return;
      Object.assign(s, {
        leaveQuota: Number(form.elements.leaveQuota.value), workStart: form.elements.workStart.value, certWarnDays: Number(form.elements.certWarnDays.value),
        dailyWage: Number(form.elements.dailyWage.value), overtimeMultiplier: Number(form.elements.overtimeMultiplier.value), lateDeductionPct: Number(form.elements.lateDeductionPct.value), sickPaid: form.elements.sickPaid.checked
      });
      S.log(MGR(), 'memperbarui kebijakan (kuota ' + s.leaveQuota + ' hari, upah ' + U.rp(s.dailyWage) + ')');
      S.save();
      U.toast('Kebijakan disimpan.');
    });
    U.$('#set-reset', el).addEventListener('click', function () {
      const d = { leaveQuota: 5, workStart: '07:00', certWarnDays: 30, dailyWage: 300000, overtimeMultiplier: 1.5, lateDeductionPct: 25 };
      Object.keys(d).forEach((k) => { form.elements[k].value = d[k]; U.setError(form.elements[k], ''); });
      form.elements.sickPaid.checked = false; prev();
      U.toast('Nilai bawaan diisi. Klik Simpan untuk menerapkan.', 'info');
    });
  }

  window.Views = window.Views || {};
  window.Views.manajemen = {
    dashboard: dashboard, gaji: gaji, kerusakan: kerusakan, pengaturan: pengaturan,
    absensi: function (el, args) { return Views.admin.absensi(el, args); }
  };
})();
