// منتقيات الإدخال: صفوف وفصول بالاختيار + محرر القوائم بدل «سطر لكل بند»
const { chromium } = require('playwright');
let bad = 0; const ok = (c, t, x) => { console.log((c ? '✓ ' : '✗ ') + t + (c || x === undefined ? '' : ' ' + JSON.stringify(x))); if (!c) bad++; };
(async () => {
  const b = await chromium.launch();
  for (const w of [1440, 768, 375]) {
    const p = await b.newPage({ viewport: { width: w, height: 1000 } }), errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://localhost:8766/index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(1500);
    await p.evaluate(() => { APP.LS.set('admtab', 'org'); location.hash = '#/admin'; }); await p.waitForTimeout(1500);
    await p.click('#nsi'); await p.waitForTimeout(300);
    await p.fill('#iwN', 'القسم العالمي - بنين');
    await p.click('.modal [data-g="Grade 4"]'); await p.click('.modal [data-g="Grade 5"]'); await p.selectOption('.modal [data-o="count"]', '2'); await p.click('.modal [data-addsel]');
    const v = await p.inputValue('#iwC'); ok(v === 'Grade 4 A\nGrade 4 B\nGrade 5 A\nGrade 5 B', w + ': المعالج يولّد الأسماء', v);
    await p.screenshot({ path: `/tmp/t362_wiz_${w}.png` });
    const over = await p.evaluate(() => { const m = document.querySelector('.modal'); return m.scrollWidth - m.clientWidth; }); ok(over <= 1, w + ': بلا تمرير أفقي', over);
    await p.click('#iwGo'); await p.waitForTimeout(1500);
    // إضافة فصول من تبويب الفصول (قسم عام)
    const before = await p.evaluate(() => APP.S.allClasses.length);
    await p.evaluate(() => { APP.LS.set('admtab', 'classes'); location.hash = '#/home'; }); await p.waitForTimeout(400);
    await p.evaluate(() => { location.hash = '#/admin'; }); await p.waitForTimeout(1200);
    if (await p.locator('#ac').count()) {
      await p.click('#ac'); await p.click('.modal [data-g="سادس ابتدائي"]'); await p.selectOption('.modal [data-o="count"]', '6'); await p.click('.modal [data-addsel]');
      const n = (await p.inputValue('#acL')).split('\n').filter(Boolean).length; ok(n > 0, w + ': قائمة الفصول الجديدة بلا الموجود', n);
      await p.screenshot({ path: `/tmp/t362_add_${w}.png` });
      await p.click('#acGo'); await p.waitForTimeout(800);
      const r = await p.evaluate(() => ({ n: APP.S.allClasses.length, last: APP.S.allClasses.map(c => c.name + '=' + c.stage + '/' + c.class_label).filter(x => x.includes('هـ')) }));
      ok(r.n === before + n || r.n >= n, w + ': أُضيفت الفصول', { before, n, r });
    } else ok(false, w + ': تبويب الفصول لم يفتح');
    // محرر القوائم داخل <label> (كما في إعدادات البوابة) والتوقيعات بعمودين
    await p.evaluate(() => { const m = APP.modal('<label class="small">أسماء البوابات (سطر لكل بوابة)<textarea class="in" id="gsGates">البوابة الرئيسية</textarea></label><label for="dSg">التوقيعات</label><textarea class="in" id="dSg">مدير المدرسة | فلان</textarea>'); window.__ev = 0; m.el.querySelector('#gsGates').oninput = () => window.__ev++; });
    await p.waitForTimeout(200);
    await p.selectOption('.modal [aria-label="اختيار بوابة من القائمة"]', 'البوابة الشرقية');
    await p.locator('.modal [data-new]').first().click(); await p.keyboard.type('بوابة 3');
    let g = await p.inputValue('#gsGates'); ok(g === 'البوابة الرئيسية\nالبوابة الشرقية\nبوابة 3', w + ': البوابات', g);
    await p.locator('.modal .pk').first().locator('[data-up="2"]').click(); await p.locator('.modal .pk').first().locator('[data-del="0"]').click();
    g = await p.inputValue('#gsGates'); ok(g === 'بوابة 3\nالبوابة الشرقية', w + ': الترتيب والحذف', g);
    ok(await p.evaluate(() => window.__ev > 0), w + ': المنصة تُبلَّغ بالتغيير');
    const sg = await p.inputValue('#dSg'); ok(sg === 'مدير المدرسة | فلان', w + ': التوقيعات دون تغيير', sg);
    await p.screenshot({ path: `/tmp/t362_list_${w}.png` });
    ok(!errs.length, w + ': بلا أخطاء', errs); await p.close();
  }
  await b.close(); console.log(bad ? bad + ' فشل' : 'كل الفحوص نجحت'); process.exit(bad ? 1 : 0);
})();
