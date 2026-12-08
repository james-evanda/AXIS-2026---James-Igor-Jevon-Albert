/* data store (localStorage) + business rules + demo seed */
(function () {
  'use strict';
  const KEY = 'albera:data:v1';
  const SESSION_KEY = 'albera:session';

  const CHECKLIST = [
    'Oli mesin', 'Oli hidrolik', 'Air radiator', 'Ban / track', 'Lampu & sein',
    'Kaca & spion', 'Klakson & alarm mundur', 'APAR (pemadam)', 'Bucket / attachment', 'Kebocoran oli / solar'
  ];
  const EQUIP_TYPES = [
    { code: 'EXC', name: 'Excavator', model: 'Komatsu PC200-8', units: 12, workers: 17 },
    { code: 'DT', name: 'Dump Truck', model: 'Hino FM 260 JD', units: 8, workers: 11 },
    { code: 'BLD', name: 'Bulldozer', model: 'CAT D6R', units: 6, workers: 8 },
    { code: 'WL', name: 'Wheel Loader', model: 'Komatsu WA200', units: 5, workers: 7 },
    { code: 'MG', name: 'Motor Grader', model: 'CAT 120K', units: 3, workers: 4 },
    { code: 'VR', name: 'Vibro Roller', model: 'Sakai SV512', units: 2, workers: 3 }
  ];
  const ASSEMBLY_POINTS = ['Pos Kumpul Utama — Workshop Cikarang', 'Pos Kumpul B — Gerbang Proyek Tol', 'Pos Kumpul C — Base Camp Quarry'];

  const DEFAULT_SETTINGS = {
    leaveQuota: 5,
    dailyWage: 300000,
    overtimeMultiplier: 1.5,
    lateDeductionPct: 25,
    workStart: '07:00',
    sickPaid: false,
    certWarnDays: 30,
    sioGuide: [
      'Siapkan dokumen: KTP, SIO lama, surat keterangan sehat, pas foto 3x4 latar merah.',
      'Daftar pelatihan & uji kompetensi ulang di lembaga K3 yang ditunjuk Disnaker / Kemnaker.',
      'Ikuti uji teori dan praktik pengoperasian alat berat sesuai jenis unit.',
      'Terima SIO baru dari Disnaker / Kemnaker (masa berlaku umumnya 5 tahun).',
      'Foto / scan SIO baru, lalu unggah melalui menu "Sertifikat SIO" di aplikasi ini.',
      'Tunggu verifikasi Admin. Setelah disetujui, Anda dapat dijadwalkan kerja kembali.'
    ]
  };

  const FIRST = ['Budi', 'Agus', 'Joko', 'Slamet', 'Hendra', 'Dedi', 'Rudi', 'Andi', 'Bambang', 'Eko', 'Yusuf', 'Fajar', 'Rizky', 'Dimas', 'Wahyu', 'Teguh', 'Arif', 'Imam', 'Sutrisno', 'Heri', 'Iwan', 'Aldi', 'Gilang', 'Bayu', 'Rahmat'];
  const LAST = ['Santoso', 'Saputra', 'Wijaya', 'Hidayat', 'Pratama', 'Setiawan', 'Gunawan', 'Nugroho', 'Kurniawan', 'Prasetyo', 'Siregar', 'Simanjuntak', 'Lubis', 'Harahap', 'Purba', 'Ramadhan', 'Firmansyah', 'Maulana', 'Sitompul', 'Wibowo'];

  let db = null;

  /* ---------- persistence ---------- */
  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        db = JSON.parse(raw);
        db.settings = Object.assign({}, DEFAULT_SETTINGS, db.settings || {});
        ensureSchedule(U.monthKey(U.today()));
        return;
      }
    } catch (e) { /* corrupted or blocked storage → reseed */ }
    db = seed();
    save();
  }
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(db));
    } catch (e) {
      U.toast('Penyimpanan browser penuh. Hapus beberapa foto atau reset data demo.', 'error');
    }
  }
  function reset() {
    try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
    db = seed();
    save();
  }

  /* ---------- session (simulated login) ---------- */
  function getSession() {
    try { return JSON.parse(sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(SESSION_KEY) || 'null'); } catch (e) { return null; }
  }
  function setSession(s) {
    try {
      if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s));
      else localStorage.removeItem(SESSION_KEY);
    } catch (e) { /* ignore */ }
  }

  /* ---------- lookups ---------- */
  const worker = (id) => db.workers.find((w) => w.id === id);
  const unit = (id) => db.equipment.find((e) => e.id === id);
  const typeName = (code) => (EQUIP_TYPES.find((t) => t.code === code) || {}).name || code;

  function log(actor, text, link) {
    db.activity.unshift({ id: U.uid('act'), at: Date.now(), actor: actor, text: text, link: link || '' });
    db.activity = db.activity.slice(0, 150);
  }

  /* ---------- SIO certificate status ---------- */
  function certStatus(w) {
    const today = U.today();
    if (w.sio.expiry < today) return 'expired';
    if (db.certRequests.some((r) => r.workerId === w.id && r.status === 'pending')) return 'review';
    if (U.diffDays(today, w.sio.expiry) <= db.settings.certWarnDays) return 'expiring';
    return 'valid';
  }
  const canWork = (w) => w.active && w.sio.expiry >= U.today();

  /* ---------- Scheduling ----------
     Rotasi 5 kerja / 2 libur. Pekerja dibagi 7 grup; tiap minggu hari libur grup bergeser 1 hari
     sehingga giliran kerja Sabtu/Minggu (overtime) adil. Pekerja dengan SIO kedaluwarsa tidak dijadwalkan. */
  function weekIndex(iso) {
    // weeks start Sunday; anchor 2023-01-01 (a Sunday)
    return Math.floor(U.diffDays('2023-01-01', iso) / 7);
  }
  function rotationOff(workerIdx, iso) {
    const g = workerIdx % 7;
    const w = weekIndex(iso);
    const d = U.dow(iso);
    const off1 = (g + w) % 7;
    const off2 = (g + w + 1) % 7;
    return d === off1 || d === off2;
  }
  function generateSchedule(mk, opts) {
    opts = opts || {};
    const dates = U.monthDates(mk);
    const today = U.today();
    const prev = db.schedules[mk];
    const sched = { generatedAt: Date.now(), cells: {} };
    db.workers.forEach(function (w) { sched.cells[w.id] = {}; });
    dates.forEach(function (date) {
      const pool = {}; // available units by type
      db.equipment.forEach(function (e) {
        if (e.status === 'operational') (pool[e.type] = pool[e.type] || []).push(e.id);
      });
      db.workers.forEach(function (w, idx) {
        // keep history: past days are not regenerated when re-generating current month
        if (opts.keepPast && prev && date < today && prev.cells[w.id] && prev.cells[w.id][date]) {
          sched.cells[w.id][date] = prev.cells[w.id][date];
          return;
        }
        const expired = w.sio.expiry < date;
        if (!w.active || expired) { sched.cells[w.id][date] = 'X'; return; }
        if (rotationOff(idx, date)) { sched.cells[w.id][date] = 'L'; return; }
        const list = pool[w.type] || [];
        sched.cells[w.id][date] = list.length ? list.shift() : 'C';
      });
    });
    db.schedules[mk] = sched;
    return sched;
  }
  function ensureSchedule(mk) {
    if (!db.schedules[mk]) {
      generateSchedule(mk);
      save();
    }
  }
  function cell(workerId, date) {
    const s = db.schedules[U.monthKey(date)];
    if (!s || !s.cells[workerId]) return null;
    return s.cells[workerId][date] || null;
  }
  const isWorkCell = (c) => c && c !== 'L' && c !== 'X';
  function toggleCell(workerId, date) {
    const w = worker(workerId);
    const s = db.schedules[U.monthKey(date)];
    const cur = s.cells[workerId][date];
    if (w.sio.expiry < date) return { ok: false, msg: 'SIO ' + w.name + ' sudah kedaluwarsa pada tanggal ini. Tidak boleh dijadwalkan.' };
    if (date < U.today()) return { ok: false, msg: 'Jadwal hari yang sudah lewat tidak dapat diubah.' };
    if (isWorkCell(cur)) {
      s.cells[workerId][date] = 'L';
    } else {
      const used = new Set(db.workers.map((x) => s.cells[x.id][date]));
      const free = db.equipment.find((e) => e.type === w.type && e.status === 'operational' && !used.has(e.id));
      s.cells[workerId][date] = free ? free.id : 'C';
    }
    save();
    return { ok: true, value: s.cells[workerId][date] };
  }

  /* ---------- Leave ---------- */
  function leaveOn(workerId, date) {
    return db.leaves.find((l) => l.workerId === workerId && l.status === 'approved' && date >= l.start && date <= l.end) || null;
  }
  function quotaInfo(workerId, year) {
    const y = String(year || U.today().slice(0, 4));
    const mine = db.leaves.filter((l) => l.workerId === workerId && l.type === 'izin' && l.start.slice(0, 4) === y);
    const used = mine.filter((l) => l.status === 'approved').reduce((a, l) => a + l.days, 0);
    const pending = mine.filter((l) => l.status === 'pending').reduce((a, l) => a + l.days, 0);
    const quota = db.settings.leaveQuota;
    return { quota: quota, used: used, pending: pending, remaining: Math.max(0, quota - used - pending) };
  }
  function submitLeave(data) {
    const days = U.daysBetween(data.start, data.end).length;
    const rec = {
      id: U.uid('LV'), workerId: data.workerId, type: data.type, start: data.start, end: data.end, days: days,
      reason: data.reason, attachment: data.attachment || null, status: 'pending', createdAt: Date.now(), note: ''
    };
    db.leaves.unshift(rec);
    log(worker(data.workerId).name, 'mengajukan ' + (data.type === 'sakit' ? 'izin sakit' : 'izin') + ' ' + days + ' hari', '#/admin/izin');
    save();
    return rec;
  }
  function decideLeave(id, approve, note, actor) {
    const l = db.leaves.find((x) => x.id === id);
    if (!l || l.status !== 'pending') return { ok: false, msg: 'Pengajuan sudah diproses.' };
    if (approve && l.type === 'izin') {
      const q = quotaInfo(l.workerId, l.start.slice(0, 4));
      if (q.used + l.days > q.quota) return { ok: false, msg: 'Kuota izin pekerja tidak mencukupi.' };
    }
    l.status = approve ? 'approved' : 'rejected';
    l.note = note || '';
    l.decidedAt = Date.now();
    l.decidedBy = actor;
    log(actor, (approve ? 'menyetujui' : 'menolak') + ' izin ' + worker(l.workerId).name, '#/pekerja/izin');
    save();
    return { ok: true };
  }

  /* ---------- Attendance ---------- */
  function attendance(workerId, date) {
    return db.attendance.find((a) => a.workerId === workerId && a.date === date) || null;
  }
  function isLate(time) {
    return time > db.settings.workStart;
  }
  function checkIn(workerId, point) {
    const today = U.today();
    const time = U.nowTime();
    const rec = { id: U.uid('AB'), workerId: workerId, date: today, time: time, point: point, status: isLate(time) ? 'terlambat' : 'hadir' };
    db.attendance.push(rec);
    log(worker(workerId).name, 'absen di ' + point + ' pukul ' + time + (rec.status === 'terlambat' ? ' (terlambat)' : ''), '#/admin/absensi');
    save();
    return rec;
  }
  /* status of a worker on a date — single source of truth for recap, payroll & calendar */
  function dayStatus(workerId, date) {
    const today = U.today();
    const c = cell(workerId, date);
    const lv = leaveOn(workerId, date);
    if (lv && (isWorkCell(c) || !c)) return lv.type === 'sakit' ? 'sakit' : 'izin';
    if (c === 'X') return 'nonaktif';
    if (c === 'L' || !c) return 'libur';
    const a = attendance(workerId, date);
    if (a) return a.status;
    if (date < today) return 'alpha';
    if (date === today) return 'belum';
    return 'terjadwal';
  }
  function monthRecap(workerId, mk) {
    const r = { hadir: 0, terlambat: 0, izin: 0, sakit: 0, alpha: 0, libur: 0, weekendWork: 0, scheduled: 0 };
    const limit = U.today();
    U.monthDates(mk).forEach(function (d) {
      const st = dayStatus(workerId, d);
      if (d >= limit && st !== 'hadir' && st !== 'terlambat') return; // count only realized days
      if (r[st] !== undefined) r[st]++;
      if (st === 'hadir' || st === 'terlambat') {
        if (U.isWeekend(d)) r.weekendWork++;
      }
      if (['hadir', 'terlambat', 'izin', 'sakit', 'alpha'].indexOf(st) >= 0) r.scheduled++;
    });
    return r;
  }

  /* ---------- Work logs (check-in / check-out equipment) ---------- */
  function workLog(workerId, date) {
    return db.workLogs.find((l) => l.workerId === workerId && l.date === date) || null;
  }
  function lastMeter(unitId) {
    const u = unit(unitId);
    return u ? u.meter : 0;
  }
  function reportFromChecklist(workerId, unitId, checklist, phase, photo) {
    const issues = Object.keys(checklist).filter((k) => checklist[k].state !== 'baik').map((k) => ({ item: k, state: checklist[k].state, note: checklist[k].note }));
    if (!issues.length) return null;
    const rep = {
      id: 'KR-' + String(db.damage.length + 101).padStart(4, '0'), unitId: unitId, workerId: workerId, date: U.today(), phase: phase,
      issues: issues, photo: photo || null, status: 'dilaporkan', createdAt: Date.now(),
      timeline: [{ at: Date.now(), by: worker(workerId).name, action: 'Melaporkan ' + issues.length + ' temuan saat ' + (phase === 'start' ? 'cek awal' : 'cek akhir') }]
    };
    db.damage.unshift(rep);
    const u = unit(unitId);
    if (u && issues.some((i) => i.state === 'rusak' || i.state === 'hilang')) u.status = 'damaged';
    log(worker(workerId).name, 'melaporkan temuan pada unit ' + unitId, '#/admin/alat');
    return rep;
  }
  function startWork(workerId, data) {
    const rec = {
      id: U.uid('WL'), workerId: workerId, date: U.today(), unitId: data.unitId,
      start: { time: U.nowTime(), meter: data.meter, photo: data.photo, checklist: data.checklist },
      end: null
    };
    db.workLogs.push(rec);
    const rep = reportFromChecklist(workerId, data.unitId, data.checklist, 'start', data.photo);
    log(worker(workerId).name, 'memulai kerja dengan unit ' + data.unitId + ' (meter ' + data.meter + ')', '#/admin/alat');
    save();
    return { log: rec, report: rep };
  }
  function endWork(workerId, data) {
    const rec = workLog(workerId, U.today());
    rec.end = { time: U.nowTime(), meter: data.meter, photo: data.photo, checklist: data.checklist };
    const u = unit(rec.unitId);
    if (u) u.meter = data.meter;
    const rep = reportFromChecklist(workerId, rec.unitId, data.checklist, 'end', data.photo);
    log(worker(workerId).name, 'menyelesaikan kerja unit ' + rec.unitId + ' (meter ' + data.meter + ')', '#/admin/alat');
    save();
    return { log: rec, report: rep };
  }

  /* ---------- Damage → repair workflow ---------- */
  function damageAction(id, action, actor, note, extra) {
    const r = db.damage.find((x) => x.id === id);
    if (!r) return { ok: false, msg: 'Laporan tidak ditemukan.' };
    const u = unit(r.unitId);
    const flow = {
      forward: ['dilaporkan', 'diteruskan', 'Meneruskan laporan ke Manajemen'],
      order: ['diteruskan', 'perbaikan', 'Memerintahkan perbaikan'],
      done: ['perbaikan', 'verifikasi', 'Menandai perbaikan selesai'],
      approve: ['verifikasi', 'selesai', 'Menyetujui hasil perbaikan'],
      returnBack: ['verifikasi', 'perbaikan', 'Mengembalikan: perbaikan belum sesuai']
    }[action];
    if (!flow || r.status !== flow[0]) return { ok: false, msg: 'Status laporan sudah berubah. Muat ulang halaman.' };
    r.status = flow[1];
    if (extra) Object.assign(r, extra);
    r.timeline.push({ at: Date.now(), by: actor, action: flow[2] + (note ? ': ' + note : '') });
    if (u) {
      if (action === 'order') u.status = 'maintenance';
      if (action === 'approve') u.status = 'operational';
    }
    log(actor, flow[2].toLowerCase() + ' — ' + r.id + ' (' + r.unitId + ')', action === 'forward' || action === 'done' ? '#/manajemen/kerusakan' : '#/admin/alat');
    save();
    return { ok: true };
  }

  /* ---------- Certificates ---------- */
  function submitCert(workerId, data) {
    db.certRequests.unshift({ id: U.uid('SIO'), workerId: workerId, number: data.number, expiry: data.expiry, file: data.file, status: 'pending', createdAt: Date.now(), note: '' });
    log(worker(workerId).name, 'mengunggah pembaruan SIO', '#/admin/sertifikat');
    save();
  }
  function decideCert(id, approve, note, actor) {
    const r = db.certRequests.find((x) => x.id === id);
    if (!r || r.status !== 'pending') return { ok: false, msg: 'Pengajuan sudah diproses.' };
    r.status = approve ? 'approved' : 'rejected';
    r.note = note || '';
    r.decidedAt = Date.now();
    const w = worker(r.workerId);
    if (approve) {
      w.sio = { number: r.number, expiry: r.expiry, issued: U.today() };
      // reopen blocked days from today onward so the worker can be scheduled again
      const mk = U.monthKey(U.today());
      if (db.schedules[mk]) {
        const idx = db.workers.indexOf(w);
        U.monthDates(mk).forEach(function (d) {
          if (d >= U.today() && db.schedules[mk].cells[w.id][d] === 'X') {
            db.schedules[mk].cells[w.id][d] = rotationOff(idx, d) ? 'L' : 'C';
          }
        });
      }
    }
    log(actor, (approve ? 'memverifikasi' : 'menolak') + ' SIO ' + w.name, '#/pekerja/sertifikat');
    save();
    return { ok: true };
  }

  /* ---------- Payroll ----------
     Gaji = Σ hari hadir × upah harian
          + hari kerja Sabtu/Minggu dibayar × pengali lembur
          − potongan terlambat (% dari upah hari itu)
          + sakit (jika kebijakan sakit dibayar).  Izin & alpa = tidak dibayar. */
  function computePayroll(mk) {
    const s = db.settings;
    const lines = db.workers.map(function (w) {
      let base = 0, overtime = 0, deduction = 0, sickPay = 0;
      const c = { hadir: 0, terlambat: 0, weekend: 0, izin: 0, sakit: 0, alpha: 0 };
      U.monthDates(mk).forEach(function (d) {
        const st = dayStatus(w.id, d);
        if (st === 'hadir' || st === 'terlambat') {
          const weekend = U.isWeekend(d);
          const pay = weekend ? s.dailyWage * s.overtimeMultiplier : s.dailyWage;
          if (weekend) { overtime += pay; c.weekend++; } else { base += pay; }
          if (st === 'terlambat') { deduction += pay * s.lateDeductionPct / 100; c.terlambat++; }
          else c.hadir++;
        } else if (st === 'sakit') {
          c.sakit++;
          if (s.sickPaid) sickPay += s.dailyWage;
        } else if (st === 'izin') c.izin++;
        else if (st === 'alpha') c.alpha++;
      });
      return {
        workerId: w.id, name: w.name, workDays: c.hadir + c.terlambat, weekendDays: c.weekend, lateDays: c.terlambat,
        izin: c.izin, sakit: c.sakit, alpha: c.alpha,
        base: base, overtime: overtime, sickPay: sickPay, deduction: deduction, total: base + overtime + sickPay - deduction
      };
    });
    return {
      period: mk, lines: lines,
      total: lines.reduce((a, l) => a + l.total, 0),
      settingsSnapshot: { dailyWage: s.dailyWage, overtimeMultiplier: s.overtimeMultiplier, lateDeductionPct: s.lateDeductionPct, sickPaid: s.sickPaid }
    };
  }
  const payroll = (mk) => db.payrolls.find((p) => p.period === mk) || null;
  function submitPayroll(mk, actor) {
    const calc = computePayroll(mk);
    const existing = payroll(mk);
    if (existing && (existing.status === 'pending' || existing.status === 'approved')) return { ok: false, msg: 'Gaji periode ini sudah diajukan.' };
    const rec = Object.assign({ id: 'PG-' + mk.replace('-', ''), status: 'pending', submittedAt: Date.now(), submittedBy: actor, note: '' }, calc);
    if (existing) db.payrolls.splice(db.payrolls.indexOf(existing), 1);
    db.payrolls.unshift(rec);
    log(actor, 'mengajukan penggajian ' + U.fmtMonth(mk) + ' (' + U.rp(rec.total) + ')', '#/manajemen/gaji');
    save();
    return { ok: true };
  }
  function decidePayroll(id, approve, note, actor) {
    const p = db.payrolls.find((x) => x.id === id);
    if (!p || p.status !== 'pending') return { ok: false, msg: 'Pengajuan sudah diproses.' };
    p.status = approve ? 'approved' : 'rejected';
    p.note = note || '';
    p.decidedAt = Date.now();
    p.decidedBy = actor;
    log(actor, (approve ? 'menyetujui' : 'menolak') + ' penggajian ' + U.fmtMonth(p.period), '#/admin/gaji');
    save();
    return { ok: true };
  }

  /* ================== DEMO SEED ================== */
  function seed() {
    const rnd = U.rng(20261207);
    const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
    const today = U.today();
    const thisMonth = U.monthKey(today);
    const lastMonth = U.addMonths(thisMonth, -1);

    const d = {
      version: 1, seededAt: Date.now(), settings: JSON.parse(JSON.stringify(DEFAULT_SETTINGS)),
      users: {
        admin: { id: 'ADM01', name: 'Rina Kusumawati', title: 'Admin Operasional' },
        manajemen: { id: 'MGR01', name: 'Hendra Wijaya', title: 'Manajer Proyek' }
      },
      workers: [], equipment: [], schedules: {}, attendance: [], leaves: [], workLogs: [], damage: [], certRequests: [], payrolls: [], activity: []
    };

    // equipment fleet (36 unit)
    EQUIP_TYPES.forEach(function (t) {
      for (let i = 1; i <= t.units; i++) {
        d.equipment.push({ id: t.code + '-' + U.pad(i), type: t.code, model: t.model, meter: 2000 + Math.floor(rnd() * 6000), status: 'operational' });
      }
    });

    // 50 operator
    const used = new Set();
    let n = 1;
    EQUIP_TYPES.forEach(function (t) {
      for (let i = 0; i < t.workers; i++) {
        let name;
        do { name = pick(FIRST) + ' ' + pick(LAST); } while (used.has(name));
        used.add(name);
        const yearsLeft = 1 + Math.floor(rnd() * 4);
        d.workers.push({
          id: 'OP' + String(n).padStart(3, '0'), name: name, type: t.code, phone: '08' + Math.floor(1e9 + rnd() * 8e9),
          joined: (2016 + Math.floor(rnd() * 9)) + '-' + U.pad(1 + Math.floor(rnd() * 12)) + '-01', active: true,
          sio: { number: 'SIO/' + t.code + '/' + (2022 + Math.floor(rnd() * 3)) + '/' + String(1000 + n * 37).slice(-4), expiry: U.addDays(today, 365 * yearsLeft + Math.floor(rnd() * 200)) }
        });
        n++;
      }
    });
    // demo operator: Budi Santoso, excavator
    d.workers[0].name = 'Budi Santoso';
    // SIO edge cases: 4 akan habis, 2 kedaluwarsa
    d.workers[0].sio.expiry = U.addDays(today, 21);
    d.workers[7].sio.expiry = U.addDays(today, 12);
    d.workers[20].sio.expiry = U.addDays(today, 27);
    d.workers[33].sio.expiry = U.addDays(today, 5);
    d.workers[14].sio.expiry = U.addDays(today, -9);
    d.workers[41].sio.expiry = U.addDays(lastMonth + '-01', -3);

    db = d; // generation helpers use db
    // a few units under repair / damaged before schedule generation
    generateSchedule(lastMonth);
    generateSchedule(thisMonth);
    // make sure the demo worker works today (swap rotation if needed)
    const c0 = d.schedules[thisMonth].cells[d.workers[0].id];
    if (!isWorkCell(c0[today])) c0[today] = 'EXC-01';
    // keep EXC-01 exclusive to demo worker today
    d.workers.forEach(function (w, i) { if (i > 0 && d.schedules[thisMonth].cells[w.id][today] === 'EXC-01') d.schedules[thisMonth].cells[w.id][today] = 'C'; });
    c0[today] = 'EXC-01';

    // leaves (historic + pending)
    function addLeave(wIdx, type, start, days, status, reason) {
      const w = d.workers[wIdx];
      const end = U.addDays(start, days - 1);
      d.leaves.push({
        id: U.uid('LV'), workerId: w.id, type: type, start: start, end: end, days: days, reason: reason,
        attachment: type === 'sakit' ? U.placeholderImg('Surat Dokter — ' + w.name, '#F3E8FF') : null,
        status: status, createdAt: Date.now() - 86400000 * Math.max(1, U.diffDays(start, today)), note: status === 'rejected' ? 'Bertepatan dengan target pengerjaan, mohon diajukan di minggu berikutnya.' : '',
        decidedBy: status === 'pending' ? null : d.users.admin.name
      });
    }
    const lm = (day) => lastMonth + '-' + U.pad(day);
    addLeave(0, 'izin', lm(10), 1, 'approved', 'Menghadiri pernikahan saudara di Bandung.');
    addLeave(3, 'izin', lm(4), 2, 'approved', 'Mengurus administrasi kependudukan keluarga.');
    addLeave(5, 'sakit', lm(13), 2, 'approved', 'Demam tinggi, istirahat sesuai anjuran dokter.');
    addLeave(9, 'izin', lm(18), 1, 'approved', 'Acara keluarga (khitanan anak).');
    addLeave(12, 'sakit', lm(21), 1, 'approved', 'Sakit gigi, perlu ke dokter gigi.');
    addLeave(17, 'izin', lm(24), 3, 'approved', 'Pulang kampung, orang tua sakit.');
    addLeave(22, 'izin', lm(7), 1, 'rejected', 'Keperluan pribadi.');
    addLeave(26, 'sakit', lm(26), 1, 'approved', 'Gangguan pencernaan.');
    addLeave(30, 'izin', U.addDays(today, -4), 1, 'approved', 'Menghadiri wisuda adik.');
    addLeave(2, 'izin', U.addDays(today, 3), 2, 'pending', 'Menghadiri pernikahan sepupu di Yogyakarta.');
    addLeave(11, 'izin', U.addDays(today, 5), 1, 'pending', 'Mengantar anak daftar sekolah.');
    addLeave(6, 'sakit', today, 1, 'pending', 'Diare dan lemas sejak semalam.');
    addLeave(44, 'izin', U.addDays(today, 8), 1, 'pending', 'Perpanjangan SIM dan STNK.');

    // attendance history (deterministic) for scheduled days before today + some today
    const start = lastMonth + '-01';
    U.daysBetween(start, today).forEach(function (date) {
      d.workers.forEach(function (w, idx) {
        const c = cell(w.id, date);
        if (!isWorkCell(c) || leaveOn(w.id, date)) return;
        if (date === today) {
          if (idx === 0 || idx % 3 === 0) return; // some haven't checked in yet
        }
        const r = rnd();
        if (r < 0.035 && date !== today) return; // alpa
        const late = r > 0.92;
        const mins = late ? 5 + Math.floor(rnd() * 40) : -(5 + Math.floor(rnd() * 40));
        const t = new Date(2000, 0, 1, 7, 0 + mins);
        const time = U.pad(t.getHours()) + ':' + U.pad(t.getMinutes());
        d.attendance.push({ id: U.uid('AB'), workerId: w.id, date: date, time: time, point: ASSEMBLY_POINTS[idx % 3], status: late ? 'terlambat' : 'hadir' });
      });
    });

    // damage reports in every workflow stage
    function addDamage(unitId, wIdx, daysAgo, issues, status, extra) {
      const w = d.workers[wIdx];
      const created = Date.now() - daysAgo * 86400000;
      const tl = [{ at: created, by: w.name, action: 'Melaporkan ' + issues.length + ' temuan saat cek akhir' }];
      const steps = ['diteruskan', 'perbaikan', 'verifikasi', 'selesai'];
      const labels = { diteruskan: [d.users.admin.name, 'Meneruskan laporan ke Manajemen'], perbaikan: [d.users.manajemen.name, 'Memerintahkan perbaikan: ' + ((extra && extra.instruction) || 'Segera perbaiki di workshop')], verifikasi: [d.users.admin.name, 'Menandai perbaikan selesai: ' + ((extra && extra.repairNote) || 'Komponen diganti')], selesai: [d.users.manajemen.name, 'Menyetujui hasil perbaikan'] };
      for (let i = 0; i < steps.indexOf(status) + 1; i++) {
        tl.push({ at: created + (i + 1) * 7200000, by: labels[steps[i]][0], action: labels[steps[i]][1] });
      }
      d.damage.push(Object.assign({
        id: 'KR-' + String(d.damage.length + 101).padStart(4, '0'), unitId: unitId, workerId: w.id, date: U.addDays(today, -daysAgo), phase: 'end',
        issues: issues, photo: U.placeholderImg('Foto temuan ' + unitId, '#FEE2E2'), status: status, createdAt: created, timeline: tl
      }, extra || {}));
      const u = d.equipment.find((e) => e.id === unitId);
      u.status = status === 'selesai' ? 'operational' : status === 'perbaikan' || status === 'verifikasi' ? 'maintenance' : 'damaged';
    }
    addDamage('EXC-07', 4, 0, [{ item: 'Kebocoran oli / solar', state: 'rusak', note: 'Rembesan oli di silinder boom kiri.' }, { item: 'APAR (pemadam)', state: 'hilang', note: 'APAR tidak ada di kabin.' }], 'dilaporkan');
    addDamage('DT-03', 18, 1, [{ item: 'Ban / track', state: 'rusak', note: 'Ban belakang kanan sobek ±10 cm.' }], 'diteruskan');
    addDamage('BLD-02', 28, 4, [{ item: 'Lampu & sein', state: 'rusak', note: 'Lampu kerja depan mati.' }, { item: 'Kaca & spion', state: 'rusak', note: 'Spion kiri retak.' }], 'perbaikan', { instruction: 'Ganti lampu & spion, prioritas sedang', priority: 'Sedang' });
    addDamage('WL-04', 36, 6, [{ item: 'Klakson & alarm mundur', state: 'rusak', note: 'Alarm mundur tidak berbunyi.' }], 'verifikasi', { instruction: 'Perbaiki alarm mundur (K3 wajib)', priority: 'Tinggi', repairNote: 'Modul alarm diganti baru', repairCost: 850000 });
    addDamage('EXC-03', 10, 15, [{ item: 'Bucket / attachment', state: 'rusak', note: 'Kuku bucket patah 1 buah.' }], 'selesai', { instruction: 'Ganti kuku bucket', priority: 'Sedang', repairNote: 'Kuku bucket diganti', repairCost: 1200000 });
    d.equipment.find((e) => e.id === 'MG-03').status = 'inactive';

    // certificate renewal requests (pending)
    d.certRequests.push({ id: U.uid('SIO'), workerId: d.workers[7].id, number: 'SIO/EXC/2026/' + '7781', expiry: U.addDays(today, 365 * 5), file: U.placeholderImg('Scan SIO baru — ' + d.workers[7].name, '#DCFCE7'), status: 'pending', createdAt: Date.now() - 86400000, note: '' });
    d.certRequests.push({ id: U.uid('SIO'), workerId: d.workers[14].id, number: 'SIO/DT/2026/' + '5530', expiry: U.addDays(today, 365 * 5 - 10), file: U.placeholderImg('Scan SIO baru — ' + d.workers[14].name, '#DCFCE7'), status: 'pending', createdAt: Date.now() - 2 * 86400000, note: '' });

    // last month's payroll already submitted → waiting for Management approval
    const pr = computePayroll(lastMonth);
    d.payrolls.push(Object.assign({ id: 'PG-' + lastMonth.replace('-', ''), status: 'pending', submittedAt: Date.now() - 3 * 86400000, submittedBy: d.users.admin.name, note: '' }, pr));

    // activity feed
    d.activity = [
      { id: 'a1', at: Date.now() - 1800000, actor: d.workers[4].name, text: 'melaporkan temuan pada unit EXC-07', link: '#/admin/alat' },
      { id: 'a2', at: Date.now() - 3600000, actor: d.workers[6].name, text: 'mengajukan izin sakit 1 hari', link: '#/admin/izin' },
      { id: 'a3', at: Date.now() - 86400000, actor: d.workers[7].name, text: 'mengunggah pembaruan SIO', link: '#/admin/sertifikat' },
      { id: 'a4', at: Date.now() - 3 * 86400000, actor: d.users.admin.name, text: 'mengajukan penggajian ' + U.fmtMonth(lastMonth), link: '#/manajemen/gaji' }
    ];
    return d;
  }

  window.Store = {
    CHECKLIST: CHECKLIST, EQUIP_TYPES: EQUIP_TYPES, ASSEMBLY_POINTS: ASSEMBLY_POINTS,
    load: load, save: save, reset: reset, get db() { return db; },
    getSession: getSession, setSession: setSession,
    worker: worker, unit: unit, typeName: typeName, log: log,
    certStatus: certStatus, canWork: canWork,
    generateSchedule: generateSchedule, ensureSchedule: ensureSchedule, cell: cell, isWorkCell: isWorkCell, toggleCell: toggleCell,
    leaveOn: leaveOn, quotaInfo: quotaInfo, submitLeave: submitLeave, decideLeave: decideLeave,
    attendance: attendance, checkIn: checkIn, isLate: isLate, dayStatus: dayStatus, monthRecap: monthRecap,
    workLog: workLog, lastMeter: lastMeter, startWork: startWork, endWork: endWork,
    damageAction: damageAction, submitCert: submitCert, decideCert: decideCert,
    computePayroll: computePayroll, payroll: payroll, submitPayroll: submitPayroll, decidePayroll: decidePayroll
  };
})();
