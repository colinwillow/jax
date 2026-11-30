// THE BUILDING KIT (his sheets, build 51: images/reference/kit_sheet_*.png): modular cyber-fantasy pieces on a 1 m grid made of the
// game's own .5 m cells, so a level built from them can still break apart block by block. Every piece is a pure builder: KIT[id].build()
// returns a Group whose origin is the CENTRE OF ITS FOOTPRINT ON THE FLOOR, +Z its front. Every box edge is chamfered (cbox) -- no hard
// 90 degree edge. Colours = his style guide (purple-grey stone, pale tile, orange trim, magenta, teal, cyan glow); the textures are painted
// stand-ins on canvas, to be replaced by real hand-painted ones. Each piece carries its AFFORDANCE TAGS (solid, walk, climb, cover, ...).
import * as THREE from 'three';

// ---------------------------------------------------------------- his palette (the sheet's COLOR PALETTE swatches)
export const PAL = { stone: 0x5b5162, tile: 0xb59fa3, orange: 0xe0961c, magenta: 0xa8336f, teal: 0x2c8f92, cyan: 0x5ff8f0,
  dark: 0x3a3442, wood: 0xc07a2c, red: 0xff3a4a, warm: 0xffb347, moss: 0x7c9a2e };

// ---------------------------------------------------------------- painted stand-in textures (one per family, made once)
function rng(seed) { let s = seed >>> 0; return () => ((s = Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x6d2b79f5 >>> 0) / 4294967296); }
function painted(base, o = {}) {
  const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'), r = rng(o.seed || 7);
  const c = new THREE.Color(base);
  g.fillStyle = '#' + c.getHexString(); g.fillRect(0, 0, N, N);
  // soft brush blotches inside the family: lighter / darker / warmer
  for (let i = 0; i < 260; i++) {
    const k = c.clone().offsetHSL((r() - .5) * .03, (r() - .5) * .08, (r() - .5) * (o.vary ?? .09));
    g.globalAlpha = .18 + r() * .25; g.fillStyle = '#' + k.getHexString();
    g.beginPath(); g.ellipse(r() * N, r() * N, 6 + r() * 26, 4 + r() * 14, r() * 3, 0, 7); g.fill();
  }
  // brush strokes
  g.lineCap = 'round';
  for (let i = 0; i < 70; i++) { const k = c.clone().offsetHSL(0, 0, (r() - .5) * .12); g.strokeStyle = '#' + k.getHexString(); g.globalAlpha = .25; g.lineWidth = 2 + r() * 4;
    const x = r() * N, y = r() * N, a = r() * 6.3, l = 8 + r() * 24; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  // chipped orange paint / rust flecks (every surface on his sheets has them)
  const chip = (col, n, s) => { for (let i = 0; i < n; i++) { g.globalAlpha = .55 + r() * .4; g.fillStyle = col; const x = r() * N, y = r() * N, q = s * (.4 + r());
    g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 5; j++) g.lineTo(x + (r() - .5) * q * 2, y + (r() - .5) * q * 2); g.fill(); } };
  if (o.chips) chip('#e8921d', o.chips, 5);
  if (o.pink) chip('#c93a86', o.pink, 9);
  if (o.moss) chip('#7c9a2e', o.moss, 10);
  if (o.dark) chip('#2a2430', o.dark, 3);
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  t.repeat.set(o.rep || 1.6, o.rep || 1.6);
  return t;
}
function bunnyTex() { // his bunny mark (the banner / graffiti decal), drawn as simple strokes
  const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d');
  g.fillStyle = '#c93a86'; g.fillRect(0, 0, N, N);
  for (let i = 0; i < 40; i++) { g.globalAlpha = .15; g.fillStyle = i % 2 ? '#e04d98' : '#a82c6e'; g.beginPath(); g.ellipse(Math.random() * N, Math.random() * N, 20, 8, Math.random() * 3, 0, 7); g.fill(); }
  g.globalAlpha = 1; g.strokeStyle = '#ffd0ea'; g.lineWidth = 9; g.lineJoin = g.lineCap = 'round';
  g.beginPath(); g.ellipse(100, 70, 16, 44, -.15, 0, 7); g.stroke(); g.beginPath(); g.ellipse(156, 70, 16, 44, .15, 0, 7); g.stroke();
  g.beginPath(); g.ellipse(128, 150, 62, 50, 0, 0, 7); g.stroke();
  g.fillStyle = '#ffd0ea'; g.beginPath(); g.arc(106, 145, 8, 0, 7); g.fill(); g.beginPath(); g.arc(150, 145, 8, 0, 7); g.fill();
  g.beginPath(); g.moveTo(116, 172); g.quadraticCurveTo(128, 182, 140, 172); g.stroke();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---------------------------------------------------------------- materials: ONE per family (his ONE MATERIAL PALETTE rule)
let M = null;
export function kitMats() {
  if (M) return M;
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color: o.map ? 0xffffff : color, roughness: o.rough ?? .85, metalness: o.metal ?? 0, ...o });
  const glow = (c, k = 2.4) => new THREE.MeshStandardMaterial({ color: 0x000000, emissive: c, emissiveIntensity: k, roughness: .6 });
  M = {
    stone: std(0, { map: painted(PAL.stone, { chips: 26, pink: 4, dark: 30, seed: 3 }) }),
    stoneMoss: std(0, { map: painted(PAL.stone, { chips: 10, moss: 60, dark: 20, seed: 4 }) }),
    tile: std(0, { map: painted(PAL.tile, { chips: 14, dark: 16, vary: .06, seed: 5 }) }),
    orange: std(0, { map: painted(PAL.orange, { dark: 40, vary: .07, seed: 6 }), metal: .25, rough: .6 }),
    magenta: std(0, { map: painted(PAL.magenta, { chips: 30, dark: 24, seed: 8 }), metal: .2, rough: .65 }),
    teal: std(0, { map: painted(PAL.teal, { chips: 20, dark: 20, seed: 9 }), metal: .3, rough: .6 }),
    dark: std(0, { map: painted(PAL.dark, { chips: 30, pink: 6, seed: 10 }), metal: .4, rough: .55 }),
    wood: std(0, { map: painted(PAL.wood, { dark: 60, vary: .07, seed: 11 }) }),
    rivet: std(0xd8b070, { metal: .7, rough: .35 }),
    glowC: glow(PAL.cyan), glowO: glow(PAL.warm, 2.8), glowR: glow(PAL.red, 2.2), glowM: glow(0xff4fb8, 2.2),
    glass: new THREE.MeshStandardMaterial({ color: 0x48e8e4, emissive: 0x1fb8b4, emissiveIntensity: .9, transparent: true, opacity: .55, roughness: .15, depthWrite: false }),
    cloth: std(0, { map: bunnyTex(), side: THREE.DoubleSide, rough: .9 }),
  };
  return M;
}

// ---------------------------------------------------------------- geometry helpers
const GC = new Map(); // geometry cache: identical boxes share one geometry
// cbox: a box with EVERY edge chamfered (an extruded rect with cut corners + a 1-segment bevel on the caps). UVs are world-scaled.
export function cbox(w, h, d, c = .035) {
  const k = `${w.toFixed(3)}|${h.toFixed(3)}|${d.toFixed(3)}|${c}`; if (GC.has(k)) return GC.get(k);
  c = Math.min(c, w * .3, h * .3, d * .3);
  const x = w / 2 - c, y = h / 2 - c, e = c * .9, s = new THREE.Shape();
  s.moveTo(-x + e, -y); s.lineTo(x - e, -y); s.lineTo(x, -y + e); s.lineTo(x, y - e); s.lineTo(x - e, y); s.lineTo(-x + e, y); s.lineTo(-x, y - e); s.lineTo(-x, -y + e); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(.001, d - 2 * c), bevelEnabled: true, bevelThickness: c, bevelSize: c, bevelOffset: 0, bevelSegments: 1, curveSegments: 1 });
  g.translate(0, 0, -(d - 2 * c) / 2); g.computeVertexNormals();
  GC.set(k, g); return g;
}
const cyl = (r0, r1, h, n = 12) => { const k = `c${r0}|${r1}|${h}|${n}`; if (!GC.has(k)) GC.set(k, new THREE.CylinderGeometry(r0, r1, h, n)); return GC.get(k); };
const tor = (R, r, arc, n = 10) => { const k = `t${R}|${r}|${arc}`; if (!GC.has(k)) GC.set(k, new THREE.TorusGeometry(R, r, 8, n, arc)); return GC.get(k); };
function put(G, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true; G.add(m); return m;
}
const B = (G, w, h, d, mat, x, y, z, c, rx, ry, rz) => put(G, cbox(w, h, d, c), mat, x, y, z, rx, ry, rz);
// a 1 m block as 2x2x2 of the game's .5 m cells (a tiny jitter so the courses read hand-laid)
function cells(G, mat, ox = 0, oy = 0, oz = 0, n = [2, 2, 2], jit = .012, seed = 1) {
  const r = rng(seed);
  for (let i = 0; i < n[0]; i++) for (let j = 0; j < n[1]; j++) for (let k = 0; k < n[2]; k++)
    B(G, .49 - r() * jit, .49 - r() * jit, .49 - r() * jit, mat, ox + (i - (n[0] - 1) / 2) * .5 + (r() - .5) * jit, oy + .25 + j * .5, oz + (k - (n[2] - 1) / 2) * .5 + (r() - .5) * jit, .045);
}
// the twelve edges of a box as bars (frames, cages)
function frame(G, w, h, d, t, mat, oy = 0) {
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(G, t, h, t, mat, sx * (w - t) / 2, oy + h / 2, sz * (d - t) / 2, .02);
  for (const sy of [0, 1]) { const y = oy + t / 2 + sy * (h - t);
    for (const sz of [-1, 1]) B(G, w - 2 * t + .002, t * .9, t * .9, mat, 0, y, sz * (d - t) / 2, .02);
    for (const sx of [-1, 1]) B(G, t * .9, t * .9, d - 2 * t + .002, mat, sx * (w - t) / 2, y, 0, .02); }
}
function rivets(G, M, pts) { for (const [x, y, z, ax] of pts) put(G, cyl(.025, .025, .02, 8), M.rivet, x, y, z, ax === 'z' ? Math.PI / 2 : 0, 0, ax === 'x' ? Math.PI / 2 : 0); }
// the X brace on one face of a w x h panel (centre at (0, cy), face at z)
function xbrace(G, w, h, cy, z, mat, t = .06) {
  const L = Math.hypot(w, h) - t * 2, a = Math.atan2(h, w);
  B(G, L, t, t, mat, 0, cy, z, .015, 0, 0, a); B(G, L, t, t, mat, 0, cy, z, .015, 0, 0, -a);
}
function chevron(w, t) { // a flat > arrow shape (for pads / conveyors / markers), pointing +Z
  const s = new THREE.Shape(); s.moveTo(-w / 2, -w / 2 + t); s.lineTo(0, 0 + t * .2); s.lineTo(w / 2, -w / 2 + t); s.lineTo(w / 2, -w / 2); s.lineTo(0, -t); s.lineTo(-w / 2, -w / 2); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: .02, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.scale(1, 1, -1); return g;
}

// ---------------------------------------------------------------- THE PIECES. size = [x, y, z] metres; tags = affordances
const P = {};
const def = (id, name, cat, size, tags, build) => { P[id] = { id, name, cat, size, tags, build }; };

// CORE BLOCKS (1 x 1 x 1)
def('stone', 'STONE BLOCK', 'blocks', [1, 1, 1], ['solid', 'walk', 'breakable'], M => { const G = new THREE.Group(); cells(G, M.stone, 0, 0, 0, [2, 2, 2], .02, 2); return G; });
def('stone_moss', 'MOSSY STONE', 'blocks', [1, 1, 1], ['solid', 'walk', 'breakable'], M => { const G = new THREE.Group(); cells(G, M.stoneMoss, 0, 0, 0, [2, 2, 2], .02, 5);
  for (let i = 0; i < 5; i++) B(G, .18 + i * .03, .05, .12, M.stoneMoss, -.3 + i * .15, 1.0, (i % 2 ? .2 : -.15), .02); return G; });
def('tile', 'TILED BLOCK', 'blocks', [1, 1, 1], ['solid', 'walk', 'breakable'], M => { const G = new THREE.Group(); cells(G, M.tile, 0, 0, 0, [2, 2, 2], .004, 3); return G; });
// CHEAP MASSES (for the bulk of a tower / tier: one chamfered block, ~60 tris, where the 2x2x2 coursing would cost 8x)
def('stone_big', 'STONE (ONE PIECE)', 'blocks', [1, 1, 1], ['solid', 'walk'], M => { const G = new THREE.Group(); B(G, .98, .98, .98, M.stone, 0, .5, 0, .06); return G; });
def('slab', 'SLAB', 'floors', [1, .25, 1], ['walk'], M => { const G = new THREE.Group(); B(G, .98, .24, .98, M.tile, 0, .12, 0, .035); return G; });
def('metal', 'METAL PANEL', 'blocks', [1, 1, 1], ['solid', 'walk'], M => { const G = new THREE.Group();
  B(G, .96, .96, .96, M.orange, 0, .5, 0, .05);
  for (const z of [-1, 1]) { B(G, .7, .04, .02, M.dark, 0, .5, z * .485, .01); B(G, .04, .7, .02, M.dark, 0, .5, z * .485, .01); }
  const p = []; for (const sx of [-1, 1]) for (const sy of [0, 1]) for (const sz of [-1, 1]) p.push([sx * .4, .1 + sy * .8, sz * .49, 'z']); rivets(G, M, p); return G; });
def('industrial', 'INDUSTRIAL BLOCK', 'blocks', [1, 1, 1], ['solid', 'walk'], M => { const G = new THREE.Group();
  B(G, .9, .9, .9, M.dark, 0, .5, 0, .03); frame(G, 1, 1, 1, .1, M.magenta);
  for (const z of [-1, 1]) xbrace(G, .8, .8, .5, z * .46, M.magenta, .06);
  for (const x of [-1, 1]) { const g = new THREE.Group(); g.rotation.y = Math.PI / 2; G.add(g); xbrace(g, .8, .8, .5, x * .46, M.magenta, .06); } return G; });
def('tech', 'TECH BLOCK', 'blocks', [1, 1, 1], ['solid', 'walk', 'glow'], M => { const G = new THREE.Group();
  B(G, .96, .96, .96, M.dark, 0, .5, 0, .06); frame(G, 1, 1, 1, .08, M.orange);
  for (const [rx, ry, x, z] of [[Math.PI / 2, 0, 0, .49], [Math.PI / 2, 0, 0, -.49], [0, 0, .49, 0], [0, 0, -.49, 0]]) {
    put(G, tor(.2, .03, Math.PI * 2, 20), M.teal, x, .5, z, 0, x ? Math.PI / 2 : 0, 0);
    put(G, cyl(.15, .15, .02, 18), M.glowC, x, .5, z, x ? 0 : Math.PI / 2, 0, x ? Math.PI / 2 : 0); }
  return G; });
def('energy', 'ENERGY BLOCK', 'blocks', [1, 1, 1], ['solid', 'walk', 'glow'], M => { const G = new THREE.Group();
  frame(G, 1, 1, 1, .07, M.dark); B(G, .88, .88, .88, M.glass, 0, .5, 0, .02);
  const core = B(G, .3, .3, .3, M.glowC, 0, .5, 0, .06, .6, .7, 0);
  G.userData.tick = t => { core.rotation.y = t * .8; core.rotation.x = .6 + Math.sin(t * .7) * .2; const s = 1 + Math.sin(t * 2.2) * .08; core.scale.setScalar(s); };
  return G; });
def('grate', 'GRATE BLOCK', 'blocks', [1, 1, 1], ['solid', 'walk', 'seethrough'], M => { const G = new THREE.Group();
  frame(G, 1, 1, 1, .09, M.magenta);
  for (const f of [0, 1, 2, 3]) { const g = new THREE.Group(); g.rotation.y = f * Math.PI / 2; G.add(g);
    for (let i = -2; i <= 2; i++) { B(g, .03, .84, .03, M.dark, i * .16, .5, .46, .008); B(g, .84, .03, .03, M.dark, 0, .5 + i * .16, .46, .008); } }
  B(G, .82, .03, .82, M.dark, 0, .965, 0, .01); return G; });
def('crate', 'CRATE', 'blocks', [1, 1, 1], ['solid', 'walk', 'breakable', 'pickup'], M => { const G = new THREE.Group();
  B(G, .9, .9, .9, M.wood, 0, .5, 0, .03); frame(G, 1, 1, 1, .1, M.orange);
  for (const z of [-1, 1]) xbrace(G, .8, .8, .5, z * .465, M.orange, .07);
  for (const x of [-1, 1]) { const g = new THREE.Group(); g.rotation.y = Math.PI / 2; G.add(g); xbrace(g, .8, .8, .5, x * .465, M.orange, .07); } return G; });

// FLOOR / PLATFORM TILES (1 x .25 x 1, the platform .5)
def('floor', 'FLOOR TILE', 'floors', [1, .25, 1], ['walk'], M => { const G = new THREE.Group();
  for (const x of [-1, 1]) for (const z of [-1, 1]) B(G, .49, .24, .49, M.stone, x * .25, .12, z * .25, .04); return G; });
def('floor_trim', 'TILE (TRIM)', 'floors', [1, .25, 1], ['walk'], M => { const G = new THREE.Group();
  B(G, .84, .22, .84, M.tile, 0, .11, 0, .03);
  for (const s of [-1, 1]) { B(G, 1, .25, .09, M.orange, 0, .125, s * .455, .025); B(G, .09, .25, .84, M.orange, s * .455, .125, 0, .025); }
  rivets(G, M, [[-.455, .25, -.455, 'y'], [.455, .25, -.455, 'y'], [-.455, .25, .455, 'y'], [.455, .25, .455, 'y']]); return G; });
def('floor_grate', 'GRATE FLOOR', 'floors', [1, .25, 1], ['walk', 'seethrough'], M => { const G = new THREE.Group();
  for (const s of [-1, 1]) { B(G, 1, .2, .1, M.magenta, 0, .1, s * .45, .025); B(G, .1, .2, .8, M.magenta, s * .45, .1, 0, .025); }
  for (let i = -3; i <= 3; i++) { B(G, .035, .1, .82, M.dark, i * .115, .15, 0, .01); B(G, .82, .06, .035, M.dark, 0, .17, i * .115, .01); } return G; });
def('platform', 'PLATFORM (THICK)', 'floors', [1, .5, 1], ['walk', 'solid'], M => { const G = new THREE.Group();
  B(G, .94, .36, .94, M.stone, 0, .18, 0, .04);
  for (const x of [-1, 1]) for (const z of [-1, 1]) B(G, .48, .14, .48, M.tile, x * .245, .43, z * .245, .03);
  for (const s of [-1, 1]) B(G, 1, .07, .06, M.orange, 0, .36, s * .475, .02);
  rivets(G, M, [[-.4, .3, .5, 'z'], [0, .3, .5, 'z'], [.4, .3, .5, 'z']]); return G; });
def('pad', 'JUMP PAD', 'floors', [1, .25, 1], ['walk', 'launch', 'glow'], M => { const G = new THREE.Group();
  B(G, 1, .2, 1, M.dark, 0, .1, 0, .04); for (const s of [-1, 1]) B(G, .9, .08, .08, M.magenta, 0, .2, s * .44, .02);
  B(G, .8, .03, .8, M.teal, 0, .205, 0, .01);
  const ch = []; for (let i = 0; i < 2; i++) ch.push(put(G, chevron(.5, .12), M.glowC, 0, .22, -.12 + i * .24));
  G.userData.tick = t => ch.forEach((c, i) => { const k = .5 + .5 * Math.sin(t * 5 - i * 1.4); c.position.y = .215 + k * .02; c.scale.setScalar(.92 + k * .12); });
  return G; });
def('conveyor', 'CONVEYOR', 'floors', [1, .25, 1], ['walk', 'push', 'glow'], M => { const G = new THREE.Group();
  B(G, 1, .18, 1, M.dark, 0, .09, 0, .04); for (const s of [-1, 1]) B(G, .1, .24, 1, M.orange, s * .45, .12, 0, .025);
  const belt = new THREE.Group(); G.add(belt); const ch = [];
  for (let i = 0; i < 4; i++) ch.push(put(belt, chevron(.32, .08), M.orange, 0, .19, -.375 + i * .25));
  G.userData.tick = t => ch.forEach((c, i) => { c.position.z = ((i * .25 + t * .5) % 1) - .45; });
  return G; });
def('hazard', 'DAMAGE / HAZARD', 'floors', [1, .25, 1], ['walk', 'hurt', 'glow'], M => { const G = new THREE.Group();
  B(G, 1, .2, 1, M.dark, 0, .1, 0, .04); for (const s of [-1, 1]) { B(G, 1, .1, .08, M.magenta, 0, .2, s * .46, .02); B(G, .08, .1, .84, M.magenta, s * .46, .2, 0, .02); }
  const bars = []; for (let i = -2; i <= 2; i++) { bars.push(B(G, .03, .04, .8, M.glowR, i * .16, .2, 0, .008)); bars.push(B(G, .8, .04, .03, M.glowR, 0, .2, i * .16, .008)); }
  return G; });

// WALL MODULES (1 wide x 1 tall x .5 deep -- one cell thick; stack them)
def('wall', 'WALL PLAIN', 'walls', [1, 1, .5], ['solid', 'breakable', 'wallrun'], M => { const G = new THREE.Group(); cells(G, M.stone, 0, 0, 0, [2, 2, 1], .02, 7); return G; });
def('wall_panel', 'WALL PANEL', 'walls', [1, 1, .5], ['solid', 'wallrun'], M => { const G = new THREE.Group(); cells(G, M.stone, 0, 0, 0, [2, 2, 1], .02, 8);
  B(G, 1.02, .16, .54, M.orange, 0, .68, 0, .03); rivets(G, M, [[-.4, .68, .27, 'z'], [0, .68, .27, 'z'], [.4, .68, .27, 'z']]); return G; });
def('wall_tech', 'TECH WALL', 'walls', [1, 1, .5], ['solid', 'glow'], M => { const G = new THREE.Group();
  B(G, 1, 1, .46, M.dark, 0, .5, 0, .04); B(G, .36, .8, .06, M.magenta, -.25, .5, .23, .02); B(G, .36, .36, .06, M.magenta, .25, .72, .23, .02);
  B(G, .07, .5, .03, M.glowC, -.25, .5, .27, .01); B(G, .22, .05, .03, M.glowC, .25, .32, .27, .01); B(G, .22, .05, .03, M.glowM, .25, .22, .27, .01);
  frame(G, 1, 1, .5, .06, M.orange); return G; });
def('wall_vent', 'VENT WALL', 'walls', [1, 1, .5], ['solid', 'alive'], M => { const G = new THREE.Group();
  for (const [x, y] of [[-.375, .5], [.375, .5]]) B(G, .25, 1, .48, M.stone, x, y, 0, .03);
  B(G, .5, .25, .48, M.stone, 0, .875, 0, .03); B(G, .5, .25, .48, M.stone, 0, .125, 0, .03);
  B(G, .52, .52, .3, M.dark, 0, .5, -.05, .03);
  put(G, tor(.22, .035, Math.PI * 2, 24), M.orange, 0, .5, .2);
  const fan = new THREE.Group(); fan.position.set(0, .5, .16); G.add(fan);
  for (let i = 0; i < 5; i++) { const b = B(fan, .06, .2, .015, M.dark, 0, 0, 0, .005); b.position.set(Math.sin(i * 1.2566) * .1, Math.cos(i * 1.2566) * .1, 0); b.rotation.set(0, .5, -i * 1.2566); }
  put(fan, cyl(.04, .04, .05, 10), M.orange, 0, 0, 0, Math.PI / 2);
  G.userData.tick = (t, dt) => { fan.rotation.z -= dt * 7; };
  return G; });
def('wall_pipe', 'PIPE WALL', 'walls', [1, 1, .5], ['solid'], M => { const G = new THREE.Group(); cells(G, M.stone, 0, 0, 0, [2, 2, 1], .02, 9);
  const r = .055; put(G, cyl(r, r, .55, 12), M.magenta, -.2, .42, .3); put(G, cyl(r, r, .55, 12), M.magenta, .2, .42, .3);
  put(G, tor(.2, r, Math.PI, 14), M.magenta, 0, .7, .3);
  for (const x of [-.2, .2]) put(G, cyl(r * 1.4, r * 1.4, .06, 12), M.orange, x, .18, .3); return G; });
def('window', 'WINDOW', 'walls', [1, 1, .5], ['solid', 'glow'], M => { const G = new THREE.Group();
  B(G, 1, .2, .48, M.stone, 0, .1, 0, .03); B(G, 1, .2, .48, M.stone, 0, .9, 0, .03); B(G, .2, .6, .48, M.stone, -.4, .5, 0, .03); B(G, .2, .6, .48, M.stone, .4, .5, 0, .03);
  frame(G, .66, .66, .3, .07, M.orange, .17); B(G, .56, .56, .04, M.glowC, 0, .5, 0, .01); B(G, .04, .56, .06, M.orange, 0, .5, 0, .01); B(G, .56, .04, .06, M.orange, 0, .5, 0, .01);
  return G; });
// an arch of block voussoirs around a half circle (built shapes get designed breaks: the stones step, an orange keystone)
function archStones(G, M, R, t, depth, cy, n = 7) {
  for (let i = 0; i < n; i++) { const a = Math.PI * (i + .5) / n; const m = i === (n - 1) / 2 ? M.orange : M.stone;
    B(G, t, Math.PI * (R + t / 2) / n - .02, depth, m, Math.cos(a) * (R + t / 2), cy + Math.sin(a) * (R + t / 2), 0, .03, 0, 0, a); }
}
def('wall_arch', 'ARCH WALL', 'walls', [1, 1.5, .5], ['solid', 'door'], M => { const G = new THREE.Group();
  for (const x of [-1, 1]) for (let j = 0; j < 2; j++) B(G, .2, .48, .48, M.stone, x * .4, .25 + j * .5, 0, .03);
  archStones(G, M, .3, .2, .48, 1.0, 5); return G; });
def('pillar', 'CORNER PILLAR', 'walls', [.5, 2, .5], ['solid', 'wallrun'], M => { const G = new THREE.Group();
  B(G, .58, .2, .58, M.orange, 0, .1, 0, .04); B(G, .58, .2, .58, M.orange, 0, 1.9, 0, .04);
  for (let j = 0; j < 3; j++) B(G, .46 - (j % 2) * .02, .52, .46 - (j % 2) * .02, j === 1 ? M.magenta : M.stone, 0, .46 + j * .54, 0, .04);
  return G; });

// ARCHES & STRUCTURE
def('arch', 'ARCH', 'structure', [3, 3, 1], ['solid', 'door', 'perch'], M => { const G = new THREE.Group();
  for (const x of [-1, 1]) { for (let j = 0; j < 3; j++) B(G, .5, .5, .9, j % 2 ? M.stone : M.stoneMoss, x * 1.25, .25 + j * .5, 0, .04); B(G, .62, .16, 1, M.orange, x * 1.25, 1.55, 0, .04); }
  archStones(G, M, 1.0, .5, .9, 1.55, 9); return G; });
def('bridge', 'BRIDGE STRAIGHT', 'structure', [2, 1.4, 1], ['walk', 'perch'], M => { const G = new THREE.Group();
  for (const x of [-1, 1]) B(G, .98, .16, 1, M.tile, x * .5, .42, 0, .03);
  for (const z of [-1, 1]) B(G, 2, .14, .1, M.orange, 0, .3, z * .45, .03);
  for (const x of [-.8, .8]) { B(G, .12, .4, .12, M.orange, x, .2, -.4, .03); B(G, .12, .4, .12, M.orange, x, .2, .4, .03); }
  railing(G, M, 2, .45); railing(G, M, 2, -.45); return G; });
function railing(G, M, L, z, y0 = .5) {
  const r = .03, n = Math.round(L / .5);
  for (let i = 0; i <= n; i++) put(G, cyl(r, r, .55, 8), M.orange, -L / 2 + i * L / n, y0 + .275, z);
  for (const h of [.3, .55]) put(G, cyl(r, r, L, 8), M.orange, 0, y0 + h, z, 0, 0, Math.PI / 2);
}
def('truss', 'TRUSS SUPPORT', 'structure', [.6, 2.5, .6], ['solid', 'climb'], M => { const G = new THREE.Group();
  B(G, .7, .15, .7, M.orange, 0, .075, 0, .03); B(G, .7, .15, .7, M.orange, 0, 2.425, 0, .03);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(G, .08, 2.2, .08, M.magenta, sx * .25, 1.25, sz * .25, .02);
  for (let k = 0; k < 2; k++) for (const f of [0, 1, 2, 3]) { const g = new THREE.Group(); g.rotation.y = f * Math.PI / 2; G.add(g); xbrace(g, .5, 1.05, .65 + k * 1.1, .25, M.magenta, .05); }
  return G; });

// RAILING, COVER, STAIRS, RAMPS
def('rail', 'RAILING', 'access', [2, .6, .2], ['cover-low', 'ledge'], M => { const G = new THREE.Group(); railing(G, M, 2, 0, 0); return G; });
def('cover', 'COVER BARRIER', 'access', [1.5, 1, .5], ['cover', 'solid'], M => { const G = new THREE.Group();
  B(G, 1.5, .9, .4, M.magenta, 0, .45, 0, .05); frame(G, 1.5, .9, .4, .08, M.orange);
  for (let i = -2; i <= 2; i++) B(G, .12, .5, .02, M.orange, i * .25, .45, .205, .005, 0, 0, .6); return G; });
def('stairs', 'STAIRS', 'access', [1, 1, 2], ['walk', 'stairs'], M => { const G = new THREE.Group();
  // four .25 risers (his step is .357) up toward -Z onto a flat top landing -- every stair LANDS; the floor is the bottom landing
  for (let i = 0; i < 4; i++) { B(G, 1, .25 * (i + 1) - .06, .4, M.stone, 0, (.25 * (i + 1) - .06) / 2, .8 - i * .4, .03); B(G, 1, .07, .42, M.tile, 0, .25 * (i + 1) - .035, .8 - i * .4, .025); }
  B(G, 1, .94, .4, M.stone, 0, .47, -.8, .03); B(G, 1, .07, .42, M.tile, 0, 1 - .035, -.8, .025);
  const L = Math.hypot(1.6, .75), rx = Math.atan2(-1.6, .75), r = .03;
  for (const x of [-.47, .47]) { put(G, cyl(r, r, L, 8), M.orange, x, (.25 + 1) / 2 + .55, 0, rx);
    put(G, cyl(r, r, .58, 8), M.orange, x, .25 + .29, .8); put(G, cyl(r, r, .58, 8), M.orange, x, 1 + .29, -.8); }
  return G; });
def('ramp', 'RAMP (1:2)', 'access', [1, 1, 2], ['walk', 'slope'], M => { const G = new THREE.Group();
  const L = Math.hypot(2, 1), a = Math.atan2(1, 2), ca = Math.cos(a), sa = Math.sin(a);
  B(G, 1, .16, L, M.tile, 0, .5 - .08 / ca, 0, .03, a, 0, 0);
  for (let i = 0; i < 4; i++) { const u = -.75 + i * .5; B(G, .9, .03, .07, M.orange, 0, .5 - u * sa / ca * ca + .005, u * ca, .01, a, 0, 0); }
  B(G, 1, .5, .5, M.stone, 0, .25, -.75, .03); B(G, 1, .25, .5, M.stone, 0, .125, -.25, .03);
  return G; });

// PIPES (modular: r .09, ends on the .5 grid)
const PR = .09;
def('pipe', 'PIPE STRAIGHT', 'pipes', [1, .25, .25], ['climb-not'], M => { const G = new THREE.Group();
  put(G, cyl(PR, PR, 1, 14), M.magenta, 0, .125, 0, 0, 0, Math.PI / 2);
  for (const x of [-.45, .45]) put(G, cyl(PR * 1.35, PR * 1.35, .08, 14), M.orange, x, .125, 0, 0, 0, Math.PI / 2); return G; });
def('pipe_elbow', 'PIPE ELBOW', 'pipes', [.5, .5, .25], [], M => { const G = new THREE.Group();
  put(G, tor(.25, PR, Math.PI / 2, 10), M.orange, -.25, .25, 0);
  put(G, cyl(PR * 1.35, PR * 1.35, .08, 14), M.orange, -.25, .5, 0, 0, 0, Math.PI / 2); put(G, cyl(PR * 1.35, PR * 1.35, .08, 14), M.orange, 0, .25, 0); return G; });
def('pipe_tee', 'PIPE TEE', 'pipes', [1, .6, .25], [], M => { const G = new THREE.Group();
  put(G, cyl(PR, PR, 1, 14), M.orange, 0, .125, 0, 0, 0, Math.PI / 2); put(G, cyl(PR, PR, .45, 14), M.orange, 0, .35, 0);
  put(G, cyl(PR * 1.5, PR * 1.5, .2, 14), M.orange, 0, .125, 0, Math.PI / 2); for (const x of [-.45, .45]) put(G, cyl(PR * 1.35, PR * 1.35, .08, 14), M.orange, x, .125, 0, 0, 0, Math.PI / 2);
  return G; });
def('pipe_glass', 'GLASS TUBE', 'pipes', [.4, 1, .4], ['glow'], M => { const G = new THREE.Group();
  for (const y of [.06, .94]) put(G, cyl(.17, .17, .12, 14), M.orange, 0, y, 0);
  put(G, cyl(.13, .13, .76, 14), M.glass, 0, .5, 0); const core = put(G, cyl(.04, .04, .7, 8), M.glowC, 0, .5, 0);
  for (let i = 0; i < 3; i++) put(G, cyl(.012, .012, .76, 4), M.dark, Math.sin(i * 2.09) * .15, .5, Math.cos(i * 2.09) * .15);
  G.userData.tick = t => { core.scale.set(1 + Math.sin(t * 3) * .25, 1, 1 + Math.sin(t * 3) * .25); };
  return G; });
def('valve', 'PIPE VALVE', 'pipes', [1, .6, .4], ['use'], M => { const G = new THREE.Group();
  put(G, cyl(PR, PR, 1, 14), M.magenta, 0, .125, 0, 0, 0, Math.PI / 2); put(G, cyl(PR * 1.6, PR * 1.6, .22, 14), M.magenta, 0, .125, 0, 0, 0, Math.PI / 2);
  put(G, cyl(.025, .025, .25, 8), M.dark, 0, .3, 0);
  const w = new THREE.Group(); w.position.y = .44; G.add(w); const red = new THREE.MeshStandardMaterial({ color: 0xd0303a, roughness: .5, metalness: .3 }); put(w, tor(.12, .018, Math.PI * 2, 16), red, 0, 0, 0, Math.PI / 2);
  for (let i = 0; i < 3; i++) B(w, .24, .02, .02, red, 0, 0, 0, .005, 0, i * 1.047, 0);
  return G; });

// PROPS & DETAIL (motion is placed like a hero piece: the lantern swings, the banner sways, the fan turns)
def('lantern', 'LANTERN', 'props', [.4, 1.2, .4], ['light', 'hang'], M => { const G = new THREE.Group();
  B(G, .5, .06, .1, M.dark, 0, 1.17, 0, .015); const sw = new THREE.Group(); sw.position.y = 1.14; G.add(sw);
  put(sw, cyl(.008, .008, .2, 4), M.dark, 0, -.1, 0);
  B(sw, .22, .05, .22, M.orange, 0, -.22, 0, .015); B(sw, .26, .06, .26, M.orange, 0, -.6, 0, .015);
  B(sw, .17, .3, .17, M.glowO, 0, -.41, 0, .02);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(sw, .03, .34, .03, M.dark, sx * .1, -.41, sz * .1, .008);
  put(sw, new THREE.ConeGeometry(.17, .12, 4), M.orange, 0, -.16, 0, 0, Math.PI / 4, 0);
  G.userData.tick = t => { sw.rotation.z = Math.sin(t * 1.3) * .08; sw.rotation.x = Math.sin(t * .9 + 1) * .05; };
  return G; });
def('banner', 'BANNER', 'props', [.6, 1.8, .1], ['cloth'], M => { const G = new THREE.Group();
  put(G, cyl(.025, .025, .8, 8), M.orange, 0, 1.75, 0, 0, 0, Math.PI / 2);
  const geo = new THREE.PlaneGeometry(.6, 1.3, 4, 10); geo.translate(0, -.65, 0); const pos = geo.attributes.position, rest = Float32Array.from(pos.array);
  const cl = put(G, geo, M.cloth, 0, 1.72, 0); cl.castShadow = true;
  G.userData.tick = t => { for (let i = 0; i < pos.count; i++) { const y = rest[i * 3 + 1], x = rest[i * 3], d = -y; // a phase-delayed sway down its length
      pos.array[i * 3 + 2] = Math.sin(t * 1.8 - d * 2.4 + x * 1.5) * .05 * d; pos.array[i * 3] = x + Math.sin(t * 1.1 - d * 2) * .02 * d; } pos.needsUpdate = true; geo.computeVertexNormals(); };
  return G; });
def('tank', 'TANK', 'props', [1, 1.4, 1], ['solid', 'explosive'], M => { const G = new THREE.Group();
  put(G, cyl(.45, .45, 1.1, 18), M.magenta, 0, .65, 0); put(G, new THREE.SphereGeometry(.45, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.magenta, 0, 1.2, 0);
  for (const y of [.25, .7, 1.12]) put(G, tor(.46, .035, Math.PI * 2, 24), M.orange, 0, y, 0, Math.PI / 2);
  for (let i = 0; i < 4; i++) B(G, .08, .2, .08, M.orange, Math.sin(i * 1.57 + .78) * .35, .1, Math.cos(i * 1.57 + .78) * .35, .02);
  put(G, new THREE.PlaneGeometry(.34, .34), new THREE.MeshStandardMaterial({ map: M.cloth.map, transparent: true, opacity: .7, roughness: .8 }), 0, .65, .455);
  return G; });
def('terminal', 'TERMINAL', 'props', [.6, 1.3, .5], ['use', 'glow'], M => { const G = new THREE.Group();
  B(G, .6, .9, .45, M.orange, 0, .45, 0, .04); B(G, .56, .45, .3, M.dark, 0, 1.08, -.05, .04, -.3, 0, 0);
  const scr = B(G, .42, .3, .02, M.glowC, 0, 1.1, .1, .01, -.3, 0, 0);
  for (let i = 0; i < 3; i++) B(G, .08, .05, .05, i === 1 ? M.glowM : M.dark, -.15 + i * .15, .82, .23, .01);
  return G; });
def('crates', 'CRATE STACK', 'props', [1.6, 1.5, 1], ['solid', 'climb', 'breakable'], M => { const G = new THREE.Group();
  const one = (x, y, z, s, ry) => { const g = P.crate.build(M); g.scale.setScalar(s); g.position.set(x, y, z); g.rotation.y = ry; G.add(g); };
  one(-.38, 0, 0, .7, .05); one(.4, 0, .05, .7, -.08); one(0, .7, 0, .7, .2); return G; });

export const KIT = P;
export const KIT_CATS = [['blocks', 'CORE BLOCKS'], ['floors', 'FLOOR / PLATFORM TILES'], ['walls', 'WALL MODULES'], ['structure', 'ARCHES & STRUCTURE'],
  ['access', 'RAILING / COVER / STAIRS'], ['pipes', 'PIPES'], ['props', 'PROPS & DETAIL']];
export function kitBuild(id) { const p = P[id]; const g = p.build(kitMats()); g.userData.kit = id; g.userData.tags = p.tags; return g; }
// every animated piece under root: call each frame
export function kitTick(root, t, dt) { root.traverse(o => { if (o.userData.tick) o.userData.tick(t, dt); }); }
