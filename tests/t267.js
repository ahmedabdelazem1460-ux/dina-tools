const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const p = await (await b.newContext()).newPage();
  await p.goto('http://localhost:8766/index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(1500);
  console.log(JSON.stringify(await p.evaluate(() => { const I = APP.ingest; const t = 'الصف الثاتن الثانوى'; const n = I.norm(t); return { n, a: I.nearest('الثاتن', ['اول','ثاني','ثالث']), b: I.nearest('الثانوى', ['ابتدائي','متوسط','ثانوي']), g: APP.xsGradeFromText && APP.xsGradeFromText(t) }; })));
  await b.close(); })();
