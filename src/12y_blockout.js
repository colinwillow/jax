// ================================================================ THE BLOCKOUT / LOGIC VIEW (Colin, Dec 21: "switches to turn the heavy stuff off, like bad guys, effects, dressing, etc., so
// we can walk through logics and blockouts live" -- e.g. how the sewers and the upper world meet). NOT a parallel system: it drives LEAN's rows (12y_lean: a row
// is held when LEAN holds it OR the blockout asks for it), NO ROBOTS (04 NOROB.on, checked on every spawn call) and the BUDGET chip (12t). Perf BLOCKOUT VIEW:
// one MASTER + five live switches, saved (jax.blk), no reload:
//   ENEMIES OFF   NOROB.on held (no spawns), the ambient spawners quiet (QUIET.r), the live ones killed (and every 1 s while on: the octo's fixed homes
//                 don't go through NOROB), hives / gawkers / hub NPCs / bot players skipped by the render, hub NPCs held off (HUBL.on).
//   FX OFF        LEAN's post extras, fx extras, weather, sky life + clouds, sun shafts; + the particle pools (puffs, sparks, flame, debris), decals.
//   DRESSING OFF  LEAN's city kit + courtyard, landing dressing, ground scatter; + signs, neon, lamps, banners, plants, cables, vines, posters. The structure stays.
//   FLAT          a clay look by TYPE so the logic reads: walkable (ground, streets, floors) / wall / breakable (the cells, crates, barrels) / water / hole
//                 (manholes, plugs, tunnels) / pad (launchers, jump pads, exits). Swapped only around the render (each mesh's own material put back after): no
//                 leak when a chunk frees its meshes. Her and the sky keep their own look; custom-shader meshes keep theirs.
//   LOGIC OVERLAY lines drawn on top (one draw): manhole holes (red), tunnel air boxes (cyan), the link between a run's two holes (white), encounter
//                 areas (orange), spawn points (magenta), pads (green, + a line to where they send her), exits (yellow). Rebuilt every 1 s within BLK.R m.
// THE CONTRACT for other systems (the sewers, World 1, any sandbox): LOGIC.provide(name, () => [tags]) with tags { k: 'hole', x0, z0, x1, z1, y } /
// { k: 'air', min: [x, y, z], max: [x, y, z] } / { k: 'pad' | 'exit' | 'spawn', p: [x, y, z], to?: [x, y, z] } / { k: 'enc', c: [x, z], r, y? } /
// { k: 'link', a: [x, y, z], b: [x, y, z] } -- or put userData.logic = 'pad' | 'exit' | 'hole' | 'spawn' (+ userData.logicTo = [x, y, z]) on a top-level object.
// Debug: JAX.blk (BLK, LOGIC, set(k, v), stat()).
var BLK = (() => { const d = { on: false, enemies: true, fx: true, dressing: true, flat: false, overlay: true }; try { Object.assign(d, JSON.parse(localStorage.getItem('jax.blk') || '{}')); } catch (e) {} return d; })();
Object.assign(BLK, { R: 160, t: 0, list: [], swap: [], err: null, keep: {}, ov: null, ovN: 0, flatN: 0,
  holds(id) { if (!this.on) return false; if (this.fx && ['post', 'fxx', 'weather', 'clouds', 'shafts'].includes(id)) return true; if (this.dressing && ['kit', 'landing', 'scatter'].includes(id)) return true; return false; } });
var LOGIC = { prov: new Map(), provide(name, fn) { this.prov.set(name, fn); }, tags: [] };
/* its own panel section, made the panel's way (08 psecHead) once the panel exists; the name joins PSEC.names together with its body (a name without a body broke 08's sweeps) */
function blkSec() { const N = 'BLOCKOUT VIEW'; if (PSEC.el[N]) return true; if (!psecInit()) return false; const A = PSEC.el.PERFORMANCE; if (!A || !A.parentNode) return false;
  const body = document.createElement('div'); body.className = 'psb'; const head = psecHead(N, PSEC.st[N] === 1, body); A.parentNode.insertBefore(head, A.nextSibling); A.parentNode.insertBefore(body, head.nextSibling);
  PSEC.el[N] = body; PSEC.names.splice(PSEC.names.indexOf('PERFORMANCE') + 1, 0, N); return true; }
const blkSave = () => { try { const { on, enemies, fx, dressing, flat, overlay } = BLK; localStorage.setItem('jax.blk', JSON.stringify({ on, enemies, fx, dressing, flat, overlay })); } catch (e) {} };
const blkOwner = o => (o.name || (o.userData && o.userData._by) || '');
const blkTop = re => { const L = []; for (const o of scene.children) if (re.test(blkOwner(o))) L.push(o); return L; };
const blkRefs = (...f) => { const L = []; for (const g of f) { try { const v = g(); if (v) for (const o of [].concat(v)) if (o && o.isObject3D) L.push(o); } catch (e) {} } return L; };
/* ---- ENEMIES: hold NOROB + the quiet ring + hub NPCs; kill what lives */
function blkEnemies(on) { const K = BLK.keep;
  if (on) { if (!('norob' in K)) { K.norob = NOROB.on; K.quiet = QUIET.r; try { K.hubl = HUBL.on; } catch (e) {} } NOROB.on = true; QUIET.r = 1e9; try { HUBL.on = false; } catch (e) {}
    if (golems.some(G => G.alive !== false) || robots.some(R => R.alive)) try { budKillAll(); } catch (e) {} }
  else if ('norob' in K) { NOROB.on = K.norob; QUIET.r = K.quiet; try { if (K.hubl !== undefined) HUBL.on = K.hubl; } catch (e) {} delete K.norob; delete K.quiet; delete K.hubl; } }
/* ---- what the render skips (on top of LEAN's rows) */
function blkHideList() { const L = [];
  if (BLK.enemies) L.push(...blkTop(/hive|Hive|gawk|Gawk|^bot|Bot|hubl|npc/), ...blkRefs(() => GWK.mesh, () => GWK.screens.map(s => s.g || s.m || s.root)));
  if (BLK.fx) L.push(...blkRefs(() => PUFFB.me, () => SPARKS.obj, () => FLAME.pts, () => debMesh), ...blkTop(/^famDeb|decal|scorch|crater|skid|tyre/));
  if (BLK.dressing) L.push(...blkTop(/neon|(?<!de)sign|Sign|banner|Banner|lamp|Lamp|plant|(?<![sS])tree|Tree|grove|bush|vine|cable|Cable|poster|graffiti|flag|awning|clutter|nature|ngrass/));
  return L; }
/* ---- FLAT: six clay materials by type */
const BLKC = { walk: 0xa3abb0, wall: 0x6d6876, brk: 0xc9a36b, water: 0x3f86d6, hole: 0xe0473b, pad: 0x52d46c };
const BLKM = Object.fromEntries(Object.entries(BLKC).map(([k, c]) => { const m = new THREE.MeshLambertMaterial({ color: c }); m.name = 'blockout ' + k; m.userData.noLook = 1; return [k, m]; }));
function blkType(o, own) { const s = own + ' ' + (o.name || '') + ' ' + ((o.material && o.material.name) || '');
  if (o === ground || /street|road|sidewalk|floor|deck|plaza|kerb|ground|slab|bridge|ramp|stair/i.test(s)) return /water/i.test(s) ? 'water' : 'walk';
  if (/water(?! ?jet)|channel|river|canal|pool|puddle/i.test(s)) return 'water';
  if (/manhole|plug|\bhole|tunnel|ug[A-Z]|sewer/i.test(s)) return 'hole';
  if (/(?<!court )pad|launch|jump|spring|boost|tramp|exit|portal/i.test(s)) return 'pad';
  if (/shard|cell|vox|brick|crate|barrel|block|break/i.test(s)) return 'brk';
  return 'wall'; }
const BLKSKIP = /^(00b_gravity|GFROOT|sky|Sky|hzn|tripo_backdrop|skylife|sun shafts|blockout|cyanide|\(title stage\))/;
function blkFlatList() { const L = []; const ok = m => m && (m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial || m.isMeshBasicMaterial || m.isMeshPhysicalMaterial || m.isMeshToonMaterial) && !m.transparent;
  for (const top of scene.children) { const own = blkOwner(top); if (top === GFROOT || BLKSKIP.test(own) || top.renderOrder < 0) continue;
    top.traverse(o => { if (!o.isMesh || o.isSkinnedMesh || !o.material || o.userData.noFlat) return; const T = o.userData._blkT || (o.userData._blkT = blkType(o, own));
      if (Array.isArray(o.material)) { if (o.material.every(ok)) L.push([o, o.material.map(() => BLKM[T])]); } else if (ok(o.material)) L.push([o, BLKM[T]]); }); }
  return L; }
/* ---- LOGIC: the built-in providers + userData.logic tags */
LOGIC.provide('underground', () => { const T = []; if (typeof UG === 'undefined') return T; const byRun = new Map();
  for (const h of UG.holes) { T.push({ k: 'hole', x0: h.x0, z0: h.z0, x1: h.x1, z1: h.z1, y: .08 }); if (h.R) { const L = byRun.get(h.R) || []; L.push(h); byRun.set(h.R, L); } }
  for (const a of UG.air) { const b = a.b; if (Array.isArray(b) && b.length === 6) T.push({ k: 'air', min: [b[0], b[1], b[2]], max: [b[3], b[4], b[5]] }); }   /* 01b ugBox: [x0, y0, z0, x1, y1, z1] */
  for (const L of byRun.values()) for (let i = 1; i < L.length; i++) T.push({ k: 'link', a: [L[i - 1].x, UG.floor + .3, L[i - 1].z], b: [L[i].x, UG.floor + .3, L[i].z] }, { k: 'link', a: [L[i - 1].x, .1, L[i - 1].z], b: [L[i - 1].x, UG.floor + .3, L[i - 1].z] }, { k: 'link', a: [L[i].x, UG.floor + .3, L[i].z], b: [L[i].x, .1, L[i].z] });
  return T; });
LOGIC.provide('encounters', () => (typeof ENC !== 'undefined' ? ENC.list : []).map(E => ({ k: 'enc', c: E.c, r: E.r, y: E.y || 0 })));
LOGIC.provide('pads', () => { const T = []; try { for (const d of SL.pads) T.push({ k: 'pad', p: [(d.x0 + d.x1) / 2, d.top || 0, (d.z0 + d.z1) / 2], to: d.to || null }); } catch (e) {} return T; });   /* 01 SL.pads: every jump pad (hub, sewer exits) + where it sends her */
LOGIC.provide('spawn', () => { const T = []; try { T.push({ k: 'spawn', p: SLICE.spawn }); } catch (e) {} return T; });
LOGIC.provide('tagged', () => { const T = []; for (const o of scene.children) { const k = o.userData && o.userData.logic; if (!k) continue; const p = o.getWorldPosition(new THREE.Vector3()).toArray(); T.push({ k, p, to: o.userData.logicTo || null }); } return T; });
const BLKOC = { hole: [1, .25, .2], air: [.2, .9, 1], link: [1, 1, 1], enc: [1, .6, .15], spawn: [1, .3, 1], pad: [.3, 1, .4], exit: [1, .9, .2] };
function blkOverlay() { const P = [], C = [], me = player.pos, R2 = BLK.R * BLK.R, ln = (a, b, c) => { P.push(a[0], a[1], a[2], b[0], b[1], b[2]); C.push(...c, ...c); };
  const near = (x, z) => (x - me.x) * (x - me.x) + (z - me.z) * (z - me.z) < R2; LOGIC.tags = [];
  for (const [name, fn] of LOGIC.prov) { let T = []; try { T = fn() || []; } catch (e) { if (!BLK.err) BLK.err = 'logic ' + name + ': ' + e.message; } for (const t of T) LOGIC.tags.push(t); }
  for (const t of LOGIC.tags) { const c = BLKOC[t.k] || [1, 1, 1];
    if (t.k === 'hole') { if (!near((t.x0 + t.x1) / 2, (t.z0 + t.z1) / 2)) continue; const y = t.y || .08, q = [[t.x0, y, t.z0], [t.x1, y, t.z0], [t.x1, y, t.z1], [t.x0, y, t.z1]]; for (let i = 0; i < 4; i++) ln(q[i], q[(i + 1) % 4], c); ln(q[0], q[2], c); ln(q[1], q[3], c); }
    else if (t.k === 'air') { const a = t.min, b = t.max; if (!near((a[0] + b[0]) / 2, (a[2] + b[2]) / 2)) continue; const v = (i, j, k) => [i ? b[0] : a[0], j ? b[1] : a[1], k ? b[2] : a[2]];
      for (const [p, q] of [[[0, 0, 0], [1, 0, 0]], [[0, 0, 0], [0, 1, 0]], [[0, 0, 0], [0, 0, 1]], [[1, 1, 1], [0, 1, 1]], [[1, 1, 1], [1, 0, 1]], [[1, 1, 1], [1, 1, 0]], [[1, 0, 0], [1, 1, 0]], [[1, 0, 0], [1, 0, 1]], [[0, 1, 0], [1, 1, 0]], [[0, 1, 0], [0, 1, 1]], [[0, 0, 1], [1, 0, 1]], [[0, 0, 1], [0, 1, 1]]]) ln(v(...p), v(...q), c); }
    else if (t.k === 'link') { if (!near(t.a[0], t.a[2]) && !near(t.b[0], t.b[2])) continue; ln(t.a, t.b, c); }
    else if (t.k === 'enc') { if (!near(t.c[0], t.c[1])) continue; const y = (t.y || 0) + .15; for (let i = 0; i < 32; i++) { const a0 = i / 32 * 6.283, a1 = (i + 1) / 32 * 6.283; ln([t.c[0] + Math.cos(a0) * t.r, y, t.c[1] + Math.sin(a0) * t.r], [t.c[0] + Math.cos(a1) * t.r, y, t.c[1] + Math.sin(a1) * t.r], c); } }
    else if (t.p) { const p = t.p; if (!near(p[0], p[2])) continue; ln([p[0], p[1], p[2]], [p[0], p[1] + 4, p[2]], c); ln([p[0] - 1, p[1] + .1, p[2]], [p[0] + 1, p[1] + .1, p[2]], c); ln([p[0], p[1] + .1, p[2] - 1], [p[0], p[1] + .1, p[2] + 1], c); if (t.to) ln([p[0], p[1] + 4, p[2]], t.to, c); } }
  let m = BLK.ov; if (!m) { const g = new THREE.BufferGeometry(); m = BLK.ov = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true, depthTest: false, depthWrite: false, transparent: true, toneMapped: false }));
    m.name = 'blockout overlay'; m.frustumCulled = false; m.renderOrder = 999; m.userData.noLook = 1; scene.add(m); }
  m.geometry.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); m.geometry.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); m.geometry.computeBoundingSphere(); BLK.ovN = P.length / 6; }
/* ---- the sweep (1 s) + the render wrap */
function blkSweep() { try { blkEnemies(BLK.on && BLK.enemies); BLK.list = BLK.on ? blkHideList() : []; BLK.swap = BLK.on && BLK.flat ? blkFlatList() : []; BLK.flatN = BLK.swap.length;
    if (BLK.on && BLK.overlay) blkOverlay(); if (BLK.ov) BLK.ov.visible = BLK.on && BLK.overlay; if (typeof leanSweep === 'function') leanSweep(); } catch (e) { if (!BLK.err) { BLK.err = String(e && e.message || e); console.warn('blockout', e); } } }
lookRender = (lr => function (sc, dt) { if (!BLK.on || sc !== scene) return lr.apply(this, arguments); const L = BLK.list, V = [], S = BLK.swap, M = [];
  for (let i = 0; i < L.length; i++) { V.push(L[i].visible); L[i].visible = false; } for (let i = 0; i < S.length; i++) { M.push(S[i][0].material); S[i][0].material = S[i][1]; }
  try { return lr.apply(this, arguments); } finally { for (let i = 0; i < L.length; i++) L[i].visible = V[i]; for (let i = 0; i < S.length; i++) S[i][0].material = M[i]; } })(lookRender);
update = (up => function (dt) { const r = up.apply(this, arguments); if (BLK.on || BLK.keep.norob !== undefined) { BLK.t -= dt; if (BLK.t <= 0) { BLK.t = 1; blkSweep(); } } return r; })(update);
function blkSet(k, v) { BLK[k] = v; blkSave(); if (k === 'on' && !v) { BLK.list = []; BLK.swap = []; } blkSweep(); }
BLK.stat = () => ({ on: BLK.on, hidden: BLK.list.length, flat: BLK.flatN, overlayLines: BLK.ovN, tags: LOGIC.tags.length, byKind: LOGIC.tags.reduce((o, t) => (o[t.k] = (o[t.k] || 0) + 1, o), {}), err: BLK.err });
if (BLK.on) BUD.chipOnly = true;   /* the chip, while the view is on */
setTimeout(function blkRows() { if (window.JAX) window.JAX.blk = { BLK, LOGIC, set: blkSet, sweep: blkSweep, stat: BLK.stat };
  if (typeof perfRow !== 'function') return; let ok = false; try { ok = blkSec(); } catch (e) {} if (!ok) { setTimeout(blkRows, 300); return; }
  const btn = (lab, fn) => { const b = document.createElement('button'), l = () => b.textContent = lab(); l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); fn(); l(); for (const f of BLK.lbls) f(); }); perfRow('BLOCKOUT VIEW', b); return l; };
  BLK.lbls = [];
  BLK.lbls.push(btn(() => 'BLOCKOUT VIEW: ' + (BLK.on ? 'ON (walk the logic + blockout)' : 'OFF (the full game)'), () => { blkSet('on', !BLK.on); BUD.chipOnly = BLK.on || (typeof LNB !== 'undefined' && LNB.on); }));
  for (const [k, lab] of [['enemies', 'ENEMIES OFF (no spawns, hives, slackjaws, NPCs)'], ['fx', 'FX OFF (particles, decals, post extras, weather, sky life, shafts)'], ['dressing', 'DRESSING OFF (kit, signs, neon, lamps, plants, clutter, landing dressing)'], ['flat', 'FLAT MATERIALS (clay by type: walk / wall / breakable / water / hole / pad)'], ['overlay', 'LOGIC OVERLAY (holes, tunnels, links, encounters, spawns, pads, exits)']])
    BLK.lbls.push(btn(() => '  ' + lab + ': ' + (BLK[k] ? 'ON' : 'OFF') + (BLK.on ? '' : ' (view off)'), () => blkSet(k, !BLK[k])));
  BLK.lbls.push(btn(() => '  ' + (() => { const s = BLK.stat(); return BLK.on ? 'hidden ' + s.hidden + ' · flat ' + s.flat + ' · overlay ' + s.overlayLines + ' lines / ' + s.tags + ' tags' + (s.err ? ' · ERR ' + s.err : '') : 'tap: refresh'; })(), () => blkSweep())); }, 0);
