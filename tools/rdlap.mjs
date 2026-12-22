// COLIN'S LAP STUDY 02 frames: node tools/rdlap.mjs <outdir> [sb=roads|sb=drive] -- a top-down of the built lap (paired with his plan by tools/rdlapside.py),
// each of the 10 sections from a high angle, the chase cam on the pit straight; prints the cost
import { createRequire } from 'module';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const out = path.resolve(process.argv[2]); fs.mkdirSync(out, { recursive: true }); const SB = process.argv[3] || 'sb=roads';
const port = 9600 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const dev = { ...devices['iPhone 13 landscape'], deviceScaleFactor: 1 }; delete dev.defaultBrowserType; const page = await (await browser.newContext(dev)).newPage();
page.on('pageerror', e => console.log('pageerror:', e.message)); page.on('console', m => { if ((m.type() === 'error' || /roads/.test(m.text())) && !/404|AudioContext|Failed to load/.test(m.text())) console.log('console:', m.text().slice(0, 300)); });
await page.addInitScript(n => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); localStorage.setItem('jax.flt', 'OFF'); localStorage.setItem('jax.rdnight', n[0] ? '1' : '0'); localStorage.setItem('jax.rdlook', n[1]); } catch (e) {} }, [!!process.env.NIGHT, process.env.LOOK || 'GAME']);
await page.goto(`http://localhost:${port}/index.html?${SB}&go=1&x=${Date.now()}`);
for (let w = 0; w < 300; w++) { if (await page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.roads && JAX.roads.RD.built)).catch(() => false)) break; await new Promise(r => setTimeout(r, 1000)); }
await page.waitForTimeout(6000);
await page.addStyleTag({ content: 'body * { visibility: hidden !important; } canvas { visibility: visible !important; }' });
const K = await page.evaluate(() => { const { RD } = JAX.roads, r = RD.roads[0], O = RD.O, rel = i => [r.X[i] - O.x, r.Y[i] - O.y, r.Z[i] - O.z, r.TX[i], r.TZ[i]]; const secs = [];
  for (let s = 0; s < 10; s++) { const idx = []; for (let i = 0; i < r.n; i++) if (r.SC[i] === s) idx.push(i); if (idx.length) secs.push({ s, a: rel(idx[0]), m: rel(idx[Math.floor(idx.length / 2)]), n: idx.length }); }
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < r.n; i++) { x0 = Math.min(x0, r.X[i]); x1 = Math.max(x1, r.X[i]); z0 = Math.min(z0, r.Z[i]); z1 = Math.max(z1, r.Z[i]); }
  return { secs, box: [x0 - O.x, x1 - O.x, z0 - O.z, z1 - O.z], st: rel(14), len: Math.round(r.len), draws: RD.draws, tris: RD.tris, trisBy: RD.trisBy, buildMs: RD.buildMs, hedge: RD.nHedge, over: RD.over, rot: RD.lapRot, err: RD.err }; });
const RAD = await page.evaluate(() => { const r = JAX.roads.RD.roads[0], n = r.n, out = []; for (let i = 0; i < n; i++) { const a = (i - 2 + n) % n, b = (i + 2) % n; let d = Math.atan2(r.TX[b], r.TZ[b]) - Math.atan2(r.TX[a], r.TZ[a]); d = Math.atan2(Math.sin(d), Math.cos(d)); out.push([Math.abs(4 * 3 / (d || 1e-6)), i, r.SC ? r.SC[i] : -1]); }
  const best = {}; for (const [R, i, sc] of out) if (!best[sc] || R < best[sc][0]) best[sc] = [+R.toFixed(1), i]; const O = JAX.roads.RD.O, m = out.reduce((a, b) => a[0] < b[0] ? a : b), i = m[1]; return { bySec: best, min: [+m[0].toFixed(1), i], at: [r.X[i] - O.x, r.Y[i] - O.y, r.Z[i] - O.z, r.TX[i], r.TZ[i]], w: r.W[i] }; });
if (process.env.PROBE) console.log('probe', JSON.stringify(await page.evaluate(() => { const T = JAX.roads.RD.terr, O = JAX.roads.RD.O; let lo = 0, n = 0, ex = []; for (let k = 8; k < T.nz - 8; k++) for (let j = 8; j < T.nx - 8; j++) { const h = T.H[k * T.nx + j]; n++; if (h < O.y - 1.6) { lo++; if (ex.length < 6 && Math.random() < .02) ex.push([j, k, +(h - O.y).toFixed(2), +(T.D[k * T.nx + j]).toFixed(1)]); } } return { lo, n, nx: T.nx, nz: T.nz, ex }; })));
if (process.env.PROBE2) console.log('probe2', JSON.stringify(await page.evaluate(() => { const K = JAX.KL; return { on: K.on, cg: K.cg, sat: K.sat, warm: K.warm, look: JAX.roads.RDLK.look, inZone: JAX.roads.RDLK.inZone, post: typeof TQ !== 'undefined' ? TQ.post : (JAX.TQ && JAX.TQ.post), fog: JAX.roads.RDLK.saved && JAX.roads.RDLK.saved.fog }; })));
if (process.env.RAY) { const T = await page.evaluate(async () => { const RD = JAX.roads.RD, sc = RD.G.parent, r = RD.roads[0]; const THREE_ = await import('three').catch(() => null); if (!THREE_) return 'no three'; const R = new THREE_.Raycaster(); R.layers.enableAll(); const out = {}, eff = o => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
  const L = []; sc.traverse(o => { if (o.isMesh && !o.isSkinnedMesh && !o.isInstancedMesh && o.geometry && o.geometry.attributes.position && eff(o)) { for (let q = o; q; q = q.parent) if (q === RD.G) return; L.push(o); } });
  const D = new THREE_.Vector3(0, -1, 0); for (let i = 0; i < r.n; i += 6) for (const u of [-6, 0, 6]) { const p = new THREE_.Vector3(r.X[i] - r.TZ[i] * u, r.Y[i] + 60, r.Z[i] + r.TX[i] * u); R.set(p, D); R.far = 59.5; for (const o of L) { const sd = o.material && o.material.side; try { const h = R.intersectObject(o, false); if (h.length) { let n = [], q = o; for (; q && q !== sc; q = q.parent) n.push(q.name || q.type); const k = n.join('<') + ' #' + (o.geometry.attributes.position.count); (out[k] = out[k] || { n: 0, secs: {}, minH: 99, pos: o.getWorldPosition(new THREE_.Vector3()).toArray().map(v => Math.round(v)) }).n++; out[k].secs[r.SC[i] + 1] = (out[k].secs[r.SC[i] + 1] || 0) + 1; out[k].minH = Math.min(out[k].minH, +(60 - h[h.length - 1].distance).toFixed(1)); } } catch (e) {} } }
  return out; }); console.log('ray', JSON.stringify(T, null, 1)); }
if (process.env.HITS) console.log('hits', JSON.stringify(await page.evaluate(() => { const RD = JAX.roads.RD, r = RD.roads[0], sc = RD.G.parent, V = RD.G.position.constructor, out = {}; sc.updateMatrixWorld(true);
  const eff = o => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; }, nm = o => { let s = []; for (let q = o; q && q !== sc; q = q.parent) s.push(q.name || q.type); return s.join('<'); };
  sc.traverse(o => { if (!o.isMesh || !o.geometry || !eff(o) || o.isSkinnedMesh) return; for (let q = o; q; q = q.parent) if (q === RD.G) return; const P = o.geometry.attributes.position; if (!P || P.isInterleavedBufferAttribute) return; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    const mats = []; if (o.isInstancedMesh) { for (let i = 0; i < Math.min(o.count, 4000); i++) { const m = o.matrixWorld.clone(); const im = o.matrixWorld.clone(); o.getMatrixAt(i, im); mats.push(m.multiply(im)); } } else mats.push(o.matrixWorld);
    const hit = new Set(), v = new V(); const step = Math.max(1, Math.floor(P.count / 6000)); for (const M of mats) for (let i = 0; i < P.count; i += step) { v.fromBufferAttribute(P, i).applyMatrix4(M); const h = JAX.roads.at(v.x, v.z); if (h && v.y > h.h - 1 && v.y < h.h + 12) hit.add(r.SC && h.ri === 0 ? r.SC[h.i] + 1 : 'side'); }
    if (hit.size) out[nm(o)] = [...hit].join(','); }); return out; }), null, 1));
console.log('radius', JSON.stringify(RAD));
console.log('lap', JSON.stringify({ ...K, secs: K.secs.map(s => [s.s, s.n]) }));
const cam = (pos, look, fov = 50, up = null) => page.evaluate(([pos, look, fov, up]) => { const O = JAX.roads.RD.O; JAX.camHook = (cam, P) => { P.hp = 999; if (up) cam.up.set(...up); else cam.up.set(0, 1, 0); cam.position.set(O.x + pos[0], O.y + pos[1], O.z + pos[2]); cam.lookAt(O.x + look[0], O.y + look[1], O.z + look[2]); cam.fov = fov; cam.aspect = innerWidth / innerHeight; cam.far = Math.max(cam.far, 3000); cam.updateProjectionMatrix(); }; }, [pos, look, fov, up]);
const stat = () => page.evaluate(() => new Promise(res => { const R = JAX.renderer.info.render, a = { calls: R.calls, tris: R.triangles }; let n = 0, t0 = performance.now(); const f = () => { if (++n < 15) requestAnimationFrame(f); else res({ ...a, frameMs: +((performance.now() - t0) / 15).toFixed(1) }); }; requestAnimationFrame(f); }));
const shot = async (n, w = 1500) => { if (process.env.ONLY && !process.env.ONLY.split(',').includes(n)) return; await page.waitForTimeout(w); await page.screenshot({ path: path.join(out, n + '.png') }); console.log(n, JSON.stringify(await stat())); };
const [x0, x1, z0, z1] = K.box, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, span = Math.max(x1 - x0, (z1 - z0) * 844 / 390) * 1.08, hgt = span / 2 / Math.tan(25 * Math.PI / 180) * 390 / 844;
await cam([cx, Math.max(200, (z1 - z0) * 1.45 / 2 / Math.tan(40 * Math.PI / 180)), cz + .01], [cx, 0, cz], 80, [0, 0, -1]); void hgt; void span; await shot('top', 3000);
const hi = (p, back, up, side) => [p[0] - p[3] * back - p[4] * side, p[1] + up, p[2] - p[4] * back + p[3] * side];
for (const S of K.secs) { const p = S.m; await cam(hi(p, 40, 36, 28), [p[0], p[1], p[2]], 55); await shot('sec' + String(S.s + 1).padStart(2, '0'), 1200); }
/* THE PIECES next to his: [name, plan x, y (a point on the piece), back, up, side] */
for (const [n, x, y, bk, up, sd] of [['pc_hairpin', 1060, 146, 18, 16, 10], ['pc_square', 650, 250, 16, 15, -12], ['pc_switchback', 270, 383, 20, 17, 12], ['pc_mudU', 1560, 395, 16, 16, 12], ['pc_underpass', 1665, 650, 26, 16, 18], ['pc_gap', 1643, 1245, 20, 12, 14], ['pc_drift', 900, 1290, 24, 18, 18], ['pc_bridge', 345, 1035, 20, 12, 18]]) {
  const p = await page.evaluate(([x, y]) => JAX.roads.plan(x, y), [x, y]); await cam(hi(p, bk * 1.8, up * 1.8, sd * 1.8), [p[0], p[1], p[2]], 55); await shot(n, 1200); }
for (let q = 0; q < 2; q++) { const C = await page.evaluate(q => { const L = JAX.roads.RD.cliffs || [], c = L[q * 2], O = JAX.roads.RD.O; return c ? [c.x - O.x, c.y - O.y, c.z - O.z, Math.sin(c.yaw), Math.cos(c.yaw)] : null; }, q);
  if (C) { await cam([C[0] + C[3] * 14, C[1] + 1.5, C[2] + C[4] * 14], [C[0], C[1], C[2]], 55); await shot('cliff' + q, 1200); } }
if (!process.env.ONLY || process.env.ONLY.split(',').includes('tk_hairpin')) { const q = RAD.at, b = 14; await page.evaluate(q => JAX.roads.tkAt(q[0] - q[3] * 9, q[1] + .3, q[2] - q[4] * 9, Math.atan2(q[3], q[4])), q); await page.waitForTimeout(800);
  await cam([q[0] - q[3] * b, q[1] + 22, q[2] - q[4] * b], [q[0], q[1], q[2]], 60); await shot('tk_hairpin', 1400); }
if (!process.env.ONLY || process.env.ONLY.split(',').includes('leaves')) { const T = await page.evaluate(() => { const M = JAX.roads.RD.maples || [], O = JAX.roads.RD.O, t = M[Math.floor(M.length / 3)]; return t ? [t.x - O.x, t.y - O.y, t.z - O.z] : null; });
  if (T) { await cam([T[0] + 7, T[1] - .5, T[2] + 7], [T[0], T[1] - 2.5, T[2]], 55); await page.waitForTimeout(6000); await shot('leaves', 100); console.log('leafN', await page.evaluate(() => { const F = JAX.roads.RDLF; return { on: F.on, near: F.near.length, count: F.mesh ? F.mesh.count : -1, vis: F.mesh ? F.mesh.visible : null, maples: (JAX.roads.RD.maples || []).length, cam: F.cam, near0: F.near[0], leaves: F.L.filter(l => !l.dead).slice(0, 4).map(l => [l.x, l.y, l.z, l.gy].map(v => +v.toFixed(1))) }; })); } }
/* SURFACE FX: the truck rolled at 13 m/s into a wet patch, then onto the mud: the splash / spray / roost counters + a frame each */
for (const [n, want] of [['fx_wet', 'wet'], ['fx_dirt', 'dirt']]) { if (process.env.ONLY && !process.env.ONLY.split(',').includes(n)) continue;
  const q = await page.evaluate(want => { const r = JAX.roads.RD.roads[0], O = JAX.roads.RD.O, f = JAX.roads.surf; for (let i = 10; i < r.n - 10; i++) { const j = i + 2; if (f(r.X[j], r.Z[j]) === want && f(r.X[i], r.Z[i]) !== want && !r.BR[i] && !r.GP[i]) return [r.X[i] - O.x, r.Y[i] - O.y, r.Z[i] - O.z, r.TX[i], r.TZ[i]]; } return null; }, want);
  if (!q) { console.log(n, 'none'); continue; } const s0 = await page.evaluate(() => ({ ...JAX.drive.DRV.stats }));
  await page.evaluate(q => { JAX.roads.tkAt(q[0], q[1] + .2, q[2], Math.atan2(q[3], q[4])); const T = JAX.roads.truck(); T.vel.set(q[3] * 13, 0, q[4] * 13); }, q);
  await cam([q[0] - q[3] * 4 - q[4] * 9, q[1] + 4, q[2] - q[4] * 4 + q[3] * 9], [q[0] + q[3] * 12, q[1] + .5, q[2] + q[4] * 12], 60); await page.waitForTimeout(900);
  await page.screenshot({ path: path.join(out, n + '.png') }); const s1 = await page.evaluate(() => ({ ...JAX.drive.DRV.stats })); console.log(n, JSON.stringify({ s0, s1 })); }
/* CLOSE SCALE: the truck parked on the line, a near cam (kerb / wall / puddle vs his close frames) */
for (const [n, x, y, off, bk, up, sd] of [['cl_kerb', 650, 250, 2.2, 9, 4.5, 5], ['cl_wall', 1060, 146, 2.4, 8, 3, -4], ['cl_puddle', 345, 1035, 0, 11, 4, 3]]) {
  if (process.env.ONLY && !process.env.ONLY.split(',').includes(n)) continue;
  const p = await page.evaluate(([x, y]) => JAX.roads.plan(x, y), [x, y]); const q = [p[0] - p[4] * off, p[1], p[2] + p[3] * off, p[3], p[4]];
  await page.evaluate(q => JAX.roads.tkAt(q[0], q[1] + .3, q[2], Math.atan2(q[3], q[4])), q); await page.waitForTimeout(800);
  await cam(hi(q, bk, up, sd), [q[0] + q[3] * 4, q[1] + .6, q[2] + q[4] * 4], 55); await shot(n, 1400); }
await cam(hi(K.st, 9, 3.2, -2.1), [K.st[0] + K.st[3] * 30, K.st[1] + 1, K.st[2] + K.st[4] * 30], 62); await shot('chase_pit', 1500);
await browser.close(); srv.kill(); console.log('end');
