// ================================================================ BACK TO NATURE (sandbox ?sb=nature; Colin, Dec 17: "you kill the machines and send the
// city back to nature. Dark, stormy, moody cyberpunk against cozy, lush green spots that break through. Winning brightens the map from night toward day.")
// PASS 2 (his: "the more visually striking and dynamic we can make the growth effects and the reveal effects, and the juxtaposition of beautiful green and
// luscious blue against the cyberpunk look, the better"):
//   THE SLICE   a fixed 3 x 3 chunks of the city (its real block buildings) -- no procedural spread (01 updateChunks: natSkip)
//   THE SKY     two layers of soft voxel MASSES (one instanced draw): high piled banks with stepped undersides + a low scud; lit EDGES (moonlit violet at
//               night, warm gold at dusk, white by day), per-box tone, an aerial fade to the sky's own colour -- each step toward day a new palette
//   THE SEED    bust a building (a slice structure losing ~30 % of its blocks, at most 160) and a SEED drops; walk over it to take it
//   THE GROWTH  PLANT SEED (button / E) on clear ground -- an EVENT:
//               0.0  the seed CRACKS: a ring of light races out over the ground + a low thump and a rising swell
//               0.0+ ROOTS race outward across the ground (glowing veins ahead of the green) and IVY climbs the block walls they reach
//               then the ring spreads in WAVES: moss, then grass, then FLOWERS popping open in a staggered wave (blue-heavy), a little SPRING bubbles
//               up (blue water, rings), the sound building with it (a pad that rises, plucks as the flowers open)
//   THE TREE    a hero tree, different per seed: a trunk + branches that grow out in STAGES (each segment after its parent), leaf CLUMPS that burst out
//               with an overshoot and settle, saturated greens with blue light in them, BLOSSOMS that glow at night; its own banded (toon) light
//   THE REVEAL  the clouds TEAR open above it (the masses pushed out and up, ragged), three SHAFTS of sun swaying with motes in them, the mist burns
//               off round it (look.js AFU uAfClr), the rain stops there (10b uClr) with DRIPS falling from the leaves, and BUTTERFLIES come
//   STEPS       each tree: NIGHT -> DREAM -> EVENING -> DAY (TIME.mode in memory; his saved time untouched), the storm mist + rain thinning
// Perf MISC (this sandbox only): GROWTH TIME / GREEN RADIUS / SKY STEPS PER TREE / CLOUD DENSITY + RESET + DROP SEED. Every program is warmed at placement
// (a hidden spot drawn once), so planting never compiles mid-play. Budget: clouds 1 draw; per tree 13 (moss, grass, flowers, ivy, water, branches, leaves,
// blossoms, shafts, motes, drips, butterflies, pulse is in the moss). Debug: JAX.nature.
var NAT = { on: /[?&]sb=nature\b/.test(location.search), C: [-5, 7], R: 1, placed: false, built: false, seeds: [], have: 0, trees: [], level: 0, t: 0,
  grow: 7, slow: 2.5, radius: 9, steps: 1, dens: 1, bust: new Map(), busted: new Set(), err: null, snd: null, warm: 0 };
for (const [k, d, lo, hi] of [['grow', 'jax.natgrow', 2, 20], ['radius', 'jax.natrad', 3, 20], ['steps', 'jax.natsteps', .5, 3], ['dens', 'jax.natdens', .2, 1.6], ['slow', 'jax.natslow', .5, 4]]) try { const v = parseFloat(localStorage.getItem(d)); if (v >= lo && v <= hi) NAT[k] = v; } catch (e) {}
function natSkip(cx, cz) { if (!NAT.on) return false; return Math.abs(cx - NAT.C[0]) > NAT.R || Math.abs(cz - NAT.C[1]) > NAT.R; }
const natCX = () => NAT.C[0] * 32, natCZ = () => NAT.C[1] * 32;
const NATU = { uPaint: { value: 1 }, uT: { value: 0 }, uDay: { value: 0 }, uHole: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 0, 0)) }, uWind: { value: new THREE.Vector2() },
  uSunD: { value: new THREE.Vector3(0, 1, 0) }, uSunC: { value: new THREE.Color(1, 1, 1) }, uAmb: { value: new THREE.Color(.3, .3, .4) }, uNight: { value: 1 }, uToon: { value: 1 } };
function natHash(x, z) { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }
function natNoise(x, z) { const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = natHash(ix, iz), b = natHash(ix + 1, iz), c = natHash(ix, iz + 1), d = natHash(ix + 1, iz + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
function natRng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; }
const GLN = `float nh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float nn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(nh(i), nh(i + vec2(1, 0)), f.x), mix(nh(i + vec2(0, 1)), nh(i + vec2(1, 1)), f.x), f.y); }`;
// banded (toon) light shared by the tree / ivy: the scene's sun + an ambient, 3 hard bands
const GLLIT = `uniform vec3 uSunD, uSunC, uAmb; vec3 band(vec3 base, vec3 N) { float d = dot(normalize(N), normalize(uSunD)); float b = d > .55 ? 1. : d > .08 ? .62 : .3; return base * (uAmb + uSunC * b); }`;
// ---------------------------------------------------------------- THE SKY: soft voxel masses
function natClouds() { if (NAT.cl) { scene.remove(NAT.cl); NAT.cl.geometry.dispose(); }
  const S = 280, list = [], D = NAT.dens;
  /* CLOUDS AS CLOUD (Colin jetted into the old low scud at 31 m: "all these cubes floating in the sky, am I supposed to get up there?"): both layers lifted well above jet
     height (masses ~60-78 m, the scud ~54 m), translucent soft edges, no flat grey slab tops (puffs stacked smaller toward the top, the top face lit + feathered), and the
     whole cloud fades out as she gets close / flies inside it. Same voxel boxes, same tear-open. */
  for (const L of [{ step: 10, base: 78, th: .56 - .18 * D, piles: 5, drop: 18, sc: 1 }, { step: 6, base: 54, th: .74 - .14 * D, piles: 2, drop: 3, sc: .85 }])
    for (let x = -S / 2; x < S / 2; x += L.step) for (let z = -S / 2; z < S / 2; z += L.step) {
      const n = natNoise(x * .021 + L.base, z * .021) * .6 + natNoise(x * .06 + 9, z * .06 + 3) * .3 + natNoise(x * .15, z * .15 + 7) * .1; if (n < L.th) continue;
      const e = (n - L.th) / (1 - L.th), h = 1 + Math.floor(e * L.piles * 1.6), sz = L.step * (1.05 + natHash(x, z) * .55) * L.sc, drop = e * L.drop + natHash(z, x + 1) * 3;
      for (let k = 0; k < Math.min(h, L.piles); k++) { const w = sz * (1 - k * .2) * (.8 + natHash(x + k * 3, z - k) * .3); list.push([x + (natHash(z, x + k) - .5) * L.step * .6, L.base - drop + k * sz * .5, z + (natHash(x + k, z) - .5) * L.step * .6, w]); } }
  const g = new THREE.InstancedBufferGeometry(), B = new THREE.BoxGeometry(1, .62, 1); g.index = B.index; g.setAttribute('position', B.attributes.position); g.setAttribute('normal', B.attributes.normal);
  const a = new Float32Array(list.length * 4); list.forEach((p, i) => a.set(p, i * 4)); g.setAttribute('aP', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = list.length;
  const m = new THREE.ShaderMaterial({ uniforms: NATU, fog: false, transparent: true, depthWrite: false,
    vertexShader: `attribute vec4 aP; uniform float uT, uDay; uniform vec2 uWind; uniform vec4 uHole[8]; varying vec3 vN, vL; varying float vU, vD, vY, vTear;
      void main() { vec3 c = aP.xyz; c.xz += uWind; c.xz = mod(c.xz + 140., 280.) - 140.; c.x += ${natCX().toFixed(1)}; c.z += ${natCZ().toFixed(1)};
        vU = fract(sin(dot(aP.xz, vec2(12.9898, 78.233))) * 43758.5453); float tear = 0.; vec2 push = vec2(0.);
        for (int i = 0; i < 8; i++) { vec4 h = uHole[i]; if (h.w > 0.) { vec2 dv = c.xz - h.xy; float d = length(dv), rr = h.z * (.75 + .5 * vU);   /* ragged: each mass its own edge */
            float k = h.w * (1. - smoothstep(rr * .55, rr * 1.15, d)); tear = max(tear, k); push += dv / max(d, .01) * k * (10. + 8. * vU); } }
        c.xz += push; c.y += tear * (6. + 6. * vU);   /* the masses are pushed OUT and UP: a tear, not a fade */
        float s = aP.w * (1. - tear * .7) * (1. - .2 * uDay); vec3 p = c + position * s; vN = normal; vL = position; vY = c.y; vTear = tear; vD = distance(p, cameraPosition);
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    fragmentShader: `uniform float uDay; varying vec3 vN, vL; varying float vU, vD, vY, vTear;
      vec3 pal(vec3 a, vec3 b, vec3 c, vec3 d) { float t = uDay * 3.; return t < 1. ? mix(a, b, t) : t < 2. ? mix(b, c, t - 1.) : mix(c, d, t - 2.); }
      void main() { vec3 top = pal(vec3(.15, .13, .23), vec3(.2, .22, .34), vec3(.58, .4, .44), vec3(.93, .95, 1.)), und = pal(vec3(.05, .04, .08), vec3(.09, .09, .15), vec3(.22, .13, .22), vec3(.52, .58, .72));
        vec3 edgeC = pal(vec3(.55, .48, .8), vec3(.6, .66, .95), vec3(1.2, .72, .42), vec3(1.15, 1.1, 1.)), far = pal(vec3(.08, .06, .12), vec3(.13, .14, .22), vec3(.6, .42, .5), vec3(.62, .72, .9));
        float up = max(vN.y, 0.), down = max(-vN.y, 0.), side = 1. - up - down;
        vec3 c = mix(und, top, clamp(.5 + vL.y * 1.1 + up * .35 - down * .3, 0., 1.)) * (.72 + .5 * vU) * (1. + .12 * sin(vL.x * 9. + vU * 6.) * sin(vL.z * 9.) * up);
        float ed = smoothstep(.36, .5, max(abs(vL.x), abs(vL.z))) * (up + side * smoothstep(.0, .31, vL.y));   /* a lit rim on the top edges + the upper side band */
        c += edgeC * ed * (.32 + .3 * uDay) * (.6 + .4 * vU) + edgeC * vTear * .25;
        c += vec3(.55, .1, .5) * (1. - uDay) * down * .12 + vec3(.1, .4, .5) * (1. - uDay) * down * smoothstep(75., 58., vY) * .1;   /* the neon city lights the undersides */
        c = mix(c, far, clamp((vD - 80.) / 220., 0., .55));
        float rim = smoothstep(.28, .5, max(abs(vL.x), abs(vL.z))), a = (.97 - .45 * rim) * (1. - .4 * up * rim) * (1. - .12 * down);   /* soft translucent edges, a feathered top */
        a *= smoothstep(10., 38., vD);   /* she's close / inside it: the cloud thins away */
        a *= 1. - smoothstep(250., 360., vD);   /* and melts at the far edge (no hard wrap line) */
        if (a < .01) discard; gl_FragColor = vec4(c, a); }` });
  const M = new THREE.Mesh(g, m); M.frustumCulled = false; M.name = 'natClouds'; scene.add(M); NAT.cl = M; NAT.clN = list.length; }
// ---------------------------------------------------------------- geometry helpers
function natMerge(L, attrs = []) { let n = 0; const G = L.map(g => g.index ? g.toNonIndexed() : g); for (const g of G) n += g.attributes.position.count;
  const out = new THREE.BufferGeometry(), keys = ['position', 'normal', ...attrs]; for (const k of keys) { const sz = G[0].attributes[k].itemSize, A = new Float32Array(n * sz); let o = 0; for (const g of G) { A.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } out.setAttribute(k, new THREE.BufferAttribute(A, sz)); } return out; }
function natAttr(g, name, v) { const n = g.attributes.position.count, A = new Float32Array(n * v.length); for (let i = 0; i < n; i++) A.set(v, i * v.length); g.setAttribute(name, new THREE.BufferAttribute(A, v.length)); return g; }
const _nq = new THREE.Quaternion(), _nup = new THREE.Vector3(0, 1, 0);
// the hero TREE: recursive branches, each segment born after its parent (aT), leaf clumps at the tips, blossoms on them
/* SPECIES (Colin: "every seed should give a different result"): OAK (the round crown), PINE (tiered cones), BIRCH (slender, pale bark, light leaves),
   BLOSSOM (pink / white crown, twice the blossoms), BUSH (low, wide, many stems). All the same 3 programs: only the geometry differs. */
/* SPECIES (look pass, Colin: "make the trees actually look more interesting"): shape + character, not more geometry.
   OAK = a mossy old oak: a gnarled, leaning, twisting trunk, BUTTRESS ROOTS gripping the ground, an asymmetric crown of big / medium / small masses with sky
   between them, grey-green MOSS hanging from its limbs. UMBRELLA = a tall bare trunk opening into a wide flat parasol. WILLOW = arching limbs, leaf CURTAINS
   draping to the ground, swaying. CYPRESS = a tall dark spire. BLOSSOM = pink / white, petals drifting. PINE, BIRCH (leaning, pale, drooping), BUSH.
   gn = gnarl (heading noise), lean, tw = twist per step, roots, crown = 'rhythm' | 'flat' | 'spire' | 'cone', moss / drape = hanging strands. */
const NATSP = { OAK: { H: 1, sp: .62, maxD: 3, cr: 1.05, bark: [.33, .22, .15], leaf: 0, blos: 2, gn: .38, lean: .28, tw: .35, roots: 6, moss: 16 },
  UMBRELLA: { H: 1.3, sp: 1.25, maxD: 2.6, cr: 1.15, bark: [.38, .27, .19], leaf: 3, blos: 1, gn: .14, lean: .12, tw: .1, roots: 4, crown: 'flat', noSide0: true },
  WILLOW: { H: .95, sp: .75, maxD: 2.8, cr: .7, bark: [.3, .24, .17], leaf: 4, blos: 0, gn: .25, lean: .18, tw: .2, roots: 4, droop: .14, drape: 7 },
  CYPRESS: { cyp: true, bark: [.3, .21, .15], blos: 1, roots: 3 },
  BIRCH: { H: 1.3, sp: .32, maxD: 2.6, cr: .62, bark: [.82, .8, .74], leaf: 1, blos: 2, droop: .05, gn: .12, lean: .3, tw: .05, roots: 2 },
  BLOSSOM: { H: .95, sp: .7, maxD: 3.2, cr: .95, bark: [.3, .2, .17], leaf: 2, blos: 9, gn: .3, lean: .2, tw: .3, roots: 4, dense: true },
  BUSH: { H: .38, sp: .95, maxD: 2, cr: 1.15, bark: [.3, .22, .15], leaf: 0, blos: 3, gn: .2, roots: 0 }, PINE: { pine: true, bark: [.3, .2, .14], blos: 0, roots: 3 } };
/* leaf palettes: [sunlit, mid, shade] per species (painted: warm tops, cool undersides -- the shader adds the light) */
const NATPAL = [[[.42, .7, .2], [.2, .52, .17], [.08, .3, .16]], [[.62, .82, .3], [.42, .7, .24], [.2, .44, .2]], [[1, .72, .86], [.98, .55, .74], [.86, .9, .96]], [[.34, .62, .18], [.16, .44, .14], [.06, .26, .12]], [[.62, .78, .26], [.44, .64, .2], [.24, .44, .16]], [[.16, .36, .14], [.1, .28, .12], [.05, .18, .1]], [[.16, .42, .22], [.1, .32, .18], [.05, .2, .13]]];
function natTreeGeo(seed, spName = 'OAK', opt = {}) { const R = natRng(seed), segs = [], leaves = [], blos = [], hang = [], V = (x, y, z) => new THREE.Vector3(x, y, z), SP = NATSP[spName] || NATSP.OAK;
  const H = (SP.H || 1) * (1 + R() * .35), spread = (SP.sp || .5) + R() * .3, maxD = SP.maxD || 3, la = R() * 6.283, LEAN = V(Math.cos(la), 0, Math.sin(la));   /* the crown leans this way */
  function seg(p, dir, len, r0, r1, t0) { const g = new THREE.CylinderGeometry(r1, r0, len, 7, 1); g.translate(0, len / 2, 0); _nq.setFromUnitVectors(_nup, dir); g.applyQuaternion(_nq); g.translate(p.x, p.y, p.z);
    natAttr(g, 'aB', [p.x, p.y, p.z]); natAttr(g, 'aT', [t0]); natAttr(g, 'aDv', [dir.x * len, dir.y * len, dir.z * len]); natAttr(g, 'aDu', [SDU]); const tone = .85 + R() * .3, mark = SP === NATSP.BIRCH && R() < .35 ? .35 : 1; natAttr(g, 'color', SP.bark.map(v => v * tone * mark)); segs.push(g); }
  /* TRACER GROWTH (2161): every segment's tip moves out from its base and draws the wood behind it, the wood thickening behind the tip; branches split off later
     and thinner; the canopy comes last. SDU = one segment's travel time. */
  const tip = (q, depth, tEnd) => { if (!SP.dense && R() < .22 && depth > 1) return;   /* GAPS: some tips stay bare -- sky between the masses */
    const side = .5 + .5 * V(q.x, 0, q.z).normalize().dot(LEAN), roll = R() + side * .25, cls = roll > .9 ? 0 : roll > .55 ? 1 : 2;   /* BIG / MEDIUM / SMALL, bigger on the lean side */
    const cr = (SP.cr || 1) * [1.75, 1.1, .66][cls] * (.85 + R() * .3), n = [4, 4, 3][cls] + (SP.dense ? 2 : 0), flat = SP.crown === 'flat';
    for (let k = 0; k < n; k++) { const c = q.clone().add(V((R() - .5) * cr * 1.3, (R() - .3) * cr * (flat ? .25 : .7), (R() - .5) * cr * 1.3)); leaves.push([c, cr * (.5 + R() * .3), tEnd + .04 + k * .035, flat ? 'flat' : null]); }
    for (let b = 0; b < SP.blos; b++) { const u = V(R() - .5, R() * .6, R() - .5).normalize().multiplyScalar(cr * .8); blos.push([q.clone().add(u), tEnd + .25 + R() * .15, R()]); }
    if (SP.drape) for (let k = 0; k < SP.drape; k++) { const o = V((R() - .5) * cr * 1.6, -.1, (R() - .5) * cr * 1.6); hang.push([q.clone().add(o), Math.min(q.y + o.y - .3, 1.4 + R() * 2.2), tEnd + .1 + R() * .1, 'drape']); } };
  function grow(p, dir, len, r, depth, t0) { const n = Math.max(1, Math.round(len / 1.1)), step = len / n; let q = p.clone(), d = dir.clone(); const gn = SP.gn || .11, tw = (SP.tw || 0) * (R() < .5 ? 1 : -1);
    for (let i = 0; i < n; i++) { const r0 = r * (1 - i / n * .35) * (depth === 0 && i === 0 ? 1.45 : 1), r1 = r * (1 - (i + 1) / n * .35), ts = t0 + i * SDU; seg(q, d, step, r0, r1, ts);
      if (depth + 1 < maxD && i > 0 && R() < .32 && !(SP.noSide0 && depth === 0)) { const a = R() * 6.283, sd = V(Math.cos(a), .55 + R() * .5, Math.sin(a)).normalize().lerp(d, .2).normalize(); grow(q.clone(), sd, len * (.32 + R() * .2), r * .42, depth + 1.4, ts + SDU * .6 + R() * .05); }
      if (SP.moss && depth >= 1 && R() < .5) hang.push([q.clone(), .5 + R() * 1.1, ts + .3 + R() * .2, 'moss']);   /* HANGING MOSS off the limbs */
      q = q.clone().addScaledVector(d, step); d.x += (R() - .5) * gn * 2; d.z += (R() - .5) * gn * 2; d.applyAxisAngle(_nup, tw);   /* GNARL + TWIST */
      d.y += .05 - (SP.droop || 0) * depth; if (SP.crown === 'flat' && depth >= 1) d.y -= .06; d.normalize(); }
    const tEnd = t0 + n * SDU; TMX.v = Math.max(TMX.v, tEnd);
    if (depth >= maxD || len < .55) { tip(q, depth, tEnd); return; }
    const kids = depth === 0 ? 3 + Math.floor(R() * 2) : 2 + Math.floor(R() * 2), a0 = R() * 6.283;
    for (let k = 0; k < kids; k++) { const a = a0 + k / kids * 6.283 + (R() - .5) * .9, tilt = Math.min(1.45, (.55 + R() * .4) * spread + depth * .1), lk = 1 + .35 * Math.cos(a - la);   /* longer limbs on the lean side */
      const nd = V(Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt)).lerp(dir, .22).normalize(); grow(q, nd, len * (.58 + R() * .2) * lk, r * .6, depth + 1, tEnd); }
    if (depth > 0 && R() < .4) tip(q, depth + 1, tEnd + .05); }
  const SDU = .055 * (SP.pine || SP.cyp ? 1.4 : 1), TMX = { v: 0 };
  // BUTTRESS ROOTS: thick flaring roots gripping the ground (longer on a mound / machine -- they spill over its sides)
  for (let k = 0, nr = (SP.roots || 0) + (opt.grip ? 3 : 0); k < nr; k++) { const a = k / nr * 6.283 + R() * .5, L = (opt.grip ? 1.6 : .8) + R() * (opt.grip ? 1.2 : .6), r0 = .2 * (SP === NATSP.BUSH ? .5 : 1) * (opt.grip ? 1.2 : 1);
    let q = V(Math.cos(a) * .12, .35, Math.sin(a) * .12), d = V(Math.cos(a), -.45, Math.sin(a)).normalize(); for (let i = 0; i < 3; i++) { seg(q, d, L / 3, r0 * (1 - i * .3), r0 * (1 - (i + 1) * .3) + .02, i * SDU * .7); q = q.clone().addScaledVector(d, L / 3); d.y -= .25; d.x += (R() - .5) * .3; d.z += (R() - .5) * .3; d.normalize(); } }
  if (SP.pine) { const th = 5.2 + R() * 1.6; let q = V(0, 0, 0); const n = 5; for (let i = 0; i < n; i++) { seg(q, V(0, 1, 0), th / n, .32 * (1 - i / n * .6) * (i ? 1 : 1.3), .32 * (1 - (i + 1) / n * .6), i * SDU); TMX.v = Math.max(TMX.v, (i + 1) * SDU); q = q.clone().add(V(0, th / n, 0)); }
    const tiers = 5 + Math.floor(R() * 2); for (let k = 0; k < tiers; k++) { const r = 1.75 * (1 - k / tiers * .8) + R() * .2; leaves.push([V((R() - .5) * .2, 1.9 + k * (th - 1.6) / tiers, (R() - .5) * .2), r, .18 + k * .09, 'cone']); } }
  else if (SP.cyp) { const th = 6.8 + R() * 2; let q = V(0, 0, 0), d = V(0, 1, 0); const n = 6; for (let i = 0; i < n; i++) { seg(q, d, th / n, .3 * (1 - i / n * .7) * (i ? 1 : 1.3), .3 * (1 - (i + 1) / n * .7), i * SDU); TMX.v = Math.max(TMX.v, (i + 1) * SDU); q = q.clone().addScaledVector(d, th / n); d.x += (R() - .5) * .06; d.z += (R() - .5) * .06; d.normalize(); }
    const tiers = 11; for (let k = 0; k < tiers; k++) { const f = k / tiers, r = (1.05 - .8 * f) * (.85 + R() * .3); leaves.push([V((R() - .5) * .35 * (1 - f), 1.1 + f * (th - .6), (R() - .5) * .35 * (1 - f)), r, .16 + f * .5, 'spire']); } }   /* a dark flame-shaped SPIRE */
  else { const ld = V((R() - .5) * .15, 1, (R() - .5) * .15).addScaledVector(LEAN, SP.lean || 0).normalize(); grow(V(0, 0, 0), ld, (SP === NATSP.BUSH ? 1.4 : SP.crown === 'flat' ? 3.6 : 2.6) * H, SP === NATSP.BUSH ? .22 : .34, 0, 0); }
  for (const L of leaves) L[2] = Math.max(L[2] + .08, TMX.v * .5 + R() * .12);   /* the CANOPY LAST */
  const TOPY = Math.max(.1, ...leaves.map(L => L[0].y)), PAL = NATPAL[SP.pine ? 5 : SP.cyp ? 6 : SP.leaf || 0];
  const paint = (g, c, k0) => { const n = g.attributes.position.count, col = new Float32Array(n * 3), P = g.attributes.position;   /* PAINTED: per-face colour, warm sunlit tops -> cool shaded undersides, a few odd strokes */
    for (let i = 0; i < n; i += 3) { const fy = (P.getY(i) + P.getY(i + 1) + P.getY(i + 2)) / 3, up = THREE.MathUtils.clamp((fy - c.y) / .6 + (c.y / TOPY) * .6, 0, 1), j = R(), pick = up > .66 ? 0 : up > .3 ? 1 : 2, base = PAL[pick], k = k0 * (.86 + j * .28);
      const cc = [base[0] * k, base[1] * k, base[2] * k]; if (j > .93) { cc[0] *= 1.25; cc[1] *= 1.1; } for (let q = 0; q < 3; q++) col.set(cc, (i + q) * 3); } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); };
  const hid = leaves.map(([c, r, , f], i) => f !== 'cone' && leaves.some(([c2, r2, , f2], j) => j !== i && f2 === f && r2 > r && c.distanceTo(c2) + r * 1.1 < r2 * (f === 'flat' ? .42 : .78)));   /* a clump buried INSIDE a bigger one is never seen: not drawn (pays for the rounder pine puffs) */
  const lg = leaves.map(([c, r, t, form], li) => { if (hid[li]) return null; const g = natBlob(r, form, c.x * 3.1 + c.z + li * 1.7, R);
    g.translate(c.x, c.y, c.z); natAttr(g, 'aB', [c.x, c.y, c.z]); natAttr(g, 'aT', [t]); natBlobPaint(g, c, PAL, TOPY, .88 + R() * .24); return g; }).filter(Boolean);
  for (const [c, L, t, form] of hang) { const w = form === 'moss' ? .09 : .16, g = natMerge([new THREE.PlaneGeometry(w, L, 1, 3), new THREE.PlaneGeometry(w, L, 1, 3).rotateY(Math.PI / 2)]); g.translate(0, -L / 2, 0); g.rotateY(R() * 3); g.translate(c.x, c.y, c.z);   /* hanging STRANDS: moss / willow curtains */
    natAttr(g, 'aB', [c.x, c.y, c.z]); natAttr(g, 'aT', [Math.max(t, TMX.v * .6)]); const base = form === 'moss' ? [.42, .5, .34] : PAL[1], n = g.attributes.position.count, col = new Float32Array(n * 3), P = g.attributes.position;
    for (let i = 0; i < n; i++) { const f = (c.y - P.getY(i)) / L, k = (form === 'moss' ? .8 : 1) * (1 - .35 * f); col.set([base[0] * k, base[1] * k * (1 + .1 * f), base[2] * k], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); lg.push(g); }
  const BLC = [[1, .5, .75], [1, .97, .9], [1, .78, .35], [.6, 1, .5]];   /* night accents: pink, white, warm gold, soft green (never cyan) */
  const bg = blos.map(([c, t, h]) => { const g = new THREE.IcosahedronGeometry(.06 + h * .05, 0); g.scale(1, .45, 1); g.rotateY(h * 9); g.translate(c.x, c.y, c.z); natAttr(g, 'aB', [c.x, c.y, c.z]); natAttr(g, 'aT', [t]);
    natAttr(g, 'color', SP === NATSP.BLOSSOM ? BLC[h < .6 ? 0 : 1] : BLC[Math.floor(h * 4) % 4]); return g; });
  let top = 0; for (const [c] of leaves) top = Math.max(top, c.y); return { br: natMerge(segs, ['aB', 'aT', 'aDv', 'aDu', 'color']), lf: natMerge(lg, ['aB', 'aT', 'color']), bl: bg.length ? natMerge(bg, ['aB', 'aT', 'color']) : null, top, leaves }; }
/* SMOOTH BLOBBY CANOPY (Colin: "the faceted clumps" -> soft rounded masses; the Korajin TOON FORM recipe, NOTES m5905 / m5911 / m5924): each clump is a
   LUMPY sphere (an icosphere, detail 1, pushed in and out by a smooth noise of its direction), its normals SPHERICAL (the ellipsoid's own, from the clump
   centre) blended with the real smooth normal, so the light reads one round mass, not facets. Pines: stacked lumpy PUFFS drawn up to a point. One geometry
   serves both shades: NATURE: CANOPY SHADE: FACETED takes the flat face normal in the shader (no new shader, a uniform). */
function natBlob(r, form, ph, R) { const S = form === 'flat' ? [1.3, .42, 1.3] : form === 'spire' ? [1, 1.75, 1] : form === 'cone' ? [1, .5, 1] : [1, .78, 1], g = new THREE.IcosahedronGeometry(1, r > .7 || form === 'cone' ? 1 : 0), P = g.attributes.position, n = P.count, d = new THREE.Vector3();
  const lump = v => 1 + .11 * Math.sin(v.x * 3.1 + ph) * Math.cos(v.z * 2.7 - ph * .7) + .08 * Math.sin(v.y * 3.7 + v.x * 1.9 + ph * 1.3);   /* smooth in the DIRECTION: shared corners stay shared */
  for (let i = 0; i < n; i++) { d.fromBufferAttribute(P, i).normalize(); const k = r * lump(d); let x = d.x * k * S[0], y = d.y * k * S[1], z = d.z * k * S[2];
    if (form === 'cone') { y += Math.max(0, d.y) * r * .55; y -= .05 * r; y += .5; }   /* a pine PUFF: a soft dome drawn up toward a point, sat where the old cone sat */
    P.setXYZ(i, x, y, z); }
  const key = i => Math.round(P.getX(i) * 1e4) + ',' + Math.round(P.getY(i) * 1e4) + ',' + Math.round(P.getZ(i) * 1e4), acc = new Map(), a = new THREE.Vector3(), b = new THREE.Vector3(), q = new THREE.Vector3();
  for (let i = 0; i < n; i += 3) { a.fromBufferAttribute(P, i + 1).sub(q.fromBufferAttribute(P, i)); b.fromBufferAttribute(P, i + 2).sub(q); const fn = a.clone().cross(b); for (let j = 0; j < 3; j++) { const kk = key(i + j); (acc.get(kk) || acc.set(kk, new THREE.Vector3()).get(kk)).add(fn); } }
  const N = new Float32Array(n * 3), cy = form === 'cone' ? .5 : 0;
  for (let i = 0; i < n; i++) { const rn = acc.get(key(i)).clone().normalize(), e = new THREE.Vector3(P.getX(i) / (S[0] * S[0]), (P.getY(i) - cy) / (S[1] * S[1]), P.getZ(i) / (S[2] * S[2])).normalize();
    rn.lerp(e, .62).normalize(); N.set([rn.x, rn.y, rn.z], i * 3); }
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.rotateY(ph); return g; }
function natBlobPaint(g, c, PAL, TOPY, k0) { const n = g.attributes.position.count, P = g.attributes.position, col = new Float32Array(n * 3), lo = PAL[2], mi = PAL[1], hi = PAL[0];   /* vertex colours LO -> HI up the clump (and up the tree) */
  for (let i = 0; i < n; i++) { const up = THREE.MathUtils.clamp((P.getY(i) - c.y) / 1.1 + .45 + (c.y / TOPY) * .35, 0, 1), m = up < .5 ? up * 2 : (up - .5) * 2, A = up < .5 ? lo : mi, B = up < .5 ? mi : hi;
    col.set([(A[0] + (B[0] - A[0]) * m) * k0, (A[1] + (B[1] - A[1]) * m) * k0, (A[2] + (B[2] - A[2]) * m) * k0], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); }
const NATGROW = `attribute vec3 aB; attribute float aT; attribute vec3 color; uniform float uG; varying vec3 vC, vN; varying float vK;
  float ob(float x) { x = clamp(x, 0., 1.); float c = 1.9; float u = x - 1.; return 1. + (c + 1.) * u * u * u + c * u * u; }`;
/* PAINTED TEXTURES (Colin: hand-painted, stylised -- bark, canopies; NATURE: PAINTED TEXTURES to compare plain vs painted, live, no recompile).
   BARK: vertical furrows, lighter ridges, knots, a few lichen dabs -- mapped round each branch in the shader (no UVs needed). CANOPY: a painted cluster of
   small leaf dabs in three greens with light catches, projected triplanar onto the faceted clumps. Both multiply the per-face colours, so species keep their
   palettes. (Vine leaves already carry their painted leaf texture.) */
const NATPT = { bark: null, crown: null };
function natPaintTex(kind) { if (NATPT[kind]) return NATPT[kind]; const c = document.createElement('canvas'), W = 128, H = kind === 'bark' ? 256 : 128; c.width = W; c.height = H; const x = c.getContext('2d'), r = natRng(kind === 'bark' ? 71 : 72);
  if (kind === 'bark') { x.fillStyle = '#8a7058'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 46; i++) { const u = r() * W, w = 2 + r() * 5; x.strokeStyle = `rgba(${40 + r() * 30 | 0},${28 + r() * 20 | 0},${18 + r() * 14 | 0},${.35 + r() * .35})`; x.lineWidth = w; x.beginPath(); x.moveTo(u, 0); for (let y = 0; y <= H; y += 16) x.lineTo(u + Math.sin(y * .05 + i) * 4 + (r() - .5) * 3, y); x.stroke(); }   /* furrows */
    for (let i = 0; i < 30; i++) { const u = r() * W; x.strokeStyle = `rgba(230,205,170,${.12 + r() * .15})`; x.lineWidth = 1.5; x.beginPath(); x.moveTo(u, r() * H); x.lineTo(u + (r() - .5) * 4, r() * H); x.stroke(); }   /* ridges catching light */
    for (let i = 0; i < 4; i++) { const u = r() * W, v = r() * H; x.fillStyle = 'rgba(35,24,16,.6)'; x.beginPath(); x.ellipse(u, v, 5 + r() * 4, 7 + r() * 5, 0, 0, 6.283); x.fill(); x.strokeStyle = 'rgba(200,170,130,.35)'; x.lineWidth = 2; x.stroke(); }   /* knots */
    for (let i = 0; i < 14; i++) { x.fillStyle = `rgba(${120 + r() * 50 | 0},${150 + r() * 40 | 0},${90 + r() * 30 | 0},${.18 + r() * .2})`; x.beginPath(); x.ellipse(r() * W, r() * H, 3 + r() * 6, 2 + r() * 4, r() * 3, 0, 6.283); x.fill(); } }   /* lichen */
  else { x.fillStyle = '#7f9f62'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 260; i++) { const k = r(), cc = k < .4 ? [70, 105, 50] : k < .8 ? [120, 155, 80] : [190, 210, 120]; x.fillStyle = `rgba(${cc[0] + r() * 25 | 0},${cc[1] + r() * 25 | 0},${cc[2] + r() * 20 | 0},${.45 + r() * .4})`;   /* leaf dabs: shade / mid / light catch */
      const u = r() * W, v = r() * H, a = r() * 6.283, L = 4 + r() * 7; x.beginPath(); x.ellipse(u, v, L, L * .45, a, 0, 6.283); x.fill(); if (k > .8) { x.strokeStyle = 'rgba(255,250,210,.25)'; x.lineWidth = 1; x.stroke(); } } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 2; return NATPT[kind] = t; }
// ---------------------------------------------------------------- one planted spot
/* OUTCOMES: a tree most of the time (five species), and the surprises -- a MEADOW (grass + moss), a FLOWER field, a SPRING (a bigger pool), a patch of SAND */
const NATOUT = [['TREE:OAK', 16], ['TREE:UMBRELLA', 9], ['TREE:WILLOW', 9], ['TREE:CYPRESS', 7], ['TREE:BLOSSOM', 9], ['TREE:PINE', 5], ['TREE:BIRCH', 5], ['TREE:BUSH', 4], ['MEADOW', 10], ['FLOWERS', 9], ['SPRING', 9], ['SAND', 7]];
function natPick(rng) { let t = 0; for (const o of NATOUT) t += o[1]; let r = rng() * t; for (const o of NATOUT) { if ((r -= o[1]) <= 0) return o[0]; } return 'TREE:OAK'; }
const NATKIND = { MEADOW: { tree: 0, grass: 1.35, flow: .5, wat: 0, sand: 0 }, FLOWERS: { tree: 0, grass: .7, flow: 7, wat: 0, sand: 0 }, SPRING: { tree: 0, grass: 1, flow: 1.3, wat: 2.7, sand: 0 },
  SAND: { tree: 0, grass: .3, flow: .15, wat: 0, sand: 1 } };
/* CREEPERS (Colin: the roots / vines should visibly grow OUT across the ground and UP over things -- blocks, kerbs, walls, props -- as real 3-D tendrils with leaves).
   Each tendril walks the surface from the seed (natTop = the top of the ground / props / blocks under each step): over a kerb it climbs the face and runs on across the
   top, off an edge it drops down the face, at a tall wall it climbs a few metres up and stops (ivy). A tapered 5-sided tube + folded leaves, both revealed by the same
   root front as the moss (uRoot, metres), so the creepers lead the green. Side shoots branch off. 2 programs, warmed with the spot. */
function natCreep(T, x, z, rng, o = {}) { const U = T.U, warm = !!o.warm, top = warm ? (() => T.y) : ((a, b) => natTop(x + a, z + b)), paths = [], LV = [];
  const n = o.n || 9, LEN = o.len || T.R * 1.9 + 3, st = .32;
  const edge = (ax, az, bx, bz, h0) => { let lo = 0, hi = 1; for (let i = 0; i < 5; i++) { const m = (lo + hi) / 2; if (Math.abs(top(ax + (bx - ax) * m, az + (bz - az) * m) - h0) < .15) lo = m; else hi = m; } return lo; };
  const walk = (cx, cz, ang, len, d0, depth) => { let cy = top(cx, cz); const P = [[cx, cy + .05, cz]]; let d = 0, prev = null;
    while (d < len) { ang += (rng() - .5) * .75; const dx = Math.cos(ang) * st, dz = Math.sin(ang) * st, nx = cx + dx, nz = cz + dz, h = top(nx, nz);
      if (Math.abs(h - cy) > .2) { const m = edge(cx, cz, nx, nz, cy), ex = cx + dx * m, ez = cz + dz * m;
        if (h > cy) { const ox = ex - Math.cos(ang) * .05, oz = ez - Math.sin(ang) * .05; P.push([ox, cy + .05, oz]);
          T.cl = T.cl || [0, 0]; T.cl[h - cy > 3.2 ? 0 : 1]++;
          if (h - cy > 3.2) { const up = 2.2 + rng() * 2.8; for (let k = 1; k <= 5; k++) P.push([ox + Math.sin(k * 1.7 + ang) * .12, cy + .05 + up * k / 5, oz + Math.cos(k * 1.3 + ang) * .12]); d += up; break; }
          P.push([ox, h + .05, oz]); P.push([ex + Math.cos(ang) * .08, h + .06, ez + Math.sin(ang) * .08]); d += h - cy; }
        else { const ox = ex + Math.cos(ang) * .05, oz = ez + Math.sin(ang) * .05; P.push([ex - Math.cos(ang) * .02, cy + .06, ez - Math.sin(ang) * .02]); P.push([ox, cy + .02, oz]); P.push([ox, h + .05, oz]); d += cy - h; }
        cy = h; }
      cx = nx; cz = nz; P.push([cx, cy + .05, cz]); d += st;
      if (depth < 1 && rng() < .07) walk(cx, cz, ang + (rng() < .5 ? 1 : -1) * (.6 + rng() * .6), len * (.25 + rng() * .25), d0 + d, depth + 1); }
    paths.push({ P, d0, r0: depth ? .06 : .11, spd: .72 + rng() * .65 }); };   /* each tendril its own pace: some race, some lag */
  for (let i = 0; i < n; i++) walk(0, 0, (o.aims ? o.aims[i % o.aims.length] + (rng() - .5) * .3 : i / n * 6.283 + rng() * .6), LEN * (.6 + rng() * .45), 0, 0);
  const pos = [], nor = [], ad = [], idx = []; const V3 = THREE.Vector3, up = new V3(0, 1, 0), t = new V3(), a = new V3(), b = new V3();
  for (const { P, d0, r0, spd } of paths) { const pts = P.map(q => new V3(q[0], q[1], q[2])); if (pts.length < 2) continue;
    const cv = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), L = cv.getLength(), N = Math.max(4, Math.ceil(L / .2)), sp = cv.getSpacedPoints(N), base = pos.length / 3;
    for (let i = 0; i <= N; i++) { const q = sp[i]; t.copy(sp[Math.min(N, i + 1)]).sub(sp[Math.max(0, i - 1)]).normalize(); a.crossVectors(t, Math.abs(t.y) > .9 ? new V3(1, 0, 0) : up).normalize(); b.crossVectors(t, a);
      const dd = d0 + L * i / N / spd, r = r0 * (1 - .75 * i / N) + .008;
      for (let k = 0; k < 5; k++) { const th = k / 5 * 6.283, nx = a.x * Math.cos(th) + b.x * Math.sin(th), ny = a.y * Math.cos(th) + b.y * Math.sin(th), nz = a.z * Math.cos(th) + b.z * Math.sin(th);
        pos.push(q.x + nx * r, q.y + ny * r, q.z + nz * r); nor.push(nx, ny, nz); ad.push(dd); }
      if (i < N) for (let k = 0; k < 5; k++) { const i0 = base + i * 5 + k, i1 = base + i * 5 + (k + 1) % 5; idx.push(i0, i0 + 5, i1, i1, i0 + 5, i1 + 5); }
      if (i % 2 === 1 && i < N - 1 && rng() < .7) { const vert = Math.abs(t.y) > .6, sn = vert ? new V3(-t.x, 0, -t.z).normalize().multiplyScalar(t.y > 0 ? 1 : -1) : up.clone(), side = (i >> 1) % 2 ? 1 : -1;
        if (vert && sn.lengthSq() < .1) sn.set(1, 0, 0); const sd = new V3().crossVectors(t, sn).normalize().multiplyScalar(side);
        LV.push([q.x + sd.x * r, q.y + sd.y * r, q.z + sd.z * r, dd, sn.x, sn.y, sn.z, rng(), sd.x, sd.y, sd.z, t.x, t.y, t.z]); } } }
  if (!pos.length) return;
  const gm = new THREE.BufferGeometry(); gm.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gm.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); gm.setAttribute('aD', new THREE.Float32BufferAttribute(ad, 1)); gm.setIndex(idx);
  const tm = new THREE.Mesh(gm, new THREE.ShaderMaterial({ uniforms: U,
    vertexShader: 'attribute float aD; uniform float uRoot; varying float vD, vF; varying vec3 vN; void main() { vD = aD; vF = uRoot * 1.3 - aD; vN = normalMatrix * normal; vec3 p = position; float g = smoothstep(-.05, .6, vF); p = mix(position - normal * .1, position, g); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }',
    fragmentShader: GLLIT + `uniform float uNight, uDay; varying float vD, vF; varying vec3 vN; void main() { if (vF < 0.) discard; float tip = 1. - smoothstep(0., .9, vF);
      vec3 c = band(mix(vec3(.2, .48, .12), vec3(.36, .68, .18), step(.5, fract(vD * 3.1))), vN) * 1.35 + vec3(.45, 1., .6) * tip * (.8 + uNight * 1.4); gl_FragColor = vec4(c, 1.); }` }));
  tm.frustumCulled = false; tm.castShadow = false; T.g.add(tm); (T.pCreep = T.pCreep || []).push(['ctube', tm]);
  if (!LV.length) return;
  const LB = natLeafGeo(), lq = new THREE.InstancedBufferGeometry(); lq.index = LB.index; for (const k of ['position', 'uv', 'aK']) lq.setAttribute(k, LB.attributes[k]);   /* (look pass) the shared leaf SHAPES + the painted texture */
  const A = (k, sz) => { const F = new Float32Array(LV.length * sz); LV.forEach((l, i) => F.set(l.slice(k, k + sz), i * sz)); return new THREE.InstancedBufferAttribute(F, sz); };
  lq.setAttribute('aP', A(0, 4)); lq.setAttribute('aN', A(4, 4)); lq.setAttribute('aS', A(8, 3)); lq.instanceCount = LV.length;
  const lm = new THREE.Mesh(lq, natLeafMat(U, '(uRoot * 1.3 - aP.w - .2 - delay * 8.) / .7', 'uniform float uRoot;'));
  lm.frustumCulled = false; T.g.add(lm); T.pCreep.push(['cleaf', lm]); }
/* GRASS via NGRASS (orchestrator, 2140: switch to the shared module): one camera-ring of 1-tri blades for all spots. Each spot -> uNS (x, z, the grass front
   = the moss front + 1.6 m, so it still rises behind the moss) and uNK (density: meadow thick, sand sparse; the spot's ground height). The 16 spots nearest her. */
const NATG = { m: null, S: [], K: [], light: { value: 1 } };
function natGrassInit() { if (NATG.m || typeof ngrassMake !== 'function') return; for (let i = 0; i < 16; i++) { NATG.S.push(new THREE.Vector4(0, 0, -1, 0)); NATG.K.push(new THREE.Vector4()); }
  const L = 'for (int i = 0; i < 16; i++) { vec4 s = uNS[i]; if (s.z <= 0.) continue; float d = distance(w, s.xy);';
  NATG.m = ngrassMake({ name: 'nat_grass', light: NATG.light, uniforms: { uNS: { value: NATG.S }, uNK: { value: NATG.K }, uNM: NATK.mask.u.uNM, uNMr: NATK.mask.u.uNMr }, head: 'uniform vec4 uNS[16], uNK[16]; uniform sampler2D uNM; uniform vec4 uNMr;\n',
    cover: `float ngCover(vec2 w) { vec4 mk = texture2D(uNM, (w - uNMr.xy) / uNMr.z); float c = mk.r * (1. - .65 * mk.g); ${L} float pw = s.w > 0. ? smoothstep(s.w * .78, s.w * 1.12, distance(w, s.xy + uNK[i].zw)) : 1.; c = max(c, (1. - smoothstep(s.z - 1.6, s.z + .2, d)) * uNK[i].x) * pw; } return c; }\n`,
    rim: `float ngRim(vec2 w) { float r = 0.; ${L} r = max(r, smoothstep(s.z - 2.6, s.z - 1., d) * (1. - smoothstep(s.z - 1., s.z + .2, d)) * min(1., uNK[i].x)); } return r; }\n`,
    y: `float ngY(vec2 w) { float y = 0., bd = 1e9; ${L} if (d - s.z < bd) { bd = d - s.z; y = uNK[i].y; } } return y; }\n` }); }
function natGrassTick(dt) { if (!NATG.m) return; if (!(typeof NVM !== 'undefined' && NVM.on)) ngrassTick(dt); NATG.light.value = .42 + .58 * NATU.uDay.value;
  const c = camera.position, L = NAT.trees.filter(T => !T.mound && !T.baked).sort((a, b) => Math.hypot(a.x - c.x, a.z - c.z) - Math.hypot(b.x - c.x, b.z - c.z));
  for (let i = 0; i < 16; i++) { const T = L[i]; if (!T) { NATG.S[i].z = -1; continue; } NATG.S[i].set(T.x, T.z, T.U.uR.value > .05 ? T.U.uR.value + 1.6 : -1, T.pondW ? T.pondW * 1.25 * 1.2 * T.U.uWat.value : 0); NATG.K[i].set(Math.min(1.25, T.K.grass) * (T.K.sand ? .35 : 1), T.y, T.wat ? T.wat[0] : 0, T.wat ? T.wat[1] : 0); } }
/* OVERGROWTH THAT RESHAPES (Colin: the contrast is SHAPE as well as colour -- machines are squares, voxels, pipes, hard dark metal; nature is organic, no
   straight lines). The sandbox lays a few MACHINE things near her to grow over: a crate pile, a rubble / debris heap, a pipe run, a kerb. When a spot's green front
   reaches one, its OVERGROWTH shell grows over it from the ground up: a faceted earth-and-moss skin that starts hugging the hard shape and swells to a ROUND mound
   (box edges vanish under it), grass tufts on its crown; a debris heap becomes a soft mound with a tree growing out of it. natTop sees the objects, so creepers
   climb them. 2 programs (the shell, the tufts), drawn from placement (warm). */
const NATO = { list: [] };
function natObjTop(x, z) { let y = 0; for (const o of NATO.list) if (Math.abs(x - o.x) < o.hx && Math.abs(z - o.z) < o.hz) y = Math.max(y, o.y0 + o.h * (o.k > .5 ? 1.2 : 1)); return y; }
function natObjMake(kind, x, z, yaw) { const y0 = natTop(x, z), parts = [], B = (w, h, d, px, py, pz, ry = 0) => { const g = new THREE.BoxGeometry(w, h, d); g.rotateY(ry); g.translate(px, py + h / 2, pz); parts.push(g); };
  let hx, hz, h;
  if (kind === 'crates') { B(1.6, 1.6, 1.6, -.6, 0, 0); B(1.4, 1.4, 1.4, .9, 0, .3, .3); B(1.2, 1.2, 1.2, -.2, 1.6, .1, .5); hx = 1.7; hz = 1.1; h = 2.8; }
  else if (kind === 'rubble') { const R = natRng(77); for (let i = 0; i < 14; i++) { const r = Math.sqrt(R()) * 1.5, a = R() * 6.283, s = .3 + R() * .55; B(s, s * (.5 + R()), s, Math.cos(a) * r, Math.max(0, (1.5 - r) * .5 - .2) * R(), Math.sin(a) * r, R() * 3); } hx = hz = 1.8; h = 1.1; }
  else if (kind === 'pipe') { const g = new THREE.CylinderGeometry(.45, .45, 6, 10).rotateZ(Math.PI / 2).translate(0, .55, 0); parts.push(g); for (const px of [-2.6, 0, 2.6]) { const r = new THREE.CylinderGeometry(.55, .55, .25, 10).rotateZ(Math.PI / 2).translate(px, .55, 0); parts.push(r); } B(.3, .3, .9, -2, 0, 0); B(.3, .3, .9, 2, 0, 0); hx = 3.1; hz = .6; h = 1.05; }
  else if (kind === 'gen') { B(2.4, .5, 2.4, 0, 0, 0); B(1.9, 3.1, 1.9, 0, .5, 0); B(2.2, .35, 2.2, 0, 3.6, 0); for (const [px, pz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) B(.25, 3.2, .25, px * .95, .5, pz * .95); hx = hz = 1.25; h = 3.95; }   /* (12mc) the CAPTURE target: a generator tower */
  else { B(7, .35, .6, 0, 0, 0); B(7, .1, .1, 0, .35, .25); hx = 3.6; hz = .4; h = .45; }
  const geo = natMerge(parts); const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x2a2f3a, metalness: .75, roughness: .38, flatShading: true }));
  m.position.set(x, y0, z); m.rotation.y = yaw; m.castShadow = m.receiveShadow = true; scene.add(m);
  // the overgrowth shell: an icosphere whose every vertex sits on the hard shape's surface (k = 0) and swells to a soft mound (k = 1)
  const S = new THREE.IcosahedronGeometry(1, 3).toNonIndexed(), P = S.attributes.position, n = P.count, aB = new Float32Array(n * 3), aE = new Float32Array(n * 3), cy = h / 2;
  for (let i = 0; i < n; i++) { const d = new THREE.Vector3(P.getX(i), P.getY(i), P.getZ(i)).normalize(), t = Math.min(hx / Math.max(1e-3, Math.abs(d.x)), cy / Math.max(1e-3, Math.abs(d.y)), hz / Math.max(1e-3, Math.abs(d.z)));
    const b = d.clone().multiplyScalar(t * 1.06); b.y += cy; if (b.y < .02) b.y = .02 - (1 - d.y * d.y) * 0; aB.set([b.x, b.y, b.z], i * 3);
    const nz = natNoise(d.x * 2.3 + 4, d.z * 2.3 + d.y * 1.7) - .5, rr = .5 + .22 * Math.min(hx, cy, hz) + nz * .25, ex = [hx, cy, hz].map(v => v - Math.min(v * .35, rr * .55)),
      tt = Math.min(ex[0] / Math.max(1e-3, Math.abs(d.x)), ex[1] / Math.max(1e-3, Math.abs(d.y)), ex[2] / Math.max(1e-3, Math.abs(d.z))), e = d.clone().multiplyScalar(tt).addScaledVector(d, rr);   /* a ROUNDED hull: the shape shrunk, + a soft radius */
    e.y += cy; e.y -= Math.max(0, e.y - cy) * .18 * (1 - Math.abs(d.y)); { const f = 1 + .42 * Math.max(0, 1 - e.y / (h + .3)) ** 1.5; e.x *= f; e.z *= f; }   /* a MOUND: slumped shoulders, spread at the foot */
    if (e.y < .3) { const k = 1 + (.3 - e.y) * .9; e.x *= k; e.z *= k; }
    if (e.y < 0) { e.y = 0; e.x *= 1.12; e.z *= 1.12; } aE.set([e.x, e.y, e.z], i * 3); }
  S.setAttribute('aB', new THREE.BufferAttribute(aB, 3)); S.setAttribute('aE', new THREE.BufferAttribute(aE, 3));
  const U = { uK: { value: 0 }, uT: NATU.uT, uDay: NATU.uDay, uNight: NATU.uNight, uSunD: NATU.uSunD, uSunC: NATU.uSunC, uAmb: NATU.uAmb, uH: { value: h * 1.25 } };
  const sh = new THREE.Mesh(S, new THREE.ShaderMaterial({ uniforms: U,
    vertexShader: `attribute vec3 aB, aE; uniform float uK, uT; varying vec3 vW, vL; varying float vUp;
      void main() { float k = smoothstep(.25, 1., uK); vec3 p = mix(aB, aE, k * k * (3. - 2. * k)); p += normalize(aE + vec3(0., .01, 0.)) * sin(uT * 1.3 + aE.x * 2. + aE.z) * .02 * k; vL = p; vUp = normalize(aE - vec3(0., .2, 0.)).y;
        vec4 w = modelMatrix * vec4(p, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: GLLIT + GLN + `uniform float uK, uH, uDay, uNight; varying vec3 vW, vL; varying float vUp;
      void main() { float front = uK * 1.5 * uH - vL.y - .25 * nn(vW.xz * 2.1); if (uK < .01 || front < 0.) discard;   /* it creeps up from the ground */
        vec3 N = normalize(cross(dFdx(vW), dFdy(vW))), Nv = (viewMatrix * vec4(N, 0.)).xyz; float g = smoothstep(.15, .65, N.y + .25 * nn(vW.xz * 1.3)), m1 = nn(vW.xz * 3.7 + vW.y);
        vec3 earth = mix(vec3(.24, .16, .1), vec3(.33, .23, .13), m1), moss = mix(vec3(.16, .42, .12), vec3(.3, .62, .18), m1), c = mix(earth, moss, max(g, smoothstep(.6, 1., uK) * .35));
        c = band(c, Nv) * 1.15 + vec3(.35, 1., .55) * (1. - smoothstep(0., .5, front)) * (.5 + uNight);   /* the bright creeping edge */
        gl_FragColor = vec4(c, 1.); }` }));
  sh.position.copy(m.position); sh.rotation.y = yaw; sh.frustumCulled = false; scene.add(sh);
  // tufts on the crown: 1-tri blades scattered on the mound's top faces
  const TA = []; const Rt = natRng(kind.length * 31 + 5); for (let i = 0; i < n; i += 3) { const ey = aE[i * 3 + 1]; if (ey < cy * .9) continue; for (let k = 0; k < 4; k++) { const j = i + Math.floor(Rt() * 3); TA.push(aE[j * 3] + (Rt() - .5) * .3, aE[j * 3 + 1], aE[j * 3 + 2] + (Rt() - .5) * .3, Rt()); } }
  const cvB = typeof NGR === 'undefined' || NGR.blade !== 'FLAT', tg = new THREE.InstancedBufferGeometry();   /* the crown tufts follow GRASS BLADE (12n): CURVED = 3 segments (5 tris), FLAT = one triangle */
  if (cvB) { tg.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, .34, 0, 1, .34, 0, -1, .68, 0, 1, .68, 0, 0, 1, 0], 3)); tg.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5, 4, 5, 6]); }
  else { tg.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 0, 1, 0], 3)); tg.setIndex([0, 1, 2]); } tg.setAttribute('aO', new THREE.InstancedBufferAttribute(new Float32Array(TA), 4)); tg.instanceCount = TA.length / 4;
  const tf = new THREE.Mesh(tg, new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide,
    vertexShader: 'attribute vec4 aO; uniform float uK, uT; varying float vY, vS; void main() { float g = smoothstep(.75 + aO.w * .15, 1., uK), h = (.25 + aO.w * .4) * g, yaw = aO.w * 40.; float t = position.y, cb = .18 + .36 * fract(aO.w * 19.3); vec3 p = vec3(position.x * .05 * (1. - t), t * h, 0.); p.z += cb * t * t * h; p.y -= cb * .35 * t * t * h; p.xz = mat2(cos(yaw), -sin(yaw), sin(yaw), cos(yaw)) * p.xz; p.x += sin(uT * 1.7 + aO.x + aO.w * 5.) * .08 * t * t * h;   /* a per-blade BEND, the wind bending from the root */ vY = position.y; vS = aO.w; gl_Position = projectionMatrix * modelViewMatrix * vec4(aO.xyz - vec3(0., .03, 0.) + p, 1.); }',
    fragmentShader: 'uniform float uDay; varying float vY, vS; void main() { gl_FragColor = vec4(mix(vec3(.04, .18, .06), mix(vec3(.28, .76, .22), vec3(.55, .95, .35), vS), vY * vY) * (.45 + .55 * uDay), 1.); }' }));
  tf.position.copy(m.position); tf.rotation.y = yaw; tf.frustumCulled = false; scene.add(tf);
  const c = Math.cos(yaw), sn = Math.sin(yaw), ex = Math.abs(c) * hx + Math.abs(sn) * hz, ez = Math.abs(sn) * hx + Math.abs(c) * hz;
  const st = { min: new THREE.Vector3(x - ex * .92, y0, z - ez * .92), max: new THREE.Vector3(x + ex * .92, y0 + h, z + ez * .92), m: null, surf: 'metal', nat: 1 }; STATIC.push(st);   /* SOLID for her: one cheap box (grows to the mound's height once overgrown) */
  const o = { kind, x, z, y0, hx: ex, hz: ez, h, k: 0, U, m, sh, tf, st, r: Math.hypot(hx, hz), tree: null }; NATO.list.push(o); return o; }
function natObjsPlace(P) { for (const o of NATO.list) { for (const q of [o.m, o.sh, o.tf, o.vg]) if (q) scene.remove(q); const i = STATIC.indexOf(o.st); if (i >= 0) STATIC.splice(i, 1); } NATO.list.length = 0;
  const yaw = P.yaw || 0, f = [Math.sin(yaw), Math.cos(yaw)], r = [Math.cos(yaw), -Math.sin(yaw)], at = (a, b) => [P.pos.x + f[0] * a + r[0] * b, P.pos.z + f[1] * a + r[1] * b];
  for (const [kind, a, b, ry] of [['crates', 7, -3.5, .4], ['rubble', 8.5, 3, 0], ['pipe', 12, -.5, yaw + .2], ['kerb', 4.5, .5, yaw + Math.PI / 2 + .1]]) { const [x, z] = at(a, b); try { natObjMake(kind, x, z, ry); } catch (e) { NAT.err = 'obj ' + kind + ': ' + e.message; } } }
function natObjTick(dt) { for (const o of NATO.list) { let want = 0; if (o.lock) { o.U.uK.value = o.k; continue; } if (o.force) want = 1;   /* (12mc) a living machine: no overgrowth until it is SEALED */
    for (const T of NAT.trees) { const d = Math.hypot(T.x - o.x, T.z - o.z) - o.r * .6; if (T.U.uR.value + 1.5 > d) want = 1; }
    if (want && o.k < 1) o.k = Math.min(1, o.k + dt / Math.max(2.5, NAT.grow * NAT.slow * .95)); o.U.uK.value = o.k;
    if (o.kind === 'pipe' && o.k > .04) { if (!o.vin) { const V = natVines({ r: .48, h: 6.1 }, natRng(4711), { noCrack: true, noDrape: true }), G0 = new THREE.Group(); G0.position.set(o.x, o.y0, o.z); G0.rotation.y = o.m.rotation.y; V.g.position.set(-3.05, .55, 0); V.g.rotation.z = -Math.PI / 2; G0.add(V.g); scene.add(G0); o.vin = V; o.vg = G0; }
      o.vin.U.uGr.value = Math.min(1, o.k * 1.35); o.vin.U.uTi.value = Math.max(0, (o.k - .6) / .4) * .55; }   /* vines STRANGLE the pipe along its length */ if (o.st && o.k > .5 && !o.st.grown) { o.st.grown = 1; o.st.max.y = o.y0 + o.h * 1.12; o.st.surf = 'grass'; }
    if ((o.kind === 'rubble' || o.kind === 'gen') && o.k > .7 && !o.tree) { try { NAT.grip = true; o.tree = natSpot(o.x, o.z, undefined, false, false, ['TREE:OAK', 'TREE:BUSH', 'TREE:BIRCH'][Math.floor(Math.random() * 3)]); NAT.grip = false; o.tree.mound = true; for (const q of o.tree.g.children) if (!o.tree.hero.includes(q)) q.visible = false; natSay(o.tree); } catch (e) { NAT.err = 'mound tree: ' + e.message; } } } }   /* only the tree (+ its light) grows out of the mound: the mound is its ground */
function natSpot(x, z, seed = Math.floor(Math.random() * 1e9), warm = false, hold = false, kind = null) { const R = NAT.radius, rng = natRng(seed), out = kind || natPick(natRng(seed ^ 0x5bd1e995)), K = NATKIND[out] || { tree: 1, grass: 1, flow: 1, wat: 1, sand: 0 }, sp = out.startsWith('TREE:') ? out.slice(5) : 'OAK', T = { x, z, y: warm ? -60 : natTop(x, z), t: 0, t2: 0, hold, R, out, K, chimed: false, popped: 0, g: new THREE.Group(), seed };
  T.g.position.set(x, 0, z); scene.add(T.g);
  const U = T.U = { uBark: { value: natPaintTex('bark') }, uCrown: { value: natPaintTex('crown') }, uPaint: NATU.uPaint, uToon: NATU.uToon, uSand: { value: K.sand }, uR: { value: 0 }, uF: { value: 0 }, uRoot: { value: 0 }, uPulse: { value: -1 }, uG: { value: 0 }, uRay: { value: 0 }, uWat: { value: 0 }, uT: NATU.uT, uDay: NATU.uDay, uNight: NATU.uNight,
    uSunD: NATU.uSunD, uSunC: NATU.uSunC, uAmb: NATU.uAmb, uRmax: { value: R } };
  const add = (o, fc = false) => { o.position.y = T.y; if (fc) o.frustumCulled = false; T.g.add(o); return o; };
  // MOSS + ROOTS + the PULSE: one ground disc, bigger than the green (the roots run ahead of it)
  T.pMoss = add(new THREE.Mesh(new THREE.CircleGeometry(R * 1.7 + 3, 64).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    vertexShader: 'varying vec2 vP; void main() { vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: GLN + `
      uniform float uR, uRoot, uPulse, uDay, uNight, uRay, uSand; varying vec2 vP;
      void main() { float d = length(vP), a = atan(vP.y, vP.x), edge = uR * (.86 + .22 * nn(vec2(a * 3., 1.7)) + .1 * nn(vP * 1.3)), k = 1. - smoothstep(edge - .9, edge, d);
        float m1 = nn(vP * .8), m2 = nn(vP * 2.9 + 7.), m3 = nn(vP * 8.5);
        vec3 c = mix(vec3(.05, .26, .08), vec3(.16, .6, .18), m1); c = mix(c, vec3(.36, .78, .22), smoothstep(.55, .82, m2) * .6); c = mix(c, vec3(.1, .42, .5), smoothstep(.7, .95, nn(vP * .5 + 3.)) * .5); c *= .78 + .4 * m3;
        c = mix(c, mix(vec3(.62, .5, .3), vec3(.86, .74, .48), m1) * (.82 + .3 * m3) + vec3(.1, .07, 0.) * smoothstep(.6, .9, m2), uSand);   /* SAND: warm dunes */
        float fresh = smoothstep(edge - 2.2, edge - .4, d) * k; c = mix(c, vec3(.45, 1., .4), fresh * .35);   /* the fresh rim: a wave */
        c *= .38 + .55 * uDay + .5 * uRay * (1. - smoothstep(0., uR * .8, d));   /* warm sun pooled under the shafts */
        c += vec3(1., .8, .45) * uRay * .18 * (1. - smoothstep(0., uR * .7, d));
        float A = k * .97;
        /* ROOTS: branching veins racing out ahead of the green, glowing at their tips */
        float vein = 0.; for (int i = 0; i < 3; i++) { float f = 5. + float(i) * 4., w = abs(sin(a * f + nn(vP * (.35 + float(i) * .2)) * 6. + float(i) * 2.)); vein = max(vein, smoothstep(.06, .0, w) * (1. - float(i) * .25)); }
        float rr = uRoot * (.8 + .35 * nn(vec2(a * 4., 3.))), onR = step(d, rr) * smoothstep(.4, 1.2, d), tip = smoothstep(rr - 2., rr, d) * onR;
        vec3 rc = mix(vec3(.15, .4, .12), vec3(.4, 1., .8), tip) * (1. + uNight * 1.5 * tip); c = mix(c, rc, vein * onR * (1. - k * .6)); A = max(A, vein * onR * .9);
        /* the PULSE: a ring of light racing out */
        if (uPulse >= 0.) { float pr = uPulse * 11., q2 = (d - pr) * 1.6, ring = exp(-q2 * q2) * exp(-uPulse * 1.4); c += vec3(.5, 1., .8) * ring * 2.2; A = max(A, ring); }
        gl_FragColor = vec4(c, A); }` })));
  natCreep(T, x, z, natRng(seed ^ 0x2c1b3c6d), { warm, n: 8 + Math.floor(rng() * 5) });
  // GRASS: the shared NGRASS ring (12n_ngrass, one instanced draw for every spot): natGrass feeds it each spot's front / height / density
  natMaskInit(x, z); natGrassInit();
  // FLOWERS: a staggered wave popping open (overshoot), blue-heavy, glowing softly at night
  const nf = Math.max(4, Math.min(3000, Math.round(1800 * (R / 8) * (R / 8) * .07 * K.flow))), fg = new THREE.InstancedBufferGeometry(), fh = new THREE.IcosahedronGeometry(.07, 0); fg.index = fh.index; fg.setAttribute('position', fh.attributes.position); fg.setAttribute('normal', fh.attributes.normal);
  const fa = new Float32Array(nf * 4), fc = new Float32Array(nf * 3), FC = [[.3, .55, 1], [.35, .9, 1], [.25, .4, .95], [1, .45, .75], [1, .95, 1], [1, .85, .35]];
  for (let i = 0; i < nf; i++) { const r = Math.sqrt(rng()) * R * .92, a = rng() * 6.283, px = Math.cos(a) * r, pz = Math.sin(a) * r; fa.set([px, (warm ? 0 : natTop(x + px, z + pz) - T.y) + .3 + rng() * .2, pz, r], i * 4); fc.set(FC[Math.floor(rng() * (rng() < .6 ? 3 : 6))], i * 3); }
  fg.setAttribute('aP', new THREE.InstancedBufferAttribute(fa, 4)); fg.setAttribute('aC', new THREE.InstancedBufferAttribute(fc, 3)); fg.instanceCount = nf;
  T.pFlow = add(new THREE.Mesh(fg, new THREE.ShaderMaterial({ uniforms: U,
    vertexShader: `attribute vec4 aP; attribute vec3 aC; uniform float uF, uT; varying vec3 vC; varying float vL;
      float ob(float x) { x = clamp(x, 0., 1.); float c = 2.4; float u = x - 1.; return 1. + (c + 1.) * u * u * u + c * u * u; }
      void main() { float g = ob((uF - aP.w - .5) / 1.2); vec3 p = position * g * (1. + .3 * sin(uT * 2. + aP.x)); p.x += sin(uT * 1.6 + aP.x * .7 + aP.z * .5) * .03; vC = aC; vL = .65 + .35 * normal.y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(aP.xyz + p, 1.); }`,
    fragmentShader: 'uniform float uDay, uNight; varying vec3 vC; varying float vL; void main() { gl_FragColor = vec4(vC * vL * (.55 + .5 * uDay) + vC * uNight * .35, 1.); }' })), true);
  // IVY up the walls the roots reach: from the middle outward, the first block face at each height
  const iv = []; if (!warm) for (let s = 0; s < 64; s++) { const a = s / 64 * 6.283, dx = Math.cos(a), dz = Math.sin(a);
      for (let r = 1.5; r < R * 1.6 + 2; r += .5) { const hx = x + dx * r, hz = z + dz * r; let hit = -1; for (let j = 0; j < 4; j++) if (cellAt(hx, T.y + j * CELL + .25, hz)) { hit = j; break; }
        if (hit >= 0) { let h = 0; while (h < 24 && cellAt(hx, T.y + (h + .5) * CELL, hz)) h++; for (let k = 0; k < h * 1.6; k++) { const yy = rng() * h * CELL, side = (rng() - .5) * .8;
            iv.push([hx - dx * .52 - dz * side - x, yy, hz - dz * .52 + dx * side - z, a, r, yy]); } break; } } }
  T.ivN = iv.length; if (iv.length) { const n = Math.min(iv.length, 1400), LB = natLeafGeo(), ig = new THREE.InstancedBufferGeometry(); ig.index = LB.index; for (const k of ['position', 'uv', 'aK']) ig.setAttribute(k, LB.attributes[k]);   /* (Colin: "most of the leaves are just squares") the wall ivy is REAL leaves now: the shared shapes + painted texture */
    const A = new Float32Array(n * 4), NN = new Float32Array(n * 4), SS = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const v = iv[Math.floor(i / n * iv.length)], dx = Math.cos(v[3]), dz = Math.sin(v[3]), sg = rng() < .5 ? 1 : -1;
      A.set([v[0], v[1], v[2], v[4] + v[5] / 1.6], i * 4); NN.set([-dx, 0, -dz, .08 + rng() * .78], i * 4); SS.set([-dz * sg, .25 + rng() * .3, dx * sg], i * 3); }   /* climbing order: distance, then height; no moss/flower patches on a wall */
    ig.setAttribute('aP', new THREE.InstancedBufferAttribute(A, 4)); ig.setAttribute('aN', new THREE.InstancedBufferAttribute(NN, 4)); ig.setAttribute('aS', new THREE.InstancedBufferAttribute(SS, 3)); ig.instanceCount = n;
    T.pIvy = add(new THREE.Mesh(ig, natLeafMat(U, '(uRoot - aP.w - delay * 4.) / .9', 'uniform float uRoot;')), true); }
  // the SPRING: a little pool bubbling up beside the tree -- deep blue, cyan rim, rings
  const wa = rng() * 6.283, wr = K.tree ? 2.4 : 0, wx = Math.cos(wa) * wr, wz = Math.sin(wa) * wr; T.wat = [wx, wz];
  const pf = [rng() * 6.283, rng() * 6.283, rng() * 6.283, .16 + rng() * .14, .08 + rng() * .1], pondR = th => 1.25 * (1 + pf[3] * Math.sin(2 * th + pf[0]) + pf[4] * Math.sin(3 * th + pf[1]) + .06 * Math.sin(5 * th + pf[2]));   /* an ORGANIC outline: lobed, kidney / puddle, per seed */
  T.pond = { pf, R: pondR }; const wg = new THREE.CircleGeometry(1.25, 48), wp = wg.attributes.position, we = new Float32Array(wp.count);
  for (let i = 1; i < wp.count; i++) { const th = Math.atan2(wp.getY(i), wp.getX(i)), r = pondR(th); wp.setXY(i, Math.cos(th) * r, Math.sin(th) * r); we[i] = 1; } wg.setAttribute('aE', new THREE.BufferAttribute(we, 1)); wg.rotateX(-Math.PI / 2);
  const wat = add(new THREE.Mesh(wg, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    vertexShader: 'attribute float aE; varying float vE; varying vec2 vP; varying vec3 vW; void main() { vP = position.xz; vE = aE; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: GLN + `
      uniform float uWat, uT, uDay, uRay; uniform vec3 uSunD; varying vec2 vP; varying vec3 vW; varying float vE;
      void main() { float d = vE / max(uWat, .01);   /* the distance to the (lobed) shore, not to a circle */ if (d > 1.) discard; float rim = smoothstep(.62, 1., d);
        float rings = 0.; for (int i = 0; i < 3; i++) { float ph = fract(uT * .45 + float(i) / 3.); rings += smoothstep(.06, 0., abs(d - ph)) * (1. - ph); }
        vec3 V = normalize(cameraPosition - vW); float fr = pow(1. - max(V.y, 0.), 3.), sp = pow(max(dot(reflect(-normalize(uSunD), vec3(0, 1, 0)), V), 0.), 40.) * (.3 + uRay);
        vec3 c = mix(vec3(.02, .12, .35), vec3(.1, .55, .9), d * .7 + fr * .4) + vec3(.4, .85, 1.) * (rim * .5 + rings * .55) + vec3(1., .95, .8) * sp + vec3(.2, .6, 1.) * nn(vP * 6. + uT) * .08;
        gl_FragColor = vec4(c * (.75 + .4 * uDay), (.85 - rim * .25) * smoothstep(1., .9, d)); }` })));
  wat.position.set(wx, T.y + .05, wz); wat.scale.setScalar(Math.max(.01, K.wat)); wat.visible = K.wat > 0;
  if (K.wat > 0) { const sg = []; for (let k = 0; k < 9; k++) { const th = rng() * 6.283, r = pondR(th) * 1.04, st = new THREE.IcosahedronGeometry(.09 + rng() * .14, 0); st.scale(1, .55, 1); st.rotateY(rng() * 3); st.translate(Math.cos(th) * r, .03, Math.sin(th) * r); natAttr(st, 'color', [.42 + rng() * .1, .4 + rng() * .1, .36 + rng() * .08]); sg.push(st); }   /* STONES on the shore */
    for (let k = 0; k < 12; k++) { const th = rng() * 6.283, r = pondR(th) * (1.06 + rng() * .08); for (let j = 0; j < 3; j++) { const h = .45 + rng() * .5, rd = new THREE.ConeGeometry(.018, h, 4); rd.translate(Math.cos(th) * r + (rng() - .5) * .12, h / 2, Math.sin(th) * r + (rng() - .5) * .12); natAttr(rd, 'color', [.3 + rng() * .1, .5 + rng() * .1, .2]); sg.push(rd); } }   /* REEDS */
    const shore = new THREE.Mesh(natMerge(sg, ['color']), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, flatShading: true })); shore.position.set(wx, T.y, wz); shore.scale.setScalar(.01); T.shore = shore; T.g.add(shore); T.pondW = K.wat; }
  // the TREE: branches grow out in stages, clumps burst, blossoms glow at night
  const hero = !warm && K.tree && !NAT.trees.some(Q => Q.K && Q.K.tree && !Q.mound), TG = natTreeGeo(seed, sp, { grip: !!NAT.grip }); T.top = TG.top * (hero ? 1.45 : 1); T.leaves = TG.leaves; T.heroT = hero;   /* the FIRST tree is the landmark */
  const tvs = `void main() { float g = clamp((uG - aT) / .16, 0., 1.); g = g * g * (3. - 2. * g); vec3 p = aB + (position - aB) * max(g, .001); vC = color; vN = normalMatrix * normal; vK = g;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`;
  const tree = new THREE.Group(); tree.position.set(0, T.y, 0); if (hero) tree.scale.setScalar(1.45); T.tree = tree; T.g.add(tree);
  const tracer = `attribute vec3 aDv; attribute float aDu; varying vec2 vBk; void main() { float L = max(length(aDv), 1e-4); vec3 dir = aDv / L, rel = position - aB; float al = clamp(dot(rel, dir) / L, 0., 1.);
      vec3 rad = rel - dir * dot(rel, dir), ctr = aB + dir * al * L; float tip = clamp((uG - aT) / aDu, 0., 1.), age = uG - (aT + al * aDu), th = smoothstep(0., .3, age);
      vec3 p = al > tip ? aB + dir * tip * L + rad * .12 * step(.001, tip) : ctr + rad * mix(.22, 1., th);   /* past the tip: ride on the tip; behind it: the wood thickens */
      vC = color * (1. + .5 * (1. - smoothstep(0., .08, age)) * step(.001, tip)); vN = normalMatrix * normal; vK = tip; vec3 ax = normalize(cross(dir, abs(dir.y) < .9 ? vec3(0., 1., 0.) : vec3(1., 0., 0.))), bx = cross(dir, ax);
      vBk = vec2(atan(dot(rad, bx), dot(rad, ax)) / 6.2832 + .5, (dot(aB, vec3(.31, .9, .27)) + al * L) * .45); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`;
  const br = new THREE.Mesh(TG.br, new THREE.ShaderMaterial({ uniforms: U, vertexShader: NATGROW + tracer, fragmentShader: GLLIT + `uniform float uDay, uPaint; uniform sampler2D uBark; varying vec3 vC, vN; varying float vK; varying vec2 vBk; void main() { float tl = .35 + dot(texture2D(uBark, vBk * vec2(2., 1.)).rgb, vec3(.3, .59, .11)) * 1.75; gl_FragColor = vec4(band(vC * mix(1., tl, uPaint), vN) * 1.2, 1.); }   /* luminance only: the species keeps its bark colour */` }));
  const lf = new THREE.Mesh(TG.lf, new THREE.ShaderMaterial({ uniforms: U, vertexShader: NATGROW + `uniform float uT;
      varying vec3 vWN, vV, vTP; void main() { float g = ob((uG - aT) / .22); vec3 p = aB + (position - aB) * max(g, .001); float hang = max(0., aB.y - position.y);   /* strands sway more the further they hang */
        p.x += sin(uT * .9 + aB.y) * .04 * aB.y * .3 + sin(uT * 1.3 + aB.x * 2.) * .07 * hang; p.z += sin(uT * .7 + aB.x) * .03 * aB.y * .3 + cos(uT * 1.1 + aB.z * 2.) * .06 * hang; vC = color; vN = normalMatrix * normal; vWN = normal; vK = g;
        vec4 mv = modelViewMatrix * vec4(p, 1.); vV = -mv.xyz; vTP = p; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: GLLIT + `uniform float uNight, uRay, uDay, uPaint, uToon; uniform sampler2D uCrown; varying vec3 vC, vN, vWN, vV, vTP; varying float vK;
      void main() { float up = normalize(vWN).y; vec3 fN = normalize(cross(dFdx(vV), dFdy(vV))); if (dot(fN, vV) < 0.) fN = -fN;
        if (uToon > .5 && vK > .0) { vec3 N = normalize(vN), Vv = normalize(vV), L = normalize(uSunD); float d = dot(N, L), b = mix(.27, .6, smoothstep(.02, .1, d)); b = mix(b, 1., smoothstep(.48, .56, d));   /* TOON FORM: a soft 3-band ramp on the round normal */
          vec3 an = abs(normalize(vWN)); an /= an.x + an.y + an.z; vec3 tp = vTP * .55; float tx = dot(texture2D(uCrown, tp.yz).rgb * an.x + texture2D(uCrown, tp.xz).rgb * an.y + texture2D(uCrown, tp.xy).rgb * an.z, vec3(.3, .59, .11)) * 1.85;
          vec3 base = vC * mix(1., tx, uPaint * .4) * mix(vec3(.84, .93, 1.06), vec3(1.05, 1.03, .9), smoothstep(-.3, .8, up) * (.4 + .6 * uDay));   /* the painted cluster SUBTLE on top; warm tops, cool undersides */
          float fr = 1. - max(dot(N, Vv), 0.), rim = smoothstep(.55, .95, fr);
          vec3 c = base * (uAmb * .9 + uSunC * b) * 1.04 + vC * uRay * .15;
          c += vec3(1., .9, .62) * rim * smoothstep(-.25, .35, d) * (.07 + .13 * uDay);   /* the soft LIT rim on the sun side */
          c += vec3(.5, .66, 1.) * rim * smoothstep(-.1, .7, up * .6 + .4) * uNight * .32;   /* NIGHT: a moonlit rim, cool, from above */
          c = mix(c, c * vec3(.8, .88, 1.12), uNight * .35); gl_FragColor = vec4(c, 1.); return; } vec3 tint = mix(vec3(.78, .9, 1.12), vec3(1.14, 1.06, .82), smoothstep(-.4, .8, up) * (.4 + .6 * uDay));   /* PAINTED light: warm sunlit tops, cool shaded undersides */
        vec3 an = abs(normalize(vWN)); an /= an.x + an.y + an.z; vec3 tp = vTP * .55, tx3 = texture2D(uCrown, tp.yz).rgb * an.x + texture2D(uCrown, tp.xz).rgb * an.y + texture2D(uCrown, tp.xy).rgb * an.z; float tx = dot(tx3, vec3(.3, .59, .11)) * 1.85;   /* the painted cluster, triplanar, luminance only (pink stays pink) */
        vec3 nF = uToon > .5 ? vN : fN; vec3 c = band(vC * tint * mix(1., tx, uPaint), nF) * 1.12 + vC * uRay * .25; float rim = pow(1. - max(dot(normalize(nF), normalize(vV)), 0.), 3.); c += vec3(1., .86, .55) * rim * (.12 + .18 * uDay) + vec3(.35, .55, .3) * rim * uNight * .2;
        gl_FragColor = vec4(c, 1.); }` }));
  tree.add(br, lf); if (TG.bl) tree.add(new THREE.Mesh(TG.bl, new THREE.ShaderMaterial({ uniforms: U, vertexShader: NATGROW + tvs,
    fragmentShader: `uniform float uNight, uDay; varying vec3 vC; varying float vK; void main() { gl_FragColor = vec4(vC * (.8 + uNight * 1.8 + .3 * uDay), 1.); }` })));
  for (const o of tree.children) { o.frustumCulled = false; o.castShadow = true; }
  tree.visible = !!K.tree;   /* the surprises: no tree, the ground is the show */
  // the SHAFTS: three flared beams from the tear, each swaying, streaked, drifting
  const RH = 70, sg = []; for (let k = 0; k < 3; k++) { const a = k * 2.1 + rng(), off = k ? 2.2 : 0, g = new THREE.CylinderGeometry(k ? 1.6 : 2.8, k ? 2.4 : 4.4, RH, 32, 10, true); g.translate(0, RH / 2, 0);
    g.rotateZ((rng() - .5) * .16); g.translate(Math.cos(a) * off, 0, Math.sin(a) * off); natAttr(g, 'aK', [k, rng() * 6.28]); sg.push(g); }
  const shafts = add(new THREE.Mesh(natMerge(sg, ['aK']), new THREE.ShaderMaterial({ uniforms: { ...U, uK: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    vertexShader: `attribute vec2 aK; uniform float uT; varying vec3 vN, vV, vL; varying vec2 vKK; varying float vCD;
      void main() { vec3 p = position; float sw = sin(uT * .35 + aK.y) * .05 * (1. - p.y / ${RH.toFixed(1)}); p.x += sw * (${RH.toFixed(1)} - p.y) * .25; vL = p; vKK = aK;
        vec4 w = modelMatrix * vec4(p, 1.); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); vCD = distance(cameraPosition, w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: GLN + `
      uniform float uK, uT, uDay; varying vec3 vN, vV, vL; varying vec2 vKK; varying float vCD;
      void main() { float face = pow(abs(dot(normalize(vN), normalize(vV))), 1.6), y = vL.y / ${RH.toFixed(1)}, a = atan(vL.z, vL.x);
        float streak = .45 + .55 * nn(vec2(a * 5. + vKK.y, y * 2.5 - uT * .2)) * nn(vec2(a * 12. + 3., y * 5. + uT * .13)), vf = smoothstep(0., .1, y) * (1. - smoothstep(.7, 1., y));
        float pulse = .8 + .2 * sin(uT * (.5 + vKK.x * .3) + vKK.y);
        vec3 c = mix(vec3(1., .78, .45), vec3(1., .95, .82), y) * face * streak * vf * pulse * uK * (vKK.x > .5 ? .45 : .65) * (.7 - .3 * uDay) * smoothstep(2.5, 11., vCD); gl_FragColor = vec4(c, 1.); }   /* (his 2125 close-up) the beam fades near the camera: never a haze over the view */` })), true); T.shafts = shafts; shafts.visible = false;
  // MOTES drifting in the light, DRIPS falling from the leaves once the rain has stopped
  const pts = (n, gen) => { const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), s = new Float32Array(n); for (let i = 0; i < n; i++) { p.set(gen(i), i * 3); s[i] = rng(); } g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.BufferAttribute(s, 1)); return g; };
  const motes = add(new THREE.Points(pts(90, () => { const r = Math.sqrt(rng()) * 3.4, a = rng() * 6.283; return [Math.cos(a) * r, rng() * 16, Math.sin(a) * r]; }), new THREE.ShaderMaterial({ uniforms: { ...U, uK: shafts.material.uniforms.uK }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: 'attribute float aS; uniform float uT; varying float vA; void main() { vec3 p = position; p.y = mod(p.y - uT * (.15 + aS * .2), 16.); p.x += sin(uT * .4 + position.z) * .35; p.z += cos(uT * .33 + position.x) * .35; vA = smoothstep(0., 2., p.y) * (1. - smoothstep(12., 16., p.y)) * (.5 + .5 * sin(uT * 3. + aS * 20.)); vec4 mv = modelViewMatrix * vec4(p, 1.); gl_PointSize = (18. + aS * 18.) / max(-mv.z, 1.); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform float uK; varying float vA; void main() { vec2 q = gl_PointCoord - .5; float d = dot(q, q) * 4.; if (d > 1.) discard; gl_FragColor = vec4(vec3(1., .9, .65) * (1. - d) * vA * uK * .9, 1.); }' })), true); T.motes = motes; motes.visible = false;
  const dl = TG.leaves, PET = sp === 'BLOSSOM' ? 1 : 0, drips = add(new THREE.Points(pts(PET ? 90 : 60, i => { const L = dl[i % dl.length]; return [L[0].x + (rng() - .5) * L[1], L[0].y - L[1] * .5, L[0].z + (rng() - .5) * L[1]]; }), new THREE.ShaderMaterial({ uniforms: { ...U, uK: { value: 0 }, uPet: { value: PET } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: 'attribute float aS; uniform float uT, uPet; varying float vA; void main() { float ph = fract(uT * mix(.35 + aS * .3, .07 + aS * .05, uPet) + aS * 7.), h = position.y; vec3 p = position; p.y = h - mix(ph * ph, ph, uPet) * h; p.x += uPet * sin(uT * 1.3 + aS * 30.) * .5 * ph; p.z += uPet * (cos(uT * .9 + aS * 20.) * .4 + 1.2) * ph; vA = (1. - ph) * step(.08, ph); vec4 mv = modelViewMatrix * vec4(p, 1.); gl_PointSize = 30. / max(-mv.z, 1.); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform float uK, uPet; varying float vA; void main() { vec2 q = gl_PointCoord - .5; if (uPet < .5 && abs(q.x) > .12) discard; if (uPet > .5 && dot(q, q * vec2(1., 2.2)) > .12) discard; float d = abs(q.y) * 2.; gl_FragColor = vec4(mix(vec3(.6, .85, 1.) * (1. - d), vec3(1., .62, .82) * .9, uPet) * vA * mix(uK, 1., uPet * step(.01, uK)), 1.); }' })), true); T.drips = drips; if (hero) drips.scale.setScalar(1.45);   /* BLOSSOM: pink PETALS drifting down-wind */ drips.visible = false;
  // BUTTERFLIES: two-wing quads circling the tree, flapping
  const nfly = 7, bfg = new THREE.InstancedBufferGeometry(), wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, .16, .02, .1, .16, .02, -.1, 0, 0, 0, -.16, .02, .1, -.16, .02, -.1]), 3));
  bfg.setAttribute('position', wing.attributes.position); const bfa = new Float32Array(nfly * 4); for (let i = 0; i < nfly; i++) bfa.set([1.5 + rng() * 2.5, 1.2 + rng() * 2.8, rng() * 6.28, rng()], i * 4); bfg.setAttribute('aF', new THREE.InstancedBufferAttribute(bfa, 4)); bfg.instanceCount = nfly;
  const flies = add(new THREE.Mesh(bfg, new THREE.ShaderMaterial({ uniforms: { ...U, uK: drips.material.uniforms.uK }, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 aF; uniform float uT, uK; varying float vS;
      void main() { float a = aF.z + uT * (.35 + aF.w * .4), fl = sin(uT * (14. + aF.w * 6.)) * .9; vec3 p = position; float s = sign(p.x); p.y += abs(p.x) * fl * 2.; p.x *= cos(fl);
        vec3 c = vec3(cos(a) * aF.x, aF.y + sin(uT * 1.3 + aF.z) * .35, sin(a) * aF.x); float yaw = -a; p.xz = mat2(cos(yaw), -sin(yaw), sin(yaw), cos(yaw)) * p.xz; vS = aF.w;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(c + p * uK, 1.); }`,
    fragmentShader: 'uniform float uNight; varying float vS; void main() { vec3 c = vS < .5 ? vec3(.35, .7, 1.) : vS < .8 ? vec3(.6, 1., .9) : vec3(1., .85, .4); gl_FragColor = vec4(c * (.8 + uNight * .6), 1.); }' })), true); T.flies = flies;
  T.hero = [tree, shafts, motes, drips, flies];
  if (!warm) NAT.trees.push(T); return T; }
function natDrop(T) { scene.remove(T.g); T.g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); }
// ---------------------------------------------------------------- SEEDS: a busted building drops one
function natTop(x, z) { let y = natObjTop(x, z); try { y = Math.max(y, groundUnder(x, z, 8)); } catch (e) {} for (let j = 0; j < 8; j++) { if (cellAt(x, j * CELL + CELL / 2, z)) y = Math.max(y, (j + 1) * CELL); } return y; }
function natSeed(x, z) { const g = new THREE.Group(), y = natTop(x, z); g.position.set(x, y + .45, z);
  const pod = new THREE.Mesh(new THREE.IcosahedronGeometry(.18, 0), new THREE.MeshStandardMaterial({ color: 0x6fae3a, emissive: 0x2f8a34, emissiveIntensity: 1.6, roughness: .6, flatShading: true }));
  pod.scale.set(1, 1.35, 1); const leaf = new THREE.Mesh(new THREE.PlaneGeometry(.22, .12).translate(.11, 0, 0), new THREE.MeshStandardMaterial({ color: 0x9fdc4a, emissive: 0x3d9a48, emissiveIntensity: 1.3, side: THREE.DoubleSide }));
  leaf.position.y = .26; leaf.rotation.z = .5; g.add(pod, leaf); scene.add(g); const S = { x, z, y, g, t: 0 }; NAT.seeds.push(S); try { sfxPick('crate_open', .35, 1.5, 1.6); } catch (e) {} return S; }
if (NAT.on) removeCell = (rc => function (c) { try { if (c && c.sid != null && !NAT.busted.has(c.sid) && NAT.placed && !natSkip(Math.round(c.i * CELL / 32), Math.round(c.k * CELL / 32)) && !(typeof CHSTG !== 'undefined' && CHSTG.ug)) {   /* only the slice's own blocks, never a chunk unloading */
      let B = NAT.bust.get(c.sid); if (!B) { const s = structs.get(c.sid); B = { n0: s ? s.size : 0, n: 0, x: 0, z: 0 }; NAT.bust.set(c.sid, B); }
      B.n++; B.x += c.i * CELL; B.z += c.k * CELL; if (B.n0 >= 150 && B.n >= Math.max(40, Math.min(160, B.n0 * .3))) { NAT.busted.add(c.sid); const x = B.x / B.n, z = B.z / B.n; setTimeout(() => { try { natSeed(x + (Math.random() - .5), z + (Math.random() - .5)); } catch (e) {} }, 700); } } } catch (e) {} return rc.apply(this, arguments); })(removeCell);
// ---------------------------------------------------------------- PLANT
function natClear(x, z) { let n = 0; for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) for (let j = 1; j < 6; j++) if (cellAt(x + a * .5, j * CELL + .25, z + b * .5)) n++; return n < 4; }
function natPlant(x, z, kind) { if (NAT.have <= 0) return false; NAT.have--; const T = natSpot(x, z, undefined, false, false, kind || NAT.force || null); natSay(T); natSndGrow(); NAT.level = Math.min(3, NAT.level + NAT.steps); natUI(); return T; }
const NATMODES = ['NIGHT', 'DREAM', 'EVENING', 'DAY'];
function natSay(T) { return;   /* (Colin: "don't make it say stuff like that") show, don't tell -- no growth / species captions */
}
// ---------------------------------------------------------------- SOUND (synthesised on the game's AudioContext)
/* GROWTH SOUNDS (Colin: satisfying, layered, low, fading with distance -- and the pod OPENS organically, no explosion). natSfx(event, pos) is the one door:
   'pod' (a seed-pod crack + a soft whoomp + a pollen fizz), 'root' (roots cracking into the ground), 'creak' (wood rising), 'rustle' (a canopy filling),
   'stretch' (a vine's soft squeak), 'bloom' (a chime as flowers open). The sound worker can take any of them over: JAX.natSfxHook = (ev, pos, gain) => true. */
let NATNB = null; const natNoiseBuf = () => { if (NATNB) return NATNB; const b = AC.createBuffer(1, AC.sampleRate, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return NATNB = b; };
function natNz(t, dur, vol, type, f, q = 1, att = .005) { const s = AC.createBufferSource(), bp = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = natNoiseBuf(); s.playbackRate.value = .7 + Math.random() * .6; bp.type = type; bp.frequency.value = f; bp.Q.value = q;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(.0004, t + dur); s.connect(bp); bp.connect(g); g.connect(natOut()); s.start(t, Math.random() * .5); s.stop(t + dur + .05); }
function natGlide(t, f0, f1, dur, vol, type = 'sine', lp = 0) { const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(.04, dur * .2)); g.gain.exponentialRampToValueAtTime(.0004, t + dur);
  let n = o; if (lp) { const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; o.connect(f); n = f; } n.connect(g); g.connect(natOut()); o.start(t); o.stop(t + dur + .05); }
function natSfx(ev, pos) { try { const LG = NAT.sfxLog || (NAT.sfxLog = []); if (LG.length > 40) LG.shift(); if (!AC) { LG.push([ev, 'no-audio']); return; } if (AC.state === 'suspended') try { AC.resume(); } catch (e) {} const c = camera.position, d = pos ? Math.hypot(pos.x - c.x, (pos.y || 0) - c.y, pos.z - c.z) : 0; if (d > 45) { LG.push([ev, 'far']); return; } let k = pos && typeof sfxFall === 'function' ? sfxFall(pos) : 1 / (1 + d / 7); const t = AC.currentTime + .01; if (ev === 'pod') k = Math.max(k, .35); if (k <= 0) { LG.push([ev, 'silent']); return; } LG.push([ev, +k.toFixed(2), AC.state]);   /* the pod's opening is always heard, softer far away */   /* the game's shared falloff (full in 8 m, silent by 30 m) */
    if (window.JAX && typeof window.JAX.natSfxHook === 'function' && window.JAX.natSfxHook(ev, pos, k)) return;
    if (ev === 'pod') { natNz(t, .45, .55 * k, 'lowpass', 700, .8, .012); natNz(t + .01, .3, .22 * k, 'bandpass', 1800, .9, .01); natGlide(t, 110, 62, .28, .32 * k, 'sine'); natNz(t + .03, .8, .1 * k, 'highpass', 5200, .6, .1);   /* a soft POOF: a puff of air, a padded thump, a pollen fizz */
      natGlide(t + .06, 196, 294, .9, .12 * k, 'sine'); natGlide(t + .1, 392, 587, .7, .05 * k, 'triangle'); setTimeout(() => natSfx('bloom', pos), 300); }   /* a soft burst, a rising hum, a growth chime -- no crack, no thump */
    else if (ev === 'thunk') { natGlide(t, 210, 95, .16, .4 * k, 'sine'); natGlide(t, 420, 160, .07, .12 * k, 'triangle'); natNz(t, .12, .22 * k, 'bandpass', 900, 1.4, .004); natNz(t + .03, .5, .07 * k, 'highpass', 3800, .5, .05); }   /* a hollow WOOD THUNK + a leaf shiver */
    else if (ev === 'leaves') { natNz(t, .55, .12 * k, 'highpass', 3200, .5, .04); natNz(t + .05, .4, .06 * k, 'bandpass', 1500, .7, .05); }
    else if (ev === 'crumble') { natNz(t, 1.4, .07 * k, 'lowpass', 260, .7, .15); for (let i = 0; i < 3; i++) natGlide(t + .2 + i * .35, 80 + Math.random() * 30, 55, .6, .03 * k, 'sawtooth', 450); natNz(t + .1, 1.1, .03 * k, 'bandpass', 2400, .6, .2); }   /* settling: a low rumble, wood + root creaks, a rustle */
    else if (ev === 'root') { for (let i = 0, n = 3 + (Math.random() * 3 | 0); i < n; i++) natNz(t + i * (.05 + Math.random() * .08), .05, .12 * k, 'bandpass', 1100 + Math.random() * 1100, 2.5); natGlide(t, 75, 48, .14, .08 * k); }
    else if (ev === 'creak') { const f = 70 + Math.random() * 45, dur = .5 + Math.random() * .4; natGlide(t, f * 1.25, f * .8, dur, .045 * k, 'sawtooth', 520); natGlide(t + .05, f * 2.4, f * 1.7, dur * .8, .012 * k, 'triangle', 900); }
    else if (ev === 'rustle') natNz(t, .75 + Math.random() * .4, .055 * k, 'bandpass', 3000 + Math.random() * 1200, .7, .25);
    else if (ev === 'stretch') natGlide(t, 360 + Math.random() * 80, 620 + Math.random() * 160, .22 + Math.random() * .12, .022 * k, 'sine', 1800);
    else if (ev === 'bloom') natSndChime(Math.min(2, k * 2)); } catch (e) {} }
function natOut() { try { return typeof OUT === 'function' ? OUT() : AC.destination; } catch (e) { return AC.destination; } }
function natTone(f, at, dur, vol, type = 'sine') { const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + Math.min(.08, dur * .2)); g.gain.exponentialRampToValueAtTime(.0004, at + dur); o.connect(g); g.connect(natOut()); o.start(at); o.stop(at + dur + .05); }
function natSndGrow() { try { if (!AC) return; const t = AC.currentTime, o = natOut(), len = NAT.grow * NAT.slow;
    natTone(70, t, .9, .22); natTone(140, t, .5, .08, 'triangle');   /* the crack: a low thump */
    const nb = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = AC.createBufferSource(); src.buffer = nb; src.loop = true; const bp = AC.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.6; bp.frequency.setValueAtTime(250, t); bp.frequency.exponentialRampToValueAtTime(3200, t + len);
    const g = AC.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05, t + len * .45); g.gain.linearRampToValueAtTime(0, t + len * 1.05); src.connect(bp); bp.connect(g); g.connect(o); src.start(t); src.stop(t + len * 1.1);
    [[196, 0], [247, .12], [294, .25], [392, .4]].forEach(([f, k]) => natTone(f, t + .2 + k * len, len * (1.1 - k), .028));   /* a pad that builds */
    for (let i = 0; i < 9; i++) natTone([784, 880, 988, 1175, 1319][i % 5] * (i > 4 ? 1 : .5) * 2, t + len * (.4 + i * .055), .7, .02, 'triangle');   /* plucks as the flowers open */ } catch (e) {} }
function natSndChime(kv = 1) { try { if (!AC) return; const t = AC.currentTime; [[1046.5, .05], [1568, .03], [2093, .022], [2637, .012], [523.25, .03]].forEach(([f, v], i) => natTone(f, t + i * .015, 3.4, v * kv)); } catch (e) {} }
function natRainBed() { if (NAT.snd || !AC) return; try { const nb = AC.createBuffer(1, AC.sampleRate * 3, AC.sampleRate), d = nb.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { b = b * .6 + (Math.random() * 2 - 1) * .4; d[i] = b; }
    const src = AC.createBufferSource(); src.buffer = nb; src.loop = true; const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3200; const g = AC.createGain(); g.gain.value = 0; src.connect(lp); lp.connect(g); g.connect(natOut()); src.start(); NAT.snd = { g, lp }; } catch (e) {} }
// ---------------------------------------------------------------- HUD
function natUI() { if (!NAT.on) return; if (!NAT.ui) { const d = NAT.ui = document.createElement('div'); d.id = 'natui'; d.style.cssText = 'position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom) + 92px);transform:translateX(-50%);z-index:8;display:none;gap:8px;align-items:center;font:800 12px/1 system-ui,sans-serif;letter-spacing:.08em;color:#eaffd8';
    d.innerHTML = '<span id="natn" style="padding:7px 10px;border-radius:14px;background:rgba(20,40,14,.6);border:1px solid rgba(160,230,120,.45)"></span><button id="natp" style="padding:9px 14px;border-radius:16px;border:1px solid rgba(170,240,120,.8);background:rgba(60,120,30,.55);color:#f4ffe8;font:inherit;letter-spacing:.1em">PLANT SEED</button>';
    document.body.appendChild(d); d.querySelector('#natp').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); natTry(); });
    addEventListener('keydown', e => { if (NAT.on && (e.key === 'e' || e.key === 'E') && !e.repeat) natTry(); }); }
  NAT.ui.style.display = NAT.have > 0 || NAT.trees.length ? 'flex' : 'none'; NAT.ui.querySelector('#natn').textContent = 'SEEDS ' + NAT.have + '  ·  TREES ' + NAT.trees.length;
  const p = NAT.ui.querySelector('#natp'); p.style.display = NAT.have > 0 ? '' : 'none'; p.style.opacity = NAT.canPlant ? '1' : '.4'; p.textContent = NAT.canPlant ? 'PLANT SEED (E)' : 'PLANT: FIND CLEAR GROUND'; }
function natTry() { const P = player; if (NAT.have > 0 && NAT.canPlant) natPlant(P.pos.x + Math.sin(P.yaw) * 1.6, P.pos.z + Math.cos(P.yaw) * 1.6); }
function natReset() { for (const k in NATK.B) { const B = NATK.B[k]; if (B.mesh) { scene.remove(B.mesh); B.mesh.geometry.dispose(); } } NATK.B = {}; NATK.n = 0; if (NATK.mask) { NATK.mask.d.fill(0); NATK.mask.tex.needsUpdate = true; } for (const S of NATB.strg) scene.remove(S.V.g); NATB.strg.length = 0; for (const T of NAT.trees) natDrop(T); NAT.trees = []; for (const S of NAT.seeds) scene.remove(S.g); NAT.seeds = []; NAT.have = 0; NAT.level = 0; for (const h of NATU.uHole.value) h.set(0, 0, 0, 0); natUI(); }
// ---------------------------------------------------------------- THE PLANT BOMB (Colin: "soft living green crushing hard neon metal")
// In this sandbox her grenade IS a plant bomb (the grenade throw path, a seed-pod look, infinite): it POPS in a burst of spores + light, the green virus
// spreads from the pop (a spot, its tree HELD), and the nearest machine within 7 m -- a robot / mech (golems) or a block structure -- is STRANGLED: vines
// race up its surface (grow), COIL tighter (tighten: it creaks + sparks), then it CRUMBLES (the shared enemy death / block blast) and the held tree rises
// out of the wreck. Debug: NATURE: SPAWN TEST ROBOT (a mech in front of her).
const NATB = { pod: null, pops: [], strg: [] };
function natPodMesh() { const g = new THREE.Group(); const pod = new THREE.Mesh(new THREE.IcosahedronGeometry(.16, 0), new THREE.MeshStandardMaterial({ color: 0x5fae3a, emissive: 0x2f9a44, emissiveIntensity: 1.8, roughness: .6, flatShading: true }));
  pod.scale.set(1, 1.3, 1); const lf = new THREE.Mesh(new THREE.PlaneGeometry(.2, .1).translate(.1, 0, 0), new THREE.MeshStandardMaterial({ color: 0x9fdc4a, emissive: 0x3d9a48, emissiveIntensity: 1.4, side: THREE.DoubleSide })); lf.position.y = .2; lf.rotation.z = .6; g.add(pod, lf); return g; }
throwGrenade = (tg => function (p, v, kind = null, Q = null) { const plant = kind === 'plant' || (NAT.on && !kind); if (kind === 'plant') { kind = null; arguments[2] = null; } const r = tg.apply(this, arguments); try { if (plant) { natWake(); const G = grenades.at(-1); if (G) { G.plant = true; G.fuse = 99; G.sticky = G.impact = false; G.pt = 1.25; for (const c of G.m.children) c.visible = false; G.m.add(natPodMesh()); } } } catch (e) {} return r; })(throwGrenade);
function natSporeBurst(p) { const n = 180, g = new THREE.BufferGeometry(), P = new Float32Array(n * 3), V = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, u = Math.random() * 2 - 1, sp = 2 + Math.random() * 6, h = Math.sqrt(1 - u * u);
    V.set([Math.cos(a) * h * sp, Math.abs(u) * sp * .8 + 1, Math.sin(a) * h * sp, Math.random()], i * 4); } g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aV', new THREE.BufferAttribute(V, 4));
  const U = { uA: { value: 0 } }, m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: 'attribute vec4 aV; uniform float uA; varying float vF, vS; void main() { float t = uA; vec3 p = aV.xyz * (1. - exp(-t * 2.2)) / 2.2 + vec3(0., -.6 * t * t, 0.) + vec3(sin(t * 3. + aV.w * 20.), 0., cos(t * 2.6 + aV.w * 17.)) * .2 * t; vF = 1. - smoothstep(.6, 1.8, t); vS = aV.w; vec4 mv = modelViewMatrix * vec4(p, 1.); gl_PointSize = (40. + aV.w * 40.) / max(-mv.z, 1.); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'varying float vF, vS; void main() { vec2 q = gl_PointCoord - .5; float d = dot(q, q) * 4.; if (d > 1.) discard; vec3 c = vS < .55 ? vec3(.45, 1., .45) : vS < .85 ? vec3(.35, .9, 1.) : vec3(1., .9, .5); gl_FragColor = vec4(c * (1. - d) * vF * 1.4, 1.); }' }));
  m.position.copy(p); m.frustumCulled = false; scene.add(m); NATB.pops.push({ m, U, t: 0 }); }
// the target: a live golem / robot, else the block structure with the most blocks near
function natTarget(p) { let best = null, bd = 7;
  try { if (typeof HIVE !== 'undefined' && HIVE.live) for (const S of HIVE.live) for (const H of S.hubs) { if (!H.alive || !H.c || H.beacon) continue; const d = Math.hypot(H.c.x - p.x, H.c.z - p.z); if (d < bd) { bd = d; const k = H.k || 1, y0 = H.b0 ? H.b0.y : 0; best = { kind: 'hive', H, x: H.c.x, z: H.c.z, y0, r: 1.35 * k, h: (typeof HUB_H !== 'undefined' ? HUB_H : 3) * k }; } } } catch (e) {}   /* a robot HIVE hub: strangled, then it dies */
  if (best) return best; bd = 7; try { for (const G of golems) { if (!G.alive || !G.pos) continue; const d = Math.hypot(G.pos.x - p.x, G.pos.z - p.z); if (d < bd) { bd = d; best = { kind: 'golem', G, x: G.pos.x, z: G.pos.z, y0: G.pos.y, r: Math.max(.5, (G.r || .5) * 1.15), h: G.h || 2 }; } } } catch (e) {}
  try { const J = JETV; if (!best && J && J.root && J.root.visible && J.state !== 'dead' && !J.ride) { const d = Math.hypot(J.pos.x - p.x, J.pos.z - p.z); if (d < 7) best = { kind: 'veh', J, x: J.pos.x, z: J.pos.z, y0: Math.max(0, J.pos.y - .9), r: 1.7, h: 1.6 }; } } catch (e) {}   /* a VEHICLE: the jet (05q), crashed by its own path, it respawns */
  if (best) return best; const cnt = new Map(); for (let a = -12; a <= 12; a++) for (let b = -12; b <= 12; b++) for (let j = 0; j < 14; j++) { const c = cellAt(p.x + a * .5, j * CELL + .25, p.z + b * .5); if (c && c.sid != null) { const e = cnt.get(c.sid) || { n: 0, x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9, y1: 0 }; e.n++; const x = c.i * CELL, z = c.k * CELL; e.x0 = Math.min(e.x0, x); e.x1 = Math.max(e.x1, x + CELL); e.z0 = Math.min(e.z0, z); e.z1 = Math.max(e.z1, z + CELL); e.y1 = Math.max(e.y1, (c.j + 1) * CELL); cnt.set(c.sid, e); } }
  let bs = null, bn = 30; for (const [sid, e] of cnt) if (e.n > bn) { bn = e.n; bs = [sid, e]; } if (!bs) return null; const [sid, e] = bs;
  return { kind: 'blocks', sid, x: (e.x0 + e.x1) / 2, z: (e.z0 + e.z1) / 2, y0: 0, r: Math.hypot(e.x1 - e.x0, e.z1 - e.z0) / 2 * .92 + .15, h: Math.min(7, e.y1) }; }
/* LEAVES (look pass; Colin: mesh leaves, no alpha cards -- real SHAPES + a painted texture). One geometry holds every silhouette (heart ivy, pointed, lobed,
   frond, a tiny bud, a 5-petal flower, a flat moss patch), each vertex tagged with its shape; an instance keeps only its own shape (the rest collapse). Each
   leaf is folded along its midrib and curls at the tip. The colour comes from a PAINTED texture (canvas brush strokes: a soft gradient, a pale midrib, side
   veins, darker edges, dabs of colour) tinted per instance. Shared by the ivy wraps and the ground creepers. */
const NATLF = { geo: null, tex: null };
function natLeafGeo() { if (NATLF.geo) return NATLF.geo; const pos = [], idx = [], NS = 8;   /* ONE small strip (8 stations x 3 = 24 verts, 28 tris); each shape's silhouette is shaped in the vertex shader */
  for (let i = 0; i < NS; i++) { const x = i / (NS - 1); for (const sd of [0, 1, -1]) pos.push(x, sd, 0); }
  for (let i = 0; i < NS - 1; i++) { const a = i * 3, c = a + 3; idx.push(a, a + 1, c, c, a + 1, c + 1, a, c, a + 2, a + 2, c, c + 2); }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.setAttribute('uv', new THREE.Float32BufferAttribute(pos.map((v, i) => i % 3 === 0 ? v : i % 3 === 1 ? .5 + v * .5 : 0).filter((v, i) => i % 3 !== 2), 2));
  g.setAttribute('aK', new THREE.Float32BufferAttribute(new Array(pos.length / 3).fill(0), 1)); return NATLF.geo = g; }
function natLeafTex() { if (NATLF.tex) return NATLF.tex; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), r = natRng(31);
  const gr = x.createLinearGradient(0, 0, 128, 0); gr.addColorStop(0, '#5f8f3a'); gr.addColorStop(.55, '#8fbf52'); gr.addColorStop(1, '#b8d86a'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 70; i++) { x.fillStyle = `rgba(${40 + r() * 80 | 0},${90 + r() * 80 | 0},${30 + r() * 40 | 0},${.12 + r() * .18})`; x.beginPath(); x.ellipse(r() * 128, r() * 128, 4 + r() * 12, 2 + r() * 5, r() * 3, 0, 6.283); x.fill(); }   /* painted dabs */
  x.strokeStyle = 'rgba(235,250,190,.75)'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, 64); x.quadraticCurveTo(64, 60, 128, 64); x.stroke();   /* the midrib */
  x.lineWidth = 1.6; x.strokeStyle = 'rgba(225,245,180,.45)'; for (let i = 1; i < 8; i++) { const u = i * 15; for (const sg of [-1, 1]) { x.beginPath(); x.moveTo(u, 64); x.quadraticCurveTo(u + 9, 64 + sg * 22, u + 20, 64 + sg * 52); x.stroke(); } }   /* side veins */
  const eg = x.createRadialGradient(64, 64, 30, 64, 64, 90); eg.addColorStop(0, 'rgba(0,0,0,0)'); eg.addColorStop(1, 'rgba(20,40,10,.45)'); x.fillStyle = eg; x.fillRect(0, 0, 128, 128);   /* darker edges */
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 2; return NATLF.tex = t; }
/* the leaf instance shader: aP (xyz + the reveal key), aN (surface normal + seed), aS (side), [aT tangent]. REVEAL is a GLSL expression for 'g' (0..1+) */
function natLeafMat(U, reveal, decl = '', mod = '') { U.uLeafTex = { value: natLeafTex() }; if (!U.uFade) U.uFade = { value: 1 }; if (!U.uDay) U.uDay = NATU.uDay; if (!U.uNight) U.uNight = NATU.uNight;
  return new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 aP, aN; attribute vec3 aS; attribute float aK; uniform float uT; ${decl} varying vec2 vUv; varying float vR, vKind; varying vec3 vN;
      float ob(float x) { x = clamp(x, 0., 1.); float u = x - 1.; return 1. + 2.9 * u * u * u + 1.9 * u * u; }
      void main() { float sd = aN.w, kind = sd < .07 ? 6. : sd > .91 ? 5. : sd > .86 ? 4. : sd > .74 ? 3. : sd > .6 ? 2. : sd > .45 ? 1. : 0.;   /* moss 7%, heart 38%, pointed 15%, lobed 14%, frond 12%, bud 5%, flower 9% */
        float x = position.x, sdv = position.y, PI = 3.14159, sn = sin(PI * x), W, L, fold, curl;   /* the SILHOUETTE per shape: heart ivy, pointed, lobed, frond, bud, flower, moss */
        if (kind < .5) { W = .52 * pow(sin(PI * min(1., x * 1.12)), .55) * (1. - .45 * x); L = 1.; fold = .25; curl = .35; }
        else if (kind < 1.5) { W = .26 * pow(sn, .8); L = 1.15; fold = .3; curl = .5; }
        else if (kind < 2.5) { W = .34 * sn * (.66 + .34 * cos(x * 21.)); L = 1.; fold = .2; curl = .25; }
        else if (kind < 3.5) { W = .16 * sn * (.6 + .4 * abs(cos(x * 17.))); L = 1.7; fold = .15; curl = .6; }
        else if (kind < 4.5) { W = .34 * pow(sn, .5); L = .5; fold = .4; curl = .2; }
        else if (kind < 5.5) { W = .55 * pow(sn, .35); L = .5; fold = .55; curl = -.3; }
        else { W = .5 * pow(sn, .3); L = .9; fold = 0.; curl = 0.; }
        vec3 lp = vec3((x - (kind > 4.5 ? .5 : 0.)) * L, (sdv == 0. ? W * fold * L : -W * fold * .3 * L) + curl * x * x * L, sdv * W * L);
        float delay = kind > 5.5 ? .1 : kind > 4.5 ? .08 : 0., g = ob(${reveal}), sz = (kind > 5.5 ? .6 : kind > 4.5 ? .22 : kind > 3.5 ? .1 : kind > 2.5 ? .26 : .2) * (.7 + .6 * fract(sd * 13.7)) * g;   /* flowers + moss come in LATER, behind */
        float w = sin(uT * 2.3 + sd * 9. + aP.y * 2.) * .14; vec3 n = normalize(aN.xyz);
        vec3 dir = kind > 5.5 ? normalize(aS) : normalize(aS * .85 + vec3(0., .55 + .4 * fract(sd * 3.1), 0.) + n * (.4 + w));   /* leaves turn to face OUT + UP; moss lies flat */
        vec3 wd = normalize(cross(dir, n) + vec3(0., .001, 0.)), nn = normalize(cross(wd, dir)); if (kind > 4.5) { nn = n; wd = normalize(cross(n, dir) + vec3(.001)); dir = normalize(cross(wd, n)); }
        vec3 c = aP.xyz; ${mod} vec3 p = c + n * (kind > 5.5 ? .015 : 0.) + dir * lp.x * sz + nn * lp.y * sz + wd * lp.z * sz;
        vUv = uv; vR = sd; vKind = kind; vN = normalMatrix * nn; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
    fragmentShader: GLLIT + `uniform sampler2D uLeafTex; uniform float uFade, uNight, uDay; varying vec2 vUv; varying float vR, vKind; varying vec3 vN;
      void main() { if (uFade < .02) discard; vec3 tx = texture2D(uLeafTex, vUv).rgb; float j = fract(vR * 23.1);
        vec3 tint = vKind > 5.5 ? vec3(.45, .62, .35) : vKind > 3.5 && vKind < 4.5 ? vec3(1.1, 1.05, .7) : mix(vec3(.82, .95, .8), vec3(1.15, 1.05, .78), j);   /* moss / bud / leaf colour variation */
        vec3 c = tx * tint; if (vKind > 4.5 && vKind < 5.5) { vec3 F = j < .4 ? vec3(1., .55, .78) : j < .7 ? vec3(1., .97, .9) : vec3(1., .8, .36); c = mix(F * .9, vec3(1., .95, .6), smoothstep(.25, 0., distance(vUv, vec2(.5)))) ; }
        c = band(c, vN) * 1.2; if (vKind > 4.5 && vKind < 5.5) c += c * uNight * .9;   /* flowers glow softly at night */
        gl_FragColor = vec4(c * uFade, 1.); }` }); }
/* THE IVY WRAP (Colin: the old vines did "a perfect spiral... looks really cheesy"). Now each tendril is a TIP that walks the target's skin -- a random walk with
   momentum, biased UP, wandering round it -- and draws its stem behind it: some race, some STALL for a while then go on, some stop early; side shoots branch
   off at random, later and thinner, and SAG under their own weight. Leaves pop in just behind the tip. Every vertex carries its BIRTH time along its tendril
   (normalised 0..1: the strangle timeline's uGr reveals it), the stem thickens behind the tip, the tip glows. One tube mesh + one leaf mesh per wrap. */
function natVines(Tg, rng, o = {}) { const RR = Tg.r * 1.06, H = Tg.h, paths = [], LV = []; let TM = 0;
  const walk = (th, y, phi, t, len, depth, r0) => { const P = [[th, y, t, 0, 0]]; let d = 0, stall = 0; const spd = (.55 + rng() * 1.1) * (depth ? .8 : 1); let top = false;
    while (d < len && y > .02) { if (y > H * .97) { top = true; break; } phi += (rng() - .5) * .55; if (depth) phi += (Math.sign(phi || 1) * 2.1 - phi) * .035; else phi *= .9;
      if (!stall && rng() < .035) stall = 4 + Math.floor(rng() * 9); const sp = stall ? (stall--, .12) : spd, st = .11;
      th += Math.sin(phi) * st / RR; y += Math.cos(phi) * st; t += st / sp; d += st; P.push([th, y, t, 0, 0]);
      if (depth < 1 && rng() < .09) walk(th, y, (rng() < .5 ? 1 : -1) * (.9 + rng() * .6), t + .25 + rng() * .4, .5 + rng() * 1.2, depth + 1, r0 * .55);
      if (!depth && rng() < .004) break; }
    if (top && !o.noDrape && rng() < .6) { const n = 12, dir = rng() < .5 ? 1 : -1, drop = .5 + rng() * .9, span = (.5 + rng() * .5) / RR;   /* over the top edge: a LOOP that HANGS off it and swings */
      for (let k = 1; k <= n; k++) { const f = k / n, sw = Math.sin(f * Math.PI); P.push([th + dir * span * f, y - drop * sw, t + f * .5 / spd, .12 + .35 * sw, sw]); } t += .5 / spd; }
    { let a = 0, cr = .055; for (let k = 0; k < 9; k++) { a += .85; cr *= .86; const q = P[P.length - 1]; P.push([q[0] + Math.cos(a) * cr / RR, q[1] + Math.sin(a) * cr, q[2] + .03 / spd, q[3], q[4]]); } }   /* a CURLING tendril tip */
    TM = Math.max(TM, P[P.length - 1][2]); paths.push({ P, r0, depth }); };
  const n = 9 + Math.floor(rng() * 4); for (let i = 0; i < n; i++) walk(i / n * 6.283 + (rng() - .5) * .8, .03, (rng() - .5) * .9, rng() * .6, H * (.55 + rng() * .65), 0, .05 + rng() * .025);
  const pos = [], nor = [], ctr = [], bt = [], sws = [], idx = [], V3 = THREE.Vector3, at = (q, r) => new V3(Math.cos(q[0]) * (r + q[3]), q[1], Math.sin(q[0]) * (r + q[3]));
  for (const { P, r0, depth } of paths) { if (P.length < 3) continue; const N = P.length - 1, base = pos.length / 3;
    for (let i = 0; i <= N; i++) { const c = at(P[i], RR), cn = at(P[Math.min(N, i + 1)], RR), cp = at(P[Math.max(0, i - 1)], RR), tg = cn.sub(cp).normalize(), out = new V3(Math.cos(P[i][0]), 0, Math.sin(P[i][0])), b = new V3().crossVectors(tg, out).normalize(), o2 = new V3().crossVectors(b, tg).normalize();
      const r = r0 * (1 - .7 * i / N) + .005, tn = P[i][2] / TM;
      for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283, nx = b.x * Math.cos(a) + o2.x * Math.sin(a), ny = b.y * Math.cos(a) + o2.y * Math.sin(a), nz = b.z * Math.cos(a) + o2.z * Math.sin(a);
        pos.push(c.x + nx * r, c.y + ny * r, c.z + nz * r); nor.push(nx, ny, nz); ctr.push(c.x, c.y, c.z); bt.push(tn); sws.push(P[i][4]); }
      if (i < N) for (let k = 0; k < 5; k++) { const i0 = base + i * 5 + k, i1 = base + i * 5 + (k + 1) % 5; idx.push(i0, i0 + 5, i1, i1, i0 + 5, i1 + 5); }
      if (i % 2 === 1 && i < N - 8 && rng() < .9) { const side = ((i >> 1) % 2 ? 1 : -1); LV.push([c.x + b.x * r * side, c.y + b.y * r * side, c.z + b.z * r * side, tn + .02 + rng() * .02, out.x, out.y, out.z, rng(), b.x * side, b.y * side, b.z * side]); } } }
  const gm = new THREE.BufferGeometry(); gm.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gm.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  gm.setAttribute('aC', new THREE.Float32BufferAttribute(ctr, 3)); gm.setAttribute('aU', new THREE.Float32BufferAttribute(bt, 1)); gm.setAttribute('aSw', new THREE.Float32BufferAttribute(sws, 1)); gm.setIndex(idx);
  const U = { uRR: { value: RR }, uGr: { value: 0 }, uTi: { value: 0 }, uT: NATU.uT, uNight: NATU.uNight, uDay: NATU.uDay, uSunD: NATU.uSunD, uSunC: NATU.uSunC, uAmb: NATU.uAmb, uFade: { value: 1 } };
  const vm = new THREE.Mesh(gm, new THREE.ShaderMaterial({ uniforms: U,
    vertexShader: `attribute vec3 aC; attribute float aU, aSw; uniform float uTi, uGr, uT; varying float vU, vA; varying vec3 vN;
      void main() { float age = uGr - aU, th = smoothstep(0., .06, age); vec3 p = aC + (position - aC) * mix(.18, 1., th) * step(0., age); float sq = 1. - uTi * (.15 + .08 * sin(aU * 40.)) * (1. - aSw); p.xz *= sq;
        p += vec3(sin(uT * 1.6 + aU * 30.), 0., cos(uT * 1.3 + aU * 25.)) * .07 * aSw;   /* the hanging loops swing in the wind */
        vU = aU; vA = age; vN = normalMatrix * normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
    fragmentShader: GLLIT + `uniform float uNight, uFade; varying float vU, vA; varying vec3 vN; void main() { if (vA < 0. || uFade < .02) discard; float tip = 1. - smoothstep(0., .035, vA);
      vec3 c = band(mix(vec3(.14, .3, .09), vec3(.26, .46, .16), step(.5, fract(vU * 37.))), vN) * 1.25 + vec3(.55, 1., .45) * tip * (.7 + uNight);   /* woody-green stem, a bright growing tip (green, not cyan) */
      gl_FragColor = vec4(c * uFade, 1.); }` }));
  const B = natLeafGeo(), lq = new THREE.InstancedBufferGeometry(); lq.index = B.index; for (const k of ['position', 'uv', 'aK']) lq.setAttribute(k, B.attributes[k]);
  const A = (k, sz) => { const F = new Float32Array(LV.length * sz); LV.forEach((l, i) => F.set(l.slice(k, k + sz), i * sz)); return new THREE.InstancedBufferAttribute(F, sz); };
  lq.setAttribute('aP', A(0, 4)); lq.setAttribute('aN', A(4, 4)); lq.setAttribute('aS', A(8, 3)); lq.instanceCount = LV.length;
  const lm = new THREE.Mesh(lq, natLeafMat(U, '(uGr - aP.w - delay) / .05', 'uniform float uGr, uTi;', 'c.xz *= 1. - uTi * .15;'));
  const g = new THREE.Group(); g.add(vm, lm);
  if (!o.noCrack) { const cg = new THREE.Mesh(new THREE.RingGeometry(RR * .9, RR + 1.4, 48, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
      vertexShader: 'varying vec2 vP; void main() { vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: GLN + `uniform float uGr, uFade, uRR; varying vec2 vP; void main() { float d = length(vP), a = atan(vP.y, vP.x), rr = uRR;   /* ROOTS crack the ground where they grip: dark jagged lines */
        float L = 0.; for (int i = 0; i < 9; i++) { float ai = float(i) * .698 + nn(vec2(float(i), 3.)) * .5 + (nn(vec2(d * 1.7, float(i))) - .5) * .5, da = abs(mod(a - ai + 3.1416, 6.2832) - 3.1416) * d; L = max(L, (1. - smoothstep(.015, .05, da)) * step(d, rr + .3 + 1.1 * nn(vec2(float(i), 7.)))); }
        float k = L * smoothstep(rr, rr + .1, d) * step(d - rr, uGr * 2.2) * uFade; if (k < .02) discard; gl_FragColor = vec4(vec3(.03, .025, .02), k * .85); }` })); cg.position.y = .02; g.add(cg); }
  for (const q of g.children) q.frustumCulled = false; return { g, U }; }
/* RESTORATIVE, NOT EXPLOSIVE (Colin: "it is NOT a weapon, the plant bomb is NOT a bomb"). The strangled structure CRUMBLES: its blocks let go and fall as
   slow debris (no flash, no blast sound, no shockwave, no launch); a low settling rumble + creaks; a soft green BLOOM of light. */
/* GROWTH COMES DOWN WITH ITS STRUCTURE (Colin: the ivy stayed standing in the air when the building fell -- "that doesn't make any sense"). After a crumble or a
   blast, every wall-ivy / creeper leaf and creeper stem point near it that has lost its support (no block behind it, nothing under it) DROPS to the ground and
   lies flat, a few green leaves tumble with the debris, the strangle vines on a fallen building wither away, and where it all landed the COVERAGE MASK gets a
   moss patch: the expensive grown part settles into a cheap ground patch. Done once at the collapse (+ once more after the falling chunks land), no bodies. */
function natUnsupported(x, y, z) { if (y < natTop(x, z) + .45) return false; for (const [a, b] of [[0, 0], [.35, 0], [-.35, 0], [0, .35], [0, -.35]]) if (cellAt(x + a, y, z + b) || cellAt(x + a, y - .3, z + b)) return false; return true; }
function natMaskSpot(x, z, r) { if (!NATK.mask) return; const M = NATK.mask, px = M.N / M.S, cx = (x - M.x0) * px, cz = (z - M.z0) * px, rr = r * px;
  for (let j = Math.max(0, Math.floor(cz - rr)); j < Math.min(M.N, Math.ceil(cz + rr)); j++) for (let i = Math.max(0, Math.floor(cx - rr)); i < Math.min(M.N, Math.ceil(cx + rr)); i++) { const d = Math.hypot(i - cx, j - cz) / rr, v = Math.max(0, 1 - d * d) * (.75 + .25 * natNoise(i * .3, j * .3)), o = (j * M.N + i) * 4; if (v * 255 > M.d[o]) { M.d[o] = v * 255; M.d[o + 3] = 255; } }
  M.dirty = true; }
function natDropGrowth(p, R) { const R2 = R + 3, land = [], v = new THREE.Vector3(); let leafFx = 0;
  const dropInst = (geo, W) => { if (!geo || !geo.attributes.aP) return; const aP = geo.attributes.aP, aN = geo.attributes.aN, n = geo.instanceCount; let ch = false;
    for (let i = 0; i < n; i++) { v.set(aP.getX(i), aP.getY(i), aP.getZ(i)); if (W) v.applyMatrix4(W); if (Math.abs(v.x - p.x) > R2 || Math.abs(v.z - p.z) > R2 || !natUnsupported(v.x, v.y, v.z)) continue;
      const gy = natTop(v.x, v.z) + .03; if (leafFx++ < 26) spawnDebris(v.x, v.y, v.z, (Math.random() - .5) * 2, Math.random(), (Math.random() - .5) * 2, Math.random() < .5 ? 0x3f8f34 : 0x6fbf4a, .07, 2.2, 4);
      const dy = gy - v.y; aP.setY(i, aP.getY(i) + dy); if (aN) aN.setXYZ(i, 0, 1, 0); ch = true; if (land.length < 60 && Math.random() < .25) land.push([v.x, v.z]); }
    if (ch) { aP.needsUpdate = true; if (aN) aN.needsUpdate = true; } };
  const dropTube = (geo, W, inv) => { const P = geo.attributes.position, C = geo.attributes.aC; let ch = false;
    for (let i = 0; i < P.count; i++) { v.set(P.getX(i), P.getY(i), P.getZ(i)); if (W) v.applyMatrix4(W); if (Math.abs(v.x - p.x) > R2 || Math.abs(v.z - p.z) > R2 || !natUnsupported(v.x, v.y, v.z)) continue; const dy = natTop(v.x, v.z) + .05 - v.y; P.setY(i, P.getY(i) + dy); if (C) C.setY(i, C.getY(i) + dy); ch = true; if (land.length < 60 && Math.random() < .05) land.push([v.x, v.z]); }
    if (ch) { P.needsUpdate = true; if (C) C.needsUpdate = true; geo.computeBoundingSphere(); } };
  for (const T of NAT.trees) { if (Math.hypot(T.x - p.x, T.z - p.z) > T.R * 2.2 + R2 + 6) continue; T.g.updateMatrixWorld(true);
    if (T.pIvy && T.pIvy.parent) dropInst(T.pIvy.geometry, T.pIvy.matrixWorld); for (const [k, m] of (T.pCreep || [])) { if (!m.parent) continue; if (k === 'cleaf') dropInst(m.geometry, m.matrixWorld); else dropTube(m.geometry, m.matrixWorld); } }
  for (const key in NATK.B) { const B = NATK.B[key]; if (!B.mesh || !B.c || B.c.distanceTo(p) > R2 + 40) continue; if (B.kind === 'ivy' || B.kind === 'cleaf') dropInst(B.mesh.geometry, null); else if (B.kind === 'ctube') dropTube(B.mesh.geometry, null); }
  if (land.length) { natMaskInit(p.x, p.z); for (const [x, z] of land) natMaskSpot(x, z, 1.4 + Math.random()); if (NATK.mask.dirty) { NATK.mask.tex.needsUpdate = true; NATK.mask.dirty = false; } }
  return land.length; }
function natDropSoon(p, R) { if (!NAT.trees.length) return; natDropGrowth(p, R); setTimeout(() => { try { natDropGrowth(p, R + 3); } catch (e) {} }, 1600); }   /* once now, once when the collapsing chunks have come down */
function natCrumble(p, R) { const touched = new Set(), r2 = (R + CELL) * (R + CELL); let n = 0; const i0 = Math.floor((p.x - R) / CELL), i1 = Math.floor((p.x + R) / CELL), j0 = Math.max(0, Math.floor((p.y - R) / CELL)), j1 = Math.floor((p.y + R) / CELL), k0 = Math.floor((p.z - R) / CELL), k1 = Math.floor((p.z + R) / CELL);
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (let k = k0; k <= k1; k++) { const c = cells.get(key(i, j, k)); if (!c) continue; const dx = (i + .5) * CELL - p.x, dy = (j + .5) * CELL - p.y, dz = (k + .5) * CELL - p.z; if (dx * dx + dy * dy + dz * dz > r2) continue;
    if (c.sid != null) touched.add(c.sid); if (n++ < 40 || Math.random() < .2) spawnDebris((i + .5) * CELL, (j + .5) * CELL, (k + .5) * CELL, dx * .4 + (Math.random() - .5), Math.random() * 1.2, dz * .4 + (Math.random() - .5), c.color, CELL * (.5 + Math.random() * .35), 3 + Math.random() * 2, 3, c.fam); removeCell(c); }
  try { if (touched.size) { collapse(touched); markHit(touched); } cellsDirty(); } catch (e) {} natSfx('crumble', p); natDropSoon(p, R); }
function natBloom(p, k = 1) { try { for (let i = 0; i < 2; i++) puff(p.clone(), new THREE.Vector3(0, .6, 0), 1.4 + i * .5, .6 * k, 4.2 * k, facE(0xc8ffb0), facE(0x4fbf5a), true, .55, 1.5, .3); for (let i = 0; i < 14; i++) puff(p.clone(), new THREE.Vector3((Math.random() - .5) * 3, Math.random() * 2.5, (Math.random() - .5) * 3), 1.2, .12, .02, facE(0xfff6c0), facE(0x9fff9a), true, .9, 1.2, .5); } catch (e) {} }
function natPop(p) { natSporeBurst(p); natSfx('pod', p); natBloom(p.clone().setY(p.y + .4), .7);
  try { if (typeof FRX !== 'undefined' && FRX.ready && typeof frxIvy === 'function') { let near = 1e9; for (const Q of FRX.houses) { const cx = Q.x + (Q.J.lo[0] + Q.J.hi[0]) / 2, cz = Q.z + (Q.J.lo[2] + Q.J.hi[2]) / 2; near = Math.min(near, Math.hypot(p.x - cx, p.z - cz) - Math.max(Q.J.hi[0] - Q.J.lo[0], Q.J.hi[2] - Q.J.lo[2]) / 2); }
      if (near < 6.5) frxIvy(p.x, p.z, { h: 14, n: 11, fit: 1 }); } } catch (e) {}   /* (2191) fit: a tall tower gets ivy up to ~3/4 of its height */   /* a FRACTURED HOUSE beside it: ivy up its face (12n, rides the chunks when it breaks) */   /* the POD opens: a seed-pod crack + a soft whoomp + a pollen fizz (no explosion) */
  const Tg = natTarget(p), sx = Tg ? Tg.x : p.x, sz = Tg ? Tg.z : p.z, T = natSpot(p.x, p.z, undefined, false, !!Tg, NAT.force || (natInArena(p.x, p.z) && !Tg ? ['TREE:OAK', 'TREE:UMBRELLA', 'TREE:BLOSSOM', 'TREE:PINE', 'TREE:BIRCH'][Math.floor(Math.random() * 5)] : Tg ? (o => o.startsWith('TREE:') ? o : 'TREE:OAK')(natPick(Math.random)) : null)); natSay(T); natSndGrow(); if (!Tg) { NAT.level = Math.min(3, NAT.level + NAT.steps); return; }
  natCreep(T, p.x, p.z, natRng(Math.floor(Math.random() * 1e9)), { aims: [Math.atan2(Tg.z - p.z, Tg.x - p.x)], n: 4, len: Math.hypot(Tg.x - p.x, Tg.z - p.z) + 4 });   /* creepers race from the pod to the target and up it */
  const V = natVines(Tg, natRng(Math.floor(Math.random() * 1e9))); V.g.position.set(Tg.x, Tg.kind === 'blocks' ? 0 : Tg.y0, Tg.z); scene.add(V.g);
  NATB.strg.push({ Tg, V, T, t: 0, sp: 0, done: false, pin: Tg.G ? Tg.G.pos.clone() : null }); }
function natCreak() { try { if (!AC) return; const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(), lp = AC.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.setValueAtTime(90 + Math.random() * 40, t); o.frequency.exponentialRampToValueAtTime(45 + Math.random() * 20, t + .5);
    lp.type = 'lowpass'; lp.frequency.value = 600; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05, t + .05); g.gain.exponentialRampToValueAtTime(.0005, t + .55); o.connect(lp); lp.connect(g); g.connect(natOut()); o.start(t); o.stop(t + .6); } catch (e) {} }
/* AIRBORNE TARGETS (Colin dropped a pod into a FLYING HIVE: it fell straight through). In flight a pod is CAUGHT by: a flying hive (05d flyer base: its open
   top -- the grenade's own inside test -- its shell or a thruster), any hive hub, or an airborne enemy; it sticks and rides it, then opens on it. On a flying
   hive the vines grow on its shell and RIDE it; at the strangle's end its thrusters give out, it falls with its vines on, lands QUIETLY (no blasts, no fire:
   a crumble) and leaves a moss patch + a little meadow where it came down. */
function natFhCatch(G) { const p = G.m.position;
  try { if (typeof HIVE !== 'undefined' && HIVE.live) for (const S of HIVE.live) { if (S.style !== 'flyerbase' || S.blown || S.falling || !S.fg) continue; const q = S.fg.worldToLocal(p.clone()), rr = Math.hypot(q.x, q.z);
      const inTop = rr < HFB.hole + .5 && q.y > -1.3 && q.y < 2.2, shell = rr < HFB.r + .45 && q.y > -1.6 && q.y < 1.9, thr = S.beaconAt && S.beaconAt(p, .4);
      if (inTop || shell || thr) { G.fh = { S, q, kind: 'fhive' }; G.pt = Math.min(G.pt, .45); return; } } } catch (e) {}
  try { if (typeof HIVE !== 'undefined' && HIVE.live) for (const S of HIVE.live) for (const H of S.hubs) if (H.alive && H.c && H.c.distanceTo(p) < 1.8) { G.fh = { H, off: p.clone().sub(H.c), kind: 'hub' }; G.pt = Math.min(G.pt, .3); return; } } catch (e) {}
  try { for (const E of golems) if (E.alive && E.pos && E.pos.y > 1.2 && E.pos.distanceTo(p) < (E.r || .8) + .9) { G.fh = { E, off: p.clone().sub(E.pos), kind: 'air' }; G.pt = Math.min(G.pt, .3); return; } } catch (e) {} }
function natFhRide(G) { const F = G.fh; if (F.kind === 'fhive') { if (F.S.blown) { G.fh = null; return; } G.m.position.copy(F.S.fg.localToWorld(F.q.clone())); } else if (F.kind === 'hub') G.m.position.copy(F.H.c).add(F.off); else if (F.E.alive) G.m.position.copy(F.E.pos).add(F.off); else { G.fh = null; return; }
  if (G.v) G.v.set(0, 0, 0); }
function natPopFh(G) { const S = G.fh.S, p = G.m.position.clone(); natSporeBurst(p); natSfx('pod', p); natBloom(p, .7);
  const V = natVines({ r: HFB.r * 1.02, h: 3.3 }, natRng(Math.floor(Math.random() * 1e9)), { noCrack: true }); V.g.position.set(0, -1.5, 0); S.fg.add(V.g);   /* the vines ride the hive */
  NATB.strg.push({ Tg: { kind: 'fhive', S, x: p.x, z: p.z, y0: 0, r: HFB.r, h: 3.3 }, V, T: null, t: 0, sp: 0, done: false, pin: null }); }
function natFhLand(S, top) { const f = S.fg.position; NAT.quietP = new THREE.Vector3(f.x, top, f.z); NAT.quietT = performance.now() + 900; natCrumbleFx(NAT.quietP);
  for (const St of NATB.strg) if (St.Tg.S === S) St.Tg.landed = true;
  try { natMaskInit(f.x, f.z); natMaskSpot(f.x, f.z, 4.5); NATK.mask.tex.needsUpdate = true; const r0 = NAT.radius; NAT.radius = 4; natSpot(f.x, f.z, undefined, false, false, 'MEADOW'); NAT.radius = r0; } catch (e) {} }
function natCrumbleFx(p) { natSfx('crumble', p); natBloom(p.clone().setY(p.y + 1), 1.6); for (let i = 0; i < 24; i++) spawnDebris(p.x + (Math.random() - .5) * 4, p.y + .5 + Math.random() * 2, p.z + (Math.random() - .5) * 4, (Math.random() - .5) * 2, Math.random() * 2, (Math.random() - .5) * 2, Math.random() < .5 ? 0x3f8f34 : 0x2a2833, .1 + Math.random() * .2, 3, 4); }
if (typeof fireEmit === 'function') fireEmit = (fe => function (x, y, z) { try { if (NATQ.length) for (const S of NATQ) if (S.fg && Math.abs(S.fg.position.x - x) < 7 && Math.abs(S.fg.position.z - z) < 7 && Math.abs(S.fg.position.y - y) < 9) return; } catch (e) {} return fe.apply(this, arguments); })(fireEmit);   /* a nature-felled hive does not burn */
const NATQ = [];
if (typeof fbCrash === 'function') fbCrash = (fc => function (S, top) { if (S.natQuiet) { const f = S.fg.position; NAT.quietP = new THREE.Vector3(f.x, top, f.z); NAT.quietT = performance.now() + 900; const fe = fireEmit, ht = hiveToast, sk = shk, hp = haptic, sx = sfxSet; fireEmit = () => {}; hiveToast = () => {}; shk = () => {}; haptic = () => {}; sfxSet = () => {};   /* felled by nature: no 'FLYER BASE DOWN' caption, no shake, no crash bang (Colin: no captions on growth) */
    try { fc.apply(this, arguments); } finally { fireEmit = fe; hiveToast = ht; shk = sk; haptic = hp; sfxSet = sx; try { flash.intensity = 0; } catch (e) {} } natFhLand(S, top); return; } return fc.apply(this, arguments); })(fbCrash);
/* THE GOALIE TREE (Colin: in the BALL arena a plant pod grows a tree -- a GOALIE). BALL HITS TREES (ON default):
   - the arena ball collides with every grown tree: a TRUNK (a vertical capsule, hard: restitution .55) and a softer CANOPY sphere (it gives: half the push,
     restitution .3, the ball loses some pace), a little random deflection so it never pings back dead straight. The tree SWAYS (a spring on its base),
     shakes leaves loose, a hollow wood thunk / a leaf shiver.
   - trees don't last: a few SHOTS (NATBALL.hp, any gun: the shot ray through the trunk / canopy) or the FLAMETHROWER (the flame's reach) and it FALLS --
     tips over away from the hit, crumbles (the nature crumble: dust, bloom, debris), the meadow stays. A LIFETIME (NATBALL.life 45 s grown) backstop. */
const NATBALL = { on: (() => { try { return localStorage.getItem('jax.natball') !== 'OFF'; } catch (e) { return true; } })(), hp: 4, burn: 1.6, life: 45, log: [] };
function natInArena(x, z) { try { return typeof ARN !== 'undefined' && ARN && ARN.on && ARN.built && Math.abs(x - ARN.c.x) < ARN.ax + (ARN.gd || 0) + 4 && Math.abs(z - ARN.c.z) < ARN.az + 4; } catch (e) { return false; } }
function natBT(T) { if (!T.tree || !T.tree.parent || T.fell || !T.K || !T.K.tree) return null; const U = T.U, gk = Math.min(1, Math.max(0, ((U ? U.uG.value : 2) - .25) / 1.1)); if (gk < .15) return null;   /* a sapling is not a wall */
  if (!T.bc) { const L = T.leaves || [], sc = T.heroT ? 1.45 : 1; let cx = 0, cy = 0, cz = 0, n = 0; for (const [c] of L) { cx += c.x; cy += c.y; cz += c.z; n++; } n = Math.max(1, n); cx /= n; cy /= n; cz /= n; let cr = .8; for (const [c, r] of L) cr = Math.max(cr, Math.hypot(c.x - cx, (c.y - cy) * 1.4, c.z - cz) + r * .7);
    T.bc = { cx: cx * sc, cy: cy * sc, cz: cz * sc, cr: Math.min(5.5, cr * sc * .85), tr: .34 * sc, th: Math.max(1.5, (cy - cr * .35) * sc), sw: new THREE.Vector2(), sv: new THREE.Vector2(), hp: NATBALL.hp, heat: 0, age: 0 }; }
  const B = T.bc, w = T.tree.parent.localToWorld(T.tree.position.clone()); B.x = w.x; B.y = w.y; B.z = w.z; B.k = gk; return B; }
function natBallTick(dt) { if (!NATBALL.on || typeof ARN === 'undefined' || !ARN || !ARN.on || !ARN.built) return; const b = ARN.pos, v = ARN.vel, R = ARN.R;
  for (const T of NAT.trees) { const B = natBT(T); if (!B) continue;
    B.age += dt; if (B.k >= 1 && B.age > NATBALL.life + 8) { natFell(T, null, 'age'); continue; }   /* (+8: its growth time) the backstop */
    B.cd = Math.max(0, (B.cd || 0) - dt);
    // the TRUNK: a vertical capsule base -> th
    const k = B.k, tr = B.tr * k, cy0 = B.y, cy1 = B.y + B.th * k, yy = Math.min(cy1, Math.max(cy0, b.y)), dx = b.x - B.x, dz = b.z - B.z, dy = b.y - yy, dd = Math.hypot(dx, dy, dz);
    if (dd < R + tr && dd > 1e-4) { const n = new THREE.Vector3(dx / dd, dy / dd, dz / dd); b.addScaledVector(n, R + tr - dd); const vn = v.dot(n);
      if (vn < 0) { v.addScaledVector(n, -(1 + .55) * vn); natDeflect(v, .22); natTreeHit(T, B, n, -vn, 'trunk'); } }
    // the CANOPY: a softer sphere
    const cx = B.x + B.cx * k, cyy = B.y + B.cy * k, cz = B.z + B.cz * k, cr = B.cr * k, ex = b.x - cx, ey = b.y - cyy, ez = b.z - cz, ed = Math.hypot(ex, ey, ez);
    if (ed < R + cr && ed > 1e-4) { const n = new THREE.Vector3(ex / ed, ey / ed, ez / ed); b.addScaledVector(n, (R + cr - ed) * .5); const vn = v.dot(n);
      if (vn < 0) { v.addScaledVector(n, -(1 + .3) * vn); v.multiplyScalar(.9); natDeflect(v, .35); natTreeHit(T, B, n, -vn, 'canopy'); } }
    // the SWAY: a damped spring on the base
    B.sv.addScaledVector(B.sw, -38 * dt); B.sv.multiplyScalar(Math.pow(.05, dt)); B.sw.addScaledVector(B.sv, dt); T.tree.rotation.x = B.sw.y; T.tree.rotation.z = -B.sw.x;
    if (B.heat > 0) { B.heat = Math.max(0, B.heat - dt * .25); if (Math.random() < dt * 14 * B.heat) fireEmit(cx + (Math.random() - .5) * cr, cyy + (Math.random() - .3) * cr * .8, cz + (Math.random() - .5) * cr, .5 + Math.random() * .5); }   /* scorched: it smoulders */ } }
function natDeflect(v, a) { const s = Math.hypot(v.x, v.z); if (s < .5) return; const th = (Math.random() - .5) * 2 * a, c = Math.cos(th), sn = Math.sin(th), x = v.x * c - v.z * sn, z = v.x * sn + v.z * c; v.x = x; v.z = z; v.y += Math.random() * .12 * s; }
function natTreeHit(T, B, n, sp, part) { if (B.cd > 0 && sp < 4) return; B.cd = .18; const imp = Math.min(.32, sp * (part === 'trunk' ? .012 : .02)); B.sv.x -= n.x * imp * 9; B.sv.y -= n.z * imp * 9;   /* it leans away from the ball */
  const p = new THREE.Vector3(B.x + B.cx * B.k, B.y + B.cy * B.k, B.z + B.cz * B.k); natLeafFall(p, B.cr * B.k, Math.min(22, 4 + sp * 1.2));
  natSfx(part === 'trunk' ? 'thunk' : 'leaves', ARN.pos); if (part === 'trunk' && sp > 6) natSfx('leaves', p); NATBALL.log.push([part, +sp.toFixed(1)]); if (NATBALL.log.length > 30) NATBALL.log.shift(); }
function natLeafFall(p, r, n) { const PAL = [0x6fae3a, 0x4f8f34, 0x9ccf5a, 0x3d7a2e]; for (let i = 0; i < n; i++) spawnDebris(p.x + (Math.random() - .5) * r * 1.6, p.y + (Math.random() - .5) * r, p.z + (Math.random() - .5) * r * 1.6, (Math.random() - .5) * 3, Math.random() * 2, (Math.random() - .5) * 3, PAL[i % 4], .07 + Math.random() * .09, 2 + Math.random() * 2, 0); }
/* a SHOT through a tree: the ray tested against its trunk + canopy (the nearest tree on the line takes it) */
function natTreeShot(from, dir) { if (!NATBALL.on || !NAT.trees.length) return; let best = null, bt = 70; const d = dir.clone().normalize();
  for (const T of NAT.trees) { const B = natBT(T); if (!B) continue; const k = B.k, c = new THREE.Vector3(B.x + B.cx * k, B.y + B.cy * k, B.z + B.cz * k), r = B.cr * k * .8;
    const oc = c.clone().sub(from), t = oc.dot(d); if (t > 0 && t < bt && oc.lengthSq() - t * t < r * r) { bt = t; best = [T, B]; continue; }
    const tx = B.x - from.x, tz = B.z - from.z, hd = Math.hypot(d.x, d.z) || 1e-6, t2 = (tx * d.x + tz * d.z) / (hd * hd), px = from.x + d.x * t2 - B.x, pz = from.z + d.z * t2 - B.z, py = from.y + d.y * t2;
    if (t2 > 0 && t2 < bt && Math.hypot(px, pz) < B.tr * k + .15 && py > B.y - .2 && py < B.y + B.th * k) { bt = t2; best = [T, B]; } }
  if (!best) return; const [T, B] = best; B.hp -= 1; const n = d.clone().negate(); natTreeHit(T, B, n, 5, 'trunk'); if (B.hp <= 0) natFell(T, d, 'shot'); }
/* the FLAMETHROWER: each flame puff carries forward; one that reaches a tree scorches it */
function natTreeFlame(x, y, z, vel) { if (!NATBALL.on || !vel || !NAT.trees.length) return; const px = x + vel.x * .55, py = y + vel.y * .55, pz = z + vel.z * .55;
  for (const T of NAT.trees) { const B = natBT(T); if (!B) continue; const k = B.k, dc = Math.hypot(px - (B.x + B.cx * k), py - (B.y + B.cy * k), pz - (B.z + B.cz * k)), dt2 = Math.hypot(px - B.x, pz - B.z);
    if (dc < B.cr * k + 1.2 || (dt2 < B.tr * k + 1.2 && py < B.y + B.th * k + .5)) { B.heat = Math.min(3, B.heat + .06); B.burnT = (B.burnT || 0) + .06; if (B.burnT > NATBALL.burn) natFell(T, new THREE.Vector3(vel.x, 0, vel.z).normalize(), 'burn'); return; } } }
/* the FALL: it tips over away from the hit (gravity: slow, then fast), lands, crumbles (dust, bloom, debris), the tree is gone, the meadow stays */
function natFell(T, dir, why) { const B = T.bc; if (!B || T.fell) return; T.fell = { t: 0, why, ax: dir ? new THREE.Vector2(dir.x, dir.z).normalize() : new THREE.Vector2(Math.random() - .5, Math.random() - .5).normalize() }; NATBALL.log.push(['fell', why]);
  natSfx('creak', new THREE.Vector3(B.x, B.y + 2, B.z)); if (why === 'burn') B.heat = 3; }
function natFellTick(dt) { for (const T of NAT.trees) { const F = T.fell; if (!F || F.done) continue; const B = T.bc; F.t += dt;
  if (F.why === 'age') { const s = Math.max(.001, 1 - F.t / 1.6); T.tree.scale.setScalar((T.heroT ? 1.45 : 1) * (s * s * (3 - 2 * s))); if (F.t > .1 && !F.fx) { F.fx = 1; natLeafFall(new THREE.Vector3(B.x, B.y + B.cy, B.z), B.cr, 26); natSfx('crumble', new THREE.Vector3(B.x, B.y, B.z)); } }   /* the backstop: it gently withers away */
  else { const a = Math.min(Math.PI / 2 * .92, 1.45 * F.t * F.t); T.tree.rotation.x = F.ax.y * a; T.tree.rotation.z = -F.ax.x * a;
    if (B.heat > 0 && Math.random() < dt * 30) fireEmit(B.x + (Math.random() - .5) * 2, B.y + 1 + Math.random() * 3, B.z + (Math.random() - .5) * 2, .6 + Math.random() * .6); }
  if (F.t > 1.1 && !F.landed && F.why !== 'age') { F.landed = 1; const L = B.th + B.cy * .4, p = new THREE.Vector3(B.x + F.ax.x * L, B.y + .5, B.z + F.ax.y * L); natCrumbleFx(p); natLeafFall(p, B.cr, 30); natSfx('thunk', p); try { shk('misc', .08); } catch (e) {} }
  if (F.t > 1.6) { F.done = true; if (T.tree.parent) T.tree.parent.remove(T.tree); T.tree.traverse(o => { if (o.geometry) o.geometry.dispose(); }); } } }
if (typeof arnTick === 'function') arnTick = (at => function (dt) { const r = at.apply(this, arguments); try { natBallTick(Math.min(dt, .1)); natFellTick(Math.min(dt, .1)); } catch (e) { NAT.err = 'ball: ' + e.message; } return r; })(arnTick);
if (typeof fireEmit === 'function') fireEmit = (fe => function (x, y, z, s, vel) { if (vel && NAT.trees.length) try { natTreeFlame(x, y, z, vel); } catch (e) {} return fe.apply(this, arguments); })(fireEmit);
function natBombTick(dt) {
  for (let i = grenades.length - 1; i >= 0; i--) { const G = grenades[i]; if (!G.plant) continue; if (!G.fh) natFhCatch(G); if (G.fh) natFhRide(G); G.pt -= dt; G.m.rotation.y += dt * 4;
    if (G.pt <= 0 && G.fh && G.fh.kind === 'fhive') { try { if (typeof nadeGone === 'function') nadeGone(G, 'plant'); } catch (e) {} scene.remove(G.m); grenades.splice(i, 1); natPopFh(G); continue; }
    if (G.pt <= 0) { const p = G.m.position.clone(); if (!G.fh) p.y = natTop(p.x, p.z); try { if (typeof nadeGone === 'function') nadeGone(G, 'plant'); } catch (e) {} scene.remove(G.m); grenades.splice(i, 1); natPop(p); } }
  for (let i = NATB.pops.length - 1; i >= 0; i--) { const B = NATB.pops[i]; B.t += dt; B.U.uA.value = B.t; if (B.t > 2) { scene.remove(B.m); B.m.geometry.dispose(); B.m.material.dispose(); NATB.pops.splice(i, 1); } }
  for (let i = NATB.strg.length - 1; i >= 0; i--) { const S = NATB.strg[i], Tg = S.Tg, U = S.V.U; S.t += dt / Math.min(2, NAT.slow); S.sq = (S.sq || 0) - dt; if (S.sq <= 0 && S.t < 3.3) { S.sq = .45 + Math.random() * .4; natSfx('stretch', new THREE.Vector3(Tg.x, (Tg.y0 || 0) + 1, Tg.z)); }
    const alive = Tg.kind === 'golem' ? Tg.G.alive : true; if (Tg.kind === 'veh' && !S.done) { try { Tg.J.vel.set(0, 0, 0); } catch (e) {} S.V.g.position.set(Tg.x, Tg.y0, Tg.z); }
    if (Tg.kind === 'golem' && S.pin && alive && !S.done) { Tg.G.pos.copy(S.pin); if (Tg.G.vel) Tg.G.vel.set(0, 0, 0); S.V.g.position.set(S.pin.x, S.pin.y, S.pin.z); }
    U.uGr.value = Math.min(1, S.t / 1.6); U.uTi.value = Math.min(1, Math.max(0, (S.t - 1.5) / 1.7));
    if (S.t > 1.6 && S.t < 3.3 && !S.done) { S.sp -= dt; if (S.sp <= 0) { S.sp = .12 + Math.random() * .1; const a = Math.random() * 6.283, y = (Tg.y0 || 0) + Math.random() * Tg.h;
        for (let k = 0; k < 3; k++) spawnDebris(Tg.x + Math.cos(a) * Tg.r * .9, y, Tg.z + Math.sin(a) * Tg.r * .9, (Math.random() - .5) * 4, Math.random() * 3 + 1, (Math.random() - .5) * 4, k ? 0xffd27a : 0x8fffe0, .05 + Math.random() * .05, .35 + Math.random() * .3, 12);
        if (Math.random() < .45) natCreak(); if (Math.random() < .3) try { sfxImpact('metal', false, .5); } catch (e) {} } }
    if (S.t > 3.3 && !S.done) { S.done = true;   /* CRUMBLE: the shared enemy death / block blast, then the tree rises from the wreck */
      try { if (Tg.kind === 'veh') { const J = Tg.J; for (let a = 0; a < 6.28; a += .5) { const x = Tg.x + Math.cos(a) * 18, z = Tg.z + Math.sin(a) * 18; if (natClear(x, z) && !natSkip(Math.round(x / 32), Math.round(z / 32))) { J.home = new THREE.Vector3(x, 0, z); break; } } jvCrash('vines'); }   /* it respawns AWAY from the new tree */ else if (Tg.kind === 'golem') { if (Tg.G.alive) hurtGolem(Tg.G, 99999, new THREE.Vector3(0, 2, 0), Tg.G.pos.clone().setY(Tg.G.pos.y + Tg.h * .5)); }
        else if (Tg.kind === 'fhive') { const Hs = Tg.S; Hs.natQuiet = true; NATQ.push(Hs); setTimeout(() => { const i = NATQ.indexOf(Hs); if (i >= 0) NATQ.splice(i, 1); }, 25000); for (const T of (Hs.thr || [])) if (T.alive) try { thrHurt(T, 999, T.g.getWorldPosition(new THREE.Vector3())); } catch (e) {} }
        else if (Tg.kind === 'hive') { try { hiveHurt(Tg.H, 999, Tg.H.c.clone()); } catch (e) {} natBloom(new THREE.Vector3(Tg.x, Tg.y0 + 1.2, Tg.z), 1.4); }
        else { for (const yy of [1.2, Math.max(1.2, Tg.h * .6)]) natCrumble(new THREE.Vector3(Tg.x, yy, Tg.z), Math.min(3.6, Tg.r * .9 + 1)); natBloom(new THREE.Vector3(Tg.x, 1.4, Tg.z), 1.8); } } catch (e) {}   /* RESTORATIVE: no blast -- the structure crumbles under the growth */
      if (Tg.kind === 'blocks') { S.wither = 0; natMaskInit(Tg.x, Tg.z); natMaskSpot(Tg.x, Tg.z, Tg.r + 2.5); NATK.mask.tex.needsUpdate = true; }   /* its vines come down with it: a moss patch where it stood */
      const T = S.T; if (T) { const dx = Tg.x - T.x, dz = Tg.z - T.z; for (const o of T.hero) { o.position.x = dx; o.position.z = dz; } T.hold = false; NAT.level = Math.min(3, NAT.level + NAT.steps); natUI(); }
      try { natTone(55, AC.currentTime, 1.2, .25); } catch (e) {} }
    if (Tg.kind === 'fhive' && Tg.S.fg) { const f = Tg.S.fg.position; Tg.x = f.x; Tg.z = f.z; Tg.y0 = f.y - 1.5; }
    if (S.done && Tg.kind === 'fhive' && !Tg.landed) { S.tl = (S.tl || 0) + dt; if (S.tl < 12) { S.t = 3.31; continue; } }   /* it falls WITH its vines on: they wither once it lands */
    if (S.done) { U.uFade.value = Math.max(0, 1 - (S.t - 3.3) / 1.4); if (S.wither != null && Math.random() < .6) { const a = Math.random() * 6.283, y = (Tg.y0 || 0) + Math.random() * Tg.h; spawnDebris(Tg.x + Math.cos(a) * Tg.r, y, Tg.z + Math.sin(a) * Tg.r, Math.cos(a) * .8, .3, Math.sin(a) * .8, Math.random() < .5 ? 0x3f8f34 : 0x7fbf4a, .08, 2.4, 5); }   /* the leaves tumble as its vines wither */ if (U.uFade.value <= 0) { scene.remove(S.V.g); S.V.g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); NATB.strg.splice(i, 1); } } } }
// ---------------------------------------------------------------- the tick
const _nsd = new THREE.Vector3();
const K_TREE = T => !!(T.K && T.K.tree);
/* SUSTAINABLE COVERAGE (Colin: green an ENTIRE area, not one patch). A spot that has finished growing is BAKED: its static meshes (bark, leaves, blossoms, the
   creepers' stems + leaves, flowers, wall ivy) are merged into ONE batch mesh per kind (same programs: the material is cloned, the shared time / light
   uniforms stay live, so the wind still sways), and its ground disc is painted into a COVERAGE MASK that one ground-cover plane + the NGRASS ring read.
   Draws stay flat however much is greened; only the spots still growing + the 3 newest spots' light shafts cost their own draws.
   NATK.on (MISC > NATURE: BAKE SETTLED GROWTH) to compare. */
const NATK = { on: true, B: {}, n: 0, mask: null, keepHero: 3, area: 4 };
try { const v = localStorage.getItem('jax.natbake'); if (v === '0') NATK.on = false; } catch (e) {}
function natMaskInit(cx, cz) { if (NATK.mask) return NATK.mask; const N = 256, S = 192, d = new Uint8Array(N * N * 4), tex = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
  const M = NATK.mask = { N, S, d, tex, x0: cx - S / 2, z0: cz - S / 2, u: { uNM: { value: tex }, uNMr: { value: new THREE.Vector4(cx - S / 2, cz - S / 2, S, 0) } } };
  const U = Object.assign({ uT: NATU.uT, uDay: NATU.uDay, uNight: NATU.uNight }, M.u);
  const gm = new THREE.Mesh(new THREE.PlaneGeometry(S, S, 1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    vertexShader: 'varying vec2 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.); vW = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: GLN + NGPAINT + `uniform sampler2D uNM; uniform vec4 uNMr; uniform float uDay, uNight, uT; varying vec2 vW;
      void main() { vec4 m = texture2D(uNM, (vW - uNMr.xy) / uNMr.z); float cov = m.r; if (cov < .02) discard; float m1 = nn(vW * .9), m2 = nn(vW * .23 + 4.);
        vec3 c = mix(vec3(.1, .3, .09), vec3(.24, .52, .16), m1) * (.85 + .3 * m2); c = mix(c, mix(vec3(.62, .5, .3), vec3(.86, .74, .48), m1), m.g); c = ngPaint(c, vW, uT);   /* moss / sand, painted strokes, the wind rolling over */
        c *= .38 + .55 * uDay; gl_FragColor = vec4(c, smoothstep(.02, .35, cov)); }` }));
  gm.position.set(cx, .025, cz); gm.frustumCulled = false; gm.renderOrder = -1; gm.name = 'nat_cover'; scene.add(gm); M.mesh = gm; return M; }
function natMaskPaint(T) { const M = natMaskInit(T.x, T.z), R = T.R * 1.25 + 1, px = M.N / M.S, cx = (T.x - M.x0) * px, cz = (T.z - M.z0) * px, rr = (R + 2) * px, sand = T.K && T.K.sand ? 1 : 0;
  for (let j = Math.max(0, Math.floor(cz - rr)); j < Math.min(M.N, Math.ceil(cz + rr)); j++) for (let i = Math.max(0, Math.floor(cx - rr)); i < Math.min(M.N, Math.ceil(cx + rr)); i++) {
    const d = Math.hypot(i - cx, j - cz) / px, n = natNoise(i * .21, j * .21) * 1.6, v = Math.max(0, Math.min(1, (R + n - d) / 2.2)), o = (j * M.N + i) * 4; if (v * 255 > M.d[o]) { M.d[o] = v * 255; M.d[o + 1] = sand * 255; M.d[o + 3] = 255; } }
  if (T.pondW && T.pond) { const ox = T.x + T.wat[0], oz = T.z + T.wat[1], pr = 1.25 * 1.5 * T.pondW + 1;   /* no grass / moss mask in the pond */
    for (let j = Math.max(0, Math.floor((oz - M.z0 - pr) * px)); j < Math.min(M.N, Math.ceil((oz - M.z0 + pr) * px)); j++) for (let i = Math.max(0, Math.floor((ox - M.x0 - pr) * px)); i < Math.min(M.N, Math.ceil((ox - M.x0 + pr) * px)); i++) {
      const wx = M.x0 + i / px - ox, wz = M.z0 + j / px - oz, th = Math.atan2(wz, wx); if (Math.hypot(wx, wz) < T.pond.R(th) * T.pondW * 1.02) M.d[(j * M.N + i) * 4] = 0; } }
  M.tex.needsUpdate = true; }
const NATBK = { br: ['aB', 'aT', 'aDv', 'aDu', 'color'], lf: ['aB', 'aT', 'color'], bl: ['aB', 'aT', 'color'], ctube: ['aD'] };   /* non-instanced kinds: attributes (aB is a point) */
function natBatchMat(src) { const m = src.clone(), live = new Set(Object.values(NATU)); for (const k in src.uniforms) if (live.has(src.uniforms[k]) || k === 'uLeafTex' || k === 'uNM' || k === 'uBark' || k === 'uCrown') m.uniforms[k] = src.uniforms[k]; return m; }
function natBatchAdd(kind, mesh, T) { if (!mesh || !mesh.geometry) return; mesh.updateMatrixWorld(true); const W = mesh.matrixWorld, g0 = mesh.geometry, key = kind + '|' + Math.floor(T.x / 32) + ',' + Math.floor(T.z / 32), B = NATK.B[key] || (NATK.B[key] = { kind, parts: [], mesh: null, inst: !!g0.isInstancedBufferGeometry, src: mesh.material, fine: /cleaf|flow|ivy/.test(kind) });   /* one batch per kind PER 32 m CELL: culled by frustum + distance */
  if (B.inst) { const cnt = g0.instanceCount, A = {}; for (const k in g0.attributes) { const a = g0.attributes[k]; if (!a.isInstancedBufferAttribute) continue; const arr = a.array.slice(0, cnt * a.itemSize);
      if (k === 'aP') { const v = new THREE.Vector3(); for (let i = 0; i < cnt; i++) { v.fromArray(arr, i * a.itemSize).applyMatrix4(W); arr[i * a.itemSize] = v.x; arr[i * a.itemSize + 1] = v.y; arr[i * a.itemSize + 2] = v.z; } }
      A[k] = { arr, sz: a.itemSize }; } B.parts.push({ A, cnt, base: g0 }); }
  else { const g = (g0.index ? g0.toNonIndexed() : g0.clone()); g.applyMatrix4(W); if (g.attributes.aB) { const v = new THREE.Vector3(), a = g.attributes.aB; for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(W); a.setXYZ(i, v.x, v.y, v.z); } }
    if (g.attributes.aDv) { const v = new THREE.Vector3(), a = g.attributes.aDv, N3 = new THREE.Matrix3().setFromMatrix4(W); for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix3(N3); a.setXYZ(i, v.x, v.y, v.z); } }
    B.parts.push({ g }); }
  B.dirty = true; }
function natBatchBuild() { for (const key in NATK.B) { const B = NATK.B[key], kind = B.kind; if (!B.dirty || !B.parts.length) continue; B.dirty = false; let geo;
    if (B.inst) { const base = B.parts[0].base; geo = new THREE.InstancedBufferGeometry(); geo.index = base.index; for (const k in base.attributes) if (!base.attributes[k].isInstancedBufferAttribute) geo.setAttribute(k, base.attributes[k]);
      const tot = B.parts.reduce((a, P) => a + P.cnt, 0); for (const k in B.parts[0].A) { const sz = B.parts[0].A[k].sz, arr = new Float32Array(tot * sz); let o = 0; for (const P of B.parts) { if (P.A[k]) arr.set(P.A[k].arr, o); o += P.cnt * sz; } geo.setAttribute(k, new THREE.InstancedBufferAttribute(arr, sz)); } geo.instanceCount = tot; }
    else { const L = B.parts.map(P => P.g), attrs = (NATBK[kind] || []).filter(a => L.every(g => g.attributes[a])); geo = natMerge(L, attrs); if (L[0].attributes.normal) {} }
    if (B.inst) { const a = geo.attributes.aP, c = new THREE.Vector3(), v = new THREE.Vector3(); for (let i = 0; i < a.count; i++) c.add(v.fromBufferAttribute(a, i)); c.divideScalar(Math.max(1, a.count)); let r = 0; for (let i = 0; i < a.count; i++) r = Math.max(r, v.fromBufferAttribute(a, i).distanceTo(c)); geo.boundingSphere = new THREE.Sphere(c, r + 3); }
    else { geo.computeBoundingSphere(); geo.boundingSphere.radius += 2; } B.c = geo.boundingSphere.center.clone();
    if (!B.mesh) { B.mesh = new THREE.Mesh(geo, natBatchMat(B.src)); B.mesh.frustumCulled = true; B.mesh.name = 'nat_batch_' + kind; B.mesh.castShadow = kind === 'br' || kind === 'lf'; scene.add(B.mesh); }
    else { B.mesh.geometry.dispose(); B.mesh.geometry = geo; } } }
function natBake(T) { if (T.baked || T.warm || !NATK.on || natInArena(T.x, T.z)) return;   /* arena trees stay live: they sway, get hit, fall */ T.baked = true; NATK.n++;
  const take = (kind, m) => { if (!m || !m.parent) return; natBatchAdd(kind, m, T); m.parent.remove(m); };
  if (T.tree && T.K && T.K.tree) for (const m of T.tree.children.slice()) { const k = m.material && m.material.vertexShader && m.material.vertexShader.includes('aDv') ? 'br' : m.material && m.material.fragmentShader && m.material.fragmentShader.includes('vWN') ? 'lf' : 'bl'; take(k, m); }
  for (const [k, m] of (T.pCreep || [])) take(k, m); take('flow', T.pFlow); if (T.pIvy) take('ivy', T.pIvy);
  if (T.y < .3 && T.pMoss && T.pMoss.parent) { natMaskPaint(T); T.pMoss.parent.remove(T.pMoss); }
  natBatchBuild(); }
function natSpotsTick(dt, live = false) {
  // the spots: the event, staged on k = t / growth time
  /* SLOWER, EASED (Colin: "too fast" -> a gradual growth, slow start, a steady swell, a gentle settle): the time runs NATURE GROWTH SPEED x slower, and each
     timeline is eased (a smootherstep over its whole span) before the stages read it. */
  const G = NAT.grow * NAT.slow, clr = [], fog = [], e3 = v => { v = Math.min(1, Math.max(0, v)); return 1 - Math.pow(1 - v, 3); }, ez = (u, span = 1.6) => { const x = Math.min(1, Math.max(0, u / span)); return span * x * x * x * (x * (x * 6 - 15) + 10); };
  if (live) { const act = NAT.trees.filter(T => !T.st); for (let i = 0; i < act.length - NATL.cap; i++) natSettle(act[i]); }
  NAT.trees.forEach((T, i) => { if (T.st) return; T.t += dt; if (!T.hold) T.t2 += dt; const k = ez(T.t / G), k2 = T.hold ? 0 : ez(T.t2 / G), U = T.U, wp = T.wp || (T.wp = new THREE.Vector3(T.x, T.y + 1, T.z));   /* k: the ground's event; k2: the tree + reveal (held while the vines strangle) */
    U.uPulse.value = T.t < 3 ? T.t : -1; U.uRoot.value = (T.R * 1.7 + 2) * e3(k * 1.6); U.uR.value = T.R * e3((k - .08) * 1.25); U.uG.value = Math.max(0, (k2 - .1) * 1.35); U.uWat.value = e3((k - .3) * 2.2); if (T.shore) T.shore.scale.setScalar(Math.max(.01, U.uWat.value * T.pondW)); U.uF.value = (T.R + 2) * e3((k - .28) * 1.4);
    const rk = e3((k2 - .62) / .35); U.uRay.value = rk; T.shafts.visible = T.motes.visible = rk > .01; T.shafts.material.uniforms.uK.value = rk; T.drips.visible = rk > .3 && !!T.K.tree; T.drips.material.uniforms.uK.value = e3((k2 - .8) * 2.5);
    if (rk > .3 && !T.chimed) { T.chimed = true; natSfx('bloom', wp); }
    T.sfx = (T.sfx || 0) - dt; if (T.sfx <= 0 && !T.mute) { T.sfx = 1.1 + Math.random() * 1.3;   /* the growth, heard: roots crack early, the wood creaks as it rises, the canopy rustles as it fills */
      if (k > .02 && k < .45) natSfx('root', wp); if (K_TREE(T) && k2 > .08 && k2 < .75) natSfx('creak', wp); if (K_TREE(T) && k2 > .45 && k2 < 1.15) natSfx('rustle', wp); if (k > .3 && k < .9 && Math.random() < .5) natSfx('stretch', wp); }
    if (i < 8) NATU.uHole.value[i].set(T.x, T.z, 17, rk); if (i < 4) { clr.push([T.x, T.z, 8.5, rk]); fog.push([T.x, T.z, T.R * 1.8 + 4, rk * .92]); } });
  if ((NATK.dchk = (NATK.dchk || 0) - dt) <= 0) { NATK.dchk = .35; const c = camera.position; for (const k in NATK.B) { const B = NATK.B[k]; if (B.mesh && B.c) B.mesh.visible = B.c.distanceTo(c) < (B.fine ? 60 : 150); } }   /* far cells: drop the fine detail */
  if ((NATK.achk = (NATK.achk || 0) - dt) <= 0) { NATK.achk = .5; const L = NAT.trees.filter(T => !T.baked && !T.st);   /* PER-AREA BUDGET: past NATK.area live growths within 20 m, the oldest FINISH now (a strangle crumbles now) + bake */
    for (let i = 0; i < L.length; i++) { let newer = 0; for (let j = i + 1; j < L.length; j++) if (Math.hypot(L[j].x - L[i].x, L[j].z - L[i].z) < 20) newer++; if (newer < NATK.area) continue;
      const S = NATB.strg.find(S => S.T === L[i]); if (S) { if (!S.done) S.t = Math.max(S.t, 3.3); continue; } if (L[i].hold) continue; natSettle(L[i]); if (NATK.on) natBake(L[i]); NATK.budgeted = (NATK.budgeted || 0) + 1; } }
  if (NATK.on && (NATK.chk = (NATK.chk || 0) - dt) <= 0) { NATK.chk = .5; const L = NAT.trees.filter(T => !T.baked && !T.hold);   /* BAKE the finished spots (not the newest NATK.keepHero) */
    L.forEach((T, i) => { if (i < L.length - NATK.keepHero && (T.st || T.t > G * 1.85 + 4) && !NATB.strg.some(S => S.T === T)) { natSettle(T); natBake(T); } }); }
  return { clr, fog }; }
/* PLANT BOMBS EVERYWHERE (Colin: "YES, plant bombs should work everywhere"): outside the sandbox the growth runs LIVE -- it wakes when a pod is thrown (programs
   warmed during the pod's flight), touches nothing of the city's sky / weather / time, caps the live growths (NATL.cap: the oldest SETTLES to static: its
   uniforms frozen at full, its light shafts / motes / drips / butterflies dropped, it stops ticking) and costs nothing until the first pod. */
const NATL = { cap: 6, warmed: false };
function natWake() { if (NAT.on || NAT.live) return; NAT.live = true; NAT.t = NAT.t || 0;
  if (!NATL.warmed) { NATL.warmed = true; try { const c = camera.position, W = natSpot(c.x, c.z, 7, true); W.U.uR.value = 3; W.U.uG.value = 1; W.U.uRoot.value = 3; W.U.uWat.value = 1; W.shafts.visible = W.motes.visible = W.drips.visible = true; NAT.warmSpot = W; NAT.warm = 3;
      const V = natVines({ r: .6, h: 1.5 }, natRng(5)); V.g.position.set(c.x, -60, c.z); V.U.uGr.value = 1; scene.add(V.g); NATL.wv = V; } catch (e) { NAT.err = 'live warm: ' + e.message; } } }
function natSettle(T) { if (T.st) return; T.st = true; T.t = T.t2 = 1e3; const U = T.U; U.uRoot.value = T.R * 1.7 + 2; U.uR.value = T.R; U.uG.value = 2; U.uWat.value = 1; if (T.shore) T.shore.scale.setScalar(T.pondW); U.uF.value = T.R + 2; U.uRay.value = 0; U.uPulse.value = -1; T.mute = true;
  for (const o of [T.shafts, T.motes, T.drips, T.flies]) if (o) { o.visible = false; if (o.parent) o.parent.remove(o); } }
function natLive(dt) { NAT.t += dt; NATU.uT.value = NAT.t; NATU.uWind.value.set(NAT.t * 1.1, NAT.t * .45);
  if (NAT.warm > 0 && --NAT.warm === 0) { if (NAT.warmSpot) { natDrop(NAT.warmSpot); NAT.warmSpot = null; } if (NATL.wv) { scene.remove(NATL.wv.g); NATL.wv = null; } }
  try { const f = typeof TIME !== 'undefined' ? TIME.f || 0 : 0; NATU.uNight.value = f; NATU.uDay.value += ((1 - f) - NATU.uDay.value) * Math.min(1, dt * .5);
    NATU.uSunD.value.copy(_nsd.copy(sun.position).sub(sun.target.position).normalize()); NATU.uSunC.value.copy(sun.color).multiplyScalar(Math.min(.95, sun.intensity * .26) + .12); NATU.uAmb.value.copy(hemi.color).multiplyScalar(hemi.intensity * .35 + .12); } catch (e) {}
  natBombTick(dt); natGrassTick(dt); natSpotsTick(dt, true); }
function natTick(dt) { if (!NAT.on) { if (NAT.live) natLive(dt); return; } const P = player; natWaterTick(dt); natGrassTick(dt); natObjTick(dt);
  if (!NAT.built) { NAT.built = true; natClouds(); try { WXC.mode = 'STORM'; } catch (e) {} TIME.mode = 'NIGHT'; }
  if (!NAT.moved) { if (document.getElementById('load')) return; NAT.moved = performance.now(); P.pos.set(natCX(), 1, natCZ()); P.vel.set(0, 0, 0); P.safe = P.pos.clone(); }   /* to the slice: its chunks load round her */
  if (!NAT.placed) { if (!chunks.has(NAT.C[0] + ',' + NAT.C[1]) || performance.now() - NAT.moved < 2500) return; NAT.placed = true;
    let best = null; for (let r = 0; r < 40 && !best; r += 2) for (let a = 0; a < 6.28 && !best; a += .4) { const x = natCX() + Math.cos(a) * r, z = natCZ() + Math.sin(a) * r; if (natClear(x, z) && natClear(x + 2, z) && natClear(x, z + 2)) best = [x, z]; }
    if (best) { P.pos.set(best[0], natTop(best[0], best[1]) + .05, best[1]); P.vel.set(0, 0, 0); P.safe = P.pos.clone(); }
    try { const W = natSpot(P.pos.x, P.pos.z, 7, true); W.U.uR.value = 3; W.U.uG.value = 1; W.U.uRoot.value = 3; W.U.uPulse.value = .2; W.U.uWat.value = 1; W.shafts.visible = W.motes.visible = W.drips.visible = true; W.shafts.material.uniforms.uK.value = .01; NAT.warmSpot = W; NAT.warm = 3; } catch (e) { NAT.err = 'warm: ' + e.message; }
    natObjsPlace(P); }   /* every program compiled now, not at the first plant */
  if (NAT.warm > 0 && --NAT.warm === 0 && NAT.warmSpot) { natDrop(NAT.warmSpot); NAT.warmSpot = null; }
  NAT.t += dt; NATU.uT.value = NAT.t; NATU.uWind.value.set(NAT.t * 1.1, NAT.t * .45);
  // the sky step + the light the plants see
  const L = Math.min(3, Math.round(NAT.level)), want = NATMODES[L]; if (TIME.mode !== want) TIME.mode = want; if (want === 'DREAM') TIME.dream = .55;
  NATU.uDay.value += ((NAT.level / 3) - NATU.uDay.value) * Math.min(1, dt * .5); NATU.uNight.value = TIME.f;
  try { NATU.uSunD.value.copy(_nsd.copy(sun.position).sub(sun.target.position).normalize()); NATU.uSunC.value.copy(sun.color).multiplyScalar(Math.min(.95, sun.intensity * .26) + .12); NATU.uAmb.value.copy(hemi.color).multiplyScalar(hemi.intensity * .35 + .12); } catch (e) {}
  try { if (typeof AFOG !== 'undefined') AFOG.k = 1.7 - 1.45 * NATU.uDay.value; } catch (e) {}
  for (let i = NAT.seeds.length - 1; i >= 0; i--) { const S = NAT.seeds[i]; S.t += dt; S.g.position.y = S.y + .45 + Math.sin(S.t * 2.4) * .08 + Math.max(0, 1 - S.t * 1.5) * 1.2; S.g.rotation.y += dt * 1.3;
    if (Math.hypot(P.pos.x - S.x, P.pos.z - S.z) < 1.5 && Math.abs(P.pos.y - S.y) < 2.5 && S.t > .6) { scene.remove(S.g); NAT.seeds.splice(i, 1); NAT.have++; try { sfxPick('crate_open', .5, 1.8, 1.9); } catch (e) {} natUI(); } }
  const fx = P.pos.x + Math.sin(P.yaw) * 1.6, fz = P.pos.z + Math.cos(P.yaw) * 1.6, cp = NAT.have > 0 && natClear(fx, fz) && !NAT.trees.some(T => Math.hypot(T.x - fx, T.z - fz) < 4);
  if (cp !== NAT.canPlant) { NAT.canPlant = cp; natUI(); }
  natBombTick(dt);
  const SK = natSpotsTick(dt);   /* the spots (shared with the LIVE tick) */ const clr = SK.clr, fog = SK.fog;
  try { if (WXU.uClr) { for (let i = 0; i < 4; i++) WXU.uClr.value[i].set(...(clr[i] || [0, 0, 0, 0])); WXU.uThin.value = 1 - .8 * (NAT.level / 3); } } catch (e) {}
  try { if (KL.afu && KL.afu.uAfClr) for (let i = 0; i < 4; i++) KL.afu.uAfClr.value[i].set(...(fog[i] || [0, 0, 0, 0])); } catch (e) {}
  natRainBed(); if (NAT.snd) { const k = (1 - .85 * (NAT.level / 3)) * (selecting ? 0 : 1); NAT.snd.g.gain.value += (k * .09 - NAT.snd.g.gain.value) * Math.min(1, dt * 1.5); NAT.snd.lp.frequency.value = 900 + 2600 * k; }
}
// ---------------------------------------------------------------- SEEDS + THE WATER SPRAYER (prototype; docs/WATER_SPRAYER.md). Sandbox only, behind MISC switches.
/* Sow a handful of dormant seeds; spray water (her gun fires WATER while NATURE: WATER SPRAYER is on); a seed that gets ~1 s of water SPROUTS (a meadow / flowers,
   a TREE if watered twice as long); water on a growing patch speeds it (x1.5 while wet). One pooled Points draw for the stream, splashes where it lands. */
const NATW = { on: false, sow: [], n: 420, i: 0, P: null };
function natSowMesh() { const g = new THREE.Mesh(new THREE.IcosahedronGeometry(.17, 0), new THREE.MeshStandardMaterial({ color: 0xb08a4a, roughness: .7, flatShading: true, emissive: 0x6a8a20, emissiveIntensity: 1.1 })); g.scale.set(1, .7, 1); return g; }
function natSow(P) { const yaw = P.yaw || 0; for (let k = 0; k < 7; k++) { const a = yaw + (k - 3) * .22, r = 3.5 + Math.random() * 3.5, x = P.pos.x + Math.sin(a) * r, z = P.pos.z + Math.cos(a) * r, y = natTop(x, z), m = natSowMesh();
    m.position.set(x, y + .06, z); m.rotation.y = Math.random() * 6; scene.add(m); NATW.sow.push({ x, y, z, m, w: 0, t: 0, sp: -1 }); }
  natSfx('root', P.pos); }
function natWaterInit() { if (NATW.P) return; const n = NATW.n, g = new THREE.BufferGeometry(), p = new Float32Array(n * 3).fill(-999), a = new Float32Array(n); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aA', new THREE.BufferAttribute(a, 1));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uDay: NATU.uDay },
    vertexShader: 'attribute float aA; varying float vA; void main() { vA = aA; vec4 mv = modelViewMatrix * vec4(position, 1.); gl_PointSize = (70. + 70. * aA) / max(-mv.z, 1.); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform float uDay; varying float vA; void main() { vec2 q = gl_PointCoord - .5; float d = dot(q, q) * 4.; if (d > 1.) discard; gl_FragColor = vec4(mix(vec3(.55, .8, 1.), vec3(.9, .97, 1.), 1. - d) * (.6 + .4 * uDay), (1. - d) * .75 * min(1., vA * 3.)); }' }));
  m.frustumCulled = false; m.name = 'nat_water'; scene.add(m); NATW.P = { m, p, a, v: new Float32Array(n * 3), life: new Float32Array(n) }; }
function natSpray(from, dir) { natWaterInit(); const W = NATW.P; for (let k = 0; k < 14; k++) { const i = NATW.i = (NATW.i + 1) % NATW.n, s = 11 + Math.random() * 4;
    W.p[i * 3] = from.x + dir.x * .3; W.p[i * 3 + 1] = from.y + dir.y * .3; W.p[i * 3 + 2] = from.z + dir.z * .3; W.v[i * 3] = dir.x * s + (Math.random() - .5) * 1.6; W.v[i * 3 + 1] = dir.y * s + 1.2 + (Math.random() - .5) * 1.2; W.v[i * 3 + 2] = dir.z * s + (Math.random() - .5) * 1.6; W.life[i] = 1.6; W.a[i] = 1; }
  if ((NATW.hs = (NATW.hs || 0) + 1) % 3 === 0) try { natNz(AC.currentTime, .22, .05, 'highpass', 3200, .5, .02); } catch (e) {} }   /* the hiss */
function natWaterTick(dt) { const W = NATW.P; if (W) { let live = 0; for (let i = 0; i < NATW.n; i++) { if (W.life[i] <= 0) continue; live++; W.life[i] -= dt; W.v[i * 3 + 1] -= 14 * dt;
      const x = W.p[i * 3] += W.v[i * 3] * dt, y = W.p[i * 3 + 1] += W.v[i * 3 + 1] * dt, z = W.p[i * 3 + 2] += W.v[i * 3 + 2] * dt; W.a[i] = Math.max(0, W.life[i] / 1.6);
      if (y <= natTop(x, z) + .05 || W.life[i] <= 0) { W.life[i] = 0; W.p[i * 3 + 1] = -999; if (Math.random() < .25) spawnDebris(x, y + .05, z, (Math.random() - .5) * 2, 1 + Math.random() * 1.5, (Math.random() - .5) * 2, 0xbfe6ff, .04, .3, 4);   /* splash */
        for (const S of NATW.sow) if (S.sp < 0 && Math.hypot(S.x - x, S.z - z) < 1.3) { S.w += .085; S.m.material.emissive.setHex(0x3a7a20); S.m.scale.setScalar(1 + Math.min(1, S.w) * .5); }
        for (const T of NAT.trees) if (!T.st && Math.hypot(T.x - x, T.z - z) < T.R) { T.t += dt * .5 / 14; if (!T.hold) T.t2 += dt * .5 / 14; } } }
    W.m.geometry.attributes.position.needsUpdate = W.m.geometry.attributes.aA.needsUpdate = true; W.m.visible = live > 0; }
  for (let k = NATW.sow.length - 1; k >= 0; k--) { const S = NATW.sow[k]; S.t += dt;
    if (S.sp < 0 && S.w >= 1) S.sp = .8;   /* it takes: a beat to keep watering (for a tree) */
    if (S.sp >= 0 && (S.sp -= dt) <= 0) { scene.remove(S.m); NATW.sow.splice(k, 1); const tree = S.w >= 2, kind = tree ? ['TREE:OAK', 'TREE:BLOSSOM', 'TREE:WILLOW', 'TREE:UMBRELLA', 'TREE:BIRCH'][Math.random() * 5 | 0] : (Math.random() < .5 ? 'FLOWERS' : 'MEADOW'), r0 = NAT.radius; try { NAT.radius = tree ? Math.min(r0, 6) : 3.5; const T = natSpot(S.x, S.z, undefined, false, false, kind); NAT.radius = r0; natSay(T); natSfx('bloom', new THREE.Vector3(S.x, S.y + 1, S.z)); } catch (e) { NAT.radius = r0; NAT.err = 'sprout: ' + e.message; } continue; }
    if (S.t > 60 && S.sp < 0) { S.m.material.transparent = true; S.m.material.opacity = Math.max(0, 1 - (S.t - 60) / 3); if (S.t > 63) { scene.remove(S.m); NATW.sow.splice(k, 1); } } } }
fireBullet = (fb => function (from, dir, GN) { if (NAT.on && NATW.on && from && dir) { natSpray(from, dir); return; } if (from && dir && NATBALL.on && NAT.trees.length && natInArena(from.x, from.z)) try { natTreeShot(from, dir); } catch (e) {} return fb.apply(this, arguments); })(fireBullet);
explode = (ex => function (p, R = 2.3) { if (NAT.quietT && performance.now() < NAT.quietT && p && NAT.quietP && p.distanceTo(NAT.quietP) < 9) return;   /* a nature-felled flying hive lands quietly */ const r = ex.apply(this, arguments); try { if ((NAT.on || NAT.live) && NAT.trees.length && p) natDropSoon(p, R); } catch (e) {} return r; })(explode);   /* a blast brings the growth on what it broke down too */
update = (up => function (dt) { const r = up.apply(this, arguments); if (NAT.on || NAT.live) try { natTick(Math.min(.1, dt || 0)); } catch (e) { if (!NAT.err) { NAT.err = e.message; console.warn('nature', e); } } return r; })(update);
setTimeout(() => { if (NAT.on || !window.JAX) return;   /* outside the sandbox: the plant-bomb API (the HUD's TPK throws with kind 'plant') */
  window.JAX.nature = { geo: (s, sp) => natTreeGeo(s, sp), ball: NATBALL, shootTree: (f, d) => natTreeShot(new THREE.Vector3(...f), new THREE.Vector3(...d)), flameTree: (p, v) => natTreeFlame(p[0], p[1], p[2], new THREE.Vector3(...v)), trees: () => NAT.trees.map(T => { const B = natBT(T); return B ? { x: +B.x.toFixed(1), y: +B.y.toFixed(1), z: +B.z.toFixed(1), k: +B.k.toFixed(2), hp: B.hp, cy: +B.cy.toFixed(1), cr: +B.cr.toFixed(1), th: +B.th.toFixed(1), fell: T.fell ? T.fell.why : null } : { fell: T.fell ? T.fell.why : "none" }; }), toon: v => { NATU.uToon.value = v; }, NATK, fhives: () => { const o = []; try { for (const S of HIVE.live) if (S.style === 'flyerbase' && S.fg && !S.blown) o.push(S.fg.position.toArray()); } catch (e) {} return o; }, NAT, NATL, plantReady: () => true, throwPlant: (p, v) => throwGrenade(new THREE.Vector3(...p), new THREE.Vector3(...v), 'plant'),  throwPod: (p, v) => throwGrenade(p.isVector3 ? p.clone() : new THREE.Vector3(...p), v.isVector3 ? v.clone() : new THREE.Vector3(...v), 'plant'), pop: (x, y, z) => { natWake(); natPop(new THREE.Vector3(x, y, z)); },
    strg: () => NATB.strg.map(S => ({ kind: S.Tg.kind, t: +S.t.toFixed(1), done: S.done })), spots: () => NAT.trees.map(T => ({ x: +T.x.toFixed(1), z: +T.z.toFixed(1), out: T.out, st: !!T.st, t: +T.t.toFixed(1) })),
    robots: () => golems.filter(G => G.alive && G.pos).map(G => [G.pos.x, G.pos.y, G.pos.z]), hives: () => { const o = []; try { for (const S of HIVE.live) for (const H of S.hubs) if (H.alive && H.c) o.push(H.c.toArray()); } catch (e) {} return o; },
    bld: (x, z) => { let best = null, bd = 1e9; for (const c of cells.values()) { if (c.j > 2) continue; const st = structs.get(c.sid); if (!st || st.size < 150) continue; const d = Math.hypot(c.i * CELL - x, c.k * CELL - z); if (d < bd) { bd = d; best = { x: c.i * CELL, z: c.k * CELL, n: st.size, d }; } } return best; } }; }, 0);
setTimeout(() => { if (!NAT.on) return; if (typeof perfStep === 'function') {
    perfStep('NATURE: LIVE GROWTHS PER AREA (20 m)', () => NATK.area, v => { NATK.area = v; }, 1, 1, 30, v => v + (v === 4 ? ' (default)' : ''), 'MISC');
    perfStep('NATURE: BALL HITS TREES (1 on / 0 off)', () => NATBALL.on ? 1 : 0, v => { NATBALL.on = !!v; try { localStorage.setItem('jax.natball', v ? 'ON' : 'OFF'); } catch (e) {} }, 1, 0, 1, v => v ? 'ON' : 'OFF', 'MISC');
    perfStep('NATURE: CANOPY SHADE (1 toon / 0 faceted)', () => NATU.uToon.value, v => { NATU.uToon.value = v; }, 1, 0, 1, v => v ? 'TOON' : 'FACETED', 'MISC');
    perfStep('NATURE: PAINTED TEXTURES (1 painted / 0 plain)', () => NATU.uPaint.value, v => { NATU.uPaint.value = v; }, 1, 0, 1, v => v ? 'PAINTED' : 'PLAIN', 'MISC');
    perfStep('NATURE: BAKE SETTLED GROWTH (1 on / 0 off)', () => NATK.on ? 1 : 0, v => { NATK.on = !!v; try { localStorage.setItem('jax.natbake', v ? '1' : '0'); } catch (e) {} }, 1, 0, 1, v => v ? 'ON (batched)' : 'OFF (every spot its own draws)', 'MISC');
    perfStep('NATURE GROWTH SPEED (x slower)', () => NAT.slow, v => { NAT.slow = v; try { localStorage.setItem('jax.natslow', v); } catch (e) {} }, .25, .5, 4, v => v.toFixed(2) + 'x' + (v === 2.5 ? ' (default)' : v === 1 ? ' (the old speed)' : ''), 'MISC');
    perfStep('NATURE GROWTH TIME (s)', () => NAT.grow, v => { NAT.grow = v; try { localStorage.setItem('jax.natgrow', v); } catch (e) {} }, 1, 2, 20, v => v + ' s', 'MISC');
    perfStep('NATURE GREEN RADIUS (m)', () => NAT.radius, v => { NAT.radius = v; try { localStorage.setItem('jax.natrad', v); } catch (e) {} }, 1, 3, 20, v => v + ' m', 'MISC');
    perfStep('NATURE SKY STEPS PER TREE', () => NAT.steps, v => { NAT.steps = v; try { localStorage.setItem('jax.natsteps', v); } catch (e) {} }, .5, .5, 3, v => v.toFixed(1), 'MISC');
    perfStep('NATURE CLOUD DENSITY', () => NAT.dens, v => { NAT.dens = v; try { localStorage.setItem('jax.natdens', v); } catch (e) {} natClouds(); }, .1, .2, 1.6, v => v.toFixed(1), 'MISC');
    const KO = ['RANDOM'].concat(NATOUT.map(o => o[0])); perfStep('NATURE: WHAT GROWS (random = weighted)', () => Math.max(0, KO.indexOf(NAT.force || 'RANDOM')), v => { NAT.force = v ? KO[v] : null; }, 1, 0, KO.length - 1, v => KO[v], 'MISC'); }
  if (typeof perfRow === 'function') for (const [t, f] of [['NATURE: RESET (trees, green, seeds, sky back to night)', natReset], ['NATURE: OVERGROWTH TEST OBJECTS (lay them again in front of her)', () => natObjsPlace(player)], ['NATURE: SOW SEEDS HERE (then water them)', () => natSow(player)], ['NATURE: WATER SPRAYER (prototype): her gun sprays water -- on / off', () => { NATW.on = !NATW.on; try { hiveToast(NATW.on ? 'WATER SPRAYER ON -- FIRE TO SPRAY' : 'WATER SPRAYER OFF', ''); } catch (e) {} }], ['NATURE: DROP A SEED HERE (test)', () => { const P = player; natSeed(P.pos.x + Math.sin(P.yaw) * 2, P.pos.z + Math.cos(P.yaw) * 2); }], ['NATURE: SPAWN TEST JET (the hover craft 7 m ahead, to strangle)', () => { const P = player; try { jetSpawn(new THREE.Vector3(P.pos.x + Math.sin(P.yaw) * 7, P.pos.y, P.pos.z + Math.cos(P.yaw) * 7), P.yaw); } catch (e) { console.warn('nature jet', e); } }], ['NATURE: SPAWN TEST ROBOT (a mech 8 m ahead -- throw a grenade: it is a PLANT POD here)', () => { const P = player; try { addGolem(P.pos.x + Math.sin(P.yaw) * 8, P.pos.z + Math.cos(P.yaw) * 8); } catch (e) { console.warn('nature robot', e); } }]]) {
    const b = document.createElement('button'); b.textContent = t; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); f(); }); perfRow('MISC', b); }
  if (window.JAX) window.JAX.nature = { geo: (s, sp) => natTreeGeo(s, sp), ball: NATBALL, shootTree: (f, d) => natTreeShot(new THREE.Vector3(...f), new THREE.Vector3(...d)), flameTree: (p, v) => natTreeFlame(p[0], p[1], p[2], new THREE.Vector3(...v)), trees: () => NAT.trees.map(T => { const B = natBT(T); return B ? { x: +B.x.toFixed(1), y: +B.y.toFixed(1), z: +B.z.toFixed(1), k: +B.k.toFixed(2), hp: B.hp, cy: +B.cy.toFixed(1), cr: +B.cr.toFixed(1), th: +B.th.toFixed(1), fell: T.fell ? T.fell.why : null } : { fell: T.fell ? T.fell.why : "none" }; }), fhives: () => { const o = []; try { for (const S of HIVE.live) if (S.style === 'flyerbase' && S.fg && !S.blown) o.push(S.fg.position.toArray()); } catch (e) {} return o; }, NAT, NATK, NATW, sow: () => natSow(player), sprayer: v => { NATW.on = !!v; }, sprayAt: (f, d) => natSpray(new THREE.Vector3(...f), new THREE.Vector3(...d).normalize()), sown: () => NATW.sow.map(S => +S.w.toFixed(2)), paint: v => { NATU.uPaint.value = v; }, toon: v => { NATU.uToon.value = v; }, plantReady: () => true, throwPod: (from, vel) => throwGrenade(from.clone(), vel.clone(), 'plant'), seed: natSeed, plant: (x, z, kind) => { NAT.have++; const T = natPlant(x, z, kind); return T && T.out; }, kinds: () => NATOUT.map(o => o[0]), objs: () => NATO.list.map(o => ({ kind: o.kind, x: +o.x.toFixed(1), z: +o.z.toFixed(1), k: +o.k.toFixed(2), tree: !!o.tree })), objsPlace: () => natObjsPlace(player), reset: natReset, clear: natClear, top: (x, z) => natTop(x, z), rayHit: (a, b) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = A.distanceTo(B), rc = new THREE.Raycaster(A, B.clone().sub(A).normalize(), 0, d), nat = new Set(); for (const T of NAT.trees) T.g.traverse(o => nat.add(o));
    let best = -1; const ok = i => i.object.isMesh && !i.object.isSkinnedMesh && !nat.has(i.object) && i.object.visible && !(i.object.material && i.object.material.transparent); for (const ch of scene.children) { if (!ch.visible || nat.has(ch)) continue; try { for (const i of rc.intersectObject(ch, true)) if (ok(i)) { if (best < 0 || i.distance < best) best = i.distance; break; } } catch (e) {} } return best; },   /* (tools) is the view blocked? */ cellH: (x, z) => { let h = 0; for (let j = 0; j < 40; j++) if (cellAt(x, j * CELL + CELL / 2, z)) h = (j + 1) * CELL; return h; }, jet: (x, z) => { jetSpawn(new THREE.Vector3(x, 0, z), 0); return JETV.pos.toArray(); }, robot: (x, z) => { addGolem(x, z); return golems.at(-1) && golems.at(-1).pos.toArray(); }, bomb: (p, v) => throwGrenade(new THREE.Vector3(...p), new THREE.Vector3(...v)), pop: (x, y, z) => natPop(new THREE.Vector3(x, y, z)), strg: () => NATB.strg.map(S => ({ kind: S.Tg.kind, t: +S.t.toFixed(1), done: S.done, alive: S.Tg.G ? S.Tg.G.alive : null, tg: [+S.Tg.x.toFixed(1), +S.Tg.z.toFixed(1)], pin: S.pin && [+S.pin.x.toFixed(1), +S.pin.z.toFixed(1)], mesh: S.Tg.G && S.Tg.G.m ? (S.Tg.G.m.updateMatrixWorld(), (v => [+v.x.toFixed(1), +v.z.toFixed(1)])(S.Tg.G.m.getWorldPosition(new THREE.Vector3()))) : null, spot: [+S.T.x.toFixed(1), +S.T.z.toFixed(1)] })),
    treeW: () => NAT.trees.map(T => { const v = T.tree.getWorldPosition(new THREE.Vector3()); return [+v.x.toFixed(1), +v.z.toFixed(1), +T.tree.position.x.toFixed(1), +T.tree.position.z.toFixed(1)]; }), top: natTop, boom: (x, y, z, r = 3) => explode(new THREE.Vector3(x, y, z), r, 2),
    bld: (x, z) => { let best = null, bd = 1e9; for (const c of cells.values()) { if (c.j > 2) continue; const s = structs.get(c.sid); if (!s || s.size < 150) continue; const d = Math.hypot(c.i * CELL - x, c.k * CELL - z); if (d < bd) { bd = d; best = { x: c.i * CELL, z: c.k * CELL, sid: c.sid, n: s.size, d }; } } return best; },
    rays: () => NAT.trees.map(T => ({ k: +T.shafts.material.uniforms.uK.value.toFixed(2), t: +T.t.toFixed(1), y: T.y, top: T.top, ivy: T.ivN })) }; }, 0);
