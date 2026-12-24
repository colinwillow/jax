// ================================================================ THE TOY BOX (docs/BATTLEGROUND.md): what the match's wheel sells
//   One row = one toy that already exists elsewhere in the game. on: 0 = gone for everybody. c = chips. ai: 1 = the rivals buy it too. drop = chips that fall out when it breaks. s = its name in the picker (up to 8 letters).
const BGTOY = { on: 1, rows: [
  { k: 'littlewalker', n: 'LITTLE WALKER', s: 'WALKER', kind: 'walker', on: 1, c: 4, ai: 1, drop: 2 },
  { k: 'hive', n: 'HIVE', s: 'HIVE', kind: 'ball', on: 1, c: 9, ai: 1, drop: 5 },
  { k: 'wasptower', n: 'WASP TOWER', s: 'WASPS', kind: 'tower', on: 1, c: 9, ai: 1, drop: 5 },
  { k: 'walkergarage', n: 'WALKER GARAGE', s: 'GARAGE', kind: 'garage', on: 1, c: 12, ai: 1, drop: 6 },
  { k: 'eggcluster', n: 'EGG CLUSTER', s: 'EGGS', kind: 'eggs', on: 1, c: 10, ai: 0, drop: 5 },
  { k: 'robotbeacon', n: 'BEACON', s: 'BEACON', kind: 'beacon', on: 1, c: 8, ai: 0, drop: 4 },
  { k: 'builderbot', n: 'BUILDER', s: 'BUILDER', kind: 'builder', on: 1, c: 7, ai: 0, drop: 2 },
  { k: 'gunnerbot', n: 'GUNNER', s: 'GUNNER', kind: 'gunner', on: 1, c: 7, ai: 0, drop: 3 },
  { k: 'scoutbot', n: 'SCOUT', s: 'SCOUT', kind: 'scout', on: 1, c: 5, ai: 0, drop: 2 },
  { k: 'shieldbot', n: 'SHIELD ROBOT', s: 'CARRIER', kind: 'shielder', on: 1, c: 7, ai: 0, drop: 3 },
  { k: 'minedog', n: 'MINE DOG', s: 'MINE DOG', kind: 'minedog', on: 1, c: 5, ai: 0, drop: 2 },
  { k: 'heavyturret', n: 'HEAVY TURRET', s: 'TURRET', kind: 'turret', on: 1, c: 10, ai: 1, drop: 4 },
  { k: 'foldwall', n: 'FOLDING WALL', s: 'WALL', kind: 'wall', on: 1, c: 3, ai: 0, drop: 1 },
  { k: 'podgate', n: 'POWER GATE', s: 'GATE', kind: 'gate', on: 1, c: 5, ai: 0, drop: 1 },
  { k: 'shieldpylon', n: 'SHIELD PYLON', s: 'SHIELD', dep: 'pylon', on: 1, c: 4 },   /* two within 14 m: a wall between them that stops the rivals' bolts */
  { k: 'ship', n: 'YOUR SHIP', s: 'SHIP', ship: 1, on: 1, c: 20 } ] };
const BGT = Object.fromEntries(BGTOY.rows.map(r => [r.k, r]));
try { const off = (localStorage.getItem('jax.battle.toysoff') || '').split(','); for (const r of BGTOY.rows) if (off.includes(r.k)) r.on = 0; } catch (e) {}
/* prices, and what falls out, come from the table; a toy that is off has no price, so the wheel has none of it */
function bgtPrices() { for (const r of BGTOY.rows) { if (r.on) MTGR.cost[r.k] = r.c; else delete MTGR.cost[r.k]; if (r.kind && r.drop) MTGR.drop[r.kind] = r.drop; } }
if (BGM.on && BGTOY.on) { bgtPrices();
  /* THE RIVALS */
  mtgThrow = (f => function (s, kind, at, v, yaw) { const r = BGT[kind]; if (!r || !r.on || !r.kind) return null; const w = MGM.S[s]; if (['walker', 'ball', 'tower', 'builder'].includes(r.kind)) return f.apply(this, arguments); if (w.n < r.c) return null; w.n -= r.c; w.spent += r.c; w.pods++;
    const B = s ? hvbSpawn(at, v, yaw, { kind: r.kind, net: 'foe', id: ++SWM.id, foe: true, sty: MOM.L[s].sty }) : hvbSpawn(at, v, yaw, { kind: r.kind }); if (s) { B.sand = true; B.sd = s; const L = B.K.def ? HBL.list.filter(b => b.K === B.K && b.st !== 'broke' && mtgOwn(b, s)) : mtgPodL(s); if (L.length > (B.K.def ? 2 : MTGR.pods)) hvbBreak(L[0], null, true); } return B; })(mtgThrow);
  mtgWish = (f => function (w, V, B) { f.apply(this, arguments); const q = w.want; if (!q || q.up) return; const pods = ['hive', 'wasptower', 'walkergarage', 'eggcluster', 'heavyturret'].filter(k => BGT[k].on && BGT[k].ai); if (q.kind !== 'littlewalker' && pods.length) { const k = pods[Math.random() * pods.length | 0]; if (k !== 'heavyturret' || HBL.list.filter(b => b.K.k === 'turret' && b.st !== 'broke' && mtgOwn(b, w.s)).length < 2) q.kind = k; } if (!BGT[q.kind].on) { w.want = null; w.next = MGM.clk + 8; } })(mtgWish);
  /* a rival's heavy turret has a list of its own to aim at; it only knew ours */
  HBKIND.turret.live = (f => function (P, dt, near) { if (P.own || !P.sand) return f.apply(this, arguments); if ((P.bT = (P.bT || 0) - dt) <= 0) { P.bT = .5; P.bg = null; let bd = PTU.range; for (const T of swmTgL(mtgSide(P))) { if (T.core || aimGone(T.C)) continue; const q = T.C.pt(); if (!q) continue; const d = q.distanceTo(P.c); if (d < bd) { bd = d; P.bg = { C: T.C, T, pos: q }; } } } if (P.bg && aimGone(P.bg.C)) P.bg = null; P.tg = P.bg; P.tT = 1; P.fire = 1; const r = f.apply(this, arguments), R = P.R;
    if (P.bg && (P.bF = (P.bF || 1) - dt) <= 0) { const i = P.bN = P.bN ? 0 : 1, a = R.br[i].localToWorld(new THREE.Vector3(0, 0, 1.06)), b = R.br[i].localToWorld(new THREE.Vector3(0, 0, 2.06)).sub(a); if (b.dot(_bgtA.subVectors(P.bg.pos, a).normalize()) > .93 && !cwRay(a, _bgtA, a.distanceTo(P.bg.pos) - .6)) { P.bF = i ? .3 : PTU.fire; R.k[i] = 1; swmBolt(a, P.bg.T, null, 4, R.E.light, true); if (SWM.B.length) SWM.B[SWM.B.length - 1].sd = mtgSide(P); hvbSnd('boom', .16, 1.5, 1.65, P); } else P.bF = .25; } return true; })(HBKIND.turret.live);
  /* HERS: what is planted, not thrown, and the ship */
  ballSpawn = (f => function (kind, at, vel, yaw) { const r = BGT[kind]; if (!r || !mtgPlay() || MGM.auto) return f.apply(this, arguments); if (!r.on) return null; const w = MGM.S[0]; if (w.n < r.c) return null; if (!r.dep && !r.ship) { const n = w.n, B = f.apply(this, arguments); if (B && w.n === n) { w.n -= r.c; w.spent += r.c; } /* (the robots of 12zzx_rb0 never pass the match's own till) */ return B; } let ok; if (r.dep) ok = depPlace(r.dep); else { JETV.ceil = RD.O.y + 90; const x = player.pos.x + Math.sin(player.yaw) * 5, z = player.pos.z + Math.cos(player.yaw) * 5; jetSpawn(new THREE.Vector3(x, groundUnder(x, z, player.pos.y + 1.5), z), player.yaw); ok = true; lootToast('YOUR SHIP: STAND BY IT AND HOLD TO GET ON', 0x8ff4ff); } if (ok) { w.n -= r.c; w.spent += r.c; } return null; })(ballSpawn);
  /* the picker: in a match only what is on the table, with its price */
  tpkKinds = (f => function () { const L = f.apply(this, arguments); return mtgPlay() ? L.filter(k => k in MTGR.cost || k === 'nade' || k === 'empnade') : L; })(tpkKinds);
  tpkOpen = (f => function () { const r = f.apply(this, arguments); if (mtgPlay()) for (const c of TPK.chips) { const k = c.dataset.k, i = c.querySelector('i'); if (i && k in MTGR.cost) { i.innerHTML = mtgChipSvg() + MTGR.cost[k]; const b = c.querySelector('b'); if (b && BGT[k]) b.textContent = BGT[k].s; } } return r; })(tpkOpen);
  const ic = { shieldpylon: '<path d="M6 3v18M18 3v18" stroke="currentColor" stroke-width="3"/><path d="M8 7h8v3H8zM8 12h8v3H8z" fill="currentColor"/>', ship: '<path d="M12 2l3 9 7 5v2l-7-1.500-1 4.500h-4l-1-4.500L2 18v-2l7-5z" fill="currentColor"/>' };
  setTimeout(() => { for (const k in ic) { const r = BGT[k]; TPK_K[k] = { n: r.n, c: '#8ff4ff' }; if (!TPK_MINE.includes(k)) TPK_MINE.push(k); TPK.ammo[k] = 0; THR.K[k] = { i: '', c: '#8ff4ff', n: r.n }; BALLMAKE[k] = () => null; TPK_IC[k] = ic[k]; } }, 0);
  mtgStart = (f => function () { for (const R of DEP.list.slice()) dpRemove(R); if (JETV.root) { if (JETV.ride) jvEject(player, false); JETV.root.visible = false; JETV.on = false; } return f.apply(this, arguments); })(mtgStart);
  /* THE SHIELD: a bolt of the others that has to pass a full wall ends in it */
  swmBolt = (f => function () { const n = SWM.B.length, r = f.apply(this, arguments), b = SWM.B.length > n && SWM.B[SWM.B.length - 1], H = b && b.foe && bgtWall(b.f, b.to); if (H) { const p = b.f.clone().lerp(b.to, H.t); b.to = p; b.T = { p, C: { pt: () => p }, hurt: () => bgtStop(H.L) }; } return r; })(swmBolt);
  /* and a rival hero's bullet */ bgmTick = (f => function () { const r = f.apply(this, arguments); bgtCheap(); if (DEP.links.length) for (let i = BOT.bul.length - 1; i >= 0; i--) { const U = BOT.bul[i], q = U.m.position, H = U.by && U.by.mg && U.by.mg.s && U._bw && bgtWall(U._bw, q); (U._bw || (U._bw = new THREE.Vector3())).copy(q); if (H) { scene.remove(U.m); BOT.bul.splice(i, 1); bgtStop(H.L); } } return r; })(bgmTick);
}
const _bgtA = new THREE.Vector3();
/* where the way from a to b goes through a full shield */
function bgtWall(a, b) { for (const L of DEP.links) if (!L.dying && L.t > 1.25) { const A = L.a.root.position, B = L.b.root.position, X = B.x - A.x, Z = B.z - A.z, x = b.x - a.x, z = b.z - a.z, D = x * Z - z * X; if (Math.abs(D) < 1e-6) continue; const t = ((A.x - a.x) * Z - (A.z - a.z) * X) / D, u = ((A.x - a.x) * z - (A.z - a.z) * x) / D; if (t > 0 && t < 1 && u >= 0 && u <= 1 && a.y + (b.y - a.y) * t < Math.max(A.y, B.y) + 2.1) return { L, t }; } return null; }
function bgtStop(L) { L.wall.material.uniforms.uA.value = 2.5; BGTOY.stopped = (BGTOY.stopped || 0) + 1; }
/* WHAT A FULL YARD COSTS. A pylon that stands is 15 small meshes: while it stands still it is drawn as one a paint. Past BGTOY.far m from the eye a thrown thing is its plain far self, without a shadow */
BGTOY.far = 11;
function bgtBake(R) { const up = R.st === 'up' && !R.dying && R.t >= R.T; if (up === !!R._bk) return; if (!up) { for (const m of R._bk.src) m.visible = true; for (const m of R._bk.out) { R.root.remove(m); m.geometry.dispose(); } R._bk = null; return; } R.root.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(R.root.matrixWorld).invert(), G = new Map(), src = [];
  R.root.traverseVisible(o => { if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.material.transparent) return; const lit = o.material.isMeshBasicMaterial, k = lit ? 'lit' : o.material.uuid; let q = G.get(k); if (!q) G.set(k, q = { m: o.material, lit, L: [] }); const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); q.L.push(g); src.push(o); });
  const out = []; for (const q of G.values()) { const g = mergeGeometries(q.L); q.L.forEach(x => x.dispose()); if (!g) { for (const m of out) m.geometry.dispose(); R._bk = { src: [], out: [] }; return; } const m = new THREE.Mesh(g, q.m); m.name = 'pylon'; m.castShadow = m.receiveShadow = !q.lit; out.push(m); } for (const m of src) m.visible = false; for (const m of out) R.root.add(m); R._bk = { src, out }; }
function bgtCheap() { HBL.far = BGTOY.far; for (const R of DEP.list) if (R.kind === 'pylon') bgtBake(R); for (const B of HBL.list) if (B.R && B.R.mesh && !B.R.mesh.userData.bgS) bgtShade(B.R); }
/* near it is drawn whole, but its shadow is always the far self's */
function bgtShade(R) { const m = R.mesh, u = R.geo && R.geo.g.userData; m.userData.bgS = 1; if (!u || !u.far) return; const k = {}; m.onBeforeShadow = () => { const d = m.geometry.drawRange; k.s = d.start; k.c = d.count; d.start = 0; d.count = u.far; }; m.onAfterShadow = () => { const d = m.geometry.drawRange; d.start = k.s; d.count = k.c; }; }
/* one button a toy in the debug panel */
setTimeout(() => { if (!BGM.on) return; if (window.JAX) window.JAX.battleToys = BGTOY; if (typeof perfRow !== 'function') return; for (const r of BGTOY.rows) { const b = document.createElement('button'), l = () => b.textContent = 'TOY: ' + r.n + ' (' + r.c + '): ' + (r.on ? 'ON' : 'OFF'); l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); r.on = r.on ? 0 : 1; bgtPrices(); try { localStorage.setItem('jax.battle.toysoff', BGTOY.rows.filter(q => !q.on).map(q => q.k).join(',')); } catch (x) {} l(); }); perfRow('DEPLOY', b); } }, 0);
