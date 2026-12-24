// ================================================================ SKATE PARK BLOCK GENERATOR (Colin, Dec 17 2026: "rollerblading is one of the most fun parts --
// push it"). A SEEDED generator: each seed makes a different ~44 m skate block (a city-block footprint, so later it can drop into the regular world). For now it
// is built in its own sandbox, ?sb=skatepark (DEV PLACES: SKATE PARK), on the game's real systems, with a NEW SEED button (top centre) and &seed=N in the URL.
//
// THE KEY PART IS THE LINE: the generator lays out an intended route, measured from the skate move numbers (05z BLADES: g 20, ollie 12.5 m/s = 3.9 m, the
// double jump's lift 9 m/s = 5.9 m from the flat; a ramp's lip speed = sqrt(v^2 - 2 g H) along its lip angle; a rail's end = its tangent x speed + GRIND.launch):
//   ground run-up -> a BIG launch ramp -> DECK A (a tier, ~3.5 m) -> a curved GRIND RAIL across it (the line turns 90 deg) -> off the rail's kicked end ->
//   FLOATING platform B (>= 6.1 m: over the double jump's reach from the street, so only the line gets there) -> a FLOATING KICKER on B -> platform C (~7 m)
//   -> an aimed LAUNCH PAD -> the TOP platform D (10-12 m) with a POWER-UP; a curved floating rail drops from D back to the street.
// Each link is SOLVED (the next piece is placed where the flight lands at the line's minimum speed, sized for its maximum) and then CHECKED: SKPK.rep lists
// every link's clearable speed window (m/s), found by flying the same model across 6-34 m/s. Around the line: quarter pipes with decks on the block's
// edges (a second tier), ground kickers, a straight + a curved ground rail. Grinding is the game's own (swipe down near a rail, 07c).
// Pieces reuse the kits: jump-kit wedges + chevrons (05m, the sidewalk concrete), vert-wall quarter pipes (05z QPV), grind rails (07c grRail / grLook), the
// slice's pad throw (aimed, solved for her gravity: skates 20, on foot 28). Draws: one merged mesh per material (~8 for the block).
// Perf MISC: SKATE PARK rows. Debug: JAX.SKPK (rep, lines, seed), JAX.skpSeed(n).
const SKPK = { on: /[?&]sb=skatepark\b/.test(location.search), seed: (() => { const s = +(new URLSearchParams(location.search).get('seed')); return s > 0 ? s | 0 : 1 + ((Date.now() / 1000) | 0) % 99991; })(),
  C: [0, -192], half: 22, v: { lo: 15, hi: 19, rail: 11, b: 10 }, g: 20, cur: null, pads: [], rep: [], lines: [], placed: false, cam: null, btn: null, err: null, n: 0 };
if (SKPK.on && typeof GRIND !== 'undefined') GRIND.park = true;
function skpSkip(cx, cz) { if (!SKPK.on) return false; const cs = CH.size, r = SKPK.half + cs / 2 + 2; return Math.abs(cx * cs - SKPK.C[0]) < r && Math.abs(cz * cs - SKPK.C[1]) < r; }
const SKPD = [[1, 0], [0, 1], [-1, 0], [0, -1]];
// ---- the flight model (the same one the generator solves with and the report checks with)
function skpLip(v, H, ang) { const v2 = v * v - 2 * SKPK.g * H; if (v2 <= 1) return null; const vl = Math.sqrt(v2); return { vh: vl * Math.cos(ang), vy: vl * Math.sin(ang) }; }
// time at which a flight from height y0 with vertical speed vy reaches height Y on the way DOWN (null: never that high)
function skpTDown(y0, vy, Y) { const g = SKPK.g, D = vy * vy - 2 * g * (Y - y0); if (D < 0) return null; return (vy + Math.sqrt(D)) / g; }
function skpTUp(y0, vy, Y) { const g = SKPK.g, D = vy * vy - 2 * g * (Y - y0); if (D < 0) return null; return Math.max(0, (vy - Math.sqrt(D)) / g); }
// does a flight (vh, vy from y0 at u = 0) land on a target [u0, u1] at height Y, its feet over the near edge? -> landing u or null
function skpLands(vh, vy, y0, u0, u1, Y) { const tn = vh > 0 ? u0 / vh : 0, yn = y0 + vy * tn - SKPK.g / 2 * tn * tn; if (u0 > 0 && yn < Y + .25) return null;
  const t = skpTDown(y0, vy, Y); if (t === null) return null; const u = vh * t; return u >= u0 && u <= u1 ? u : null; }
// ---- the block's frame + geometry accumulators
function skpRng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function skpMats() { if (SKPK.mat) return; if (typeof jkMats === 'function') jkMats();
  const tex = typeof STREETTEX !== 'undefined' ? STREETTEX : {};
  SKPK.mat = { conc: JK.mat, haz: JK.haz, glow: JK.glow, floor: new THREE.MeshStandardMaterial({ color: 0x8a86a0, roughness: .9, metalness: .05, map: tex.asphalt || null }),
    pad: new THREE.MeshBasicMaterial({ color: new THREE.Color(.3, 2.4, 1.6), toneMapped: false }) };
  SKPK.mat.floor.name = 'skate park floor'; SKPK.mat.pad.name = 'skate park pad'; }
function skpUV(g, s) { const uv = g.attributes.uv; if (!uv) return g; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * s, uv.getY(i) * s); return g; }
// a box (platform / deck): its collider (a STATIC floor + walls for skates and feet) + its look + cyan coping on the top edges
function skpBox(B, x0, y0, z0, x1, y1, z1, opt = {}) { const w = x1 - x0, h = y1 - y0, d = z1 - z0; const g = new THREE.BoxGeometry(w, h, d); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); skpUV(g, Math.max(w, d) / 4); B.G.conc.push(g);
  const st = { min: new THREE.Vector3(x0, y0, z0), max: new THREE.Vector3(x1, y1, z1), m: null, surf: 'metal', skp: 1 }; STATIC.push(st); B.statics.push(st);
  if (opt.coping !== false) for (const [ax, az, bx, bz] of [[x0, z0, x1, z0], [x0, z1, x1, z1], [x0, z0, x0, z1], [x1, z0, x1, z1]]) { const L = Math.hypot(bx - ax, bz - az), c = new THREE.BoxGeometry(ax === bx ? .09 : L, .06, ax === bx ? L : .09); c.translate((ax + bx) / 2, y1 + .02, (az + bz) / 2); B.G.glow.push(c); }
  if (opt.float) for (const [px, pz] of [[x0 + .7, z0 + .7], [x1 - .7, z0 + .7], [x0 + .7, z1 - .7], [x1 - .7, z1 - .7], [(x0 + x1) / 2, (z0 + z1) / 2]]) {   /* FLOATING: the rails' thruster pods + flames under it (07c's float look) */
    const pod = new THREE.CylinderGeometry(.22, .3, .34, 10); pod.translate(px, y0 - .17, pz); B.G.pod.push(pod); const fl = new THREE.ConeGeometry(.24, 1.1, 10, 1, true); fl.rotateX(Math.PI); fl.translate(px, y0 - .34 - .55, pz); B.G.flame.push(fl); }
  B.boxes.push({ x0, z0, x1, z1, y0, y1, tag: opt.tag || '' }); return st; }
// a jump-kit ramp at any height (y0: 0 on the street, a platform's top for a FLOATING ramp): the 05m piece -- collider (JK.ramps, bkRampH + y0), the curved
// wedge, the chevrons, her walking steps
function skpRamp(B, sx, sz, y0, dx, dz, kind) { const K = JK.kinds[kind];
  const R = { x0: sx, z0: sz, dx, dz, len: K.len, wid: K.wid, H: K.H, prof: 1, jump: 1, kind, dir: [dx, dz], lip: [sx + dx * K.len, y0 + K.H, sz + dz * K.len], y0, skp: 1 };
  const ex = [sx, sx + dx * K.len], ez = [sz, sz + dz * K.len]; R.bx0 = Math.min(...ex) - (dz ? K.wid / 2 : 0); R.bx1 = Math.max(...ex) + (dz ? K.wid / 2 : 0); R.bz0 = Math.min(...ez) - (dx ? K.wid / 2 : 0); R.bz1 = Math.max(...ez) + (dx ? K.wid / 2 : 0);
  JK.ramps.push(R); B.ramps.push(R);
  const M = new THREE.Matrix4().makeRotationY(Math.atan2(dx, dz)).setPosition(sx, y0 + (y0 ? .005 : GRID.y), sz);
  const wg = jkWedge(R); { const p = wg.attributes.position, uv = wg.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 4 + p.getY(i) / 4, p.getZ(i) / 4); } B.G.conc.push(wg.applyMatrix4(M));   /* UVs along the slope (the sidewalk concrete, not one texel) */
  const hq = s2 => K.H * (s2 / K.len) ** 2, tq = s2 => -Math.atan(2 * K.H * s2 / (K.len * K.len));
  for (const u of [.4, .6, .8]) for (const sg of [-1, 1]) { const g = new THREE.BoxGeometry(K.wid * .34, .025, .16); g.translate(sg * K.wid * .17, 0, 0); g.rotateY(sg * .55); g.rotateX(tq(K.len * u)); g.translate(0, hq(K.len * u) + .035, K.len * u); B.G.haz.push(g.applyMatrix4(M)); }   /* the ONE marking: chevrons */
  const n = Math.ceil(K.H / .2); for (let i = 0; i < n; i++) { const u0 = K.len * Math.sqrt(i / n), top = y0 + K.H * (i + .5) / n, p0 = [sx + dx * u0, sz + dz * u0], p1 = [sx + dx * K.len, sz + dz * K.len];
    const st = { min: new THREE.Vector3(Math.min(p0[0], p1[0]) - (dz ? K.wid / 2 : 0), y0, Math.min(p0[1], p1[1]) - (dx ? K.wid / 2 : 0)), max: new THREE.Vector3(Math.max(p0[0], p1[0]) + (dz ? K.wid / 2 : 0), top, Math.max(p0[1], p1[1]) + (dx ? K.wid / 2 : 0)), m: null, bk: 1, jk: 1, surf: 'metal', skp: 1 };
    STATIC.push(st); B.statics.push(st); }
  B.boxes.push({ x0: R.bx0, z0: R.bz0, x1: R.bx1, z1: R.bz1, y0, y1: y0 + K.H, tag: 'ramp' }); return R; }
// a quarter pipe (05z QPV, the same analytic surface the skates ride) against a DECK box behind it (a tier): facade at (fx, fz), facing (nx, nz), W wide, Hv tall
function skpQP(B, fx, fz, nx, nz, W, Hv, depth, y0q = 0) { const tx = -nz, tz = nx, x0 = fx - tx * W / 2, z0 = fz - tz * W / 2, Rq = Math.min(QPV.R, Hv - .6);
  const Q = { x0, z0, nx, nz, tx, tz, W, R: Rq, Hv: Hv + y0q, y0: y0q, gap: QPV.gap, depth, vert: 1, skp: 1 };
  const ex = [x0, x0 + tx * W, x0 + nx * (Rq + QPV.gap + .3), x0 + tx * W + nx * (Rq + QPV.gap + .3)], ez = [z0, z0 + tz * W, z0 + nz * (Rq + QPV.gap + .3), z0 + tz * W + nz * (Rq + QPV.gap + .3)];
  Q.bx0 = Math.min(...ex) - .1; Q.bx1 = Math.max(...ex) + .1; Q.bz0 = Math.min(...ez) - .1; Q.bz1 = Math.max(...ez) + .1; QPV.list.push(Q); B.qps.push(Q);
  const prof = []; for (let q = 0; q <= 12; q++) { const th = q / 12 * Math.PI / 2; prof.push([QPV.gap + Rq - Rq * Math.sin(th), Rq - Rq * Math.cos(th)]); } prof.push([QPV.gap, Hv - 1], [QPV.gap - QPV.lean, Hv]);
  const W2 = (a, y, t) => [x0 + nx * a + tx * t, y + y0q + GRID.y, z0 + nz * a + tz * t], tri = [];
  for (let q = 0; q < prof.length - 1; q++) { const [a0, y0] = prof[q], [a1, y1] = prof[q + 1]; const A0 = W2(a0, y0, 0), A1 = W2(a0, y0, W), B0 = W2(a1, y1, 0), B1 = W2(a1, y1, W); tri.push(A0, B1, A1, A0, B0, B1);
    for (const [t, sg] of [[0, 1], [W, -1]]) { const p0 = W2(a0, y0, t), p1 = W2(a1, y1, t), w0 = W2(0, y0, t), w1 = W2(0, y1, t); if (sg > 0) tri.push(p0, w1, p1, p0, w0, w1); else tri.push(p0, p1, w1, p0, w1, w0); } }
  const g = new THREE.BufferGeometry(), fl = tri.flat(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(fl), 3)); g.computeVertexNormals();
  const uv = new Float32Array(tri.length * 2); for (let i = 0; i < tri.length; i++) { const p = tri[i]; uv[i * 2] = (p[0] * tx + p[2] * tz) / 4; uv[i * 2 + 1] = (p[1] + (p[0] * nx + p[2] * nz)) / 4; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); B.G.conc.push(g);
  const cp = new THREE.CylinderGeometry(.06, .06, W, 8); cp.rotateZ(Math.PI / 2); cp.rotateY(-Math.atan2(tz, tx)); const c0 = W2(QPV.gap - QPV.lean, Hv + .03, W / 2); cp.translate(c0[0], c0[1], c0[2]); B.G.glow.push(cp);
  for (let q = 0; q < 12; q++) { const [a0, y0] = prof[q], [a1] = prof[q + 1], top = y0 + (prof[q + 1][1] - y0) * .5; if (top < .12) continue;   /* on foot: steps up the curve */
    const ax = [x0 + nx * Math.min(a0, a1), x0 + nx * QPV.gap, x0 + tx * W + nx * Math.min(a0, a1), x0 + tx * W + nx * QPV.gap], az = [z0 + nz * Math.min(a0, a1), z0 + nz * QPV.gap, z0 + tz * W + nz * Math.min(a0, a1), z0 + tz * W + nz * QPV.gap];
    const st = { min: new THREE.Vector3(Math.min(...ax), y0q, Math.min(...az)), max: new THREE.Vector3(Math.max(...ax), y0q + top, Math.max(...az)), m: null, bk: 1, jk: 1, surf: 'metal', skp: 1 }; STATIC.push(st); B.statics.push(st); }
  /* the deck behind: the facade back `depth` m, the whole width (+ a metre each side) */
  const bx = [fx - tx * (W / 2 + 1), fx + tx * (W / 2 + 1), fx - nx * depth - tx * (W / 2 + 1), fx - nx * depth + tx * (W / 2 + 1)], bz = [fz - tz * (W / 2 + 1), fz + tz * (W / 2 + 1), fz - nz * depth - tz * (W / 2 + 1), fz - nz * depth + tz * (W / 2 + 1)];
  skpBox(B, Math.min(...bx), y0q, Math.min(...bz), Math.max(...bx), Hv + y0q, Math.max(...bz), { tag: 'deck' });
  B.boxes.push({ x0: Q.bx0, z0: Q.bz0, x1: Q.bx1, z1: Q.bz1, y0: 0, y1: Hv, tag: 'qp' }); return Q; }
// a grind rail (07c's piece: the line's rails are ordinary rails, caught with the game's swipe down): kind 'deck' (posts to `base`) / 'float' (thruster pods)
function skpRail(B, pts, kind, base = 0, kick = false) { if (kick) pts = grKick(pts); const r = grRail(pts, false); r.kind = kind === 'float' ? 'float' : 'skp'; r.kick = kick ? 1 : 0;
  const G = { rail: [], pod: [], flame: [], post: [] }; grLook(r, G);
  if (kind !== 'float') { const m = Math.max(2, Math.round(r.len / 2.5)); for (let q = 0; q <= m; q++) { const p = r.curve.getPointAt(Math.min(1, q / m) * (kick ? .86 : 1)), h = p.y - GRIND.rr * 2 - base; if (h < .2) continue; const po = new THREE.CylinderGeometry(.04, .05, h, 8); po.translate(p.x, base + h / 2, p.z); G.post.push(po); } }
  delete r.curve; r.skp = 1; B.rails.push({ r, G }); return r; }
// an aimed LAUNCH PAD: standing / rolling onto it throws her onto the target top, solved for her gravity (skates / feet), clearing the top by `clr` m
function skpPad(B, x, y, z, T, clr = 1.5) { const pd = { x, y, z, r: .95, T, clr, n: 0 }; SKPK.pads.push(pd); B.pads.push(pd);
  const g = new THREE.CylinderGeometry(.95, 1.05, .08, 20); g.translate(x, y + .04, z); B.G.pad.push(g);
  const ring = new THREE.TorusGeometry(.8, .05, 6, 24); ring.rotateX(Math.PI / 2); ring.translate(x, y + .1, z); B.G.glow.push(ring);
  const a = Math.atan2(T[0] - x, T[2] - z); for (const k of [-.3, .15]) { const c = new THREE.BoxGeometry(.5, .03, .12); const c2 = c.clone(); c.translate(-.17, 0, 0); c.rotateY(.6); c2.translate(.17, 0, 0); c2.rotateY(-.6);
    for (const q of [c, c2]) { q.translate(0, 0, k); q.rotateY(a); q.translate(x, y + .1, z); B.G.haz.push(q); } }   /* chevrons pointing where it throws */
  return pd; }
function skpPadV(pd, g) { const T = pd.T, dy = T[1] - pd.y, vy = Math.sqrt(2 * g * Math.max(1, dy + pd.clr)), D = vy * vy - 2 * g * dy, t = (vy + Math.sqrt(Math.max(0, D))) / g, dx = T[0] - pd.x, dz = T[2] - pd.z;
  return { vx: dx / t, vy, vz: dz / t, t }; }
// ---- THE GENERATOR
function skpOverlap(B, x0, z0, x1, z1, ign) { for (const b of B.boxes) { if (ign && ign.includes(b)) continue; if (x0 < b.x1 + .6 && x1 > b.x0 - .6 && z0 < b.z1 + .6 && z1 > b.z0 - .6) return true; } return false; }
function skpIn(x0, z0, x1, z1) { const C = SKPK.C, h = SKPK.half; return x0 > C[0] - h && x1 < C[0] + h && z0 > C[1] - h && z1 < C[1] + h; }
function skpGen(seed) { const R = skpRng(seed * 2654435761 + 7), B = { seed, G: { conc: [], haz: [], glow: [], floor: [], pad: [], pod: [], flame: [] }, statics: [], ramps: [], qps: [], rails: [], pads: [], boxes: [], meshes: [], railE: [], drops: [], lines: [], rep: [], start: null };
  const C = SKPK.C, h = SKPK.half, g = SKPK.g, V = SKPK.v;
  /* the MAIN LINE, in its own frame: heading d (one of 4), turning to side s at deck A */
  let L = null, tries = 0, fit = {}; for (; tries < 40 && !L; tries++) { const hd = Math.floor(R() * 4), s = R() < .5 ? 1 : -1, d = SKPD[hd], t = [-d[1] * s, d[0] * s];
    const kind = 'BIG', K = JK.kinds[kind], ang = Math.atan(2 * K.H / K.len);
    const lo = skpLip(V.lo, K.H, ang), hi = skpLip(V.hi, K.H, ang); if (!lo || !hi) continue;
    const apex = K.H + lo.vy * lo.vy / (2 * g), YA = Math.min(3.7, Math.max(2.6, apex - .7 - R() * .3));
    const tu = skpTUp(K.H, lo.vy, YA + .5), td = skpTDown(K.H, lo.vy, YA + .5); if (tu === null || td === null) continue;
    const gapA = Math.max(.8, lo.vh * (tu + (td - tu) * .4)), lA = Math.min(14, Math.max(11, hi.vh * skpTDown(K.H, hi.vy, YA) - gapA + 1.5));
    const run = 8, uL = run + K.len;   /* the ramp's lip, along d */
    const railY = YA + GRST.y, rr = 4 + R() * 1.2, ra = gapA + lA - rr - 1.2;   /* the rail: straight along d from deck u = ra - 2.5, a 90 deg arc of radius rr to the new heading t */
    const wA0 = -3, wA1 = rr + 2.4 + R() * .6;   /* deck A's sides (it carries the arc) */
    const uB0 = wA1 + 2.2 + R() * .6, lB = 8.5 + R() * 2, wB = 6;   /* platform B along t, from deck A's edge (in its own u, measured from the rail's arc centre line) */
    /* off the rail's kicked end: tangent t, the curl's slope ~.5 -> along + up, + GRIND.launch */
    const vr = V.rail, a2 = Math.atan(.5), rvh = vr * Math.cos(a2), rvy = vr * Math.sin(a2) + GRIND.launch, ry0 = railY + .5;
    const YB = Math.max(6.1, Math.min(ry0 + 1.8, 6.8));   /* an OLLIE off the rail's end (07c: the jump tap leaves with the rail's speed + JUMPV): its apex ry0 + 3.4 m */
    const KB = JK.kinds.KICK, angB = Math.atan(2 * KB.H / KB.len), bl = skpLip(V.b, KB.H, angB); if (!bl) continue;
    const apB = YB + KB.H + bl.vy * bl.vy / (2 * g), YC = Math.min(apB - .55, YB + 1.1), tdC = skpTDown(YB + KB.H, bl.vy, YC + .4); if (tdC === null) continue;
    const gapC = Math.max(.6, bl.vh * tdC * .4), lC = 6, YD = YC + 3.4 + R() * 1.4, dOff = 4.5 + R() * 1.5, dSide = R() < .5 ? 0 : (R() < .5 ? 1 : -1);
    /* world points: O = the line start (the block's edge, the run-up's foot) */
    const sw = (R() - .5) * 8, ox = C[0] - d[0] * (h - 1.2) + t[0] * sw - t[0] * 6, oz = C[1] - d[1] * (h - 1.2) + t[1] * sw - t[1] * 6;
    const P = (u, w) => [ox + d[0] * u + t[0] * w, oz + d[1] * u + t[1] * w];
    const rect = (u0, w0, u1, w1) => { const a = P(u0, w0), b = P(u1, w1); return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])]; };
    const dA = rect(uL + gapA, wA0, uL + gapA + lA, wA1);
    const arcC = [uL + ra, rr];   /* the arc's centre in (u, w): the rail runs (ra - 2.5, 0) -> (ra, 0) -> arc -> (ra + rr, rr) -> straight to deck A's edge */
    const uRail = uL + ra + rr;   /* the rail's last stretch runs along t at u = uRail */
    const bB = rect(uRail - wB / 2, uB0, uRail + wB / 2, uB0 + lB);
    const uKB = uB0 + lB - KB.len - .6, lipB = uKB + KB.len, uC0 = lipB + gapC, cC = rect(uRail - lC / 2, uC0, uRail + lC / 2, uC0 + lC);
    const padW = uC0 + lC * .55, Dc = [uRail + dSide * dOff, padW + (dSide ? 0 : dOff + 1.5)], dD = rect(Dc[0] - 2.2, Dc[1] - 2.2, Dc[0] + 2.2, Dc[1] + 2.2);
    const rp = rect(8, -K.wid / 2, uL, K.wid / 2), runR = rect(0, -K.wid / 2, uL, K.wid / 2);
    const all = [runR, rp, dA, bB, cC, dD]; if (!all.every(q => skpIn(q[0], q[1], q[2], q[3]))) { fit.out = (fit.out || 0) + 1; continue; }
    /* the TOP and C mustn't sit over deck A / the run-up (a drop onto them is fine; a ceiling over her line is not) */
    const ov = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]; if (ov(dD, dA) || ov(cC, dA) || ov(dD, bB) || ov(bB, dA)) continue;
    L = { hd, s, d, t, P, rect, kind, K, YA, gapA, lA, uL, railY, rr, ra, arcC, uRail, wA0, wA1, uB0, lB, YB, KB, uKB, lipB, YC, uC0, gapC, lC, YD, Dc, padW, dSide, dA, bB, cC, dD, rp, vr, rvh, rvy, ry0, bl }; }
  if (!L) { B.err = 'no line fits'; return B; }
  B.tries = tries; B.fit = fit;
  const { P, d, t } = L;
  B.L = { hd: L.hd, s: L.s, d, t, YA: L.YA, YB: L.YB, YC: L.YC, YD: L.YD, railY: L.railY, ramp: P(8, 0), railS: P(L.uL + L.ra - 3.5, 0), bS: P(L.uRail, L.uB0 + .8), pad: P(L.uRail, L.padW), top: P(L.Dc[0], L.Dc[1]), deckA: P(L.uL + L.gapA + 1, 0) };   /* (debug) the probe's points */
  /* the pieces */
  const r0 = P(8, 0); skpRamp(B, r0[0], r0[1], 0, d[0], d[1], L.kind);
  skpBox(B, L.dA[0], 0, L.dA[1], L.dA[2], L.YA, L.dA[3], { tag: 'deckA' });
  { const pts = []; const y = L.railY; pts.push([...P(L.uL + L.ra - 3, 0)].concat(y)); pts.push([...P(L.uL + L.ra, 0)].concat(y));
    for (let q = 1; q <= 4; q++) { const th = q / 4 * Math.PI / 2, u = L.arcC[0] + Math.sin(th) * L.rr, w = L.arcC[1] - Math.cos(th) * L.rr; pts.push([...P(u, w)].concat(y + q * .06)); }
    pts.push([...P(L.uRail, L.wA1 - .6)].concat(y + .24)); skpRail(B, pts.map(p => [p[0], p[2], p[1]]), 'deck', L.YA, true); }
  skpBox(B, L.bB[0], L.YB - .7, L.bB[1], L.bB[2], L.YB, L.bB[3], { tag: 'floatB', float: 1 });
  { const k0 = P(L.uRail, L.uKB); skpRamp(B, k0[0], k0[1], L.YB, t[0], t[1], 'KICK'); }   /* the FLOATING kicker on B, facing on along t */
  skpBox(B, L.cC[0], L.YC - .6, L.cC[1], L.cC[2], L.YC, L.cC[3], { tag: 'floatC', float: 1 });
  skpBox(B, L.dD[0], L.YD - .6, L.dD[1], L.dD[2], L.YD, L.dD[3], { tag: 'top', float: 1 });
  const pc = P(L.uRail, L.padW), Dw = P(L.Dc[0], L.Dc[1]); skpPad(B, pc[0], L.YC, pc[1], [Dw[0], L.YD, Dw[1]]);
  B.power = [Dw[0], L.YD, Dw[1]];
  /* the way down: a curved floating rail from the top's edge back to the street */
  { const e = P(L.Dc[0] + 2.4, L.Dc[1]), o = [d[0], d[1]], pts = []; for (let q = 0; q <= 6; q++) { const f = q / 6, x = e[0] + o[0] * f * 16 + t[0] * Math.sin(f * Math.PI) * 3, z = e[1] + o[1] * f * 16 + t[1] * Math.sin(f * Math.PI) * 3; pts.push([x, L.YD + .6 - (L.YD - .6) * f * f * (3 - 2 * f), z]); }
    const bb = pts.reduce((a, p) => [Math.min(a[0], p[0]), Math.min(a[1], p[2]), Math.max(a[2], p[0]), Math.max(a[3], p[2])], [1e9, 1e9, -1e9, -1e9]); if (skpIn(bb[0], bb[1], bb[2], bb[3])) skpRail(B, pts, 'float'); }
  B.start = { x: P(-.5, 0)[0], z: P(-.5, 0)[1], yaw: Math.atan2(d[0], d[1]) };
  B.lines.push({ name: 'MAIN', hd: L.hd, links: ['run-up 8 m', L.kind + ' ramp (' + L.K.H + ' m)', 'DECK A ' + L.YA.toFixed(1) + ' m', 'curved rail ' + L.railY.toFixed(1) + ' m (90 deg)', 'FLOAT B ' + L.YB.toFixed(1) + ' m + floating KICK', 'FLOAT C ' + L.YC.toFixed(1) + ' m', 'LAUNCH PAD', 'TOP ' + L.YD.toFixed(1) + ' m + POWER-UP', 'floating rail down'] });
  /* ---- the line CHECK: each link's clearable speed window, flown with the same model */
  const win = f => { let a = null, b = null; for (let v = 6; v <= 34; v += .5) if (f(v)) { if (a === null) a = v; b = v; } return a === null ? null : [a, b]; };
  { const ang = Math.atan(2 * L.K.H / L.K.len); B.rep.push({ link: 'ramp -> deck A', h: L.YA, win: win(v => { const l = skpLip(v, L.K.H, ang); return l && skpLands(l.vh, l.vy, L.K.H, L.gapA, L.gapA + L.lA - .5, L.YA) !== null; }) }); }
  { const a2 = Math.atan(.5), gapB = L.uB0 - (L.wA1 - .6 + 1.5), gapO = L.uB0 - (L.wA1 - .6) + .3; B.rep.push({ link: 'rail ollie -> B', h: L.YB, win: win(v => skpLands(v, JUMPV, L.railY + .24, gapO, gapO + L.lB - .5, L.YB) !== null), noOllie: win(v => skpLands(v * Math.cos(a2), v * Math.sin(a2) + GRIND.launch, L.ry0, gapB, gapB + L.lB - .5, L.YB) !== null) }); }
  { const angB = Math.atan(2 * L.KB.H / L.KB.len); B.rep.push({ link: 'floating kick B -> C', h: L.YC, win: win(v => { const l = skpLip(v, L.KB.H, angB); return l && skpLands(l.vh, l.vy, L.YB + L.KB.H, L.gapC, L.gapC + L.lC - .5, L.YC) !== null; }) }); }
  { const pd = B.pads[0], pv = skpPadV(pd, g); B.rep.push({ link: 'pad C -> top', h: L.YD, pad: [+pv.vy.toFixed(1), +Math.hypot(pv.vx, pv.vz).toFixed(1), +pv.t.toFixed(2)] }); }
  B.rep.push({ link: 'only via the line', h: Math.min(L.YB, L.YC, L.YD), street: +(BLADES.jump * BLADES.jump / (2 * g) + (BLADES.djV || 9) * (BLADES.djV || 9) / (2 * g)).toFixed(2) });
  /* ---- around the line: QUARTER PIPES with decks on the free edges, ground KICKERS, a straight + a curved ground rail */
  for (let q = 0; q < 4; q++) { const k = (L.hd + 2 + q) % 4; if (k === (L.hd + 2) % 4 && R() < .5) continue; const n = SKPD[k], tt = [-n[1], n[0]], Hv = 3 + R() * 1.5, W = 4 + Math.floor(R() * 3), dep = 3.5;
    for (let tr = 0; tr < 8; tr++) { const o = (R() - .5) * (2 * h - W - 8), fx = C[0] - n[0] * (h - dep - .2) + tt[0] * o, fz = C[1] - n[1] * (h - dep - .2) + tt[1] * o;
      const ax = [fx - tt[0] * (W / 2 + 1), fx + tt[0] * (W / 2 + 1), fx - n[0] * dep, fx + n[0] * 12], az = [fz - tt[1] * (W / 2 + 1), fz + tt[1] * (W / 2 + 1), fz - n[1] * dep, fz + n[1] * 12];
      const bx = [Math.min(...ax), Math.min(...az), Math.max(...ax), Math.max(...az)]; if (!skpIn(bx[0] + .5, bx[1] + .5, bx[2] - .5, bx[3] - .5)) continue;
      if (skpOverlap(B, bx[0], bx[1], bx[2], bx[3])) continue; skpQP(B, fx, fz, n[0], n[1], W, Hv, dep);
      if (R() < .7) { const a = [fx - n[0] * dep * .5 - tt[0] * (W / 2 + .4), fz - n[1] * dep * .5 - tt[1] * (W / 2 + .4)], b = [fx - n[0] * dep * .5 + tt[0] * (W / 2 + .4), fz - n[1] * dep * .5 + tt[1] * (W / 2 + .4)];
        skpRail(B, [[a[0], Hv + GRST.y, a[1]], [(a[0] + b[0]) / 2, Hv + GRST.y, (a[1] + b[1]) / 2], [b[0], Hv + GRST.y, b[1]]], 'deck', Hv); }   /* a deck rail along the tier */
      break; } }
  for (let q = 0, made = 0; q < 30 && made < 3; q++) { const k = Math.floor(R() * 4), dd = SKPD[k], kind = R() < .6 ? 'KICK' : 'LAUNCH', K = JK.kinds[kind], x = C[0] + (R() - .5) * (2 * h - 8), z = C[1] + (R() - .5) * (2 * h - 8);
    const ex = [x - dd[0] * 6, x + dd[0] * (K.len + 12)], ez = [z - dd[1] * 6, z + dd[1] * (K.len + 12)], bx = [Math.min(...ex) - (dd[1] ? K.wid / 2 : 0), Math.min(...ez) - (dd[0] ? K.wid / 2 : 0), Math.max(...ex) + (dd[1] ? K.wid / 2 : 0), Math.max(...ez) + (dd[0] ? K.wid / 2 : 0)];
    if (!skpIn(...bx) || skpOverlap(B, ...bx)) continue; skpRamp(B, x, z, 0, dd[0], dd[1], kind); B.boxes.push({ x0: bx[0], z0: bx[1], x1: bx[2], z1: bx[3], y0: 0, y1: 0, tag: 'run' }); made++; }
  for (let q = 0, made = 0; q < 30 && made < 2; q++) { const curved = made === 1, k = Math.floor(R() * 4), dd = SKPD[k], tt = [-dd[1], dd[0]], Lr = 9 + R() * 5, x = C[0] + (R() - .5) * (2 * h - Lr - 6), z = C[1] + (R() - .5) * (2 * h - Lr - 6), bend = curved ? (R() < .5 ? 1 : -1) * (1.6 + R()) : 0;
    const pts = []; for (let i = 0; i <= 4; i++) { const f = i / 4; pts.push([x + dd[0] * Lr * f + tt[0] * bend * Math.sin(f * Math.PI), GRST.y, z + dd[1] * Lr * f + tt[1] * bend * Math.sin(f * Math.PI)]); }
    const bx = pts.reduce((a, p) => [Math.min(a[0], p[0] - 1.2), Math.min(a[1], p[2] - 1.2), Math.max(a[2], p[0] + 1.2), Math.max(a[3], p[2] + 1.2)], [1e9, 1e9, -1e9, -1e9]);
    if (!skpIn(...bx) || skpOverlap(B, ...bx)) continue; skpRail(B, pts, 'deck', 0, R() < .5); B.boxes.push({ x0: bx[0], z0: bx[1], x1: bx[2], z1: bx[3], y0: 0, y1: 1.1, tag: 'rail' }); made++; }
  /* the block's floor: the street asphalt, one slab */
  { const s = 2 * h + 6, fg = new THREE.PlaneGeometry(s, s); fg.rotateX(-Math.PI / 2); fg.translate(C[0], GRID.y * .5, C[1]); skpUV(fg, s / 8); B.G.floor.push(fg); }
  return B; }
// ---- build / tear down (NEW SEED): one merged mesh per material; the rails as one grind entry per chunk key (grNearby looks 3 x 3 chunks round her)
function skpBuild(seed) { skpClear(); skpMats(); const t0 = performance.now(), B = skpGen(seed); SKPK.cur = B; SKPK.seed = seed; SKPK.rep = B.rep; SKPK.lines = B.lines; SKPK.err = B.err || null; SKPK.n++;
  const M = SKPK.mat, GM0 = grMats(); for (const [k, mat] of [['conc', M.conc], ['haz', M.haz], ['glow', M.glow], ['floor', M.floor], ['pad', M.pad], ['pod', GM0.pod], ['flame', GM0.flame]]) { const L = B.G[k]; if (!L.length) continue;
    const g = mergeGeometries(L.map(q => q.index ? q.toNonIndexed() : q)); L.forEach(q => q.dispose()); if (!g) continue; const m = new THREE.Mesh(g, mat); m.castShadow = k === 'conc' || k === 'pod'; m.receiveShadow = k === 'conc' || k === 'floor'; m.name = 'skate park ' + k; scene.add(m); B.meshes.push(m); }
  const GM = grMats(), byKey = new Map(), cs = CH.size;
  for (const E of B.rails) { const p = E.r.pts[E.r.n >> 1], k = Math.round(p.x / cs) + ',' + Math.round(p.z / cs); (byKey.get(k) || byKey.set(k, []).get(k)).push(E); }
  for (const [k, list] of byKey) { const grp = new THREE.Group(); grp.userData.grind = 1; const G = { rail: [], pod: [], flame: [], post: [] }; for (const E of list) for (const q in G) G[q].push(...E.G[q]);
    for (const [q, mat] of [['rail', GM.rail], ['pod', GM.pod], ['flame', GM.flame], ['post', GM.post]]) { if (!G[q].length) continue; const m = new THREE.Mesh(mergeGeometries(G[q].map(g => g.index ? g.toNonIndexed() : g)), mat); G[q].forEach(g => g.dispose()); m.castShadow = q !== 'flame'; m.userData.grind = 1; grp.add(m); }
    scene.add(grp); const prev = GRIND.byChunk.get(k); const E = { ch: SKPK, rails: list.map(e => { e.r.ch = SKPK; return e.r; }), mesh: grp, skp: 1 }; if (prev && !prev.skp) continue; GRIND.byChunk.set(k, E); B.railE.push(k); B.meshes.push(grp); }
  if (B.power && typeof lootDrop === 'function') try { const sub = (() => { const ks = Object.keys(PWD).filter(q => !PWD[q].drone); return ks[Math.floor(skpRng(seed)() * ks.length)]; })(); const D = lootDrop('power', new THREE.Vector3(B.power[0], B.power[1] + .1, B.power[2]), sub); D.v.set(0, 1.5, 0); B.drops.push(D); } catch (e) { console.warn('skate park power', e); }
  B.ms = +(performance.now() - t0).toFixed(1); return B; }
function skpClear() { const B = SKPK.cur; if (!B) return; for (const m of B.meshes) { scene.remove(m); m.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); }
  for (const st of B.statics) { const i = STATIC.indexOf(st); if (i >= 0) STATIC.splice(i, 1); } for (const R of B.ramps) { const i = JK.ramps.indexOf(R); if (i >= 0) JK.ramps.splice(i, 1); }
  for (const Q of B.qps) { const i = QPV.list.indexOf(Q); if (i >= 0) QPV.list.splice(i, 1); } for (const k of B.railE) GRIND.byChunk.delete(k);
  for (const pd of B.pads) { const i = SKPK.pads.indexOf(pd); if (i >= 0) SKPK.pads.splice(i, 1); }
  for (const D of B.drops) { const i = drops.indexOf(D); if (i >= 0) { drops.splice(i, 1); scene.remove(D.m); } }
  if (player && player.grind && player.grind.R && player.grind.R.skp) player.grind = null; SKPK.cur = null; }
// her at the line's foot, on skates, facing it
function skpPlace(P) { const B = SKPK.cur; if (!B || !B.start) return; P.pos.set(B.start.x, .05, B.start.z); P.vel.set(0, 0, 0); P.yaw = B.start.yaw; try { camYaw = B.start.yaw; } catch (e) {}
  if (P.sk) { P.sk.v.set(0, 0, 0); P.sk.gnd = true; } if (typeof CSK !== 'undefined') CSK.on = true; SKPK.placed = true; }
function skpSeed(n) { skpBuild(n > 0 ? n | 0 : 1 + Math.floor(Math.random() * 99991)); skpPlace(player); if (SKPK.btn) SKPK.btn.lbl(); try { const u = new URL(location.href); u.searchParams.set('seed', SKPK.seed); history.replaceState(null, '', u); } catch (e) {} return { seed: SKPK.seed, rep: SKPK.rep, err: SKPK.err }; }
// (10 update, every frame in play) the build on the first frame, the pads
function skpTick(P, dt) { if (!SKPK.on || !P) return; if (!SKPK.cur) { try { skpBuild(SKPK.seed); skpPlace(P); skpUI(); } catch (e) { SKPK.err = String(e && e.message || e); console.warn('skate park', e); SKPK.cur = { meshes: [], statics: [], ramps: [], qps: [], railE: [], pads: [], drops: [] }; } return; }
  for (const pd of SKPK.pads) { if (Math.hypot(P.pos.x - pd.x, P.pos.z - pd.z) > pd.r || Math.abs(P.pos.y - pd.y) > .45 || P.kd || P.grind) continue;
    const S = P.sk, gnd = S ? S.gnd : P.grounded; if (!gnd || (pd.cdT || 0) > performance.now()) continue;
    const v = skpPadV(pd, S ? SKPK.g : GRAV); pd.cdT = performance.now() + 600; pd.n++;
    const hv = Math.hypot(v.vx, v.vz); if (hv > .3) { P.yaw = Math.atan2(v.vx, v.vz); if (S && S.H) S.H.set(v.vx / hv, 0, v.vz / hv); }   /* turned to the throw: the skates' grip keeps no sideways speed */
    if (S) { S.v.set(v.vx, v.vy, v.vz); S.gnd = false; S.air = .1; P.vel.set(v.vx, v.vy, v.vz); } else { P.vel.set(0, v.vy, 0); P.padTo = [pd.T[0], pd.T[1], pd.T[2]]; }
    P.grounded = false; P.jumps = 1; P.air = .1; P.jumpT = 0; P.pos.y = pd.y + .35; try { sfxSet('whoosh', .7, .7, .8); } catch (e) {}
    for (let q = 0; q < 10; q++) try { puff(new THREE.Vector3(P.pos.x + rand(-.4, .4), pd.y + .05, P.pos.z + rand(-.4, .4)), new THREE.Vector3(rand(-1, 1), rand(3, 7), rand(-1, 1)), rand(.2, .4), .08, .02, 0xeafff6, 0x50ffc0, true, 1, 1.5); } catch (e) {} } }
function skpUI() { if (SKPK.btn) return; const b = document.createElement('button'); b.id = 'skpseed';
  b.style.cssText = 'position:fixed;top:calc(env(safe-area-inset-top) + 8px);left:50%;transform:translateX(-50%);z-index:60;padding:8px 14px;border-radius:12px;border:1px solid #5ff;background:rgba(10,14,30,.72);color:#bff;font:700 13px system-ui;letter-spacing:.06em';
  b.lbl = () => b.textContent = 'NEW SEED  (' + SKPK.seed + ')'; b.lbl();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); skpSeed(0); }); document.body.appendChild(b); SKPK.btn = b; }
// a top-down camera for frames (debug): JAX.SKPK.cam = [x, y, z, lookX, lookY, lookZ, fov]
function skpCam() { const o = SKPK.cam; if (!o) return false; camera.position.set(o[0], o[1], o[2]); camera.lookAt(o[3], o[4], o[5]); if (o[6] && camera.fov !== o[6]) { camera.fov = o[6]; camera.updateProjectionMatrix(); } return true; }
setTimeout(() => { if (window.JAX) { window.JAX.SKPK = SKPK; window.JAX.skpSeed = skpSeed; }
  if (typeof perfRow !== 'function' || !SKPK.on) return; const b = document.createElement('div'), l = () => { const r = SKPK.rep || []; b.textContent = 'SKATE PARK: seed ' + SKPK.seed + (SKPK.err ? ' -- ' + SKPK.err : '') + ' -- ' + r.map(q => q.link + (q.win ? ' ' + q.win[0] + '-' + q.win[1] + ' m/s' : q.pad ? ' pad ' + q.pad[0] + ' up' : q.street != null ? ' (street reach ' + q.street + ' m < ' + q.h.toFixed(1) + ')' : ' NOT CLEARABLE')).join(' | '); }; l(); setInterval(l, 2000); perfRow('MISC', b); }, 0);
