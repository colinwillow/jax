// ================================================================ THE CONSTRUCT, slice 1 (docs/CONSTRUCT.md; Colin's concepts images/reference/construct/*): the neutral zone /
// home base -- a white-box boot zone crossed with a machine architect's room, sanitized + polished + white, the deliberate CONTRAST to the dark rainy neon city.
// Sandbox ?sb=construct (DEV PLACES: THE CONSTRUCT), inside the game on its real systems. Its OWN DIMENSION: no city chunks (02 conChunkSkip), the sky /
// backdrops / weather / street plane hidden, a white fog + clear colour + a white-room env (conLight, at every scene render: the last word over the time of day).
//   THE HALL (round, R 36 m; HALL SIZE 90 = R 45): a polished white tile floor with neon INLAY RINGS (cyan / pink / cyan broken at the arches) + spokes, a
//   24 m tiered white wall with two walkable GALLERIES (8 m, 16 m) and a walkable top, PORTAL ARCHES on plinths (CON_BAYS rows: a STORY half + a MODES half) with lit stairs (empty glowing frames for
//   now: a dark glass panel where the hologram goes), the HUB TOWER (a purple / tan stepped ziggurat, 5 tiers of 2 m, core to 13 m), the floating segmented
//   RING (y 18, turning once per ~90 s, WALKABLE: it carries her -- the reward for the jetpack climb; RING: RIDE / DECOR), the cyan BEAM + its helix,
//   ~140 FLOATING CUBES (one InstancedMesh, bobbing) and static HOP CUBES (routes to both galleries + the arch tops), white floor-block clusters.
//   SCALE (her 1.75 m; jump 2.4, double 4.8, jetpack ~30 m): every walked rise <= 2 m; the tank refills on the ground here; no fall damage matters (no combat).
// DRAWS: the whole static hall (wall, arches, tower, blocks, hop cubes AND their neon) is ONE merged mesh in ONE material (white blocks + neon share it: a
//   per-vertex glow attribute -> emissive), the ring one more (same material), the cubes one instanced draw, the floor, the beam (+ helix), the portal panels:
//   ~6 draws + her. Floor reflection: PAINTED (a static emissive pool map + a white-room PMREM sheen, zero passes) / MIRROR (the hall drawn flipped under a
//   78 % floor, +5 draws, double tris) / OFF.
// COLLISION (its own, small): the arches sit at odd turns and the game's statics are axis boxes, so the hall keeps a list of ROTATED boxes (floor:
//   conFloor via 01 ugFloor, step-up within .35 m; sides: conPush after her axis moves, 10), ANNULUS surfaces (galleries, wall top, the ring: jump-through
//   from below) and a RADIAL wall clamp by height. No allocation per frame.
// Built once at the sandbox's first play frame, every program compiled then (renderer.compile). Debug: JAX.construct (CON, stat()).
var CON = { on: /[?&]sb=construct\b/.test(location.search), built: false, c: new THREE.Vector3(0, 0, -1500), R: 36, s: 1, H: 24, ringY: 18, ringR: 12,
  ringSpin: Math.PI * 2 / 90, ringA: 0, ride: true, her: true, wrun: true, spin: true, refl: 'PAINTED', cubesN: 140, beam: true, fog: true, ao: true, exp: 1, g: null, draws: 0, tris: 0,
  boxes: [], ann: [], hide: null, env: null, bg: new THREE.Color(0xf1f0f6), t: 0, err: 0,
  st: 'hall', go: null, act: new Array(8).fill(0), hidVis: new Map(), buildR: 0, bg0: null, env0: null, prevLz: [] };
(() => { const g = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } };
  if (g('jax.conBig', '0') === '1') CON.R = 45; CON.s = CON.R / 36; CON.ringR = 12 * (1 + (CON.s - 1) * .5);
  CON.ride = g('jax.conRide', '1') === '1'; CON.spin = g('jax.conSpin', '1') === '1'; CON.refl = g('jax.conRefl', 'PAINTED'); CON.cubesN = +g('jax.conCubes', 140) || 0;
  CON.beam = g('jax.conBeam', '1') === '1'; CON.fog = g('jax.conFog', '1') === '1'; CON.ao = g('jax.conAO', '1') === '1'; CON.her = g('jax.conHer', '1') === '1'; CON.wrun = g('jax.conWrun', '1') === '1'; CON.exp = +g('jax.conExp', 1) || 1; })();
const CONU = { uDis: { value: new THREE.Vector4(0, 0, 0, -1) }, uAct: { value: new Array(8).fill(0) }, uPT: { value: 0 }, uAO: { value: CON.ao ? 1 : 0 }, uGK: { value: 4.6 }, uT: { value: 0 } };
/* THE BAYS (Colin, Dec 11): the room is split in HALVES by the hub -- one whole half = STORY (one arch per story region, in order), the other = the ALTERNATE
   MODES (its own feel: warm amber inlay + wall slots). She arrives on the axis between them, facing the hub. A new arch = one row here (4-8 a half; past 6 a
   half the plinths crowd at R 36: HALL SIZE 90). The arches are empty glowing frames in slice 1 (no destinations). */
const CON_BAYS = [
  { id: 'story1', half: 'STORY', name: 'LEVEL 1 \u00b7 THE CITY', trim: 0x3fe8ff, dest: 'story' }, { id: 'story2', half: 'STORY', name: 'LEVEL 2', trim: 0x5fc6ff },
  { id: 'story3', half: 'STORY', name: 'LEVEL 3', trim: 0x8a9cff }, { id: 'story4', half: 'STORY', name: 'LEVEL 4', trim: 0x9b6bff },
  { id: 'arena', half: 'MODES', name: 'BALL ARENA', trim: 0xffb84a }, { id: 'garage', half: 'MODES', name: 'GARAGE', trim: 0xff3fd2 },
  { id: 'robugs', half: 'MODES', name: 'ROBUGS', trim: 0xffd25a }, { id: 'training', half: 'MODES', name: 'TRAINING', trim: 0x9fd8ff } ];
// a half's arches spread evenly over 40-150 deg from her spawn axis (she faces -z: STORY on her left = -x, MODES on her right = +x)
function conBayAngles() { const out = []; for (const [half, sd] of [['STORY', -1], ['MODES', 1]]) { const L = CON_BAYS.filter(B => B.half === half), n = L.length, a0 = n > 5 ? 28 : 40, a1 = n > 5 ? 160 : 150;
    L.forEach((B, i) => out.push({ B, phi: sd * (a0 + (i + .5) * (a1 - a0) / n) * Math.PI / 180, half })); } return out; }
const CONC = { white: 0xf4f3f7, pale: 0xe3e1ea, grey: 0xc9c6d3, plate: 0x3a3646, purple: 0xa66fb6, purple2: 0x8f5aa0, purple3: 0xb57fc2, tan: 0xf0c08a,
  pink: 0xff4fb8, cyan: 0x3fe8ff, mag: 0xff3fd2, TRIM: [0x3fe8ff, 0xffb84a, 0xff3fd2, 0x9b6bff, 0x9fd8ff, 0xffd25a] };
function conRng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function conChunkSkip(cx, cz) { if (!CON || !CON.on || CON.st === 'gone') return false; if (CON.st !== 'build') return true;   /* (02) its own dimension: no city chunk generates in the hall */
  return Math.hypot(cx * CH.size - player.pos.x, cz * CH.size - player.pos.z) > CON.buildR; }   /* THE BUILD-UP: the city's chunks are let in from her outward (each one materialises: 02 APPEAR) */
// the hall's physics are live in the hall and while it dissolves; from the build-up on she is in the city
function conPhys() { return CON.on && CON.built && (CON.st === 'hall' || CON.st === 'dissolve'); }
// THE DISSOLVE (every Construct material): 0.5 m cells drop out by distance from the arch she walked through (uDis.xyz), a little noise per cell, a cyan edge
const CONDIS = `if (uDis.w > 0.) { vec3 dq = floor(DWP * 2.); float dn = fract(sin(dot(dq, vec3(12.9898, 78.233, 37.719))) * 43758.5453); float dd = distance(DWP, uDis.xyz) + dn * 5.;
    if (dd < uDis.w) discard; disE = 1. - smoothstep(0., 2.2, dd - uDis.w); }`;
// ---- the block material: white blocks AND neon in one program (aG = glow: the vertex colour as emissive x uGK; aAO = the baked crease / floor-contact shade)
function conMat() { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .38, metalness: 0, envMapIntensity: .55 }); m.userData.noLook = true; m.userData.gi = 1;
  m.onBeforeCompile = s => { s.uniforms.uAO = CONU.uAO; s.uniforms.uGK = CONU.uGK;
    s.uniforms.uDis = CONU.uDis;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aG; attribute float aAO; varying float vG; varying float vAO; varying vec3 vWp;').replace('#include <begin_vertex>', `#include <begin_vertex>
  vG = aG; vAO = aAO; { vec4 cwp = vec4(transformed, 1.);
  #ifdef USE_INSTANCING
    cwp = instanceMatrix * cwp;
  #endif
    vWp = (modelMatrix * cwp).xyz; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uAO, uGK; uniform vec4 uDis; varying float vG; varying float vAO; varying vec3 vWp;')
      .replace('void main() {', 'void main() { float disE = 0.;\n' + CONDIS.replace(/DWP/g, 'vWp'))
      .replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.rgb *= mix(1., vAO, uAO) * (1. - vG * .75);')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n  totalEmissiveRadiance += vColor.rgb * vG * uGK + vec3(.4, 2.2, 2.6) * disE * 2.;'); };
  m.customProgramCacheKey = () => 'construct-blk'; return m; }
// ---- the geometry kit: every piece a chamfered box (kit cbox) or a plain box (neon), baked into the shared lists with colour / glow / AO
const _cM = new THREE.Matrix4(), _cM2 = new THREE.Matrix4(), _cQ = new THREE.Quaternion(), _cE = new THREE.Euler(), _cP = new THREE.Vector3(), _cS = new THREE.Vector3(1, 1, 1), _cC = new THREE.Color(), _cV = new THREE.Vector3();
// F = a frame {x, y, z, ry} (world, a turn about y); a piece at local (x, y, z) turned (rx, ry, rz); col = register a ROTATED BOX collider (her floor + sides)
function conBlk(L, F, w, h, d, x, y, z, col, opt = {}) { const glow = opt.glow || 0, ch = opt.ch ?? Math.min(.09, w * .1, h * .1, d * .1);
  let g = glow ? new THREE.BoxGeometry(w, h, d) : cbox(w, h, d, ch).clone(); if (g.index) { const n = g.toNonIndexed(); g.dispose(); g = n; } g.deleteAttribute('uv'); g.clearGroups(); if (g.attributes.uv1) g.deleteAttribute('uv1');
  _cE.set(opt.rx || 0, opt.ry || 0, opt.rz || 0); _cM.compose(_cP.set(x, y, z), _cQ.setFromEuler(_cE), _cS.set(1, 1, 1));
  _cM2.compose(_cP.set(F.x, F.y || 0, F.z), _cQ.setFromAxisAngle(_cV.set(0, 1, 0), F.ry || 0), _cS.set(1, 1, 1)).multiply(_cM); g.applyMatrix4(_cM2);
  const p = g.attributes.position, n = p.count, C = new Float32Array(n * 3), G = new Float32Array(n), A = new Float32Array(n); _cC.setHex(col);
  _cC.convertSRGBToLinear();
  let y0 = 1e9, y1 = -1e9; for (let i = 0; i < n; i++) { const yy = p.getY(i); if (yy < y0) y0 = yy; if (yy > y1) y1 = yy; }
  const base = opt.base ?? 0;
  for (let i = 0; i < n; i++) { const yy = p.getY(i), k = glow ? 1 : (.8 + .2 * Math.min(1, Math.max(0, (yy - base) / 2.6))) * (y1 - y0 > .01 ? .86 + .14 * (yy - y0) / (y1 - y0) : 1);
    C[i * 3] = _cC.r; C[i * 3 + 1] = _cC.g; C[i * 3 + 2] = _cC.b; G[i] = glow; A[i] = k; }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('aG', new THREE.BufferAttribute(G, 1)); g.setAttribute('aAO', new THREE.BufferAttribute(A, 1)); L.push(g);
  if (opt.solid) { const cs = Math.cos(F.ry || 0), sn = Math.sin(F.ry || 0), wx = F.x + cs * x + sn * z, wz = F.z - sn * x + cs * z, ry = (F.ry || 0) + (opt.ry || 0);
    CON.boxes.push({ x: wx, z: wz, c: Math.cos(ry), s: Math.sin(ry), hx: w / 2, hz: d / 2, y0: (F.y || 0) + y - h / 2, y1: (F.y || 0) + y + h / 2 }); }
  return g; }
const conGlow = (L, F, w, h, d, x, y, z, col, k = 1, opt = {}) => conBlk(L, F, w, h, d, x, y, z, col, Object.assign({ glow: k }, opt));
// the inverted-triangle SIGIL (the game's mark): three neon bars on a face, centred at (x, y), facing +z at z
function conSigil(L, F, x, y, z, s, col, k = 1.2) { const t = s * .14, h = s * .866;
  conGlow(L, F, s, t, .05, x, y + h / 3, z, col, k); for (const sd of [-1, 1]) conGlow(L, F, s * 1.02, t, .05, x + sd * s / 4, y - h / 6 + .0, z, col, k, { rz: sd * Math.PI / 3 }); }
function conMerge(L) { const g = mergeGeometries(L); for (const q of L) q.dispose(); L.length = 0; g.computeBoundingSphere(); return g; }
// ---- THE PORTAL ARCH (portal_arch.webp): plinth + 6 lit steps + cheeks, two block pillars on stepped buttresses, 9 voussoirs + the sigil keystone, neon jamb
function conArch(L, P, F, trim, half, idx = 0) { const W = CONC.white, PA = CONC.pale, cy = CONC.cyan;
  conBlk(L, F, 10, 1.2, 5, 0, .6, 0, W, { solid: 1, ch: .1 }); conGlow(L, F, 9.6, .06, .06, 0, 1.14, 2.52, cy, 1);   /* the plinth + its lit lip */
  for (let i = 0; i < 6; i++) { const top = 1.2 - .2 * (i + 1); conBlk(L, F, 5, top, .42, 0, top / 2, 2.5 + .2 + i * .4, i % 2 ? W : PA, { solid: 1, ch: .03 }); conGlow(L, F, 4.6, .045, .04, 0, top - .07, 2.5 + .41 + i * .4, cy, 1.1); }
  for (const sd of [-1, 1]) { [[1.2, 2.5, 3.3], [.8, 3.3, 4.1], [.4, 4.1, 4.9]].forEach(([hh, z0, z1]) => conBlk(L, F, .9, hh, z1 - z0, sd * 2.95, hh / 2, (z0 + z1) / 2, PA, { solid: 1, ch: .05 }));
    conGlow(L, F, .05, .05, 2.3, sd * 2.5, .05, 3.7, cy, 1);
    // the buttress (stepped, the sigil on its face) + the pillar courses
    conBlk(L, F, 1.7, 3.0, 3.2, sd * 4.95, 1.2 + 1.5, 0, W, { solid: 1, ch: .1 }); conSigil(L, F, sd * 4.95, 2.5, 1.62, .85, trim); conGlow(L, F, 1.4, .07, .05, sd * 4.95, 1.42, 1.62, trim, 1);
    conBlk(L, F, 1.2, 1.4, 2.6, sd * 4.75, 4.9, -.1, PA, { solid: 1, ch: .08 }); conGlow(L, F, .07, .9, .05, sd * 4.75, 4.9, 1.21, cy, 1);
    conBlk(L, F, 2.6, 1.6, 3.0, sd * 3.175, 2.0, 0, PA, { solid: 1, ch: .1 });
    [[2.8, 3.9], [3.9, 4.9], [4.9, 5.9]].forEach(([y0, y1], k) => conBlk(L, F, 2.15 - (k % 2) * .1, y1 - y0 - .02, 2.4 + (k % 2) * .12, sd * 3.175, (y0 + y1) / 2, 0, k % 2 ? PA : W, { ch: .08 }));
    CON.boxes.push(conBox(F, sd * 3.175, 0, 1.075, 1.2, 2.8, 5.9));
    conGlow(L, F, .07, 4.7, .3, sd * 2.13, 1.2 + 2.35, .7, trim, 1.2); conGlow(L, F, .07, 4.7, .3, sd * 2.13, 1.2 + 2.35, -.7, trim, .9);   /* the jamb neon */
    conGlow(L, F, .1, .45, .05, sd * 3.6, 4.4, 1.22, cy, 1); }
  // the arch: 9 voussoirs (the top one = the keystone), the neon inner arc
  const cyA = 5.9, r0 = 2.1, r1 = 4.25, rm = (r0 + r1) / 2;
  for (let j = 0; j < 9; j++) { const a = (j + .5) * Math.PI / 9, x = rm * Math.cos(a), y = cyA + rm * Math.sin(a);
    if (j !== 4) conBlk(L, F, 2 * rm * Math.sin(Math.PI / 18) * .97, r1 - r0, 2.2 + (j % 2) * .1, x, y, 0, j % 2 ? PA : W, { rz: a - Math.PI / 2, ch: .08 });
    conGlow(L, F, 2 * (r0 + .05) * Math.sin(Math.PI / 18) * 1.02, .09, .32, (r0 + .02) * Math.cos(a), cyA + (r0 + .02) * Math.sin(a), .7, trim, 1.2, { rz: a - Math.PI / 2 });
    conGlow(L, F, 2 * (r0 + .05) * Math.sin(Math.PI / 18) * 1.02, .09, .32, (r0 + .02) * Math.cos(a), cyA + (r0 + .02) * Math.sin(a), -.7, trim, .9, { rz: a - Math.PI / 2 });
    if (j % 2 === 0 && j !== 4) conGlow(L, F, .5, .1, .05, (r1 - .45) * Math.cos(a), cyA + (r1 - .45) * Math.sin(a), 1.11, cy, 1, { rz: a - Math.PI / 2 }); }
  conBlk(L, F, 2.3, 2.5, 2.8, 0, cyA + 3.15, 0, W, { ch: .12 }); conBlk(L, F, 1.7, 1.7, .1, 0, cyA + 3.2, 1.42, CONC.plate, { ch: .03 }); conSigil(L, F, 0, cyA + 3.15, 1.5, 1.0, trim, 1.4);
  conGlow(L, F, 1.4, .08, .05, 0, cyA + 2.2, 1.43, cy, 1);
  CON.boxes.push(conBox(F, -2.8, 0, 1.45, 1.1, 5.9, 9.2), conBox(F, 2.8, 0, 1.45, 1.1, 5.9, 9.2), conBox(F, 0, 0, 1.4, 1.4, 8.0, cyA + 4.4));
  // the opening: the dark glass panel (its own draw: conPortals), its local x / y in aL
  { const s = new THREE.Shape(); s.moveTo(-r0, 1.2); s.lineTo(r0, 1.2); s.lineTo(r0, cyA); s.absarc(0, cyA, r0, 0, Math.PI, false); s.lineTo(-r0, 1.2);
    const g = new THREE.ShapeGeometry(s, 16), n = g.attributes.position.count, aL = new Float32Array(n * 2), C = new Float32Array(n * 3); _cC.setHex(trim).convertSRGBToLinear();
    _cC.setHex(half === 'MODES' ? 0xffa82e : 0x2fe0ff).convertSRGBToLinear();   /* the membrane: STORY cyan / MODES amber (the trim keeps each arch's own colour) */
    for (let i = 0; i < n; i++) { aL[i * 2] = g.attributes.position.getX(i); aL[i * 2 + 1] = g.attributes.position.getY(i); C.set([_cC.r, _cC.g, _cC.b], i * 3); }
    g.deleteAttribute('uv'); g.deleteAttribute('normal'); g.setAttribute('aL', new THREE.BufferAttribute(aL, 2)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('aI', new THREE.BufferAttribute(new Float32Array(n).fill(idx), 1));
    g.applyMatrix4(_cM.compose(_cP.set(F.x, 0, F.z), _cQ.setFromAxisAngle(_cV.set(0, 1, 0), F.ry), _cS.set(1, 1, 1))); P.push(g); } }
function conBox(F, x, z, hx, hz, y0, y1) { const cs = Math.cos(F.ry || 0), sn = Math.sin(F.ry || 0); return { x: F.x + cs * x + sn * z, z: F.z - sn * x + cs * z, c: cs, s: sn, hx, hz, y0, y1 }; }
// ---- THE HUB TOWER (hub_tower.webp): purple stepped tiers, tan corner slabs, pink slots, the cyan stair strip, sigils; the core to 13 m
function conTower(L, c) { const F0 = { x: c.x, z: c.z, ry: 0 }, PU = CONC.purple, P2 = CONC.purple2, P3 = CONC.purple3, TN = CONC.tan, PK = CONC.pink, CY = CONC.cyan;
  for (let k = 0; k < 5; k++) { const hs = 8 - 1.4 * k, y0 = 2 * k, yc = y0 + 1;
    conBlk(L, F0, 2 * hs, 2, 2 * hs, 0, yc, 0, k % 2 ? P2 : PU, { solid: 1, ch: .14, base: 0 });
    for (let q = 0; q < 4; q++) { const F = { x: c.x, z: c.z, ry: q * Math.PI / 2 };
      for (const sd of [-1, 1]) { conBlk(L, F, 1.25, 1.95, 1.25, sd * (hs - .5), yc + .02, hs - .5, TN, { ch: .1 });   /* the corner slabs (tan) */
        conBlk(L, F, 1.4, 1.7, .55, sd * 1.75, yc, hs + .2, P3, { ch: .08 }); conGlow(L, F, .18, 1.1, .05, sd * 1.75, yc, hs + .49, CY, 1.1);   /* the buttresses + cyan slots */
        conGlow(L, F, Math.max(.6, hs * .55 - 1.4), .2, .05, sd * (2.6 + Math.max(.6, hs * .55 - 1.4) / 2), yc + .45, hs + .02, PK, 1.2);   /* the pink slots */
        if (k < 3) conBlk(L, F, 1.6, 1.2, .5, sd * (hs - 2.6), yc - .3, hs + .15, P2, { ch: .07 }); }
      for (let b = 0; b < 3; b++) conGlow(L, F, 1.5, .14, .05, 0, y0 + .4 + b * .6, hs + .02, CY, 1.3);   /* the cyan stair strip, up the front of each face */
      if (k === 2) { conBlk(L, F, 2.3, 1.7, .3, 0, yc, hs + .1, P2, { ch: .05 }); conSigil(L, F, 0, yc, hs + .27, 1.0, PK, 1.4); } } }
  conBlk(L, F0, 3.4, 3, 3.4, 0, 11.5, 0, P3, { solid: 1, ch: .14 });
  for (let q = 0; q < 4; q++) { const F = { x: c.x, z: c.z, ry: q * Math.PI / 2 }; for (const sd of [-1, 1]) conBlk(L, F, .9, 2.8, .9, sd * 1.45, 11.5, 1.45, TN, { ch: .08 });
    conGlow(L, F, .25, 2.2, .05, 0, 11.5, 1.72, PK, 1.3); conBlk(L, F, 1.8, .5, .5, 0, 13.15, 1.3, P2, { ch: .05 }); conGlow(L, F, 1.2, .1, .05, 0, 13.15, 1.56, CY, 1.4); }
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; conGlow(L, { x: c.x, z: c.z, ry: a }, .55, .12, .12, 0, 13.06, 1.1, CY, 1.6); } }
// ---- THE RING (its own mesh: it turns): 48 chord pieces, tan armour every 4th, a sigil block at 4 points, pink bands in + out, cyan slots
function conRingGeo(R) { const L = [], N = 48, PU = CONC.purple, P2 = CONC.purple2, TN = CONC.tan, PK = CONC.pink, CY = CONC.cyan, w = 2 * Math.PI * R / N * 1.03;
  for (let i = 0; i < N; i++) { const a = i * 2 * Math.PI / N, F = { x: R * Math.sin(a), z: R * Math.cos(a), ry: a, y: 0 };
    conBlk(L, F, w, 1.6, 2.4, 0, 0, 0, i % 2 ? PU : P2, { ch: .1 });
    conGlow(L, F, w * 1.01, .2, .05, 0, .15, 1.22, PK, 1.3); conGlow(L, F, w * 1.01, .2, .05, 0, .15, -1.22, PK, 1.3); conGlow(L, F, w * 1.01, .05, .3, 0, .81, -.95, PK, 1.1);
    if (i % 4 === 0 && i % 12 !== 0) { conBlk(L, F, 1.55, 1.95, 2.95, 0, .02, 0, TN, { ch: .12 }); conGlow(L, F, .7, .16, .05, 0, -.35, 1.49, CY, 1.3); }
    else if (i % 12 === 0) { conBlk(L, F, 1.9, 2.1, 3.1, 0, .05, 0, P2, { ch: .12 }); conSigil(L, F, 0, .2, 1.57, 1.0, PK, 1.5); conGlow(L, F, .9, .14, .05, 0, -.75, 1.57, CY, 1.4); conSigil(L, F, 0, .2, -1.57, 1.0, PK, 1.2); }
    else if (i % 2) conGlow(L, F, .45, .14, .05, 0, -.4, 1.22, CY, 1.1); }
  return conMerge(L); }
// ---- THE WALL: three receding tiers of white blocks, gallery slabs (8, 16), the top cap; cyan strips under every lip; vertical cyan slots
function conWall(L, c, R) { const N = Math.round(2 * Math.PI * R / 4.8), W = CONC.white, PA = CONC.pale, CY = CONC.cyan;
  const T = [[R, 0, 7.6, 2], [R + 1.5, 8, 15.6, 2], [R + 3, 16, 24, 1]];
  for (let i = 0; i < N; i++) { const a = (i + .5) * 2 * Math.PI / N, sn = Math.sin(a), cs = Math.cos(a);
    for (const [r, y0, y1, n] of T) { const F = { x: c.x + r * sn, z: c.z + r * cs, ry: a + Math.PI }, w = 2 * r * Math.sin(Math.PI / N) * 1.02, h = (y1 - y0) / n;
      for (let k = 0; k < n; k++) conBlk(L, F, w * (1 - .015 * ((i + k) % 2)), h - .04, 1.0 + .12 * ((i + k) % 2), 0, y0 + h * (k + .5), -.5, (i + k) % 3 ? W : PA, { ch: .1 });
      const wc = sn > .2 ? 0xffb84a : CY; /* the MODES half (her right, +x): warm */
      if (i % 2 === 1) conGlow(L, F, .16, (y1 - y0) * .55, .05, 0, (y0 + y1) / 2, .04, wc, 1.2); else conGlow(L, F, w * .55, .1, .05, 0, y0 + (y1 - y0) * .3, .04, i % 4 ? wc : CONC.pink, 1.1); }   /* the MODES half (her right, -x): warm slots */
    for (const [ri, ro, y, lip] of [[R - 2.2, R + 1.5, 8, 1], [R - .5, R + 3, 16, 1], [R + 3, R + 6.5, 24.6, 0]]) { const rc = (ri + ro) / 2, F = { x: c.x + rc * sn, z: c.z + rc * cs, ry: a + Math.PI }, w = 2 * ro * Math.sin(Math.PI / N) * 1.02;
      conBlk(L, F, w, .4, ro - ri, 0, y - .2, 0, PA, { ch: .06 }); if (lip) conGlow(L, F, 2 * ri * Math.sin(Math.PI / N) * 1.04, .07, .05, 0, y - .3, (ro - ri) / 2 + .02, CY, 1.3); } }
  CON.ann.push({ r0: R - 2.2, r1: R + 1.5, y: 8 }, { r0: R - .5, r1: R + 3, y: 16 }, { r0: R + 3, r1: R + 6.5, y: 24.6 }); }
// floor-block clusters (the ref's foreground cubes: white, a cyan base strip, a pink sigil) + the HOP CUBES (routes up the wall)
function conBlocks(L, c, R, rng) { const W = CONC.white, PA = CONC.pale, CY = CONC.cyan, PK = CONC.pink, s = CON.s;
  const cluster = (phi, r, big) => { const F = { x: c.x + r * Math.sin(phi), z: c.z + r * Math.cos(phi), ry: phi + Math.PI };
    const L2 = big ? [[0, 0, 2.2, 1.6, 2.2], [2.0, .4, 1.6, 1.0, 1.8], [-.4, -1.9, 1.6, 1.2, 1.4]] : [[0, 0, 1.4, 1.1, 1.4]];
    for (const [x, z, w, h, d] of L2) { conBlk(L, F, w, h, d, x, h / 2, z, rng() < .5 ? W : PA, { solid: 1, ch: .1 }); conGlow(L, F, w * .9, .06, .05, x, .1, z + d / 2 + .01, CY, 1.3);
      if (w > 1.5) conSigil(L, F, x, h * .55, z + d / 2 + .02, Math.min(.8, h * .5), PK, 1.3); } };
  for (const sd of [-1, 1]) { cluster(sd * .33, 25 * s, 1); cluster(sd * .62, 15 * s, 0); cluster(Math.PI + sd * .5, 16 * s, 0); cluster(sd * 2.1, 22 * s, 1); }
  // the HOP ROUTES in three wall gaps (60, 180, 300 deg): floor block -> cubes (rise <= 2 m) -> the 8 m gallery -> cubes -> the 16 m gallery
  for (const phi of [.4, Math.PI]) {   /* south: beside her arrival lane, on the STORY side */ const ux = Math.sin(phi), uz = Math.cos(phi), tx = Math.cos(phi), tz = -Math.sin(phi);
    for (const [r, t, top, sz] of [[R - 7, 0, 1.2, 2.2], [R - 6, 2.8, 3.0, 1.6], [R - 5, .4, 5.0, 1.6], [R - 4, -2.4, 7.0, 1.6], [R - 4, 3.0, 10.0, 1.6], [R - 5, 5.5, 12.0, 1.6], [R - 3, 7.6, 14.0, 1.6]]) {
      const F = { x: c.x + ux * r + tx * t, z: c.z + uz * r + tz * t, ry: phi + Math.PI }, h = top < 2 ? top : sz;
      conBlk(L, F, sz, h, sz, 0, top - h / 2, 0, W, { solid: 1, ch: .09 }); conGlow(L, F, sz * .7, .07, .05, 0, top - h + .25, sz / 2 + .01, CY, 1.4); conGlow(L, F, .07, sz * .5, .05, -sz / 2 + .2, top - h / 2, sz / 2 + .01, CY, 1.1); } } }
// ---- THE FLOOR: polished white tiles (2 m, grout from world x / z), the neon INLAY rings + spokes (exact, in the shader), the PAINTED reflection map
function conFloorMat(R, arches) { const m = new THREE.MeshStandardMaterial({ color: 0xe4e2ec, roughness: .1, metalness: 0, envMapIntensity: 1.0, emissive: 0xffffff, emissiveIntensity: CON.refl === 'PAINTED' ? .7 : 0, emissiveMap: conPaint(R, arches) });
  m.userData.noLook = true; m.userData.gi = 1; const AX = new Array(16).fill(99); arches.forEach((A, i) => { if (i < 16) AX[i] = A.phi; });
  const U = { uA: { value: AX }, uPT: CONU.uPT, uR: { value: new THREE.Vector4(9 * CON.s, 14 * CON.s, 22 * CON.s, R - 1.3) }, uC: { value: new THREE.Vector2(CON.c.x, CON.c.z) }, uGK: CONU.uGK };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vFW;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n  vFW = (modelMatrix * vec4(transformed, 1.)).xz;');
    s.uniforms.uDis = CONU.uDis;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uA[16]; uniform float uPT; uniform vec4 uR; uniform vec2 uC; uniform float uGK; uniform vec4 uDis; varying vec2 vFW;')
      .replace('void main() {', 'void main() { float disE = 0.;\n' + CONDIS.replace(/DWP/g, 'vec3(vFW.x, 0., vFW.y)'))
      .replace('#include <color_fragment>', `#include <color_fragment>
  vec2 fp = vFW - uC; vec2 tq = fp / 2.; vec2 tf = fract(tq); vec2 tw = fwidth(tq) * 1.2 + .006; float grout = max(1. - smoothstep(0., tw.x, min(tf.x, 1. - tf.x)), 1. - smoothstep(0., tw.y, min(tf.y, 1. - tf.y)));
  float th = fract(sin(dot(floor(tq), vec2(12.9898, 78.233))) * 43758.5453); diffuseColor.rgb *= (.96 + th * .07) * (1. - grout * .38);
  float rr = length(fp), an = atan(fp.x, fp.y), aw = fwidth(rr) + .01; vec3 inl = vec3(0.);
  inl += vec3(.25, .9, 1.) * (1. - smoothstep(.06, .06 + aw, abs(rr - uR.x))) + vec3(.25, .9, 1.) * (1. - smoothstep(.04, .04 + aw, abs(rr - uR.x * .56)));
  inl += vec3(1., .25, .85) * ((1. - smoothstep(.07, .07 + aw, abs(rr - uR.y + .3))) + (1. - smoothstep(.05, .05 + aw, abs(rr - uR.y - .3))));
  float sp8 = rr * abs(mod(an + .3927, .7854) - .3927); inl += vec3(.25, .9, 1.) * (1. - smoothstep(.05, .05 + fwidth(sp8) + .01, sp8)) * step(uR.x + .2, rr) * step(rr, uR.y - .6);
  inl += vec3(.25, .9, 1.) * (1. - smoothstep(.05, .05 + aw, abs(rr - uR.w)));
  float sect = 9.; for (int i = 0; i < 16; i++) { float d = abs(mod(an - uA[i] + 3.14159, 6.28318) - 3.14159); sect = min(sect, d); } /* the angle to the nearest arch axis */
  vec3 hcol = fp.x > 0. ? vec3(1., .6, .18) : vec3(.25, .9, 1.); /* MODES amber (her right, +x) / STORY cyan */
  inl += hcol * (1. - smoothstep(.07, .07 + aw, abs(rr - uR.z))) * smoothstep(.05, .07, sect);
  float sp = rr * sect, spw = fwidth(sp) + .01; inl += vec3(1., .25, .85) * (1. - smoothstep(.06, .06 + spw, abs(sp - 1.3))) * step(uR.z + .6, rr) * step(rr, uR.z + 2.6) * step(sect, .2);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.1), clamp(inl.r + inl.b, 0., 1.) * .6);
  vec3 pe = texture2D(emissiveMap, vEmissiveMapUv).rgb; float pl = max(pe.r, max(pe.g, pe.b)); /* the PAINTED reflection as a TINT: the colour of what stands above, not a white wash */
  vec3 hue = pe / max(pl, .001); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * hue * hue, clamp(pl * uPT, 0., .9));`)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n  totalEmissiveRadiance += inl * uGK * .9 + vec3(.4, 2.2, 2.6) * disE * 2.;'); };
  m.customProgramCacheKey = () => 'construct-floor'; return m; }
// the painted reflection (chamber 08e chbFloorGlow's trick): the hub's purple + pink under it, the beam's cyan core, each arch's colour pooled in front of it,
// the ring's pink + the wall's cyan as faint bands -- painted once into a 512 map over the disc (u, v = the disc's own uv)
function conPaint(R, arches) { const S = 512, cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d'), Rf = R + 7, px = x => S / 2 + x * S / (2 * Rf), pz = z => S / 2 + z * S / (2 * Rf) /* (the disc's v = 1 is world -z: canvas top) */, k = S / (2 * Rf);
  g.fillStyle = '#000'; g.fillRect(0, 0, S, S); g.globalCompositeOperation = 'lighter';
  const pool = (x, z, rx, rz, rot, col, a) => { const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`); g.save(); g.translate(px(x), pz(z)); g.rotate(rot); g.scale(rx * k, rz * k); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); };
  const band = (r, w, col, a) => { g.strokeStyle = `rgba(${col},${a})`; g.lineWidth = w * k; g.beginPath(); g.arc(px(0), pz(0), r * k, 0, 7); g.stroke(); };
  pool(0, 0, 13, 13, 0, '150,80,170', .85); pool(0, 0, 10, 10, 0, '255,79,184', .45); pool(0, 9, 5.5, 10, 0, '166,111,182', .7); pool(0, 13, 2.2, 9, 0, '255,79,184', .5);   /* the hub + its streak toward her arrival */
  pool(0, 0, 3.2, 3.2, 0, '63,232,255', 1); pool(0, 11, 1.3, 13, 0, '63,232,255', .75);   /* the beam: its core under the tower + its streak */
  band(CON.ringR, 3.4, '255,79,184', .3); band(CON.ringR + 1.6, .8, '240,192,138', .2); band(R - .6, 1.8, '63,232,255', .35);
  for (const A of arches) { const r = A.r - 4.5, x = r * Math.sin(A.phi), z = r * Math.cos(A.phi), c = new THREE.Color(A.trim); pool(x, z, 2.6, 7.5, -A.phi, `${c.r * 255 | 0},${c.g * 255 | 0},${c.b * 255 | 0}`, .95); pool(x * .93, z * .93, 1.4, 4, -A.phi, '255,255,255', .25); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; }
// the white room's env (the floor's + the blocks' sheen): a small PMREM of a white box with cyan / pink strips, built once
function conEnvMake() { try { const sc = new THREE.Scene(), b = new THREE.Mesh(new THREE.BoxGeometry(60, 30, 60), new THREE.MeshBasicMaterial({ color: 0xeeedf4, side: THREE.BackSide })); b.position.y = 12; sc.add(b);
    const st = (w, h, d, x, y, z, col, k) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k) })); m.position.set(x, y, z); sc.add(m); };
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, x = Math.sin(a) * 29, z = Math.cos(a) * 29; st(Math.abs(Math.cos(a)) * 50 + 1, .6, Math.abs(Math.sin(a)) * 50 + 1, x, 7.6, z, CONC.cyan, 1.6); }
    st(14, 4, 14, 0, 3, 0, CONC.purple, 1); st(26, .8, 26, 0, 18, 0, CONC.pink, 1.4); st(2, 26, 2, 0, 20, 0, CONC.cyan, 2);
    const pm = new THREE.PMREMGenerator(renderer), t = pm.fromScene(sc, .03, .1, 60, { size: 128 }).texture; pm.dispose(); sc.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); return t; } catch (e) { console.warn('construct env', e); return null; } }
// ---- the beam (+ two helix ribbons in the same draw: aK 0 = the column, 1 = a ribbon) and the portal panels (dark glass, a glowing rim, a faint cube grid)
function conBeam(c, R) { const cyl = new THREE.CylinderGeometry(1.0, 1.0, 22, 24, 1, true); cyl.translate(0, 13 + 11, 0); const parts = [cyl];
  for (const ph of [0, Math.PI]) { const pts = []; for (let i = 0; i <= 140; i++) { const u = i / 140, a = ph + u * Math.PI * 2 * 3.2; pts.push(new THREE.Vector3(1.75 * Math.sin(a), 12.8 + u * 9.5, 1.75 * Math.cos(a))); }
    parts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, .05, 5, false)); }
  for (const g of parts) { const n = g.attributes.position.count, k = new Float32Array(n).fill(g === cyl ? 0 : 1); g.setAttribute('aK', new THREE.BufferAttribute(k, 1)); g.deleteAttribute('uv'); }
  const g = mergeGeometries(parts.map(p => p.index ? p.toNonIndexed() : p)); parts.forEach(p => p.dispose()); g.translate(c.x, 0, c.z);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uT: CONU.uT }, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
    vertexShader: 'attribute float aK; varying float vK; varying vec3 vN, vV; varying float vY; void main() { vK = aK; vY = position.y; vec4 mv = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: `uniform float uT; varying float vK; varying vec3 vN, vV; varying float vY;
      void main() { vec3 cy = vec3(.08, .82, 1.);   /* (1605) ALPHA-blended, not additive: over the white room additive light reads white -- now the body is CYAN, the core near-white */
        if (vK > .5) { float p = .75 + .25 * sin(vY * 3. - uT * 5.); gl_FragColor = vec4(mix(cy, vec3(.75, 1., 1.), .25 * p), .95); return; }
        float f = abs(dot(normalize(vN), normalize(vV))), st = .8 + .2 * sin(vY * 1.7 - uT * 4.) * sin(vY * .6 + uT * 1.3);
        float fade = smoothstep(13., 14.2, vY) * (1. - smoothstep(26., 35., vY)), core = smoothstep(.82, .98, f);
        gl_FragColor = vec4(mix(cy * (.75 + .25 * st), vec3(.85, 1., 1.), core), (.35 + .55 * pow(f, 1.5)) * fade); }` }));
  m.frustumCulled = false; m.renderOrder = 4; return m; }
function conPortals(L) { const g = mergeGeometries(L); L.forEach(q => q.dispose());
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uT: CONU.uT, uAct: CONU.uAct, uDis: CONU.uDis }, vertexColors: true, side: THREE.DoubleSide,
    vertexShader: 'attribute vec2 aL; attribute float aI; varying vec2 vL; varying vec3 vC; varying float vI; varying vec3 vWp; void main() { vL = aL; vC = color; vI = aI; vWp = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float uT; uniform float uAct[8]; uniform vec4 uDis; varying vec2 vL; varying vec3 vC; varying float vI; varying vec3 vWp;
      float h1(float n) { return fract(sin(n * 91.3458) * 47453.5453); }
      /* THE PREVIEW (an arch she walks up to): its world -- for STORY the city: a dusk-violet sky, three layers of block towers with lit windows
         (magenta / cyan), the rain falling through it */
      vec3 cityPreview(float x, float y, float t) { vec2 u = vec2(x, y - 1.2); vec3 c = mix(vec3(.05, .02, .09), vec3(.22, .05, .26), smoothstep(0., 6.8, u.y));
        for (int L = 2; L >= 0; L--) { float fl = float(L), sc = 1.1 + fl * .35, px = (u.x + fl * 1.7 + t * .04 * (3. - fl)) * sc, id = floor(px);
          float h = .9 + fl * 1.35 + h1(id * 3.7 + fl * 11.) * (1.6 + fl * 1.1);
          if (u.y < h) { vec2 wq = vec2(px * 3., u.y * 3.2); vec2 wf = fract(wq); float lit = step(.55, h1(dot(floor(wq), vec2(1.7, 57.3)) + fl));
            float win = step(.22, wf.x) * step(wf.x, .78) * step(.28, wf.y) * step(wf.y, .72) * lit;
            vec3 wc = mix(vec3(1., .22, .75), vec3(.2, .9, 1.), step(.5, h1(id + fl * 5.)));
            c = mix(vec3(.02, .012, .035), vec3(.07, .03, .11), (2. - fl) * .5) + win * wc * (.9 - fl * .2); } }
        float rx = floor(u.x * 14.); float rain = step(.93, fract(u.y * .55 + t * 1.6 + h1(rx) * 9.)) * step(.6, h1(rx + 3.));
        return c + vec3(.5, .7, 1.) * rain * .35; }
      void main() { if (uDis.w > 0.) { float dd = distance(vWp, uDis.xyz); if (dd < uDis.w) discard; }
        float x = vL.x, y = vL.y; float d = y < 5.9 ? 2.1 - abs(x) : 2.1 - length(vec2(x, y - 5.9)); d = min(d, y - 1.2);
        float t = uT, w1 = sin(y * 3.1 - t * 1.7 + sin(x * 2.3 + t * .9) * 1.3), w2 = sin(x * 4.4 + t * 1.2 + y * 1.3), w3 = sin((x + y) * 7. - t * 3.1);
        float sh = .5 + .3 * w1 + .2 * w2;   /* the membrane's slow interference */
        vec2 q = vec2(x * 2.4, y * 2.4 - t * .7); vec2 f = fract(q); float rnd = fract(sin(dot(floor(q), vec2(12.9898, 78.233))) * 43758.5453);
        float cell = step(.82, rnd) * (1. - smoothstep(.28, .42, max(abs(f.x - .5), abs(f.y - .5)))) * (.5 + .5 * sin(t * 2. + rnd * 30.));   /* little cubes rising through it */
        vec3 c = vC * (.32 + .3 * sh + .06 * w3) + vec3(.9, .95, 1.) * pow(max(sh, 0.), 5.) * .22 + vC * cell * .45 + vC * exp(-d * 2.4) * 1.2;
        c *= .85 + .15 * smoothstep(1.2, 4., y);
        float act = 0.; for (int i = 0; i < 8; i++) if (abs(vI - float(i)) < .5) act = uAct[i];
        if (act > .001) { vec3 pv = cityPreview(x + sin(y * 2. + t * 2.) * .03 * (1. - act), y, t);   /* the world shows through, the membrane thins to a rim + a few ripples */
          c = mix(c, pv + vC * (exp(-d * 3.) * 1.6 + pow(max(sh, 0.), 6.) * .15 + cell * .2), act); }
        gl_FragColor = vec4(c, 1.); }` }));
  m.frustumCulled = false; return m; }
// ---- THE BUILD
function conBuild() { if (CON.built) return; CON.built = true; const c = CON.c, R = CON.R, s = CON.s, G = CON.g = new THREE.Group(); G.name = 'the construct'; scene.add(G);
  const rng = conRng(77), L = [], La = [], Lt = [], PL = [], mat = conMat(), arches = [];
  for (const { B, phi, half } of conBayAngles()) { const r = 30 * s, F = { x: c.x + r * Math.sin(phi), z: c.z + r * Math.cos(phi), ry: phi + Math.PI }; arches.push({ id: B.id, name: B.name, half, phi, r, trim: B.trim, F }); conArch(La, PL, F, B.trim, half, arches.length - 1); }
  CON.arches = arches;
  conTower(Lt, c); conWall(L, c, R); conBlocks(La, c, R, rng);
  const hall = new THREE.Mesh(conMerge(L), mat), tower = new THREE.Mesh(conMerge(Lt), mat), archM = new THREE.Mesh(conMerge(La), mat);   /* the wall / the hub / the arches + blocks: 3 draws, one program */
  for (const m of [hall, tower, archM]) { m.frustumCulled = false; G.add(m); } CON.hall = hall; CON.tower = tower; CON.archM = archM;
  // the ring
  const rg = conRingGeo(CON.ringR), ring = new THREE.Mesh(rg, mat); ring.position.set(c.x, CON.ringY, c.z); ring.frustumCulled = false; G.add(ring); CON.ring = ring;
  CON.ringAnn = { r0: CON.ringR - 1.2, r1: CON.ringR + 1.2, y: CON.ringY + .8, ring: 1 }; CON.ann.push(CON.ringAnn);
  // the floor
  const fl = new THREE.Mesh(new THREE.CircleGeometry(R + 7, 96).rotateX(-Math.PI / 2), conFloorMat(R, arches)); fl.position.set(c.x, 0, c.z); fl.receiveShadow = true; fl.renderOrder = -1; G.add(fl); CON.floor = fl;
  // the beam, the portals
  CON.beamM = conBeam(c, R); G.add(CON.beamM); CON.beamM.visible = CON.beam; CON.portal = conPortals(PL); G.add(CON.portal);
  // the floating cubes (one InstancedMesh): a high band over the hall + a mid band near the wall, each bobbing + turning
  { const L2 = []; conBlk(L2, { x: 0, z: 0, ry: 0 }, 1, 1, 1, 0, 0, 0, CONC.white, { ch: .07 }); conGlow(L2, { x: 0, z: 0, ry: 0 }, .62, .06, .02, 0, -.3, .505, CONC.cyan, 1.3); conGlow(L2, { x: 0, z: 0, ry: 0 }, .02, .06, .62, .505, -.3, 0, CONC.cyan, 1.3);
    conGlow(L2, { x: 0, z: 0, ry: 0 }, .06, .45, .02, -.3, .1, .505, CONC.cyan, 1.1); const g = conMerge(L2); g.attributes.aAO.array.fill(1);
    const N = 140, m = new THREE.InstancedMesh(g, mat, N); m.frustumCulled = false; CON.cubes = m; CON.cubeD = [];
    for (let i = 0; i < N; i++) { let x, y, z, r, a; for (let t = 0; t < 30; t++) { const hi = i < 84; a = rng() * Math.PI * 2; r = hi ? 4 + rng() * (R - 6) : R - 11 + rng() * 8; y = hi ? 20 + rng() * 15 : 6 + rng() * 12;
        if (r < CON.ringR + 3.5 && r > CON.ringR - 3.5 && y > 15 && y < 22) continue; if (r < 4 && y < 36) continue; if (!hi && y < 13 && arches.some(A => Math.abs(Math.atan2(Math.sin(a - A.phi), Math.cos(a - A.phi))) < .3)) continue; break; }
      x = c.x + r * Math.sin(a); z = c.z + r * Math.cos(a); CON.cubeD.push({ x, y, z, sz: .6 + Math.pow(rng(), 1.6) * 1.9, ph: rng() * 7, sp: (rng() - .5) * .5, ry: rng() * 7, rx: (rng() - .5) * .3 }); }
    m.count = Math.min(N, CON.cubesN); G.add(m); conCubesTick(0); }
  // the MIRROR set (the hall drawn flipped under the floor; shares every geometry + material)
  { const M = CON.mir = new THREE.Group(); M.scale.y = -1; M.position.set(0, 0, 0); const add = o => { o.frustumCulled = false; M.add(o); return o; };
    add(new THREE.Mesh(tower.geometry, mat)); add(new THREE.Mesh(archM.geometry, mat)); CON.mirHer = add(new THREE.Group()); CON.ringMir = add(new THREE.Mesh(rg, mat)); CON.ringMir.position.copy(ring.position); add(new THREE.Mesh(CON.portal.geometry, CON.portal.material));
    CON.beamMir = add(new THREE.Mesh(CON.beamM.geometry, CON.beamM.material)); const cm = new THREE.InstancedMesh(CON.cubes.geometry, mat, CON.cubes.instanceMatrix.count); cm.instanceMatrix = CON.cubes.instanceMatrix; CON.cubesMir = add(cm); G.add(M); }
  conRefl(CON.refl);
  CON.env = conEnvMake();
  for (const o of [hall, tower, archM, ring, fl, CON.beamM, CON.portal, CON.cubes]) { const g = o.geometry; CON.draws++; CON.tris += (g.index ? g.index.count : g.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); }
  scene.onBeforeRender = conLight;
  try { renderer.compile(G, camera, scene); } catch (e) {}   /* every program now (the mirror's too): none mid-play */
  if (!GF.mover) GF.mover = conMover; }
function conRefl(mode) { CON.refl = mode; if (!CON.floor) return; const m = CON.floor.material, mir = mode === 'MIRROR';
  m.emissiveIntensity = mode === 'PAINTED' ? .7 : 0; CONU.uPT.value = mode === 'PAINTED' ? 2.4 : mode === 'MIRROR' ? .7 : 0; m.transparent = mir; m.opacity = mir ? .84 : 1; m.needsUpdate = true; m.depthWrite = true; CON.mir.visible = mir; CON.floor.renderOrder = mir ? 3 : -1; }
function conCubesTick(dt) { const m = CON.cubes; if (!m) return; const t = CON.t;
  for (let i = 0; i < m.count; i++) { const D = CON.cubeD[i]; _cE.set(D.rx, D.ry + t * D.sp, 0); m.setMatrixAt(i, _cM.compose(_cP.set(D.x, D.y + Math.sin(t * .6 + D.ph) * .35, D.z), _cQ.setFromEuler(_cE), _cS.setScalar(D.sz))); }
  m.instanceMatrix.needsUpdate = true; if (CON.cubesMir) CON.cubesMir.count = m.count; }
// ---- the dimension's light + what of the city is hidden (at every scene render: after the time of day, the backdrop ticks, the weather)
function conHideList() { const L = [], t = o => { if (o && o.isObject3D) L.push(o); };
  try { t(farG); } catch (e) {} try { mtnL.forEach(t); } catch (e) {} try { t(nightG); } catch (e) {} try { t(ground); } catch (e) {} try { rays.forEach(t); } catch (e) {} try { cybL.forEach(t); } catch (e) {}
  try { t(blfMesh); } catch (e) {} try { t(TBD.g); } catch (e) {} try { Object.values(HZN.g).forEach(t); } catch (e) {} try { t(SKYLIFE.g); } catch (e) {} try { SKL.g.forEach(t); } catch (e) {}
  try { t(SL.group); } catch (e) {} try { t(staticGroup); } catch (e) {}
  for (const o of scene.children) if (o !== CON.g && (o.renderOrder <= -2 || o.renderOrder === 5) && !L.includes(o)) L.push(o);
  for (const o of scene.children) if (o !== CON.g && !L.includes(o) && /^(street_|slm |crane$|sky freighter$|armCables$)/.test(o.name || '')) L.push(o);   /* the city's own pieces (1.5 km off, still drawn when in the frustum) */   /* the sky layers (clouds, sky traffic, far rings) + the rain / snow sheets */
  return L; }
const _cnlC = new THREE.Color(), _cnlS = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function conLight() { if (!CON.on || !CON.built || selecting || CON.st === 'gone') return;
  if (scene.background !== CON.bg) CON.bg0 = scene.background; if (CON.env && scene.environment !== CON.env) CON.env0 = scene.environment;   /* the sky's own, kept for the way out */
  if (CON.st === 'build') { conBuildLight(); return; }
  if (CON.camOv) { const o = CON.camOv; camera.position.set(CON.c.x + o[0], o[1], CON.c.z + o[2]); camera.lookAt(CON.c.x + o[3], o[4], CON.c.z + o[5]); if (o[6]) { camera.fov = o[6]; camera.updateProjectionMatrix(); } camera.updateMatrixWorld(); }   /* the DEBUG photo cam (JAX.construct.cam) */ if (!CON.hide || CON.hideN !== scene.children.length) { CON.hide = conHideList(); CON.hideN = scene.children.length; } for (const o of CON.hide) { if (!CON.hidVis.has(o)) CON.hidVis.set(o, o.visible); o.visible = false; }
  hemi.color.setHex(0xffffff); hemi.groundColor.setHex(0xd6cfe4); hemi.intensity = 1.55; sun.color.setHex(0xfff5ec); sun.intensity = 1.7; fill.color.setHex(0xe8ecff); fill.intensity = .45;
  scene.background = CON.bg; if (CON.env) { scene.environment = CON.env; scene.environmentIntensity = .85; } scene.fog.color.copy(CON.bg);
  scene.fog.near = CON.fog ? 55 * CON.s : 4000; scene.fog.far = CON.fog ? 210 * CON.s : 5000; KL.exposure = 1.0 * CON.exp; }
// ---- her: the floor (01 ugFloor), the sides (10, after her axis moves), the ring carrying her (00b GF.mover)
const CONTOL = .35;
function conFloor(x, z, y) { if (!CON || !conPhys()) return null; const dx = x - CON.c.x, dz = z - CON.c.z, r = Math.hypot(dx, dz); if (r > CON.R + 9) return null;
  let top = 0; const e = HALF * .5;
  for (const b of CON.boxes) { if (b.y1 > y + CONTOL || b.y1 <= top) continue; const ox = x - b.x, oz = z - b.z, lx = b.c * ox - b.s * oz, lz = b.s * ox + b.c * oz; if (Math.abs(lx) < b.hx + e && Math.abs(lz) < b.hz + e) top = b.y1; }
  for (const A of CON.ann) { if (A.y > y + CONTOL || A.y <= top || (A.ring && !CON.ride)) continue; if (r >= A.r0 - e && r <= A.r1 + e) top = A.y; }
  return top; }
function conPush(P) { if (!CON || !conPhys() || P !== player) return; const p = P.pos, v = P.vel, rad = HALF + .02;
  for (const b of CON.boxes) { if (p.y + HEIGHT <= b.y0 || p.y >= b.y1 - CONTOL) continue; const ox = p.x - b.x, oz = p.z - b.z, lx = b.c * ox - b.s * oz, lz = b.s * ox + b.c * oz;
    const px = b.hx + rad - Math.abs(lx), pz = b.hz + rad - Math.abs(lz); if (px <= 0 || pz <= 0) continue;
    const pyb = p.y + HEIGHT - b.y0; if (v.y > 0 && pyb < .45 && pyb < Math.min(px, pz)) { p.y = b.y0 - HEIGHT - .001; v.y = 0; continue; }   /* a head bump from below */
    let nx, nz, d; if (px < pz) { const sg = lx < 0 ? -1 : 1; nx = b.c * sg; nz = -b.s * sg; d = px; } else { const sg = lz < 0 ? -1 : 1; nx = b.s * sg; nz = b.c * sg; d = pz; }
    p.x += nx * d; p.z += nz * d; const vn = v.x * nx + v.z * nz; if (vn < 0) { v.x -= nx * vn; v.z -= nz * vn; } }
  // the wall: a radial limit by height (tier faces at R / R + 1.5 / R + 3, the top cap out to R + 6.5)
  const dx = p.x - CON.c.x, dz = p.z - CON.c.z, r = Math.hypot(dx, dz), R = CON.R, lim = (p.y < 7.95 ? R : p.y < 15.95 ? R + 1.5 : p.y < 24.5 ? R + 3 : R + 6.5) - HALF;
  if (r > lim) { const nx = dx / r, nz = dz / r, ax = Math.abs(nx) >= Math.abs(nz) ? 'x' : 'z', va = v[ax];
    p.x = CON.c.x + nx * lim; p.z = CON.c.z + nz * lim; const vn = v.x * nx + v.z * nz; if (vn > 0) { v.x -= nx * vn; v.z -= nz * vn; }
    if (CON.wrun && vn > .05 && p.y < 24.5 && typeof wrHit === 'function') try { wrHit(ax, va, P.grounded); } catch (e) {} } }   /* the face hit -> the game's own WALL RUN (07b), on the axis the wall faces most */
function conMover(dt, P) { if (!conPhys() || selecting || !CON.ride || !CON.spin || !P.grounded) return; const A = CON.ringAnn, dx = P.pos.x - CON.c.x, dz = P.pos.z - CON.c.z, r = Math.hypot(dx, dz);
  if (Math.abs(P.pos.y - A.y) > .06 || r < A.r0 - .3 || r > A.r1 + .3) return; const a = CON.ringSpin * Math.min(dt, .1), cs = Math.cos(a), sn = Math.sin(a);
  P.pos.x = CON.c.x + cs * dx + sn * dz; P.pos.z = CON.c.z - sn * dx + cs * dz; P.yaw += a; camYaw += a; }
// HER REFLECTION (MIRROR): each of her meshes drawn again under the flipped group, sharing geometry + material + SKELETON (no second skinning pass on the
// CPU: the bones' world matrices are hers). A skinned copy's bindMatrixInverse is held at identity (its own world = the mirror), a rigid one copies her
// mesh's world matrix each frame. Re-scanned only when her model / mesh count changes (a swap, a cosmetic).
const _conI = new THREE.Matrix4();
function conHerMirror(dt) { const G = CON.mirHer; if (!G) return; const on = CON.refl === 'MIRROR' && CON.her && !!model; G.visible = on; if (!on) return;
  let n = 0; model.traverse(o => { if (o.isMesh) n++; });
  if (CON.herSrc !== model || CON.herN !== n) { CON.herSrc = model; CON.herN = n; for (const d of G.children.slice()) G.remove(d); CON.herPairs = [];
    model.traverse(o => { if (!o.isMesh || o.userData.noMir) return; let d;
      if (o.isSkinnedMesh) { d = new THREE.SkinnedMesh(o.geometry, o.material); d.skeleton = o.skeleton; d.bindMatrix = o.bindMatrix; d.bindMode = 'detached'; d.bindMatrixInverse.identity();
        d.updateMatrixWorld = function (f) { THREE.Object3D.prototype.updateMatrixWorld.call(this, f); };   /* keep the identity: the bones already carry her world */ }
      else { d = new THREE.Mesh(o.geometry, o.material); d.matrixAutoUpdate = false; }
      d.frustumCulled = false; d.castShadow = d.receiveShadow = false; d.userData.noLook = true; G.add(d); CON.herPairs.push([o, d]); }); }
  for (const [o, d] of CON.herPairs) { let v = o.visible, q = o.parent; while (v && q && q !== scene) { v = q.visible; q = q.parent; } d.visible = v; if (v && !d.isSkinnedMesh) d.matrix.copy(o.matrixWorld); } }
// WALL RUN on the round wall: the game's wall run (07b) finds faces through overlaps() probes (short boxes). Here the wall answers those probes as the
// locally axis-aligned face it is closest to (x or z, by where she is round the hall), out to its tier's face radius -- her own moves (1.7 m boxes) are
// not answered here (the radial clamp, conPush, holds her: no snag running along the curve).
function conOverlaps(minx, miny, minz, maxx, maxy, maxz, out) { if (!conPhys() || !CON.wrun || maxy - miny > 1.64) return; const R = CON.R, cx = (minx + maxx) / 2 - CON.c.x, cz = (minz + maxz) / 2 - CON.c.z;
  if (cx * cx + cz * cz < (R - 3) * (R - 3)) return;
  for (const [y0, y1, Rf] of CONWB) { const rf = Rf + R; if (maxy <= y0 || miny >= y1) continue;
    if (Math.abs(cx) >= Math.abs(cz)) { const sg = cx < 0 ? -1 : 1, xw = CON.c.x + sg * Math.sqrt(Math.max(0, rf * rf - cz * cz)); if (sg > 0 ? maxx > xw : minx < xw) out.push(sg > 0 ? xw : xw - 60, y0, minz, sg > 0 ? xw + 60 : xw, y1, maxz); }
    else { const sg = cz < 0 ? -1 : 1, zw = CON.c.z + sg * Math.sqrt(Math.max(0, rf * rf - cx * cx)); if (sg > 0 ? maxz > zw : minz < zw) out.push(minx, y0, sg > 0 ? zw : zw - 60, maxx, y1, sg > 0 ? zw + 60 : zw); } } }
const CONWB = [[0, 8, 0], [8, 16, 1.5], [16, 24.6, 3]];   /* the tier bands: y0, y1 (the top she vaults onto), the face's radius past R */
// ---- THE WAY OUT (Colin, Dec 11: "activate one of the portals and walk through it and the story mode kind of evolves around you"): an arch with a
// destination (CON_BAYS dest) LIGHTS as she walks up to it (its membrane thins to a live preview of its world); stepping THROUGH its membrane:
//   DISSOLVE (1.7 s): the whole Construct drops out in 0.5 m cells, radiating from that arch with a cyan edge (one uniform in every Construct material),
//     leaving her in the white void;
//   BUILD (6 s): she is at the story's start (SLICE.spawn); the city's chunks are let in from her outward (conChunkSkip, a growing radius), so each one
//     MATERIALISES with the game's own build-in (02 APPEAR: blocks fall into place, the streets lay themselves); the white fog front recedes with
//     that radius and the light blends from the Construct's to the city's time of day;
//   GONE: story play. The hall stays resident (hidden: no rebuild to come back). No page load, no loading screen.
const CONGO = { dis: 1.7, build: 6, r0: 6, r1: 84 };
function conGo(A) { if (!A || CON.st !== 'hall') return; CON.st = 'dissolve'; CON.go = { A, t: 0 }; CONU.uDis.value.set(A.F.x, 4, A.F.z, .01);
  try { sfxSet('whoosh', .5, .55, .7); } catch (e) {} try { shake = Math.max(shake || 0, .12); } catch (e) {} }
function conGoTick(dt) { const G = CON.go; G.t += dt;
  if (CON.st === 'dissolve') { const u = Math.min(1, G.t / CONGO.dis); CONU.uDis.value.w = .01 + 130 * Math.pow(u, 1.6); if (u > .35) CON.beamM.visible = false;
    if (G.t < CONGO.dis) return;
    // into the city: she stands at the story's start, the hall hidden (kept), the city's own pieces given back their visibility
    const P = player; P.pos.set(SLICE.spawn[0], SLICE.spawn[1] || 0, SLICE.spawn[2]); P.vel.set(0, 0, 0); camYaw = P.yaw = 0; GF.tpTag = 'construct -> story';
    CON.g.visible = false; for (const [o, v] of CON.hidVis) o.visible = v; CON.hidVis.clear(); if (GF.mover === conMover) GF.mover = null;
    CONU.uDis.value.w = -1; CON.st = 'build'; G.t = 0; CON.buildR = CONGO.r0; try { sfxSet('whoosh', .4, .8, .95); } catch (e) {} return; }
  if (CON.st === 'build') { const k = Math.min(1, G.t / CONGO.build); CON.buildR = CONGO.r0 + (CONGO.r1 - CONGO.r0) * (1 - Math.pow(1 - k, 2));
    if (G.t >= CONGO.build + .4) { CON.st = 'gone'; const el = document.getElementById('sblabel'); if (el) el.style.display = 'none'; } } }
// the build-up's light: the city's own (this frame's time of day) blended in from the Construct's white as the front recedes
function conBuildLight() { const k = Math.min(1, CON.go.t / CONGO.build), kl = _cnlS(.15, .95, k), R = CON.buildR;
  const L = (o, hex, i) => { _cnlC.copy(o.color); o.color.setHex(hex).lerp(_cnlC, kl); o.intensity = i + (o.intensity - i) * kl; };
  L(hemi, 0xffffff, 1.55); _cnlC.copy(hemi.groundColor); hemi.groundColor.setHex(0xd6cfe4).lerp(_cnlC, kl); L(sun, 0xfff5ec, 1.7); L(fill, 0xe8ecff, .45);
  const fn = scene.fog.near, ff = scene.fog.far, kf = _cnlS(.75, 1, k); _cnlC.copy(scene.fog.color); scene.fog.color.copy(CON.bg).lerp(_cnlC, _cnlS(.55, 1, k));
  scene.fog.near = R * .45 + (fn - R * .45) * kf; scene.fog.far = (R + 16) + (ff - R - 16) * kf; KL.exposure = CON.exp + (KL.exposure - CON.exp) * kl;
  if (k < .82) { scene.background = CON.bg; if (CON.env) scene.environment = CON.env; } else { if (CON.bg0) scene.background = CON.bg0; if (CON.env0) scene.environment = CON.env0; } }
// an arch with a destination lights as she nears it; her crossing its membrane (local z 0, inside the opening) takes her through
function conArchTick(dt) { const P = player, U = CONU.uAct.value;
  for (let i = 0; i < CON.arches.length && i < 8; i++) { const A = CON.arches[i], B = CON_BAYS.find(b => b.id === A.id); if (!B || !B.dest) { U[i] = 0; continue; }
    const cs = Math.cos(A.F.ry), sn = Math.sin(A.F.ry), ox = P.pos.x - A.F.x, oz = P.pos.z - A.F.z, lx = cs * ox - sn * oz, lz = sn * ox + cs * oz;
    const d = Math.hypot(lx, Math.max(0, lz - 1)), want = Math.min(1, Math.max(0, (11 - d) / 6)); U[i] += (want - U[i]) * Math.min(1, dt * 3);
    const pl = CON.prevLz[i]; CON.prevLz[i] = lz;
    if (pl !== undefined && pl > 0 && lz <= 0 && Math.abs(lx) < 2.1 && P.pos.y > .9 && P.pos.y < 7.5) conGo(A); } }
// ---- the tick (10): the build at the first play frame + her spawn, the ring, the cubes, the beam, the tank
function conTick(dt) { if (!CON || !CON.on || selecting || !model || CON.st === 'gone') return;
  if (CON.st === 'dissolve' || CON.st === 'build') { CON.t += dt; CONU.uT.value = CON.t; conGoTick(Math.min(dt, .1)); if (CON.st === 'build') return; }
  if (!CON.built) { conBuild(); const P = player; P.pos.set(CON.c.x, 0, CON.c.z + 25 * CON.s); P.vel.set(0, 0, 0); camYaw = P.yaw = Math.PI; }
  CON.t += dt; CONU.uT.value = CON.t; const d = Math.min(dt, .1);
  if (CON.spin) { CON.ringA += CON.ringSpin * d; CON.ring.rotation.y = CON.ringA; if (CON.ringMir) CON.ringMir.rotation.y = CON.ringA; }
  conCubesTick(d); conHerMirror(d); if (CON.st === 'hall') { conArchTick(d); CON.beamM.visible = CON.beam; } if (CON.beamMir) CON.beamMir.visible = CON.beam;
  const P = player; if (CON.st === 'hall' && P.grounded && typeof JET !== 'undefined' && JET.fuel < JET.max) JET.fuel = JET.max;   /* the tank refills on the ground here */ }
function conStat() { const i = renderer.info, T = o => o ? (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1) : 0;
  let her = 0, herN = 0; if (CON.herPairs) for (const [o, d] of CON.herPairs) if (d.visible) { her += T(o); herN++; }
  const mir = { draws: 6 + herN, tris: Math.round(T(CON.tower) + T(CON.archM) + T(CON.ring) + T(CON.portal) + T(CON.beamM) + T(CON.cubes) + her), herDraws: herN, herTris: Math.round(her) };
  const vis = {}; if (CON.g && CON.g.parent) for (const o of CON.g.parent.children) { if (!o.visible) continue; let n = 0; o.traverseVisible(q => { if (q.isMesh || q.isPoints || q.isLine || q.isSprite) n++; }); if (n) { const k = (o.name || o.type) + (o === CON.g ? '*' : ''); vis[k] = (vis[k] || 0) + n; } }
  return { vis, mir, parts: { wall: Math.round(T(CON.hall)), tower: Math.round(T(CON.tower)), arches: Math.round(T(CON.archM)), ring: Math.round(T(CON.ring)) }, draws: CON.draws, tris: Math.round(CON.tris), boxes: CON.boxes.length, frame: { calls: i.render.calls, tris: i.render.triangles }, programs: i.programs ? i.programs.length : -1, refl: CON.refl, R: CON.R }; }
// ---- the perf panel: LOOK
setTimeout(() => { if (!CON.on || typeof perfRow !== 'function') return; const sv = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const btn = (lbl, fn) => { const b = document.createElement('button'), l = () => b.textContent = lbl(); l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); fn(); l(); }); perfRow('LOOK', b); };
  btn(() => 'CONSTRUCT FLOOR: ' + CON.refl + (CON.refl === 'MIRROR' ? ' (hub + arches + ring + her flipped under the floor)' : CON.refl === 'PAINTED' ? ' (painted pools + env sheen, 0 passes)' : ''), () => { const L = ['PAINTED', 'MIRROR', 'OFF']; conRefl(L[(L.indexOf(CON.refl) + 1) % 3]); sv('jax.conRefl', CON.refl); });
  btn(() => 'CONSTRUCT HER REFLECTION: ' + (CON.her ? 'ON (in MIRROR: her meshes again, shared skeleton)' : 'OFF'), () => { CON.her = !CON.her; sv('jax.conHer', CON.her ? '1' : '0'); });
  btn(() => 'CONSTRUCT WALL RUN ON THE ROUND WALL: ' + (CON.wrun ? 'ON' : 'OFF'), () => { CON.wrun = !CON.wrun; sv('jax.conWrun', CON.wrun ? '1' : '0'); });
  btn(() => 'CONSTRUCT RING: ' + (CON.ride ? 'RIDE (walkable, carries her)' : 'DECOR'), () => { CON.ride = !CON.ride; sv('jax.conRide', CON.ride ? '1' : '0'); });
  btn(() => 'CONSTRUCT RING SPIN: ' + (CON.spin ? 'ON (1 turn / 90 s)' : 'OFF'), () => { CON.spin = !CON.spin; sv('jax.conSpin', CON.spin ? '1' : '0'); });
  btn(() => 'CONSTRUCT CUBES: ' + CON.cubesN, () => { CON.cubesN = CON.cubesN >= 140 ? 0 : CON.cubesN >= 70 ? 140 : 70; if (CON.cubes) CON.cubes.count = CON.cubesN; sv('jax.conCubes', CON.cubesN); });
  btn(() => 'CONSTRUCT BEAM: ' + (CON.beam ? 'ON' : 'OFF'), () => { CON.beam = !CON.beam; sv('jax.conBeam', CON.beam ? '1' : '0'); });
  btn(() => 'CONSTRUCT FOG: ' + (CON.fog ? 'ON (white, from ' + Math.round(55 * CON.s) + ' m)' : 'OFF'), () => { CON.fog = !CON.fog; sv('jax.conFog', CON.fog ? '1' : '0'); });
  btn(() => 'CONSTRUCT AO: ' + (CON.ao ? 'ON (baked crease + floor-contact shade)' : 'OFF'), () => { CON.ao = !CON.ao; CONU.uAO.value = CON.ao ? 1 : 0; sv('jax.conAO', CON.ao ? '1' : '0'); });
  btn(() => 'CONSTRUCT EXPOSURE: x' + CON.exp.toFixed(2), () => { const L = [.85, 1, 1.15, 1.3]; CON.exp = L[(L.indexOf(CON.exp) + 1) % L.length] || 1; sv('jax.conExp', CON.exp); });
  btn(() => 'CONSTRUCT NEON: x' + (CONU.uGK.value / 4.6).toFixed(2), () => { const L = [.6, 1, 1.4]; const k = CONU.uGK.value / 4.6; CONU.uGK.value = 4.6 * (L[(L.findIndex(v => Math.abs(v - k) < .01) + 1) % 3]); });
  btn(() => 'CONSTRUCT HALL SIZE: ' + Math.round(CON.R * 2) + ' m (reloads)', () => { sv('jax.conBig', CON.R > 40 ? '0' : '1'); try { navGo(location.href); } catch (e) { location.reload(); } }); }, 0);
setTimeout(() => { if (window.JAX) window.JAX.construct = { CON, stat: conStat, refl: conRefl, go: id => conGo(CON.arches.find(A => A.id === (id || 'story1'))), setYaw: y => { camYaw = y; }, U: () => CONU.uAct.value[CON.arches.findIndex(A => A.id === 'story1')] || 0, cam: (...a) => { CON.camOv = a.length ? a : null; }, tp: (x, y, z, yaw) => { const P = player; P.pos.set(CON.c.x + x, y, CON.c.z + z); P.vel.set(0, 0, 0); if (yaw !== undefined) camYaw = P.yaw = yaw; } }; }, 0);
