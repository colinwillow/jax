// ================================================================ OUR ROBO BOTS (Dec 18, Colin's own models for the GOOD side: models/powerups/robo_spider.glb,
// robo_walker.glb -- each ONE mesh, one texture, ~2k tris, no rig). THE SPIDER: the deployed spider's procedural body is swapped for his robo_spider. The
// mesh is welded (Merge by Distance .0001, the Tripo rule: same position + uv + normal), then FITTED: its 8 legs found from the foot tips (angle clusters
// round the body), each leg's hip / knee / foot read off its vertices, each vertex given to the body or to its leg's UPPER (hip->knee) or LOWER (knee->foot)
// segment. An 8-leg version of the spider rig is built to those exact hips + segment lengths (05zm dpSpider opt.legs), posed standing onto his feet, and
// his mesh is BOUND there as one SKINNED mesh: the body node + every leg's femur + knee are its bones. So the existing walk (the tripod gait, the IK), the
// wall crawl and the jet hop move HIS spider; the pad's unfold still reveals it (the legs fold with the rig). Self-lit like the heroes (glowPatch). 1 draw.
// Perf DEPLOY: SPIDER MODEL (ROBO / PROCEDURAL). Debug: JAX.robo.
/* rsFit(P, opt): P = flat positions (model space, feet at y 0, front +z). -> { part: Int8Array per vertex (-1 body, leg*2 + 0 upper / 1 lower), legs: [{ hip, knee, foot }] } */
function rsFit(P, o) { const n = P.length / 3, ang = new Float32Array(n), rad = new Float32Array(n), leg = new Int8Array(n).fill(-1);
  for (let i = 0; i < n; i++) { const x = P[i * 3], z = P[i * 3 + 2]; ang[i] = Math.atan2(x, z); rad[i] = Math.hypot(x / o.ax, z / o.az); }
  /* the foot tips: the outermost ring -> angle clusters (the gaps between them split the legs) */
  let maxR = 0; for (let i = 0; i < n; i++) maxR = Math.max(maxR, Math.hypot(P[i * 3], P[i * 3 + 2]));
  const tips = []; for (let i = 0; i < n; i++) if (Math.hypot(P[i * 3], P[i * 3 + 2]) > maxR * o.tip) tips.push(ang[i]); tips.sort((a, b) => a - b);
  const cl = []; let cur = [tips[0]]; for (let k = 1; k < tips.length; k++) { if (tips[k] - tips[k - 1] > o.gap) { cl.push(cur); cur = []; } cur.push(tips[k]); } cl.push(cur);
  if (cl.length > 1 && (tips[0] + Math.PI * 2) - tips[tips.length - 1] < o.gap) { const f = cl.shift(); cl[cl.length - 1] = cl[cl.length - 1].concat(f.map(a => a + Math.PI * 2)); }
  const C = cl.map(c => { let sx = 0, sy = 0; for (const a of c) { sx += Math.sin(a); sy += Math.cos(a); } return Math.atan2(sx, sy); });
  const dA = (a, b) => { let d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return Math.abs(d); };
  for (let i = 0; i < n; i++) { const y = P[i * 3 + 1]; if (rad[i] <= 1 || y > o.ymax || (o.box && Math.abs(P[i * 3]) < o.box[0] && Math.abs(P[i * 3 + 2]) < o.box[1])) continue; let b = -1, bd = 9; C.forEach((c, k) => { const d = dA(ang[i], c); if (d < bd) { bd = d; b = k; } }); if (bd < o.span) leg[i] = b; }
  const legs = C.map((c, k) => { const vs = []; for (let i = 0; i < n; i++) if (leg[i] === k) vs.push(i); const V = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], R = i => Math.hypot(P[i * 3], P[i * 3 + 2]);
    vs.sort((a, b) => R(a) - R(b)); const inner = vs.slice(0, Math.max(3, vs.length * .06 | 0)), outer = vs.slice(-Math.max(3, vs.length * .08 | 0));
    const mean = L => { const m = [0, 0, 0]; for (const i of L) { const v = V(i); m[0] += v[0]; m[1] += v[1]; m[2] += v[2]; } return m.map(q => q / L.length); };
    const hip = mean(inner), ol = outer.slice().sort((a, b) => P[a * 3 + 1] - P[b * 3 + 1]), foot = mean(ol.slice(0, Math.max(2, ol.length / 2 | 0))); foot[1] = 0;
    /* the knee: the highest part of the leg between 15 % and 70 % of the way out (these legs arch up off the hip, then down) */
    const hf = [foot[0] - hip[0], foot[1] - hip[1], foot[2] - hip[2]], L = Math.hypot(...hf), u = hf.map(q => q / L);
    const mid = vs.filter(i => { const v = V(i), t = ((v[0] - hip[0]) * u[0] + (v[1] - hip[1]) * u[1] + (v[2] - hip[2]) * u[2]) / L; return t > .15 && t < .7; }).sort((a, b) => P[b * 3 + 1] - P[a * 3 + 1]);
    const top = mid.slice(0, Math.max(3, mid.length * .06 | 0)), knee = mean(top.length ? top : vs.slice(vs.length / 2 | 0, (vs.length / 2 | 0) + 3));
    return { c, hip, knee, foot, n: vs.length }; });
  /* upper / lower: nearer the hip-knee segment or the knee-foot one */
  const segD = (p, a, b) => { const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ap = [p[0] - a[0], p[1] - a[1], p[2] - a[2]], t = Math.max(0, Math.min(1, (ap[0] * ab[0] + ap[1] * ab[1] + ap[2] * ab[2]) / (ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2))); return Math.hypot(ap[0] - ab[0] * t, ap[1] - ab[1] * t, ap[2] - ab[2] * t); };
  const part = new Int8Array(n).fill(-1); for (let i = 0; i < n; i++) { const k = leg[i]; if (k < 0) continue; const p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], G = legs[k]; part[i] = k * 2 + (segD(p, G.knee, G.foot) < segD(p, G.hip, G.knee) ? 1 : 0); }
  return { part, legs, C }; }
const RBO = { mode: (() => { try { return localStorage.getItem('jax.robosp') === 'PROC' ? 'PROC' : 'ROBO'; } catch (e) { return 'ROBO'; } })(), sp: null, wk: null, err: '', s: 1.25,
  fit: { ax: .15, az: .27, tip: .82, gap: .22, ymax: .44, span: .6, box: [.11, .4] } };
/* the weld: vertices with the same position (to .0001 m), uv and normal become one */
function rboWeld(g) { const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, n = P.count, map = new Map(), remap = new Uint32Array(n), keep = []; const q = v => Math.round(v / 1e-4);
  for (let i = 0; i < n; i++) { const k = [q(P.getX(i)), q(P.getY(i)), q(P.getZ(i)), U ? Math.round(U.getX(i) * 1e4) : 0, U ? Math.round(U.getY(i) * 1e4) : 0, N ? Math.round(N.getX(i) * 100) : 0, N ? Math.round(N.getY(i) * 100) : 0, N ? Math.round(N.getZ(i) * 100) : 0].join();
    let j = map.get(k); if (j == null) { j = keep.length; map.set(k, j); keep.push(i); } remap[i] = j; }
  const out = new THREE.BufferGeometry(); for (const [name, A] of Object.entries(g.attributes)) { const a = new Float32Array(keep.length * A.itemSize); keep.forEach((i, j) => { for (let c = 0; c < A.itemSize; c++) a[j * A.itemSize + c] = A.array[i * A.itemSize + c]; }); out.setAttribute(name, new THREE.BufferAttribute(a, A.itemSize)); }
  const src = g.index ? g.index.array : [...Array(n).keys()], idx = new Uint32Array(src.length); for (let i = 0; i < src.length; i++) idx[i] = remap[src[i]]; out.setIndex(new THREE.BufferAttribute(idx, 1)); out.userData.welded = n - keep.length; return out; }
function rboLoad(url, done) { if (typeof gltfLoader === 'undefined') return; gltfLoader.load(url, gl => { try { let mesh = null; gl.scene.traverse(o => { if (o.isMesh && !mesh) mesh = o; }); gl.scene.updateMatrixWorld(true);
    let g = mesh.geometry.clone(); g.applyMatrix4(mesh.matrixWorld); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); const v0 = g.attributes.position.count; g = rboWeld(g); g.computeBoundingBox();
    const m = mesh.material.clone(); m.side = THREE.FrontSide; if (m.map) m.map.anisotropy = 4; if (typeof glowPatch === 'function') glowPatch(m, { self: 1, kM: 1.2, vM: .55, kC: .4, vC: .6 }); m.emissive = new THREE.Color(0);
    done({ g, m, v0, v1: g.attributes.position.count, tris: g.index.count / 3 }); } catch (e) { RBO.err = String(e); console.warn('robo', url, e); } }, undefined, e => { RBO.err = String(e); }); }
function rboSpiderFit() { const M = RBO.sp, s = RBO.s, P = M.g.attributes.position.array, F = rsFit(P, RBO.fit); M.F = F; const Hb = SPD.Hb;
  const legs = F.legs.map((L, k) => { const h = L.hip, kn = L.knee, f = L.foot, d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) * s;
    return { s: h[0] >= 0 ? 1 : -1, x: h[0] * s, y: h[1] * s - Hb, z: h[2] * s, yaw: Math.atan2(f[0] - h[0], f[2] - h[2]), L1: d(h, kn), L2: d(kn, f), home: new THREE.Vector3(f[0] * s, 0, f[2] * s), c: L.c }; });
  const ord = legs.map((L, i) => i).sort((a, b) => legs[a].c - legs[b].c); ord.forEach((i, j) => legs[i].grp = j % 2); M.legs = legs; }
function dpSpiderRobo() { const M = RBO.sp, R = dpSpider({ legs: M.legs }), keep = new Set(); R.robo = 1;
  const mark = o => o.traverse(q => keep.add(q)); if (R.padNode) mark(R.padNode); for (const sh of R.shells || []) mark(sh);
  const drop = []; R.root.traverse(o => { if (o.isMesh && !keep.has(o)) drop.push(o); }); for (const o of drop) o.parent.remove(o);   /* the procedural body + legs: gone (the nodes stay: they are his bones) */
  const used = new Set(); R.root.traverse(o => { if (o.isMesh) used.add(o.material); }); R.lights = R.lights.filter(L => used.has(L.mat));
  /* BIND: the rig posed standing (every track at its end), his feet planted, then his mesh skinned to the body + each leg's femur / knee */
  dpPose(R, R.T); R.root.updateMatrixWorld(true); for (const L of R.legs) L.w.copy(L.home); spLift(R, SPD.Hb, 1, true); R.root.updateMatrixWorld(true);
  const g = M.g.clone(); g.scale(RBO.s, RBO.s, RBO.s); const n = g.attributes.position.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), part = M.F.part;
  for (let i = 0; i < n; i++) { const p = part[i]; si[i * 4] = p < 0 ? 0 : 1 + p; sw[i * 4] = 1; }
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  const bones = [R.body]; for (const L of R.legs) bones.push(L.fem, L.knee);
  const sm = new THREE.SkinnedMesh(g, M.m); sm.castShadow = true; sm.receiveShadow = true; sm.frustumCulled = false; sm.userData.noMerge = 1; R.root.add(sm); sm.updateMatrixWorld(true);
  sm.bind(new THREE.Skeleton(bones, bones.map(b => new THREE.Matrix4().copy(b.matrixWorld).invert())), sm.matrixWorld); R.model = sm;
  for (const L of R.legs) L.w.set(0, 0, 0); dpPose(R, 0); return R; }
setTimeout(() => { rboLoad('models/powerups/robo_spider.glb', M => { RBO.sp = M; try { rboSpiderFit(); } catch (e) { RBO.err = 'fit ' + e; console.warn('robo fit', e); return; } RBO.sp.ready = true; }); }, 0);
BALLMAKE.spider = (mk => function () { if (RBO.mode === 'ROBO' && RBO.sp && RBO.sp.ready) try { return dpSpiderRobo(); } catch (e) { RBO.err = 'make ' + e; console.warn('robo spider', e); } return mk.apply(this, arguments); })(BALLMAKE.spider);
setTimeout(() => { if (window.JAX) window.JAX.robo = RBO; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'SPIDER MODEL: ' + (RBO.mode === 'ROBO' ? 'ROBO (his robo_spider' + (RBO.sp && RBO.sp.ready ? ', ' + RBO.sp.tris + ' tris' : RBO.err ? ': ' + RBO.err.slice(0, 30) : ', loading') + ')' : 'PROCEDURAL'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); RBO.mode = RBO.mode === 'ROBO' ? 'PROC' : 'ROBO'; try { localStorage.setItem('jax.robosp', RBO.mode); } catch (er) {} l(); }); perfRow('DEPLOY', b); setInterval(l, 3000); }, 0);
// ---------------------------------------------------------------- THE WALKER (Colin's robo_walker: a two-legged little ground drone, fights beside her)
// A new deployable (kind 'walker': BALLMAKE + the picker, TPK). Welded, then a RIGID TWO-LEG RIG fitted to his mesh: the body, and per leg a hip > knee > foot
// (the leg's vertices given by height: above the knee = the thigh, below = the shin, the bottom band = the foot). One skinned mesh, those 7 bones; 1 draw.
// Thrown like the others: the pad opens, it rises CROUCHED out of it and stands (hips / knees / feet tracks). Live: it walks to its target (the aim registry,
// spTarget) or back to her with a short STOMPY gait (2-bone IK per leg on a phase: the feet plant + lift, the body bobs + sways, a thud + dust each step)
// and fires PINK bolts from its eye (the drones' bolt: DRBOLTS -> depHit). Ground only (no wall climb, no hop yet).
const WKX = { K: 1.25, s: 1, spd: 2.3, near: 2.4, range: 16, fire: .85, stride: .36, lift: .16, turn: 4 };
if (typeof dszApply === 'function') dszApply(); else BALLS.K.walker = WKX.K; DSC.col.walker = 0x6a2c4a; DPT.walker = WKX.range;
function rwFit() { const M = RBO.wk, P = M.g.attributes.position.array, n = P.length / 3, part = new Int8Array(n).fill(-1); let top = 0;
  for (let i = 0; i < n; i++) top = Math.max(top, P[i * 3 + 1]);
  /* the legs: below the hip band, out from the middle; the hip height = where the leg vertices stop going up */
  const legTop = .5 * top, side = i => P[i * 3] >= 0 ? 1 : 0, legs = [0, 1].map(() => ({ v: [] }));
  for (let i = 0; i < n; i++) { const x = P[i * 3], y = P[i * 3 + 1]; if (y < legTop && Math.abs(x) > .09) legs[side(i)].v.push(i); }
  for (const L of legs) { const band = (a, b) => L.v.filter(i => P[i * 3 + 1] >= a && P[i * 3 + 1] < b), mean = (I, k) => I.reduce((s, i) => s + P[i * 3 + k], 0) / Math.max(1, I.length);
    const hb = band(legTop - .1, legTop), fb = band(0, .07); L.hip = [mean(hb, 0), legTop - .05, mean(hb, 2)]; L.foot = [mean(fb, 0), 0, mean(fb, 2)];
    const ky = (L.hip[1] + .09) / 2 + .02, kb = band(ky - .04, ky + .04); L.knee = [mean(kb, 0), ky, mean(kb, 2)]; L.ankle = [L.foot[0], .09, mean(band(.07, .12), 2)]; }
  for (let k = 0; k < 2; k++) for (const i of legs[k].v) { const y = P[i * 3 + 1]; part[i] = k * 3 + (y < .1 ? 2 : y < legs[k].knee[1] ? 1 : 0); }
  M.part = part; M.legs = legs; M.top = top; }
function dpWalker() { const M = RBO.wk, s = WKX.s, R = dpRig('walker'); R.kind0 = 'walker'; const shell = depShell(R, 'walker'); R.shells = Array.isArray(shell) ? [shell[0], ...(shell[1] || [])].filter(Boolean) : [];
  const hipY = M.legs[0].hip[1] * s, body = dpN(R, R.root, 0, hipY, 0); R.body = body; R.wk = { legs: [] };
  for (let k = 0; k < 2; k++) { const L = M.legs[k], h = L.hip.map(v => v * s), kn = L.knee.map(v => v * s), an = L.ankle.map(v => v * s);
    const hip = dpN(R, body, h[0], 0, h[2]), knee = dpN(R, hip, kn[0] - h[0], kn[1] - h[1], kn[2] - h[2]), foot = dpN(R, knee, an[0] - kn[0], an[1] - kn[1], an[2] - kn[2]);
    const u1 = [kn[1] - h[1], kn[2] - h[2]], u2 = [an[1] - kn[1], an[2] - kn[2]];
    const a1 = Math.atan2(u1[1], u1[0]), base = Math.atan2(an[2] - h[2], an[1] - h[1]); R.wk.legs.push({ k, hip, knee, foot, h, kn, an, L1: Math.hypot(...u1), L2: Math.hypot(...u2), a1, a2: Math.atan2(u2[1], u2[0]), sg: Math.sign(wkWrap(a1 - base)) || 1, down: 1 }); }
  /* BIND at rest (his pose), then the crouch the build stands up from */
  R.root.updateMatrixWorld(true); const g = M.g.clone(); g.scale(s, s, s); const n = g.attributes.position.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { si[i * 4] = M.part[i] < 0 ? 0 : 1 + M.part[i]; sw[i * 4] = 1; } g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  const bones = [body]; for (const L of R.wk.legs) bones.push(L.hip, L.knee, L.foot);
  const sm = new THREE.SkinnedMesh(g, M.m); sm.castShadow = sm.receiveShadow = true; sm.frustumCulled = false; sm.userData.noMerge = 1; R.root.add(sm); sm.updateMatrixWorld(true);
  sm.bind(new THREE.Skeleton(bones, bones.map(b => new THREE.Matrix4().copy(b.matrixWorld).invert())), sm.matrixWorld); R.model = sm;
  dpT(R, body, 'py', -hipY * .42, 0, .55, .55, 'back', 'clank');
  R.onPose = (R, T) => { const c = R.body.userData.b.p.y - R.body.position.y; for (const L of R.wk.legs) wkLeg(L, L.an[1] - L.h[1] + c, L.an[2] - L.h[2]); };   /* (the crouch: the body low, the feet on the ground, the knees bent by the IK) */
  dpEv(R, 0, 'pop', null, (R, rev) => { if (!rev) ballPop(R); }); dpEv(R, .5, 'servo', body); dpEv(R, 1.15, 'hiss', body); dpEv(R, 1.3, 'wake'); R.T = 1.4; return R; }
function wkWake(B) { const R = B.R; R.root.updateMatrixWorld(true); B.left = B.left || []; for (const n of R.shells || []) { scene.attach(n); B.left.push(n); } R.shells = [];
  B.pos = R.root.position.clone(); B.vel = new THREE.Vector3(); B.wyaw = R.root.rotation.y; B.ph = 0; B.fireT = .6; B.wv = 0; R.root.quaternion.setFromAxisAngle(_bbUp, B.wyaw); }
/* one leg's 2-bone IK in its hip's y-z plane: the foot at (dy, dz) from the hip; deltas from his rest angles; the foot kept level */
const wkWrap = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
function wkLeg(L, dy, dz) { const D = Math.max(.05, Math.min(L.L1 + L.L2 - .002, Math.hypot(dy, dz))), base = Math.atan2(dz, dy), c = (L.L1 * L.L1 + D * D - L.L2 * L.L2) / (2 * L.L1 * D), off = Math.acos(Math.max(-1, Math.min(1, c)));
  const a1 = base + L.sg * off, ky = Math.cos(a1) * L.L1, kz = Math.sin(a1) * L.L1, a2 = Math.atan2(dz - kz, dy - ky), h = wkWrap(a1 - L.a1);
  L.hip.rotation.x = h; L.knee.rotation.x = wkWrap(a2 - L.a2) - h; L.foot.rotation.x = -L.hip.rotation.x - L.knee.rotation.x; }
function wkWalk(B, dt) { const R = B.R, K = B.K, sp = DEP.slow || 1; dt *= sp;
  if (B.jet) { wkJetTick(B, dt); return; }
  if ((B.tgT = (B.tgT || 0) - dt) <= 0 || (B.tg && aimGone(B.tg.C))) { B.tgT = .4; B.tg = spTarget(B, WKX.range, false); } const G = B.tg ? (B.tg.pos = B.tg.C.pt() || B.tg.pos, B.tg) : null;
  const goal = G ? G.pos : player.pos, d = Math.hypot(goal.x - B.pos.x, goal.z - B.pos.z), want = G ? Math.max(4, WKX.near * K * 2) : WKX.near * K + 1;
  const ty = Math.atan2(goal.x - B.pos.x, goal.z - B.pos.z); let dy = ty - B.wyaw; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI; B.wyaw += Math.max(-WKX.turn * dt, Math.min(WKX.turn * dt, dy));
  B.jnear = want + .3; B.jup = 1.3; B.jstop = G ? want * .8 : WKX.near * K; spJetWant(B, goal, G, dt); if (B.jet) return;   /* (the spider's JET HOP rules: out of walking reach -> crouch, jet) */
  let v = d > want ? Math.min(WKX.spd * Math.sqrt(K), (d - want) * 1.5) * Math.max(0, Math.cos(dy)) : 0; const f = _bbA.set(Math.sin(B.wyaw), 0, Math.cos(B.wyaw));
  if (v > 0) { const hit = cwRay(_bbB.copy(B.pos).addScaledVector(_bbUp, .4 * K), f, .6 * K + v * dt); if (hit && hit.n.y < .6) v = 0; }
  B.wv += (v - B.wv) * Math.min(1, dt * 6); B.pos.addScaledVector(f, B.wv * dt); const fy = ballFloor(B.pos.x, B.pos.z, B.pos.y + .6); if (isFinite(fy) && fy > B.pos.y - 3) B.pos.y += (fy - B.pos.y) * Math.min(1, dt * 12); B.vel.copy(f).multiplyScalar(B.wv);
  /* the STOMP: a phase that keeps the planted foot still on the ground (stride per half cycle); each foot lifts on its swing */
  const W = R.wk, st = WKX.stride, mv = Math.min(1, B.wv / .4); B.ph += B.wv * dt / (st * K) * Math.PI; let bob = 0;
  for (const L of W.legs) { const p = B.ph + (L.k ? Math.PI : 0), sw = Math.sin(p), lift = Math.max(0, Math.cos(p)) * WKX.lift * mv, z0 = L.an[2] - L.h[2] + sw * st * .5 * mv, y0 = L.an[1] - L.h[1] + lift;
    wkLeg(L, y0, z0); const dn = lift < .01; if (dn && !L.down && mv > .3) { try { sfxSet('land', .22, 1.3, 1.5); puff(R.root.localToWorld(_bbB.set(L.an[0], 0, L.an[2] - L.h[2] + sw * st * .5)).clone(), new THREE.Vector3(0, .6, 0), .35, .12, .45, 0x9a90a8, 0x3a3444, false, .45, 3); } catch (e) {} } L.down = dn; bob = Math.max(bob, lift); }
  R.body.position.y = R.body.userData.b.p.y - bob * .35 + Math.sin(B.ph * 2) * .012 * mv; R.body.rotation.z = Math.sin(B.ph) * .07 * mv; R.body.rotation.x = .06 * mv;
  R.root.position.copy(B.pos); R.root.quaternion.setFromAxisAngle(_bbUp, B.wyaw); R.root.updateMatrixWorld(true);
  /* FIRE: a pink bolt from the eye at its target */
  if (G && (B.fireT -= dt) <= 0 && d < WKX.range) { B.fireT = WKX.fire; const from = R.body.localToWorld(new THREE.Vector3(0, (RBO.wk.top * .75 - RBO.wk.legs[0].hip[1]) * WKX.s, .32 * WKX.s)), to = G.pos.clone();
    const m = new THREE.Mesh(dpBox(.06, .06, .34, .015), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.8, .5, 1.1), toneMapped: false })); m.position.copy(from); m.lookAt(to); scene.add(m); DRBOLTS.push({ m, to, G, t: 0, B, from: from.clone() });
    try { sfxSet('ui', .25, 1.9, 2.1); } catch (e) {} R.body.rotation.x -= .08; } }
/* THE WALKER'S JET HOP (05zm SPJ: spJetWant / spJetStart set B.jet): a crouch (the IK sinks the body), the jet arc with the belly jet (spJetFx), legs tucked,
   then it lands on the first floor it meets (a wall it meets: it drops down it -- the walker does not climb) with a stomp */
function wkJetTick(B, dt) { const J = B.jet, R = B.R, K = B.K, W = R.wk; J.t += dt; const base = R.body.userData.b.p.y;
  if (J.st === 'crouch') { const c = Math.min(1, J.t / SPJ.crouch) * base * .35; R.body.position.y = base - c; for (const L of W.legs) wkLeg(L, L.an[1] - L.h[1] + c, L.an[2] - L.h[2]);
    if (J.t >= SPJ.crouch) { J.st = 'air'; J.t = 0; try { sfxSet('whoosh', .3, .9, 1.1); } catch (e) {} } R.root.updateMatrixWorld(true); return; }
  const o = B.pos.clone(); J.v.y -= J.g * dt; B.pos.addScaledVector(J.v, dt); const seg = _bbC.subVectors(B.pos, o), Ls = seg.length();
  if (Ls > 1e-4 && J.t > .08) { const hit = cwRay(o.clone().addScaledVector(_bbUp, .3 * K), seg.clone().multiplyScalar(1 / Ls), Ls + .3 * K); if (hit && hit.n.dot(J.v) < 0) { if (hit.n.y > .6) return wkJetLand(B, hit.p); J.v.x *= -.15; J.v.z *= -.15; B.pos.copy(o); } }
  if (J.v.y < 0) { const fy = ballFloor(B.pos.x, B.pos.z, o.y + .3); if (B.pos.y <= fy) return wkJetLand(B, B.pos.setY(fy)); }
  if (J.t > 4) return wkJetLand(B, B.pos.setY(ballFloor(B.pos.x, B.pos.z, B.pos.y + 1)));
  spJetFx(B, J.t < J.T * .55 || (J.v.y < 0 && B.pos.y - J.L.y < 1.2 * K), dt);
  const hs = Math.hypot(J.v.x, J.v.z); if (hs > .3) B.wyaw = Math.atan2(J.v.x, J.v.z);
  R.body.position.y += (base - R.body.position.y) * Math.min(1, dt * 10); R.body.rotation.x = .12; R.body.rotation.z = 0;
  for (const L of W.legs) wkLeg(L, (L.an[1] - L.h[1]) * .8, L.an[2] - L.h[2] + .06);   /* legs tucked a little */
  R.root.position.copy(B.pos); R.root.quaternion.setFromAxisAngle(_bbUp, B.wyaw); R.root.updateMatrixWorld(true); }
function wkJetLand(B, p) { B.jet = null; B.pos.copy(p); B.wv = 0; spJetFx(B, false, 0); B.R.body.position.y = B.R.body.userData.b.p.y; for (const L of B.R.wk.legs) wkLeg(L, L.an[1] - L.h[1], L.an[2] - L.h[2]);
  try { sfxSet('land', .5, .8, .9); sfxSet('clang', .3, 1.1, 1.2); puff(B.pos.clone(), new THREE.Vector3(0, 1, 0), .45, .25, .9, 0x9a90a8, 0x2a2a38, false, .5, 3); } catch (e) {} }
BALLMAKE.walker = () => { if (!(RBO.wk && RBO.wk.ready)) throw new Error('walker model not loaded'); return dpWalker(); };
setTimeout(() => { rboLoad('models/powerups/robo_walker.glb', M => { RBO.wk = M; try { rwFit(); M.ready = true; } catch (e) { RBO.err = 'wfit ' + e; console.warn('walker fit', e); } }); }, 0);
/* the build -> live hand-off + the live tick (05zm ballTick knows the four older kinds; the walker is added here) */
ballTick = (bt => function (B, dt) { if (B.kind !== 'walker') return bt.apply(this, arguments); const st0 = B.st; const r = bt.apply(this, arguments);
  if (B.st === 'live' && !B.wkOn) { B.wkOn = 1; wkWake(B); } else if (B.st === 'live' && B.wkOn) wkWalk(B, dt); return r; })(ballTick);
/* the picker: WALKER (3) next to the deploy balls; available once his model is in */
setTimeout(() => { try { if (typeof TPK_K !== 'undefined' && !TPK_K.walker) { TPK_K.walker = { n: 'WALKER', c: '#ff5fa8' }; TPK_MINE.push('walker'); TPK.ammo.walker = 3; THR.K.walker = { i: '', c: TPK_K.walker.c, n: TPK_K.walker.n };
    TPK_IC.walker = '<circle cx="12" cy="8.5" r="5" fill="currentColor"/><circle cx="12" cy="8.5" r="1.8" fill="#0b1220"/><path d="M8.5 13l-1.5 4.5 -2 2.5M15.5 13l1.5 4.5 2 2.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" fill="none"/>';
    const av = tpkAvail; tpkAvail = k => k === 'walker' ? !!(RBO.wk && RBO.wk.ready) : av(k); } } catch (e) { console.warn('walker tpk', e); } }, 0);
