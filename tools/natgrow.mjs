// GROWTH LOOK clip: node tools/natgrow.mjs <outdir> -- a tree tracing out (KIND, default TREE:OAK) frame by frame, then the ivy walking up the capture tower (seal)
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
const p = await page.evaluate(h => { const c = JAX.nature.clear; for (let r = 5; r < 40; r += 1.5) for (let a = 0; a < 6.28; a += .3) { const x = h.x + Math.cos(a) * r, z = h.z + Math.sin(a) * r; if (c(x, z) && c(x + 3, z) && c(x - 3, z) && c(x, z + 3) && c(x, z - 3) && c(x + 5, z) && c(x, z + 5)) return { x, z }; } return null; }, her);
await page.evaluate(() => { JAX.nature.NAT.grow = 9; });
console.log('plant', await page.evaluate(([p, k]) => JAX.nature.plant(p.x, p.z, k), [p, process.env.KIND || 'TREE:OAK']));
const dx = her.x - p.x, dz = her.z - p.z, dl = Math.hypot(dx, dz) || 1;
await page.evaluate(([p, ux, uz]) => { JAX.camHook = (cam, P) => { P.hp = 999; cam.position.set(p.x + ux * 14 - uz * 2, 10, p.z + uz * 14 + ux * 2); cam.lookAt(p.x, 3.8, p.z); cam.fov = 58; cam.updateProjectionMatrix(); }; }, [p, dx / dl, dz / dl]);
let f = 0; const T = () => page.evaluate(() => JAX.nature.NAT.trees.at(-1).t);
const SL = await page.evaluate(() => JAX.nature.NAT.grow * (JAX.nature.NAT.slow || 1) / 9); console.log('timescale', SL);
for (const tt0 of [1.5, 2.2, 2.9, 3.6, 4.3, 5, 5.7, 6.4, 7.1, 7.8, 8.6, 9.5, 11]) { const tt = tt0 * SL; for (let w = 0; w < 600 && (await T()) < tt; w++) await page.waitForTimeout(120); await page.screenshot({ path: path.join(out, 't_' + String(f++).padStart(2, '0') + '.png') }); console.log('t', tt); }
// the IVY on the capture tower: break it, clear the bots, seal it
const G = await page.evaluate(() => JAX.nature.cap());
if (G) { await page.evaluate(() => { const c = JAX.nature.cap(); JAX.nature.capHurt(c.hp - 5); });
  const gx = her.x - G.x, gz = her.z - G.z, gl = Math.hypot(gx, gz) || 1;
  await page.evaluate(([g, ux, uz]) => { JAX.camHook = (cam, P) => { P.hp = 999; cam.position.set(g.x + ux * 6.5 - uz * 1.5, 2.6, g.z + uz * 6.5 + ux * 1.5); cam.lookAt(g.x, 2, g.z); cam.fov = 56; cam.updateProjectionMatrix(); }; }, [G, gx / gl, gz / gl]);
  await page.evaluate(g => JAX.nature.pop(g.x + .5, g.y0, g.z + .5), G); let k = 0; const t0 = Date.now();
  while (Date.now() - t0 < 9000) { await page.screenshot({ path: path.join(out, 'v_' + String(k++).padStart(2, '0') + '.png') }); }
  console.log('cap', JSON.stringify(await page.evaluate(() => JAX.nature.cap()))); }
console.log('err', await page.evaluate(() => JAX.nature.NAT.err));
await browser.close(); srv.kill();
