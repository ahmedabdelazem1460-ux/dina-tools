// تشويش الكود المنشور (يعمل في النشر الآلي فقط — لا يغيّر المصادر في المستودع)
// الاستخدام: npm i --no-save javascript-obfuscator@4.1.1 && node build/protect.js
// يحذف التعليقات ويغيّر أسماء المتغيرات الداخلية ويخفي النصوص في جدول مشفّر.
// لكل ملف بادئة أسماء خاصة حتى لا تتصادم الملفات المحمّلة في الصفحة نفسها.
// الأسماء العامة (window.APP وVIEWS والدوال المشتركة بين الملفات) تبقى كما هي حتى لا يتعطل شيء.
// للإيقاف المؤقت: متغير المستودع PROTECT=off في GitHub (Settings ← Variables).
const fs = require('fs'), path = require('path');
const JO = require('javascript-obfuscator');
const ROOT = path.resolve(__dirname, '..');
const FILES = ['dist/platform.js', 'api.js', 'demo.js', 'bellcore.js', 'export.js', 'live.js', 'omr.js', 'lang.js', 'tpl_consts.js',
  'gatekit.js', 'perfsub.js', 'pitems.js', 'libkit.js', 'scales.js', 'wbtools.js', 'lijan3d.js', 'brand.js', 'tools/tool-brand.js'];
const OPTS = {
  compact: true, simplify: true, target: 'browser', seed: 1460,
  identifierNamesGenerator: 'mangled-shuffled', renameGlobals: false, renameProperties: false, transformObjectKeys: false,
  stringArray: true, stringArrayThreshold: 0.5, stringArrayEncoding: ['base64'], stringArrayRotate: true, stringArrayShuffle: true,
  stringArrayIndexShift: false, stringArrayWrappersCount: 0,
  splitStrings: false, numbersToExpressions: false, controlFlowFlattening: false, deadCodeInjection: false,
  selfDefending: false, debugProtection: false, disableConsoleOutput: false, unicodeEscapeSequence: false, sourceMap: false
};
const BANNER = '/* جميع الحقوق محفوظة. يُمنع النسخ أو إعادة الاستخدام دون إذن. */\n';
if ((process.env.PROTECT || '').toLowerCase() === 'off') { console.log('protect: off'); process.exit(0); }
let n = 0, before = 0, after = 0;
for (const [i, f] of FILES.entries()) {
  const p = path.join(ROOT, f);
  if (!fs.existsSync(p)) continue;
  const src = fs.readFileSync(p, 'utf8');
  const out = BANNER + JO.obfuscate(src, Object.assign({}, OPTS, { seed: OPTS.seed + i, identifiersPrefix: 'm' + i.toString(36) })).getObfuscatedCode();
  new Function(out); // يتوقف النشر إن كان الناتج غير صالح
  fs.writeFileSync(p, out);
  n++; before += src.length; after += out.length;
  console.log('protect:', f, src.length, '→', out.length);
}
console.log(`protect: ${n} files, ${before} → ${after} chars`);
