// mixstyles IVY growth frames: node tools/frxivyshot.mjs <outdir>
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
await page.goto(`http://localhost:${port}/index.html?sb=mixstyles&go=1&x=${Date.now()}`);
for (let w = 0; w < 1500; w++) { if (await page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.frx && JAX.frx.ready && JAX.frxIvy)).catch(() => false)) break; await new Promise(r => setTimeout(r, 1000)); }
await page.waitForTimeout(6000);
const H = await page.evaluate(() => { const Q = JAX.frx.houses[0]; return { x: Q.x + (Q.J.lo[0] + Q.J.hi[0]) / 2, z: Q.z + (Q.J.lo[2] + Q.J.hi[2]) / 2, lo: Q.J.lo, hi: Q.J.hi, hx: Q.x, hz: Q.z }; });
console.log('house', JSON.stringify(H));
const fx = H.hx + H.hi[0] + 3, fz = H.z;   /* in front of its +x face */
console.log('ivy', JSON.stringify(await page.evaluate(([x, z]) => JAX.frxIvy(x, z, { h: 12 }), [fx, fz])));
await page.evaluate(([x, z, H]) => { JAX.camHook = (cam, P) => { P.hp = 999; cam.position.set(x + 10, 6, z + 2); cam.lookAt(H.hx + H.hi[0], 5, z); cam.fov = 60; cam.updateProjectionMatrix(); }; }, [fx, fz, H]);
for (let k = 0; k < 9; k++) { await page.waitForTimeout(900); await page.screenshot({ path: path.join(out, 'i_' + k + '.png') }); }
await browser.close(); srv.kill();
