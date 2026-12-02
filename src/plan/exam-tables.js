/* منصة دينا — «جداول اختبارات الفترة الثانية»: جدول مميّز لكل صف يظهر لأولياء الأمور في «خطط أبنائي» وبوابة ولي الأمر.
   لا رفع ملفات ولا استهلاك: يُخزَّن الجدول كبند واحد لكل صف في parent_items (الفئة xs، والبيانات في opts.xs) فيمر عبر نفس الدوال الجاهزة.
   الإدارة: المالك أو من مُنح «بنود أولياء الأمور» (pitems). الصفحة V.xsch: استيراد الجداول، تعديل كل صف/تاريخ/مادة/مقرر، إخفاء، حذف.
   العرض (pitems.js → DinaItems.xsCard): جدول زمني بالأيام مع «اليوم/غداً/بعد N أيام» وتظليل المنتهي وطباعة بهوية المدرسة. */
(function () {
  const A = window.APP, V = window.VIEWS; if (!A || !V) return;
  const { S, api, $, $$, esc } = A; const AR = A.AR || (n => String(n));
  const own = () => !!(S.me && S.me.is_owner);
  const can = () => own() || (A.hasModule && A.hasModule('pitems') && !!(A.tfeat && A.tfeat('pitems')));
  const NK = s => (A.normKey ? A.normKey(s || '') : String(s || '').trim());
  const pg = (a, b) => 'من صفحة ' + a + ' الى صفحة ' + b;
  const SEM = 'الفصل الدراسي الأول للعام الدراسي 1448هـ';
  const NOTES = ['تجرى الاختبارات أثناء الحصص الدراسية اليومية وفق الجدول المعلن لكل صف.', 'إحضار الأدوات المدرسية الكاملة والمناسبة لطبيعة كل مادة اختبار.', 'التأكيد على الاستذكار الجاد والمنظم لكامل المقرر الدراسي لضمان تحقيق أفضل النتائج.', 'لا يعاد الاختبار للطالب إلا بعذر رسمي مقبول.'];
  const DAYS = [['الأحد', '1448/6/26', '2026-12-06'], ['الاثنين', '1448/6/27', '2026-12-07'], ['الثلاثاء', '1448/6/28', '2026-12-08'], ['الأربعاء', '1448/6/29', '2026-12-09'], ['الخميس', '1448/7/1', '2026-12-10'], ['الأحد', '1448/7/4', '2026-12-13'], ['الاثنين', '1448/7/5', '2026-12-14'], ['الثلاثاء', '1448/7/6', '2026-12-15'], ['الأربعاء', '1448/7/7', '2026-12-16']];
  const ENG = (a, b, c, d) => [['كتاب الطالب', pg(a, b)], ['كتاب النشاط', pg(c, d)]];
  const ISL = (t, h, f, x) => [['التوحيد', pg(...t)], ['الحديث', pg(...h)], ['الفقه', pg(...f)]].concat(x ? [['التفسير', pg(...x)]] : []);
  const QD = 'القدرات العامة (كمي – لفظي)';
  // [اليوم(0-8), المادة, [[عنوان, نص]…]]  — «ab» للقدرات العامة بلا مقرر
  const P = (d, s, p) => ({ d, s, p: Array.isArray(p) ? p : [['', p]] });
  const GR = [
    { gw: 'الأول', st: 'ابتدائ', g: 'الأول الابتدائي', r: [] },
    { gw: 'الثاني', st: 'ابتدائ', g: 'الثاني الابتدائي', r: [] },
    { gw: 'الثالث', st: 'ابتدائ', g: 'الثالث الابتدائي', r: [] },
    { gw: 'الرابع', st: 'ابتدائ', g: 'الرابع الابتدائي', r: [P(0, 'الرياضيات', pg(65, 157)), P(1, 'لغتي', pg(41, 98)), P(2, 'العلوم', pg(35, 135)), P(3, 'اللغة الإنجليزية', ENG(22, 33, 136, 147)), P(4, 'الدراسات الاجتماعية', pg(40, 53)), P(5, 'الدراسات الإسلامية', ISL([32, 36], [65, 74], [107, 115])), P(6, 'المهارات الرقمية', pg(50, 117)), P(7, 'المهارات الحياتية', pg(43, 73))] },
    { gw: 'الخامس', st: 'ابتدائ', g: 'الخامس الابتدائي', r: [P(0, 'الرياضيات', pg(68, 165)), P(1, 'لغتي', pg(51, 99)), P(2, 'العلوم', pg(35, 140)), P(3, 'اللغة الإنجليزية', ENG(22, 45, 136, 147)), P(4, 'الدراسات الاجتماعية', pg(34, 49)), P(5, 'الدراسات الإسلامية', ISL([40, 52], [83, 97], [38, 158])), P(6, 'المهارات الرقمية', pg(50, 165)), P(7, 'المهارات الحياتية', pg(15, 69))] },
    { gw: 'السادس', st: 'ابتدائ', g: 'السادس الابتدائي', r: [P(0, 'الرياضيات', pg(62, 162)), P(1, 'لغتي', pg(47, 98)), P(2, 'العلوم', pg(29, 132)), P(3, 'اللغة الإنجليزية', ENG(22, 45, 136, 147)), P(4, 'الدراسات الاجتماعية', pg(24, 69)), P(5, 'الدراسات الإسلامية', ISL([34, 40], [63, 76], [120, 134])), P(6, 'المهارات الرقمية', pg(50, 150)), P(7, 'المهارات الحياتية', pg(37, 55))] },
    { gw: 'الأول', st: 'متوسط', g: 'الأول المتوسط', r: [P(0, 'الرياضيات', pg(75, 133)), P(1, 'لغتي', pg(51, 120)), P(2, 'العلوم', pg(27, 129)), P(3, 'اللغة الإنجليزية', ENG(18, 33, 179, 200)), P(4, 'الدراسات الاجتماعية', pg(46, 72)), P(5, 'الدراسات الإسلامية', ISL([36, 46], [133, 145], [193, 216])), P(6, 'المهارات الرقمية', pg(50, 144)), P(7, 'المهارات الحياتية', pg(55, 73)), { d: 8, s: QD, p: [], ab: 1 }] },
    { gw: 'الثاني', st: 'متوسط', g: 'الثاني المتوسط', r: [P(0, 'الرياضيات', pg(65, 171)), P(1, 'لغتي', pg(14, 226)), P(2, 'العلوم', pg(85, 142)), P(3, 'اللغة الإنجليزية', ENG(18, 33, 179, 200)), P(4, 'الدراسات الاجتماعية', pg(42, 77)), P(5, 'الدراسات الإسلامية', ISL([25, 33], [120, 128], [171, 180], [72, 78])), P(6, 'المهارات الرقمية', pg(50, 150)), P(7, 'المهارات الحياتية', pg(42, 55)), { d: 8, s: QD, p: [], ab: 1 }] },
    { gw: 'الثالث', st: 'متوسط', g: 'الثالث المتوسط', r: [P(0, 'الرياضيات', pg(93, 154)), P(1, 'لغتي', pg(14, 199)), P(2, 'العلوم', pg(88, 173)), P(3, 'اللغة الإنجليزية', ENG(22, 57, 179, 200)), P(4, 'الدراسات الاجتماعية', pg(60, 100)), P(5, 'الدراسات الإسلامية', ISL([28, 38], [131, 140], [179, 194], [76, 86])), P(6, 'المهارات الرقمية', pg(50, 144)), P(7, 'المهارات الحياتية', pg(43, 82)), { d: 8, s: QD, p: [], ab: 1 }] },
    { gw: 'الأول', st: 'ثانو', g: 'الأول الثانوي', r: [P(0, 'الرياضيات', pg(85, 210)), P(1, 'الكفايات اللغوية', pg(14, 137)), P(2, 'الأحياء', pg(90, 153)), P(3, 'اللغة الإنجليزية', ENG(34, 67, 239, 264)), P(4, 'الكيمياء', pg(76, 125)), P(5, 'الدراسات الإسلامية', [['التفسير', pg(76, 132)]]), P(6, 'التقنية الرقمية', pg(50, 150)), P(7, 'التفكير الناقد', pg(98, 209)), { d: 8, s: QD, p: [], ab: 1 }] },
    { gw: 'الثاني', st: 'ثانو', g: 'الثاني الثانوي', r: [P(0, 'الرياضيات', pg(61, 174)), P(1, 'الكفايات اللغوية', pg(14, 150)), P(2, 'الأحياء', pg(96, 171)), P(3, 'اللغة الإنجليزية', ENG(34, 81, 237, 268)), P(4, 'الكيمياء', pg(84, 166)), P(5, 'الفيزياء', pg(67, 136)), P(6, 'التاريخ', pg(72, 118)), { d: 7, s: QD, p: [], ab: 1 }] },
    { gw: 'الثالث', st: 'ثانو', g: 'الثالث الثانوي', r: [P(0, 'الرياضيات', pg(81, 169)), P(1, 'البحث ومصادر المعلومات', pg(95, 133)), P(2, 'علم الأرض والفضاء', pg(102, 177)), P(3, 'اللغة الإنجليزية', ENG(43, 81, 239, 274)), P(4, 'الكيمياء', pg(56, 108)), P(5, 'الفيزياء', pg(85, 200)), P(6, 'التقنية الرقمية', pg(50, 160)), P(7, 'المهارات الإدارية', pg(113, 162)), { d: 8, s: QD, p: [], ab: 1 }] },
  ];
  // ===== المهارة العامة: مصادر جداول قابلة للإضافة (بلا بيانات مدرسة داخل الكود) =====
  // A.xsAddSet({id,label,grades:{'الأول الابتدائي': {rows:[{d,h,g,s,p,ab}], n?:[ملاحظات], t?:عنوان فرعي, pr?:تصميم الطباعة, v?:[{l:'بنات',rows,n?,pr?}]}}})
  A.xsSets = A.xsSets || []; A.xsAddSet = A.xsAddSet || (st => { A.xsSets = A.xsSets.filter(x => x.id !== st.id).concat([st]); });
  const mk = g => ({ t: SEM, rows: g.r.map(r => ({ d: DAYS[r.d][0], h: DAYS[r.d][1], g: DAYS[r.d][2], s: r.s, p: r.p, ab: r.ab ? 1 : 0 })), n: NOTES.slice() });
  const titleOf = g => 'جدول اختبارات الفترة الثانية — ' + (typeof g === 'string' ? g : g.g);
  const gradeOf = c => GR.find(g => NK(g.gw) === NK(c.grade_word || '') && NK(c.stage || '').includes(NK(g.st)));
  const classesOf = g => (S.classes || []).filter(c => c.active !== false && gradeOf(c) === g).map(c => c.id);
  const gradeFromItem = it => GR.find(g => ((it.opts || {}).xk || '') === g.g);

  A.xsData = () => GR.map(g => ({ g: g.g, title: titleOf(g), X: mk(g) }));
  A.I.xsch = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/><path d="M8 14h3M8 17.5h6"/></svg>';
  if (A.NAV && !A.NAV.some(n => n[0] === 'xsch')) { const i = A.NAV.findIndex(n => n[0] === 'enc'); A.NAV.splice(i < 0 ? A.NAV.length : i + 1, 0, ['xsch', 'جداول الاختبارات', () => can()]); }
  if (!document.getElementById('xsch-css')) { const s = document.createElement('style'); s.id = 'xsch-css'; s.textContent = `
    .xs-g{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}.xs-g button{border:2px solid #DCE7F3;background:#fff;border-radius:999px;padding:7px 14px;min-height:42px;font:inherit;font-weight:800;cursor:pointer;color:#4D6A8F}
    .xs-g button[aria-pressed="true"]{background:#082B5A;border-color:#082B5A;color:#fff}.xs-g button:focus-visible,.xs-bar button:focus-visible{outline:3px solid #3AB1DB;outline-offset:2px}
    .xs-bar{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0 14px}.xs-bar button{min-height:42px;border:0;border-radius:10px;padding:0 16px;font:inherit;font-weight:800;cursor:pointer;background:#EAF2FB;color:#082B5A}
    .xs-bar button.dg{background:#FDECEA;color:#B3261E}.xs-row{display:grid;grid-template-columns:130px 1fr 1fr 1.6fr 36px;gap:6px;align-items:start;margin-bottom:8px;padding:8px;border:1px solid #DCE7F3;border-radius:12px;background:#F7FAFD}
    .xd{display:grid;grid-template-columns:1fr 1fr;gap:14px;align-items:start}.xd-f{max-height:68vh;overflow:auto;padding:2px 4px}.xd-r{display:grid;grid-template-columns:1fr 1fr;gap:8px}.xd-c{display:grid;gap:6px;margin:8px 0}.xd-w{position:relative;overflow:hidden;border:1px solid #CFE0F2;border-radius:10px;background:#EEF3F9}@media (max-width:860px){.xd{grid-template-columns:1fr}}.xs-row .in{min-width:0}.xs-row textarea.in{min-height:64px}@media (max-width:760px){.xs-row{grid-template-columns:1fr 1fr}.xs-row textarea.in{grid-column:1/-1}}`; document.head.appendChild(s); }

  // ===== قراءة ملف الجدول آلياً (A.ingest) — مهارة مدمجة بمراجعة قبل الاعتماد =====
  const HEADS = ['التوحيد', 'الحديث', 'الفقه', 'التفسير', 'كتاب الطالب', 'كتاب النشاط'];
  const SUBJ = () => { const set = new Set(); GR.forEach(g => g.r.forEach(r => set.add(r.s))); (S.subjects || []).forEach(x => x.name && set.add(x.name)); return [...set]; };
  const ORD = [['اول', 'الأول'], ['ثاني', 'الثاني'], ['ثالث', 'الثالث'], ['رابع', 'الرابع'], ['خامس', 'الخامس'], ['سادس', 'السادس']];
  const gradeFromText = t => { const n = A.ingest.norm(t), i = n.indexOf('الصف'); const q = i >= 0 ? n.slice(i + 4) : n; const o = ORD.find(([k]) => q.includes(k)); const st = q.includes('متوسط') ? 'متوسط' : q.includes('ثانوي') ? 'ثانو' : q.includes('ابتدا') ? 'ابتدائ' : ''; let g0 = o && st ? GR.find(g => g.gw === o[1] && g.st === st) : null;
    if (!g0) { const w = String(t).replace(/ى/g, 'ي').replace(/^[\s\S]*الصف/, '').replace(/[^\u0621-\u064A\s]/g, ' ').split(/\s+/).filter(x => x.length > 2); if (w.length >= 2) { const a1 = A.ingest.nearest(w[0], ORD.map(x => x[0])), a2 = A.ingest.nearest(w[1], ['ابتدائي', 'متوسط', 'ثانوي']); if (a1.s >= .3 && a2.s >= .5) { const ord2 = ORD.find(x => x[0] === a1.v), st2 = a2.v === 'ثانوي' ? 'ثانو' : a2.v === 'ابتدائي' ? 'ابتدائ' : 'متوسط'; g0 = GR.find(g => g.gw === ord2[1] && g.st === st2) || null; } } }
    return g0; };
  const wd = iso => ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'][new Date(iso + 'T12:00:00').getDay()];
  const crop = (cv, x0, y0, x1, y1, maxW) => { const w = Math.max(4, Math.round(x1 - x0)), h = Math.max(4, Math.round(y1 - y0)), k = Math.min(1, (maxW || 420) / w), c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); c.getContext('2d').drawImage(cv, x0, y0, w, h, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .72); };
  async function parseExam(doc, prog) {
    const I = A.ingest, drafts = []; await I.digits.load(); const dict = SUBJ();
    if (doc.kind === 'sheet') { for (const sh of doc.sheets) { const rows = sh.rows.filter(r => r.some(x => String(x).trim())); const hi = rows.findIndex(r => r.some(x => /المادة/.test(x))); if (hi < 0) continue; const h = rows[hi].map(x => I.norm(x)), ci = k => h.findIndex(x => x.includes(k)); const iD = ci('تاريخ'), iS = ci('ماده'), iC = ci('مقرر');
        const g = gradeFromText('الصف ' + sh.name) || gradeFromText(String(rows[0].join(' ')));
        const out = []; rows.slice(hi + 1).forEach(r => { const s = String(r[iS] || '').trim(); if (!s) return; const m = String(r[iD] || '').match(/(20\d\d)[-/](\d{1,2})[-/](\d{1,2})/), hm = String(r[iD] || '').match(/(14\d\d)\/(\d{1,2})\/(\d{1,2})/); const iso = m ? `${m[1]}-${String(m[2]).padStart(2, '0')}-${String(m[3]).padStart(2, '0')}` : '';
          const ab = /قدرات/.test(s); out.push({ s, g: iso, d: iso ? wd(iso) : '', h: hm ? `${hm[1]}/${+hm[2]}/${+hm[3]}` : '', ab: ab ? 1 : 0, p: ab ? [] : String(r[iC] || '').split('\n').map(x => x.trim()).filter(Boolean).map(x => { const j = x.indexOf('|'); return j < 0 ? ['', x] : [x.slice(0, j).trim(), x.slice(j + 1).trim()]; }), flags: iso ? [] : ['date'] }); });
        if (out.length) drafts.push({ file: doc.name, page: sh.name, grade: g ? g.g : '', rows: out, auto: false }); } return drafts; }
    for (const pg of doc.pages) { prog(`الصفحة ${AR(pg.n)} من ${AR(doc.pages.length)}: تحليل الجدول`); const cv = pg.canvas, g = I.geom(cv); if (!g) { drafts.push({ file: doc.name, page: pg.n, grade: '', rows: [], err: 'لم أجد جدولاً بهذا الشكل في الصفحة' }); continue; }
      let gtxt = ''; try { const hc = crop(cv, 0, cv.height * .08, cv.width, g.hy[0] - 6, 1800); const im = new Image(); await new Promise(r => { im.onload = r; im.src = hc; }); const c2 = document.createElement('canvas'); c2.width = im.width; c2.height = im.height; c2.getContext('2d').drawImage(im, 0, 0); gtxt = (await I.read(c2, 'ara', 6)).text; } catch (_) { }
      const gr = gradeFromText(gtxt), rows = [], X = g.cols; let started = false;
      for (let ri = 0; ri < g.rows.length; ri++) { const bd = g.rows[ri]; const inB = pg.items.filter(it => it.y >= bd[0] - 4 && it.y <= bd[1] + 4 && it.x >= X[2] && it.x <= X[3]).sort((a, b) => a.y - b.y || a.x - b.x); let dtxt = inB.map(i => i.str).join('');
        if (!/20\d\d\/\d+\/\d+/.test(dtxt) && !pg.items.length) { try { const dc = I.cell(cv, X[2] + 4, bd[0] + 3, X[3] - 4, bd[1] - 3, 120); if (dc.w) { const lc = document.createElement('canvas'); lc.width = dc.w; lc.height = dc.h; lc.getContext('2d').drawImage(cv, dc.x0, dc.y0, dc.w, dc.h, 0, 0, dc.w, dc.h); dtxt = (await I.read(lc, 'eng', 6)).text; } } catch (_) { } }
        const gm = dtxt.match(/(20\d\d)\/(\d{1,2})\/(\d{1,2})/), hm = dtxt.match(/(14\d\d)\/(\d{1,2})\/(\d{1,2})(?=20\d\d\/|\D|$)/); if (!gm) { if (started) break; continue; } started = true; prog(`الصفحة ${AR(pg.n)}: قراءة صف ${AR(rows.length + 1)}`);
        const iso = `${gm[1]}-${String(gm[2]).padStart(2, '0')}-${String(gm[3]).padStart(2, '0')}`, row = { g: iso, d: wd(iso), h: hm ? `${hm[1]}/${+hm[2]}/${+hm[3]}` : '', s: '', p: [], ab: 0, flags: [], crop: crop(cv, X[0], bd[0], X[2], bd[1], 520) }; if (!hm) row.flags.push('hijri');
        const merged = I.mergedAt(cv, X[1], bd[0], bd[1]);
        if (merged) { const sc = I.cell(cv, X[0] + 6, bd[0] + 3, X[2] - 6, bd[1] - 3); let t = ''; if (sc.lines.length) { const l0 = [Math.min(...sc.lines.map(l => l[0])), Math.max(...sc.lines.map(l => l[1]))]; t = (await I.read(I.lineCanvas(sc, l0, 8), 'ara', 6)).text; } const nr = I.nearest(t, ['القدرات العامة (كمي – لفظي)']); row.ab = 1; row.s = 'القدرات العامة (كمي – لفظي)'; if (!/قدرات/.test(t) && nr.s < .45) row.flags.push('subj'); rows.push(row); continue; }
        const sc = I.cell(cv, X[1] + 5, bd[0] + 3, X[2] - 5, bd[1] - 3); if (sc.lines.length) { const l0 = [Math.min(...sc.lines.map(l => l[0])), Math.max(...sc.lines.map(l => l[1]))], rd = await I.read(I.lineCanvas(sc, l0, 8), 'ara', 6), nr = I.nearest(rd.text, dict); row.s = nr.s >= .6 ? nr.v : rd.text; if (nr.s < .6) row.flags.push('subj'); } else row.flags.push('subj');
        const cc = I.cell(cv, X[0] + 6, bd[0] + 3, X[1] - 6, bd[1] - 3), W = cc.w; let pend = '';
        for (const l of cc.lines) { const lh = l[1] - l[0] + 1, cs = cc.comps.filter(c => (c.y0 + c.y1) / 2 >= l[0] - 2 && (c.y0 + c.y1) / 2 <= l[1] + 2), ext = cs.length ? Math.max(...cs.map(c => c.x1)) - Math.min(...cs.map(c => c.x0)) : 0;
          if (ext / W > .5) { const gp = I.groups(cc, l, 6); let a = '', b = '', lf = false; if (gp.length === 6) { const ra = I.digits.readNumber(cc, gp[2].cs, lh), rb = I.digits.readNumber(cc, gp[5].cs, lh); a = ra.text; b = rb.text; if (ra.conf < .12 || rb.conf < .12 || a.includes('?') || b.includes('?')) lf = true; } else { lf = true; }
            row.p.push([pend, `من صفحة ${a || '؟'} الى صفحة ${b || '؟'}`]); if (lf || (a && b && +a > +b)) row.flags.push('line' + (row.p.length - 1)); pend = ''; }
          else { const rd = await I.read(I.lineCanvas(cc, l, 8), 'ara', 7), nr = I.nearest(rd.text, HEADS); pend = nr.s >= .6 ? nr.v : rd.text; if (nr.s < .6) row.flags.push('head'); } }
        if (pend) row.p.push([pend, '']); rows.push(row); }
      drafts.push({ file: doc.name, page: pg.n, grade: gr ? gr.g : '', gtxt, rows, auto: true }); }
    return drafts; }
  A.ingest && A.ingest.register('exam-tables', { label: 'جداول اختبارات الفترة', accept: '.pdf,image/*,.xlsx,.xls,.csv', parse: parseExam });

  V.xsch = async function (root) {
    if (!can()) { root.innerHTML = ''; location.hash = '#/home'; return; }
    let items = []; try { items = (await api.list('parent_items', { school_id: S.school.id, cat: 'xs' }, { order: 'sort' })).filter(x => !x.section_id || x.section_id === S.sectionId); } catch (e) { items = []; }
    const have = GR.filter(g => classesOf(g).length); let sel = A.LS.get('xs_g') || ''; if (!GR.some(g => g.g === sel)) sel = (have[0] || GR[0]).g;
    const G = GR.find(g => g.g === sel), its = items.filter(x => gradeFromItem(x) === G), vs0 = [...new Set(its.map(x => (x.opts || {}).xv || ''))].filter(Boolean); let curV = A.LS.get('xs_v') || ''; if (!vs0.includes(curV)) curV = vs0[0] || '';
    const it = its.find(x => ((x.opts || {}).xv || '') === curV) || its[0];
    const DI = window.DinaItems;
    root.innerHTML = `<div class="head"><div class="grow"><h2 style="margin:0">جداول اختبارات الفترة الثانية</h2><p class="sub" style="margin:2px 0 0">جدول مميّز لكل صف يظهر لأولياء الأمور في «خطط أبنائي» — بلا رفع ملفات ولا استهلاك إضافي.</p></div>
      <div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn" id="xAuto">📤 رفع ملف الجدول (قراءة تلقائية)</button><button class="btn ghost" id="xImp">📥 استيراد الجداول من النموذج</button></div></div>
      <div class="xs-g" role="group" aria-label="الصف">${GR.map(g => `<button data-g="${esc(g.g)}" aria-pressed="${g.g === sel}">${esc(g.g)}${classesOf(g).length ? '' : ' •'}</button>`).join('')}</div>
      ${vs0.length > 1 ? `<div class="xs-g" role="group" aria-label="النسخة">${vs0.map(v => `<button data-v="${esc(v)}" aria-pressed="${v === curV}">نسخة ${esc(v)}</button>`).join('')}</div>` : ''}
      ${classesOf(G).length ? '' : `<div class="lj-left n" style="margin-bottom:8px">لا توجد فصول لهذا الصف في القسم الحالي — يُحفظ الجدول لكنه لن يظهر لأحد حتى تُضاف الفصول.</div>`}
      ${it ? `<div class="xs-bar"><button id="xEd">✎ تعديل الجدول</button><button id="xVi">${it.status === 'published' ? '🙈 إخفاء عن أولياء الأمور' : '👁 إظهار لأولياء الأمور'}</button><button id="xDs">🎨 تصميم الطباعة</button><button id="xPr">🖨 معاينة الطباعة</button><button class="dg" id="xDl" aria-label="حذف جدول ${esc(G.g)}">🗑 حذف</button></div>
        ${it.status === 'published' ? '' : '<div class="lj-left n" style="margin-bottom:8px">هذا الجدول مخفي حالياً عن أولياء الأمور.</div>'}${DI.xsCard(it, { preview: true })}`
        : `<div class="lj-left" style="margin:10px 0">لا يوجد جدول لهذا الصف بعد.</div><div class="xs-bar"><button id="xNew">+ إنشاء جدول لهذا الصف من النموذج</button></div>`}`;
    const re = () => V.xsch(root);
    $$('[data-g]', root).forEach(b => b.onclick = () => { A.LS.set('xs_g', b.dataset.g); re(); });
    $$('[data-v]', root).forEach(b => b.onclick = () => { A.LS.set('xs_v', b.dataset.v); re(); });
    const clsV = (g, xv) => { const all = (S.classes || []).filter(c => c.active !== false && gradeOf(c) === g), m = xv ? all.filter(c => String(c.name || '').includes(xv.replace(/^ال/, ''))) : all; return (m.length ? m : all).map(c => c.id); };
    const row = (g, k, xv) => ({ school_id: S.school.id, section_id: S.sectionId, class_ids: xv ? clsV(g, xv) : classesOf(g), cat: 'xs', title: titleOf(g) + (xv ? ' - ' + xv : ''), body: '', sort: k, status: 'published', att: [], opts: Object.assign({ xk: g.g, ic: '🗓️', xs: mk(g) }, xv ? { xv } : {}) });
    const fromEntry = (g, e, vi) => { const v = e.v && e.v[vi] ? { ...e, ...e.v[vi] } : e; const X = { t: v.t || SEM, rows: (v.rows || []).map(r => ({ d: r.d || wd(r.g), h: r.h || '', g: r.g, s: r.s, p: r.ab ? [] : (r.p || []), ab: r.ab ? 1 : 0 })), n: (v.n || NOTES).slice() }; if (v.pr) X.pr = JSON.parse(JSON.stringify(v.pr)); return X; };
    const baseSet = () => ({ id: 'base', label: 'النموذج الافتراضي', grades: Object.fromEntries(GR.filter(g => g.r.length).map(g => [g.g, { rows: mk(g).rows }])) });
    $('#xImp', root).onclick = () => A.run($('#xImp', root), async () => {
      await A.dinaData(); if (!A.xsSets.length) return legacyImp(); const its0 = () => items;
      const sets = [baseSet()].concat(A.xsSets), have = new Set(items.map(i => (i.opts || {}).xk).filter(Boolean));
      A.importSetModal({ title: 'استيراد جداول الاختبارات', sets, order: GR.map(g => g.g), has: n => !!classesOf(GR.find(g => g.g === n)).length, exists: n => have.has(n), variants: (set, n) => (set.grades[n].v || []).map(x => x.l.replace(/^نسخة\s*/, '')),
        run: async (set, picks, replace) => { let add = 0, upd = 0;
          for (const { n, vs } of picks) { const g = GR.find(x => x.g === n), e = set.grades[n];
            for (const vi of (e.v && e.v.length ? (vs && vs.length ? vs : [0]) : [-1])) { const xv = vi >= 0 ? e.v[vi].l.replace(/^نسخة\s*/, '') : '', X = fromEntry(g, e, vi), old = its0().find(i => gradeFromItem(i) === g && ((i.opts || {}).xv || '') === xv);
              if (old) { if (!replace) continue; const X0 = (old.opts || {}).xs || {}; await api.upd('parent_items', old.id, { opts: { ...(old.opts || {}), xs: { ...X0, rows: X.rows, n: X.n, t: X.t, pr: X0.pr || X.pr } } }); upd++; }
              else { const r0 = row(g, GR.indexOf(g), xv); r0.opts.xs = X; await api.ins('parent_items', [r0]); add++; } } }
          if (!add && !upd) return A.toast('كل الجداول المحددة موجودة مسبقاً', 'ok'); A.toast(`أُضيف ${AR(add)} جدولاً` + (upd ? ` وتحدّث ${AR(upd)}` : ''), 'ok'); re(); } });
    });
    const legacyImp = () => A.run($('#xImp', root), async () => {
      const exist = new Set(items.map(i => (i.opts || {}).xk).filter(Boolean)); const rows = []; let skipped = 0;
      GR.forEach((g, k) => { if (!classesOf(g).length) { skipped++; return; } if (exist.has(g.g)) return; rows.push(row(g, k)); });
      if (!rows.length) return A.toast('كل الجداول موجودة مسبقاً' + (skipped ? ' (تُخطّي ' + AR(skipped) + ' صفوف لعدم وجود فصولها)' : ''), 'ok');
      if (!(await A.confirmBox(`سيُضاف ${AR(rows.length)} جدولاً (جدول لكل صف) لأولياء الأمور في الصفوف الموجودة في هذا القسم، ولا يُحذف أو يُعدَّل أي شيء موجود. تأكد من مطابقة الجداول لقسمك قبل المتابعة.`, 'استيراد'))) return;
      await api.ins('parent_items', rows); A.toast(`أُضيف ${AR(rows.length)} جدولاً`, 'ok'); re();
    });
    $('#xAuto', root).onclick = () => A.run($('#xAuto', root), async () => {
      const files = await A.ingest.pick('.pdf,image/*,.xlsx,.xls,.csv', true); if (!files || !files.length) return;
      const pm = A.modal(`<h3>قراءة الملف تلقائياً</h3><p class="small muted" id="xaP" role="status" aria-live="polite">جارٍ التحضير…</p><p class="small muted">تتم القراءة داخل متصفحك فقط ولا يُرفع الملف لأي مكان. قد تستغرق دقيقة لكل ملف.</p>`, { sticky: true, noFocus: true });
      let drafts = []; try { drafts = await A.ingest.run('exam-tables', files, { prog: t => { const e = document.getElementById('xaP'); if (e) e.textContent = t; } }); } finally { pm.close(); }
      if (!drafts.length) return A.toast('لم يُعثر على جدول اختبارات في الملف', 'err');
      reviewDrafts(drafts);
    });
    const reviewDrafts = drafts => {
      const D = drafts.map((d, i) => ({ ...d, inc: !!d.grade && !d.err && d.rows.length > 0, i }));
      let cur = 0;
      const gOpts = v => `<option value="">— اختر الصف —</option>` + GR.map(g => `<option ${g.g === v ? 'selected' : ''}>${esc(g.g)}</option>`).join('');
      const m = A.modal(`<h3>مراجعة الجداول المقروءة</h3><p class="small muted" style="margin:0 0 6px">راجع كل صف بجانب صورته الأصلية؛ الحقول الملوّنة بالأحمر لم تتأكد القراءة منها. لا يُنشر شيء قبل ضغط «اعتماد».</p><div class="xs-g" id="xrT" role="tablist"></div><div id="xrB"></div><div class="row" style="margin-top:10px;gap:8px"><button class="btn" id="xrOk">اعتماد المحدد</button><button class="btn ghost" id="xrX">إلغاء</button></div>`, { cls: 'wide', sticky: true });
      const $m = (q) => m.el ? m.el.querySelector(q) : document.querySelector(q);
      const draw = () => {
        $m('#xrT').innerHTML = D.map((d, k) => `<button data-k="${k}" role="tab" aria-pressed="${k === cur}">${d.inc ? '☑' : '☐'} ${esc(d.grade || 'غير معروف')}</button>`).join('');
        const d = D[cur], bad = f => (f ? ' style="border-color:#C0392B;background:#FDECEA"' : '');
        $m('#xrB').innerHTML = `<div class="xd-r" style="margin:6px 0"><label>الصف <select class="in" id="xrG">${gOpts(d.grade || '')}</select></label><label style="align-self:end"><input type="checkbox" id="xrI" ${d.inc ? 'checked' : ''}> اعتماد هذا الجدول</label></div>
          ${d.err ? `<div class="lj-left n">تعذرت قراءة هذه الصفحة: ${esc(d.err)}</div>` : ''}
          <div style="max-height:52vh;overflow:auto">${d.rows.map((r, j) => `<div class="xr-row" style="border:1px solid #CFE0F2;border-radius:10px;padding:8px;margin:6px 0;display:grid;gap:6px">
            ${r.crop ? `<img src="${r.crop}" alt="صورة الصف ${AR(j + 1)} من الملف" style="max-width:100%;border-radius:6px;background:#fff">` : ''}
            <div class="xd-r" style="grid-template-columns:repeat(auto-fit,minmax(135px,1fr))"><label>المادة<input class="in" data-f="s" data-j="${j}" value="${esc(r.s)}"${bad(r.flags.includes('subj'))}></label><label>الميلادي<input class="in" dir="ltr" data-f="g" data-j="${j}" value="${esc(r.g)}" placeholder="YYYY-MM-DD"${bad(r.flags.includes('date'))}></label>
            <label>الهجري<input class="in" dir="ltr" data-f="h" data-j="${j}" value="${esc(r.h)}"${bad(r.flags.includes('hijri'))}></label><label>اليوم<input class="in" data-f="d" data-j="${j}" value="${esc(r.d)}"></label></div>
            ${r.ab ? '<div class="small muted">اختبار القدرات العامة — لا مقررات</div>' : `<label>المقررات (سطر لكل مقرر: عنوان | نص)<textarea class="in" data-f="p" data-j="${j}" rows="${Math.max(2, r.p.length + 1)}"${bad((r.flags || []).some(x => /^line/.test(x)))}>${esc(r.p.map(x => (x[0] ? x[0] + ' | ' : '') + x[1]).join('\n'))}</textarea></label>`}
          </div>`).join('')}</div>`;
        $$('[data-k]', m.el || document).forEach(b => b.onclick = () => { cur = +b.dataset.k; draw(); });
        $m('#xrG').onchange = e => { d.grade = e.target.value || null; draw(); };
        $m('#xrI').onchange = e => { d.inc = e.target.checked; draw(); };
        $$('[data-f]', $m('#xrB')).forEach(el => el.onchange = () => { const r = d.rows[+el.dataset.j], f = el.dataset.f; if (f === 'p') r.p = el.value.split('\n').map(x => x.trim()).filter(Boolean).map(x => { const q = x.indexOf('|'); return q < 0 ? ['', x] : [x.slice(0, q).trim(), x.slice(q + 1).trim()]; }); else { r[f] = el.value.trim(); if (f === 'g') r.d = (/^\d{4}-\d{2}-\d{2}$/.test(r.g) ? wd(r.g) : '') || r.d; } el.style.background = ''; el.style.borderColor = ''; });
      };
      draw(); $m('#xrX').onclick = () => m.close();
      $m('#xrOk').onclick = ev => A.run(ev.currentTarget, async () => {
        const pick = D.filter(d => d.inc); if (!pick.length) throw new Error('حدّد جدولاً واحداً على الأقل');
        const seen = new Set(); for (const d of pick) { if (!d.grade) throw new Error('اختر الصف لكل جدول محدد'); if (seen.has(d.grade)) throw new Error('الصف مكرر: ' + d.grade); seen.add(d.grade);
          d.rows.forEach(r => { if (!/^\d{4}-\d{2}-\d{2}$/.test(r.g || '')) throw new Error(`تاريخ غير صحيح في ${d.grade}: ${r.s || ''}`); if (!r.s) throw new Error(`مادة فارغة في ${d.grade}`); }); }
        const noCls = pick.filter(d => !classesOf(GR.find(g => g.g === d.grade)).length).map(d => d.grade);
        const ok = pick.filter(d => !noCls.includes(d.grade)), ow = ok.filter(d => items.some(x => gradeFromItem(x) === GR.find(g => g.g === d.grade)));
        if (!ok.length) throw new Error('لا توجد فصول للصفوف المحددة في هذا القسم');
        if (!(await A.confirmBox(`سيُعتمد ${AR(ok.length)} جدولاً${ow.length ? ` ويُستبدل جدول ${AR(ow.length)} صف موجود (${ow.map(d => d.grade).join('، ')}) مع بقاء تصميم الطباعة والملاحظات` : ''}.${noCls.length ? ' تُخطّي لعدم وجود فصولها: ' + noCls.join('، ') + '.' : ''}`, 'اعتماد', false))) return;
        for (const d of ok) { const g = GR.find(x => x.g === d.grade), old = items.find(x => gradeFromItem(x) === g);
          const rows = d.rows.map(r => ({ d: r.d || wd(r.g), h: r.h || '', g: r.g, s: r.s, p: r.ab ? [] : r.p, ab: r.ab ? 1 : 0 })).sort((a, b) => a.g.localeCompare(b.g));
          if (old) { const X0 = (old.opts || {}).xs || {}; await api.upd('parent_items', old.id, { opts: { ...(old.opts || {}), xs: { ...X0, rows } } }); }
          else { const r0 = row(g, GR.indexOf(g)); r0.opts.xs = { t: SEM, rows, n: NOTES.slice() }; await api.ins('parent_items', [r0]); } }
        m.close(); A.toast(`اعتُمد ${AR(ok.length)} جدولاً`, 'ok'); re();
      });
    };
    if ($('#xNew', root)) $('#xNew', root).onclick = ev => A.run(ev.currentTarget, async () => { await api.ins('parent_items', [row(G, GR.indexOf(G))]); re(); });
    if (!it) return;
    $('#xPr', root).onclick = () => DI.printItem(it, null, '0');
    $('#xVi', root).onclick = ev => A.run(ev.currentTarget, async () => { await api.upd('parent_items', it.id, { status: it.status === 'published' ? 'hidden' : 'published' }); re(); });
    $('#xDl', root).onclick = async () => { if (!(await A.confirmBox(`حذف جدول «${esc(G.g)}» نهائياً؟ يمكنك إعادة استيراده لاحقاً.`, 'حذف', true))) return; await api.del('parent_items', it.id); re(); };
    $('#xDs', root).onclick = () => {
      const X0 = (it.opts || {}).xs || mk(G), D0 = DI.xsPr({ opts: { xs: X0 } }); const P = JSON.parse(JSON.stringify(D0)); const th = DI.XTH;
      const m = A.modal(`<h3>تصميم طباعة جدول ${esc(G.g)}</h3><p class="small muted" style="margin:0 0 8px">ما تحدده هنا هو ما يطبعه ولي الأمر بالضبط من زر «طباعة الجدول».</p>
        <div class="xd"><div class="xd-f">
          <div class="field"><label for="dH">الترويسة (سطر لكل بند)</label><textarea class="in" id="dH" rows="4">${esc((P.hdr || []).join('\n'))}</textarea></div>
          <div class="field"><label for="dT">العنوان (اتركه فارغاً للعنوان التلقائي)</label><input class="in" id="dT" value="${esc(P.title || '')}" placeholder="جدول اختبارات الفترة الثانية (${esc(G.g)})"></div>
          <div class="field"><label for="dS">سطر فرعي (اختياري)</label><input class="in" id="dS" value="${esc(P.sub || '')}"></div>
          <div class="xd-r"><div class="field"><label for="dTh">نمط الألوان</label><select class="in" id="dTh">${[['dina', 'دينا (كحلي/أزرق)'], ['sky', 'سماوي'], ['green', 'أخضر'], ['gray', 'رمادي (توفير حبر)']].map(([k, n]) => `<option value="${k}" ${P.theme === k ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
            <div class="field"><label for="dC">لون العنوان (اختياري)</label><input class="in" type="color" id="dC" value="${esc(P.col || th[P.theme || 'dina'][0])}"><label class="small"><input type="checkbox" id="dCn" ${P.col ? '' : 'checked'}> حسب النمط</label></div></div>
          <div class="xd-r"><div class="field"><label for="dO">الورقة</label><select class="in" id="dO"><option value="p" ${P.orient !== 'l' ? 'selected' : ''}>طولي</option><option value="l" ${P.orient === 'l' ? 'selected' : ''}>عرضي</option></select></div>
            <div class="field"><label for="dF">حجم الخط</label><select class="in" id="dF">${[[.9, 'صغير'], [1, 'عادي'], [1.15, 'كبير'], [1.3, 'كبير جداً']].map(([v, n]) => `<option value="${v}" ${+P.fs === v ? 'selected' : ''}>${n}</option>`).join('')}</select></div></div>
          <div class="xd-c"><label><input type="checkbox" id="dL" ${P.logo ? 'checked' : ''}> شعار المدرسة</label><label><input type="checkbox" id="dHi" ${P.hij ? 'checked' : ''}> التاريخ الهجري</label><label><input type="checkbox" id="dGr" ${P.greg ? 'checked' : ''}> التاريخ الميلادي</label><label><input type="checkbox" id="dZ" ${P.zebra ? 'checked' : ''}> تلوين الصفوف بالتناوب</label><label><input type="checkbox" id="dDc" ${P.deco ? 'checked' : ''}> الزخارف الجانبية</label></div>
          <div class="field"><label for="dLR">شعار ثانٍ على اليمين (رابط صورة، اختياري)</label><input class="in" id="dLR" dir="ltr" value="${esc(P.logoR || '')}" placeholder="https://…/logo.png"></div>
          <div class="field"><label for="dNt">عنوان الملاحظات</label><input class="in" id="dNt" value="${esc(P.ntitle || '')}"></div>
          <div class="field"><label for="dEx">نص إضافي أسفل الجدول (اختياري)</label><textarea class="in" id="dEx" rows="2">${esc(P.extra || '')}</textarea></div>
          <div class="field"><label for="dSg">التوقيعات (سطر لكل توقيع: المسمى | الاسم)</label><textarea class="in" id="dSg" rows="3">${esc((P.signs || []).map(x => x.join(' | ')).join('\n'))}</textarea></div>
          <div class="field"><label for="dFt">تذييل الصفحة (اختياري)</label><input class="in" id="dFt" value="${esc(P.foot || '')}"></div>
          <label class="small" style="display:block;margin:6px 0"><input type="checkbox" id="dAll"> تطبيق هذا التصميم على جداول كل الصفوف</label>
        </div><div class="xd-p"><div class="small muted" style="margin-bottom:4px">معاينة مباشرة</div><div class="xd-w" id="dW"><iframe id="dI" title="معاينة الطباعة"></iframe></div></div></div>
        <div class="row" style="gap:8px;margin-top:12px;justify-content:flex-end;flex-wrap:wrap"><button class="btn ghost" id="dRs">استعادة الافتراضي</button><button class="btn ghost" id="dX">إلغاء</button><button class="btn ghost" id="dPv">🖨 تجربة الطباعة</button><button class="btn" id="dOk">حفظ التصميم</button></div>`, { cls: 'wide' });
      const lines = id => $(id).value.split('\n').map(x => x.trim()).filter(Boolean);
      const read = () => ({ hdr: lines('#dH'), title: $('#dT').value.trim(), sub: $('#dS').value.trim(), theme: $('#dTh').value, col: $('#dCn').checked ? '' : $('#dC').value, orient: $('#dO').value, fs: +$('#dF').value, logo: $('#dL').checked ? 1 : 0, hij: $('#dHi').checked ? 1 : 0, greg: $('#dGr').checked ? 1 : 0, zebra: $('#dZ').checked ? 1 : 0, deco: $('#dDc').checked ? 1 : 0, logoR: $('#dLR').value.trim(), ntitle: $('#dNt').value.trim(), extra: $('#dEx').value.trim(), foot: $('#dFt').value.trim(), signs: lines('#dSg').map(x => { const j = x.indexOf('|'); return j < 0 ? [x, ''] : [x.slice(0, j).trim(), x.slice(j + 1).trim()]; }) });
      const prev = () => { const d = DI.xsDoc({ ...it, opts: { ...(it.opts || {}), xs: X0 } }, read()), f = $('#dI'), w = d.land ? 1123 : 794, h = d.land ? 794 : 1123, box = $('#dW'), sc = Math.min(1, (box.clientWidth || 360) / w);
        box.style.height = Math.round(h * sc) + 'px'; f.style.cssText = `width:${w}px;height:${h}px;transform:scale(${sc});transform-origin:top right;border:0;background:#fff;position:absolute;right:0;top:0`; f.srcdoc = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><base href="${esc(location.href)}"><style>${d.css}</style></head><body>${d.html}</body></html>`; };
      let tm; const sch = () => { clearTimeout(tm); tm = setTimeout(prev, 250); };
      $$('.xd input,.xd textarea,.xd select').forEach(e => { e.oninput = sch; e.onchange = sch; }); $('#dC').oninput = () => { $('#dCn').checked = false; sch(); }; prev();
      $('#dX').onclick = () => m.close();
      $('#dRs').onclick = async () => { const x = JSON.parse(JSON.stringify(it.opts || {})); (x.xs || (x.xs = mk(G))).pr = {}; try { await api.upd('parent_items', it.id, { opts: x }); m.close(); A.toast('أُعيد التصميم الافتراضي', 'ok'); re(); } catch (e) { A.toast('تعذّر الحفظ', 'err'); } };
      $('#dPv').onclick = () => DI.printItem({ ...it, opts: { ...(it.opts || {}), xs: { ...X0, pr: read() } } }, null, '0');
      $('#dOk').onclick = ev => A.run(ev.currentTarget, async () => { const pr = read(); if (!pr.hdr.length && !pr.logo) throw new Error('أضف ترويسة أو فعّل الشعار');
        const targets = $('#dAll').checked ? items.concat((await api.list('parent_items', { school_id: S.school.id, cat: 'xs' })).filter(x => !items.some(y => y.id === x.id))) : [it];
        for (const t of targets) { const o = { ...(t.opts || {}) }; o.xs = { ...(o.xs || mk(gradeFromItem(t) || G)), pr: t === it ? pr : { ...pr } }; await api.upd('parent_items', t.id, { opts: o }); }
        m.close(); A.toast('حُفظ تصميم الطباعة' + (targets.length > 1 ? ' لكل الصفوف' : ''), 'ok'); re(); }); };
    $('#xEd', root).onclick = () => {
      const X = JSON.parse(JSON.stringify((it.opts || {}).xs || mk(G))); X.rows = X.rows || []; X.n = X.n || [];
      const dayOf = iso => { try { return ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'][new Date(iso + 'T12:00:00').getDay()]; } catch (_) { return ''; } };
      const m = A.modal(`<h3>تعديل جدول ${esc(G.g)}</h3><div class="field"><label for="xT">العنوان الفرعي</label><input class="in" id="xT" value="${esc(X.t || '')}"></div>
        <div class="small muted" style="margin:6px 0">لكل سطر: التاريخ الميلادي، التاريخ الهجري، المادة، والمقرر (كل سطر في المقرر عنصر؛ للعنوان الفرعي اكتب: <b>عنوان | نص</b>). علّم «بلا مقرر» للقدرات العامة.</div>
        <div id="xR"></div><button class="btn ghost sm" id="xA">+ يوم/مادة</button>
        <div class="field" style="margin-top:12px"><label for="xN">ملاحظات هامة (سطر لكل ملاحظة)</label><textarea class="in" id="xN" rows="4">${esc((X.n || []).join('\n'))}</textarea></div>
        <div class="row" style="gap:8px;margin-top:12px;justify-content:flex-end"><button class="btn ghost" id="xX">إلغاء</button><button class="btn" id="xS">حفظ</button></div>`, { cls: 'wide' });
      const lines = p => (p || []).map(([h, t]) => (h ? h + ' | ' : '') + t).join('\n');
      const draw = () => { $('#xR').innerHTML = X.rows.map((r, i) => `<div class="xs-row"><div><input class="in" type="date" data-k="g" data-i="${i}" value="${esc(r.g || '')}" aria-label="التاريخ الميلادي"><div class="small muted" data-dn="${i}">${esc(r.d || '')}</div></div>
          <input class="in" data-k="h" data-i="${i}" value="${esc(r.h || '')}" placeholder="1448/6/26" aria-label="التاريخ الهجري" dir="ltr"><input class="in" data-k="s" data-i="${i}" value="${esc(r.s || '')}" placeholder="المادة" aria-label="المادة">
          <div><textarea class="in" data-k="p" data-i="${i}" aria-label="المقرر" ${r.ab ? 'disabled' : ''}>${esc(lines(r.p))}</textarea><label class="small"><input type="checkbox" data-k="ab" data-i="${i}" ${r.ab ? 'checked' : ''}> بلا مقرر (قدرات عامة)</label></div>
          <button class="btn ghost sm" data-rm="${i}" aria-label="حذف السطر">✕</button></div>`).join('') || '<div class="small muted">لا توجد أسطر.</div>';
        $$('#xR [data-k]').forEach(el => el.onchange = () => { const r = X.rows[+el.dataset.i], k = el.dataset.k;
          if (k === 'ab') { r.ab = el.checked ? 1 : 0; draw(); return; }
          if (k === 'p') r.p = el.value.split('\n').map(x => x.trim()).filter(Boolean).map(x => { const j = x.indexOf('|'); return j < 0 ? ['', x] : [x.slice(0, j).trim(), x.slice(j + 1).trim()]; });
          else { r[k] = el.value.trim(); if (k === 'g') { r.d = dayOf(r.g); const dn = $(`[data-dn="${el.dataset.i}"]`); if (dn) dn.textContent = r.d; } } });
        $$('#xR [data-rm]').forEach(b => b.onclick = () => { X.rows.splice(+b.dataset.rm, 1); draw(); }); };
      draw(); $('#xX').onclick = () => m.close();
      $('#xA').onclick = () => { const last = X.rows[X.rows.length - 1]; X.rows.push({ d: '', h: '', g: '', s: '', p: [], ab: 0 }); draw(); };
      $('#xS').onclick = ev => A.run(ev.currentTarget, async () => { document.activeElement && document.activeElement.blur();
        const rows = X.rows.filter(r => r.s || r.g); if (!rows.length) throw new Error('أضف يوماً واحداً على الأقل');
        rows.forEach(r => { if (!/^\d{4}-\d{2}-\d{2}$/.test(r.g || '')) throw new Error('أدخل التاريخ الميلادي لكل سطر: ' + (r.s || '')); r.d = r.d || dayOf(r.g); });
        rows.sort((a, b) => a.g.localeCompare(b.g));
        X.t = $('#xT').value.trim(); X.rows = rows; X.n = $('#xN').value.split('\n').map(x => x.trim()).filter(Boolean);
        await api.upd('parent_items', it.id, { opts: { ...(it.opts || {}), xs: X } }); m.close(); re(); });
    };
  };
})();
