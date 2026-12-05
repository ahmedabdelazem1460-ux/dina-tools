// أبعاد الورقة والفواصل: تطابق الأوراق القديمة + قراءة آلية مطابقة لكل خيار — node t310.js
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'); let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
const BASE = process.env.BASE || 'file://' + path.resolve(__dirname, '..') + '/';
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(BASE + 'index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2200);
  const base = { lang: 'ar', parts: [{ type: 'mcq', count: 40, options: 4, perCol: 10 }, { type: 'match', count: 10, options: 11, perCol: 10 }, { type: 'tf', count: 12, options: 2, perCol: 6, join: true }, { type: 'essay', count: 4, max: 5, perCol: 2 }] };
  const clone = o => JSON.parse(JSON.stringify(o)); const V = (f) => { const s = clone(base); f(s); return s; };
  const SPECS = {
    base: base,
    br19: V(s => s.br = 1.9), br28: V(s => s.br = 2.8), gap: V(s => { s.gap = 5; s.gapx = 8; }), alignS: V(s => s.align = 's'), alignE: V(s => s.align = 'e'),
    rh: V(s => s.parts[0].rh = 5.4), rhBig: V(s => s.parts[0].rh = 7.5), dxS: V(s => s.parts[0].dx = 5.6), dxL: V(s => s.parts[0].dx = 7.4), cpad: V(s => { s.parts[0].cpad = 9; s.parts[0].perCol = 20; }), numw: V(s => s.parts[0].numw = 12),
    sepLine: V(s => s.sep = 'line'), sepGroup: V(s => { s.sep = 'group'; s.sepN = 5; s.colLine = true; }), sepZebra: V(s => s.sep = 'zebra'),
    nohead: V(s => s.parts.forEach(p => p.nohead = true)), mixed: V(s => { s.sep = 'group'; s.parts[1].sep = 'zebra'; s.parts[2].sep = 'none'; s.parts[0].colLine = true; s.parts[3].sep = 'line'; }),
    vert: { lang: 'ar', sep: 'group', colLine: true, parts: [{ type: 'mcq', count: 20, options: 4, perCol: 10 }, { type: 'match', count: 10, options: 11, orient: 'v', perCol: 10, vcol: 9 }, { type: 'essay', count: 7, max: 5, orient: 'v', perCol: 7 }] },
    en: { lang: 'en', sep: 'line', br: 2.5, parts: [{ type: 'mcq', count: 20, options: 4, perCol: 10, rh: 6.2 }, { type: 'match', count: 8, options: 9, perCol: 8 }, { type: 'tf', count: 8, perCol: 4, join: true }] } };
  const res = await p.evaluate(async (SPECS) => {
    if (!window.html2canvas) await new Promise(r => { const s = document.createElement('script'); s.src = 'vendor/html2canvas.min.js'; s.onload = r; document.head.appendChild(s); });
    const host = document.createElement('div'); host.style.cssText = 'position:absolute;left:-4000px;top:0'; document.body.appendChild(host); const out = {};
    for (const k in SPECS) { const spec = SPECS[k], L = DinaOMR.layout(spec), qs = L.qs; const fill = qs.map((Q, q) => Q.teacher ? (q % Q.n) : (q * 7 + 3) % Q.n);
      host.innerHTML = `<style>${DinaOMR.PAGE_CSS}</style>` + DinaOMR.sheetHTML({ spec, idx: 5, model: 0, modelName: 'A', name: 'طالب', cls: 'ف', fill, title: 'اختبار', sub: 'مادة', nid: '1234567890', noLogo: true });
      const pg = host.querySelector('.omr-page'); const cv = await html2canvas(pg, { scale: 2, backgroundColor: '#fff', logging: false });
      // مسح مائل: دوران ٢° مع ضجيج وإضاءة غير متساوية
      const sk = document.createElement('canvas'); sk.width = cv.width; sk.height = cv.height; const x = sk.getContext('2d'); x.fillStyle = '#eee'; x.fillRect(0, 0, sk.width, sk.height); x.translate(sk.width / 2, sk.height / 2); x.rotate(2 * Math.PI / 180); x.drawImage(cv, -cv.width / 2, -cv.height / 2); x.setTransform(1, 0, 0, 1, 0, 0);
      const g = x.createLinearGradient(0, 0, sk.width, 0); g.addColorStop(0, 'rgba(0,0,0,.10)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, sk.width, sk.height);
      const rd0 = DinaOMR.readCanvas(cv), rd1 = DinaOMR.readCanvas(sk); const bad = r => { if (!r.ok) return -1; const a = r.read(spec).ans; return fill.reduce((s, f, q) => s + (a[q] === f ? 0 : 1), 0); };
      out[k] = { overflow: L.overflow, used: L.used, n: fill.length, bad0: bad(rd0), bad1: bad(rd1), seps: L.seps.length, joinFail: L.heads.some(h => h.joinFail), png: cv.toDataURL('image/png') }; }
    return out; }, SPECS);
  for (const k in res) { const r = res[k]; fs.writeFileSync(path.join(__dirname, 'p310', `sheet_${k}.png`), Buffer.from(r.png.split(',')[1], 'base64'));
    ok(!r.overflow, `${k}: داخل الورقة (${r.used.toFixed(0)}مم)`); ok(r.bad0 === 0, `${k}: قراءة نظيفة مطابقة لـ${r.n} سؤالاً (أخطاء ${r.bad0})`); ok(r.bad1 === 0, `${k}: قراءة مسح مائل ٢° مع ظل مطابقة (أخطاء ${r.bad1})`);
    if (/sep|mixed|vert|en/.test(k)) ok(r.seps > 0, `${k}: رُسمت ${r.seps} فواصل`); if (/join/.test(k)) ok(!r.joinFail, k); }
  ok(res.sepLine.seps > 0 && res.base.seps === 0, 'الإعداد الافتراضي بلا فواصل (الأوراق القديمة كما هي)');
  ok(errs.length === 0, 'بلا أخطاء JS ' + errs.join('|'));
  await b.close(); process.exit(fail ? 1 : 0);
})();
