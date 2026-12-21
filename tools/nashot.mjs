// NIGHT ALLEY frames + cost: node tools/nashot.mjs <outdir>  -- wide, her under a lamp, the lamp shot out (flicker -> dark), the wet-floor streaks (low)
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
page.on('pageerror', e => console.log('pageerror:', e.message)); page.on('console', m => { if (m.type() === 'error' && !/404|AudioContext/.test(m.text())) console.log('console:', m.text().slice(0, 300)); });
await page.addInitScript(look => { try { localStorage.setItem('jax.nalook', look); localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); localStorage.setItem('jax.flt', 'OFF'); localStorage.setItem('jax.time2', 'NIGHT'); } catch (e) {} }, process.env.LOOK || 'TOON');
await page.goto(`http://localhost:${port}/index.html?sb=nightalley&go=1&x=${Date.now()}`);
for (let w = 0; w < 600; w++) { if (await page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.alley && JAX.alley.NA.built)).catch(() => false)) break; await new Promise(r => setTimeout(r, 1000)); }
await page.waitForTimeout(6000);
await page.evaluate(() => { for (const d of document.querySelectorAll('body div')) { const t = (d.textContent || '').trim(); if (/^SPIKE CATCHER|^BUILD \d+ · \d+ FPS/.test(t)) d.style.visibility = 'hidden'; } });
const Y = await page.evaluate(() => JAX.alley.NA.y); console.log('err', await page.evaluate(() => JAX.alley.NA.err), 'real', await page.evaluate(() => JAX.alley.NAR ? JSON.stringify({ look: JAX.alley.NAR.look, err: JAX.alley.NAR.err, warm: JAX.alley.NAR.warm, exp: +JAX.alley.NAR.exp.toFixed(2) }) : 'none'), 'kit', await page.evaluate(() => JAX.alley.NA.neons.length + ' spills, log ' + JSON.stringify(JAX.alley.NA.log)), 'lamps', JSON.stringify(await page.evaluate(() => JAX.alley.lamps())));
const cam = (pos, look, her, fov = 60) => page.evaluate(([pos, look, her, fov]) => { JAX.camHook = (cam, P) => { P.hp = 999; if (her) { P.pos.set(...her); P.vel.set(0, 0, 0); } cam.position.set(...pos); cam.lookAt(...look); cam.fov = fov; cam.updateProjectionMatrix(); }; }, [pos, look, her, fov]);
const stat = () => page.evaluate(() => new Promise(res => { const R = JAX.renderer.info.render, a = { calls: R.calls, tris: R.triangles, programs: JAX.renderer.info.programs ? JAX.renderer.info.programs.length : null }; let n = 0, t0 = performance.now(); const f = () => { if (++n < 40) requestAnimationFrame(f); else res({ ...a, frameMs: +((performance.now() - t0) / 40).toFixed(1), err: JAX.alley.NA.err }); }; requestAnimationFrame(f); }));
const shot = async (n, w = 1500) => { await page.waitForTimeout(w); await page.screenshot({ path: path.join(out, n + '.png') }); console.log(n, JSON.stringify(await stat())); };
await cam([1, Y + 7.5, -41], [0, Y + 2.5, 12], [0, Y + .05, -33], 62); await shot('a_wide', 2500);
await cam([4.1, Y + 1.7, -29.5], [-.6, Y + 3.6, 30], [3.1, Y + .05, -25.2], 58); await shot('g_ref', 1800);   /* Colin's ref framing: behind her at the warm wall lamp, down the alley to the billboard */
await cam([1.6, Y + 2.3, -10.8], [-2.4, Y + 1.5, -5.4], [-2.6, Y + .05, -6], 55); await shot('b_lamp');
const P0 = await page.evaluate(() => JAX.renderer.info.programs.map(p => p.cacheKey));
if (process.env.LOOK === 'REAL') { await page.waitForTimeout(4000); await page.evaluate(() => JAX.alley.shadows(false)); await shot('b_lamp_noshadow', 1500); await page.evaluate(() => { JAX.alley.shadows(true); JAX.alley.NAR.smOff = true; }); await shot('b_lamp_hmonly', 1500); await page.evaluate(() => { JAX.alley.NAR.smOff = false; }); await shot('b_lamp_shadow', 1500); console.log('exp', await page.evaluate(() => JAX.alley.NAR.exp.toFixed(2))); await cam([4.1, Y + 1.7, -29.5], [-.6, Y + 3.6, 30], [3.1, Y + .05, -25.2], 58); await page.waitForTimeout(4000); await page.evaluate(() => JAX.alley.shadows(false)); await shot('g_ref_noshadow', 1500); await page.evaluate(() => JAX.alley.shadows(true)); await shot('g_ref_shadow', 1200); await cam([1.6, Y + 2.3, -10.8], [-2.4, Y + 1.5, -5.4], [-2.6, Y + .05, -6], 55); }
await page.evaluate(([Y]) => JAX.alley.shoot([-2.4, Y + 1.4, -6.6], [-2.8 - -2.4, Y + 5.6 - (Y + 1.4), -6 - -6.6]), [Y]); await shot('c_out_flicker', 120); await shot('d_out_dark', 1600);
console.log('log', JSON.stringify(await page.evaluate(() => JAX.alley.NA.log))); console.log('new programs', JSON.stringify(await page.evaluate(P0 => JAX.renderer.info.programs.filter(p => !P0.includes(p.cacheKey)).map(p => p.name + ' :: ' + p.cacheKey.slice(0, 220)), P0)));
await page.evaluate(() => JAX.alley.relight());
await cam([.6, Y + 1.05, -38], [0, Y + .2, 4], [0, Y + .05, -33], 58); await shot('e_streaks');
if (process.env.LOOK === 'REAL') { for (const [n, c] of [['wide', [[1, Y + 7.5, -41], [0, Y + 2.5, 12], [0, Y + .05, -33], 62]], ['ref', [[4.1, Y + 1.7, -29.5], [-.6, Y + 3.6, 30], [3.1, Y + .05, -25.2], 58]]]) { await cam(...c); await page.waitForTimeout(3000); await page.evaluate(() => JAX.alley.air(false)); await shot('h_' + n + '_noair', 1500); await page.evaluate(() => JAX.alley.air(true)); await shot('h_' + n + '_air', 1500); await page.evaluate(() => JAX.alley.cam(false)); await shot('i_' + n + '_nocam', 1500); console.log('flt', await page.evaluate(() => JAX.alley.NAR.prevFlt + ' -> ' + (window.JAX.KL ? JAX.KL.flt.mode : '?'))); await page.evaluate(() => JAX.alley.cam(true)); await shot('i_' + n + '_cam', 1500); } await cam([.6, Y + 1.05, -38], [0, Y + .2, 4], [0, Y + .05, -33], 58); }
if (process.env.LOOK === 'REAL') { await page.evaluate(() => JAX.alley.mirror(false)); await shot('e_streaks_analytic', 1500); await page.evaluate(() => JAX.alley.mirror(true)); await shot('e_streaks_mirror', 1500); }
for (const q of ['HIGH', 'LOW']) { await page.evaluate(q => JAX.alley.quality(q), q); await cam([1, Y + 7.5, -41], [0, Y + 2.5, 12], [0, Y + .05, -33], 62); await shot('q_' + q.toLowerCase() + '_wide', 1500); await cam([4.1, Y + 1.7, -29.5], [-.6, Y + 3.6, 30], [3.1, Y + .05, -25.2], 58); await shot('q_' + q.toLowerCase() + '_ref', 1500); }
await page.evaluate(() => JAX.alley.quality('AUTO'));
await page.evaluate(() => { for (const m of JAX.alley.NA.meshes) m.visible = false; }); await shot('f_alley_off', 800); await page.evaluate(() => { for (const m of JAX.alley.NA.meshes) m.visible = true; });
await browser.close(); srv.kill(); console.log('end');
