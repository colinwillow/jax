// ---------------------------------------------------------------- WORLD 1, PIECE 1: THE PUZZLE CORE tower + its beams (docs/WORLD1_BEATS.md, PIECE SPECS 1).
// The sector's centrepiece and landmark: a 60 m stepped tower (30 x 30 m base -> 14 x 14 m top), a LEDGE every 10 m that she reaches with one wall run
// from the ledge below (measured headless, build 2280: from a standstill 1 m off a face she still hits it at the run's 6.8 m/s and climbs 9.55 m -- the
// narrow ledges need no run-up), a LAUNCHER SOCKET on the top deck aimed at the gravity cube (the launcher is piece 4's), two BEAMS from the top to the
// cube / sphere nodes (dark cables until each nodeLit, then a pink-white beam charging in from the node), a third BEAM from the base arcing over the
// roofs to the exit pad's 'core' segment, and a HOLLOW BASE (the hive yard) whose doors open on coreOpen (2 of 2).
// STATES, read from anywhere by its panels: DEAD (dim cyan embers on the ledge rims only), HALF (the cube side's panels pink, lit from the top down),
// FULL (both sides), OPEN (the base seam + door, beam C on).
// REUSABLE: w1kBuild(sec, { origin, rot | rotY, nodes: { cube, sphere }, exitSeg, beamC }) builds one instance from the placement table W1KT (its own frame:
// base centre at 0, +Y up, the door on -Z), dropped at origin (world) turned by rot / rotY (multiples of 90 deg: the colliders are axis-aligned STATIC boxes).
// nodes / exitSeg are WORLD points (the receiver spot on each sub-world, the pad segment). Every id / event is namespaced by sec.
// EVENTS (the layout's API, 12s_world1): listens secListen(sec, 'nodeLit') (id 'cube' / 'sphere'); at 2 of 2 emits secEmit(sec, 'coreOpen', { id: 'core' }) +
// secBeat(sec, 'core') once; secSpotSet(sec, 'core') = the top deck centre. rot = the layout's quarter turns (or rotY in radians).
// BUDGET (spec): <= 20 draws, <= 40k tris. This build: body 1 + doors 2 + panels 1 + beams 3 = 7 draws (W1K.stat()).
// SANDBOX ?sb=w1core: one instance on a 140 m deck 200 m up in the sky, mock cube / sphere / exit segment (not part of the piece), two floor plates that
// fire nodeLit cube / sphere as their pieces will. Perf DEBUG: W1 CORE rows. Debug: JAX.w1core.
const W1K = { sb: /[?&]sb=w1core\b/.test(location.search) && !W1KP.sheet, list: [], built: false, fog: true, padY: 200, err: null };
const W1KT = {   // the PLACEMENT TABLE, the piece's own frame (metres)
  tierH: 10, tiers: [15, 13.4, 11.8, 10.2, 8.6, 7.0],          // half widths: a 1.6 m ledge at every step, 30 m -> 14 m
  wall: 2, roof: 1.5, door: { w: 12, h: 8.5, t: 1 },             // the hollow base (the hive yard): 26 x 26 x 8.5 m inside, the door on -Z
  pylon: { s: 1.2, h: 8 },                                       // the crown: 4 corner pylons above the top deck (the beams' emitters)
  socket: { off: 2.5, s: 4, h: .3 },                             // the launcher socket: 2.5 m toward the cube from the deck centre
  strip: { w: .55, h: 6.2, gap: 4.2 },                           // the glowing panels on each tier face
  beam: { cable: .28, shell: .9, segs: 56, liftC: 45 },          // beam C arcs liftC m above its higher end (over the roofs)
};
// ---- the events: the layout's power loop (12s_world1, loaded before this part): secListen / secEmit for signals, secBeat for the beat, secSpotSet for its go-here
const w1kEmit = (name, sec, id) => secEmit(sec, name, { id });   /* -> window 'sec:' + name, detail { sec, id } */
// ---- the painted stone (one canvas, made once): his purple stone in coursed blocks, speckle, chips, cracks, grime streaks down from each course
const W1KTEX = (() => { const N = 512, cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d'); let sd = 11; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  x.fillStyle = '#5d5274'; x.fillRect(0, 0, N, N);
  const rows = 8, rh = N / rows; for (let r = 0; r < rows; r++) { let cx = -(r % 2) * 40; while (cx < N) { const w = 60 + rn() * 70, v = rn() * 22 - 11; x.fillStyle = `rgb(${93 + v | 0},${82 + v | 0},${116 + v | 0})`; x.fillRect(cx + 2, r * rh + 2, w - 4, rh - 4);
      const g = x.createLinearGradient(0, r * rh, 0, r * rh + rh); g.addColorStop(0, 'rgba(255,240,255,.07)'); g.addColorStop(1, 'rgba(20,10,40,.18)'); x.fillStyle = g; x.fillRect(cx + 2, r * rh + 2, w - 4, rh - 4); cx += w; } }
  for (let i = 0; i < 7000; i++) { const v = 70 + rn() * 80 | 0; x.fillStyle = `rgba(${v},${v - 10},${v + 20},${.08 + rn() * .14})`; x.fillRect(rn() * N, rn() * N, 1 + rn() * 2, 1 + rn() * 2); }
  for (let i = 0; i < 26; i++) { x.fillStyle = 'rgba(25,15,40,.12)'; const sx = rn() * N, sy = (rn() * rows | 0) * rh; x.fillRect(sx, sy, 3 + rn() * 8, rh * (1 + rn() * 2)); }   /* grime streaks */
  for (let c = 0; c < 9; c++) { let px = rn() * N, py = rn() * N, an = rn() * 6.3; x.strokeStyle = 'rgba(25,16,40,.7)'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 7; k++) { an += (rn() - .5) * 1.4; px += Math.cos(an) * 12; py += Math.sin(an) * 12; x.lineTo(px, py); } x.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; })();
// ---- geometry helpers: boxes into one buffer, UVs in metres / 4 per face (no stretch); quads for the panels with per-vertex side + height
function w1kGeo() { const P = [], N = [], U = [], I = [], A = { side: [], h: [] }; let n = 0;
  const quad = (o, ux, uy, nn, w, h, side, hh) => { const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (const [a, b] of c) { const p = [o[0] + ux[0] * a * w / 2 + uy[0] * b * h / 2, o[1] + ux[1] * a * w / 2 + uy[1] * b * h / 2, o[2] + ux[2] * a * w / 2 + uy[2] * b * h / 2];
      P.push(...p); N.push(...nn); U.push((p[0] * ux[0] + p[1] * ux[1] + p[2] * ux[2]) / 4, (p[0] * uy[0] + p[1] * uy[1] + p[2] * uy[2]) / 4); if (side !== undefined) { A.side.push(side); A.h.push(hh !== undefined ? hh : p[1]); } }
    I.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; };
  const box = (x0, y0, z0, x1, y1, z1) => { const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, h = y1 - y0, d = z1 - z0;
    quad([x1, cy, cz], [0, 0, -1], [0, 1, 0], [1, 0, 0], d, h); quad([x0, cy, cz], [0, 0, 1], [0, 1, 0], [-1, 0, 0], d, h);
    quad([cx, cy, z1], [1, 0, 0], [0, 1, 0], [0, 0, 1], w, h); quad([cx, cy, z0], [-1, 0, 0], [0, 1, 0], [0, 0, -1], w, h);
    quad([cx, y1, cz], [1, 0, 0], [0, 0, -1], [0, 1, 0], w, d); quad([cx, y0, cz], [1, 0, 0], [0, 0, 1], [0, -1, 0], w, d); };
  const done = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    if (A.side.length) { g.setAttribute('aSide', new THREE.Float32BufferAttribute(A.side, 1)); g.setAttribute('aH', new THREE.Float32BufferAttribute(A.h, 1)); } g.setIndex(I); g.computeBoundingSphere(); return g; };
  return { quad, box, done }; }
// ---- the piece's boxes in its own frame: [x0, y0, z0, x1, y1, z1, collider?]. The hollow base, the solid tiers 1-5, the crown pylons, the socket collar
function w1kBoxes(T) { const B = [], H = T.tierH, w0 = T.tiers[0], W = T.wall, dw = T.door.w / 2, dh = T.door.h, inH = H - T.roof;
  B.push([-w0, 0, w0 - W, w0, inH, w0, 1], [-w0, 0, -w0 + W, -w0 + W, inH, w0 - W, 1], [w0 - W, 0, -w0 + W, w0, inH, w0 - W, 1]);       /* N, W, E walls */
  B.push([-w0, 0, -w0, -dw, inH, -w0 + W, 1], [dw, 0, -w0, w0, inH, -w0 + W, 1], [-dw, dh, -w0, dw, inH, -w0 + W, 1]);                     /* S wall: two jambs + the lintel over the door */
  B.push([-w0, inH, -w0, w0, H, w0, 1]);                                                                                                   /* the base roof = the first ledge */
  for (let k = 1; k < T.tiers.length; k++) { const w = T.tiers[k]; B.push([-w, k * H, -w, w, (k + 1) * H, w, 1]); }
  const top = T.tiers.length * H, wt = T.tiers[T.tiers.length - 1], s = T.pylon.s;
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) B.push([sx * wt - (sx > 0 ? s : 0), top, sz * wt - (sz > 0 ? s : 0), sx * wt + (sx < 0 ? s : 0), top + T.pylon.h, sz * wt + (sz < 0 ? s : 0), 1]);
  return B; }
// ---- materials: the stone body; the PANELS (self-lit, their state from 4 floats -- plain compares, no uniform arrays: the iPhone rule); the BEAMS
function w1kPanelMat(U) { const m = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, side: THREE.DoubleSide });
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U);
    sh.vertexShader = 'attribute float aSide; attribute float aH; varying float vSide; varying float vH;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSide = aSide; vH = aH;');
    sh.fragmentShader = 'uniform float uA, uB, uO, uT, uTop; varying float vSide; varying float vH;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { float k = vSide < .5 ? uA : vSide < 1.5 ? uB : vSide < 2.5 ? uO : 0.;                 /* 0 cube side, 1 sphere side, 2 the base seam, 3 the ledge rims (always) */
        float hn = clamp(vH / uTop, 0., 1.), lit = smoothstep(0., .08, k * 1.15 - (1. - hn));   /* the light runs DOWN the tower from the top as k rises */
        float fl = .55 + .45 * sin(uT * 6.3 + vH * 1.7) * sin(uT * 2.1 + vH * .37);                   /* a dead panel's sputter */
        vec3 dead = vec3(.05, .32, .42) * fl * (vSide > 2.5 ? 1.6 : .55), pink = vec3(2.6, .45, 1.6), white = vec3(2.8, 2.2, 2.6);
        float pulse = .5 + .5 * sin(uT * 3. - vH * .25);
        vec3 on = mix(pink, white, .25 * pulse); if (vSide > 2.5) on = mix(dead, pink * .8, max(uA, uB) * .5 + uO * .5);
        diffuseColor.rgb = mix(dead, on, lit); }`); };
  return m; }
function w1kBeamMat(U) { const m = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U);
    sh.vertexShader = 'attribute float aPart; varying float vPart; varying vec2 vAl;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vPart = aPart; vAl = uv;');
    sh.fragmentShader = 'uniform float uOn, uT, uLen; varying float vPart; varying vec2 vAl;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { float al = vAl.x, front = smoothstep(0., .04, uOn * 1.08 - (1. - al));                  /* al 0 = the tower end, 1 = the node: the charge comes IN from the node */
        float run = fract(al * uLen / 9. + uT * 1.6), pk = smoothstep(.0, .12, run) * (1. - smoothstep(.12, .5, run));
        if (vPart < .5) { vec3 c = vec3(.07, .06, .1); diffuseColor = vec4(mix(c, vec3(2.4, .6, 1.7), front * (.35 + .65 * pk)), 1.); }   /* the cable */
        else { float rim = pow(1. - abs(vAl.y * 2. - 1.), 1.5); diffuseColor = vec4(mix(vec3(2.4, .5, 1.6), vec3(2.8, 2.3, 2.7), pk), front * (.18 + .5 * pk) * (.4 + .6 * rim)); } }`); };
  return m; }
// ---- one beam: a cable + a shell along a path (straight, or arced up by lift), as one mesh / one draw. a, b WORLD points; al 0 at a (the tower)
function w1kBeam(a, b, lift, U, T) { const mid = a.clone().lerp(b, .5); mid.y = Math.max(a.y, b.y) + 2 * lift;   /* a quadratic peaks half way to its control point: the arc tops out ~lift m above the higher end */ const path = lift > 0 ? new THREE.QuadraticBezierCurve3(a, mid, b) : new THREE.LineCurve3(a, b);
  const g1 = new THREE.TubeGeometry(path, T.beam.segs, T.beam.cable, 6, false), g2 = new THREE.TubeGeometry(path, T.beam.segs, T.beam.shell, 8, false);
  const g = new THREE.BufferGeometry(), cat = (k, f) => { const x = g1.getAttribute(k).array, y = g2.getAttribute(k).array, o = new Float32Array(x.length + y.length); o.set(x); o.set(y, x.length); return new THREE.BufferAttribute(o, f); };
  for (const [k, f] of [['position', 3], ['normal', 3], ['uv', 2]]) g.setAttribute(k, cat(k, f)); const nA = g1.getAttribute('position').count, nB = g2.getAttribute('position').count;
  g.setAttribute('aPart', new THREE.BufferAttribute(new Float32Array(nA + nB).fill(1, nA), 1)); const i1 = g1.index.array, i2 = g2.index.array, ix = new Uint32Array(i1.length + i2.length); ix.set(i1); for (let i = 0; i < i2.length; i++) ix[i1.length + i] = i2[i] + nA; g.setIndex(new THREE.BufferAttribute(ix, 1));
  g.computeBoundingSphere(); g1.dispose(); g2.dispose(); U.uLen.value = path.getLength(); const m = new THREE.Mesh(g, w1kBeamMat(U)); m.frustumCulled = true; m.renderOrder = 3; return m; }
// ---- THE BUILDER
function w1kBuild(sec, o = {}) { const T = W1KT, origin = new THREE.Vector3(...(o.origin || [0, 0, 0])), rotY = o.rot !== undefined ? -(o.rot | 0) * Math.PI / 2 : Math.round((o.rotY || 0) / (Math.PI / 2)) * (Math.PI / 2),   /* rot: the layout's quarter turns (its secTf turns the other way from three's rotation.y) */ H = T.tierH, top = T.tiers.length * H;
  const root = new THREE.Group(); root.name = 'w1core:' + sec; root.position.copy(origin); root.rotation.y = rotY; scene.add(root); root.updateMatrixWorld(true);
  const toW = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(root.matrixWorld), toL = v => root.worldToLocal(v.clone());
  const nodes = o.nodes || {}, nCube = nodes.cube ? new THREE.Vector3(...nodes.cube) : toW(-80, 119, 40), nSph = nodes.sphere ? new THREE.Vector3(...nodes.sphere) : toW(40, 160, 90), exitSeg = o.exitSeg ? new THREE.Vector3(...o.exitSeg) : toW(215, 0, 285);
  const lc = toL(nCube), ls = toL(nSph), le = toL(exitSeg), dC = new THREE.Vector2(lc.x, lc.z).normalize(), dS = new THREE.Vector2(ls.x, ls.z).normalize();
  // the body: every box, one stone mesh; the colliders, world AABBs
  const G = w1kGeo(), boxes = w1kBoxes(T), colliders = [];
  for (const b of boxes) { G.box(...b.slice(0, 6)); if (b[6]) { const p = toW(b[0], b[1], b[2]), q = toW(b[3], b[4], b[5]); colliders.push({ min: p.clone().min(q), max: p.clone().max(q), m: null, surf: 'stone', w1core: sec }); } }
  const wt = T.tiers[T.tiers.length - 1], sock = new THREE.Vector2(dC.x, dC.y).multiplyScalar(T.socket.off); G.box(sock.x - T.socket.s / 2, top, sock.y - T.socket.s / 2, sock.x + T.socket.s / 2, top + T.socket.h, sock.y + T.socket.s / 2);   /* the socket collar (under the step height: no collider) */
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: W1KTEX, roughness: .82, metalness: .08 }); mat.userData.noAccent = 1; /* not the city's paint-splat layer (03c): its confetti hid the panels */ const body = new THREE.Mesh(G.done(), mat); body.castShadow = body.receiveShadow = true; root.add(body); colliders.forEach(c => c.m = body);
  // the door: two leaves that slide into the jambs on coreOpen; its collider while shut
  const dw = T.door.w / 2, dz = -T.tiers[0] + T.wall / 2, leaves = [-1, 1].map(s => { const g = w1kGeo(); g.box(-dw / 2, 0, -T.door.t / 2, dw / 2, T.door.h, T.door.t / 2); const m = new THREE.Mesh(g.done(), mat); m.position.set(s * dw / 2, 0, dz); m.castShadow = true; root.add(m); return m; });
  const dp = toW(-dw, 0, dz - T.door.t / 2), dq = toW(dw, T.door.h, dz + T.door.t / 2), doorBox = { min: dp.clone().min(dq), max: dp.clone().max(dq), m: leaves[0], surf: 'metal', w1core: sec };
  // the panels: vertical strips on every tier face (side by which node its face looks toward), the ledge rims (always, dim), the door seam (side 2)
  const PG = w1kGeo(), S = T.strip;
  for (let k = 0; k < T.tiers.length; k++) { const w = T.tiers[k], y = k * H + H / 2 + (k === 0 ? -.4 : 0);
    for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ux = [-nz, 0, nx], nn = [nx, 0, nz], cnt = Math.max(2, Math.floor((2 * w - 3) / S.gap));
      for (let i = 0; i < cnt; i++) { const t = (i - (cnt - 1) / 2) * S.gap; if (k === 0 && nz === -1 && Math.abs(t) < dw + .8) continue;   /* not across the door */
        const px = nx * (w + .04) + ux[0] * t, pz = nz * (w + .04) + ux[2] * t, d = new THREE.Vector2(px, pz).normalize(), side = d.dot(dC) >= d.dot(dS) ? 0 : 1;
        PG.quad([px, y, pz], ux, [0, 1, 0], nn, S.w, k === 0 ? S.h - 1 : S.h, side); }
      PG.quad([nx * (w + .05), (k + 1) * H - .25, nz * (w + .05)], ux, [0, 1, 0], nn, 2 * w, .22, 3, (k + 1) * H); } }   /* the rim under each ledge's lip */
  PG.quad([0, T.door.h + .25, -T.tiers[0] - .05], [-1, 0, 0], [0, 1, 0], [0, 0, -1], T.door.w + 1, .3, 2, T.door.h); for (const s of [-1, 1]) PG.quad([s * (dw + .25), T.door.h / 2, -T.tiers[0] - .05], [-1, 0, 0], [0, 1, 0], [0, 0, -1], .3, T.door.h, 2, T.door.h);
  const PU = { uA: { value: 0 }, uB: { value: 0 }, uO: { value: 0 }, uT: { value: 0 }, uTop: { value: top } }, panels = new THREE.Mesh(PG.done(), w1kPanelMat(PU)); root.add(panels);
  // the emitters (local): A / B on the crown pylon nearest each node, C on the base face toward the exit pad
  const pyl = (d) => { let best = null, bd = -9; for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const v = new THREE.Vector2(sx, sz).normalize(), q = v.dot(d); if (q > bd) { bd = q; best = [sx, sz]; } } return toW(best[0] * (wt - T.pylon.s / 2), top + T.pylon.h - .8, best[1] * (wt - T.pylon.s / 2)); };
  const de = new THREE.Vector2(le.x, le.z), ax = Math.abs(de.x) > Math.abs(de.y), eL = ax ? [Math.sign(de.x) * (T.tiers[0] + .3), H - 1, 0] : [0, H - 1, Math.sign(de.y) * (T.tiers[0] + .3)];
  const mkU = () => ({ uOn: { value: 0 }, uT: { value: 0 }, uLen: { value: 1 } }), UA = mkU(), UB = mkU(), UC = mkU();
  const bA = w1kBeam(pyl(dC), nCube, 0, UA, T), bB = w1kBeam(pyl(dS), nSph, 0, UB, T), bC = w1kBeam(toW(...eL), exitSeg, T.beam.liftC, UC, T); scene.add(bA, bB, bC); bC.visible = o.beamC !== false;   /* beamC false: the exit pad draws the core's cable itself */
  // the launcher socket (piece 4 mounts its launcher here): +Z aimed (in yaw) at the cube node
  const socket = new THREE.Object3D(); socket.name = 'w1core:' + sec + ':launchSocket'; socket.position.set(sock.x, top + T.socket.h, sock.y); socket.rotation.y = Math.atan2(lc.x - sock.x, lc.z - sock.y); root.add(socket); socket.userData.aim = nCube.clone();
  for (const c of colliders) STATIC.push(c); STATIC.push(doorBox);
  const I = { sec, root, body, leaves, panels, beams: [bA, bB, bC], PU, UA, UB, UC, colliders, doorBox, socket, top, nodes: { cube: nCube, sphere: nSph }, exitSeg, lit: { cube: false, sphere: false }, open: false, openT: -1, kA: 0, kB: 0, kO: 0,
    hiveAt: toW(0, 0, 0), topAt: toW(0, top, 0), doorAt: toW(0, 0, -T.tiers[0] - 4) };
  secListen(sec, 'nodeLit', d => { if (!I.gone) w1kNode(I, d.id); }); secSpotSet(sec, 'core', () => I.topAt.toArray());   /* the core beat's spot: the top deck (the layout's call: a cable from 60 m reads over the roofs); the hive spot (the layout's) = hiveAt */
  W1K.list.push(I); return { root, launchSocket: socket, colliders, hiveAt: I.hiveAt, doorAt: I.doorAt, state: () => w1kState(I), light: id => w1kNode(I, id), reset: () => w1kReset(I), dispose: () => w1kDispose(I), I }; }
function w1kState(I) { const n = (I.lit.cube ? 1 : 0) + (I.lit.sphere ? 1 : 0); return I.open ? 'open' : n === 2 ? 'full' : n === 1 ? 'half' : 'dead'; }
function w1kNode(I, id) { if (id !== 'cube' && id !== 'sphere') return; if (I.lit[id]) return; I.lit[id] = true; const at = id === 'cube' ? I.nodes.cube : I.nodes.sphere;
  try { sfxSet('whoosh', .5, .5, .6); sfxSet('clang', .35, .6, .7); } catch (e) {}
  if (I.lit.cube && I.lit.sphere && !I.open) { I.openT = 3.2; } }   /* 2 of 2: the beams finish charging, then the base opens */
function w1kOpenNow(I) { if (I.open) return; I.open = true; const i = STATIC.indexOf(I.doorBox); if (i >= 0) STATIC.splice(i, 1);
  try { sfxSet('stone', .6, .5, .6); sfxSet('clang', .5, .45, .55); if (typeof shk === 'function') shk('misc', .1); } catch (e) {}
  try { for (let q = 0; q < 24; q++) puff(I.doorAt.clone().add(new THREE.Vector3(rand(-6, 6), rand(0, 8), rand(-1, 2))), new THREE.Vector3(rand(-1, 1), rand(.5, 2), rand(-2, 0)), rand(1, 1.8), .25, rand(1, 1.6), 0xe8e0f4, 0x8a80a0, false, .5, 1.8, 1.4); } catch (e) {}
  w1kEmit('coreOpen', I.sec, 'core'); secBeat(I.sec, 'core'); }
function w1kReset(I) { I.lit.cube = I.lit.sphere = false; I.open = false; I.openT = -1; I.kA = I.kB = I.kO = 0; if (!STATIC.includes(I.doorBox)) STATIC.push(I.doorBox); }
function w1kDispose(I) { I.gone = true; for (const c of [...I.colliders, I.doorBox]) { const i = STATIC.indexOf(c); if (i >= 0) STATIC.splice(i, 1); }
  for (const m of [I.body, I.panels, ...I.leaves, ...I.beams]) { m.geometry.dispose(); if (m.parent) m.parent.remove(m); } scene.remove(I.root); const k = W1K.list.indexOf(I); if (k >= 0) W1K.list.splice(k, 1); }
function w1kTick(I, dt) { const T = W1KT, e = (k, on, r) => on ? Math.min(1, k + dt / r) : Math.max(0, k - dt / .4);
  I.kA = e(I.kA, I.lit.cube, 2.4); I.kB = e(I.kB, I.lit.sphere, 2.4);   /* each beam charges in from its node (~1.2 s) then the tower lights top-down */
  I.UA.uOn.value = Math.min(1, I.kA * 2); I.UB.uOn.value = Math.min(1, I.kB * 2); I.PU.uA.value = Math.max(0, I.kA * 2 - 1); I.PU.uB.value = Math.max(0, I.kB * 2 - 1);
  if (I.openT > 0) { I.openT -= dt; if (I.openT <= 0) w1kOpenNow(I); }
  I.kO = I.open ? Math.min(1, I.kO + dt / 3) : 0; const u = I.kO * I.kO * (3 - 2 * I.kO), dw = T.door.w / 2;
  I.leaves[0].position.x = -dw / 2 - u * dw * .98; I.leaves[1].position.x = dw / 2 + u * dw * .98; if (I.open && I.kO < 1) { const j = (1 - I.kO) * .03; I.leaves[0].position.y = rand(-j, j); I.leaves[1].position.y = rand(-j, j); } else I.leaves[0].position.y = I.leaves[1].position.y = 0;
  I.PU.uO.value = I.kO; I.UC.uOn.value = I.kO; for (const U of [I.PU, I.UA, I.UB, I.UC]) U.uT.value = clock; }
W1K.stat = () => { let draws = 0, tris = 0; for (const I of W1K.list) for (const m of [I.body, I.panels, ...I.leaves, ...I.beams]) { draws++; tris += (m.geometry.index ? m.geometry.index.count : m.geometry.getAttribute('position').count) / 3; } return { n: W1K.list.length, draws, tris: Math.round(tris), perInstance: W1K.list.length ? { draws: draws / W1K.list.length, tris: Math.round(tris / W1K.list.length) } : null }; };
// ---------------------------------------------------------------- THE SANDBOX (?sb=w1core): a deck in the sky, one instance, mock neighbours, two node plates
function w1kSbBuild() { W1K.built = true; const P = player, Y = groundUnder(P.pos.x, P.pos.z, P.pos.y + 1) + W1K.padY, c = new THREE.Vector3(P.pos.x, Y, P.pos.z), S = 140, Th = 2;
  const tex = typeof GTEX !== 'undefined' && GTEX.plate ? GTEX.plate.clone() : null; if (tex) { tex.needsUpdate = true; tex.repeat.set(S / 4, S / 4); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; }
  const dm = new THREE.MeshStandardMaterial({ color: 0x8a8098, map: tex, roughness: .75, metalness: .3 }); dm.userData.noAccent = 1; const deck = new THREE.Mesh(new THREE.BoxGeometry(S, Th, S), dm); deck.position.set(c.x, Y - Th / 2, c.z); deck.receiveShadow = true; scene.add(deck);
  STATIC.push({ min: new THREE.Vector3(c.x - S / 2, Y - Th, c.z - S / 2), max: new THREE.Vector3(c.x + S / 2, Y, c.z + S / 2), m: deck, surf: 'metal' });
  const w = (x, y, z) => [c.x + x, Y + y, c.z + z];
  // the mock neighbours (NOT the piece: stand-ins for pieces 2-4 so the beams have ends): the cube (48 m), the sphere (r 40), the exit segment
  const mk = new THREE.MeshStandardMaterial({ color: 0x3a3048, roughness: .9, transparent: true, opacity: .55 }), cube = new THREE.Mesh(new THREE.BoxGeometry(48, 48, 48), mk), sph = new THREE.Mesh(new THREE.IcosahedronGeometry(40, 1), mk);
  cube.position.set(...w(-80, 119, 40)); sph.position.set(...w(40, 160, 90)); scene.add(cube, sph);
  const nf = (cc, R, box) => { const v = new THREE.Vector3(c.x, Y + 60, c.z).sub(cc); if (box) { const a = Math.abs(v.x) > Math.abs(v.z) ? new THREE.Vector3(Math.sign(v.x) * R, 0, 0) : new THREE.Vector3(0, 0, Math.sign(v.z) * R); return cc.clone().add(a); } return cc.clone().addScaledVector(v.normalize(), R); };
  const nCube = nf(cube.position, 24, true), nSph = nf(sph.position, 40, false), seg = new THREE.Vector3(...w(48, 0, 64));
  const segM = new THREE.Mesh(new THREE.BoxGeometry(6, 1.2, 3), new THREE.MeshStandardMaterial({ color: 0x4a4258, roughness: .7 })); segM.position.copy(seg).setY(Y + .6); scene.add(segM);
  W1K.inst = w1kBuild('w1sb', { origin: [c.x, Y, c.z], rotY: 0, nodes: { cube: nCube.toArray(), sphere: nSph.toArray() }, exitSeg: seg.clone().setY(Y + 1.2).toArray() });
  // the node plates: step on one = nodeLit as the cube / sphere piece will send it (pink frame, square: no disc)
  W1K.plates = [['cube', -14, -38], ['sphere', 14, -38]].map(([id, x, z]) => { const g = new THREE.Group(); g.position.set(...w(x, 0, z)); scene.add(g);
    const fr = new THREE.Mesh(new THREE.BoxGeometry(3.2, .18, 3.2), new THREE.MeshStandardMaterial({ color: 0x2a2434, roughness: .6 })); fr.position.y = .09; g.add(fr);
    const top = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(id === 'cube' ? 2.2 : 1.6, .4, id === 'cube' ? 1.4 : 2.2), toneMapped: false })); top.position.y = .19; g.add(top); return { id, g, top }; });
  P.pos.set(...w(0, .2, -52)); P.vel.set(0, 0, 0); P.yaw = camYaw = 0; P.safe = P.pos.clone(); P.grounded = true; W1K.home = { p: P.pos.clone(), Y, hold: 3 }; W1K.deck = { c, Y, S };
  if (typeof sbReveal === 'function') sbReveal(new THREE.Vector3(c.x, Y + 40, c.z)); }
function w1kSbTick(dt) { const P = player, D = W1K.home; if (!D) return; D.hold -= dt;
  if ((D.hold > 0 && P.pos.y < D.Y - 1.5) || P.pos.y < D.Y - 30) { P.pos.copy(D.p); P.vel.set(0, 0, 0); P.yaw = 0; P.safe = D.p.clone(); P.grounded = true; if (typeof GF !== 'undefined') GF.tpTag = 'w1core deck'; }
  if (P.grounded) JET.fuel = Math.min(JET.max, JET.fuel + dt * 2.5);
  for (const q of W1K.plates) { const on = Math.abs(P.pos.x - q.g.position.x) < 1.3 && Math.abs(P.pos.z - q.g.position.z) < 1.3 && Math.abs(P.pos.y - q.g.position.y) < .6; if (on && !q.on) w1kEmit('nodeLit', 'w1sb', q.id); q.on = on; q.top.visible = !(W1K.inst && W1K.inst.I.lit[q.id]); } }
update = (up => function (dt) { const r = up.apply(this, arguments); try { if (W1K.sb && !W1K.built && model && !selecting) w1kSbBuild();
    if (W1K.sb && W1K.fog && scene.fog && !selecting) { scene.fog.near = Math.max(scene.fog.near, 160); scene.fog.far = Math.max(scene.fog.far, 700); }   /* World 1's space look will push the fog out: the tower has to read from the start */
    if (W1K.home && !selecting) w1kSbTick(dt); for (const I of W1K.list) w1kTick(I, dt); } catch (e) { if (!W1K.err) { W1K.err = String(e && e.message || e); console.warn('w1core', e); } } return r; })(update);
setTimeout(() => { if (window.JAX) window.JAX.w1core = { W1K, W1KT, build: w1kBuild, list: W1K.list, stat: W1K.stat, light: id => W1K.inst && W1K.inst.light(id), reset: () => W1K.inst && W1K.inst.reset(), state: () => W1K.inst && W1K.inst.state() };
  if (!W1K.sb || typeof perfRow !== 'function') return;
  const btn = (lab, fn) => { const b = document.createElement('button'), l = () => b.textContent = typeof lab === 'function' ? lab() : lab; l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); fn(); l(); }); perfRow('DEBUG', b); return l; };
  btn('W1 CORE: LIGHT THE CUBE NODE', () => w1kEmit('nodeLit', 'w1sb', 'cube')); btn('W1 CORE: LIGHT THE SPHERE NODE', () => w1kEmit('nodeLit', 'w1sb', 'sphere')); btn('W1 CORE: RESET (dead, door shut)', () => W1K.inst && W1K.inst.reset());
  btn(() => 'W1 CORE FOG: ' + (W1K.fog ? 'SPACE (pushed out to 700 m)' : 'GAME (the live fog)'), () => { W1K.fog = !W1K.fog; });
  const st = btn(() => { const s = W1K.stat(); return 'W1 CORE: ' + (W1K.inst ? W1K.inst.state().toUpperCase() : '-') + ' · ' + s.draws + ' draws · ' + (s.tris / 1000).toFixed(1) + 'k tris' + (W1K.err ? ' · ERR ' + W1K.err : ''); }, () => {}); setInterval(st, 1000); }, 0);
