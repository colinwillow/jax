// SEEDS + WATER SPRAYER prototype: node tools/natspray.mjs <outdir> -- sow, spray, sprout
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
const her = await page.evaluate(() => new Promise(res => { JAX.camHook = (cam, P) => { P.hp = 999; window.__her = { x: P.pos.x, y: P.pos.y, z: P.pos.z, yaw: P.yaw }; }; setTimeout(() => res(window.__her), 400); }));
await page.evaluate(() => { JAX.nature.NAT.grow = 4; JAX.nature.NAT.slow = 1; JAX.nature.sow(); });
const seeds = await page.evaluate(() => JAX.nature.NATW.sow.map(S => [S.x, S.y, S.z])); console.log('sown', seeds.length);
const s = Math.sin(her.yaw), c = Math.cos(her.yaw);
await page.evaluate(([h, s, c]) => { JAX.camHook = (cam, P) => { P.hp = 999; cam.position.set(h.x - s * 4 + c * 3, h.y + 4.5, h.z - c * 4 - s * 3); cam.lookAt(h.x + s * 5, h.y, h.z + c * 5); cam.fov = 62; cam.updateProjectionMatrix(); }; }, [her, s, c]);
await page.waitForTimeout(800); await shot('w0_sown');
const from = [her.x, her.y + 1.3, her.z];
const sprayAt = async (t, ms) => { const t0 = Date.now(); let k = 0; while (Date.now() - t0 < ms) { await page.evaluate(([f, t]) => { const dx = t[0] - f[0], dz = t[2] - f[2], d = Math.hypot(dx, dz); JAX.nature.sprayAt(f, [dx / d, Math.max(-.15, Math.min(.4, (d - 5) * .07)), dz / d]); }, [from, t]); if (k++ === 4) await shot('w1_spraying'); await page.waitForTimeout(90); } };
for (let i = 0; i < seeds.length; i++) { const live = await page.evaluate(() => JAX.nature.NATW.sow.filter(S => S.sp < 0 && S.w < .05).map(S => [S.x, S.y, S.z])); if (!live.length) break; await sprayAt(live[0], i === 1 ? 5200 : 2400); console.log('water', JSON.stringify(await page.evaluate(() => JAX.nature.sown()))); }
await page.waitForTimeout(2500); await shot('w2_sprouting');
for (let w = 0; w < 120 && !(await page.evaluate(() => JAX.nature.NAT.trees.length && JAX.nature.NAT.trees.every(T => T.t > 9))); w++) await page.waitForTimeout(400);
await shot('w3_grown'); console.log('spots', JSON.stringify(await page.evaluate(() => JAX.nature.NAT.trees.map(T => T.out))), 'err', await page.evaluate(() => JAX.nature.NAT.err));
await browser.close(); srv.kill();
