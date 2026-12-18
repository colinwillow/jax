// ================================================================ THE BOARD (?sb=board; Colin, Dec 18: the cube's "giant grid and just primitive lines ... looks kind of cheap and low
// quality" -- think of a fun-looking TOWER DEFENSE game with a random landscape). A playing board for the domination / takeover / growing ivy / building robots +
// hives loop. Seeded (?seed=N, perf NEW BOARD): the same seed = the same board.
//   THE LAND (one terrain draw: a 220 m heightfield, 1 m quads, zones by vertex): a PAVED PLAZA at the middle (rings + radial seams, neon inlays) round the
//   focal point -- THE SPIRE (a tapering tower, a turning neon ring, a beacon); paved PATHS out from it; ROUGH ground (mottled earth, pebbles) between;
//   gentle RISES (0.5 m and 1 m terraces: the step-up walks them), a 2.5 m LEDGE (a cliff) with a ramp; a CANAL across the south (the fake-reflection water of
//   12p's puddles: the view ray off the water into a neon night, rippling) with kerb walls and two fords; PROPS for cover (barriers, crates, pillars, rocks:
//   merged, one draw per material). Collisions: STATIC boxes (the terraces, the ledge, the ramp's steps, the kerbs, the props).
//   BUILD SPOTS: HEXAGONAL PLATES set into the ground, in clusters (the plaza ring, the terraces, the ledge, the rough ground, by the canal, by the spawn);
//   each glows faintly by owner (neutral / yours / the enemy's). API: boardPlateAt(x, z) -> { id, center, owner }, boardClaim(id, team), boardPlates().
//   TAKEOVER: owned plates paint the ground round them -- 12n NATURE vs MACHINE's organic ground (nvmGroundMat: moss + rim + roots / metal plates + seams)
//   from a weight grid (2 m cells, easing to its owner's side), NGRASS blades where nature holds. You = NATURE (12n's TERRITORY SIDES switch picks).
//   THE SKY: night, readable: 12m's voxel clouds over the board (torn over nature), the horizon cards (00c), the spire's beacon, the neon inlays.
//   No enemies (perf: BOARD: +ENEMY). Perf MISC: BOARD: NEW BOARD / +ENEMY / CLAIM THE NEAREST PLATE. Debug: JAX.board.
var BRD = { on: /[?&]sb=board\b/.test(location.search), seed: +((location.search.match(/[?&]seed=(\d+)/) || [])[1] || 7), C: [-20, 20], half: 64, cell: 2, R: 11,
  plates: [], built: false, placed: false, t: 0, err: '', meshes: [], dirty: true, enemies: 0, stat: null };
// THE ROW (a piece of the hex-plot world, docs/HEX_WORLD.md): everything the builder reads. ?sb=board = one row at the default spot.
//   { kind: 'board', seed, center: [x, z] (world m), half (m: the square it fills; a hex footprint + blended edges is the next step) }
BRD.row = { kind: 'board', seed: BRD.seed, center: [BRD.C[0] * 32, BRD.C[1] * 32], half: BRD.half };
const brdCX = () => BRD.row.center[0], brdCZ = () => BRD.row.center[1];
const brdSkip = () => BRD.on;   /* (01 updateChunks) no city chunks: the board is the whole world */
// ---- the layout (local metres from the board's middle; +z = south, where she starts)
function brdLayout() { const R = natRng(BRD.row.seed * 7919 + 13), j = (a) => (R() * 2 - 1) * a, flip = R() < .5 ? -1 : 1;
  const L = BRD.L = { flip, canalA: R() * 6.283, canalZ: 31 + j(3),
    rises: [{ cx: flip * (30 + j(4)), cz: -24 + j(4), hx: 14, hz: 11, h: .5, soft: 1.4, paved: 1 }, null, { cx: -flip * (36 + j(3)), cz: 6 + j(5), hx: 11, hz: 9, h: .5, soft: 1.6 }],
    ledge: { cx: -flip * (30 + j(3)), cz: -36 + j(3), hx: 12, hz: 9, h: 2.5 }, paths: [] };
  L.rises[1] = { cx: L.rises[0].cx + j(1.5), cz: L.rises[0].cz + j(1.5), hx: 7, hz: 5.5, h: 1, soft: 1.4, paved: 1 };
  const E = L.ledge; L.ramp = { x0: E.cx + flip * E.hx, z: E.cz + j(3), len: 10, w: 4, dir: flip };   /* off the ledge's side toward the middle */
  L.paths = [[[0, 54], [0, 14]], [[0, -14], [E.cx * .55, E.cz * .55], [L.ramp.x0 + flip * L.ramp.len, L.ramp.z]], [[flip * 14, 0], [L.rises[0].cx * .7, L.rises[0].cz * .8]], [[-flip * 14, 2], [L.rises[2].cx * .75, L.rises[2].cz]]];
  return L; }
const brdCanalZ = x => BRD.L.canalZ + 6 * Math.sin(x * .055 + BRD.L.canalA);
function brdRR(x, z, hx, hz, r) { const qx = Math.abs(x) - hx + r, qz = Math.abs(z) - hz + r; return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - r; }   /* rounded rect SDF */
// the height (local x, z): the terraces (soft edges), the ledge (a cliff), the ramp down from it
function brdH(x, z) { const L = BRD.L; let h = 0;
  for (const P of L.rises) { const s = brdRR(x - P.cx, z - P.cz, P.hx, P.hz, 1.2); if (s < P.soft) h = Math.max(h, P.h * (s <= 0 ? 1 : 1 - smooth01(s / P.soft))); }
  const E = L.ledge; if (brdRR(x - E.cx, z - E.cz, E.hx, E.hz, .8) <= 0) h = Math.max(h, E.h);
  const M = L.ramp, u = (x - M.x0) * M.dir; if (u >= 0 && u <= M.len && Math.abs(z - M.z) <= M.w / 2) h = Math.max(h, E.h * (1 - u / M.len));
  return h; }
const smooth01 = t => t * t * (3 - 2 * t);
function brdPathD(x, z) { let d = 1e9; for (const P of BRD.L.paths) for (let k = 0; k < P.length - 1; k++) { const [ax, az] = P[k], [bx, bz] = P[k + 1], vx = bx - ax, vz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz))); d = Math.min(d, Math.hypot(x - ax - vx * t, z - az - vz * t)); } return d; }
// ---- build
function brdBuild(row = BRD.row) { BRD.row = row; BRD.seed = row.seed; BRD.half = row.half || BRD.half; BRD.built = true; const L = brdLayout(), cx = brdCX(), cz = brdCZ(), R = natRng(BRD.row.seed * 31 + 5);
  // THE TERRAIN: zones per vertex (aZ: plaza, paved, rough, canal) + a cliff weight, on a MeshStandardMaterial with the patterns patched in
  const S = 220, n = 160, g = new THREE.PlaneGeometry(S, S, n, n); g.rotateX(-Math.PI / 2); const P = g.attributes.position, zA = new Float32Array(P.count * 4), cA = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), h = brdH(x, z), out = Math.max(0, Math.max(Math.abs(x), Math.abs(z)) - BRD.half); P.setY(i, h + .012 - Math.min(2.5, out * .02) * 0);
    const dc = Math.hypot(x, z), plaza = 1 - smooth01(Math.min(1, Math.max(0, (dc - 14) / 1.2))), pd = brdPathD(x, z), paved = Math.max((1 - smooth01(Math.min(1, Math.max(0, (pd - 2.6) / .8)))), ...L.rises.filter(r => r.paved).map(r => brdRR(x - r.cx, z - r.cz, r.hx - 1.5, r.hz - 1.5, 1) < 0 ? 1 : 0)) * (1 - plaza);
    const can = Math.abs(z - brdCanalZ(x)) < 3.6 && Math.abs(x) < 72 ? 1 : 0; zA.set([plaza, paved * (1 - can), (1 - plaza) * (1 - paved) * (1 - can), can], i * 4);
    const fade = 1 - Math.min(1, out / 30); cA.set([fade, fade, fade], i * 3); }
  g.setAttribute('aZ', new THREE.BufferAttribute(zA, 4)); g.setAttribute('color', new THREE.BufferAttribute(cA, 3)); g.computeVertexNormals();
  const tm = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: .88, metalness: .06 });
  tm.onBeforeCompile = sh => { sh.uniforms.uT = BRDU.uT; sh.uniforms.uNight = NATU.uNight;
    sh.vertexShader = 'attribute vec4 aZ; varying vec4 vZ; varying vec3 vBW; varying vec3 vBN;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vZ = aZ; vBW = (modelMatrix * vec4(transformed, 1.)).xyz; vBN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = 'uniform float uT, uNight; varying vec4 vZ; varying vec3 vBW; varying vec3 vBN; vec3 vBase;\n' + GLN + '\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec2 w = vBW.xz, lw = w - vec2(${cx.toFixed(1)}, ${cz.toFixed(1)}); float n1 = nn(w * .35), n2 = nn(w * 1.7 + 3.), n3 = nn(w * 6.);
      vec3 rough = mix(vec3(.16, .13, .11), vec3(.27, .22, .17), n1) * (.75 + .5 * n2) + vec3(.1) * step(.85, n3) * (1. - .35 * step(.9, nn(w * 2.3 + 8.)));   /* mottled earth + pebbles */
      vec2 tq = fract(w / 2.), te = min(tq, 1. - tq); float seam = 1. - smoothstep(.0, .05, min(te.x, te.y));
      vec3 paved = mix(vec3(.3, .3, .36), vec3(.38, .37, .44), nh(floor(w / 2.))) * (.9 + .15 * n2) * (1. - .6 * seam);
      float r = length(lw), ring = 1. - smoothstep(.0, .06, abs(fract(r / 3.) - .5) * 2. - .9), rad = 1. - smoothstep(.0, .04, abs(fract(atan(lw.y, lw.x) / 6.2832 * 24.) - .5) * 2. - .94);
      vec3 plaza = mix(vec3(.34, .32, .42), vec3(.44, .41, .52), nh(vec2(floor(r / 3.), floor(atan(lw.y, lw.x) * 3.8)))) * (1. - .55 * max(ring, rad));
      vec3 canal = vec3(.05, .07, .09); float cliff = smoothstep(.55, .25, vBN.y); vec3 rock = mix(vec3(.12, .11, .14), vec3(.2, .18, .22), nn(vec2(w.x + w.y, vBW.y * 6.)));
      vec3 base = rough * vZ.z + paved * vZ.y + plaza * vZ.x + canal * vZ.w; base = mix(base, rock, cliff); diffuseColor.rgb *= base * 2.3; vBase = base;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec2 w = vBW.xz, lw = w - vec2(${cx.toFixed(1)}, ${cz.toFixed(1)}); float r = length(lw); vec2 tq = fract(w / 8.), te = min(tq, 1. - tq);
        float inlay = (1. - smoothstep(.0, .025, min(te.x, te.y))) * vZ.y * step(.5, nh(floor(w / 8.) + 2.)), rg = (1. - smoothstep(.0, .12, abs(r - 6.))) + (1. - smoothstep(.0, .1, abs(r - 12.5)));
        float pulse = .6 + .4 * sin(uT * 1.4 - r * .4); float border = smoothstep(.15, .45, vZ.y) * (1. - smoothstep(.55, .85, vZ.y)) * (1. - vZ.x);   /* a neon line along every path's edge */
        totalEmissiveRadiance += vec3(.25, .85, 1.) * (inlay * .7 + border * .9) + vec3(1., .25, .75) * rg * vZ.x * pulse * 1.1 + vBase * (.22 + .3 * uNight); }`); };
  const terr = new THREE.Mesh(g, tm); terr.position.set(cx, 0, cz); terr.receiveShadow = true; terr.name = 'brd_terrain'; scene.add(terr); BRD.meshes.push(terr); BRD.terr = terr;
  // collisions: the terraces, the ledge, the ramp's steps (0.25 m rises)
  const st = (x0, y0, z0, x1, y1, z1) => { const b = { min: new THREE.Vector3(cx + x0, y0, cz + z0), max: new THREE.Vector3(cx + x1, y1, cz + z1), m: null, surf: 'stone', brd: 1 }; STATIC.push(b); return b; };
  for (const P2 of L.rises) st(P2.cx - P2.hx + .3, 0, P2.cz - P2.hz + .3, P2.cx + P2.hx - .3, P2.h, P2.cz + P2.hz - .3);
  { const E = L.ledge; st(E.cx - E.hx, 0, E.cz - E.hz, E.cx + E.hx, E.h, E.cz + E.hz); const M = L.ramp; for (let k = 0; k < 10; k++) { const a = M.x0 + M.dir * k, b = M.x0 + M.dir * (k + 1), top = E.h - (k + 1) * .25 + .25;
      st(Math.min(a, b), 0, M.z - M.w / 2, Math.max(a, b), top, M.z + M.w / 2); } }
  // THE CANAL: the water ribbon + kerb walls (two fords)
  brdWater(); brdProps(R); brdSpire(); brdPlates(R); brdPaint(); brdSky();
  BRD.stat = { tris: BRD.meshes.reduce((a, m) => a + ((m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3) * (m.isInstancedMesh ? m.count : 1), 0) | 0, meshes: BRD.meshes.length, plates: BRD.plates.length, statics: STATIC.filter(b => b.brd).length }; }
const BRDU = { uT: { value: 0 } };
function brdWater() { const cx = brdCX(), cz = brdCZ(), pos = [], uv = []; for (let x = -74; x < 74; x += 2) { const z0 = brdCanalZ(x), z1 = brdCanalZ(x + 2), w = 3.3;
    pos.push(x, .07, z0 - w, x + 2, .07, z1 - w, x + 2, .07, z1 + w, x, .07, z0 - w, x + 2, .07, z1 + w, x, .07, z0 + w); uv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uT: BRDU.uT, uNight: NATU.uNight }, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
    vertexShader: `varying vec3 vW; varying vec2 vU; void main() { vU = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: GLN + `uniform float uT, uNight; varying vec3 vW; varying vec2 vU;
      void main() { vec2 q = vW.xz; float e = .14; vec2 rn = vec2(nn(q * .9 + vec2(uT * .35, 0.)) - nn(q * .9 + vec2(e, uT * .35)), nn(q * 1.7 - vec2(0., uT * .5)) - nn(q * 1.7 + vec2(e, -uT * .5))) * 1.4;   /* ripples */
        vec3 N = normalize(vec3(rn.x, 1., rn.y)), V = normalize(vW - cameraPosition), Rf = reflect(V, N); float up = max(Rf.y, 0.), hd = atan(Rf.z, Rf.x);
        vec3 sky = mix(vec3(.02, .02, .05), vec3(.1, .06, .2), smoothstep(.0, .5, up)); sky += vec3(1., .2, .7) * pow(.5 + .5 * sin(hd * 3. + 1.), 18.) * (1. - smoothstep(.0, .35, up)) * 1.4;
        sky += vec3(.2, .9, 1.) * pow(.5 + .5 * sin(hd * 5. - 2.), 24.) * (1. - smoothstep(.0, .25, up)) * 1.2; sky += vec3(.6, .4, 1.) * pow(.5 + .5 * sin(hd * 2. + 4.), 30.) * (1. - smoothstep(.0, .4, up)) * .8;   /* the neon city in it */
        float fr = .25 + .75 * pow(1. - max(-V.y, 0.), 4.), edge = smoothstep(.0, .12, vU.y) * smoothstep(1., .88, vU.y); vec3 c = mix(vec3(.03, .11, .15), sky * 1.8, fr); c += vec3(.3, .8, 1.) * (1. - smoothstep(.0, .1, min(vU.y, 1. - vU.y))) * .6;   /* the lit banks */
        gl_FragColor = vec4(c, .9 * edge + .05); }` }));
  m.position.set(cx, 0, cz); m.renderOrder = 3; m.name = 'brd_water'; scene.add(m); BRD.meshes.push(m);
  // kerbs: short axis-aligned blocks along both banks, two fords (the middle path + one more)
  const ford = [[-3.5, 3.5], [BRD.L.flip * 30 - 3, BRD.L.flip * 30 + 3]], boxes = [];
  for (let x = -70; x < 70; x += 3) { if (ford.some(([a, b]) => x + 3 > a && x < b)) continue; for (const sgn of [-1, 1]) { const z = brdCanalZ(x + 1.5) + sgn * 3.6; boxes.push([x, 0, z - .28, x + 3, .42, z + .28, 'cem']); } }
  BRD.kerb = boxes; }
// PROPS for cover (seeded): concrete barriers, crates, neon pillars, rocks -- merged visuals, STATIC colliders
function brdProps(R) { const L = BRD.L, cx = brdCX(), cz = brdCZ(), boxes = (BRD.kerb || []).slice(), glow = [];
  const free = (x, z, r) => { if (Math.hypot(x, z) < 16 + r || Math.hypot(x, z - 54) < 8) return false; if (Math.abs(z - brdCanalZ(x)) < 4.6 + r) return false; if (brdPathD(x, z) < 2.2 + r) return false;
    const E = L.ledge; if (brdRR(x - E.cx, z - E.cz, E.hx + 1.5, E.hz + 1.5, 1) < r) return false; for (const P of L.rises) { const s = brdRR(x - P.cx, z - P.cz, P.hx, P.hz, 1.2); if (Math.abs(s) < 1.8 + r) return false; }
    for (const b of boxes) if (x + r > b[0] - .8 && x - r < b[3] + .8 && z + r > b[2] - .8 && z - r < b[5] + .8) return false; return Math.abs(x) < BRD.half - 4 && Math.abs(z) < BRD.half - 4; };
  const put = (x, z, sx, sy, sz, kind) => { const y = brdH(x, z); boxes.push([x - sx / 2, y, z - sz / 2, x + sx / 2, y + sy, z + sz / 2, kind]); };
  for (let k = 0, t = 0; k < 14 && t < 400; t++) { const a = R() * 6.283, r = 17 + R() * 8, x = Math.cos(a) * r, z = Math.sin(a) * r, along = R() < .5; if (!free(x, z, 1.6)) continue; put(x, z, along ? 2.6 : .7, 1, along ? .7 : 2.6, 'cem'); k++; }   /* barriers round the plaza */
  for (let k = 0, t = 0; k < 16 && t < 600; t++) { const x = (R() * 2 - 1) * 58, z = (R() * 2 - 1) * 58; if (!free(x, z, 1.4)) continue; const s = 1.1 + R() * .3; put(x, z, s, s, s, 'crate'); if (R() < .45) { const y = brdH(x, z) + s; boxes.push([x - s * .4, y, z - s * .4, x + s * .4, y + s * .8, z + s * .4, 'crate']); } k++; }
  for (let k = 0, t = 0; k < 18 && t < 600; t++) { const x = (R() * 2 - 1) * 60, z = (R() * 2 - 1) * 60; if (!free(x, z, 1.5) || brdPathD(x, z) < 6) continue; put(x, z, 1.4 + R() * 1.6, .8 + R() * 1.3, 1.2 + R() * 1.4, 'rock'); k++; }
  for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { const x = a * 15.5, z = b * 15.5; put(x, z, 1, 3.6, 1, 'cem'); glow.push([x - .55, brdH(x, z) + 3.6, z - .55, x + .55, brdH(x, z) + 3.85, z + .55]); }   /* neon-capped pillars at the plaza's corners */
  const mats = { cem: new THREE.MeshStandardMaterial({ color: 0x8e8aa0, map: GTEX.cem, roughness: .85 }), crate: new THREE.MeshStandardMaterial({ color: 0x6a5a48, map: GTEX.cem, roughness: .7, metalness: .25 }), rock: new THREE.MeshStandardMaterial({ color: 0x6a6070, map: GTEX.dirt, roughness: .95 }) };
  for (const kind of Object.keys(mats)) { const L2 = boxes.filter(b => b[6] === kind); if (!L2.length) continue; const gs = L2.map(([x0, y0, z0, x1, y1, z1]) => { const s = [x1 - x0, y1 - y0, z1 - z0], b = new THREE.BoxGeometry(...s), u = b.attributes.uv;
      for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * Math.max(s[0], s[2]) / 2.5, u.getY(i) * s[1] / 2.5); b.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return b.toNonIndexed(); });
    const m = new THREE.Mesh(mergeGeometries(gs), mats[kind]); m.position.set(cx, 0, cz); m.castShadow = m.receiveShadow = true; m.name = 'brd_' + kind; scene.add(m); BRD.meshes.push(m); }
  for (const [x0, y0, z0, x1, y1, z1] of boxes) STATIC.push({ min: new THREE.Vector3(cx + x0, y0, cz + z0), max: new THREE.Vector3(cx + x1, y1, cz + z1), m: null, surf: 'stone', brd: 1 });
  if (glow.length) { const m = new THREE.Mesh(mergeGeometries(glow.map(([x0, y0, z0, x1, y1, z1]) => new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2).toNonIndexed())), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, .35, 1.2), toneMapped: false }));
    m.position.set(cx, 0, cz); m.name = 'brd_glow'; scene.add(m); BRD.meshes.push(m); } }
// THE SPIRE: the focal point -- a tapering stepped tower, a turning neon ring, a beacon on top
function brdSpire() { const cx = brdCX(), cz = brdCZ(), parts = []; let y = 0; for (const [w, h] of [[5, 1.2], [3.6, 3.2], [2.8, 4.2], [2, 5.2], [1.3, 4.4], [.7, 3]]) { parts.push(new THREE.BoxGeometry(w, h, w).translate(0, y + h / 2, 0).toNonIndexed()); y += h; }
  const m = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshStandardMaterial({ color: 0x4c4660, roughness: .45, metalness: .55, emissive: 0x120a20 })); m.position.set(cx, 0, cz); m.castShadow = true; m.name = 'brd_spire'; scene.add(m); BRD.meshes.push(m); BRD.spireH = y;
  STATIC.push({ min: new THREE.Vector3(cx - 2.5, 0, cz - 2.5), max: new THREE.Vector3(cx + 2.5, 1.2, cz + 2.5), m: null, surf: 'metal', brd: 1 }, { min: new THREE.Vector3(cx - 1.8, 0, cz - 1.8), max: new THREE.Vector3(cx + 1.8, y, cz + 1.8), m: null, surf: 'metal', brd: 1 });
  const ring = BRD.ring = new THREE.Mesh(new THREE.TorusGeometry(4.2, .16, 8, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, .4, 1.4), toneMapped: false })); ring.position.set(cx, 11.5, cz); ring.rotation.x = Math.PI / 2; ring.name = 'brd_ring'; scene.add(ring); BRD.meshes.push(ring);
  const bc = BRD.beacon = new THREE.Mesh(new THREE.OctahedronGeometry(.55, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(.5, 1.6, 2), toneMapped: false })); bc.position.set(cx, y + .9, cz); bc.name = 'brd_beacon'; scene.add(bc); BRD.meshes.push(bc); }
// ---- HEX PLATES (one instanced body + one instanced owner glow ring)
const BRDHEX = [[0, 0], [3.3, 0], [1.65, 2.86], [-1.65, 2.86], [-3.3, 0], [-1.65, -2.86], [1.65, -2.86]];
function brdPlates(R) { const L = BRD.L, list = [], add = (x, z, n) => { for (let k = 0; k < n; k++) { const [a, b] = BRDHEX[k]; list.push([x + a, z + b]); } };
  for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; list.push([Math.cos(a) * 9.5, Math.sin(a) * 9.5]); }   /* the plaza ring */
  add(L.rises[1].cx, L.rises[1].cz, 3); add(L.rises[2].cx, L.rises[2].cz, 4); add(L.ledge.cx - L.flip * 3, L.ledge.cz, 3);
  for (let t = 0, k = 0; k < 2 && t < 300; t++) { const x = (R() * 2 - 1) * 46, z = -10 + (R() * 2 - 1) * 30; if (Math.hypot(x, z) < 26 || brdPathD(x, z) < 4 || Math.abs(x - L.ledge.cx) < 18 && Math.abs(z - L.ledge.cz) < 14) continue; if (L.rises.some(P => brdRR(x - P.cx, z - P.cz, P.hx + 4, P.hz + 4, 1) < 0)) continue; add(x, z, 5 - k * 2); k++; }   /* clusters on the rough ground */
  add(L.flip * 22, brdCanalZ(L.flip * 22) - 9, 3); add(8, 48, 2);   /* by the canal; by the spawn */
  const g = new THREE.CylinderGeometry(1.5, 1.6, .22, 6).rotateY(Math.PI / 6), rg = new THREE.RingGeometry(1.08, 1.46, 6, 1).rotateX(-Math.PI / 2).rotateY(Math.PI / 6), ig = new THREE.CircleGeometry(.42, 6).rotateX(-Math.PI / 2).rotateY(Math.PI / 6);
  const cx = brdCX(), cz = brdCZ(), N = list.length, body = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: 0x3a3646, roughness: .4, metalness: .7 }), N), glow = new THREE.InstancedMesh(rg, new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, transparent: true, opacity: .9, depthWrite: false }), N), core = new THREE.InstancedMesh(ig, new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), N);
  const M = new THREE.Matrix4(); BRD.plates = list.map(([x, z], id) => { const y = brdH(x, z); M.makeTranslation(cx + x, y + .04, cz + z); body.setMatrixAt(id, M); M.makeTranslation(cx + x, y + .16, cz + z); glow.setMatrixAt(id, M); core.setMatrixAt(id, M);
    return { id, x: cx + x, y, z: cz + z, center: new THREE.Vector3(cx + x, y + .15, cz + z), owner: -1, flash: 0 }; });
  const pool = new THREE.InstancedMesh(new THREE.CircleGeometry(3.4, 24).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: `varying vec2 vL; varying vec3 vC; void main() { vL = position.xz / 3.4; vC = instanceColor; gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.); }`,
    fragmentShader: `varying vec2 vL; varying vec3 vC; void main() { float d = length(vL); gl_FragColor = vec4(vC * pow(1. - d, 1.6) * .6, 1.); }` }), N);
  for (const m of [body, glow, core, pool]) { m.frustumCulled = false; m.instanceMatrix.needsUpdate = true; scene.add(m); BRD.meshes.push(m); } body.receiveShadow = true; glow.renderOrder = 4; BRD.plateM = { body, glow, core, pool }; pool.renderOrder = 3; for (const p of BRD.plates) { M.makeTranslation(p.x, p.y + .06, p.z); pool.setMatrixAt(p.id, M); } pool.instanceMatrix.needsUpdate = true;
  boardClaim(BRD.plates[BRD.plates.length - 1].id, 0); boardClaim((BRD.plates.find(p => p.z < brdCZ() - 25) || BRD.plates[0]).id, 1); brdPlateCol(); }
function brdTeamCol(t) { return t < 0 ? new THREE.Color(.3, .7, .9) : new THREE.Color(t === brdNatTeam() ? 0x5dff6e : 0x4cc9ff); }
const brdNatTeam = () => (typeof NVM !== 'undefined' && NVM.side === 'MACHINE') ? 1 : 0;   /* you = team 0; NATURE unless 12n's switch says MACHINE */
function brdPlateCol() { const M = BRD.plateM; if (!M) return; const c = new THREE.Color(); for (const p of BRD.plates) { const k = p.owner < 0 ? 1.4 : 2.6 + p.flash * 2.5; c.copy(brdTeamCol(p.owner)).multiplyScalar(k * (.85 + .15 * Math.sin(BRD.t * 2 + p.id))); M.glow.setColorAt(p.id, c); M.core.setColorAt(p.id, c.multiplyScalar(p.owner < 0 ? .5 : 1.2)); }
  for (const p of BRD.plates) { c.copy(brdTeamCol(p.owner)).multiplyScalar(p.owner < 0 ? .55 : 1.2 + p.flash * 1.5); M.pool.setColorAt(p.id, c); } M.glow.instanceColor.needsUpdate = M.core.instanceColor.needsUpdate = M.pool.instanceColor.needsUpdate = true; }
// ---- THE PLATE API (for the helper robot's build balls: builders come out + build hives on a plate)
function boardPlates() { return BRD.plates; }
function boardPlateAt(x, z) { let best = null, bd = 1.7; for (const p of BRD.plates) { const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; best = p; } } return best ? { id: best.id, center: best.center.clone(), owner: best.owner } : null; }
function boardClaim(id, team) { const p = BRD.plates[id]; if (!p) return null; const t = team == null || team < 0 ? -1 : team; if (p.owner === t) return { id, center: p.center.clone(), owner: t }; p.owner = t; p.flash = 1; BRD.dirty = true;
  if (BRD.built) { const c = brdTeamCol(t), rgb = [c.r * 3, c.g * 3, c.b * 3]; for (let k = 0; k < 18; k++) { const a = k / 18 * 6.283; try { spark(p.center.clone().add(new THREE.Vector3(Math.cos(a) * 1.3, .1, Math.sin(a) * 1.3)), new THREE.Vector3(Math.cos(a) * 2, 4 + Math.random() * 3, Math.sin(a) * 2), .5, .14, k, rgb, { drag: 2.5 }); } catch (e) {} }
    try { sfxSet(t === 0 ? 'ui' : 'clang', .5, 1.2, 1.3, p.center); } catch (e) {} }
  return { id, center: p.center.clone(), owner: t }; }
// ---- TAKEOVER: the weight grid (2 m cells over the board) eases toward the plates' paint; 12n's organic ground + NGRASS draw it
function brdPaint() { const n = Math.round(BRD.half * 2 / BRD.cell), M = n * n, D = new Uint8Array(M * 4), tex = new THREE.DataTexture(D, n, n, THREE.RGBAFormat, THREE.UnsignedByteType); tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false; tex.flipY = false; tex.needsUpdate = true;
  BRD.n = n; BRD.wN = new Float32Array(M); BRD.wM = new Float32Array(M); BRD.tN = new Float32Array(M); BRD.tM = new Float32Array(M); BRD.fr = new Float32Array(M); BRD.tex = tex;
  const ox = brdCX() - BRD.half, oz = brdCZ() - BRD.half, mac = new THREE.Color(0x4cc9ff);
  BRD.U = { uW: { value: tex }, uDim: { value: new THREE.Vector2(n, n) }, uO: { value: new THREE.Vector2(ox, oz) }, uTile: { value: BRD.cell }, uT: BRDU.uT, uDay: NATU.uDay, uNight: NATU.uNight, uH: { value: 999 }, uA: { value: 999 }, uMac: { value: mac }, uHole: NATU.uHole };
  // the overlay: the terrain's own surface (a little up), cell coords from x / z
  const nb = Math.round(BRD.half * 2 / 1.5), g = new THREE.PlaneGeometry(BRD.half * 2, BRD.half * 2, nb, nb); g.rotateX(-Math.PI / 2); const P = g.attributes.position, ta = new Float32Array(P.count * 2), ga = new Float32Array(P.count);
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); P.setXYZ(i, brdCX() + x, brdH(x, z) + .05, brdCZ() + z); ta.set([(x + BRD.half) / BRD.cell, (z + BRD.half) / BRD.cell], i * 2); }
  g.setAttribute('aT', new THREE.BufferAttribute(ta, 2)); g.setAttribute('aG', new THREE.BufferAttribute(ga, 1));
  const m = new THREE.Mesh(g, nvmGroundMat(BRD.U)); m.frustumCulled = false; m.renderOrder = 2; m.name = 'brd_paint'; m.userData.noLook = 1; scene.add(m); BRD.meshes.push(m);
  // the height for NGRASS: a byte texture of the terrain (0..4 m)
  const hn = 128, HD = new Uint8Array(hn * hn * 4); for (let j = 0; j < hn; j++) for (let i = 0; i < hn; i++) { const x = -BRD.half + (i + .5) * BRD.half * 2 / hn, z = -BRD.half + (j + .5) * BRD.half * 2 / hn; HD[(j * hn + i) * 4] = Math.round(Math.min(1, brdH(x, z) / 4) * 255); }
  const ht = new THREE.DataTexture(HD, hn, hn, THREE.RGBAFormat, THREE.UnsignedByteType); ht.magFilter = ht.minFilter = THREE.LinearFilter; ht.generateMipmaps = false; ht.flipY = false; ht.needsUpdate = true;
  ngrassMake({ name: 'brd_grass', uniforms: { uW: BRD.U.uW, uDim: BRD.U.uDim, uO: BRD.U.uO, uTile: BRD.U.uTile, uHt: { value: ht }, uHS: { value: BRD.half * 2 } }, light: BRD.gl = { value: .7 }, head: NVVS + 'uniform sampler2D uHt; uniform float uHS;',
    cover: 'float ngCover(vec2 w) { return smoothstep(.5, .6, nvAt(w).r); }', rim: 'float ngRim(vec2 w) { float n = nvAt(w).r; return smoothstep(.49, .53, n) * (1. - smoothstep(.56, .68, n)); }',
    y: 'float ngY(vec2 w) { return texture2D(uHt, (w - uO) / uHS).r * 4. + .03; }' }); }
function brdPaintTick(dt) { const n = BRD.n, cs = BRD.cell, nat = brdNatTeam();
  if (BRD.dirty) { BRD.dirty = false; BRD.tN.fill(0); BRD.tM.fill(0); for (const p of BRD.plates) { if (p.owner < 0) continue; const T = p.owner === nat ? BRD.tN : BRD.tM, lx = p.x - brdCX() + BRD.half, lz = p.z - brdCZ() + BRD.half, R = BRD.R;
      for (let j = Math.max(0, Math.floor((lz - R) / cs)); j < Math.min(n, Math.ceil((lz + R) / cs)); j++) for (let i = Math.max(0, Math.floor((lx - R) / cs)); i < Math.min(n, Math.ceil((lx + R) / cs)); i++) { const d = Math.hypot((i + .5) * cs - lx, (j + .5) * cs - lz), v = 1 - smooth01(Math.max(0, Math.min(1, (d - R * .45) / (R * .55)))); const q = j * n + i; if (v > T[q]) T[q] = v; } }
    for (let q = 0; q < n * n; q++) { const a = BRD.tN[q], b = BRD.tM[q]; if (a && b) { if (a >= b) BRD.tM[q] = Math.max(0, b - a * .6); else BRD.tN[q] = Math.max(0, a - b * .6); } } BRD.easing = true; }   /* where they overlap the stronger holds */
  if (!BRD.easing) return; const D = BRD.tex.image.data, k = dt / 2.2; let moving = false;
  for (let q = 0; q < n * n; q++) { const a = BRD.wN[q], b = BRD.wM[q], ta = BRD.tN[q], tb = BRD.tM[q]; if (a === ta && b === tb && BRD.fr[q] === 0) continue; moving = true;
    if (Math.abs(ta - a) > .02 || Math.abs(tb - b) > .02) BRD.fr[q] = 1; BRD.wN[q] = a + Math.max(-k, Math.min(k, ta - a)); BRD.wM[q] = b + Math.max(-k, Math.min(k, tb - b)); BRD.fr[q] = Math.max(0, BRD.fr[q] - dt / 3);
    D[q * 4] = BRD.wN[q] * 255; D[q * 4 + 1] = BRD.wM[q] * 255; D[q * 4 + 2] = BRD.fr[q] * 255; }
  BRD.tex.needsUpdate = true; if (!moving) BRD.easing = false; }
// ---- THE SKY: night, readable; 12m's clouds over the board, torn over the nature-held plates
function brdSky() { try { NAT.C = [brdCX() / 32, brdCZ() / 32]; natClouds(); } catch (e) { BRD.err = 'clouds: ' + e.message; } try { WXC.mode = 'CLEAR'; } catch (e) {} TIME.mode = 'NIGHT'; }
function brdSkyTick() { const nat = brdNatTeam(), L = BRD.plates.filter(p => p.owner === nat); for (let i = 0; i < 8; i++) { const p = L[i]; NATU.uHole.value[i].set(p ? p.x : 0, p ? p.z : 0, p ? 14 : 0, p ? .8 : 0); } }
// ---- the frame
function brdTick(dt) { if (!BRD.on) return; const P = player;
  if (!BRD.placed) { if (document.getElementById('load')) return; BRD.placed = true; try { brdBuild(); } catch (e) { BRD.err = String(e && e.stack || e).slice(0, 300); console.warn('board', e); }
    P.pos.set(brdCX(), brdH(0, 54) + .05, brdCZ() + 54); P.vel.set(0, 0, 0); P.safe = P.pos.clone(); try { camYaw = P.yaw = Math.PI; } catch (e) {} }
  if (!BRD.built) return; BRD.t += dt; BRDU.uT.value = BRD.t; NATU.uT.value += dt; NATU.uWind.value.set(NATU.uT.value * 1.1, NATU.uT.value * .45); ngrassTick(dt); if (BRD.gl) BRD.gl.value = .6 + .5 * NATU.uDay.value;
  if (TIME.mode !== 'NIGHT') TIME.mode = 'NIGHT'; NATU.uDay.value = 0; try { if (typeof AFOG !== 'undefined') AFOG.k = BRD.noFog ? 0 : .55; } catch (e) {}   /* (noFog: the debug top-down shot) */ NATU.uNight.value = TIME.f;
  if (BRD.ring) BRD.ring.rotation.z += dt * .35, BRD.ring.position.y = 11.5 + Math.sin(BRD.t * .7) * .3; if (BRD.beacon) BRD.beacon.rotation.y += dt * 1.2;
  for (const p of BRD.plates) if (p.flash > 0) p.flash = Math.max(0, p.flash - dt * 1.5); BRD.colT = (BRD.colT || 0) - dt; if (BRD.colT <= 0) { BRD.colT = .1; brdPlateCol(); }
  brdPaintTick(dt); BRD.skT = (BRD.skT || 0) - dt; if (BRD.skT <= 0) { BRD.skT = .5; brdSkyTick(); } }
update = (up => function (dt) { const r = up.apply(this, arguments); if (BRD.on) try { brdTick(Math.min(.1, dt || 0)); } catch (e) { if (!BRD.err) { BRD.err = e.message; console.warn('board', e); } } return r; })(update);
setTimeout(() => { if (window.JAX) window.JAX.board = { BRD, build: brdBuild, plates: boardPlates, plateAt: boardPlateAt, claim: boardClaim, h: (x, z) => brdH(x - brdCX(), z - brdCZ()), stat: () => BRD.stat, clouds: v => { if (NAT.cl) NAT.cl.visible = !!v; } };
  if (typeof perfRow !== 'function') return; const row = (t, f) => { const b = document.createElement('button'); b.textContent = t; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); f(); }); perfRow('MISC', b); };
  row('THE BOARD (?sb=board)', () => navGo('./index.html?sb=board&go=1'));
  if (!BRD.on) return;
  row('BOARD: NEW BOARD (seed ' + (BRD.seed + 1) + ')', () => navGo('./index.html?sb=board&go=1&seed=' + (BRD.seed + 1)));
  row('BOARD: +ENEMY (debug)', () => { const P = player; try { addGolem(P.pos.x + Math.sin(P.yaw) * 14, P.pos.z + Math.cos(P.yaw) * 14); BRD.enemies++; } catch (e) { BRD.err = 'enemy: ' + e.message; } });
  row('BOARD: CLAIM THE NEAREST PLATE (you / enemy / free)', () => { const P = player; let best = null, bd = 1e9; for (const p of BRD.plates) { const d = Math.hypot(p.x - P.pos.x, p.z - P.pos.z); if (d < bd) { bd = d; best = p; } } if (best) boardClaim(best.id, best.owner === 0 ? 1 : best.owner === 1 ? -1 : 0); }); }, 0);
