// يخدم ملفات المشروع للاختبارات من القرص مباشرة بدل خادم محلي: node -r ./_disk.js t70.js
const path = require('path'), fs = require('fs'), pw = require('playwright');
const ROOT = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.otf': 'font/otf', '.webmanifest': 'application/manifest+json', '.wasm': 'application/wasm', '.xlsx': 'application/octet-stream', '.docx': 'application/octet-stream', '.gz': 'application/gzip' };
async function serve(route) {
  const u = new URL(route.request().url()); let f = path.join(ROOT, decodeURIComponent(u.pathname));
  if (!f.startsWith(ROOT)) return route.abort();
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) return route.fulfill({ status: 404, body: 'not found' });
  return route.fulfill({ status: 200, body: fs.readFileSync(f), headers: { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' } });
}
const origLaunch = pw.chromium.launch.bind(pw.chromium);
pw.chromium.launch = async (...a) => {
  const b = await origLaunch(...a); const nc = b.newContext.bind(b);
  b.newContext = async (...o) => { const c = await nc(...o); await c.route('http://localhost:8766/**', serve); return c; };
  const np = b.newPage.bind(b);
  b.newPage = async (...o) => { const c = await b.newContext(...o); return c.newPage(); };
  return b;
};
