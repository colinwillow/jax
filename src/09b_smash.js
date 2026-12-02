// ---------------------------------------------------------------- SMASH MELEE (his: "why is there no 3D Smash? ... Captain Falcon is a prime example of
// old-school arcade fighting: the wind-up, the strike with a blur / smear, the landing pose ... you flick the stick and she LAUNCHES forward in a kick;
// again, a punch; again ... every attack a different punchy WHOOSH and a dramatic RETRO effect: the big slash, the flare").
// A MODE behind the perf panel's MELEE STYLE switch (CURRENT / SMASH, remembered: jax.smash). SMASH changes only what a melee flick does
// (meleeGo hands the flick to smashGo); it rides the same P.mel slot, so the clip blend (08), the facing, the air hang and the hit sweep (melSweep)
// all keep working. Each flick plays the NEXT of three attacks, a chain that restarts after SMASH.win s idle:
//   1 FLYING KICK (flying_kick), 2 JUMP PUNCH (melee_01 from the foot PLANT -- its run-in clipped), 3 FLIP KICK (melee_05).
// Per attack, in CLIP seconds (measured on her rig, 30 fps: work/fine.mjs): t0 = where it starts (the wind-up cut), hit = the strike pose, a0..a1 =
// the hit window, end = the recovery cut. Clip time runs at `pre` x up to the strike, freezes `hold` s there (the arcade POSE HOLD), then `post` x
// -- all scaled by one factor per attack so the move lasts one ROLL (see ROLLREF below).
// The LUNGE: one roll's travel along the stick (or the camera) on the roll's own speed curve, snapped to the nearest enemy inside lock.reach / cone
// (then she stops `arrive` short of it). Past a1 the next flick cuts straight in; a flick before that is buffered (one).
// THE HIT: SMASH.dmg-scale damage, a launch (kb / up m/s), the mesh flash, ~70 ms hit-stop, a camera KICK + shake, a meaty impact layered on the
// material sound. RETRO FX (shaped, additive, short): a SMEAR ribbon behind every fast limb (white core, cyan / magenta edges, .12 s), and on
// impact a jagged STARBURST flare (white spikes over a colored back star) + a ring + detached speed lines, animated in stepped 30 fps frames.
const SMASH = { on: false, win: .6, blend: 40, out: 18, lock: { reach: 4.5, cone: .9 }, arrive: 1.05, hs: .07, finHs: .1,
  atk: [
    { name: 'KICK', clip: 'flying_kick', t0: .22, hit: .45, a0: .28, a1: .64, end: .95, pre: 1.6, post: 1.9, hold: .05, dmg: 3, kb: 14, up: 6 },
    { name: 'PUNCH', clip: 'melee_01', t0: .53, hit: 1.36, a0: 1.18, a1: 1.47, end: 1.62, pre: 2.3, post: 1.8, hold: .05, dmg: 3, kb: 16, up: 5 },
    { name: 'FLIP', clip: 'melee_05', t0: .10, hit: .87, a0: .72, a1: 1.0, end: 1.12, pre: 2.1, post: 1.6, hold: .06, dmg: 4.5, kb: 20, up: 9 } ] };
try { SMASH.on = localStorage.getItem('jax.smash') === '1'; } catch (e) {}
// THE ROLL IS THE YARDSTICK (his: "the Smash melee attacks are TOO FAST ... the DODGE ROLL plays at a good speed. Match the melee to that speed ... it might
// also be a good DISTANCE reference"). The left-stick roll, measured headless (work/roll.mjs, 1/60 step, from a stand): ROLLT .5 s, peak 14.3 m/s, 5.26 m
// inside the roll, 5.82 m by the stop at ~.67 s. Every SMASH attack now moves like one roll: the SAME velocity curve (DODGE.v x max(floor, 1 - t/T),
// eased in at the roll's rate, then its stop), scaled to cover ROLLREF.D x DISTANCE in ROLLT / SPEED; and its CLIP slows (one uniform factor per attack on
// its pre / post rates + the pose hold) so the whole move t0 -> end lasts ROLLREF.move / SPEED -- the animation and the travel agree.
// Perf panel PLAYER & MOVES: SMASH SPEED (1.00 = the roll) and SMASH DISTANCE (1.00 = one roll), remembered (jax.smashSpd2 / jax.smashDist2).
const ROLLREF = { D: 5.82, move: .6 };
SMASH.spd = 1; SMASH.dist = 1;
try { const a = parseFloat(localStorage.getItem('jax.smashSpd2')), b = parseFloat(localStorage.getItem('jax.smashDist2')); if (isFinite(a)) SMASH.spd = a; if (isFinite(b)) SMASH.dist = b; } catch (e) {}
setTimeout(() => { for (const [n, k, lo, hi, key] of [['SMASH SPEED (x ROLL)', 'spd', .4, 2, 'jax.smashSpd2'], ['SMASH DISTANCE (x ROLL)', 'dist', .2, 2, 'jax.smashDist2']]) {
    const row = document.createElement('div'); row.style.cssText = 'display:flex;align-items:center;gap:5px';
    row.innerHTML = `<span style="flex:1;font-size:10px">${n}</span><button data-d="-1" style="padding:3px 9px">&minus;</button><b style="min-width:52px;text-align:center;font-size:11px;color:#2ff"></b><button data-d="1" style="padding:3px 9px">+</button>`;
    const val = row.querySelector('b'), draw = () => { val.textContent = SMASH[k].toFixed(2); }; draw();
    row.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); e.stopPropagation();
      SMASH[k] = clamp(Math.round((SMASH[k] + +b.dataset.d * .05) * 20) / 20, lo, hi); try { localStorage.setItem(key, String(SMASH[k])); } catch (er) {} draw(); sfxSet('ui', .4, 1.1, 1.2); });
    perfRow('PLAYER & MOVES', row); } }, 0);
function smashSet(on) { SMASH.on = !!on; try { localStorage.setItem('jax.smash', SMASH.on ? '1' : '0'); } catch (e) {} }

// a flick: start the next attack now, or buffer it while the current one is still in its hit window
function smashGo(flick, aimNow) {
  const P = player, rec = RECS[charId], m = P.mel;
  if (m && m.sm) { if (m.tc >= m.sm.a1) { smashEnd(m, false); } else { P.smQ = true; return true; } }
  else if (m) return true; /* a CURRENT-style strike still playing (the switch flipped mid-swing): let it finish */
  const ix = P.smIx !== undefined && clock - (P.smEndT || -9) < SMASH.win ? (P.smIx + 1) % SMASH.atk.length : 0, A = SMASH.atk[ix];
  if (!rec || !rec.full || !rec.full[A.clip]) return false;
  let h = aimNow && P.aimNow ? P.yaw : wish.lengthSq() > .04 ? Math.atan2(wish.x, wish.z) : Math.atan2(camF.x, camF.z);
  const L = melLock(h, SMASH.lock.reach, SMASH.lock.cone), DM = ROLLREF.D * SMASH.dist; let D = DM, tgt = null;
  if (L) { h = L.h; D = clamp(L.d - SMASH.arrive, 0, DM); let bd = 1e9; for (const T of melTargets()) { const dd = Math.abs(Math.hypot(T.p.x - P.pos.x, T.p.z - P.pos.z) - L.d); if (dd < bd) { bd = dd; tgt = T.p; } } }
  const k = Math.max(.2, SMASH.spd), T = ROLLT / k, B = (A.hit - A.t0) / A.pre + (A.end - A.hit) / A.post, hold = A.hold / k, r = B / Math.max(.1, ROLLREF.move / k - hold); /* r: the clip's rate factor so t0 -> end lasts one roll */
  P.mel = { sm: A, ix, clip: A.clip, len: rec.full[A.clip].duration, dur: 1, span0: 0, span: 1, t: 0, tc: A.t0, u: A.t0 / rec.full[A.clip].duration, h, hold: 0, struck: false,
    D, T, k, r, hold0: hold, vt: DODGE.v * (D / ROLLREF.D) * k, v: Math.max(0, P.vel.x * Math.sin(h) + P.vel.z * Math.cos(h)), tgt, lock: !!L, hitT: new Map(), last: null, air: false, fin: ix === SMASH.atk.length - 1, pow: 1, pk: [], segI: 9, segT: 0, any: false };
  P.smIx = ix; P.smQ = false; P.yaw = h; P.swingT = 9; P.melOut = null; P.aflip = null;
  smashWhoosh(ix, 0); smFx.limbsPrev = null; return true;
}
function smashEnd(m, blend) { const P = player; P.mel = null; P.smEndT = clock; P.melChain = 0; if (blend) P.melOut = { k: SMASH.out, t: .2 }; }
function smashTick(m, dt) {
  const P = player, A = m.sm; m.t += dt;
  if (m.hold > 0) m.hold -= dt;
  else { m.tc += dt * (m.tc < A.hit ? A.pre : A.post) * m.r;
    if (!m.struck && m.tc >= A.hit) { m.tc = A.hit; m.hold = m.hold0; m.struck = true; smashSwipe(m); if (A.name === 'FLIP') smashWhoosh(m.ix, 1); if (!m.any) smashGlint(); } }
  m.u = m.tc / m.len;
  smearSample(m, dt);
  if (m.tc >= A.a0 && m.tc <= A.a1 + .02) melSweep(m);
  // the recovery: the next flick (buffered or new) cuts in once past the hit window; a move / jump / dodge breaks out; else it ends at `end`
  if (m.tc >= A.a1) { if (P.smQ && !P.kd) { P.smQ = false; smashEnd(m, false); smashGo(null, false); return; } /* (build 474) straight into the next SMASH attack (meleeGo fell to the CURRENT style when the switch is off: the unarmed trigger chain) */
    if (wish.lengthSq() > .04 && m.t > m.T || P.jumpBuf > 0 || input.jump || input.roll) { smashEnd(m, true); return; } }
  if (m.tc >= A.end || P.kd) smashEnd(m, true);
}
function smashVel(dt, m) {
  const P = player; /* the ROLL's curve (10: rollT -> target, damped at 30): a fast ease-in, a falling push down to its floor, then the roll's stop */
  if (m.t < m.T) m.v = damp(m.v, m.vt * Math.max(DODGE.floor, 1 - m.t / m.T), 30 * m.k, dt); else m.v = Math.max(0, m.v - 55 * m.k * dt);
  let v = m.v;
  if (m.tgt && Math.hypot(m.tgt.x - P.pos.x, m.tgt.z - P.pos.z) < SMASH.arrive) v = Math.min(v, 1); // ...never THROUGH the one she is hitting
  P.vel.x = Math.sin(m.h) * v; P.vel.z = Math.cos(m.h) * v; P.yaw = m.h;
  if (!P.grounded && P.vel.y < -1.5) P.vel.y = -1.5; // in the air the strike HANGS her (the boots catch her: 10 HOVER) -- she drops slowly through it
}
// the SWIPE sheet at the strike pose: on the striking limb's arc (the newest smear segment = where the fastest limb is and which way it moves)
function smashSwipe(m) { if (!SMSHEET.swipe.ok) return; const g = smFx.segs[smFx.segs.length - 1], P = player;
  const dir = g ? _smV.copy(g.b).sub(g.a) : gravDir(_smV.set(Math.sin(m.h), 0, Math.cos(m.h))), at = g ? g.b.clone().addScaledVector(dir, -.35) : P.pos.clone().add(_smB.set(0, 1, 0));
  smashSheet('swipe', at, { dir: dir.clone(), atk: m.ix }); }
// the hit on a target (called from melSweep for an `sm` strike): the LAUNCH -- light enemies fly, a mech staggers, the robots take it in damage
function smashLaunch(G, push, m) { const A = m.sm; if (!G || !G.vel || G.robot || G.kasa) return;
  const k = G.mech ? .25 : 1; G.vel.x += push.x * A.kb * k; G.vel.z += push.z * A.kb * k; if (!G.mech) { G.vel.y = Math.max(G.vel.y, A.up); G.grounded = false; } }
// the impact feel, once per frame that connected (melSweep): hit-stop, camera kick, flash, the flare, the sound
function smashHit(m, at, push, hit, cut, hm, kill, Gs) {
  const fin = m.fin; m.any = true;
  if (hit) { HST.t = Math.max(HST.t, fin || kill ? SMASH.finHs : SMASH.hs); shake = Math.max(shake, fin || kill ? .4 : .28); haptic(fin ? 40 : 26);
    SMK.v.copy(push).multiplyScalar(fin ? .5 : .35).add(_smV.set(0, -.12, 0));
    for (const G of Gs) if (G && G.m) enemyHitFx(G, 3, push, at, false, { blast: true }); /* the mesh FLASH only (09 EHIT) -- the flare is ours */
    if (!smashSheet('hit', at, { size: SMSHEET.hit.size * (fin ? 1.3 : 1), dir: push })) smashFlare(at, fin ? 1.15 : .88, true);
    if (!sfxImpact(hm || 'robot', true, 1.1)) sfxClink(); sfxSet('mhit', .85, fin ? .62 : .72, fin ? .7 : .82); sfxSet('body', .7, .7, .85); if (fin) sfxSet('slam', .45, 1.25, 1.4); }
  else { shake = Math.max(shake, .16); if (!smashSheet('hit', at, { size: SMSHEET.hit.size * .7, dir: push })) smashFlare(at, .7, false); sfxImpact(cut >= 3 ? 'stone' : 'rubble', true, .9); haptic(14); }
}
// THREE WHOOSHES, three shapes: the KICK a heavy low air-cut + a bright tail; the PUNCH short, sharp, high; the FLIP a low whirl on takeoff, a crack at the kick
function smashWhoosh(ix, part) { if (!AC) return;
  if (ix === 0) { sfxSet('swing', .8, .78, .86); sfxSet('whoosh', .4, 1.3, 1.4); }
  else if (ix === 1) { sfxSet('throw', .7, 1.3, 1.45); sfxSet('whoosh', .55, 1.55, 1.75); }
  else if (part === 0) { sfxSet('whoosh', .55, .62, .7); sfxSet('swing', .35, .6, .66); }
  else { sfxSet('swing', .85, 1.02, 1.12); sfxSet('whoosh', .35, 1.4, 1.5); } }

// ---- RETRO FX ------------------------------------------------------------------------------------------------------------------------------
const SMK = { v: new THREE.Vector3() }, _smV = new THREE.Vector3(), _smA = new THREE.Vector3(), _smB = new THREE.Vector3(), _smC = new THREE.Vector3();
const smFx = { segs: [], max: 120, life: .12, w: .2, flares: [], last: 0, clk: 0, limbsPrev: null, hipsPrev: new THREE.Vector3() };
const SMCOL = { core: [2.4, 2.4, 2.6], cy: [.35, 1.7, 2.4], mg: [2.2, .35, 1.8] };
function smMat() { return new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, toneMapped: false, side: THREE.DoubleSide }); }
{ const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(smFx.max * 18 * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(smFx.max * 18 * 3), 3));
  smFx.geo = g; smFx.mesh = new THREE.Mesh(g, smMat()); smFx.mesh.frustumCulled = false; smFx.mesh.renderOrder = 998; smFx.mesh.visible = false; scene.add(smFx.mesh); }
// a STAR: n spikes from radius r0 (a hollow middle when > 0) out to a jagged length; colors per spike (`cols`), white at the base when `hot`
function smStar(n, r0, len, wid, cols, hot, seed) { const P = [], C = []; let s = seed;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < n; i++) { const a = (i + rnd() * .35) / n * Math.PI * 2, L = len * (i % 2 ? .55 + rnd() * .3 : .85 + rnd() * .4), w = wid * (i % 2 ? .7 : 1), c = cols[i % cols.length];
    const bx = Math.cos(a), by = Math.sin(a), px = -by, py = bx, b0 = hot ? SMCOL.core : c;
    P.push(bx * r0 + px * w, by * r0 + py * w, 0, bx * r0 - px * w, by * r0 - py * w, 0, bx * (r0 + L), by * (r0 + L), 0); C.push(...b0, ...b0, ...c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g; }
{ const W = SMCOL.core, Y = SMCOL.cy, M = SMCOL.mg;
  smFx.geos = { front: [1, 2, 3].map(k => smStar(10, .05, .75, .085, [W], true, 77 * k)), back: [1, 2, 3].map(k => smStar(12, .08, 1.15, .14, [Y, M], false, 131 * k)),
    lines: [1, 2].map(k => smStar(9, .55, .5, .018, [W, Y, W, M], true, 59 * k)), ring: new THREE.RingGeometry(.86, 1, 40) };
  { const c = [], n = smFx.geos.ring.attributes.position.count; for (let i = 0; i < n; i++) c.push(...(i % 2 ? SMCOL.cy : SMCOL.core)); smFx.geos.ring.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); }
  for (let i = 0; i < 6; i++) { const F = { t: 9, k: 1, p: new THREE.Vector3(), g: new THREE.Group(), rot: 0 };
    F.back = new THREE.Mesh(smFx.geos.back[0], smMat()); F.front = new THREE.Mesh(smFx.geos.front[0], smMat()); F.lines = new THREE.Mesh(smFx.geos.lines[0], smMat()); F.ring = RFX.single('impact', { tint: [1.2, 1.2, 1.2] }); /* (build 449) the shared ring (03c) */
    for (const o of [F.back, F.ring, F.lines, F.front]) { o.frustumCulled = false; o.renderOrder = 999; F.g.add(o); } F.g.visible = false; scene.add(F.g); smFx.flares.push(F); } }
function smashFlare(at, k, full) { const F = smFx.flares.reduce((a, b) => b.t > a.t ? b : a); F.t = 0; F.k = k; F.full = full; F.p.copy(at); F.rot = Math.random() * 6.28; F.g.visible = true;
  const r = Math.floor(Math.random() * 3); F.back.geometry = smFx.geos.back[r]; F.front.geometry = smFx.geos.front[(r + 1) % 3]; F.lines.geometry = smFx.geos.lines[r % 2]; F.ring.visible = F.lines.visible = full; }
function smashGlint() { const P = player, rec = RECS[charId]; if (!rec || !rec.limbs || !model) return; let best = null, bd = -1e9; const f = gravDir(_smC.set(Math.sin(P.mel.h), 0, Math.cos(P.mel.h)));
  for (const b of rec.limbs) { b.getWorldPosition(_smA); const d = _smA.dot(f); if (d > bd) { bd = d; best = _smA.clone(); } } if (best && !smashSheet('hit', best, { size: SMSHEET.hit.size * .35 })) smashFlare(best, .42, false); }
// SMEAR: each frame, every limb moving fast (off the hips) lays a segment from where it was; segments age out in smFx.life (real) seconds
function smearSample(m, dt) { const rec = RECS[charId]; if (!rec || !model) return; model.updateMatrixWorld(true);
  if (!rec.limbs) { rec.limbs = []; rec.scene.traverse(o => { if (o.isBone && /(RightHand|LeftHand|RightFoot|LeftFoot)$/.test(o.name)) rec.limbs.push(o); }); }
  if (!rec.smHips) rec.scene.traverse(o => { if (o.isBone && /Hips$/.test(o.name)) rec.smHips = o; }); if (!rec.smHips) return;
  const hp = rec.smHips.getWorldPosition(_smB), cur = rec.limbs.map(b => b.getWorldPosition(new THREE.Vector3())), prev = smFx.limbsPrev, now = smFx.clk;
  if (prev && dt > 1e-4) { const sp = cur.map((c, i) => _smA.copy(c).sub(hp).sub(_smC.copy(prev[i]).sub(smFx.hipsPrev)).length() / dt), top = Math.max(...sp);
    for (let i = 0; i < cur.length; i++) if (sp[i] > 6 && sp[i] > top * .6 && m.t > .035 && m.tc <= m.sm.a1 + .05 && prev[i].distanceTo(cur[i]) < 1.6) { /* not the blend SNAP into the strike (its first frames) */ smFx.segs.push({ a: prev[i].clone(), b: cur[i].clone(), ta: smFx.lastT || now, tb: now }); if (smFx.segs.length > smFx.max) smFx.segs.shift(); } }
  smFx.limbsPrev = cur; smFx.hipsPrev.copy(hp); smFx.lastT = now; }
// ---- SPRITE SHEETS (his: "the particle effect reads cheap" -- he paints flipbooks): smashSheet(name, at, o) plays one sheet as a camera-facing card
// at `at`, its +X axis turned along o.dir (a world direction: the swing / the push, projected on screen), o.size m wide (height from the frame's
// aspect), o.flip mirrors it. A sheet is a grid of cols x rows equal frames, read left->right, top->bottom, `frames` of them, at `fps`; `add` = additive
// (paint on BLACK or transparent; black adds nothing) else alpha (paint on TRANSPARENT). Until its file loads (or if it is missing) the sheet is not
// `ok` and the hit falls back to the shaped flare / smear ribbon above. HIT = every impact (+ a small one on a whiff); SWIPE = along the strike at
// the strike pose, all three attacks (the KICK / PUNCH / FLIP rows of a sheet: `row0` per attack when `perAtk` -- see SMSHEET).
const SMSHEET = { hit: { url: './images/fx/smash_hit.webp', cols: 4, rows: 4, frames: 16, fps: 30, size: 2.2, add: true },
  swipe: { url: './images/fx/smash_swipe.webp', cols: 4, rows: 4, frames: 16, fps: 40, size: 2.6, add: true, perAtk: false } }; /* (517+) HIS sheets: the swipe is ONE 16-frame sequence (4x4) for all three attacks */
const smCards = [];
{ const vs = 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
  const fs = 'uniform sampler2D uMap; uniform vec2 uGrid; uniform float uFrame, uA; varying vec2 vU; void main() { float c = mod(uFrame, uGrid.x), r = floor(uFrame / uGrid.x); vec4 t = texture2D(uMap, vec2((c + vU.x) / uGrid.x, 1. - (r + 1. - vU.y) / uGrid.y)); gl_FragColor = vec4(t.rgb * uA, t.a * uA); }';
  for (const k in SMSHEET) { const S = SMSHEET[k]; S.ok = false;
    new THREE.TextureLoader().load(S.url + '?v=' + BUILD, t => { t.colorSpace = THREE.SRGBColorSpace; S.tex = t; S.asp = (t.image.height / S.rows) / (t.image.width / S.cols); S.ok = true;
      for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: { uMap: { value: t }, uGrid: { value: new THREE.Vector2(S.cols, S.rows) }, uFrame: { value: 0 }, uA: { value: 1 } },
        vertexShader: vs, fragmentShader: fs, transparent: true, depthWrite: false, depthTest: false, toneMapped: false, blending: S.add ? THREE.AdditiveBlending : THREE.NormalBlending, premultipliedAlpha: false }));
        if (S.add) m.material.fragmentShader = fs.replace('t.a * uA', '1.0').replace('t.rgb * uA', 't.rgb * t.a * uA');
        m.frustumCulled = false; m.renderOrder = 1000; m.visible = false; scene.add(m); smCards.push({ S, m, t: 9, f0: 0, n: S.frames, ang: 0, p: new THREE.Vector3() }); } }, undefined, () => { S.ok = false; }); } }
function smashSheet(name, at, o = {}) { const S = SMSHEET[name]; if (!S || !S.ok) return false;
  const C = smCards.filter(c => c.S === S).reduce((a, b) => b.t > a.t ? b : a, { t: -1 }); if (!C.m) return false;
  C.t = 0; C.f0 = S.perAtk ? (o.atk || 0) * S.cols : 0; C.n = S.frames; /* perAtk: row r = attack r, `frames` frames from its first cell */ C.p.copy(at); C.k = o.size || S.size; C.flip = o.flip ? -1 : 1; C.ang = 0; C.m.visible = true;
  if (o.dir) { const d = _smA.copy(o.dir).transformDirection(camera.matrixWorldInverse); C.ang = Math.atan2(d.y, d.x); if (d.x < 0) { C.ang += Math.PI; C.flip = -C.flip; } } /* a right-to-left swing MIRRORS the card (his painting stays upright) */ return true; }
function smashCards(rdt) { for (const C of smCards) { if (!C.m.visible) continue; C.t += rdt; const f = Math.floor(C.t * C.S.fps); if (f >= C.n) { C.m.visible = false; continue; }
  C.m.material.uniforms.uFrame.value = C.f0 + f; C.m.material.uniforms.uA.value = 1; C.m.position.copy(C.p); C.m.quaternion.copy(camera.quaternion); C.m.rotateZ(C.ang);
  C.m.scale.set(C.k * C.flip, C.k * (C.S.asp || 1), 1); } }
// every frame (the camera code in 10, real time -- the flare keeps animating through the hit-stop, as in the arcade): the kick, the ribbon, the flares
function smashCam() { const rn = performance.now() / 1000, rdt = DBG.dt || Math.min(.05, rn - (smFx.last || rn)); smFx.last = rn; const now = smFx.clk += rdt; /* DBG.dt: a fixed step for frame captures */
  if (SMK.v.lengthSq() > 1e-6) { camera.position.add(SMK.v); SMK.v.multiplyScalar(Math.exp(-16 * rdt)); }
  const S = smFx.segs; while (S.length && now - S[0].ta > smFx.life) S.shift();
  smFx.mesh.visible = S.length > 0 && !SMSHEET.swipe.ok; /* his painted swipe replaces the ribbon */ smashCards(rdt);
  if (S.length) { const pos = smFx.geo.attributes.position.array, col = smFx.geo.attributes.color.array, view = _smC; let o = 0;
    const put = (p, c, k) => { pos[o] = p.x; pos[o + 1] = p.y; pos[o + 2] = p.z; col[o] = c[0] * k; col[o + 1] = c[1] * k; col[o + 2] = c[2] * k; o += 3; };
    const rows = [[-1, SMCOL.cy], [-.3, SMCOL.core], [.3, SMCOL.core], [1, SMCOL.mg]], ea = [], eb = [];
    for (const s of S) { const ka = 1 - (now - s.ta) / smFx.life, kb = 1 - (now - s.tb) / smFx.life; if (kb <= 0) continue;
      const d = _smA.copy(s.b).sub(s.a); if (d.lengthSq() < 1e-6) continue; view.copy(camera.position).sub(s.b); const side = d.cross(view).normalize();
      ea.length = eb.length = 0; for (const [f] of rows) { ea.push(s.a.clone().addScaledVector(side, f * smFx.w * Math.max(0, ka))); eb.push(s.b.clone().addScaledVector(side, f * smFx.w * kb)); }
      for (let r = 0; r < 3; r++) { const c0 = rows[r][1], c1 = rows[r + 1][1], fa = Math.max(0, ka), fb = kb;
        put(ea[r], c0, fa); put(eb[r], c0, fb); put(eb[r + 1], c1, fb); put(ea[r], c0, fa); put(eb[r + 1], c1, fb); put(ea[r + 1], c1, fa); } }
    for (let i = o; i < pos.length && i < o + 54; i++) pos[i] = 0;
    smFx.geo.setDrawRange(0, o / 3); smFx.geo.attributes.position.needsUpdate = smFx.geo.attributes.color.needsUpdate = true; }
  for (const F of smFx.flares) { if (!F.g.visible) continue; F.t += rdt; const fr = Math.floor(F.t * 30); /* STEPPED: 30 fps frames, the arcade look */
    if (fr > (F.full ? 6 : 3)) { F.g.visible = false; continue; }
    F.g.position.copy(F.p); F.g.quaternion.copy(camera.quaternion); const K = F.k;
    const sc = [.75, 1.15, 1.3, 1.1, .85, .6, .4][fr], fade = [1, 1, .9, .7, .45, .25, .12][fr];
    F.front.scale.setScalar(K * sc); F.front.rotation.z = F.rot + fr * .18; F.front.material.opacity = fade;
    F.back.scale.setScalar(K * sc * 1.05); F.back.rotation.z = F.rot - fr * .12 + .2; F.back.material.opacity = fade * .9;
    F.ring.scale.setScalar(K * 1.6); F.ring.u = fr / 7; F.ring.a = fr < 1 ? 0 : 1;
    F.lines.scale.setScalar(K * (1 + fr * .45)); F.lines.rotation.z = F.rot + .3; F.lines.material.opacity = fr < 1 ? .6 : fade; }
}
setTimeout(() => { if (window.JAX) Object.assign(window.JAX, { SMASH, SMSHEET, smashSheet, smashSet, smFx, smashFlare, addGolem, camF }); }, 0); /* debug handles */
