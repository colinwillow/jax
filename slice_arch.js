// SLICE 1 -- THE ARCH GATE (his, build 54: "start building the level slice from the kit"; images/reference/kit_scene.webp + kit_sheet_*).
// ~10 seconds of play, built ONLY from kit.js pieces, straight ahead of the spawn (+Z), at the south end of home:
//   ENTRY PLAZA (trim tiles, the spawn) -> through the big STONE ARCH in a 2 m wall (vent / pipe / window / tech modules, banners,
//   a lantern hung in the arch) -> COURTYARD (a stone path leads to the tier; crates, tank, terminal, glass tubes) -> the RAISED TIER 2 m up
//   (a double jump, or the zigzag stair up the 1 m terrace; two golems and a barrel are placed by main.js) -> the TOWER, 8 m, a cyan
//   WATERFALL pouring from its top into a basin, and a JUMP PAD beside it that throws him onto the railed lookout.
// Data first: PLACE is the whole layout (stable ids = row order), `build` is a pure function of it. Static pieces merge by material
// (a handful of draws); animated ones (pad, fan, lantern, banner, tubes) stay live. Colliders are boxes from each piece's size.
import * as THREE from 'three';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';
import { KIT, kitBuild, kitMats } from './kit.js?v=54';

export const SLICE = { x: 0, z: -46, spawn: [0, 0, -44.5], padV: 20 };
// [id, x, y, z, rotY (quarter turns), extra]  -- world metres; +Z is "forward" (toward the tower)
const R = 1; // a quarter turn
function layout() {
  const L = [];
  const p = (id, x, y, z, r = 0, o = {}) => L.push([id, x, y, z, r, o]);
  // 1. ENTRY PLAZA: 6 x 4 trim tiles
  for (let i = 0; i < 6; i++) for (let k = 0; k < 4; k++) p('floor_trim', -2.5 + i, 0, -45.5 + k);
  // 2. THE GATE: the arch at z -40, flanked by 2-high walls of mixed modules, end pillars with banners
  p('arch', 0, 0, -40);
  const mods = [['wall', 'wall_panel'], ['wall_vent', 'wall'], ['wall', 'window'], ['wall_pipe', 'wall_panel'], ['wall_tech', 'wall'], ['wall', 'stone_moss']];
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) {
    const x = s * (2 + i), [lo, hi] = mods[s < 0 ? i : (i + 3) % 6];
    p(lo, x, 0, -40); p(hi === 'stone_moss' ? 'wall' : hi, x, 1, -40);
    if (i === 2 || i === 5) p('wall', x, 2, -40); // a broken top course: some modules stand a course higher
  }
  for (const s of [-1, 1]) { p('pillar', s * 7.75, 0, -40); p('banner', s * 7.75, .3, -40.3, 2); p('banner', s * 2, .9, -40.3, 2); }
  p('lantern', 0, 1.4, -40);
  // 3. COURTYARD: a stone path two tiles wide, crates, a tank, a terminal, glass tubes framing the tier stair
  for (let k = 0; k < 9; k++) for (const x of [-.5, .5]) p('floor', x, 0, -38.5 + k);
  p('crates', -4.2, 0, -36.5, 0); p('crate', 4.4, 0, -33.2, 0); p('crate', 4.6, 1, -33.3, 0);
  p('tank', 4.5, 0, -36.5); p('terminal', -3, 0, -33.2, 0); p('pipe_glass', -2.3, 0, -31, 0); p('pipe_glass', 2.3, 0, -31, 0);
  // 4. THE TIER: x -8..8, z -30..-24; the left 3 m is a 1 m TERRACE (the stair's landing), the rest 2 m. Faced with wall modules.
  for (let i = 0; i < 16; i++) { const x = -7.5 + i; const lowT = x < -5;
    p(i % 5 === 2 ? 'wall_panel' : i % 7 === 4 ? 'wall_pipe' : 'wall', x, 0, -29.75);
    if (!lowT) p(i % 4 === 1 ? 'wall_tech' : i % 6 === 3 ? 'window' : 'wall', x, 1, -29.75); }
  for (let i = 0; i < 16; i++) for (let k = 0; k < 6; k++) { const x = -7.5 + i, z = -29.5 + k, low = x < -5;
    if (low && x > -7 && z === -27.5) continue;                       // under flight 2
    p('slab', x, low ? .75 : 1.75, z); }
  p('stairs', -6.5, 0, -31, 2);          // flight 1: up +Z onto the terrace (1 m)
  p('stairs', -6, 1, -27.5, 3);          // flight 2: up +X from the terrace onto the tier (2 m) -- the zigzag
  for (let k = 0; k < 6; k++) { p('wall', -8.25, 0, -29.5 + k, 1); if (k !== 2) p('wall', -5.25, 1, -29.5 + k, 1); } // terrace + tier side faces
  for (let k = 0; k < 6; k++) for (const y of [0, 1]) p('wall', 8.25, y, -29.5 + k, 1);
  for (let i = 0; i < 16; i++) { const x = -7.5 + i; if (Math.abs(x) < 1.6) continue; for (const y of x < -5 ? [0] : [0, 1]) p('wall', x, y, -23.75); }
  p('lantern', -3, .8, -30.15); p('lantern', 3, .8, -30.15);
  // the basin under the waterfall: a low stone rim on the tier, the pool surface inside
  for (const x of [-1, 0, 1]) p('stone_big', x, 2, -25.75, 0, { s: [1, .4, .5] });
  for (const x of [-1.25, 1.25]) p('stone_big', x, 2, -24.75, 0, { s: [.5, .4, 1.5] });
  // 5. THE TOWER: x -1.5..1.5, z -24..-21, 8 m. The front is coursed stone (the hero face), the rest one-piece blocks; a lookout on top
  for (let j = 0; j < 8; j++) for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) {
    const x = -1 + i, z = -23.5 + k, front = k === 0, edge = i !== 1 || k !== 1;
    if (!edge && j < 7) continue;
    if (j < 2 && front) continue;          // behind the tier: hidden
    p(front && j >= 2 ? (j % 3 === 1 && i !== 1 ? 'stone_moss' : 'stone') : 'stone_big', x, j, z);
  }
  p('rail', 0, 8, -23.85, 0, { s: [1.4, 1, 1] }); p('rail', 0, 8, -21.15, 0, { s: [1.4, 1, 1] }); p('rail', -1.35, 8, -22.5, 1, { s: [1.3, 1, 1] }); p('rail', 1.35, 8, -22.5, 1, { s: [1.3, 1, 1] });
  p('banner', -1.15, 4.6, -24.08); p('banner', 1.15, 4.6, -24.08);
  // the JUMP PAD beside the tower (on the tier, right of the basin)
  p('pad', 3, 2, -25.5);
  p('tank', 6.2, 2, -25.2); p('crate', -4.5, 2, -25.2); p('valve', -2.6, 2, -24.3);
  return L;
}
export const PLACE = layout();

// the waterfall: two scrolling ribbons of painted stripes (additive), a churned foam strip at the foot, a basin surface
function waterfall(top, bottom, z, w) {
  const G = new THREE.Group(), N = 128, cv = document.createElement('canvas'); cv.width = 64; cv.height = N; const g = cv.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, 64, N);
  for (let i = 0; i < 90; i++) { g.globalAlpha = .25 + Math.random() * .5; g.fillStyle = Math.random() < .3 ? '#e8ffff' : '#5ff8f0'; g.fillRect(Math.random() * 64, Math.random() * N, 1 + Math.random() * 4, 8 + Math.random() * 40); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  const mk = (rep, op) => { const tt = t.clone(); tt.needsUpdate = true; tt.repeat.set(rep, (top - bottom) / 2); return new THREE.MeshBasicMaterial({ map: tt, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }); };
  const h = top - bottom, layers = [];
  for (const [rep, op, dz, sp] of [[1.5, .9, -.02, 1.6], [2.3, .55, -.12, 2.3]]) {
    const geo = new THREE.PlaneGeometry(w, h, 1, 8); const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) { const v = (pos.getY(i) + h / 2) / h; pos.setZ(i, -(1 - v) * (1 - v) * .5); } // it arcs out from the lip
    const m = new THREE.Mesh(geo, mk(rep, op)); m.position.set(0, bottom + h / 2, z + dz); G.add(m); layers.push([m.material.map, sp]); }
  const foam = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.3, .5), mk(3, .7)); foam.rotation.x = -Math.PI / 2; foam.position.set(0, bottom + .05, z - .55); G.add(foam); layers.push([foam.material.map, .7]);
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(2, 1.2), kitMats().glass); pool.rotation.x = -Math.PI / 2; pool.position.set(0, bottom + .02, z - .7); G.add(pool);
  G.userData.tick = (tt) => { for (const [map, sp] of layers) map.offset.y = tt * sp; };
  return G;
}

// build the slice: returns { group, colliders: [[minx,miny,minz,maxx,maxy,maxz]], pads, tick(t, dt) }
export function buildSlice() {
  const M = kitMats(), root = new THREE.Group(), live = new THREE.Group(), stat = new THREE.Group(); root.add(stat, live);
  const colliders = [], pads = [];
  for (const [id, x, y, z, r, o] of PLACE) {
    const P = KIT[id]; if (!P) continue;
    const g = kitBuild(id); g.position.set(x, y, z); g.rotation.y = r * Math.PI / 2; if (o.s) g.scale.set(...o.s);
    let anim = false; g.traverse(c => { if (c.userData.tick) anim = true; });
    (anim ? live : stat).add(g);
    const sx = (o.s ? o.s[0] : 1) * P.size[0], sy = (o.s ? o.s[1] : 1) * P.size[1], sz = (o.s ? o.s[2] : 1) * P.size[2];
    const [hx, hz] = r % 2 ? [sz / 2, sx / 2] : [sx / 2, sz / 2];
    if (id === 'stairs') { // each step its own box (his step .357; risers .25), along the way the flight RISES (local -Z turned r times)
      const f = [[0, -1], [-1, 0], [0, 1], [1, 0]][r % 4];
      for (let i = 0; i < 5; i++) { const d = -.8 + i * .4, px = x + f[0] * d, pz = z + f[1] * d, top = y + Math.min(1, .25 * (i + 1));
        colliders.push([px - (f[0] ? .2 : .5), y, pz - (f[1] ? .2 : .5), px + (f[0] ? .2 : .5), top, pz + (f[1] ? .2 : .5)]); }
      continue;
    }
    if (id === 'arch') { colliders.push([x - 1.5, y, z - .5, x - 1, y + 1.7, z + .5], [x + 1, y, z - .5, x + 1.5, y + 1.7, z + .5], [x - 1.6, y + 2.45, z - .5, x + 1.6, y + 3.1, z + .5]); continue; }
    if (id === 'pad') pads.push({ x0: x - .5, x1: x + .5, z0: z - .5, z1: z + .5, top: y + .22 });
    const solid = P.tags.includes('solid') || P.tags.includes('walk');
    if (solid && !['banner', 'lantern', 'pipe', 'pipe_elbow', 'pipe_tee', 'valve', 'rail'].includes(id)) colliders.push([x - hx, y, z - hz, x + hx, y + sy, z + hz]);
  }
  // the tier + terrace + tower as clean masses (the visible pieces above are the skin; these are what he stands on)
  colliders.push([-8.5, 0, -30, -5, 1, -24], [-5, 0, -30, 8, 2, -24], [-1.5, 0, -24, 1.5, 8, -21]);
  const wf = waterfall(7.6, 2.3, -24.02, 1.4); live.add(wf);
  // merge the static skin by material: one draw per material for the whole slice
  stat.updateMatrixWorld(true);
  const byMat = new Map();
  stat.traverse(c => { if (!c.isMesh) return; let g = c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.applyMatrix4(c.matrixWorld); (byMat.get(c.material) || byMat.set(c.material, []).get(c.material)).push(g); });
  root.remove(stat);
  let tris = 0;
  for (const [mat, gs] of byMat) { const g = mergeGeometries(gs, false); gs.forEach(x => x.dispose()); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; root.add(m); tris += g.attributes.position.count / 3; }
  live.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; tris += (c.geometry.index ? c.geometry.index.count : c.geometry.attributes.position.count) / 3; } });
  const ticks = []; live.traverse(c => { if (c.userData.tick) ticks.push(c.userData.tick); });
  return { group: root, colliders, pads, tris: Math.round(tris), draws: byMat.size + 0, tick: (t, dt) => { for (const f of ticks) f(t, dt); } };
}
