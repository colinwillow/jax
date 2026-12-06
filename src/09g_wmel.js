// ================================================================ WEAPON MELEE, MADE VIABLE (Colin, Dec 6: "the unarmed melee right now is super great,
// super usable. But the weapon version is basically the antiquated system. Do what we did for the unarmed melee to the weapon-based melee: thrust faster and
// add some sprites, maybe different sprites per weapon." + he had STILL never landed a weapon hit online).
//
// WHY IT MISSED: a weapon hit only counted when the blade's TIP or MID point's path (last frame -> this frame) passed within 0.75 m of a hero's centre during
// a 0.18 s cut window. The lunge (1047) parks her ~1 m off the target, where the tip runs ~0.85 m past its centre and the mid point can sit above / below it;
// online the remote body (a lagged, moving puppet) slipped between the samples. The unarmed chain never had this: its limbs + body lead INTO the target.
//  * THE LOCK-HIT: a swing that LOCKED a hero (09b melAim: bots + versus players) connects at its cut if that hero is still within the weapon's REACH and
//    inside WMEL.arc of the swing -- through the SAME hit path as the sweep (12 vsmBlow: hitstun strings, the 3rd-hit launch, the wall bounce; botHurt for a
//    bot, netHit for a player -- the victim's phone applies it; the dodge counter still beats a dodge before the first blow). The geometric sweep still
//    runs for everything else (robots, props, blocks) and for an unlocked swing; a target the sweep already cut isn't hit twice.
//  * FASTER: the table's swing time + cut window replace the saber's (a short windup, a fast cut, a snappy recovery); perf WEAPON SWING SPEED scales it.
//  * SPRITES per swing STYLE (additive, short-lived planes in the house palette; no glow balls): SLASH = a crescent smear in the swing's plane, SMASH = a
//    ground impact ring + dust, THRUST = a fast line along the strike, LASH = a whip-crack streak + a tip snap.
//  * THE WEAPON TABLE (WMEL.table): one row per one-handed melee weapon -- the saber is row 1; hammer / axe / sword / whip / mace / spear are ready for
//    Colin's models (docs/MELEE_WEAPON_MODEL_SPEC.md). Perf PLAYER & MOVES: WEAPON LOCK-HIT, SWING SPRITES, WEAPON SWING SPEED.
const WMEL = { on: true, fx: true, speed: 1, arc: 75, live: [],
  table: {
    //          reach m  swing s  cut window    dmg x  style     sprite     grip bone            notes
    saber:  { reach: 2.3, dur: .32, cut: [.18, .58], dmg: 1,   style: 'slash',  sprite: 'crescent', grip: 'weapon_root_right', tint: [0x40e8ff, 0xff3aa0] },
    sword:  { reach: 2.2, dur: .34, cut: [.2, .6],   dmg: 1.1, style: 'slash',  sprite: 'crescent', grip: 'weapon_root_right', tint: [0xd8ffff, 0x40e8ff] },
    axe:    { reach: 2.0, dur: .42, cut: [.26, .62], dmg: 1.4, style: 'slash',  sprite: 'crescent', grip: 'weapon_root_right', tint: [0xffd0a0, 0xff6a20] },
    hammer: { reach: 1.9, dur: .5,  cut: [.34, .66], dmg: 1.8, style: 'smash',  sprite: 'ring',     grip: 'weapon_root_right', tint: [0xffe0a0, 0xff8020] },
    mace:   { reach: 1.9, dur: .46, cut: [.3, .64],  dmg: 1.6, style: 'smash',  sprite: 'ring',     grip: 'weapon_root_right', tint: [0xffc0ff, 0xff3aa0] },
    spear:  { reach: 3.0, dur: .36, cut: [.22, .5],  dmg: 1.2, style: 'thrust', sprite: 'line',     grip: 'weapon_root_right', tint: [0xd8ffff, 0x40e8ff] },
    whip:   { reach: 3.4, dur: .4,  cut: [.36, .6],  dmg: .8,  style: 'lash',   sprite: 'streak',   grip: 'weapon_root_right', tint: [0xff9ad8, 0xff3aa0] } } };
try { const o = JSON.parse(localStorage.getItem('jax.wmel') || 'null'); if (o) { if (o.on != null) WMEL.on = !!o.on; if (o.fx != null) WMEL.fx = !!o.fx; if (o.speed >= .5 && o.speed <= 1.6) WMEL.speed = +o.speed; } } catch (e) {}
const wmelRow = () => WMEL.table[MWPN.cur] || WMEL.table.saber;
// the table drives the weapon's swing (MWPNS keeps its look: arc, lift, grip, size)
function wmelApply() { for (const k in MWPNS) { const T = WMEL.table[k], W = MWPNS[k]; if (!T || !W) continue; if (W.dur0 == null) { W.dur0 = W.dur; W.cut0 = W.cut.slice(); }
    W.dur = T.dur / WMEL.speed; W.cut = T.cut.slice(); } }
wmelApply();
// the swing: remember the hero it locked; its sprite at the cut
mwpGo = (go => function (side) { const P = player, had = P.mwp, r = go.apply(this, arguments); const m = P.mwp;
  if (r && m && m !== had && !m.wm) { m.wm = 1; const L = typeof melAim === 'function' ? melAim(m.h, 0) : null; m.lk = L && L.hero ? L.G : null; m.fxDone = false; } return r; })(mwpGo);
mwpTick = (tk => function (dt) { const P = player, m = P.mwp, W = mwpW(); tk.apply(this, arguments); if (!m) return; const u = m.t / m.dur, R = wmelRow();
  if (!m.fxDone && u >= W.cut[0]) { m.fxDone = true; if (WMEL.fx) try { wmelFx(R, m); } catch (e) {} }
  if (WMEL.on && m.lk && !m.lkDone && u >= (W.cut[0] + W.cut[1]) * .5) { m.lkDone = true; try { wmelLockHit(m, R); } catch (e) {} } })(mwpTick);
// the lock-hit: the locked hero, still in reach + in front of the swing -> the shared hit path
function wmelHeroPos(ref) { if (BOT.list.includes(ref)) return ref.down || !ref.root.visible ? null : ref.pos; return ref.model && ref.model.visible && !ref.dn ? ref.model.position : null; }
function wmelLockHit(m, R) { const P = player, ref = m.lk, p = wmelHeroPos(ref); if (!p) return false; if (m.hitT.has(ref)) return false; /* the sweep already cut it */
  const dx = p.x - P.pos.x, dz = p.z - P.pos.z, d = Math.hypot(dx, dz); if (d > R.reach || Math.abs(p.y - P.pos.y) > 2.2) return false;
  let off = Math.atan2(dx, dz) - m.h; off = Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) * 57.3; if (d > .6 && off > WMEL.arc) return false;
  const push = gravDir(new THREE.Vector3(dx / (d || 1), 0, dz / (d || 1))), at = new THREE.Vector3(p.x, p.y + .9, p.z); m.hitT.set(ref, m.t); WMEL.hits = (WMEL.hits || 0) + 1;
  const mul = R.dmg || 1;
  if (BOT.list.includes(ref)) { const B = ref; if (!botHostile(BOT.you, B)) return false; if (MELV.block && !(B.mstunT > 0) && melDodgeBot(B)) { melCountered(B); return false; }
    const X = vsmBlow(B, m, B.hp); X.dmg *= mul; if (botHurt(B, X.dmg, push, BOT.you, 'melee', at)) vsmBot(B, X, push); }
  else { if (typeof netMate === 'function' && ref.id != null && netMate(ref.id)) return false; const X = vsmBlow(ref, m, ref.hp); X.dmg *= mul; netHit(ref, 'melee', X.dmg, push, X); if (X.ln) vsmBoom(at, push); }
  try { wmelImpact(R, at, push); } catch (e) {} return true; }
// ---- the sprites: additive planes, alive ~0.2 s, then gone (pooled per kind)
const WFX = { pool: {}, mats: {} };
function wfxMat(c) { if (!WFX.mats[c]) WFX.mats[c] = new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(1.6), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }); return WFX.mats[c]; }
const WFX_GEO = { crescent: new THREE.RingGeometry(.75, 1.45, 28, 1, 0, 2.4), line: new THREE.PlaneGeometry(.12, 2.6), streak: new THREE.RingGeometry(1.6, 1.72, 32, 1, 0, 1.9), ring: new THREE.RingGeometry(.4, .62, 40) };
function wfxGet(kind, col) { const L = WFX.pool[kind] || (WFX.pool[kind] = []); let o = L.find(q => !q.userData.live); if (!o) { o = new THREE.Mesh(WFX_GEO[kind], wfxMat(col).clone()); o.frustumCulled = false; o.renderOrder = 8; scene.add(o); L.push(o); }
  o.material.color.set(col).multiplyScalar(1.6); o.userData.live = true; o.visible = true; return o; }
function wfxLive(o, T, grow = 1, op = .85) { o.userData.t = 0; o.userData.T = T; o.userData.grow = grow; o.userData.op = op; o.userData.s0 = o.scale.x; o.material.opacity = op; WMEL.live.push(o); }
function wmelFx(R, m) { const P = player, h = m.h, f = new THREE.Vector3(Math.sin(h), 0, Math.cos(h)), c = new THREE.Vector3(P.pos.x, P.pos.y + 1.15, P.pos.z), t = R.tint;
  if (R.style === 'slash') { for (let i = 0; i < 2; i++) { const o = wfxGet('crescent', t[i]); o.position.copy(c).addScaledVector(f, .25); o.rotation.set(-Math.PI / 2 + (m.side > 0 ? .22 : -.22), 0, 0);
      o.rotateZ(h - Math.PI / 2 - 1.2); o.scale.setScalar(i ? 1.06 : .96); wfxLive(o, .2 + i * .05, 1.12, i ? .5 : .85); } }
  else if (R.style === 'thrust') { const o = wfxGet('line', t[0]); o.position.copy(c).addScaledVector(f, 1.6); o.rotation.set(Math.PI / 2, 0, -h); o.scale.setScalar(1); wfxLive(o, .14, 1.25, .9); }
  else if (R.style === 'lash') { const o = wfxGet('streak', t[0]); o.position.copy(c); o.rotation.set(-Math.PI / 2, 0, 0); o.rotateZ(h - Math.PI / 2 - .95); o.scale.setScalar(1); wfxLive(o, .16, 1.1, .9);
    const tip = c.clone().addScaledVector(f, R.reach); for (let q = 0; q < 8; q++) spark(tip.clone(), new THREE.Vector3(rand(-3, 3), rand(0, 3), rand(-3, 3)), rand(.15, .25), rand(.06, .1), 8 + (q % 4), [2.4, .8, 1.8], { drag: 3 }); try { sfxSet('whoosh', .45, 1.5, 1.7); } catch (e) {} }
  else if (R.style === 'smash') { /* its ring + dust land on the strike (wmelImpact) or the ground ahead at the cut's end */ const g = new THREE.Vector3(P.pos.x + f.x * 1.3, P.pos.y + .05, P.pos.z + f.z * 1.3); setTimeout(() => { if (!selecting) wmelImpact(R, g, f, true); }, (m.dur * (mwpW().cut[1] - mwpW().cut[0])) * 1000); } }
function wmelImpact(R, at, push, ground = false) { const t = R.tint;
  if (R.style === 'smash' || ground) { const g = at.clone(); if (!ground) g.y = Math.max(player.pos.y, at.y - .9) + .05; const o = wfxGet('ring', t[0]); o.position.copy(g); o.rotation.set(-Math.PI / 2, 0, 0); o.scale.setScalar(1); wfxLive(o, .3, 4.2, .9);
    for (let q = 0; q < 10; q++) puff(g.clone(), new THREE.Vector3(rand(-2.5, 2.5), rand(.3, 1.6), rand(-2.5, 2.5)), rand(.5, .9), .25, .9, 0xd8d0c0, 0x6a645c, false, .6, 2); shake = Math.max(shake, .25); }
  for (let q = 0; q < 8; q++) spark(at.clone(), new THREE.Vector3(push.x * rand(2, 6) + rand(-2, 2), rand(.5, 3.5), push.z * rand(2, 6) + rand(-2, 2)), rand(.15, .3), rand(.08, .14), 8 + (q % 4), [2.4, 1.6, 2.6], { drag: 3 }); }
function wmelFxTick(dt) { for (let i = WMEL.live.length - 1; i >= 0; i--) { const o = WMEL.live[i], U = o.userData; U.t += dt; const u = U.t / U.T;
    if (u >= 1 || selecting) { o.visible = false; U.live = false; WMEL.live.splice(i, 1); continue; } o.material.opacity = U.op * (1 - u) * (1 - u); o.scale.setScalar(U.s0 * (1 + (U.grow - 1) * u)); } }
update = (up => function (dt) { const r = up.apply(this, arguments); wmelFxTick(dt); return r; })(update);
setTimeout(() => { if (typeof perfRow !== 'function') return; const save = () => { try { localStorage.setItem('jax.wmel', JSON.stringify({ on: WMEL.on, fx: WMEL.fx, speed: WMEL.speed })); } catch (e) {} };
  const b = document.createElement('button'), lb = () => b.textContent = 'WEAPON LOCK-HIT: ' + (WMEL.on ? 'ON (a locked swing connects in reach)' : 'OFF (the blade sweep only)'); lb(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); WMEL.on = !WMEL.on; lb(); save(); }); perfRow('PLAYER & MOVES', b);
  const f = document.createElement('button'), lf = () => f.textContent = 'SWING SPRITES: ' + (WMEL.fx ? 'ON (per weapon style)' : 'OFF'); lf(); f.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); WMEL.fx = !WMEL.fx; lf(); save(); }); perfRow('PLAYER & MOVES', f);
  if (typeof smNumRow === 'function') smNumRow('WEAPON SWING SPEED', () => WMEL.speed, v => { WMEL.speed = +v.toFixed(2); wmelApply(); save(); }, .5, 1.6, .1, v => 'x' + v.toFixed(1) + ' (' + Math.round(wmelRow().dur / v * 1000) + ' ms)', 'jax.wmelS');
  if (window.JAX) window.JAX.wmel = { WMEL, hits: () => WMEL.hits || 0, row: () => wmelRow() }; }, 0);
