// المكتبة التفاعلية: صفحة المنصة، إدارة المالك، رابط الطلاب، إخفاؤها عن المعلم، وصفحة library.html
const { chromium } = require('playwright');
require('fs').mkdirSync('/tmp/s365', { recursive: true });
let bad = 0; const ok = (c, t, x) => { console.log((c ? '✓ ' : '✗ ') + t + (c || x === undefined ? '' : ' ' + JSON.stringify(x))); if (!c) bad++; };
(async () => {
  const b = await chromium.launch();
  for (const w of [1440, 768, 375]) {
    const p = await b.newPage({ viewport: { width: w, height: 900 } }), errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.route(/falkalil\.github\.io|books\.madarisera\.com/, r => r.abort());
    await p.goto('http://localhost:8766/index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(1500);
    await p.evaluate(() => { location.hash = '#/library'; }); await p.waitForTimeout(900);
    const t = await p.locator('#libView').innerText();
    ok(/مكتبة مدارس دينا/.test(t), w + ': العنوان بهوية دينا', t.slice(0, 120));
    ok(!/الشيخي|المصدر:/.test(t), w + ': لا اسم ولا سطر مصدر');
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + ': لا تمرير أفقي');
    await p.screenshot({ path: `/tmp/s365/app_${w}.png` });
    await p.click('#libAdm'); await p.waitForTimeout(300);
    await p.fill('#lfT', 'مصدر تجريبي'); await p.fill('#lfU', 'https://example.com'); await p.selectOption('#lfC', '__new'); await p.fill('#lfN', 'مجال جديد');
    await p.click('#lfAdd'); await p.uncheck('[data-h="s:english"]');
    await p.screenshot({ path: `/tmp/s365/manage_${w}.png` });
    await p.click('#libS'); await p.waitForTimeout(900);
    const cfg = await p.evaluate(() => APP.S.school.settings.library);
    ok(cfg && cfg.custom.length === 1 && cfg.hidden.includes('s:english') && cfg.cats.length === 1, w + ': حفظ الإعدادات', cfg);
    ok(/مصدر تجريبي/.test(await p.locator('#libView').innerHTML()), w + ': المصدر المضاف ظاهر');
    await p.click('#libSh'); await p.waitForTimeout(300);
    ok(/library\.html\?s=/.test(await p.inputValue('#libU')) && await p.locator('.libm-qr svg').count() === 1, w + ': رابط الطلاب ورمز QR');
    await p.screenshot({ path: `/tmp/s365/share_${w}.png` });
    // المعلم: مخفية حتى يفعّلها المالك
    const tr = await p.evaluate(async () => {
      document.querySelectorAll('.modal-bg,.overlay').forEach(e => e.remove());
      const A = APP, me = A.S.me, s = A.S.staff.find(x => !x.is_owner);
      const nav = () => A.NAV.find(n => n[0] === 'library')[2]();
      A.S.me = { ...s, is_owner: false };
      const off = nav(); location.hash = '#/home'; await new Promise(r => setTimeout(r, 200)); location.hash = '#/library'; await new Promise(r => setTimeout(r, 500));
      const hash = location.hash, seen = !!document.getElementById('libView');
      A.S.me = me; return { off, hash, seen };
    });
    ok(tr.off === false && !tr.seen, w + ': مخفية عن المعلم افتراضياً', tr);
    // صفحة الطلاب
    await p.goto('http://localhost:8766/library.html'); await p.waitForTimeout(900);
    const pub = await p.locator('body').innerText();
    ok(/مكتبة مدارس دينا/.test(pub) && !/الشيخي|المصدر:/.test(pub), w + ': صفحة الطلاب بلا دخول');
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + ': صفحة الطلاب بلا تمرير أفقي');
    await p.screenshot({ path: `/tmp/s365/pub_${w}.png` });
    await p.screenshot({ path: `/tmp/s365/pubfull_${w}.png`, fullPage: true });
    // القارئ: الكتاب يُفتح داخل المنصة باسمها
    const href = await p.locator('.lk-act a.main').first().getAttribute('href');
    ok(/^reader\.html\?b=[^&]+&t=/.test(href), w + ': فتح الكتاب عبر القارئ', href);
    await p.goto('http://localhost:8766/' + href); await p.waitForTimeout(600);
    ok(/مكتبة مدارس دينا/.test(await p.locator('header').innerText()) && /^https:\/\/dina-books\.madarisera\.com\//.test(await p.getAttribute('iframe', 'src')), w + ': ترويسة المنصة والكتاب داخلها');
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + ': القارئ بلا تمرير أفقي');
    await p.screenshot({ path: `/tmp/s365/reader_${w}.png` });
    await p.goto('http://localhost:8766/reader.html?b=' + encodeURIComponent('//evil.example/')); await p.waitForTimeout(300);
    ok(await p.locator('iframe').count() === 0, w + ': القارئ يرفض الروابط الغريبة');
    ok(!errs.length, w + ': لا أخطاء', errs);
    await p.close();
  }
  await b.close(); console.log(bad ? bad + ' فشل' : 'تم'); process.exit(bad ? 1 : 0);
})();
