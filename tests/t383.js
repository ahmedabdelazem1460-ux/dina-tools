// استيراد الطلاب من ملف نور PDF (نصي): مطابقة الأعمدة، الفصل من رأس الصفحة أو اختيار واحد، ثم المعاينة والاعتماد في القسم المختار — node t383.js
// + الرابط المختصر لأولياء الأمور A.parentUrl
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'); let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
const ROOT = path.resolve(__dirname, '..'), BASE = process.env.BASE || 'file://' + ROOT + '/', OUT = path.join(__dirname, 'p383'); fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync('/tmp/t', { recursive: true });
const pdfHtml = (head, rows) => `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><style>@font-face{font-family:G;src:url(file://${ROOT}/fonts/tajawal-arabic-400-normal.woff2)}body{font-family:G;font-size:13px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #333;padding:4px 8px}</style></head><body>
  <p>وزارة التعليم — نظام نور</p><p>${head}</p><table><thead><tr><th>م</th><th>اسم الطالب</th><th>رقم الهوية</th><th>جوال ولي الأمر</th></tr></thead><tbody>
  ${rows.map((r, i) => `<tr><td>${i + 1}</td><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</tbody></table></body></html>`;
(async () => { const b = await chromium.launch(); const errs = [];
  // ملف PDF تجريبي يشبه قائمة نور
  const mk = await (await b.newContext()).newPage();
  for (const [w, h] of [[1440, 900], [768, 900], [375, 800]]) {
    const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(); p.on('pageerror', e => errs.push(w + ':' + e.message));
    await p.goto(BASE + 'index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2200);
    const info = await p.evaluate(async () => { const S = APP.S, api = window.api || APP.api; const cls = (await api.classes(S.sectionId)).map(c => ({ id: c.id, name: c.name })); location.hash = '#/stumgmt'; return { cur: S.sectionId, cls }; });
    await p.waitForTimeout(1800);
    const tag = String(w), rows = [['عبدالرحمن سعيد القحطاني ' + tag, '11' + tag + '00011', '0551112233'], ['يوسف خالد الشهري ' + tag, '11' + tag + '00022', '0554445566'], ['تركي ماجد الدوسري ' + tag, '11' + tag + '00033', '']];
    await mk.setContent(pdfHtml('الصف: الأول المتوسط الفصل: ١', rows)); await mk.waitForTimeout(300);
    const file = `/tmp/t/noor-${w}.pdf`; fs.writeFileSync(file, await mk.pdf({ format: 'A4' }));
    ok(await p.$eval('#stF', e => /\.pdf/.test(e.accept)), w + ': زر الاستيراد يقبل ملفات PDF');
    await p.setInputFiles('#stF', file); await p.waitForSelector('#pdB h3', { timeout: 15000 }).catch(() => {});
    ok(await p.$('#pdB'), w + ': نافذة مطابقة أعمدة ملف نور ظهرت');
    const roles = await p.$$eval('[data-rl]', s => s.map(x => x.value)); ok(roles.includes('name') && roles.includes('nid') && roles.includes('phone'), w + ': تخمين الأعمدة تلقائياً ' + roles.join(','));
    const txt = await p.$eval('#pdB', e => e.innerText); ok(/عبدالرحمن سعيد القحطاني/.test(txt) && /الطلاب المقروءون: ٣/.test(txt), w + ': الأسماء مقروءة بالاتجاه الصحيح والعدد ٣');
    ok(/الأول المتوسط/.test(txt), w + ': الفصل من رأس الصفحة ظاهر');
    await p.screenshot({ path: OUT + `/map-${w}.png` });
    // كل الطلاب إلى فصل واحد من القسم المختار
    await p.selectOption('#pdC', info.cls[0].id); await p.waitForTimeout(200); await p.click('#pdGo'); await p.waitForSelector('#siB h3', { timeout: 8000 }).catch(() => {});
    const k = await p.$$eval('.si-k button', bs => bs.map(x => x.dataset.t + ':' + x.querySelector('b').innerText)).catch(() => []);
    ok(k.includes('new:٣'), w + ': المعاينة: ٣ طلاب جدد ' + k.join(' '));
    ok(/صفحة/.test(await p.$eval('.si-to', e => e.innerText).catch(() => '')), w + ': شريط المعاينة يذكر الصفحات');
    await p.screenshot({ path: OUT + `/preview-${w}.png` });
    await p.click('#siGo'); await p.waitForTimeout(1200);
    const db = await p.evaluate(async t => { const api = window.api || APP.api; const L = await api.list('students', { school_id: APP.S.school.id }); return L.filter(x => x.full_name.endsWith(' ' + t)).map(x => [x.section_id, x.class_id, x.guardian_phone]); }, tag);
    ok(db.length === 3 && db.every(x => x[0] === info.cur && x[1] === info.cls[0].id) && db.some(x => x[2] === '0551112233'), w + ': أُضيفوا للفصل والقسم المختارين مع جوال ولي الأمر');
    await p.click('#siOk').catch(() => {}); await p.waitForTimeout(300);
    // إلغاء النافذة لا يستورد شيئاً
    await mk.setContent(pdfHtml('الصف: الثاني المتوسط', [['نواف عادل المطيري ' + tag + 'x', '1188', '']])); fs.writeFileSync(file, await mk.pdf({ format: 'A4' }));
    await p.setInputFiles('#stF', file); await p.waitForSelector('#pdNo', { timeout: 15000 }).catch(() => {}); await p.click('#pdNo'); await p.waitForTimeout(400);
    ok(!(await p.$('#siB')), w + ': الإلغاء لا يفتح المعاينة');
    // ملف بلا نص (صورة)
    if (w === 1440) {
      const url = await p.evaluate(() => [APP.parentUrl('abc123', null), APP.parentUrl('abc123', 'cid', true)]);
      ok(/parents\.html\?t=abc123/.test(url[0]) && /&c=cid$/.test(url[1]), 'الرابط الطويل في التجربة المحلية (file/localhost) ' + url.join(' '));
      const short = await p.evaluate(() => { const f = APP.parentUrl.toString(); return /\/p\//.test(f); }); ok(short, 'صيغة /p/ موجودة لنطاقات المنصة');
    }
    await p.close();
  }
  const red = fs.readFileSync(path.join(ROOT, '_redirects'), 'utf8'); ok(/^\/p\/:t\/:c \/parents\.html\?t=:t&c=:c 302$/m.test(red) && /^\/p\/:t \/parents\.html\?t=:t 302$/m.test(red), 'ملف _redirects بالقاعدتين');
  ok(!errs.length, 'لا أخطاء صفحة ' + errs.join(' | ')); await b.close(); process.exit(fail ? 1 : 0);
})();
