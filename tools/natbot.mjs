// CAPTURE LOOP robots (12mc): node tools/natbot.mjs <outdir> -- the repair bots out of the hatch, welding (trio + front / side close-ups), one shot, the burner (CLIP=1)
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
const N = JAX => 0; const C = async () => await page.evaluate(() => JAX.nature.cap());
const G = await C(); console.log('gen', JSON.stringify(G));
const camAt = (pos, look, fov = 50) => page.evaluate(([p, l, f]) => { JAX.camHook = (cam, P) => { P.hp = 999; cam.position.set(...p); cam.lookAt(...l); cam.fov = f; cam.updateProjectionMatrix(); }; }, [pos, look, fov]);
const bots = async () => await page.evaluate(() => JAX.nature.capBots());
await page.evaluate(() => JAX.nature.capHurt(20));
for (let w = 0; w < 80 && !(await bots()).length; w++) await page.waitForTimeout(200);
let B = await bots(); const hb = B[0]; console.log('bots', JSON.stringify(B));
await camAt([hb[0] + 2.2, hb[1] + 1.3, hb[2] + 2.2], [hb[0], hb[1] + .1, hb[2]]); await page.waitForTimeout(250); await shot('r1_hatch');
await page.waitForTimeout(900); await shot('r2_unfold');
const her = await page.evaluate(() => new Promise(res => { JAX.camHook = (cam, P) => { window.__her = { x: P.pos.x, z: P.pos.z }; }; setTimeout(() => res(window.__her), 300); }));
const hx = her.x - G.x, hz = her.z - G.z, hl = Math.hypot(hx, hz), ox = hx / hl, oz = hz / hl;   /* the open side: toward where she started */
await camAt([G.x + ox * 7 - oz * 2, G.y0 + 3.2, G.z + oz * 7 + ox * 2], [G.x, G.y0 + .7, G.z], 55); await page.waitForTimeout(1400); await shot('r3_running');
for (let w = 0; w < 120 && !(await page.evaluate(() => JAX.nature.capBotSt().filter(s => s === 'weld').length >= 2)); w++) await page.waitForTimeout(200);
await page.evaluate(() => JAX.nature.capHurt(15));
await page.waitForTimeout(800); await shot('r4_trio_weld');
let f = 0; if (process.env.CLIP) for (let k = 0; k < 14; k++) await page.screenshot({ path: path.join(out, 'clip_' + String(f++).padStart(3, '0') + '.png') });
B = await bots(); let bi = 0, bd = -1e9; B.forEach((b, i) => { const d = (b[0] - G.x) * ox + (b[2] - G.z) * oz; if (d > bd) { bd = d; bi = i; } }); const b0 = B[bi];   /* the bot on the open side */
const tx = G.x - b0[0], tz = G.z - b0[2], tl = Math.hypot(tx, tz), ux = tx / tl, uz = tz / tl, px = -uz, pz = ux;   /* u: bot -> tower (its facing); p: its side */
const near = (o) => camAt([b0[0] + o[0], b0[1] + o[1], b0[2] + o[2]], [b0[0] + ux * .25, b0[1] + .25, b0[2] + uz * .25], 40);
await near([px * 2.3 + ux * .3, .9, pz * 2.3 + uz * .3]); await page.waitForTimeout(800); await shot('r5_front34');
await near([px * 2.6 - ux * .9, .7, pz * 2.6 - uz * .9]); await page.waitForTimeout(800); await shot('r6_side');
await page.evaluate(() => JAX.nature.capHurt(20)); await near([px * 2.2 + ux * .2, .8, pz * 2.2 + uz * .2]); await page.waitForTimeout(500); await shot('r7_before_shot');
await page.evaluate(i => window.__bi = i, bi);
console.log('hit', await page.evaluate(() => JAX.nature.capHitBot(window.__bi))); await page.waitForTimeout(60); await shot('r8_shot');
if (process.env.CLIP) for (let k = 0; k < 4; k++) await page.screenshot({ path: path.join(out, 'clip_' + String(f++).padStart(3, '0') + '.png') });
console.log('kill', await page.evaluate(() => JAX.nature.capHitBot(window.__bi))); await page.waitForTimeout(150); await shot('r9_pop');
if (process.env.CLIP) for (let k = 0; k < 4; k++) await page.screenshot({ path: path.join(out, 'clip_' + String(f++).padStart(3, '0') + '.png') });
// the burner
await page.evaluate(() => { const c = JAX.nature.cap(); JAX.nature.capHurt(c.hp - 18); }); await page.evaluate(g => JAX.nature.pop(g.x + .5, g.y0, g.z + .5), G);
for (let w = 0; w < 120 && (await page.evaluate(() => (JAX.nature.capBurner() || {}).st)) !== 'burn'; w++) await page.waitForTimeout(200);
const bp = (await page.evaluate(() => JAX.nature.capBurner())).p; await camAt([bp[0] + 2.2, bp[1] + .9, bp[2] + 2.6], [bp[0], bp[1] - .2, bp[2]], 55); await page.waitForTimeout(700); await shot('r10_burner');
console.log('err', await page.evaluate(() => JAX.nature.NAT.err), JSON.stringify(await C()));
await browser.close(); srv.kill();
