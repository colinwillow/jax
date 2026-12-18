// THE BOARD (12q) check, headless: node tools/brdshot.mjs <outdir> [seed]
// Boots ?sb=board, claims a few plates (hers + the enemy's) so the takeover paint shows, then shoots: TOP-DOWN, two GROUND-LEVEL views (her chase camera
// toward the spire; across the canal), NIGHT (the game's own time: NIGHT). Prints the plate API probe, JAX.board.stat(), draws / tris, frame ms.
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { spawn } from 'child_process'; import path from 'path'; import fs from 'fs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), out = path.resolve(process.argv[2] || '.'), seed = process.argv[3] || '7'; fs.mkdirSync(out, { recursive: true });
const port = 9700 + Math.floor(Math.random() * 60), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage({ viewport: { width: 1100, height: 700 } });
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { const t = m.text(); if (/Shader Error|ERROR: 0:|board/.test(t) && !/LD /.test(t)) errs.push(t.slice(0, 300)); });
await p.addInitScript(() => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); const bl = new URLSearchParams(location.search).get('ngblade'); if (bl) localStorage.setItem('jax.ngblade', bl); } catch (e) {} });
const blade = process.argv[4] || ''; await p.goto(`http://localhost:${port}/index.html?sb=board&go=1&noacct&seed=${seed}${blade ? '&ngblade=' + blade : ''}`);
await p.waitForFunction(() => window.JAX && JAX.board && JAX.board.BRD.built && window.LOADDONE && !document.getElementById('load'), null, { timeout: 600000, polling: 500 });
const log = s => console.log('STEP ' + s + ' ' + new Date().toISOString().slice(11, 19)); log('booted'); await p.waitForTimeout(4000);
const r = {}; r.stat = await p.evaluate(() => JAX.board.stat()); r.err = await p.evaluate(() => JAX.board.BRD.err);
r.api = await p.evaluate(() => { const L = JAX.board.plates(), q = L[0], at = JAX.board.plateAt(q.x + .4, q.z - .3), miss = JAX.board.plateAt(q.x + 9, q.z + 9); const c = JAX.board.claim(q.id, 0); return { n: L.length, at: at && { id: at.id, center: at.center.toArray().map(v => +v.toFixed(2)), owner: at.owner }, miss, claimed: c && c.owner }; });
// a mid-game: the plaza ring half hers, two clusters the enemy's, a rough-ground cluster hers
await p.evaluate(() => { const L = JAX.board.plates(); L.slice(0, 3).forEach(q => JAX.board.claim(q.id, 0)); L.slice(3, 5).forEach(q => JAX.board.claim(q.id, 1)); L.slice(6, 9).forEach(q => JAX.board.claim(q.id, 1)); L.slice(16, 20).forEach(q => JAX.board.claim(q.id, 0)); });
await p.evaluate(() => { const st = document.createElement('style'); st.id = 'hidehud'; st.textContent = 'body > *:not(canvas) { visibility: hidden !important; }'; document.head.appendChild(st);
  const J = window.JAX, R = J.renderer, r0 = R.render.bind(R); window.__cam = null;
  R.render = (sc, cam) => { if (window.__nofog && sc.fog) { sc.fog.near = 1e5; sc.fog.far = 2e5; } if (cam === J.camera && window.__cam) { const [q, l, f] = window.__cam; cam.position.set(...q); cam.lookAt(...l); cam.fov = f; cam.far = 3000; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); if (J.ngrass) J.ngrass.NGR.u.uC.value.copy(cam.position); }
    const o = r0(sc, cam); if (cam === J.camera) window.__info = { calls: R.info.render.calls, tris: R.info.render.triangles }; return o; }; });
await p.waitForTimeout(25000);   /* the paint eases in */
const fms = () => p.evaluate(() => new Promise(res => { let n = 0; const t0 = performance.now(); const f = () => { if (++n >= 6) res(+((performance.now() - t0) / n).toFixed(0)); else requestAnimationFrame(f); }; requestAnimationFrame(f); }));
const C = await p.evaluate(() => [JAX.board.BRD.C[0] * 32, JAX.board.BRD.C[1] * 32]);
log('top'); await p.evaluate(([x, z]) => { window.__cam = [[x, 105, z + 1], [x, 0, z], 68]; JAX.board.clouds(false); window.__nofog = 1; window.__af = (typeof AFOG !== 'undefined') ? 1 : 0; JAX.board.BRD.noFog = 1; }, C); await p.waitForTimeout(5000); await p.screenshot({ path: path.join(out, 'brd_top.png') }); await p.evaluate(() => { JAX.board.clouds(true); JAX.board.BRD.noFog = 0; window.__nofog = 0; }); r.top = { ...(await p.evaluate(() => window.__info)), ms: await fms() };
log('ground1'); await p.evaluate(([x, z]) => { window.__cam = [[x + 6, 2.2, z + 40], [x, 6, z], 60]; }, C); await p.waitForTimeout(5000); await p.screenshot({ path: path.join(out, 'brd_ground_spire.png') }); r.g1 = { ...(await p.evaluate(() => window.__info)), ms: await fms() };
log('ground2'); await p.evaluate(([x, z]) => { const L = JAX.board.BRD.L, cz = L.canalZ; window.__cam = [[x - 30, 2.4, z + cz + 9], [x + 10, 1.5, z + cz - 8], 62]; }, C); await p.waitForTimeout(5000); await p.screenshot({ path: path.join(out, 'brd_ground_canal.png') }); r.g2 = { ...(await p.evaluate(() => window.__info)), ms: await fms() };
log('night'); await p.evaluate(([x, z]) => { window.__cam = [[x - 55, 22, z + 60], [x, 4, z - 4], 55]; }, C); await p.waitForTimeout(5000); await p.screenshot({ path: path.join(out, 'brd_night.png') }); r.night = { ...(await p.evaluate(() => window.__info)), ms: await fms() };
// GRASS: close + mid on a nature-held cluster (hers: plates 16-19, the rough-ground cluster)
log('grass'); { const q = await p.evaluate(() => { const L = JAX.board.plates().filter(p => p.owner === 0), c = L[L.length - 1]; return [c.x, c.y, c.z]; });
  await p.evaluate(([x, y, z]) => { window.__cam = [[x + 3.2, y + 1.1, z + 3.6], [x - 1, y + .2, z - 1], 60]; }, q); await p.waitForTimeout(5000); await p.screenshot({ path: path.join(out, 'brd_grass_close.png') }); r.gclose = { ...(await p.evaluate(() => window.__info)), ms: await fms() };
  await p.evaluate(([x, y, z]) => { window.__cam = [[x + 9, y + 4, z + 10], [x, y, z], 58]; }, q); await p.waitForTimeout(5000); await p.screenshot({ path: path.join(out, 'brd_grass_mid.png') }); r.gmid = { ...(await p.evaluate(() => window.__info)), ms: await fms() }; }
log('chase'); await p.setViewportSize({ width: 390, height: 844 }); await p.evaluate(() => { window.__cam = null; const e = document.getElementById('hidehud'); if (e) e.disabled = true; }); await p.waitForTimeout(5000); await p.screenshot({ path: path.join(out, 'brd_chase.png') }); r.chase = { ...(await p.evaluate(() => window.__info)), ms: await fms() };
console.log(JSON.stringify({ r, errs })); await b.close(); srv.kill();
