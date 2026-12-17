// BACK TO NATURE: the PLANT BOMB strangling a robot, headless: node tools/natbomb.mjs <outdir>
import { createRequire } from 'module';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const out = path.resolve(process.argv[2]); fs.mkdirSync(out, { recursive: true });
const port = 9400 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const dev = { ...devices['iPhone 13'] }; delete dev.defaultBrowserType; const page = await (await browser.newContext(dev)).newPage();
page.on('pageerror', e => console.log('pageerror:', e.message)); page.on('console', m => { if (/nature/i.test(m.text())) console.log('console:', m.text().slice(0, 300)); });
await page.addInitScript(() => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); localStorage.setItem('jax.flt', 'OFF'); } catch (e) {} });
await page.goto(`http://localhost:${port}/index.html?sb=nature&go=1&x=${Date.now()}`);
for (let w = 0; w < 1500; w++) { if (await page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.nature && JAX.nature.NAT.placed)).catch(() => false)) break; await new Promise(r => setTimeout(r, 1000)); }
await page.waitForTimeout(5000);
await page.evaluate(() => { for (const d of document.querySelectorAll('body div')) { const t = (d.textContent || '').trim(); if (/^SPIKE CATCHER|^BUILD \d+ · \d+ FPS/.test(t)) d.style.visibility = 'hidden'; } });
const her = await page.evaluate(() => new Promise(res => { JAX.camHook = (cam, P) => { window.__P = P; }; setTimeout(() => res({ x: window.__P.pos.x, y: window.__P.pos.y, z: window.__P.pos.z, yaw: window.__P.yaw }), 400); }));
// a clear spot 7 m ahead for the robot
const spot = await page.evaluate(h => { const c = JAX.nature.clear; for (let r = 6; r < 20; r += 1) for (let a = 0; a < 6.28; a += .35) { const x = h.x + Math.cos(a) * r, z = h.z + Math.sin(a) * r; if (c(x, z) && c(x + 1.5, z) && c(x, z + 1.5) && c(x - 1.5, z)) return { x, z }; } return null; }, her);
const rp = await page.evaluate(([s, t]) => t === 'jet' ? JAX.nature.jet(s.x, s.z) : JAX.nature.robot(s.x, s.z), [spot, process.env.TARGET || 'robot']); console.log('robot', JSON.stringify(rp));
await page.waitForTimeout(2500);
const cam = o => page.evaluate(o => { JAX.camHook = (cam, P) => { window.__P = P; cam.position.set(o.x + o.dx, o.y, o.z + o.dz); cam.lookAt(o.x, o.ly, o.z); cam.fov = 55; cam.updateProjectionMatrix(); }; }, o);
const R = await page.evaluate(() => { const g = window.__P; return null; });
const rpos = await page.evaluate(() => { const G = (window.JAX.nature.NAT, null); return null; });
await cam({ x: spot.x, z: spot.z, dx: 6.5, dz: 5.5, y: 3.4, ly: 1.4 });
const stat = async n => { const s = await page.evaluate(() => ({ calls: JAX.renderer.info.render.calls, tris: JAX.renderer.info.render.triangles, strg: JAX.nature.strg(), trees: JAX.nature.NAT.trees.length, err: JAX.nature.NAT.err })); console.log(n, JSON.stringify(s)); };
const shot = async n => { await page.screenshot({ path: path.join(out, (process.env.TARGET === 'jet' ? 'jet_' : '') + n + '.png') }); await stat(n); };
await page.waitForTimeout(1500); await shot('b0_robot');
// throw a plant bomb at it (the grenade path); if nothing grabbed it in time, pop on it
await page.evaluate(([h, s]) => { const dx = s.x - h.x, dz = s.z - h.z; JAX.nature.bomb([h.x, h.y + 1.6, h.z], [dx / 1.25, 5.2, dz / 1.25]); }, [her, spot]);
for (let w = 0; w < 40 && !(await page.evaluate(() => JAX.nature.strg().length > 0)); w++) await page.waitForTimeout(250);
if (!(await page.evaluate(() => JAX.nature.strg().length > 0))) { console.log('throw did not grab: pop on it'); await page.evaluate(s => JAX.nature.pop(s.x, 0, s.z + 1.2), spot); }
const pin = await page.evaluate(() => { const S = JAX.nature.strg()[0]; return S && S.pin; }); if (pin) { const ax = her.x - pin[0], az = her.z - pin[1], al = Math.hypot(ax, az) || 1; await cam({ x: pin[0], z: pin[1], dx: ax / al * 7 + az / al * 2, dz: az / al * 7 - ax / al * 2, y: 3.2, ly: 1.4 }); }   /* from her side: the open street */   /* the robot walks: frame where it was caught */
await page.waitForTimeout(150); await shot('b1_pop');
const at = async (t, n) => { for (let w = 0; w < 200 && !(await page.evaluate(t => { const S = JAX.nature.strg()[0]; return !S || S.t >= t; }, t)); w++) await page.waitForTimeout(120); await shot(n); };
await at(.9, 'b2_vines'); await at(2.5, 'b3_tighten'); await at(3.45, 'b4_crumble');
for (let w = 0; w < 200 && !(await page.evaluate(() => JAX.nature.NAT.trees[0] && JAX.nature.NAT.trees[0].t2 > 3.5)); w++) await page.waitForTimeout(150); await shot('b5_tree_rising'); console.log('treeW', JSON.stringify(await page.evaluate(() => JAX.nature.treeW())));
for (let w = 0; w < 200 && !(await page.evaluate(() => JAX.nature.NAT.trees[0] && JAX.nature.NAT.trees[0].t2 > 8)); w++) await page.waitForTimeout(150);
{ const P0 = pin || [spot.x, spot.z], ax = her.x - P0[0], az = her.z - P0[1], al = Math.hypot(ax, az) || 1; await cam({ x: P0[0], z: P0[1], dx: ax / al * 11, dz: az / al * 11, y: 4.5, ly: 3.2 }); } await page.waitForTimeout(1200); await shot('b6_settled');
await browser.close(); srv.kill();
