// ================================================================ THE BLAST, FROM LAYERED BALLS (docs/FX_STYLES.md 8). Colin: "since the effect is made from essentially spheres, we can texture the spheres and layer stuff".
// 03g's idea (balls that swell, a hard noise mask that tears them open, dark violet insides, a twist, light over 1) with many balls instead of one dome:
//   CORE hot, first in, first torn | OUTER 5 lumpy balls thrown outwards, each at its own moment | LATE small ones popping at the rim | SMOKE burnt lumps that rise and stay | SHELL a ball of nothing but twisted strokes of light
//   and in a second mesh SPIKES (the old crown, solid) and CHUNKS (stones that fly, fall and bounce).
// The skin is painted (images/fxsty/balls.ktx2, 8 cells, one a hero style; tools/fxsty/balls.py); each blast carries its own two colours and its cell, so everybody's look lives on the balls.
// TWO draws for all live blasts, ONE shader, always in the scene with count 0 (the loader's warm-up compiles it like 03g's). It draws only: no hit, reach, light power, shake or sound is read or changed here.
const BLS = { on: (() => { try { return localStorage.getItem('jax.blastfx') !== 'ball'; } catch (e) { return true; } })(), NB: 72, NS: 72, live: [], freeze: -1, k: .7, max: 6, tris: 0, err: 0, ok: false,
  cell: { spray: 0, ink: 1, paper: 2, glitch: 3, ember: 4, chrome: 5, junk: 6, saw: 7 } };
{ // one lumpy ball: a unit ball (position) and, for each corner, where it lies on a heap of 12 overlapping balls (aLp), that heap's normal and how far the nearest fold is (aLn.w: 0 = in the fold = ink)
  const rnd = (s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; })(4711), B = [];
  for (let i = 0; i < 12; i++) { const y = 1 - 2 * (i + .5) / 12, a = i * 2.39996 + rnd() * .7, r = Math.sqrt(1 - y * y), big = i % 4 === 0, d = big ? .3 + rnd() * .12 : .56 + rnd() * .22; B.push([Math.cos(a) * r * d, y * d, Math.sin(a) * r * d, big ? .58 + rnd() * .12 : .2 + rnd() * .2]); }
  const src = new THREE.IcosahedronGeometry(1, 8).attributes.position, map = new Map(), P = [], ix = []; for (let i = 0; i < src.count; i++) { const k = [src.getX(i), src.getY(i), src.getZ(i)].map(v => Math.round(v * 1e4)).join(); if (!map.has(k)) { map.set(k, P.length / 3); P.push(src.getX(i), src.getY(i), src.getZ(i)); } ix.push(map.get(k)); }
  const n = P.length / 3, L = new Float32Array(n * 3), N = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; let b1 = .62, b2 = 0, c = null; for (const q of B) { const t = q[0] * x + q[1] * y + q[2] * z, D = q[3] * q[3] - (q[0] * q[0] + q[1] * q[1] + q[2] * q[2] - t * t); if (D < 0) continue; const e = t + Math.sqrt(D); if (e > b1) { b2 = b1; b1 = e; c = q; } else if (e > b2) b2 = e; }
    L.set([x * b1, y * b1, z * b1], i * 3); const nx = x * b1 - (c ? c[0] : 0), ny = y * b1 - (c ? c[1] : 0), nz = z * b1 - (c ? c[2] : 0), l = Math.hypot(nx, ny, nz); N.set([nx / l, ny / l, nz / l, Math.min(1, (b1 - Math.max(b2, .62)) / .16)], i * 4); }
  const ball = new THREE.BufferGeometry(); ball.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); ball.setAttribute('aLp', new THREE.BufferAttribute(L, 3)); ball.setAttribute('aLn', new THREE.BufferAttribute(N, 4)); ball.setIndex(ix);
  // one splinter: two uneven four-sided points, every face with a corner in its middle (aLn.w 1 there, 0 on the edges = ink along every edge). y runs -1..1
  const V = [[0, 1, 0], [.34, -.1, .06], [-.05, .05, .4], [-.42, -.2, -.02], [.08, -.02, -.33], [.06, -1, .05]], F = [[0, 2, 1], [0, 3, 2], [0, 4, 3], [0, 1, 4], [5, 1, 2], [5, 2, 3], [5, 3, 4], [5, 4, 1]], sp = [], sn = [];
  for (const f of F) { const a = f.map(i => new THREE.Vector3(...V[i])), m = a[0].clone().add(a[1]).add(a[2]).divideScalar(3), nn = a[1].clone().sub(a[0]).cross(a[2].clone().sub(a[0])).normalize(); if (nn.dot(m) < 0) nn.negate(); for (let e = 0; e < 3; e++) for (const [q, w] of [[a[e], 0], [a[(e + 1) % 3], 0], [m, 1]]) { sp.push(q.x, q.y, q.z); sn.push(nn.x, nn.y, nn.z, w); } }
  const shard = new THREE.BufferGeometry(); shard.setAttribute('position', new THREE.BufferAttribute(new Float32Array(sp), 3)); shard.setAttribute('aLp', shard.attributes.position); shard.setAttribute('aLn', new THREE.BufferAttribute(new Float32Array(sn), 4));
  const px = new THREE.DataTexture(new Uint8Array([150, 0, 90, 0]), 1, 1); px.needsUpdate = true;   /* until the sheet is in: a plain skin */
  BLS.mat = new THREE.ShaderMaterial({ uniforms: { uMap: { value: px } }, side: THREE.DoubleSide, toneMapped: false, fog: false,
    /* aA: what it is (0 core, 1 outer / late, 2 smoke, 3 shell, 4 splinter), how far torn 0..1, seed, heat 0..1 | aC: first colour, cell | aD: second colour, how lumpy | aPl: the surface it stands on (normal, distance) */
    vertexShader: `attribute vec3 aLp; attribute vec4 aLn, aA, aC, aD, aPl; varying vec3 vO, vN, vW; varying vec4 vA, vC, vD; varying float vR, vH;
      void main() { vA = aA; vC = aC; vD = aD; vec3 p = mix(position * .86, aLp, aD.w), n = normalize(mix(normalize(position), aLn.xyz, aD.w)); vO = p; vR = mix(1., aLn.w, aD.w);
        mat4 M = modelMatrix * instanceMatrix; vec4 w = M * vec4(p, 1.); mat3 m = mat3(M); vN = m * (n / vec3(dot(m[0], m[0]), dot(m[1], m[1]), dot(m[2], m[2]))); vW = w.xyz; vH = dot(w.xyz, aPl.xyz) - aPl.w; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform sampler2D uMap; varying vec3 vO, vN, vW; varying vec4 vA, vC, vD; varying float vR, vH;
      float h3(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float n3(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
        return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y),
                   mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
      vec2 rot(vec2 v, float a) { float c = cos(a), s = sin(a); return vec2(c * v.x - s * v.y, s * v.x + c * v.y); }
      vec4 skin(vec2 p) { vec2 u = abs(fract(rot(p, vA.z * 5.) * .44 + vec2(.71, .37) * vA.z) * 2. - 1.) * .96 + .02; float c = floor(vC.w + .5); return texture2D(uMap, vec2((mod(c, 4.) + u.x) * .25, (floor(c * .25) + u.y) * .5), -.4); }   /* mirrored, so no seam */
      void main() { if (vH < 0.) discard; float K = vA.x, tear = vA.y, sd = vA.z, heat = vA.w; vec3 o = vO, N = normalize(vN), E = normalize(cameraPosition - vW), A = vC.rgb, B = vD.rgb, col, INK = vec3(.012, .005, .02), DK = vec3(.05, .012, .085);
        bool back = dot(N, E) < 0.; float f = abs(dot(N, E));
        if (K > 2.5 && K < 3.5) {   /* SHELL: only twisted strokes, thick in the middle and thin at the ends, never a whole ball */
          vec3 q = normalize(o); float a = atan(q.z, q.x) / 6.2832, y = q.y, tw = a * 4. + y * (1.5 + tear * 2.) + sd, id = floor(tw), s = fract(tw), g = n3(vec3(id * 3.1 + sd, y * 2.2, a * 3.)), w = (.12 + .3 * h3(vec3(id, sd, 1.))) * smoothstep(.98, .2, abs(y)) * smoothstep(.0, .3, g + .02 - tear * 1.05);
          float br = n3(vec3(a * 9., s * 34., id)) * .9 * smoothstep(.45, .8, g + tear * .5); if (abs(s - .5) > w * .5 || br > .42 || w < .02) discard; col = mix(B * 1.15, vec3(1.5), step(abs(s - .5), w * .22)); if (back) col = A * .8; gl_FragColor = vec4(col, 1.); }
        else {
        vec3 w = pow(abs(normalize(o)), vec3(6.)); w /= w.x + w.y + w.z; vec4 t = skin(o.zy) * w.x + skin(o.xz) * w.y + skin(o.xy) * w.z;   /* the painted skin */
        vec3 q = o; q.xz = rot(q.xz, q.y * q.y * (1. + tear * 3.)); vec3 c = q * (K > .5 && K < 1.5 ? 1.75 : 2.1) + sd * 13.; c += (n3(c * 2.2) - .5) * .6;
        float m = clamp((n3(c) - .5) * 1.7 + .5, 0., 1.) * .8 + (1. - t.r) * .1 + .1 - tear * 1.12;   /* 03g's hard mask, its threshold rises; the dark strokes of the painting hold longest */
        if (K < 3.5 && m < 0. && tear > .001) discard;
        vec3 paint = mix(A, B, smoothstep(.35, .65, t.g)); float l = dot(N, normalize(vec3(.35, .85, .4))) * .5 + .5 + (t.r - .5) * .3, v = t.r;
        float tone = l < .42 ? .42 : l < .74 ? .85 : 1.25;   /* three flat tones */
        v = clamp(v + (l > .86 ? .12 : 0.) + heat * .42, 0., 1.); vec3 lit = v < .3 ? mix(INK, paint * .3, v / .3) : v < .62 ? mix(paint * .3, paint, (v - .3) / .32) : mix(paint, vec3(1.15), smoothstep(.72, .98, v)); lit *= tone * (1.1 + heat * .7);
        float burnt = K > 1.5 && K < 2.5 ? 1. : smoothstep(.34, .3, m - .1) * step(.02, tear) * (1. - heat); vec3 soot = mix(INK, mix(vec3(.1, .07, .13), A, .12), smoothstep(.25, .75, t.b)) * tone + A * smoothstep(.25, .8, t.a) * (.35 + heat * .9);
        col = mix(lit, soot, burnt); float fr = abs(m - .24); if (K < 1.5 && tear > .02 && heat < .8 && fr < .03) col = mix(B, vec3(1.), .12) * 1.2;   /* the line of fire that eats the paint */
        if (vR < (K > 3.5 ? .1 : .17 + (t.r - .5) * .12)) col = mix(INK, A * .5, heat);                    /* ink in the folds */
        if (f < (K < .5 ? .16 : .3) + (t.r - .5) * .16) col = mix(INK, B * 1.4, K < .5 ? 1. : 0.);         /* ink round the edge, thick and thin */
        if (K < 3.5 && tear > .001 && m < .045) col = K > 1.5 ? A * .55 : mix(B, vec3(1.), .3) * 1.3;     /* the torn edge glows */
        if (back && K < 3.5) col = DK * (1. + t.r * 1.5) + A * t.a * .7;                                   /* the dark inside, embers in it */
        gl_FragColor = vec4(col, 1.); }
        #include <colorspace_fragment>
      }` });
  const mesh = (g, n, name) => { for (const k of ['aA', 'aC', 'aD', 'aPl']) { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); } const m = new THREE.InstancedMesh(g, BLS.mat, n); m.name = name; m.count = 0; m.frustumCulled = false; m.castShadow = m.receiveShadow = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.userData.noLook = m.userData.noPaint = m.userData.noSize = 1; scene.add(m); return m; };
  BLS.balls = mesh(ball, BLS.NB, 'blast balls'); BLS.shards = mesh(shard, BLS.NS, 'blast splinters'); BLS.tris = ix.length / 3; }
// ---------------------------------------------------------------- one blast. o = { p, n (the surface it sits on), R, h (its height over that surface; big = in the air), A, B (two colours as light, 0..1), cell, k: 1 = a whole one, .5 = a small one }
const _blM = new THREE.Matrix4(), _blP = new THREE.Vector3(), _blS = new THREE.Vector3(), _blQ = new THREE.Quaternion(), _blD = new THREE.Vector3(), _blY = new THREE.Vector3(0, 1, 0);
const blsEase = x => { x = Math.min(1, Math.max(0, x)); return 1 - (1 - x) ** 3; }, blsRamp = (a, b, x) => Math.min(1, Math.max(0, (x - a) / (b - a)));
function blsBoom(o) { const S = o.R * BLS.k, n = o.n.clone().normalize(), air = o.h > S * 1.1, k = o.k || 1, busy = BLS.live.length, t1 = new THREE.Vector3(Math.abs(n.y) < .9 ? 0 : 1, Math.abs(n.y) < .9 ? 1 : 0, 0).cross(n).normalize(), t2 = n.clone().cross(t1), r = (a, b) => a + Math.random() * (b - a), B = [], C = [];
  const dir = (a, e) => new THREE.Vector3().addScaledVector(t1, Math.cos(a) * Math.cos(e)).addScaledVector(t2, Math.sin(a) * Math.cos(e)).addScaledVector(n, Math.sin(e)), spin = () => new THREE.Quaternion().setFromEuler(new THREE.Euler(r(0, 6.28), r(0, 6.28), r(0, 6.28)));
  const ball = (K, d, d0, d1, s, t0, t, tear, end, x) => B.push(Object.assign({ K, d, d0: d0 * S, d1: d1 * S, s: s * S, t0, grow: t, tear, end, q: spin(), ax: dir(r(0, 6.28), r(-1, 1)), w: r(-1.6, 1.6), sd: r(0, 9), rise: 0, sq: r(.86, 1.12) }, x));
  const a0 = r(0, 6.28), lo = air ? -1.1 : .12, few = k < .8 || busy > 2, nO = few ? 3 : 5;
  ball(0, n, air ? 0 : .2, air ? 0 : .42, .6, 0, .1, .1, .4, { lump: .9 });
  for (let i = 0; i < nO; i++) { const big = i === 0, a = a0 + i / nO * 6.283 + r(-.35, .35); ball(1, dir(a, air ? r(lo, 1.1) : big ? r(.7, 1.1) : r(.12, .75)), .15, big ? r(.75, .95) : r(.8, 1.3), big ? r(.58, .68) : i % 2 ? r(.3, .4) : r(.44, .58), .015 + i * .022 + r(0, .02), r(.13, .2), r(.16, .32), r(.6, .92), { lump: 1, rise: r(.1, .5) }); }
  if (!few) for (let i = 0; i < 4; i++) ball(1, dir(r(0, 6.28), r(lo, 1)), .8, r(1.05, 1.4), r(.15, .28), .14 + i * .06 + r(0, .03), .09, .12, .36, { lump: 1, rise: .3 });
  if (busy < 4) for (let i = 0; i < (few ? 1 : 4); i++) ball(2, dir(a0 + 1 + i * 1.7 + r(-.4, .4), r(lo, .9)), .35, r(.55, .95), r(.3, .48), .16 + i * .05, r(.3, .45), r(.4, .6), r(1.1, 1.6), { lump: 1, rise: r(.7, 1.2) });
  ball(3, n, 0, air ? 0 : .3, 1.7, .01, .2, .06, .4, { lump: 0, w: 5 });
  const nS = few ? 5 : 9, nC = few ? 4 : 9; for (let i = 0; i < nS; i++) C.push({ K: 4, spike: 1, d: dir(a0 + i / nS * 6.283 + r(-.3, .3), air ? r(-1.2, 1.2) : r(.1, 1.1)), L: r(1.1, 1.9) * S, s: r(.2, .34) * S, t0: r(0, .03), end: r(.3, .46), sd: r(0, 9) });
  for (let i = 0; i < nC; i++) { const d = dir(r(0, 6.28), r(lo, 1.2)); C.push({ K: 4, d, v: d.clone().multiplyScalar(r(5, 10) * Math.sqrt(k)), p: o.p.clone().addScaledVector(d, .2 * S), s: r(.12, .24) * S, t0: 0, end: r(.9, 1.5), q: spin(), ax: dir(r(0, 6.28), r(-1, 1)), w: r(-14, 14), sd: r(0, 9), t: 0 }); }
  while (BLS.live.length >= BLS.max) BLS.live.shift(); const E = { p: o.p.clone(), n, S, t: 0, A: o.A, B: o.B, cell: o.cell | 0, pd: air ? -1e6 : n.dot(o.p) - o.h, up: gravDir(new THREE.Vector3(0, 1, 0)), balls: B, bits: C }; BLS.live.push(E); return E; }
function blsPut(m, k, b, E, tear, heat, lump) { const g = m.geometry.attributes, i = k * 4; m.setMatrixAt(k, _blM.compose(_blP, _blQ, _blS)); g.aA.array[i] = b.K; g.aA.array[i + 1] = tear; g.aA.array[i + 2] = b.sd; g.aA.array[i + 3] = heat; g.aC.array.set(E.A, i); g.aC.array[i + 3] = E.cell; g.aD.array.set(E.B, i); g.aD.array[i + 3] = lump; g.aPl.array[i] = E.n.x; g.aPl.array[i + 1] = E.n.y; g.aPl.array[i + 2] = E.n.z; g.aPl.array[i + 3] = E.pd; }
function blsTick(dt) { const L = BLS.live; if (!L.length && !BLS.balls.count && !BLS.shards.count) return; let kb = 0, ks = 0; const fz = BLS.freeze >= 0;
  for (let i = L.length - 1; i >= 0; i--) { L[i].t = fz ? BLS.freeze : L[i].t + dt; if (L[i].t > 1.7 && !fz) L.splice(i, 1); }
  for (const E of L) { const t = E.t;
    for (const b of E.balls) { const u = t - b.t0; if (u <= 0 || u >= b.end || kb >= BLS.NB) continue; const g = blsEase(u / b.grow), T = blsRamp(b.tear, b.end, u), over = 1 + .12 * Math.sin(Math.min(1, u / (b.grow * 1.8)) * 3.1416), s = b.s * g * over * (b.K === 2 ? 1 + .25 * u : 1 - .22 * T);
      _blP.copy(E.p).addScaledVector(b.d, b.d0 + (b.d1 - b.d0) * blsEase(u / (b.grow * 2.4))).addScaledVector(E.up, b.rise * u * (b.K === 2 ? 1 : .8)); _blQ.setFromAxisAngle(b.ax, b.w * u).multiply(b.q); if (b.K === 3) _blQ.setFromAxisAngle(E.n, b.w * u).multiply(_blQ2(E.n)); _blS.set(s, s * b.sq, s);
      blsPut(BLS.balls, kb++, b, E, T, b.K === 0 ? 1 - .5 * T : b.K === 2 ? .8 * (1 - blsRamp(0, .5, u)) : (1 - blsRamp(.02, .24, u)), b.lump * blsRamp(-.06, b.grow * .7, u)); }
    for (const c of E.bits) { const u = t - c.t0; if (u <= 0 || u >= c.end || ks >= BLS.NS) continue;
      if (c.spike) { const g = blsEase(u / .1), T = blsRamp(.45, 1, u / c.end), l = c.L * g * (1 - T) * .5; _blP.copy(E.p).addScaledVector(c.d, c.L * (.32 + .55 * g * .5 + .4 * T)); _blQ.setFromUnitVectors(_blY, c.d); _blS.set(c.s * (1 - T * .7), l, c.s * (1 - T * .7)); blsPut(BLS.shards, ks++, c, E, 0, 1 - blsRamp(.03, .25, u), 0); }
      else { let d = fz ? u - c.t : dt; if (d < 0) { d = 0; } c.t += d; for (; d > 0; d -= .03) { const e = Math.min(d, .03); c.v.addScaledVector(E.up, -17 * e); c.p.addScaledVector(c.v, e); const h = E.n.dot(c.p) - E.pd - c.s * .5; if (h < 0) { c.p.addScaledVector(E.n, -h); const vn = c.v.dot(E.n); if (vn < 0) { c.v.addScaledVector(E.n, -1.45 * vn).multiplyScalar(.6); c.w *= .6; } } }
        const s = c.s * (1 - blsRamp(.7, 1, u / c.end)); _blP.copy(c.p); _blQ.setFromAxisAngle(c.ax, c.w * u).multiply(c.q); _blS.set(s * (1 + c.sd % 1), s * (.7 + c.sd * .37 % .6), s * (1 + c.sd * .71 % 1)); blsPut(BLS.shards, ks++, c, E, 0, .7 * (1 - blsRamp(.1, .6, u)), 0); } } }
  for (const [m, k] of [[BLS.balls, kb], [BLS.shards, ks]]) { m.count = k; if (!k) continue; const g = m.geometry.attributes; for (const a of [m.instanceMatrix, g.aA, g.aC, g.aD, g.aPl]) { a.clearUpdateRanges(); a.addUpdateRange(0, k * a.itemSize); a.needsUpdate = true; } } }
const _blQt = new THREE.Quaternion(); function _blQ2(n) { return _blQt.setFromUnitVectors(_blY, n); }
/* the painted sheet: a moment after the game is up, never at boot; without it (a phone that can't read KTX2) the balls keep a plain skin */
function blsSheet() { if (BLS.asked) return; BLS.asked = 1; ktx2L.load('./images/fxsty/balls.ktx2?v=' + BUILD, t => { t.colorSpace = THREE.NoColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 2; try { renderer.initTexture(t); } catch (e) {} BLS.mat.uniforms.uMap.value = t; BLS.ok = true; }, undefined, e => { BLS.err++; console.warn('[blast balls] sheet', e); }); }
