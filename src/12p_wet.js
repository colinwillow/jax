// ================================================================ WET + PUDDLES (Colin, Dec 18, on the rain: "why not try it"). Two layers on the weather (10b):
//  * WET SHEEN on every hero (07 patches each hero material once at load, wetPatch): a shared wetness WET.k builds over ~6 s while it rains on her (not under
//    cover: the rain map / wxTop over her head) and dries over ~8 s under cover / when the rain stops. Wet = a darker albedo, a lower roughness (the env +
//    neon catch on her), a thin cool rim; strongest on the surfaces facing UP (head, shoulders, tops of the arms: world up . normal). The look / toon / hue
//    patches stay on top (it only changes the material inputs before the lights).
//  * PUDDLES: shallow irregular puddles on open flat ground round her (a world-hashed grid of spots: none under a roof / on a block / a box), ONE instanced
//    draw. Their face is a FAKE REFLECTION: the view ray reflected off the ground into a night sky with neon bands (pink / cyan / violet, by the reflected
//    heading), a fresnel, blurred at the edges, bent by RIPPLE normals from the SAME drops the rain lands there (10b calls wetLand per landing) + her steps.
//    Running through one throws splash flecks + droplets. They fade with the ground's wetness (WXC.wet): gone when the weather is CLEAR.
// Perf LOOK: WET SHEEN ON / OFF, RAIN STREAKS ON / OFF (2196: rivulets down her sides, a few ALU, needs the sheen on), PUDDLES OFF / FEW (default) / MANY. Budget: puddles 1 draw (<= 24 quads), the sheen 0 draws (a few ALU in her shader).
const WET = { on: (() => { try { return localStorage.getItem('jax.wetSheen') !== 'OFF'; } catch (e) { return true; } })(), k: 0, under: false,
  pud: (() => { try { const v = localStorage.getItem('jax.puddles'); return v === 'OFF' || v === 'MANY' ? v : 'FEW'; } catch (e) { return 'FEW'; } })(),
  U: { uWet: { value: 0 }, uWetT: { value: 0 }, uStreak: { value: 1 } }, streak: (() => { try { return localStorage.getItem('jax.rainStreaks') !== 'OFF'; } catch (e) { return true; } })(), N: 32, list: [], at: new THREE.Vector3(1e9, 0, 1e9), rip: Array.from({ length: 24 }, () => new THREE.Vector4(0, 0, -99, 0)), ri: 0, stepT: 0, n: { rip: 0, steps: 0 } };
/* metres per model unit, per hero material: a skinned body's units are whatever its armature scale makes them (her bones carry the .01), so it is MEASURED once a model
   shows up (wetScale: the posed skinned box in the world / the raw geometry box) */
const WETS = new WeakMap(); function wetS(m, a) { let u = WETS.get(m); if (!u) { u = { s: { value: 1 }, a: { value: new THREE.Matrix3() } }; WETS.set(m, u); } return a ? u.a : u.s; }
function wetScale(root) { const v = new THREE.Vector3(), w = new THREE.Vector3(); root.updateMatrixWorld(true);
  root.traverse(o => { if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return; const ms = [].concat(o.material).filter(m => m && WETS.has(m)); if (!ms.length) return;
    try { const P = o.geometry.attributes.position, n = P.count, ix = [[0, 0], [0, 0], [0, 0]];   /* per local axis: the vertices at its min / max */
      for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) { const c = P.getComponent(i, a); if (c < P.getComponent(ix[a][0], a)) ix[a][0] = i; if (c > P.getComponent(ix[a][1], a)) ix[a][1] = i; }
      const wp = i => { v.fromBufferAttribute(P, i); if (o.isSkinnedMesh) o.applyBoneTransform(i, v); return v.applyMatrix4(o.matrixWorld).clone(); };
      let best = 1, bd = 0, sg = 1, k = 1; for (let a = 0; a < 3; a++) { const lo = wp(ix[a][0]), hi = wp(ix[a][1]), ext = P.getComponent(ix[a][1], a) - P.getComponent(ix[a][0], a); if (ext < 1e-9) continue;
        const dy = (hi.y - lo.y) / ext; if (Math.abs(dy) > Math.abs(bd)) { bd = dy; best = a; sg = Math.sign(dy) || 1; k = hi.distanceTo(lo) / ext; } }
      const up = [0, 0, 0]; up[best] = sg; const o1 = [0, 0, 0], o2 = [0, 0, 0]; o1[(best + 1) % 3] = 1; o2[(best + 2) % 3] = 1;
      for (const m of ms) { wetS(m).value = k; wetS(m, 1).value.set(...o1, ...up, ...o2); } } catch (e) {} }); }
function wetPatch(m) { if (!m || !m.isMeshStandardMaterial || m.userData.wetP) return; m.userData.wetP = 1; wetS(m); const prev = m.onBeforeCompile, pk = m.customProgramCacheKey;
  m.onBeforeCompile = function (sh, r) { if (prev) prev.call(this, sh, r); sh.uniforms.uWet = WET.U.uWet; sh.uniforms.uWetT = WET.U.uWetT; sh.uniforms.uStreak = WET.U.uStreak; sh.uniforms.uWetS = wetS(this); sh.uniforms.uWetA = wetS(this, 1);
    if (sh.fragmentShader.indexOf('#include <lights_physical_fragment>') < 0 || sh.vertexShader.indexOf('#include <begin_vertex>') < 0) return;
    /* (2196) RAIN STREAKS: the body-local position in metres (her bind pose, so a streak stays ON her as she moves; uWetS = metres per model unit, uWetA turns the model's axes so .y is her UP: both measured by wetScale) */
    sh.vertexShader = 'uniform float uWetS; uniform mat3 uWetA; varying vec3 vWetP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vWetP = uWetA * position * uWetS;');
    sh.fragmentShader = 'uniform float uWet, uWetT, uStreak; varying vec3 vWetP;\n' + sh.fragmentShader.replace('#include <lights_physical_fragment>', `if (uWet > .001) {
      vec3 wUp = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz); float wTop = smoothstep(.15, .9, dot(normal, wUp)), wk = uWet * (.35 + .65 * wTop);
      diffuseColor.rgb *= 1. - .34 * wk; roughnessFactor = mix(roughnessFactor, .14, wk * .9);
      float wRim = pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 3.); totalEmissiveRadiance += vec3(.55, .7, .95) * (wRim * .45 + wTop * .07) * wk;
      if (uStreak > .5) {   // RAIN STREAKS (2196): thin rivulets running DOWN her sides, each column its own pace, a bead at the head, the tail thinning above it
        float cx = (vWetP.x + vWetP.z * .83) * 13., col = floor(cx), fx = fract(cx), r1 = fract(sin(col * 12.9898) * 43758.5453), r2 = fract(sin(col * 78.233) * 12543.17);
        float v = vWetP.y * (1.6 + r2) + uWetT * (.22 + .4 * r1) + r2 * 7., cyc = floor(v), f = fract(v), on = step(.62, fract(sin(col * 3.17 + cyc * 9.71) * 9137.3)), aa = clamp(fwidth(cx) * 1.2, .02, .45);
        float tail = smoothstep(0., .015, f) * (1. - smoothstep(.04, .42, f)), w = .17 * (1. - .5 * smoothstep(0., .4, f)), line = (1. - smoothstep(w * .5, w * .5 + aa, abs(fx - .5))) * (.55 + .45 * smoothstep(.45, .1, aa));
        float bead = smoothstep(.05, .0, abs(f - .02)) * (1. - smoothstep(.12, .12 + aa, abs(fx - .5))), side = 1. - smoothstep(.55, .85, abs(dot(normal, wUp)));
        float st = clamp(max(line * tail, bead * 1.3), 0., 1.) * on * side * uWet;
        diffuseColor.rgb *= 1. - .3 * st; roughnessFactor = mix(roughnessFactor, .04, st); totalEmissiveRadiance += vec3(.62, .8, 1.) * st * (.1 + .4 * wRim + .3 * bead); } }   // WET (12p)
    #include <lights_physical_fragment>`); };
  m.customProgramCacheKey = function () { return (pk ? pk.call(this) : '') + '|wet2'; }; m.needsUpdate = true; }
// ---- the puddles
const wetPud = (() => { const N = WET.N, g = new THREE.InstancedBufferGeometry(), P = new THREE.PlaneGeometry(1, 1); P.rotateX(-Math.PI / 2); g.index = P.index; g.setAttribute('position', P.attributes.position); g.setAttribute('uv', P.attributes.uv);
  const a = new Float32Array(N * 4); const A = new THREE.InstancedBufferAttribute(a, 4); A.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aP', A); g.instanceCount = 0;   /* x, y, z, size */
  const Q = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); Q.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aQ', Q);   /* (2204) its long axis (tx, tz) + length + width: a GUTTER puddle is a long strip along the kerb */
  const U = { uK: { value: 0 }, uT: { value: 0 }, uNight: { value: 0 }, uRip: { value: WET.rip } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6,
    vertexShader: `attribute vec4 aP, aQ; varying vec2 vL; varying vec3 vW; varying float vS, vSeed, vK;
      void main() { vL = uv * 2. - 1.; vS = abs(aP.w); vSeed = fract(aP.x * .137 + aP.z * .291); vec2 o = aQ.xy * position.x * aQ.z + vec2(-aQ.y, aQ.x) * position.z * aQ.w; vec3 w = vec3(aP.x + o.x, aP.y + .015, aP.z + o.y); vK = aP.w == 0. ? -9. : dot(o, -aP.w * vec2(-aQ.y, aQ.x)) / (aQ.w * .5);   /* (2204) a gutter's across coordinate, 1 = the far edge on the kerb side */ vW = w; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
    fragmentShader: `uniform float uK, uT, uNight; uniform vec4 uRip[24]; varying vec2 vL; varying vec3 vW; varying float vS, vSeed, vK;
      float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
      void main() { float r = length(vL); float edge = r + (vn(vL * 2.3 + vSeed * 17.) - .5) * .55 + (vn(vL * 5.1 + vSeed * 9.) - .5) * .18; float mask = 1. - smoothstep(.62, .86, edge); if (mask < .01) discard;
        // ripples: rings from the drops that landed here (x, z, t) + her steps (w = strength)
        vec2 n = vec2(0.); for (int i = 0; i < 24; i++) { vec4 q = uRip[i]; float age = uT - q.z; if (age < 0. || age > 1.1) continue; vec2 d = vW.xz - q.xy; float dl = length(d) + 1e-4, rr = age * .55 * (1. + q.w);
          float ring = exp(-pow((dl - rr) * 14., 2.)) * (1. - age / 1.1) * (.6 + q.w); n += d / dl * ring * sin((dl - rr) * 40.) * .5; }
        vec3 V = normalize(vW - cameraPosition); vec3 R = reflect(V, normalize(vec3(n.x, 1., n.y)));
        float az = atan(R.x, R.z), el = clamp(R.y, 0., 1.);
        vec3 sky = mix(vec3(.16, .14, .24), vec3(.05, .05, .09), el) * (1. - uNight * .4) + mix(vec3(.25, .3, .38), vec3(0.), uNight) * (1. - el);
        float b1 = smoothstep(.55, .95, vn(vec2(az * 6., 1.3))) * smoothstep(.6, .05, el), b2 = smoothstep(.6, .95, vn(vec2(az * 9. + 4., 2.7))) * smoothstep(.5, .02, el);   /* the city's neon, low on the horizon */
        vec3 neon = vec3(1., .25, .8) * b1 * 2.2 + vec3(.2, .95, 1.) * b2 * 2. + vec3(.6, .4, 1.) * smoothstep(.9, 1., vn(vec2(az * 3. + 9., .5))) * .6 * (1. - el);
        float fres = .45 + .55 * pow(1. - abs(V.y), 2.);
        vec3 c = (sky + neon * (.6 + .4 * uNight)) * fres;
        float gk = 0.; if (vK > -8.) { float k = vK + n.x * 1.6 + n.y * 1.6 + (vn(vW.xz * 3.) - .5) * .25; gk = exp(-pow((k - .62) * 3.2, 2.)) + .35 * exp(-pow((k - .2) * 1.6, 2.));   /* the KERB's cyan lip mirrored in the gutter water, broken by the ripples */
          c += vec3(.2, .9, 1.) * gk * (.55 + .7 * fres) + vec3(.06, .07, .1); }
        c += vec3(.12, .14, .2) * (1. - mask) * 0.; gl_FragColor = vec4(c, mask * uK * (.7 + .25 * fres + .2 * gk)); }` }));
  m.frustumCulled = false; m.renderOrder = 4; m.visible = false; m.name = 'wet puddles'; scene.add(m); return m; })();
function wetSpot(cx, cz, dens) { const h = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7 + 7.3) * 43758.5453; return s - Math.floor(s); }; if (h(cx, cz) > dens) return null;
  return { x: (cx + .2 + h(cz, cx) * .6) * 6, z: (cz + .2 + h(cx + 3, cz) * .6) * 6, s: 1.1 + h(cz + 1, cx + 2) * 1.6 }; }
function wetPlace(P) { const dens = WET.pud === 'MANY' ? .34 : .14, L = WET.list; L.length = 0; const c = 6, cx0 = Math.floor(P.x / c), cz0 = Math.floor(P.z / c);
  for (let a = -5; a <= 5 && L.length < WET.N - 10; a++) for (let b = -5; b <= 5 && L.length < WET.N - 10; b++) { const s = wetSpot(cx0 + a, cz0 + b, dens); if (!s) continue; if (Math.hypot(s.x - P.x, s.z - P.z) > 30) continue;
    let ok = true, y = 0; try { for (const [dx, dz] of [[0, 0], [s.s * .8, 0], [-s.s * .8, 0], [0, s.s * .8], [0, -s.s * .8]]) { const t = wxTop(s.x + dx, s.z + dz, 30); if (!Number.isFinite(t) || t > .35) { ok = false; break; } y = Math.max(y, t); } } catch (e) { ok = false; }   /* open, flat, low ground only */
    if (ok) L.push({ x: s.x, y, z: s.z, s: s.s, tx: 1, tz: 0, L: s.s, W: s.s }); }
  wetGutterPlace(P, L);
  const a = wetPud.geometry.attributes.aP.array, aq = wetPud.geometry.attributes.aQ.array; L.forEach((q, i) => { a.set([q.x, q.y, q.z, q.gut ? q.sg : 0], i * 4); aq.set([q.tx, q.tz, q.L, q.W], i * 4); }); wetPud.geometry.attributes.aQ.needsUpdate = true; wetPud.geometry.instanceCount = L.length; wetPud.geometry.attributes.aP.needsUpdate = true; WET.at.set(P.x, 0, P.z); }
function wetIn(x, z) { for (const q of WET.list) { const dx = x - q.x, dz = z - q.z, u = (dx * q.tx + dz * q.tz) / q.L, v = (dz * q.tx - dx * q.tz) / q.W; if (u * u + v * v < .45) return q; } return null; }
/* (2204) GUTTER PUDDLES (Colin's leftover: "puddles in the real street gutters"): the road meshes the street builder already made (01 SURFM, surf 'asphalt') are
   read once each: their OUTER edges (a triangle edge no other triangle shares, the short .5 m steps along a street's side) ARE the gutter, the kerb right there.
   Nothing in the city is changed: this only reads its geometry. Long strips hug the kerb (their kerb half runs under the sidewalk slab), the same draw. */
const GUT = { seen: new WeakSet(), cell: new Map(), c: 6, n: 0, ms: 0 };
function wetGutters() { if (typeof SURFM === 'undefined') return; const t0 = performance.now(), v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  for (const m of SURFM) { if (GUT.seen.has(m) || m.userData.surf !== 'asphalt' || !m.geometry || !m.parent) continue; GUT.seen.add(m); m.updateMatrixWorld(true);
    const P = m.geometry.attributes.position, idx = m.geometry.index, nt = (idx ? idx.count : P.count) / 3, E = new Map(), W = [], key = i => { const o = i * 3; return Math.round(W[o] * 50) + ',' + Math.round(W[o + 2] * 50) + ',' + Math.round(W[o + 1] * 50); };
    for (let i = 0; i < P.count; i++) { v[0].fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); W.push(v[0].x, v[0].y, v[0].z); }
    const K = []; for (let i = 0; i < P.count; i++) K.push(key(i));
    for (let t = 0; t < nt; t++) { const ii = [0, 1, 2].map(k => idx ? idx.getX(t * 3 + k) : t * 3 + k); for (let e = 0; e < 3; e++) { const a = ii[e], b = ii[(e + 1) % 3], c = ii[(e + 2) % 3], ka = K[a], kb = K[b], k = ka < kb ? ka + '|' + kb : kb + '|' + ka, r = E.get(k); if (r) r.n++; else E.set(k, { n: 1, a, b, c }); } }
    for (const e of E.values()) { if (e.n !== 1) continue; const ax = W[e.a * 3], az = W[e.a * 3 + 2], bx = W[e.b * 3], bz = W[e.b * 3 + 2], len = Math.hypot(bx - ax, bz - az); if (len < .05 || len > 1.2) continue;
      const tx = (bx - ax) / len, tz = (bz - az) / len, mx = (ax + bx) / 2, mz = (az + bz) / 2, y = (W[e.a * 3 + 1] + W[e.b * 3 + 1]) / 2; if (y > .35) continue;
      let nx = -tz, nz = tx; if ((W[e.c * 3] - mx) * nx + (W[e.c * 3 + 2] - mz) * nz < 0) { nx = -nx; nz = -nz; }   /* inward: toward the road */
      const ck = Math.floor(mx / GUT.c) + ',' + Math.floor(mz / GUT.c); let C = GUT.cell.get(ck); if (!C) GUT.cell.set(ck, C = []); C.push({ x: mx, y, z: mz, tx, tz, nx, nz }); GUT.n++; } }
  GUT.ms += performance.now() - t0; }
function wetGutterPlace(P, L) { wetGutters(); if (!GUT.n) return; const dens = WET.pud === 'MANY' ? .5 : .26, h = (a, b) => { const s = Math.sin(a * 91.7 + b * 213.3 + 1.9) * 43758.5453; return s - Math.floor(s); }, cx0 = Math.floor(P.x / GUT.c), cz0 = Math.floor(P.z / GUT.c), G = [];
  for (let a = -5; a <= 5; a++) for (let b = -5; b <= 5; b++) { const C = GUT.cell.get((cx0 + a) + ',' + (cz0 + b)); if (C) for (const g of C) G.push(g); }
  G.sort((p, q) => Math.hypot(p.x - P.x, p.z - P.z) - Math.hypot(q.x - P.x, q.z - P.z)); const took = [];
  for (const g of G) { if (L.length >= WET.N) break; if (Math.hypot(g.x - P.x, g.z - P.z) > 30) break; const gx = Math.round(g.x / 3.5), gz = Math.round(g.z / 3.5); if (h(gx, gz) > dens) continue;   /* a hashed few, every 3.5 m of kerb at most */
    if (took.some(t => Math.hypot(t.x - g.x, t.z - g.z) < 3.6)) continue; const r = h(gz + 2, gx + 5), Lg = 1.7 + r * 2.4, Wg = .55 + h(gx + 7, gz) * .4, x = g.x + g.nx * Wg * .3, z = g.z + g.nz * Wg * .3;
    let ok = true; try { const t = wxTop(x, z, 30); ok = Number.isFinite(t) && t <= .35; } catch (e) { ok = false; } if (!ok) continue;   /* not under a roof / a box */
    took.push(g); L.push({ x, y: g.y, z, s: Wg, tx: g.tx, tz: g.tz, nx: g.nx, nz: g.nz, L: Lg, W: Wg, gut: 1, sg: g.nx * -g.tz + g.nz * g.tx >= 0 ? 1 : -1 });   /* sg: n = sg * perp(t) */ } }
function wetRipple(x, z, t, w = 0) { const R = WET.rip[WET.ri]; WET.ri = (WET.ri + 1) % WET.rip.length; R.set(x, z, t, w); WET.n.rip++; }
function wetLand(x, y, z, t) { if (!wetPud.visible || y > .5) return; if (wetIn(x, z)) wetRipple(x, z, t, 0); }   /* (10b) a drop landed: a ring if it landed in a puddle */
// ---- the tick (10b's weather tick calls it)
function wetTick(dt) { const P = typeof player !== 'undefined' ? player : null; if (!P) return; const raining = WXC.k > .3 && WXC.mode !== 'CLEAR';
  // under cover? the rain map / a column test over her head
  let cov = false; if (raining && GF.kind === 'flat' && !GF.local) { try { const t = wxTop(P.pos.x, P.pos.z, P.pos.y + 14); cov = !Number.isFinite(t) || t > P.pos.y + 1.9; } catch (e) {} }
  WET.under = cov; const want = raining && !cov ? 1 : 0; WET.k = want > WET.k ? Math.min(1, WET.k + dt / 6) : Math.max(0, WET.k - dt / 8);
  try { const R = typeof RECS !== 'undefined' && typeof charId !== 'undefined' ? RECS[charId] : null; if (R && R.scene && R.scene !== WET.mdl && WET.k > 0) { WET.mdl = R.scene; wetScale(R.scene); } } catch (e) {}   /* (2196) the streaks' scale, once per hero */
  WET.U.uWet.value = WET.on ? WET.k * WXC.k : 0; WET.U.uWetT.value += dt; WET.U.uStreak.value = WET.streak ? 1 : 0;
  // puddles
  const show = WET.pud !== 'OFF' && WXC.wet > .02 && GF.kind === 'flat' && !GF.local && !selecting; wetPud.visible = show; if (!show) return;
  if (Math.hypot(P.pos.x - WET.at.x, P.pos.z - WET.at.z) > 4) wetPlace(P.pos);
  const U = wetPud.material.uniforms; U.uK.value = Math.min(1, WXC.wet * 1.2); U.uT.value = WXC.t; U.uNight.value = TIME.f;
  // her steps: running through one throws water
  const sp = Math.hypot(P.vel.x, P.vel.z); if (P.grounded && sp > 2.5 && P.pos.y < .5) { const q = wetIn(P.pos.x, P.pos.z); if (q && (WET.stepT -= dt) <= 0) { WET.stepT = Math.max(.12, .5 - sp * .03); WET.n.steps++;
      wetRipple(P.pos.x, P.pos.z, WXC.t, .8); const k = Math.min(1, sp / 10);
      for (let i = 0; i < 5 + Math.round(5 * k); i++) puff(new THREE.Vector3(P.pos.x + rand(-.2, .2), .05, P.pos.z + rand(-.2, .2)), new THREE.Vector3(rand(-1.2, 1.2) + P.vel.x * .15, rand(1.6, 3.4) * (.6 + k), rand(-1.2, 1.2) + P.vel.z * .15), rand(.3, .5), .06, .02, facH(0xcfe8ff), facH(0x6a90b0), true, .7, .6, -6);
      try { if (Math.random() < .5) sfxSet('land', .18 + .2 * k, 1.6, 1.9); } catch (e) {} } } }
setTimeout(() => { if (typeof perfRow !== 'function') return;
  const a = document.createElement('button'), la = () => a.textContent = 'WET SHEEN: ' + (WET.on ? 'ON (heroes get wet in the rain, dry under cover)' : 'OFF'); la();
  a.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); WET.on = !WET.on; try { localStorage.setItem('jax.wetSheen', WET.on ? 'ON' : 'OFF'); } catch (er) {} la(); }); perfRow('LOOK', a);
  const b = document.createElement('button'), lb = () => b.textContent = 'PUDDLES: ' + WET.pud + (WET.pud === 'OFF' ? '' : ' (reflect the neon, ripple with the drops, splash when she runs)'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); WET.pud = WET.pud === 'FEW' ? 'MANY' : WET.pud === 'MANY' ? 'OFF' : 'FEW'; try { localStorage.setItem('jax.puddles', WET.pud); } catch (er) {} WET.at.set(1e9, 0, 1e9); lb(); }); perfRow('LOOK', b);
  const c = document.createElement('button'), lc = () => c.textContent = 'RAIN STREAKS: ' + (WET.streak ? 'ON (rivulets run down her when wet)' : 'OFF'); lc();
  c.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); WET.streak = !WET.streak; try { localStorage.setItem('jax.rainStreaks', WET.streak ? 'ON' : 'OFF'); } catch (er) {} lc(); }); perfRow('LOOK', c); }, 1700);
try { JAX.WET = WET; JAX.wetPud = wetPud; JAX.GUT = GUT; } catch (e) {}
