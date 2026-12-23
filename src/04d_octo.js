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
const OCTO = { titleWait: (() => { try { return localStorage.getItem('jax.octoTitle') !== '1'; } catch (e) { return true; } })(), on: (() => { try { return localStorage.getItem('jax.octo') !== 'OFF'; } catch (e) { return true; } })(), file: './models/enemies/octo_robo.glb', S: 2.3, lift: .8,
  N: 5, grabOn: true, range: 9, chance: .45, tentHp: 3, mash: 8, throwK: 1, holdT: 1.4, holdHer: 1.8, reachT: .9, breather: 6, landDmg: 2, tr: .3, sway: .1, swayHz: 1.1, phase: .75, trail: .065, lagStep: .07, stiff: 40, dampK: 7.5, flare: .5, lash: .45, kick: 5, tpl: null, loading: null };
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
  const aT = new Float32Array(n), aC = new Float32Array(n).fill(-1);   /* (grab) each tentacle vertex: how far down it (0 root .. 1 tip) + which tentacle: the HOLD glow runs along it */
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
    const ci = chains.length; chains.push({ jp, sx: Math.sign(c.x), sz: Math.sign(c.z || .01), c, pi: pieces.length - 1 });
    for (const i of vs) { const d = dist.get(rep[i]); if (d === Infinity) continue; aT[i] = d / gm; aC[i] = ci; const s = clamp(d / gm * N - .5, 0, N - 1), i0 = Math.floor(s), fr = s - i0, b0 = 1 + ci * N + i0;
      sIdx[i * 4] = b0; sW[i * 4] = 1 - fr; if (i0 + 1 < N) { sIdx[i * 4 + 1] = b0 + 1; sW[i * 4 + 1] = fr; } else sW[i * 4] = 1; } }
  geo.setAttribute('aOcT', new THREE.BufferAttribute(aT, 1)); geo.setAttribute('aOcC', new THREE.BufferAttribute(aC, 1));
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(sIdx, 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sW, 4));
  /* the death pieces: each island its own small geometry (bind pose), centred */
  const pg = pieces.map(vs => { const set = new Set(vs), ix = []; for (let t = 0; t < I.length; t += 3) if (set.has(I[t])) ix.push(I[t], I[t + 1], I[t + 2]); const g = new THREE.BufferGeometry();
    for (const a of ['position', 'normal', 'uv']) if (geo.attributes[a]) { const A = geo.attributes[a], o = new Float32Array(ix.length * A.itemSize); ix.forEach((v, j) => { for (let q = 0; q < A.itemSize; q++) o[j * A.itemSize + q] = A.array[v * A.itemSize + q]; }); g.setAttribute(a, new THREE.BufferAttribute(o, A.itemSize)); }
    g.computeBoundingBox(); const ctr = g.boundingBox.getCenter(new THREE.Vector3()); g.translate(-ctr.x, -ctr.y, -ctr.z); g.userData.ctr = ctr; return g; });
  return { geo, mat: src.material, chains, pieces: pg, nIsl: isl.size }; }
function octoLoad(then) { if (OCTO.tpl) return then(); if (OCTO.loading) { OCTO.loading.push(then); return; } OCTO.loading = [then];
  gltfLoader.load(OCTO.file + '?v=' + BUILD, g => { try { OCTO.tpl = octoTemplate(g); } catch (e) { console.warn('octo rig', e); } const L = OCTO.loading; OCTO.loading = null; if (OCTO.tpl) for (const fn of L) fn(); }, undefined, e => { console.warn('octo', e); OCTO.loading = null; }); }
function spawnOcto(x, z) { if (OCTO.safeOff) return spawnKasa(x, z); /* SAFE: the old floater */ if (typeof selecting !== 'undefined' && selecting && OCTO.titleWait) { setTimeout(() => spawnOcto(x, z), 1500); return; }   /* (crash fix) never load or build the octo on the title / select: wait for play */
  if (!OCTO.tpl) { octoLoad(() => spawnOcto(x, z)); return; }   /* (2272) always: the 2 fixed homes are asked for at 2.2 s, on the title -- the old 'not while selecting' dropped them */
  const T = OCTO.tpl, S = OCTO.S, N = OCTO.N, root = new THREE.Group(), inner = new THREE.Group(); root.scale.setScalar(S); inner.position.y = OCTO.lift / S; root.add(inner);
  const mat = T.mat.clone(); glowPatch(mat, { self: 1, kC: 2.6, vC: .45 }); mat.emissive = new THREE.Color(0); try { if (typeof facPatch === 'function') facPatch(mat, 'enemy', FAC.kindHue.kasa, -1); } catch (e) {}   /* his cyan kept */
  const uHold = { value: [0, 0, 0, 0, 0, 0] }; octoGlowPatch(mat, uHold);
  const body = new THREE.Bone(); body.position.copy(_ocB); const bones = [body], ch = [];
  for (const C of T.chains) { let prev = body, pp = _ocB; const js = []; for (let k = 0; k < N; k++) { const b = new THREE.Bone(); b.position.copy(C.jp[k]).sub(pp); prev.add(b); bones.push(b); js.push({ b, ax: 0, az: 0, vx: 0, vz: 0 }); prev = b; pp = C.jp[k]; }
    ch.push({ js, sx: C.sx, sz: C.sz, ph: rand(0, 6.28), pi: C.pi, hp: OCTO.tentHp, off: false, hold: 0 }); }
  OCTO.builtAt = performance.now(); const sm = new THREE.SkinnedMesh(T.geo, mat); sm.add(body); sm.updateMatrixWorld(true); sm.bind(new THREE.Skeleton(bones)); sm.castShadow = true; /* (Dec 23) out of the picture it is not drawn (4,310 triangles each, always sent before): a ball round the body, twice as wide as the model at rest, so a stretched tentacle is inside it */ { const g = T.geo; if (!g.boundingSphere) g.computeBoundingSphere(); sm.boundingSphere = new THREE.Sphere(g.boundingSphere.center.clone(), g.boundingSphere.radius * 2); } inner.add(sm);
  const K = { root, U: { t: { value: 0 }, lag: { value: new THREE.Vector3() } }, hp: KASA.hp, alive: true, home: [x, z], vel: new THREE.Vector3(), t: rand(0, 9), cd: rand(1.5, 3), flareT: 0,
    rocks: [], cloth: [], flames: [], body: null, yaw: 0, orb: 0, dead: null, flash: 0, mats: [mat],
    octo: { sm, inner, ch, hist: [], fl: 0, lash: 0, hitF: 0, lastY: 0, wasFlare: false, uHold, grab: null, nextTry: clock + rand(2, 4), falling: null } };
  const y = groundUnder(x, z, 40) + KASA.hover; root.position.set(x, y, z); K.octo.lastY = y; scene.add(root);
  K.G = { kasa: K, octoG: 1, pos: new THREE.Vector3(x, y + OCTO.lift, z), alive: true, drop: 0, hp: 1, r: .42 * S, h: .96 * S, cy: .58 * S, vel: new THREE.Vector3(), yaw: 0, m: root };
  golems.push(K.G); kasas.push(K); if (CUR) (CUR.kasas = CUR.kasas || []).push(K); OCTO.n = (OCTO.n || 0) + 1;
  return K; }
spawnKasa = (sk => function (x, z) { if (OCTO.on && !OCTO.safeOff) return spawnOcto(x, z); return sk.apply(this, arguments); })(spawnKasa);
/* SELF-HEAL: a lost WebGL context within 5 s of an octo being built marks it (jax.octoSafe): the next loads play with the old floater instead, and say so in the
   console + the perf row. Clears itself when OCTO REPLACES FLOATER is pressed. */
OCTO.safeOff = (() => { try { return localStorage.getItem('jax.octoSafe') === '1'; } catch (e) { return false; } })();
try { renderer.domElement.addEventListener('webglcontextlost', () => { if (OCTO.builtAt && performance.now() - OCTO.builtAt < 5000) { try { localStorage.setItem('jax.octoSafe', '1'); } catch (e) {} console.warn('[octo] context lost ' + Math.round(performance.now() - OCTO.builtAt) + ' ms after an octo build: octo off from the next load (jax.octoSafe)'); } }, false); } catch (e) {}
if (OCTO.safeOff) console.warn('[octo] SAFE: off this load (a context loss followed an octo build before; OCTO REPLACES FLOATER clears it)');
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
  K.G.pos.set(r.x, r.y + OCTO.lift, r.z); octoGrabTick(K, dt); }
updateKasas = (uk => function (dt) { const res = uk.apply(this, arguments); try { for (const K of kasas) if (K.octo && K.alive && !(K.G && K.G.dorm && DORM.on)) octoTick(K, dt); octoFlyTick(dt); octoHerTick(dt); octoAmbient(dt); } catch (e) { if (!OCTO.err) { OCTO.err = 1; console.warn('octo', e); } } return res; })(updateKasas);
// ---------------------------------------------------------------- (2270, his go) GRAB AND THROW. It hovers out of reach and GRABS with a tentacle: a loose
// red barrel, a crate, a block pulled out of the street / a wall -- or HER -- then THROWS it at her. The holding tentacle GLOWS (a cyan pulse running down
// it: the shader reads each vertex's tentacle + how far along it -- no ball). TENTACLES ARE TARGETS (a part-hit check in bulletHit, the blast, melee):
// OCTO.tentHp each; a hit on the holding one DROPS what it holds (a dropped barrel lands and blows up under it); at 0 it TEARS OFF (the island flies,
// the chain collapses). Grabbed, SHE is lifted: MASH (any tap / key / pad button, OCTO.mash) rips the tentacle off and frees her; else she is THROWN
// (OCTO.landDmg on landing, never a kill on its own). FLOW FIRST: a grab is a short hitch (OCTO.holdHer s), only one octo can hold her, OCTO.breather s of
// peace after. All 6 off: it FALLS, crashes, and dies (the kasa death + the island break-apart). Perf DEBUG: OCTO GRAB, GRAB RANGE / CHANCE, TENTACLE HP,
// MASH TO BREAK, THROW POWER (jax.octoGrab).
try { const o = JSON.parse(localStorage.getItem('jax.octoGrab') || 'null'); if (o) { for (const k of ['range', 'chance', 'tentHp', 'mash', 'throwK']) if (o[k] > 0) OCTO[k] = +o[k]; if (o.grabOn === false) OCTO.grabOn = false; } } catch (e) {}
const octoGrabSave = () => { try { localStorage.setItem('jax.octoGrab', JSON.stringify({ grabOn: OCTO.grabOn, range: OCTO.range, chance: OCTO.chance, tentHp: OCTO.tentHp, mash: OCTO.mash, throwK: OCTO.throwK })); } catch (e) {} };
const OCTOG = { holder: null, mashN: 0, breather: 0, thrown: null, fly: [], pad: [], cube: new THREE.BoxGeometry(CELL, CELL, CELL), log: [] };
/* (iPhone crash, b2273-2274: the title died at ~6 s when the octo built there (2272), and with 2274 moving the octo to play the context was LOST on entering play)
   the fragment shader indexed a uniform ARRAY by a per-pixel value (uOcHold[int(vOcC)]) -- the one construct in the game that does, and the classic one Apple's
   Metal compiler (via ANGLE) chokes on. Now two vec3 uniforms (tentacles 0-2, 3-5) and a plain compare chain: the same glow, no dynamic indexing. */
function octoGlowPatch(m, uHold) { const prev = m.onBeforeCompile, pk = m.customProgramCacheKey, h0 = new THREE.Vector3(), h1 = new THREE.Vector3(), a = uHold.value;
  m.onBeforeCompile = function (sh, r) { if (prev) prev.call(this, sh, r); sh.uniforms.uOcH0 = { get value() { return h0.set(a[0], a[1], a[2]); } }; sh.uniforms.uOcH1 = { get value() { return h1.set(a[3], a[4], a[5]); } }; sh.uniforms.uOcTime = { get value() { return clock; } };
    sh.vertexShader = 'attribute float aOcT; attribute float aOcC; varying float vOcT; varying float vOcC;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vOcT = aOcT; vOcC = aOcC;');
    sh.fragmentShader = 'uniform vec3 uOcH0, uOcH1; uniform float uOcTime; varying float vOcT; varying float vOcC;\n' + sh.fragmentShader.replace('#include <lights_physical_fragment>', `
      if (vOcC > -.5) { float ci = floor(vOcC + .5), g = ci < .5 ? uOcH0.x : ci < 1.5 ? uOcH0.y : ci < 2.5 ? uOcH0.z : ci < 3.5 ? uOcH1.x : ci < 4.5 ? uOcH1.y : uOcH1.z; if (g > 0.) { float rim = pow(1. - abs(dot(normalize(normal), normalize(vViewPosition))), 1.5);
        float band = pow(.5 + .5 * sin(vOcT * 14. - uOcTime * 9.), 3.);   /* a pulse running down to the tip */
        totalEmissiveRadiance += vec3(.25, 1.6, 2.4) * g * (.35 + rim * 1.4) * (.45 + band * 1.1) * (.4 + vOcT); } }
      #include <lights_physical_fragment>`); };
  m.customProgramCacheKey = function () { return (pk ? pk.call(this) : '') + '|octg2'; }; }
const _ogA = new THREE.Vector3(), _ogB = new THREE.Vector3();
function octoTentPts(K, c) { const C = K.octo.ch[c], out = []; for (const j of C.js) out.push(j.b.getWorldPosition(new THREE.Vector3())); const n = out.length; out.push(out[n - 1].clone().add(_ogA.copy(out[n - 1]).sub(out[n - 2]).multiplyScalar(.9))); return out; }
const octoTip = (K, c) => { const p = octoTentPts(K, c); return p[p.length - 1]; };
function octoSegD(p, pts) { let best = Infinity; for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], b = pts[i + 1], ab = _ogA.copy(b).sub(a), l2 = ab.lengthSq(), t = l2 > 1e-8 ? clamp(_ogB.copy(p).sub(a).dot(ab) / l2, 0, 1) : 0; best = Math.min(best, _ogB.copy(a).addScaledVector(ab, t).distanceTo(p)); } return best; }
function octoLive(K) { return K.octo.ch.map((C, i) => C.off ? -1 : i).filter(i => i >= 0); }
/* the TARGET: her (sometimes) or the nearest loose thing in reach */
function octoPick(K) { const P = player, r = K.root.position, R = OCTO.range, live = octoLive(K); if (!live.length) return null;
  const dh = Math.hypot(P.pos.x - r.x, P.pos.z - r.z);
  if (!OCTOG.holder && clock > OCTOG.breather && !OCTOG.thrown && dh < R && !P.down && !P.kd && Math.random() < .4) return { kind: 'her', pos: () => P.pos.clone().setY(P.pos.y + 1.4) };
  let best = null, bd = R; const consider = (d, o) => { if (d < bd) { bd = d; best = o; } };
  for (const b of barrels) if (b.alive && b.fuse < 0 && !b.octo) consider(Math.hypot(b.pos.x - r.x, b.pos.z - r.z), { kind: 'barrel', b, pos: () => b.pos.clone().setY(b.pos.y + .4) });
  for (const Pr of PROPS) if (Pr.alive && Pr.g && Pr.id === 'crate' && !Pr.lcrate && !Pr.octo && Pr.st) { const sz = Pr.st.max.clone().sub(Pr.st.min); if (Math.max(sz.x, sz.y, sz.z) > 1.6) continue; const c = Pr.st.min.clone().add(Pr.st.max).multiplyScalar(.5); consider(Math.hypot(c.x - r.x, c.z - r.z), { kind: 'crate', R: Pr, pos: () => Pr.st.min.clone().add(Pr.st.max).multiplyScalar(.5).setY(Pr.st.max.y) }); }
  if (!best || bd > 4) for (let q = 0; q < 14; q++) { const a = rand(0, 6.28), d = rand(1.5, R * .8), x = r.x + Math.sin(a) * d, z = r.z + Math.cos(a) * d, gy = groundUnder(x, z, r.y + 1);
      for (let h = 0; h < 6; h++) { const y = gy + .25 + h * CELL, c = cellAt(x, y, z); if (c && c.i !== undefined && cells.has(c.K) && !cellAt(x, y + CELL, z)) { consider(d + 1.5, { kind: 'cell', c, pos: () => new THREE.Vector3((c.i + .5) * CELL, (c.j + .5) * CELL + .2, (c.k + .5) * CELL) }); break; } } }
  if (!best) return null; return best; }
function octoAttach(K, G) { const O = K.octo;
  if (G.kind === 'barrel') { if (!G.b.alive || G.b.fuse >= 0) return false; G.b.octo = K; }
  else if (G.kind === 'crate') { const Pr = G.R; if (!Pr.alive) return false; Pr.octo = K; const i = STATIC.indexOf(Pr.st); if (i >= 0) STATIC.splice(i, 1); G.half = Pr.st.max.clone().sub(Pr.st.min).multiplyScalar(.5); G.g0 = Pr.g.position.clone().sub(Pr.st.min.clone().add(Pr.st.max).multiplyScalar(.5)); }
  else if (G.kind === 'cell') { const c = G.c; if (!cells.has(c.K)) return false; const col = c.color; removeCell(c); const m = new THREE.Mesh(OCTOG.cube, new THREE.MeshStandardMaterial({ color: col, roughness: .7 })); m.castShadow = true; scene.add(m); G.m = m; G.col = col; }
  else if (G.kind === 'her') { if (OCTOG.holder) return false; OCTOG.holder = K; OCTOG.mashN = 0; G.t0 = clock; shk('hurt', .2); sfxSet('whoosh', .5, .6, .8); OCTOG.log.push('grab her'); }
  sfxSet('clang', .35, .7, .9); return true; }
function octoCarry(K, G, p) { const P = player;
  if (G.kind === 'barrel') { if (!G.b.alive) return false; G.b.pos.copy(p).y -= .45; }
  else if (G.kind === 'crate') { const Pr = G.R; if (!Pr.alive) return false; const c = p.clone(); c.y -= G.half.y; Pr.st.min.copy(c).sub(G.half); Pr.st.max.copy(c).add(G.half); Pr.c && Pr.c.copy(c); Pr.g.position.copy(c).add(G.g0); }
  else if (G.kind === 'cell') G.m.position.copy(p).y -= .2;
  else if (G.kind === 'her') { P.pos.set(p.x, p.y - 1.45, p.z); P.vel.set(0, 0, 0); P.grounded = false; }
  return true; }
/* LET GO: thrown (v) or dropped (v = null: it falls) */
function octoRelease(K, v) { const O = K.octo, G = O.grab; if (!G) return; O.grab = null; const C = O.ch[G.c]; if (C) C.holdT = 0;
  if (G.st !== 'hold') return; const p = G.kind === 'her' ? null : octoTip(K, G.c);
  if (G.kind === 'her') { const P = player; OCTOG.holder = null; OCTOG.breather = clock + OCTO.breather;
    if (v) { P.vel.copy(v); P.grounded = false; P.blastT = .7; OCTOG.thrown = { t: 0 }; sfxSet('whoosh', .6, .7, .9); OCTOG.log.push('threw her'); } else { P.vel.set(rand(-1, 1), 3, rand(-1, 1)); OCTOG.log.push('dropped her'); } return; }
  const it = { kind: G.kind, G, p: p.clone(), v: v ? v.clone() : K.vel.clone().multiplyScalar(.4).setY(-1), t: 0, from: K, thrown: !!v }; if (G.kind === 'cell') it.m = G.m; OCTOG.fly.push(it); OCTOG.log.push((v ? 'threw ' : 'dropped ') + G.kind); }
function octoThrowV(from, to, k = 1) { const d = Math.hypot(to.x - from.x, to.z - from.z), T = clamp(d / (14 * OCTO.throwK * k), .45, 1.4), g = 22; return new THREE.Vector3((to.x - from.x) / T, (to.y - from.y) / T + .5 * g * T, (to.z - from.z) / T); }
function octoGrabTick(K, dt) { const O = K.octo, P = player, r = K.root.position;
  for (let c = 0; c < O.ch.length; c++) { const C = O.ch[c]; C.hold = damp(C.hold, O.grab && O.grab.c === c && O.grab.st === 'hold' ? 1 : O.grab && O.grab.c === c ? .35 : 0, 6, dt); O.uHold.value[c] = C.off ? 0 : C.hold; }
  if (O.falling) { const F = O.falling; F.vy -= 24 * dt; F.y += F.vy * dt; r.y = F.y; K.root.rotation.z += F.spin * dt; K.vel.set(0, 0, 0); K.G.pos.set(r.x, r.y + OCTO.lift, r.z);
    if (r.y + OCTO.lift * .5 <= groundUnder(r.x, r.z, r.y + 3) + .2) { shk('misc', .5); sfxSet('crash', .8, .6, .8); explode(r.clone().setY(r.y + OCTO.lift), 1.6, .6); if (K.alive) kasaDie(K, new THREE.Vector3(0, -1, 0)); } return; }
  if (!OCTO.grabOn) { if (O.grab) octoRelease(K, null); return; }
  const G = O.grab;
  if (!G) { const see = Math.hypot(P.pos.x - r.x, P.pos.z - r.z) < KASA.see && !selecting && K.G.eng !== false;
    if (see && K.flareT <= 0 && clock > O.nextTry) { O.nextTry = clock + rand(.8, 1.3); if (Math.random() < OCTO.chance) { const T = octoPick(K); if (T) { const live = octoLive(K);
          const lp = T.pos(), lx = (lp.x - r.x) * Math.cos(K.yaw) - (lp.z - r.z) * Math.sin(K.yaw), side = live.filter(i => O.ch[i].sx === Math.sign(lx || 1));
          O.grab = Object.assign(T, { st: 'reach', c: (side.length ? side : live)[Math.floor(Math.random() * (side.length ? side : live).length)], t: 0 }); K.cd = Math.max(K.cd, 2.5); OCTOG.log.push('reach ' + T.kind); } } }
    return; }
  G.t += dt;
  if (G.st === 'reach') { const tp = G.pos(), tip = octoTip(K, G.c), d = tip.distanceTo(tp), want = r.clone().add(tp).sub(tip); want.y = Math.max(want.y, groundUnder(r.x, r.z, r.y + 2) + .2);   /* SWOOP: the body moves so the chosen TIP lands on it */
    r.lerp(want, 1 - Math.exp(-3.5 * dt)); K.vel.multiplyScalar(.5); K.flareT = 0;
    if (d < 1.2 || G.t > OCTO.reachT * 1.6) { if (d < (G.kind === 'her' ? 2.4 : 3.5) && octoAttach(K, G)) { G.st = 'hold'; G.t = 0; G.dur = G.kind === 'her' ? OCTO.holdHer : OCTO.holdT * rand(.85, 1.2); } else { OCTOG.log.push('reach fail ' + G.kind + ' d' + d.toFixed(1)); O.grab = null; O.nextTry = clock + 1.5; } }
    else if (G.kind === 'her' && (OCTOG.holder || clock < OCTOG.breather)) O.grab = null;
    return; }
  if (G.st === 'hold') { const tip = octoTip(K, G.c); if (!octoCarry(K, G, tip)) { O.grab = null; return; }
    if (G.t < .6) r.y += 3.2 * dt;   /* it lifts what it took */
    if (G.kind === 'her' && OCTOG.mashN >= OCTO.mash) { OCTOG.log.push('her break free'); octoTentOff(K, G.c, 'mash'); return; }
    if (G.t > G.dur) { O.lash = 1; if (G.kind === 'her') { const a = Math.atan2(P.pos.x - r.x, P.pos.z - r.z) + rand(-.5, .5), k = 11 * OCTO.throwK; octoRelease(K, new THREE.Vector3(Math.sin(a) * k, 7, Math.cos(a) * k)); }
      else octoRelease(K, octoThrowV(tip, P.pos.clone().setY(P.pos.y + 1), 1)); K.cd = rand(1.5, 2.5); O.nextTry = clock + rand(1.5, 3); } } }
/* what it threw / dropped: flies, then lands -- a barrel BLOWS (the shared fuse), a crate smashes, a block bursts; any of them on her hurts */
function octoFlyTick(dt) { const P = player, L = OCTOG.fly;
  for (let i = L.length - 1; i >= 0; i--) { const it = L[i]; it.t += dt; it.v.y -= 22 * dt; it.p.addScaledVector(it.v, dt);
    const G = it.G; if (G.kind === 'barrel') { if (!G.b.alive) { L.splice(i, 1); continue; } G.b.pos.copy(it.p).y -= .45; } else if (G.kind === 'crate') octoCarry(null, G, it.p); else if (it.m) { it.m.position.copy(it.p); it.m.rotation.x += dt * 6; it.m.rotation.z += dt * 4; }
    const her = it.p.distanceTo(_ogA.set(P.pos.x, P.pos.y + 1, P.pos.z)) < 1.1 && it.thrown, gy = groundUnder(it.p.x, it.p.z, it.p.y + .5), land = it.p.y - .45 <= gy || (it.t > .15 && cellAt(it.p.x, it.p.y - .3, it.p.z)) || it.t > 4;
    if (!her && !land) continue; L.splice(i, 1);
    if (her && G.kind !== 'barrel') { P.hitT = .55; P.hitN++; P.hitDmg = Math.max(P.hitDmg || 0, 1); const k = it.v.clone().setY(0).normalize(); P.vel.x += k.x * 6; P.vel.z += k.z * 6; P.vel.y = Math.max(P.vel.y, 4); P.grounded = false; shk('hurt', .3); }
    if (G.kind === 'barrel') { G.b.octo = null; if (land && !her) G.b.pos.y = gy + .55; G.b.fuse = .001; OCTOG.log.push('barrel blew'); }
    else if (G.kind === 'crate') { G.R.octo = null; try { smashProp(G.R, it.v.clone().normalize()); } catch (e) {} }
    else { scene.remove(it.m); for (let q = 0; q < 8; q++) spawnDebris(it.p.x, it.p.y, it.p.z, rand(-5, 5), rand(2, 6), rand(-5, 5), G.col, rand(.1, .2), rand(1, 2), 10); sfxSet('stone', .6, .8, 1); try { explode(it.p.clone(), 1.2, .4); } catch (e) {} } } }
/* her side: the MASH (any tap / key / pad button while held) + the throw's landing hit */
function octoHerTick(dt) { const P = player;
  if (OCTOG.holder) { try { for (const gp of (navigator.getGamepads ? navigator.getGamepads() : [])) { if (!gp) continue; gp.buttons.forEach((b, i) => { const was = OCTOG.pad[i]; OCTOG.pad[i] = b.pressed; if (b.pressed && !was) OCTOG.mashN++; }); } } catch (e) {}
    if (!OCTOG.holder.alive) OCTOG.holder = null; }
  if (OCTOG.thrown) { const T = OCTOG.thrown; T.t += dt; if (T.t > .3 && P.grounded) { P.hitT = .55; P.hitN++; P.hitDmg = Math.max(P.hitDmg || 0, OCTO.landDmg); shk('hurt', .35); sfxSet('land', .7, .7, .9); OCTOG.thrown = null; OCTOG.log.push('her landed'); } else if (T.t > 4) OCTOG.thrown = null; } }
for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, () => { if (OCTOG.holder) OCTOG.mashN++; }, { capture: true, passive: true });
/* a TENTACLE hit: a hit on the holding one drops what it holds; at 0 hp it tears off */
function octoTentHurt(K, c, dmg) { const O = K.octo, C = O.ch[c]; if (!C || C.off) return false; C.hp -= dmg; for (const j of C.js) { j.vx += rand(-1, 1) * 9; j.vz += rand(-1, 1) * 9; }
  const p = octoTip(K, c); for (let q = 0; q < 6; q++) spark(p, new THREE.Vector3(rand(-3, 3), rand(-1, 3), rand(-3, 3)), rand(.2, .35), rand(.2, .35), q % 4, [.3, 1.9, 2.8], { drag: 3 }); sfxSet('imp_metal', .4, 1.1, 1.3);
  if (O.grab && O.grab.c === c) { OCTOG.log.push('shot drop'); octoRelease(K, null); }
  if (C.hp <= 0) octoTentOff(K, c, 'shot'); return true; }
function octoTentOff(K, c, why) { const O = K.octo, C = O.ch[c]; if (C.off) return; if (O.grab && O.grab.c === c) octoRelease(K, null); C.off = true; C.hold = 0; O.uHold.value[c] = 0; OCTOG.log.push('tentacle off ' + c + ' (' + why + ')');
  try { K.root.updateMatrixWorld(true); const g = OCTO.tpl.pieces[C.pi], m = new THREE.Mesh(g, K.mats[0]); m.castShadow = true; O.sm.matrixWorld.clone().multiply(new THREE.Matrix4().makeTranslation(g.userData.ctr.x, g.userData.ctr.y, g.userData.ctr.z)).decompose(m.position, m.quaternion, m.scale); scene.add(m);
    robotBits.push({ o: m, v: new THREE.Vector3(rand(-3, 3), rand(3, 6), rand(-3, 3)), w: new THREE.Vector3(rand(-8, 8), rand(-6, 6), rand(-8, 8)), t: 0, small: 1 }); } catch (e) {}
  C.js[0].b.scale.setScalar(.001); const p = C.js[0].b.getWorldPosition(new THREE.Vector3());
  for (let q = 0; q < 16; q++) spark(p, new THREE.Vector3(rand(-4, 4), rand(-1, 4), rand(-4, 4)), rand(.3, .55), rand(.25, .4), q % 8, [.3, 1.9, 2.8], { drag: 2 }); sfxSet('clang', .6, .6, .8); shk('misc', .12);
  if (why === 'mash') { const P = player; OCTOG.holder = null; OCTOG.breather = clock + OCTO.breather; P.vel.set(rand(-2, 2), 6, rand(-2, 2)); P.grounded = false; }
  if (!octoLive(K).length && !O.falling) { O.falling = { y: K.root.position.y, vy: 1, spin: rand(-2, 2) }; if (O.grab) octoRelease(K, null); OCTOG.log.push('falling'); } }
bulletHit = (bh => function (p, dir, dmg) { try { for (const K of kasas) { if (!K.octo || !K.alive || K.G.pos.distanceTo(p) > 4.5) continue; for (let c = 0; c < K.octo.ch.length; c++) { const C = K.octo.ch[c]; if (C.off) continue;
        if (octoSegD(p, octoTentPts(K, c)) < OCTO.tr) { if (dmg !== 0) octoTentHurt(K, c, dmg ?? 1); return 'robot'; } } } } catch (e) {} return bh.apply(this, arguments); })(bulletHit);
explode = (ex => function (p, R = 2.3, power = 1) { try { for (const K of kasas) { if (!K.octo || !K.alive || K.G.pos.distanceTo(p) > R + 4) continue; for (let c = 0; c < K.octo.ch.length; c++) if (!K.octo.ch[c].off && octoSegD(p, octoTentPts(K, c)) < R + .3) octoTentHurt(K, c, 1 * power); } } catch (e) {} return ex.apply(this, arguments); })(explode);
if (typeof conMelee === 'function') conMelee = (cm => function (a, b, m, push) { let at = null; try { for (const K of kasas) { if (!K.octo || !K.alive || K.G.pos.distanceTo(b) > 5) continue; for (let c = 0; c < K.octo.ch.length; c++) { const C = K.octo.ch[c]; if (C.off || m.hitT.has(C)) continue;
        if (octoSegD(b, octoTentPts(K, c)) < OCTO.tr + .3) { m.hitT.set(C, m.t); octoTentHurt(K, c, 1.5); at = b.clone(); } } } } catch (e) {} const r = cm.apply(this, arguments); return r || at; })(conMelee);
// ---------------------------------------------------------------- (2272, his: "can't find one") SPAWN OCTO HERE (perf DEBUG: one 12 m ahead of her + a red barrel and two
// crates beside it, to grab) and the OCTO SPAWN RATE: the floaters were the 2 fixed kasa homes (10: KASA.homes) and nothing more (HIVE.endless off: no
// respawn) -- now, in normal play (the story city / city2, enemies on), one more octo drifts in every 60 / OCTO.rate s (first after OCTO.first s), 22-32 m
// from her, outside the quiet ring, while fewer than OCTO.cap are alive. 0 = off (only the fixed homes, as before). jax.octoRate.
try { const v = parseFloat(localStorage.getItem('jax.octoRate')); if (v >= 0) OCTO.rate = v; } catch (e) {}
Object.assign(OCTO, { rate: OCTO.rate ?? 1, cap: 4, first: 40, spT: null });
function octoHere() { const P = player, f = new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw)), r = new THREE.Vector3(f.z, 0, -f.x), at = (d, s) => P.pos.clone().addScaledVector(f, d).addScaledVector(r, s);
  const c = at(12, 0); spawnOcto(c.x, c.z);
  const b = at(10, 2.2); addBarrel(b.x, b.z, groundUnder(b.x, b.z, P.pos.y + 6));
  for (const [d, sd] of [[10.5, -2.4], [13, -3.2]]) { const q = at(d, sd), y = groundUnder(q.x, q.z, P.pos.y + 6); if (typeof lootCrate !== 'function') break; const g = lootCrate(q.x, y, q.z), st = { min: new THREE.Vector3(q.x - .45, y, q.z - .45), max: new THREE.Vector3(q.x + .45, y + .9, q.z + .45), m: null, surf: 'metal' };
    STATIC.push(st); PROPS.push({ g, st, hp: 2, id: 'crate', alive: true, c: new THREE.Vector3(q.x, y + .45, q.z), home: g.position.clone() }); }
  try { lootToast('OCTO: SHOOT THE GLOWING TENTACLE', 0x40e0ff); } catch (e) {} }
const OCTO_PLAY = !/[?&]sb=[^&]/.test(location.search) || /[?&]sb=city2\b/.test(location.search);
function octoAmbient(dt) { if (!OCTO.on || OCTO.safeOff || !OCTO.rate || !OCTO_PLAY || selecting || (typeof ENEMY !== 'undefined' && !ENEMY.on) || (typeof NET !== 'undefined' && NET.vs) || GF.kind !== 'flat') return;
  if (OCTO.spT === null) OCTO.spT = OCTO.first; OCTO.spT -= dt; if (OCTO.spT > 0) return; OCTO.spT = 60 / OCTO.rate;
  if (kasas.filter(K => K.octo && K.alive).length >= OCTO.cap) return; const P = player;
  for (let q = 0; q < 12; q++) { const a = rand(0, 6.28), d = rand(22, 32), x = P.pos.x + Math.sin(a) * d, z = P.pos.z + Math.cos(a) * d; if (typeof quietAt === 'function' && quietAt(x, z)) continue; spawnOcto(x, z); OCTO.ambient = (OCTO.ambient || 0) + 1; return; } }
/* DEATH: every island flies off (the shared robot-bits tumble / land / sink), then the kasa's own death (the burst, the core) */
kasaDie = (kd => function (K, push) { try { if (K.octo && OCTO.tpl) { const O = K.octo; if (O.grab) octoRelease(K, null); if (OCTOG.holder === K) OCTOG.holder = null; const torn = new Set(O.ch.filter(C => C.off).map(C => C.pi)), m = K.mats[0], c = K.root.position.clone().setY(K.root.position.y + OCTO.lift + .6 * OCTO.S); K.root.updateMatrixWorld(true); push = push || new THREE.Vector3();
      for (const [gi, g] of OCTO.tpl.pieces.entries()) { if (torn.has(gi)) continue; const p = new THREE.Mesh(g, m); p.castShadow = true; O.sm.matrixWorld.clone().multiply(new THREE.Matrix4().makeTranslation(g.userData.ctr.x, g.userData.ctr.y, g.userData.ctr.z)).decompose(p.position, p.quaternion, p.scale); scene.add(p);
        const d = p.position.clone().sub(c); d.y = Math.max(d.y, 0) + .3; d.normalize(); robotBits.push({ o: p, v: d.multiplyScalar(rand(4, 9)).add(new THREE.Vector3(push.x * 3, rand(2, 6), push.z * 3)), w: new THREE.Vector3(rand(-8, 8), rand(-6, 6), rand(-8, 8)), t: 0, small: 1 }); }
      for (let q = 0; q < 24; q++) spark(c, new THREE.Vector3(rand(-5, 5), rand(-2, 6), rand(-5, 5)), rand(.35, .7), rand(.25, .45), q % 8, [.3, 1.9, 2.8], { drag: 2 }); } } catch (e) { console.warn('octo die', e); }
  return kd.apply(this, arguments); })(kasaDie);
setTimeout(() => { if (window.JAX) window.JAX.octo = { OCTO, list: () => kasas.filter(K => K.octo), G: OCTOG, grab: (K, kind) => { const T = octoPick(K); return T; }, hurtTent: (K, c, d) => octoTentHurt(K, c, d), tentOff: (K, c) => octoTentOff(K, c, 'debug'), tip: (K, c) => octoTip(K, c), pick: K => octoPick(K), here: () => octoHere(), barrel: (x, z) => { addBarrel(x, z, groundUnder(x, z, 40)); return barrels[barrels.length - 1]; }, spawn: (x, z) => { const P = player; return spawnOcto(x ?? P.pos.x + Math.sin(P.yaw) * 7, z ?? P.pos.z + Math.cos(P.yaw) * 7); } };
  if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'OCTO REPLACES FLOATER: ' + (OCTO.on ? (OCTO.safeOff ? 'ON but SAFE-OFF this load (a context loss followed an octo build; press to clear)' : 'ON (his octo robot)') : 'OFF (the old kasa)') + ' -- reload'; l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); OCTO.on = !OCTO.on; try { localStorage.removeItem('jax.octoSafe'); } catch (er) {} try { localStorage.setItem('jax.octo', OCTO.on ? 'ON' : 'OFF'); } catch (er) {} l(); }); perfRow('DEBUG', b);
  { const h = document.createElement('button'); h.textContent = 'SPAWN OCTO HERE (+ a barrel + 2 crates)'; h.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { octoHere(); } catch (er) { console.warn('octo here', er); } }); perfRow('DEBUG', h); }
  if (typeof perfStep === 'function') perfStep('OCTO SPAWN RATE (a minute; 0 = only the 2 fixed)', () => OCTO.rate, v => { OCTO.rate = +v.toFixed(2); OCTO.spT = Math.min(OCTO.spT ?? 60, v ? 60 / v : 60); try { localStorage.setItem('jax.octoRate', String(OCTO.rate)); } catch (er) {} }, .25, 0, 4, v => v ? v.toFixed(2) + '/min' : 'OFF', 'DEBUG');
  { const g = document.createElement('button'), gl = () => g.textContent = 'OCTO GRAB: ' + (OCTO.grabOn ? 'ON (grabs + throws barrels / crates / blocks / her)' : 'OFF'); gl(); g.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); OCTO.grabOn = !OCTO.grabOn; octoGrabSave(); gl(); }); perfRow('DEBUG', g); }
  if (typeof perfStep === 'function') { perfStep('OCTO GRAB RANGE', () => OCTO.range, v => { OCTO.range = v; octoGrabSave(); }, 1, 3, 18, v => v + ' m', 'DEBUG'); perfStep('OCTO GRAB CHANCE (a try / s)', () => OCTO.chance, v => { OCTO.chance = +v.toFixed(2); octoGrabSave(); }, .05, .05, 1, v => Math.round(v * 100) + '%', 'DEBUG');
    perfStep('OCTO TENTACLE HP', () => OCTO.tentHp, v => { OCTO.tentHp = v; octoGrabSave(); }, 1, 1, 12, v => String(v), 'DEBUG'); perfStep('OCTO MASH TO BREAK (taps)', () => OCTO.mash, v => { OCTO.mash = v; octoGrabSave(); }, 1, 2, 25, v => String(v), 'DEBUG');
    perfStep('OCTO THROW POWER', () => OCTO.throwK, v => { OCTO.throwK = +v.toFixed(2); octoGrabSave(); }, .1, .3, 2.5, v => 'x' + v.toFixed(1), 'DEBUG'); }
  if (typeof perfStep === 'function') { perfStep('OCTO TENTACLE SWAY', () => OCTO.sway, v => { OCTO.sway = +v.toFixed(2); }, .02, 0, .4, v => v.toFixed(2), 'DEBUG'); perfStep('OCTO TENTACLE TRAIL', () => OCTO.trail, v => { OCTO.trail = +v.toFixed(3); }, .01, 0, .2, v => v.toFixed(2), 'DEBUG');
    perfStep('OCTO TENTACLE LAG (s a joint)', () => OCTO.lagStep, v => { OCTO.lagStep = +v.toFixed(2); }, .01, 0, .2, v => v.toFixed(2) + ' s', 'DEBUG'); } }, 0);
