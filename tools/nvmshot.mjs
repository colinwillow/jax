// NATURE vs MACHINE (12n) check, headless: node tools/nvmshot.mjs <outdir>
// Boots ?sb=territory (TERRITORY SIDES: NATURE), STARTs (1 v 1), paints a mid-match board -- the south ~55 % NATURE (hers), the north MACHINE, a wavy front --
// lets it grow, then shoots: the OVERVIEW (green half under sun, metal half under smog), a CLOSE shot of the boundary at eye height, her chase camera.
// Prints JAX.nvm.stat() (share, sky step, the strong-nature blocks) + draws / tris.
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { spawn } from 'child_process'; import path from 'path'; import fs from 'fs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), out = path.resolve(process.argv[2] || '.'); fs.mkdirSync(out, { recursive: true });
const port = 9600 + Math.floor(Math.random() * 60), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage({ viewport: { width: 1100, height: 700 } });
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { const t = m.text(); if (/Shader Error|ERROR: 0:|natmach/.test(t)) errs.push(t.slice(0, 300)); });
await p.addInitScript(() => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); localStorage.setItem('jax.nvm', location.search.includes('nvmoff') ? 'OFF' : 'NATURE'); localStorage.setItem('jax.ter', JSON.stringify({ len: 15, size: 1 })); } catch (e) {} });
await p.goto(`http://localhost:${port}/index.html?sb=territory&go=1&noacct${process.argv[3] === 'off' ? '&nvmoff=1' : ''}`);
await p.waitForFunction(() => window.JAX && JAX.ter && JAX.nvm && JAX.ter.TER.built && JAX.ter.TER.placed && window.LOADDONE && !document.getElementById('load'), null, { timeout: 600000, polling: 500 });
const log = s => console.log('STEP ' + s + ' ' + new Date().toISOString().slice(11, 19)); log('booted');
await p.evaluate(() => JAX.ter.start()); await p.waitForTimeout(4000);
const r = {}; r.s0 = await p.evaluate(() => JAX.nvm.stat());
await p.evaluate(() => { const st = document.createElement('style'); st.id = 'hidehud'; st.textContent = 'body > *:not(canvas) { visibility: hidden !important; }'; document.head.appendChild(st);
  const J = window.JAX, R = J.renderer, r0 = R.render.bind(R); window.__cam = null;
  R.render = (sc, cam) => { if (cam === J.camera) { if (window.__pin) window.__pin(); if (window.__cam) { const [q, l, f] = window.__cam; cam.position.set(...q); cam.lookAt(...l); cam.fov = f; cam.far = 3000; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); if (J.ngrass) J.ngrass.NGR.u.uC.value.copy(cam.position); } }
    const o = r0(sc, cam); if (cam === J.camera) window.__info = { calls: R.info.render.calls, tris: R.info.render.triangles }; return o; };
  /* the mid-match board: a wavy front, nature (team 0) south of it */
  const T = J.ter.TER, N = T.N; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const f = 25 + Math.round(3.5 * Math.sin(i * .33) + 2 * Math.sin(i * .9 + 1)); J.ter.set(i, j, j >= f ? 0 : 1); }
  for (const d of T.decks) for (let j = 0; j < d.nz; j++) for (let i = 0; i < d.nx; i++) J.ter.set(i, d.row + j, d.z0 > T.C[1] * 32 + 6 ? 0 : 1);
  const P = J.player; window.__pin = () => { P.pos.set(T.C[0] * 32 + 70, 0, T.C[1] * 32 + 100); P.vel.set(0, 0, 0); }; });   /* her off to the side (painting nothing) */
await p.waitForTimeout(3000); await p.evaluate(() => { JAX.nvm.grown(); JAX.nvm.sky && JAX.nvm.sky(); JAX.nvm.tree && JAX.nvm.tree(); }); await p.waitForTimeout(20000);
r.s1 = await p.evaluate(() => JAX.nvm.stat());
const fms = () => p.evaluate(() => new Promise(res => { let n = 0; const t0 = performance.now(); const f = () => { if (++n >= 6) res(+((performance.now() - t0) / n).toFixed(0)); else requestAnimationFrame(f); }; requestAnimationFrame(f); }));   /* mean frame ms (headless: relative only) */
const C = await p.evaluate(() => [JAX.ter.TER.C[0] * 32, JAX.ter.TER.C[1] * 32]);
log('overview'); await p.evaluate(([x, z]) => { window.__cam = [[x - 120, 24, z + 95], [x + 10, 6, z - 10], 62]; }, C); await p.waitForTimeout(6000); await p.screenshot({ path: path.join(out, 'nvm_overview.png') }); r.overview = await p.evaluate(() => window.__info); r.overview.ms = await fms();
await p.evaluate(([x, z]) => { window.__cam = [[x + 30, 26, z + 140], [x - 5, 4, z - 30], 64]; }, C); await p.waitForTimeout(5000); await p.screenshot({ path: path.join(out, 'nvm_overview2.png') });
log('close'); await p.evaluate(([x, z]) => { const T = JAX.ter.TER, i = 12, f = 25 + Math.round(3.5 * Math.sin(i * .33) + 2 * Math.sin(i * .9 + 1)), zb = z - 112 + f * 4; window.__cam = [[x - 104 + i * 4 - 5, 1.7, zb + 7], [x - 104 + i * 4 + 9, .3, zb - 2], 62]; }, C);
await p.waitForTimeout(5000); await p.screenshot({ path: path.join(out, 'nvm_boundary.png') }); r.close = await p.evaluate(() => window.__info); r.close.ms = await fms();
log('chase'); await p.setViewportSize({ width: 390, height: 844 }); await p.evaluate(([x, z]) => { window.__cam = null; const P = JAX.player; window.__pin = () => { P.pos.set(x + 6, 0, z + 20); P.vel.set(0, 0, 0); }; const e = document.getElementById('hidehud'); if (e) e.disabled = true; }, C);
await p.waitForTimeout(6000); await p.screenshot({ path: path.join(out, 'nvm_chase.png') }); r.chase = await p.evaluate(() => window.__info); r.chase.ms = await fms();
r.s2 = await p.evaluate(() => JAX.nvm.stat());
console.log(JSON.stringify({ r, errs })); await b.close(); srv.kill();
