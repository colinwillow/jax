// ---------------------------------------------------------------- THE OCTO (his models/enemies/octo_robo.glb, Dec 18: "a flying robot octopus/squid")
// It REPLACES the old floater, the KASA (04, his enemy_01: the floating rock-orbit thing at a firing distance): same role, same AI, same everything that knows a
// kasa -- in `golems` as the K.G proxy, so the shared target list, bullets / blasts / melee, the faction + hit-flash + accent patches, DORM, the hive ENG
// awareness, POWER, deathFx (kasaDie: the burst, the crystal core) all run unchanged. spawnKasa makes an OCTO while OCTO.on (Perf DEBUG: OCTO REPLACES FLOATER
// ON / OFF, jax.octo, a reload); OFF = the old kasa, untouched.
// THE FILE: ONE unrigged mesh, 1738 verts, in 12 loose islands: the head, the face shell (with the horns), 2 side fins, a bottom fin, a neck piece and SIX
// TENTACLES, each its own island, modelled CURVED (his). Front = +Z (the eye), ~1 m wide, 0.96 m tall, feet at y 0. His 2K PNG fitted (texfit) to 1K WebP
// (3.9 MB -> 0.24 MB) + its KTX2 copy (ktx2conv).
// THE RIG (non-humanoid, built in code at load -- no ARP, no Blender pass): a BODY bone at the head's centre + a 5-bone CHAIN down each tentacle laid along
// its OWN curve, so the curves stay as he modelled them: each tentacle vertex's distance from the root (the vertices nearest the body) is measured ALONG the
// surface (Dijkstra over the welded edges), the chain joints sit at the centroids of 5 equal bands of that distance (the curve's centre line), and each
// vertex is skinned to the two joints either side of its band (linear blend). Everything else is skinned to the body.
// THE TENTACLES (per joint, a damped spring on 2 angles): an idle SWAY phase-delayed down the chain; a TRAIL that lags the body's motion (each joint reads
// the body's velocity from a little further back in time -- OCTO.lagStep s a joint -- so a move ripples down to the tips: they trail when it flies, stream
// when it rises, flare when it drops); a FLARE on the attack (the eye flare before the throw spreads them open) and a forward LASH as the wisp leaves; a
// hit KICKS every joint (the springs ring out). Self-lit like the kasa (glowPatch self + the flash / flare emissive); his cyan kept (the enemy colour now:
// no ENEMY CYAN remap on it). Debug: JAX.octo.
const OCTO = { on: (() => { try { return localStorage.getItem('jax.octo') !== 'OFF'; } catch (e) { return true; } })(), file: './models/enemies/octo_robo.glb', S: 2.3, lift: .8,
  N: 5, sway: .1, swayHz: 1.1, phase: .75, trail: .065, lagStep: .07, stiff: 40, dampK: 7.5, flare: .5, lash: .45, kick: 5, tpl: null, loading: null };
const _ocB = new THREE.Vector3(0, .66, 0);
/* the template, once: the islands, the 6 tentacle chains (joint positions + weights), the skinned geometry */
function octoTemplate(gltf) { let src = null; gltf.scene.traverse(o => { if (o.isMesh && !src) src = o; }); if (!src) return null; src.updateMatrixWorld(true);
  const geo = src.geometry.clone(); geo.applyMatrix4(src.matrixWorld); const P = geo.attributes.position, n = P.count, I = geo.index ? geo.index.array : [...Array(n).keys()];
  const km = new Map(), rep = new Int32Array(n); for (let i = 0; i < n; i++) { const k = Math.round(P.getX(i) * 1e4) + ',' + Math.round(P.getY(i) * 1e4) + ',' + Math.round(P.getZ(i) * 1e4); if (!km.has(k)) km.set(k, i); rep[i] = km.get(k); }
  const par = new Int32Array(n).map((_, i) => i), f = x => { while (par[x] !== x) x = par[x] = par[par[x]]; return x; }, adj = new Map();
  const link = (a, b) => { a = rep[a]; b = rep[b]; if (a === b) return; const ra = f(a), rb = f(b); if (ra !== rb) par[ra] = rb; (adj.get(a) || adj.set(a, new Set()).get(a)).add(b); (adj.get(b) || adj.set(b, new Set()).get(b)).add(a); };
  for (let t = 0; t < I.length; t += 3) { link(I[t], I[t + 1]); link(I[t + 1], I[t + 2]); link(I[t + 2], I[t]); }
  const isl = new Map(); for (let i = 0; i < n; i++) { const r = f(rep[i]); (isl.get(r) || isl.set(r, []).get(r)).push(i); }
  const V = i => new THREE.Vector3(P.getX(i), P.getY(i), P.getZ(i)), N = OCTO.N, chains = [], sIdx = new Uint16Array(n * 4), sW = new Float32Array(n * 4), pieces = [];
  for (let i = 0; i < n; i++) sW[i * 4] = 1;   /* the body by default */
  for (const vs of isl.values()) { const bb = new THREE.Box3(); for (const i of vs) bb.expandByPoint(V(i)); const c = bb.getCenter(new THREE.Vector3()); pieces.push(vs);
    if (!(Math.abs(c.x) > .05 && bb.max.y < .56)) continue;   /* a TENTACLE: off the centre line, below the head */
    const reps = [...new Set(vs.map(i => rep[i]))], dB = new Map(reps.map(r => [r, V(r).distanceTo(_ocB)])); let mn = Infinity; for (const v of dB.values()) mn = Math.min(mn, v);
    const dist = new Map(reps.map(r => [r, dB.get(r) < mn + .02 ? 0 : Infinity])), done = new Set();   /* DIJKSTRA along the surface from the root */
    for (;;) { let u = -1, du = Infinity; for (const [r, d] of dist) if (!done.has(r) && d < du) { du = d; u = r; } if (u < 0) break; done.add(u);
      for (const w of adj.get(u) || []) { const nd = du + V(u).distanceTo(V(w)); if (nd < dist.get(w)) dist.set(w, nd); } }
    let gm = 0; for (const d of dist.values()) if (d < Infinity) gm = Math.max(gm, d); if (gm <= 0) continue;
    const J = [...Array(N)].map(() => ({ s: new THREE.Vector3(), k: 0 })); for (const r of reps) { const d = dist.get(r); if (d === Infinity) continue; const b = Math.min(N - 1, Math.floor(d / gm * N)); J[b].s.add(V(r)); J[b].k++; }
    const jp = J.map(j => j.k ? j.s.divideScalar(j.k) : null); for (let k = 0; k < N; k++) if (!jp[k]) jp[k] = (jp[k - 1] || _ocB).clone();
    const ci = chains.length; chains.push({ jp, sx: Math.sign(c.x), sz: Math.sign(c.z || .01), c });
    for (const i of vs) { const d = dist.get(rep[i]); if (d === Infinity) continue; const s = clamp(d / gm * N - .5, 0, N - 1), i0 = Math.floor(s), fr = s - i0, b0 = 1 + ci * N + i0;
      sIdx[i * 4] = b0; sW[i * 4] = 1 - fr; if (i0 + 1 < N) { sIdx[i * 4 + 1] = b0 + 1; sW[i * 4 + 1] = fr; } else sW[i * 4] = 1; } }
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(sIdx, 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sW, 4));
  /* the death pieces: each island its own small geometry (bind pose), centred */
  const pg = pieces.map(vs => { const set = new Set(vs), ix = []; for (let t = 0; t < I.length; t += 3) if (set.has(I[t])) ix.push(I[t], I[t + 1], I[t + 2]); const g = new THREE.BufferGeometry();
    for (const a of ['position', 'normal', 'uv']) if (geo.attributes[a]) { const A = geo.attributes[a], o = new Float32Array(ix.length * A.itemSize); ix.forEach((v, j) => { for (let q = 0; q < A.itemSize; q++) o[j * A.itemSize + q] = A.array[v * A.itemSize + q]; }); g.setAttribute(a, new THREE.BufferAttribute(o, A.itemSize)); }
    g.computeBoundingBox(); const ctr = g.boundingBox.getCenter(new THREE.Vector3()); g.translate(-ctr.x, -ctr.y, -ctr.z); g.userData.ctr = ctr; return g; });
  return { geo, mat: src.material, chains, pieces: pg, nIsl: isl.size }; }
function octoLoad(then) { if (OCTO.tpl) return then(); if (OCTO.loading) { OCTO.loading.push(then); return; } OCTO.loading = [then];
  gltfLoader.load(OCTO.file + '?v=' + BUILD, g => { try { OCTO.tpl = octoTemplate(g); } catch (e) { console.warn('octo rig', e); } const L = OCTO.loading; OCTO.loading = null; if (OCTO.tpl) for (const fn of L) fn(); }, undefined, e => { console.warn('octo', e); OCTO.loading = null; }); }
function spawnOcto(x, z) { if (!OCTO.tpl) { octoLoad(() => { if (!selecting || NET.on) spawnOcto(x, z); }); return; }
  const T = OCTO.tpl, S = OCTO.S, N = OCTO.N, root = new THREE.Group(), inner = new THREE.Group(); root.scale.setScalar(S); inner.position.y = OCTO.lift / S; root.add(inner);
  const mat = T.mat.clone(); glowPatch(mat, { self: 1, kC: 2.6, vC: .45 }); mat.emissive = new THREE.Color(0); try { if (typeof facPatch === 'function') facPatch(mat, 'enemy', FAC.kindHue.kasa, -1); } catch (e) {}   /* his cyan kept */
  const body = new THREE.Bone(); body.position.copy(_ocB); const bones = [body], ch = [];
  for (const C of T.chains) { let prev = body, pp = _ocB; const js = []; for (let k = 0; k < N; k++) { const b = new THREE.Bone(); b.position.copy(C.jp[k]).sub(pp); prev.add(b); bones.push(b); js.push({ b, ax: 0, az: 0, vx: 0, vz: 0 }); prev = b; pp = C.jp[k]; }
    ch.push({ js, sx: C.sx, sz: C.sz, ph: rand(0, 6.28) }); }
  const sm = new THREE.SkinnedMesh(T.geo, mat); sm.add(body); sm.updateMatrixWorld(true); sm.bind(new THREE.Skeleton(bones)); sm.castShadow = true; sm.frustumCulled = false; inner.add(sm);
  const K = { root, U: { t: { value: 0 }, lag: { value: new THREE.Vector3() } }, hp: KASA.hp, alive: true, home: [x, z], vel: new THREE.Vector3(), t: rand(0, 9), cd: rand(1.5, 3), flareT: 0,
    rocks: [], cloth: [], flames: [], body: null, yaw: 0, orb: 0, dead: null, flash: 0, mats: [mat],
    octo: { sm, inner, ch, hist: [], fl: 0, lash: 0, hitF: 0, lastY: 0, wasFlare: false } };
  const y = groundUnder(x, z, 40) + KASA.hover; root.position.set(x, y, z); K.octo.lastY = y; scene.add(root);
  K.G = { kasa: K, octoG: 1, pos: new THREE.Vector3(x, y + OCTO.lift, z), alive: true, drop: 0, hp: 1, r: .42 * S, h: .96 * S, cy: .58 * S, vel: new THREE.Vector3(), yaw: 0, m: root };
  golems.push(K.G); kasas.push(K); if (CUR) (CUR.kasas = CUR.kasas || []).push(K); OCTO.n = (OCTO.n || 0) + 1;
  return K; }
spawnKasa = (sk => function (x, z) { if (OCTO.on) return spawnOcto(x, z); return sk.apply(this, arguments); })(spawnKasa);
/* the tentacles, per frame (after updateKasas moved + turned the body) */
function octoTick(K, dt) { const O = K.octo, r = K.root.position, N = OCTO.N, t = K.t;
  const c = Math.cos(-K.yaw), s = Math.sin(-K.yaw), lx = K.vel.x * c + K.vel.z * s, lz = -K.vel.x * s + K.vel.z * c, ly = dt > 0 ? (r.y - O.lastY) / dt : 0; O.lastY = r.y;   /* her own frame */
  O.hist.push([t, lx, clamp(ly, -6, 6), lz]); while (O.hist.length > 2 && O.hist[1][0] < t - 1) O.hist.shift();
  const at = tt => { const H = O.hist; for (let i = H.length - 1; i >= 0; i--) if (H[i][0] <= tt) return H[i]; return H[0]; };
  const flaring = K.flareT > 0; if (O.wasFlare && !flaring) { O.lash = 1; const B = kbolts[kbolts.length - 1]; if (B && B.t < .2) { B.c0 = 0xe8fdff; B.c1 = 0x20c8ff; } } O.wasFlare = flaring;   /* the throw: a forward LASH (its wisp cyan) */
  { const fl = flaring ? 1 - K.flareT / KASA.flare : 0, hf = K.flash * .55; K.mats[0].emissive.setRGB(hf + fl * .01, hf + fl * .09, hf + fl * .13); }   /* (the self glow multiplies it: kept small) */   /* its own glow: the kasa's flare / flash washed the whole body out */
  O.fl = damp(O.fl, flaring ? 1 : 0, flaring ? 6 : 3, dt); O.lash = Math.max(0, O.lash - dt * 2.2);
  if (K.flash > O.hitF + .04) { for (const C of O.ch) for (const j of C.js) { j.vx += rand(-1, 1) * OCTO.kick; j.vz += rand(-1, 1) * OCTO.kick; } } O.hitF = K.flash;   /* a HIT kicks the springs */
  const w = OCTO.swayHz * Math.PI * 2;
  O.ch.forEach((C, ci) => C.js.forEach((j, k) => { const h = at(t - k * OCTO.lagStep - ci * .012), u = k / (N - 1), A = OCTO.sway * (.35 + .65 * u);
    let tx = A * Math.sin(w * t - k * OCTO.phase + C.ph) + OCTO.trail * h[3] - O.lash * OCTO.lash * u;                                  /* sway + TRAIL (forward move -> tips back) + the lash (tips at her) */
    let tz = A * .7 * Math.sin(w * .83 * t - k * OCTO.phase + C.ph * 1.7) - OCTO.trail * h[1] - C.sx * OCTO.trail * .45 * h[2] + C.sx * O.fl * OCTO.flare * (k ? .35 : 1);   /* side trail, rise = stream in / drop = flare out, the attack FLARE */
    tx -= O.fl * .12; j.vx += (OCTO.stiff * (tx - j.ax) - OCTO.dampK * j.vx) * dt; j.vz += (OCTO.stiff * (tz - j.az) - OCTO.dampK * j.vz) * dt;
    j.ax = clamp(j.ax + j.vx * dt, -.9, .9); j.az = clamp(j.az + j.vz * dt, -.9, .9); j.b.rotation.set(j.ax, 0, j.az); }));
  K.G.pos.set(r.x, r.y + OCTO.lift, r.z); }
updateKasas = (uk => function (dt) { const res = uk.apply(this, arguments); try { for (const K of kasas) if (K.octo && K.alive && !(K.G && K.G.dorm && DORM.on)) octoTick(K, dt); } catch (e) { if (!OCTO.err) { OCTO.err = 1; console.warn('octo', e); } } return res; })(updateKasas);
/* DEATH: every island flies off (the shared robot-bits tumble / land / sink), then the kasa's own death (the burst, the core) */
kasaDie = (kd => function (K, push) { try { if (K.octo && OCTO.tpl) { const O = K.octo, m = K.mats[0], c = K.root.position.clone().setY(K.root.position.y + OCTO.lift + .6 * OCTO.S); K.root.updateMatrixWorld(true); push = push || new THREE.Vector3();
      for (const g of OCTO.tpl.pieces) { const p = new THREE.Mesh(g, m); p.castShadow = true; O.sm.matrixWorld.clone().multiply(new THREE.Matrix4().makeTranslation(g.userData.ctr.x, g.userData.ctr.y, g.userData.ctr.z)).decompose(p.position, p.quaternion, p.scale); scene.add(p);
        const d = p.position.clone().sub(c); d.y = Math.max(d.y, 0) + .3; d.normalize(); robotBits.push({ o: p, v: d.multiplyScalar(rand(4, 9)).add(new THREE.Vector3(push.x * 3, rand(2, 6), push.z * 3)), w: new THREE.Vector3(rand(-8, 8), rand(-6, 6), rand(-8, 8)), t: 0, small: 1 }); }
      for (let q = 0; q < 24; q++) spark(c, new THREE.Vector3(rand(-5, 5), rand(-2, 6), rand(-5, 5)), rand(.35, .7), rand(.25, .45), q % 8, [.3, 1.9, 2.8], { drag: 2 }); } } catch (e) { console.warn('octo die', e); }
  return kd.apply(this, arguments); })(kasaDie);
setTimeout(() => { if (window.JAX) window.JAX.octo = { OCTO, list: () => kasas.filter(K => K.octo), spawn: (x, z) => { const P = player; return spawnOcto(x ?? P.pos.x + Math.sin(P.yaw) * 7, z ?? P.pos.z + Math.cos(P.yaw) * 7); } };
  if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'OCTO REPLACES FLOATER: ' + (OCTO.on ? 'ON (his octo robot)' : 'OFF (the old kasa)') + ' -- reload'; l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); OCTO.on = !OCTO.on; try { localStorage.setItem('jax.octo', OCTO.on ? 'ON' : 'OFF'); } catch (er) {} l(); }); perfRow('DEBUG', b);
  if (typeof perfStep === 'function') { perfStep('OCTO TENTACLE SWAY', () => OCTO.sway, v => { OCTO.sway = +v.toFixed(2); }, .02, 0, .4, v => v.toFixed(2), 'DEBUG'); perfStep('OCTO TENTACLE TRAIL', () => OCTO.trail, v => { OCTO.trail = +v.toFixed(3); }, .01, 0, .2, v => v.toFixed(2), 'DEBUG');
    perfStep('OCTO TENTACLE LAG (s a joint)', () => OCTO.lagStep, v => { OCTO.lagStep = +v.toFixed(2); }, .01, 0, .2, v => v.toFixed(2) + ' s', 'DEBUG'); } }, 0);
