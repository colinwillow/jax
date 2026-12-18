// TUNNELS plant bomb frames (before / after the leaf fix): node tools/nattunnel.mjs <outdir>
import { createRequire } from 'module';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const out = path.resolve(process.argv[2]); fs.mkdirSync(out, { recursive: true });
const port = 9600 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const dev = { ...devices['iPhone 13'] }; delete dev.defaultBrowserType; const page = await (await browser.newContext(dev)).newPage();
page.on('pageerror', e => console.log('pageerror:', e.message)); page.on('console', m => { if (/nature/i.test(m.text())) console.log('console:', m.text().slice(0, 300)); });
await page.addInitScript(() => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); localStorage.setItem('jax.flt', 'OFF'); } catch (e) {} });
await page.goto(`http://localhost:${port}/index.html?sb=tunnel&go=1&x=${Date.now()}`);
for (let w = 0; w < 1500; w++) { if (await page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.nature && JAX.nature.pop)).catch(() => false)) break; await new Promise(r => setTimeout(r, 1000)); }
await page.waitForTimeout(8000);
await page.evaluate(() => { for (const d of document.querySelectorAll('body div')) { const t = (d.textContent || '').trim(); if (/^SPIKE CATCHER|^BUILD \d+ · \d+ FPS/.test(t)) d.style.visibility = 'hidden'; } });
const her = await page.evaluate(() => new Promise(res => { let n = 0; JAX.camHook = (cam, P) => { P.hp = 999; if (n++ < 20) { P.pos.set(0, 0, -69.4); P.vel.set(0, 0, 0); P.yaw = 0; } window.__her = { x: P.pos.x, y: P.pos.y, z: P.pos.z, yaw: P.yaw }; }; setTimeout(() => res(window.__her), 900); }));   /* the same spot as the before run */
const s = Math.sin(her.yaw), c = Math.cos(her.yaw), px = her.x + s * 4, pz = her.z + c * 4; console.log('her', JSON.stringify(her));
await page.evaluate(([x, y, z]) => JAX.nature.pop(x, y, z), [px, her.y, pz]);
await page.evaluate(([h, s, c]) => { JAX.camHook = (cam, P) => { P.hp = 999; cam.position.set(h.x - s * 3.2, h.y + 2.2, h.z - c * 3.2); cam.lookAt(h.x + s * 6, h.y + 1.4, h.z + c * 6); cam.fov = 64; cam.updateProjectionMatrix(); }; }, [her, s, c]);
for (const [w, n] of (process.env.LONG ? [[9000, 't1'], [22000, 't2'], [22000, 't3']] : [[9000, 't1'], [14000, 't2'], [16000, 't3']])) { await page.waitForTimeout(w); await page.screenshot({ path: path.join(out, n + '.png') }); console.log(n, JSON.stringify(await page.evaluate(() => { const R = JAX.renderer.info.render; return { calls: R.calls, tris: R.triangles, spots: JAX.nature.spots ? JAX.nature.spots() : null }; }))); }
console.log('err', await page.evaluate(() => JAX.nature.NAT.err));
await browser.close(); srv.kill();
