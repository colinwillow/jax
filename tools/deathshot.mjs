// FLYER DEATH frames, FIGHT FX OPT off vs on (fight perf, 03 FXO): node tools/deathshot.mjs <outdir> [--rapier=DIR]
// The story city, seeded: 3 flyers close in front of the camera are killed by a blast, frames at +.25 s, +.8 s and +2.5 s (the bits flying, landing, on the ground).
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { mkdirSync, existsSync, readFileSync } from 'fs'; import path from 'path';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const arg = k => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : null; };
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), out = path.resolve(process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : '.'); mkdirSync(out, { recursive: true });
const port = 9500 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const W = ms => new Promise(r => setTimeout(r, ms));
try { for (const v of ['OFF', 'ON']) { const dev = { ...devices['iPhone 13'] }; delete dev.defaultBrowserType; const ctx = await browser.newContext({ ...dev, viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 }); const page = await ctx.newPage();
  const rdir = arg('rapier'); if (rdir && existsSync(rdir)) await page.route(/cdn\.jsdelivr\.net\/npm\/@dimforge\/rapier3d-compat@[^/]+\/dist\/(.*)$/, (r, req) => { const f = path.join(rdir, 'dist', req.url().split('/dist/')[1].split('?')[0]); r.fulfill({ status: 200, contentType: 'text/javascript', body: readFileSync(f) }); });
  page.on('pageerror', e => console.log('pageerror:', e.message.slice(0, 200)));
  await page.addInitScript(([v]) => { try { for (const [k, x] of [['jax.alive', 'ok'], ['jax.crashes', '0'], ['jax.god', '1'], ['jax.bots', '0'], ['jax.fxopt', v]]) localStorage.setItem(k, x); } catch (e) {}
    let a = 0x9e3779b9; Math.random = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }, [v]);
  await page.goto(`http://localhost:${port}/?go=1&noacct&x=${Date.now()}`);
  for (let w = 0; w < 600; w++) { if (await page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.fightKit)).catch(() => false)) break; await W(1000); }
  await W(4000); await page.evaluate(() => { for (const d of document.querySelectorAll('body div')) { const t = (d.textContent || '').trim(); if (/^SPIKE CATCHER|^BUILD \d+ · \d+ FPS/.test(t)) d.style.visibility = 'hidden'; } });
  const c = await page.evaluate(() => { const J = JAX, P = J.player, p = new J.THREE.Vector3(8, 0, -85); for (const [dx, dz] of [[-1.2, -5], [0, -5.6], [1.2, -5]]) J.spawnFlyer(p.x + dx, p.z + dz);
    J.camHook = (cam, Pl) => { Pl.pos.copy(p); Pl.vel.set(0, 0, 0); Pl.hp = 999; cam.position.set(p.x + 3.5, p.y + 3.4, p.z + 3); cam.lookAt(p.x, p.y + 1.4, p.z - 5); }; return p.toArray(); });
  await W(1200); await page.evaluate(c => { let k = 0; const pts = [[-1.4, 1.6, -4.5], [0, 2.0, -5.2], [1.4, 1.5, -4.6]]; for (const F of JAX.flyers) { if (!F.alive || k >= 3) continue; const [dx, y, dz] = pts[k++]; F.root.position.set(c[0] + dx, y, c[2] + dz); F.root.updateMatrixWorld(true); JAX.flyerHurt(F, 99, new JAX.THREE.Vector3(0, 0, -1)); } }, c);
  for (const [t, n] of [[250, 'a'], [550, 'b'], [1700, 'c']]) { await W(t); await page.screenshot({ path: path.join(out, `death_${v}_${n}.png`) }); }
  console.log(v, 'bits', await page.evaluate(() => JAX.fightKit.bits())); await ctx.close(); } }
catch (e) { console.log('ERR', e && e.message || e); } finally { await browser.close(); srv.kill(); }
