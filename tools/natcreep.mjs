// BACK TO NATURE CREEPERS: node tools/natcreep.mjs <outdir> -- plant beside a building, frames of the 3-D creepers climbing it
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
const her = await page.evaluate(() => new Promise(res => { JAX.camHook = (cam, P) => { window.__her = { x: P.pos.x, z: P.pos.z }; }; setTimeout(() => { JAX.camHook = null; res(window.__her); }, 400); }));
const b = await page.evaluate(h => JAX.nature.bld(h.x, h.z), her); console.log('bld', JSON.stringify(b));
const a = Math.atan2(her.z - b.z, her.x - b.x);
const p = await page.evaluate(([b, a]) => { for (let r = 3; r < 30; r += .5) { const x = b.x + Math.cos(a) * r, z = b.z + Math.sin(a) * r; if (JAX.nature.clear(x, z)) return { x: x + Math.cos(a) * 3, z: z + Math.sin(a) * 3 }; } return null; }, [b, a]);
console.log('spot', JSON.stringify(p));
await page.evaluate(() => { JAX.nature.NAT.grow = +(window.__G || 5); });
await page.evaluate(([p, k]) => JAX.nature.plant(p.x, p.z, k), [p, process.env.KIND || 'MEADOW']);
const side = +(process.env.SIDE || 1.3);
const cv = { at: { x: p.x, y: 0, z: p.z }, d: +(process.env.CD || 11), h: +(process.env.CH || 6.5), ly: .8, ahead: 0, fov: 62, lk: +(process.env.LK || .7) };
await page.evaluate(([p, b, side, cv]) => { const a = Math.atan2(b.z - p.z, b.x - p.x) + side, cx = p.x - Math.cos(a) * cv.d, cz = p.z - Math.sin(a) * cv.d;
  JAX.camHook = (cam, P) => { cam.position.set(cx, cv.h, cz); cam.lookAt(p.x + (b.x - p.x) * cv.lk, cv.ly, p.z + (b.z - p.z) * cv.lk); cam.fov = cv.fov; cam.updateProjectionMatrix(); }; }, [p, b, side, cv]);
for (const [tt, n] of [[1.2, 'c1'], [2.4, 'c2'], [5, 'c3']]) { if (n === 'c3') await page.evaluate(([p, b]) => { JAX.camHook = (cam) => { cam.position.set(p.x - (b.x - p.x) * .3, 17, p.z - (b.z - p.z) * .3 + 6); cam.lookAt(p.x, 0, p.z); cam.fov = 70; cam.updateProjectionMatrix(); }; }, [p, b]); for (let w = 0; w < 160 && !(await page.evaluate(m => { const T = JAX.nature.NAT.trees.at(-1); return T && T.t > m; }, tt)); w++) await page.waitForTimeout(250); await shot(n); console.log('climbs [walls, over]', JSON.stringify(await page.evaluate(() => JAX.nature.NAT.trees.at(-1).cl))); }
await browser.close(); srv.kill();
