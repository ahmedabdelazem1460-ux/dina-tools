const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const errs = []; const R = {};
  const p = await b.newPage({ viewport: { width: 375, height: 800 } }); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file:///home/claude/almenasa/index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2500);
  R.tt = await p.evaluate(() => APP.S.tt ? APP.S.tt.slots.length : null);
  await p.evaluate(() => { APP.curPeriod = () => 1; });
  R.entry = await p.evaluate(() => { const c = APP.S.classes[0], d = APP.S.tt && APP.S.tt.slots[0]; if (!d) return null; const day = new Date(Date.now() + 3 * 36e5); let x = null; for (let k = 0; k < 7 && !x; k++) { const dt = new Date(day.getTime() + k * 864e5).toISOString().slice(0, 10); x = APP.attEntryOf(d.class_id, dt, d.period); if (x && new Date(dt).getUTCDay() !== d.day) x = null; } return x ? { sub: x.subject_id, tt: !!x._tt } : 'none'; });
  console.log(JSON.stringify(R), errs); await b.close(); })();
