/* Pekerja (operator alat berat) views */
(function () {
  'use strict';
  const S = Store;
  const me = () => S.worker(App.session.workerId);

  function greeting() {
    const h = new Date().getHours();
    return h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat siang' : h < 18 ? 'Selamat sore' : 'Selamat malam';
  }

  function certAlert(w) {
    const st = S.certStatus(w);
    const left = U.diffDays(U.today(), w.sio.expiry);
    if (st === 'expired') return '<div class="alert alert-danger" role="alert">' + U.icon('alert') + '<div><strong>SIO Anda kedaluwarsa sejak ' + U.fmtDate(w.sio.expiry) + '</strong>Anda tidak dapat dijadwalkan atau absen kerja sampai SIO diperbarui. <a href="#/pekerja/sertifikat">Lihat panduan pembaruan</a></div></div>';
    if (st === 'expiring') return '<div class="alert alert-warning">' + U.icon('alert') + '<div><strong>SIO berakhir dalam ' + left + ' hari (' + U.fmtDate(w.sio.expiry) + ')</strong>Segera perpanjang agar tetap dapat dijadwalkan. <a href="#/pekerja/sertifikat">Perbarui SIO</a></div></div>';
    if (st === 'review') return '<div class="alert alert-info">' + U.icon('info') + '<div><strong>Pembaruan SIO sedang ditinjau Admin</strong>Anda akan mendapat notifikasi setelah diverifikasi.</div></div>';
    return '';
  }

  function todayContext(w) {
    const today = U.today();
    const c = S.cell(w.id, today);
    const st = S.dayStatus(w.id, today);
    return { c: c, st: st, att: S.attendance(w.id, today), log: S.workLog(w.id, today), unit: S.isWorkCell(c) && c !== 'C' ? S.unit(c) : null };
  }

  /* ---------------- Beranda ---------------- */
  function beranda(el) {
    const w = me();
    const t = todayContext(w);
    const q = S.quotaInfo(w.id);
    const mk = U.monthKey(U.today());
    const rec = S.monthRecap(w.id, mk);
    const pay = S.computePayroll(mk).lines.find((l) => l.workerId === w.id);
    const working = ['belum', 'hadir', 'terlambat'].indexOf(t.st) >= 0;

    let todayLabel;
    if (t.st === 'libur') todayLabel = 'Hari ini Anda <strong>libur</strong> sesuai jadwal rotasi.';
    else if (t.st === 'izin' || t.st === 'sakit') todayLabel = 'Hari ini Anda tercatat <strong>' + t.st + '</strong> (disetujui).';
    else if (t.st === 'nonaktif') todayLabel = 'Anda <strong>tidak dijadwalkan</strong> karena SIO tidak berlaku.';
    else todayLabel = 'Jadwal hari ini: <strong>' + (t.unit ? t.unit.id + ' · ' + t.unit.model : 'Operator cadangan (standby)') + '</strong>';

    const s1 = !!t.att, s2 = !!(t.log && t.log.start), s3 = !!(t.log && t.log.end);
    const cur = !s1 ? 1 : !s2 ? 2 : !s3 ? 3 : 4;
    const step = function (n, title, done, desc, href, btn) {
      const cls = done ? 'done' : (cur === n ? 'current' : '');
      return '<li class="step ' + cls + '"><span class="step-num">' + (done ? U.icon('check', 16) : n) + '</span><div><h3>' + title + '</h3><p>' + desc + '</p>' +
        (cur === n && working ? '<a class="btn btn-primary btn-sm" href="' + href + '">' + btn + U.icon('chevronRight', 16) + '</a>' : '') + '</div></li>';
    };
    const steps = working
      ? '<ol class="steps" style="list-style:none;padding:0;margin:0" aria-label="Langkah kerja hari ini">' +
        step(1, 'Absen di titik kumpul', s1, s1 ? 'Pukul ' + t.att.time + ' · ' + U.badgeLabel(t.att.status) : 'Sebelum berangkat ke lokasi kerja.', '#/pekerja/absen', 'Absen sekarang') +
        step(2, 'Cek awal alat', s2, s2 ? 'Pukul ' + t.log.start.time + ' · meter ' + U.num(t.log.start.meter) : 'Foto kilometer/HM + checklist kondisi.', '#/pekerja/kerja', 'Isi cek awal') +
        step(3, 'Cek akhir alat', s3, s3 ? 'Pukul ' + t.log.end.time + ' · meter ' + U.num(t.log.end.meter) : 'Setelah selesai kerja.', '#/pekerja/kerja', 'Isi cek akhir') +
        '</ol>' + (cur === 4 ? '<div class="alert alert-success mt-16">' + U.icon('checkCircle') + '<div><strong>Semua laporan hari ini lengkap.</strong>Terima kasih, selamat beristirahat.</div></div>' : '')
      : '<div class="alert alert-info">' + U.icon('info') + '<div>' + todayLabel + '</div></div>';

    // upcoming 7 days
    const up = [];
    for (let i = 1; i <= 7; i++) {
      const d = U.addDays(U.today(), i);
      if (!S.db.schedules[U.monthKey(d)]) continue;
      const st = S.dayStatus(w.id, d);
      const c = S.cell(w.id, d);
      up.push('<li class="row-between" style="padding:10px 0;border-bottom:1px solid var(--border)"><span><strong>' + U.DAYS_S[U.dow(d)] + '</strong>, ' + U.fmtDate(d) + (U.isWeekend(d) && S.isWorkCell(c) ? ' <span class="badge badge-info">Lembur</span>' : '') + '</span>' +
        (st === 'terjadwal' ? '<span class="caption">' + (c === 'C' ? 'Standby' : c) + '</span>' : U.badge(st)) + '</li>');
    }

    el.innerHTML =
      '<section class="hero" aria-label="Ringkasan hari ini"><div><p>' + U.fmtDateLong(U.today()) + '</p><h1>' + greeting() + ', ' + U.esc(w.name.split(' ')[0]) + '</h1><p class="mt-8">' + todayLabel + '</p></div>' +
      '<div style="text-align:right"><p>Jam masuk ' + S.db.settings.workStart + ' WIB</p><p class="clock" id="live-clock" aria-live="off">' + U.nowTime() + '</p></div></section>' +
      '<div class="stack-16 mt-16">' + certAlert(w) + '</div>' +
      '<section class="card mt-24" aria-labelledby="h-steps"><div class="card-head"><h2 id="h-steps" style="font-size:16px">Langkah kerja hari ini</h2>' + (t.unit ? '<span class="badge badge-info">' + U.icon('truck', 14) + ' ' + t.unit.id + '</span>' : '') + '</div><div class="card-body">' + steps + '</div></section>' +
      '<div class="grid grid-4 mt-24">' +
      App.stat('file', 'Sisa kuota izin', q.remaining + ' <small class="caption">/ ' + q.quota + ' hari</small>', q.pending ? q.pending + ' hari menunggu persetujuan' : 'Tahun ' + U.today().slice(0, 4), q.remaining === 0 ? 'red' : '', '#/pekerja/izin') +
      App.stat('checkCircle', 'Hadir bulan ini', (rec.hadir + rec.terlambat) + ' <small class="caption">hari</small>', rec.terlambat + ' terlambat · ' + rec.alpha + ' alpa', 'green', '#/pekerja/jadwal') +
      App.stat('award', 'Status SIO', U.badgeLabel(S.certStatus(w)), 'Berlaku s.d. ' + U.fmtDate(w.sio.expiry), S.certStatus(w) === 'valid' ? 'green' : S.certStatus(w) === 'expired' ? 'red' : 'amber', '#/pekerja/sertifikat') +
      App.stat('wallet', 'Estimasi gaji berjalan', U.rp(pay.total), pay.weekendDays + ' hari lembur · potongan ' + U.rp(pay.deduction), 'highlight') +
      '</div>' +
      '<div class="grid grid-2 mt-24">' +
      '<section class="card" aria-labelledby="h-up"><div class="card-head"><h2 id="h-up" style="font-size:16px">7 hari ke depan</h2><a href="#/pekerja/jadwal">Lihat kalender</a></div><div class="card-body" style="padding-top:8px"><ul style="list-style:none;margin:0;padding:0">' + (up.join('') || '<li class="caption">Jadwal bulan depan belum dibuat Admin.</li>') + '</ul></div></section>' +
      '<section class="card" aria-labelledby="h-rules"><div class="card-head"><h2 id="h-rules" style="font-size:16px">Ketentuan singkat</h2></div><div class="card-body"><ul class="stack-8" style="margin:0;padding-left:18px;color:var(--text-2)">' +
      '<li>Gaji dihitung dari hari hadir × ' + U.rp(S.db.settings.dailyWage) + '/hari.</li>' +
      '<li>Kerja Sabtu/Minggu dibayar lembur ×' + S.db.settings.overtimeMultiplier + '.</li>' +
      '<li>Absen lewat pukul ' + S.db.settings.workStart + ' = terlambat, upah hari itu dipotong ' + S.db.settings.lateDeductionPct + '%.</li>' +
      '<li>Kuota izin pribadi ' + S.db.settings.leaveQuota + ' hari/tahun. Jika habis, tidak dapat mengajukan izin.</li>' +
      '<li>Sakit dengan surat dokter tidak memotong kuota.</li>' +
      '<li>Izin & hari tidak masuk tidak dibayar.</li></ul></div></section>' +
      '</div>';

    const clock = U.$('#live-clock', el);
    const timer = setInterval(function () { if (!document.body.contains(clock)) { clearInterval(timer); return; } clock.textContent = U.nowTime(); }, 15000);
  }

  /* ---------------- Absensi ---------------- */
  function absen(el) {
    const w = me();
    const t = todayContext(w);
    const late = S.isLate(U.nowTime());
    let body;
    if (t.att) {
      body = '<div class="alert ' + (t.att.status === 'terlambat' ? 'alert-warning' : 'alert-success') + '">' + U.icon('checkCircle') + '<div><strong>Anda sudah absen pukul ' + t.att.time + ' — ' + U.badgeLabel(t.att.status) + '</strong>' + U.esc(t.att.point) + '</div></div>' +
        (!t.log ? '<a class="btn btn-primary mt-16" href="#/pekerja/kerja">Lanjut: cek awal alat' + U.icon('chevronRight', 16) + '</a>' : '');
    } else if (t.st === 'nonaktif') {
      body = certAlert(w);
    } else if (t.st === 'libur' || t.st === 'izin' || t.st === 'sakit') {
      body = '<div class="alert alert-info">' + U.icon('info') + '<div><strong>Tidak ada jadwal kerja hari ini</strong>Status Anda hari ini: ' + U.badgeLabel(t.st) + '. Absensi hanya dibuka pada hari kerja terjadwal.</div></div>';
    } else {
      body = '<form id="absen-form" novalidate>' +
        '<div class="field"><label for="point">Titik kumpul <span class="req" aria-hidden="true">*</span></label><select id="point" name="point" aria-required="true" aria-describedby="point-err"><option value="">— Pilih titik kumpul —</option>' +
        S.ASSEMBLY_POINTS.map((p) => '<option>' + U.esc(p) + '</option>').join('') + '</select><p class="field-error" id="point-err" role="alert"></p></div>' +
        '<div class="field"><label class="row" style="font-weight:400;cursor:pointer"><input type="checkbox" name="confirm" id="confirm" aria-describedby="confirm-err"> Saya menyatakan sedang berada di titik kumpul dan siap berangkat.</label><p class="field-error" id="confirm-err" role="alert"></p></div>' +
        (late ? '<div class="alert alert-warning mb-16">' + U.icon('alert') + '<div><strong>Sudah lewat pukul ' + S.db.settings.workStart + '</strong>Absensi akan tercatat <b>terlambat</b> dan upah hari ini dipotong ' + S.db.settings.lateDeductionPct + '%.</div></div>' : '') +
        '<button type="submit" class="btn btn-primary btn-lg">' + U.icon('clock', 18) + 'Absen sekarang · <span id="absen-time">' + U.nowTime() + '</span></button></form>';
    }

    const mk = U.monthKey(U.today());
    const rows = U.monthDates(mk).filter((d) => d <= U.today()).reverse().map(function (d) {
      const st = S.dayStatus(w.id, d);
      const a = S.attendance(w.id, d);
      return [U.fmtDate(d) + (U.isWeekend(d) ? ' <span class="caption">(' + U.DAYS_S[U.dow(d)] + ')</span>' : ''), U.badge(st), a ? a.time : '-', a ? U.esc(a.point) : '-'];
    });

    el.innerHTML = App.pageHead('Absensi', 'Absen di titik kumpul sebelum menuju lokasi kerja (TKP).') +
      '<div class="grid grid-main"><section class="card" aria-labelledby="h-abs"><div class="card-head"><h2 id="h-abs" style="font-size:16px">' + U.fmtDateLong(U.today()) + '</h2>' + U.badge(t.st) + '</div><div class="card-body">' + body + '</div></section>' +
      '<section class="card card-pad"><h2 style="font-size:16px">Aturan absensi</h2><dl class="kv mt-16"><dt>Jam masuk</dt><dd>' + S.db.settings.workStart + ' WIB</dd><dt>Terlambat</dt><dd>Potong ' + S.db.settings.lateDeductionPct + '% upah hari itu</dd><dt>Tidak absen</dt><dd>Alpa (tidak dibayar)</dd><dt>Unit hari ini</dt><dd>' + (t.unit ? t.unit.id : '-') + '</dd></dl></section></div>' +
      '<section class="card mt-24" aria-labelledby="h-hist"><div class="card-head"><h2 id="h-hist" style="font-size:16px">Riwayat ' + U.fmtMonth(mk) + '</h2></div>' +
      U.table([{ label: 'Tanggal' }, { label: 'Status' }, { label: 'Jam' }, { label: 'Titik kumpul' }], rows, { caption: 'Riwayat absensi bulan ini' }) + '</section>';

    const form = U.$('#absen-form', el);
    if (!form) return;
    const rules = {
      point: (v) => (v ? '' : 'Pilih titik kumpul.'),
      confirm: (v, f) => (f.elements.confirm.checked ? '' : 'Centang pernyataan kehadiran.')
    };
    U.liveValidate(form, rules);
    form.addEventListener('change', (e) => { if (e.target.name === 'confirm') U.setError(e.target, ''); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!U.validate(form, rules)) return;
      const rec = S.checkIn(w.id, form.elements.point.value);
      U.toast(rec.status === 'terlambat' ? 'Absen tercatat pukul ' + rec.time + ' (terlambat).' : 'Absen berhasil pukul ' + rec.time + '.', rec.status === 'terlambat' ? 'warning' : 'success');
      location.hash = '#/pekerja/beranda';
    });
  }

  /* ---------------- Laporan kerja alat (cek awal / akhir) ---------------- */
  function checklistHTML() {
    return '<div class="checklist" role="group" aria-labelledby="cl-title">' + S.CHECKLIST.map(function (item, i) {
      const n = 'cl' + i;
      return '<div class="check-row"><fieldset><legend id="' + n + '-lg">' + U.esc(item) + '</legend>' +
        '<div class="seg" aria-describedby="' + n + '-err">' +
        ['baik', 'rusak', 'hilang'].map((v) => '<input type="radio" name="' + n + '" id="' + n + '-' + v + '" value="' + v + '"' + (v === 'baik' ? '' : '') + '><label for="' + n + '-' + v + '" class="opt-' + v + '">' + v.charAt(0).toUpperCase() + v.slice(1) + '</label>').join('') +
        '</div></fieldset>' +
        '<div class="check-note" id="' + n + '-notewrap" hidden><div class="field" style="margin:0"><label for="' + n + '-note" class="sr-only">Keterangan ' + U.esc(item) + '</label><input type="text" id="' + n + '-note" name="' + n + '-note" placeholder="Jelaskan temuan (wajib), mis. lokasi kerusakan" aria-describedby="' + n + '-note-err"><p class="field-error" id="' + n + '-note-err" role="alert"></p></div></div>' +
        '<p class="field-error check-note" id="' + n + '-err" role="alert"></p></div>';
    }).join('') + '</div>';
  }

  function kerja(el) {
    const w = me();
    const t = todayContext(w);
    const head = App.pageHead('Laporan Kerja Alat', 'Bukti kerja: foto kilometer / hour meter + checklist kondisi alat, sebelum dan sesudah kerja.');
    if (!t.att) {
      const why = ['libur', 'izin', 'sakit', 'nonaktif'].indexOf(t.st) >= 0 ? 'Tidak ada jadwal kerja hari ini (' + U.badgeLabel(t.st) + ').' : 'Lakukan absensi di titik kumpul terlebih dahulu.';
      el.innerHTML = head + '<div class="card card-pad"><div class="empty-state">' + U.icon('clock', 32) + '<p><strong>' + why + '</strong></p>' + (t.st === 'belum' ? '<a class="btn btn-primary" href="#/pekerja/absen">Ke halaman absensi</a>' : '') + '</div></div>';
      return;
    }
    const phase = !t.log ? 'start' : !t.log.end ? 'end' : 'done';
    if (phase === 'done') {
      const sum = function (p, label) {
        const issues = p.checklist ? Object.keys(p.checklist).filter((k) => p.checklist[k].state !== 'baik') : [];
        return '<section class="card"><div class="card-head"><h2 style="font-size:16px">' + label + '</h2><span class="caption">Pukul ' + p.time + '</span></div><div class="card-body">' +
          (p.photo ? '<img src="' + p.photo + '" alt="Foto meter ' + label + '" style="border-radius:6px;max-height:180px">' : '') +
          '<dl class="kv mt-16"><dt>Meter</dt><dd>' + U.num(p.meter) + '</dd><dt>Temuan</dt><dd>' + (issues.length ? issues.map((k) => U.esc(k) + ' (' + p.checklist[k].state + ')').join(', ') : 'Semua baik') + '</dd></dl></div></section>';
      };
      el.innerHTML = head + '<div class="alert alert-success mb-16">' + U.icon('checkCircle') + '<div><strong>Laporan hari ini lengkap — unit ' + t.log.unitId + '</strong>Jarak / jam operasi: ' + U.num(t.log.end.meter - t.log.start.meter) + '.</div></div><div class="grid grid-2">' + sum(t.log.start, 'Cek awal') + sum(t.log.end, 'Cek akhir') + '</div>';
      return;
    }
    const unitId = phase === 'start' ? (t.unit ? t.unit.id : '') : t.log.unitId;
    const minMeter = phase === 'start' ? (unitId ? S.lastMeter(unitId) : 0) : t.log.start.meter;
    const unitOpts = S.db.equipment.filter((e) => e.type === w.type && e.status !== 'inactive').map((e) => '<option value="' + e.id + '"' + (e.id === unitId ? ' selected' : '') + '>' + e.id + ' · ' + U.esc(e.model) + (e.status !== 'operational' ? ' (' + U.badgeLabel(e.status) + ')' : '') + '</option>').join('');

    el.innerHTML = head +
      '<div class="flow mb-16" aria-label="Tahap laporan"><span class="done">' + U.icon('check', 12) + ' Absen ' + t.att.time + '</span>' + U.icon('chevronRight', 14) + '<span class="' + (phase === 'start' ? 'on' : 'done') + '">Cek awal</span>' + U.icon('chevronRight', 14) + '<span class="' + (phase === 'end' ? 'on' : '') + '">Cek akhir</span></div>' +
      '<form id="work-form" class="card" novalidate><div class="card-head"><div><h2 style="font-size:16px">' + (phase === 'start' ? 'Cek awal — sebelum mulai kerja' : 'Cek akhir — setelah selesai kerja') + '</h2><p>Semua kolom bertanda * wajib diisi.</p></div></div><div class="card-body">' +
      '<div class="form-grid">' +
      '<div class="field"><label for="unit">Unit alat berat <span class="req" aria-hidden="true">*</span></label><select id="unit" name="unit" aria-describedby="unit-err"' + (phase === 'end' ? ' disabled' : '') + '><option value="">— Pilih unit —</option>' + unitOpts + '</select><p class="hint">Sesuai jadwal hari ini. Ubah jika Admin menugaskan unit lain.</p><p class="field-error" id="unit-err" role="alert"></p></div>' +
      '<div class="field"><label for="meter">Angka kilometer / hour meter <span class="req" aria-hidden="true">*</span></label><input type="number" inputmode="numeric" id="meter" name="meter" min="' + minMeter + '" step="1" placeholder="mis. ' + (minMeter + 8) + '" aria-describedby="meter-hint meter-err"><p class="hint" id="meter-hint">' + (phase === 'start' ? 'Tidak boleh lebih kecil dari catatan terakhir unit: <b id="min-meter">' + U.num(minMeter) + '</b>' : 'Harus ≥ angka cek awal: <b>' + U.num(minMeter) + '</b>') + '</p><p class="field-error" id="meter-err" role="alert"></p></div>' +
      '<div class="full">' + App.fileField('photo', 'Foto panel kilometer / hour meter', true, 'Pastikan angka terbaca jelas. JPG/PNG — otomatis dikompres') + '</div>' +
      '</div>' +
      '<h3 id="cl-title" class="mt-8">Checklist kondisi alat <span class="req" aria-hidden="true">*</span></h3><p class="caption mb-16">Pilih <b>Rusak</b> / <b>Hilang</b> bila ada masalah — laporan otomatis terkirim ke Admin.</p>' +
      '<div class="row mb-16"><button type="button" class="btn btn-secondary btn-sm" id="all-good">' + U.icon('check', 16) + 'Tandai semua baik</button></div>' +
      checklistHTML() +
      '</div><div class="card-foot"><a class="btn btn-ghost" href="#/pekerja/beranda">Batal</a><button type="submit" class="btn btn-primary">' + U.icon('send', 16) + 'Kirim ' + (phase === 'start' ? 'cek awal' : 'cek akhir') + '</button></div></form>';

    const form = U.$('#work-form', el);
    App.bindFile(form, 'photo');
    form.elements.unit.addEventListener('change', function () {
      const m = this.value ? S.lastMeter(this.value) : 0;
      form.elements.meter.min = m;
      const mm = U.$('#min-meter', el); if (mm) mm.textContent = U.num(m);
    });
    // show note field when not "baik"
    form.addEventListener('change', function (e) {
      const m = /^cl(\d+)$/.exec(e.target.name);
      if (!m) return;
      const wrap = U.$('#cl' + m[1] + '-notewrap', form);
      wrap.hidden = e.target.value === 'baik';
      U.$('#cl' + m[1] + '-err', form).textContent = '';
    });
    U.$('#all-good', form).addEventListener('click', function () {
      S.CHECKLIST.forEach((_, i) => { U.$('#cl' + i + '-baik', form).checked = true; U.$('#cl' + i + '-notewrap', form).hidden = true; U.$('#cl' + i + '-err', form).textContent = ''; });
      U.toast('Semua item ditandai baik. Periksa kembali sebelum kirim.', 'info');
    });

    const rules = {
      unit: (v) => (phase === 'end' || v ? '' : 'Pilih unit alat berat.'),
      meter: function (v, f) {
        if (v === '') return 'Isi angka kilometer / hour meter.';
        const n = Number(v);
        if (!Number.isFinite(n) || n < 0 || !Number.isInteger(n)) return 'Masukkan angka bulat yang valid.';
        const min = Number(f.elements.meter.min);
        if (n < min) return 'Angka tidak boleh lebih kecil dari ' + U.num(min) + '.';
        if (phase === 'end' && n - min > 1000) return 'Selisih terlalu besar (> 1.000). Periksa kembali angka.';
        return '';
      },
      photo: (files) => (!files || !files.length ? 'Foto meter wajib diunggah.' : '')
    };
    U.liveValidate(form, rules);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      let ok = U.validate(form, rules);
      // checklist validation
      const checklist = {};
      let firstBad = null;
      S.CHECKLIST.forEach(function (item, i) {
        const v = form.elements['cl' + i].value;
        const err = U.$('#cl' + i + '-err', form);
        const note = U.$('#cl' + i + '-note', form);
        err.textContent = '';
        U.setError(note, '');
        if (!v) { err.textContent = 'Pilih kondisi untuk "' + item + '".'; firstBad = firstBad || U.$('#cl' + i + '-baik', form); return; }
        if (v !== 'baik' && note.value.trim().length < 5) { U.setError(note, 'Jelaskan temuan (min. 5 karakter).'); firstBad = firstBad || note; }
        checklist[item] = { state: v, note: v !== 'baik' ? note.value.trim() : '' };
      });
      if (firstBad) {
        if (ok) { firstBad.focus(); U.toast('Lengkapi checklist kondisi alat.', 'error'); }
        return;
      }
      if (!ok) return;
      const photo = form.elements.photo._data;
      if (!photo) { U.setError(form.elements.photo, 'Foto masih diproses atau gagal. Pilih ulang.'); return; }
      const data = { unitId: phase === 'start' ? form.elements.unit.value : t.log.unitId, meter: Number(form.elements.meter.value), photo: photo, checklist: checklist };
      const res = phase === 'start' ? S.startWork(w.id, data) : S.endWork(w.id, data);
      if (res.report) U.toast('Terkirim. ' + res.report.issues.length + ' temuan dilaporkan ke Admin (' + res.report.id + ').', 'warning');
      else U.toast(phase === 'start' ? 'Cek awal terkirim. Selamat bekerja, utamakan K3!' : 'Cek akhir terkirim. Terima kasih!');
      location.hash = '#/pekerja/beranda';
    });
  }

  /* ---------------- Izin & sakit ---------------- */
  function izin(el) {
    const w = me();
    const q = S.quotaInfo(w.id);
    const today = U.today();
    const mine = S.db.leaves.filter((l) => l.workerId === w.id).sort((a, b) => b.createdAt - a.createdAt);
    const pct = Math.round((q.used + q.pending) / q.quota * 100);
    const exhausted = q.remaining <= 0;

    el.innerHTML = App.pageHead('Izin & Sakit', 'Ajukan izin pribadi (memakai kuota) atau izin sakit (wajib surat dokter, tidak memakai kuota). Disetujui oleh Admin.') +
      '<div class="grid grid-main">' +
      '<form id="leave-form" class="card" novalidate><div class="card-head"><h2 style="font-size:16px">Form pengajuan</h2></div><div class="card-body">' +
      '<fieldset style="border:0;padding:0;margin:0 0 16px"><legend class="label" style="font-weight:500;margin-bottom:8px">Jenis pengajuan <span class="req" aria-hidden="true">*</span></legend><div class="choice-cards">' +
      '<div class="choice-card"><input type="radio" name="type" id="t-izin" value="izin"' + (exhausted ? ' disabled' : ' checked') + '><label for="t-izin">' + U.icon('file', 22) + '<span><strong>Izin pribadi</strong><span>' + (exhausted ? 'Kuota habis — tidak dapat diajukan' : 'Memakai kuota · diajukan min. H-1') + '</span></span></label></div>' +
      '<div class="choice-card"><input type="radio" name="type" id="t-sakit" value="sakit"' + (exhausted ? ' checked' : '') + '><label for="t-sakit">' + U.icon('plus', 22) + '<span><strong>Sakit</strong><span>Wajib surat dokter · tidak memakai kuota</span></span></label></div>' +
      '</div></fieldset>' +
      (exhausted ? '<div class="alert alert-danger mb-16" role="alert">' + U.icon('alert') + '<div><strong>Kuota izin tahun ini sudah habis</strong>Anda tidak dapat mengajukan izin pribadi lagi. Izin sakit dengan surat dokter tetap dapat diajukan.</div></div>' : '') +
      '<div class="form-grid">' +
      '<div class="field"><label for="start">Tanggal mulai <span class="req" aria-hidden="true">*</span></label><input type="date" id="start" name="start" aria-describedby="start-hint start-err"><p class="hint" id="start-hint"></p><p class="field-error" id="start-err" role="alert"></p></div>' +
      '<div class="field"><label for="end">Tanggal selesai <span class="req" aria-hidden="true">*</span></label><input type="date" id="end" name="end" aria-describedby="end-err days-info"><p class="hint" id="days-info" aria-live="polite"></p><p class="field-error" id="end-err" role="alert"></p></div>' +
      '<div class="field full"><label for="reason">Alasan <span class="req" aria-hidden="true">*</span></label><textarea id="reason" name="reason" rows="3" maxlength="300" placeholder="Jelaskan keperluan Anda secara singkat dan jelas" aria-describedby="reason-hint reason-err"></textarea><p class="hint" id="reason-hint">Minimal 10 karakter · <span id="reason-count">0</span>/300</p><p class="field-error" id="reason-err" role="alert"></p></div>' +
      '<div class="full" id="doc-wrap">' + App.fileField('doc', 'Foto surat keterangan dokter', true, 'Wajib untuk izin sakit. JPG/PNG') + '</div>' +
      '</div></div><div class="card-foot"><button type="reset" class="btn btn-ghost">Kosongkan</button><button type="submit" class="btn btn-primary">' + U.icon('send', 16) + 'Ajukan</button></div></form>' +
      '<aside class="stack-16"><section class="card card-pad" aria-labelledby="h-q"><h2 id="h-q" style="font-size:16px">Kuota izin ' + today.slice(0, 4) + '</h2>' +
      '<p class="stat-value mt-8">' + q.remaining + ' <small class="caption">dari ' + q.quota + ' hari tersisa</small></p>' +
      '<div class="meter mt-8 ' + (pct >= 100 ? 'danger' : pct >= 60 ? 'warn' : '') + '" role="progressbar" aria-valuemin="0" aria-valuemax="' + q.quota + '" aria-valuenow="' + (q.used + q.pending) + '" aria-label="Kuota terpakai"><span style="width:' + Math.min(100, pct) + '%"></span></div>' +
      '<dl class="kv mt-16"><dt>Terpakai</dt><dd>' + q.used + ' hari</dd><dt>Menunggu</dt><dd>' + q.pending + ' hari</dd><dt>Ditetapkan oleh</dt><dd>Manajemen</dd></dl></section>' +
      '<div class="alert alert-info">' + U.icon('info') + '<div><strong>Catatan</strong>Hari izin & sakit tidak dibayar (no work no pay). Sakit dengan surat dokter tidak mengurangi kuota.</div></div></aside>' +
      '</div>' +
      '<section class="card mt-24" aria-labelledby="h-lh"><div class="card-head"><h2 id="h-lh" style="font-size:16px">Riwayat pengajuan</h2></div>' +
      U.table([{ label: 'Diajukan' }, { label: 'Jenis' }, { label: 'Tanggal' }, { label: 'Hari', cls: 'num' }, { label: 'Alasan' }, { label: 'Status' }, { label: 'Catatan Admin' }],
        mine.map((l) => [U.fmtDateTime(l.createdAt), U.badge(l.type), U.fmtDate(l.start) + (l.days > 1 ? ' – ' + U.fmtDate(l.end) : ''), l.days, U.esc(l.reason), U.badge(l.status), U.esc(l.note) || '-']),
        { empty: 'Belum ada pengajuan.', caption: 'Riwayat pengajuan izin' }) + '</section>';

    const form = U.$('#leave-form', el);
    App.bindFile(form, 'doc');
    const docWrap = U.$('#doc-wrap', form);
    const syncType = function () {
      const type = form.elements.type.value;
      docWrap.hidden = type !== 'sakit';
      const hint = U.$('#start-hint', form);
      if (type === 'izin') { form.elements.start.min = U.addDays(today, 1); form.elements.start.removeAttribute('max'); hint.textContent = 'Paling cepat besok (H-1).'; }
      else { form.elements.start.min = U.addDays(today, -3); form.elements.start.max = today; hint.textContent = 'Hari ini atau maksimal 3 hari ke belakang.'; }
      updateDays();
    };
    const updateDays = function () {
      const s = form.elements.start.value, e = form.elements.end.value;
      const info = U.$('#days-info', form);
      if (s && e && e >= s) {
        const n = U.daysBetween(s, e).length;
        info.textContent = n + ' hari' + (form.elements.type.value === 'izin' ? ' · sisa kuota setelah ini: ' + Math.max(0, q.remaining - n) : '');
      } else info.textContent = '';
      form.elements.end.min = s || '';
    };
    form.addEventListener('change', (e) => { if (e.target.name === 'type') syncType(); if (e.target.name === 'start' || e.target.name === 'end') updateDays(); });
    form.elements.reason.addEventListener('input', function () { U.$('#reason-count', form).textContent = this.value.length; });
    form.addEventListener('reset', () => setTimeout(() => { U.$$('[aria-invalid]', form).forEach((i) => U.setError(i, '')); U.$('#f-doc-preview', form).hidden = true; syncType(); }, 0));
    syncType();

    const overlaps = (s, e) => S.db.leaves.some((l) => l.workerId === w.id && l.status !== 'rejected' && !(e < l.start || s > l.end));
    const rules = {
      type: (v) => (v ? '' : 'Pilih jenis pengajuan.'),
      start: function (v, f) {
        if (!v) return 'Pilih tanggal mulai.';
        const type = f.elements.type.value;
        if (type === 'izin' && v <= today) return 'Izin pribadi diajukan paling lambat H-1 (mulai besok).';
        if (type === 'sakit' && (v > today || v < U.addDays(today, -3))) return 'Izin sakit untuk hari ini atau maks. 3 hari ke belakang.';
        return '';
      },
      end: function (v, f) {
        const s = f.elements.start.value;
        if (!v) return 'Pilih tanggal selesai.';
        if (s && v < s) return 'Tanggal selesai tidak boleh sebelum tanggal mulai.';
        if (s) {
          const n = U.daysBetween(s, v).length;
          if (n > 14) return 'Maksimal 14 hari per pengajuan.';
          if (f.elements.type.value === 'izin' && n > q.remaining) return 'Melebihi sisa kuota (' + q.remaining + ' hari).';
          if (overlaps(s, v)) return 'Tanggal bertabrakan dengan pengajuan lain.';
        }
        return '';
      },
      reason: (v) => (v.length < 10 ? 'Alasan minimal 10 karakter.' : ''),
      doc: (files, f) => (f.elements.type.value === 'sakit' && (!files || !files.length) ? 'Surat dokter wajib diunggah untuk izin sakit.' : '')
    };
    U.liveValidate(form, rules);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!U.validate(form, rules)) return;
      const type = form.elements.type.value;
      const att = type === 'sakit' ? form.elements.doc._data : null;
      if (type === 'sakit' && !att) { U.setError(form.elements.doc, 'Foto masih diproses atau gagal. Pilih ulang.'); return; }
      S.submitLeave({ workerId: w.id, type: type, start: form.elements.start.value, end: form.elements.end.value, reason: form.elements.reason.value.trim(), attachment: att });
      U.toast('Pengajuan terkirim. Menunggu persetujuan Admin.');
      App.refresh();
    });
  }

  /* ---------------- Jadwal saya (kalender) ---------------- */
  function jadwal(el, args) {
    const w = me();
    const mk = args[0] && /^\d{4}-\d{2}$/.test(args[0]) ? args[0] : U.monthKey(U.today());
    const sched = S.db.schedules[mk];
    let cal = '';
    if (!sched) {
      cal = '<div class="empty-state">' + U.icon('calendar', 32) + '<p>Jadwal ' + U.fmtMonth(mk) + ' belum dibuat oleh Admin.</p></div>';
    } else {
      const dates = U.monthDates(mk);
      cal = '<div class="cal" role="grid" aria-label="Kalender jadwal ' + U.fmtMonth(mk) + '">' + U.DAYS_S.map((d) => '<div class="cal-h" role="columnheader">' + d + '</div>').join('');
      for (let i = 0; i < U.dow(dates[0]); i++) cal += '<div class="cal-d empty" aria-hidden="true"></div>';
      dates.forEach(function (d) {
        const st = S.dayStatus(w.id, d);
        const c = S.cell(w.id, d);
        const cls = st === 'terjadwal' || st === 'belum' ? 'work' : st === 'libur' || st === 'nonaktif' ? 'off' : st;
        const label = st === 'terjadwal' || st === 'belum' ? (c === 'C' ? 'Standby' : c) : U.badgeLabel(st);
        cal += '<div class="cal-d ' + cls + (d === U.today() ? ' today' : '') + '" role="gridcell" aria-label="' + U.fmtDate(d) + ': ' + U.esc(label) + (U.isWeekend(d) && S.isWorkCell(c) ? ', lembur' : '') + '"><b>' + Number(d.slice(8)) + '</b><span>' + U.esc(label) + '</span>' + (U.isWeekend(d) && S.isWorkCell(c) && st !== 'izin' && st !== 'sakit' ? '<span>Lembur</span>' : '') + '</div>';
      });
      cal += '</div>';
    }
    const rec = sched ? S.monthRecap(w.id, mk) : null;
    el.innerHTML = App.pageHead('Jadwal Saya', 'Rotasi 5 hari kerja, 2 hari libur. Kerja Sabtu/Minggu dihitung lembur.',
      '<a class="btn btn-secondary btn-sm" href="#/pekerja/jadwal/' + U.addMonths(mk, -1) + '" aria-label="Bulan sebelumnya">' + U.icon('chevronLeft', 16) + '</a><strong style="min-width:130px;text-align:center">' + U.fmtMonth(mk) + '</strong><a class="btn btn-secondary btn-sm" href="#/pekerja/jadwal/' + U.addMonths(mk, 1) + '" aria-label="Bulan berikutnya">' + U.icon('chevronRight', 16) + '</a>') +
      '<div class="grid grid-main"><section class="card card-pad">' + cal +
      '<div class="legend mt-16"><span><i style="background:var(--cal-work)"></i>Terjadwal</span><span><i style="background:var(--st-success-bg)"></i>Hadir</span><span><i style="background:var(--st-warning-bg)"></i>Terlambat / Izin</span><span><i style="background:var(--st-sakit-bg)"></i>Sakit</span><span><i style="background:var(--st-danger-bg)"></i>Alpa</span><span><i style="background:var(--th-bg)"></i>Libur</span></div></section>' +
      (rec ? '<section class="card card-pad"><h2 style="font-size:16px">Rekap ' + U.fmtMonth(mk) + '</h2><dl class="kv mt-16"><dt>Hadir tepat waktu</dt><dd>' + rec.hadir + '</dd><dt>Terlambat</dt><dd>' + rec.terlambat + '</dd><dt>Kerja akhir pekan</dt><dd>' + rec.weekendWork + '</dd><dt>Izin</dt><dd>' + rec.izin + '</dd><dt>Sakit</dt><dd>' + rec.sakit + '</dd><dt>Alpa</dt><dd>' + rec.alpha + '</dd></dl><p class="caption mt-16">Rekap hanya menghitung hari yang sudah berlalu.</p></section>' : '') +
      '</div>';
  }

  /* ---------------- Sertifikat SIO ---------------- */
  function sertifikat(el) {
    const w = me();
    const st = S.certStatus(w);
    const left = U.diffDays(U.today(), w.sio.expiry);
    const reqs = S.db.certRequests.filter((r) => r.workerId === w.id);
    const pending = reqs.find((r) => r.status === 'pending');
    el.innerHTML = App.pageHead('Sertifikat SIO', 'Surat Izin Operator (SIO) wajib berlaku untuk dapat dijadwalkan mengoperasikan alat berat.') +
      '<div class="stack-16 mb-16">' + certAlert(w) + '</div>' +
      '<div class="grid grid-2">' +
      '<section class="card card-pad" aria-labelledby="h-sio"><div class="row-between"><h2 id="h-sio" style="font-size:16px">SIO aktif</h2>' + U.badge(st) + '</div>' +
      '<dl class="kv mt-16"><dt>Nomor</dt><dd>' + U.esc(w.sio.number) + '</dd><dt>Jenis alat</dt><dd>' + S.typeName(w.type) + '</dd><dt>Berlaku s.d.</dt><dd>' + U.fmtDate(w.sio.expiry) + '</dd><dt>Sisa masa</dt><dd class="' + (left < 0 ? 'text-danger' : left <= S.db.settings.certWarnDays ? '' : 'text-success') + '">' + (left < 0 ? 'Lewat ' + Math.abs(left) + ' hari' : left + ' hari') + '</dd></dl>' +
      '<h3 class="mt-24">Panduan memperbarui SIO</h3><p class="caption mb-16">Disusun oleh Admin Operasional</p><ol class="guide">' + S.db.settings.sioGuide.map((g) => '<li>' + U.esc(g) + '</li>').join('') + '</ol></section>' +
      (pending
        ? '<section class="card card-pad"><h2 style="font-size:16px">Pembaruan diajukan</h2><div class="alert alert-info mt-16">' + U.icon('info') + '<div><strong>Menunggu verifikasi Admin</strong>Nomor ' + U.esc(pending.number) + ', berlaku s.d. ' + U.fmtDate(pending.expiry) + '.</div></div><img class="mt-16" src="' + pending.file + '" alt="Dokumen SIO yang diunggah" style="border-radius:6px;max-height:220px"></section>'
        : '<form id="cert-form" class="card" novalidate><div class="card-head"><h2 style="font-size:16px">Unggah SIO baru</h2></div><div class="card-body">' +
          '<div class="field"><label for="number">Nomor SIO baru <span class="req" aria-hidden="true">*</span></label><input type="text" id="number" name="number" placeholder="mis. SIO/EXC/2026/1234" autocomplete="off" aria-describedby="number-err"><p class="field-error" id="number-err" role="alert"></p></div>' +
          '<div class="field"><label for="expiry">Berlaku sampai <span class="req" aria-hidden="true">*</span></label><input type="date" id="expiry" name="expiry" min="' + U.addDays(U.today(), 1) + '" aria-describedby="expiry-err"><p class="field-error" id="expiry-err" role="alert"></p></div>' +
          App.fileField('file', 'Foto / scan SIO baru', true) +
          '</div><div class="card-foot"><button type="submit" class="btn btn-primary">' + U.icon('upload', 16) + 'Kirim untuk verifikasi</button></div></form>') +
      '</div>' +
      '<section class="card mt-24"><div class="card-head"><h2 style="font-size:16px">Riwayat pembaruan</h2></div>' +
      U.table([{ label: 'Diajukan' }, { label: 'Nomor' }, { label: 'Berlaku s.d.' }, { label: 'Status' }, { label: 'Catatan' }], reqs.map((r) => [U.fmtDateTime(r.createdAt), U.esc(r.number), U.fmtDate(r.expiry), U.badge(r.status), U.esc(r.note) || '-']), { empty: 'Belum ada riwayat pembaruan.' }) + '</section>';

    const form = U.$('#cert-form', el);
    if (!form) return;
    App.bindFile(form, 'file');
    const rules = {
      number: (v) => (!v ? 'Isi nomor SIO.' : !/^[A-Za-z0-9/.\-]{6,}$/.test(v) ? 'Format tidak valid (huruf, angka, / . -; min. 6 karakter).' : ''),
      expiry: (v) => (!v ? 'Isi tanggal berlaku.' : v <= U.today() ? 'Tanggal harus setelah hari ini.' : v <= w.sio.expiry ? 'Harus lebih lama dari masa berlaku SIO saat ini.' : ''),
      file: (files) => (!files || !files.length ? 'Unggah foto / scan SIO.' : '')
    };
    U.liveValidate(form, rules);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!U.validate(form, rules)) return;
      if (!form.elements.file._data) { U.setError(form.elements.file, 'Foto masih diproses atau gagal. Pilih ulang.'); return; }
      S.submitCert(w.id, { number: form.elements.number.value.trim().toUpperCase(), expiry: form.elements.expiry.value, file: form.elements.file._data });
      U.toast('SIO baru terkirim untuk diverifikasi Admin.');
      App.refresh();
    });
  }

  window.Views = window.Views || {};
  window.Views.pekerja = { beranda: beranda, absen: absen, kerja: kerja, izin: izin, jadwal: jadwal, sertifikat: sertifikat };
})();
