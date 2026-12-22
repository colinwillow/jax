// ONE GAME PAGE KEPT OPEN (a load costs ~95 s headless): node tools/live/page.mjs <repo root> <port> (prints READY); then POST a script body to http://localhost:<port>/__ev (runs INSIDE the game's module scope, returns JSON) or a file path to /__shot
import { createRequire } from 'module'; import http from 'http'; import fs from 'fs'; import path from 'path';
const { chromium, devices } = createRequire(import.meta.url)('playwright'); const root = process.argv[2], port = +process.argv[3];
const last = fs.readFileSync(root + '/src/PARTS.txt', 'utf8').trim().split(/\s+/).pop() + '.js';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm' };
let page; const srv = http.createServer(async (q, r) => { const u = decodeURIComponent(q.url.split('?')[0]);
  if (u === '/__ev') { let b = ''; for await (const c of q) b += c; try { const v = await page.evaluate(async s => { const f = window.__ev('(async () => {' + s + '\n})()'); return await f; }, b); r.end(JSON.stringify(v ?? null)); } catch (e) { r.end('ERR ' + e.message.slice(0, 1500)); } return; }
  if (u === '/__shot') { let b = ''; for await (const c of q) b += c; try { await page.screenshot({ path: b, timeout: 90000 }); r.end('ok'); } catch (e) { r.end('ERR ' + e.message.slice(0, 300)); } return; }
  const f = path.join(root, u === '/' ? 'index.html' : u); fs.readFile(f, (e, d) => { if (e) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', types[path.extname(f)] || 'application/octet-stream'); if (path.basename(f) === path.basename(last)) d = Buffer.concat([d, Buffer.from('\n;window.__ev = s => eval(s);\n')]); r.end(d); }); }).listen(port);
const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] }); const dev = { ...devices['iPhone 13 landscape'], deviceScaleFactor: 1 }; delete dev.defaultBrowserType;
page = await (await br.newContext(dev)).newPage(); page.setDefaultTimeout(0); page.on('pageerror', e => console.log('pageerror', e.message));
await page.addInitScript(e => { const S = { 'jax.alive': 'ok', 'jax.crashes': '0', 'jax.flt': 'TOON+CRT', 'jax.fltcurve': '0', 'jax.fltcurvea': '0', 'jax.memmode': 'LOW', 'jax.rdlook': 'GAME', 'jax.rdnight': '0' }; for (const k in S) try { localStorage.setItem(k, S[k]); } catch (x) {} });
await page.goto(`http://localhost:${port}/index.html?sb=drive&go=1`);
for (let w = 0; w < 300; w++) { if (await page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.roads && JAX.roads.RD.built)).catch(() => false)) break; await new Promise(r => setTimeout(r, 1000)); }
await page.waitForTimeout(3000); await page.addStyleTag({ content: 'body * { visibility: hidden !important; } canvas { visibility: visible !important; }' }); console.log('READY', await page.evaluate(() => typeof window.__ev));
