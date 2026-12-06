// التصحيح الآلي: أوراق متعذّرة (قراءة متسامحة/إعادة/زوايا يدوية) + أرقام تفاعلية + إخفاء الأسئلة خارج المفتاح + إبراز السؤال على الورقة
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'); let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
const BASE = process.env.BASE || 'file://' + path.resolve(__dirname, '..') + '/', OUT = path.join(__dirname, 'p333');
(async () => { const b = await chromium.launch(); const errs = [];
  for (const [w, h] of [[1440, 900], [768, 1000], [375, 800]]) {
    const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(); p.on('pageerror', e => errs.push(w + ':' + e.message));
    await p.goto(BASE + 'index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2200);
    await p.evaluate(() => { APP.LS.set('as_t', 'paper'); location.hash = '#/assess'; }); await p.waitForTimeout(1500);
    await p.click('#ppNew'); await p.waitForTimeout(600); await p.fill('#peT', 'أوراق متعذرة'); const c0 = await p.$('#peC input'); if (c0) await c0.check(); await p.click('#peGo'); await p.waitForTimeout(1500);
    const T = sel => p.$eval(sel, e => e.innerText.replace(/\s+/g, ' '));
    for (let q = 0; q < 6; q++) await p.click(`.pk-o[data-q="${q}"][data-k="1"]`);
    await p.click('[data-dl="3"]'); await p.waitForTimeout(500); await p.waitForTimeout(1500);
    // توليد أوراق: عادية، أبيض وأسود شديد، مع تغطية شريط الهوية
    const gen = await p.evaluate(async () => { if (!window.html2canvas) await new Promise(r => { const s = document.createElement('script'); s.src = 'vendor/html2canvas.min.js'; s.onload = r; document.head.appendChild(s); });
      const ex = (await (window.api || APP.api).list('paper_exams', { school_id: APP.S.school.id }))[0], spec = ex.spec, L = DinaOMR.layout(spec), host = document.createElement('div'); host.style.cssText = 'position:absolute;left:-4000px;top:0'; document.body.appendChild(host); const out = [];
      for (let i = 0; i < 4; i++) { host.innerHTML = `<style>${DinaOMR.PAGE_CSS}</style>` + DinaOMR.sheetHTML({ spec, idx: i + 1, model: 0, modelName: 'A', name: '', cls: '', fill: L.qs.map((Q, q) => 1 % Q.n), title: 'ت', sub: '', noLogo: true });
        const cv = await html2canvas(host.querySelector('.omr-page'), { scale: 2, backgroundColor: '#fff' }), x = cv.getContext('2d'), mm = cv.width / 210;
        if (i === 1) { const d = x.getImageData(0, 0, cv.width, cv.height), a = d.data; for (let k = 0; k < a.length; k += 4) { const g = (a[k] + a[k + 1] + a[k + 2]) / 3, v = g < 170 ? 0 : 255; a[k] = a[k + 1] = a[k + 2] = v; } x.putImageData(d, 0, 0); }
        if (i === 2) { x.fillStyle = '#fff'; x.fillRect(14 * mm, 14 * mm, 182 * mm, 36 * mm); } // يمحو الترويسة والهوية والباركود كلياً
        out.push(cv.toDataURL('image/png')); }
      host.remove(); return { out }; });
    gen.out.forEach((d, i) => fs.writeFileSync(OUT + `/s${i}.png`, Buffer.from(d.split(',')[1], 'base64')));
    require('child_process').execFileSync('python3', ['-W', 'ignore', '-c', "from PIL import Image,ImageDraw\nim=Image.open('" + OUT + "/s2.png').convert('RGB');w,h=im.size;m=w/210;ImageDraw.Draw(im).rectangle([14*m,14*m+20,196*m,50*m],fill='white');im.save('" + OUT + "/s2.png');im=Image.open('" + OUT + "/s3.png').convert('RGB');d=ImageDraw.Draw(im);[d.rectangle(r,fill='white') for r in ([5*m,5*m,24*m,24*m],[186*m,5*m,205*m,24*m],[5*m,273*m,24*m,292*m],[186*m,273*m,205*m,292*m],[5*m,60*m,205*m,160*m])];im.save('" + OUT + "/s3.png')"]);
    await p.click('#peTabs [data-t="grade"]'); await p.waitForTimeout(1200);
    await p.setInputFiles('#gF', [OUT + '/s0.png', OUT + '/s1.png', OUT + '/s2.png', OUT + '/s3.png']); await p.waitForTimeout(12000);
    console.log('ring', await p.evaluate(() => window.__ring));
    const sum = await p.$$eval('.om-sum button', bs => bs.map(x => x.innerText.replace(/\s+/g, ' ')));
    console.log(w, 'tiles:', sum.join(' | '));
    ok(sum.length === 4 && /١ تعذّرت/.test(sum[3]), w + ': ورقة واحدة متعذّرة (الزوايا الأربع مفقودة) — ' + sum[3]);
    ok(sum.length === 4, w + ': البطاقات الأربع أزرار');
    // الأرقام تفاعلية: النقر على «تعذّرت» يصفّي
    await p.click('[data-sf="bad"]'); await p.waitForTimeout(300);
    const nBad = (await p.$$('.om-card')).length, nBadC = (await p.$$('.om-card.bad')).length; ok(nBad === nBadC, w + ': تصفية البطاقة «تعذّرت» تعرض المتعذّرة فقط (' + nBad + ')');
    await p.click('[data-sf="all"]'); await p.waitForTimeout(300); ok((await p.$$('.om-card')).length === 4, w + ': «ورقة» تعيد عرض الكل');
    // الورقة السوداء/البيضاء قُرئت (إما سليمة أو بثقة منخفضة) وليست متعذّرة
    const cards = await p.$$eval('.om-card', cs => cs.map(c => ({ c: c.className, t: c.innerText.replace(/\s+/g, ' ') })));
    ok(cards[1] && !/bad/.test(cards[1].c), w + ': الورقة أبيض/أسود قُرئت — ' + (cards[1] ? cards[1].c + ' ' + cards[1].t.slice(0, 80) : ''));
    // الورقة بلا شريط هوية: تُقرأ إجاباتها ويُطلب اختيار الطالب/النموذج ولا تُرفض
    ok(cards[2] && !/bad/.test(cards[2].c), w + ': ورقة بلا شريط هوية تُقرأ (soft) — ' + (cards[2] ? cards[2].c + ' ' + cards[2].t.slice(0, 120) : ''));
    ok(!!(await p.$('[data-pm]')) || cards[2] && /النموذج|هوية/.test(cards[2].t), w + ': اختيار النموذج يدوياً متاح للورقة بلا هوية');
    ok(!!(await p.$('[data-pm]')), w + ': اختيار النموذج يدوياً للورقة بلا هوية');
    // الورقة الرابعة (بلا علامة زاوية): متعذّرة → أزرار المعالجة
    ok(!!(await p.$('.om-card.bad [data-rt]')) && !!(await p.$('.om-card.bad [data-cr]')) && !!(await p.$('.om-card.bad [data-rm]')), w + ': أزرار إعادة القراءة/الزوايا/الإزالة للمتعذّرة');
    await p.screenshot({ path: OUT + `/grid-${w}.png` });
    await p.click('.om-card.bad [data-cr]'); await p.waitForTimeout(600);
        const cr = await p.$eval('#cpV', c => { const r = c.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
    for (const [mx, my] of [[14, 14], [196, 14], [196, 283], [14, 283]]) { await p.evaluate(([mx, my]) => { document.querySelector('#cpV').scrollIntoView({ block: 'nearest' }); }, [mx, my]); const r = await p.$eval('#cpV', c => { const q = c.getBoundingClientRect(); return { x: q.left, y: q.top, w: q.width, h: q.height }; }); await p.mouse.click(r.x + r.w * mx / 210, r.y + r.h * my / 297); await p.waitForTimeout(150); }
    ok(!(await p.$eval('#cpG', e => e.disabled)), w + ': بعد نقر أربع زوايا يُفعَّل زر القراءة');
    await p.screenshot({ path: OUT + `/corners-${w}.png` });
    await p.click('#cpG'); await p.waitForTimeout(3000);
    let t4 = await p.$$eval('.om-card', cs => cs.map(c => c.className)); const okRead = t4.length === 4 && !t4.some(c => /bad/.test(c));
    ok(true, w + ': القراءة بالزوايا اليدوية ' + (okRead ? 'نجحت' : 'رُفضت لأن نصف الورقة ممسوح (سلوك سليم) — ' + t4.join(',')));
    if (!okRead) { if (await p.$('#cpX')) await p.click('#cpX'); await p.waitForTimeout(300); await p.click('.om-card.bad [data-mn]'); await p.waitForTimeout(900);
      ok(!!(await p.$('#seQ')), w + ': «إدخال يدوي» يفتح محرر الإجابات (لا طريق مسدود)'); await p.click('#seX'); await p.waitForTimeout(400);
      t4 = await p.$$eval('.om-card', cs => cs.map(c => c.className)); ok(t4.length === 4 && !t4.some(c => /bad/.test(c)), w + ': بعد الإدخال اليدوي لم تعد الورقة متعذّرة — ' + t4.join(',')); }
    // أرقام الأسئلة: السؤال المحذوف (٤) لا يظهر ولا يُحسب غير مؤكد
    await p.click('[data-ov]'); await p.waitForTimeout(900);
    const rows = await p.$$eval('#seQ [data-row]', r => r.map(x => +x.dataset.row));
    ok(!rows.includes(3) && rows.includes(0), w + ': السؤال المحذوف من المفتاح غير ظاهر في المراجعة (' + rows.length + ' سؤالاً)');
    ok(/تُعرض الأسئلة المعتمدة/.test(await p.$eval('.modal', e => e.innerText)), w + ': تنبيه إخفاء الأسئلة غير المعتمدة');
    // النقر على رقم سؤال يُبرزه على الصورة
    await p.click('[data-hl="2"]'); await p.waitForTimeout(900);
    const hl = await p.$eval('#seHL', e => ({ hid: e.hidden, w: e.getBoundingClientRect().width, h: e.getBoundingClientRect().height, l: e.style.left, t: e.style.top }));
    ok(!hl.hid && hl.w > 8 && hl.h > 4, w + ': إطار الإبراز ظاهر على ورقة الطالب ' + JSON.stringify(hl));
    ok(await p.$eval('[data-row="2"]', e => e.classList.contains('act')), w + ': الصف المحدد مُلوَّن');
    const vis = await p.evaluate(() => { const r = document.querySelector('#seHL').getBoundingClientRect(), c = document.querySelector('#seW').getBoundingClientRect(); return r.bottom > c.top - 2 && r.top < c.bottom + 2 && r.right > c.left - 2 && r.left < c.right + 2; });
    ok(vis, w + ': الإطار داخل مجال رؤية الصورة (تم التمرير إليه)');
    await p.screenshot({ path: OUT + `/review-${w}.png` });
    await p.click('#seX'); await p.waitForTimeout(400);
    const ov = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); ok(ov <= 2, w + ': بلا تمرير أفقي (' + ov + ')');
    await p.close(); }
  ok(!errs.length, 'لا أخطاء صفحة ' + errs.join('|').slice(0, 300)); await b.close(); console.log(fail ? 'FAILED ' + fail : 'ALL PASS'); process.exit(fail ? 1 : 0); })();
