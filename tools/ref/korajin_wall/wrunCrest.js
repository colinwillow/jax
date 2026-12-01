const CRST = { on: 1, clear: .7, give: 2.2, inward: 4.5, over: .55, lipT: 380, maxT: 1.6, stat: { crests: 0, lip: 0, refused: 0 },
  swipeK: 1.35, swipeIn: 1.3,     /* his (Nov 18): the SWIPE crest launches ~35% higher + carries 30% more over the lip, room for a nice slam; the TAP pop is unchanged */
  // SPEED DECIDES THE LIP (his, Nov 18: "with enough speed he should just run up OVER the lip without grabbing"): when an up run's hands pass the
  // top, his climbing speed against `runK` x his CATCH speed (R.vyIn, the run's own speed curve; `runMin` m/s floor) decides: at or over -> he
function wrunSwipe(dx, dy) { const p = player; if (!WRUN.on || !WRUN.swipe || WRUN.stick || p.knock || p.riding || p.wing || p.bar || p.ledge || p.mantle || p.vault || p.climb || p.zip || p.rope || mphBare()) return 0;
  if (p.wrun && p.wrun.kind !== 'slide') return 0;
  let W = p.wrun ? { b: p.wrun.b, nx: p.wrun.nx, nz: p.wrun.nz, d: p.r + WRUN.gap } : wrunFind(p.pos.x, p.pos.y, p.pos.z, p.r + WRUN.swipeReach, null);
  // m1757 (MEASURED in the Wall Park: the up-swipe only took from .7 m, ~0.1 s at a sprint, and by then the wall had eaten his speed -- every run-up
  // peaked at 2.1 m): an UP swipe at a wall AHEAD within `upReach` is REMEMBERED (`p.wrunQ`, `upQ` s) with his speed into it NOW, and the run-up
  // starts when he reaches the face (`wrunAuto`), with that speed
  if (!W && !p.wrun && -dy >= Math.abs(dx) * WRUN.upCone) { const F = wrunFind(p.pos.x, p.pos.y, p.pos.z, p.r + WRUN.upReach, null);
    if (F) { const into = -(p.vel.x * F.nx + p.vel.z * F.nz), S = stickWorld(); if (into > 1 || S.x * -F.nx + S.z * -F.nz > .5) { p.wrunQ = { until: performance.now() + WRUN.upQ * 1000, upV: Math.min(WRUN.upMax, Math.max(into, Math.hypot(p.vel.x, p.vel.z)) * WRUN.upK), b: F.b }; return 1; } } }
  if (!W) return 0;
  if (dy > Math.abs(dx) * 1.2) { if (p.wrun) { wrunEnd(1.2); return 1; } return 0; }     // DOWN: drop off the perch (on the ground it is still the strike)
  if (-dy >= Math.abs(dx) * WRUN.upCone) { const into = Math.max(0, -(p.vel.x * W.nx + p.vel.z * W.nz)); return wrunGo(W, 'up',     /* m1683 (his: "the horizontal wall run seems gone, it kept engaging only the vertical"): a thumb flicks sideways AND up; UP must be clearly up (`upCone`), anything else is the side run */ 0, 0, Math.min(WRUN.upMax, Math.max(WRUN.upV, into * WRUN.upK))); }
  const h = flickH(dx, dy), mx = Math.sin(h), mz = Math.cos(h); return wrunGo(W, 'side', mx, mz); }
// m1767: THE WALL ON THE LEFT STICK (his redesign: *"instead of requiring the flick on the right stick it's entirely the locomotion stick and the
// velocity and trajectory. Jump at a wall and do nothing: he hits it and immediately skids down it, ready to jump off -- seamless. Keep holding up:
// he runs up it, if the velocity carries; let go at any point and he's back in the slide. Move the thumb right: a horizontal run along it, still
// slipping down -- gravity is always carrying you. Come at it at an angle, running along it, holding up or diagonal: a horizontal run. To run
// straight UP you have to hit it straight on."*) -- and the glitch he hit first: the old perch LET GO whenever the stick was pushed (`> .6`), and he
// was always pushing toward the wall as he jumped at it, so it let go, the wall's cool-down refused it, he fell, caught again: the stuck-falling
// flicker. Now: any touch of a tall face in the air catches him AT ONCE (`wrunCatch`), and every frame the stick picks the state (`wrunWant`):
//   at rest                          -> SLIDE (the perch: rising he flies on, then a hold, then the skid down)
//   toward the wall, came in HEAD-ON -> UP (once per catch, at the speed he hit it with: `upK`, floor `upMin`); its climb spent -> SLIDE
//   along the face (|tangent| > `sideK`), or toward it after an ANGLED approach -> SIDE, that way (an angled approach: the way he was going),
//                                       at the speed he carried along it (floor `sideMin`), sagging under `g`; `T` s of it, then SLIDE
//   away from the wall               -> let go
// A change of state re-faces him and re-ramps the pose (`wrunSet`). The tap is still the jump off, from any of them. The right flick is the
// strike again (`WRUN.stick` 0 = m1604's swipe).
function wrunCatch() { const p = player; if (p.grounded || p.vel.y < -WRUN.slideMaxFall) return 0;
  const W = wrunFind(p.pos.x, p.pos.y, p.pos.z, p.r + WRUN.slideReach, p.wrunCoolB && p.wrunCool > 0 ? p.wrunCoolB : null); if (!W) return 0;
  const into = -(p.vel.x * W.nx + p.vel.z * W.nz), hs = Math.hypot(p.vel.x, p.vel.z), al = p.vel.x * -W.nz + p.vel.z * W.nx; if (into < -.5) return 0;
  // UP-CHEVRON CATCH (his, Nov 19: "I've tried to run vertically up this wall run ~15 times. Every time I hit it perfectly I run to the SIDE"): the
function wrunCrest(dx, dy, tap) { const p = player; if (!CRST.on || !(-dy > Math.abs(dx) * .8)) return 0; const now = performance.now();
  let nx, nz, top, vy0, src, ga = MOVE.g; const g = MOVE.g;
  if (p.wrun && (p.wrun.kind === 'up' || p.wrun.arc === 'up')) { const R = p.wrun; nx = R.nx; nz = R.nz; top = R.b.maxy; vy0 = Math.max(0, p.vel.y); src = 'run'; if (R.aUp > 0) ga = Math.min(ga, R.aUp); }     /* m-wallmom: a run still climbing reaches v^2 / 2a on its OWN braking, not free-fall's */
  else if (p.crest && p.crest.run && p.crest.t < CRST.overT && !p.grounded) { const C = p.crest; nx = C.nx; nz = C.nz; top = C.top; vy0 = Math.max(0, p.vel.y); src = 'over'; }     /* RUN OVER: a swipe / tap just after still flips */
  else if (p.ledge && p.ledgeCatchT && now - p.ledgeCatchT < CRST.lipT && p.lastWrun && now - p.lastWrun.t < CRST.lipT + 250 && (p.lastWrun.kind === 'up' || p.lastWrun.arc === 'up')) { const L = p.ledge; nx = L.nx; nz = L.nz; top = L.y; vy0 = Math.max(0, p.lastWrun.vy); src = 'lip'; }
  else return 0;
  const rise = top - p.pos.y; if (rise > vy0 * vy0 / (2 * ga) + CRST.give) { CRST.stat.refused++; return 0; }     /* too far below the lip for what he has: no free launch */
  const gx = p.pos.x - nx * 1.2, gz = p.pos.z - nz * 1.2, gt = groundAt(gx, gz, top + 1, 2); if (!(gt > top - .35 && gt < top + .6)) { CRST.stat.refused++; return 0; }     /* a WALKABLE top just past the lip */
  if (src === 'run') wrunEnd(0); else if (src === 'lip') { ledgeDrop(0); p.ledge = null; }
  const kS = tap ? 1 : CRST.swipeK, vy = Math.max(vy0, Math.sqrt(2 * g * Math.max(.3, rise + CRST.clear))) * kS; p.vel.set(0, vy, 0); p.grounded = false; p.slamUsed = 0;     /* the SWIPE: x swipeK up */
  p.faceH = p.heading = Math.atan2(-nx, -nz); p.crest = { nx, nz, x0: p.pos.x, z0: p.pos.z, top, t: 0, inK: tap ? 1 : CRST.swipeIn }; try { airFlipGo(0, -1, 1); } catch (e) {}
  CRST.stat.crests++; if (src === 'lip') CRST.stat.lip++; try { snd('swoosh', { g: .6, r: 1.2 }); } catch (e) {} return 1; }
function wrunCrestStep(dt) { const p = player, C = p.crest; if (!C) return; C.t += dt; if (p.grounded && C.t > .15 || C.t > CRST.maxT || p.ledge || p.wrun) { p.crest = null; return; }
  const over = (C.x0 - p.pos.x) * C.nx + (C.z0 - p.pos.z) * C.nz;     /* how far in past where he left the face */
  if (p.pos.y > C.top + .1 && over < CRST.over + (p.r || .35)) { const vin = C.run ? CRST.runIn : CRST.inward * (C.inK || 1); p.vel.x = -C.nx * vin; p.vel.z = -C.nz * vin; }
  else if (!C.aimed && p.pos.y > C.top + .1) { C.aimed = 1; trickAim('lip'); } }     // TRICKS.md 3: over the lip, the pop bends toward a body on top
// m1836: THE STICK ON THE WALL, IN SCREEN TERMS (m1833's rule, now for the jump too). stickWorld is camera-relative and the wall cam swings
// the camera, so "up" read through it came out as "away" -- *"no matter what he jumps out away from the wall"*. Pad up = into / up the wall
// (`tin`), pad sideways = along it (`ts`, on the tangent (-nz, nx)), signed by the camera's right vector.
