// NIGHT ALLEY TOON vs REAL: node tools/nareal.mjs <outdir>  -- the 4 views in both looks, a per-piece COST LADDER at Colin's framing (REAL R1 -> +shadows ->
// +mirror -> +air -> +camera), the camera on / off. Exposure settles before each frame.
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
await page.addInitScript(F => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); localStorage.setItem('jax.flt', F.flt || 'OFF'); if (F.flt) localStorage.setItem('jax.fltcurve', '0'); localStorage.setItem('jax.nalook', F.look || 'REAL'); localStorage.setItem('jax.time2', 'NIGHT'); } catch (e) {} }, { flt: process.env.FLT || '', look: process.env.LOOK0 || '' });
await page.goto(`http://localhost:${port}/index.html?sb=nightalley&go=1&x=${Date.now()}`);
for (let w = 0; w < 600; w++) { if (await page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.alley && JAX.alley.NA.built && JAX.alley.NAR)).catch(() => false)) break; await new Promise(r => setTimeout(r, 1000)); }
await page.waitForTimeout(5000);
await page.evaluate(() => { for (const d of document.querySelectorAll('body div')) { const t = (d.textContent || '').trim(); if (/^SPIKE CATCHER|^BUILD \d+ · \d+ FPS/.test(t)) d.style.visibility = 'hidden'; } });
const Y = await page.evaluate(() => JAX.alley.NA.y);
const cam = (pos, look, her, fov = 60) => page.evaluate(([pos, look, her, fov]) => { JAX.camHook = (cam, P) => { P.hp = 999; if (her) { P.pos.set(...her); P.vel.set(0, 0, 0); } cam.position.set(...pos); cam.lookAt(...look); cam.fov = fov; cam.updateProjectionMatrix(); }; }, [pos, look, her, fov]);
const stat = () => page.evaluate(() => new Promise(res => { const R = JAX.renderer.info.render, a = { calls: R.calls, tris: R.triangles, programs: JAX.renderer.info.programs.length }; let n = 0, t0 = performance.now(); const f = () => { if (++n < 30) requestAnimationFrame(f); else res({ ...a, frameMs: +((performance.now() - t0) / 30).toFixed(1), err: JAX.alley.NAR.err }); }; requestAnimationFrame(f); }));
const shot = async (n, w = 1500) => { await page.waitForTimeout(w); await page.screenshot({ path: path.join(out, n + '.png') }); console.log(n, JSON.stringify(await stat())); if (process.env.PROGS) fs.writeFileSync(path.join(out, n + '_progs.json'), JSON.stringify(await page.evaluate(() => JAX.renderer.info.programs.map(p => p.name + ' :: ' + p.cacheKey)))); };
const set = o => page.evaluate(o => { const A = JAX.alley; if (o.look === 'REAL' && !window.__k0) window.__k0 = JAX.renderer.info.programs.map(p => p.cacheKey); if ('look' in o) A.look(o.look); for (const k of ['shadows', 'mirror', 'air', 'cam']) if (k in o) A[k](o[k]); }, o);
const V = { bfull: [[-1.5, Y + 1.7, 14], [0, Y + 8, 40], [-1, Y + .05, 17], 74], bscaf: [[-7, Y + 1.7, 29.5], [-11.6, Y + 5, 39.5], [-5.6, Y + .05, 31], 64], wallfoot: [[-1.6, Y + 1.5, 1.6], [-4.9, Y + .5, 6.2], [.6, Y + .05, 3], 60], cornr: [[1.4, Y + 1.9, 18.4], [-5.2, Y + 1.7, 22.4], [2.4, Y + .05, 20], 60], floor2: [[-5.5, Y + 3.1, 27], [-13, Y + .6, 33.5], [-8.6, Y + .05, 30], 62], board: [[11.8, Y + 1.7, 39.2], [-1, Y + 2.4, 29.5], [9.6, Y + .05, 36.6], 72], corner: [[1, Y + 9, 18], [13, Y + 3, 38], [8, Y + .05, 30], 60], wide: [[1, Y + 7.5, -41], [0, Y + 2.5, 12], [0, Y + .05, -33], 62], ref: [[4.1, Y + 1.7, -29.5], [-.6, Y + 3.6, 30], [3.1, Y + .05, -25.2], 58], lamp: [[1.6, Y + 2.3, -10.8], [-2.4, Y + 1.5, -5.4], [-2.6, Y + .05, -6], 55], floor: [[.6, Y + 1.05, -38], [0, Y + .2, 4], [0, Y + .05, -33], 58], plaza: [[3.2, Y + 1.7, 9.5], [-.5, Y + 5.2, 40], [1.6, Y + .05, 12.5], 62], lampup: [[.9, Y + 2.2, -2.2], [-3.4, Y + 5, -6], [1.6, Y + .05, -3.4], 62], wlamp: [[2.6, Y + 2.2, 15.9], [4.6, Y + 3.6, 18.6], [3.4, Y + .05, 17.4], 58], lampfoot: [[-1.7, Y + 1.5, -3.6], [-4.1, Y + 1.1, -6], [-1, Y + .05, -9], 55], dump: [[-.6, Y + 1.9, -6.6], [-3.6, Y + .7, -10.6], [.4, Y + .05, -9], 60], crates: [[-1, Y + 1.5, .9], [-4, Y + .5, -1.2], [1.2, Y + .05, -.5], 55], bags: [[-11.2, Y + 1.2, 32.6], [-13.4, Y + .3, 29.6], [-9, Y + .05, 30], 58], fire: [[-.8, Y + 1.9, -8.4], [4.8, Y + 4.6, -15.4], [1.2, Y + .05, -10.4], 66], lwall: [[2.6, Y + 1.8, 5.6], [-5, Y + 3.9, 11.6], [.2, Y + .05, 7.4], 66], plzr: [[3, Y + 1.8, 24], [14, Y + 4.4, 31.5], [5.4, Y + .05, 26], 66], hero: [[2.3, Y + 1.35, 15.3], [4.4, Y + 3.1, 40], [2.9, Y + .05, 17.5], 76] };
const ALL = { shadows: true, mirror: true, air: true, cam: true };
// the COST LADDER at Colin's framing
if (!process.env.VIEWS) { await cam(...V.ref); await page.waitForTimeout(3000);
for (const [n, o] of [['toon', { look: 'TOON' }], ['r1', { look: 'REAL', shadows: false, mirror: false, air: false, cam: false }], ['r2', { shadows: true }], ['r3', { mirror: true }], ['r4', { air: true }], ['r5', { cam: true }]]) { await set(o); await shot('ladder_' + n, 3000); } }
// the 4 views, TOON | REAL (all pieces)
for (const v of (process.env.VIEWS || 'wide,ref,lamp,floor').split(',')) { await cam(...V[v]); await set({ look: 'TOON' }); await shot(v + '_toon', 2500); if (process.env.TOONONLY) continue; await set({ look: 'REAL', ...ALL }); await shot(v + '_real', 3500); if (process.env.MIX) { await set({ look: 'MIX', ...ALL }); await shot(v + '_mix', 3500); } }
if (process.env.LAND) { await page.setViewportSize({ width: 844, height: 390 }); await cam(...V.hero); await set({ look: 'MIX', ...ALL }); await shot('hero_mix_land', 4000); await set({ look: 'TOON' }); await shot('hero_toon_land', 2500); }   /* a LANDSCAPE check against the 16:9 ref */
// the lamp SHOT OUT, REAL
if (!process.env.VIEWS) { await cam(...V.lamp); await page.waitForTimeout(2000); await page.evaluate(([Y]) => JAX.alley.shoot([-2.4, Y + 1.4, -6.6], [-.4, 4.2, .6]), [Y]); await shot('out_real', 1800); await set({ look: 'TOON' }); await shot('out_toon', 1500); }
if (process.env.EVAL) console.log('EVAL', JSON.stringify(await page.evaluate(e => { try { return (0, eval)(e); } catch (x) { return String(x); } }, process.env.EVAL)));
console.log('flt', await page.evaluate(() => JAX.KL ? JAX.KL.flt.mode : 'n/a'));
console.log('NEW PROGRAMS after the first REAL switch:', JSON.stringify(await page.evaluate(() => JAX.renderer.info.programs.filter(p => !(window.__k0 || []).includes(p.cacheKey)).map(p => p.name + ' :: ' + p.cacheKey.slice(0, 110)))));
await browser.close(); srv.kill(); console.log('end');
