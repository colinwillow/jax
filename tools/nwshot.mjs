// NEON WATER frames + cost: node tools/nwshot.mjs <outdir> <DAY|NIGHT>  -- each style, then a ripple / blast / landing sequence (neon), draws / tris / frame ms
import { createRequire } from 'module';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const out = path.resolve(process.argv[2]); fs.mkdirSync(out, { recursive: true }); const tod = process.argv[3] || 'DAY', T = tod.toLowerCase();
const port = 9600 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const dev = { ...devices['iPhone 13'] }; delete dev.defaultBrowserType; const page = await (await browser.newContext(dev)).newPage();
page.on('pageerror', e => console.log('pageerror:', e.message));
await page.addInitScript(t => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); localStorage.setItem('jax.flt', 'OFF'); localStorage.setItem('jax.time2', t); localStorage.removeItem('jax.nwstyle'); localStorage.removeItem('jax.nwgrid'); } catch (e) {} }, tod);
await page.goto(`http://localhost:${port}/index.html?sb=neonwater&go=1&x=${Date.now()}`);
for (let w = 0; w < 1500; w++) { if (await page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.nw && JAX.nw.NW.built)).catch(() => false)) break; await new Promise(r => setTimeout(r, 1000)); }
await page.waitForTimeout(6000);
await page.evaluate(() => { for (const d of document.querySelectorAll('body div')) { const t = (d.textContent || '').trim(); if (/^SPIKE CATCHER|^BUILD \d+ · \d+ FPS/.test(t)) d.style.visibility = 'hidden'; } });
await page.evaluate(() => { JAX.camHook = (cam, P) => { P.hp = 999; cam.position.set(P.pos.x + 3, P.pos.y + 4.2, P.pos.z + 9); cam.lookAt(P.pos.x, P.pos.y + .6, P.pos.z - 14); cam.fov = 62; cam.updateProjectionMatrix(); }; });
const stat = () => page.evaluate(() => new Promise(res => { const R = JAX.renderer.info.render, a = { calls: R.calls, tris: R.triangles }; let n = 0, t0 = performance.now(); const f = () => { if (++n < 40) requestAnimationFrame(f); else res({ ...a, frameMs: +((performance.now() - t0) / 40).toFixed(1), her: JAX.nw.NW.mesh ? null : 'no mesh', err: JAX.nw.NW.err }); }; requestAnimationFrame(f); }));
for (const [v, n, gd] of [[1, 'real', 0], [0, 'neon25', 0], [0, 'neon125', 1], [0, 'neon06', 2], [2, 'mix', 0]]) { await page.evaluate(([v, gd]) => { JAX.nw.style(v); JAX.nw.grid(gd); }, [v, gd]); await page.waitForTimeout(1500); await page.screenshot({ path: path.join(out, `${T}_${n}.png`) }); console.log(T, n, JSON.stringify(await stat())); }
await page.evaluate(() => { JAX.nw.NW.mesh.visible = false; }); await page.waitForTimeout(800); console.log(T, 'water OFF', JSON.stringify(await stat())); await page.evaluate(() => { JAX.nw.NW.mesh.visible = true; });
if (!process.env.NOFX) { await page.evaluate(() => JAX.nw.style(+(window.__st || 0)), 0);
  const P0 = await page.evaluate(() => { const P = JAX.player || null; return null; });
  await page.evaluate(() => { const c = JAX.nw.NWU.uC.value; for (let i = 0; i < 3; i++) JAX.nw.ripple(c.x - 3 + i * 3, c.y - 6 - i * 2, .8); });   /* shots / skate-sized rings */
  await page.waitForTimeout(500); await page.screenshot({ path: path.join(out, `${T}_rings.png`) });
  await page.evaluate(() => { const c = JAX.nw.NWU.uC.value; JAX.nw.boom(c.x + 2, c.y - 12); });
  for (const [w, n] of [[150, 'a'], [500, 'b'], [900, 'c']]) { await page.waitForTimeout(w); await page.screenshot({ path: path.join(out, `${T}_blast_${n}.png`) }); }
  console.log('log', JSON.stringify(await page.evaluate(() => JAX.nw.NW.log.slice(-6)))); }
await browser.close(); srv.kill(); console.log('end');
