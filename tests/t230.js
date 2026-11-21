const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); 
  for (const w of [375, 768, 1440]) {
    const p = await b.newPage({ viewport: { width: w, height: 900 } });
    await p.goto('http://localhost:8766/index.html?db=core&demo=1');
    await p.waitForTimeout(1500);
    await p.click('[data-demo="a.abdelazim@dinaschool.com"]').catch(()=>{});
    await p.waitForTimeout(3000);
    // هوية مدرسة مثل «المنصة التجريبية» بلا شعار
    const r = await p.evaluate(() => { DinaBrand.set({ app: 'منصة التجريبية', name: 'المنصة التجريبية', short: 'التجريبية', signers: {}, platform: 'المنصة التجريبية للتخطيط الدراسي' }); 
      return new Promise(res => setTimeout(() => res({ imgs: [...document.querySelectorAll('img')].map(i => i.getAttribute('src')).filter(s => /logo|mark|icon/.test(s)).slice(0,6), icon: DinaBrand.icon(), app: DinaBrand.appName(), dinaImgs: [...document.querySelectorAll('img')].filter(i => /^(\.\/)?assets\/(logo|mark)/.test(i.getAttribute('src'))).length }), 800)); });
    console.log(w, JSON.stringify(r));
    await p.screenshot({ path: `/tmp/t230_${w}.png` });
    await p.close();
  }
  // دينا: لا يتغير
  const p = await b.newPage(); await p.goto('http://localhost:8766/index.html?db=dina&demo=1'); await p.waitForTimeout(1200);
  console.log('dina', await p.evaluate(() => [DinaBrand.icon(), DinaBrand.isDina(), document.querySelector('img').getAttribute('src')]));
  await b.close();
})();
