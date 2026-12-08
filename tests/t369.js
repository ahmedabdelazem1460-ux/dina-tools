// إدارة الطلاب: كل قسم على حدة + قوائم منسدلة + استيراد بمعاينة تفاعلية — node t369.js
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'); let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
const BASE = process.env.BASE || 'file://' + path.resolve(__dirname, '..') + '/', OUT = path.join(__dirname, 'p369'); fs.mkdirSync(OUT, { recursive: true });
(async () => { const b = await chromium.launch(); const errs = [];
  for (const [w, h] of [[1440, 900], [768, 900], [375, 800]]) {
    const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(); p.on('pageerror', e => errs.push(w + ':' + e.message));
    await p.goto(BASE + 'index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2200);
    const info = await p.evaluate(async () => { const S = APP.S; const api = window.api || APP.api; const secs = S.sections; const cls = {}; for (const s of secs) cls[s.id] = (await api.classes(s.id)).map(c => ({ id: c.id, name: c.name }));
      // طلاب تجريبيون في قسمين
      const st = await api.list('students', { school_id: S.school.id }); if (st.length < 4) { const rows = []; secs.forEach(s => cls[s.id].slice(0, 2).forEach((c, i) => rows.push({ school_id: S.school.id, section_id: s.id, class_id: c.id, full_name: 'طالب تجريبي ' + s.name + ' ' + i, national_id: '11' + Math.floor(Math.random() * 1e8), active: true }))); await api.ins('students', rows); }
      APP.LS.set('stbr', JSON.stringify({ sec: '', miss: 'nid' })); location.hash = '#/stumgmt'; return { secs: secs.map(s => s.id), cur: S.sectionId, cls }; });
    await p.waitForTimeout(1800);
    ok(await p.$('#sbF-stage') && await p.$('#sbF-cls') && !(await p.$('.sb-row')), w + ': التصفية قوائم منسدلة بدل الشرائح');
    const sv = await p.$eval('#sbF-sec', e => e.value).catch(() => null); ok(sv === info.cur, w + ': القسم الافتراضي هو المختار أعلى الصفحة (رغم حفظ «الكل» سابقاً)');
    ok(!(await p.$('#sbMx')), w + ': تصفية «بلا رقم هوية» المحفوظة لا تبقى عند فتح الصفحة');
    const rowsSec = await p.$$eval('#sbL tbody tr', r => r.length); ok(rowsSec > 0, w + ': طلاب القسم المختار ظاهرون (' + rowsSec + ')');
    await p.screenshot({ path: OUT + `/list-${w}.png`, fullPage: true });
    const other = info.secs.find(x => x !== info.cur); await p.selectOption('#sbF-sec', other); await p.waitForTimeout(500);
    ok(await p.$('.sb-other'), w + ': عند الاطلاع على قسم آخر يظهر تنبيه أن الإضافة للقسم المختار');
    await p.screenshot({ path: OUT + `/other-${w}.png` });
    await p.click('#sbMine'); await p.waitForTimeout(400); ok(await p.$eval('#sbF-sec', e => e.value) === info.cur, w + ': زر العودة لقسمي');
    // ملف استيراد: فصل القسم الحالي، فصل قسم آخر، مكرر، اسم قصير
    const curC = info.cls[info.cur][0].name, othC = info.cls[other].find(c => !info.cls[info.cur].some(x => x.name === c.name)) || info.cls[other][0];
    const file = path.join('/tmp/t', `imp-${w}.xlsx`);
    const othNid = await p.evaluate(async o => { const api = window.api || APP.api; const L = await api.list('students', { school_id: APP.S.school.id }); const x = L.find(s => s.section_id === o && s.national_id); return x.national_id; }, other);
    await p.evaluate(([curC, othC, othNid]) => { const ws = XLSX.utils.json_to_sheet([{ الاسم: 'سالم أحمد الزهراني', الفصل: curC, 'رقم الهوية': '1199990001' }, { الاسم: 'سالم أحمد الزهراني', الفصل: curC, 'رقم الهوية': '1199990001' }, { الاسم: 'فهد علي العمري', الفصل: othC, 'رقم الهوية': othNid }, { الاسم: 'علي', الفصل: curC }, { الاسم: 'ماجد سعد الحربي', الفصل: 'فصل لا يوجد' }]); const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'ط'); window.__x = XLSX.write(wb, { type: 'base64', bookType: 'xlsx' }); }, [curC, othC.name, othNid]);
    fs.writeFileSync(file, Buffer.from(await p.evaluate(() => window.__x), 'base64'));
    await p.setInputFiles('#stF', file); await p.waitForTimeout(1200);
    const k = await p.$$eval('.si-k button', bs => bs.map(x => x.dataset.t + ':' + x.querySelector('b').innerText));
    ok(k.includes('new:١') && k.includes('skip:٤'), w + ': المعاينة: جديد ١ ومتروك ٤ (مسجّل في قسم آخر + مكرر + اسم قصير + فصل غير موجود) ' + k.join(' '));
    const why = await p.$eval('#siB tbody', e => e.innerText); ok(/مسجّل برقم هويته في/.test(why) && /غير موجود في/.test(why) && /مكرر في الملف/.test(why), w + ': سبب الترك ظاهر لكل صف');
    await p.screenshot({ path: OUT + `/preview-${w}.png` });
    await p.click('.si-k [data-t="new"]'); await p.waitForTimeout(200); ok((await p.$$('#siB tbody tr')).length === 1, w + ': بطاقات المعاينة تفاعلية (تصفية)');
    await p.click('#siGo'); await p.waitForTimeout(1200);
    const db = await p.evaluate(async ([cur]) => { const api = window.api || APP.api; const L = await api.list('students', { school_id: APP.S.school.id }); return { a: L.filter(x => x.full_name === 'سالم أحمد الزهراني').map(x => x.section_id), b: L.filter(x => x.full_name === 'فهد علي العمري').length }; }, [info.cur]);
    ok(db.a.length === 1 && db.a[0] === info.cur && db.b === 0, w + ': أُضيف للقسم المختار فقط ولم يُضف طالب القسم الآخر');
    ok(/نتيجة الاستيراد/.test(await p.$eval('#siB h3', e => e.innerText)), w + ': نتيجة الاستيراد تبقى معروضة تفاعلياً');
    await p.click('#siOk'); await p.waitForTimeout(500);
    // إعادة الاستيراد بتعديل رقم الطالب ← تحديث يُظهر القديم والجديد
    await p.evaluate(([curC]) => { const ws = XLSX.utils.json_to_sheet([{ الاسم: 'سالم أحمد الزهراني', الفصل: curC, 'رقم الهوية': '1199990001', 'رقم الطالب': '7788' }]); const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'ط'); window.__x = XLSX.write(wb, { type: 'base64', bookType: 'xlsx' }); }, [curC]);
    fs.writeFileSync(file, Buffer.from(await p.evaluate(() => window.__x), 'base64')); await p.setInputFiles('#stF', file); await p.waitForTimeout(1000);
    await p.click('.si-k [data-t="upd"]'); await p.waitForTimeout(200); const ch = await p.$eval('#siB tbody', e => e.innerText); ok(/رقم الطالب/.test(ch) && /7788/.test(ch), w + ': التعديلات ظاهرة (القديم ← الجديد) ' + ch.replace(/\s+/g, ' ').slice(0, 80));
    await p.screenshot({ path: OUT + `/update-${w}.png` }); await p.click('#siNo');
    // التعديل: فصول قسم الطالب فقط
    await p.click('#sbL [data-ed]'); await p.waitForTimeout(500); const opts = await p.$$eval('#ec option', o => o.map(x => x.value)); ok(opts.every(v => info.cls[info.cur].some(c => c.id === v)), w + ': نافذة التعديل تعرض فصول قسم الطالب فقط');
    await p.close();
  }
  ok(!errs.length, 'لا أخطاء صفحة ' + errs.join(' | ')); await b.close(); process.exit(fail ? 1 : 0);
})();
