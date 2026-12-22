// CAR AIR TRICKS (Colin: "make the jumps a little taller... barrel rolls or flips with the swipes in the air, or a swipe could do a wheelie... side jump flip, literally jump, do a flip, land")
// Both cars (05mt TRK, 12zv VEH). The physics body stays level and flies its own path; the trick is an extra turn of the DRAWN body about its middle, always whole turns, sped up to end
// before the wheels reach the ground (the flight is known: height, fall speed, the floor ahead). The camera follows the car's position + heading only, so it stays level.
// SWIPES of the right thumb (a fast flick, let go) / a pad right-stick flick. AIR: left / right = a barrel roll that way, up = a front flip, down = a backflip; another in the air chains.
// GROUND: up = a wheelie with a shove, left / right = a SIDE HOP FLIP (a lane over, one roll). A clean landing pays: a kick, boost back, squash, dust. Perf VEHICLES: CAR TRICKS + steps.
const CTR = { on: (() => { try { return localStorage.getItem('jax.cartricks') !== 'OFF'; } catch (e) { return true; } })(), hopH: 1.5, dur: .62, min: .34, ramp: 1.9, crest: 1.5, lane: 6.5, sideH: 1, whA: .5, whT: .95, whGo: 5, pay: 3, payB: .2, dust: 1, at: .6,
  stats: { started: 0, landed: 0, late: 0, refused: 0, sides: 0, wheelies: 0, blocked: 0, best: 0, minLeft: 9 }, swipe: null, fastT: -1e9, err: 0 };
const CTRK = ['hopH', 'ramp', 'crest', 'dur', 'lane', 'whA', 'whT', 'whGo', 'pay', 'payB', 'dust', 'at'];
try { const s = JSON.parse(localStorage.getItem('jax.cartr2') || '{}'); for (const k of CTRK) if (typeof s[k] === 'number') CTR[k] = s[k]; } catch (e) {}
function ctrSave() { try { const o = {}; for (const k of CTRK) o[k] = CTR[k]; localStorage.setItem('jax.cartr2', JSON.stringify(o)); } catch (e) {} }
const _ctA = new THREE.Vector3(), _ctB = new THREE.Vector3(), _ctQ = new THREE.Quaternion(), _ctX = new THREE.Vector3(1, 0, 0), _ctZ = new THREE.Vector3(0, 0, 1);
const ctrBase = T => T === TRK ? TKB.hopV : T.hopV;
const ctrS = T => T._tr || (T._tr = { sl: 0, cur: null, q: null, n: 0, side: null, wh: null, air: false, pend: null });
/* THE HOP'S UPWARD SPEED (05mt / 12zv call it as the springs fire): x hopH in height, + half of what the ramp under it already gives */
function ctrHopV(T, base) { const climb = Math.max(0, (T.speed || 0) * Math.sin((T.pitch || 0) - .07)); return Math.min(16, base * Math.sqrt(CTR.hopH) * (ctrS(T).side ? Math.sqrt(CTR.sideH) : 1) + climb * .5); }
/* seconds until a wheel touches: the flight stepped forward against the floor AHEAD (a ramp, a ledge, a wall top) */
function ctrLeft(T) { const droop = T.rest + T.travel * .5; let c = 1e9; for (const W of T.wheels) c = Math.min(c, (W.lenPrev ?? droop) - droop); const y0 = T.pos.y + T.mountY - droop - T.wR; const bs = T.base + .3, sn = Math.sin(T.yaw), cs = Math.cos(T.yaw); let p = Math.max(0, c);   /* (the lowest clearance now; the floor under the nose, the middle and the tail) */
  for (let k = 1; k <= 34; k++) { const t = k * .07, y = y0 + T.vel.y * t - .5 * T.g * t * t, x = T.pos.x + T.vel.x * t, z = T.pos.z + T.vel.z * t; let fl = -1e9; for (const e of [bs, 0, -bs]) fl = Math.max(fl, floorBelow(x + sn * e, z + cs * e, y + 1.6)); const cl = y - fl; if (cl <= 0) return Math.max(0, t - .07 * (cl < p ? -cl / (p - cl) : 1)); p = cl; } return 2.4; }
/* the turn: a small wind-up the other way, a fast middle, an eased end (0 -> 1) */
const ctrEase = (u, wind) => { const s = u * u * u * (u * (u * 6 - 15) + 10), k = Math.sin(Math.PI * Math.min(1, u / .3)); return s - (wind ? .05 * k * k : 0); };
function ctrStart(T, k, left) { const S = ctrS(T); S.cur = { ax: k === 'L' || k === 'R' ? 'roll' : 'flip', dir: k === 'L' || k === 'D' ? 1 : -1, k, u: 0, wind: S.n === 0 }; S.q = null; CTR.stats.started++; T._ctTl = 0; if (S.cur.ax === 'roll') { if (!S.side) ctrSide(T, S, k); }   /* a barrel roll carries the car that way (Colin: 'land a little bit farther over') */ try { sfxSet('whoosh', .5, 1, 1.2); } catch (e) {} }
function ctrTouch(T) { let n = 0; for (const W of T.wheels) if (W.hit) n++; return n; }
/* a swipe, from the thumb / the pad / a test: 'L' 'R' 'U' 'D' */
function ctrSwipe(T, k) { if (!CTR.on || !T) return false; const S = ctrS(T), gnd = ctrTouch(T) >= 3 && !(T.hopT > 0);
  if (!gnd || T.hopLoad > 0) { S.q = { k, t: .45 }; return true; }   /* in the air, or as the hop's springs load: a trick (held .45 s for its chance) */
  if (T._hopAt || performance.now() - DRVCAM.tapAt < 450 && DRV.gasMode === 'THUMB') { T._hopAt = 0; T.hopLoad = Math.max(.02, DRV.hopPre); S.q = { k, t: .6 }; return true; }   /* RIGHT THUMB gas: tap, then swipe = hop + trick (the tap's hop was still waiting) */
  if (k === 'U') { S.wh = { t: 0 }; CTR.stats.wheelies++; T.vel.x += Math.sin(T.yaw) * CTR.whGo; T.vel.z += Math.cos(T.yaw) * CTR.whGo; try { sfxSet('launch', .45, 1, 1.15); } catch (e) {} return true; }
  if (k === 'D') return false;
  S.wh = null; ctrSide(T, S, k); S.q = { k, t: .8 }; T.hopLoad = Math.max(.02, DRV.hopPre * .7); T.drift = false; CTR.stats.sides++; return true; }
function ctrSide(T, S, k) { const s = k === 'L' ? 1 : -1; S.side = { x: Math.cos(T.yaw) * s, z: -Math.sin(T.yaw) * s, d: 0, v: 0, t: 0 }; S.side.lane = ctrLane(T, S.side); }
/* how far over: a lane, but never off the road's edge (an open edge with a drop had no barrier to stop it): on the edge already = the roll in place */
function ctrLane(T, D) { if (typeof rdRoadAt !== 'function' || typeof RD === 'undefined' || !RD.on) return CTR.lane; const o = CTR.ro || (CTR.ro = {}), y = floorBelow(T.pos.x, T.pos.z, T.pos.y + 1) + .3, at = (d, t) => { const r = rdRoadAt(T.pos.x + T.vel.x * t + D.x * d, T.pos.z + T.vel.z * t + D.z * d, y, o); return r ? Math.abs(r.u) - (r.w - T.track) : null; };
  if (at(0, 0) === null) return CTR.lane; for (let d = CTR.lane; d > .4; d -= .5) { let ok = true; for (const t of [.45, .9]) { const e = at(d * Math.min(1, t / .8), t); if (e === null || e > 0) { ok = false; break; } } if (ok) return d; } return 0; }
/* one physics substep (05mt tkPhys + 12zv vehPhys, after the move): hits = wheels pushing */
function ctrStep(T, h, hits) { const S = ctrS(T), touch = ctrTouch(T), up = !touch;
  if (S.q && (S.q.t -= h) <= 0) S.q = null; carFly(T, S, h, up);   /* (12zz) AIR FLIGHT */
  if (S.wh && (S.wh.t += h) >= CTR.whT) { S.wh = null; S.whEnd = true; T.pv -= .8; }
  if ((T._ctTl = (T._ctTl || 0) - h) <= 0 && up && (S.cur || S.q || S.side)) { T._ctTl = .05; S.left = ctrLeft(T); } else if (S.left) S.left = Math.max(0, S.left - h);
  if (S.q && !S.cur && up) { if (S.left - .04 >= CTR.min) ctrStart(T, S.q.k); else if (T.vel.y < 0) { S.q = null; CTR.stats.refused++; } }   /* no time left for a whole turn: no turn */
  const C = S.cur; if (C) { if (touch && !(T.hopT > 0)) { C.late = true; }
    const room = Math.max(.02, S.left - .04), fit = S.q && room - (1 - C.u) * CTR.min >= CTR.min ? CTR.min : 0; C.u += h * (C.late ? 25 : Math.max(1 / CTR.dur, (1 - C.u) / Math.max(.02, room - fit)));   /* the speed that ends the turn before the ground (and leaves room for the next one) */
    const lv = Math.exp(-7 * h); T.pitch *= lv; T.roll *= lv; T.pv *= lv; T.rv *= lv;   /* the body under it levels: it comes down flat */
    if (C.u >= 1) { S.n++; S.cur = null; if (C.late) CTR.stats.late++; else CTR.stats.minLeft = Math.min(CTR.stats.minLeft, S.left); } }
  const D = S.side; if (D && !(T.hopLoad > 0)) { D.t += h; const vs = T.vel.x * D.x + T.vel.z * D.z;   /* THE SIDE HOP: the sideways speed that lands a lane over, gone at touchdown: the same speed + heading */
    if (D.v && vs < D.v * .7) { S.side = null; CTR.stats.blocked++; } else if (D.t > .15 && touch) { T.vel.x -= D.x * vs; T.vel.z -= D.z * vs; S.side = null; }
    else if (D.t < 2) { D.d += (D.v || 0) * h; const v = Math.max(0, D.lane - D.d) / Math.max(.1, up && S.left ? S.left : .8); D.v = Math.min(12, v); T.vel.x += D.x * (D.v - vs); T.vel.z += D.z * (D.v - vs); T.yr = 0; } else S.side = null; }
  ctrRamp(T, S, h, up); ctrCrest(T, S, h, up); if (up && (S.wt = (S.wt || 0) - h) <= 0) { S.wt = .016; ctrWalls(T); }
  if (up) S.air = true; else if (hits && !(T.hopT > 0) && !S.cur) { if (S.n) { S.pay = S.n; S.n = 0; ctrPay(T, S.pay); } S.air = false; } }
/* IN THE AIR THE LAP'S BARRIERS STAND TALL: a hop (higher now) or a side hop near the edge went over them and came down on the rail. The road's height under the car stands in for its feet */
function ctrWalls(T) { if (!CTR.on || typeof rdWallPen !== 'function' || typeof RD === 'undefined' || !RD.on) return; const feet = floorBelow(T.pos.x, T.pos.z, T.pos.y + 1) + .02; if (T.pos.y - feet > 9) return; let best = null; const c = Math.cos(T.yaw), s = Math.sin(T.yaw), X = T === TRK ? 1.25 : T.track + T.tyreW / 2, Z = T === TRK ? 2.9 : T.base + T.wR;
  for (const [x, z] of [[X, Z], [-X, Z], [X, -Z], [-X, -Z]]) { const w = rdWallPen(T.pos.x + x * c + z * s, T.pos.z - x * s + z * c, feet, .1); if (w && (!best || w.pen > best.pen)) best = w; } if (!best) return;
  T.pos.x -= best.nx * best.pen; T.pos.z -= best.nz * best.pen; const vn = T.vel.x * best.nx + T.vel.z * best.nz; if (vn > 0) { T.vel.x -= best.nx * vn * 1.1; T.vel.z -= best.nz * vn * 1.1; CTR.stats.wall = (CTR.stats.wall || 0) + 1; } }
/* A REAL RAMP THROWS IT (the springs' upward cap, T.kick, kept every ramp to a skip): the ground under it a steady slope that has lifted the nose > .7 m; as the front wheels leave the lip it goes
   up at the climb speed x CTR.ramp (at most 13 m/s). A bump, a kerb or a step is not a steady slope */
function ctrRamp(T, S, h, up) { if (!CTR.on || up || S.cur || S.side || T.hopT > 0 || T.hopLoad > 0) { S.rf = null; S.sl = 0; return; } let f = 0, b = 0, fh = 0; for (const w of T.wheels) { if (w.front) { f += w.h / 2; if (w.hit) fh++; } else b += w.h / 2; } const v = T.speed || 0, sl = (f - b) / (2 * T.base);
  if (fh) { S.sl += (clamp(sl, 0, .7) - (S.sl || 0)) * Math.min(1, 14 * h); if (S.sl > .06 && sl < .7 && v > 6) { if (S.rf == null) { S.rf = f; S.rt = 0; } S.rt += h; S.ft = f; S.climb = v * S.sl; } else S.rf = null; return; }
  if (S.rf != null && S.ft - S.rf > .7 && S.rt > .1 && T.vel.y > 1) { T.vel.y = Math.max(T.vel.y, Math.min(13, S.climb * CTR.ramp)); T.hopT = .15; T.pv *= .3; S.ramps = (S.ramps || 0) + 1; } S.rf = null; }
/* OVER A CREST IT FLIES (Colin on 2595: 'it's like the car hugs the top of the terrain and goes down a little bit instead of just launching'). T.kick (2263: no pop over every bump) capped the climb itself: at
   20 m/s up a 1 in 3 slope the body wants 6 m/s and got 4.5, so it reached the top with nothing left and the springs let it down the far side. Now the cap follows the ground: S.vg = how fast the ground under
   the four wheels rises (smoothed: a kerb is too short to count), and as it falls away from its peak faster than the car would, the car keeps the peak climb x CTR.crest. Below ~9 m/s it hugs, as before;
   on the road only a real hump does it. */
function carKick(T) { const S = T._tr; return !CTR.on || !CTR.crest || !S ? T.kick : Math.max(T.kick, Math.min(13, (S.vg || 0) * 1.3)); }
function ctrCrest(T, S, h, up) { if (!CTR.on || !CTR.crest) return; let g = 0; for (const w of T.wheels) g += w.h / 4; const r = S.gp === undefined || up ? 0 : clamp((g - S.gp) / h, -25, 25); S.gp = g; S.crT = Math.max(0, (S.crT || 0) - h); if (up || T.hopT > 0 || T.hopLoad > 0 || S.cur || S.side) { S.vg = S.vp = 0; return; }
  S.vg = (S.vg || 0) + (r - (S.vg || 0)) * Math.min(1, 13 * h); S.vp = Math.max(S.vg, (S.vp || 0) - 15 * h); const v = Math.abs(T.speed || 0); if (v < 9 || S.crT > 0 || S.vp < (T.surf === 'dirt' || T.surf === undefined ? 2 : 3.6) || S.vp - S.vg < .9 + .22 * S.vp) return;
  const k = clamp((v - 9) / 6, 0, 1), vy = Math.min(13, S.vp * (1 + (CTR.crest - 1) * k)); if (vy > T.vel.y) T.vel.y = vy; T.hopT = .16; T.pv *= .35; S.vp = S.vg = 0; S.crT = .35; S.crests = (S.crests || 0) + 1; }
/* THE PAYOFF, a clean landing: a shove, boost back, the springs pushed down (the tyres squash on them), a sound; the dust is thrown by ctrFx */
function ctrPay(T, n) { const k = Math.min(3, .6 + .4 * n); CTR.stats.landed += n; CTR.stats.best = Math.max(CTR.stats.best, n); T.vel.x += Math.sin(T.yaw) * CTR.pay * k; T.vel.z += Math.cos(T.yaw) * CTR.pay * k; T.bst = clamp((T.bst ?? 1) + CTR.payB * n, 0, 1); T.vel.y -= 1.2 * k; ctrS(T).dust = k;
  if (T === TRK) DRVW.fovK = Math.max(DRVW.fovK, Math.min(1, .55 * k)); else T.fovK = Math.max(T.fovK || 0, Math.min(1, .55 * k));
  try { sfxSet('launch', Math.min(.75, .4 + .12 * n), 1 + .1 * n, 1.1 + .1 * n); sfxSet('land', .5, .7, .85); } catch (e) {} }
/* the drawn body (after 05mt tkOrient / 12zv vehOrient set it level): the wheelie about the rear tyres, the trick about its middle, never into the floor */
function ctrOrient(T, o) { const S = T._tr, tn = !!(S && (S.cur || S.wh)); if (T.glow) T.glow.visible = !tn;   /* (the truck's underglow is a flat card under the belly: not shown from below) */ if (!tn) return;
  if (S.wh) { const t = S.wh.t, u = t / CTR.whT, a = CTR.whA * (u < .3 ? 1 - Math.pow(1 - u / .3, 3) : u < .68 ? 1 + .05 * Math.sin((u - .3) * 16) : 1 - Math.pow((u - .68) / .32, 2)); _ctQ.setFromAxisAngle(_ctX, -a); _ctA.set(0, T.mountY - T.rest - T.wR, -T.base); }
  else { const C = S.cur, a = ctrEase(Math.min(1, C.u), C.wind) * Math.PI * 2 * C.dir; _ctQ.setFromAxisAngle(C.ax === 'roll' ? _ctZ : _ctX, -a); _ctA.set(0, T === TRK ? .35 : (T.D.midY || .1), 0); }
  _ctB.copy(_ctA).applyQuaternion(o.quaternion); o.position.add(_ctB); o.quaternion.multiply(_ctQ); _ctB.copy(_ctA).applyQuaternion(o.quaternion); o.position.sub(_ctB);
  if (S.cur) { const X = T.track + .3, Z = T.base + T.wR + .2, fl = floorBelow(T.pos.x, T.pos.z, T.pos.y + 1); let lo = 1e9; for (const x of [-X, X]) for (const z of [-Z, Z]) for (const y of [T.mountY - T.rest - T.wR, T === TRK ? 1.5 : (T.D.topY || 1.1)]) lo = Math.min(lo, _ctB.set(x, y, z).applyQuaternion(o.quaternion).y); const cl = o.position.y + lo - fl; if (cl < .05) o.position.y += Math.min(2, .05 - cl); } }   /* (low + turning: the drawn body rides up over its own corner; the flight itself is untouched) */
function ctrFx(T) { const S = T._tr; if (!S) return; const K = (T === TRK ? 1.6 : 1) * CTR.dust, sf = drvSurf(T.pos.x, T.pos.z), wet = sf === 'wet' || sf === 'damp', c0 = wet ? 0xd8f4ff : 0xd8cfe0, c1 = wet ? 0x6fa8c8 : 0x8f8aa0, k = S.dust || (S.whEnd ? .45 : 0); if (!k) return; const fr = S.whEnd && !S.dust; S.dust = 0; S.whEnd = false; if (!CTR.dust) return;
  for (const W of T.wheels) { if (fr && !W.front) continue; const c = Math.cos(T.yaw), s = Math.sin(T.yaw), x = T.pos.x + W.lx * c + W.lz * s, z = T.pos.z - W.lx * s + W.lz * c, sx = Math.sign(W.lx); for (let i = 0; i < 8 * k; i++) { const v = rand(2, 5) * K; puffS(_ctA.set(x, W.h + .15, z), new THREE.Vector3(c * sx * v + T.vel.x * .35 + rand(-1, 1), rand(1, 3.4) * k, -s * sx * v + T.vel.z * .35 + rand(-1, 1)), rand(.3, .6), .4 * K, rand(1.2, 2.2) * K, c0, c1, false, wet ? .7 : .5, 3, wet ? -3 : .4); } }
  if (fr) try { sfxSet('land', .4, 1, 1.15); } catch (e) {} }
function ctrRide() { return typeof TRK !== 'undefined' && TRK.ride && !TRK.board ? TRK : typeof VEH !== 'undefined' ? VEH.list.find(V => V.ride) : null; }
/* THE SWIPE, read as the thumb lets go (before 06 clears its pad): CTR.at of the pad within ~.16 s, still moving at the release. A slow drag, a hold and a tap never are */
const ctrDir = (x, y) => Math.abs(x) > Math.abs(y) ? (x < 0 ? 'L' : 'R') : (y < 0 ? 'U' : 'D');
addEventListener('pointerup', e => { try { const p = pads.R; if (!CTR.on || p.id === null || p.id !== e.pointerId) return; const T = ctrRide(); if (!T) return; const now = performance.now(); let x = 0, y = 0;
  if (p.pend && now - p.pend.t < 140) { x = p.pend.x; y = p.pend.y; } else { const H = p.hist, a = H[0], b = H[H.length - 1]; if (a && now - b.t < 90 && b.t - a.t < 200) { x = b.x - a.x; y = b.y - a.y; } }
  if (Math.hypot(x, y) < CTR.at) return; CTR.swipe = { k: ctrDir(x, y), t: now }; } catch (er) {} }, true);
/* each frame (12z drvInput): hands the swipe over; true = the thumb / stick is moving FAST, so 'held up = fire' and 'sideways = orbit' wait for it to settle */
const CTRP = { h: [], out: null };
function ctrInput(T, R, on, gp) { const now = performance.now(), C = CTR; if (!C.on || !T) { C.swipe = null; return false; } let sw = null; if (C.swipe) { if (now - C.swipe.t < 200) sw = C.swipe.k; C.swipe = null; }
  if (on && R.hist) { let a = null; const n = R.hist.length; for (let i = n - 1; i >= 0 && now - R.hist[i].t < 90; i--) a = R.hist[i]; const b = R.hist[n - 1]; if ((a && Math.hypot(b.x - a.x, b.y - a.y) > .3) || (R.pend && now - R.pend.t < 60)) C.fastT = now; }
  if (gp && !on) { const x = gp[0] || 0, y = gp[1] || 0, m = Math.hypot(x, y), P = CTRP; P.h.push([now, m]); while (P.h.length && now - P.h[0][0] > 130) P.h.shift();
    if (!P.out && m > .8 && P.h.some(q => q[1] < .3)) { P.out = { t: now, k: ctrDir(x, y) }; } if (P.out) { if (now - P.out.t < 170) C.fastT = now; if (m < .35) { if (now - P.out.t < 230) sw = P.out.k; P.out = null; } } }   /* the pad: out fast and back = a flick; out and HELD = the orbit / fire / e-brake as before */
  if (sw) { ctrSwipe(T, sw); C.lastK = sw; } return now - C.fastT < 70; }
setTimeout(() => { if (window.JAX) window.JAX.carTricks = { CTR, swipe: k => { const T = ctrRide(); return T ? ctrSwipe(T, k) : false; }, on: ctrSwipe, left: ctrLeft }; if (typeof perfRow !== 'function') return;
  const b = document.createElement('button'), l = () => b.textContent = 'CAR TRICKS: ' + (CTR.on ? 'ON (swipe in the air = rolls + flips; on the ground up = wheelie, sideways = side hop flip)' : 'OFF'); l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); CTR.on = !CTR.on; try { localStorage.setItem('jax.cartricks', CTR.on ? 'ON' : 'OFF'); } catch (er) {} l(); }); perfRow('VEHICLES', b);
  for (const [lb, k, st, lo, hi] of [['CAR JUMP HEIGHT x', 'hopH', .1, .5, 2.3], ['RAMP LAUNCH x (the ramp\'s climb speed)', 'ramp', .1, 0, 3], ['LAUNCH OFF A CREST x (0 = hug it, as before)', 'crest', .1, 0, 3], ['TRICK: ONE TURN TAKES (s)', 'dur', .02, .4, 1.2], ['BARREL ROLL / SIDE HOP: HOW FAR OVER (m)', 'lane', .25, 1, 10], ['WHEELIE ANGLE (rad)', 'whA', .05, .1, 1.1], ['WHEELIE TIME (s)', 'whT', .05, .4, 2.5], ['WHEELIE SHOVE (m/s)', 'whGo', .5, 0, 14], ['TRICK LANDING SHOVE (m/s)', 'pay', .5, 0, 12], ['TRICK LANDING BOOST BACK', 'payB', .05, 0, 1], ['TRICK LANDING DUST x', 'dust', .1, 0, 3], ['SWIPE SIZE (lower = easier)', 'at', .05, .4, 1.2]]) perfStep(lb, () => CTR[k], v => { CTR[k] = Math.round(v * 100) / 100; ctrSave(); }, st, lo, hi, v => (+v).toFixed(2), 'VEHICLES'); }, 0);
