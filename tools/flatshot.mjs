// FLAT MAT FIX frames (build 1525), headless: node tools/flatshot.mjs <outdir> [--sb=hive] [--time=DAY|NIGHT|DREAM] [--fmf=0|1] SHOT ...
// SHOT = name:herX,herZ:lookX,lookZ  -- stands her at (herX, herZ), turns her + the camera toward (lookX, lookZ), waits, saves <outdir>/<name>.png (HUD hidden).
// The hive base from Colin's angle (?sb=hive, the walker base at 44,-16, its stair facing -X): hive:31,-14.5:44,-16
// A CLOSE-UP adds :eyeX,eyeY,eyeZ:targetX,targetY,targetZ (the camera pinned there, post FX kept): lamp:8,8:11.7,11.7:9.5,2.2,9.5:11.7,2,11.7
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const arg = (k, d) => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.split('=')[1] : d; };
const out = path.resolve(process.argv[2]); fs.mkdirSync(out, { recursive: true });
const shots = process.argv.slice(3).filter(a => !a.startsWith('--')), sb = arg('sb', ''), time = arg('time', 'DREAM'), fmf = arg('fmf', null);
const port = 8950 + Math.floor(Math.random() * 40), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: +arg('w', 390), height: +arg('h', 720) } });
page.on('pageerror', e => console.log('pageerror:', e.message));
await page.addInitScript(([f, t]) => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); localStorage.setItem('jax.time2', t); if (f != null) localStorage.setItem('jax.flatmat', f); } catch (e) {} }, [fmf, time]);
await page.goto(`http://localhost:${port}/index.html?go=1&noacct${sb ? '&sb=' + sb : ''}&x=${Date.now()}`);
await page.waitForFunction(() => window.JAX && window.LOADDONE && !document.getElementById('load'), null, { timeout: 600000, polling: 500 });
await page.waitForTimeout(3000);
await page.evaluate(() => { const J = window.JAX; if (J.hive) J.hive.HIVE.wake = 0; /* the bases spawn nothing, the enemies are hidden: the frame is about the set */
  const hide = () => { requestAnimationFrame(hide); for (const G of J.golems || []) for (const k of ['g', 'm', 'root', 'mesh', 'grp', 'body']) if (G[k] && G[k].isObject3D) G[k].visible = false; }; hide(); });
await page.evaluate(() => { const st = document.createElement('style'); st.textContent = 'body > *:not(canvas) { visibility: hidden !important; }'; document.head.appendChild(st); });
await page.evaluate(() => { const J = window.JAX, R = J.renderer, r0 = R.render.bind(R); /* a CLOSE-UP: the game camera pinned to an eye + target while window.__camO is set */
  R.render = (s, c) => { const O = window.__camO; if (O && c === J.camera) { c.position.set(...O.p); c.lookAt(...O.t); c.updateMatrixWorld(); } return r0(s, c); }; });
for (const s of shots) { const [name, at, look, ce, ct] = s.split(':'); const [x, z] = at.split(',').map(Number), [lx, lz] = look.split(',').map(Number);
  await page.evaluate(([ce, ct]) => { window.__camO = ce ? { p: ce.split(',').map(Number), t: ct.split(',').map(Number) } : null; }, [ce || null, ct || null]);
  await page.evaluate(([x, z, lx, lz]) => { const J = window.JAX, P = J.player; P.pos.set(x, P.pos.y, z); P.vel.set(0, 0, 0); if (J.hive && J.hive.look) J.hive.look(lx, lz); }, [x, z, lx, lz]);
  await page.waitForTimeout(+arg('wait', 4000));
  await page.evaluate(([lx, lz]) => { const J = window.JAX; if (J.hive && J.hive.look) J.hive.look(lx, lz); }, [lx, lz]); await page.waitForTimeout(800);
  const f = path.join(out, name + '.png'); await page.screenshot({ path: f }); console.log(f); }
await browser.close(); srv.kill();
