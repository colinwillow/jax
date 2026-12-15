// CUBE PAINT 3-D map frames, headless: node tools/cpmapshot.mjs <outdir> -- the map at rest, mid-drag (the trackball), eased back
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright'); import { spawn } from 'child_process';
const out = (process.argv[2] || '.') + '/', port = 9300 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }); const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.addInitScript(() => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); } catch (e) {} });
await p.goto(`http://localhost:${port}/index.html?go=1&noacct&sb=cubepaint`);
await p.waitForFunction(() => window.JAX && JAX.cp && JAX.cp.CP.placed && window.LOADDONE && !document.getElementById('load'), null, { timeout: 600000, polling: 500 });
await p.evaluate(() => { JAX.cp.start(); for (let q = 0; q < 100; q++) JAX.cp.set(400 + q, 0); for (let q = 0; q < 40; q++) JAX.cp.set(100 + q * 2, 1); }); await p.waitForTimeout(20000);
const el = await p.$('canvas[style*="border-radius: 50%"]'); const hit = await p.evaluate(() => { const c = [...document.querySelectorAll('canvas')].find(x => x.style.borderRadius === '50%'), r = c.getBoundingClientRect(), e = document.elementFromPoint(r.left + 40, r.top + 64); return e === c ? 'map' : (e && (e.id || e.tagName)); }); const box = await el.boundingBox(); await el.screenshot({ path: out + 'map3d_rest.png' });
const cam0 = await p.evaluate(() => JAX.camera.quaternion.toArray().map(v => +v.toFixed(3)));
await p.mouse.move(box.x + 30, box.y + 64); await p.mouse.down(); for (let k = 1; k <= 8; k++) { await p.mouse.move(box.x + 30 + k * 8, box.y + 64 + k * 1); await p.waitForTimeout(40); } await p.mouse.up(); await p.waitForTimeout(400);
await el.screenshot({ path: out + 'map3d_drag.png' }); const cam1 = await p.evaluate(() => JAX.camera.quaternion.toArray().map(v => +v.toFixed(3)));
await p.waitForTimeout(9000); await el.screenshot({ path: out + 'map3d_back.png' });
console.log(JSON.stringify({ hit, box, cam0, cam1, off: await p.evaluate(() => JAX.cp.CPM.off.toArray().map(v => +v.toFixed(3))), errs })); await b.close(); srv.kill();
