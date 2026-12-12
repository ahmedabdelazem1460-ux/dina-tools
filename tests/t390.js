// المكتبة: كتب الدراسات الإسلامية، كل الصفوف ١–١٢، الكتاب الرسمي للصفوف غير المتاحة، كتب المدرسة (jsdom: JSDOM=/مسار/jsdom node tests/t390.js)
const { JSDOM } = require(process.env.JSDOM || 'jsdom');
const fs = require('fs');
const code = fs.readFileSync(require('path').join(__dirname, '..', 'libkit.js'), 'utf8');
let bad = 0; const ok = (c, t, x) => { console.log((c ? '✓ ' : '✗ ') + t + (c || x === undefined ? '' : ' ' + JSON.stringify(x).slice(0, 300))); if (!c) bad++; };
function mk(cfg, db) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="app"></div></body></html>', { runScripts: 'outside-only', url: 'https://madarisera.com/library.html' });
  const w = dom.window; w.APP_CONFIG = { db: db || 'core' }; w.eval(code);
  w.LibKit.mount(w.document.getElementById('app'), { cfg, title: 'مكتبة مدارسيرا' });
  const $ = s => w.document.querySelector(s), click = s => $(s).dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  return { w, $, click, txt: () => $('[data-books]').textContent };
}
let t = mk({});
ok(t.$('.lk-stats').textContent.includes('٨١'), 'العدد ٨١ كتاباً', t.$('.lk-stats').textContent);
ok(t.w.document.querySelectorAll('[data-g]').length === 13, '١٢ صفاً + الكل');
ok(t.$('[data-s="islamic"]'), 'مادة الدراسات الإسلامية في الفلاتر');
ok(!t.$('[data-s="other"]'), 'لا «مواد أخرى» بلا كتب للمدرسة');
// فصل أول: الثانوي فقط بطاقات رسمية
let off = [...t.w.document.querySelectorAll('.lk-offg b')].map(e => e.textContent);
ok(off.join() === 'الأول الثانوي,الثاني الثانوي,الثالث الثانوي', 'ف١: الرسمي للثانوي فقط', off);
t.click('[data-sem="2"]');
off = [...t.w.document.querySelectorAll('.lk-offg b')].map(e => e.textContent);
ok(off.length === 6 && off[0] === 'الأول المتوسط', 'ف٢: الرسمي للمتوسط والثانوي', off);
t.click('[data-all]');
ok(t.w.document.querySelectorAll('.lk-card').length === 33, 'ف٢: ٣٣ كتاباً تفاعلياً', t.w.document.querySelectorAll('.lk-card').length);
t.click('[data-g="8"]');
ok(!t.$('.lk-card') && t.$('.lk-off') && t.$('.lk-off').textContent.includes('الكتاب الرسمي لهذا الصف') && !t.$('.lk-empty'), 'ف٢ الثاني المتوسط: بطاقة رسمية بدل «لا توجد»');
ok(t.$('.lk-offg a').getAttribute('href') === 'https://schools.madrasati.sa/', 'الرابط منصة مدرستي');
t.click('[data-g="4"]');
let names = [...t.w.document.querySelectorAll('.lk-card h4')].map(e => e.firstChild.textContent);
ok(names.includes('الدراسات الإسلامية') && names.length === 6, 'ف٢ الرابع: ٦ كتب منها الإسلامية', names);
let isl = [...t.w.document.querySelectorAll('.lk-card a.main')].map(a => a.href).find(h => h.includes('islamic'));
ok(isl === 'https://books.madarisera.com/islamic/grade4-s2/', 'رابط الإسلامية من نسخة المنصة', isl);
t.click('[data-sem="1"]'); t.click('[data-g="9"]');
names = [...t.w.document.querySelectorAll('.lk-card h4')].map(e => e.firstChild.textContent);
ok(names.includes('الدراسات الإسلامية') && names.length === 5, 'ف١ الثالث المتوسط: ٥ كتب', names);
// كتب المدرسة + إخفاء الرسمي
t = mk({ books: [{ id: 'a', t: 'الفيزياء ١-١', u: 'https://drive.google.com/x', s: 'other', g: 10, sem: 1 }, { id: 'b', t: 'سيئ', u: 'javascript:alert(1)', s: 'math', g: 7, sem: 2 }], show: { official: false } }, 'dina');
t.click('[data-g="10"]');
ok(t.$('.lk-card') && t.$('.lk-card').textContent.includes('الفيزياء ١-١') && !t.$('.lk-card img') && !t.$('[data-ios]'), 'كتاب المدرسة ظاهر بلا غلاف ولا تثبيت');
ok(t.$('[data-s="other"]'), '«مواد أخرى» تظهر مع كتاب المدرسة');
ok(!t.$('.lk-off'), 'الرسمي مخفي بالإعداد');
ok(t.w.document.querySelectorAll('[data-g]').length === 11, 'الصفوف بلا الرسمي = الموجود فقط (١٠ + الكل)', t.w.document.querySelectorAll('[data-g]').length);
ok(!t.w.document.body.innerHTML.includes('javascript:'), 'رابط غير آمن مرفوض');
ok(t.$('.lk-card a.main').href.startsWith('https://drive.google.com'), 'رابط كتاب المدرسة');
const d = mk({}, 'dina'); d.click('[data-sem="2"]'); d.click('[data-g="1"]');
const u = [...d.w.document.querySelectorAll('.lk-card a.main')].map(a => a.href).find(h => h.includes('islamic'));
ok(u === 'https://dina-books.madarisera.com/islamic/grade1-s2/', 'دينا: نسخة دينا', u);
console.log(bad ? 'FAIL ' + bad : 'ALL OK'); process.exit(bad ? 1 : 0);
