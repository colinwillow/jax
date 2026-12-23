// ---------------------------------------------------------------- DEPLOY BALLS (his, Dec 18, for a 1v1v1v1 battle mode later): a throwable ball -- two shells, a seam band of blocky
// segments, light strips -- grab it, THROW it (her throw clip: P.throwT, like 12c's drone throw), it lands, bounces, ROLLS (it turns by the distance it covers) and SETTLES, rights
// itself, and POPS OPEN (light + sparks + a puff of steam, a pop and a chime: NOT an explosion): the top shell hinges back, the lower shell splits and its halves fall open. Then what
// was packed inside BUILDS ITSELF small -> big through mechanics, never a scale (docs/DEPLOY_MOTION.md): fold out, ELONGATE (telescoping sections lock one after another), EXPAND
// (panels + legs swing out), again, stage after stage -- every lock an overshoot + settle + clank, the servo pitch climbing, the lights last. Built on 05zk's rig (dpRig / dpN / dpT).
// MACHINE 1, the SPIDER WALKER: a riser lifts the body out of the bowl, its side plates swing out, six legs unfold at the hip, each femur + tibia TELESCOPES out (3 sections each),
// then it STANDS UP on IK (feet planted, the riser retracts) and its head + eyes wake. Then it WORKS: it walks on a procedural TRIPOD GAIT (two leg groups take turns; a foot steps
// when it drifts from its home, a quick arc), chases the nearest enemy test robot (04 robots, the workshop's +ENEMY) and BITES it (robotHurt). Workshop bar: SPIDER BALL.
// Perf (DEBUG): BALL BUILD SPEED, SPIDER SPEED. Debug: JAX.balls.
/* (Dec 18, his: "make everything way bigger... big turrets") BALLS.K = each machine's MODEL SIZE (a constant on its root: the ball + the machine, every distance + sound with it -- never animated) */
const BALLS = { K: { spider: 2.6, drone: 2.4, turret: 3.3, guard: 1.7 }, list: [], max: 6, r: .3, g: 22, build: (() => { try { return +localStorage.getItem('jax.ballbuild') || 1; } catch (e) { return 1; } })(), spd: (() => { try { return +localStorage.getItem('jax.spiderspd') || 2.6; } catch (e) { return 2.6; } })(), err: 0 };
/* (Dec 18, Colin: "kinda little and cute" -- the robo WALKER's size is the reference for every deployable) DEPLOY SIZE: SMALL (default) / BIG (the old sizes).
   BALLS.K per kind follows it; the helper / battle drone (12c HELPER.scale) too. Perf DEPLOY: DEPLOY SIZE. */
const DSZ = { mode: (() => { try { return localStorage.getItem('jax.depsize') === 'BIG' ? 'BIG' : 'SMALL'; } catch (e) { return 'SMALL'; } })(),
  BIG: { spider: 2.6, drone: 2.4, turret: 3.3, guard: 1.7, walker: 2.0, helper: 1.15 }, SMALL: { spider: .95, drone: 1.0, turret: 1.1, guard: 1.1, walker: 1.25, helper: .85 } };
function dszApply() { const T = DSZ[DSZ.mode]; for (const k in T) if (k !== 'helper') BALLS.K[k] = T[k]; try { if (typeof HELPER !== 'undefined') HELPER.scale = T.helper; } catch (e) {} }
dszApply(); setTimeout(dszApply, 0);
const _bbA = new THREE.Vector3(), _bbB = new THREE.Vector3(), _bbC = new THREE.Vector3(), _bbQ = new THREE.Quaternion(), _bbUp = new THREE.Vector3(0, 1, 0);
const BALLG = (() => { const r = BALLS.r; return { top: new THREE.SphereGeometry(r, 22, 10, 0, Math.PI * 2, 0, Math.PI / 2), half: new THREE.SphereGeometry(r, 11, 10, 0, Math.PI, Math.PI / 2, Math.PI / 2) }; })();
function ballShellMat(c) { const m = new THREE.MeshStandardMaterial({ color: c, roughness: .35, metalness: .45, side: THREE.DoubleSide }); return dpPl(m, .4); }
/* THE BALL's own parts (every machine's): the top shell hinged at the back of the seam (it swings up + back), the lower shell = two halves hinged at the bottom (they fall open
   sideways), the seam band of blocky segments + its lights */
function ballShell(R) { const r = R.root, rr = BALLS.r, A = DPM.acc, Tm = DPM.trim;
  const top = dpN(R, r, 0, rr, rr); dpM(top, BALLG.top, ballShellMat(0xd8d2e0), 0, 0, -rr); dpT(R, top, 'rx', 0, 1.95,   /* (hinged at the FRONT seam: it swings away from her, the build stays in view) */ .04, .36, 'back', 'clank');
  const band = dpN(R, top, 0, 0, -rr); for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, s = dpM(band, dpBox(.13, .045, .05), i % 2 ? Tm : A, Math.sin(a) * rr * 1.01, 0, Math.cos(a) * rr * 1.01); s.rotation.y = a; }
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; dpLight(R, band, .06, .016, .02, DPL.cyan, Math.sin(a) * (rr * 1.01 + .026), 0, Math.cos(a) * (rr * 1.01 + .026), -.5, 0, a, 0); }   /* (lit from the start: the ball is alive) */
  const halves = []; for (const s of [-1, 1]) { const h = dpN(R, r, s * .002, .0, 0); dpM(h, BALLG.half, ballShellMat(0x8a3a6e), 0, rr, 0, 0, s > 0 ? Math.PI / 2 : -Math.PI / 2, 0); halves.push(h); dpT(R, h, 'rz', 0, -s * 1.15, .12 + (s > 0 ? .05 : 0), .38, 'back', 'clank'); }
  return [top, halves]; }
/* (Dec 18, his: "throw a FOLDED version of the thing, not a generic ball... flat, like a FRISBEE... it sticks where it lands, like a mine, including walls")
   THE DISC (DEPLOY SHAPE: DISC, the default; BALL kept to compare): a flat bevelled disc in the machine's colours with its own emblem in light (SPIDER: six radial bars,
   DRONE: an X, TURRET: a ring + a cross), the packed machine under a low IRIS dome of six blades. It flies flat + spinning (a little lift), STICKS to whatever it meets --
   ground, a wall, a ceiling, a cube face -- turned to that surface's normal, and the IRIS opens (the blades swirl out + fold flat, each a click), then the machine folds out. */
const DSC = { r: .34, h: .07, col: { spider: 0x8a3a6e, drone: 0x6a2c4a, turret: 0xc98a2c, guard: 0xc8d6de } };
BALLS.shape = (() => { try { const v = localStorage.getItem('jax.depshape2'); return v === 'BALL' || v === 'DISC' ? v : 'PAD'; } catch (e) { return 'PAD'; } })();
function depShell(R, kind) { return BALLS.shape === 'BALL' ? ballShell(R) : BALLS.shape === 'PAD' ? padShell(R, kind) : discShell(R, kind); }
/* (Dec 18, his on 2191: "the thrown thing is far too big... you throw a TINY thin pad and the giant machine grows OUT of it: it opens like a book, then one of its pages opens
   like a book, and again, until it's 4x its size; then each quarter's sides fold out; then parts extrude") THE PAD (DEPLOY SHAPE: PAD, the default): a palm-sized stack of four
   thin sheets (PADW m square, real size whatever the machine). It sticks like the disc; then: BOOK 1 -- the top sheet flips open beside it (2x); BOOK 2 + 3 -- a sheet flips off
   each (4x, a 2x2 deck); FLAPS -- each quarter's two outer flaps fold out from under it, one after another; EXTRUDE -- the machine rises out of the surface through the deck in
   three locked steps (the floor / wall hides it until it is out); then the machine's own unfold. After: the pad SINKS into the surface and is gone. */
const PADW = .28, PADT = 1.95;
function padShell(R, kind) { const K = BALLS.K[kind] || 1, w = PADW / K, t = .014 / K, Tm = DPM.trim, n0 = R.tracks.length, col = DSC.col[kind] || 0x6a6478, mat = dpPl(new THREE.MeshStandardMaterial({ color: col, roughness: .4, metalness: .55 }), .35), lc = kind === 'drone' || kind === 'guard' ? DPL.cyan : kind === 'turret' ? DPL.amber : DPL.pink;
  const pad = dpN(R, R.root, 0, 0, 0); R.padNode = pad; const sheet = (p, x, y, z) => { const n = dpN(R, p, x, y, z); dpM(n, dpBox(w * .98, t, w * .98, t * .3), mat, 0, t / 2, 0); dpM(n, dpBox(w * .7, t * .4, w * .7, t * .15), Tm, 0, t, 0); dpLight(R, n, w * .5, t * .3, w * .05, lc, 0, t * 1.15, w * .25, -.5); R.lights[R.lights.length - 1].pad = 1; return n; };
  const s0 = sheet(pad, -w / 2, 0, -w / 2);
  const h1 = dpN(R, s0, w / 2, t, 0, 0, 0, Math.PI), s1 = sheet(h1, w / 2, -t, 0); dpT(R, h1, 'rz', 0, -Math.PI, .05, .3, 'back', 'clank');   /* BOOK 1: the top sheet flips open to +x */
  const h2 = dpN(R, s0, 0, t * 2, w / 2, -Math.PI, 0, 0), s2 = sheet(h2, 0, -t * 2, w / 2); dpT(R, h2, 'rx', 0, Math.PI, .38, .28, 'back', 'clank');   /* BOOK 2: a page flips off it to +z */
  const h3 = dpN(R, s1, 0, t * 2, w / 2, -Math.PI, 0, 0), s3 = sheet(h3, 0, -t * 2, w / 2); dpT(R, h3, 'rx', 0, Math.PI, .58, .28, 'back', 'clank');   /* BOOK 3: and off the other (a 2x2 deck: 4x) */
  let k = 0; for (const [S, sx, sz] of [[s0, -1, -1], [s1, 1, -1], [s2, -1, 1], [s3, 1, 1]]) for (const ax of ['x', 'z']) { const e = ax === 'x' ? [sx * w / 2, 0, 0] : [0, 0, sz * w / 2], hg = dpN(R, S, e[0], 0, e[2]);   /* FLAPS: folded under, each swings out */
    const fl = dpN(R, hg, 0, 0, 0); dpM(fl, dpBox(ax === 'x' ? w * .5 : w * .96, t * .8, ax === 'x' ? w * .96 : w * .5, t * .25), k % 2 ? Tm : mat, ax === 'x' ? sx * w * .25 : 0, t * .4, ax === 'z' ? sz * w * .25 : 0);
    const ch = ax === 'x' ? 'rz' : 'rx', sg = ax === 'x' ? -sx : sz; hg.rotation[ax === 'x' ? 'z' : 'x'] = sg * Math.PI; hg.userData.b.r.copy(hg.rotation); dpT(R, hg, ch, 0, -sg * Math.PI, .9 + k * .055, .24, 'back', k % 2 ? 'click' : 'clank'); k++; }
  dpEv(R, .02, 'latch'); dpEv(R, .3, 'servo', pad); dpEv(R, .88, 'servo', pad); R.padTracks = new Set(R.tracks.slice(n0)); R.padEvs = new Set(R.evs.slice(-3)); return [pad, []]; }
function padWrap(R) { if (!R.padNode) return; const mach = dpN(R, R.root, 0, -.55, 0); for (const c of [...R.root.children]) if (c !== R.padNode && c !== mach) mach.add(c); R.mach = mach;
  for (const k of R.tracks) if (!R.padTracks.has(k)) k.t0 += PADT; for (const e of R.evs) if (!R.padEvs.has(e)) e.t += PADT; for (const L of R.lights) if (!L.pad) L.t0 += PADT;
  dpT(R, mach, 'py', 0, .2, 1.45, .14, 'heavy', 'clank'); dpT(R, mach, 'py', 0, .2, 1.62, .14, 'heavy', 'clank'); dpT(R, mach, 'py', 0, .15, 1.79, .14, 'heavy', 'clank'); dpEv(R, 1.44, 'hiss', R.padNode);   /* EXTRUDE: out of the surface in three locks */
  R.T += PADT; }
function discShell(R, kind) { const r = R.root, Tm = DPM.trim, base = dpN(R, r, 0, 0, 0), mat = dpPl(new THREE.MeshStandardMaterial({ color: DSC.col[kind] || 0x6a6478, roughness: .4, metalness: .55 }), .35);
  dpM(base, dpPrism(16, DSC.r, DSC.h), mat); dpM(base, dpPrism(16, DSC.r * .82, .02), Tm, 0, DSC.h - .005, 0);
  const L = (w, d, x, z, a) => dpLight(R, base, w, .014, d, kind === 'drone' || kind === 'guard' ? DPL.cyan : kind === 'turret' ? DPL.amber : DPL.pink, x, DSC.h + .012, z, -.5, 0, a, 0);   /* the EMBLEM (lit from the start) */
  if (kind === 'spider') for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; L(.025, .07, Math.sin(a) * .3, Math.cos(a) * .3, a); }
  else if (kind === 'drone') for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; L(.025, .1, Math.sin(a) * .29, Math.cos(a) * .29, a); }
  else if (kind === 'guard') { for (let i = 0; i < 3; i++) { const a = -Math.PI / 3 + i * Math.PI / 3; L(.11, .02, Math.sin(a) * .26, Math.cos(a) * .26, a + Math.PI / 2); } L(.02, .12, 0, .1, 0); }   /* (the SHIELD emblem: three arcs + a bar) */
  else { for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; L(.03, .03, Math.sin(a) * .3, Math.cos(a) * .3, a); } L(.012, .1, .3, 0, 0); L(.012, .1, -.3, 0, 0); }
  const blades = []; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, piv = dpN(R, r, 0, DSC.h, 0, 0, a, 0), hg = dpN(R, piv, 0, 0, DSC.r * .9, -1.08, 0, 0);   /* a BLADE: hinged at the rim, leaning in to the dome */
    dpM(hg, dpBox(.26, .02, .3), i % 2 ? Tm : mat, 0, 0, -.15); blades.push(piv);
    dpT(R, hg, 'rx', 0, 2.5, .05 + i * .035, .3, 'back', i % 2 ? null : 'click'); dpT(R, piv, 'ry', 0, .5, .05 + i * .035, .3, 'out'); }   /* the IRIS: each blade swirls + folds out flat past the rim */
  return [base, blades]; }
function discThrow(kind, from, yaw) { const f = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)); return ballSpawn(kind, from, f.multiplyScalar(12.5).setY(3.4), yaw); }
// ===================================================================== THE SPIDER (packed inside the ball)
const SPD = { Hb: .44, foot: .62, L1: .32, L2: .38, hips: [[.12, .1, .35], [.14, 0, 1.5708], [.12, -.1, 2.79]] };   /* [hip x, hip z, the leg's home yaw] for the RIGHT side (mirrored for the left) */
function dpSpider(opt = null) { const R = dpRig('spider'); R.kind0 = 'spider'; const _r0 = R.root, r = R.root, rr = BALLS.r, S = DPM.shell, A = DPM.acc, P = DPM.pink, Tm = DPM.trim;
  const [top, halves] = depShell(R, R.kind0);
  /* THE RISER (2 telescoping posts) lifts the body out of the bowl */
  const r1 = dpN(R, r, 0, .06, 0), r2 = dpN(R, r1, 0, 0, 0); dpM(r1, dpPrism(6, .05, .12), Tm); dpM(r2, dpPrism(6, .036, .12), S, 0, .01, 0);
  dpT(R, r1, 'py', 0, .11, .38, .3, 'heavy', 'clank'); dpT(R, r2, 'py', 0, .11, .58, .28, 'heavy', 'clank'); dpEv(R, .36, 'servo', r1);
  const body = dpN(R, r2, 0, .13, 0); R.body = body;
  dpM(body, dpBox(.24, .1, .3), Tm); dpM(body, dpBox(.18, .05, .22), S, 0, .07, -.01); dpLight(R, body, .14, .015, .02, DPL.cyan, 0, .1, .1, 2.7);
  for (const s of [-1, 1]) { const pl = dpN(R, body, s * .12, .05, 0); dpM(pl, dpBox(.03, .09, .26), A, s * .015, -.045, 0); dpLight(R, pl, .012, .02, .18, DPL.pink, s * .032, -.03, 0, 2.78); dpT(R, pl, 'rz', 0, -s * 1.05, .86 + (s > 0 ? .05 : 0), .3, 'back', 'click'); }   /* side plates swing out (EXPAND) */
  const head = dpN(R, body, 0, .02, .15); dpM(head, dpBox(.14, .07, .08), S, 0, 0, .03); dpT(R, head, 'pz', 0, .05, 2.35, .22, 'back', 'click'); dpT(R, head, 'rx', 0, -.15, 2.5, .2, 'back');
  for (const s of [-1, 1]) { dpLight(R, head, .03, .022, .015, DPL.red, s * .035, .012, .072, 2.95 + (s > 0 ? .06 : 0)); const md = dpN(R, head, s * .05, -.03, .06, 0, s * .9, 0); dpM(md, dpBox(.02, .02, .08), Tm, 0, 0, .04); dpT(R, md, 'ry', 0, -s * .7, 2.6, .2, 'back', s > 0 ? 'click' : null); }   /* eyes + mandibles */
  /* SIX LEGS: hip yaw > femur pitch > femur sections (telescope) > knee > tibia sections (telescope) > foot */
  R.shells = [top, ...halves]; R.legs = []; let li = 0;
  /* (opt.legs: a model's own legs -- [{ s, x, y, z, yaw, L1, L2, grp }] in the body's frame; 05zn fits them to Colin's robo_spider) */
  const LEGS = opt && opt.legs ? opt.legs : [1, -1].flatMap(s => SPD.hips.map(([hx, hz, yaw0]) => ({ s, x: s * hx, y: -.02, z: hz, yaw: s > 0 ? yaw0 : -yaw0, L1: SPD.L1, L2: SPD.L2 })));
  for (const LG of LEGS) { const s = LG.s, hx = Math.abs(LG.x), hz = LG.z, i = li++, yaw = LG.yaw, packed = s > 0 ? Math.PI * .97 : -Math.PI * .97, hip = dpN(R, body, LG.x, LG.y, hz, 0, packed, 0);
    const fem = dpN(R, hip, 0, 0, 0, -1.05, 0, 0); dpM(fem, dpBox(.05, .05, .13), S, 0, 0, .065); const f2 = dpN(R, fem, 0, 0, 0), f3 = dpN(R, f2, 0, 0, 0); dpM(f2, dpBox(.042, .042, .11), A, 0, 0, .075); dpM(f3, dpBox(.036, .036, .1), S, 0, 0, .09);
    const knee = dpN(R, f3, 0, 0, LG.L1 - .19, 2.5, 0, 0); dpM(knee, dpBox(.05, .05, .05), Tm); const t1 = dpN(R, knee, 0, 0, 0); dpM(t1, dpBox(.038, .038, .15), Tm, 0, 0, .075); const t2 = dpN(R, t1, 0, 0, 0), t3 = dpN(R, t2, 0, 0, 0);
    dpM(t2, dpBox(.032, .032, .12), S, 0, 0, .09); dpM(t3, dpBox(.026, .026, .12), A, 0, 0, .1); const foot = dpN(R, t3, 0, 0, LG.L2 - .23); dpM(foot, dpBox(.04, .03, .04), Tm);
    dpLight(R, f2, .01, .012, .07, DPL.cyan, 0, .024, .075, 2.62 + i * .03); dpLight(R, t2, .008, .01, .08, DPL.cyan, 0, .019, .09, 2.66 + i * .03);
    const k0 = .98 + (i % 3) * .05 + (s < 0 ? .03 : 0);   /* (each leg a beat behind the last: one, two, three) */
    dpT(R, hip, 'ry', 0, yaw - packed, k0, .36, 'back', i % 2 ? null : 'clank');   /* the leg swings out at the hip (EXPAND) */
    dpT(R, f2, 'pz', 0, .1, k0 + .28, .18, 'back', 'click'); dpT(R, f3, 'pz', 0, .09, k0 + .4, .18, 'back');   /* the femur TELESCOPES (ELONGATE) */
    dpT(R, fem, 'rx', 0, 1.05, k0 + .34, .3, 'back'); dpT(R, knee, 'rx', 0, -2.0, k0 + .5, .3, 'back', i % 2 ? 'clank' : null);   /* femur level, the knee unfolds */
    dpT(R, t2, 'pz', 0, .12, k0 + .66, .17, 'back', 'click'); dpT(R, t3, 'pz', 0, .11, k0 + .78, .17, 'back');   /* the tibia TELESCOPES */
    R.legs.push({ s, yaw, hip, fem, f3, knee, t3, foot, L1: LG.L1, L2: LG.L2, hp: new THREE.Vector3(LG.x, LG.y, hz), home: new THREE.Vector3(), w: new THREE.Vector3(), from: new THREE.Vector3(), to: new THREE.Vector3(), st: 0, t: 0, grp: LG.grp != null ? LG.grp : (i + (s > 0 ? 0 : 1)) % 2, fh: LG.home || null }); }
  for (const L of R.legs) if (L.fh) L.home.copy(L.fh); else L.home.set(L.hp.x + Math.sin(L.yaw) * SPD.foot, 0, L.hp.z + Math.cos(L.yaw) * SPD.foot);   /* each foot's HOME on the ground, in the walker's frame */
  dpEv(R, 0, 'pop', null, (R, rev) => { if (!rev) ballPop(R); }); dpEv(R, .95, 'servo', body); dpEv(R, 1.6, 'servo', body); dpEv(R, 2.15, 'servo', body); dpEv(R, 2.45, 'hiss', body); dpEv(R, 2.9, 'wake');
  R.tIK = 2.15; R.tUp = .45; R.T = 3.2;
  /* THE STAND-UP (from tIK): the feet planted at their homes, IK, the body rises to SPD.Hb, the riser slides back up into the body */
  R.onPose = (R, T) => { if (T < R.tIK) return; const u = Math.min(1, (T - R.tIK) / R.tUp), e = u * u * (3 - 2 * u), k = Math.min(1, (T - R.tIK) / .12);
    R.root.updateMatrixWorld(true); const bh = .32 + (SPD.Hb - .32) * e; R.body.position.y = R.body.userData.b.p.y; spLift(R, bh, k); };
  return R; }
/* set the body's height above the root (through the riser), and solve every leg onto its foot point (k: the IK's blend over the keyframes) */
function spLift(R, bh, k = 1, feet = null) { const B = R.body, r2 = B.parent, r1 = r2.parent; B.updateMatrixWorld(true); const by = R.root.worldToLocal(B.getWorldPosition(_bbA)).y; B.position.y += bh - by; B.updateMatrixWorld(true);
  for (const L of R.legs) { const F = feet ? B.worldToLocal(_bbB.copy(L.w)) : _bbB.set(L.home.x, -bh, L.home.z), d = _bbC.subVectors(F, L.hp); const yaw = Math.atan2(d.x, d.z), hd = Math.hypot(d.x, d.z), dy = d.y, L1 = L.L1 || SPD.L1, L2 = L.L2 || SPD.L2;
    const D = Math.max(.05, Math.min(L1 + L2 - .002, Math.hypot(hd, dy))), a1 = Math.atan2(dy, hd) + Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + D * D - L2 * L2) / (2 * L1 * D)))), kx = L1 * Math.cos(a1), ky = L1 * Math.sin(a1), a2 = Math.atan2(dy - ky, hd - kx);
    const mix = (n, ax, v) => { n.rotation[ax] = n.rotation[ax] + (v - n.rotation[ax]) * k; }; mix(L.hip, 'y', yaw); mix(L.fem, 'x', -a1); mix(L.knee, 'x', a1 - a2); } }
// ===================================================================== THE BALL: throw, bounce, roll, settle, right itself, pop
function ballPop(R) { const p = R.root.position.clone().addScaledVector(_bbUp, BALLS.r * (R.K || 1)); try { sfxSet('clang', .5, .45, .55); sfxSet('rumble', .3, .8, .9); } catch (e) {}
  try { sfxSet('pop', .45, .9, 1); sfxSet('powerup', .3, 1.6, 1.7); sfxSet('whoosh', .25, 1.4, 1.6); } catch (e) {}
  for (let q = 0; q < 18; q++) { const a = q / 18 * Math.PI * 2; try { spark(p, _bbB.set(Math.sin(a) * rand(2, 4), rand(.6, 2.4), Math.cos(a) * rand(2, 4)), rand(.2, .35), rand(.05, .1), q, q % 3 ? [2.7, .5, 1.05] : [2.4, .6, 1.7], { drag: 3 }); } catch (e) {} }   /* a ring of light, not a blast */
  for (let q = 0; q < 8; q++) { try { puff(p.clone(), _bbB.set(rand(-.6, .6), rand(.5, 1.2), rand(-.6, .6)), rand(.6, 1), .1, .5, 0xffffff, 0xb8c4d0, false, .4, 1.6, .3); } catch (e) {} } }
function ballThrow(kind) { const P = player; if (!P || selecting || !model) return false; P.throwYaw = P.yaw; P.throwT = 0; P.nadePend = null; try { sfxWhoosh(); } catch (e) {}
  setTimeout(() => { try { let from = null; try { const hb = handBone(); if (hb) { model.updateMatrixWorld(true); from = hb.getWorldPosition(new THREE.Vector3()); } } catch (e) {} if (!from) from = P.pos.clone().setY(P.pos.y + 1.4);
    if (BALLS.shape !== 'BALL') { discThrow(kind, from, P.yaw); return; } const f = new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw)); ballSpawn(kind, from, f.multiplyScalar(6.2).setY(4.6), P.yaw); } catch (e) { if (!BALLS.err++) console.warn('ball', e); } }, Math.max(60, ((typeof THROW !== 'undefined' && THROW.relT) || .2) * 1000)); return true; }
// ===================================================================== MACHINE 2: THE HOVER DRONE (packed inside the ball)
const DRBX = { hover: 2.3, orbit: 4.5, fire: 1.1, bolt: 26 };
function dpDrone() { const R = dpRig('drone'); R.kind0 = 'drone'; const _r0 = R.root, r = R.root, S = DPM.shell, A = DPM.acc, Tm = DPM.trim, P = DPM.pink; const [top, halves] = depShell(R, R.kind0); R.shells = [top, ...halves];
  const r1 = dpN(R, r, 0, .06, 0), r2 = dpN(R, r1, 0, 0, 0); dpM(r1, dpPrism(6, .05, .1), Tm); dpM(r2, dpPrism(6, .036, .1), S, 0, .01, 0);
  dpT(R, r1, 'py', 0, .1, .36, .28, 'heavy', 'clank'); dpT(R, r2, 'py', 0, .1, .54, .26, 'heavy', 'clank');   /* the RISER lifts the core out (ELONGATE) */
  const core = dpN(R, r2, 0, .12, 0); R.core = core; dpM(core, dpBox(.2, .09, .2), Tm); dpM(core, dpPrism(8, .085, .05), S, 0, .045, 0); dpLight(R, core, .12, .014, .02, DPL.cyan, 0, .02, .1, 2.2);
  const dome = dpN(R, core, 0, .095, 0); dpM(dome, dpBox(.1, .04, .1), A); dpT(R, dome, 'py', 0, .03, 1.75, .18, 'back', 'click'); dpT(R, dome, 'ry', 0, Math.PI / 4, 1.85, .25, 'back');
  R.rotors = []; for (let i = 0; i < 4; i++) { const yaw = Math.PI / 4 + i * Math.PI / 2, side = dpN(R, core, 0, 0, 0, 0, yaw, 0), arm = dpN(R, side, 0, 0, .09, -1.45, 0, 0);   /* an ARM, packed standing up beside the core */
    dpM(arm, dpBox(.045, .04, .13), S, 0, 0, .065); const a2 = dpN(R, arm, 0, 0, 0); dpM(a2, dpBox(.036, .032, .12), A, 0, 0, .08); const a3 = dpN(R, a2, 0, 0, 0); dpM(a3, dpBox(.03, .028, .11), S, 0, 0, .09);
    dpLight(R, a2, .008, .01, .08, DPL.cyan, 0, .019, .08, 2.25 + i * .05);
    const k0 = .62 + i * .06; dpT(R, arm, 'rx', 0, 1.45, k0, .3, 'back', 'clank');   /* swings DOWN level into the X (EXPAND) */
    dpT(R, a2, 'pz', 0, .1, k0 + .3, .17, 'back', 'click'); dpT(R, a3, 'pz', 0, .1, k0 + .42, .17, 'back');   /* telescopes out (ELONGATE) */
    const mount = dpN(R, a3, 0, 0, .15, 1.5, 0, 0); dpM(mount, dpPrism(8, .035, .06), Tm, 0, -.03, 0); dpT(R, mount, 'rx', 0, -1.5, k0 + .6, .2, 'back', 'clank');   /* the rotor mount flips up (FOLD OUT) */
    const rot = dpN(R, mount, 0, .04, 0); R.rotors.push(rot); dpM(rot, dpPrism(6, .02, .03), DPM.steel, 0, 0, 0);
    for (const sd of [-1, 1]) { const bl = dpN(R, rot, 0, .02, 0, 0, sd > 0 ? .08 : -.08, 0); dpM(bl, dpBox(.16, .008, .028), sd > 0 ? A : P, .085, 0, 0); dpT(R, bl, 'ry', 0, sd > 0 ? Math.PI - .16 : 0, k0 + .78, .2, 'back', sd > 0 ? 'click' : null); } }   /* two blades folded together, one swings round (EXPAND) */
  const gun = dpN(R, core, 0, -.045, .04, 1.45, 0, 0); dpM(gun, dpBox(.05, .05, .09), Tm, 0, 0, .045); const brl = dpN(R, gun, 0, 0, .06); dpM(brl, dpBox(.022, .022, .12), DPM.steel, 0, 0, .04); dpLight(R, brl, .03, .03, .012, DPL.red, 0, 0, .1, 2.4);
  dpT(R, gun, 'rx', 0, -1.45, 1.55, .25, 'back', 'clank'); dpT(R, brl, 'pz', 0, .07, 1.78, .16, 'back', 'click'); R.gun = brl;   /* the gun pod drops from the belly, its barrel slides out */
  dpEv(R, 0, 'pop', null, (R, rev) => { if (!rev) ballPop(R); }); dpEv(R, .34, 'servo', core); dpEv(R, .6, 'servo', core); dpEv(R, 1.25, 'servo', core); dpEv(R, 1.95, 'spin', core); dpEv(R, 2.3, 'wake');
  R.T = 2.7; R.onPose = (R, T) => { const sp = Math.max(0, Math.min(1, (T - 1.95) / .6)); R.spinK = sp * sp; }; return R; }   /* the rotors SPIN UP over the last beat */
function drWake(B) { const R = B.R; R.root.updateMatrixWorld(true); B.left = []; for (const n of R.shells) { scene.attach(n); B.left.push(n); }
  B.dpos = R.core.getWorldPosition(new THREE.Vector3()); B.dvel = new THREE.Vector3(); B.orb = Math.random() * 6.28; B.fireT = 1; B.dyaw = B.yaw;
  scene.attach(R.core); R.core.quaternion.setFromAxisAngle(_bbUp, B.yaw); R.lift = 0; }   /* the core (+ arms, rotors, gun) flies free; the riser stays with the shells */
const DRBOLTS = [];
function drFly(B, dt) { const R = B.R, sp = DEP.slow || 1; dt *= sp; const c = R.core, P = player; if ((B.tgT = (B.tgT || 0) - dt) <= 0 || (B.tg && aimGone(B.tg.C))) { B.tgT = .5; B.tg = spTarget({ pos: B.dpos }, DPT.drone); } const G = B.tg ? (B.tg.pos = B.tg.C.pt() || B.tg.pos, B.tg) : null;
  for (const rt of R.rotors) rt.rotation.y += dt * 38;   /* (full speed) */
  const ctr = G ? G.pos : P.pos, fy = ballFloor(B.dpos.x, B.dpos.z, B.dpos.y) , rad = (G ? DRBX.orbit : 3) * (.6 + .4 * B.K); B.orb += dt * (G ? .7 : .45); R.lift = Math.min(1, R.lift + dt * 1.2);
  const tgt = _bbA.set(ctr.x + Math.sin(B.orb) * rad, Math.max(fy, ctr.y) + DRBX.hover * (.6 + .4 * B.K) * (.35 + .65 * R.lift), ctr.z + Math.cos(B.orb) * rad);
  B.dvel.lerp(_bbB.subVectors(tgt, B.dpos).multiplyScalar(2.2), 1 - Math.exp(-3 * dt)); B.dpos.addScaledVector(B.dvel, dt);
  const look = G ? G.pos : _bbC.copy(B.dpos).add(B.dvel); const ty = Math.atan2(look.x - B.dpos.x, look.z - B.dpos.z); let dy = ty - B.dyaw; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI; B.dyaw += dy * Math.min(1, dt * 4);
  c.position.copy(B.dpos).y += Math.sin(B.t * 3.1) * .04 * B.K; c.rotation.set(Math.max(-.35, Math.min(.35, B.dvel.z * Math.cos(B.dyaw) * .05 + B.dvel.x * Math.sin(B.dyaw) * .05)), B.dyaw, 0, 'YXZ');   /* it banks into its motion */
  if (G && R.lift >= 1 && (B.fireT -= dt) <= 0) { B.fireT = DRBX.fire; const from = R.gun.getWorldPosition(new THREE.Vector3()), to = G.pos.clone();
    const m = new THREE.Mesh(dpBox(.05, .05, .32, .015), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, .5, .4), toneMapped: false })); m.position.copy(from); m.lookAt(to); scene.add(m); DRBOLTS.push({ m, to, G, t: 0, B, from: from.clone() }); try { sfxSet('ui', .25, 2.4, 2.6); } catch (e) {} } }
function boltTick(dt) { for (const b of DRBOLTS.slice()) { b.t += dt; const d = _bbA.subVectors(b.to, b.m.position), L = d.length(), step = DRBX.bolt * dt;
  if (L <= step || b.t > 2) { scene.remove(b.m); DRBOLTS.splice(DRBOLTS.indexOf(b), 1); if (L <= step && !aimGone(b.G.C)) { depHit(b.G, b.d || 1.5, b.from, b.B); for (let q = 0; q < 5; q++) try { spark(b.to, _bbB.set(rand(-3, 3), rand(0, 3), rand(-3, 3)), .2, .07, q, [2.6, .7, .4], { drag: 3 }); } catch (e) {} } continue; }
  b.m.position.addScaledVector(d.multiplyScalar(1 / L), step); } }
// ===================================================================== MACHINE 3: THE DEFENSE TURRET from a ball (05zk's turret tower transform, launched instead of planted)
/* the tower's own rig, built at its BALL size (a fixed .55 model of it -- a constant, never animated: the packed case fits in the ball) under the shells; its whole timeline
   shifts to after the pop. Then it WORKS: the head tracks the nearest enemy test robot and the two barrels fire in turn. */
const TRB = { k: .62, at: .45, fire: .55 };
function dpTurretBall() { const R = dpTurret(); R.kind0 = 'turret'; const inner = new THREE.Group(); inner.scale.setScalar(TRB.k); while (R.root.children.length) inner.add(R.root.children[0]); R.root.add(inner); R.inner = inner;
  for (const k of R.tracks) k.t0 += TRB.at; for (const e of R.evs) e.t += TRB.at; for (const L of R.lights) L.t0 += TRB.at; R.T += TRB.at;
  for (const s of R.solid || []) { s.x *= TRB.k; s.y0 *= TRB.k; s.y1 *= TRB.k; }
  const [top, halves] = depShell(R, R.kind0); R.shells = [top, ...halves]; dpEv(R, 0, 'pop', null, (R, rev) => { if (!rev) ballPop(R); }); return R; }
function trWake(B) { const R = B.R; R.root.updateMatrixWorld(true); B.left = []; for (const n of R.shells) { scene.attach(n); B.left.push(n); } B.fireT = .8; B.side = 0; B.hy = 0; }
function trAim(B, dt) { const R = B.R, sp = DEP.slow || 1; dt *= sp; const P = R.root.position; if ((B.tgT = (B.tgT || 0) - dt) <= 0 || (B.tg && aimGone(B.tg.C))) { B.tgT = .4; B.tg = spTarget({ pos: P }, DPT.turret); } const G = B.tg ? (B.tg.pos = B.tg.C.pt() || B.tg.pos, B.tg) : null; for (const s of R.tips) s.rotation.z += dt * (G ? 14 : 2);
  if (!G) { B.hy += (Math.sin(B.t * .6) * .8 - B.hy) * Math.min(1, dt * 2); R.head.rotation.y = R.head.userData.b.r.y + B.hy; return; }
  const loc = R.head.parent.worldToLocal(_bbA.copy(G.pos)), ty = Math.atan2(loc.x, loc.z); let dy = ty - B.hy; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI; B.hy += Math.max(-4 * dt, Math.min(4 * dt, dy));
  R.head.rotation.y = R.head.userData.b.r.y + B.hy;
  if ((Math.abs(dy) < .35 || (B.n && B.n.y < .9)) && (B.fireT -= dt) <= 0) { B.fireT = TRB.fire;   /* (on a wall mount the head turns about the wall's normal: it fires once it has a target) */ const tip = R.tips[B.side = 1 - B.side], from = tip.getWorldPosition(new THREE.Vector3()), to = G.pos.clone();
    const m = new THREE.Mesh(dpBox(.04, .04, .28, .012), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, .9, .3), toneMapped: false })); m.position.copy(from); m.lookAt(to); scene.add(m); DRBOLTS.push({ m, to, G, t: 0, B, from: from.clone() });
    for (let q = 0; q < 3; q++) try { spark(from, _bbB.set(rand(-1, 1), rand(0, 1), rand(-1, 1)), .12, .05, q, [2.6, 1.2, .4], { drag: 4 }); } catch (e) {} try { sfxSet('ui', .22, 1.6, 1.8); } catch (e) {} } }
// ===================================================================== MACHINE 4: THE DEFENSE DRONE (his: "a proper little DEFENSE drone, a shield / guard look that hovers by her
// and shoots threats" -- distinct from the attack drone): no rotors -- a domed CORE with a lens, a HALO ring (it slides up + turns), FOUR SHIELD PETALS stacked flat that fan out
// round it (each swings out + up + locks), a ring thruster under it. It GUARDS her: hovers at her shoulder, turns to the nearest threat within DGD.range, its petals part and the lens fires.
const DGD = { range: 18, fire: .7, side: 1.5, up: 2.1 };
function dpGuard() { const R = dpRig('guard'); R.kind0 = 'guard'; const r = R.root, S = DPM.shell, A = DPM.acc, Tm = DPM.trim, W = dpPl(new THREE.MeshStandardMaterial({ color: 0xd8e4ea, roughness: .35, metalness: .5 }), .3);
  const [top, halves] = depShell(R, R.kind0); R.shells = [top, ...halves];
  const r1 = dpN(R, r, 0, .06, 0), r2 = dpN(R, r1, 0, 0, 0); dpM(r1, dpPrism(6, .05, .1), Tm); dpM(r2, dpPrism(6, .036, .1), S, 0, .01, 0); dpT(R, r1, 'py', 0, .1, .34, .26, 'heavy', 'clank'); dpT(R, r2, 'py', 0, .1, .5, .24, 'heavy', 'clank');
  const core = dpN(R, r2, 0, .12, 0); R.core = core; dpM(core, dpPrism(10, .1, .12), W, 0, -.06, 0); dpM(core, dpPrism(10, .07, .05), Tm, 0, .05, 0);
  const lens = dpN(R, core, 0, 0, .06); dpM(lens, dpPrism(8, .035, .05), Tm, 0, 0, 0).rotation.x = Math.PI / 2; dpLight(R, lens, .04, .04, .012, DPL.cyan, 0, 0, .055, 1.95); dpT(R, lens, 'pz', 0, .05, 1.55, .2, 'back', 'click'); R.lens = lens;   /* the LENS slides out */
  const halo = dpN(R, core, 0, -.02, 0); R.halo = halo; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, sl = dpN(R, halo, 0, 0, 0, 0, a, 0), seg = dpN(R, sl, 0, 0, .1); dpM(seg, dpBox(.07, .025, .03), i % 2 ? A : Tm); dpLight(R, seg, .045, .01, .01, DPL.cyan, 0, .016, .016, 2.05 + i * .03); dpT(R, seg, 'pz', 0, .07, 1.2 + i * .025, .22, 'back', i % 2 ? 'click' : null); }
  dpT(R, halo, 'py', 0, .05, 1.45, .2, 'back'); dpT(R, halo, 'ry', 0, Math.PI / 4, 1.6, .4, 'io');   /* the HALO: its segments slide out, it rises + turns */
  R.petals = []; for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2, side = dpN(R, core, 0, 0, 0, 0, a, 0), hg = dpN(R, side, 0, -.04, .07, -1.4, 0, 0);   /* a SHIELD PETAL, packed lying flat over the core */
    dpM(hg, dpBox(.17, .015, .2), W, 0, 0, .1); dpM(hg, dpBox(.12, .02, .03), Tm, 0, .012, .19); dpLight(R, hg, .1, .01, .012, DPL.cyan, 0, .013, .17, 2.15 + i * .05); R.petals.push(hg);
    dpT(R, hg, 'rx', 0, 1.65, .7 + i * .07, .34, 'back', 'clank'); }   /* each swings out + up round the core and locks (a shield wall in four) */
  const thr = dpN(R, core, 0, -.07, 0); dpM(thr, dpPrism(10, .065, .025), Tm); dpLight(R, thr, .09, .01, .09, DPL.cyan, 0, -.012, 0, 1.9); dpT(R, thr, 'py', 0, -.03, 1.75, .18, 'back', 'click');   /* the ring thruster drops */
  dpEv(R, 0, 'pop', null, (R, rev) => { if (!rev) ballPop(R); }); dpEv(R, .32, 'servo', core); dpEv(R, .7, 'servo', core); dpEv(R, 1.2, 'servo', core); dpEv(R, 1.9, 'wake'); R.T = 2.3; return R; }
function gdWake(B) { const R = B.R; R.root.updateMatrixWorld(true); B.left = []; for (const n of R.shells) { scene.attach(n); B.left.push(n); } B.dpos = R.core.getWorldPosition(new THREE.Vector3()); B.dvel = new THREE.Vector3(); B.dyaw = B.yaw; B.fireT = 1; B.open = 0;
  scene.attach(R.core); R.core.quaternion.setFromAxisAngle(_bbUp, B.yaw); R.lift = 0; }
function gdFly(B, dt) { const R = B.R, sp = DEP.slow || 1; dt *= sp; const c = R.core, P = player; if ((B.tgT = (B.tgT || 0) - dt) <= 0 || (B.tg && aimGone(B.tg.C))) { B.tgT = .35; B.tg = spTarget({ pos: P.pos }, DGD.range); }
  const G = B.tg ? (B.tg.pos = B.tg.C.pt() || B.tg.pos, B.tg) : null; R.lift = Math.min(1, R.lift + dt * 1.3);
  const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), tgt = _bbA.set(P.pos.x + fz * DGD.side * B.K * .6 - fx * .6, P.pos.y + DGD.up * (.5 + .5 * R.lift), P.pos.z - fx * DGD.side * B.K * .6 - fz * .6);   /* at her shoulder */
  B.dvel.lerp(_bbB.subVectors(tgt, B.dpos).multiplyScalar(3), 1 - Math.exp(-4 * dt)); B.dpos.addScaledVector(B.dvel, dt);
  const look = G ? G.pos : _bbC.set(B.dpos.x + fx, B.dpos.y, B.dpos.z + fz); const ty = Math.atan2(look.x - B.dpos.x, look.z - B.dpos.z); let dy = ty - B.dyaw; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI; B.dyaw += dy * Math.min(1, dt * 5);
  c.position.copy(B.dpos).y += Math.sin(B.t * 2.4) * .05 * B.K; c.rotation.set(0, B.dyaw, 0); R.halo.rotation.y += dt * (G ? 2.4 : .7);
  B.open = Math.max(0, Math.min(1, B.open + dt * (G && Math.abs(dy) < .4 ? 4 : -3))); R.petals.forEach((p, i) => { p.rotation.x = p.userData.b.r.x + 1.65 - (i < 2 ? .5 : .2) * B.open; });   /* the petals part to fire */
  if (G && R.lift >= 1 && B.open > .8 && (B.fireT -= dt) <= 0) { B.fireT = DGD.fire; const from = R.lens.getWorldPosition(new THREE.Vector3()), to = G.pos.clone();
    const m = new THREE.Mesh(dpBox(.05, .05, .34, .015), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.8, .55, 1.2), toneMapped: false })); m.position.copy(from); m.lookAt(to); scene.add(m); DRBOLTS.push({ m, to, G, t: 0, B, from: from.clone() }); try { sfxSet('ui', .25, 2.8, 3); } catch (e) {} } }
/* (Dec 18, Colin: YES to the merge) DRAW MERGE: the rigs are built from many small bevelled pieces (the spider 74 draws). Every node's rigid MESH children that
   share a material (+ shadow flags) become ONE mesh in that node's space -- the same look, the same motion (the nodes still move; only what rides them rigidly
   is merged). Kept apart: anything the rig refers to (R's own fields, a few levels deep: legs, heads, tips, shells, lights), meshes with children, mirrored
   ones (negative scale), single pieces. BALLS.merge false = off (perf DEPLOY SHAPE row's neighbour: none; debug only). dpMergeCands(R) lists what it would merge. */
const _dmM = new THREE.Matrix4();
function dpRefs(R) { const S = new Set(), seen = new Set(), walk = (v, d) => { if (!v || typeof v !== 'object' || seen.has(v) || d > 4) return; seen.add(v); if (v.isObject3D) { S.add(v); return; }
    if (v.isMaterial || v.isBufferGeometry || v.isVector3 || v.isQuaternion || v.isColor) return; for (const k in v) { if (k === 'root' || k === 'nodes' || k === 'tracks' || k === 'evs') continue; try { walk(v[k], d + 1); } catch (e) {} } };
  for (const k in R) if (!/^(root|nodes|tracks|evs|padTracks|padEvs)$/.test(k)) walk(R[k], 0);   /* (the deploy tracks / events: done by the time it is live) */ for (const t of R.tracks) if (t.n && t.n.isMesh) S.add(t.n); return S; }
/* (each piece rides its OWN deploy pivot, so a merge per node gains ~nothing; it runs once the machine is LIVE instead: the deploy pivots are still from then on,
   so every mesh is rigid to its nearest ANCHOR -- an object the rig's live code refers to (dpRefs: legs, joints, head, gun, core, shells) or the root) */
const _dmI = new THREE.Matrix4();
function dpMergeCands(R, root) { const refs = dpRefs(R), groups = new Map(); root.updateMatrixWorld(true);
  root.traverse(o => { if (!o.isMesh || o.userData.noMerge || o.children.length || refs.has(o) || !o.parent || Array.isArray(o.material) || o.isInstancedMesh || o.isSkinnedMesh) return;
    let a = o.parent, vis = o.visible; while (a !== root && !refs.has(a)) { vis = vis && a.visible; a = a.parent; if (!a) return; } if (!vis) return;
    const g = o.geometry; if (!g || !g.attributes.position || g.morphAttributes && Object.keys(g.morphAttributes).length) return;
    const M = new THREE.Matrix4().multiplyMatrices(_dmI.copy(a.matrixWorld).invert(), o.matrixWorld); if (M.determinant() <= 0) return;
    const key = a.uuid + '|' + o.material.uuid + '|' + (o.castShadow ? 1 : 0) + (o.receiveShadow ? 1 : 0) + '|' + o.renderOrder; let L = groups.get(key); if (!L) groups.set(key, L = { a, list: [] }); L.list.push({ o, M }); });
  return [...groups.values()].filter(L => L.list.length > 1); }
function dpMerge(R, root = R.root) { if (BALLS.merge === false || typeof mergeGeometries !== 'function') return 0; let saved = 0;
  for (const L of dpMergeCands(R, root)) { const uv = L.list.every(c => c.o.geometry.attributes.uv), geos = [];
    for (const c of L.list) { let g = c.o.geometry.index ? c.o.geometry.toNonIndexed() : c.o.geometry.clone(); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'dpo' && k !== 'dpn' && !(uv && k === 'uv')) g.deleteAttribute(k);
      if (!g.attributes.normal) g.computeVertexNormals(); g.applyMatrix4(c.M); g.clearGroups(); geos.push(g); }
    const G = mergeGeometries(geos, false); for (const g of geos) g.dispose(); if (!G) continue; const o0 = L.list[0].o, m = new THREE.Mesh(G, o0.material);
    m.castShadow = o0.castShadow; m.receiveShadow = o0.receiveShadow; m.renderOrder = o0.renderOrder; m.userData.merged = L.list.length; L.a.add(m); for (const c of L.list) c.o.parent.remove(c.o); saved += L.list.length - 1; }
  R.merged = (R.merged || 0) + saved; return saved; }
/* then the SKIN pass: what is left (each piece rigid to a DIFFERENT moving anchor: the spider's leg segments, the rotors, the gun) becomes one SKINNED mesh per
   material -- every vertex weighted 1 to its own anchor, the anchors used as the bones (they keep moving exactly as before; the GPU places the pieces) */
function dpSkin(R, root) { if (BALLS.skin === false) return 0; const refs = dpRefs(R), groups = new Map(); root.updateMatrixWorld(true); const iR = new THREE.Matrix4().copy(root.matrixWorld).invert();
  root.traverse(o => { if (!o.isMesh || o.isSkinnedMesh || o.userData.noMerge || o.children.length || refs.has(o) || !o.parent || Array.isArray(o.material) || o.isInstancedMesh) return;
    let a = o.parent, vis = o.visible; while (a !== root && !refs.has(a)) { vis = vis && a.visible; a = a.parent; if (!a) return; } if (!vis) return;
    const g = o.geometry; if (!g || !g.attributes.position || g.morphAttributes && Object.keys(g.morphAttributes).length) return;
    const M = new THREE.Matrix4().multiplyMatrices(iR, o.matrixWorld); if (M.determinant() <= 0) return;
    const key = o.material.uuid + '|' + (o.castShadow ? 1 : 0) + (o.receiveShadow ? 1 : 0) + '|' + o.renderOrder; let L = groups.get(key); if (!L) groups.set(key, L = []); L.push({ o, a, M }); });
  let saved = 0;
  for (const L of groups.values()) { if (L.length < 2) continue; const bones = [], bi = new Map(), uv = L.every(c => c.o.geometry.attributes.uv), geos = [];
    for (const c of L) { if (!bi.has(c.a)) { bi.set(c.a, bones.length); bones.push(c.a); } let g = c.o.geometry.index ? c.o.geometry.toNonIndexed() : c.o.geometry.clone();
      for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'dpo' && k !== 'dpn' && !(uv && k === 'uv')) g.deleteAttribute(k); if (!g.attributes.normal) g.computeVertexNormals(); g.applyMatrix4(c.M); g.clearGroups();
      const n = g.attributes.position.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), b = bi.get(c.a); for (let v = 0; v < n; v++) { si[v * 4] = b; sw[v * 4] = 1; }
      g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); geos.push(g); }
    const G = mergeGeometries(geos, false); for (const g of geos) g.dispose(); if (!G) continue; const o0 = L[0].o, m = new THREE.SkinnedMesh(G, o0.material);
    m.castShadow = o0.castShadow; m.receiveShadow = o0.receiveShadow; m.renderOrder = o0.renderOrder; m.frustumCulled = false; m.userData.merged = L.length; root.add(m); m.updateMatrixWorld(true);
    const inv = bones.map(bn => new THREE.Matrix4().copy(bn.matrixWorld).invert()); m.bind(new THREE.Skeleton(bones, inv), m.matrixWorld);
    for (const c of L) c.o.parent.remove(c.o); saved += L.length - 1; }
  R.skinned = (R.skinned || 0) + saved; return saved; }
function dpMergeLive(B) { const R = B.R; B.mg = 1; dpPrep(R.root); if (R.core) dpPrep(R.core); R.dLive0 = dpDraws(R.root) + (R.core && R.core.parent === scene ? dpDraws(R.core) : 0);
  try { if (R.lights && R.lights.length) { const LM = new Map(R.lights.map(L => [L.mat, L])), SH = {};   /* the LIGHT strips are all lit by now (their own materials only ran the wake-up): one shared material per colour, so they merge too */
      const sw = o => { if (!o.isMesh || !LM.has(o.material)) return; const L = LM.get(o.material), k = L.c.getHexString(); o.material = SH[k] || (SH[k] = new THREE.MeshBasicMaterial({ color: L.c.clone(), toneMapped: false })); };
      R.root.traverse(sw); if (R.core && R.core.parent === scene) R.core.traverse(sw); } } catch (e) { console.warn('dpMerge lights', e); }
  try { dpMerge(R, R.root); if (R.core && R.core.parent === scene) dpMerge(R, R.core); } catch (e) { console.warn('dpMerge', e); }
  try { dpSkin(R, R.root); if (R.core && R.core.parent === scene) dpSkin(R, R.core); } catch (e) { console.warn('dpSkin', e); }
  R.dLive1 = dpDraws(R.root) + (R.core && R.core.parent === scene ? dpDraws(R.core) : 0); }
function dpDraws(o) { let n = 0; o.traverse(q => { if (q.isMesh) { let v = true; for (let p = q; p; p = p.parent) v = v && p.visible; if (v) n++; } }); return n; }
const BALLMAKE = { spider: dpSpider, drone: dpDrone, turret: dpTurretBall, guard: dpGuard };
function ballSpawn(kind, at, vel, yaw) { const R = BALLMAKE[kind](), K = BALLS.K[kind] || 1; if (BALLS.shape === 'PAD') padWrap(R); dpPrep(R.root); R.kind = kind; R.K = K; R.pk = 1 / Math.sqrt(K); R.root.scale.setScalar(K); for (const s of R.solid || []) { s.x *= K; s.y0 *= K; s.y1 *= K; }
  R.root.position.copy(at).addScaledVector(_bbUp, -BALLS.r * K); R.root.rotation.set(0, yaw, 0); scene.add(R.root); dpPose(R, 0);
  const B = { disc: BALLS.shape !== 'BALL', spin: 0, K, c: at.clone().addScaledVector(_bbUp, BALLS.r * K * .6), R, kind, st: 'fly', vel: vel.clone(), yaw, q: new THREE.Quaternion().setFromAxisAngle(_bbUp, yaw), t: 0, bounce: 0, live: null }; BALLS.list.push(B); while (BALLS.list.length > BALLS.max) ballRemove(BALLS.list[0]); return B; }
function ballRemove(B) { scene.remove(B.R.root); if (B.R.core && B.R.core.parent === scene) scene.remove(B.R.core); if (B.left) for (const n of B.left) scene.remove(n); const i = BALLS.list.indexOf(B); if (i >= 0) BALLS.list.splice(i, 1); }
function ballFloor(x, z, y) { try { const f = floorBelow(x, z, y + .5); return isFinite(f) ? f : y - 99; } catch (e) { return 0; } }
/* (Dec 18, his: "when he broke the building it stayed in mid-air") SUPPORT: a stuck machine (building / built / a wall turret) checks the surface it sits on every .3 s (a ray
   back along its normal); gone -> it FALLS (gravity, turning upright as it drops), lands on what is below and carries on there (upright) */
function ballSupport(B, dt) { if (!B.n || B.falling || !(B.st === 'build' || B.st === 'stick' || (B.st === 'live' && B.kind === 'turret'))) return; if ((B.supT = (B.supT || 0) - dt) > 0) return; B.supT = .3;
  const P = B.R.root.position, o = _bbA.copy(P).addScaledVector(B.n, .15 * B.K), hit = cwRay(o, _bbB.copy(B.n).negate(), .45 * B.K); if (hit) return;
  if (B.n.y > .9 && P.y - ballFloor(P.x, P.z, P.y + .2) < .3) return; B.falling = true; B.vy = 0; B.fq = new THREE.Quaternion().setFromAxisAngle(_bbUp, B.yaw); if (B.R.sb) dpSolidOff(B.R); try { sfxSet('clang', .4, .5, .6); } catch (e) {} }
function ballFall(B, dt) { const R = B.R, P = R.root.position; B.vy -= BALLS.g * dt; P.y += B.vy * dt; R.root.quaternion.slerp(B.fq, Math.min(1, dt * 3)); R.root.updateMatrixWorld(true); const fy = ballFloor(P.x, P.z, P.y + .5);
  if (P.y <= fy) { P.y = fy; R.root.quaternion.copy(B.fq); R.root.updateMatrixWorld(true); B.falling = false; B.n = _bbUp.clone(); B.vy = 0; try { sfxSet('land', .6, .6, .7); sfxSet('clang', .45, .45, .55); } catch (e) {} for (let q = 0; q < 10; q++) try { puff(P.clone(), _bbA.set(rand(-2, 2), rand(.2, 1), rand(-2, 2)), rand(.5, .9), .2, .9, 0xc8c0cc, 0x5a5262, false, .4, 2); } catch (e) {} if (R.st === 'up' && R.solid && R.solid.length) dpSolidOn(R); } }   /* lands + carries on */
function ballTick(B, dt) { const R = B.R, r = BALLS.r * B.K, P = R.root.position; B.t += dt; if (R.mach && !B.grown) dpGrow(B); if (B.st === 'live' && !B.mg && B.t > .05) dpMergeLive(B); ballSupport(B, dt); if (B.falling) ballFall(B, dt);
  if (B.disc && B.st === 'fly') { const c = B.c; B.vel.y -= BALLS.g * .55 * dt; B.spin += dt * 16; const d = _bbC.copy(B.vel).multiplyScalar(dt), L = d.length();   /* the FRISBEE: a flat spinning flight, a little lift */
    let hit = null; try { hit = L > 1e-5 && typeof worldRay === 'function' ? worldRay(c, d.clone().normalize(), L + .05) : null; } catch (e) {} const fy = ballFloor(c.x, c.z, c.y + .2);
    if (!hit && c.y + d.y <= fy) hit = { p: new THREE.Vector3(c.x + d.x, fy, c.z + d.z), n: new THREE.Vector3(0, 1, 0) };
    if (hit) { B.st = 'stick'; B.t = 0; B.n = hit.n.clone().normalize(); B.c.copy(hit.p).addScaledVector(B.n, .005); B.vel.set(0, 0, 0);   /* STICKS: turned to the surface (its yaw kept on a floor, 'up the wall' on a wall) */
      if (B.n.y < .9) R.solid = []; /* (on a wall / ceiling: no upright floor colliders) */ B.q.setFromUnitVectors(_bbUp, B.n); if (B.n.y > .7) B.q.multiply(_bbQ.setFromAxisAngle(_bbUp, B.yaw)); R.root.position.copy(B.c); R.root.quaternion.copy(B.q); R.root.updateMatrixWorld(true);
      try { sfxSet('clang', .45, .6 * (R.pk || 1), .7 * (R.pk || 1)); sfxSet('imp_metal', .35, 1, 1.1); } catch (e) {} for (let q = 0; q < 8; q++) try { spark(B.c, _bbB.copy(B.n).multiplyScalar(2).add(_bbA.set(rand(-2, 2), rand(-2, 2), rand(-2, 2))), .2, .06, q, [2.4, 1.4, .6], { drag: 4 }); } catch (e) {} return; }
    c.add(d); R.root.position.copy(c); R.root.quaternion.setFromAxisAngle(_bbUp, B.yaw + B.spin); R.root.updateMatrixWorld(true); return; }
  if (B.disc && B.st === 'stick') { if (B.t > .4) { B.st = 'build'; R.st = 'packed'; R.t = 0; R.ev0 = 0; dpDeploy(R); } return; }
  if (B.st === 'hop') { const u = Math.min(1, B.t / .65), e = u * u * (3 - 2 * u); R.root.position.lerpVectors(B.h0, B.h1, e); R.root.position.y += Math.sin(u * Math.PI) * 1.2 * B.K; R.root.quaternion.slerpQuaternions(B.hq0, B.hq1, e); R.root.updateMatrixWorld(true);
    if (u >= 1) { B.st = 'live'; B.t = 0; spWake(B); try { sfxSet('land', .5, .7, .8); sfxSet('clang', .35, .5, .6); } catch (e) {} } return; }   /* off the wall: a hop down onto the floor, upright */
  if (B.st === 'fly' || B.st === 'roll') { const c = B.c; B.vel.y -= BALLS.g * dt; c.addScaledVector(B.vel, dt); const fy = ballFloor(c.x, c.z, c.y);
    if (c.y - r <= fy) { c.y = fy + r; if (B.vel.y < -1.2) { B.vel.y *= -.38; B.vel.x *= .8; B.vel.z *= .8; B.bounce++; try { sfxSet('imp_metal', Math.min(.4, -B.vel.y * .08 + .1), 1.2, 1.4); } catch (e) {} } else { B.vel.y = 0; B.st = 'roll'; const k = Math.exp(-2.6 * dt); B.vel.x *= k; B.vel.z *= k; } }
    const hs = Math.hypot(B.vel.x, B.vel.z); if (hs > 1e-3) { _bbB.set(B.vel.z, 0, -B.vel.x).normalize(); B.q.premultiply(_bbQ.setFromAxisAngle(_bbB, hs * dt / r)); }   /* it ROLLS: turns by the distance it covers */
    ballOrient(B);
    if (B.st === 'roll' && hs < .25) { B.st = 'settle'; B.t = 0; B.q0 = B.q.clone(); B.qe = new THREE.Quaternion().setFromAxisAngle(_bbUp, B.yaw); } return; }
  if (B.st === 'settle') { const u = Math.min(1, B.t / .45), e = 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2; B.q.slerpQuaternions(B.q0, B.qe, e); ballOrient(B); if (u >= 1) { B.st = 'wait'; B.t = 0; try { sfxSet('ui', .3, 2, 2.2); } catch (e) {} } return; }   /* it rights itself (a little wobble) */
  if (B.st === 'wait') { B.c.y = ballFloor(B.c.x, B.c.z, B.c.y) + r + (B.t < .3 ? Math.sin(B.t / .3 * Math.PI) * .04 : 0); ballOrient(B); if (B.t > .35) { B.st = 'build'; R.st = 'packed'; R.t = 0; R.ev0 = 0; dpDeploy(R); } return; }   /* a hop, then it pops */
  if (B.st === 'build') { const s0 = DEP.slow; DEP.slow = (s0 || 1) * BALLS.build; dpTick(R, dt); DEP.slow = s0; if (R.st === 'up') { B.st = 'live'; B.t = 0; if (B.kind === 'drone') drWake(B); else if (B.kind === 'guard') gdWake(B); else if (B.kind === 'turret') trWake(B);
      else if (false && B.n && B.n.y < .7) { B.st = 'hop'; B.t = 0; R.root.updateMatrixWorld(true); B.left = []; for (const n of R.shells || []) { scene.attach(n); B.left.push(n); } R.shells = []; B.h0 = R.root.position.clone(); const out = B.h0.clone().addScaledVector(B.n, 1.6 * B.K);
        B.h1 = out.setY(ballFloor(out.x, out.z, out.y)); B.hq0 = R.root.quaternion.clone(); B.hq1 = new THREE.Quaternion().setFromAxisAngle(_bbUp, B.yaw = Math.atan2(B.n.x, B.n.z)); }
      else if (B.kind !== 'walker') spWake(B); } if (B.kind === 'drone' && R.rotors) for (const rt of R.rotors) rt.rotation.y += dt * 38 * (R.spinK || 0); return; }
  if (B.st === 'live') { if (B.left && B.left.length) { const u = B.t, nn = B.n || _bbUp; for (const n of B.left) { if (u > .6) n.position.addScaledVector(nn, -dt * .5 * (B.K || 1) * (DEP.slow || 1)); n.visible = u < 2.2 || (u < 2.7 && Math.sin(u * 50) > 0); } if (u > 2.7) { for (const n of B.left) scene.remove(n); B.left = null; } }   /* (his: "the folded-out pad stays floating") the leftovers SINK into the surface + are gone */ if (B.kind === 'spider') spWalk(B, dt); else if (B.kind === 'drone') drFly(B, dt); else if (B.kind === 'guard') gdFly(B, dt); else if (B.kind === 'turret') trAim(B, dt); } }
/* (Colin: "it unfolds out of a TINY thing ... no size pop in the air") THE THROW STAYS SMALL: in flight / on landing only the PAD shows (the hand-sized case);
   the machine is hidden inside it, then GROWS as it extrudes out of the opened pad (x DPG0 -> 1 over the rise), the parts folding out and up as before */
const DPG0 = .1;
function dpGrow(B) { const R = B.R, m = R.mach; if (B.st !== 'build') { m.visible = B.st === 'live'; if (B.st === 'live') { m.scale.setScalar(1); B.grown = 1; } return; }
  const u = Math.max(0, Math.min(1, (R.t - (PADT - .25)) / 1.35)), e = u * u * (3 - 2 * u); m.visible = u > 0; m.scale.setScalar(DPG0 + (1 - DPG0) * e); if (u >= 1) B.grown = 1; }
function ballOrient(B) { B.R.root.quaternion.copy(B.q); /* (the rig's root sits under the ball's centre, turned with it) */ _bbA.set(0, BALLS.r * B.K, 0).applyQuaternion(B.q); B.R.root.position.copy(B.c).sub(_bbA); B.R.root.updateMatrixWorld(true); }
// ===================================================================== THE SPIDER AT WORK: the tripod gait + the chase + the bite
function spWake(B) { const R = B.R; R.root.updateMatrixWorld(true); B.left = B.left || []; for (const n of R.shells || []) { scene.attach(n); B.left.push(n); }   /* the opened shells stay where it popped (then flicker out) */ B.pos = R.root.position.clone(); B.syaw = B.yaw; B.grp = 0; B.bite = 0; R.root.updateMatrixWorld(true); for (const L of R.legs) L.w.copy(R.root.localToWorld(_bbA.copy(L.home))); B.vel = new THREE.Vector3(); }
/* (Dec 18, his: "they don't attack anything... they just stand there") THE TARGET: the game's own AIM REGISTRY (09 aimCands) -- tier 1 = every real enemy (golems: robots,
   wasps, flyers, crawlers / spiders, mechs, the centipede; hostile bots + drones in modes; clams), tier 2 objectives that are ENEMY structures (hives / nests) only when no
   tier-1 is in range. Never her own team (the registry lists only hostiles). Nearest in range wins; ground-only machines (the spider) skip targets in the air. */
const DPT = { spider: 24, drone: 28, turret: 26, objs: ['hive', 'nest', 'cubehive', 'clam'] };
function spTarget(B, range = DPT.spider, ground = false) { if (typeof aimCands !== 'function') return null; const me = B.pos || B.c; let best = null, bd = range, bt = 9;
  for (const C of aimCands(true)) { if (C.tier > 2 || (C.tier === 2 && !DPT.objs.includes(C.name)) || aimGone(C)) continue; const p = C.pt(); if (!p) continue;
    if (ground && p.y - me.y > 2.6) continue; const d = p.distanceTo(me); if (C.tier < bt || (C.tier === bt && d < bd)) { if (d >= range) continue; bt = C.tier; bd = d; best = { pos: p, C, alive: true }; } }
  return best; }
/* the hit: through the game's own bullet path (the enemy's hurt + death FX, kills counted) at the target's aim point; B.kills counts what this machine finished */
function depHit(T, dmg, from, B) { if (!T || aimGone(T.C)) return false; const p = T.C.pt() || T.pos, dir = p.clone().sub(from).normalize(); let r = null; try { r = bulletHit(p, dir, dmg); } catch (e) {}
  const ref = T.C.ref; if (B && ref && (ref.alive === false || ref.down || ref.dead) && !ref._depK) { ref._depK = 1; B.kills = (B.kills || 0) + 1; BALLS.kills = (BALLS.kills || 0) + 1; } return r; }
/* (Dec 18, his: "spiders can't climb walls... they teleport up onto things -- a crawler should actually crawl up and along walls") THE CRAWL: the walker carries its own
   surface frame (B.U = the surface's up, B.F = forward along it). It steers toward the target (or her) inside that plane; a probe AHEAD finds a wall (a hit whose normal turns
   from its up) and it climbs onto it (U = the wall's normal, F = its old up); a probe UNDER it keeps it on the surface (any slope); over a top edge it wraps onto the next face
   (U = F, F = -U); with nothing under it at all it falls (gravity) until it lands, upright. Every foot plants on ITS surface point (a ray down the walker's U); the body turns to
   the normal (smoothed). Never a teleport: every move is along the surface it is on. */
const _cwR = new THREE.Vector3(), _cwM = new THREE.Matrix4(), _cwQ = new THREE.Quaternion(), _cwP = new THREE.Vector3();
function cwRay(o, d, L) { try { return typeof worldRay === 'function' ? worldRay(o, d, L) : null; } catch (e) { return null; } }
function cwOrtho(B) { B.F.addScaledVector(B.U, -B.F.dot(B.U)); if (B.F.lengthSq() < 1e-6) B.F.set(1, 0, 0).addScaledVector(B.U, -B.U.x); B.F.normalize(); }
function spWalk(B, dt) { const R = B.R, sp = (DEP.slow || 1), K = B.K; dt *= sp; B.t += dt; if (!B.U) { B.U = (B.n && !B.hopped ? B.n : _bbUp).clone(); B.F = new THREE.Vector3(Math.sin(B.yaw), 0, Math.cos(B.yaw)); cwOrtho(B); B.vy = 0; }
  if (B.jet) { spJetTick(B, dt); return; }
  if ((B.tgT = (B.tgT || 0) - dt) <= 0 || (B.tg && aimGone(B.tg.C))) { B.tgT = .4; B.tg = spTarget(B, DPT.spider, false); } const G = B.tg ? (B.tg.pos = B.tg.C.pt() || B.tg.pos, B.tg) : null; let mv = 0;
  /* steer inside the surface plane */
  const goal = G ? G.pos : (player && (player.pos.distanceTo(B.pos) > 2.5 + 1.5 * K || Math.abs(player.pos.y - B.pos.y) > SPJ.gapY) ? player.pos : null);   /* (her up a ledge / down off a platform: still a goal, so it hops) */
  if (goal) { const d = _bbA.subVectors(goal, B.pos), dist = d.length(); d.addScaledVector(B.U, -d.dot(B.U)); if (d.lengthSq() > 1e-6) { d.normalize(); const ang = Math.atan2(_bbB.crossVectors(B.F, d).dot(B.U), B.F.dot(d)), turn = Math.max(-3 * dt, Math.min(3 * dt, ang)); B.F.applyAxisAngle(B.U, turn); cwOrtho(B);
      const near = G ? 1.3 * K : 2 + 1.2 * K; if (dist > near) mv = Math.min(BALLS.spd * Math.sqrt(K), (dist - near) * 2 + .5) * Math.max(0, Math.cos(ang)); } }
  if (G) { const dist = G.pos.distanceTo(B.pos); if (dist <= 1.6 * K) { B.bite -= dt; if (B.bite <= 0) { B.bite = .8; depHit(G, 2, R.body.getWorldPosition(new THREE.Vector3()), B);
      const hp = R.body.getWorldPosition(_bbA); for (let q = 0; q < 6; q++) try { spark(hp, _bbB.set(rand(-2, 2), rand(0, 2), rand(-2, 2)), .2, .07, q, [2.6, .5, .4], { drag: 3 }); } catch (e) {} try { sfxSet('imp_metal', .35, 1.5, 1.7); } catch (e) {} } } }
  if (goal) spJetWant(B, goal, G, dt);
  /* move along the surface: a wall ahead -> climb it; else step, then stick to what is under it (or wrap over an edge, or fall) */
  const step = mv * dt, eye = _cwP.copy(B.pos).addScaledVector(B.U, .35 * K); B.vel.copy(B.F).multiplyScalar(mv);
  const ahead = step > 0 ? cwRay(eye, B.F, step + .55 * K) : null;
  if (ahead && ahead.n.dot(B.U) < .5) { const oldU = B.U.clone(); B.U.copy(ahead.n); B.F.copy(oldU); cwOrtho(B); B.pos.copy(ahead.p); B.vy = 0; try { sfxSet('clang', .18, 1.4, 1.6); } catch (e) {} }
  else { B.pos.addScaledVector(B.F, step); const under = cwRay(_cwP.copy(B.pos).addScaledVector(B.U, .5 * K), _bbC.copy(B.U).negate(), 1.3 * K);
    if (under) { B.pos.copy(under.p); if (under.n.dot(B.U) < .999) { B.U.lerp(under.n, Math.min(1, dt * 10)).normalize(); cwOrtho(B); } B.vy = 0; }
    else { const wrapO = _cwP.copy(B.pos).addScaledVector(B.F, -.3 * K), wrap = cwRay(wrapO.addScaledVector(B.U, -.2 * K), _bbC.copy(B.F).negate(), .8 * K);   /* over a top edge: onto the next face */
      if (wrap && wrap.n.dot(B.U) < .5) { const oldU = B.U.clone(); B.U.copy(wrap.n); B.F.copy(oldU).negate(); cwOrtho(B); B.pos.copy(wrap.p); }
      else { B.vy -= BALLS.g * dt; B.pos.y += B.vy * dt; B.U.lerp(_bbUp, Math.min(1, dt * 4)).normalize(); cwOrtho(B); const fy = ballFloor(B.pos.x, B.pos.z, B.pos.y + .5); if (B.pos.y <= fy) { B.pos.y = fy; B.vy = 0; B.U.copy(_bbUp); cwOrtho(B); } } } }   /* nothing at all: it FALLS, lands upright */
  _cwR.crossVectors(B.U, B.F).normalize(); _cwM.makeBasis(_cwR, B.U, B.F); _cwQ.setFromRotationMatrix(_cwM); R.root.position.copy(B.pos); R.root.quaternion.slerp(_cwQ, Math.min(1, dt * 12)); R.root.updateMatrixWorld(true);
  /* the TRIPOD GAIT on the surface: each foot's home (led by the motion) projected onto ITS surface along -U */
  const stepping = R.legs.some(L => L.st); for (const L of R.legs) { if (L.st) { L.t += dt; const u = Math.min(1, L.t / .17), e = u * u * (3 - 2 * u); L.w.lerpVectors(L.from, L.to, e).addScaledVector(B.U, Math.sin(u * Math.PI) * .12 * K); if (u >= 1) { L.st = 0; L.w.copy(L.to); try { if (Math.random() < .35) sfxSet('ui', .05, 2.6, 3); } catch (e) {} } continue; }
    R.root.localToWorld(_bbA.copy(L.home)).addScaledVector(B.vel, .16); const fh = cwRay(_bbB.copy(_bbA).addScaledVector(B.U, .6 * K), _bbC.copy(B.U).negate(), 1.4 * K); if (fh) _bbA.copy(fh.p);
    if (!stepping && L.grp === B.grp && L.w.distanceTo(_bbA) > (mv > .1 ? .16 : .06) * K) { L.st = 1; L.t = 0; L.from.copy(L.w); L.to.copy(_bbA); } }
  if (!R.legs.some(L => L.st)) B.grp = 1 - B.grp;
  spLift(R, SPD.Hb + Math.sin(B.t * 18) * .012 * Math.min(1, mv), 1, true); }
/* (Dec 18, Colin: a spider landed on a flying platform and was stuck there until he broke it) THE JET HOP, as the enemy pink walkers do (05j: crouch, jump,
   the belly jet's plume + its pfft puffs -- the same SPJET cone + sound): when its goal (a target, or her) is out of walking reach -- a drop / a rise of more
   than SPJ.gapY, or no progress for SPJ.stuck s -- it crouches, then JETS on a short arc to a landing spot by the goal (on the floor under it); anything it
   meets on the way (a wall, a platform, a roof) it lands ON, turned to that surface, and walks on from there. No landing spot = the nearest floor below. */
const SPJ = { gapY: 1.6, stuck: 1.6, far: 16, cd: 1.2, crouch: .28, g: 15, apex: 1.6, n: { hops: 0, landSurf: 0 } };
function spJetWant(B, goal, G, dt) { const K = B.K; if ((B.jcd = (B.jcd || 0) - dt) > 0) return; const dy = goal.y - B.pos.y, hd = Math.hypot(goal.x - B.pos.x, goal.z - B.pos.z), d = Math.hypot(hd, dy), near = B.jnear != null ? B.jnear : (G ? 1.3 : 2.2) * K + .6;
  if (d <= near + .4 && Math.abs(dy) <= SPJ.gapY) { B.jprog = null; return; }
  if (!B.jprog) B.jprog = { t: 0, d }; B.jprog.t += dt; if (d < B.jprog.d - .5) { B.jprog.t = 0; B.jprog.d = d; }
  const gap = Math.abs(dy) > SPJ.gapY && hd < SPJ.far, stuck = B.jprog.t > SPJ.stuck;
  if (gap || stuck) spJetStart(B, goal, G); }
function spJetStart(B, goal, G) { const K = B.K, f = _bbA.set(goal.x - B.pos.x, 0, goal.z - B.pos.z); const hd = f.length() || 1; f.multiplyScalar(1 / hd);
  const upTo = goal.y - B.pos.y > SPJ.gapY, stop = upTo ? (B.jup || .7) : B.jstop != null ? B.jstop : (G ? 1.2 : 2.2) * K, L = new THREE.Vector3(goal.x - f.x * Math.min(stop, hd * .6), goal.y + 1, goal.z - f.z * Math.min(stop, hd * .6));   /* (up onto a ledge: land right by it, on top) */ let fy = ballFloor(L.x, L.z, L.y + 1);
  if (!(fy > L.y - 12)) { L.set(B.pos.x + f.x * 1.5, B.pos.y, B.pos.z + f.z * 1.5); fy = ballFloor(L.x, L.z, B.pos.y); }   /* nothing by the goal: the nearest floor below */
  L.y = fy; const T = Math.max(.55, Math.min(1.5, Math.hypot(L.x - B.pos.x, L.z - B.pos.z) / 7 + Math.abs(L.y - B.pos.y) * .05 + .3)), up = Math.max(B.pos.y, L.y) + SPJ.apex * Math.sqrt(K) - B.pos.y;
  const g = SPJ.g, vy = Math.max(Math.sqrt(2 * g * Math.max(.3, up)), (L.y - B.pos.y) / T + .5 * g * T);
  B.jet = { st: 'crouch', t: 0, T, L, v: new THREE.Vector3((L.x - B.pos.x) / T, vy, (L.z - B.pos.z) / T), g, p0: B.pos.clone() }; B.jcd = SPJ.cd; B.jprog = null; SPJ.n.hops++;
  try { sfxSet('servo', .3, 1.3, 1.4); } catch (e) {} }
function spJetFx(B, on, dt) { const R = B.R; if (!R.plume && typeof SPJET !== 'undefined') { R.plume = new THREE.Mesh(SPJET.geo, SPJ.mat || (SPJ.mat = (m => { m.color.setRGB(2.4, .5, 1.1); return m; })(SPJET.mat.clone()))); R.plume.position.set(0, -.05, 0); R.plume.scale.set(.55, .35, .55); R.plume.renderOrder = 6; R.plume.frustumCulled = false; R.body.add(R.plume); }
  if (R.plume) { R.plume.visible = on; if (on) R.plume.scale.y = .28 + Math.random() * .18; }
  if (on) { B.jpuff = (B.jpuff || 0) - dt; if (B.jpuff <= 0) { B.jpuff = .05; const p = R.body.getWorldPosition(_bbB).addScaledVector(_bbUp, -.25 * B.K); try { puff(p.clone(), new THREE.Vector3(rand(-.4, .4), -rand(2, 3.5), rand(-.4, .4)), .35, .12, .45, 0xffc0e0, 0x5a2a48, true, .7, 3); } catch (e) {} }
    B.jsnd = (B.jsnd || 0) - dt; if (B.jsnd <= 0) { B.jsnd = rand(.22, .32); const nr = Math.max(0, 1 - player.pos.distanceTo(B.pos) / 26); try { if (nr > 0 && !sfxPick('fj_pfft', .3 * nr, .9, 1.1, .05)) sfxSet('whoosh', .12 * nr, 1.4, 1.6); } catch (e) {} } } }
function spJetLand(B, p, n) { const J = B.jet; B.jet = null; B.pos.copy(p); B.U = n.clone().normalize(); B.F.copy(J.v).setY(B.U.y > .7 ? 0 : J.v.y); if (B.F.lengthSq() < 1e-4) B.F.set(1, 0, 0); B.F.normalize(); cwOrtho(B); B.vy = 0;
  spJetFx(B, false, 0); _cwR.crossVectors(B.U, B.F).normalize(); _cwM.makeBasis(_cwR, B.U, B.F); _cwQ.setFromRotationMatrix(_cwM); B.R.root.position.copy(B.pos); B.R.root.quaternion.copy(_cwQ); B.R.root.updateMatrixWorld(true); for (const L of B.R.legs) { L.st = 0; B.R.root.localToWorld(L.w.copy(L.home)); } try { sfxSet('land', .45, .8, .9); sfxSet('clang', .3, 1.2, 1.3); } catch (e) {} if (B.U.y < .7) SPJ.n.landSurf++;
  try { puff(B.pos.clone(), new THREE.Vector3(0, 1, 0), .4, .2, .8, 0x8a8aa0, 0x2a2a38, false, .5, 3); } catch (e) {} }
function spJetTick(B, dt) { const J = B.jet, R = B.R, K = B.K; J.t += dt;
  if (J.st === 'crouch') { spLift(R, SPD.Hb * (1 - .45 * Math.min(1, J.t / SPJ.crouch)), 1, true); R.root.position.copy(B.pos); R.root.updateMatrixWorld(true); if (J.t >= SPJ.crouch) { J.st = 'air'; J.t = 0; B.U.copy(_bbUp); try { sfxSet('whoosh', .3, .9, 1.1); } catch (e) {} } return; }
  const o = B.pos.clone(); J.v.y -= J.g * dt; B.pos.addScaledVector(J.v, dt); const seg = _bbC.subVectors(B.pos, o), L = seg.length();
  if (L > 1e-4 && J.t > .08) { const hit = cwRay(o, seg.clone().multiplyScalar(1 / L), L + .3 * K); if (hit && hit.n.dot(J.v) < 0) { spJetLand(B, hit.p, hit.n); return; } }
  if (J.v.y < 0) { const fy = ballFloor(B.pos.x, B.pos.z, o.y + .2); if (B.pos.y <= fy) { spJetLand(B, B.pos.setY(fy), _bbUp); return; } }
  if (J.t > 4) { spJetLand(B, B.pos.setY(ballFloor(B.pos.x, B.pos.z, B.pos.y + 1)), _bbUp); return; }
  spJetFx(B, J.t < J.T * .55 || (J.v.y < 0 && B.pos.y - J.L.y < 1.2 * K), dt);   /* the jet: the push off, then a landing burst */
  const f = _bbA.set(J.v.x, 0, J.v.z); if (f.lengthSq() > .01) { B.F.copy(f.normalize()); } B.U.copy(_bbUp); cwOrtho(B);
  _cwR.crossVectors(B.U, B.F).normalize(); _cwM.makeBasis(_cwR, B.U, B.F); _cwQ.setFromRotationMatrix(_cwM); R.root.position.copy(B.pos); R.root.quaternion.slerp(_cwQ, Math.min(1, dt * 10)); R.root.updateMatrixWorld(true);
  for (const L2 of R.legs) { R.root.localToWorld(_bbB.copy(L2.home).multiplyScalar(.7)).addScaledVector(_bbUp, -.25 * K); L2.w.lerp(_bbB, Math.min(1, dt * 14)); L2.st = 0; }   /* legs tucked under, hanging */
  spLift(R, SPD.Hb, 1, true); }
/* (Colin is making our own attack spider: a ball that unfolds, walks, jet-hops.) THE SWAP POINT: spAnim(B) names the state a model's clips play --
   'ball' (thrown / rolling), 'unfold' (the build), 'walk' / 'idle' (live on a surface), 'crouch' / 'jet' (the hop), 'fall'. A rigged model with those
   clips replaces the procedural rig inside the same states (docs/DEPLOY_MOTION.md, "SPIDER MODEL SWAP"); the motion code above stays. */
function spAnim(B) { if (B.st === 'fly' || B.st === 'roll' || B.st === 'stick' || B.st === 'settle' || B.st === 'wait') return 'ball'; if (B.st === 'build') return 'unfold'; if (B.falling) return 'fall';
  if (B.jet) return B.jet.st === 'crouch' ? 'crouch' : 'jet'; return B.vel && B.vel.lengthSq() > .04 ? 'walk' : 'idle'; }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'DEPLOY SIZE: ' + (DSZ.mode === 'SMALL' ? 'SMALL (walker-sized, cute)' : 'BIG (the old sizes)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); DSZ.mode = DSZ.mode === 'SMALL' ? 'BIG' : 'SMALL'; try { localStorage.setItem('jax.depsize', DSZ.mode); } catch (er) {} dszApply(); l(); }); perfRow('DEPLOY', b); }, 0);
// ---- wired in: the tick, the workshop button, perf
update = (up => function (dt) { const r = up.apply(this, arguments); try { if (!selecting && BALLS.list.length) { for (const B of BALLS.list.slice()) ballTick(B, dt * (B.st === 'build' || B.st === 'live' ? 1 : (DEP.slow || 1))); if (DRBOLTS.length) boltTick(dt * (DEP.slow || 1)); } } catch (e) { if (!BALLS.err++) console.warn('balls', e); } return r; })(update);
setTimeout(() => { if (window.JAX) window.JAX.balls = { BALLS, throw: k => ballThrow(k), spawn: (k, at, v, yaw = 0) => ballSpawn(k, at, v, yaw), list: BALLS.list };
  if (typeof perfRow === 'function') { const b = document.createElement('button'), l = () => b.textContent = 'DEPLOY SHAPE: ' + (BALLS.shape === 'PAD' ? 'PAD (tiny, opens like a book)' : BALLS.shape === 'DISC' ? 'DISC (sticky frisbee)' : 'BALL (rolls, pops)'); l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); BALLS.shape = BALLS.shape === 'PAD' ? 'DISC' : BALLS.shape === 'DISC' ? 'BALL' : 'PAD'; try { localStorage.setItem('jax.depshape2', BALLS.shape); } catch (er) {} l(); }); perfRow('DEBUG', b); }
  if (typeof perfStep === 'function') { perfStep('BALL BUILD SPEED (x)', () => BALLS.build, v => { BALLS.build = +(+v).toFixed(2); try { localStorage.setItem('jax.ballbuild', BALLS.build); } catch (e) {} }, .1, .2, 3, v => 'x' + (+v).toFixed(1), 'DEBUG');
    perfStep('SPIDER SPEED (m/s)', () => BALLS.spd, v => { BALLS.spd = +(+v).toFixed(1); try { localStorage.setItem('jax.spiderspd', BALLS.spd); } catch (e) {} }, .2, .6, 6, v => (+v).toFixed(1) + ' m/s', 'DEBUG'); } }, 0);
// ================================================================ BUILD BY THROWING (board item 4; Colin, Dec 18: "a build ball ... loaded into the grenade slot through
// the THROWABLES picker ... she throws it; where it lands the little BUILDER ROBOTS come out and build the hive there ... it snaps to a HEX PLATE"). Kind 'hive' in
// the picker (TPK, 05s): thrown like a grenade (05s calls ballSpawn('hive', ...), which hands it here). A small HEX PAD flies, lands, SLIDES onto the nearest
// board plate (12q boardPlateAt, 3.2 m reach), its lid flips open, HPD.bots little builder bots pop out of it and carry the hive's pieces in (05zl bldJob, solo
// mode: each piece arcs from the kit pile with a bot riding over it on a tractor beam); the seam sweep, the glow blocks light in her colour, boardClaim(id, 0),
// the bots fly back in, the pad sinks. Off the board it builds where it lands (no claim). A plate that is not there / already has her hive = a fizzle + the
// pad comes back (ammo refunded). The hive keeps a STATIC box. Debug: JAX.hpd (HPD.n counts, HPD.hives, throw: JAX.hpd.drop(x, z)).
const HPD = { reach: 3.2, bots: 3, list: [], hives: [], n: { thrown: 0, landed: 0, built: 0, claimed: 0, fizz: 0 } };
function hpdMats() { if (HPD.M) return HPD.M; const c = typeof brdTeamCol === 'function' ? brdTeamCol(0) : new THREE.Color(0x5dff6e);
  return HPD.M = { body: dpPl(new THREE.MeshStandardMaterial({ color: 0x4a5660, roughness: .4, metalness: .7 }), .4), lid: dpPl(new THREE.MeshStandardMaterial({ color: 0x6a7884, roughness: .35, metalness: .6 }), .4),
    glow: new THREE.MeshStandardMaterial({ color: 0x0a1a10, emissive: c.clone().multiplyScalar(2.4), roughness: .5 }), beam: new THREE.MeshBasicMaterial({ color: c.clone().multiplyScalar(1.6), transparent: true, opacity: .35, blending: THREE.AdditiveBlending, depthWrite: false }), col: c }; }
function hpdPadMesh() { const M = hpdMats(), g = new THREE.Group(), r = .42;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.06, .1, 6), M.body); body.position.y = .05; g.add(body);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(r * .9, r * .9, .02, 6, 1, true), M.glow); ring.position.y = .1; g.add(ring);
  const hinge = new THREE.Group(); hinge.position.set(0, .1, -r * .86); g.add(hinge);   /* the lid hinges on its back edge */
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(r * .84, r * .84, .04, 6), M.lid); lid.position.set(0, .02, r * .86); hinge.add(lid);
  const eye = new THREE.Mesh(new THREE.CircleGeometry(.12, 6).rotateX(-Math.PI / 2), M.glow); eye.position.set(0, .041, r * .86); hinge.add(eye);
  for (const m of [body, lid]) m.castShadow = true; g.userData = { hinge }; dpPrep(g); return g; }
function hpdBotMesh() { const M = hpdMats(), g = new THREE.Group();
  const b = new THREE.Mesh(new THREE.SphereGeometry(.13, 12, 8), M.lid); b.scale.y = .8; g.add(b);
  const e = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 6), M.glow); e.position.set(0, .01, .11); g.add(e);
  const ro = new THREE.Mesh(new THREE.BoxGeometry(.34, .015, .04), M.body); ro.position.y = .12; g.add(ro);
  const beam = new THREE.Mesh(new THREE.ConeGeometry(.16, .5, 10, 1, true), M.beam); beam.position.y = -.3; beam.visible = false; g.add(beam);
  g.userData = { ro, beam }; b.castShadow = true; g.scale.setScalar(1.5); dpPrep(g); return g; }
function hpdSpawn(at, vel, yaw) { const m = hpdPadMesh(); m.position.copy(at); scene.add(m); const D = { m, st: 'fly', t: 0, vel: vel.clone(), yaw, bots: [], plate: null }; HPD.list.push(D); HPD.n.thrown++;
  try { sfxWhoosh(); } catch (e) {} return D; }
function hpdHiveBlocks() { return typeof CBK !== 'undefined' && CBK.flyer ? CBK.flyer.blocks : [[0, .25, 0, 2.4, .5, 2.4, 0, 0], [0, 1.1, 0, 1.5, 1.2, 1.5, 0, 0], [0, 1.95, 0, .9, .5, .9, 1, 0], [0, 2.5, 0, .4, .6, .4, 1, 0]]; }
function hpdFizz(D, why) { HPD.n.fizz++; D.st = 'fizz'; D.t = 0; try { lootToast(why, 0xff6a7a); } catch (e) {} try { sfxSet('ui', .4, .6, .65); } catch (e) {}
  try { if (typeof TPK !== 'undefined') { TPK.ammo.hive = (TPK.ammo.hive || 0) + 1; if (typeof tpkUI === 'function') tpkUI(); } } catch (e) {} }   /* (the pad comes back: refunded) */
function hpdLand(D) { HPD.n.landed++; const p = D.m.position; let pl = null;
  if (typeof boardPlateAt === 'function' && typeof BRD !== 'undefined' && BRD.on) { let best = null, bd = HPD.reach; for (const q of boardPlates()) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < bd) { bd = d; best = q; } }
    if (!best) return hpdFizz(D, 'NO BUILD PLATE HERE -- THROW IT ONTO A HEX PLATE'); if (HPD.hives.some(H => H.plate === best.id)) return hpdFizz(D, 'THAT PLATE ALREADY HAS YOUR HIVE');
    pl = { id: best.id, center: best.center.clone() }; }
  D.plate = pl; D.p0 = p.clone(); D.p1 = pl ? pl.center.clone() : p.clone(); D.st = 'slide'; D.t = 0; D.yaw1 = Math.PI / 6 + Math.round((D.yaw - Math.PI / 6) / (Math.PI / 3)) * Math.PI / 3;
  try { sfxSet('land', .5, .9, 1); sfxSet('clang', .35, 1.1, 1.2); } catch (e) {} }
function hpdBuild(D) { const site = D.p1.clone(), up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion().setFromAxisAngle(up, D.yaw1), blocks = hpdHiveBlocks(), M = hpdMats(), K = typeof CBK !== 'undefined' && CBK.flyer ? CBK.flyer : { h: 3 };
  const f = new THREE.Vector3(Math.sin(D.yaw1), 0, Math.cos(D.yaw1)), side = new THREE.Vector3(f.z, 0, -f.x); if (player && side.dot(_bbA.subVectors(player.pos, site)) > 0) side.negate();   /* (the kit pile on the far side from her: she sees the build) */
  D.job = bldJob({ pieces: blocks.map(b => ({ p: site.clone().add(new THREE.Vector3(b[0], b[1], b[2]).applyQuaternion(q)), q: q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(up, b[7] || 0)), s: new THREE.Vector3(b[3], b[4], b[5]) })),
    up, site, side, robot: BDR.on, from: D.m.position.clone().setY(D.m.position.y + .3), h: K.h || 3, col: [M.col.r * 3, M.col.g * 3, M.col.b * 3], onDone: J => hpdDone(D, J, blocks) });
  if (D.job.meshes) D.job.meshes.forEach((m, k) => { m.material.color.setHex(blocks[k][6] ? 0x9affb0 : k % 3 ? 0x8e98a6 : 0x6f7a88); m.material.metalness = .55; m.material.roughness = .38; }); }   /* (lighter than the deploy shell: it reads at night) */
function hpdDone(D, J, blocks) { const M = hpdMats(); const i = BLD.jobs.indexOf(J); if (i >= 0) BLD.jobs.splice(i, 1);   /* (off the builder's list: its sweep no longer repaints the glow) */
  const mn = new THREE.Vector3(1e9, 1e9, 1e9), mx = new THREE.Vector3(-1e9, -1e9, -1e9);
  D.glow = blocks; J.meshes.forEach((m, k) => { m.geometry.computeBoundingBox(); const bb = m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld); mn.min(bb.min); mx.max(bb.max); });
  const st0 = { min: mn, max: mx, m: null, surf: 'metal' }; try { STATIC.push(st0); } catch (e) {}
  const H = { plate: D.plate ? D.plate.id : null, site: D.p1.clone(), meshes: J.meshes, st0, job: J }; HPD.hives.push(H); HPD.n.built++;
  if (D.plate && typeof boardClaim === 'function') { try { boardClaim(D.plate.id, 0); HPD.n.claimed++; } catch (e) { console.warn('hpd claim', e); } }
  try { lootToast(D.plate ? 'HIVE BUILT -- THE PLATE IS YOURS' : 'HIVE BUILT', 0x7dff8a); } catch (e) {} try { sfxSet('powerup', .4, 1.2, 1.3); } catch (e) {}
  D.st = 'home'; D.t = 0; }
/* the bots: out of the pad, then each rides a flying piece (over it, beam on) or waits over the next piece in the pile; home = back into the pad */
function hpdBots(D, dt) { const J = D.job, up = _bbUp, pad = _bbB.copy(D.m.position).addScaledVector(up, .12);
  D.bots.forEach((b, i) => { const U = b.m.userData; U.ro.rotation.y += dt * 40; b.t += dt; let tgt = null, carry = false;
    if (D.st === 'bots') { const u = Math.min(1, b.t / .5), a = D.yaw1 + i / HPD.bots * 6.283; tgt = _bbC.copy(pad).add(_bbA.set(Math.cos(a) * .9 * u, 1.4 * Math.sin(u * Math.PI * .5), Math.sin(a) * .9 * u)); }
    else if (D.st === 'build' && J) { if (b.k && b.k.st !== 'fly') b.k = null;
      if (!b.k) b.k = J.pieces.find(k => k.st === 'fly' && !D.bots.some(o => o.k === k)) || null;
      if (b.k) { tgt = _bbC.copy(b.k.cur.p).addScaledVector(up, b.k.P.s.y / 2 + .45); carry = true; }
      else { const w = J.pieces.filter(k => k.st === 'wait'), k = w[i % Math.max(1, w.length)]; tgt = k ? _bbC.copy(k.cur.p).addScaledVector(up, k.P.s.y / 2 + .7 + Math.sin(b.t * 3 + i) * .1) : _bbC.copy(J.site).addScaledVector(up, (J.o.h || 3) + .6 + i * .2).add(_bbA.set(Math.cos(b.t * 2 + i * 2.1) * 1.4, 0, Math.sin(b.t * 2 + i * 2.1) * 1.4)); } }
    else if (D.st === 'home') tgt = _bbC.copy(pad);
    if (!tgt) return; const k = carry ? 1 - Math.exp(-dt * 30) : 1 - Math.exp(-dt * 9); b.m.position.lerp(tgt, k);
    const d = _bbA.subVectors(tgt, b.m.position); if (d.lengthSq() > .01) b.m.rotation.y = Math.atan2(d.x, d.z); b.m.rotation.z = Math.sin(b.t * 6 + i) * .12;
    U.beam.visible = carry; if (carry) U.beam.scale.y = 1 + Math.sin(b.t * 20) * .1; });
  if (D.st === 'home') { let all = true; for (const b of D.bots) { const dd = b.m.position.distanceTo(pad); b.m.scale.setScalar(Math.max(.01, Math.min(1, dd / .6))); if (dd > .12) all = false; } return all; } return false; }
function hpdTick(D, dt) { const m = D.m, P = m.position, U = m.userData; D.t += dt;
  if (D.st === 'fly') { D.vel.y -= BALLS.g * dt; P.addScaledVector(D.vel, dt); m.rotation.y += dt * 14; m.rotation.x = Math.sin(D.t * 9) * .2; const fy = ballFloor(P.x, P.z, P.y);
    if (P.y <= fy) { P.y = fy; m.rotation.x = 0; hpdLand(D); } else if (D.t > 6) { D.st = 'sink'; D.t = 0; } return; }
  if (D.st === 'slide') { const u = Math.min(1, D.t / .4), e = u * u * (3 - 2 * u); P.lerpVectors(D.p0, D.p1, e); P.y += Math.sin(u * Math.PI) * .35; m.rotation.y += (D.yaw1 - m.rotation.y) * Math.min(1, dt * 12);
    if (u >= 1) { P.copy(D.p1); m.rotation.y = D.yaw1; D.st = 'open'; D.t = 0; try { sfxSet('clang', .4, .8, .9); } catch (e) {} } return; }
  if (D.st === 'open') { const u = Math.min(1, D.t / .45), e = 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2; U.hinge.rotation.x = -e * 1.9;
    if (u >= 1) { D.st = 'bots'; D.t = 0; for (let i = 0; i < (BDR.on ? 0 : HPD.bots); i++) { const b = { m: hpdBotMesh(), t: -i * .12, k: null }; b.m.position.copy(P).addScaledVector(_bbUp, .1); scene.add(b.m); D.bots.push(b); } try { sfxSet('ui', .4, 1.5, 1.7); } catch (e) {} } return; }
  if (D.st === 'bots') { hpdBots(D, dt); if (D.t > .75) { D.st = 'build'; D.t = 0; hpdBuild(D); } return; }
  if (D.st === 'build') { hpdBots(D, dt); return; }   /* (hpdDone, from the job, moves it on) */
  if (D.st === 'home') { if (D.glow) { D.job.meshes.forEach((m, k) => { if (D.glow[k][6]) m.material = hpdMats().glow; }); D.glow = null; }   /* (a frame after the job's last repaint) */
    if (hpdBots(D, dt) || D.t > 2.5) { for (const b of D.bots) scene.remove(b.m); D.bots = []; D.st = 'shut'; D.t = 0; } return; }
  if (D.st === 'shut') { U.hinge.rotation.x = -1.9 * Math.max(0, 1 - D.t / .3); if (D.t > .5) { D.st = 'sink'; D.t = 0; } return; }
  if (D.st === 'fizz') { m.scale.setScalar(Math.max(.01, 1 - D.t / .4)); if (D.t > .4) hpdRemove(D); return; }
  if (D.st === 'sink') { P.y -= dt * .25; if (D.t > 1.2) hpdRemove(D); } }
function hpdRemove(D) { scene.remove(D.m); for (const b of D.bots) scene.remove(b.m); const i = HPD.list.indexOf(D); if (i >= 0) HPD.list.splice(i, 1); }
/* the picker kind: ballSpawn('hive', ...) (what 05s calls for a TPK mine kind) is this pad */
BALLMAKE.hive = () => null;
ballSpawn = (f => function (kind, at, vel, yaw) { if (kind === 'hive') return hpdSpawn(at, vel, yaw); return f.apply(this, arguments); })(ballSpawn);
update = (up => function (dt) { const r = up.apply(this, arguments); try { if (!selecting && HPD.list.length) for (const D of HPD.list.slice()) hpdTick(D, dt); } catch (e) { if (!HPD.err++) console.warn('hpd', e); } return r; })(update);
HPD.err = 0;
setTimeout(() => { try { if (typeof TPK_K !== 'undefined' && !TPK_K.hive) { TPK_K.hive = { n: 'HIVE', c: '#7dff8a' }; TPK_MINE.push('hive'); TPK.ammo.hive = 3; THR.K.hive = { i: '', c: TPK_K.hive.c, n: TPK_K.hive.n };
    TPK_IC.hive = '<path d="M12 3.5l7 4v8l-7 4-7-4v-8z" fill="currentColor"/><path d="M12 8.2l3.4 2v3.8L12 16l-3.4-2v-3.8z" fill="#0b1220"/><path d="M12 10.4l1.5.9v1.7l-1.5.9-1.5-.9v-1.7z" fill="currentColor"/>'; } } catch (e) { console.warn('hpd tpk', e); }
  if (window.JAX) window.JAX.hpd = { HPD, drop: (x, z, h = 6) => { const y = typeof ballFloor === 'function' ? ballFloor(x, z, 50) : 0; return hpdSpawn(new THREE.Vector3(x, y + h, z), new THREE.Vector3(0, 0, 0), player ? player.yaw : 0); } }; }, 0);
/* (Dec 18, Colin: "crates also have no self illumination" -- a dark crate on the crosswalk read as a black lump) the SELF-LIGHT sweep for props whose
   materials never got the heroes' albedo self-light: the city's crate cells (01 CRATEMAT body), the red barrels (old body / band, the barrel model + its
   low LOD: 05i), the loot-test crate (05g LTC). One shared material each, patched in place: no new materials, no draw change. Retried until each exists. */
const SLW = { done: new Set(), n: 0 };
function slwSweep() { const L = [];
  try { if (typeof CRATEMAT !== 'undefined') L.push(['crate', CRATEMAT[0]]); } catch (e) {}
  try { if (typeof barrelMat !== 'undefined') L.push(['barrel', barrelMat], ['barrelBand', barrelBand]); } catch (e) {}
  try { if (typeof BARREL !== 'undefined' && BARREL.mat) L.push(['barrelModel', BARREL.mat]); } catch (e) {}
  try { if (typeof BLOD !== 'undefined' && BLOD.mat) L.push(['barrelLo', BLOD.mat]); } catch (e) {}
  try { if (typeof LTC !== 'undefined') L.push(['lootCrate', LTC.body], ['lootBand', LTC.band]); } catch (e) {}
  for (const [k, m] of L) { if (!m || SLW.done.has(m) || !m.isMeshStandardMaterial) continue; if (m.userData && m.userData.glowP) { SLW.done.add(m); continue; }
    try { glowPatch(m, { self: 1, kC: 1.4, vC: .5, kM: 1.1, vM: .55 }); SLW.done.add(m); SLW.n++; (SLW.k = SLW.k || []).push(k); } catch (e) {} }
  return SLW.n; }
setTimeout(function slwLoop() { slwSweep(); if ((SLW.tries = (SLW.tries || 0) + 1) < 30) setTimeout(slwLoop, 2000); }, 0);
setTimeout(() => { if (window.JAX) window.JAX.slw = SLW; }, 0);
