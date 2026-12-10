/* وضع التجربة: نفس واجهة البيانات لكن في ذاكرة المتصفح ببيانات تجريبية */
(function () {
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id' + Math.random().toString(36).slice(2));
  const DEMO_PARENT = { id: 'pl1', token: 'demo0parent0link', active: true };
  const DEMO_SYNC = { id: 1, secret: 'demo-secret-0000000000000000', script_url: null };
  const clone = o => JSON.parse(JSON.stringify(o));
  function seed() {
    const D = { assignment_requests: [], entry_delegations: [], parent_posts: [], messages: [], language_issues: [], extra_pages: [], join_codes: [], schools: [], sections: [], staff: [], memberships: [], classes: [], subjects: [], timetable_versions: [], timetable_slots: [], weeks: [], plan_entries: [], notes: [], audit_log: [] };
    const sch = { id: uid(), name: 'مدارس دينا العالمية', term_label: 'الفصل الدراسي الأول · العام الدراسي ١٤٤٨هـ' }; D.schools.push(sch);
    const g = { id: uid(), school_id: sch.id, name: 'قسم البنات', short_name: 'البنات', days: 5, periods: 7, sort: 1 };
    const b = { id: uid(), school_id: sch.id, name: 'قسم البنين', short_name: 'البنين', days: 5, periods: 7, sort: 2 };
    D.sections.push(g, b);
    const subs = ['اللغة العربية', 'الرياضيات', 'العلوم', 'اللغة الإنجليزية', 'الدراسات الإسلامية والقرآن', 'الاجتماعيات', 'المهارات الرقمية', 'التربية البدنية', 'التربية الفنية', 'تحفيظ'];
    subs.forEach(n => D.subjects.push({ id: uid(), school_id: sch.id, name: n, is_activity: n === 'التربية البدنية' }));
    const S = n => D.subjects.find(s => s.name === n).id;
    const person = (n, e, owner) => { const p = { id: uid(), school_id: sch.id, user_id: uid(), full_name: n, email: e, phone: '', is_owner: !!owner, active: true }; D.staff.push(p); return p; };
    const owner = person('أ. أحمد عبد العظيم', 'a.abdelazim@dinaschool.com', true);
    const sup = person('أ. منى الحربي', 'm.harbi@dinaschool.com');
    const T = {
      'اللغة العربية': person('أ. نورة القحطاني', 'n.qahtani@dinaschool.com'),
      'الرياضيات': person('أ. سارة الغامدي', 's.ghamdi@dinaschool.com'),
      'العلوم': person('أ. ريم الزهراني', 'r.zahrani@dinaschool.com'),
      'اللغة الإنجليزية': person('Ms. Lina Haddad', 'l.haddad@dinaschool.com'),
      'الدراسات الإسلامية والقرآن': person('أ. هند العتيبي', 'h.otaibi@dinaschool.com'),
    };
    const tb = { 'اللغة العربية': person('أ. خالد الشهري', 'k.shehri@dinaschool.com'), 'الرياضيات': person('أ. محمد السبيعي', 'm.subaie@dinaschool.com') };
    D.memberships.push({ id: uid(), staff_id: sup.id, section_id: g.id, role: 'supervisor', can_review_plans: true, can_export: true });
    Object.values(T).forEach(t => D.memberships.push({ id: uid(), staff_id: t.id, section_id: g.id, role: 'teacher' }));
    Object.values(tb).forEach(t => D.memberships.push({ id: uid(), staff_id: t.id, section_id: b.id, role: 'teacher' }));
    const mk = (sec, names, tmap) => {
      const v = { id: uid(), section_id: sec.id, label: 'الجدول الحالي', status: 'approved', source: 'تجريبي', created_at: new Date().toISOString(), approved_at: new Date().toISOString() };
      D.timetable_versions.push(v);
      names.forEach(([name, stage, gw, lab], i) => {
        const c = { id: uid(), section_id: sec.id, name, stage, grade_word: gw, class_label: lab, sort: i, active: true }; D.classes.push(c);
        for (let d = 0; d < 5; d++) for (let p = 0; p < 7; p++) {
          const sn = subs[(d * 3 + p + i * 2) % subs.length];
          D.timetable_slots.push({ id: uid(), version_id: v.id, class_id: c.id, day: d, period: p, subject_id: S(sn), teacher_id: tmap[sn] ? tmap[sn].id : null });
        }
      });
      const w = { id: uid(), section_id: sec.id, number: 11, word: 'الحادي عشر', start_date: '2026-11-08', deadline: '2026-11-05T17:00:00Z', status: 'open', holidays: [], timetable_version_id: v.id };
      D.weeks.push(w);
      D.timetable_slots.filter(s => s.version_id === v.id).forEach(s => D.plan_entries.push({ id: uid(), week_id: w.id, class_id: s.class_id, day: s.day, period: s.period, subject_id: s.subject_id, teacher_id: s.teacher_id, topic: '', homework: '', note: '', status: 'empty', review_note: '', updated_at: new Date().toISOString() }));
    };
    mk(g, [['رابع ابتدائي أ', 'الابتدائية', 'الرابع', 'رابع - أ'], ['رابع ابتدائي ب', 'الابتدائية', 'الرابع', 'رابع - ب'], ['خامس ابتدائي أ', 'الابتدائية', 'الخامس', 'خامس - أ'], ['أول متوسط أ', 'المتوسطة', 'الأول', 'أول - أ']], T);
    mk(b, [['رابع ابتدائي أ', 'الابتدائية', 'الرابع', 'رابع - أ'], ['خامس ابتدائي أ', 'الابتدائية', 'الخامس', 'خامس - أ'], ['أول متوسط أ', 'المتوسطة', 'الأول', 'أول - أ']], tb);
    // تعبئة جزئية
    const samples = { 'اللغة العربية': ['درس: الفعل الماضي والمضارع', 'حل تدريبات ص ٤٥'], 'الرياضيات': ['جمع الكسور الاعتيادية', 'تمارين ١ - ٥ ص ٧٢'], 'العلوم': ['دورة حياة النبات', 'رسم دورة الحياة'], 'اللغة الإنجليزية': ['Unit 3: My Day', 'Workbook p. 18'], 'الدراسات الإسلامية والقرآن': ['سورة الضحى: تلاوة وتفسير', 'حفظ الآيات ١ - ٥'] };
    D.plan_entries.forEach((e, i) => {
      const sn = (D.subjects.find(s => s.id === e.subject_id) || {}).name;
      if (samples[sn] && (i % 5 !== 0)) { e.topic = samples[sn][0]; e.homework = i % 3 ? samples[sn][1] : ''; e.status = i % 7 === 0 ? 'approved' : i % 4 === 0 ? 'submitted' : 'draft'; }
    });
    D.plan_entries.forEach((e, i) => { e.exec_status = e.status === 'approved' && e.day < 2 ? (i % 6 === 0 ? 'modified' : 'done') : 'pending'; e.exec_note = ''; if (e.status === 'submitted') e.submitted_at = new Date(Date.now() - (i % 3) * 864e5).toISOString(); });
    const ret = D.plan_entries.find(e => e.status === 'submitted'); if (ret) { ret.status = 'returned'; ret.review_note = 'يرجى تحديد رقم الصفحة في الواجب'; }
    D.notes.push({ id: uid(), week_id: D.weeks[0].id, class_id: null, placement: 'day', day: 3, title: 'تنبيه', body: 'اختبار قصير في الرياضيات يوم الأربعاء', created_at: new Date().toISOString() });
    D.join_codes.push({ code: 'DEMOJOIN', section_id: g.id, role: 'teacher', active: true, uses: 0 });
    const FN = ['نورة', 'سارة', 'ريم', 'لمى', 'جود', 'شهد', 'رهف', 'دانة', 'ليان', 'مها', 'هيا', 'جنى'], MN = ['عبدالله', 'محمد', 'فيصل', 'خالد', 'يوسف', 'عمر', 'تركي', 'نواف', 'بدر', 'زياد', 'فارس', 'سعود'], LN = ['العتيبي', 'الغامدي', 'الحربي', 'الزهراني', 'القحطاني', 'الشهري'];
    D.students = []; D.classes.forEach((c, ci) => { for (let i = 0; i < 12; i++) D.students.push({ id: uid(), school_id: D.schools[0].id, section_id: c.section_id, class_id: c.id, full_name: (c.section_id === g.id ? FN : MN)[(i + ci) % 12] + ' ' + LN[(i * 5 + ci) % 6], student_no: String(1000 + i), national_id: String(1100000000 + ci * 100 + i), guardian_phone: '05' + String(10000000 + i * 7919), active: true }); });
    D.login_events = []; { const ppl = D.staff.filter(x => !x.is_owner); for (let d = 0; d < 20; d++) ppl.forEach((x, i) => { if ((d + i) % 3) D.login_events.push({ id: uid(), school_id: D.schools[0].id, staff_id: x.id, at: new Date(Date.now() - d * 864e5 - i * 3600e3).toISOString(), device: i % 2 ? 'جوال · Safari/17' : 'حاسب · Chrome/130' }); }); }
    D.attendance = []; D.behaviors = []; D.sup_templates = []; D.sup_records = []; D.module_grants = [];
    return { D, owner, sup, T };
  }

  function make() {
    const { D, owner, sup, T } = seed();
    let session = null, meId = null;
    const pick = (t, f) => clone(D[t].filter(f));
    const find = (t, id) => D[t].find(r => r.id === id);
    const upd = (t, id, p) => { const r = find(t, id); if (!r) throw new Error('غير موجود'); Object.assign(r, p); return clone(r); };
    const ins = (t, r) => { const x = { id: uid(), created_at: new Date().toISOString(), ...r }; D[t].push(x); return clone(x); };
    const del = (t, f) => { D[t] = D[t].filter(r => !f(r)); };
    const log = (action, entity, entity_id, details = {}, section_id = null) => D.audit_log.unshift({ id: D.audit_log.length + 1, at: new Date().toISOString(), staff_id: meId, section_id, action, entity, entity_id, details });
    const wait = (v) => new Promise(r => setTimeout(() => r(v), 60));
    const accounts = { 'a.abdelazim@dinaschool.com': owner.id, 'm.harbi@dinaschool.com': sup.id, 'n.qahtani@dinaschool.com': T['اللغة العربية'].id, 's.ghamdi@dinaschool.com': T['الرياضيات'].id };
    return {
      demo: true,
      accounts: [['المالك (مدير النظام)', 'a.abdelazim@dinaschool.com'], ['مشرفة القسم', 'm.harbi@dinaschool.com'], ['معلمة لغة عربية', 'n.qahtani@dinaschool.com'], ['معلمة رياضيات', 's.ghamdi@dinaschool.com']],
      async session() { return session; },
      async signIn(email) { const id = accounts[email.trim().toLowerCase()] || (D.staff.find(s => s.email === email.trim().toLowerCase()) || {}).id; if (!id) throw new Error('البريد أو كلمة المرور غير صحيحة'); meId = id; session = { user: { email } }; return wait(session); },
      async signOut() { session = null; meId = null; },
      async changePassword() { return wait(true); },
      onAuth() {},
      async boot() {
        if (!meId) return null;
        return wait({ me: clone(find('staff', meId)), school: clone(D.schools[0]), sections: clone(D.sections), memberships: clone(D.memberships), staff: clone(D.staff), subjects: clone(D.subjects) });
      },
      classes: s => wait(pick('classes', c => c.section_id === s).sort((a, b) => a.sort - b.sort)),
      weeks: s => wait(pick('weeks', w => w.section_id === s).sort((a, b) => b.number - a.number)),
      entries: w => wait(pick('plan_entries', e => e.week_id === w)),
      async requestPerf(id, t) { const e = find('plan_entries', id); e.perf_task = t && t.delete ? null : { type: t.type || '', text: String(t.text || '').trim(), due: t.due || '', ...(t.due_date ? { due_date: t.due_date } : {}) }; return wait(clone(e)); },
      async saveEntry(id, p) {
        const e = find('plan_entries', id); Object.assign(e, p, { updated_at: new Date().toISOString(), updated_by: meId });
        if (['empty', 'draft'].includes(e.status)) e.status = (e.topic || e.homework || e.note) ? 'draft' : 'empty';
        return wait(clone(e));
      },
      async submitMyWeek(w) { let n = 0; D.plan_entries.forEach(e => { if (e.week_id === w && e.teacher_id === meId && (e.topic || e.homework) && ['draft', 'returned'].includes(e.status)) { e.status = 'submitted'; n++; } }); return wait(n); },
      async review(ids, st, note) { ids.forEach(id => { const e = find('plan_entries', id); e.status = st; e.review_note = note || ''; }); return wait(ids.length); },
      notes: w => wait(pick('notes', n => n.week_id === w)),
      addNote: n => wait(ins('notes', { ...n, created_by: meId })),
      updateNote: (id, p) => wait(upd('notes', id, p)),
      deleteNote: id => wait(del('notes', n => n.id === id)),
      updateWeek: (id, p) => { log('update', 'weeks', id, p); return wait(upd('weeks', id, p)); },
      async createWeek(a) {
        const v = D.timetable_versions.find(x => x.section_id === a.section_id && x.status === 'approved');
        if (!v) throw new Error('لا يوجد جدول دراسي معتمد لهذا القسم');
        if (D.weeks.some(w => w.section_id === a.section_id && w.number === a.number)) throw new Error('هذا الأسبوع موجود مسبقاً');
        const w = ins('weeks', { section_id: a.section_id, number: a.number, word: a.word, start_date: a.start_date, deadline: a.deadline, status: 'open', holidays: [], timetable_version_id: v.id });
        const sec = find('sections', a.section_id);
        D.classes.filter(c => c.section_id === a.section_id && c.active).forEach(c => { for (let d = 0; d < sec.days; d++) for (let p = 0; p < sec.periods; p++) { const s = D.timetable_slots.find(x => x.version_id === v.id && x.class_id === c.id && x.day === d && x.period === p) || {}; D.plan_entries.push({ id: uid(), week_id: w.id, class_id: c.id, day: d, period: p, subject_id: s.subject_id || null, teacher_id: s.teacher_id || null, topic: '', homework: '', note: '', status: 'empty', review_note: '' }); } });
        return wait(w.id);
      },
      deleteWeek: id => { del('plan_entries', e => e.week_id === id); return wait(del('weeks', w => w.id === id)); },
      ttVersions: s => wait(pick('timetable_versions', v => v.section_id === s).sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''))),
      ttSlots: v => wait(pick('timetable_slots', s => s.version_id === v)),
      createDraft: d => wait(ins('timetable_versions', { ...d, status: 'draft', created_by: meId })),
      updateDraft: (id, p) => wait(upd('timetable_versions', id, p)),
      async replaceSlots(v, slots) { del('timetable_slots', s => s.version_id === v); slots.forEach(s => D.timetable_slots.push({ id: uid(), ...s, version_id: v })); return wait(true); },
      async upsertSlots(v, slots) { slots.forEach(s => { const x = D.timetable_slots.find(y => y.version_id === v && y.class_id === s.class_id && y.day === s.day && y.period === s.period); if (x) Object.assign(x, s); else D.timetable_slots.push({ id: uid(), ...s, version_id: v }); }); return wait(true); },
      scheduleTT: (id, from, to) => { upd('timetable_versions', id, { scheduled: true, effective_from: from, effective_to: to || null, scheduled_at: new Date().toISOString() }); return wait({ weeks: D.weeks.filter(w => w.status === 'open' && w.start_date >= from && (!to || w.start_date <= to)).length, updated_entries: 0 }); },
      scheduleTT2: (id, from, to, weeks) => { upd('timetable_versions', id, { scheduled: true, effective_from: from, effective_to: to || null, scheduled_at: new Date().toISOString() }); return wait({ weeks: D.weeks.filter(w => w.status === 'open' && w.start_date >= from && (!to || w.start_date <= to) && (!weeks || weeks.includes(w.id))).length, updated_entries: 0 }); },
      previewSchedule: (id, from, to) => { const sl = D.timetable_slots.filter(x => x.version_id === id); const vv = D.timetable_versions.find(x => x.id === id) || {}; return wait(D.weeks.filter(w => w.section_id === vv.section_id && !w.archived && w.start_date >= from && (!to || w.start_date <= to)).sort((a, b) => a.start_date.localeCompare(b.start_date)).map(w => { const es = D.plan_entries.filter(e => e.week_id === w.id), f = es.filter(e => e.topic || e.homework || e.note); const ch = f.filter(e => { const s = sl.find(x => x.class_id === e.class_id && x.day === e.day && x.period === e.period); return s && s.subject_id !== e.subject_id; }); return { id: w.id, number: w.number, word: w.word, start: w.start_date, status: w.status, filled: f.length, total: es.length, changed: ch.length, move: Math.ceil(ch.length / 2), stuck: ch.slice(Math.ceil(ch.length / 2)).map(e => ({ t: e.teacher_id, c: e.class_id, s: e.subject_id, d: e.day, p: e.period })) }; })); },
      unscheduleTT: id => { upd('timetable_versions', id, { scheduled: false }); return wait({ weeks: 0 }); },
      promoteTT: () => wait(0),
      async approveTT(id, apply) {
        const v = find('timetable_versions', id);
        D.timetable_versions.forEach(x => { if (x.section_id === v.section_id && x.status === 'approved') x.status = 'archived'; });
        v.status = 'approved'; v.approved_at = new Date().toISOString(); v.approved_by = meId; let n = 0;
        if (apply) D.weeks.filter(w => w.section_id === v.section_id && w.status === 'open').forEach(w => {
          w.timetable_version_id = id;
          D.plan_entries.filter(e => e.week_id === w.id && ['empty', 'draft', 'returned'].includes(e.status)).forEach(e => { const s = D.timetable_slots.find(x => x.version_id === id && x.class_id === e.class_id && x.day === e.day && x.period === e.period); if (s && (s.subject_id !== e.subject_id || s.teacher_id !== e.teacher_id)) { e.subject_id = s.subject_id; e.teacher_id = s.teacher_id; n++; } });
        });
        log('approve', 'timetable_versions', id, {}, v.section_id);
        return wait({ updated_entries: n });
      },
      deleteVersion: id => { del('timetable_slots', s => s.version_id === id); return wait(del('timetable_versions', v => v.id === id)); },
      async assignTeacher(c, s, t) {
        const cl = find('classes', c); const v = D.timetable_versions.find(x => x.section_id === cl.section_id && x.status === 'approved'); let a = 0, b = 0;
        D.timetable_slots.forEach(x => { if (x.version_id === v.id && x.class_id === c && x.subject_id === s) { x.teacher_id = t; a++; } });
        D.plan_entries.forEach(e => { const w = find('weeks', e.week_id); if (w.status === 'open' && e.class_id === c && e.subject_id === s && e.status !== 'approved') { e.teacher_id = t; b++; } });
        if (t && !D.memberships.some(m => m.staff_id === t && m.section_id === cl.section_id)) D.memberships.push({ id: uid(), staff_id: t, section_id: cl.section_id, role: 'teacher' });
        return wait({ slots: a, entries: b });
      },
      async editSlot(c, d, p, s, t) {
        const cl = find('classes', c); const v = D.timetable_versions.find(x => x.section_id === cl.section_id && x.status === 'approved');
        let x = D.timetable_slots.find(y => y.version_id === v.id && y.class_id === c && y.day === d && y.period === p);
        if (!x) { x = { id: uid(), version_id: v.id, class_id: c, day: d, period: p }; D.timetable_slots.push(x); }
        x.subject_id = s || null; x.teacher_id = t || null; let a = 0, b = 0, k = 0;
        D.plan_entries.forEach(e => { const w = find('weeks', e.week_id); if (!w || e.override || w.section_id !== cl.section_id || e.class_id !== c || e.day !== d || e.period !== p) return;
          if (e.subject_id === x.subject_id) { if (e.teacher_id !== x.teacher_id) { e.teacher_id = x.teacher_id; a++; } }
          else if (!e.topic && !e.homework && !e.note) { e.subject_id = x.subject_id; e.teacher_id = x.teacher_id; b++; } else k++; });
        return wait({ teacher_fixed: a, subject_changed: b, conflicts: k });
      },
      async editWeekCell(wid, c, d, p, s, t, content, reset) {
        const w = find('weeks', wid); let e = D.plan_entries.find(x => x.week_id === wid && x.class_id === c && x.day === d && x.period === p);
        if (!e) { e = { id: uid(), week_id: wid, class_id: c, day: d, period: p, topic: '', homework: '', note: '', status: 'empty' }; D.plan_entries.push(e); }
        if (reset) { const v = D.timetable_versions.find(x => x.section_id === w.section_id && x.status === 'approved'); const sl = D.timetable_slots.find(x => x.version_id === v.id && x.class_id === c && x.day === d && x.period === p) || {}; s = sl.subject_id || null; t = sl.teacher_id || null; }
        (D.audit_log = D.audit_log || []).push({ id: uid(), action: reset ? 'week_cell_reset' : 'week_cell_edit', entity_id: e.id, details: { old: { subject_id: e.subject_id, teacher_id: e.teacher_id, topic: e.topic, homework: e.homework, note: e.note } } });
        Object.assign(e, { subject_id: s || null, teacher_id: t || null, override: !reset });
        if (content === 'clear') Object.assign(e, { topic: '', homework: '', note: '', perf_task: null, status: 'empty' });
        return wait(clone(e));
      },
      async slotConflicts(sec) {
        const v = D.timetable_versions.find(x => x.section_id === sec && x.status === 'approved'); if (!v) return wait([]);
        const out = []; D.weeks.filter(w => w.section_id === sec).forEach(w => D.plan_entries.filter(e => e.week_id === w.id).forEach(e => { const s = D.timetable_slots.find(x => x.version_id === v.id && x.class_id === e.class_id && x.day === e.day && x.period === e.period) || {}; if (!e.override && (s.subject_id || null) !== (e.subject_id || null)) out.push({ entry_id: e.id, week_number: w.number, class_id: e.class_id, day: e.day, period: e.period, entry_subject: e.subject_id, slot_subject: s.subject_id || null, slot_teacher: s.teacher_id || null, topic: e.topic, status: e.status }); }));
        return wait(out);
      },
      async slotConflictApply(id) { const e = find('plan_entries', id); const w = find('weeks', e.week_id); const v = D.timetable_versions.find(x => x.section_id === w.section_id && x.status === 'approved'); const s = D.timetable_slots.find(x => x.version_id === v.id && x.class_id === e.class_id && x.day === e.day && x.period === e.period) || {}; e.subject_id = s.subject_id || null; e.teacher_id = s.teacher_id || null; return wait(null); },
      async slotConflictReset(id) { const e = find('plan_entries', id); const w = find('weeks', e.week_id); const v = D.timetable_versions.find(x => x.section_id === w.section_id && x.status === 'approved'); const s = D.timetable_slots.find(x => x.version_id === v.id && x.class_id === e.class_id && x.day === e.day && x.period === e.period) || {}; const r = { old_teacher: e.teacher_id, old_subject: e.subject_id, topic: e.topic }; Object.assign(e, { subject_id: s.subject_id || null, teacher_id: s.teacher_id || null, topic: '', homework: '', note: '', status: 'empty' }); return wait(r); },
      async bulkReview(wid, classes, action) {
        const w = find('weeks', wid); let n = 0;
        D.plan_entries.forEach(e => { if (e.week_id !== wid || (classes && classes.length && !classes.includes(e.class_id))) return;
          if (action === 'approve' && ['submitted', 'draft'].includes(e.status) && (e.topic || e.homework || e.note)) { e.status = 'approved'; n++; }
          if (action === 'unapprove' && e.status === 'approved') { e.status = 'submitted'; n++; } });
        const un = action === 'unapprove' && w.status === 'published'; if (un) w.status = 'open';
        return wait({ count: n, unpublished: un });
      },
      async resetPassword() { return wait(true); },
      async search(t, cols, q, o = {}) { const s = String(q || '').trim().toLowerCase(); if (!s) return wait([]); const l = (D[t] = D[t] || []).filter(r => cols.some(c => String(r[c] ?? '').toLowerCase().includes(s)) && Object.entries(o.eq || {}).every(([k, v]) => Array.isArray(v) ? v.includes(r[k]) : (r[k] ?? null) === v)); return wait(clone(l.slice(0, o.limit || 20))); },
      async list(t, eq = {}, o = {}) { let l = (D[t] = D[t] || []).filter(r => Object.entries(eq).every(([k, v]) => Array.isArray(v) ? v.includes(r[k]) : (r[k] ?? null) === v) && Object.entries(o.gte || {}).every(([k, v]) => r[k] >= v) && Object.entries(o.lte || {}).every(([k, v]) => r[k] <= v)); if (o.order) l = l.slice().sort((a, b) => String(a[o.order]).localeCompare(String(b[o.order])) * (o.desc ? -1 : 1)); return wait(clone(l)); },
      async ins(t, r) { D[t] = D[t] || []; const extra = t === 'games' ? () => ({ state: 'lobby', qi: -1, host: meId }) : t === 'game_sets' ? () => ({ plays: 0, active: true, created_by: meId }) : t === 'quizzes' ? () => ({ code: Math.random().toString(16).slice(2, 14), status: 'draft' }) : t === 'remedial_plans' ? () => ({ token: Math.random().toString(16).slice(2, 18), support_quiz_ids: [], resource_links: [], progress: 0, status: 'active', gaps: [] }) : t === 'questions' ? () => ({ options: [], shared: true }) : () => ({}); return wait((Array.isArray(r) ? r : [r]).map(x => ins(t, { school_id: D.schools[0].id, by_staff: meId, created_by: meId, ...extra(), ...x }))); },
      upd: (t, id, p) => wait(upd(t, id, p)),
      del: (t, id) => wait(del(t, r => r.id === id)),
      async ups(t, rows, on) { D[t] = D[t] || []; const keys = on.split(','); return wait(rows.map(r => { const x = D[t].find(y => keys.every(k => y[k] === r[k])); if (x) { Object.assign(x, r); return clone(x); } return ins(t, { school_id: D.schools[0].id, by_staff: meId, ...(t === 'paper_results' ? { token: Math.random().toString(16).slice(2, 18) } : {}), ...r }); })); },
      async rpc(n, a) { if (n === 'is_platform_admin') return wait(!!(D.staff.find(x => x.id === meId) || {}).is_owner);
        if (n === 'platform_schools') return wait(D.schools.map(sc => ({ id: sc.id, name: sc.name, brand: (sc.settings || {}).brand, setup: (sc.settings || {}).setup, plan: (sc.settings || {}).plan, mine: sc.id === D.schools[0].id, sections: D.sections.filter(x => x.school_id === sc.id).length, classes: D.classes.filter(c => D.sections.some(x => x.id === c.section_id && x.school_id === sc.id)).length, staff: D.staff.filter(x => x.school_id === sc.id).length, accounts: D.staff.filter(x => x.school_id === sc.id && x.user_id).length, students: (D.students || []).filter(x => x.school_id === sc.id).length, platform: (sc.settings || {}).platform, owners: D.staff.filter(x => x.school_id === sc.id && x.is_owner).map(x => ({ name: x.full_name, email: x.email, joined: !!x.user_id })), codes: D.join_codes.filter(j => j.owner_of === sc.id).map(j => j.code) })));
        if (n === 'platform_school_plan') { const sc = D.schools.find(x => x.id === a.p_school); sc.settings = Object.assign({}, sc.settings, { plan: a.p_plan }); return wait(null); }
        if (n === 'log_error') { (D.platform_errors = D.platform_errors || []).push(Object.assign({ id: D.platform_errors.length + 1, n: 1, last_at: new Date().toISOString(), resolved: false }, a.p)); return wait(null); }
        if (n === 'platform_errors_list') { if (!D.platform_errors) D.platform_errors = [{ id: 1, msg: "Cannot read properties of undefined (reading 'name')", page: '#/weeks', n: 7, last_at: new Date().toISOString(), resolved: false, school: D.schools[0].name, who: 'أ. خالد الشهري', ver: '1795', stack: 'TypeError at platform.js:1234' }, { id: 2, msg: 'تعذّر حفظ الحضور', page: '#/attendance', n: 1, last_at: new Date(Date.now() - 864e5).toISOString(), resolved: true, school: D.schools[0].name }]; return wait(clone(D.platform_errors)); }
        if (n === 'platform_error_set') { const e = (D.platform_errors || []).find(x => x.id === a.p_id); if (e) Object.assign(e, { resolved: a.p_resolved, note: a.p_note }); return wait(null); }
        if (n === 'support_report') { if ((a.p.body || '').length < 5) throw new Error('اكتب وصفاً للمشكلة'); const r = { id: uid(), school_id: D.schools[0].id, staff_id: meId, body: a.p.body, shot: a.p.shot, page: a.p.page, status: 'open', created_at: new Date().toISOString() }; (D.support_reports = D.support_reports || []).unshift(r); return wait(r.id); }
        if (n === 'platform_reports_list') return wait((D.support_reports || []).map(r => Object.assign({}, r, { school: D.schools[0].name, who: (D.staff.find(x => x.id === r.staff_id) || {}).full_name })));
        if (n === 'platform_report_set') { const r = (D.support_reports || []).find(x => x.id === a.p_id); if (r) Object.assign(r, { status: a.p_status, reply: a.p_reply }); return wait(null); }
        if (n === 'platform_users') return wait(D.staff.filter(x => x.school_id === a.p_school).map((x, i) => ({ id: x.id, name: x.full_name, email: x.email, owner: x.is_owner, active: x.active !== false, joined: !!x.user_id || x.is_owner, last_in: i % 3 ? new Date(Date.now() - i * 3 * 864e5).toISOString() : null, roles: D.memberships.filter(m => m.staff_id === x.id).map(m => m.role), acts30: (i * 7) % 40 })));
        if (n === 'platform_usage') return wait(D.schools.map((sc, i) => ({ id: sc.id, name: sc.name, active_users: 9 - i * 4, actions: 320 - i * 200, plans: 210 - i * 150, attendance: 140, behaviors: 12, quizzes: 4, questions: 60, forms: 9, preps: 30, exams: 2, errors: i ? 0 : 8, reports: (D.support_reports || []).length })));
        if (n === 'platform_demo_seed') { const sc = D.schools.find(x => x.id === a.p_school); const k = (a.p_opts || {}).classes_per_grade || 1, st = (a.p_opts || {}).students || 18, ns = D.sections.filter(x => x.school_id === sc.id).length || 1; const c = { classes: 9 * k * ns, teachers: 26 * ns, students: 9 * k * ns * st, weeks: 5 * ns, slots: 315 * k * ns, no_teacher: 0, entries: 1575 * k * ns, attendance: 1800 * ns, behaviors: 23 * ns }; sc.settings = Object.assign({}, sc.settings, { platform: Object.assign({}, (sc.settings || {}).platform, { demo: { on: true, at: new Date().toISOString(), counts: c } }) }); return wait(c); }
        if (n === 'platform_demo_clear') { const sc = D.schools.find(x => x.id === a.p_school); const c = (((sc.settings || {}).platform || {}).demo || {}).counts || {}; sc.settings = Object.assign({}, sc.settings, { platform: Object.assign({}, (sc.settings || {}).platform, { demo: { on: false } }) }); return wait({ classes: c.classes, teachers: c.teachers, students: c.students, weeks: c.weeks }); }
        if (n === 'platform_school_set') { const sc = D.schools.find(x => x.id === a.p_school); sc.settings = Object.assign({}, sc.settings, { platform: Object.assign({}, (sc.settings || {}).platform, a.p_platform) }); return wait(null); }
        if (n === 'platform_usage_daily') { const out = [], f = new Date(a.p_from), t = new Date(a.p_to); let i = 0; for (let d = new Date(f); d <= t; d.setDate(d.getDate() + 1), i++) { const w = d.getDay() < 5 ? 1 : 0.1, r = k => Math.round((Math.sin(i * 1.7 + k) + 1.3) * w * (k + 3)); out.push({ d: d.toISOString().slice(0, 10), active_users: r(2), actions: r(9), plans: r(7), attendance: r(8), behaviors: r(1), quizzes: r(0), questions: r(2), forms: r(1), preps: r(3), exams: r(0), errors: i % 9 === 0 ? 1 : 0, reports: 0 }); } return wait(out); }
        if (n === 'platform_owner_link') return wait('OWN' + Math.random().toString(36).slice(2, 10).toUpperCase());
        if (n === 'school_provision') { const p = a.p || {}; if (!p.name || p.name.length < 3) throw new Error('اكتب اسم المدرسة'); if (!/@/.test((p.owner || {}).email || '')) throw new Error('بريد مدير المدرسة غير صحيح'); const sc = { id: uid(), name: p.name, term_label: p.term_label, settings: { brand: { name: p.name, short: p.short || p.name }, setup: { done: false }, plan: p.plan || {} } }; D.schools.push(sc); let first; (p.sections || []).forEach((x, i) => { const s2 = { id: uid(), school_id: sc.id, name: x.name, short_name: x.short_name, days: 5, periods: 7, sort: i }; D.sections.push(s2); first = first || s2.id; }); const st = { id: uid(), school_id: sc.id, full_name: p.owner.name, email: p.owner.email, is_owner: true, active: true }; D.staff.push(st); const code = 'OWN' + Math.random().toString(36).slice(2, 10).toUpperCase(); D.join_codes.push({ code, section_id: first, role: 'supervisor', active: true, uses: 0, owner_of: sc.id }); return wait({ school_id: sc.id, owner_id: st.id, code }); }
        if (n === 'edit_week_cell') { D.plan_entries = D.plan_entries || []; let e = D.plan_entries.find(x => x.week_id === a.p_week && x.class_id === a.p_class && x.day === a.p_day && x.period === a.p_period); if (!e) { e = { id: uid(), week_id: a.p_week, class_id: a.p_class, day: a.p_day, period: a.p_period, topic: '', homework: '', note: '', status: 'empty', exec_status: 'pending' }; D.plan_entries.push(e); } Object.assign(e, { subject_id: a.p_subject, teacher_id: a.p_teacher, override: true }); if (a.p_content === 'clear') Object.assign(e, { topic: '', homework: '', note: '', status: 'empty' }); if (a.p_teacher && !D.memberships.some(m => m.staff_id === a.p_teacher)) D.memberships.push({ id: uid(), staff_id: a.p_teacher, section_id: (D.weeks.find(w => w.id === a.p_week) || {}).section_id, role: 'teacher' }); return wait({ ...e }); } if (n === 'game_host') { const g = find('games', a.p_game); if (a.p_act === 'next') { if (g.qi + 1 >= g.questions.length) g.state = 'end'; else { g.state = 'question'; g.qi = (g.qi ?? -1) + 1; g.q_started_at = new Date().toISOString(); } } else if (a.p_act === 'reveal') g.state = 'reveal'; else if (a.p_act === 'end') g.state = 'end'; else if (a.p_act === 'restart') { g.state = 'lobby'; g.qi = -1; D.game_answers = (D.game_answers || []).filter(x => x.game_id !== g.id); } return wait({ state: g.state, qi: g.qi, at: g.q_started_at, now: new Date().toISOString() }); } if (n === 'student_codes_list') { D.student_codes = D.student_codes || []; return wait((D.students || []).filter(x => x.class_id === a.p_class && x.active !== false).map(x => { const c = D.student_codes.find(k => k.student_id === x.id) || {}; return { id: x.id, name: x.full_name, no: x.student_no, phone: x.guardian_phone || '0551234567', code: c.code || null, active: c.active, last: c.last_login || null, logins: c.logins || 0 }; })); } if (n === 'student_codes_gen') { D.student_codes = D.student_codes || []; let k = 0; (D.students || []).filter(x => x.class_id === a.p_class && (!a.p_student || x.id === a.p_student)).forEach(x => { if (!a.p_student && D.student_codes.some(c => c.student_id === x.id)) return; D.student_codes = D.student_codes.filter(c => c.student_id !== x.id); const r = () => Math.random().toString(36).slice(2, 6).toUpperCase().replace(/[01OIL]/g, 'K'); D.student_codes.push({ code: r() + '-' + r(), student_id: x.id, active: true, logins: 0 }); k++; }); return wait({ created: k }); } if (n === 'student_code_toggle') { const c = (D.student_codes || []).find(c => c.student_id === a.p_student); if (c) c.active = a.p_active; return wait(null); } if (n === 'save_duty') { upd('sections', a.p_section, { duty: a.p_duty }); return wait(a.p_duty); } if (n === 'duty_check') { D.duty_log = D.duty_log || []; const i = D.duty_log.findIndex(r => r.section_id === a.p_section && r.day === a.p_day && r.slot === a.p_slot && r.place === a.p_place && r.staff_id === a.p_staff); if (a.p_status === 'clear') { if (i >= 0) D.duty_log.splice(i, 1); return wait(null); } if (a.p_status === 'arrived') { const r0 = D.duty_log[i]; if (!r0) throw new Error('no late mark'); const nw = new Date(); Object.assign(r0, { status: 'late', arrived_at: nw.toISOString(), at: nw.toISOString(), late_min: Math.max(0, Math.floor((nw - new Date(r0.due_at || r0.marked_at || r0.at)) / 6e4)) }); return wait(r0); } const nw = new Date().toISOString(); const row = { id: uid(), school_id: D.schools[0].id, section_id: a.p_section, day: a.p_day, slot: a.p_slot, place: a.p_place, staff_id: a.p_staff, status: a.p_status, sub_staff: a.p_sub, note: '', at: nw, late_min: 0, marked_at: a.p_status === 'late' ? nw : null, arrived_at: null }; if (i >= 0) D.duty_log[i] = row; else D.duty_log.push(row); return wait(row); } if (n === 'trash_list') return wait([{ batch: 1, deleted_at: new Date().toISOString(), deleted_by: null, main_tbl: 'weeks', main_label: 'الأسبوع التجريبي', n: 31, n_open: 31, tbls: { weeks: 1, plan_entries: 30 } }]); if (n === 'trash_restore') return wait({ restored: 31, failed: 0 }); if (n === 'trash_purge') return wait(1); if (n === 'calendar_apply') { let u = 0, c = 0; a.p_weeks.forEach(r => { const ws = D.weeks.filter(w => w.section_id === a.p_section && w.number === r.number); ws.forEach(w => { w.start_date = r.start; w.holidays = (w.holidays || []).filter(h => !h.auto && !r.holidays.some(x => x.day === h.day)).concat(r.holidays); u++; }); }); return wait({ updated: u, created: c, timetable: 0 }); } if (n === 'save_period_attendance') { const c = find('classes', a.p_class); D.period_attendance = D.period_attendance || []; const w = D.weeks.find(x => x.section_id === c.section_id && x.start_date <= a.p_day && a.p_day <= (() => { const d = new Date(x.start_date + 'T00:00:00'); d.setDate(d.getDate() + 6); return d.toISOString().slice(0, 10); })()); const di = new Date(a.p_day + 'T00:00:00').getDay(); const e = w && D.plan_entries.find(y => y.week_id === w.id && y.class_id === a.p_class && y.day === di && y.period === a.p_period) || {}; a.p_rows.forEach(r => { let x = D.period_attendance.find(y => y.student_id === r.s && y.day === a.p_day && y.period === a.p_period); if (!x) { x = { id: uid(), school_id: c.school_id || D.schools[0].id, section_id: c.section_id, class_id: a.p_class, student_id: r.s, day: a.p_day, period: a.p_period }; D.period_attendance.push(x); } Object.assign(x, { status: r.st, minutes: r.m ? +r.m : null, note: r.n || '', subject_id: e.subject_id || null, teacher_id: e.teacher_id || null, by_staff: (D._me || {}).id || null, updated_at: new Date().toISOString() }); }); return wait(a.p_rows.length); } if (n === 'week_quizzes') return wait(clone((D.quizzes || []).filter(z => z.week_id === a.p_week && z.status === 'published'))); if (n === 'sup_acknowledge') { const r = find('sup_records', a.p_id); Object.assign(r, { status: 'acknowledged', ack_at: new Date().toISOString(), ack_name: a.p_name, ack_signature: a.p_signature, ack_note: a.p_note }); } if (n === 'save_live_extra') { D.live_entries = D.live_entries || []; let r = D.live_entries.find(x => x.ds_id === a.p_ds && x.class_id === a.p_class && x.day === a.p_day && x.period === a.p_period); if (!r) { r = { ds_id: a.p_ds, class_id: a.p_class, day: a.p_day, period: a.p_period, topic: '', homework: '', note: '', link: '' }; D.live_entries.push(r); } r.extra = (a.p_extra || []).filter(x => (x.t || '').trim() || (x.u || '').trim()).slice(0, 12); return wait(clone(r)); } if (n === 'save_live_entry') { D.live_entries = D.live_entries || []; let r = D.live_entries.find(x => x.ds_id === a.p_ds && x.class_id === a.p_class && x.day === a.p_day && x.period === a.p_period); if (!r) { r = { ds_id: a.p_ds, class_id: a.p_class, day: a.p_day, period: a.p_period }; D.live_entries.push(r); } Object.assign(r, { topic: (a.p_topic || '').trim(), homework: (a.p_homework || '').trim(), note: (a.p_note || '').trim(), link: (a.p_link || '').trim(), updated_at: new Date().toISOString() }); return wait(clone(r)); } return wait(null); },
      resources: () => wait(clone(D.resources || (D.resources = []))),
      addResource: r => { D.resources = D.resources || []; const me = D.staff.find(x => x.id === meId) || {}; const x = { school_id: D.schools[0].id, created_by: meId, share_scope: 'all', ...r };
        if (!me.is_owner) { const p = Object.assign({ review: true, auto: 'none', trusted: [], trusted_scope: 'all', parents: false }, ((D.schools[0].settings || {}).res_policy) || {}); const tr = p.trusted.includes(meId), au = tr ? p.trusted_scope : p.auto; const ask = r.share_status === 'pending' || tr || p.review; x.share_status = ask ? (au !== 'none' ? 'shared' : 'pending') : 'private'; x.share_scope = ask && au !== 'none' ? au : 'all'; if (p.parents && x.visible_to_parents) { x.visible_to_parents = false; x.parents_req = true; } } else x.share_status = r.share_status || 'private';
        return wait(ins('resources', x)); },
      updateResource: (id, p) => wait(upd('resources', id, p)),
      deleteResource: id => wait(del('resources', r => r.id === id)),
      moduleGrants: () => wait(clone(D.module_grants || (D.module_grants = []))),
      grantModule: (staff_id, module) => { D.module_grants = D.module_grants || []; if (!D.module_grants.some(g => g.staff_id === staff_id && g.module === module)) D.module_grants.push({ staff_id, module }); return wait(true); },
      revokeModule: (staff_id, module) => { D.module_grants = (D.module_grants || []).filter(g => !(g.staff_id === staff_id && g.module === module)); return wait(true); },
      updateSchool: (id, p) => wait(upd('schools', id, p)),
      addStaff: r => wait(ins('staff', { school_id: D.schools[0].id, active: true, is_owner: false, user_id: null, ...r, email: r.email || null })),
      updateStaff: (id, p) => wait(upd('staff', id, p)),
      async setLogin(id, email) { if (D.staff.some(s => s.email === email && s.id !== id)) throw new Error('البريد مستخدم لحساب آخر'); upd('staff', id, { email, user_id: find('staff', id).user_id || uid() }); return wait(null); },
      setActive: (id, a) => wait(upd('staff', id, { active: a })),
      async upsertMembership(r) { const x = D.memberships.find(m => m.staff_id === r.staff_id && m.section_id === r.section_id); if (x) { Object.assign(x, r); return wait(clone(x)); } return wait(ins('memberships', r)); },
      deleteMembership: id => wait(del('memberships', m => m.id === id)),
      addSubject: r => { if (D.subjects.some(s => s.name === r.name)) throw new Error('هذا العنصر موجود مسبقاً'); return wait(ins('subjects', { is_activity: false, ...r })); },
      updateSubject: (id, p) => wait(upd('subjects', id, p)),
      addClass: r => wait(ins('classes', { active: true, ...r })),
      updateClass: (id, p) => wait(upd('classes', id, p)),
      addSection: r => wait(ins('sections', { days: 5, periods: 7, ...r })),
      updateSection: (id, p) => wait(upd('sections', id, p)),
      updateSchool: (id, p) => wait(upd('schools', id, p)),
      audit: () => wait(clone(D.audit_log.slice(0, 200))),
      extraPages: w => wait(pick('extra_pages', x => x.week_id === w).sort((a, b) => (a.sort || 0) - (b.sort || 0))),
      addExtraPage: r => wait(ins('extra_pages', { sort: 0, position: 'end', content: {}, ...r, created_by: meId })),
      updateExtraPage: (id, p) => wait(upd('extra_pages', id, p)),
      deleteExtraPage: id => wait(del('extra_pages', x => x.id === id)),
      joinCodes: () => wait(clone(D.join_codes)),
      createJoinCode: (section_id, role, o = {}) => wait(ins('join_codes', { code: 'DEMO' + Math.random().toString(36).slice(2, 8).toUpperCase(), section_id, role, active: true, uses: 0, extra: {}, ...o })),
      updateJoinCode: (code, p) => { const x = D.join_codes.find(j => j.code === code); Object.assign(x, p); return wait(clone(x)); },
      joinExisting: code => { const j = D.join_codes.find(x => x.code === code && x.active); if (!j) throw new Error('رابط الانضمام غير صالح أو أُوقف'); const me = D._me || D.staff[0]; if (!D.memberships.some(m => m.staff_id === me.id && m.section_id === j.section_id)) D.memberships.push({ id: uid(), staff_id: me.id, section_id: j.section_id, role: j.role }); return wait({ ok: true }); },
      async joinInfo(code) { const j = D.join_codes.find(x => x.code === code && x.active); if (!j) return null; return wait({ section: find('sections', j.section_id).name, school: D.schools[0].name, role: j.role, title: j.title, label: j.label }); },
      async joinWithCode(code, name, email) {
        const j = D.join_codes.find(x => x.code === code && x.active); if (!j) throw new Error('رابط الانضمام غير صالح أو أُوقف');
        if (D.staff.some(s => s.email === email.toLowerCase())) throw new Error('هذا البريد مسجّل مسبقاً — سجّل الدخول به');
        const p = ins('staff', { school_id: D.schools[0].id, user_id: uid(), full_name: name, email: email.toLowerCase(), active: true, is_owner: false });
        D.memberships.push({ id: uid(), staff_id: p.id, section_id: j.section_id, role: j.role, extra: j.extra || {} }); if (j.title) p.title = j.title; j.uses++; accounts[email.toLowerCase()] = p.id; return wait({ ok: true });
      },
      async claim(c, s, release) {
        const cl = find('classes', c); const v = D.timetable_versions.find(x => x.section_id === cl.section_id && x.status === 'approved');
        const cur = (D.timetable_slots.find(x => x.version_id === v.id && x.class_id === c && x.subject_id === s && x.teacher_id) || {}).teacher_id;
        if (!release && cur && cur !== meId) throw new Error('هذه المادة مسندة لمعلم آخر — تواصل مع الإدارة');
        const ex = D.assignment_requests.find(r => r.staff_id === meId && r.class_id === c && r.subject_id === s && r.status === 'pending');
        if (ex) { ex.status = 'cancelled'; return wait({ cancelled: true }); }
        ins('assignment_requests', { section_id: cl.section_id, staff_id: meId, class_id: c, subject_id: s, kind: release ? 'release' : 'claim', status: 'pending' }); return wait({ pending: true });
      },
      assignRequests: sec => wait(pick('assignment_requests', r => r.section_id === sec && r.status === 'pending')),
      myAssignRequests: () => wait(pick('assignment_requests', r => r.staff_id === meId && r.status === 'pending')),
      async decideRequests(ids, approve) {
        let done = 0, skipped = 0;
        for (const id of ids) { const r = find('assignment_requests', id); if (!r || r.status !== 'pending') continue;
          if (!approve) { r.status = 'rejected'; done++; continue; }
          const v = D.timetable_versions.find(x => x.section_id === r.section_id && x.status === 'approved');
          const cur = (D.timetable_slots.find(x => x.version_id === v.id && x.class_id === r.class_id && x.subject_id === r.subject_id && x.teacher_id) || {}).teacher_id;
          if (r.kind === 'claim' && cur && cur !== r.staff_id) { r.status = 'rejected'; skipped++; continue; }
          const t = r.kind === 'claim' ? r.staff_id : null;
          D.timetable_slots.forEach(x => { if (x.version_id === v.id && x.class_id === r.class_id && x.subject_id === r.subject_id) x.teacher_id = t; });
          D.plan_entries.forEach(e => { const w = find('weeks', e.week_id); if (w.status === 'open' && e.class_id === r.class_id && e.subject_id === r.subject_id && e.status !== 'approved') e.teacher_id = t; });
          r.status = 'approved'; done++; }
        return wait({ done, skipped });
      },
      async approvedSlots(section) { const v = D.timetable_versions.find(x => x.section_id === section && x.status === 'approved'); return wait(v ? pick('timetable_slots', x => x.version_id === v.id) : []); },
      messages: () => wait(pick('messages', m => m.recipient_id === meId || m.sender_id === meId).sort((a, b) => b.created_at.localeCompare(a.created_at))),
      messagesAs: id => wait(pick('messages', m => m.recipient_id === id || m.sender_id === id).sort((a, b) => b.created_at.localeCompare(a.created_at))),
      logMessagesView: () => wait(true),
      sendMessage: r => wait(ins('messages', { sender_id: meId, kind: 'message', read_at: null, ...r })),
      sendMessages: rows => { rows.forEach(r => ins('messages', { sender_id: meId, kind: 'message', read_at: null, ...r })); return wait(true); },
      markRead: ids => { ids.forEach(id => { const m = find('messages', id); if (m) m.read_at = new Date().toISOString(); }); return wait(true); },
      langIssues: (q = {}) => wait(pick('language_issues', x => (!q.week || x.week_id === q.week) && (!q.teacher || x.teacher_id === q.teacher))),
      addLangIssues: rows => { rows.forEach(r => ins('language_issues', { status: 'applied', checked_by: meId, ...r })); return wait(true); },
      confirmExec: (ids, st, note) => { ids.forEach(id => { const e = find('plan_entries', id); Object.assign(e, { exec_status: st, exec_note: note || '', exec_at: new Date().toISOString(), exec_by: meId }); }); return wait(ids.length); },
      entriesForWeeks: ids => wait(pick('plan_entries', e => ids.includes(e.week_id))),
      auditRange: () => wait(clone(D.audit_log)),
      async uploadAsset(file) { return await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(file); }); },
      joinWithCode2(code, f) { return this.joinWithCode(code, f.name, f.email, f.password); },
      subscribe() { return () => { }; },
      presence(room, key, meta, onSync) {
        const others = D.staff.filter(p => !p.is_owner && p.id !== key).slice(0, 3).map((p, i) => [p.id, [{ staff_id: p.id, name: p.full_name, view: ['my', 'dash', 'classes'][i % 3], at: new Date(Date.now() - (i + 1) * 7 * 60000).toISOString() }]]);
        const st = () => Object.fromEntries([[key, [meta]], ...others]);
        setTimeout(() => onSync(st()), 300);
        return { update: m => { meta = m; onSync(st()); }, stop: () => { } };
      },
      sheetPushUser: (week, rows) => { const w = find('weeks', week); if (w) w.sheet_synced_at = new Date().toISOString(); return wait({ updated: 0, week: w && w.word }); },
      requestSheetSync: (week, dir) => { const w = find('weeks', week); if (!w || !w.sheet_id) return Promise.reject(new Error('لم يُربط هذا الأسبوع بملف Google Sheet بعد')); setTimeout(() => { w.sheet_synced_at = new Date().toISOString(); }, 800); return wait({ queued: true, instant: true }); },
      syncCfg: () => wait(DEMO_SYNC),
      parentLinks: () => wait([DEMO_PARENT]),
      delegations: sec => wait(pick('entry_delegations', d => d.section_id === sec && d.active)),
      addDelegation: r => wait(ins('entry_delegations', { active: true, note: '', ...r })),
      updateDelegation: (id, p) => wait(upd('entry_delegations', id, p)),
      posts: () => wait(clone(D.parent_posts).sort((a, b) => (b.pinned - a.pinned) || String(b.starts_on).localeCompare(a.starts_on))),
      addPost: r => wait(ins('parent_posts', { active: true, pinned: false, kind: 'announcement', starts_on: new Date().toISOString().slice(0, 10), ...r })),
      updatePost: (id, p) => wait(upd('parent_posts', id, p)),
      deletePost: id => { del('parent_posts', r => r.id === id); return wait(null); },
      updateParentLink: (id, p) => { Object.assign(DEMO_PARENT, p); return wait(DEMO_PARENT); },
      updateSyncCfg: p => { Object.assign(DEMO_SYNC, p); return wait(DEMO_SYNC); },
      reloadStaff: () => wait(clone(D.staff)),
      reloadMemberships: () => wait(clone(D.memberships)),
      reloadSubjects: () => wait(clone(D.subjects)),
    };
  }
  window.makeDemoApi = make;
})();
