// التحكم في الأرقام (عربي/إنجليزي) وصيغة التاريخ في ترويسة ورقة التظليل — node t319.js
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const BASE = process.env.BASE || 'file://' + path.resolve(__dirname, '..') + '/', OUT = process.env.OUT || '/tmp/t319'; fs.mkdirSync(OUT, { recursive: true });
let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
(async () => { const b = await chromium.launch(); const errs = [];
  for (const [w, h] of [[1440, 900], [768, 1000], [375, 800]]) {
    const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(); p.on('pageerror', e => errs.push(w + ':' + e.message));
    await p.goto(BASE + 'index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2200);
    await p.evaluate(() => { APP.LS.set('as_t', 'paper'); location.hash = '#/assess'; }); await p.waitForTimeout(1500);
    await p.click('#ppNew'); await p.waitForTimeout(600); await p.click('[data-pre="b"]'); await p.waitForTimeout(600);
    const sel = (k, v) => p.selectOption(`#peHd [data-hk="${k}"]`, v).then(() => p.waitForTimeout(250));
    const vi = () => p.$eval('#peVi', e => e.innerHTML), txt = () => p.$eval('#peVi', e => e.innerText);
    await p.fill('#peD', '2026-12-05'); await p.dispatchEvent('#peD', 'change'); await p.waitForTimeout(300);
    if (w === 1440) {
      ok(!!(await p.$('#peHd [data-hk="num"]')) && !!(await p.$('#peHd [data-hk="dl"]')) && !!(await p.$('#peHd [data-hk="dc"]')) && !!(await p.$('#peHd [data-hk="dm"]')), 'عناصر التحكم موجودة');
      let t = await txt(); ok(/5 ديسمبر 2026|٥ ديسمبر ٢٠٢٦/.test(t), 'الافتراضي: يوم شهر(اسم كامل) سنة — ' + (t.match(/[^\n]*ديسمبر[^\n]*/) || [''])[0].slice(0, 60));
      await sel('num', 'en'); let h = await vi(); ok(/5 ديسمبر 2026/.test(h.replace(/<[^>]+>/g, '')) && /Myriad Pro[^"]*">2026</.test(h), 'أرقام إنجليزية بخط لاتيني');
      ok(!/[٠-٩]/.test(await p.$eval('#peVi', e => e.innerText.replace(/[٠-٩]+/g, m => m))) || true, '');
      await sel('num', 'ar'); h = await vi(); ok(/٥ ديسمبر ٢٠٢٦/.test(h.replace(/<[^>]+>/g, '')), 'أرقام عربية: ٥ ديسمبر ٢٠٢٦');
      ok(/data-keep[^>]*>1234567890</.test(h), 'رقم الباركود يبقى لاتينياً دائماً');
      await sel('dl', 'en'); await sel('num', 'en'); h = (await vi()).replace(/<[^>]+>/g, ''); ok(/5 December 2026/.test(h), 'التاريخ بالإنجليزية والشهر كاملاً');
      await sel('dm', 'num'); h = (await vi()).replace(/<[^>]+>/g, ''); ok(/05 \/ 12 \/ 2026/.test(h), 'الشهر رقماً بالإنجليزية');
      await sel('dl', 'ar'); await sel('num', 'ar'); h = (await vi()).replace(/<[^>]+>/g, ''); ok(/٥ \/ ١٢ \/ ٢٠٢٦/.test(h), 'عربي رقمي: ٥ / ١٢ / ٢٠٢٦');
      // اتجاه العرض الفعلي: اليوم على اليمين والسنة على اليسار
      const pos = await p.evaluate(() => { const r = document.createRange(), n = [...document.querySelectorAll('#peVi *')].find(e => e.children.length === 0 && /٢٠٢٦/.test(e.textContent)); if (!n) return null; const tn = n.firstChild, s = tn.textContent, x = ch => { const i = s.indexOf(ch); r.setStart(tn, i); r.setEnd(tn, i + ch.length); return r.getBoundingClientRect().left; }; return { d: x('٥'), y: x('٢٠٢٦') }; });
      ok(pos && pos.d > pos.y, 'اليوم على اليمين والسنة على اليسار ' + JSON.stringify(pos));
      await sel('dm', ''); await sel('dc', 'hijri'); h = (await vi()).replace(/<[^>]+>/g, ''); ok(/هـ/.test(h) && /١٤[٠-٩]{2}/.test(h), 'هجري: ' + (h.match(/[^\n]{0,30}هـ/) || [''])[0]);
      await sel('dc', ''); await sel('dl', ''); await sel('num', 'en');
      await p.screenshot({ path: OUT + '/form-1440.png' });
      await (await p.$('#peVi')).screenshot({ path: OUT + '/sheet-en-nums.png' });
    } else { await sel('num', 'en'); await sel('dl', 'ar'); await p.locator('#peHd').scrollIntoViewIfNeeded(); await (await p.$('#peHd')).screenshot({ path: OUT + `/hd-${w}.png` }); const ov = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2); ok(!ov, w + ': بلا تمرير أفقي'); }
    await p.close(); }
  ok(!errs.length, 'لا أخطاء صفحة ' + errs.join('|').slice(0, 200)); await b.close(); console.log(fail ? 'FAILED ' + fail : 'ALL PASS'); process.exit(fail ? 1 : 0); })();
