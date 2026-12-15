// CUBE PAINT frames, headless: node tools/cpshot.mjs <outdir>
// Boots ?sb=cubepaint, STARTs (her + 3 bots), lets them paint, then shoots: board (the cube from above-corner), loop_a / loop_b (a ring painted on a side face, then the
// enclosure flips its inside), locked (that face filled: the LOCK frame), see_on / see_off (the far faces through the glassy cube), her (the game camera). Prints stat().
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { spawn } from 'child_process'; import path from 'path'; import fs from 'fs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const out = path.resolve(process.argv[2] || '.'); fs.mkdirSync(out, { recursive: true });
const port = 9400 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const errs = []; page.on('pageerror', e => { errs.push(e.message); console.log('pageerror:', e.message); });
await page.addInitScript(() => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); localStorage.setItem('jax.cpsee', '1'); } catch (e) {} });
await page.goto(`http://localhost:${port}/index.html?go=1&noacct&sb=cubepaint&x=${Date.now()}`);
await page.waitForFunction(() => window.JAX && JAX.cp && JAX.cp.CP.placed && window.LOADDONE && !document.getElementById('load'), null, { timeout: 600000, polling: 500 });
await page.waitForTimeout(4000);
const pr0 = await page.evaluate(() => (JAX.renderer.info.programs || []).length);
await page.evaluate(() => JAX.cp.start());
const s0 = await page.evaluate(() => JAX.cp.stat());
await page.waitForTimeout(30000);
const s1 = await page.evaluate(() => JAX.cp.stat());
const pr1 = await page.evaluate(() => (JAX.renderer.info.programs || []).length);
await page.evaluate(() => { const st = document.createElement('style'); st.id = 'hidehud'; st.textContent = 'body > *:not(canvas) { visibility: hidden !important; }'; document.head.appendChild(st);
  const J = window.JAX, R = J.renderer, r0 = R.render.bind(R); window.__cam = null; window.__info = {};
  R.render = (sc, cam) => { if (window.__cam && cam === J.camera) { const [p, l, f] = window.__cam; cam.position.set(...p); cam.lookAt(...l); cam.fov = f; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }
    const r = r0(sc, cam); if (cam === J.camera) window.__info = { calls: R.info.render.calls, tris: R.info.render.triangles }; return r; }; });
const shot = async (n, hud) => { await page.evaluate(h => { const e = document.getElementById('hidehud'); if (e) e.disabled = !!h; }, hud); await page.waitForTimeout(1500); await page.screenshot({ path: path.join(out, n + '.png') }); return page.evaluate(() => window.__info); };
const res = {};
const C = await page.evaluate(() => JAX.cp.CP && [0, 300, 0]);
res.board = await (async () => { await page.evaluate(() => { window.__cam = [[58, 352, 66], [0, 300, 0], 50]; }); return shot('board', false); })();
// a LOOP on the +z face (index 4): a ring of MAGENTA round a 4 x 4 block, then the enclosure
await page.evaluate(() => { const f = 4; for (let i = 2; i <= 7; i++) for (const j of [2, 7]) { JAX.cp.set(f * 100 + j * 10 + i, 0); JAX.cp.set(f * 100 + i * 10 + j, 0); } window.__cam = [[0, 300, 70], [0, 300, 0], 45]; JAX.cp.see(false); });
res.loop_a = await shot('loop_a', false); res.grid_a = await page.evaluate(() => { const O = JAX.cp.CP.own, L = []; for (let j = 0; j < 10; j++) { let r = ''; for (let i = 0; i < 10; i++) r += '.MG'[O[(400 + j * 10 + i) * 4]]; L.push(r); } return L.join('|'); });
res.enc = await page.evaluate(() => { JAX.cp.enclose(0); return JAX.cp.stat().enc; }); res.loop_b = await shot('loop_b', false); res.grid_b = await page.evaluate(() => { const O = JAX.cp.CP.own, L = []; for (let j = 0; j < 10; j++) { let r = ''; for (let i = 0; i < 10; i++) r += '.MG'[O[(400 + j * 10 + i) * 4]]; L.push(r); } return L.join('|'); }); await page.evaluate(() => JAX.cp.see(true));
// LOCK: fill that face
await page.evaluate(() => { for (let q = 0; q < 100; q++) JAX.cp.set(400 + q, 0); }); await page.waitForTimeout(1500); res.locked = await shot('locked', true);
// SEE-THROUGH: from the +x side, the far faces through the body
await page.evaluate(() => { window.__cam = [[62, 318, 24], [0, 300, 0], 52]; JAX.cp.see(true); }); res.see_on = await shot('see_on', false);
await page.evaluate(() => { JAX.cp.see(false); }); res.see_off = await shot('see_off', false); await page.evaluate(() => JAX.cp.see(true));
await page.evaluate(() => { window.__cam = null; }); res.her = await shot('her', true);
const st = await page.evaluate(() => JAX.cp.stat());
console.log(JSON.stringify({ s0, s1, st, res, pr0, pr1, programs: await page.evaluate(() => (JAX.renderer.info.programs || []).length), errors: errs.slice(0, 5) }, null, 1));
await browser.close(); srv.kill();
