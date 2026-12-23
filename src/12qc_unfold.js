// ================================================================ EVERY WEAPON UNFOLDS (docs/WEAPONS.md 3h). Colin: a weapon comes out of a small block by real folding: hinges, slides, true size
// inside, never a scale-up. The gun stays ONE mesh and one draw: UNF(g, name) saws its geometry at a few planes (real cuts with caps, so a hinge shows its insides), puts every part in a
// group, and writes per corner: aF1 = hinge point + angle when folded, aF2 = hinge axis + its slice of the clock, aF3 = slide when folded + its slice. The slide goes first, then the hinge
// (a barrel goes home into its shroud, then the shroud swings). The vertex shader (12qa) plays it from one uniform per hand, uFd: 0 = the block, 1 = the gun.
// UNS[name] = { f: [z, side, x0]: the FRONT, all beyond z, swings to 'R' (away from her face) 'L' 'U' 'D'; t: [z, dz]: beyond z it first slides home by dz; b: [z, side]: the BACK, all behind z;
//   x: [[test(part), op]]: single parts, asked first; op = { sl, s: [t0, t1], piv, ax, a, r: [t0, t1] } }. t in 0..1 of the unfold, 0 = still a block.
const UNS = {}, UNC = { at: .36, off: .26 };
const unfW = r => Math.round(r[0] * 100) * 128 + Math.round(r[1] * 100);
function unfCut(g, z) { const pt = g.userData.pt, P = g.attributes.position.array, lo = {}, hi = {}; for (let i = 0; i < pt.length; i++) { const v = P[i * 3 + 2], p = pt[i]; lo[p] = Math.min(lo[p] ?? 9, v); hi[p] = Math.max(hi[p] ?? -9, v); }
  const cut = p => lo[p] < z - .014 && hi[p] > z + .014, names = Object.keys(g.attributes), S = names.map(n => g.attributes[n].itemSize), A = names.map(n => g.attributes[n].array), O = names.map(() => []), npt = [], rim = {}; let next = 0; for (const p of pt) next = Math.max(next, p); const id2 = {}, far = p => id2[p] || (id2[p] = ++next);
  const at = i => A.map((a, k) => Array.from(a.subarray(i * S[k], (i + 1) * S[k]))), mix = (a, b, t) => a.map((v, k) => v.map((x, j) => x + (b[k][j] - x) * t)), put = (v, p) => { v.forEach((q, k) => O[k].push(...q)); npt.push(p); };
  for (let i = 0; i < pt.length; i += 3) { const p = pt[i], V = [at(i), at(i + 1), at(i + 2)]; if (!cut(p)) { V.forEach(v => put(v, p)); continue; } const d = V.map(v => v[0][2] - z);
    for (const s of [1, -1]) { const poly = [], q = s > 0 ? far(p) : p; for (let j = 0; j < 3; j++) { const k = (j + 1) % 3; if (d[j] * s >= 0) poly.push(V[j]); if (d[j] * d[k] < 0) { const m = mix(V[j], V[k], d[j] / (d[j] - d[k])); poly.push(m); if (s > 0) (rim[p] || (rim[p] = [])).push(m); } } for (let j = 2; j < poly.length; j++) { put(poly[0], q); put(poly[j - 1], q); put(poly[j], q); } } }
  const uvC = SCT.me, iN = names.indexOf('normal'), iU = names.indexOf('uv'), iC = names.indexOf('color'), iG = names.indexOf('aGl');   /* the caps: the machinery inside */
  for (const p in rim) { const R = rim[p], c = [0, 0]; for (const m of R) { c[0] += m[0][0] / R.length; c[1] += m[0][1] / R.length; } const E = R.slice().sort((a, b) => Math.atan2(a[0][1] - c[1], a[0][0] - c[0]) - Math.atan2(b[0][1] - c[1], b[0][0] - c[0])); const C = E[0].map(v => v.slice()); C[0] = [c[0], c[1], z];
    for (const s of [1, -1]) for (let j = 0; j < E.length; j++) { const a = E[j], b = E[(j + 1) % E.length]; if (Math.hypot(a[0][0] - b[0][0], a[0][1] - b[0][1]) < 1e-4) continue; for (const m of s > 0 ? [C, b, a] : [C, a, b]) { const w = m.map(v => v.slice()); w[iN] = [0, 0, -s]; const u = clamp((m[0][0] - c[0]) * 7 + .5, .05, .95), v = clamp((m[0][1] - c[1]) * 7 + .5, .05, .95); w[iU] = [(uvC % 4 + u) / 4, 1 - (Math.floor(uvC / 4) + 1 - v) / 4]; w[iC] = [1, .92, 1.05]; w[iG] = [0, 0]; put(w, s > 0 ? id2[p] : +p); } } }
  names.forEach((n, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(O[k], S[k]))); g.userData.pt = npt; g.userData.tris = npt.length / 3; }
function unfBox(g, test) { const pt = g.userData.pt, P = g.attributes.position.array, B = {}; for (let i = 0; i < pt.length; i++) { const b = B[pt[i]] || (B[pt[i]] = { p: pt[i], ch: g.attributes.aCh.array[i], sl: g.attributes.aSl.array[i * 3 + 1], x0: 9, y0: 9, z0: 9, x1: -9, y1: -9, z1: -9 }), x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y); b.z0 = Math.min(b.z0, z); b.z1 = Math.max(b.z1, z); }
  for (const k in B) { const b = B[k]; b.x = (b.x0 + b.x1) / 2; b.y = (b.y0 + b.y1) / 2; b.z = (b.z0 + b.z1) / 2; } return B; }
const unfSum = L => L.reduce((a, b) => ({ x0: Math.min(a.x0, b.x0), x1: Math.max(a.x1, b.x1), y0: Math.min(a.y0, b.y0), y1: Math.max(a.y1, b.y1), z0: Math.min(a.z0, b.z0), z1: Math.max(a.z1, b.z1) }), { x0: 9, y0: 9, z0: 9, x1: -9, y1: -9, z1: -9 });
// the hinge that lays group F flat against the side of group M it folds to (fr = 1 the front, -1 the back)
function unfHinge(M, F, z, side, fr, r) { const PI = Math.PI; if (side === 'R') return { piv: [(M.x0 + F.x0) / 2, .1, z], ax: [0, 1, 0], a: -PI * fr, r }; if (side === 'L') return { piv: [(M.x1 + F.x1) / 2, .1, z], ax: [0, 1, 0], a: PI * fr, r }; if (side === 'U') return { piv: [0, (M.y1 + F.y1) / 2, z], ax: [1, 0, 0], a: -PI * fr, r }; return { piv: [0, (M.y0 + F.y0) / 2, z], ax: [1, 0, 0], a: PI * fr, r }; }
function UNF(g, n) { const D = UNS[n] || UNS[n.replace(/^pistol.$/, 'pistol')], N = () => g.attributes.position.count, zero = () => { for (const k of ['aF1', 'aF2', 'aF3']) g.setAttribute(k, new THREE.Float32BufferAttribute(new Float32Array(N() * 4), 4)); }; if (!D || !g.userData.pt) { zero(); return g; }
  for (const c of [D.f, D.t, D.b]) if (c) unfCut(g, c[0]); const B = Object.values(unfBox(g)), op = {}, F = [], M = [], K = []; for (const b of B) { const x = (D.x || []).find(r => r[0](b)); if (x) { op[b.p] = typeof x[1] === 'function' ? x[1](b) : x[1]; if (!x[2]) continue; } if (D.f && b.z > D.f[0]) F.push(b); else if (D.b && b.z < D.b[0]) K.push(b); else if (!x) M.push(b); }
  const up = L => { const l = L.filter(b => b.y1 > .075); return l.length ? l : L; }, m = unfSum(up(M)), put = (L, h) => { for (const b of L) op[b.p] = { ...h, ...op[b.p] }; };
  if (F.length) { const h = unfHinge(m, unfSum(up(F)), D.f[0], D.f[1], 1, D.f[2] || [.08, .62]); put(F, h); if (D.t) for (const b of F) if (b.z > D.t[0] && !op[b.p].sl) Object.assign(op[b.p], { sl: [0, 0, -D.t[1]], s: D.t[2] || [.5, .86] }); }
  if (K.length) { const L = D.f && D.f[1] === D.b[1] ? { ...unfSum(M.concat(F)) } : m; put(K, unfHinge(L, unfSum(K), D.b[0], D.b[1], -1, D.b[2] || [.2, .7])); }
  const a1 = new Float32Array(N() * 4), a2 = new Float32Array(N() * 4), a3 = new Float32Array(N() * 4), pt = g.userData.pt; for (let i = 0; i < pt.length; i++) { const o = op[pt[i]]; if (!o) continue; if (o.a) { a1.set([...o.piv, o.a], i * 4); a2.set([...o.ax, unfW(o.r || [.1, .7])], i * 4); } if (o.sl) a3.set([...o.sl, unfW(o.s || [.5, .9])], i * 4); }
  g.setAttribute('aF1', new THREE.Float32BufferAttribute(a1, 4)); g.setAttribute('aF2', new THREE.Float32BufferAttribute(a2, 4)); g.setAttribute('aF3', new THREE.Float32BufferAttribute(a3, 4)); return g; }
// ---- how each one folds. Long guns: the front swings back along her right side, the stock comes in on the left, the barrel has gone home first; a magazine snaps down out of the gun last
const unMag = (dy = .12, dz = .035) => [b => b.ch === 3 && b.sl < -.05, { sl: [0, dy, dz], s: [.6, .84] }], unIn = (test, sl, s = [.66, .9]) => [test, { sl, s }];
UNS.pistol = { f: [.13, 'R', [.06, .62]], t: [.27, .07, [.6, .9]] };
UNS.arc = { f: [.13, 'R', [.06, .6]], x: [unMag(.05, .012)] };
UNS.ink = { f: [.13, 'R', [.06, .6]], x: [unMag(.05, .012), unIn(b => b.z1 < .14 && b.y0 > .165, [0, -.085, .05], [.4, .8])] };
UNS.rifle = { f: [.14, 'R'], t: [.42, .4], b: [-.13, 'L'], x: [unMag(.1, 0), unIn(b => b.y0 > .147 && b.z < .26 && b.z1 < .3, [0, -.07, 0])] };
UNS.mg = { f: [.15, 'R'], t: [.42, .3], b: [-.15, 'L'], x: [unIn(b => b.y1 > .225 && b.y0 > .17 && b.z < .3, [0, -.09, -.04])] };
UNS.shotgun = { f: [.15, 'R'], b: [-.14, 'L'] };
UNS.rpg = { f: [.15, 'R'], b: [-.16, 'L'] };
UNS.homing = { f: [.15, 'R'], b: [-.16, 'L'] };
UNS.water = { f: [.15, 'R'], t: [.42, .28], b: [-.16, 'L'], x: [] };
UNS.mega = { f: [.14, 'R'], t: [.44, .34], b: [-.15, 'L'], x: [unIn(b => b.y1 > .295 && b.y0 > .236, [0, -.085, -.1])] };
//@GAME
// ---------------------------------------------------------------- IN PLAY. A swap already has its two halves (06 SWAP: .31 s the old one goes, .31 s the new one comes, no shot before that):
// the old gun folds shut in her hand through the first, the new one opens through the second, so nothing is ever waited for. A shot, or a gun caught in the air, snaps it open.
UNC.on = true; try { UNC.on = localStorage.getItem('jax.unfold') !== 'OFF'; } catch (e) {} UNC.t = .3; UNC.n = 0;
const unfAway = () => UNC.on && ARZ.on;
function unfStep(K, U, key, held, home, shot, dt) { if (!U.uFd) return; if (!unfAway()) { U.uFd.value = 1; return; } const P = player; if (held && (K.uk !== key || !K.uh)) { K.uk = key; K.ut = 0; K.uc = 0; UNC.n++; } K.uh = held; let u;
  if (held && P.swapT < SWAP.half) u = 1 - P.swapT / (SWAP.half * .94); else if (held) { K.ut = shot ? 9 : (K.ut || 0) + dt; u = K.ut / UNC.t; } else if (home) { K.ut = Math.max(0, Math.min(K.ut || 0, UNC.t) - dt * 1.2); u = K.ut / UNC.t; } else u = 1; u = UNC.force ?? clamp(u, 0, 1); /* (UNC.force: the test tool holds it) */
  if (held && !K.uc && u > .6 && P.swapT >= SWAP.half) { K.uc = 1; if (u < 1) try { sfxSet('imp_metal', .16, 1.7, 2); } catch (e) {} } U.uFd.value = u; }
function unfTick(dt) { const w = weapon(), one = isPis(), P = player, R = ARZ.R, L = ARZ.L, H = ARZ.H; if (!R || !L || !H) return; const inHand = pistol.parent === handBone();
  unfStep(R, R.U, arzOne(w === 'dual' ? DBP.kR || 'pistol' : one ? w : 'pistol'), one && pistol.visible && (inHand || !HOL.on) /* (on its way up from the holster already) */, true, one && R.t < .03, dt); unfStep(L, L.U, 'L' + (DBP.kL || ''), w === 'dual' && pistolL.visible, true, L.t < .03, dt);
  const lg = !!ARZ.L3[w]; if (lg) unfStep(H, H.U, w, ARZ.L3[w].tube ? launcher.visible : longGun.visible, true, H.t < .03, dt); else { H.uh = false; H.ut = 0; } if (SCG.on) { const m = w === 'mega' && longGun.visible; unfStep(SCG, SCG.U, 'mega', m, true, SCG.wasFire, dt); if (m && SCG.U.uFd.value < 1) SCG.still = false; } }
{ const f = uziTick; uziTick = function () { f(); try { unfTick(player.dtLast || 1 / 60); } catch (e) { if (!UNC.err) { UNC.err = '' + e; console.warn('unfold', e); } } }; }
DBG.unfold = { UNC, UNS };
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'GUNS UNFOLD: ' + (UNC.on ? 'ON (they fold out of a block as she draws them)' : 'OFF'); l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); UNC.on = !UNC.on; try { localStorage.setItem('jax.unfold', UNC.on ? 'ON' : 'OFF'); } catch (e2) {} l(); }); perfRow('PLAYER & MOVES', b); }, 0);
