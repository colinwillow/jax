// THE MACHINES: node tools/martmach.mjs <outdir>; DOOR=1 = from the alley's plaza through the puzzle door; AT=x,y,z,q = placed elsewhere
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
page.on('pageerror', e => console.log('pageerror:', e.message)); page.on('console', m => { if (/Shader Error/.test(m.text())) console.log('SHADER', m.text().split('\n').filter(l => /ERROR/.test(l)).slice(0, 3).join(' | ')); });
await page.addInitScript(F => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); localStorage.setItem('jax.flt', 'TOON+CRT'); if (F.flt) localStorage.setItem('jax.fltcurve', '0'); localStorage.setItem('jax.nalook', F.look || 'REAL'); localStorage.setItem('jax.time2', 'NIGHT'); if (F.door) localStorage.setItem('jax.martdoor', '1'); } catch (e) {} }, { flt: process.env.FLT || '', look: process.env.LOOK0 || 'TOON', door: process.env.DOOR || '' });
await page.goto(`http://localhost:${port}/index.html?${process.env.DOOR ? 'sb=nightalley' : 'sb=mart'}&go=1${process.env.AT ? '&martat=' + process.env.AT : ''}&x=${Date.now()}`);
for (let w = 0; w < 600; w++) { if (await page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.mart && (JAX.mart.MART.ready || JAX.mart.MART.door))).catch(() => false)) break; await new Promise(r => setTimeout(r, 1000)); }
await page.waitForTimeout(5000);
await page.evaluate(() => { for (const d of document.querySelectorAll('body div')) { const t = (d.textContent || '').trim(); if (/^SPIKE CATCHER|^BUILD \d+ · \d+ FPS/.test(t)) d.style.visibility = 'hidden'; } });
const Y = 0;
const cam = (pos, look, her, fov = 60) => page.evaluate(([pos, look, her, fov]) => { const W = JAX.mart.toWorld; pos = W(...pos); look = W(...look); her = her && W(...her); JAX.camHook = (cam, P) => { P.hp = 999; if (her) { P.pos.set(...her); P.vel.set(0, 0, 0); } cam.position.set(...pos); cam.lookAt(...look); cam.fov = fov; cam.updateProjectionMatrix(); }; }, [pos, look, her, fov]);
const stat = () => page.evaluate(() => new Promise(res => { const R = JAX.renderer.info.render, a = { calls: R.calls, tris: R.triangles, programs: JAX.renderer.info.programs.length }; let n = 0, t0 = performance.now(); const f = () => { if (++n < 30) requestAnimationFrame(f); else res({ ...a, frameMs: +((performance.now() - t0) / 30).toFixed(1), err: JAX.mart.MART.err, ready: JAX.mart.MART.ready, ms: Math.round(JAX.mart.MART.ms), play: JAX.CPROG.n }); }; requestAnimationFrame(f); }));
const shot = async (n, w = 1500) => { await page.waitForTimeout(w); await page.screenshot({ path: path.join(out, n + '.png') }); console.log(n, JSON.stringify(await stat())); if (process.env.PROGS) fs.writeFileSync(path.join(out, n + '_progs.json'), JSON.stringify(await page.evaluate(() => JAX.renderer.info.programs.map(p => p.name + ' :: ' + p.cacheKey)))); };
const st = () => page.evaluate(() => { const c = JAX.camera.position, p = JAX.player.pos, q = JAX.mart.toShop(p.x, p.y, p.z); return [q[0], q[1], q[2], Math.hypot(c.x - p.x, c.y - p.y - 1.55, c.z - p.z)].map(v => +v.toFixed(2)); });
const put = (x, z, yaw) => page.evaluate(([x, z, yaw, Y]) => { JAX.camHook = null; const P = JAX.player; yaw += JAX.mart.yaw(); P.pos.set(...JAX.mart.toWorld(x, .05, z)); P.vel.set(0, 0, 0); P.yaw = yaw; JAX.setCamYaw(yaw); }, [x, z, yaw, Y]);

/* THE MACHINES, for real: her bullets on the claw machine + the food, a toy to kick, the claw's own round */
const mm = () => page.evaluate(() => { const K = JAX.machines.MCM; return { st: K.st, hold: K.hold, paid: K.paid, loose: K.L.map(o => o.m.name.slice(5) + ' ' + o.m.position.toArray().map(v => v.toFixed(1)).join(',') + (o.rest ? ' rest' : '')), spin: +K.spin.toFixed(1), err: JAX.mart.MART.err, play: JAX.CPROG.n }; });
await put(-33.9, 35.4, 0); const seen = new Set(); for (let i = 0; i < 40; i++) { await page.waitForTimeout(500); const q = await mm(); seen.add(q.st + (q.hold >= 0 ? ' (holding)' : '')); } console.log('the claw by itself:', [...seen].join(' > '));
const fire = (a, b) => page.evaluate(([a, b]) => { const V = JAX.player.pos.constructor, W = q => new V(...JAX.mart.toWorld(...q)), p = W(a), d = W(b).sub(p).normalize(); JAX.fireBullet(p, d); }, [a, b]);
for (let i = 0; i < 15; i++) { await fire([-33.8, 1.4, 37.3], [-33.8 + (i % 3 - 1) * .3, 1.5, 38.4]); await page.waitForTimeout(450); if (i % 3 === 2) console.log('claw shots', i + 1, JSON.stringify(await mm())); if (i === 5) await page.screenshot({ path: path.join(out, 'pay.png') }); }
for (let i = 0; i < 3; i++) { await fire([-31.75, 1.5, 37.3], [-31.75, 1.6, 38.2]); await page.waitForTimeout(500); } console.log('food', JSON.stringify(await mm())); await page.waitForTimeout(4000);
const L = await page.evaluate(() => { const o = JAX.machines.MCM.L.find(o => o.r > .1); return o && o.m.position.toArray(); }); console.log('toy at', L); if (L) { await put(L[0], L[2] - 2.6, 0); await page.keyboard.down('w'); await page.waitForTimeout(1800); await page.keyboard.up('w'); console.log('after she ran at it', await page.evaluate(() => JAX.machines.MCM.L.find(o => o.r > .1).m.position.toArray())); } await page.screenshot({ path: path.join(out, 'kick.png') });
console.log('compiled in play:', await page.evaluate(() => JSON.stringify(JAX.CPROG.log.map(e => e[1]))));
/* the fridges: her bullets, then the carry with what lies about */
await put(-34, 34.5, Math.PI); for (let i = 0; i < 9; i++) { await fire([-34.3, 1.3, 33], [-34.3, 1.3, 31.2]); await page.waitForTimeout(400); if (i % 2 === 0) console.log('fridge shot', i + 1, await page.evaluate(() => JSON.stringify([JAX.mart.MARTU.uDr.value[4].toArray().map(v => +v.toFixed(2)), JAX.machines.MCM.L.length, JAX.mart.MART.err]))); }
await page.screenshot({ path: path.join(out, 'fridge.png') }); const dr = () => page.evaluate(() => JSON.stringify(JAX.fridges.drops())); console.log('reward', await dr()); await page.evaluate(() => JAX.mart.carry({ x: 400, y: 700, z: -300, q: 1 })); await page.waitForTimeout(600); console.log('after the carry', await dr()); await put(-29, 40.3, Math.PI / 2, 0); await page.evaluate(() => { const P = JAX.player; P.pos.set(...JAX.mart.toWorld(-28.5, 3.65, 40.5)); }); await page.keyboard.down('w'); await page.waitForTimeout(2500); await page.keyboard.up('w'); console.log('after she ran to it', await dr()); await page.screenshot({ path: path.join(out, 'reward.png') });
await browser.close(); srv.kill();
