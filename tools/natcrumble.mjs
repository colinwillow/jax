// BUILDING CRUMBLE (restorative, no blast): node tools/natcrumble.mjs <outdir>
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
await page.goto(`http://localhost:${port}/index.html?sb=nature&go=1&x=${Date.now()}`);
for (let w = 0; w < 1500; w++) { if (await page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.nature && JAX.nature.NAT.placed)).catch(() => false)) break; await new Promise(r => setTimeout(r, 1000)); }
await page.waitForTimeout(6000);
await page.evaluate(() => { for (const d of document.querySelectorAll('body div')) { const t = (d.textContent || '').trim(); if (/^SPIKE CATCHER|^BUILD \d+ · \d+ FPS/.test(t)) d.style.visibility = 'hidden'; } });
const cam = (o) => page.evaluate(o => { JAX.camHook = (cam, P) => { const a = P.yaw + (o.yaw || 0), s = Math.sin(a), c = Math.cos(a), p = o.at || P.pos; cam.position.set(p.x - s * o.d, p.y + o.h, p.z - c * o.d); cam.lookAt(p.x + s * (o.ahead || 6), p.y + (o.ly || 2), p.z + c * (o.ahead || 6)); cam.fov = o.fov || 60; cam.updateProjectionMatrix(); }; }, o);
const shot = async n => { await page.waitForTimeout(400); await page.screenshot({ path: path.join(out, n + '.png') }); await stat(n); };
const stat = async n => { const s = await page.evaluate(() => { const N = JAX.nature.NAT, R = JAX.renderer.info.render; return { calls: R.calls, tris: R.triangles, clouds: N.clN, trees: N.trees.length, have: N.have, seeds: N.seeds.length, level: N.level, time: N.trees.length, err: N.err }; }); console.log(n, JSON.stringify(s)); };
const her = await page.evaluate(() => new Promise(res => { JAX.camHook = (cam, P) => { P.hp = 999; window.__her = { x: P.pos.x, z: P.pos.z }; }; setTimeout(() => res(window.__her), 400); }));
const b = await page.evaluate(h => JAX.nature.bld(h.x, h.z), her); console.log('bld', JSON.stringify(b));
const ux = her.x - b.x, uz = her.z - b.z, ul = Math.hypot(ux, uz) || 1;
await page.evaluate(([b, ux, uz]) => { JAX.camHook = (cam, P) => { P.hp = 999; cam.position.set(b.x + ux * 13, 6, b.z + uz * 13); cam.lookAt(b.x, 3, b.z); cam.fov = 60; cam.updateProjectionMatrix(); }; }, [b, ux / ul, uz / ul]);
await page.evaluate(() => { JAX.nature.NAT.slow = 1; }); await page.waitForTimeout(800); await shot('c0');
await page.evaluate(([b, ux, uz]) => JAX.nature.pop(b.x + ux * 1.2, 0, b.z + uz * 1.2), [b, ux / ul, uz / ul]);
const T0 = Date.now(); let f = 0;
for (const [ms, n] of [[3000, 'c1'], [7000, 'c2'], [11000, 'c3'], [14000, 'c4'], [24000, 'c5']]) { while (Date.now() - T0 < ms) { if (process.env.CLIP) await page.screenshot({ path: path.join(out, 'clip_' + String(f++).padStart(3, '0') + '.png') }); else await page.waitForTimeout(200); } await shot(n); console.log(n, JSON.stringify(await page.evaluate(() => JAX.nature.strg()))); }
console.log('err', await page.evaluate(() => JAX.nature.NAT.err));
await browser.close(); srv.kill();
