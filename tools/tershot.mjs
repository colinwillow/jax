// TERRITORY frames, headless: node tools/tershot.mjs <outdir> [tag] [--start=1] [--w=390 --h=844]
// Boots ?sb=territory, waits until it is in play with the board built, optionally presses START (bots spawn), then pins the camera for: top (high over the
// centre, the whole plus), arm (over her arm looking at the centre), her (her height at her base), chase (the game's own camera). Prints draws / tris per view,
// the shader programs compiled after the first frame in play, and JAX.ter.stat().
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { spawn } from 'child_process'; import path from 'path'; import fs from 'fs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const arg = (k, d) => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.split('=')[1] : d; };
const out = path.resolve(process.argv[2] || '.'), tag = (process.argv[3] && !process.argv[3].startsWith('--')) ? process.argv[3] : 'x'; fs.mkdirSync(out, { recursive: true });
const port = 9800 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: +arg('w', 390), height: +arg('h', 844) } });
const errs = []; page.on('pageerror', e => { errs.push(e.message); console.log('pageerror:', e.message); });
await page.addInitScript(() => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); } catch (e) {} });
await page.goto(`http://localhost:${port}/index.html?go=1&noacct&sb=territory&x=${Date.now()}`);
await page.waitForFunction(() => window.JAX && JAX.ter && JAX.ter.TER.built && JAX.ter.TER.placed && window.LOADDONE && !document.getElementById('load'), null, { timeout: 600000, polling: 500 });
await page.waitForTimeout(6000);
const pr0 = await page.evaluate(() => (JAX.renderer.info.programs || []).length);
if (arg('start', '1') === '1') { await page.evaluate(() => JAX.ter.start()); await page.waitForTimeout(8000); }
if (arg('nowall', '0') === '1') await page.evaluate(() => { JAX.ter.TER.wall.visible = false; });
if (arg('paint', '0') === '1') await page.evaluate(() => { const T = JAX.ter; for (let i = 0; i < 28; i++) for (let j = 0; j < 28; j++) if ((i * 7 + j * 3) % 5 === 0) T.set(i, j, (i + j) % 4); });
await page.evaluate(() => { const st = document.createElement('style'); st.id = 'hidehud'; st.textContent = 'body > *:not(canvas) { visibility: hidden !important; }'; document.head.appendChild(st);
  const J = window.JAX, R = J.renderer, r0 = R.render.bind(R); window.__cam = null; window.__info = {};
  R.render = (sc, cam) => { if (window.__cam && cam === J.camera) { const [p, l, f] = window.__cam; cam.position.set(...p); cam.lookAt(...l); if (f) { cam.fov = f; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(); } const r = r0(sc, cam); if (cam === J.camera) window.__info = { calls: R.info.render.calls, tris: R.info.render.triangles }; return r; }; });
const res = [];
for (const v of ['top', 'arm', 'her', 'chase', 'hud']) {
  await page.evaluate(v => { const T = JAX.ter.TER, cx = T.C[0] * 32, cz = T.C[1] * 32, P = JAX.player || (window.player);
    const hh = document.getElementById('hidehud'); if (hh) hh.disabled = v === 'hud';
    window.__cam = v === 'top' ? [[cx, 230, cz + 40], [cx, 0, cz], 60] : v === 'arm' ? [[cx, 38, cz + 150], [cx, 0, cz + 10], 70] : v === 'her' ? [[cx + 3, 1.7, cz + 84], [cx, 1.2, cz + 40], 75] : null; }, v);
  await page.waitForTimeout(3000); const f = path.join(out, `ter_${tag}_${v}.png`); await page.screenshot({ path: f });
  res.push({ v, f: path.basename(f), ...(await page.evaluate(() => window.__info)) }); }
const st = await page.evaluate(() => ({ ter: JAX.ter.stat(), programsAfterPlay: (JAX.renderer.info.programs || []).length }));
console.log(JSON.stringify({ res, ...st, programs0: pr0, errors: errs.slice(0, 5) }, null, 1));
await browser.close(); srv.kill();
