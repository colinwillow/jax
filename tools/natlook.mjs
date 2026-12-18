// LOOK PASS gallery: node tools/natlook.mjs <outdir> -- each tree type settled (KINDS), at a fixed sky (LV 0 night / 3 day), the vine-wrapped tower + the strangled pipe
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
const LV = +(process.env.LV || 3);
if (process.env.PAINT) await page.evaluate(v => JAX.nature.paint(v), +process.env.PAINT);
const her = await page.evaluate(() => new Promise(res => { JAX.camHook = (cam, P) => { window.__her = { x: P.pos.x, z: P.pos.z }; }; setTimeout(() => { JAX.camHook = null; res(window.__her); }, 400); }));
await page.evaluate(lv => { const N = JAX.nature.NAT; N.grow = 3; N.radius = 6; N.steps = 0; N.level = lv; }, LV);
const objs = await page.evaluate(() => JAX.nature.objs()); const oc = objs.length ? [objs.reduce((a, o) => a + o.x, 0) / objs.length, objs.reduce((a, o) => a + o.z, 0) / objs.length] : null;
if (oc) await page.evaluate(([x, z]) => JAX.nature.plant(x, z, 'MEADOW'), oc);
const taken = oc ? [{ x: oc[0], z: oc[1] }] : [];
for (const k of (process.env.KINDS || 'TREE:OAK,TREE:UMBRELLA,TREE:WILLOW,TREE:CYPRESS,TREE:BLOSSOM,TREE:PINE,TREE:BIRCH,TREE:BUSH').split(',')) {
  const p = await page.evaluate(([h, taken]) => { const c = JAX.nature.clear; for (let r = 6; r < 90; r += 1.5) for (let a = 0; a < 6.28; a += .25) { const x = h.x + Math.cos(a) * r, z = h.z + Math.sin(a) * r;
      if (taken.some(t => Math.hypot(t.x - x, t.z - z) < 24)) continue; if (c(x, z) && c(x + 3, z) && c(x - 3, z) && c(x, z + 3) && c(x, z - 3) && c(x + 6, z) && c(x, z + 6)) return { x, z }; } return null; }, [her, taken]);
  if (!p) { console.log('no room', k); continue; } taken.push(p);
  const got = await page.evaluate(([p, k]) => JAX.nature.plant(p.x, p.z, k), [p, k]); await page.evaluate(lv => { JAX.nature.NAT.level = lv; }, LV);
  const dx = her.x - p.x, dz = her.z - p.z, dl = Math.hypot(dx, dz) || 1;
  await page.evaluate(([p, ux, uz]) => { const c = JAX.nature.clear, a0 = Math.atan2(uz, ux), T0 = JAX.nature.NAT.trees.at(-1), D0 = Math.max(5, (T0.top || 6) + 1.5) * 1.55; let best = null;   /* a camera spot with a clear view: the spot + 3 points on the way all clear */
    for (let k = 0; k < 36 && !best; k++) { const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .18, cx = p.x + Math.cos(a) * D0, cz = p.z + Math.sin(a) * D0; const th0 = Math.max(5, (T0.top || 6) + 1.5); if (c(cx, cz) && (!JAX.nature.rayHit || [.15, .5, .85].every(f => JAX.nature.rayHit([cx, th0 * .42, cz], [p.x, th0 * f, p.z]) < 0))) best = [cx, cz]; }
    best = best || [p.x + ux * D0, p.z + uz * D0]; const T = JAX.nature.NAT.trees.at(-1), th = Math.max(5, (T.top || 6) + 1.5), D = th * 1.55, bx = best[0], bz = best[1]; JAX.camHook = (cam, P) => { P.hp = 999; cam.position.set(bx, th * 1.05 + 5, bz); cam.lookAt(p.x, th * .42, p.z); cam.fov = 58; cam.updateProjectionMatrix(); }; }, [p, dx / dl, dz / dl]);
  for (let w = 0; w < 200 && !(await page.evaluate(() => { const T = JAX.nature.NAT.trees.at(-1); return T && T.t > 5.5; })); w++) await page.waitForTimeout(250);
  await page.waitForTimeout(800); await shot(`L${LV}_` + k.replace(':', '_').toLowerCase()); console.log('grew', got);
  if (process.env.PAIR) { await page.evaluate(() => JAX.nature.paint(0)); await page.waitForTimeout(300); await shot(`L${LV}_` + k.replace(':', '_').toLowerCase() + '_plain'); await page.evaluate(() => JAX.nature.paint(1)); } }
// the strangled pipe (the meadow at the objects reached it)
const pipe = objs.find(o => o.kind === 'pipe'); if (pipe && !process.env.PAIR) { await page.evaluate(([x, z]) => { JAX.camHook = (cam) => { cam.position.set(x + 5.5, 3.4, z + 5.5); cam.lookAt(x, .6, z); cam.fov = 58; cam.updateProjectionMatrix(); }; }, [pipe.x, pipe.z]); await page.waitForTimeout(1200); await shot(`L${LV}_pipe`); }
// the vine-wrapped capture tower: break it, seal it, the ivy walks up + hangs off the top
const G = await page.evaluate(() => JAX.nature.cap && JAX.nature.cap());
if (G && !process.env.PAIR) { await page.evaluate(() => { const c = JAX.nature.cap(); JAX.nature.capHurt(c.hp - 5); }); const gx = her.x - G.x, gz = her.z - G.z, gl = Math.hypot(gx, gz) || 1;
  await page.evaluate(([g, ux, uz]) => { JAX.camHook = (cam, P) => { P.hp = 999; cam.position.set(g.x + ux * 5.5 - uz * 1.6, 2.8, g.z + uz * 5.5 + ux * 1.6); cam.lookAt(g.x, 2.4, g.z); cam.fov = 58; cam.updateProjectionMatrix(); }; }, [G, gx / gl, gz / gl]);
  await page.evaluate(g => JAX.nature.pop(g.x + .5, g.y0, g.z + .5), G); await page.waitForTimeout(2500); await shot(`L${LV}_tower_wrap`);
  await page.evaluate(([g, ux, uz]) => { JAX.camHook = (cam) => { cam.position.set(g.x + ux * 3.4 - uz * .8, 2.4, g.z + uz * 3.4 + ux * .8); cam.lookAt(g.x + ux * 1.3, 2.1, g.z + uz * 1.3); cam.fov = 50; cam.updateProjectionMatrix(); }; }, [G, gx / gl, gz / gl]); await page.waitForTimeout(700); await shot(`L${LV}_vine_close`);
  await page.evaluate(([g, ux, uz]) => { JAX.camHook = (cam) => { cam.position.set(g.x + ux * 8 - uz * 2, 3.4, g.z + uz * 8 + ux * 2); cam.lookAt(g.x, 2.4, g.z); cam.fov = 58; cam.updateProjectionMatrix(); }; }, [G, gx / gl, gz / gl]);
  for (let w = 0; w < 60 && (await page.evaluate(() => JAX.nature.cap().st)) !== 'SEALED'; w++) await page.waitForTimeout(400); await page.waitForTimeout(1500); await shot(`L${LV}_tower_sealed`); }
console.log('err', await page.evaluate(() => JAX.nature.NAT.err));
await browser.close(); srv.kill();
