// لوحة البوابة: البحث المنبثق، النداء، الاستئذان، التسليم، الإحصاءات، الأدوار وروابط الحراس — ثلاثة مقاسات
const { chromium } = require('playwright');
(async () => {
  const br = await chromium.launch(), errs = []; let fail = 0;
  const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) fail++; };
  for (const w of [1440, 768, 375]) {
    const p = await br.newPage({ viewport: { width: w, height: 900 } });
    p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://localhost:8766/index.html?demo=1');
    await p.click('[data-demo="a.abdelazim@dinaschool.com"]');
    await p.waitForSelector('#onlineBtn', { timeout: 15000 });
    await p.evaluate(() => location.hash = '#/pcall'); await p.waitForSelector('[data-pt=gset]');
    await p.click('[data-pt=gset]'); await p.click('#gsQuick'); await p.click('#qsGo');
    await p.waitForSelector('.pill.st-approved');
    await p.click('[data-pt=today]'); await p.waitForSelector('#gkFind');
    // نداء
    await p.click('#gkFind'); await p.waitForSelector('#pkQ');
    ok(await p.locator('#pkL .gk-g').count() > 1 && await p.locator('#pkC option').count() > 1, `${w}: الطلاب مجمّعون بأقسامهم وفصولهم`);
    await p.screenshot({ path: `/tmp/t350_groups_${w}.png` });
    await p.locator('#pkL [data-g]').first().click(); ok(await p.locator('#pkL .gk-row').count() > 0, `${w}: تفرد`);
    await p.locator('#pkL [data-g]').first().click(); ok(await p.locator('#pkL .gk-row').count() === 0, `${w}: تطوى`);
    await p.click('[data-all="1"]'); const na = await p.locator('#pkL .gk-row').count(); await p.click('[data-all="0"]');
    await p.click('[data-vm=flat]'); ok(na > 1 && await p.locator('#pkL .gk-row').count() > 1 && !(await p.$('.gk-g')), `${w}: فرد الكل وقائمة واحدة`);
    await p.click('[data-vm=group]');
    const name = await p.evaluate(async () => { const s = (await APP.api.list('students', {})).filter(s => s.active !== false); return s[0].full_name; });
    await p.fill('#pkQ', name.split(' ')[0]); await p.waitForSelector('.gk-row');
    await p.locator('.gk-row').first().click();
    await p.screenshot({ path: `/tmp/t350_pick_${w}.png` });
    await p.click('#pkOk'); await p.waitForSelector('.gk-c');
    ok(await p.locator('.gk-c.call').count() === 1, `${w}: أُرسل النداء وظهر في الانتظار`);
    await p.click('[data-a=recall]'); await p.waitForTimeout(400);
    ok(/⚡/.test(await p.locator('.gk-c').first().innerText()), `${w}: إعادة النداء`);
    // اسم من ضغط «تسليم» على البطاقة، وخيار النداء المباشر في بيانات البوابة
    { const nm = await p.evaluate(async () => { const c = APP.__pickDemo.calls[0], t = new Date().toISOString(); c.trail.push({ st: 'done', at: t, name: 'علي الحارس' }); return !!c; });
      await p.waitForTimeout(100); await p.click('[data-a=recall]'); await p.waitForTimeout(500);
      ok(nm && /سلّمه: علي الحارس/.test(await p.locator('.gk-c').first().innerText()), `${w}: يظهر من سلّم`);
      await p.evaluate(() => { const c = APP.__pickDemo.calls[0]; c.trail = c.trail.filter(q => q.st !== 'done'); }); }
    // تأخر
    await p.evaluate(() => { const c = APP.__pickDemo.calls[0]; c.called_at = c.at = new Date(Date.now() - 7 * 60000).toISOString(); });
    await p.waitForSelector('.gk-c.late', { timeout: 9000 });
    ok(true, `${w}: تلوّن المتأخر بعد ٥ دقائق`);
    await p.screenshot({ path: `/tmp/t350_live_${w}.png` });
    // رصد التأخر والملاحظة
    // البحث بالصوت (محرك محاكى)
    const full = await p.evaluate(() => APP.S.students ? '' : '');
    await p.click('#gkFind'); await p.waitForSelector('#pkQ');
    if (!await p.locator('#pkL [data-s]').count()) await p.locator('#pkL [data-g]').first().click();
    const said = (await p.locator('#pkL [data-s] b').first().textContent()).trim(); await p.locator('.gk-sheet [data-x], .gk-x').last().click().catch(() => p.keyboard.press('Escape'));
    await p.evaluate(n => { window.SpeechRecognition = window.webkitSpeechRecognition = function () { this.start = () => setTimeout(() => { this.onresult({ results: [[{ transcript: 'نادي ' + n }]] }); this.onend(); }, 50); this.stop = () => {}; }; }, said);
    await p.click('#gkFind'); await p.waitForSelector('#pkMic'); await p.click('#pkMic'); await p.waitForTimeout(300);
    ok((await p.inputValue('#pkQ')).length > 2 && await p.locator('#pkL [data-s]').count() >= 1, w + ': البحث بالصوت يجد الطالب');
    if (w === 375) await p.screenshot({ path: '/tmp/t350_voice_375.png' });
    await p.locator('.gk-sheet [data-x], .gk-x').last().click().catch(() => p.keyboard.press('Escape'));
    await p.click('#gkLate'); await p.waitForSelector('#pkQ'); await p.locator('#pkL [data-ga]').first().click(); await p.click('#pkOk');
    await p.click('[data-mi="10"]'); await p.screenshot({ path: `/tmp/t350_late_${w}.png` }); await p.click('#ltOk'); await p.waitForTimeout(500);
    await p.click('#gkNote'); await p.click('[data-ct]'); await p.fill('#ntT', 'ملاحظة تجربة من البوابة'); await p.screenshot({ path: `/tmp/t350_note_${w}.png` }); await p.click('#ntOk'); await p.waitForTimeout(500);
    await p.click('[data-gt=rep]'); await p.waitForSelector('[data-rd]');
    const n1 = await p.locator('.gk-c').count(); await p.click('[data-rf=note]'); ok(n1 > 1 && await p.locator('.gk-c').count() === 1 && /ملاحظة تجربة/.test(await p.innerText('.gk-list')), `${w}: التأخر والملاحظة ظهرا للمتابع`);
    await p.locator('[data-rd]').first().click(); await p.fill('#rdA', 'تم التواصل'); await p.click('#rdOk'); await p.waitForTimeout(500);
    ok(/تم التواصل/.test(await p.innerText('.gk-list')), `${w}: توثيق المتابعة`);
    await p.click('[data-rf=all]'); await p.screenshot({ path: `/tmp/t350_rep_${w}.png` });
    await p.click('[data-gt=live]');
    // استئذان
    await p.click('[data-gt=leave]'); await p.click('#lvPick'); await p.waitForSelector('#pkQ');
    const cid = await p.locator('#pkC option').nth(2).getAttribute('value'); await p.selectOption('#pkC', cid); await p.waitForSelector('.gk-row');
    await p.locator('.gk-row').first().click(); await p.click('#pkOk');
    // شخص آخر + حفظ مؤقت
    await p.click('#lvP [data-other]'); await p.waitForSelector('#opN');
    await p.fill('#opN', 'خالد سعد'); await p.click('[data-or]:has-text("عم")'); await p.click('[data-keep=until]'); await p.fill('#opU', '2027-06-30');
    if (w === 375) await p.screenshot({ path: '/tmp/t350_other_375.png' });
    await p.click('#opOk'); await p.waitForSelector('#opN', { state: 'detached' });
    await p.waitForSelector('#lvP [data-p="خالد سعد"][aria-pressed=true]'); await p.waitForTimeout(400); const lvt = await p.textContent('#lvP'); ok(/حتى/.test(lvt), w + ': شخص آخر حُفظ مؤقتاً وظهر مختاراً ' + (/حتى/.test(lvt) ? '' : lvt));
    await p.click('#lvP [data-other]'); await p.fill('#opN', 'سالم'); await p.click('[data-or]:has-text("خال")'); await p.click('#opOk'); await p.waitForTimeout(400);
    ok(await p.locator('#lvP [data-p^="سالم (خال"][aria-pressed=true]').count() === 1, w + ': شخص لمرة واحدة');
    await p.click('#lvP [data-p="الأم"]'); await p.click('[data-rs]'); 
    await p.screenshot({ path: `/tmp/t350_leave_${w}.png`, fullPage: true });
    await p.click('#lvGo'); await p.waitForSelector('.gk-c');
    ok(await p.locator('.gk-c').count() === 2, `${w}: الاستئذان أُضيف`);
    // تسليم
    await p.locator('[data-a=done]').first().click(); await p.click('#hoP [data-p="الأب"]');
    await p.screenshot({ path: `/tmp/t350_hand_${w}.png` });
    await p.click('#hoOk'); await p.waitForTimeout(500);
    await p.click('[data-f=done]'); ok(await p.locator('.gk-c.done').count() === 1, `${w}: وُثّق التسليم`);
    // إحصاءات
    await p.click('[data-gt=stats]'); await p.waitForSelector('[data-kf=late]');
    await p.click('[data-kf=done]'); ok(await p.locator('.gk-tbl tbody tr').count() === 1, `${w}: الأرقام تفاعلية`);
    await p.locator('.gk-bar').first().click();
    await p.screenshot({ path: `/tmp/t350_stats_${w}.png`, fullPage: true });
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${w}: بلا تمرير أفقي`);
    // الأدوار والحراس
    await p.click('[data-pt=gset]'); await p.waitForSelector('#gsAdd');
    await p.click('[data-pre="0"]'); await p.waitForSelector('#chOk'); await p.locator('.ovl .pc-pick input').nth(1).check(); await p.click('#chOk'); await p.waitForTimeout(300);
    await p.click('#gsAdd'); await p.fill('#gfN', 'حارس تجربة'); await p.fill('#gfP', '1234'); await p.click('#gfOk'); await p.waitForSelector('#gsG .cl-row');
    ok(await p.locator('#gsRoles .pc-card').count() === 1 && await p.locator('#gsG .cl-row').count() === 1, `${w}: دور ورابط حارس`);
    await p.screenshot({ path: `/tmp/t350_set_${w}.png`, fullPage: true });
    // القسم: تصفية القوائم، ونطاق الحارس
    ok(/يرى في صفحته/.test(await p.innerText('#gsG')) && /حراس الروابط: حارس تجربة/.test(await p.innerText('#gsRoles')), `${w}: بطاقة الحارس والدور واضحتان`);
    await p.click('[data-rc="0"]'); await p.waitForSelector('[data-chs]');
    const all = await p.locator('.ovl .pc-pick label:visible').count(); await p.locator('[data-chs]').nth(1).click();
    const one = await p.locator('.ovl .pc-pick label:visible').count(); ok(one > 0 && one < all, `${w}: فصول كل قسم`, [all, one]);
    await p.screenshot({ path: `/tmp/t350_secpick_${w}.png` }); await p.click('#chOk'); await p.waitForTimeout(500);
    await p.click('[data-ge="0"]'); await p.waitForSelector('#gfS');
    const sv = await p.locator('#gfS option').nth(1).getAttribute('value'); await p.selectOption('#gfS', sv);
    ok(/كل فصوله/.test(await p.innerText('#gfSee')), `${w}: اختيار قسم الحارس`);
    await p.screenshot({ path: `/tmp/t350_gform_${w}.png` }); await p.click('#gfOk'); await p.waitForTimeout(700);
    ok(/كل فصوله/.test(await p.innerText('#gsG')), `${w}: القسم ظاهر في بطاقته`);
    await p.screenshot({ path: `/tmp/t350_set2_${w}.png`, fullPage: true });
    // بوابة متوقفة مع حارس: تنبيه وزر تفعيل
    await p.evaluate(() => { APP.S.school.settings.pickup.gate_on = false; }); await p.click('[data-pt=gset]'); await p.waitForSelector('#gsOnNow');
    await p.click('#gsOnNow'); await p.waitForTimeout(600);
    ok(await p.evaluate(() => APP.S.school.settings.pickup.gate_on === true) && !(await p.$('#gsOnNow')), `${w}: زر تفعيل البوابة يحفظ`);
    // حفظ إعدادات الأهالي لا يمسح مفاتيح البوابة
    await p.click('[data-pt=set]'); await p.waitForSelector('[data-ls]'); const n0 = await p.locator('#clRows .cl-row').count(); await p.locator('[data-ls]').nth(1).click();
    ok(await p.locator('#clRows .cl-row').count() < n0, `${w}: روابط الشاشات لكل قسم`);
    await p.locator('[data-ca]').first().click(); await p.waitForSelector('[data-chs][aria-selected="true"]'); await p.click('#chOk');
    await p.click('#ssSave'); await p.waitForTimeout(500);
    ok(await p.evaluate(() => { const c = APP.S.school.settings.pickup; return c.gate_on === true && c.roles.length === 1 && c.gates.length === 1; }), `${w}: الحفظ يحافظ على إعدادات البوابة`);
    if (w === 1440) {
      // صاحب دور الحارس: يرى النداء ولا يرى الإحصاءات
      const r = await p.evaluate(async () => { const A = APP, id = A.S.school.settings.pickup.roles[0].staff[0]; A.S.me = A.S.staff.find(x => x.id === id); A.S.school.settings.tfeat = { ...A.S.school.settings.tfeat, pcall: true }; location.hash = '#/home'; await new Promise(r => setTimeout(r, 200)); location.hash = '#/pcall'; await new Promise(r => setTimeout(r, 900)); return { tabs: [...document.querySelectorAll('[data-pt]')].map(b => b.dataset.pt), gt: [...document.querySelectorAll('[data-gt]')].map(b => b.dataset.gt), owner: /المالك/.test(document.querySelector('main, #view, body').innerText) }; });
      ok(!r.tabs.includes('set') && !r.tabs.includes('gset') && r.gt.includes('live'), 'صاحب الدور: لا إعدادات ' + JSON.stringify(r));
    }
    await p.close();
  }
  console.log(errs.length ? 'أخطاء: ' + [...new Set(errs)].join(' | ') : 'بلا أخطاء'); await br.close(); process.exit(fail || errs.length ? 1 : 0);
})();
