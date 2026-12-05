// أبعاد الورقة والفواصل: تطابق الأوراق القديمة + قراءة آلية مطابقة لكل خيار — node t310.js
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'); let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
const BASE = process.env.BASE || 'file://' + path.resolve(__dirname, '..') + '/';
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(BASE + 'index.html?demo=1'); await p.click('[data-demo="a.abdelazim@dinaschool.com"]'); await p.waitForTimeout(2200);
  const mk = (x, parts) => ({ lang: 'ar', sep: 'line', parts: parts || [{ type: 'mcq', count: 20, options: 4, perCol: 10 }], x });
  const QT = Array.from({ length: 20 }, (_, i) => ({ b: 'ما هو ناتج العملية الحسابية رقم ' + (i + 1) + ' في الدرس المقرر على الطلاب هذا الأسبوع؟', o: ['أولاً', 'ثانياً', 'ثالثاً', 'رابعاً'] }));
  const SPECS = {
    hand: mk({ hand: true, seat: true, grader: true }), rev: mk({ hand: true, seat: true, grader: true, rev: true, seatN: 6 }),
    notes: mk({ grader: true, notes: { on: true } }), qt: mk({ qt: QT, grader: true }), qtNotes: mk({ qt: QT, hand: true, seat: true, grader: true, notes: { on: true } }),
    side: mk({ qt: QT, grader: true, notes: { on: true, pos: 'side' } }), qt3: mk({ qt: QT, qtCols: 3, qtFs: 7, grader: true }),
    en: { lang: 'en', sep: 'line', parts: [{ type: 'mcq', count: 20, options: 4, perCol: 10 }], x: { hand: true, seat: true, grader: true, qt: QT.map(q => ({ b: 'Question text number ' + q.b.length + ' about the lesson?', o: ['one', 'two', 'three', 'four'] })), notes: { on: true } } },
    htop: mk({ hand: true, handPos: 'top', seat: true, grader: true, gW: 70 }), htopRev: mk({ hand: true, handPos: 'top', grader: true, rev: true, notes: { on: true } }),
    enTop: { lang: 'en', sep: 'line', parts: [{ type: 'mcq', count: 20, options: 4, perCol: 10 }], x: { hand: true, handPos: 'top', seat: true, grader: true, rev: true } },
    gCenter: mk({ grader: true, graderPos: 'center', gW: 90, gH: 20 }), gFull: mk({ grader: true, graderPos: 'full', hand: true }), gStart: mk({ grader: true, graderPos: 'start' }),
    full: mk({ hand: true, seat: true, grader: true, rev: true, notes: { on: true } }, [{ type: 'mcq', count: 60, options: 4, perCol: 20 }, { type: 'tf', count: 10, options: 2, perCol: 5 }])
  };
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
      out[k] = { overflow: L.overflow, used: L.used, n: fill.length, bad0: bad(rd0), bad1: bad(rd1), seps: L.seps.length, joinFail: L.heads.some(h => h.joinFail), png: cv.toDataURL('image/png'), plan: (() => { const pl = DinaOMR.xplan(spec); return { miss: pl.miss, strips: pl.strips.length, qt: pl.qt && [pl.qt.cols, pl.qt.fs, pl.qt.over], nt: !!pl.nt, free: pl.free }; })() }; }
    return out; }, SPECS);
  for (const k in res) { const r = res[k]; fs.writeFileSync(path.join(__dirname, 'p310', `x_${k}.png`), Buffer.from(r.png.split(',')[1], 'base64'));
    ok(!r.overflow, `${k}: داخل الورقة (${r.used.toFixed(0)}مم)`); ok(r.bad0 === 0, `${k}: قراءة نظيفة مطابقة لـ${r.n} سؤالاً (أخطاء ${r.bad0})`); ok(r.bad1 === 0, `${k}: قراءة مسح مائل ٢° مع ظل مطابقة (أخطاء ${r.bad1})`);
    if (/sep|mixed|vert|en/.test(k)) ok(r.seps > 0, `${k}: رُسمت ${r.seps} فواصل`); if (/join/.test(k)) ok(!r.joinFail, k); }
  ok(errs.length === 0, 'بلا أخطاء JS ' + errs.join('|'));
  await b.close(); process.exit(fail ? 1 : 0);
})();
