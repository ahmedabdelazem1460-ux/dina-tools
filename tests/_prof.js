const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 390, height: 800 } }); const p = await c.newPage();
  const cdp = await c.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval',{interval:200}); await cdp.send('Profiler.start');
  const t0 = Date.now(); await p.goto('http://localhost:8766/index.html?demo=1'); const tl = Date.now() - t0;
  await p.waitForSelector('[data-demo]'); const tLogin = Date.now() - t0;
  await p.click(`[data-demo="${process.argv[2]||'a.abdelazim@dinaschool.com'}"]`).catch(()=>p.click('[data-demo] >> nth=0'));
  const t1 = Date.now(); await p.waitForSelector('#main .card', { timeout: 30000 }); const tShell = Date.now() - t1;
  await p.waitForTimeout(3000);
  const { profile } = await cdp.send('Profiler.stop');
  const self = {}; const byId = {}; profile.nodes.forEach(n => byId[n.id] = n);
  const dt = profile.timeDeltas; const counts = {}; profile.samples.forEach((s, i) => counts[s] = (counts[s] || 0) + (dt[i] || 0));
  for (const [id, us] of Object.entries(counts)) { const n = byId[id]; const cf = n.callFrame; const k = (cf.functionName || '(anon)') + ' ' + cf.url.split('/').pop().split('?')[0] + ':' + cf.lineNumber; self[k] = (self[k] || 0) + us; }
  console.log('load', tl, 'loginReady', tLogin, 'shellAfterClick', tShell);
  Object.entries(self).sort((a, b) => b[1] - a[1]).slice(0, 25).forEach(([k, v]) => console.log((v / 1000).toFixed(0) + 'ms', k));
  await b.close(); })();
