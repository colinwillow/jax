// BACK TO NATURE (12m) frames, headless: node tools/natshot.mjs <outdir>
// Boots ?sb=nature, shoots the storm, busts the nearest building (explosions) until it drops a SEED, takes it, plants it (mid-growth, god ray), plants 2 more, the sky after 3.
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
const stat = async n => { const s = await page.evaluate(() => { const N = JAX.nature.NAT, R = JAX.renderer.info.render; return { calls: R.calls, tris: R.triangles, clouds: N.clN, trees: N.trees.length, have: N.have, seeds: N.seeds.length, level: N.level, time: N.trees.length, err: N.err }; }); console.log(n, JSON.stringify(s)); };
const cam = (o) => page.evaluate(o => { JAX.camHook = (cam, P) => { const a = P.yaw + (o.yaw || 0), s = Math.sin(a), c = Math.cos(a), p = o.at || P.pos; cam.position.set(p.x - s * o.d, p.y + o.h, p.z - c * o.d); cam.lookAt(p.x + s * (o.ahead || 6), p.y + (o.ly || 2), p.z + c * (o.ahead || 6)); cam.fov = o.fov || 60; cam.updateProjectionMatrix(); }; }, o);
const shot = async n => { await page.waitForTimeout(400); await page.screenshot({ path: path.join(out, n + '.png') }); await stat(n); };
await cam({ d: 9, h: 3.5, ly: 11, ahead: 14 }); await page.waitForTimeout(2500); await shot('1_storm');
// the nearest big building
// find a building next to her: march out from her position along 8 headings to the first block column
const spot = await page.evaluate(() => new Promise(res => { JAX.camHook = ((h) => (cam, P) => { window.__her = { x: P.pos.x, y: P.pos.y, z: P.pos.z, yaw: P.yaw }; h(cam, P); })(JAX.camHook); setTimeout(() => res(window.__her), 300); }));
console.log('her', JSON.stringify(spot));
const b = await page.evaluate(h => { const B = JAX.nature.bld(h.x, h.z); if (!B) return null; B.a = Math.atan2(h.z - B.z, h.x - B.x); return B; }, spot);
console.log('building', JSON.stringify(b));
if (b) { await page.evaluate(([b, h]) => new Promise(res => { const x = h.x + Math.cos(b.a) * 14, z = h.z + Math.sin(b.a) * 14; JAX.camHook = (cam, P) => { P.pos.set(x, P.pos.y, z); P.vel.set(0, 0, 0); P.hp = 999; }; setTimeout(() => { JAX.camHook = null; res(); }, 900); }), [b, spot]);   /* her out of the blasts (no hurt veil in the frame) */
  for (let i = 0; i < 14; i++) { await page.evaluate(([b, i]) => { const y = 1 + (i % 5) * 2.2; JAX.nature.boom(b.x - Math.cos(b.a) * (i % 3), y, b.z - Math.sin(b.a) * (i % 3), 3.4); }, [b, i]); await page.waitForTimeout(350);
    if (await page.evaluate(() => JAX.nature.NAT.seeds.length > 0)) break; } }
await page.waitForTimeout(1800); let sd = await page.evaluate(() => JAX.nature.NAT.seeds.map(s => ({ x: s.x, z: s.z, y: s.y })));
console.log('seeds', JSON.stringify(sd), 'busted', await page.evaluate(() => JAX.nature.NAT.busted.size));
if (!sd.length) { await page.evaluate(h => JAX.nature.seed(h.x + 2, h.z + 1), spot); sd = await page.evaluate(() => JAX.nature.NAT.seeds.map(s => ({ x: s.x, z: s.z, y: s.y }))); console.log('seed forced (no bust drop)'); }
const s0 = sd[0]; await cam({ at: { x: s0.x, y: s0.y, z: s0.z }, d: 5, h: 2.6, ly: .6, ahead: 1, fov: 55 }); await page.waitForTimeout(1500); await shot('2_busted_seed');
// take it: put her on the seed
await page.evaluate(s => { const P = JAX.nature; JAX.camHook = null; }, s0);
await page.evaluate(s => new Promise(res => { const h = (cam, P) => { P.pos.set(s.x, s.y + .1, s.z); P.vel.set(0, 0, 0); }; JAX.camHook = h; setTimeout(() => { JAX.camHook = null; res(); }, 1200); }), s0);
await stat('took');
// plant at a clear spot near her
await page.evaluate(() => { JAX.nature.NAT.grow = 7; });
const pl = await page.evaluate(() => new Promise(res => { JAX.camHook = (cam, P) => { window.__her = { x: P.pos.x, z: P.pos.z, y: P.pos.y }; }; setTimeout(() => { const h = window.__her, c = JAX.nature.clear; JAX.camHook = null; for (let r = 2; r < 30; r++) for (let a = 0; a < 6.28; a += .3) { const x = h.x + Math.cos(a) * r, z = h.z + Math.sin(a) * r; if (c(x, z) && c(x + 3, z) && c(x - 3, z) && c(x, z + 3) && c(x, z - 3)) { const N = JAX.nature.NAT; N.have = Math.max(N.have, 1); N.have--; N.have++; res({ x, z, ok: !!JAX.nature.plant(x, z) && (N.have--, true) }); return; } } res(null); }, 400); }));
console.log('plant', JSON.stringify(pl));
const T0 = pl; const tc = { at: { x: T0.x, y: 0, z: T0.z }, d: 13, h: 4.5, ly: 3.2, ahead: 0, fov: 62, yaw: .6 };
await cam(tc); let si = 0;
for (const [tt, n] of [[.25, 'g1_crack'], [1.2, 'g2_roots'], [2.4, 'g3_waves'], [3.6, 'g4_branches'], [5.2, 'g5_tear'], [7.5, 'g6_settled']]) {
  for (let w = 0; w < 120 && !(await page.evaluate(tt => JAX.nature.NAT.trees[0] && JAX.nature.NAT.trees[0].t >= tt, tt)); w++) await page.waitForTimeout(150);
  await shot(n); }
console.log('rays', JSON.stringify(await page.evaluate(() => JAX.nature.rays())));
await cam({ at: { x: T0.x, y: 0, z: T0.z }, d: 6.5, h: 2.2, ly: 3.4, ahead: 0, fov: 58, yaw: 2.2 }); await page.waitForTimeout(1500); await shot('4_tree_close');
for (const [dx, dz] of [[14, 4], [-6, 15]]) await page.evaluate(([x, z]) => JAX.nature.plant(x, z), [T0.x + dx, T0.z + dz]);
for (let w = 0; w < 120 && !(await page.evaluate(() => JAX.nature.NAT.trees.every(T => T.t > 8))); w++) await page.waitForTimeout(1000);
await cam({ at: { x: T0.x + 3, y: 0, z: T0.z + 6 }, d: 24, h: 6, ly: 12, ahead: 0, fov: 66, yaw: .3 }); await page.waitForTimeout(2500); await shot('5_after3');
const fps = await page.evaluate(() => new Promise(r => { const t = []; let l = 0, n = 0; const f = now => { if (l) t.push(now - l); l = now; if (++n < 30) requestAnimationFrame(f); else { t.sort((a, b) => a - b); r(t[t.length >> 1]); } }; requestAnimationFrame(f); }));
console.log('frame ms (headless)', fps.toFixed(1));
await browser.close(); srv.kill();
