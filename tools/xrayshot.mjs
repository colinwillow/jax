// TOON ink X-RAY (look.js INK FX MASK) before / after: node tools/xrayshot.mjs <outdir> <city|jet>
// city: a blast in front of her (fire flash, then the puff cloud) with the mask OFF then ON; jet: the parked jet bike (?sb=jet), OFF / ON. + the post cost.
import { createRequire } from 'module';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const out = path.resolve(process.argv[2]); fs.mkdirSync(out, { recursive: true }); const kind = process.argv[3] || 'city';
const port = 9500 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const dev = { ...devices['iPhone 13'] }; delete dev.defaultBrowserType; const page = await (await browser.newContext(dev)).newPage(); page.on('pageerror', e => console.log('pageerror:', e.message));
await page.addInitScript(() => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); localStorage.setItem('jax.flt', 'TOON'); localStorage.setItem('jax.fltblend', '1'); localStorage.setItem('jax.flttout', '1'); } catch (e) {} });
await page.goto(`http://localhost:${port}/index.html?${kind === 'jet' ? 'sb=jet&' : ''}go=1&x=${Date.now()}`);
for (let w = 0; w < 1500; w++) { if (await page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold)).catch(() => false)) break; await new Promise(r => setTimeout(r, 1000)); }
await page.waitForTimeout(6000);
await page.evaluate(() => { for (const d of document.querySelectorAll('body div')) { const t = (d.textContent || '').trim(); if (/^SPIKE CATCHER|^BUILD \d+ · \d+ FPS/.test(t)) d.style.visibility = 'hidden'; } });
const bench = () => page.evaluate(() => new Promise(res => { const o = []; let k = 0; const go = () => { const B = { n: 6 }; JAX.KL.fltBench = B; const w = () => { if (B.ms != null) { o.push(B.ms); if (++k < 3) setTimeout(go, 200); else res(o.sort((a, b) => a - b)[1]); } else requestAnimationFrame(w); }; requestAnimationFrame(w); }; go(); }));
if (kind === 'city') {
  await page.evaluate(() => { JAX.camHook = (cam, P) => { window.__P = P; const a = P.yaw, s = Math.sin(a), c = Math.cos(a), p = P.pos; cam.position.set(p.x + c * 2.5, p.y + 3.2, p.z - s * 2.5); cam.lookAt(p.x + s * 9 + c * 2.5, p.y, p.z + c * 9 - s * 2.5); cam.fov = 55; cam.updateProjectionMatrix(); }; });
  await page.waitForTimeout(1500);
  for (const on of [false, true]) { await page.evaluate(on => { JAX.KL.inkfx.on = on; }, on); await page.waitForTimeout(800);
    await page.evaluate(() => { const P = window.__P, s = Math.sin(P.yaw), c = Math.cos(P.yaw); JAX.nature ? 0 : 0; window.__boom = [P.pos.x + s * 5.5 + c * 2.5, .3, P.pos.z + c * 5.5 - s * 2.5]; });
    await page.evaluate(() => { const b = window.__boom; try { JAX.boomAt ? JAX.boomAt(...b) : null; } catch (e) {} });
    const ok = await page.evaluate(() => { const b = window.__boom; try { if (JAX.camT && JAX.camT.boom) { JAX.camT.boom(b[0], b[1], b[2], 2.6); return 'camT.boom'; } } catch (e) {} return 'none'; });
    console.log('boom', ok); await page.waitForTimeout(250); await page.screenshot({ path: path.join(out, `fire_${on ? 'on' : 'off'}.png`) });
    await page.waitForTimeout(700); await page.screenshot({ path: path.join(out, `puff_${on ? 'on' : 'off'}.png`) });
    console.log(on ? 'ON' : 'OFF', 'post ms', (await bench()).toFixed(1)); await page.waitForTimeout(3000); } }
else { await page.evaluate(() => { JAX.camHook = (cam, P) => { const J = JAX.scene.getObjectByName('jet'); const p = J ? J.position : P.pos; cam.position.set(p.x + 3.2, p.y + 2.2, p.z + 3.6); cam.lookAt(p.x, p.y + .3, p.z); cam.fov = 50; cam.updateProjectionMatrix(); }; });
  console.log('jet', await page.evaluate(() => { const J = JAX.scene.getObjectByName('jet'); return J ? J.position.toArray().map(v => +v.toFixed(1)) : null; }));
  for (const on of [false, true]) { await page.evaluate(on => { JAX.KL.inkfx.on = on; }, on); await page.waitForTimeout(2000); await page.screenshot({ path: path.join(out, `jet_${on ? 'on' : 'off'}.png`) }); console.log(on ? 'ON' : 'OFF', 'post ms', (await bench()).toFixed(1)); } }
await browser.close(); srv.kill();
