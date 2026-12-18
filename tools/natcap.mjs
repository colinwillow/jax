// THE CAPTURE LOOP (12mc): node tools/natcap.mjs <outdir> -- healthy burst / damaged + repair bots + burner / broken + seal into a garden (CLIP=1: clip frames of the seal)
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
const C = async () => await page.evaluate(() => JAX.nature.cap());
let G = await C(); console.log('gen', JSON.stringify(G)); if (!G) { console.log('NO GEN'); process.exit(1); }
const her = await page.evaluate(() => new Promise(res => { JAX.camHook = (cam, P) => { window.__her = { x: P.pos.x, z: P.pos.z }; }; setTimeout(() => { JAX.camHook = null; res(window.__her); }, 400); }));
await page.evaluate(([g, h]) => { const dx = g.x - h.x, dz = g.z - h.z, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L; JAX.camHook = (cam, P) => { P.hp = 999; cam.position.set(g.x - ux * 9 - uz * 3, g.y0 + 4.2, g.z - uz * 9 + ux * 3); cam.lookAt(g.x, g.y0 + 1.8, g.z); cam.fov = 62; cam.updateProjectionMatrix(); }; }, [G, her]);
const pop = () => page.evaluate(g => JAX.nature.pop(g.x + .5, g.y0, g.z + .5), G);
const waitLog = async (re, ms = 20000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const c = await C(); if (c.log.some(l => re.test(l))) return true; await page.waitForTimeout(150); } return false; };
await page.waitForTimeout(1500); await shot('c0_healthy'); console.log(JSON.stringify(await C()));
await pop(); await page.waitForTimeout(700); await shot('c1_wrap_healthy'); console.log('burst', await waitLog(/BURST FREE/)); await shot('c2_burst'); console.log(JSON.stringify(await C()));
await page.evaluate(() => JAX.nature.capHurt(18)); await page.waitForTimeout(600); await shot('c3_damaged');
for (let w = 0; w < 60 && !(await C()).bots; w++) await page.waitForTimeout(200); await page.waitForTimeout(2500); await shot('c4_repair_bots'); console.log(JSON.stringify(await C()));
await pop(); for (let w = 0; w < 80 && (await C()).burner !== 'burn'; w++) await page.waitForTimeout(200); await page.waitForTimeout(600); await shot('c5_burner'); console.log('burned', await waitLog(/BURNED OFF/)); console.log(JSON.stringify(await C()));
await page.evaluate(() => { const c = JAX.nature.cap(); JAX.nature.capHurt(c.hp - 7); }); await page.waitForTimeout(800); await shot('c6_broken'); console.log(JSON.stringify(await C()));
// shoot the welders: blasts on each bot
for (let w = 0; w < 10; w++) { const n = await page.evaluate(() => { const c = JAX.nature.cap(); return c.bots; }); if (!n) break; await page.evaluate(() => { for (const p of JAX.nature.capBots()) JAX.nature.boom(p[0], p[1], p[2], 1); }); await page.waitForTimeout(300); }
await page.evaluate(() => { const c = JAX.nature.cap(); if (c.hp > 10) JAX.nature.capHurt(c.hp - 7); }); console.log('before seal', JSON.stringify(await C()));
await pop(); let f = 0; const t0 = Date.now();
for (const [ms, n] of [[1800, 'c7_seal_wrap'], [4000, 'c8_sealed'], [9000, 'c9_mound'], [16000, 'c10_garden']]) { while (Date.now() - t0 < ms) { if (process.env.CLIP) await page.screenshot({ path: path.join(out, 'clip_' + String(f++).padStart(3, '0') + '.png') }); else await page.waitForTimeout(200); } await shot(n); console.log(n, JSON.stringify(await C())); }
for (let w = 0; w < 300 && !(await C()).tree; w++) await page.waitForTimeout(300);
for (let w = 0; w < 200 && !(await page.evaluate(() => { const T = JAX.nature.NAT.trees.find(T => T.mound); return T && T.t > 6; })); w++) await page.waitForTimeout(300);
await shot('c11_garden_tree'); console.log('c11', JSON.stringify(await C()));
await page.evaluate(g => { JAX.camHook = (cam) => { cam.position.set(g.x + 6, g.y0 + 2.5, g.z + 7); cam.lookAt(g.x, g.y0 + 3, g.z); cam.fov = 64; cam.updateProjectionMatrix(); }; }, G); await page.waitForTimeout(1200); await shot('c12_garden_close');
console.log('err', await page.evaluate(() => JAX.nature.NAT.err));
await browser.close(); srv.kill();
