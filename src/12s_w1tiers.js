// ================================================================ WORLD 1, PIECE 3 -- THE SPINNING TIERS (Colin, Dec 21: "quick 1-2-3 step puzzles, EASY to do mechanically;
// the challenge is figuring out what's going on -- shapes, colours, alignment").
// A floating block of THREE TIERS (top / middle / bottom) turning about its upright axis, each with a colour on each of its 4 sides (the sphere's soft
// pink / cyan / amber / green, the same order round every tier, each tier started at its own offset). EVERY HIT -- a shot, a melee blow, a slam, a blast,
// landing on its top -- STOPS THE NEXT TIER (top first): it snaps square with a clunk. All three stopped:
//   MATCH (the default): the four columns line up (one colour down each side) -> a latch + chimes, the SOCKET under it opens and the block drops into it.
//   SOCKET (the variant): the socket shows a colour (its lit FRONT lamp) -> the column over the lamp must be THAT colour.
//   Wrong: a 'nope' (a low double beep, the panels flash red), and after a beat the tiers spin again.
// Reuses the parts kit's materials (12s_w1sparts: metal + glow; no new shader programs). ~11 draws. Placing: w1tMake({ at, front, mode, onSolve }).
// Sandbox: ?sb=w1tiers (DEV PLACES: W1 TIERS) -- the city, enemies off, the block 9 m in front of her. perf DEBUG: W1 TIERS rows. Debug: JAX.w1t.
const W1TR = { sb: /[?&]sb=w1tiers\b/.test(location.search), list: [], built: false, err: 0, hooked: false,
  mode: (() => { try { return localStorage.getItem('jax.w1tmode') || 'MATCH'; } catch (e) { return 'MATCH'; } })(),
  pal: [[1, .3, .66], [.18, .8, 1], [1, .6, .14], [.36, .95, .36]],   /* the sphere's colour lock palette */
  W: 2.3, H: .85, gap: .14, hover: 3.2, speeds: [1.5, -1.15, 1.85], snapT: .16, cd: .3 };
const _w1t1 = new THREE.Vector3(), _w1t2 = new THREE.Vector3();
function w1tGlow(c, k = 1.7) { return [c[0] * k, c[1] * k, c[2] * k]; }
// ---- BUILD one block + its socket at o.at (the socket's floor point), o.front (a horizontal unit vector: the socket lamp's side)
function w1tMake(o) { const M = w1spMats(), T = { at: o.at.clone(), front: (o.front || new THREE.Vector3(0, 0, 1)).clone().setY(0).normalize(), mode: o.mode || W1TR.mode, onSolve: o.onSolve || null,
    tiers: [], next: 0, state: 'spin', t: 0, cd: 0, nope: 0, drop: 0, open: 0, solvedN: 0, failN: 0, hits: 0 };
  const root = new THREE.Group(); root.position.copy(T.at); root.rotation.y = Math.atan2(T.front.x, T.front.z); scene.add(root); T.root = root;
  // THE SOCKET: a low round base, a lit well inside, two lid halves over it (they slide apart), and in SOCKET mode its colour lamp on the front
  const S = w1spNew(), R0 = W1TR.W * .82;
  w1spAdd(S, 'metal', w1spLathe([[R0 + .35, 0], [R0 + .35, .34], [R0 + .1, .42], [R0, .42], [R0, .1], [0, .1]], 16), W1SPC.metalD);
  w1spAdd(S, 'glow', new THREE.CylinderGeometry(R0 - .05, R0 - .05, .04, 16).translate(0, .14, 0), [.5, .5, .6]);
  const SM = w1spMesh(S); root.add(SM.g); T.wellMat = SM.g.children.find(c => c.material === M.glow).material = M.glow.clone(); T.wellMat.color.setRGB(.4, .4, .5);
  T.lids = []; for (const sg of [-1, 1]) { const L = w1spNew(); w1spAdd(L, 'metal', w1spBox(R0 * 2.1, .14, R0 * 1.05, .05).translate(0, 0, sg * R0 * .525), W1SPC.metal); w1spAdd(L, 'glow', w1spBox(R0 * 1.6, .03, .12, .01).translate(0, .085, sg * .1), [.5, 1.8, 2.2]);
    const LM = w1spMesh(L); LM.g.position.y = .44; root.add(LM.g); T.lids.push({ g: LM.g, sg }); }
  T.sockCol = T.mode === 'SOCKET' ? Math.floor(Math.random() * 4) : -1;
  if (T.sockCol >= 0) { const Lp = w1spNew(); w1spAdd(Lp, 'glow', w1spBox(1.1, .3, .1, .03).translate(0, .22, R0 + .38), w1tGlow(W1TR.pal[T.sockCol], 2)); w1spAdd(Lp, 'glow', w1spBox(.2, .05, .9, .02).translate(0, .43, R0 + .05), w1tGlow(W1TR.pal[T.sockCol], 2)); const LM = w1spMesh(Lp); root.add(LM.g); T.lamp = LM.g; }
  // THE BLOCK: a dark frame (top cap + spine), the three tiers on it -- each a squared drum with a colour PANEL on each side (cyclic order, offset per tier)
  const B = new THREE.Group(); B.position.y = W1TR.hover; root.add(B); T.block = B;
  const F = w1spNew(); w1spAdd(F, 'metal', new THREE.CylinderGeometry(.22, .22, 3 * W1TR.H + 2 * W1TR.gap + .5, 8).translate(0, 1.5 * W1TR.H + W1TR.gap, 0), W1SPC.metalD);
  w1spAdd(F, 'metal', w1spBox(W1TR.W * .7, .16, W1TR.W * .7, .06).translate(0, 3 * W1TR.H + 2 * W1TR.gap + .16, 0), W1SPC.metalD); w1spAdd(F, 'metal', w1spBox(W1TR.W * .7, .16, W1TR.W * .7, .06).translate(0, -.16, 0), W1SPC.metalD);
  B.add(w1spMesh(F).g);
  const offs = [0, 1, 2].map(() => Math.floor(Math.random() * 4)); if (offs[0] === offs[1] && offs[1] === offs[2]) offs[2] = (offs[2] + 1) % 4;   /* never lined up at the start */
  for (let i = 0; i < 3; i++) { const G = new THREE.Group(); G.position.y = (2 - i) * (W1TR.H + W1TR.gap); B.add(G); const P = w1spNew(), h = W1TR.H, w = W1TR.W;
    w1spAdd(P, 'metal', w1spBox(w, h, w, .12).translate(0, h / 2, 0), W1SPC.metal);
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, c = W1TR.pal[(offs[i] + k) % 4], m = new THREE.Matrix4().makeRotationY(a); w1spAdd(P, 'glow', w1spBox(w * .78, h * .7, .08, .03).translate(0, h / 2, w / 2 + .02), w1tGlow(c), m); }
    const PM = w1spMesh(P); G.add(PM.g); const gm = PM.g.children.find(c => c.material === M.glow), mat = M.glow.clone(); if (gm) gm.material = mat;
    T.tiers.push({ g: G, mat, off: offs[i], ang: Math.random() * 6.283, w: W1TR.speeds[i], stopped: false, snapFrom: 0, snapTo: 0, snapT: -1 }); }
  // she can stand on its top (and land on it): one box, the tiers' square at any turn (its inscribed size)
  T.box = { min: new THREE.Vector3(), max: new THREE.Vector3(), m: null }; w1tBox(T); STATIC.push(T.box);
  try { warmObj(root); } catch (e) {}
  W1TR.list.push(T); w1tHooks(); return T; }
function w1tBox(T) { const c = T.block.getWorldPosition(_w1t1), hw = W1TR.W * .5; T.box.min.set(c.x - hw, c.y - .3, c.z - hw); T.box.max.set(c.x + hw, c.y + 3 * W1TR.H + 2 * W1TR.gap + .25, c.z + hw); }
// the colour facing the socket's front (+z of the root) on tier i, once stopped square (quarter q)
function w1tFront(Ti) { const q = ((Math.round(Ti.ang / (Math.PI / 2)) % 4) + 4) % 4; return (Ti.off + (4 - q) % 4) % 4; }
// ---- A HIT on a block (any kind): stop the next tier
function w1tHit(T, kind) { if (T.state !== 'spin' || T.cd > 0) return false; T.cd = W1TR.cd; T.hits++; const Ti = T.tiers[T.next]; if (!Ti) return false;
  Ti.stopped = true; Ti.snapFrom = Ti.ang; Ti.snapTo = Math.round(Ti.ang / (Math.PI / 2)) * (Math.PI / 2); Ti.snapT = 0; T.next++;
  try { sfxSet('pad_latch', .55, 1.05 + T.next * .08, 1.12 + T.next * .08); shk('misc', .1); } catch (e) {}
  if (T.next >= 3) T.state = 'judge', T.t = 0; return true; }
function w1tJudge(T) { const f = T.tiers.map(w1tFront), ok = f.every(v => v === f[0]) && (T.sockCol < 0 || f[0] === T.sockCol);
  if (ok) { T.state = 'open'; T.t = 0; T.solvedN++; T.col = f[0]; try { sfxSet('pad_latch', .9, .8, .85); sfxSet('pu_chime', .9, 1, 1); setTimeout(() => { try { sfxSet('pu_chime', .9, 1.3, 1.3); } catch (e) {} }, 180); setTimeout(() => { try { sfxSet('pu_chime', .9, 1.6, 1.6); } catch (e) {} }, 360); } catch (e) {} }
  else { T.state = 'nope'; T.t = 0; T.nope = 1; T.failN++; try { sfxSet('beep', .55, .42, .45); setTimeout(() => { try { sfxSet('beep', .5, .36, .38); } catch (e) {} }, 110); } catch (e) {} } }
// ---- per frame
function w1tTick(dt) { for (const T of W1TR.list) { T.cd = Math.max(0, T.cd - dt); T.t += dt; T.nope = Math.max(0, T.nope - dt * 1.6);
    for (const Ti of T.tiers) { if (!Ti.stopped) Ti.ang += Ti.w * dt; else if (Ti.snapT >= 0) { Ti.snapT += dt; const u = Math.min(1, Ti.snapT / W1TR.snapT); Ti.ang = Ti.snapFrom + (Ti.snapTo - Ti.snapFrom) * (1 - Math.pow(1 - u, 3)); if (u >= 1) Ti.snapT = -1; }
      Ti.g.rotation.y = Ti.ang; const n = T.nope, k = T.state === 'done' ? 1.25 + .3 * Math.sin(clock * 5) : 1; Ti.mat.color.setRGB(k + n * 1.2, k * (1 - n * .8), k * (1 - n * .8)); }
    if (T.state === 'judge' && T.t > .3) w1tJudge(T);
    if (T.state === 'nope' && T.t > .9) { T.state = 'spin'; T.next = 0; for (const Ti of T.tiers) Ti.stopped = false; }   /* wrong: they spin again */
    if (T.state === 'open') { const u = Math.min(1, T.t / .45); for (const L of T.lids) L.g.position.z = L.sg * W1TR.W * .95 * (1 - Math.pow(1 - u, 2)); const c = W1TR.pal[T.col]; T.wellMat.color.setRGB(...w1tGlow(c, .6 + 1.6 * u));   /* THE SOCKET OPENS */
      if (T.t > .5) { const v = Math.min(1, (T.t - .5) / .55); T.block.position.y = W1TR.hover + (-.45 - W1TR.hover) * v * v; if (v >= 1) { T.state = 'done'; T.t = 0; try { shk('misc', .45); sfxSet('crash', .55, .8, .9); } catch (e) {}   /* ...and the block DROPS INTO IT */
          for (let q = 0; q < 24; q++) try { spark(T.at.clone().add(new THREE.Vector3(0, .5, 0)), new THREE.Vector3(rand(-1, 1), rand(1.5, 3), rand(-1, 1)).normalize().multiplyScalar(rand(4, 9)), rand(.3, .6), rand(.08, .16), 8, c, { drag: 2 }); } catch (e) {}
          if (T.onSolve) try { T.onSolve(T); } catch (e) {} } } }
    if (T.state !== 'spin' || T.t < .1) w1tBox(T); } }
// is a world point on / in a block? (for a shot: inside its box; a blow / a slam: within reach of it)
function w1tNear(T, p, reach) { const b = T.box; return p.x > b.min.x - reach && p.x < b.max.x + reach && p.y > b.min.y - reach && p.y < b.max.y + reach && p.z > b.min.z - reach && p.z < b.max.z + reach; }
function w1tHooks() { if (W1TR.hooked) return; W1TR.hooked = true;
  if (typeof bulletHit === 'function') bulletHit = (f => function (p) { for (const T of W1TR.list) if (w1tNear(T, p, .15)) { w1tHit(T, 'shot'); return 'block_metal'; } return f.apply(this, arguments); })(bulletHit);
  if (typeof voxMelee === 'function') voxMelee = (f => function (p, R) { try { for (const T of W1TR.list) if (w1tNear(T, p, (R || 1) + .3)) w1tHit(T, 'melee'); } catch (e) {} return f.apply(this, arguments); })(voxMelee);
  if (typeof slamImpact === 'function') slamImpact = (f => function (p, h) { try { for (const T of W1TR.list) if (w1tNear(T, p, 2.2)) w1tHit(T, 'slam'); } catch (e) {} return f.apply(this, arguments); })(slamImpact);
  if (typeof voxBlast === 'function') voxBlast = (f => function (p, R = 2.3) { try { for (const T of W1TR.list) if (w1tNear(T, p, R)) w1tHit(T, 'blast'); } catch (e) {} return f.apply(this, arguments); })(voxBlast); }
// she LANDS on its top: that counts as a hit too
function w1tLand(dt) { const P = player; if (P.grounded && !W1TR.wasG && (W1TR.vy || 0) < -4) for (const T of W1TR.list) if (Math.abs(P.pos.y - T.box.max.y) < .3 && w1tNear(T, P.pos, .1)) w1tHit(T, 'land');
  W1TR.wasG = P.grounded; W1TR.vy = P.vel.y; }
function w1tReset(T) { T.state = 'spin'; T.next = 0; T.t = 0; T.block.position.y = W1TR.hover; for (const L of T.lids) L.g.position.z = 0; T.wellMat.color.setRGB(.4, .4, .5);
  for (const Ti of T.tiers) { Ti.stopped = false; Ti.snapT = -1; } w1tBox(T); }
// ---- THE SANDBOX: ?sb=w1tiers -- the block 9 m in front of her, on the street
function w1tSandbox() { W1TR.built = true; ENEMY.on = false; try { enemyHide(); } catch (e) {} const P = player, fw = new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw));
  W1TR.sbT = w1tMake({ at: P.pos.clone().addScaledVector(fw, 9).setY(P.pos.y), front: fw.clone().negate() }); w1tUI(); try { lootToast('W1 TIERS', 0x7fe8ff); } catch (e) {} }
function w1tUI() { if (W1TR.ui || typeof perfRow !== 'function') return; W1TR.ui = true; const row = (lbl, fn) => { const b = document.createElement('button'); const l = () => b.textContent = typeof lbl === 'function' ? lbl() : lbl; l();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); fn(); l(); }); perfRow('DEBUG', b); return b; };
  row(() => 'W1 TIERS: ' + W1TR.mode + (W1TR.mode === 'MATCH' ? ' (line the colours up)' : ' (match the socket\'s colour)') + ' -- reload', () => { W1TR.mode = W1TR.mode === 'MATCH' ? 'SOCKET' : 'MATCH'; try { localStorage.setItem('jax.w1tmode', W1TR.mode); } catch (e) {} });
  row('W1 TIERS: RESET (spin again)', () => W1TR.list.forEach(w1tReset)); }
update = (up => function (dt) { const r = up.apply(this, arguments); try { if (W1TR.sb && !W1TR.built && model && !selecting) w1tSandbox(); if (W1TR.list.length && !selecting) { w1tTick(dt); w1tLand(dt); } } catch (e) { if (!W1TR.err++) console.warn('w1tiers', e); } return r; })(update);
setTimeout(() => { if (window.JAX) window.JAX.w1t = { W1TR, make: w1tMake, hit: w1tHit, reset: w1tReset, front: w1tFront }; }, 0);
