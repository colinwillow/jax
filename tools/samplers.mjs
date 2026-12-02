// tools/samplers.mjs -- `node tools/samplers.mjs [query ...]`: load the game headless (city, then each ?query given, default 'zone=cube'), play, and list
// every compiled shader program's sampler count (JAX.samplerAudit). FAILS (exit 1) if any program uses more than 16 -- iOS's texture-unit limit (build 481:
// the ground material went over it and failed to link on iPhones only; the headless GPU allows 32, so the game itself never errors here). Over 13 warns.
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.wasm': 'application/wasm', '.css': 'text/css' };
const queries = ['', ...(process.argv.slice(2).length ? process.argv.slice(2) : ['zone=cube'])];
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let worst = 0;
for (const q of queries) {
  const page = await browser.newPage({ viewport: { width: 844, height: 390 } });
  await page.route('http://game.local/**', r => { const u = new URL(r.request().url()); let p = decodeURIComponent(u.pathname); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ status: 200, body: fs.readFileSync(f), headers: { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' } }); });
  page.on('pageerror', e => console.log('pageerror:', e.message));
  await page.goto('http://game.local/?' + (q ? q + '&' : '') + 'x=' + Date.now());
  await page.waitForFunction(() => window.JAX && window.JAX.model && window.JAX.samplerAudit, null, { timeout: 240000 });
  await page.waitForTimeout(1500); await page.evaluate(() => window.JAX.play()); await page.waitForTimeout(15000);
  const a = await page.evaluate(() => window.JAX.samplerAudit());
  const top = a.slice(0, 6); worst = Math.max(worst, a[0] ? a[0].n : 0);
  console.log(`[${q || 'city'}] ${a.length} programs; most samplers: ` + top.map(x => `${x.n} ${x.name}`).join(' | '));
  for (const x of a.filter(x => x.n > 13)) console.log(`  ${x.n > 16 ? 'OVER 16' : 'warn >13'}: ${x.name} -> ${x.names.join(', ')}`);
  await page.close();
}
await browser.close();
if (worst > 16) { console.log('samplers: FAIL -- a program uses more than 16 texture units (iOS will not link it)'); process.exit(1); }
console.log('samplers: ok (worst ' + worst + ')');
