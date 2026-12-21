// ROAD KIT frames + cost + checks: node tools/rdshot.mjs <outdir>  -- aerial, the banked sweeper low, her on the camber, the truck parked on the bank;
// prints draws / tris / frame ms, the bank sign check (the inside of each turn lower), the edge-seam check (road vs ground at the kerb / apron) and the query cost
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
page.on('pageerror', e => console.log('pageerror:', e.message)); page.on('console', m => { if ((m.type() === 'error' || /roads/.test(m.text())) && !/404|AudioContext/.test(m.text())) console.log('console:', m.text().slice(0, 300)); });
await page.addInitScript(() => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); localStorage.setItem('jax.flt', 'OFF'); } catch (e) {} });
await page.goto(`http://localhost:${port}/index.html?sb=roads&go=1&x=${Date.now()}`);
for (let w = 0; w < 600; w++) { if (await page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.roads && JAX.roads.RD.built)).catch(() => false)) break; await new Promise(r => setTimeout(r, 1000)); }
await page.waitForTimeout(5000);
await page.evaluate(() => { for (const d of document.querySelectorAll('body div')) { const t = (d.textContent || '').trim(); if (/^SPIKE CATCHER|^BUILD \d+ · \d+ FPS/.test(t)) d.style.visibility = 'hidden'; } });
const info = await page.evaluate(() => { const { RD, RDK } = JAX.roads, r = RD.roads[0]; return { len: Math.round(r.len), n: r.n, draws: RD.draws, tris: RD.tris, buildMs: RD.buildMs, O: RD.O.toArray(), err: RD.err }; }); console.log('kit', JSON.stringify(info));
/* checks: the bank sign (on every sample with |g| > .05: the plane 4 m to the turn's inside is lower), seams (the ground just past the apron within 10 cm under the road's apron end; the ground never ABOVE the road on it) */
console.log('checks', JSON.stringify(await page.evaluate(() => { const { RD, RDK } = JAX.roads, r = RD.roads[0]; const where = []; let bad = 0, banked = 0, maxG = 0, poke = 0, gap = 0, maxGap = 0, jumps = 0, maxJ = 0;
  for (let i = 0; i < r.n; i++) { const g = r.G[i]; maxG = Math.max(maxG, Math.abs(g)); if (Math.abs(g) > .05) { banked++; const a = (i - 3 + r.n) % r.n, b = (i + 3) % r.n; const hx = (r.X[a] + r.X[b]) / 2, hz = (r.Z[a] + r.Z[b]) / 2;   /* the chord's midpoint is on the inside */
      const nx = -r.TZ[i], nz = r.TX[i], inSide = Math.sign((hx - r.X[i]) * nx + (hz - r.Z[i]) * nz); if (inSide * g > 0) bad++; }
    for (const sd of [-1, 1]) { const nx = -r.TZ[i], nz = r.TX[i]; let prev = null;
      for (let u = 0; u <= r.W[i] + RDK.kw + RDK.apron + 6; u += .25) { const x = r.X[i] + nx * u * sd, z = r.Z[i] + nz * u * sd, h = JAX.roads.ground(x, z, r.Y[i] + 50), rr = JAX.roads.at(x, z), t = JAX.roads.terr(x, z);
        if (rr && t > rr.h + .01 && Math.abs(rr.u) < rr.w + RDK.kw) poke++; if (prev !== null) { const j = Math.abs(h - prev); if (j > .12) { jumps++; maxJ = Math.max(maxJ, j); if (jumps <= 6) where.push({ i, sd, u: +u.toFixed(2), prev: +(prev - r.Y[i]).toFixed(2), h: +(h - r.Y[i]).toFixed(2), road: rr ? +(rr.h - r.Y[i]).toFixed(2) : null, terr: +(t - r.Y[i]).toFixed(2), g: +r.G[i].toFixed(3) }); } } prev = h; } } }
  return { banked, bankSignBad: bad, maxBankDeg: +(Math.atan(maxG) * 57.3).toFixed(1), groundPokesThroughRoad: poke, lateralJumpsOver12cm: jumps, maxJump: +maxJ.toFixed(3), where }; })));
const cam = (pos, look, her, fov = 60) => page.evaluate(([pos, look, her, fov]) => { const O = JAX.roads.RD.O; JAX.camHook = (cam, P) => { P.hp = 999; if (her) { P.pos.set(O.x + her[0], her[1], O.z + her[2]); P.vel.set(0, 0, 0); } cam.position.set(O.x + pos[0], O.y + pos[1], O.z + pos[2]); cam.lookAt(O.x + look[0], O.y + look[1], O.z + look[2]); cam.fov = fov; cam.updateProjectionMatrix(); }; }, [pos, look, her, fov]);
const stat = () => page.evaluate(() => new Promise(res => { const R = JAX.renderer.info.render, a = { calls: R.calls, tris: R.triangles, programs: JAX.renderer.info.programs ? JAX.renderer.info.programs.length : null }; let n = 0, t0 = performance.now(); const f = () => { if (++n < 30) requestAnimationFrame(f); else res({ ...a, frameMs: +((performance.now() - t0) / 30).toFixed(1), q: JAX.roads.probe() }); }; requestAnimationFrame(f); }));
const shot = async (n, w = 1500) => { if (process.env.NOSHOT) return; await page.waitForTimeout(w); await page.screenshot({ path: path.join(out, n + '.png') }); console.log(n, JSON.stringify(await stat())); };
await cam([-60, 120, -170], [80, 0, 0], null, 60); await shot('a_aerial', 2500);
await cam([30, 14, 60], [95, 2, 108], null, 60); await shot('b_sweeper', 1800);
await cam([128, 9, 60], [100, 3, 110], null, 60); await shot('c_bank_side', 1500);
await cam([0, 2.2, -112], [0, 2.5, -20], null, 62); await shot('d_start_crest', 1500);
await cam([110, 6, -80], [75, 0, -110], null, 60); await shot('e_chicane', 1500);
/* the truck parked on the bank: its roll should follow the camber */
const tk = await page.evaluate(async () => { const { RD } = JAX.roads, r = RD.roads[0]; let bi = 0, bg = 0; for (let i = 0; i < r.n; i++) if (Math.abs(r.G[i]) > bg) { bg = Math.abs(r.G[i]); bi = i; }
  const p = JAX.roads.truckAt(bi, 0); await new Promise(res => setTimeout(res, 2500)); const P = JAX.roads.truckPose(); const tr = []; for (let k = 0; k < 4; k++) { await new Promise(res => setTimeout(res, 400)); const q = JAX.roads.truckPose(); tr.push([+q.px.toFixed(1), +q.pz.toFixed(1), +q.py.toFixed(2), +q.gq.toFixed(2), +q.fb.toFixed(2), +(q.y - p[1]).toFixed(2), +(q.roll * 57.3).toFixed(1), q.on, q.built, q.vis, q.gf, q.sel, q.pause, q.frames]); }
  return { tr, sel: JAX.sess.sel(), i: bi, bankDeg: +(Math.atan(bg) * 57.3).toFixed(1), truckRollDeg: +(P.e[2] * 57.3).toFixed(1), roll: +(P.roll * 57.3).toFixed(1), err: P.err, hits: P.hits, wh: P.wh, pitch: +(P.pitch * 57.3).toFixed(1), truckPitch: +(P.e[0] * 57.3).toFixed(1), dy: +(P.y - p[1]).toFixed(2), at: [p[0] - RD.O.x, p[2] - RD.O.z].map(v => +v.toFixed(1)) };
}).catch(e => 'truck err ' + e.message);
console.log('truck on bank', JSON.stringify(tk));
if (tk && tk.at) { await cam([tk.at[0] - 12, 6, tk.at[1] - 10], [tk.at[0], 1.5, tk.at[1]], null, 55); await shot('f_truck_bank', 1500); }
await browser.close(); srv.kill(); console.log('end');
