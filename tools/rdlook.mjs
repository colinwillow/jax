// THE LOOK vs Colin's racetrack video: node tools/rdlook.mjs <outdir> [sb=roads|sb=drive] -- landscape frames with no HUD: high angles like his sheets + a chase cam
// behind the truck at the start; then tools/rdside.py pastes his tiles next to ours (side_*.jpg)
import { createRequire } from 'module';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const out = path.resolve(process.argv[2]); fs.mkdirSync(out, { recursive: true }); const SB = process.argv[3] || 'sb=roads';
const port = 9600 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const dev = { ...devices['iPhone 13 landscape'], deviceScaleFactor: 1 }; delete dev.defaultBrowserType; const page = await (await browser.newContext(dev)).newPage();
page.on('pageerror', e => console.log('pageerror:', e.message)); page.on('console', m => { if ((m.type() === 'error' || /roads/.test(m.text())) && !/404|AudioContext|Failed to load/.test(m.text())) console.log('console:', m.text().slice(0, 300)); });
await page.addInitScript(n => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); localStorage.setItem('jax.flt', 'OFF'); localStorage.setItem('jax.rdnight', n ? '1' : '0'); } catch (e) {} }, !!process.env.NIGHT);
await page.goto(`http://localhost:${port}/index.html?${SB}&go=1&x=${Date.now()}`);
for (let w = 0; w < 240; w++) { if (await page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.roads && JAX.roads.RD.built && JAX.roads.RD.parked)).catch(() => false)) break; if (w % 30 === 29) console.log("wait", await page.evaluate(() => JSON.stringify({ j: !!window.JAX, b: window.JAX && JAX.roads && JAX.roads.RD.built, p: window.JAX && JAX.roads && JAX.roads.RD.parked, e: window.JAX && JAX.roads && JAX.roads.RD.err })).catch(e => e.message)); await new Promise(r => setTimeout(r, 1000)); }
await page.waitForTimeout(5000);
await page.addStyleTag({ content: 'body * { visibility: hidden !important; } canvas { visibility: visible !important; }' });
const K = await page.evaluate(() => { const { RD } = JAX.roads, r = RD.roads[0], O = RD.O, rel = i => [r.X[i] - O.x, r.Y[i] - O.y, r.Z[i] - O.z, r.TX[i], r.TZ[i]]; let hp = 0; for (let i = 0; i < r.n; i++) if (r.WL[i] & 12) { hp = i; break; }
  return { st: rel(14), hp: rel(hp + 6), sw: rel(Math.floor(r.n * .14)), ch: rel(Math.floor(r.n * .3)), up: rel(RD.over.upper), lo: rel(RD.over.lower), draws: RD.draws, tris: RD.tris, trisBy: RD.trisBy, trees: RD.trees, wet: JAX.roads.RDP ? JAX.roads.RDP.wet.length : null, err: RD.err, buildMs: RD.buildMs, mk: JAX.roads.RDP.marks && JAX.roads.RDP.marks.length ? rel(JAX.roads.RDP.marks[0]) : null }; });
console.log('kit', JSON.stringify(K));
const cam = (pos, look, fov = 50) => page.evaluate(([pos, look, fov]) => { const O = JAX.roads.RD.O; JAX.camHook = (cam, P) => { P.hp = 999; cam.position.set(O.x + pos[0], O.y + pos[1], O.z + pos[2]); cam.lookAt(O.x + look[0], O.y + look[1], O.z + look[2]); cam.fov = fov; cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }; }, [pos, look, fov]);
const stat = () => page.evaluate(() => new Promise(res => { const R = JAX.renderer.info.render, a = { calls: R.calls, tris: R.triangles }; let n = 0, t0 = performance.now(); const f = () => { if (++n < 20) requestAnimationFrame(f); else res({ ...a, frameMs: +((performance.now() - t0) / 20).toFixed(1) }); }; requestAnimationFrame(f); }));
const shot = async (n, w = 1500) => { if (process.env.ONLY && !process.env.ONLY.split(",").includes(n)) return; await page.waitForTimeout(w); await page.screenshot({ path: path.join(out, n + '.png') }); console.log(n, JSON.stringify(await stat())); };
/* high angles (his sheets look down ~35-45 deg from 15-30 m) */
const hi = (p, back, up, side) => [p[0] - p[3] * back - p[4] * side, p[1] + up, p[2] - p[4] * back + p[3] * side];
await cam(hi(K.hp, 16, 18, 14), [K.hp[0], K.hp[1], K.hp[2]]); await shot('hi_hairpin', 2500);
await cam(hi(K.sw, 10, 22, -20), [K.sw[0] + K.sw[3] * 14, K.sw[1], K.sw[2] + K.sw[4] * 14]); await shot('hi_sweeper');
await cam(hi(K.ch, 18, 16, 12), [K.ch[0], K.ch[1], K.ch[2]]); await shot('hi_chicane');
await cam(hi(K.up, 30, 20, 20), [K.up[0], K.up[1] - 2, K.up[2]]); await shot('hi_overpass');
await cam(hi(K.st, -14, 10, 9), [K.st[0], K.st[1] + .5, K.st[2]]); await shot('start_vehicles');
if (K.mk) { await cam(hi(K.mk, -6, 12, 7), [K.mk[0] + K.mk[3] * 3, K.mk[1], K.mk[2] + K.mk[4] * 3]); await shot('hi_paint'); }
/* the chase cam behind the truck, down the start straight */
await cam(hi(K.st, 9, 3.2, -2.1), [K.st[0] + K.st[3] * 30 - K.st[4] * -2.1, K.st[1] + 1, K.st[2] + K.st[4] * 30 + K.st[3] * -2.1], 62); await shot('chase_start');
await browser.close(); srv.kill(); console.log('end');
