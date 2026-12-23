// ---------------------------------------------------------------- 12zzo CARS UP THE HILLS (Colin: "I try to go hit one of the bluffs or the little terrain mountains and hit it like a jump and it just REJECTS my car")
//   Ground steeper than 59 deg (RDRL.wall, right for her feet) was a wall for a car too, and the wall threw it back at 5-10 m/s. Now:
//     to ~48 deg   as before: up it and off the top, all its speed kept
//     48 - 70 deg  it goes up on its momentum: its speed turns UP the slope, gravity + the scrub take it back; enough of it = over the top, not enough = it slides back down
//     steeper      rock: the part of its speed INTO the face is gone, the rest runs along it (some of the lost part too); never thrown back
//   Debug: JAX.hills. Perf VEHICLES: CARS UP HILLS (degrees).
const HLL = { on: 1, s0: 1.1, s1: 1.55, scrub: .93, drive: .55, back: 9, keep: .5, stats: { climbs: 0, slides: 0, faces: 0 } };
/* one substep of 12zv vehPhys / 05mt tkPhys: vf = the speed over the ground along the nose; f = the nose */
function hlRun(T, vf, thr, h, hits, f) { const H = T._hl || (T._hl = { v: null }); if (!HLL.on || !hits || T.hopT > 0 || typeof RD === 'undefined' || !RD || !RD.on || !RD.built || !RDRL.M.size || (H.v === null && vf < 2)) { H.v = null; return vf; }
  const L = T.base, x = T.pos.x + f.x * L * .9, z = T.pos.z + f.z * L * .9, a = rdRelTop(x + f.x * .7, z + f.z * .7), b = rdRelTop(x - f.x * .7, z - f.z * .7), s = (a - b) / 1.4; if (s < HLL.s0 || a < -1e8 || b < -1e8 || Math.abs((a + b) / 2 - T.pos.y) > 4) { H.v = null; return vf; }
  const u = Math.min(1, (s - HLL.s0) / (HLL.s1 - HLL.s0)), k = u * u * (3 - 2 * u), c = 1 / Math.hypot(1, s); if (H.v === null) { H.v = vf * (1 - (1 - HLL.scrub) * k); H.sl = false; HLL.stats.climbs++; }
  H.v += (T.acc * HLL.drive * Math.max(0, thr, T.boosting ? 1.6 : 0) * hits / 4 - T.g * s * c) * k * h; if (H.v < -HLL.back) H.v = -HLL.back; if (H.v < 0 && !H.sl) { H.sl = true; HLL.stats.slides++; } return vf + (H.v * c - vf) * k * Math.min(1, 30 * h); }
/* a face too steep: b = { pen, nx, nz } (12z_roads rdRelPen), n = into it */
function hlFace(T, b) { T.pos.x -= b.nx * b.pen; T.pos.z -= b.nz * b.pen; const vn = T.vel.x * b.nx + T.vel.z * b.nz; if (vn <= 0) return true; let tx = T.vel.x - b.nx * vn, tz = T.vel.z - b.nz * vn; const vt = Math.hypot(tx, tz), sp = Math.hypot(vt, vn);
  if (vt > .12 * sp) { const g = Math.min(1.8, Math.hypot(vt, vn * HLL.keep) / vt); tx *= g; tz *= g; T.yaw += Math.sign(tx * Math.cos(T.yaw) - tz * Math.sin(T.yaw)) * Math.min(.05, vn * .004); }   /* a glance: along it, the nose coming round */
  T.vel.x = tx; T.vel.z = tz; T.vfPrev = tx * Math.sin(T.yaw) + tz * Math.cos(T.yaw); if (vn > 4) { HLL.stats.faces++; const now = performance.now(); if (now - (T._hlT || 0) > 250) { T._hlT = now; T.pv += Math.min(1.4, vn * .06); try { sfxSet('imp_metal', Math.min(.7, vn * .045), .7, .9, T.pos); } catch (e) {} } } return true; }
setTimeout(() => { if (window.JAX) window.JAX.hills = HLL; if (typeof perfStep !== 'function') return; perfStep('CARS UP HILLS: TO (deg)', () => Math.round(Math.atan(RDRL.car) * 57.3), v => { RDRL.car = Math.tan(v / 57.3); }, 2, 58, 80, v => v + '', 'VEHICLES'); }, 0);
