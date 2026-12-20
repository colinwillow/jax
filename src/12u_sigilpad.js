// ================================================================ THE SIGIL PAD (Colin: "a REAL PLATFORM made of the sigil's pieces, not a flat projected decal";
// refs images/reference/sigil_pad/sigil_closed_colin.jpg + sigil_expanded_colin.jpg, the loading-screen sigil of 08g). ?sb=sigilpad (DEV PLACES: SIGIL PAD).
// MECHANICAL + LASER: physical segments (dark metal under neon strips) -- the outer triangle's three side bars, three corner triangles, the tick band, the rune
// ring, the big bead ring, the outer dot ring, the pink reticle (six arcs, four studs, the centre hub) on a small deck -- with LASER lines between them (an
// inner triangle, the corner tethers, spokes). Always slowly moving: the rings counter-rotate, the dots drift, the ticks tick.
// LAND (her weight on it): a RECOIL -- the pad dips under her and catches itself on a damped spring (the drop from her fall speed), tipped a little toward
// where she landed; three THRUSTERS under the corners (additive cones, no glow balls / discs) flare as it catches her. Then it EXPANDS: the outer bars push out
// and part, the corner triangles slide out beyond them, the rings + beads spread, the reticle opens into its six arcs -- each piece on its own delay, eased.
// Step off: it eases back to CLOSED (slower). A sound on the land / expand, a softer one on the close.
// CHEAP: one builder, every repeated piece INSTANCED, the static parts merged (~16 draws), 4 materials (standard metal, two neon basics, one additive) compiled
// at build -- 0 compiles in play. REUSABLE: SIGPAD.make({ seed, R, colA, colB, beads, dots }) -> a pad object (its own collider box + tick); variants by seed /
// style (bead + dot counts, ring speeds, tick density, colours, size).
// Perf SIGIL PAD: RE-LAND, EXPAND SPEED, RECOIL, STATE (AUTO / CLOSED / OPEN). Debug: JAX.sigpad = { SIGPAD, pad, reland(), cam(...), state(s), stat() }.
const SIGPAD = { sb: /[?&]sb=sigilpad\b/.test(location.search), built: false, list: [], expT: .9, closeT: 1.2, recoil: 1, state: 'AUTO', cam: null, log: [] };
try { const s = JSON.parse(localStorage.getItem('jax.sigpad') || '{}'); for (const k of ['expT', 'recoil']) if (s[k] != null) SIGPAD[k] = s[k]; } catch (e) {}
function spSave() { try { localStorage.setItem('jax.sigpad', JSON.stringify({ expT: SIGPAD.expT, recoil: SIGPAD.recoil })); } catch (e) {} }
function spRng(seed) { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const _sgM = new THREE.Matrix4(), _sgQ = new THREE.Quaternion(), _sgS = new THREE.Vector3(), _sgP = new THREE.Vector3(), _sgE = new THREE.Euler(), _sgY = new THREE.Vector3(0, 1, 0);
function spEase(x) { x = Math.max(0, Math.min(1, x)); return x * x * x * (x * (x * 6 - 15) + 10); }   /* smootherstep */
function spBack(x) { x = Math.max(0, Math.min(1, x)); const s = 1.4, y = x - 1; return 1 + (s + 1) * y * y * y + s * y * y; }   /* a small overshoot on the way out */
// ---- the builder
function sigPadMake(o = {}) {
  const rng = spRng(o.seed || 1), R = o.R || 2.2, colA = new THREE.Color(o.colA || 0x36f4ff), colB = new THREE.Color(o.colB || 0xff3ad2);
  const nBead = o.beads || 20 + Math.floor(rng() * 3) * 2, nDot = o.dots || 44 + Math.floor(rng() * 4) * 4, nTick = 48 + Math.floor(rng() * 3) * 12;
  const spinA = (.05 + rng() * .05) * (rng() < .5 ? 1 : -1), spinB = -spinA * (1.3 + rng() * .5), spinD = spinA * .6;
  const root = new THREE.Group(); root.name = 'sigil pad'; const body = new THREE.Group(); root.add(body);   /* body: everything that recoils / tips */
  const M = {
    metal: new THREE.MeshStandardMaterial({ color: 0x2b2735, metalness: .75, roughness: .32 }),
    neonA: new THREE.MeshBasicMaterial({ color: colA.clone().multiplyScalar(1.6), toneMapped: false }),
    neonB: new THREE.MeshBasicMaterial({ color: colB.clone().multiplyScalar(1.6), toneMapped: false }),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide }),
    laser: new THREE.LineBasicMaterial({ color: colA.clone().multiplyScalar(1.3), transparent: true, opacity: .75, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }) };
  const inst = (geo, mat, n, name) => { const m = new THREE.InstancedMesh(geo, mat, n); m.name = 'sigil pad ' + name; m.frustumCulled = false; body.add(m); return m; };
  const merge = L => mergeGeometries(L.map(g => g.index ? g.toNonIndexed() : g), false);
  const H = .06 * R;   /* the metal's thickness */
  // the DECK (her floor): a hex-ish plate + its rim, under the reticle
  const deck = new THREE.Mesh(merge([new THREE.CylinderGeometry(.5 * R, .46 * R, H, 6, 1).translate(0, -H / 2, 0)]), M.metal); deck.name = 'sigil pad deck'; body.add(deck);
  // OUTER TRIANGLE: three side bars (metal + a neon double strip on top), one instance each
  const side = Math.sqrt(3) * R, barL = side * .78;
  const barM = inst(new THREE.BoxGeometry(barL, H, .09 * R).translate(0, -H / 2, 0), M.metal, 3, 'bars'), barN = inst(merge([new THREE.BoxGeometry(barL * .96, .012 * R, .016 * R).translate(0, .006 * R, -.022 * R), new THREE.BoxGeometry(barL * .9, .012 * R, .01 * R).translate(0, .006 * R, .02 * R)]), M.neonA, 3, 'bar neon');
  // CORNER TRIANGLES: a small plate + its neon outline + an eye stud
  const tri = r => { const s = new THREE.Shape(); for (let k = 0; k < 3; k++) { const a = Math.PI / 2 + k * 2 * Math.PI / 3; (k ? s.lineTo : s.moveTo).call(s, Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); return s; };
  const cr = .16 * R, cTriG = new THREE.ExtrudeGeometry(tri(cr), { depth: H, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, -H, 0);
  const cTriN = (() => { const L = []; for (let k = 0; k < 3; k++) { const a0 = Math.PI / 2 + k * 2 * Math.PI / 3, a1 = a0 + 2 * Math.PI / 3, x0 = Math.cos(a0) * cr * .86, z0 = -Math.sin(a0) * cr * .86, x1 = Math.cos(a1) * cr * .86, z1 = -Math.sin(a1) * cr * .86, l = Math.hypot(x1 - x0, z1 - z0);
      L.push(new THREE.BoxGeometry(l, .012 * R, .014 * R).rotateY(-Math.atan2(z1 - z0, x1 - x0)).translate((x0 + x1) / 2, .006 * R, (z0 + z1) / 2)); } L.push(new THREE.CylinderGeometry(.022 * R, .022 * R, .02 * R, 10).translate(0, .01 * R, 0)); return merge(L); })();
  const cornM = inst(cTriG, M.metal, 3, 'corners'), cornN = inst(cTriN, M.neonA, 3, 'corner neon');
  // the TICK BAND (a metal annulus + its neon ticks: rides a group that turns) and the RUNE RING (thin, counter-turning, glyph dashes)
  const annulus = (r0, r1, n) => { const top = new THREE.RingGeometry(r0, r1, n, 1).rotateX(-Math.PI / 2), out = new THREE.CylinderGeometry(r1, r1, H, n, 1, true).translate(0, -H / 2, 0), inn = new THREE.CylinderGeometry(r0, r0, H, n, 1, true).translate(0, -H / 2, 0); return merge([top, out, inn]); };
  const tickG = new THREE.Group(); body.add(tickG); { const tb = new THREE.Mesh(annulus(.6 * R, .67 * R, 72), M.metal); tb.name = 'sigil pad tick band'; tickG.add(tb);
    const L = []; for (let k = 0; k < nTick; k++) { const a = k / nTick * Math.PI * 2, big = k % 4 === 0, l = (big ? .05 : .028) * R; L.push(new THREE.BoxGeometry(.008 * R, .012 * R, l).translate(0, .006 * R, -(.635 * R)).rotateY(a)); }
    const tn = new THREE.Mesh(merge(L), M.neonA); tn.name = 'sigil pad ticks'; tickG.add(tn); tickG.userData = { tn }; }
  const runeG = new THREE.Group(); body.add(runeG); { const rr = new THREE.Mesh(annulus(.715 * R, .74 * R, 72), M.metal); runeG.add(rr); const L = []; const nR = 24;
    for (let k = 0; k < nR; k++) { const a = k / nR * Math.PI * 2, w = (.02 + rng() * .03) * R; L.push(new THREE.BoxGeometry(w, .01 * R, .008 * R).translate(0, .005 * R, -(.727 * R)).rotateY(a)); if (rng() < .5) L.push(new THREE.BoxGeometry(.007 * R, .01 * R, .02 * R).translate(w * .4, .005 * R, -(.727 * R)).rotateY(a)); }
    const rn = new THREE.Mesh(merge(L), M.neonA); runeG.add(rn); }
  // BEADS (the big ring: metal studs with a lit cap) + the outer DOT ring
  const beadM = inst(new THREE.CylinderGeometry(.04 * R, .044 * R, H * .9, 12).translate(0, -H * .45 + .004 * R, 0), M.metal, nBead, 'beads'), beadN = inst(new THREE.CylinderGeometry(.028 * R, .028 * R, .01 * R, 12).translate(0, .009 * R, 0), M.neonB, nBead, 'bead caps');
  const dotN = inst(new THREE.BoxGeometry(.018 * R, .012 * R, .018 * R).translate(0, .006 * R, 0), M.neonA, nDot, 'dots');
  // the PINK RETICLE: six arcs, four studs, the centre hub
  const arcG = (() => { const g = new THREE.RingGeometry(.85, 1, 10, 1, -Math.PI / 6 * .78, Math.PI / 3 * .78).rotateX(-Math.PI / 2).translate(0, .012, 0); return g; })();
  const arcN = inst(arcG, M.neonB, 6, 'reticle arcs'), stud = inst(new THREE.BoxGeometry(.05 * R, .03 * R, .05 * R).translate(0, .015 * R, 0), M.neonB, 4, 'reticle studs');
  const hub = new THREE.Mesh(merge([new THREE.CylinderGeometry(.045 * R, .05 * R, .03 * R, 6).translate(0, .015 * R, 0)]), M.neonB); hub.name = 'sigil pad hub'; body.add(hub);
  // LASERS (one LineSegments, its points set every frame from the pieces)
  const NL = 3 + 6 + 8, lp = new Float32Array(NL * 6), lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lp, 3)); const laser = new THREE.LineSegments(lg, M.laser); laser.name = 'sigil pad lasers'; laser.frustumCulled = false; body.add(laser);
  // THRUSTERS under the corners: additive cones, bright at the pad, fading down (vertex colours)
  const thG = (() => { const g = new THREE.CylinderGeometry(.06 * R, .01 * R, 1, 14, 6, true).translate(0, -.5, 0), P = g.attributes.position, C = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { const f = Math.pow(1 + P.getY(i), 1.6); C[i * 3] = colA.r * f * .8; C[i * 3 + 1] = colA.g * f * .8; C[i * 3 + 2] = colA.b * f * .8; } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); return g; })();
  const thr = inst(thG, M.glow, 3, 'thrusters');
  // the per-piece STAGGER (delay into the 0..1 expand) + their state
  const P = { R, rng, root, body, M, barM, barN, cornM, cornN, tickG, runeG, beadM, beadN, dotN, arcN, stud, hub, laser, lp, thr, nBead, nDot, spinA, spinB, spinD,
    e: 0, eT: 0, y: 0, vy: 0, tx: 0, tz: 0, vtx: 0, vtz: 0, thrust: .25, t: 0, on: false, wasOn: false, offT: 0, fallVy: 0, lands: 0,
    delay: { bars: 0, corners: .14, rings: .07, beads: .2, dots: .26, reticle: .1 } };
  P.col = { min: new THREE.Vector3(), max: new THREE.Vector3(), m: deck, surf: 'metal', sigpad: 1 };
  sigPadPose(P, 0); return P; }
// ---- the pose of every piece for an expand amount (per piece staggered)
function sigPadPose(P, dt) { const R = P.R, e = P.e, t = P.t, u = d => spBack(Math.max(0, Math.min(1, (e * (1 + .3) - d) / 1))), uc = d => spEase(Math.max(0, Math.min(1, (e * (1 + .3) - d) / 1)));
  // bars: out from the inradius (R/2) to .78 R, a little shorter + parted at the corners
  { const k = u(P.delay.bars); for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / 3, d = R * (.5 + .3 * k), x = Math.cos(a) * d, z = Math.sin(a) * d;
      _sgQ.setFromAxisAngle(_sgY, -a - Math.PI / 2); _sgS.set(1 - .12 * k, 1, 1); _sgM.compose(_sgP.set(x, 0, z), _sgQ, _sgS); P.barM.setMatrixAt(i, _sgM); P.barN.setMatrixAt(i, _sgM); } P.barM.instanceMatrix.needsUpdate = P.barN.instanceMatrix.needsUpdate = true; }
  // corner triangles: tucked in the corners (.84 R) -> slid out beyond (1.5 R), facing out
  { const k = u(P.delay.corners); for (let i = 0; i < 3; i++) { const a = Math.PI / 2 + i * 2 * Math.PI / 3, d = R * (.84 + .66 * k), x = Math.cos(a) * d, z = -Math.sin(a) * d;
      _sgQ.setFromAxisAngle(_sgY, a - Math.PI / 2); _sgS.setScalar(1 + .25 * k); _sgM.compose(_sgP.set(x, .01 * R * k, z), _sgQ, _sgS); P.cornM.setMatrixAt(i, _sgM); P.cornN.setMatrixAt(i, _sgM); } P.cornM.instanceMatrix.needsUpdate = P.cornN.instanceMatrix.needsUpdate = true; P.cornAt = i => { const a = Math.PI / 2 + i * 2 * Math.PI / 3, d = R * (.84 + .66 * k); return [Math.cos(a) * d, -Math.sin(a) * d]; }; }
  // rings: spread (the tick band out, the rune ring further), turning
  { const k = uc(P.delay.rings); P.tickG.scale.setScalar(1 + .14 * k); P.runeG.scale.setScalar(1 + .26 * k); P.tickG.rotation.y = t * P.spinA; P.runeG.rotation.y = t * P.spinB;
    P.tickG.position.y = .004 * R * k; P.runeG.position.y = .008 * R * k; }
  // beads: small + close on the deck's edge -> full size on their ring
  { const k = u(P.delay.beads), r = R * (.5 + .1 * k), a0 = t * P.spinA * .5; for (let i = 0; i < P.nBead; i++) { const a = a0 + i / P.nBead * Math.PI * 2; _sgQ.identity(); _sgS.setScalar(.45 + .55 * k); _sgM.compose(_sgP.set(Math.cos(a) * r, 0, Math.sin(a) * r), _sgQ, _sgS); P.beadM.setMatrixAt(i, _sgM); P.beadN.setMatrixAt(i, _sgM); }
    P.beadM.instanceMatrix.needsUpdate = P.beadN.instanceMatrix.needsUpdate = true; }
  // dots: the outer ring, drifting, spread out
  { const k = uc(P.delay.dots), r = R * (.95 + .2 * k), a0 = t * P.spinD; for (let i = 0; i < P.nDot; i++) { const a = a0 + i / P.nDot * Math.PI * 2, w = 1 + .25 * Math.sin(t * 2 + i * .7); _sgQ.setFromAxisAngle(_sgY, -a); _sgS.set(w, 1, 1); _sgM.compose(_sgP.set(Math.cos(a) * r, 0, Math.sin(a) * r), _sgQ, _sgS); P.dotN.setMatrixAt(i, _sgM); } P.dotN.instanceMatrix.needsUpdate = true; }
  // reticle: six short arcs close in -> six long arcs open out; four studs out to the deck's edge
  { const k = u(P.delay.reticle), r = R * (.1 + .1 * k), a0 = -t * P.spinA * 2; for (let i = 0; i < 6; i++) { const a = a0 + i * Math.PI / 3; _sgQ.setFromAxisAngle(_sgY, -a); _sgS.set(r, 1, r); _sgM.compose(_sgP.set(0, 0, 0), _sgQ, _sgS); P.arcN.setMatrixAt(i, _sgM); } P.arcN.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, d = R * (.17 + .3 * k); _sgQ.setFromAxisAngle(_sgY, a); _sgS.setScalar(1); _sgM.compose(_sgP.set(Math.cos(a) * d, 0, Math.sin(a) * d), _sgQ, _sgS); P.stud.setMatrixAt(i, _sgM); } P.stud.instanceMatrix.needsUpdate = true; }
  // lasers: the inner triangle (inside the bead ring), the corner tethers (each corner to the two bar ends near it), spokes (beads -> tick band)
  { const L = P.lp; let n = 0; const seg = (x0, y0, z0, x1, y1, z1) => { L[n++] = x0; L[n++] = y0; L[n++] = z0; L[n++] = x1; L[n++] = y1; L[n++] = z1; }, ly = .02 * R, ri = R * (.55 + .06 * e);
    for (let i = 0; i < 3; i++) { const a0 = Math.PI / 2 + i * 2 * Math.PI / 3 + t * .02, a1 = a0 + 2 * Math.PI / 3; seg(Math.cos(a0) * ri, ly, -Math.sin(a0) * ri, Math.cos(a1) * ri, ly, -Math.sin(a1) * ri); }
    const kb = u(P.delay.bars), kc = u(P.delay.corners); for (let i = 0; i < 3; i++) { const [cx, cz] = P.cornAt(i), a = Math.PI / 2 + i * 2 * Math.PI / 3;
      for (const s of [-1, 1]) { const ab = a + s * Math.PI / 3, d = R * (.5 + .3 * kb), bx = Math.cos(ab) * d / Math.cos(Math.PI / 3), bz = -Math.sin(ab) * d / Math.cos(Math.PI / 3), f = .62 + .1 * kb; seg(cx, ly, cz, cx + (bx * f - cx) * (.15 + .85 * kc), ly, cz + (bz * f - cz) * (.15 + .85 * kc)); } }
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + t * P.spinA * .5, r0 = R * (.5 + .1 * u(P.delay.beads)), r1 = R * .6 * (1 + .14 * uc(P.delay.rings)); seg(Math.cos(a) * r0, ly, Math.sin(a) * r0, Math.cos(a) * r1, ly, Math.sin(a) * r1); }
    P.laser.geometry.attributes.position.needsUpdate = true; P.M.laser.opacity = .45 + .4 * e; }
  // thrusters: under the corners, their length + brightness = the lift (a flare as it catches her)
  { for (let i = 0; i < 3; i++) { const a = Math.PI / 2 + i * 2 * Math.PI / 3, d = R * .62, l = R * (.18 + .55 * P.thrust) * (1 + .06 * Math.sin(t * 23 + i)); _sgQ.identity(); _sgS.set(1 + .4 * P.thrust, l, 1 + .4 * P.thrust); _sgM.compose(_sgP.set(Math.cos(a) * d, -.06 * R, -Math.sin(a) * d), _sgQ, _sgS); P.thr.setMatrixAt(i, _sgM); } P.thr.instanceMatrix.needsUpdate = true; } }
// ---- the tick: idle bob, her weight (land -> recoil spring + expand), the collider rides it
function sigPadTick(P, dt, pl) { if (SIGPAD.frz) return; dt = Math.min(dt, .05); P.t += dt; const R = P.R, w = P.root.position;
  const top = w.y + P.y, dx = pl.pos.x - w.x, dz = pl.pos.z - w.z, inside = Math.abs(dx) < .62 * R && Math.abs(dz) < .62 * R;
  if (!pl.grounded) P.fallVy = Math.min(P.fallVy, pl.vel.y); const on = inside && pl.grounded && Math.abs(pl.pos.y - top) < .25;
  if (on && !P.wasOn) { const v = Math.min(14, Math.max(2.5, -P.fallVy)); P.vy -= SIGPAD.recoil * (.5 + .12 * v); P.vtx += -dz / R * 1.1 * SIGPAD.recoil * v / 6; P.vtz += dx / R * 1.1 * SIGPAD.recoil * v / 6; P.lands++;   /* the dip: from her fall speed, tipped toward where she landed */
    try { sfxSet('imp_metal', .22 + .02 * v, .7, .82); } catch (e) {} try { SFX.mech.servo(.4); } catch (e) {} try { if (P.e < .5) SFX.mech.liftUp(SIGPAD.expT, .32); } catch (e) {} SIGPAD.log.push({ ev: 'land', t: +P.t.toFixed(2), v: +v.toFixed(1) }); }
  if (!pl.grounded || on) P.fallVy = on ? 0 : P.fallVy; P.wasOn = on;
  // the spring (k / c: a springy settle) + the idle hover
  { const k = 45, c = 5; P.vy += (-k * P.y - c * P.vy) * dt; P.y += P.vy * dt; P.vtx += (-k * .6 * P.tx - c * P.vtx) * dt; P.tx += P.vtx * dt; P.vtz += (-k * .6 * P.tz - c * P.vtz) * dt; P.tz += P.vtz * dt; }
  const bob = .015 * R * Math.sin(P.t * 2.4) * (1 - .7 * P.e); P.body.position.y = P.y + bob; P.body.rotation.set(P.tx, 0, P.tz);
  P.thrust += ((.25 + Math.min(1.2, Math.max(0, -P.y * 6 / R) + Math.abs(P.vy) * .25 / R)) - P.thrust) * Math.min(1, dt * 10);
  // expand: on her weight (AUTO), or the debug state
  const want = SIGPAD.state === 'OPEN' ? 1 : SIGPAD.state === 'CLOSED' ? 0 : on ? 1 : (P.offT += dt, P.offT > .35 ? 0 : P.eT); if (on) P.offT = 0;
  if (want !== P.eT) { if (want < P.eT) { try { SFX.mech.liftDown(SIGPAD.closeT, .18); } catch (e) {} } P.eT = want; }
  P.e += (P.eT > P.e ? dt / SIGPAD.expT : -dt / SIGPAD.closeT); P.e = Math.max(0, Math.min(1, P.e));
  sigPadPose(P, dt);
  // the collider: her floor = the deck top, riding the dip
  P.col.min.set(w.x - .62 * R, top - .3, w.z - .62 * R); P.col.max.set(w.x + .62 * R, w.y + P.y + bob, w.z + .62 * R); }
// ---- the sandbox: a slab in the void, the pad hovering over it ahead of her
function sigPadSandbox() { SIGPAD.built = true; const P = player, Y = groundUnder(P.pos.x, P.pos.z, P.pos.y + 1) + 60, S = 26, T = 1, f = new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw));
  const slab = new THREE.Mesh(new THREE.BoxGeometry(S, T, S), new THREE.MeshStandardMaterial({ color: 0x45405a, roughness: .7, metalness: .3 })); slab.position.set(P.pos.x, Y - T / 2, P.pos.z); slab.receiveShadow = true; scene.add(slab);
  STATIC.push({ min: new THREE.Vector3(P.pos.x - S / 2, Y - T, P.pos.z - S / 2), max: new THREE.Vector3(P.pos.x + S / 2, Y, P.pos.z + S / 2), m: slab, surf: 'metal' });
  const pad = sigPadMake({ seed: 7, R: 2.2 }); pad.root.position.set(P.pos.x + f.x * 7, Y + 1.1, P.pos.z + f.z * 7); scene.add(pad.root); STATIC.push(pad.col); SIGPAD.list.push(pad); SIGPAD.pad = pad;
  P.pos.y = Y + .05; P.vel.set(0, 0, 0); SIGPAD.Y = Y;
  try { renderer.compile(pad.root, camera, scene); } catch (e) {}   /* its programs now, never on a frame in play */
  sigPadTick(pad, 0, P); }
update = (up => function (dt) { const r = up.apply(this, arguments); try { if (SIGPAD.sb && !SIGPAD.built && model && !selecting) sigPadSandbox(); if (!selecting && typeof player !== 'undefined') for (const p of SIGPAD.list) sigPadTick(p, dt, player);
    if (SIGPAD.cam && !selecting) { const c = SIGPAD.cam, w = SIGPAD.pad.root.position; camera.position.set(w.x + c[0], w.y + c[1], w.z + c[2]); camera.lookAt(w.x + c[3], w.y + c[4], w.z + c[5]); if (c[6]) { camera.fov = c[6]; camera.updateProjectionMatrix(); } camera.updateMatrixWorld(); } } catch (e) { if (!SIGPAD.err) { SIGPAD.err = String(e && e.message || e); console.warn('sigil pad', e); } } return r; })(update);
// (frames) a deterministic landing: reset, kick as if she landed at v m/s at (dx, dz), step t s at 60 Hz with her standing on it, then FREEZE the pad (sim(-1) thaws)
function sigPadSim(t, v = 10, dx = .5, dz = .3) { const p = SIGPAD.pad; SIGPAD.frz = false; if (!p || t < 0) return null; Object.assign(p, { e: 0, eT: 0, y: 0, vy: 0, tx: 0, tz: 0, vtx: 0, vtz: 0, thrust: .25, wasOn: false, fallVy: -v });
  const w = p.root.position, fp = { pos: new THREE.Vector3(w.x + dx, w.y, w.z + dz), vel: new THREE.Vector3(), grounded: true }; let minY = 0;
  for (let i = 0, n = Math.round(t * 60); i < n; i++) { fp.pos.y = p.col.max.y; sigPadTick(p, 1 / 60, fp); minY = Math.min(minY, p.y); }
  SIGPAD.frz = true; try { const P = player; P.pos.set(fp.pos.x, p.col.max.y + .02, fp.pos.z); P.vel.set(0, 0, 0); } catch (e) {} return { t, y: +p.y.toFixed(3), minY: +minY.toFixed(3), e: +p.e.toFixed(2), thrust: +p.thrust.toFixed(2), tip: [+p.tx.toFixed(3), +p.tz.toFixed(3)] }; }
function sigPadReland(h = 4) { SIGPAD.frz = false; const p = SIGPAD.pad; if (!p) return; const P = player, w = p.root.position; P.pos.set(w.x + .15, w.y + h, w.z + .1); P.vel.set(0, 0, 0); P.grounded = false; }
setTimeout(() => { if (window.JAX) window.JAX.sigpad = { SIGPAD, get pad() { return SIGPAD.pad; }, make: sigPadMake, reland: sigPadReland, sim: sigPadSim, state: s => { SIGPAD.state = s || 'AUTO'; }, cam: (...a) => { SIGPAD.cam = a.length ? a : null; },
    stat: () => { const p = SIGPAD.pad; if (!p) return null; let draws = 0; p.root.traverse(o => { if (o.isMesh || o.isLineSegments) draws++; }); return { draws, e: +p.e.toFixed(2), y: +p.y.toFixed(3), thrust: +p.thrust.toFixed(2), lands: p.lands, on: p.wasOn, log: SIGPAD.log.slice(-4) }; } };
  if (typeof perfRow !== 'function') return; const btn = (lbl, fn) => { const b = document.createElement('button'), l = () => b.textContent = lbl(); l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); fn(); l(); }); perfRow('SIGIL PAD', b); };
  btn(() => 'SIGIL PAD: RE-LAND (drop her on it from 4 m)', () => sigPadReland(4));
  btn(() => 'SIGIL PAD EXPAND SPEED: ' + SIGPAD.expT.toFixed(1) + ' s', () => { const L = [.6, .9, 1.3]; SIGPAD.expT = L[(L.indexOf(SIGPAD.expT) + 1) % L.length] || .9; spSave(); });
  btn(() => 'SIGIL PAD RECOIL: ' + (SIGPAD.recoil === .5 ? 'SOFT' : SIGPAD.recoil === 1.6 ? 'STRONG' : 'MEDIUM'), () => { const L = [.5, 1, 1.6]; SIGPAD.recoil = L[(L.indexOf(SIGPAD.recoil) + 1) % L.length] || 1; spSave(); });
  btn(() => 'SIGIL PAD STATE: ' + SIGPAD.state + (SIGPAD.state === 'AUTO' ? ' (her weight)' : ''), () => { const L = ['AUTO', 'CLOSED', 'OPEN']; SIGPAD.state = L[(L.indexOf(SIGPAD.state) + 1) % L.length]; });
}, 0);
