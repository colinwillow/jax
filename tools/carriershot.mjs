// CARRIER frames (12n, ?sb=mixstyles): node tools/carriershot.mjs <outdir> [--tag=before] [--rapier=DIR] -- close, from her level below, far
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { mkdirSync, existsSync, readFileSync } from 'fs'; import path from 'path';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const arg = k => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : null; };
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), out = path.resolve(process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : '.'); mkdirSync(out, { recursive: true });
const SB = 'mixstyles', TAG = arg('tag') || 'now';
const port = 9400 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const W = ms => new Promise(r => setTimeout(r, ms));
try { const dev = { ...devices['iPhone 13'] }; delete dev.defaultBrowserType; const ctx = await browser.newContext({ ...dev, viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 }); const page = await ctx.newPage();
  const rdir = arg('rapier'); if (rdir && existsSync(rdir)) await page.route(/cdn\.jsdelivr\.net\/npm\/@dimforge\/rapier3d-compat@[^/]+\/dist\/(.*)$/, (r, req) => { const f = path.join(rdir, 'dist', req.url().split('/dist/')[1].split('?')[0]); r.fulfill({ status: 200, contentType: 'text/javascript', body: readFileSync(f) }); });
  page.on('pageerror', e => console.log('pageerror:', e.message.slice(0, 200)));
  await page.addInitScript(([ls]) => { try { for (const [k, v] of [['jax.alive', 'ok'], ['jax.crashes', '0'], ['jax.flt', 'OFF'], ['jax.god', '1']]) localStorage.setItem(k, v); const o = JSON.parse(ls || '{}'); for (const k in o) localStorage.setItem(k, o[k]); } catch (e) {} }, [arg('ls') || '{}']);
  await page.goto(`http://localhost:${port}/index.html?sb=${SB}&go=1&x=${Date.now()}`);
  for (let w = 0; w < 600; w++) { if (await page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.frx && JAX.frx.ready && JAX.frx.placed && !JAX.frx.warmF && (JAX.frx.phys !== 'RAPIER' || JAX.frx.wReady))).catch(() => false)) break; await W(1000); }
  await W(2500); await page.evaluate(() => { for (const d of document.querySelectorAll('body div')) { const t = (d.textContent || '').trim(); if (/^SPIKE CATCHER|^BUILD \d+ · \d+ FPS/.test(t)) d.style.visibility = 'hidden'; } });
  const info = await page.evaluate(() => JAX.frx.houses.map(H => ({ n: H.name, x: H.x, z: H.z, lo: H.J.lo, hi: H.J.hi })));
  if (arg('eval')) { console.log('EVAL', JSON.stringify(await page.evaluate(arg('eval')))); throw 'done'; }
  const cr = info.find(o => o.n === 'carrier'); const shot = n => page.screenshot({ path: path.join(out, `carrier_${TAG}_${n}.png`) });
  const cam = (p, l, fov = 60) => page.evaluate(([p, l, fov]) => { JAX.camHook = (c, P) => { P.vel.set(0, 0, 0); P.hp = 999; c.position.set(...p); c.lookAt(...l); if (c.fov !== fov) { c.fov = fov; c.updateProjectionMatrix(); } }; }, [p, l, fov]);
  if (arg('night')) await page.evaluate(v => { try { JAX.TIME.f = +v; } catch (e) {} }, arg('night'));
  await cam([cr.x + 16, 31, cr.z + 26], [cr.x + 1, 25.3, cr.z], 55); await W(3000); await shot('close');
  await cam([cr.x - 9, 6, cr.z + 22], [cr.x, 23, cr.z], 60); await W(2500); await shot('below');   /* from her level, looking up at it */
  await cam([cr.x + 30, 18, cr.z - 34], [cr.x, 22, cr.z], 50); await W(2500); await shot('far');
} catch (e) { if (e !== 'done') console.log('ERR', e && e.message || e); } finally { await browser.close(); srv.kill(); }
