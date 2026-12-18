// LOOK A/B frames for a program fold: node tools/lookshot.mjs <outdir> --key=jax.glowfold [--rapier=DIR]
// For the key OFF / ON x DAY / NIGHT: the street (city glow), her close, and a mech + a flyer in a hit flash, the same seeded spot + cameras. Writes <outdir>/look_<time>_<0|1>_<view>.png
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { mkdirSync, existsSync, readFileSync } from 'fs'; import path from 'path';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const arg = k => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : null; };
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), out = path.resolve(process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : '.'); mkdirSync(out, { recursive: true });
const KEY = arg('key') || 'jax.glowfold';
const port = 9100 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const W = ms => new Promise(r => setTimeout(r, ms));
try { for (const tm of ['DAY', 'NIGHT']) for (const v of ['0', '1']) { const dev = { ...devices['iPhone 13'] }; delete dev.defaultBrowserType; const ctx = await browser.newContext({ ...dev, viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 }); const page = await ctx.newPage();
  const rdir = arg('rapier'); if (rdir && existsSync(rdir)) await page.route(/cdn\.jsdelivr\.net\/npm\/@dimforge\/rapier3d-compat@[^/]+\/dist\/(.*)$/, (r, req) => { const f = path.join(rdir, 'dist', req.url().split('/dist/')[1].split('?')[0]); r.fulfill({ status: 200, contentType: 'text/javascript', body: readFileSync(f) }); });
  page.on('pageerror', e => console.log('pageerror:', e.message.slice(0, 200)));
  await page.addInitScript(([k, v, tm]) => { try { for (const [a, b] of [['jax.alive', 'ok'], ['jax.crashes', '0'], ['jax.god', '1'], ['jax.bots', '0'], ['jax.time2', tm], [k, v]]) localStorage.setItem(a, b); } catch (e) {}
    let a = 0x9e3779b9; Math.random = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }, [KEY, v, tm]);
  await page.goto(`http://localhost:${port}/?go=1&noacct&x=${Date.now()}`);
  for (let w = 0; w < 600; w++) { if (await page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.fightKit)).catch(() => false)) break; await W(1000); }
  await W(5000); await page.evaluate(() => { for (const d of document.querySelectorAll('body div')) { const t = (d.textContent || '').trim(); if (/^SPIKE CATCHER|^BUILD \d+ · \d+ FPS/.test(t)) d.style.visibility = 'hidden'; } });
  const set = (cp, lk) => page.evaluate(([cp, lk]) => { const J = JAX, p = new J.THREE.Vector3(8, 0, -85); J.camHook = (c, P) => { P.pos.copy(p); P.vel.set(0, 0, 0); P.hp = 999; P.yaw = Math.PI; c.position.set(p.x + cp[0], cp[1], p.z + cp[2]); c.lookAt(p.x + lk[0], lk[1], p.z + lk[2]); }; }, [cp, lk]);
  const shot = n => page.screenshot({ path: path.join(out, `look_${tm}_${v}_${n}.png`) });
  await set([6, 5, 12], [0, 2, -12]); await W(2500); await shot('street');
  await set([1.2, 1.7, 2.4], [0, 1.1, 0]); await W(2000); await shot('hero');
  await page.evaluate(() => { const J = JAX, K = J.fightKit, p = new J.THREE.Vector3(8, 0, -85); K.golem(p.x - 1.5, p.z - 5); J.spawnFlyer(p.x + 1.5, p.z - 5); });
  await set([3, 2.6, 3], [0, 1.4, -5]); await W(3500);
  await page.evaluate(() => { const J = JAX, p = new J.THREE.Vector3(8, 0, -85); for (const G of J.golems) if (G.alive && G.pos.distanceTo(p) < 9) { const F = J.flyers.find(f => f.G === G); if (F) { F.root.position.set(p.x + 1.5, 2.2, p.z - 5); J.flyerHurt(F, .01, new J.THREE.Vector3(0, 0, -1)); } else if (G.mech) { G.pos.set(p.x - 1.5, G.pos.y, p.z - 5); try { J.hurtGolem(G, .01, new J.THREE.Vector3(0, 0, -1)); } catch (e) {} } } });
  await W(120); await shot('hit'); console.log(tm, v, 'done'); await ctx.close(); } }
catch (e) { console.log('ERR', e && e.message || e); } finally { await browser.close(); srv.kill(); }
