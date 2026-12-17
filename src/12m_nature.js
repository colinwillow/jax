// ================================================================ BACK TO NATURE (sandbox ?sb=nature; Colin, Dec 17: "you kill the machines and send the
// city back to nature. Dark, stormy, moody cyberpunk against cozy, lush green spots that break through. Winning brightens the map from night toward day.")
// SLICE 1, inside the game on its real systems:
//   THE SLICE   a fixed 3 x 3 chunks of the city (its real block buildings, 96 m square) -- no procedural spread past it (01 updateChunks: natSkip)
//   THE STORM   a thick, low layer of blocky VOXEL clouds (one instanced draw, drifting, a composed underside lit by the city's neon) under the HDR sky,
//               the weather forced to STORM (in memory, not saved), the ATMOS mist up; night
//   THE SEED    bust a building (the real destruction: a structure losing ~30 % of its blocks) and a SEED drops from the rubble; walk over it to take it
//   PLANT       PLANT SEED (the button / E) on cleared ground: (1) the ground GREENS outward in a ring -- a painterly moss decal, instanced grass blades
//               and flowers, over the ground and the rubble tops; (2) a chunky stylised TREE grows (toon-banded crown, a gentle sway: one moving
//               hero piece); (3) the clouds above it PART and a GOD RAY comes down onto it -- a shaped, moving beam with motes drifting in it, and the
//               rain stops inside that patch (10b: uClr)
//   THE SKY     each tree brightens the sky one step: NIGHT -> DREAM (dim) -> EVENING (dusk) -> DAY (TIME.mode set in memory -- his saved time is untouched)
//   SOUND       the growth (a soft swell + a rising figure), a chime when the ray opens, the rain bed thinning with every tree
// Perf MISC (this sandbox only): NATURE GROWTH TIME / GREEN RADIUS / SKY STEPS PER TREE / CLOUD DENSITY + RESET + DROP SEED HERE.
// Budget: clouds 1 draw; per tree: moss 1 + grass 1 + flowers 1 + trunk 1 + crown 1 + ray 1 + motes 1 = 7. Debug: JAX.nature.
var NAT = { on: /[?&]sb=nature\b/.test(location.search), C: [-5, 7], R: 1, placed: false, built: false, seeds: [], have: 0, trees: [], level: 0, t: 0,
  grow: 6, radius: 8, steps: 1, dens: 1, bust: new Map(), busted: new Set(), err: null, snd: null };
for (const [k, d, lo, hi] of [['grow', 'jax.natgrow', 2, 20], ['radius', 'jax.natrad', 3, 20], ['steps', 'jax.natsteps', .5, 3], ['dens', 'jax.natdens', .2, 1.6]]) try { const v = parseFloat(localStorage.getItem(d)); if (v >= lo && v <= hi) NAT[k] = v; } catch (e) {}
function natSkip(cx, cz) { if (!NAT.on) return false; return Math.abs(cx - NAT.C[0]) > NAT.R || Math.abs(cz - NAT.C[1]) > NAT.R; }
const natCX = () => NAT.C[0] * 32, natCZ = () => NAT.C[1] * 32;
const NATU = { uT: { value: 0 }, uDay: { value: 0 }, uHole: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 0, 0)) }, uWind: { value: new THREE.Vector2() } };
// ---------------------------------------------------------------- THE CLOUDS: one InstancedMesh of boxes, laid out by a 2-octave noise into banks
function natHash(x, z) { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }
function natNoise(x, z) { const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = natHash(ix, iz), b = natHash(ix + 1, iz), c = natHash(ix, iz + 1), d = natHash(ix + 1, iz + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
function natClouds() { if (NAT.cl) { scene.remove(NAT.cl); NAT.cl.geometry.dispose(); }
  const S = 260, step = 6, base = 34, list = [];
  for (let x = -S / 2; x < S / 2; x += step) for (let z = -S / 2; z < S / 2; z += step) {
    const n = natNoise(x * .025, z * .025) * .65 + natNoise(x * .07 + 9, z * .07 + 3) * .35, th = .6 - .2 * NAT.dens; if (n < th) continue;   /* banks with gaps between them, not a ceiling */
    const h = 1 + Math.floor((n - th) * 10), sz = step * (.8 + natHash(x, z) * .7), drop = (n - th) * 14 + natHash(z, x + 1) * 2.5;   /* the thick middles hang LOWER: a stepped underside */
    for (let k = 0; k < Math.min(h, 4); k++) list.push([x + (natHash(z, x) - .5) * 2, base - drop + k * sz * .55, z + (natHash(x, z + k) - .5) * 2, sz * (1 - k * .14)]); }
  const g = new THREE.InstancedBufferGeometry(), B = new THREE.BoxGeometry(1, .6, 1); g.index = B.index; g.setAttribute('position', B.attributes.position); g.setAttribute('normal', B.attributes.normal);
  const a = new Float32Array(list.length * 4); list.forEach((p, i) => a.set(p, i * 4)); g.setAttribute('aP', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = list.length;
  const m = new THREE.ShaderMaterial({ uniforms: NATU, fog: false,
    vertexShader: `attribute vec4 aP; uniform float uT, uDay; uniform vec2 uWind; uniform vec4 uHole[8]; varying vec3 vN; varying float vH, vU, vD;
      void main() { vec3 c = aP.xyz; c.xz += uWind; c.xz = mod(c.xz + 130., 260.) - 130.; c.x += ${natCX().toFixed(1)}; c.z += ${natCZ().toFixed(1)};
        float open = 0.; for (int i = 0; i < 8; i++) { vec4 h = uHole[i]; if (h.w > 0.) { float d = distance(c.xz, h.xy); open = max(open, h.w * (1. - smoothstep(h.z * .55, h.z, d))); } }
        float s = aP.w * (1. - open) * (1. - .35 * uDay); vec3 p = c + position * s; vN = normal; vH = position.y / .6 + .5; vU = fract(sin(dot(aP.xz, vec2(12.9898, 78.233))) * 43758.5453); vD = distance(p, cameraPosition);
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    fragmentShader: `uniform float uDay, uT; varying vec3 vN; varying float vH, vU, vD;
      void main() { vec3 top = mix(vec3(.11, .1, .16), vec3(.62, .64, .72), uDay), und = mix(vec3(.07, .05, .1), vec3(.45, .45, .52), uDay);
        float side = 1. - abs(vN.y), lit = .5 + .5 * max(vN.y, 0.) - .3 * max(-vN.y, 0.) - .12 * side * step(.5, abs(vN.x)); vec3 c = mix(und, top, clamp(vH * .55 + vN.y * .45, 0., 1.)) * lit * (.62 + .76 * vU);
        c += vec3(.5, .12, .45) * (1. - uDay) * max(-vN.y, 0.) * .18 + vec3(.1, .35, .45) * (1. - uDay) * (1. - vH) * .06;   /* the city's neon on the underside */
        c = mix(c, mix(vec3(.06, .05, .09), vec3(.55, .58, .68), uDay), clamp((vD - 90.) / 200., 0., .5));   /* aerial fade into the storm */
        gl_FragColor = vec4(c, 1.); }` });
  const M = new THREE.Mesh(g, m); M.frustumCulled = false; M.name = 'natClouds'; scene.add(M); NAT.cl = M; NAT.clN = list.length; }
// ---------------------------------------------------------------- one planted spot: moss decal + grass + flowers + tree + ray + motes
function natMat(hexes) { const tx = new THREE.DataTexture(new Uint8Array(hexes.flatMap(v => [v, v, v, 255])), hexes.length, 1, THREE.RGBAFormat); tx.minFilter = tx.magFilter = THREE.NearestFilter; tx.needsUpdate = true; return tx; }
const NATG = natMat([70, 150, 255]);   /* the toon ramp: 3 hard bands */
function natTop(x, z) { let y = 0; try { y = Math.max(0, groundUnder(x, z, 8)); } catch (e) {} for (let j = 0; j < 8; j++) { if (cellAt(x, j * CELL + CELL / 2, z)) y = Math.max(y, (j + 1) * CELL); } return y; }
function natSpot(x, z) { const R = NAT.radius, T = { x, z, y: natTop(x, z), t: 0, R, chimed: false, g: new THREE.Group() }; T.g.position.set(x, 0, z); scene.add(T.g);
  const U = T.U = { uR: { value: 0 }, uT: NATU.uT, uDay: NATU.uDay, uRmax: { value: R } };
  // MOSS: a painterly ground disc, its edge ragged by noise, eaten outward by uR
  const moss = new THREE.Mesh(new THREE.CircleGeometry(R + 1.5, 48).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    vertexShader: 'varying vec2 vP; void main() { vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float uR, uDay; varying vec2 vP; float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main() { float d = length(vP), a = atan(vP.y, vP.x), edge = uR * (.86 + .22 * n(vec2(a * 3., uR * .3)) + .1 * n(vP * 1.3)), k = 1. - smoothstep(edge - .8, edge, d);
        float m1 = n(vP * .9), m2 = n(vP * 3.1 + 7.), m3 = n(vP * 9.);
        vec3 c = mix(vec3(.13, .3, .1), vec3(.3, .55, .16), m1); c = mix(c, vec3(.45, .62, .2), smoothstep(.55, .8, m2) * .6); c *= .8 + .35 * m3; c = mix(c, c * vec3(1.1, .9, .7), smoothstep(.7, .9, m1));
        c *= .45 + .6 * uDay; gl_FragColor = vec4(c, k * .96); }` }));
  moss.position.y = T.y + .035; T.g.add(moss);
  // GRASS: instanced blades on the ground / rubble tops, each rising as the ring passes it, swaying
  const nb = Math.min(5000, Math.round(1700 * (R / 8) * (R / 8))), gb = new THREE.InstancedBufferGeometry(), bl = new THREE.PlaneGeometry(.11, .42, 1, 3).translate(0, .21, 0);
  gb.index = bl.index; gb.setAttribute('position', bl.attributes.position); const ga = new Float32Array(nb * 4), gc = new Float32Array(nb * 2);
  for (let i = 0; i < nb; i++) { const r = Math.sqrt(Math.random()) * R, a = Math.random() * 6.283, px = Math.cos(a) * r, pz = Math.sin(a) * r; ga.set([px, natTop(x + px, z + pz) - T.y, pz, r], i * 4); gc.set([Math.random(), Math.random()], i * 2); }
  gb.setAttribute('aP', new THREE.InstancedBufferAttribute(ga, 4)); gb.setAttribute('aR', new THREE.InstancedBufferAttribute(gc, 2)); gb.instanceCount = nb;
  const grass = new THREE.Mesh(gb, new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 aP; attribute vec2 aR; uniform float uR, uT; varying float vY, vS;
      void main() { float vY0 = position.y / .42, g = smoothstep(aP.w + 1.2, aP.w, uR) , hgt = (.55 + aR.x * .9) * g; vec3 p = position; p.y *= hgt; p.x *= (.7 + aR.y * .6) * (1. - vY0 * .85);
        float yaw = aR.y * 6.283, cs = cos(yaw), sn = sin(yaw); p.xz = vec2(p.x * cs, p.x * sn);
        float sw = sin(uT * 1.6 + aP.x * .7 + aP.z * .5) * .12 + sin(uT * 3.1 + aP.x * 2.) * .04; p.x += sw * p.y * p.y * 2.2; p.z += sw * p.y * p.y * 1.1;
        vY = position.y / .42; vS = aR.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(aP.xyz + p, 1.); }`,
    fragmentShader: `uniform float uDay; varying float vY, vS; void main() { vec3 base = vec3(.06, .16, .05), tip = mix(vec3(.32, .62, .18), vec3(.55, .75, .25), vS);
      vec3 c = mix(base, tip, vY) * (.45 + .6 * uDay); gl_FragColor = vec4(c, 1.); }` }));
  grass.position.y = T.y; grass.frustumCulled = false; T.g.add(grass);
  // FLOWERS: small faceted heads in a few hand-picked colours, popping after the grass
  const nf = Math.round(nb * .06), fg = new THREE.InstancedBufferGeometry(), fh = new THREE.IcosahedronGeometry(.055, 0); fg.index = fh.index; fg.setAttribute('position', fh.attributes.position); fg.setAttribute('normal', fh.attributes.normal);
  const fa = new Float32Array(nf * 4), fc = new Float32Array(nf * 3), FC = [[1, .45, .7], [1, .85, .35], [.95, .95, 1], [.55, .7, 1], [1, .55, .35]];
  for (let i = 0; i < nf; i++) { const r = Math.sqrt(Math.random()) * R * .92, a = Math.random() * 6.283, px = Math.cos(a) * r, pz = Math.sin(a) * r; fa.set([px, natTop(x + px, z + pz) - T.y + .28 + Math.random() * .18, pz, r], i * 4); fc.set(FC[i % FC.length], i * 3); }
  fg.setAttribute('aP', new THREE.InstancedBufferAttribute(fa, 4)); fg.setAttribute('aC', new THREE.InstancedBufferAttribute(fc, 3)); fg.instanceCount = nf;
  const flw = new THREE.Mesh(fg, new THREE.ShaderMaterial({ uniforms: U,
    vertexShader: `attribute vec4 aP; attribute vec3 aC; uniform float uR, uT; varying vec3 vC; varying float vL;
      void main() { float g = smoothstep(aP.w + .4, aP.w - 1.5, uR); vec3 p = position * g; p.x += sin(uT * 1.6 + aP.x * .7 + aP.z * .5) * .03; vC = aC; vL = .7 + .3 * normal.y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(aP.xyz + p, 1.); }`,
    fragmentShader: 'uniform float uDay; varying vec3 vC; varying float vL; void main() { gl_FragColor = vec4(vC * vL * (.5 + .55 * uDay), 1.); }' }));
  flw.position.y = T.y; flw.frustumCulled = false; T.g.add(flw);
  // THE TREE: a chunky tapered trunk (stacked boxes, a lean) + two branches; the crown = merged faceted clumps, toon banded (MeshToonMaterial, 3 bands)
  const tg = [], seg = 5; let px = 0, py = 0, pz = 0; const lean = (Math.random() - .5) * .3;
  for (let i = 0; i < seg; i++) { const w = .62 - i * .085, h = .78; const b = new THREE.BoxGeometry(w, h, w); b.rotateY(i * .35); b.translate(px, py + h / 2, pz); tg.push(b); py += h * .94; px += lean * .18; pz += lean * .07; }
  for (const s of [1, -1]) { const b = new THREE.BoxGeometry(.2, 1.4, .2); b.translate(0, .7, 0); b.rotateZ(s * .8); b.rotateY(s * 1.1 + .4); b.translate(px * .6, py * .62, pz * .6); tg.push(b); }
  const trunk = new THREE.Mesh(natMerge(tg), new THREE.MeshToonMaterial({ color: 0x5a3a26, gradientMap: NATG }));
  const cg = [], CL = [[0, 0, 0, 1.55], [1.1, -.25, .3, 1.05], [-1.0, -.2, -.35, 1.1], [.2, .55, -.9, .95], [-.3, .35, 1.0, .95], [.35, .95, .2, .85], [-.9, .55, .65, .75]];
  for (const [cx, cy, cz, r] of CL) { const ic = new THREE.IcosahedronGeometry(r, 1); ic.scale(1, .82, 1); ic.translate(cx, cy, cz); const col = new Float32Array(ic.attributes.position.count * 3), tone = .85 + Math.random() * .3;
    for (let i = 0; i < col.length; i += 3) { col[i] = .34 * tone; col[i + 1] = .62 * tone; col[i + 2] = .22 * tone; } ic.setAttribute('color', new THREE.BufferAttribute(col, 3)); cg.push(ic.toNonIndexed ? ic.toNonIndexed() : ic); }
  const crown = new THREE.Mesh(natMerge(cg.map(q => { q.deleteAttribute('uv'); return q; })), new THREE.MeshToonMaterial({ color: 0xffffff, vertexColors: true, gradientMap: NATG }));
  crown.position.set(px, py + .55, pz); trunk.castShadow = crown.castShadow = true; T.trunk = trunk; T.crown = crown; T.top = py; 
  const tree = new THREE.Group(); tree.position.y = T.y; tree.add(trunk, crown); T.tree = tree; T.g.add(tree); trunk.scale.set(.01, .01, .01); crown.scale.setScalar(.01); crown.userData.y0 = crown.position.y;
  // THE GOD RAY: an open, slightly flared tube from the cloud gap to the tree, lit in its middle (view-facing), streaked, drifting
  const RH = 34 - T.y, ray = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 4.6, RH, 40, 12, true).translate(0, RH / 2, 0), new THREE.ShaderMaterial({ uniforms: { ...U, uK: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    vertexShader: 'varying vec3 vN, vV, vL; void main() { vL = position; vec4 w = modelMatrix * vec4(position, 1.); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uK, uT, uDay; varying vec3 vN, vV, vL; float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main() { float face = pow(abs(dot(normalize(vN), normalize(vV))), 1.8), H = ${RH.toFixed(1)}, y = vL.y / H; float a = atan(vL.z, vL.x);
        float streak = .55 + .45 * n(vec2(a * 5., y * 2. - uT * .15)) * n(vec2(a * 11. + 3., y * 4. + uT * .1));
        float vfade = smoothstep(0., .12, y) * (1. - smoothstep(.75, 1., y));
        vec3 c = mix(vec3(1., .86, .58), vec3(1., .95, .8), y) * face * streak * vfade * uK * (.55 - .25 * uDay); gl_FragColor = vec4(c, 1.); }` }));
  ray.position.y = T.y; ray.visible = false; T.ray = ray; T.g.add(ray);
  // MOTES: dust drifting slowly inside the beam
  const nm = 70, mg = new THREE.BufferGeometry(), mp = new Float32Array(nm * 3); for (let i = 0; i < nm; i++) { const r = Math.sqrt(Math.random()) * 3, a = Math.random() * 6.283; mp.set([Math.cos(a) * r, Math.random() * Math.min(RH, 14), Math.sin(a) * r], i * 3); }
  mg.setAttribute('position', new THREE.BufferAttribute(mp, 3));
  const motes = new THREE.Points(mg, new THREE.ShaderMaterial({ uniforms: { ...U, uK: ray.material.uniforms.uK }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: 'uniform float uT; varying float vA; void main() { vec3 p = position; p.y = mod(p.y - uT * .25, 14.); p.x += sin(uT * .4 + position.z) * .3; p.z += cos(uT * .33 + position.x) * .3; vA = smoothstep(0., 2., p.y) * (1. - smoothstep(10., 14., p.y)); vec4 mv = modelViewMatrix * vec4(p, 1.); gl_PointSize = 26. / max(-mv.z, 1.); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform float uK; varying float vA; void main() { vec2 q = gl_PointCoord - .5; float d = dot(q, q) * 4.; if (d > 1.) discard; gl_FragColor = vec4(vec3(1., .9, .65) * (1. - d) * vA * uK * .8, 1.); }' }));
  motes.position.y = T.y; motes.visible = false; motes.frustumCulled = false; T.motes = motes; T.g.add(motes);
  NAT.trees.push(T); return T; }
function natMerge(L) { let n = 0; for (const g of L) n += (g.index ? g.index.count : g.attributes.position.count); const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), hasC = L.every(g => g.attributes.color), col = hasC ? new Float32Array(n * 3) : null; let o = 0;
  for (const g0 of L) { const g = g0.index ? g0.toNonIndexed() : g0; g.computeVertexNormals(); const P = g.attributes.position.array, N = g.attributes.normal.array; pos.set(P, o * 3); nor.set(N, o * 3); if (col) col.set(g.attributes.color.array, o * 3); o += P.length / 3; }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); if (col) out.setAttribute('color', new THREE.BufferAttribute(col, 3)); return out; }
// ---------------------------------------------------------------- SEEDS: a busted building drops one
function natSeed(x, z) { const g = new THREE.Group(), y = natTop(x, z); g.position.set(x, y + .45, z);
  const pod = new THREE.Mesh(new THREE.IcosahedronGeometry(.18, 0), new THREE.MeshStandardMaterial({ color: 0x6fae3a, emissive: 0x2f6a14, emissiveIntensity: 1.4, roughness: .6, flatShading: true }));
  pod.scale.set(1, 1.35, 1); const leaf = new THREE.Mesh(new THREE.PlaneGeometry(.22, .12).translate(.11, 0, 0), new THREE.MeshStandardMaterial({ color: 0x9fdc4a, emissive: 0x3d7a18, emissiveIntensity: 1.2, side: THREE.DoubleSide }));
  leaf.position.y = .26; leaf.rotation.z = .5; g.add(pod, leaf); scene.add(g); const S = { x, z, y, g, t: 0, pop: 1 }; NAT.seeds.push(S); try { sfxPick('crate_open', .35, 1.5, 1.6); } catch (e) {} return S; }
// a building BUSTED: a structure (>= 150 blocks) of the slice that has lost 30 % of its blocks (at most 160), once
if (NAT.on) removeCell = (rc => function (c) { try { if (c && c.sid != null && !NAT.busted.has(c.sid) && NAT.placed && !natSkip(Math.round(c.i * CELL / 32), Math.round(c.k * CELL / 32)) && !(typeof CHSTG !== 'undefined' && CHSTG.ug)) {   /* only the slice's own blocks, never a chunk unloading */ let B = NAT.bust.get(c.sid); if (!B) { const s = structs.get(c.sid); B = { n0: s ? s.size : 0, n: 0, x: 0, z: 0, y: 1e9 }; NAT.bust.set(c.sid, B); }
      B.n++; B.x += c.i * CELL; B.z += c.k * CELL; if (B.n0 >= 150 && B.n >= Math.max(40, Math.min(160, B.n0 * .3))) { NAT.busted.add(c.sid); const x = B.x / B.n, z = B.z / B.n; setTimeout(() => { try { natSeed(x + (Math.random() - .5), z + (Math.random() - .5)); } catch (e) {} }, 700); } } } catch (e) {} return rc.apply(this, arguments); })(removeCell);
// ---------------------------------------------------------------- PLANT
function natClear(x, z) { let n = 0; for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) for (let j = 1; j < 6; j++) if (cellAt(x + a * .5, j * CELL + .25, z + b * .5)) n++; return n < 4; }
function natPlant(x, z) { if (NAT.have <= 0) return false; NAT.have--; const T = natSpot(x, z); natSndGrow(); NAT.level = Math.min(3, NAT.level + NAT.steps); natUI(); return T; }
const NATMODES = ['NIGHT', 'DREAM', 'EVENING', 'DAY'];
// ---------------------------------------------------------------- SOUND (synthesised on the game's AudioContext)
function natOut() { try { return typeof OUT === 'function' ? OUT() : AC.destination; } catch (e) { return AC.destination; } }
function natSndGrow() { try { if (!AC) return; const t = AC.currentTime, o = natOut(), len = NAT.grow;
    const nb = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = AC.createBufferSource(); src.buffer = nb; src.loop = true; const bp = AC.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.4; bp.frequency.setValueAtTime(300, t); bp.frequency.exponentialRampToValueAtTime(2400, t + len);
    const g = AC.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05, t + len * .3); g.gain.linearRampToValueAtTime(0, t + len); src.connect(bp); bp.connect(g); g.connect(o); src.start(t); src.stop(t + len + .1);
    [392, 523, 659, 784].forEach((f, i) => { const os = AC.createOscillator(), gg = AC.createGain(), at = t + .4 + i * len * .2; os.type = 'triangle'; os.frequency.value = f; gg.gain.setValueAtTime(0, at); gg.gain.linearRampToValueAtTime(.035, at + .05); gg.gain.exponentialRampToValueAtTime(.0005, at + 1.6); os.connect(gg); gg.connect(o); os.start(at); os.stop(at + 1.7); }); } catch (e) {} }
function natSndChime() { try { if (!AC) return; const t = AC.currentTime, o = natOut(); [[1046.5, .05], [1568, .03], [2093, .022], [2637, .012]].forEach(([f, v], i) => { const os = AC.createOscillator(), g = AC.createGain(); os.frequency.value = f; g.gain.setValueAtTime(0, t + i * .012); g.gain.linearRampToValueAtTime(v, t + i * .012 + .01); g.gain.exponentialRampToValueAtTime(.0003, t + 3.2); os.connect(g); g.connect(o); os.start(t); os.stop(t + 3.3); }); } catch (e) {} }
function natRainBed() { if (NAT.snd || !AC) return; try { const nb = AC.createBuffer(1, AC.sampleRate * 3, AC.sampleRate), d = nb.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { b = b * .6 + (Math.random() * 2 - 1) * .4; d[i] = b; }
    const src = AC.createBufferSource(); src.buffer = nb; src.loop = true; const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3200; const g = AC.createGain(); g.gain.value = 0; src.connect(lp); lp.connect(g); g.connect(natOut()); src.start(); NAT.snd = { g, lp }; } catch (e) {} }
// ---------------------------------------------------------------- HUD: the seed count + PLANT SEED
function natUI() { if (!NAT.ui) { const d = NAT.ui = document.createElement('div'); d.id = 'natui'; d.style.cssText = 'position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom) + 92px);transform:translateX(-50%);z-index:8;display:none;gap:8px;align-items:center;font:800 12px/1 system-ui,sans-serif;letter-spacing:.08em;color:#eaffd8';
    d.innerHTML = '<span id="natn" style="padding:7px 10px;border-radius:14px;background:rgba(20,40,14,.6);border:1px solid rgba(160,230,120,.45)"></span><button id="natp" style="padding:9px 14px;border-radius:16px;border:1px solid rgba(170,240,120,.8);background:rgba(60,120,30,.55);color:#f4ffe8;font:inherit;letter-spacing:.1em">PLANT SEED</button>';
    document.body.appendChild(d); d.querySelector('#natp').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); natTry(); });
    addEventListener('keydown', e => { if (NAT.on && (e.key === 'e' || e.key === 'E') && !e.repeat) natTry(); }); }
  NAT.ui.style.display = NAT.have > 0 || NAT.trees.length ? 'flex' : 'none'; NAT.ui.querySelector('#natn').textContent = 'SEEDS ' + NAT.have + '  ·  TREES ' + NAT.trees.length;
  const p = NAT.ui.querySelector('#natp'); p.style.display = NAT.have > 0 ? '' : 'none'; p.style.opacity = NAT.canPlant ? '1' : '.4'; p.textContent = NAT.canPlant ? 'PLANT SEED (E)' : 'PLANT: FIND CLEAR GROUND'; }
function natTry() { const P = player; if (NAT.have > 0 && NAT.canPlant) natPlant(P.pos.x + Math.sin(P.yaw) * 1.6, P.pos.z + Math.cos(P.yaw) * 1.6); }
function natReset() { for (const T of NAT.trees) { scene.remove(T.g); T.g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); } NAT.trees = [];
  for (const S of NAT.seeds) scene.remove(S.g); NAT.seeds = []; NAT.have = 0; NAT.level = 0; for (const h of NATU.uHole.value) h.set(0, 0, 0, 0); natUI(); }
// ---------------------------------------------------------------- the tick
function natTick(dt) { if (!NAT.on) return; const P = player;
  if (!NAT.built) { NAT.built = true; natClouds(); try { WXC.mode = 'STORM'; } catch (e) {} try { if (typeof AFOG !== 'undefined') AFOG.k = 1.7; } catch (e) {} TIME.mode = 'NIGHT'; }
  if (!NAT.moved) { if (document.getElementById('load')) return; NAT.moved = performance.now(); P.pos.set(natCX(), 1, natCZ()); P.vel.set(0, 0, 0); P.safe = P.pos.clone(); }   /* to the slice: its chunks load round her */
  if (!NAT.placed) { if (!chunks.has(NAT.C[0] + ',' + NAT.C[1]) || performance.now() - NAT.moved < 2500) return; NAT.placed = true;   /* then a clear street spot near the slice's middle */
    let best = null; for (let r = 0; r < 40 && !best; r += 2) for (let a = 0; a < 6.28 && !best; a += .4) { const x = natCX() + Math.cos(a) * r, z = natCZ() + Math.sin(a) * r; if (natClear(x, z) && natClear(x + 2, z) && natClear(x, z + 2)) best = [x, z]; }
    if (best) { P.pos.set(best[0], natTop(best[0], best[1]) + .05, best[1]); P.vel.set(0, 0, 0); P.safe = P.pos.clone(); } }
  NAT.t += dt; NATU.uT.value = NAT.t; NATU.uWind.value.set(NAT.t * 1.1, NAT.t * .45);
  // the sky step: level 0..3 -> NIGHT / DREAM / EVENING / DAY (in memory)
  const L = Math.min(3, Math.round(NAT.level)), want = NATMODES[L]; if (TIME.mode !== want) TIME.mode = want; if (want === 'DREAM') TIME.dream = .55;
  NATU.uDay.value += ((NAT.level / 3) - NATU.uDay.value) * Math.min(1, dt * .6);
  try { if (typeof AFOG !== 'undefined') AFOG.k = 1.7 - 1.25 * NATU.uDay.value; } catch (e) {}   /* the storm mist thins as the day comes back */
  // seeds: bob, pick up
  for (let i = NAT.seeds.length - 1; i >= 0; i--) { const S = NAT.seeds[i]; S.t += dt; S.g.position.y = S.y + .45 + Math.sin(S.t * 2.4) * .08 + Math.max(0, 1 - S.t * 1.5) * 1.2; S.g.rotation.y += dt * 1.3;
    if (Math.hypot(P.pos.x - S.x, P.pos.z - S.z) < 1.5 && Math.abs(P.pos.y - S.y) < 2.5 && S.t > .6) { scene.remove(S.g); NAT.seeds.splice(i, 1); NAT.have++; try { sfxPick('crate_open', .5, 1.8, 1.9); } catch (e) {} natUI(); } }
  // plantable?
  const fx = P.pos.x + Math.sin(P.yaw) * 1.6, fz = P.pos.z + Math.cos(P.yaw) * 1.6, cp = NAT.have > 0 && natClear(fx, fz) && !NAT.trees.some(T => Math.hypot(T.x - fx, T.z - fz) < 4);
  if (cp !== NAT.canPlant) { NAT.canPlant = cp; natUI(); }
  // the spots grow
  const G = NAT.grow; let hi = 0, clr = [];
  NAT.trees.forEach((T, i) => { T.t += dt; const k = T.t / G, e = x => { x = Math.min(1, Math.max(0, x)); return 1 - Math.pow(1 - x, 3); }, ob = x => { x = Math.min(1, Math.max(0, x)); const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
    T.U.uR.value = T.R * e(k * 1.1);
    const tk = ob((k - .12) / .6), ck = ob((k - .4) / .5); T.trunk.scale.set(Math.max(.01, tk), Math.max(.01, tk), Math.max(.01, tk)); T.crown.scale.setScalar(Math.max(.01, ck)); T.crown.position.y = T.crown.userData.y0 * Math.max(.01, tk);
    T.crown.rotation.z = Math.sin(NAT.t * .9 + i) * .035; T.crown.rotation.x = Math.sin(NAT.t * .7 + i * 2) * .025;   /* the gentle sway */
    const rk = e((k - .65) / .4); T.ray.visible = T.motes.visible = rk > .01; T.ray.material.uniforms.uK.value = rk * (.85 + .15 * Math.sin(NAT.t * .6 + i));
    if (rk > .3 && !T.chimed) { T.chimed = true; natSndChime(); }
    if (i < 8) NATU.uHole.value[i].set(T.x, T.z, 15, rk); if (i < 4) clr.push([T.x, T.z, 7.5, rk]); });
  try { if (WXU.uClr) { for (let i = 0; i < 4; i++) WXU.uClr.value[i].set(...(clr[i] || [0, 0, 0, 0])); WXU.uThin.value = 1 - .8 * (NAT.level / 3); } } catch (e) {}
  natRainBed(); if (NAT.snd) { const k = (1 - .85 * (NAT.level / 3)) * (selecting ? 0 : 1); NAT.snd.g.gain.value += (k * .09 - NAT.snd.g.gain.value) * Math.min(1, dt * 1.5); NAT.snd.lp.frequency.value = 900 + 2600 * k; }
}
update = (up => function (dt) { const r = up.apply(this, arguments); if (NAT.on) try { natTick(Math.min(.1, dt || 0)); } catch (e) { if (!NAT.err) { NAT.err = e.message; console.warn('nature', e); } } return r; })(update);
setTimeout(() => { if (!NAT.on) return; if (typeof perfStep === 'function') {
    perfStep('NATURE GROWTH TIME (s)', () => NAT.grow, v => { NAT.grow = v; try { localStorage.setItem('jax.natgrow', v); } catch (e) {} }, 1, 2, 20, v => v + ' s', 'MISC');
    perfStep('NATURE GREEN RADIUS (m)', () => NAT.radius, v => { NAT.radius = v; try { localStorage.setItem('jax.natrad', v); } catch (e) {} }, 1, 3, 20, v => v + ' m', 'MISC');
    perfStep('NATURE SKY STEPS PER TREE', () => NAT.steps, v => { NAT.steps = v; try { localStorage.setItem('jax.natsteps', v); } catch (e) {} }, .5, .5, 3, v => v.toFixed(1), 'MISC');
    perfStep('NATURE CLOUD DENSITY', () => NAT.dens, v => { NAT.dens = v; try { localStorage.setItem('jax.natdens', v); } catch (e) {} natClouds(); }, .1, .2, 1.6, v => v.toFixed(1), 'MISC'); }
  if (typeof perfRow === 'function') for (const [t, f] of [['NATURE: RESET (trees, green, seeds, sky back to night)', natReset], ['NATURE: DROP A SEED HERE (test)', () => { const P = player; natSeed(P.pos.x + Math.sin(P.yaw) * 2, P.pos.z + Math.cos(P.yaw) * 2); }]]) {
    const b = document.createElement('button'); b.textContent = t; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); f(); }); perfRow('MISC', b); }
  if (window.JAX) window.JAX.nature = { NAT, bld: (x, z) => { let best = null, bd = 1e9; for (const c of cells.values()) { if (c.j > 2) continue; const s = structs.get(c.sid); if (!s || s.size < 150) continue; const d = Math.hypot(c.i * CELL - x, c.k * CELL - z); if (d < bd) { bd = d; best = { x: c.i * CELL, z: c.k * CELL, sid: c.sid, n: s.size, d }; } } return best; },
    rays: () => NAT.trees.map(T => ({ vis: T.ray.visible, k: +T.ray.material.uniforms.uK.value.toFixed(2), t: +T.t.toFixed(1), y: T.y, top: T.top })), seed: natSeed, plant: (x, z) => { NAT.have++; return natPlant(x, z); }, reset: natReset, clear: natClear, top: natTop, boom: (x, y, z, r = 3) => explode(new THREE.Vector3(x, y, z), r, 2) }; }, 0);
