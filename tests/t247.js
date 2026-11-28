// قالب «كراسة دينا» للتصدير: غلاف + صفحات اليوم، طولي وعرضي، ودينا مقابل مدرسة أخرى — node t247.js
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const errs = []; let ok = true; const chk = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) ok = false; };
  const p = await (await b.newContext({ viewport: { width: 1440, height: 1250 } })).newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2000);
  for (const [tpl, brandDina] of [['booklet', true], ['booklet-land', true], ['booklet', false]]) {
    const r = await p.evaluate(async ([tpl, dina]) => {
      localStorage.setItem('dwp_expopts', JSON.stringify({ tpl })); const A = APP; if (!dina) { try { DinaBrand.isDina = () => false; } catch (e) { } }
      const c = A.S.classes.filter(x => x.active)[0]; const doc = VIEWS._buildDoc(c); const o = (JSON.parse(A.LS.get('expopts') || '{}'));
      const T = { booklet: { layout: 'daily', orientation: 'portrait', style: 'booklet' }, 'booklet-land': { layout: 'daily', orientation: 'landscape', style: 'booklet' } }[tpl];
      doc.opts = { ...T, cover: true, notes: true, extras: true, theme: 'dina' };
      const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;z-index:999999;left:0;top:0;width:' + (T.orientation === 'landscape' ? 1123 : 794) + 'px;height:1200px;border:0;background:#fff'; document.body.appendChild(f);
      await PlanExport.renderInto(f, doc, 't'); const d = f.contentDocument;
      const pg = [...d.querySelectorAll('.page')]; return { pages: pg.length, cover: !!d.querySelector('.kcv'), bkl: d.body.classList.contains('bkl'), vals: d.querySelectorAll('.vals').length, rows: d.querySelectorAll('.kr').length, over: pg.filter(x => x.scrollHeight > x.clientHeight + 2).length, id: f.id = 'ef' };
    }, [tpl, brandDina]);
    chk(r.cover && r.bkl && r.pages >= 6 && r.over === 0 && r.rows === 4 && (brandDina ? r.vals === r.pages : r.vals === 0), `${tpl} ${brandDina ? 'دينا' : 'مدرسة أخرى'} ${JSON.stringify(r)}`);
    const clip = tpl === 'booklet-land' ? { x: 0, y: 0, width: 1123, height: 794 } : { x: 0, y: 0, width: 794, height: 1123 };
    await p.screenshot({ path: `p0/t247-${tpl}${brandDina ? '' : '-other'}-cover.png`, clip });
    await p.evaluate(() => { const d = document.getElementById('ef').contentDocument; const pg = d.querySelectorAll('.page')[1]; d.defaultView.scrollTo(0, pg.offsetTop); });
    await p.screenshot({ path: `p0/t247-${tpl}${brandDina ? '' : '-other'}-day.png`, clip });
    await p.evaluate(() => document.getElementById('ef').remove());
  }
  chk(!errs.length, 'بلا أخطاء JS ' + errs.slice(0, 3).join(' | '));
  await b.close(); process.exit(ok ? 0 : 1);
})();
