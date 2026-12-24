// ---------------------------------------------------------------- FUN DRIVING, step 1 (Colin, Dec 21: "make the vehicles fun, a little bit of drift action where they hug
// the corners... puddles and kind of skid dynamic, almost like a racing game"; his reference: images/reference/roads/racetrack_01). The road kit + a test track come later
// (steps 2-3); this is the FEEL, for the TRUCK and the MOTORBIKE, in a plain test lot.
//   THE LOT, ?sb=drive (DEV PLACES: DRIVE LOT): a 240 m pad high over the city, walled (a neon top rail), with a cone SLALOM down the start straight, a HAIRPIN round a
//   pillar, two kerbed ISLANDS (low slabs: drive round them or hop the kerb), a DIRT patch (mud puddles, tyre walls), puddles on the tarmac, and a cone DRIFT CIRCLE round a
//   centre post. The truck + the bike parked at the start. Cones get knocked flying.
//   THE GRIP (truck, DRIVE: FUN ON): the tyres give at most DRV.latG g sideways; a turn that asks more SLIDES (the velocity lags the nose), and as the slide angle
//   drops the grip catches it. The nose self-aligns toward the velocity (DRV.align); throttle in a slide holds the tail out (DRV.powerYaw); a slide scrubs speed.
//   THE HANDBRAKE: held = the rear lets go (DRV.hbGrip x the grip) + a yaw kick into the steer (DRV.hbYaw) -> a drift on demand; countersteer + let go to catch it.
//   Keys SHIFT, pad LB (while riding), touch: the DRIFT hex (shown while riding). The bike: the handbrake starts its own drift (05m B.drift), held = it stays in.
//   SURFACES (drvSurf: DRV.patches, the lot's for now; the road kit adds strips): WET (puddles) x DRV.wetG grip + spray + a splash on entry; DIRT x DRV.dirtG + a dirt
//   roost; tarmac slides leave SKID MARKS (one InstancedMesh ring buffer, dark on tarmac, brown ruts on dirt) + a little tyre smoke.
//   Perf VEHICLES: DRIVE: FUN ON / OFF, DRIFT HANDBRAKE ON / OFF, + every tuning value (remembered: jax.drive). Debug: JAX.drive.
var DRV = { sb: /[?&]sb=drive\b/.test(location.search), built: false, lot: null, hb: false, hbTouch: false, hbBtn: null, patches: [], cones: [], skid: null, skN: 0, skHead: 0, err: 0,
  on: (() => { try { return localStorage.getItem('jax.drvfun') !== 'OFF'; } catch (e) { return true; } })(),
  hbOn: (() => { try { return localStorage.getItem('jax.drvhb') !== 'OFF'; } catch (e) { return true; } })(),
  /* tuning */ latG: 2.2, hbGrip: .45, hbYaw: .75, align: 3, powerYaw: .65, scrub: .7, driftHold: (() => { try { return localStorage.getItem('jax.drvhold') !== 'OFF'; } catch (e) { return true; } })(),
  driftAng: .6, driftK: 7, driftIn: .5, driftGrip: .85, driftScrub: .35, driftLet: .35, steerRate: 16, steerFall: .15, steerMax: .55, swTurn: 2.4, boostKick: 3.5, boostPunch: 3.5, shakeK: 0, stickHB: .7, stickOn: true, planted: true, yawGrip: .92, driftAuto: false, dampG: .96, steerMode: (() => { try { return localStorage.getItem('jax.carsteer2') === 'CAMERA' ? 'CAMERA' : 'CLASSIC'; } catch (e) { return 'CLASSIC'; } })(),   /* (2552, Colin: direct steering back as the DEFAULT; a new key, so a saved CAMERA does not stick) */
  gasMode: (() => { try { return localStorage.getItem('jax.cargas2') === 'STICK' ? 'STICK' : 'THUMB'; } catch (e) { return 'THUMB'; } })(),
  /* (Colin on 2592: "a little too sensitive, it turns too much, now that you can drift into sharp returns... too wobbly") CALM: a wider plain turn, a softer middle of the stick, the
     wheels + the nose ease in instead of snapping. The e-brake keeps its full whip. 0 = the old steering */ calm: 1,
  /* (Colin on 2646: 'I like the steering better but you can't make the turns, even going slow... the stick isn't sensitive but you can still make sharp turns') SHARP: the first half of the stick stays as calm
     as it was; pushed further it reaches FULL lock by sharpAt (gas + steer share one stick, a thumb 30 deg off straight up was giving 40 % of the turn), and full lock is a tighter circle (x sharpR), biting at once */
  sharp: (() => { try { return localStorage.getItem('jax.drvsharp') !== 'OFF'; } catch (e) { return true; } })(), /* (Colin: 'the E brake is instant, there's no in-between... it goes from not sensitive at all to the sharpest you can make') PROGRESSIVE: a touch of it = the normal turn, tightened; it builds to the full whip over ebRamp s of holding */
  ebProg: (() => { try { return localStorage.getItem('jax.ebprog') !== 'OFF'; } catch (e) { return true; } })(), ebRamp: .9, again: 240,
  /* (Colin on 2663: 'pressing the right stick boosts; if you don't have boost it's just the gas; pulling down is the E brake; in the air pressing = the boost forward, pulling down = the jet pack up') */
  press: (() => { try { return localStorage.getItem('jax.carpress2') !== 'AGAIN'; } catch (e) { return true; } })(),
  /* SLOW ONLY (Colin on 2653: 'the sensitive turn makes the E brake pointless, there's no skill to it... go back to wide turning, and the E brake does the turns'): the sharp turn is for crawling pace (full below sharpLo m/s, gone by sharpHi); at speed the turn is wide again and the e-brake makes the corner */
  sharpAll: (() => { try { return localStorage.getItem('jax.drvsharp') === 'ALL'; } catch (e) { return false; } })(), sharpLo: 7, sharpHi: 15,
  sharpAt: .8, sharpR: .75,
  /* THE E-BRAKE (drvWhip) */ ebWhip: (() => { try { return localStorage.getItem('jax.ebwhip') !== 'OFF'; } catch (e) { return true; } })(), ebTurn: 1.15, ebAng: .8, ebK: 6, ebBrake: 10, ebHold: .85,
  /* THE ARCADE TURN (drvArc) */ arc: true, arcR: 4.9, arcA: 42, arcLift: .88, arcBrake: .74, arcBite: 16, arcExpo: 1.25, arcRoll: 13,
  camAuto: true, camHoldK: .35, camDelay: .9, camFollow: 2.6, camDrag: .007, camPad: 2.6, camSpan: .55, camBack: 2.2, accLow: .3, accCurve: true, hopPre: .12, hopSink: 3.2, slideIn: true, boostCam: 1.6, squash: .12, airRoll: 2, airLevel: 2.2, airPitch: 2.5, selfRight: 6, boostFov: 10, boostFx: 1, wetG: .6, dirtG: .82, bikeWet: .5, bikeDirt: .7, skidV: 2.2, smoke: 1, spray: 1, slideRoll: .5,
  stats: { slides: 0, maxSlip: 0, skids: 0, splashes: 0, conesHit: 0, drifts: 0, longest: 0, boosts: 0, jumps: 0, maxAir: 0 }, last: {} };
const DRVK = ['latG', 'hbGrip', 'hbYaw', 'align', 'powerYaw', 'scrub', 'wetG', 'dirtG', 'bikeWet', 'bikeDirt', 'skidV', 'smoke', 'spray', 'slideRoll', 'driftAng', 'driftK', 'driftIn', 'driftGrip', 'driftScrub', 'driftLet', 'steerRate', 'steerFall', 'steerMax', 'swTurn', 'boostKick', 'boostPunch', 'boostFov', 'boostFx', 'airLevel', 'airPitch', 'selfRight', 'shakeK', 'boostCam', 'squash', 'airRoll', 'stickHB', 'accLow', 'hopPre', 'hopSink', 'yawGrip', 'dampG', 'arcR', 'arcA', 'arcLift', 'arcBrake', 'arcBite', 'arcExpo', 'arcRoll', 'camHoldK', 'camDelay', 'camFollow', 'camDrag', 'camPad', 'camSpan', 'camBack', 'ebTurn', 'ebAng', 'ebK', 'ebBrake', 'ebHold', 'calm', 'ebRamp', 'sharpAt', 'sharpR'];
try { const s = JSON.parse(localStorage.getItem('jax.drive3') || '{}'); for (const k of DRVK) if (typeof s[k] === 'number') DRV[k] = s[k]; } catch (e) {}
function drvSave() { try { const o = {}; for (const k of DRVK) o[k] = DRV[k]; localStorage.setItem('jax.drive3', JSON.stringify(o));   /* (2530) a new key: the old one pinned every value to its pre-2530 default */ } catch (e) {} }
/* the vehicles live in the lot too (05mt TRK.on / 05m BIKE.city are set from the URL at their own load: drive is added there) */

// ---- SURFACES: patches {t: 'wet' | 'dirt', x, z, rx, rz (an ellipse) | w, d (a box), y}; the last one listed wins (a mud puddle inside the dirt is wet)
function drvSurf(x, z) { if (typeof rdSurf === 'function') { const r = rdSurf(x, z); if (r !== undefined) return r === 'wet' ? 'damp' : r; }   /* (2543) the road kit's wet sheen = DAMP (x DRV.dampG grip, a light spray; the lot's puddles stay WET) */   /* (the road kit, 12z_roads: undefined = no opinion) */
  let s = null; for (const P of DRV.patches) { const dx = x - P.x, dz = z - P.z; if (P.rx ? (dx * dx) / (P.rx * P.rx) + (dz * dz) / (P.rz * P.rz) < 1 : Math.abs(dx) < P.w / 2 && Math.abs(dz) < P.d / 2) s = P.t; } return s; }
function drvGripK(s, bike) { if (s === 'damp') return DRV.dampG; return s === 'wet' ? (bike ? DRV.bikeWet : DRV.wetG) : s === 'dirt' ? (bike ? DRV.bikeDirt : DRV.dirtG) : 1; }

// ---- THE TRUCK'S TYRES (called from 05mt tkPhys, the wheels on the ground): the sideways grip capped at latG, the yaw terms. Sets T._vl, T._vf, T._yrA; false = OFF (the old grip)
/* (pass 2) a vehicle's own value when its table has one (12zv VEHD), else the shared DRV value */
function drvQ(T, k) { const v = T[k]; return typeof v === 'number' ? v : DRV[k]; }
/* (2552, Colin: 'the turning radius is still absolutely atrocious... you just can't make the turns') THE ARCADE TURN. 2543 stopped the slide by CAPPING the yaw at ~13 m/s^2 of side
   grip: 31 m of radius at 20 m/s, on a lap with a 10.7 m hairpin. Now the stick sets the RADIUS: R(v) = sqrt(arcR^2 + (v^2 / arcA)^2) at full lock (arcR = the tightest circle, arcA = the
   side pull it holds, m/s^2), tighter off the gas (x arcLift) and on the brakes (x arcBrake); and the tyres carry the VELOCITY round with the nose (drvTk), so it neither slides nor
   runs wide. The handbrake / a held drift use the old, lower grip (latG). Returns the yaw rate */
function drvArcR(T, v, sg, tk) { const a = drvQ(T, 'arcA') * sg, r = drvQ(T, 'arcR'); return Math.sqrt(r * r + (v * v / a) * (v * v / a)) * (tk ?? 1); }
function drvArc(T, vf, sg, h, I) { const want = I.thr < -.1 && vf > 1 ? DRV.arcBrake : I.thr < .1 && !T.boosting ? DRV.arcLift : 1; T._tk = (T._tk ?? 1) + (want - (T._tk ?? 1)) * Math.min(1, 9 * h);
  const s = Math.sign(I.steer) * Math.pow(Math.min(1, Math.abs(I.steer)), DRV.arcExpo + .35 * DRV.calm); const w0 = s * vf / (drvArcR(T, vf, sg, T._tk) * (1 + .17 * DRV.calm)), sl = DRV.sharp ? drvSlow(vf) : 0; if (!sl) return w0;
  const a = Math.abs(I.steer), w1 = Math.sign(I.steer) * Math.pow(Math.min(1, a / DRV.sharpAt), DRV.arcExpo + .65 * DRV.calm) * vf / (drvArcR(T, vf, sg, T._tk) * (1 - (1 - DRV.sharpR) * drvHard(a))); return w0 + (w1 - w0) * sl; }
/* how hard the stick is pushed over: 0 up to half way, 1 from sharpAt on */
function drvHard(a) { if (!DRV.sharp) return 0; const u = clamp((Math.abs(a) - .45) / Math.max(.05, DRV.sharpAt - .45), 0, 1); return u * u * (3 - 2 * u); }
/* how much of the sharp turn there is at this speed: 1 crawling, 0 at speed */
function drvSlow(v) { if (DRV.sharpAll) return 1; const u = clamp((Math.abs(v) - DRV.sharpLo) / Math.max(1, DRV.sharpHi - DRV.sharpLo), 0, 1); return 1 - u * u * (3 - 2 * u); }
function drvEase(T, a) { const eb = T.drift || T.hbOn ? (DRV.ebProg && DRV.ebWhip ? T._ebK || 0 : 1) : 0; return Math.max(.25, 1 - .45 * DRV.calm * (1 - Math.max(drvHard(a) * drvSlow(T.speed || 0), eb))); }
function drvBite(T) { return DRV.arcBite * drvEase(T, T._st || 0); }
function drvRollA(a) { const m = DRV.on && DRV.arc && DRV.planted ? DRV.arcRoll : 0; return m ? m * Math.tanh(a / m) : a; }   /* the body lean levels off: the arcade side pull would lift its inside wheels */
/* THE E-BRAKE WHIPS HER ROUND (Colin on 2578: "the back does a sharp return, you whip around a corner sharper... as it stands it just makes your turn go straight cause you just skid").
   It used to cut the grip of ALL FOUR tyres, so the car out-ran the turn. Now the REAR locks and the FRONT holds: the path itself turns DRV.ebTurn x tighter than the best plain corner while
   the tail swings out to DRV.ebAng ahead of it (skids + smoke), and the locked wheels scrub speed (ebBrake m/s2). Let the brake go with the gas + steer held = a power slide that still follows
   the corner (ebHold x the plain turn); centre / countersteer / lift = it catches and shoots out where the nose points. No steer = a straight locked skid to slow down.
   The velocity is turned by w, the nose by w + a pull to the slide angle: the two can never fight. */
function drvWhip(T, vf, vl, g, h, I, sg, hbA) { const v = Math.hypot(vf, vl), st = clamp(I.steer, -1, 1), e = Math.min(1, hbA * 1.45), gg = Math.max(g, .75);   /* (the right stick gives up to stickHB: that is a full pull here) */
  if (DRV.ebProg) { const k0 = T._ebK || 0, to = T.hbOn || hbA > 0 ? e : .4; T._ebK = to > k0 ? Math.min(to, k0 + h * (k0 < .3 ? 2.5 : .7 / Math.max(.1, DRV.ebRamp))) : Math.max(to, k0 - 2.5 * h);   /* let go with the gas on: it settles into a light slide */
    const k = T._ebK, w0 = drvArc(T, vf, sg, h, I), w1 = Math.sign(st) * Math.pow(Math.abs(st), DRV.arcExpo) * v / drvArcR(T, v, sg, DRV.arcBrake) * DRV.ebTurn, w = (w0 + ((Math.abs(w1) > Math.abs(w0) ? w1 : w0) - w0) * k) * gg;
    const bT = -st * DRV.ebAng * k * clamp(v / 9, 0, 1), b0 = Math.atan2(vl, vf), b = clamp(b0 + w * h, -1.25, 1.25), v1 = Math.max(0, v - DRV.ebBrake * k * h); T._whW = w + DRV.ebK * (b - bT); return [v1 * Math.cos(b), v1 * Math.sin(b)]; }
  T._ebK = (T._ebK || 0) + (e - (T._ebK || 0)) * Math.min(1, 12 * h); const k = T._ebK, turn = DRV.ebHold + (DRV.ebTurn - DRV.ebHold) * k;
  const w = Math.sign(st) * Math.pow(Math.abs(st), DRV.arcExpo) * v / drvArcR(T, v, sg, DRV.arcBrake) * turn * gg;
  const bT = -st * DRV.ebAng * (.6 + .4 * k) * clamp(v / 9, 0, 1), b0 = Math.atan2(vl, vf), b = clamp(b0 + w * h, -1.25, 1.25), v1 = Math.max(0, v - DRV.ebBrake * k * h);
  T._whW = w + DRV.ebK * (b - bT); return [v1 * Math.cos(b), v1 * Math.sin(b)]; }
function drvTk(T, vf, vl, g, h, I) { T._arcYr = null; if (!DRV.on) { T._yrA = 0; T.drift = false; return false; }
  const S = drvSurf(T.pos.x, T.pos.z), sg = drvGripK(S, false), hb = DRV.hbOn && DRV.hb && T.ride && Math.abs(vf) > 3, hbA = hb ? clamp(DRV.hbAmt ?? 1, 0, 1) : 0, thrOn = I.thr > .2, as = Math.abs(I.steer);   /* (2530) hbA: how hard (the right stick pulled down = a LIGHT handbrake, by how far) */
  /* (pass 1) THE DRIFT, held: in it the grip is a little lower (drvQ(T, 'driftGrip'), x the steer: more lock = a tighter arc) and the yaw is STEERED to a slide angle (drvQ(T, 'driftAng') x
     the steer) instead of self-aligning -- so a drift lasts as long as the throttle + the steer hold it; steer the other way / let the throttle go / centre the stick = it catches */
  let capK = hb ? 1 - (1 - drvQ(T, 'hbGrip')) * hbA : 1; if (T.drift) capK *= drvQ(T, 'driftGrip') * (.8 + .3 * as);
  const arc = DRV.arc && DRV.planted, gG = arc ? Math.max(g, .75) : g; T._plK = hb || T.drift ? 0 : Math.min(1, (T._plK ?? 1) + 4 * h);   /* _plK: the full grip comes back over 1/4 s after a drift (it catches, no snap) */
  const ff = arc && !hb && !T.drift ? clamp(-T.yr * vf * h, -Math.abs(vl), Math.abs(vl)) : 0;   /* the part of the side speed that is just the nose having turned: carried round in full */
  const low = drvQ(T, 'latG') * 9.8 * capK, want = ff + (vl - ff) * (1 - Math.exp(-T.grip * gG * h)), cap = (arc ? low + (Math.max(low, drvQ(T, 'arcA') * 1.6) - low) * T._plK : low) * sg * gG * h, dv = clamp(want, -cap, cap);
  const wh = DRV.ebWhip && arc && vf > 2 && (T.drift || (hb && as > .12)); if (!wh) { T._ebK = 0; vl -= dv; } else [vf, vl] = drvWhip(T, vf, vl, g, h, I, sg, hbA); const beta = Math.atan2(vl, Math.abs(vf) + .5), ab = Math.abs(beta), sliding = Math.abs(want) > cap * .98 && Math.abs(vl) > .8;
  if (DRV.driftHold && !T.drift && g > .5 && vf > 7 && as > .3 && (hb || (DRV.driftAuto && sliding && ab > drvQ(T, 'driftIn') && thrOn))) {   /* (2543) a held drift = the HANDBRAKE only (DRIFT FROM A SLIDE: off) */ T.drift = true; T.driftDir = Math.sign(I.steer); T.driftT = 0; T.driftOff = 0; DRV.stats.drifts++; }
  if (T.drift) { T.driftT += h; T.driftOff = (thrOn || hb) && as > .12 && I.steer * T.driftDir > -.2 ? 0 : T.driftOff + h;
    if (vf < 5 || g < .5 || T.driftOff > drvQ(T, 'driftLet') || I.steer * T.driftDir < -.35) { T.drift = false; DRV.stats.longest = Math.max(DRV.stats.longest || 0, +T.driftT.toFixed(2)); } }
  const fwd = clamp(vf / 5, -1, 1); let yA;
  if (T.drift) { const bT = -T.driftDir * drvQ(T, 'driftAng') * (.55 + .45 * clamp(I.steer * T.driftDir, 0, 1)); yA = drvQ(T, 'driftK') * (beta - bT) * fwd - I.steer * T.turn * clamp(vf / 7, -1, 1) * .6; }   /* (the steer's own yaw mostly handed to the angle hold) */
  else { yA = drvQ(T, 'align') * beta * fwd * (sliding ? .55 : 1);   /* self-align toward the velocity (vl < 0 = moving to her right of the nose -> the nose turns right) */
    if (sliding && I.thr > .1 && I.steer * beta < 0) yA += I.steer * drvQ(T, 'powerYaw') * I.thr * clamp(ab / .25, 0, 1);   /* steering INTO the slide with the throttle on: the tail stays out */
    if (hb) yA += I.steer * drvQ(T, 'hbYaw') * hbA * clamp(Math.abs(vf) / 8, 0, 1); }
  if (!wh) vf *= Math.exp(-drvQ(T, 'scrub') * ab * h * (hb ? 1 + .6 * hbA : T.drift ? drvQ(T, 'driftScrub') : 1)); if (hb && !wh) vf -= Math.sign(vf) * Math.min(Math.abs(vf), (DRV.ebWhip ? 9 : 3) * hbA * h);
  if (sliding) T.rv += -Math.sign(vl) * drvQ(T, 'slideRoll') * Math.min(1, ab * 3) * h * 6;   /* the body leans on its outside springs */
  /* (2543, Colin: 'it's just sliding all the time') PLANTED: the yaw rate is capped at what the tyres can hold at this speed (a = v w <= DRV.yawGrip x the grip), so a
     turn TURNS the velocity with the nose instead of out-running it; the handbrake / a held drift lift the cap */
  if (wh) T._arcYr = T._whW; else if (arc && !T.drift) { T._arcYr = drvArc(T, vf, sg, h, I) + (hb ? I.steer * drvQ(T, 'hbYaw') * hbA * clamp(Math.abs(vf) / 8, 0, 1) : (1 - T._plK) * yA); }
  T._yrCap = DRV.planted && !arc && !hb && !T.drift ? drvQ(T, 'yawGrip') * drvQ(T, 'latG') * 9.8 * sg / Math.max(Math.abs(vf), 5) : 0;
  T._vl = vl; T._vf = vf; T._yrA = yA; T.slipV = Math.abs(vl); T.slipA = ab; T.beta = beta; T.sliding = sliding || T.drift || (wh && ab > .15); T.hbOn = hb; T.surf = S;
  if (sliding && !T._wasSl) DRV.stats.slides++; T._wasSl = sliding; DRV.stats.maxSlip = Math.max(DRV.stats.maxSlip, ab); return true; }
/* (pass 1) STEERING: the stick eases onto the wheels (drvQ(T, 'steerRate'), slower at speed by drvQ(T, 'steerFall'); back to centre faster), once a frame (05mt tkInput calls it) */
function drvSteer(T, raw) { if (!DRV.on) return raw; const now = DRV.simT || performance.now(); if (T._stT && now - T._stT < 2) return T._stV; const dt = Math.min(.05, (now - (T._stT || now)) / 1000); T._stT = now;
  const v = T._stV || 0, k = drvQ(T, 'steerRate') * drvEase(T, raw) * (1 - drvQ(T, 'steerFall') * clamp(Math.abs(T.speed) / T.top, 0, 1)) * (Math.abs(raw) < Math.abs(v) || raw * v < 0 ? 1.7 : 1);
  return T._stV = v + (raw - v) * (1 - Math.exp(-k * dt)); }
/* the front wheels as drawn: the lock shrinks with speed (DRV.steerMax or the vehicle's own), ACKERMANN (the inner wheel turns more: both on one turning circle), and in a drift they point
   down the slide (countersteer) */
function drvWheelSteer(T, W, st) { if (!DRV.on) return clamp(st, -1, 1) * .45; const dmax = drvQ(T, 'steerMax') * (1 - .5 * clamp(Math.abs(T.speed) / T.top, 0, 1)); let d = st * dmax;
  if (T.drift && T.beta !== undefined) d = clamp(d * .35 + T.beta * .9, -.62, .62);
  if (Math.abs(d) < 1e-3) return 0; const L = 2 * T.base, t = 2 * T.track, R = L / Math.tan(Math.abs(d)), inner = W.sx * Math.sign(d) > 0;
  T._wd = d; return Math.sign(d) * Math.atan(L / Math.max(.5, R + (inner ? -t / 2 : t / 2))); }
// ---- THE BIKE (called from 05m bkDrive, its pure block: these are guarded there): the grip on wet / dirt, the handbrake drift
function drvBikeGrip(B) { if (!DRV.on) return 1; const s = drvSurf(B.pos.x, B.pos.z); B.surf = s; return drvGripK(s, true); }
/* CAR CONTROLS (Colin, after 2631: boost the same on the ground and in the air), the right thumb. BOOST DOWN (default): pulled down + held = BOOST, ground + air, straight through a jump; held in place = the HANDBRAKE / DRIFT
   on the ground, the up jet in the air (12zzg); a tap = jump; hold, then pull down = drift into boost. A press is the ground's or the air's by where it BEGAN. Pad: right stick down = boost, A held = drift, LB = handbrake.
   Keys: Shift = boost, Space tap = jump, held = drift. BOOST HOLD = as before (held in place = boost, pulled down = handbrake; Shift = handbrake, Space held = boost) */
/* (Colin on 2660: 'holding down on the right stick is gas, up on the left stick too; pulling down is the E brake; let go, press again and hold = boost; a tap = jump') = BOOST AGAIN, the default with CAR GAS: RIGHT THUMB */
/* THE DEFAULT IS BOOST MIDDLE AGAIN (Colin after 2721: 'pressing the middle to boost up in the air, pulling down to boost forward in the air ... different on the ground than in the air, but I wanna try that'): ground hold = boost, pull down = e-brake; air hold = jets up, pull down = forward.
   RIGHT STICK: BRAKE MIDDLE, the default of 2721 only (Colin: 'pressing on the right stick does the e-brake drift instead of boost, and pulling down does the boost. In air they'll be the same: holding the middle does the upward one, pulling down the
   boost'). The middle held = the graded e-brake on the ground, the up jet in the air, going over from one to the other with the car; down = boost, ground + air; up = aim; gas + steering = the left stick. BOOST MIDDLE = the one before. A new saved name: an old choice does not hold him there */
/* (Colin, Dec 22, the last word after 2723) the right thumb never gives gas: rest in the middle = the e-brake, pull down = boost; in the air pull down = boost FORWARD, rest in the middle = the jets UP; push up = shoot, without moving */
/* (Colin, after 2764: 'my right thumb wants to pull down' for the brake) FLICK, the default: on the ground a FLICK UP = a burst of boost (CM.burst s, each flick keeps it going, up to two bursts ahead), PULLED DOWN + held = the e-brake, the middle rests.
   The air is as before (rest = jets up, a pull that began in the air = forward). Pushed up + HELD still shoots, a burst goes on through it. RIGHT STICK (perf VEHICLES) goes through the three layouts */
const CM = { down: 1, flick: 1, burst: .9, fEnd: 0, fR: null, flicks: 0, wait: 130, ramp: .15, land: .3, bike: 1, k: {}, kT: 0, dn: .06 };
const cmMode = m => { CM.down = m === 'MID' ? 0 : 1; CM.flick = m === 'FLICK' ? 1 : 0; CM.fEnd = 0; };
try { cmMode(localStorage.getItem('jax.rstick4') || 'FLICK'); } catch (e) {}
/* the flick: T = the car or the bike ridden. An empty tank coughs */
function cmFlick(T) { const now = performance.now(), bike = typeof BIKE !== 'undefined' && T === BIKE, b = bike ? RON.bst : T.bst ?? 1, live = CM.fR === T && now < CM.fEnd; if (b < (live ? .02 : bike ? .13 : .21)) { try { if (!bike) carExhaust(T, .6); sfxSet('drv_ignite', .1, 2.1, 2.6); } catch (e) {} return false; }
  CM.fEnd = Math.min((live ? CM.fEnd : now) + CM.burst * 1000, now + CM.burst * 2000); CM.fR = T; CM.flicks++; if (live) try { sfxSet('whoosh', .4, 1, 1.15); } catch (e) {} return true; }
const cmBurst = T => !!(CM.down && CM.flick && T && CM.fR === T && performance.now() < CM.fEnd);
const cmGnd = T => !T || typeof T.wheels === 'undefined' || (ctrTouch(T) > 0 && !(T.hopT > 0) && !(T.hopLoad > 0));
/* a key / button held past a tap, that went down on the ground */
const cmHv = T => T && T.hv && T.hv.live ? T.hv : null, cmHigh = T => { const H = cmHv(T); return !!H && H.gy !== null && (T.pos.y - H.gy > hvK(T).h + .45 || (DRVCAM.up && H.climb > .1)); };   /* a hover car well above its float (a hop, a climb) = in the air */
/* the thumb with BRAKE MIDDLE: C.boost (pulled down), C.hold (settled in the middle for CM.wait: a tap or a slide through it never gets there), C.up (a hover car in the air: the middle climbs) */
function cmRead(C, R, now) { const T = ctrRide(), y = R.y || 0, x = R.x || 0, m = Math.hypot(x, y);
  if (CM.flick) { const dn = y > .45 && y > Math.abs(x) * .8, hv = cmHv(T), gnd = hv ? !cmHigh(T) : cmGnd(T);   /* what a pull IS is settled where it began: on the ground = the e-brake until he lets go, in the air = the boost */
    if (dn && !C.dnT) C.dnG = gnd; if (dn && C.dnG) { C.dnT = C.dnT || now; C.midS = 0; C.boost = C.dry = false; C.hold = !(hv && !gnd); return; } if (!dn && gnd) { C.dnT = 0; C.boost = C.dry = C.hold = false; if (m >= .3) C.midS = 0; else if (!C.midS) C.midS = now; return; } }
  if (y > .45 && y > Math.abs(x) * .8) { const b = T ? T.bst ?? 1 : 1; if (!C.dnT) { C.dnT = now; C.dry = b < .2; } C.hold = false; C.midS = 0; if (C.boost && b <= .012) C.dry = true; else if (C.dry && b > .5) C.dry = false;   /* an empty tank: nothing until it is half full again (or a new pull), no stutter off the trickle */ C.boost = !C.dry && now - C.dnT >= CM.dn * 1000; }
  else { C.dnT = 0; C.boost = C.dry = false; if (m >= (C.hold ? .42 : .3)) { C.hold = false; C.midS = 0; } else { if (!C.midS) C.midS = now; C.hold = !C.aim && now - C.midS >= CM.wait; } } }
/* how hard the brake is on: up over CM.ramp s, over CM.land s when the car lands with it held; a short skip over a bump keeps it */
function cmBrake(C, held, dt) { const T = ctrRide(), hv = cmHv(T), gnd = hv ? !cmHigh(T) : cmGnd(T); C.airT = gnd ? 0 : (C.airT || 0) + dt; if (C.airT > .15) { C.br = 0; C.fromAir = true; } C.up = !!(hv && held && !gnd); if (C.up) { C.boost = true; return 0; } if (!held) { C.br = 0; if (gnd) C.fromAir = false; return 0; }
  if (gnd) { C.br = Math.min(1, (C.br || 0) + dt / (C.fromAir ? CM.land : CM.ramp)); if (C.br >= 1) C.fromAir = false; } return C.br > 0 ? .35 + .45 * C.br * C.br : 0; }
function cmSput(C, dt) { if (!C.dry || (C.spT = (C.spT || 0) - dt) > 0) return; C.spT = rand(.14, .3); const T = ctrRide(); if (!T || !T.flames || ctrTouch(T) === 0) return; try { carExhaust(T, .6); sfxSet('drv_ignite', .1, 2.1, 2.6); } catch (e) {} }   /* pulled down on an empty tank: it coughs */
function cmHeld(n, h, T) { const now = performance.now(), S = CM.k[n] || (CM.k[n] = { h: false, t: 0, g: false }); if (h && !S.h) { S.t = now; S.g = cmGnd(T); } S.h = h; return h && now - S.t > 220; }
setTimeout(() => { if (window.JAX) window.JAX.carControls = CM; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'RIGHT STICK: ' + (CM.down && CM.flick ? 'FLICK UP = BOOST (a burst, flick again to keep it going; pull down + hold = e-brake drift; tap = jump; push up + hold = shoot; in the air flick up = a burst forward too, hold = jets up, pull down + hold = forward)' : CM.down ? 'BRAKE MIDDLE (hold = e-brake drift, in the air the jets up; pull down = boost; tap = jump)' : 'BOOST MIDDLE (hold = boost, then gas; pull down = e-brake; tap = jump)'); l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const m = CM.down && CM.flick ? 'DOWN' : CM.down ? 'MID' : 'FLICK'; cmMode(m); try { localStorage.setItem('jax.rstick4', m); } catch (er) {} l(); }); perfRow('VEHICLES', b);
  { const b = document.createElement('button'), l = () => b.textContent = 'RIGHT PRESS (BOOST MIDDLE only): ' + (DRV.press ? 'BOOST (the gas once the tank is empty)' : 'GAS (let go, press again + hold = boost)'); l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); DRV.press = !DRV.press; try { localStorage.setItem('jax.carpress2', DRV.press ? 'BOOST' : 'AGAIN'); } catch (er) {} l(); }); perfRow('VEHICLES', b); } }, 0);
/* SHOOT OR BOOST (Colin: 'you can't shoot the gun without boosting ... make it an EITHER / OR'). The right thumb is ONE of two things: resting = boost / gas, pushed UP = aim + shoot. Up: the boost and the thumb's gas stop at once
   and stay off while she aims, sideways too; the left stick still drives. Back in the middle (or pulled down) for .2 s = the boost again. And a new press waits .12 s, or as long as it is on its way up, before it is gas at all.
   One latch per thumb user (the cars' DRVCAM, the bike's RON): S.aim, S.rest. Panel: SHOOT OR BOOST: EITHER / OLD */
const SOB = { on: 1, wait: 120, back: 200, up: .3, mid: .28 }; try { if (localStorage.getItem('jax.shootboost') === 'OLD') SOB.on = 0; } catch (e) {}
function sobNew(S) { S.aim = S.rest = S.bK = false; S.midT = 0; S.sT = 0; }
function sobRead(S, R, t, now) { if (!SOB.on) { S.aim = false; S.rest = true; return; } const q = R.pend || R, x = q.x || 0, y = q.y || 0;   /* (a fast push is held back ~.1 s by 06 in case it is a flick: read it now) */ if (y < -SOB.up && -y > Math.abs(x) * .6) { S.aim = true; S.midT = 0; }
  else if (S.aim) { if (Math.hypot(x, y) < SOB.mid || (y > .4 && y > Math.abs(x) * .8)) { if (!S.midT) S.midT = now; if (now - S.midT >= SOB.back) { S.aim = false; S.rest = true; } } else S.midT = 0; }
  if (!S.rest && !S.aim) { if (y > .4) S.rest = true; else if (y < -.12) S.sT = 0; else { if (!S.sT) S.sT = now; S.rest = t >= SOB.wait && (S.sT <= now - t + 40 || now - S.sT >= 60); } } }
setTimeout(() => { if (window.JAX) window.JAX.shootBoost = SOB; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'SHOOT OR BOOST: ' + (SOB.on ? 'EITHER (the thumb pushed up only shoots: no boost, brake or gas from it)' : 'OLD (boost goes on while shooting)'); l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SOB.on = SOB.on ? 0 : 1; try { localStorage.setItem('jax.shootboost', SOB.on ? 'EITHER' : 'OLD'); } catch (er) {} l(); }); perfRow('VEHICLES', b); }, 0);
function drvHB(B) { return DRV.on && DRV.hbOn && DRV.hb && !!B.ride; }

// ---- THE HANDBRAKE INPUT: Shift, the pad's LB while riding, the DRIFT hex on touch
function drvRiding() { return (typeof TRK !== 'undefined' && TRK.ride) || (typeof BIKE !== 'undefined' && BIKE.ride) || (typeof VEH !== 'undefined' && VEH.list.some(V => V.ride)); }
function drvInput(dtIn) { let pad = false, ry = 0; const carRide = (typeof TRK !== 'undefined' && TRK.ride) || (typeof VEH !== 'undefined' && VEH.list.some(V => V.ride));
  if (drvRiding()) { try { const gp = (navigator.getGamepads ? [...navigator.getGamepads()] : []).find(g => g && g.connected); pad = !!(gp && gp.buttons[4] && gp.buttons[4].pressed); if (gp && gp.axes.length > 3) { ry = gp.axes[3]; DRVCAM.gp = [gp.axes[2], gp.axes[3]]; } else DRVCAM.gp = null; } catch (e) {} }
  /* (2530, Colin: 'RIGHT STICK HOLD DOWN = a light HANDBRAKE') the truck / the buggy (the bike keeps its right-pad rocket): the pad's right stick or the right thumb dragged down; by how far, x DRV.stickHB */
  /* (2540, Colin: 'a drag orbits the camera; a hold DOWN is the handbrake; right stick UP fires') THE RIGHT THUMB IN A CAR, split by DIRECTION (it never fights):
     sideways drag = ORBIT the camera (by the drag, like on foot) | pulled DOWN + held = the HANDBRAKE (by how far) | pushed UP = FIRE | a tap = the hop, a still hold = boost (as before).
     The pad's right stick the same: x = orbit (a rate), down = handbrake, up = fire. */
  /* (2543, Colin: 'it doesn't orbit, it just looks left and right... REUSE the motorcycle's camera') THE ORBIT IS THE BIKE'S (05m bkCamAimIn, the same numbers): the right
     thumb / the pad's right stick held SIDEWAYS turns a camera OFFSET at BK.camTurn rad/s (the on-foot sign, camTurnDir), held 1.2 s after he lets go, then it eases back
     behind the car; the cam swings to it at BK.camRate (x2.5 while turning) -- drvCamYaw. DOWN = the handbrake, UP = fire (as the bike: down = its wheelie, up = fire). */
  const C = DRVCAM, dt = Math.min(.05, dtIn || 1 / 60), R = typeof pads !== 'undefined' ? pads.R : null, on = !!R && R.id !== null, gpOn = !on && typeof GP !== 'undefined' && GP.conn && performance.now() - (GP.rxT || 0) < 300;
  const rx = on ? R.x || 0 : gpOn ? GP.rx || 0 : 0, rY = on ? R.y || 0 : 0; C.fire = false; const fast = ctrInput(carRide ? ctrRide() : null, R, on, C.gp);   /* (12zx) the trick swipes; fast = a flick in progress: no orbit / fire from it */
  /* (2552) THE BOOST BY TOUCH. (The still hold never reached the cars: 06's hoverHeldNow wants her airborne, and a seated driver is 'grounded'.) CAR GAS LEFT STICK: the right thumb
     held STILL .22 s. CAR GAS RIGHT THUMB: a tap, then press again and HOLD (the hop waits out the double tap). Two quick taps still get her out */
  { const now = performance.now(), held = carRide && on; C.gas = held; if (gpOn) C.touch = false; else if (on) C.touch = true;
    if (held && C.rid !== R.id) { if (C.rid !== null) C.upAt = now;   /* lifted and pressed again between two frames */ C.rid = R.id; C.t0 = now; C.dbl = now - (DRV.gasMode === 'THUMB' && C.upAt ? C.upAt : C.tapAt) < (DRV.gasMode === 'THUMB' ? DRV.again : 320); C.boost = C.hold = C.wasH = C.lat = C.dry = false; C.dnT = C.midS = 0; C.gnd = cmGnd(ctrRide()); sobNew(C); }
    if (held) { const was = C.aim, T = ctrRide(); sobRead(C, R, now - C.t0, now); if (C.aim && !was) C.bK = C.boost; if (!C.aim && was) { C.boost = C.bK; C.bK = false; if (T && (T.bst ?? 1) > .2) C.dry = false; } C.gas = C.rest && !C.aim && !CM.down; }
    if (held) { const t = now - C.t0; if (!CM.down && DRV.press && DRV.gasMode === 'THUMB') { /* PRESS = BOOST while the tank lasts, then the gas until a new press (no stutter off the trickle refill) */ const T = ctrRide(), y = R.y || 0, dn = y > .4 && y > Math.abs(R.x || 0) * .8, hv = T && T.hv && T.hv.live; if (T && C.lat && (T.bst ?? 1) <= .012) C.dry = true; if (t > 200) C.lat = true;
        C.up = !!hv && dn && Math.abs(drvDbgX() ?? input.move.x) < .3; C.boost = C.lat && !C.dry && (!dn || C.up); }
      else if (!CM.down) { if (!C.boost && R.trav < .25 && t > (DRV.gasMode === 'THUMB' ? 110 : 220) && (DRV.gasMode !== 'THUMB' || C.dbl)) C.boost = true; }
      else cmRead(C, R, now); }
    if (held && (C.aim || !C.rest)) C.boost = C.hold = false;
    if (!held) { if (C.rid !== null) C.upAt = now; if (C.rid !== null && now - C.t0 < 220 && now - CTR.fastT > 150) C.tapAt = now; C.rid = null; C.boost = C.hold = C.wasH = C.dry = false; C.dnT = C.midS = 0; } }
  if (carRide) { const turn = typeof BK !== 'undefined' ? BK.camTurn : 2.6, dir = typeof camTurnDir === 'function' ? camTurnDir() : -1;
    if (!fast && Math.abs(rx) > .25 && Math.abs(rx) > Math.abs(rY) * .8) { C.off = Math.atan2(Math.sin(C.off + rx * turn * dt * dir), Math.cos(C.off + rx * turn * dt * dir)); C.offT = 1.2; }
    else if ((C.offT = (C.offT || 0) - dt) <= 0) C.off = damp(C.off, 0, 1.4, dt);
    if (rY > .45 && rY > Math.abs(rx) * .8) { if (DRV.stickOn && !CM.down) ry = Math.max(ry, rY); } else if (rY < -.45 && -rY > Math.abs(rx) * .8) { const n = performance.now(); if (!C.upT) C.upT = n; if (!fast && (!CM.down || !CM.flick || n - C.upT > 130)) C.fire = true; } if (!(rY < -.3)) C.upT = 0;   /* (a flick up is a boost, it must not let a shot go) */
    /* (Colin, Dec 23: on a pad the stick held up must not shoot; RB does) */ } else { C.off = 0; C.offT = 0; }
  if (CM.down) { const T = carRide ? ctrRide() : null, gd = !on && ry > .55 && !(typeof cpLive === 'function' && cpLive()); /* (the pad's right stick is the camera only: its boost is B / R3) */ if (gd && !C.gdT) C.gdT = performance.now(); if (!gd) C.gdT = 0; ry = 0; let mid = C.hold; if (carRide) { if ((gd && performance.now() - C.gdT >= CM.dn * 1000) || keys.ShiftLeft || keys.ShiftRight) C.boost = true; const a = cmHeld('spc', !!keys.Space, T), b = cmHeld('a', typeof padA !== 'undefined' && !!padA.held, T); if ((a || b) && !C.boost) mid = true; ry = cmBrake(C, mid, dt); cmSput(C, dt); if (cmBurst(T)) C.boost = true; } }
  if (DRV.dbgStick) ry = Math.max(ry, DRV.dbgStick); if (C.dbgFire) C.fire = true;
  DRV.hbStick = carRide && DRV.stickOn ? clamp((ry - .35) / .45, 0, 1) : 0; const full = !!((!CM.down && carRide && (keys.ShiftLeft || keys.ShiftRight)) || pad || DRV.hbTouch);
  DRV.hbAmt = full ? 1 : DRV.hbStick * DRV.stickHB; if (carRide && !full) DRV.hbAmt = Math.max(DRV.hbAmt, adrStep(dt)); DRV.hb = DRV.hbAmt > .04; DRV.padHB = pad; }
/* AUTO DRIFT (Colin, Dec 22: 'you turn, and if you turn hard enough for long enough the car starts to drift, kind of like Mario Kart'): full lock held ADRF.wait s at speed on the ground = a short pull of
   the e-brake by itself (ADRF.pull s, eased in); from there the held drift carries on as long as the gas + the steer do, and it re-arms once the wheel comes back. VEHICLES > AUTO DRIFT, OFF by default: his to judge */
const ADRF = { on: (() => { try { return localStorage.getItem('jax.autodrift') === 'ON'; } catch (e) { return false; } })(), wait: .45, pull: .4, st: .75, v: 11, amt: .6, t: 0, n: 0 };
function adrStep(dt) { const T = ADRF.on ? ctrRide() : null; if (!T || !T.wheels || (T.hv && T.hv.live) || T.board) { ADRF.t = 0; return 0; } const st = T._stV || 0, hard = Math.abs(st) > ADRF.st && Math.abs(T.speed || 0) > ADRF.v && ctrTouch(T) >= 3 && (!ADRF.dir || Math.sign(st) === ADRF.dir);
  if (!hard) { if (Math.abs(st) < .45 || Math.abs(T.speed || 0) < ADRF.v * .6 || Math.sign(st) !== ADRF.dir) { ADRF.t = 0; ADRF.dir = 0; } return 0; } ADRF.dir = Math.sign(st); const was = ADRF.t; ADRF.t += dt; if (was < ADRF.wait && ADRF.t >= ADRF.wait) ADRF.n++;
  const u = ADRF.t - ADRF.wait; return u > 0 && u < ADRF.pull ? ADRF.amt * Math.min(1, u / .15) : 0; }
setTimeout(() => { if (window.JAX) window.JAX.autoDrift = ADRF; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'AUTO DRIFT: ' + (ADRF.on ? 'ON (a hard turn held at speed starts to drift by itself)' : 'OFF (the e-brake only)'); l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); ADRF.on = !ADRF.on; ADRF.t = 0; try { localStorage.setItem('jax.autodrift', ADRF.on ? 'ON' : 'OFF'); } catch (er) {} l(); }); perfRow('VEHICLES', b); }, 0);
/* (2543) THE CAR CAMERA'S YAW, the bike's (05m bkCam): toward the car's heading (leaning 60% toward its velocity when moving), plus his orbit OFFSET; at BK.camRate,
   x2.5 while he holds the turn; returns the step (05mt truckPost / 12zv vehCam add it) */
const DRVCAM = { off: 0, offT: 0, fire: false, gp: null, dbgFire: false, gunT: 0, gas: false, touch: ('ontouchstart' in window), boost: false, rid: null, tapAt: -1e9, dbl: false, hopAt: 0 };
function drvCamYaw(T, dt, rate) { const W = a => Math.atan2(Math.sin(a), Math.cos(a)); if (!DRV.on) return W(T.yaw - T.camYaw) * (1 - Math.exp(-rate * dt)); const C = DRVCAM;
  let ty = T.yaw; const hs = Math.hypot(T.vel.x, T.vel.z); if (hs > 4 && (T.speed || 0) > 0) ty = T.yaw + W(Math.atan2(T.vel.x, T.vel.z) - T.yaw) * .6 * (1 - (T._aj && T._aj.cam || 0)) /* (12zzg) the up jet can throw it sideways: stay behind the nose */; if (T._rf) ty = T._rf.hd; /* (12zzk) loose: along the flight, never round with the car */ ty += C.off;
  const r0 = typeof BK !== 'undefined' ? BK.camRate : 4.5, r = C.offT > 0 ? r0 * 2.5 : r0; return W(ty - T.camYaw) * (1 - Math.exp(-r * dt)); }
/* (2540, Colin: 'left stick UP = drive the way the CAMERA faces... like the rollerblades') CAR STEER: CAMERA -- the stick, relative to the camera, is the HEADING he wants:
   the car steers toward it within its own limits (the eased steer, the yaw rates: it turns like a car), throttle by the stick's push (kept up through a turn);
   pointed BEHIND (> DRV.camBack rad off the nose) = brake, then reverse steering its tail that way. null = CLASSIC (the direct wheel steer). */
function drvCamSteer(T, m) { if (!DRV.on || DRV.steerMode !== 'CAMERA') return null; const mag = Math.min(1, Math.hypot(m.x, m.y)); T._camMag = mag; if (mag < .12) return { thr: 0, steer: 0 };
  const cy = T.camYaw, fx = Math.sin(cy), fz = Math.cos(cy), rx = -Math.cos(cy), rz = Math.sin(cy), dx = fx * m.y + rx * m.x, dz = fz * m.y + rz * m.x, want = Math.atan2(dx, dz);
  const e = Math.atan2(Math.sin(want - T.yaw), Math.cos(want - T.yaw)), ae = Math.abs(e), sp = T.speed || 0;
  if (ae > DRV.camBack) { if (sp > 2) return { thr: -mag, steer: 0 }; const e2 = Math.atan2(Math.sin(want + Math.PI - T.yaw), Math.cos(want + Math.PI - T.yaw)); return { thr: -mag * .8, steer: -clamp(e2 / DRV.camSpan, -1, 1) }; }
  return { thr: mag * (ae < 1.2 ? 1 : .75), steer: clamp(e / DRV.camSpan, -1, 1) }; }
/* (2552) CAR GAS RIGHT THUMB: a tap's hop waits out the double tap (tap + hold = boost): drvHopWait parks it, drvHopDue lets it go once no second press came */
function drvHopWait(T, held) { return false; /* the jump is INSTANT: the boost is a lift + a new hold, it never starts with a tap */ if (DRV.gasMode !== 'THUMB' || !DRVCAM.touch || held || keys.Space) return false; T._hopAt = performance.now() + DRV.again + 10; return true; }
function drvHopDue(T) { if (!T._hopAt) return false; if (DRVCAM.rid !== null) { T._hopAt = 0; return false; } if (performance.now() < T._hopAt) return false; T._hopAt = 0; return true; }
/* (2552) CLASSIC, THE DIRECT STICK: left / right = the wheel, up = gas, down = brake then reverse. The round pad is squared (a full diagonal = full lock AND full gas), and a
   sideways thumb a little below level is not a brake. CAR GAS: RIGHT THUMB (touch): the right thumb down anywhere = the gas; the left stick only steers (pulled well down it still brakes) */
const drvDbgX = () => VEH.dbg ? VEH.dbg[0] : null;
function drvDirect(m) { const mag = Math.min(1, Math.hypot(m.x, m.y)), k = mag / Math.max(Math.abs(m.x), Math.abs(m.y), 1e-4), x = clamp(m.x * k, -1, 1); let y = clamp(m.y * k, -1, 1);
  y = Math.abs(y) < .2 ? 0 : Math.sign(y) * (Math.abs(y) - .2) / .8; if (DRV.gasMode === 'THUMB' && DRVCAM.touch) { const T = ctrRide(), air = T && T.wheels && ctrTouch(T) === 0 && !(T.hv && T.hv.live); if (T && T.hv && T.hv.live && DRVCAM.up && DRVCAM.gas) return { thr: 0, steer: -x };   /* the hover car: pulled down, not steering = it climbs */
    y = air ? y : y < (DRVCAM.gas ? -.5 : -.12) ? y : Math.max(DRVCAM.gas ? 1 : 0, y);   /* (the 'a little below level' guard is only for a thumb that steers while the other is on the gas: alone, down = back) */
    /* the e-brake is the gas thumb pulled down: going straight it BRAKES, turning it keeps the power on (the drift) */
    const e = DRV.hbStick; if (!air && e > .05 && y > 0 && T && T.vel) { const k = clamp(Math.abs(x) * 1.8, 0, 1), sp = Math.hypot(T.vel.x, T.vel.z); y = y * k - (1 - k) * e * (sp > 2.5 ? .8 : 0); } }   /* (either thumb is the gas; in the air the held thumb must not tip the nose down) */ return { thr: y, steer: -x }; }
/* (2540) FIRE FROM THE CAR (the right thumb pushed UP / the pad's right stick up): the truck's roof gun (05mt tkGuns), the buggy fires her gun from the seat -- down the camera, like on foot */
function drvCarFire(dt) { if (typeof carShoot === 'function') return;   /* (12zz) fired after the car's camera is set: from here it aimed down her on-foot camera */ const C = DRVCAM; C.gunT -= dt; if (!C.fire || !DRV.on) return;
  if (typeof TRK !== 'undefined' && TRK.ride) { const f = input.firing; input.firing = true; try { tkGuns(dt); } catch (e) {} input.firing = f; return; }
  if (typeof VEH === 'undefined') return; const V = VEH.list.find(o => o.ride); if (!V || C.gunT > 0) return; C.gunT = .12;
  try { const z = V.D.muzzle, from = z ? vehLocal(V, ...z, new THREE.Vector3()) : vehLocal(V, V.seatL.x, V.seatL.y + 1.1, V.seatL.z + .3, new THREE.Vector3()), d = camera.getWorldDirection(new THREE.Vector3()); fireBullet(from.addScaledVector(d, 1.2), d, GUNS.rifle || GUNS.pistol); V.shots = (V.shots || 0) + 1; } catch (e) {} }
/* (2530, Colin: 'SPEED BUILDS with momentum') the drive force falls off with speed but never to nothing: x (1 - (1 - accLow) (v / top)^1.6) -- a gentle curve that keeps pulling to a higher top */
function drvAccK(T, vf) { if (!DRV.on || !DRV.accCurve) return 1; const lo = typeof T.accLow === 'number' ? T.accLow : DRV.accLow, u = clamp(Math.abs(vf) / Math.max(1, T.top), 0, 1); return 1 - (1 - lo) * Math.pow(u, 1.6); }
function drvBtn() { if (DRV.hbBtn) return DRV.hbBtn; const b = document.createElement('div'); b.id = 'drvDrift';
  b.innerHTML = '<svg viewBox="0 0 64 72" width="64" height="72" style="position:absolute;left:0;top:0;overflow:visible"><polygon points="32,2 61,18 61,54 32,70 3,54 3,18" fill="rgba(12,10,28,.58)" stroke="rgba(54,244,255,.9)" stroke-width="1.8"/>'
    + '<polyline points="3,27 3,18 11.5,13.3" fill="none" stroke="#ff2fc4" stroke-width="2.4" stroke-linecap="round"/><polyline points="61,45 61,54 52.5,58.7" fill="none" stroke="#ff2fc4" stroke-width="2.4" stroke-linecap="round"/>'
    + '<path d="M17 38c6-11 24-15 31-6" fill="none" stroke="#c8fbff" stroke-width="2.4" stroke-linecap="round"/><path d="M44 27l5 5-6.5 2" fill="none" stroke="#c8fbff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>'
    + '<text x="32" y="55" text-anchor="middle" font-size="9.5" font-weight="800" letter-spacing="1.5" fill="#c8fbff" font-family="ui-monospace,Menlo,monospace">DRIFT</text></svg>';
  b.style.cssText = 'position:fixed;right:22px;bottom:46%;width:64px;height:72px;z-index:7;display:none;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;transition:transform .08s';
  const dn = e => { e.preventDefault(); e.stopPropagation(); DRV.hbTouch = true; b.style.transform = 'scale(.9)'; }, up = e => { e.preventDefault(); e.stopPropagation(); DRV.hbTouch = false; b.style.transform = ''; };
  b.addEventListener('pointerdown', dn); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up);
  document.body.appendChild(b); return DRV.hbBtn = b; }
function drvBtnTick() { const want = false && DRV.on &&   /* (Colin: 'no reason to have a drift button, you literally drift by pulling down') off the screen for every ride; SHIFT / LB stay */ DRV.hbOn && drvRiding() && !selecting && (('ontouchstart' in window) || DRV.sb), b = drvBtn(); const d = want ? 'block' : 'none'; if (b.style.display !== d) b.style.display = d; if (!want) DRV.hbTouch = false; }

// ---- SKID MARKS: one InstancedMesh of flat unit quads, a ring buffer (the oldest is overwritten)
const DRVSK = { n: 1600, last: new Map() };
function drvSkidMesh() { if (DRV.skid) return DRV.skid; const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2);
  const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, toneMapped: false }), DRVSK.n);
  m.count = 0; m.frustumCulled = false; m.userData.noLook = true; m.name = 'drive skid marks'; m.renderOrder = 1; const c = new THREE.Color(0, 0, 0); for (let i = 0; i < DRVSK.n; i++) m.setColorAt(i, c);
  scene.add(m); return DRV.skid = m; }
const _dvM = new THREE.Matrix4(), _dvQ = new THREE.Quaternion(), _dvS = new THREE.Vector3(), _dvP = new THREE.Vector3(), _dvU = new THREE.Vector3(0, 1, 0), _dvC = new THREE.Color();
function drvMark(key, x, y, z, w, on, surf) { const L = DRVSK.last.get(key); if (!on) { DRVSK.last.delete(key); return; } if (!L) { DRVSK.last.set(key, { x, y, z }); return; }
  const dx = x - L.x, dz = z - L.z, d = Math.hypot(dx, dz); if (d < .3) return; if (d > 3) { DRVSK.last.set(key, { x, y, z }); return; }
  const m = drvSkidMesh(), i = DRV.skHead; DRV.skHead = (i + 1) % DRVSK.n; DRV.skN = Math.min(DRVSK.n, DRV.skN + 1); m.count = DRV.skN;
  _dvP.set((x + L.x) / 2, Math.max(y, L.y) + .025, (z + L.z) / 2); _dvQ.setFromAxisAngle(_dvU, Math.atan2(dx, dz)); _dvS.set(w, 1, d + .06); m.setMatrixAt(i, _dvM.compose(_dvP, _dvQ, _dvS));
  m.setColorAt(i, _dvC.setHex(surf === 'dirt' ? 0x3d2a1e : 0x0d0a12)); m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
  DRVSK.last.set(key, { x, y, z }); DRV.stats.skids++; }

// ---- PARTICLES (03 puff): the puddle splash + spray, the dirt roost, tyre smoke
const _dvA = new THREE.Vector3(), _dvB = new THREE.Vector3();
/* (2552) K = the vehicle's size (the truck 2.1, the buggy 1.3, the bike .8): bigger, wider, longer-lived water + dirt; the road's damp blotches throw a smaller ring on entry */
function drvFx(key, x, y, z, vx, vz, sp, slip, surf, dt, K = 1) { const L = DRV.last[key] || (DRV.last[key] = { surf: null, t: 0 }); L.t += dt;
  const nw = performance.now(), wetIn = (surf === 'wet' || surf === 'damp') && L.surf !== surf && sp > 5 && nw - (L.sT || 0) > 300;
  if (wetIn) { L.sT = nw; DRV.stats.splashes++; for (let i = 0; i < (surf === 'wet' ? 14 : 8) * Math.min(1.6, K) * DRV.spray; i++) { const a = rand(0, 6.283), r = rand(.4, 1);   /* the splash on entry: a ring thrown up + out */
      puffS(_dvA.set(x, y + .1, z), _dvB.set(Math.sin(a) * r * 3 * K + vx * .25, rand(3, 6) * Math.min(1.6, sp / 12) * Math.sqrt(K), Math.cos(a) * r * 3 * K + vz * .25), rand(.45, .8) * Math.sqrt(K), .25 * K, rand(.7, 1.3) * K, 0xdff4ff, 0x7f8fc8, false, .8, 1.8, -7); }
    try { if (!(performance.now() - (DRV.spT || 0) < 450)) { DRV.spT = performance.now(); if (performance.now() - WSN.lastIn > 900) sfxSet('wcar_' + WSN.car + '_in', Math.min(.22, .04 + sp * .009), 1.05, 1.25); } /* (2746) audible since 2742: one per crossing, not one per wheel, and quiet */ } catch (e) {} }
  L.surf = surf; const every = surf === 'wet' ? .03 : surf === 'dirt' ? .035 : .05; if (L.t < every) return; L.t = 0;
  if ((surf === 'wet' || surf === 'damp') && sp > 3) { const k = Math.min(1, sp / 15); for (let i = 0; i < 2 * DRV.spray; i++) puffS(_dvA.set(x + rand(-.3, .3), y + .1, z + rand(-.3, .3)), _dvB.set(-vx * .12 + rand(-1.5, 1.5) * K, rand(1.5, 3.5) * k * Math.sqrt(K), -vz * .12 + rand(-1.5, 1.5) * K), rand(.3, .55) * Math.sqrt(K), .15 * K, rand(.5, .9) * K, 0xe8f6ff, 0x8a9ad0, false, .55 * k, 2.2, -6); }
  else if (surf === 'dirt' && (sp > 6 || slip > 1.5)) { const k = Math.min(1, Math.max(sp / 18, slip / 4)); for (let i = 0; i < 2 * DRV.spray; i++) puffS(_dvA.set(x + rand(-.3, .3), y + .15, z + rand(-.3, .3)), _dvB.set(-vx * .2 + rand(-1.2, 1.2), rand(1, 3) * k * Math.sqrt(K), -vz * .2 + rand(-1.2, 1.2)), rand(.5, .9), .3 * K, rand(1.2, 2) * Math.max(1, K * .75), 0x9a7454, 0x5e4a3c, false, .7 * k, 1.6, -3); }
  else if (!surf && slip > DRV.skidV + 1 && DRV.smoke > 0) for (let i = 0; i < 3; i++) { const b = -i * .017; puffS(_dvA.set(x + vx * b + rand(-.15, .15), y + .25, z + vz * b + rand(-.15, .15)), _dvB.set(vx * .06 + rand(-.5, .5), rand(.4, 1.3), vz * .06 + rand(-.5, .5)), rand(.7, 1.3), .5, rand(1.5, 2.7) * DRV.smoke * Math.sqrt(K), 0xf0e8f8, 0xa89cc0, false, .5 * Math.min(1, slip / 5), .9, .7); }   /* a joined-up trail: three along the way since the last ones */ }

// ---- per frame: who is sliding where (the truck's rear wheels, the bike's rear tyre)
function drvVehTick(dt) {
  if (typeof TRK !== 'undefined' && TRK.root && TRK.root.visible && TRK.wheels.length) { const T = TRK, sp = Math.hypot(T.vel.x, T.vel.z), brake = T.ride && tkInput().thr < -.5 && T.speed > 6;
    for (const W of T.wheels) { if (W.front && !T.hbOn) { if (!(T.sliding && T.slipA > .5)) { drvMark('t' + W.lx + W.lz, 0, 0, 0, 0, false); continue; } }
      tkLocal(W.lx, T.mountY, W.lz, _dvA); const y = W.h, on = W.hit && (T.slipV > DRV.skidV || (T.hbOn && !W.front) || (brake && !W.front)) && T.surf !== 'wet';
      drvMark('t' + W.lx + W.lz, _dvA.x, y, _dvA.z, .42, on && W.hit, T.surf); if (!W.front && W.hit) drvFx('t' + W.lx, _dvA.x, y, _dvA.z, T.vel.x, T.vel.z, sp, T.slipV || 0, drvSurf(_dvA.x, _dvA.z), dt, 2.1); } }
  if (typeof BIKE !== 'undefined' && BIKE.root && BIKE.root.visible) { const B = BIKE, sp = Math.hypot(B.v.x, B.v.z), fx = Math.sin(B.yaw), fz = Math.cos(B.yaw), x = B.pos.x - fx * BKG.WB, z = B.pos.z - fz * BKG.WB;
    const lat = sp * Math.sin(B.slip || 0), s = drvSurf(x, z), on = !B.air && ((B.drift && sp > 4) || lat > DRV.skidV) && s !== 'wet';
    drvMark('b', x, B.pos.y, z, .2, on, s); if (!B.air) drvFx('b', x, B.pos.y, z, B.v.x, B.v.z, sp, lat, s, dt, .8); } }

// ---- CONES: knocked flying by whatever drives into them, then they settle where they land (reset with the lot)
function drvConeTick(dt) { const C = DRV.cones; if (!C.length || !DRV.coneMesh) return; let dirty = false;
  const hitters = []; if (typeof TRK !== 'undefined' && TRK.root && TRK.root.visible) hitters.push([TRK.pos, TRK.vel, 2.3]); if (typeof BIKE !== 'undefined' && BIKE.root && BIKE.root.visible) hitters.push([BIKE.pos, BIKE.v, 1]);
  if (typeof player !== 'undefined') hitters.push([player.pos, player.vel, .5]); if (typeof VEH !== 'undefined') for (const V of VEH.list) if (V.root && V.root.visible) hitters.push([V.pos, V.vel, 1.7]);
  for (const c of C) { for (const [p, v, r] of hitters) { const dx = c.p.x - p.x, dz = c.p.z - p.z, d = Math.hypot(dx, dz), sp = Math.hypot(v.x, v.z); if (d > r + .35 || Math.abs(p.y - c.p.y) > 3 || sp < 1.5) continue;
      const k = Math.max(sp, 3); c.v.set(v.x * 1.05 + dx / (d || 1) * 2, 2 + k * .35, v.z * 1.05 + dz / (d || 1) * 2); c.w.set(rand(-8, 8), rand(-4, 4), rand(-8, 8)); if (!c.fly) DRV.stats.conesHit++; c.fly = true; c.p.y += .05;
      try { sfxSet('imp_plastic', Math.min(.6, .15 + sp * .02), 1.1, 1.3); } catch (e) {} }
    if (!c.fly) continue; dirty = true; c.v.y -= 24 * dt; c.p.addScaledVector(c.v, dt); c.e.x += c.w.x * dt; c.e.y += c.w.y * dt; c.e.z += c.w.z * dt;
    if (c.p.y <= c.y0) { c.p.y = c.y0; if (Math.abs(c.v.y) > 2.5) { c.v.y *= -.3; c.v.x *= .6; c.v.z *= .6; c.w.multiplyScalar(.5); } else { c.fly = false; c.v.set(0, 0, 0); const down = Math.abs(Math.cos(c.e.x) * Math.cos(c.e.z)) < .7; c.e.x = down ? Math.PI / 2 : 0; c.e.z = 0; c.p.y = c.y0 + (down ? .2 : 0); } } }
  if (dirty) drvConeDraw(); }
const _dvE = new THREE.Euler();
function drvConeDraw() { const m = DRV.coneMesh; DRV.cones.forEach((c, i) => { _dvE.set(c.e.x, c.e.y, c.e.z); _dvQ.setFromEuler(_dvE); _dvS.set(1, 1, 1); m.setMatrixAt(i, _dvM.compose(c.p, _dvQ, _dvS)); }); m.instanceMatrix.needsUpdate = true; }

// ---- THE LOT (?sb=drive): built once she is in, over the city; every piece in the bike's shared materials (BKM.body vertex colours + BKM.glow): no new programs
const DRVC = { DK: 0x221c30, SLAB: 0x2e2840, KC: 0x22f0ff, KP: 0xff3aa0, OR: 0xff6a2a, TY: 0x1a1620, DIRT: 0x6a4e3a };
function drvBuild() { DRV.built = true; ENEMY.on = false; try { enemyHide(); } catch (e) {} TIME.mode = 'DAY';
  const P = player, S = 240, T = 1.5, Y = groundUnder(P.pos.x, P.pos.z, P.pos.y + 1) + 120, C = new THREE.Vector3(P.pos.x, Y, P.pos.z), G = new THREE.Group(); G.name = 'drive lot'; G.userData.noLook = true;
  const body = [], glow = [], st = (x, z, w, h, d, y0 = Y, surf = 'metal') => STATIC.push({ min: new THREE.Vector3(C.x + x - w / 2, y0, C.z + z - d / 2), max: new THREE.Vector3(C.x + x + w / 2, y0 + h, C.z + z + d / 2), surf });
  /* the floor: the city ground's plating (the workshop pad's), one box */
  const tex = typeof GTEX !== 'undefined' && GTEX.plate ? GTEX.plate.clone() : null; if (tex) { tex.needsUpdate = true; tex.repeat.set(S / 6, S / 6); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; }
  const fl = new THREE.Mesh(new THREE.BoxGeometry(S, T, S), new THREE.MeshStandardMaterial({ color: 0xc4bed6, map: tex, roughness: .85, metalness: .1 })); fl.position.set(C.x, Y - T / 2, C.z); fl.receiveShadow = true; G.add(fl);
  STATIC.push({ min: new THREE.Vector3(C.x - S / 2, Y - T, C.z - S / 2), max: new THREE.Vector3(C.x + S / 2, Y, C.z + S / 2), surf: 'metal' });
  const B = (w, h, d, x, y, z, hex, L = body, ry = 0) => L.push(bkBox(w, h, d, C.x + x, Y + y, C.z + z, hex, 0, ry, 0));
  /* the walls: 2.6 m, a neon rail on top, painted lane dashes round the edge */
  const gapE = typeof RD !== 'undefined' && RD.drive, gH = 8;   /* (12z_roads, build 2494) the ROAD KIT TEST TRACK switch on: a 16 m GAP in the east wall at the lot's centre z, where the track's spur comes in */
  for (const [x, z, w, d] of [[0, S / 2, S, 1.2], [0, -S / 2, S, 1.2], ...(gapE ? [[S / 2, -(S / 2 + gH) / 2, 1.2, S / 2 - gH], [S / 2, (S / 2 + gH) / 2, 1.2, S / 2 - gH]] : [[S / 2, 0, 1.2, S]]), [-S / 2, 0, 1.2, S]]) { B(w, 2.6, d, x, 1.3, z, DRVC.DK); B(w + .01, .12, d + .01, x, 2.62, z, DRVC.KC, glow); B(w + .01, .08, d + .01, x, 1.2, z, DRVC.KP, glow); st(x, z, w, 2.6, d); }   /* 2.6 m: the truck's wall probes ride ~1.8 m up */
  { const w = S / 2 - .6, X = C.x, Z = C.z, o = { gap: [12, 34], len: [4, 13], deep: [.8, 2.6], h: .34, stones: 6 }; for (const [L, seed] of [[gapE ? [[X + w, Z - gH, Y], [X + w, Z - w, Y], [X - w, Z - w, Y], [X - w, Z + w, Y], [X + w, Z + w, Y], [X + w, Z + gH, Y]] : edgBox(X - w, Z - w, X + w, Z + w, Y), 5]]) { const g = edgDriftGeo(L, { ...o, seed }); if (g) body.push(g); } }   /* (12zzzzzz_edges) dirt blown against the walls, in heaps with gaps: no ruler line round the lot */
  for (let i = -110; i <= 110; i += 8) { B(4, .02, .3, i, .012, -S / 2 + 4, 0x8a84a0); B(4, .02, .3, i, .012, S / 2 - 4, 0x8a84a0); }
  /* painted lines: a centre dash down the start straight, the slalom lane edges, a box round the islands' side */
  for (let z = -100; z < 60; z += 6) B(.25, .02, 3, 0, .012, z, 0xe8e4f2); for (const x of [-9, 9]) B(.2, .02, 170, x, .012, -15, 0x9a94b0);
  for (const [x, z, w, d] of [[45, 0, 40, 50], [85, 70, 40, 50]]) { B(w, .02, .25, x, .012, z - d / 2, 0xffd04a); B(w, .02, .25, x, .012, z + d / 2, 0xffd04a); B(.25, .02, d, x - w / 2, .012, z, 0xffd04a); B(.25, .02, d, x + w / 2, .012, z, 0xffd04a); }
  /* (2508) THE WAY TO THE TRACK (when the road kit's test track is on): cyan floor chevrons from the start to the east-wall gap + a TRACK sign over it */
  if (typeof RD !== 'undefined' && RD.drive) { const a = [16, -78], b = [S / 2 - 10, 0], dx = b[0] - a[0], dz = b[1] - a[1], Ln = Math.hypot(dx, dz), ry = Math.atan2(dx, dz);
    void Ln; void ry;   /* (2552: the floor chevrons are gone -- the start line sits at the gap now) */
    try { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128; const x = cv.getContext('2d'); x.fillStyle = '#120e22'; x.fillRect(0, 0, 512, 128); x.strokeStyle = '#36f4ff'; x.lineWidth = 6; x.strokeRect(5, 5, 502, 118); x.fillStyle = '#c8fbff'; x.font = '800 70px ui-monospace,Menlo,monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('TRACK  >', 256, 68);
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const sg = new THREE.Mesh(new THREE.PlaneGeometry(10, 2.5), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })), sx = S / 2 - 14, sz = -12, sry = Math.atan2(0 - sx, -86 - sz); sg.position.set(C.x + sx, Y + 6.5, C.z + sz); sg.rotation.y = sry; G.add(sg);   /* facing the start line (one-sided: never mirrored) */
      body.push(bkBox(10.2, 2.7, .12, C.x + sx - Math.sin(sry) * .08, Y + 6.5, C.z + sz - Math.cos(sry) * .08, DRVC.DK, 0, sry, 0));
      body.push(bkBox(.3, 5.4, .3, C.x + sx, Y + 2.7, C.z + sz, DRVC.DK)); } catch (e) {} }
  /* the start line + grid boxes */ for (let i = 0; i < 12; i++) B(1.2, .02, 1.2, -6.6 + i * 1.2, .013, -88, i % 2 ? 0xe8e4f2 : 0x1a1622);
  /* PILLARS: the hairpin post (north) + the drift circle's centre post (south-east), a neon band each */
  for (const [x, z, w, h] of [[0, 72, 4, 8], [70, -70, 1.6, 5]]) { B(w, h, w, x, h / 2, z, DRVC.DK); B(w + .05, .3, w + .05, x, h * .55, z, DRVC.KP, glow); B(w + .05, .12, w + .05, x, h - .1, z, DRVC.KC, glow); st(x, z, w, h, w); }
  /* ISLANDS: low kerbed slabs (.22 m: the wheels ride over, the bike steps up): cyan / magenta kerb blocks round the rim */
  for (const [x, z, w, d] of [[45, 0, 30, 40], [85, 70, 30, 40]]) { B(w, .22, d, x, .11, z, DRVC.SLAB); st(x, z, w, .22, d); { const g = edgDriftGeo(edgBox(C.x + x - w / 2, C.z + z - d / 2, C.x + x + w / 2, C.z + z + d / 2, Y), { gap: [6, 20], len: [2, 6], deep: [.5, 1.3], h: .2, side: -1, seed: x }); if (g) body.push(g); }
    for (const side of [-1, 1]) { for (let u = -w / 2 + 1; u < w / 2; u += 2) B(1.96, .26, .6, x + u, .13, z + side * (d / 2 - .3), (Math.round(u) / 2) % 2 ? DRVC.KC : DRVC.KP, glow); for (let u = -d / 2 + 1; u < d / 2; u += 2) B(.6, .26, 1.96, x + side * (w / 2 - .3), .13, z + u, (Math.round(u) / 2) % 2 ? DRVC.KC : DRVC.KP, glow); } }
  /* THE DIRT patch (north-west): a vertex-coloured mottled sheet, mud puddles, tyre walls on its open side */
  { const dx0 = -75, dz0 = 40, dw = 50, dd = 80, gD = new THREE.PlaneGeometry(dw, dd, 50, 80); gD.rotateX(-Math.PI / 2); const pa = gD.attributes.position;
    for (let i = 0; i < pa.count; i++) pa.setY(i, .03 + (Math.sin(pa.getX(i) * 1.3) * Math.cos(pa.getZ(i) * 1.1) + 1) * .012); edgRag(gD, dw, dd); gD.translate(C.x + dx0, Y, C.z + dz0); gD.computeVertexNormals(); bkCol(gD, DRVC.DIRT);
    const ca = gD.attributes.color; for (let i = 0; i < ca.count; i++) { const n = (Math.sin(i * 12.9898) * 43758.5453) % 1, k = .78 + Math.abs(n) * .4; ca.setXYZ(i, ca.getX(i) * k, ca.getY(i) * k, ca.getZ(i) * k); } body.push(gD);
    DRV.patches.push({ t: 'dirt', x: C.x + dx0, z: C.z + dz0, w: dw, d: dd });
    for (let z = dz0 - dd / 2 + 3; z < dz0 + dd / 2 - 3; z += 1.3) { if (Math.abs(z - 20) < 6 || Math.abs(z - 62) < 6) continue; const tg = new THREE.CylinderGeometry(.62, .62, .8, 10); tg.translate(C.x + dx0 + dw / 2 + .7, Y + .4, C.z + z); body.push(bkCol(tg, DRVC.TY)); const tb = new THREE.CylinderGeometry(.64, .64, .1, 10); tb.translate(C.x + dx0 + dw / 2 + .7, Y + .55, C.z + z); glow.push(bkCol(tb, DRVC.KP)); st(dx0 + dw / 2 + .7, z, 1.24, .8, 1.24); }
    for (const [x, z, rx, rz] of [[-82, 30, 6, 4], [-66, 58, 5, 3.5], [-88, 66, 4, 3], [-70, 12, 4.5, 3]]) drvPuddle(G, C, x, z, rx, rz, .045, true); }
  /* TARMAC puddles */ for (const [x, z, rx, rz] of [[-28, -40, 7, 4], [-34, -12, 5, 5], [40, 42, 6, 3], [10, 20, 4, 6]]) drvPuddle(G, C, x, z, rx, rz, .02, false);
  drvRamps(C, body, glow);   /* (pass 1) the jumps + bumps (drvH: the ground everyone reads) */
  /* CONES: the slalom (the start straight), gates by the islands, the drift circle's ring */
  const cones = []; for (let i = 0; i < 8; i++) cones.push([i % 2 ? 4 : -4, -70 + i * 12]); for (const [x, z] of [[25, -24], [25, 24], [65, 24], [65, -24], [62, 46], [62, 94], [108, 94], [108, 46]]) cones.push([x, z]);
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; cones.push([70 + Math.sin(a) * 14, -70 + Math.cos(a) * 14]); } for (const [x, z] of [[-6, 64], [6, 64], [-6, 80], [6, 80]]) cones.push([x, z]);
  { const cg = mergeGeometries([bkCol(new THREE.CylinderGeometry(.05, .27, .7, 10).translate(0, .38, 0), DRVC.OR), bkCol(new THREE.CylinderGeometry(.19, .23, .12, 10).translate(0, .3, 0), 0xf2eefa), bkBox(.62, .05, .62, 0, .025, 0, DRVC.DK)]);
    const m = DRV.coneMesh = new THREE.InstancedMesh(cg, BKM.body, cones.length); m.frustumCulled = false; m.castShadow = true; m.userData.noLook = true; m.name = 'drive cones'; G.add(m);
    DRV.cones = cones.map(([x, z]) => ({ p: new THREE.Vector3(C.x + x, Y, C.z + z), y0: Y, v: new THREE.Vector3(), w: new THREE.Vector3(), e: new THREE.Vector3(), fly: false, home: [C.x + x, C.z + z] })); drvConeDraw(); }
  const mb = new THREE.Mesh(mergeGeometries(body), BKM.body); mb.receiveShadow = true; mb.castShadow = true; G.add(mb); const mg = new THREE.Mesh(mergeGeometries(glow), BKM.glow); G.add(mg); body.forEach(q => q.dispose()); glow.forEach(q => q.dispose());
  scene.add(G); DRV.lot = { G, C, Y, S, home: new THREE.Vector3(C.x, Y + .2, C.z - 95) };
  if (typeof RD !== 'undefined' && RD.drive) { const gx = S / 2 - 20; DRV.lot.home.set(C.x + gx - 9, Y + .2, C.z); DRVPARK.truck = [gx, -6]; DRVPARK.rambler = [gx, 0]; DRVPARK.buggy = [gx, 11]; DRVPARK.bike = [gx, 6]; DRVPARK.yaw = Math.PI / 2; }   /* (12z_roads, 2532, Colin: 'I can't find the track') the ROAD KIT TEST TRACK on: her start + the cars just inside the east gap, facing out onto the lap's pit straight */
  P.pos.copy(DRV.lot.home); P.vel.set(0, 0, 0); P.yaw = DRVPARK.yaw || 0; try { camYaw = DRVPARK.yaw || 0; } catch (e) {} P.safe = P.pos.clone(); P.grounded = true;
  drvParkAll(); try { lootToast('DRIVE LOT: TRUCK ON THE LEFT, BIKE ON THE RIGHT -- SHIFT / LB / DRIFT = HANDBRAKE', 0x7fe8ff); } catch (e) {}
  DRV.draws = 3 + G.children.length; DRV.tris = 0; G.traverse(o => { if (o.geometry) { const n = (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; DRV.tris += o.isInstancedMesh ? n * o.count : n; } }); DRV.tris = Math.round(DRV.tris);
  try { for (const o of G.children) if (typeof pickWarm === 'function') pickWarm(o); } catch (e) {} }
const DRVPM = { mat: null, mud: null };   /* the puddles: near-mirrors of the sky (a metal takes its reflection's tint from its colour: a light tint, the mud's brown) */
function drvPuddle(G, C, x, z, rx, rz, y, mud) { if (!DRVPM.mat) { DRVPM.mat = new THREE.MeshStandardMaterial({ color: 0xa4a6d4, roughness: .04, metalness: 1, envMapIntensity: 1.25 }); DRVPM.mud = new THREE.MeshStandardMaterial({ color: 0x8c7464, roughness: .1, metalness: 1, envMapIntensity: 1 }); }
  const g = new THREE.CircleGeometry(1, 28); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, mud ? DRVPM.mud : DRVPM.mat); m.scale.set(rx, 1, rz); m.position.set(C.x + x, C.y + y, C.z + z); m.receiveShadow = true; m.userData.noLook = true; G.add(m);
  DRV.patches.push({ t: 'wet', x: C.x + x, z: C.z + z, rx: rx * .92, rz: rz * .92, mud }); }
/* park the truck + the bike at the start (and back there if one falls off the lot) */
/* (2508, Colin: 'no vehicle and no roads, just a flat open area') THE START LINE, 9 m in front of her: the buggy, the truck, the bike -- each parked ONCE it exists (drvParkTick: the truck
   places itself on its first frame, the bike builds when the city's loader is done), and again on a reset / a fall */
const DRVPARK = { rambler: [-4, -76], buggy: [-4, -86], truck: [-13, -86], bike: [5, -86] };
function drvParkTruck(L) { try { if (typeof TRK !== 'undefined' && TRK.on) { if (!TRK.root) tkModel(); TRK.root.visible = true; tkPlace(new THREE.Vector3(L.C.x + DRVPARK.truck[0], L.Y, L.C.z + DRVPARK.truck[1]), DRVPARK.yaw || 0); } } catch (e) { console.warn('drive truck', e); } }
function drvParkAll() { const L = DRV.lot; if (!L) return; if (typeof vehParkLot === 'function') vehParkLot(L); drvParkTruck(L);
  try { const Bk = typeof BIKE !== 'undefined' ? BIKE : null; if (Bk && Bk.root) { for (const d of Bk.decoys) { d.root.visible = false; scene.remove(d.root); } Bk.decoys = []; if (Bk.ride) bikeOff(false); Bk.root.visible = true; Bk.pos.set(L.C.x + DRVPARK.bike[0], L.Y, L.C.z + DRVPARK.bike[1]); Bk.yaw = Bk.camYaw = DRVPARK.yaw || 0; Bk.v.set(0, 0, 0); Bk.speed = 0; Bk.air = false; Bk.camSnap = true; } } catch (e) { console.warn('drive bike', e); } }
function drvKeep() { const L = DRV.lot; if (!L) return; const P = player;
  if (typeof VEH !== 'undefined') for (const V of VEH.list) if (V.root && V.pos.y < L.Y - 30) { if (V.ride) vehOff(V, P); vehParkLot(L); P.pos.copy(L.home); }
  if (P.pos.y < L.Y - 30 && !drvRiding()) { P.pos.copy(L.home); P.vel.set(0, 0, 0); P.safe = P.pos.clone(); }
  if (typeof TRK !== 'undefined' && TRK.root && TRK.pos.y < L.Y - 30) { const r = TRK.ride; if (r) tkOff(P, false); drvParkTruck(L); P.pos.copy(L.home); }
  if (typeof BIKE !== 'undefined' && BIKE.root && BIKE.pos.y < L.Y - 30) { if (BIKE.ride) bikeOff(false); BIKE.pos.set(L.C.x + DRVPARK.bike[0], L.Y, L.C.z + DRVPARK.bike[1]); BIKE.v.set(0, 0, 0); BIKE.speed = 0; BIKE.yaw = 0; P.pos.copy(L.home); } }
function drvParkTick() { const L = DRV.lot; if (!L) return; const K = DRV.pk || (DRV.pk = { t: false, b: false, n: 0 });
  if (!K.t && typeof TRK !== 'undefined' && TRK.built && TRK.root) { K.t = true; drvParkTruck(L); }
  if (!K.b && typeof BIKE !== 'undefined' && BIKE.built && BIKE.root) { K.b = true; drvParkAll(); } }
/* THE CHIP (top centre, sb=drive): is the lot built, is the track, which vehicles are here -- so he can tell on the phone */
function drvChip(dt) { DRV.chipT = (DRV.chipT || 0) - dt; if (DRV.chipT > 0) return; DRV.chipT = 1; let c = DRV.chip;
  if (!c) { c = DRV.chip = document.createElement('div'); c.id = 'drvChip'; c.style.cssText = 'position:fixed;left:50%;top:6px;transform:translateX(-50%);z-index:6;pointer-events:none;font:700 10px/1.3 ui-monospace,Menlo,monospace;letter-spacing:.06em;color:#c8fbff;background:rgba(12,10,28,.62);border:1px solid rgba(54,244,255,.6);border-radius:9px;padding:3px 9px;white-space:nowrap'; document.body.appendChild(c); }
  const L = DRV.lot, near = (p, r = 60) => p && L && Math.hypot(p.x - L.home.x, p.z - L.home.z) < r, v = [];
  if (typeof VEH !== 'undefined') for (const V of VEH.list) if (V.root.visible) v.push(V.name + (near(V.pos) ? '' : '*')); if (typeof TRK !== 'undefined' && TRK.root && TRK.root.visible) v.push('TRUCK' + (near(TRK.pos) ? '' : '*')); if (typeof BIKE !== 'undefined' && BIKE.root && BIKE.root.visible) v.push('BIKE' + (near(BIKE.pos) ? '' : '*'));
  const tr = typeof RD === 'undefined' ? 'NONE' : !RD.drive ? 'OFF' : RD.built ? 'EAST GAP >' : 'BUILDING';
  c.textContent = 'DRIVE LOT ' + (L ? 'OK' : '...') + ' | TRACK ' + tr + ' | VEHICLES ' + v.length + (v.length ? ': ' + v.join(' ') : '') + (v.some(x => x.endsWith('*')) ? ' (* = away)' : '');
  c.style.display = selecting ? 'none' : 'block'; }
function drvReset() { for (const c of DRV.cones) { c.p.set(c.home[0], c.y0, c.home[1]); c.v.set(0, 0, 0); c.e.set(0, 0, 0); c.fly = false; } if (DRV.coneMesh) drvConeDraw(); if (DRV.skid) { DRV.skN = 0; DRV.skHead = 0; DRV.skid.count = 0; } drvParkAll(); }

// ---- (pass 1) JUMPS + BUMPS: analytic surfaces in the lot (DRV.ramps: lot-local x / z, running along +z), read by EVERY ground lookup -- 03 groundUnder's jkH hook (her
// feet, the truck's wheels via floorBelow, cones, fx) and 05m bkGround's jkRampH (the bike) are chained to drvH. A row on the west side heading north: WHOOPS (5 rollers),
// a KICKER (a curved 1.9 m lip) over an 11 m gap to a LANDING; a TABLETOP by the start (south-east); three SPEED BUMPS across the east lane.
const DRVR = { prof: {
  whoops: (u, L) => .34 * (1 - Math.cos(u / L * 5 * 2 * Math.PI)) / 2,
  kicker: (u, L) => 1.9 * Math.pow(u / L, 1.5),
  landing: (u, L) => u < 1.6 ? u : 1.6 * (1 - (u - 1.6) / (L - 1.6)),
  table: (u, L) => u < 9 ? 1.5 * u / 9 : u < L - 9 ? 1.5 : 1.5 * (L - u) / 9,
  bump: (u, L) => .26 * Math.sin(u / L * Math.PI) } };
function drvH(x, z, y) { const R = DRV.ramps; if (!R || !R.length) return null; let best = null;
  for (const r of R) { if (x < r.x0 || x > r.x1 || z < r.z0 || z > r.z1) continue; const h = r.Y + r.f(z - r.z0, r.L); if (y !== undefined && h > y + .5) continue; if (best === null || h > best) best = h; } return best; }
{ const prevJ = typeof jkRampH === 'function' ? jkRampH : null, chain = (x, z, y) => { const a = prevJ ? prevJ(x, z, y) : null, b = drvH(x, z, y); return b === null ? a : (a === null || b > a ? b : a); };
  if (prevJ) jkRampH = chain; jkH = chain; }
function drvRamps(C, body, glow) { DRV.ramps = [];
  const add = (kind, x, z0, w, L, strip) => { const f = DRVR.prof[kind], r = { kind, f, L, Y: C.y, x0: C.x + x - w / 2, x1: C.x + x + w / 2, z0: C.z + z0, z1: C.z + z0 + L }; DRV.ramps.push(r);
    const n = Math.max(2, Math.ceil(L / .5)), pos = [], col = [], c0 = new THREE.Color(DRVC.SLAB), c1 = new THREE.Color(0x3a3450), quad = (a, b, c, d, cc) => { pos.push(...a, ...b, ...c, ...a, ...c, ...d); for (let k = 0; k < 6; k++) col.push(cc.r, cc.g, cc.b); };
    for (let i = 0; i < n; i++) { const u0 = i / n * L, u1 = (i + 1) / n * L, h0 = f(u0, L), h1 = f(u1, L), za = r.z0 + u0, zb = r.z0 + u1, cc = (Math.floor(u0 / 2) % 2) ? c0 : c1;
      quad([r.x0, C.y + h0, za], [r.x0, C.y + h1, zb], [r.x1, C.y + h1, zb], [r.x1, C.y + h0, za], cc);   /* the top (two-tone bands along it) */
      quad([r.x0, C.y, za], [r.x0, C.y, zb], [r.x0, C.y + h1, zb], [r.x0, C.y + h0, za], c1); quad([r.x1, C.y + h0, za], [r.x1, C.y + h1, zb], [r.x1, C.y, zb], [r.x1, C.y, za], c1);   /* the sides */
      if (strip) for (const sx of [r.x0 + .2, r.x1 - .2]) glow.push(bkBox(.22, .04, u1 - u0 + .02, sx, C.y + (h0 + h1) / 2 + .02, (za + zb) / 2, DRVC.KC, Math.atan2(h1 - h0, u1 - u0) * -1, 0, 0)); }
    const hE = f(L - 1e-3, L); if (hE > .3) { quad([r.x1, C.y, r.z1], [r.x1, C.y + hE, r.z1], [r.x0, C.y + hE, r.z1], [r.x0, C.y, r.z1], c1); glow.push(bkBox(w, .1, .25, C.x + x, C.y + hE - .05, r.z1 - .12, DRVC.KP)); }   /* the back face + a pink lip */
    const h0 = f(0, L); if (h0 > .3) quad([r.x0, C.y, r.z0], [r.x0, C.y + h0, r.z0], [r.x1, C.y + h0, r.z0], [r.x1, C.y, r.z0], c1);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.computeVertexNormals(); g.setIndex([...Array(pos.length / 3).keys()]); body.push(g); };   /* (a uv: the merge needs the box parts' attribute set) */
  add('whoops', -30, 12, 8, 26, true); add('kicker', -30, 48, 7, 9, true); add('landing', -30, 68, 9, 22, true); add('table', 30, -112, 8, 26, true);
  for (const z of [-54, -42, -30]) add('bump', 20, z, 10, 1.4, false); }

// ---- (pass 1) THE STEERING WHEEL turns (a spoke + a cyan top mark on the truck's wheel ring; her hands go round with it), THE BOOST KICK (the nose up, a shove,
// a FOV punch, a flame burst, a thump), the landing tally
const DRVW = { q: new THREE.Quaternion(), ax: new THREE.Vector3(0, Math.sin(1), Math.cos(1)), c: new THREE.Vector3(.48, .98, .36), base: null, spoke: false, fov0: 0, fovK: 0 };
function drvWheelTick(dt) { const T = typeof TRK !== 'undefined' ? TRK : null; if (!T || !T.wheelPt || !T.root) return; const sw = T.wheelPt;
  if (!DRVW.spoke) { DRVW.spoke = true; const m = sw.material; sw.add(new THREE.Mesh(new THREE.BoxGeometry(.36, .035, .03), m)); sw.add(new THREE.Mesh(bkBox(.06, .05, .045, 0, .19, 0, DRVC.KC), BKM.glow)); }
  if (!DRVW.base && T.gripL) DRVW.base = T.gripL.map(v => v.clone());
  const a = DRV.on && T.ride ? (T._wd !== undefined && T.drift ? T._wd / Math.max(.1, DRV.steerMax) : T._stV || 0) * DRV.swTurn : 0;   /* (as 12zv vehWheelTurn: never the stick again, it is eaten by now) */ sw.rotation.z += (a - sw.rotation.z) * Math.min(1, 14 * dt);
  if (DRVW.base) { DRVW.q.setFromAxisAngle(DRVW.ax, clamp(sw.rotation.z, -1.3, 1.3)); for (let i = 0; i < 2; i++) T.gripL[i].copy(DRVW.base[i]).sub(DRVW.c).applyQuaternion(DRVW.q).add(DRVW.c); } }
function drvBoostTick(dt) { const T = typeof TRK !== 'undefined' ? TRK : null; if (!T || !T.root) return; const on = !!(T.ride && T.boosting);
  if (on && !DRVW.wasB && DRV.on) { DRV.stats.boosts++; T.pv += DRV.boostKick; const f = _dvA.set(Math.sin(T.yaw), 0, Math.cos(T.yaw)); T.vel.addScaledVector(f, DRV.boostPunch); DRVW.fovK = 1;
    try { shake = Math.max(shake, .18 * DRV.shakeK); sfxSet('launch', .55, .8, .95); sfxSet('boom', .25, 1.4, 1.6); } catch (e) {}
    carExhaust(T, 6 * DRV.boostFx); }
  if (on && DRV.boostFx > 0) carExhaust(T, .8 * DRV.boostFx);
  DRVW.wasB = on; DRVW.fovK = Math.max(0, DRVW.fovK - dt * (on ? .6 : 2.2)); if (on) DRVW.fovK = Math.max(DRVW.fovK, .45);
  /* air: the longest hang + the landings; IN THE AIR it levels itself (DRV.airLevel: no nose-dive off a lip) and the stick pitches it (DRV.airPitch: forward = the nose down, back = up) */
  const air = T.wheels.every(w => !w.hit); if (air && T.ride && DRV.on && !AIRF.on) { const I = tkInput(), th = I.thr; T.pv += (-T.pitch * DRV.airLevel - T.pv * .9) * dt * 2 - th * DRV.airPitch * dt; T.rv += (-T.roll * DRV.airLevel - T.rv * .9) * dt * 2 + I.steer * DRV.airRoll * dt; }   /* (2513) the stick rolls it too */
  /* STUCK on its nose / side (grounded, slow, tipped): a righting push after .6 s (DRV.selfRight) */
  if (!air && DRV.on && !rfLoose(T) && Math.hypot(T.vel.x, T.vel.z) < 4 && (Math.abs(T.pitch) > .45 || Math.abs(T.roll) > .5)) { T._stuck = (T._stuck || 0) + dt; if (T._stuck > .6) { T.pv += -Math.sign(T.pitch) * Math.min(1, Math.abs(T.pitch)) * DRV.selfRight * dt; T.rv += -Math.sign(T.roll) * Math.min(1, Math.abs(T.roll)) * DRV.selfRight * dt; if (T.vel.y < 1.5) T.vel.y += 6 * dt; } } else T._stuck = 0; if (air) { T._airT = (T._airT || 0) + dt; } else { if ((T._airT || 0) > .35) { DRV.stats.jumps++; DRV.stats.maxAir = Math.max(DRV.stats.maxAir, +T._airT.toFixed(2)); } T._airT = 0; } }
/* the FOV punch rides on top of whatever the camera had (put back when it ends) */
if (typeof truckPost === 'function') truckPost = (f => function (cam, P, dt) { const r = f.apply(this, arguments); try { const k = DRV.on && TRK.ride ? DRVW.fovK : 0;
  if (k > .001) { if (!DRVW.fov0) DRVW.fov0 = cam.fov; cam.fov = DRVW.fov0 + DRV.boostFov * k; cam.updateProjectionMatrix(); } else if (DRVW.fov0) { cam.fov = DRVW.fov0; DRVW.fov0 = 0; cam.updateProjectionMatrix(); } } catch (e) {} return r; })(truckPost);

update = (up => function (dt) { const r = up.apply(this, arguments);
  try { if (DRV.sb && !DRV.built && model && !selecting && !document.getElementById('load')) drvBuild(); drvInput(dt); drvBtnTick(); if (DRV.sb) { drvParkTick(); drvChip(Math.min(dt, .1)); } try { drvCarFire(Math.min(dt, .05)); } catch (e) {} if (!selecting) { drvVehTick(Math.min(dt, .05)); drvConeTick(Math.min(dt, .05)); drvWheelTick(Math.min(dt, .05)); drvBoostTick(Math.min(dt, .05)); { const T = ctrRide(); if (T) ctrFx(T); } if (DRV.lot) drvKeep(); } }
  catch (e) { if (DRV.err++ < 3) console.warn('drive', e); } return r; })(update);

/* (2552) A PROBE: drive a car in fixed 1/60 s steps with no frames drawn, the real physics + the road's walls: fn(T, i) -> [x, y] (the left stick) or null to stop; each step -> rec(T, touched) */
function drvSim(who, n, fn, rec) { const T = who === 'truck' ? TRK : VEH.byId[who], dt = 1 / 60, was = T.ride; T.ride = true; DRV.simT = (DRV.simT || performance.now()) + 1000; let hits = 0; const hb0 = [DRV.hb, DRV.hbAmt];
  try { for (let i = 0; i < n; i++) { DRV.simT += dt * 1000; const m = fn(T, i); if (!m) break; DRV.hbAmt = m[2] || 0; DRV.hb = DRV.hbAmt > .04; if (who === 'truck') T.dbg = m; else VEH.dbg = m; T.wallN = 0; const I = who === 'truck' ? tkInput() : vehInput(T);
      if (who === 'truck') { tkPhys(dt, I); const x = T.pos.x, z = T.pos.z; if (typeof rdWalls === 'function') rdWalls(); if (Math.hypot(T.pos.x - x, T.pos.z - z) > 1e-6) T.wallN++; } else { vehPhys(T, dt, I); if (vehRoadWall(T)) T.wallN++; }
      if (T.wallN) hits++; if (rec) rec(T, T.wallN > 0); } }
  finally { T.ride = was; T.dbg = null; VEH.dbg = null; DRV.simT = 0; T._stT = 0; DRV.hb = hb0[0]; DRV.hbAmt = hb0[1]; } return hits; }
setTimeout(() => { if (window.JAX) window.JAX.drive = { DRV, bar: () => ({ RDCB, RD, at: rdBarAt, rel: rdRelAt, terr: rdTerrAt, slope: rdRelSlope, pen: rdRelPen, floor: floorBelow, solid: solidAt, solidP: rdSolidP, STATIC }), surf: drvSurf, reset: drvReset, park: drvParkAll, hb: v => { DRV.hbTouch = !!v; }, stick: v => { DRV.dbgStick = +v || 0; }, orbit: v => { DRVCAM.off += +v || 0; DRVCAM.offT = 1.2; }, fire: v => { DRVCAM.dbgFire = !!v; }, cam: DRVCAM, sim: drvSim, arcR: drvArcR, input: drvInput };
  if (typeof perfRow !== 'function') return;
  { const b = document.createElement('button'), lb = () => b.textContent = 'DRIVE: ' + (DRV.on ? 'FUN ON (tyres let go past ' + DRV.latG.toFixed(2) + ' g: slides + catches, wet / dirt grip, skids, splashes)' : 'FUN OFF (the old grip)'); lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); DRV.on = !DRV.on; try { localStorage.setItem('jax.drvfun', DRV.on ? 'ON' : 'OFF'); } catch (er) {} lb(); }); perfRow('VEHICLES', b); }
  { const b = document.createElement('button'), lb = () => b.textContent = 'DRIFT HANDBRAKE: ' + (DRV.hbOn ? 'ON (SHIFT / pad LB / the DRIFT hex while riding)' : 'OFF'); lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); DRV.hbOn = !DRV.hbOn; try { localStorage.setItem('jax.drvhb', DRV.hbOn ? 'ON' : 'OFF'); } catch (er) {} lb(); }); perfRow('VEHICLES', b); }
  { const b = document.createElement('button'), lb = () => b.textContent = 'E-BRAKE: ' + (DRV.ebWhip ? 'WHIP (the back swings round, the corner gets tighter)' : 'OLD (all four slide: it runs wide)'); lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); DRV.ebWhip = !DRV.ebWhip; try { localStorage.setItem('jax.ebwhip', DRV.ebWhip ? 'ON' : 'OFF'); } catch (er) {} lb(); }); perfRow('VEHICLES', b); }
  { const b = document.createElement('button'), lb = () => b.textContent = 'DRIFT HOLD: ' + (DRV.driftHold ? 'ON (a slide / handbrake + throttle + steer = a held drift at DRIFT ANGLE; steer out / lift = catch)' : 'OFF (slides only)'); lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); DRV.driftHold = !DRV.driftHold; try { localStorage.setItem('jax.drvhold', DRV.driftHold ? 'ON' : 'OFF'); } catch (er) {} lb(); }); perfRow('VEHICLES', b); }
  { const b = document.createElement('button'), lb = () => b.textContent = 'CAR STEER: ' + (DRV.steerMode === 'CAMERA' ? 'CAMERA (left stick = the way to go, from the camera: the car turns to it)' : 'CLASSIC (left stick = throttle + the wheel)'); lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); DRV.steerMode = DRV.steerMode === 'CAMERA' ? 'CLASSIC' : 'CAMERA'; try { localStorage.setItem('jax.carsteer2', DRV.steerMode); } catch (er) {} lb(); }); perfRow('VEHICLES', b); }
  if (typeof RDCB !== 'undefined') { const b = document.createElement('button'), lb = () => b.textContent = 'BARRIERS: ' + (RDCB.on ? 'BOUNCE + LAUNCH (jump over them, never stuck)' : 'OLD (as 2646)'); lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); RDCB.on = !RDCB.on; try { localStorage.setItem('jax.rdbar', RDCB.on ? 'ON' : 'OFF'); } catch (er) {} lb(); }); perfRow('VEHICLES', b); }
  { const b = document.createElement('button'), lb = () => b.textContent = 'E-BRAKE: ' + (DRV.ebProg ? 'BUILDS UP (a touch = tighter, held = the full whip)' : 'INSTANT (as 2646)'); lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); DRV.ebProg = !DRV.ebProg; try { localStorage.setItem('jax.ebprog', DRV.ebProg ? 'ON' : 'OFF'); } catch (er) {} lb(); }); perfRow('VEHICLES', b); }
  { const b = document.createElement('button'), lb = () => b.textContent = 'CARS: SHARP TURNS: ' + (!DRV.sharp ? 'OFF' : DRV.sharpAll ? 'ALWAYS (as 2653)' : 'SLOW ONLY (at speed the e-brake makes the corner)'); lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (!DRV.sharp) { DRV.sharp = true; DRV.sharpAll = false; } else if (!DRV.sharpAll) DRV.sharpAll = true; else { DRV.sharp = DRV.sharpAll = false; } try { localStorage.setItem('jax.drvsharp', !DRV.sharp ? 'OFF' : DRV.sharpAll ? 'ALL' : 'SLOW'); } catch (er) {} lb(); }); perfRow('VEHICLES', b); }
  { const b = document.createElement('button'), lb = () => b.textContent = 'CAR GAS: ' + (DRV.gasMode === 'THUMB' ? 'EITHER THUMB (right held = gas, left stick up = gas too)' : 'LEFT STICK ONLY (up = gas)'); lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); DRV.gasMode = DRV.gasMode === 'THUMB' ? 'STICK' : 'THUMB'; try { localStorage.setItem('jax.cargas2', DRV.gasMode); } catch (er) {} lb(); }); perfRow('VEHICLES', b); }
  for (const [k, lab] of [['arc', 'ARCADE TURN (tight, bites at once; off = the 2543 cap)'], ['planted', 'PLANTED GRIP (corners turn: no slide without the handbrake)'], ['driftAuto', 'DRIFT FROM A SLIDE (off = handbrake only)'], ['stickOn', 'RIGHT STICK DOWN = HANDBRAKE (truck + buggy)'], ['accCurve', 'ACCEL CURVE (speed builds, a higher top)'], ['slideIn', 'SLIDE TACKLE INTO A CAR = GET IN']]) { const b = document.createElement('button'), lb = () => b.textContent = lab + ': ' + (DRV[k] ? 'ON' : 'OFF'); lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); DRV[k] = !DRV[k]; lb(); }); perfRow('VEHICLES', b); }
  { const b = document.createElement('button'); b.textContent = 'DRIVE LOT: RESET (cones up, skids cleared, vehicles to the start)'; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); drvReset(); }); perfRow('VEHICLES', b); }
  const f2 = v => v.toFixed(2);
  for (const [lbl, k, st, lo, hi] of [['TURN: TIGHTEST CIRCLE (m, truck)', 'arcR', .25, 2, 15], ['TURN: SIDE PULL AT SPEED (m/s2, truck)', 'arcA', 1, 8, 80], ['TURN: OFF THE GAS x RADIUS', 'arcLift', .02, .5, 1], ['TURN: BRAKING x RADIUS', 'arcBrake', .02, .4, 1], ['TURN: BITE SPEED', 'arcBite', 1, 3, 40], ['TURN: STICK CURVE', 'arcExpo', .05, 1, 2.5], ['TURN: BODY LEAN LIMIT', 'arcRoll', 1, 4, 40],
    ['STEERING CALM (0 = twitchy, 2 = lazy)', 'calm', .1, 0, 2], ['SHARP TURNS: FULL LOCK AT STICK', 'sharpAt', .05, .5, 1], ['SHARP TURNS: FULL LOCK RADIUS x', 'sharpR', .05, .4, 1], ['E-BRAKE: SECONDS TO FULL', 'ebRamp', .1, .1, 3], ['E-BRAKE: CORNER TIGHTER x', 'ebTurn', .05, .8, 3], ['E-BRAKE: TAIL OUT (rad)', 'ebAng', .05, .1, 1.2], ['E-BRAKE: WHIP SPEED', 'ebK', .5, 1, 16], ['E-BRAKE: SLOWS BY (m/s2)', 'ebBrake', .5, 0, 20], ['E-BRAKE LET GO, GAS HELD: SLIDE TURNS x', 'ebHold', .05, .5, 2], ['DRIFT TYRE GRIP (g, handbrake)', 'latG', .05, .3, 3], ['DRIVE HANDBRAKE GRIP x', 'hbGrip', .02, .05, 1], ['DRIVE HANDBRAKE YAW', 'hbYaw', .1, 0, 5], ['DRIVE SELF-ALIGN', 'align', .1, 0, 8],
    ['DRIVE POWER-SLIDE YAW', 'powerYaw', .1, 0, 4], ['DRIVE SLIDE SCRUB', 'scrub', .05, 0, 3], ['DRIVE SLIDE BODY ROLL', 'slideRoll', .05, 0, 2], ['DRIVE WET GRIP x (truck)', 'wetG', .02, .1, 1], ['DRIVE DIRT GRIP x (truck)', 'dirtG', .02, .1, 1],
    ['DRIFT ANGLE (rad)', 'driftAng', .05, .1, 1.3], ['DRIFT ANGLE HOLD', 'driftK', .25, 0, 12], ['DRIFT FROM (slip rad)', 'driftIn', .02, .05, 1], ['DRIFT GRIP x', 'driftGrip', .02, .3, 1.5], ['DRIFT SCRUB x', 'driftScrub', .05, 0, 2], ['DRIFT LET-GO (s)', 'driftLet', .05, .05, 1.5],
    ['STEER SPEED', 'steerRate', .5, 1, 30], ['STEER SLOWER AT SPEED', 'steerFall', .05, 0, .9], ['STEER LOCK (rad)', 'steerMax', .02, .2, .9], ['STEERING WHEEL TURN (rad)', 'swTurn', .1, 0, 4],
    ['BOOST KICK (nose up)', 'boostKick', .05, 0, 3], ['BOOST SHOVE (m/s)', 'boostPunch', .25, 0, 10], ['BOOST FOV PUNCH (deg)', 'boostFov', .5, 0, 25], ['BOOST FLAMES x', 'boostFx', .1, 0, 3], ['AIR SELF-LEVEL', 'airLevel', .1, 0, 8], ['AIR PITCH (stick)', 'airPitch', .25, 0, 8], ['SELF-RIGHT (stuck)', 'selfRight', .5, 0, 20], ['AIR ROLL (stick, truck)', 'airRoll', .25, 0, 8], ['RIGHT-STICK HANDBRAKE x (light)', 'stickHB', .05, 0, 1], ['ACCEL KEPT AT TOP SPEED', 'accLow', .05, 0, 1], ['HOP PRELOAD (s)', 'hopPre', .02, 0, .4], ['HOP PRELOAD SINK (m/s)', 'hopSink', .25, 0, 8], ['PLANTED: CORNER AT x THE GRIP', 'yawGrip', .02, .5, 1.5], ['ROAD DAMP GRIP x', 'dampG', .02, .3, 1], ['CAMERA STEER SPAN (rad = full lock)', 'camSpan', .05, .15, 1.5], ['CAMERA STEER: BEHIND FROM (rad)', 'camBack', .05, 1.4, 3], ['TYRE SQUASH (truck)', 'squash', .02, 0, .4], ['BOOST CAM PUSH (truck, m)', 'boostCam', .1, 0, 6], ['SCREEN SHAKE x (truck, 0 = none)', 'shakeK', .1, 0, 2],
    ['DRIVE WET GRIP x (bike)', 'bikeWet', .02, .1, 1], ['DRIVE DIRT GRIP x (bike)', 'bikeDirt', .02, .1, 1], ['DRIVE SKID FROM (m/s sideways)', 'skidV', .1, .3, 8], ['DRIVE TYRE SMOKE x', 'smoke', .1, 0, 3], ['DRIVE SPRAY x', 'spray', .1, 0, 3]])
    perfStep(lbl, () => DRV[k], v => { DRV[k] = v; drvSave(); }, st, lo, hi, f2, 'VEHICLES'); }, 0);
