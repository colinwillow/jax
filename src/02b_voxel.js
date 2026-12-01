// ---------------------------------------------------------------- THE VOXEL MESHER SANDBOX (build 248+, ?sb=voxel; his: "what if the cube itself was
// built of cubes, so you're actually whittling away at the world? ... only render the outer shell, only recompute what you're shooting, and solidify it
// into a shape so you're not drawing each cube individually").
// CHUNKED GREEDY MESHING, the standard answer:
//   * THE GRID: one byte per voxel (0 = air, else 1 + its PJ block style), VOX.n per axis, VOX.vs m each (1 m; 0.5 m on the switch / ?vs=0.5).
//     A solid 40 m cube = 64,000 voxels (512,000 at 0.5 m) -- interior voxels cost one byte and NOTHING to draw.
//   * CHUNKS of VOX.CS^3 voxels: each is ONE mesh holding only its EXPOSED faces (a face exists only where the neighbour is air), GREEDY-merged:
//     coplanar same-style faces in a slice become the biggest rectangles that fit, so an untouched 16 x 16 face is ONE quad (2 tris), not 256.
//     One geometry group per block style in it (a chunk = 1-3 draws), each chunk frustum-culled by its own bounds.
//   * DIRTY + BUDGET: a carved voxel marks its chunk (and the neighbour chunk when it sits on a border) dirty; at most VOX.budget chunks rebuild per
//     frame from a queue. Collision is instant (it reads the grid), only the picture waits a frame or two.
//   * THE LOOK survives the merge: the paint is the game's own PJ block paint (01_world PJCODE / pjPaint), but the cell and its face uv come from the
//     WORLD position in the shader (cell = floor(p / vs), uv = fract(p / vs) on the face plane), so one big quad still paints as single blocks, with
//     a fake bevel (the normal tilts in the last few % of each cell) and the grout at every cell boundary. 'Up' = the cube face the cell is under.
//   * COLLISION reads the grid directly: overlaps() (07) asks voxOverlaps for the solid voxels in its box; cellAt (01) / gravCellAt (00b) fall back
//     to voxAt; bullets (09 bulletHit) and blasts (03 explode) carve; the chips fly as the game's PJ debris, falling to the cube along ITS gravity.
// THE NUMBERS (perf panel: tap the BUILD badge) -- voxels, chunks, quads / tris drawn, draws, rebuilds this frame, last rebuild ms.
// VERSUS THE CURRENT WAY (01_world: one instanced 12-tri bevelled box per 0.5 m cell, the BURIED ones hidden), the same solid 40 m cube:
//   instanced 0.5 m cells: 512,000 cells (MAXCELLS is 22,000 -- it cannot even be built); just its shell = 80^3 - 78^3 = 37,448 visible cells
//     = 449k tris, + a JS object, a Map entry and 76 B of instance data per cell (~ 512k objects / ~40 MB for the whole cube), draws = 1 per
//     shard per family. Carving re-uploads the shard's whole instance buffer.
//   chunked greedy, 1 m voxels (MEASURED, build 253): 64 KB of grid, 27 chunks (26 with faces); untouched = 126 quads = 252 TRIS in all (the
//     magenta edge trim splits some faces), ~17 chunks / 29 draws in view. Two 3.5 m blast craters: 294 quads. Built in ~45 ms; a chunk rebuild 0.5-1.2 ms.
//     0.5 m voxels: 512 KB of grid, 125 chunks (98 with faces), 270 quads = 540 tris untouched, ~50 chunks / 72 draws in view; two craters: 819 quads.
//   => ~1,800x fewer triangles than the instanced shell, ~80x less memory, and carving costs one or two small chunk rebuilds. DRAWS are the cost
//     to watch (one per chunk per style in view): 1 m voxels + 16^3 chunks is the sweet spot; 0.5 m would want 32^3 chunks.
// MOVING THE GAME ONTO IT (not done -- his call): the cube zone first: its body becomes this grid (the PJ playgrounds as voxel styles written into it, so
//   switches / towers stay), gravity + collision already read it. Then the flat world: one grid per city chunk (01's CHUNK streaming already loads by
//   chunk), the building generator writing voxels instead of addCell; the 'sid' structures + collapse would need a voxel flood-fill. Far LOD per chunk.
var VOX = null; // (a var: the hooks in 00b / 01 / 07 may ask before this part has run -- it reads null = no voxels)
const VOXSB = /[?&]sb=voxel\b/.test(location.search);
function voxNew(vs) {
  const old = VOX; if (old) { for (const C of old.chunks) if (C.mesh) { scene.remove(C.mesh); C.mesh.geometry.dispose(); } }
  const H = 20, n = Math.round(2 * H / vs), CS = 16, nc = Math.ceil(n / CS);
  const c = old ? old.c : new THREE.Vector3(0, 300, (typeof CZ !== 'undefined' && CZ.on) ? 140 : 0);
  const V = VOX = { on: true, vs, H, n, CS, nc, c, org: new THREE.Vector3(c.x - H, c.y - H, c.z - H), g: new Uint8Array(n * n * n), chunks: [], dirty: [], dset: new Set(),
    budget: 2, blastK: 1.15, grav: .6, cutR: 4.5, holes: new Map(), rain: [], racc: 0, reg: old ? old.reg : { on: true, delay: 12, rate: 40, fall: .55, height: 7 }, rbN: 0, rbMs: 0, rbTot: 0, solid: 0, mats: old ? old.mats : null, U: old ? old.U : { uCZ: { value: new THREE.Vector4(c.x, c.y, c.z, H) }, uVS: { value: vs }, uCut: { value: new THREE.Vector4() }, uCamP: { value: new THREE.Vector3() }, uCutUp: { value: new THREE.Vector3(0, 1, 0) } } };
  V.U.uVS.value = vs;
  // the cube's layers, by depth under its surface (in metres): a bolted grey CRUST, magenta TRIM along its 12 edges, dark FOUNDATION stone inside,
  // and a glowing cyan GLASS core 7 m round the centre -- something to dig for
  const m = n - 1, core = 7 / vs;
  for (let k = 0; k < n; k++) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const di = Math.min(i, m - i), dj = Math.min(j, m - j), dk = Math.min(k, m - k), dep = Math.min(di, dj, dk) * vs;
    const edge = (di * vs < 1) + (dj * vs < 1) + (dk * vs < 1) >= 2;
    const r = Math.hypot(i - m / 2, j - m / 2, k - m / 2);
    let st = dep < 1 ? (edge ? 2 : 0) : 5; if (r < core) st = 4;
    V.g[i + n * (j + n * k)] = st + 1; }
  V.solid = n * n * n;
  for (let ck = 0; ck < nc; ck++) for (let cj = 0; cj < nc; cj++) for (let ci = 0; ci < nc; ci++) V.chunks.push({ ci, cj, ck, mesh: null, quads: 0, groups: 0 });
  if (!V.mats) V.mats = [];
  const t0 = performance.now(); for (const C of V.chunks) voxMesh(C); V.buildMs = performance.now() - t0;
  return V;
}
const voxI = (i, j, k) => i + VOX.n * (j + VOX.n * k);
function voxGet(i, j, k) { const n = VOX.n; if (i < 0 || j < 0 || k < 0 || i >= n || j >= n || k >= n) return 0; return VOX.g[i + n * (j + n * k)]; }
// ---- the material: the PJ paint, its cell + face uv from the world position (so a merged quad still paints block by block)
function voxMat(st) {
  const V = VOX; if (V.mats[st]) return V.mats[st];
  const m = new THREE.MeshStandardMaterial({ roughness: .72, metalness: .12, side: THREE.DoubleSide });   /* back faces = the SECTION fill: seen only through the cutaway, solid reads as solid */
  m.onBeforeCompile = sh => { sh.uniforms.uStyle = { value: st }; sh.uniforms.uGT = GLOWU.uGT; sh.uniforms.uPJGrain = { value: GRAIN.tex }; sh.uniforms.uCZ = V.U.uCZ; sh.uniforms.uVS = V.U.uVS; sh.uniforms.uCut = V.U.uCut; sh.uniforms.uCamP = V.U.uCamP; sh.uniforms.uCutUp = V.U.uCutUp;
    sh.vertexShader = 'varying vec3 vVW; varying vec3 vVN;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vVW = (modelMatrix * vec4(transformed, 1.)).xyz; vVN = objectNormal;`);
    sh.fragmentShader = 'uniform float uStyle; uniform float uGT; uniform sampler2D uPJGrain; uniform vec4 uCZ; uniform float uVS; uniform vec4 uCut; uniform vec3 uCamP; uniform vec3 uCutUp; varying vec3 vVW; varying vec3 vVN;\n' + PJCODE + `
      vec3 voxTilt; vec2 voxUV(out float top, out vec3 W) {
        vec3 N = normalize(vVN), P = vVW / uVS, cc = (floor(P - N * .5) + .5) * uVS, d = cc - uCZ.xyz, a = abs(d);
        vec3 U = a.x >= a.y && a.x >= a.z ? vec3(sign(d.x), 0., 0.) : a.y >= a.z ? vec3(0., sign(d.y), 0.) : vec3(0., 0., sign(d.z));
        float nu = dot(N, U); top = nu > .5 ? 1. : 0.; vec2 u;
        if (abs(nu) < .5) { vec3 Hh = cross(U, N); u = vec2(fract(dot(P, Hh)), fract(dot(P, U))); }
        else { vec3 A = abs(N.x) > .5 ? vec3(0., 1., 0.) : vec3(1., 0., 0.), B = cross(N, A); u = vec2(fract(dot(P, abs(A))), fract(dot(P, abs(B)))); }
        W = vec3(cc.x + cc.z * 1.7, dot(vVW - uCZ.xyz, U) - uCZ.w, cc.y);
        /* the fake bevel: in the last 9% of a cell the normal leans out over the edge (per world axis, so it needs no signs) */
        vec3 f = fract(P), an = abs(N), T = vec3(1.) - step(.5, an); voxTilt = T * (smoothstep(.91, 1., f) - (1. - smoothstep(0., .09, f)));
        return u; }
` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      if (uCut.w > .01) { vec3 ab = uCut.xyz - uCamP; float t = clamp(dot(vVW - uCamP, ab) / dot(ab, ab), 0., 1.);   /* THE CUTAWAY: a cone from the camera to her */
        if (t < .96 && dot(vVW - uCut.xyz, uCutUp) > -.85 && length(vVW - uCamP - ab * t) < uCut.w * (.3 + .7 * t)) discard; }   /* never her floor */
      vec3 pjG; float vTop; vec3 vW; vec2 vU = voxUV(vTop, vW); { vec3 pc; pjPaint(uStyle, vU, vTop, vW, pc, pjG); diffuseColor.rgb *= pc; }
      if (!gl_FrontFacing) { diffuseColor.rgb = vec3(.02, .018, .026); pjG = vec3(.018, .004, .014); voxTilt = vec3(0.); }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      normal = normalize(normal + mat3(viewMatrix) * voxTilt * .55);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += pjG * ${PJ.glow.toFixed(2)};`); };
  m.customProgramCacheKey = () => 'vox1'; return V.mats[st] = m;
}
// ---- THE GREEDY MESHER: one chunk -> one geometry of merged exposed faces, grouped by style
const _vmask = new Int16Array(64 * 64);
function voxMesh(C) {
  const V = VOX, n = V.n, CS = V.CS, vs = V.vs, g = V.g, lo = [C.ci * CS, C.cj * CS, C.ck * CS], hi = [Math.min(n, lo[0] + CS), Math.min(n, lo[1] + CS), Math.min(n, lo[2] + CS)];
  const per = new Map(); // style -> [positions, normals]
  const x = [0, 0, 0], q = [0, 0, 0];
  for (let d = 0; d < 3; d++) { const u = (d + 1) % 3, v = (d + 2) % 3, W = hi[u] - lo[u], Hh = hi[v] - lo[v]; q[0] = q[1] = q[2] = 0;
    for (const s of [1, -1]) { q[d] = s;
      for (x[d] = lo[d]; x[d] < hi[d]; x[d]++) {
        // the mask: this slice's faces that look out (toward s) onto air
        let any = false;
        for (let b = 0; b < Hh; b++) for (let a = 0; a < W; a++) { x[u] = lo[u] + a; x[v] = lo[v] + b;
          const me = g[x[0] + n * (x[1] + n * x[2])]; let val = 0;
          if (me && !voxGet(x[0] + q[0], x[1] + q[1], x[2] + q[2])) { val = me; any = true; }
          _vmask[a + b * W] = val; }
        if (!any) continue;
        // greedy: the widest run, then as many rows of it as match
        for (let b = 0; b < Hh; b++) for (let a = 0; a < W;) { const st = _vmask[a + b * W]; if (!st) { a++; continue; }
          let w = 1; while (a + w < W && _vmask[a + w + b * W] === st) w++;
          let h = 1; grow: for (; b + h < Hh; h++) for (let k = 0; k < w; k++) if (_vmask[a + k + (b + h) * W] !== st) break grow;
          for (let hh = 0; hh < h; hh++) for (let k = 0; k < w; k++) _vmask[a + k + (b + hh) * W] = 0;
          let L = per.get(st); if (!L) per.set(st, L = [[], [], 0]);
          const P = L[0], N = L[1], pl = x[d] + (s > 0 ? 1 : 0), p = [0, 0, 0];
          const corner = (da, db) => { p[d] = pl; p[u] = lo[u] + a + da; p[v] = lo[v] + b + db; P.push(p[0] * vs, p[1] * vs, p[2] * vs); N.push(q[0], q[1], q[2]); };
          corner(0, 0); corner(w, 0); corner(w, h); corner(0, h); L[2]++;   // (u x v = +d: counter-clockwise from +d)
          a += w; } } } }
  // the geometry: one vertex buffer, indices ordered by style, a group per style
  let nq = 0; for (const L of per.values()) nq += L[2];
  if (C.mesh) { scene.remove(C.mesh); C.mesh.geometry.dispose(); C.mesh = null; }
  C.quads = nq; C.groups = per.size; if (!nq) return;
  const pos = new Float32Array(nq * 12), nor = new Float32Array(nq * 12), idx = new Uint32Array(nq * 6), geo = new THREE.BufferGeometry(), mats = [];
  let vq = 0, ii = 0;
  for (const [st, L] of per) { const g0 = ii;
    pos.set(L[0], vq * 12); nor.set(L[1], vq * 12);
    for (let k = 0; k < L[2]; k++) { const b = (vq + k) * 4, flip = L[1][k * 12 + 0] + L[1][k * 12 + 1] + L[1][k * 12 + 2] < 0;
      if (!flip) idx.set([b, b + 1, b + 2, b, b + 2, b + 3], ii); else idx.set([b, b + 2, b + 1, b, b + 3, b + 2], ii); ii += 6; }
    vq += L[2]; geo.addGroup(g0, ii - g0, mats.length); mats.push(voxMat(st - 1)); }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setIndex(new THREE.BufferAttribute(idx, 1));
  // its bounds = the chunk's box (cheap, and the frustum cull is per chunk)
  geo.boundingBox = new THREE.Box3(new THREE.Vector3(lo[0] * vs, lo[1] * vs, lo[2] * vs), new THREE.Vector3(hi[0] * vs, hi[1] * vs, hi[2] * vs));
  geo.boundingSphere = geo.boundingBox.getBoundingSphere(new THREE.Sphere());
  const M = new THREE.Mesh(geo, mats); M.position.copy(V.org); M.receiveShadow = true; M.castShadow = false; M.matrixAutoUpdate = false; M.updateMatrix(); M.userData.vox = 1;
  scene.add(M); C.mesh = M;
}
// ---- dirty + the per-frame budget
function voxDirty(i, j, k) { const V = VOX, CS = V.CS, nc = V.nc;
  const mark = (ci, cj, ck) => { if (ci < 0 || cj < 0 || ck < 0 || ci >= nc || cj >= nc || ck >= nc) return; const id = ci + nc * (cj + nc * ck); if (!V.dset.has(id)) { V.dset.add(id); V.dirty.push(id); } };
  const ci = Math.floor(i / CS), cj = Math.floor(j / CS), ck = Math.floor(k / CS); mark(ci, cj, ck);
  if (i % CS === 0) mark(ci - 1, cj, ck); if (i % CS === CS - 1) mark(ci + 1, cj, ck);
  if (j % CS === 0) mark(ci, cj - 1, ck); if (j % CS === CS - 1) mark(ci, cj + 1, ck);
  if (k % CS === 0) mark(ci, cj, ck - 1); if (k % CS === CS - 1) mark(ci, cj, ck + 1); }
// world <-> voxel
function voxIdx(x, y, z, out) { const V = VOX; out[0] = Math.floor((x - V.org.x) / V.vs); out[1] = Math.floor((y - V.org.y) / V.vs); out[2] = Math.floor((z - V.org.z) / V.vs); return out; }
const _vi = [0, 0, 0], _vj = [0, 0, 0];
const VOXCELL = { color: 0x56525e, fam: 'pj0', sid: -1, vox: 1, anchored: true };
// the hooks' answers: a solid voxel at a world point (cellAt's fallback), the solid voxels in a world box (overlaps)
function voxAt(x, y, z) { if (!VOX || !VOX.on) return null; voxIdx(x, y, z, _vi); const s = voxGet(_vi[0], _vi[1], _vi[2]); if (!s) return null;
  VOXCELL.fam = 'pj' + (s - 1); VOXCELL.color = FAMCOL[VOXCELL.fam] ?? 0x56525e; return VOXCELL; }
function voxOverlaps(minx, miny, minz, maxx, maxy, maxz, out) { const V = VOX; if (!V || !V.on) return;
  const o = V.org, vs = V.vs; if (maxx <= o.x || maxy <= o.y || maxz <= o.z || minx >= o.x + V.n * vs || miny >= o.y + V.n * vs || minz >= o.z + V.n * vs) return;
  voxIdx(minx, miny, minz, _vi); voxIdx(maxx - 1e-6, maxy - 1e-6, maxz - 1e-6, _vj);
  for (let k = Math.max(0, _vi[2]); k <= Math.min(V.n - 1, _vj[2]); k++) for (let j = Math.max(0, _vi[1]); j <= Math.min(V.n - 1, _vj[1]); j++) for (let i = Math.max(0, _vi[0]); i <= Math.min(V.n - 1, _vj[0]); i++)
    if (V.g[i + V.n * (j + V.n * k)]) out.push(o.x + i * vs, o.y + j * vs, o.z + k * vs, o.x + (i + 1) * vs, o.y + (j + 1) * vs, o.z + (k + 1) * vs); }
// ---- CARVING: a bullet takes the voxel it hits, a blast a ragged sphere, melee a few; the chips fly as the game's PJ debris (voxDeb: they fall to
// the cube along ITS gravity and settle on the voxels). Collision is updated at once; the chunk's picture is queued (voxDirty).
const _vc = new THREE.Vector3(), _vu = new THREE.Vector3();
function voxKill(i, j, k) { const V = VOX, id = i + V.n * (j + V.n * k), s = V.g[id]; if (!s) return 0; V.g[id] = 0; V.solid--; voxDirty(i, j, k); V.holes.set(id, { s, t: clock }); return s; }
function voxChip(x, y, z, vx, vy, vz, s, size, life) { const fam = 'pj' + (s - 1), d = spawnDebris(x, y, z, vx, vy, vz, FAMCOL[fam] ?? 0x56525e, size, life, 10, fam); if (d) d.vg = 1; }
function voxCarve(p, R, push = null, cap = 36) { const V = VOX; if (!V || !V.on) return 0; const vs = V.vs, o = V.org;
  voxIdx(p.x - R, p.y - R, p.z - R, _vi); voxIdx(p.x + R, p.y + R, p.z + R, _vj); let n = 0, sp = 0;
  for (let k = Math.max(0, _vi[2]); k <= Math.min(V.n - 1, _vj[2]); k++) for (let j = Math.max(0, _vi[1]); j <= Math.min(V.n - 1, _vj[1]); j++) for (let i = Math.max(0, _vi[0]); i <= Math.min(V.n - 1, _vj[0]); i++) {
    if (!V.g[i + V.n * (j + V.n * k)]) continue; _vc.set(o.x + (i + .5) * vs, o.y + (j + .5) * vs, o.z + (k + .5) * vs);
    const d = _vc.distanceTo(p); if (d > R - vs * .2 + Math.random() * vs * .6) continue;   /* a ragged edge, not a perfect ball */
    const s = voxKill(i, j, k); n++;
    if (sp < cap || Math.random() < .06) { sp++; _vu.subVectors(_vc, p).normalize(); if (push) _vu.lerp(push, .5);
      const f = (1 - d / (R + vs)) * 11 + 3, c2 = Math.random() < .35;
      for (let q = 0; q < (c2 ? 2 : 1); q++) voxChip(_vc.x, _vc.y, _vc.z, _vu.x * f + rand(-2, 2), _vu.y * f + rand(-2, 2), _vu.z * f + rand(-2, 2), s, vs * (c2 ? rand(.22, .36) : rand(.36, .55)), rand(2.5, 4.5)); } }
  return n; }
// the hooks: bulletHit (09) and explode (03)
function voxShot(p, dir) { const V = VOX; if (!V || !V.on) return false; voxIdx(p.x, p.y, p.z, _vi); const i = _vi[0], j = _vi[1], k = _vi[2], s = voxGet(i, j, k); if (!s) return false;
  voxKill(i, j, k); const vs = V.vs, cx = V.org.x + (i + .5) * vs, cy = V.org.y + (j + .5) * vs, cz = V.org.z + (k + .5) * vs;
  for (let q = 0; q < 3; q++) voxChip(cx, cy, cz, -dir.x * rand(2, 5) + rand(-2, 2), -dir.y * rand(2, 5) + rand(-2, 2), -dir.z * rand(2, 5) + rand(-2, 2), s, vs * rand(.25, .45), rand(2, 3.5));
  return s === 5 ? 'block_glass' : 'block_metal'; }
function voxMelee(p, R, push, cap) { if (!VOX || !VOX.on) return 0; return voxCarve(p, Math.max(R, VOX.vs * .75), push, cap); }   /* the pick (09 pickHit) + the sword / fists (09 melSweep) */
function voxDeep() { return !!VOX && VOX.on && GF.kind === 'cube' && GF.cube.c.equals(VOX.c); }   /* she is on the voxel planet: no hard floor at the face plane (10_update, 00b gravFloor) */
function voxBlast(p, R) { if (!VOX || !VOX.on) return; voxCarve(p, R * VOX.blastK); }
// a chip of the cube: falls toward the face under it (gravUp round the cube), bounces, settles on the voxels
function voxDeb(d, dt) { const V = VOX; if (!V) { d.vg = 0; return; } gravUp(d.p, _vu); d.v.addScaledVector(_vu, -24 * V.grav * dt); d.p.addScaledVector(d.v, dt);
  if (voxAt(d.p.x - _vu.x * d.size * .5, d.p.y - _vu.y * d.size * .5, d.p.z - _vu.z * d.size * .5)) {
    const ax = Math.abs(_vu.x) > .5 ? 'x' : Math.abs(_vu.y) > .5 ? 'y' : 'z', sg = Math.sign(_vu[ax]), o = V.org[ax], vs = V.vs;   /* out onto the top of that voxel */
    const top = o + (Math.floor((d.p[ax] - sg * d.size * .5 - o) / vs) + (sg > 0 ? 1 : 0)) * vs; d.p[ax] = top + sg * d.size * .5;
    const vn = d.v.dot(_vu); if (Math.abs(vn) < 2.2) { d.v.set(0, 0, 0); d.w.multiplyScalar(0); d.rest = true; }
    else { d.v.addScaledVector(_vu, -vn * 1.32); d.v.multiplyScalar(.6); d.w.multiplyScalar(.6); } }
  _dq.setFromEuler(_e.set(d.w.x * dt, d.w.y * dt, d.w.z * dt)); d.q.premultiply(_dq); }
// ---- REGROW (step 4): a hole left alone VOX.reg.delay s comes back in the order it was dug, each voxel dropping in along the cube's up like the
// game's rebuild rain (02_mega updateRebuild: the same painted family meshes, the front 200 of each). A voxel never lands in her: it hovers until she steps out.
const _vq = new THREE.Quaternion(), _ve = new THREE.Euler(), _vm = new THREE.Matrix4(), _vsz = new THREE.Vector3(), _vx = new THREE.Vector3();
function voxRegrow(dt) { const V = VOX, R = V.reg, n = V.n, vs = V.vs, P = player;
  if (R.on) { V.racc = Math.min(V.racc + dt * R.rate, 4);
    for (const [id, h] of V.holes) { if (V.racc < 1 || V.rain.length > 300 || clock - h.t < R.delay) break; V.holes.delete(id); V.racc -= 1; V.rain.push({ id, s: h.s, t: 0, spin: rand(-1, 1) }); } }
  let landed = 0;
  for (let r = V.rain.length - 1; r >= 0; r--) { const D = V.rain[r]; D.t += dt; const i = D.id % n, j = Math.floor(D.id / n) % n, k = Math.floor(D.id / (n * n));
    _vx.set(V.org.x + (i + .5) * vs, V.org.y + (j + .5) * vs, V.org.z + (k + .5) * vs); gravUp(_vx, _vu);
    if (D.t >= R.fall) { _vc.copy(P.pos).addScaledVector(gravUp(P.pos, _vc.clone()), .85);
      if (_vc.distanceTo(_vx) > vs * .5 + 1.05) { if (!V.g[D.id]) { V.g[D.id] = D.s; V.solid++; voxDirty(i, j, k); } V.rain.splice(r, 1); landed++;
        if (Math.random() < .2) puff(_vx.clone().addScaledVector(_vu, -vs * .4), _vu.clone().multiplyScalar(.3), .6, .2, .7, 0xcfc4b0, 0x9a907f, false, .4, 2); continue; }
      D.t = R.fall; }
    const f = D.t / R.fall, F = famDeb('pj' + (D.s - 1)); if (!F || F.userData.rn >= 200) continue;
    _vq.setFromEuler(_ve.set(D.spin * (1 - f) * 3, 0, D.spin * (1 - f) * 2));
    _vm.compose(_vx.addScaledVector(_vu, R.height * (1 - f * f)), _vq, _vsz.setScalar(vs * .985)); F.setMatrixAt(F.userData.rn++, _vm); }
  if (landed && Math.random() < .3) sfxTick(); }
// ---- per frame: the rebuild queue (budgeted), the counts the perf panel shows
const _vfr = new THREE.Frustum(), _vpm = new THREE.Matrix4(), _vbx = new THREE.Box3();
function voxTick(dt) { const V = VOX; if (!V || !V.on) return;
  V.rbN = 0; const t0 = performance.now();
  while (V.dirty.length && V.rbN < V.budget) { const id = V.dirty.shift(); V.dset.delete(id); voxMesh(V.chunks[id]); V.rbN++; }
  if (V.rbN) { V.rbMs = (performance.now() - t0) / V.rbN; V.rbTot += V.rbN; }
  voxRegrow(dt);
  // (step 3) IN A TUNNEL: when voxels stand between the camera and her, the cutaway opens (uCut.w eases to VOX.cutR) so she is seen digging
  { const P = player, ch = _vc.set(P.pos.x, P.pos.y, P.pos.z).addScaledVector(gravUp(P.pos, _vu), 1.1), cam = camera.position; let hit = false;
    const L = cam.distanceTo(ch), st = Math.max(1, Math.ceil(L / (V.vs * .5)));
    for (let s = 2; s < st - 1 && !hit; s++) { const t = s / st; voxIdx(cam.x + (ch.x - cam.x) * t, cam.y + (ch.y - cam.y) * t, cam.z + (ch.z - cam.z) * t, _vi); if (voxGet(_vi[0], _vi[1], _vi[2])) hit = true; }
    const W = V.U.uCut.value; W.w = damp(W.w, hit ? V.cutR : 0, hit ? 8 : 3, dt); W.x = ch.x; W.y = ch.y; W.z = ch.z; V.U.uCamP.value.copy(cam); V.U.uCutUp.value.copy(_vu); }
  if (!PERF.on) return;
  _vfr.setFromProjectionMatrix(_vpm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  let ch = 0, vis = 0, q = 0, qv = 0, dr = 0; for (const C of V.chunks) if (C.mesh) { ch++; q += C.quads; _vbx.copy(C.mesh.geometry.boundingBox).translate(V.org); if (_vfr.intersectsBox(_vbx)) { vis++; qv += C.quads; dr += C.groups; } }
  V.stat = { ch, vis, q, qv, dr }; }
function voxPerf() { const V = VOX; if (!V || !V.on || !V.stat) return ''; const S = V.stat;
  return `<br><b>VOXEL ${V.vs} m</b> ${(V.solid / 1000).toFixed(1)}k voxels &nbsp; ${S.ch}/${V.chunks.length} chunks (${S.vis} in view)<br>${S.qv} quads drawn = ${S.qv * 2} tris (${S.q} total) &nbsp; ${S.dr} draws<br>rebuilds ${V.rbN}/frame (queue ${V.dirty.length}) &nbsp; last ${V.rbMs.toFixed(2)} ms`; }
// ---- the sandbox: build at load, play on the cube's top face (the gravity field CUBE round it)
function voxEnter() { if (!VOXSB || !VOX) return; const P = player, V = VOX;
  P.pos.set(V.c.x - 3, V.c.y + V.H, V.c.z + 6); P.vel.set(0, 0, 0); P.yaw = Math.PI;
  gravSet('cube', { c: V.c, h: V.H, g: .6 }, P.pos); }
setTimeout(() => { if (!VOXSB) return; voxNew(/[?&]vs=0?\.5\b/.test(location.search) ? .5 : 1);
  console.log('[voxel]', VOX.n + '^3', VOX.chunks.length, 'chunks', VOX.buildMs.toFixed(1) + ' ms');
  const row = document.querySelector('#perf .prow'); if (row) { const b = document.createElement('button'); b.textContent = 'VOXEL ' + VOX.vs + ' m';
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); voxNew(VOX.vs === 1 ? .5 : 1); b.textContent = 'VOXEL ' + VOX.vs + ' m'; sfxSet('ui', .5, 1.1, 1.2); });
    row.insertBefore(b, row.firstChild);
    const r = document.createElement('button'), lab = () => r.textContent = 'VOXEL REGROW ' + (VOX.reg.on ? 'ON' : 'OFF'); lab();
    r.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); VOX.reg.on = !VOX.reg.on; lab(); sfxSet('ui', .5, 1.1, 1.2); });
    row.insertBefore(r, b.nextSibling); } }, 0);
window.VOXDBG = () => ({ V: VOX, P: player, GF, clock, perf: voxPerf, carve: (x, y, z, r) => voxCarve(new THREE.Vector3(x, y, z), r) });
