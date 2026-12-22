// THE MESS: node tools/martmess.mjs <outdir>: shelves, the camera, the till, with real bullets + running; DOOR=1 = from the alley's plaza through the puzzle door; AT=x,y,z,q = placed elsewhere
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

const fire = (a, b) => page.evaluate(([a, b]) => { const V = JAX.player.pos.constructor, W = q => new V(...JAX.mart.toWorld(...q)), p = W(a), d = W(b).sub(p).normalize(); JAX.fireBullet(p, d); }, [a, b]);
const mm = () => page.evaluate(() => { const K = JAX.mess.MSS, v = q => +q.toFixed(2); return JSON.stringify({ gaps: K.gi, loose: JAX.machines.MCM.L.length, till: K.til, camYaw: v(K.yaw), camPit: v(K.pit), off: v(K.off), err: JAX.mart.MART.err, comp: JAX.CPROG.log.map(e => e[1]) }); });
await put(-37.8, 34.6, 0); await page.waitForTimeout(3000); console.log('her far left', await mm()); await put(-26, 34.6, 0); await page.waitForTimeout(3000); console.log('her near', await mm());
for (const [n, a, b] of [['shelf', [-37.8, .8, 34.8], [-37.8, .8, 36.3]], ['camera', [-26.7, 2, 33], [-26.7, 3.55, 30.5]], ['till', [-26.4, 1.5, 36.5], [-26.4, 1.5, 38.3]], ['back wall', [-27.6, 2.6, 37], [-27.6, 2.7, 41.3]]]) { await fire(a, b); await page.waitForTimeout(700); console.log(n, await mm()); }
/* she runs along the island, close */ await put(-29.4, 35.95, -Math.PI / 2); await page.keyboard.down('w'); await page.keyboard.down('Shift'); await page.waitForTimeout(400); await page.waitForTimeout(1600); await page.keyboard.up('Shift'); await page.keyboard.up('w'); console.log('after the run', await mm()); await put(-37.8, 34.0, 0); await page.keyboard.down('w'); await page.waitForTimeout(1500); await page.keyboard.up('w'); console.log('straight into it', await mm()); await page.screenshot({ path: path.join(out, 'mess.png') }); await page.waitForTimeout(6000); console.log('the camera again', await mm());
await browser.close(); srv.kill();
