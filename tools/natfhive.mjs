// FLYING HIVE + a plant pod: node tools/natfhive.mjs <outdir> -- dropped into its open top, it sticks, the vines wrap + ride it, it falls quietly, a green patch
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
page.on('pageerror', e => console.log('pageerror stack:', (e.stack || '').split('\n').slice(0, 3).join(' | ')));
await page.goto(`http://localhost:${port}/index.html?sb=hive&go=1&x=${Date.now()}`);
for (let w = 0; w < 1500; w++) { if (await page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.nature && JAX.nature.fhives && JAX.nature.fhives().length)).catch(() => false)) break; await new Promise(r => setTimeout(r, 1000)); }
await page.waitForTimeout(5000);
await page.evaluate(() => { for (const d of document.querySelectorAll('body div')) { const t = (d.textContent || '').trim(); if (/^SPIKE CATCHER|^BUILD \d+ · \d+ FPS/.test(t)) d.style.visibility = 'hidden'; } });
const shot = async n => { await page.waitForTimeout(250); await page.screenshot({ path: path.join(out, n + '.png') }); console.log(n, JSON.stringify(await page.evaluate(() => { const R = JAX.renderer.info.render; return { calls: R.calls, tris: R.triangles, strg: JAX.nature.strg(), fh: JAX.nature.fhives().map(p => p.map(v => +v.toFixed(1))), spots: JAX.nature.spots ? JAX.nature.spots().length : null, err: JAX.nature.NAT.err }; }))); };
let F = (await page.evaluate(() => JAX.nature.fhives()))[0]; console.log('fhive', JSON.stringify(F));
await page.evaluate(() => { if (JAX.nature.NAT) JAX.nature.NAT.slow = 1; });
const cam = () => page.evaluate(f => { JAX.camHook = (cam, P) => { P.hp = 999; cam.position.set(f[0] + 14, 8, f[2] + 14); cam.lookAt(f[0], 5.5, f[2]); cam.fov = 62; cam.updateProjectionMatrix(); }; }, F);   /* fixed on THIS hive: it falls through the frame */
await cam(); await page.waitForTimeout(800); await shot('h0_hive');
await page.evaluate(f => JAX.nature.throwPod([f[0], f[1] + 5, f[2]], [0, -3, 0]), F);
await page.waitForTimeout(1800); await shot('h1_pod_caught');
for (const [w, n] of [[6000, 'h2_vines'], [7000, 'h3_strangled'], [6000, 'h4_falling'], [9000, 'h5_landed']]) { await page.waitForTimeout(w); await shot(n); }
console.log('end');
await browser.close(); srv.kill();
