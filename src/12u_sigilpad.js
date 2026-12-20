// ================================================================ THE SIGIL PAD (Colin: "a REAL PLATFORM made of the sigil's pieces, not a flat projected decal";
// refs images/reference/sigil_pad/sigil_closed_colin.jpg + sigil_expanded_colin.jpg, the loading-screen sigil of 08g). ?sb=sigilpad (DEV PLACES: SIGIL PAD).
// (2nd pass, Colin on 2386: "needs to be more 3-D boxes glowing"; the cyan triangle outline round the pad GONE; sink further + rebound more, a SLAM much more.)
// GLOWING BLOCKS: the sigil's shape is built from chunky 3-D blocks -- every block is ONE unit-cube geometry (a subdivided core whose faces glow from their
// edges in to a dark centre, + a bright outset edge frame, by vertex colour), tinted per instance (cyan / pink). The outer triangle = three rows of blocks,
// the corner triangles = glowing prisms, the ticks / runes / beads / dots / reticle = blocks. A dark metal deck (her floor) + two metal bands under them.
// Always slowly moving: the rings counter-rotate (the tick ring TICKS round in steps), the dots drift, the bar blocks bob in a ripple.
// LAND: the pad sinks under her and springs back (a damped spring sized so its deepest point = SINK x her landing speed; a SLAM uses SLAM SINK and less
// damping: deeper, a bigger rebound + overshoot), tipped toward where she landed; she RIDES it down and up (pinned to the deck through the bounce); three
// THRUSTERS under the corners (additive cones, no glow balls / discs) flare with the sink. Then it EXPANDS (staggered per piece); step off -> it closes.
// CHEAP: 7 draws (deck, 2 bands, the blocks, the prisms, the spokes, the thrusters), all repeats instanced, materials compiled at build -- 0 compiles in play.
// REUSABLE: sigPadMake({ seed, R, colA, colB, beads, dots }) -> a pad (its own collider box + tick).
// Perf SIGIL PAD: RE-LAND, SLAM LAND, SINK, SLAM SINK, REBOUND, EXPAND SPEED, STATE. Debug: JAX.sigpad = { stat(), reland(h), slam(h), sim(t, v, slam), cam(), state() }.
const SIGPAD = { sb: /[?&]sb=sigilpad\b/.test(location.search), built: false, list: [], expT: .9, closeT: 1.2, sink: .3, slamSink: .9, rebound: .25, state: 'AUTO', cam: null, log: [], forceSlam: false };
try { const s = JSON.parse(localStorage.getItem('jax.sigpad') || '{}'); for (const k of ['expT', 'sink', 'slamSink', 'rebound']) if (s[k] != null) SIGPAD[k] = s[k]; } catch (e) {}
function spSave() { try { localStorage.setItem('jax.sigpad', JSON.stringify({ expT: SIGPAD.expT, sink: SIGPAD.sink, slamSink: SIGPAD.slamSink, rebound: SIGPAD.rebound })); } catch (e) {} }
function spRng(seed) { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const _sgM = new THREE.Matrix4(), _sgQ = new THREE.Quaternion(), _sgS = new THREE.Vector3(), _sgP = new THREE.Vector3(), _sgY = new THREE.Vector3(0, 1, 0), _sgC = new THREE.Color();
function spEase(x) { x = Math.max(0, Math.min(1, x)); return x * x * x * (x * (x * 6 - 15) + 10); }   /* smootherstep */
function spBack(x) { x = Math.max(0, Math.min(1, x)); const s = 1.4, y = x - 1; return 1 + (s + 1) * y * y * y + s * y * y; }   /* a small overshoot on the way out */
// ---- the GLOWING BLOCK: a unit cube (centred), its faces lit from the edges in, + an outset edge frame. Colours are multiplied by the instance tint.
function spBlockGeo() { const core = new THREE.BoxGeometry(1, 1, 1, 4, 4, 4).toNonIndexed(), P = core.attributes.position, C = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) { const v = [P.getX(i), P.getY(i), P.getZ(i)]; let ax2 = 0, best = 0; for (let k = 0; k < 3; k++) if (Math.abs(v[k]) > best) { best = Math.abs(v[k]); ax2 = k; } const oo = [0, 1, 2].filter(k => k !== ax2);   /* the face's normal axis = the largest coordinate */
    const d = Math.min(.5 - Math.abs(v[oo[0]]), .5 - Math.abs(v[oo[1]])) / .5, f = .1 + .95 * Math.pow(1 - d, 2.4) + (ax2 === 1 && v[1] > 0 ? .08 : 0); C[i * 3] = C[i * 3 + 1] = C[i * 3 + 2] = f; }
  core.setAttribute('color', new THREE.BufferAttribute(C, 3)); const L = [core], t = .06, E = 1.02;
  for (let a = 0; a < 3; a++) for (const s1 of [-1, 1]) for (const s2 of [-1, 1]) { const g = new THREE.BoxGeometry(a === 0 ? E : t, a === 1 ? E : t, a === 2 ? E : t).toNonIndexed(), p = [0, 0, 0], q = [0, 1, 2].filter(k => k !== a); p[q[0]] = s1 * .5; p[q[1]] = s2 * .5; g.translate(p[0], p[1], p[2]);
    const c = new Float32Array(g.attributes.position.count * 3).fill(2.2); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); L.push(g); }
  for (const g of L) { g.deleteAttribute('uv'); } return mergeGeometries(L, false); }
// the glowing PRISM (the corner triangles): a 3-sided cylinder, caps bright at the rim / dark at the centre, the sides dark at mid height, + its 9 edges
function spPrismGeo() { const core = new THREE.CylinderGeometry(1, 1, 1, 3, 2).toNonIndexed(), P = core.attributes.position, C = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) { const r = Math.hypot(P.getX(i), P.getZ(i)), y = P.getY(i), f = Math.abs(Math.abs(y) - .5) < 1e-4 && r < .99 ? .12 + .9 * Math.pow(r, 2.4) : Math.abs(y) < 1e-4 ? .18 : 1; C[i * 3] = C[i * 3 + 1] = C[i * 3 + 2] = f; }
  core.setAttribute('color', new THREE.BufferAttribute(C, 3)); const L = [core], t = .07, cn = k => { const a = k * 2 * Math.PI / 3; return [Math.sin(a), Math.cos(a)]; };
  const bar = (x0, y0, z0, x1, y1, z1) => { const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, y1 - y0, dz), g = (Math.abs(y1 - y0) > .5 ? new THREE.BoxGeometry(t, l + t, t) : new THREE.BoxGeometry(l + t, t, t).rotateY(-Math.atan2(dz, dx))).toNonIndexed();
    g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(2.2), 3)); L.push(g); };
  for (let k = 0; k < 3; k++) { const [x0, z0] = cn(k), [x1, z1] = cn(k + 1); bar(x0, .5, z0, x1, .5, z1); bar(x0, -.5, z0, x1, -.5, z1); bar(x0, -.5, z0, x0, .5, z0); }
  for (const g of L) { if (g.attributes.uv) g.deleteAttribute('uv'); if (g.attributes.normal) g.deleteAttribute('normal'); } return mergeGeometries(L, false); }
// ---- the builder
function sigPadMake(o = {}) {
  const rng = spRng(o.seed || 1), R = o.R || 2.2, colA = new THREE.Color(o.colA || 0x36f4ff), colB = new THREE.Color(o.colB || 0xff3ad2);
  const nBead = o.beads || 20 + Math.floor(rng() * 3) * 2, nDot = o.dots || 44 + Math.floor(rng() * 4) * 4, nTick = 48 + Math.floor(rng() * 3) * 12, nRune = 24, nBar = 5;
  const spinA = (.05 + rng() * .05) * (rng() < .5 ? 1 : -1), spinB = -spinA * (1.3 + rng() * .5), spinD = spinA * .6;
  const root = new THREE.Group(); root.name = 'sigil pad'; const body = new THREE.Group(); root.add(body);   /* body: everything that sinks / tips */
  const M = {
    metal: new THREE.MeshStandardMaterial({ color: 0x24202e, metalness: .75, roughness: .34 }),
    blk: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide }),
    laser: new THREE.LineBasicMaterial({ color: colA.clone().multiplyScalar(1.2), transparent: true, opacity: .4, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }) };
  const merge = L => mergeGeometries(L.map(g => g.index ? g.toNonIndexed() : g), false), H = .06 * R;
  const annulus = (r0, r1, n) => merge([new THREE.RingGeometry(r0, r1, n, 1).rotateX(-Math.PI / 2), new THREE.CylinderGeometry(r1, r1, H, n, 1, true).translate(0, -H / 2, 0), new THREE.CylinderGeometry(r0, r0, H, n, 1, true).translate(0, -H / 2, 0)]);
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(.5 * R, .46 * R, H, 6, 1).translate(0, -H / 2, 0), M.metal); deck.name = 'sigil pad deck'; body.add(deck);
  const band = new THREE.Mesh(merge([annulus(.6 * R, .68 * R, 72), annulus(.71 * R, .75 * R, 72)]), M.metal); band.name = 'sigil pad bands'; body.add(band);
  // every block piece: one InstancedMesh (index ranges per piece)
  const rg = {}; let n = 0; const take = (k, c) => { rg[k] = [n, c]; n += c; };
  take('bar', 3 * nBar); take('tick', nTick); take('rune', nRune); take('bead', nBead); take('dot', nDot); take('arc', 6); take('stud', 4); take('hub', 1);
  const blk = new THREE.InstancedMesh(spBlockGeo(), M.blk, n); blk.name = 'sigil pad blocks'; blk.frustumCulled = false; body.add(blk);
  const tint = (k, c, m = 1) => { const [a, cnt] = rg[k]; for (let i = 0; i < cnt; i++) blk.setColorAt(a + i, _sgC.copy(c).multiplyScalar(m)); };
  tint('bar', colA, .95); tint('tick', colA, .8); tint('rune', colA, .7); tint('bead', colB, 1); tint('dot', colA, .85); tint('arc', colB, 1.05); tint('stud', colB, 1); tint('hub', colB, 1.1); blk.instanceColor.needsUpdate = true;
  const pri = new THREE.InstancedMesh(spPrismGeo(), M.blk, 3); pri.name = 'sigil pad corner prisms'; pri.frustumCulled = false; body.add(pri); for (let i = 0; i < 3; i++) pri.setColorAt(i, _sgC.copy(colA)); pri.instanceColor.needsUpdate = true;
  const runeW = []; for (let k = 0; k < nRune; k++) runeW.push((.03 + rng() * .045) * R);
  // the SPOKES (the only lasers left: beads -> tick band, faint)
  const NL = 8, lp = new Float32Array(NL * 6), lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lp, 3)); const laser = new THREE.LineSegments(lg, M.laser); laser.name = 'sigil pad spokes'; laser.frustumCulled = false; body.add(laser);
  // THRUSTERS under the corners: additive cones, bright at the pad, fading down (vertex colours)
  const thG = (() => { const g = new THREE.CylinderGeometry(.06 * R, .01 * R, 1, 14, 6, true).translate(0, -.5, 0), P = g.attributes.position, C = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { const f = Math.pow(1 + P.getY(i), 1.6); C[i * 3] = colA.r * f * .8; C[i * 3 + 1] = colA.g * f * .8; C[i * 3 + 2] = colA.b * f * .8; } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); return g; })();
  const thr = new THREE.InstancedMesh(thG, M.glow, 3); thr.name = 'sigil pad thrusters'; thr.frustumCulled = false; body.add(thr);
  const P = { R, rng, root, body, M, blk, pri, rg, runeW, laser, lp, thr, nBead, nDot, nTick, nRune, nBar, spinA, spinB, spinD,
    e: 0, eT: 0, y: 0, vy: 0, tx: 0, tz: 0, vtx: 0, vtz: 0, w: 8.2, z: .25, thrust: .25, t: 0, wasOn: false, offT: 0, fallVy: 0, lands: 0, ride: 0, slamSeen: false, last: null,
    delay: { bars: 0, corners: .14, rings: .07, beads: .2, dots: .26, reticle: .1 } };
  P.col = { min: new THREE.Vector3(), max: new THREE.Vector3(), m: deck, surf: 'metal', sigpad: 1 };
  sigPadPose(P); return P; }
// ---- the pose of every piece for an expand amount (per piece staggered)
function sigPadPose(P) { const R = P.R, e = P.e, t = P.t, u = d => spBack((e * 1.3 - d)), uc = d => spEase((e * 1.3 - d)), B = P.blk;
  const put = (i, x, y, z, ry, sx, sy, sz) => { _sgQ.setFromAxisAngle(_sgY, ry); _sgS.set(sx, sy, sz); _sgM.compose(_sgP.set(x, y, z), _sgQ, _sgS); B.setMatrixAt(i, _sgM); };
  // the outer triangle: three ROWS of blocks, out from the inradius (R/2) to .8 R, parting as they go
  { const k = u(P.delay.bars), side = Math.sqrt(3) * R * .78, seg = side / P.nBar, [a0] = P.rg.bar; for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / 3, d = R * (.5 + .3 * k), cx = Math.cos(a) * d, cz = Math.sin(a) * d, tx = -Math.sin(a), tz = Math.cos(a), ry = -a - Math.PI / 2;
      for (let j = 0; j < P.nBar; j++) { const off = (j - (P.nBar - 1) / 2) * seg * (1 + .22 * k), hy = .11 * R, bob = .012 * R * Math.sin(t * 2.2 - j * .9 - i * 2); put(a0 + i * P.nBar + j, cx + tx * off, bob, cz + tz * off, ry, seg * .84, hy, .1 * R); } } }
  // the corner PRISMS: tucked in the corners (.84 R) -> slid out beyond (1.5 R), pointing out
  { const k = u(P.delay.corners), cr = .15 * R * (1 + .25 * k), h = .1 * R; for (let i = 0; i < 3; i++) { const a = Math.PI / 2 + i * 2 * Math.PI / 3, d = R * (.84 + .66 * k);
      _sgQ.setFromAxisAngle(_sgY, a + Math.PI / 2); _sgS.set(cr, h, cr); _sgM.compose(_sgP.set(Math.cos(a) * d, h * .5 - .02 * R + .02 * R * k, -Math.sin(a) * d), _sgQ, _sgS); P.pri.setMatrixAt(i, _sgM); } P.pri.instanceMatrix.needsUpdate = true; }
  // the TICK ring: it ticks round in steps (a clock), spreading out; the RUNE ring turns the other way, further out
  { const k = uc(P.delay.rings), r = .64 * R * (1 + .14 * k), st = Math.floor(t * 1.25), fr = spEase((t * 1.25 - st) * 4), ang0 = (st + fr) * (Math.PI * 2 / P.nTick) * Math.sign(P.spinA), [a0] = P.rg.tick;
    for (let i = 0; i < P.nTick; i++) { const a = ang0 + i / P.nTick * Math.PI * 2, big = i % 4 === 0, l = (big ? .07 : .04) * R; put(a0 + i, Math.cos(a) * r, .02 * R * (big ? 1.4 : 1) * .5, Math.sin(a) * r, Math.PI / 2 - a, .016 * R, .02 * R * (big ? 1.4 : 1), l); }
    const rr = .73 * R * (1 + .26 * k), [b0] = P.rg.rune; for (let i = 0; i < P.nRune; i++) { const a = t * P.spinB + i / P.nRune * Math.PI * 2; put(b0 + i, Math.cos(a) * rr, .0125 * R, Math.sin(a) * rr, -a, P.runeW[i], .025 * R, .026 * R); } }
  // BEADS: small + close on the deck's edge -> full size on their ring
  { const k = u(P.delay.beads), r = R * (.53 + .08 * k), a0 = t * P.spinA * .5, s = .065 * R * (.45 + .55 * k), [b0] = P.rg.bead; for (let i = 0; i < P.nBead; i++) { const a = a0 + i / P.nBead * Math.PI * 2; put(b0 + i, Math.cos(a) * r, s * .5, Math.sin(a) * r, -a, s, s, s); } }
  // DOTS: the outer ring, drifting, spread out
  { const k = uc(P.delay.dots), r = R * (.95 + .2 * k), a0 = t * P.spinD, [b0] = P.rg.dot; for (let i = 0; i < P.nDot; i++) { const a = a0 + i / P.nDot * Math.PI * 2, s = .028 * R * (1 + .3 * Math.sin(t * 2 + i * .7)); put(b0 + i, Math.cos(a) * r, s * .5, Math.sin(a) * r, -a, s, s, s); } }
  // the RETICLE: six arc blocks close in -> opened out; four studs out to the deck's edge; the hub turning
  { const k = u(P.delay.reticle), r = R * (.11 + .1 * k), a0 = -t * P.spinA * 2, [b0] = P.rg.arc; for (let i = 0; i < 6; i++) { const a = a0 + i * Math.PI / 3; put(b0 + i, Math.cos(a) * r, .015 * R, Math.sin(a) * r, Math.PI / 2 - a, .07 * R * (1 + 1.1 * k), .03 * R, .025 * R); }
    const [c0] = P.rg.stud; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, d = R * (.2 + .24 * k), s = .045 * R; put(c0 + i, Math.cos(a) * d, s * .5, Math.sin(a) * d, -a + Math.PI / 4, s, s, s); }
    const s = .08 * R; put(P.rg.hub[0], 0, s * .35, 0, t * .6, s, s * .7, s); }
  B.instanceMatrix.needsUpdate = true;
  // the spokes: beads -> the tick band
  { const L = P.lp; let n = 0; const ly = .015 * R; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + t * P.spinA * .5, r0 = R * (.53 + .08 * u(P.delay.beads)), r1 = R * .6 * (1 + .14 * uc(P.delay.rings)); L[n++] = Math.cos(a) * r0; L[n++] = ly; L[n++] = Math.sin(a) * r0; L[n++] = Math.cos(a) * r1; L[n++] = ly; L[n++] = Math.sin(a) * r1; }
    P.laser.geometry.attributes.position.needsUpdate = true; P.M.laser.opacity = .2 + .3 * e; }
  // thrusters: under the corners, their length + brightness = the lift
  { for (let i = 0; i < 3; i++) { const a = Math.PI / 2 + i * 2 * Math.PI / 3, d = R * .62, l = R * (.18 + .55 * P.thrust) * (1 + .06 * Math.sin(t * 23 + i)); _sgQ.identity(); _sgS.set(1 + .4 * P.thrust, l, 1 + .4 * P.thrust); _sgM.compose(_sgP.set(Math.cos(a) * d, -.06 * R, -Math.sin(a) * d), _sgQ, _sgS); P.thr.setMatrixAt(i, _sgM); } P.thr.instanceMatrix.needsUpdate = true; } }
// ---- the LANDING: size the spring's kick so its deepest point = the wanted sink (x(t) = v0/wd e^-zwt sin(wd t), its first minimum)
function sigPadLand(P, v, slam, dx, dz) { const S = SIGPAD, z = Math.max(.05, Math.min(.9, slam ? S.rebound * .72 : S.rebound)), w = slam ? 7.2 : 8.2, wd = w * Math.sqrt(1 - z * z), tp = Math.atan2(Math.sqrt(1 - z * z), z) / wd, pk = Math.exp(-z * w * tp) * Math.sin(wd * tp) / wd;
  const A = slam ? S.slamSink * Math.max(.6, Math.min(1.3, v / 26)) : S.sink * Math.max(.15, Math.min(1, (v - 1.5) / 12.5));   /* the sink: from her landing speed */
  P.z = z; P.w = w; P.vy = -A / pk; P.y = Math.min(P.y, 0); const tip = (slam ? 1.6 : 1) * A / P.R * .9; P.vtx = -dz / P.R * tip * w; P.vtz = dx / P.R * tip * w; P.lands++; P.ride = 1.6; P.last = { v: +v.toFixed(1), slam, sink: +A.toFixed(2) };
  try { sfxSet('imp_metal', Math.min(.6, .2 + .02 * v + (slam ? .15 : 0)), slam ? .55 : .7, slam ? .65 : .82); } catch (e) {} try { if (slam) sfxSet('rumble', .4, .7, .8); } catch (e) {} try { SFX.mech.servo(.4); } catch (e) {} try { if (P.e < .5) SFX.mech.liftUp(SIGPAD.expT, .32); } catch (e) {}
  SIGPAD.log.push({ ev: 'land', t: +P.t.toFixed(2), v: +v.toFixed(1), slam, sink: +A.toFixed(2) }); }
// ---- the tick: idle bob, her weight (land -> sink spring + expand), she rides it, the collider follows
function sigPadTick(P, dt, pl) { if (SIGPAD.frz) return; dt = Math.min(dt, .05); P.t += dt; const R = P.R, w = P.root.position;
  const dx = pl.pos.x - w.x, dz = pl.pos.z - w.z, inside = Math.abs(dx) < .62 * R && Math.abs(dz) < .62 * R, top = P.col.max.y;
  if (!pl.grounded) { P.fallVy = Math.min(P.fallVy, pl.vel.y); if (pl.slam) P.slamSeen = true; }
  const on = inside && pl.grounded && Math.abs(pl.pos.y - top) < .3;
  if (on && !P.wasOn && P.fallVy < -1.5) { const slam = P.slamSeen || SIGPAD.forceSlam; sigPadLand(P, Math.min(40, -P.fallVy), slam, dx, dz); SIGPAD.forceSlam = false; }
  if (on || pl.grounded) { P.fallVy = 0; P.slamSeen = false; } P.wasOn = on;
  // the spring (sub-stepped), its stiffness / damping set by the landing; the tip on a stiffer, more damped spring
  { const ss = 4, h = dt / ss; for (let s = 0; s < ss; s++) { P.vy += (-P.w * P.w * P.y - 2 * P.z * P.w * P.vy) * h; P.y += P.vy * h; const kt = 70, ct = 9; P.vtx += (-kt * P.tx - ct * P.vtx) * h; P.tx += P.vtx * h; P.vtz += (-kt * P.tz - ct * P.vtz) * h; P.tz += P.vtz * h; } }
  const bob = .015 * R * Math.sin(P.t * 2.4) * (1 - .7 * P.e); P.body.position.y = P.y + bob; P.body.rotation.set(P.tx, 0, P.tz);
  P.thrust += ((.25 + Math.min(1.2, Math.max(0, -P.y * 3 / R) + Math.abs(P.vy) * .2 / R)) - P.thrust) * Math.min(1, dt * 10);
  const want = SIGPAD.state === 'OPEN' ? 1 : SIGPAD.state === 'CLOSED' ? 0 : on || P.ride > 0 && inside ? 1 : (P.offT += dt, P.offT > .35 ? 0 : P.eT); if (on) P.offT = 0;
  if (want !== P.eT) { if (want < P.eT) { try { SFX.mech.liftDown(SIGPAD.closeT, .18); } catch (e) {} } P.eT = want; }
  P.e += (P.eT > P.e ? dt / SIGPAD.expT : -dt / SIGPAD.closeT); P.e = Math.max(0, Math.min(1, P.e));
  sigPadPose(P);
  P.col.min.set(w.x - .62 * R, w.y + P.y + bob - .4, w.z - .62 * R); P.col.max.set(w.x + .62 * R, w.y + P.y + bob, w.z + .62 * R);
  // she RIDES the bounce: pinned to the deck while it sinks + springs back (not when she jumps off)
  if (P.ride > 0) { P.ride -= dt; const nt = P.col.max.y; if (inside && pl.vel.y < 2 && pl.pos.y > nt - .3 && pl.pos.y < nt + .7 && pl !== SIGPAD.fake) { pl.pos.y = nt; if (pl.vel.y < 0) pl.vel.y = 0; pl.grounded = true; } else if (!inside || pl.vel.y >= 2) P.ride = 0; } }
// ---- the sandbox: a slab in the void, steps up to the pad hovering ahead of her
function sigPadSandbox() { SIGPAD.built = true; const P = player, Y = groundUnder(P.pos.x, P.pos.z, P.pos.y + 1) + 60, S = 26, T = 1, f = new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw)), HOV = 2.2;
  const sm = new THREE.MeshStandardMaterial({ color: 0x45405a, roughness: .7, metalness: .3 }), box = (cx, cz, w, d, y0, y1) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, y1 - y0, d), sm); m.position.set(cx, (y0 + y1) / 2, cz); m.receiveShadow = true; scene.add(m);
    STATIC.push({ min: new THREE.Vector3(cx - w / 2, y0, cz - d / 2), max: new THREE.Vector3(cx + w / 2, y1, cz + d / 2), m, surf: 'metal' }); };
  box(P.pos.x, P.pos.z, S, S, Y - T, Y);
  box(P.pos.x + f.x * 4.3, P.pos.z + f.z * 4.3, 1.6, 1.6, Y, Y + .8); box(P.pos.x + f.x * 5.2, P.pos.z + f.z * 5.2, 1.6, .8, Y, Y + 1.6);   /* two steps up toward the pad */
  const pad = sigPadMake({ seed: 7, R: 2.2 }); pad.root.position.set(P.pos.x + f.x * 7.2, Y + HOV, P.pos.z + f.z * 7.2); scene.add(pad.root); STATIC.push(pad.col); SIGPAD.list.push(pad); SIGPAD.pad = pad;
  P.pos.y = Y + .05; P.vel.set(0, 0, 0); SIGPAD.Y = Y;
  try { renderer.compile(pad.root, camera, scene); } catch (e) {}   /* its programs now, never on a frame in play */
  SIGPAD.fake = { pos: new THREE.Vector3(), vel: new THREE.Vector3(), grounded: false }; sigPadTick(pad, 0, SIGPAD.fake); }
update = (up => function (dt) { const r = up.apply(this, arguments); try { if (SIGPAD.sb && !SIGPAD.built && model && !selecting) sigPadSandbox(); if (!selecting && typeof player !== 'undefined') for (const p of SIGPAD.list) sigPadTick(p, dt, player);
    if (SIGPAD.cam && !selecting) { const c = SIGPAD.cam, w = SIGPAD.pad.root.position; camera.position.set(w.x + c[0], w.y + c[1], w.z + c[2]); camera.lookAt(w.x + c[3], w.y + c[4], w.z + c[5]); if (c[6]) { camera.fov = c[6]; camera.updateProjectionMatrix(); } camera.updateMatrixWorld(); } } catch (e) { if (!SIGPAD.err) { SIGPAD.err = String(e && e.message || e); console.warn('sigil pad', e); } } return r; })(update);
// (frames) a deterministic landing: reset, land her at v m/s (slam or not) at (dx, dz), step t s at 60 Hz with her riding it, then FREEZE the pad (sim(-1) thaws)
function sigPadSim(t, v = 12, slam = false, dx = .5, dz = .3) { const p = SIGPAD.pad; SIGPAD.frz = false; if (!p || t < 0) return null; Object.assign(p, { e: 0, eT: 0, y: 0, vy: 0, tx: 0, tz: 0, vtx: 0, vtz: 0, thrust: .25, wasOn: false, ride: 0 });
  const w = p.root.position, fp = SIGPAD.fake; fp.pos.set(w.x + dx, p.col.max.y, w.z + dz); fp.vel.set(0, 0, 0); fp.grounded = true; let minY = 0, maxY = 0, tMin = 0;
  sigPadLand(p, v, slam, dx, dz); p.wasOn = true;
  for (let i = 0, n = Math.round(t * 60); i < n; i++) { fp.pos.y = p.col.max.y; sigPadTick(p, 1 / 60, fp); if (p.y < minY) { minY = p.y; tMin = i / 60; } maxY = Math.max(maxY, p.y); }
  SIGPAD.frz = true; try { const P = player; P.pos.set(fp.pos.x, p.col.max.y + .02, fp.pos.z); P.vel.set(0, 0, 0); } catch (e) {}
  return { t, v, slam, y: +p.y.toFixed(3), minY: +minY.toFixed(3), tMin: +tMin.toFixed(2), maxY: +maxY.toFixed(3), e: +p.e.toFixed(2), thrust: +p.thrust.toFixed(2) }; }
function sigPadReland(h = 4, slam = false) { SIGPAD.frz = false; const p = SIGPAD.pad; if (!p) return; const P = player, w = p.root.position; P.pos.set(w.x + .15, w.y + h, w.z + .1); P.vel.set(0, slam ? -26 : 0, 0); P.grounded = false; SIGPAD.forceSlam = slam; }
setTimeout(() => { if (window.JAX) window.JAX.sigpad = { SIGPAD, get pad() { return SIGPAD.pad; }, make: sigPadMake, reland: h => sigPadReland(h), slam: h => sigPadReland(h || 8, true), sim: sigPadSim, state: s => { SIGPAD.state = s || 'AUTO'; }, cam: (...a) => { SIGPAD.cam = a.length ? a : null; },
    stat: () => { const p = SIGPAD.pad; if (!p) return null; let draws = 0; p.root.traverse(o => { if (o.isMesh || o.isLineSegments) draws++; }); return { draws, blocks: p.blk.count, e: +p.e.toFixed(2), y: +p.y.toFixed(3), thrust: +p.thrust.toFixed(2), lands: p.lands, on: p.wasOn, last: p.last, err: SIGPAD.err || null }; } };
  if (typeof perfRow !== 'function') return; const btn = (lbl, fn) => { const b = document.createElement('button'), l = () => b.textContent = lbl(); l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); fn(); l(); }); perfRow('SIGIL PAD', b); };
  const cyc = (L, v) => L[(L.indexOf(v) + 1) % L.length] ?? L[0];
  btn(() => 'SIGIL PAD: RE-LAND (drop her on it from 4 m)', () => sigPadReland(4));
  btn(() => 'SIGIL PAD: SLAM LAND (a slam onto it from 8 m)', () => sigPadReland(8, true));
  btn(() => 'SIGIL PAD SINK (a normal landing, at full speed): ' + SIGPAD.sink.toFixed(2) + ' m', () => { SIGPAD.sink = cyc([.2, .3, .45, .6], SIGPAD.sink); spSave(); });
  btn(() => 'SIGIL PAD SLAM SINK: ' + SIGPAD.slamSink.toFixed(2) + ' m', () => { SIGPAD.slamSink = cyc([.6, .9, 1.2], SIGPAD.slamSink); spSave(); });
  btn(() => 'SIGIL PAD REBOUND: ' + ({ .4: 'LOW', .25: 'MEDIUM', .15: 'HIGH', .08: 'BOUNCY' }[SIGPAD.rebound] || SIGPAD.rebound), () => { SIGPAD.rebound = cyc([.4, .25, .15, .08], SIGPAD.rebound); spSave(); });
  btn(() => 'SIGIL PAD EXPAND SPEED: ' + SIGPAD.expT.toFixed(1) + ' s', () => { SIGPAD.expT = cyc([.6, .9, 1.3], SIGPAD.expT); spSave(); });
  btn(() => 'SIGIL PAD STATE: ' + SIGPAD.state + (SIGPAD.state === 'AUTO' ? ' (her weight)' : ''), () => { SIGPAD.state = cyc(['AUTO', 'CLOSED', 'OPEN'], SIGPAD.state); });
}, 0);
