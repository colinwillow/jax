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
const shot = async (n, w = 1500) => { if (process.env.NOSHOT || (process.env.ONLY && !process.env.ONLY.split(',').includes(n))) return; await page.waitForTimeout(w); await page.screenshot({ path: path.join(out, n + '.png') }); console.log(n, JSON.stringify(await stat())); };
const K = await page.evaluate(() => { const { RD } = JAX.roads, r = RD.roads[0], O = RD.O, rel = i => [r.X[i] - O.x, r.Y[i] - O.y, r.Z[i] - O.z, r.TX[i], r.TZ[i]]; let hp = 0, sw = 0; for (let i = 0; i < r.n; i++) if (r.WL[i] & 12) { hp = i; break; } for (let i = 0; i < r.n; i++) if (Math.abs(r.G[i]) > .2) { sw = i; break; }
  return { lo: rel(RD.over.lower), up: rel(RD.over.upper), hp: rel(hp + 10), sw: rel(sw + 20), ch: rel(Math.floor(r.n * .29)), sp: RD.spurAt != null ? rel(RD.spurAt) : null, st: rel(2), layout: RD.layout, over: RD.over, lamps: JAX.roads.RDS.lamps.length, trisBy: RD.trisBy }; });
console.log('spots', JSON.stringify({ layout: K.layout, over: K.over, lamps: K.lamps, trisBy: K.trisBy }));
const back = (p, d, h, side = 0) => [p[0] - p[3] * d - p[4] * side, p[1] + h, p[2] - p[4] * d + p[3] * side];
await cam([30, 150, -110], [40, 0, 5], null, 62); await shot('a_aerial', 2500);
await cam(back(K.lo, 32, 2.6), [K.lo[0], K.lo[1] + 4, K.lo[2]], null, 62); await shot('b_overpass', 1800);
await cam(back(K.up, 40, 3.5, 3), [K.up[0], K.up[1] + 1, K.up[2]], null, 60); await shot('c_on_the_deck', 1500);
await cam(back(K.hp, -18, 12, 22), [K.hp[0], K.hp[1], K.hp[2]], null, 60); await shot('d_hairpin', 1500);
await cam(back(K.sw, 30, 3.5, -4), [K.sw[0] + K.sw[3] * 20, K.sw[1] + 1, K.sw[2] + K.sw[4] * 20], null, 60); await shot('e_sweeper', 1500);
await cam(back(K.ch, 25, 6, 6), [K.ch[0] + K.ch[3] * 25, K.ch[1], K.ch[2] + K.ch[4] * 25], null, 60); await shot('f_chicane', 1500);
if (K.sp) { await cam(back(K.sp, 4, 24, 14), [K.sp[0], K.sp[1], K.sp[2]], null, 55); await shot('g_junction', 1500); }
const LP = await page.evaluate(() => { const L = JAX.roads.RDS.lamps[3], O = JAX.roads.RD.O; return [L.px - O.x, L.py - O.y, L.pz - O.z, L.hx - O.x, L.hz - O.z]; }); await cam([LP[0] + (LP[0] - LP[3]) * 4, LP[1] + 9, LP[2] + (LP[2] - LP[4]) * 4], [LP[3], LP[1] - .5, LP[4]], null, 62); await shot('i_lamp', 1500);
await cam(back(K.st, 14, 2.2, 1.5), [K.st[0] + K.st[3] * 40, K.st[1] + 1.5, K.st[2] + K.st[4] * 40], null, 62); await shot('h_start_gantry', 1500);
/* the walls are solid: the truck driven sideways into the sweeper's barrier at 14 m/s, her thrown at it at 9 m/s */
const wall = await page.evaluate(async () => { const { RD, RDK } = JAX.roads, TRK = JAX.roads.truck(), r = RD.roads[0]; let i = 0; for (let k = 0; k < r.n; k++) if ((r.WL[k] & 3) && !r.BR[k] && Math.abs(r.G[k]) > .15) { i = k + 6; break; }
  const sd = (r.WL[i] & 2) ? 1 : -1, nx = -r.TZ[i] * sd, nz = r.TX[i] * sd; JAX.roads.truckAt(i, sd * -1); await new Promise(res => setTimeout(res, 600)); await new Promise(res => setTimeout(res, 10)); const T = JAX.roads.truck(); T.vel.x = nx * 14; T.vel.z = nz * 14;
  let maxU = 0; for (let k = 0; k < 30; k++) { await new Promise(res => setTimeout(res, 50)); const h = JAX.roads.at(TRK.pos.x, TRK.pos.z, TRK.pos.y); if (h) maxU = Math.max(maxU, Math.abs(h.u)); }
  const wallU = r.W[i] + RDK.kw + .15, out = { i, side: sd, wallU: +wallU.toFixed(2), truckMaxCentreU: +maxU.toFixed(2), hits: RD.wallHits || 0 };
  JAX.roads.park(); await new Promise(res => setTimeout(res, 300)); const P = JAX.player; const p0 = JAX.roads.spot(i, sd * (wallU + .05)); P.pos.set(p0.x, p0.y + .1, p0.z); P.vel.set(nx * 3, 0, nz * 3); let pm = 0;
  for (let k = 0; k < 20; k++) { await new Promise(res => setTimeout(res, 50)); const h = JAX.roads.at(P.pos.x, P.pos.z, P.pos.y); if (h) pm = Math.abs(h.u); if (k % 2 === 0) (out.traj = out.traj || []).push([P.pos.x - RD.O.x, P.pos.y - RD.O.y, P.pos.z - RD.O.z, h ? h.u : null, P.vel.y, JAX.roads.gu(P.pos.x, P.pos.z, P.pos.y + .5) - RD.O.y, JAX.roads.fb(P.pos.x, P.pos.z, P.pos.y + .5) - RD.O.y, P.grounded ? 1 : 0].map(v => v === null ? null : +v.toFixed(2))); } out.herStartU = +(wallU + .05).toFixed(2); out.herAt = [P.pos.x - RD.O.x, P.pos.y - RD.O.y, P.pos.z - RD.O.z, p0.x - RD.O.x, p0.y - RD.O.y, p0.z - RD.O.z].map(v => +v.toFixed(2)); out.hasP = !!JAX.player; out.herEndU = +pm.toFixed(2); out.hits2 = RD.wallHits || 0; return out; }).catch(e => 'wall err ' + e.message);
console.log('walls', JSON.stringify(wall));
/* the truck parked on the bank: its roll should follow the camber */
const tk = await page.evaluate(async () => { const { RD } = JAX.roads, r = RD.roads[0]; let bi = 0, bg = 0; for (let i = 0; i < r.n; i++) if (Math.abs(r.G[i]) > bg) { bg = Math.abs(r.G[i]); bi = i; }
  const p = JAX.roads.truckAt(bi, 0); await new Promise(res => setTimeout(res, 2500)); const P = JAX.roads.truckPose(); const tr = []; for (let k = 0; k < 4; k++) { await new Promise(res => setTimeout(res, 400)); const q = JAX.roads.truckPose(); tr.push([+q.px.toFixed(1), +q.pz.toFixed(1), +q.py.toFixed(2), +q.gq.toFixed(2), +q.fb.toFixed(2), +(q.y - p[1]).toFixed(2), +(q.roll * 57.3).toFixed(1), q.on, q.built, q.vis, q.gf, q.sel, q.pause, q.frames]); }
  return { tr, sel: JAX.sess.sel(), i: bi, bankDeg: +(Math.atan(bg) * 57.3).toFixed(1), truckRollDeg: +(P.e[2] * 57.3).toFixed(1), roll: +(P.roll * 57.3).toFixed(1), err: P.err, hits: P.hits, wh: P.wh, pitch: +(P.pitch * 57.3).toFixed(1), truckPitch: +(P.e[0] * 57.3).toFixed(1), dy: +(P.y - p[1]).toFixed(2), at: [p[0] - RD.O.x, p[2] - RD.O.z].map(v => +v.toFixed(1)) };
}).catch(e => 'truck err ' + e.message);
console.log('truck on bank', JSON.stringify(tk));
if (tk && tk.at) { await cam([tk.at[0] - 12, 6, tk.at[1] - 10], [tk.at[0], 1.5, tk.at[1]], null, 55); await shot('f_truck_bank', 1500); }
await browser.close(); srv.kill(); console.log('end');
