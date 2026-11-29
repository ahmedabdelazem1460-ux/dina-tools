const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const p = await (await b.newContext()).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2200);
  const r = await p.evaluate(() => { const rows = [{ d: 'الأحد', h: '1448/6/26', g: '2026-12-06', s: 'الرياضيات', p: [['', 'من صفحة 1 الى صفحة 2']] }]; const items = [{ id: 'a', cat: 'xs', title: 'جدول اختبارات الفترة الثانية — الأول المتوسط', att: [], opts: { xs: { t: 'ت', rows, n: ['ن'] } } }, { id: 'b', cat: 'enc', title: 'العلوم', att: [{ t: 'link', url: 'https://x.com', name: 'فتح' }], opts: {} }];
    const h = DinaItems.html({ cfg: {}, items }, { preview: true }); return { xs: (h.match(/pi-xs"/g) || []).length, enc: (h.match(/pi-ec"/g) || []).length, xsFirst: h.indexOf('pi-xs"') < h.indexOf('pi-ec"') }; });
  console.log(JSON.stringify(r), errs); await b.close(); })();
