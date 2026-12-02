// ================================================================ THE CYBER BACKDROP (build 431, his: "those OLD MOUNTAINS don't fit the game anymore...
// objects back there that are more ON BRAND... the giant RING (the black ring thing), CYBERTRONIC-looking things, maybe TALL black ROBOTIC BUILDINGS
// instead of the mountains... and we'd see the HDR better"). Style from the title art (images/title_bg*.webp): dark megastructures, a huge ring.
// Far + unreachable, cheap procedural silhouettes in three pinned-parallax layers (the same calm rule as the mountains):
//   0  ~180 m  squat dark ROBOTIC TOWERS / arcology blocks (setbacks, fins, masts), lit window strips + cyan / magenta seams
//   1  ~240 m  slender SPIRES, fewer, taller, with gaps between them
//   2  ~300 m  the giant RING on the horizon (tilted, an energy band running round it) + FLOATING megastructures high up against the sky
// Kept LOW overall (the sky is the show) and gappy. Each layer is one merged mesh (+ its blinking aircraft lights as points); the ring has its band.
// ~8 draws. Hazes into the fog colour at the feet, clear and dark higher up; seams and windows glow more at night. BACKDROP switch (perf panel):
// CYBER (default) / MOUNTAINS (the old mesas + ridges, 00_core).
const CYB = { par: [.07, .04, .015], parMax: [22, 14, 6], y0: -14, haze: [.08, .16, .24], t: 0 };
const cybL = [0, 1, 2].map(() => { const g = new THREE.Group(); g.visible = BACKDROP === 'CYBER'; scene.add(g); return g; });
const CYBU = { uFog: MTNU.uFog, uNight: MTNU.uNight, uEve: MTNU.uEve, uT: { value: 0 } };
function cybMat(haze, H) { return new THREE.ShaderMaterial({ fog: false, uniforms: { ...CYBU, uHaze: { value: haze }, uY0: { value: CYB.y0 }, uH: { value: H } },
  vertexShader: 'attribute float aS; varying vec3 vN, vW; varying float vS; void main() { vS = aS; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `uniform vec3 uFog; uniform float uNight, uEve, uT, uHaze, uY0, uH; varying vec3 vN, vW; varying float vS;
    float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    void main() { vec3 n = normalize(vN);
      vec3 base = mix(mix(vec3(.1, .085, .14), vec3(.13, .08, .13), uEve), vec3(.04, .04, .08), uNight);   // dark violet steel, darker at night
      float top = max(n.y, 0.), side = 1. - abs(n.y);
      vec3 c = base * (.75 + .45 * top) + mix(vec3(.45, .35, .7), vec3(.25, .4, .8), uNight) * pow(side, 4.) * .12;   // a faint sky rim on the edges
      float win = 0.; vec2 g = vec2(floor((vW.x + vW.z) * .45), floor(vW.y * .55));
      if (abs(n.y) < .5 && vS < .5) win = step(.84, h1(g)) * step(.45, fract(vW.y * .55));                 // scattered lit windows, in floors
      vec3 wc = mix(vec3(.35, .9, 1.), vec3(1., .45, .85), step(.75, h1(g + 7.)));
      float pulse = .55 + .45 * sin(uT * 1.3 + vW.y * .08 + vW.x * .02);
      vec3 sc = vS > 1.5 ? vec3(1., .25, .75) : vec3(.2, .95, 1.);
      vec3 glow = wc * win * (.25 + 1.1 * uNight) + sc * step(.5, vS) * pulse * (.5 + 1.6 * uNight);
      float h = clamp((vW.y - uY0) / uH, 0., 1.), hz = clamp(uHaze + pow(1. - h, 2.) * .55 - h * .1, 0., .9);   // fog at the feet, clear higher up
      c = mix(c, uFog, hz) + glow * (1. - hz * .75);
      gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
    }` }); }
// ---- geometry: merged boxes, each tagged aS (0 body, 1 cyan seam, 2 magenta seam)
function cybRng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function cybBox(L, w, h, d, x, y, z, s = 0) { const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(); g.deleteAttribute('uv'); g.translate(x, y, z);
  g.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(s), 1)); L.push(g); return g; }
function cybGeo(G, s) { const q = G.index ? G.toNonIndexed() : G; for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k);
  q.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count).fill(s), 1)); return q; }
// a ROBOTIC TOWER at bearing / dist: stacked setback blocks with side fins, seams up two faces, collars, a mast; returns its top (for a light)
function cybTower(L, R, bear, dist, H, W, lights) {
  const part = []; let y = CYB.y0, w = W, d = W * (.7 + R() * .3); const nSeg = 3 + Math.floor(R() * 3);
  for (let i = 0; i < nSeg; i++) { const sh = (H - (y - CYB.y0)) * (i === nSeg - 1 ? 1 : .35 + R() * .25);
    cybBox(part, w, sh, d, 0, y + sh / 2, 0);
    if (R() < .7) for (const sx of [-1, 1]) cybBox(part, w * .12, sh * .8, d * .5, sx * (w / 2 + w * .05), y + sh * .45, 0);   // side fins
    const sc = R() < .5 ? 1 : 2; for (const sx of [-.28, .28]) cybBox(part, .7, sh * .88, .5, sx * w, y + sh / 2, -d / 2 - .25, sc);   // seams down the face
    if (R() < .6) cybBox(part, w + 1.2, .9, d + 1.2, 0, y + sh - .45, 0, 2);   // a glowing collar at the setback
    y += sh; w *= .62 + R() * .2; d *= .62 + R() * .2; if (y > CYB.y0 + H - 2) break; }
  const mh = H * (.12 + R() * .12); cybBox(part, .9, mh, .9, 0, y + mh / 2, 0); cybBox(part, w * .9, .5, .5, 0, y + mh * .55, 0);   // the mast + a crossbar
  const x = Math.sin(bear) * dist, z = Math.cos(bear) * dist, ry = bear + Math.PI;   // the seamed face toward the city
  for (const g of part) { g.rotateY(ry); g.translate(x, 0, z); L.push(g); }
  lights.push([x, y + mh, z], [x + Math.cos(ry) * W * .45, y - 2, z - Math.sin(ry) * W * .45]); }
// blinking aircraft lights (one Points draw per layer): red, each its own phase
function cybLights(P) { const g = new THREE.BufferGeometry(), ph = new Float32Array(P.length);
  g.setAttribute('position', new THREE.Float32BufferAttribute(P.flat(), 3)); for (let i = 0; i < P.length; i++) ph[i] = Math.random(); g.setAttribute('aPh', new THREE.BufferAttribute(ph, 1));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { uT: CYBU.uT }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: 'attribute float aPh; uniform float uT; varying float vA; void main() { vA = step(.55, fract(uT * .5 + aPh)); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_PointSize = 5.; }',
    fragmentShader: 'varying float vA; void main() { float r = length(gl_PointCoord - .5); if (r > .5) discard; gl_FragColor = vec4(vec3(1., .25, .3) * vA * 1.6 * (1. - r * 1.6), 1.); }' }));
  m.frustumCulled = false; m.renderOrder = -3; return m; }
{ const R = cybRng(4242);
  // LAYER 0: squat towers / arcology blocks, ~180 m, gaps between them
  { const L = [], lt = []; for (const [bear, H, W] of [[-.45, 52, 16], [-.12, 38, 22], [.3, 60, 14], [.85, 44, 18], [1.6, 56, 15], [2.3, 40, 20], [2.95, 62, 13], [-2.5, 48, 17], [-1.75, 58, 14], [-1.1, 36, 24]])
      cybTower(L, R, bear + (R() - .5) * .1, 172 + R() * 20, H + R() * 8, W, lt);
    const m = new THREE.Mesh(mergeGeometries(L), cybMat(CYB.haze[0], 80)); m.frustumCulled = false; m.renderOrder = -3; cybL[0].add(m, cybLights(lt)); }
  // LAYER 1: slender spires, taller and fewer, ~240 m
  { const L = [], lt = []; for (const [bear, H, W] of [[-.75, 95, 9], [.12, 118, 8], [.58, 82, 11], [1.25, 104, 9], [2.05, 90, 10], [2.7, 112, 8], [-2.15, 100, 9], [-1.4, 86, 11]])
      cybTower(L, R, bear + (R() - .5) * .12, 232 + R() * 22, H + R() * 10, W, lt);
    const m = new THREE.Mesh(mergeGeometries(L), cybMat(CYB.haze[1], 130)); m.frustumCulled = false; m.renderOrder = -3; cybL[1].add(m, cybLights(lt)); }
  // LAYER 2: THE RING on the horizon (tilted, half sunk in the haze) + its energy band, and FLOATING structures high up
  { const rb = .35, rd = 300, rx = Math.sin(rb) * rd, rz = Math.cos(rb) * rd;
    const ring = new THREE.Mesh(cybGeo(new THREE.TorusGeometry(78, 5.5, 10, 96), 0), cybMat(CYB.haze[2], 170));
    ring.position.set(rx, 38, rz); ring.rotation.set(0, rb + .25, .18); ring.frustumCulled = false; ring.renderOrder = -3;
    const band = new THREE.Mesh(new THREE.TorusGeometry(72, 1.4, 6, 128), new THREE.ShaderMaterial({ uniforms: { uT: CYBU.uT, uNight: CYBU.uNight }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'uniform float uT, uNight; varying vec2 vU; void main() { float b = pow(.5 + .5 * sin(vU.x * 6.2832 * 6. - uT * .7), 6.); vec3 c = mix(vec3(.2, .95, 1.), vec3(1., .3, .8), .5 + .5 * sin(vU.x * 6.2832 * 2. + uT * .2)); gl_FragColor = vec4(c * (.25 + b) * (.45 + .9 * uNight), 1.); }' }));
    band.position.copy(ring.position); band.rotation.copy(ring.rotation); band.frustumCulled = false; band.renderOrder = -3;
    CYB.ring = ring; CYB.band = band;
    const F = [];   // floating structures: two broken ring arcs, a megaframe (a box of beams), a hovering platform with a stub tower
    for (const [bear, dist, y, r, arc, tilt] of [[1.9, 285, 118, 30, 2.3, .5], [-1.35, 290, 102, 22, 1.7, -.4]]) { const t = cybGeo(new THREE.TorusGeometry(r, 2.4, 6, 32, arc), 0);
      t.rotateX(tilt); t.rotateY(bear + Math.PI / 2); t.translate(Math.sin(bear) * dist, y, Math.cos(bear) * dist); F.push(t); }
    { const bear = -2.55, dist = 280, x0 = Math.sin(bear) * dist, z0 = Math.cos(bear) * dist, y0 = 92, s = 34, b = 1.6, part = [];
      for (const [a, c] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { cybBox(part, b, s, b, a * s / 2, 0, c * s / 2); cybBox(part, s, b, b, 0, a * s / 2, c * s / 2, a < 0 ? 0 : 1); cybBox(part, b, b, s, a * s / 2, c * s / 2, 0); }
      for (const g of part) { g.rotateY(bear + .4); g.rotateX(.2); g.translate(x0, y0, z0); F.push(g); } }
    { const bear = .95, dist = 275, x0 = Math.sin(bear) * dist, z0 = Math.cos(bear) * dist, part = [];
      cybBox(part, 36, 3, 22, 0, 0, 0); cybBox(part, 37, .8, 23, 0, -1.8, 0, 2); cybBox(part, 9, 16, 9, -6, 9.5, 2); cybBox(part, .6, 14, .4, -6, 9.5, -2.7, 1); cybBox(part, 6, 9, 6, 9, 6, -3);
      for (const g of part) { g.rotateY(bear + Math.PI); g.translate(x0, 84, z0); F.push(g); } }
    const fl = new THREE.Mesh(mergeGeometries(F), cybMat(.1, 200)); fl.frustumCulled = false; fl.renderOrder = -3; CYB.float = fl;
    cybL[2].add(ring, band, fl); } }
function cybTick(dt) { if (BACKDROP !== 'CYBER') return; CYB.t += dt; CYBU.uT.value = CYB.t;
  cybL.forEach((g, i) => { const s = CYB.par[i], cl = CYB.parMax[i]; let ox = -camera.position.x * s, oz = -camera.position.z * s; const d = Math.hypot(ox, oz); if (d > cl) { ox *= cl / d; oz *= cl / d; }
    g.position.set(camera.position.x + ox, 0, camera.position.z + oz); });
  if (CYB.ring) { CYB.ring.rotation.z = .18 + CYB.t * .012; /* a slow turn about its own axis (~9 min a revolution) */ CYB.band.rotation.z = CYB.ring.rotation.z; CYB.float.position.y = Math.sin(CYB.t * .12) * 3; } }

// ---------------------------------------------------------------- THE BACKDROP LIBRARY (build 474): his modelled pieces, one loader, cached --
// libLoad(name, cb) -> { geo (centred on its MEASURED bounds, the export's own node transforms baked in), size, map }; every caller of the same name
// shares one load + one geometry. First user: his broken CYBER RING (models/environment/cyber_ring.glb, 3,435 tris) replaces the procedural ring.
const LIB = new Map();
function libLoad(name, cb) { let e = LIB.get(name); if (e) { if (e.ready) cb(e); else e.q.push(cb); return; }
  LIB.set(name, e = { q: [cb], ready: false });
  gltfLoader.load('models/environment/' + name + '.glb?v=' + BUILD, g => { g.scene.updateMatrixWorld(true); const parts = [];
    g.scene.traverse(o => { if (o.isMesh) { const q = o.geometry.clone().applyMatrix4(o.matrixWorld); for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k); parts.push(q.index ? q.toNonIndexed() : q); if (!e.map) e.map = o.material.map; } });
    const geo = parts.length > 1 ? mergeGeometries(parts) : parts[0]; geo.computeBoundingBox(); const bb = geo.boundingBox, c = bb.getCenter(new THREE.Vector3());
    geo.translate(-c.x, -c.y, -c.z); e.size = bb.getSize(new THREE.Vector3()); e.geo = geo; e.tris = (geo.index ? geo.index.count : geo.attributes.position.count) / 3; e.ready = true; e.q.forEach(f => f(e)); e.q = null; },
    undefined, err => console.warn('backdrop lib', name, err)); }
// its look in the backdrop: his texture, lit soft from the sky, darker at night with the CYAN panels of the texture glowing; fog only at the foot
function cybTexMat(map, haze, Y0, H) { return new THREE.ShaderMaterial({ fog: false, side: THREE.DoubleSide, uniforms: { ...CYBU, uMap: { value: map }, uHaze: { value: haze }, uY0: { value: Y0 }, uH: { value: H } },
  vertexShader: 'varying vec3 vN, vW; varying vec2 vU; void main() { vU = uv; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `uniform sampler2D uMap; uniform vec3 uFog; uniform float uNight, uEve, uT, uHaze, uY0, uH; varying vec3 vN, vW; varying vec2 vU;
    void main() { vec3 t = texture2D(uMap, vU).rgb, n = normalize(vN);
      float lit = .55 + .45 * max(dot(n, normalize(vec3(-.3, .8, -.5))), 0.);
      vec3 c = t * lit * mix(mix(vec3(.85, .8, .95), vec3(1., .75, .85), uEve), vec3(.22, .24, .42), uNight);
      float cy = smoothstep(.08, .3, t.b - t.r) * smoothstep(.25, .55, t.g);                                       // its cyan window panels
      c += t * cy * (.3 + 2.2 * uNight) * (.8 + .2 * sin(uT * 1.1 + vW.y * .05));
      float h = clamp((vW.y - uY0) / uH, 0., 1.), hz = clamp(uHaze + pow(1. - h, 2.) * .55 - h * .1, 0., .9);
      gl_FragColor = vec4(mix(c, uFog, hz), 1.);
      #include <colorspace_fragment>
    }` }); }
setTimeout(() => { if (BACKDROP !== 'CYBER' || !CYB.ring) return; // (after the module has run: gltfLoader is declared in a later part)
  libLoad('cyber_ring', e => { const R = CYB.ring, k = 168 / Math.max(e.size.x, e.size.y);          // colossal: ~168 m across, where the procedural ring stood
    const m = new THREE.Mesh(e.geo, cybTexMat(e.map, CYB.haze[2], CYB.y0, 170)); m.scale.setScalar(k); m.position.copy(R.position); m.rotation.copy(R.rotation);
    m.frustumCulled = false; m.renderOrder = -3; m.castShadow = m.receiveShadow = false; R.parent.add(m); R.visible = false; CYB.ring = m; CYB.ringModel = e;
    CYB.band.scale.setScalar(Math.min(e.size.x, e.size.y) * k * .5 * .86 / 72); }); }, 0);
