// BACK TO NATURE CLOUDS: node tools/natcloud.mjs <outdir> -- sky from the ground, from jet height, from inside the scud (env FLT = filter, default the fresh-browser look)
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
await page.addInitScript((FLTV) => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); if (FLTV) localStorage.setItem('jax.flt', FLTV); } catch (e) {} }, process.env.FLT || '');
await page.goto(`http://localhost:${port}/index.html?sb=nature&go=1&x=${Date.now()}`);
for (let w = 0; w < 1500; w++) { if (await page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.nature && JAX.nature.NAT.placed)).catch(() => false)) break; await new Promise(r => setTimeout(r, 1000)); }
await page.waitForTimeout(6000);
await page.evaluate(() => { for (const d of document.querySelectorAll('body div')) { const t = (d.textContent || '').trim(); if (/^SPIKE CATCHER|^BUILD \d+ · \d+ FPS/.test(t)) d.style.visibility = 'hidden'; } });
const cam = (o) => page.evaluate(o => { JAX.camHook = (cam, P) => { const a = P.yaw + (o.yaw || 0), s = Math.sin(a), c = Math.cos(a), p = o.at || P.pos; cam.position.set(p.x - s * o.d, p.y + o.h, p.z - c * o.d); cam.lookAt(p.x + s * (o.ahead || 6), p.y + (o.ly || 2), p.z + c * (o.ahead || 6)); cam.fov = o.fov || 60; cam.updateProjectionMatrix(); }; }, o);
const shot = async n => { await page.waitForTimeout(400); await page.screenshot({ path: path.join(out, n + '.png') }); await stat(n); };
const stat = async n => { const s = await page.evaluate(() => { const N = JAX.nature.NAT, R = JAX.renderer.info.render; return { calls: R.calls, tris: R.triangles, clouds: N.clN, trees: N.trees.length, have: N.have, seeds: N.seeds.length, level: N.level, time: N.trees.length, err: N.err }; }); console.log(n, JSON.stringify(s)); };
const her = await page.evaluate(() => new Promise(res => { JAX.camHook = (cam, P) => { window.__her = { x: P.pos.x, z: P.pos.z, yaw: P.yaw }; }; setTimeout(() => { JAX.camHook = null; res(window.__her); }, 400); }));
const view = (o) => page.evaluate(([h, o]) => { const s = Math.sin(h.yaw), c = Math.cos(h.yaw); JAX.camHook = (cam) => { cam.position.set(h.x - s * o.back, o.y, h.z - c * o.back); cam.lookAt(h.x + s * 40, o.y + o.look, h.z + c * 40); cam.fov = 66; cam.updateProjectionMatrix(); }; }, [her, o]);
for (const lv of (process.env.LV || '0,3').split(',').map(Number)) {
  await page.evaluate(lv => { JAX.nature.NAT.level = lv; }, lv); await page.waitForTimeout(5000);
  for (const [n, o] of [['ground', { back: 6, y: 3, look: 16 }], ['jet45', { back: 0, y: 45, look: 6 }], ['scud54', { back: 0, y: 54, look: 1 }], ['above', { back: 0, y: 100, look: -30 }]]) { await view(o); await page.waitForTimeout(1500); await shot(`L${lv}_${n}`); } }
await browser.close(); srv.kill();
