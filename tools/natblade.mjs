// GRASS BLADE flat vs curved on the nature grass + mound tufts: BLADE=FLAT|CURVED node tools/natblade.mjs <outdir>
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
await page.addInitScript((BL) => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); localStorage.setItem('jax.flt', 'OFF'); localStorage.setItem('jax.ngblade', BL); } catch (e) {} }, process.env.BLADE || 'CURVED');
await page.goto(`http://localhost:${port}/index.html?sb=nature&go=1&x=${Date.now()}`);
for (let w = 0; w < 1500; w++) { if (await page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.nature && JAX.nature.NAT.placed)).catch(() => false)) break; await new Promise(r => setTimeout(r, 1000)); }
await page.waitForTimeout(6000);
await page.evaluate(() => { for (const d of document.querySelectorAll('body div')) { const t = (d.textContent || '').trim(); if (/^SPIKE CATCHER|^BUILD \d+ · \d+ FPS/.test(t)) d.style.visibility = 'hidden'; } });
const cam = (o) => page.evaluate(o => { JAX.camHook = (cam, P) => { const a = P.yaw + (o.yaw || 0), s = Math.sin(a), c = Math.cos(a), p = o.at || P.pos; cam.position.set(p.x - s * o.d, p.y + o.h, p.z - c * o.d); cam.lookAt(p.x + s * (o.ahead || 6), p.y + (o.ly || 2), p.z + c * (o.ahead || 6)); cam.fov = o.fov || 60; cam.updateProjectionMatrix(); }; }, o);
const stat = async n => { const s = await page.evaluate(() => { const N = JAX.nature.NAT, R = JAX.renderer.info.render; return { calls: R.calls, tris: R.triangles, clouds: N.clN, trees: N.trees.length, have: N.have, seeds: N.seeds.length, level: N.level, time: N.trees.length, err: N.err }; }); console.log(n, JSON.stringify(s)); };
const shot = async n => { await page.waitForTimeout(400); await page.screenshot({ path: path.join(out, n + '.png') }); await stat(n); };
const objs = await page.evaluate(() => JAX.nature.objs()); console.log('objs', JSON.stringify(objs));
const her = await page.evaluate(() => new Promise(res => { JAX.camHook = (cam, P) => { window.__her = { x: P.pos.x, z: P.pos.z, yaw: P.yaw }; }; setTimeout(() => { JAX.camHook = null; res(window.__her); }, 400); }));
const cx = objs.reduce((a, o) => a + o.x, 0) / objs.length, cz = objs.reduce((a, o) => a + o.z, 0) / objs.length;
const view = (o) => page.evaluate(([h, c, o]) => { const dx = c[0] - h.x, dz = c[1] - h.z, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, sx = -uz * o.side, sz = ux * o.side;
  JAX.camHook = (cam) => { cam.position.set(c[0] - ux * o.d + sx, o.h, c[1] - uz * o.d + sz); cam.lookAt(c[0] + (o.lx || 0), o.ly, c[1] + (o.lz || 0)); cam.fov = 60; cam.updateProjectionMatrix(); }; }, [her, [cx, cz], o]);
await view({ d: 10, h: 4.5, ly: .6, side: 3 }); await page.waitForTimeout(1500); await shot('o0_machine');
await page.evaluate(() => { JAX.nature.NAT.grow = 5; });
const pk = process.env.KIND || 'MEADOW'; console.log('plant', await page.evaluate(([x, z, k]) => JAX.nature.plant(x, z, k), [cx, cz, pk]));
let f = 0; const t0 = Date.now();
for (const [tt, n] of [[2, 'o1'], [3.5, 'o2'], [5.5, 'o3'], [9, 'o4']]) {
  while (!(await page.evaluate(m => JAX.nature.NAT.trees[0] && JAX.nature.NAT.trees[0].t > m, tt))) { if (process.env.CLIP) { await page.screenshot({ path: path.join(out, 'clip_' + String(f++).padStart(3, '0') + '.png') }); } else await page.waitForTimeout(200); if (Date.now() - t0 > 240000) break; }
  await shot(n); console.log('objs', JSON.stringify(await page.evaluate(() => JAX.nature.objs()))); }
const rb = objs.find(o => o.kind === 'rubble'); if (rb) { await page.evaluate(([x, z]) => { JAX.camHook = (cam) => { cam.position.set(x + 4.5, 3.2, z + 4.5); cam.lookAt(x, 1.4, z); cam.fov = 60; cam.updateProjectionMatrix(); }; }, [rb.x, rb.z]);
  for (let w = 0; w < 80 && !(await page.evaluate(() => { const T = JAX.nature.NAT.trees.find(T => T.mound); return T && T.t > 6; })); w++) await page.waitForTimeout(250); await shot('o5_mound_tree'); }
const cr = objs.find(o => o.kind === 'crates'); if (cr) { await page.evaluate(([x, z]) => { JAX.camHook = (cam) => { cam.position.set(x - 4, 2.6, z + 3.5); cam.lookAt(x, 1.2, z); cam.fov = 60; cam.updateProjectionMatrix(); }; }, [cr.x, cr.z]); await page.waitForTimeout(1200); await shot('o6_crates'); }
console.log('err', await page.evaluate(() => JAX.nature.NAT.err));
await browser.close(); srv.kill();
