// ---------------------------------------------------------------- THE TURRET CLAM (his, Dec 17: "a Mario-shell enemy that becomes a piece of the level"). A hovering cube of
// 8 bevelled sections (octants, panel lines) split OPEN round a glowing EYE (an iris: an outer rim, a counter-turning inner rim, 6 blades that open and close -- a shaped,
// moving light; no ball, no disc), turning to track her (CLAM.turn) and firing the mech's PLASMA bolt (04 mshots) or the EMP sandbox's homing MISSILE (09e mslLaunch).
// Hit it CLAM.hits times (rounds, blasts, melee: 2160) and it FOLDS SHUT: each section slides + turns home at its own rate (a little overshoot), clangs, block
// dust -- and squares up into a plain floating block with a REAL collider (a STATIC box: her floor, a wall). After CLAM.closed s it re-opens: it warns first (CLAM.warn s:
// a shudder, light leaking from the seams, a rising whine), and if she stands on it, it SHOVES her off (no damage). Hits come through the shared bulletHit / explode
// paths; the eye is in the shared aim-target list (09 aimRegister); every fold / open is the shared spark / puff / debris FX. Built ALONE first: ?sb=clam (DEV PLACES:
// TURRET CLAM) -- a climb of 4 clams up to a ledge, each one CLAM.step m above the last: more than her single jump (2.4 m), less than her double (~5.6 m), and two
// steps (8 m) out of reach -- so every hop needs the closed clam below. Perf DEBUG: CLAM REOPEN, CLAM EYE HP, CLAM TURN, CLAM FIRE, CLAM BOB, CLAM SHOT. Debug: JAX.clam.
/* (2160, his notes: "sometimes it closes, sometimes 10 shots and nothing") the CAUSE: a round steps .2 m and the body sphere (1.55 m) sits round the eye (.5 m), so every round met the
   body first and counted a TENTH of a shot -- the eye almost never registered. Now it counts HITS, not damage: any round inside the open cube's hull, a blast, or a melee strike is a
   hit (CLAM.hits to close; a blast counts CLAM.blast); each hit lights one more section's edges CYAN (the fill), and the count is on the debug chip. A shotgun's pellets = 1 hit
   (CLAM.gap). Closed for CLAM.closed s (his 4-in-a-row could never all be shut at once); the last CLAM.warn s the edges BLINK faster and faster with a click. */
const CLAM = { sb: /[?&]sb=clam\b/.test(location.search), closed: 9, warn: 2.5, hits: 3, blast: 2, gap: .1, turn: 140, fire: 1.8, bob: .15, shot: 'PLASMA', range: 32, S: 2, open: .62,
  step: 4, list: [], built: false, n: 4, ledge: null, padY: 150, pad: null };
try { const o = JSON.parse(localStorage.getItem('jax.clam') || 'null'); if (o) { for (const k of ['closed', 'hits', 'blast', 'warn', 'turn', 'fire', 'bob', 'padY']) if (o[k] >= 0 && o[k] != null) CLAM[k] = +o[k]; if (o.shot === 'MISSILE') CLAM.shot = 'MISSILE'; } } catch (e) {}
const clamSave = () => { try { localStorage.setItem('jax.clam', JSON.stringify({ closed: CLAM.closed, hits: CLAM.hits, blast: CLAM.blast, warn: CLAM.warn, turn: CLAM.turn, fire: CLAM.fire, bob: CLAM.bob, shot: CLAM.shot, padY: CLAM.padY })); } catch (e) {} };
// ---- (2161, his concept images/reference/clam/sentry_cube_concept.png: "really dark, I could barely see them... just disconnected cubes") THE SENTRY CUBE LOOK. 8 chunky bevelled
// STONE-METAL blocks (his lavender stone, cracks, an etched mark: a canvas atlas sampled per face) on visible RAILS round a glowing pink octagonal CORE lens. Every block carries
// cyan + pink NEON STRIPS on its outer edges that light the face round them (self-lit: it reads at night with no lamp); shut, the 2x2x2 shows CYAN SEAMS where the blocks meet
// and PINK PANEL squares across them. The core's 8-segment rim is the HIT FILL (pink -> cyan per hit). Slides are staggered, overshoot and clank; the core dims as it is covered;
// steam vents on the shut; a pink beam flashes with each bolt.
const CLG = (() => { const s = .94, r = .1, sh = new THREE.Shape(), h = s / 2 - .06; sh.moveTo(-h + r, -h); sh.lineTo(h - r, -h); sh.quadraticCurveTo(h, -h, h, -h + r); sh.lineTo(h, h - r); sh.quadraticCurveTo(h, h, h - r, h);
  sh.lineTo(-h + r, h); sh.quadraticCurveTo(-h, h, -h, h - r); sh.lineTo(-h, -h + r); sh.quadraticCurveTo(-h, -h, -h + r, -h);
  const g = new THREE.ExtrudeGeometry(sh, { depth: s - .12, bevelEnabled: true, bevelThickness: .06, bevelSize: .06, bevelSegments: 2, curveSegments: 3 }); g.computeBoundingBox(); const c = g.boundingBox.getCenter(new THREE.Vector3()); g.translate(-c.x, -c.y, -c.z); g.computeVertexNormals(); return g; })();
/* the STONE ATLAS (made once, 2x2 tiles): his lavender stone, speckle, cracks; tiles 0 and 3 carry the etched mark */
const CLTEX = (() => { const N = 512, cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d'); let sd = 7; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  x.fillStyle = '#a69fb8'; x.fillRect(0, 0, N, N); for (let i = 0; i < 9000; i++) { const v = 130 + rn() * 70 | 0; x.fillStyle = `rgba(${v},${v - 8},${v + 14},${.12 + rn() * .2})`; x.fillRect(rn() * N, rn() * N, 1 + rn() * 3, 1 + rn() * 3); }
  for (let i = 0; i < 40; i++) { const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, 'rgba(70,60,90,.07)'); g.addColorStop(1, 'rgba(70,60,90,0)'); x.save(); x.translate(rn() * N, rn() * N); x.scale(20 + rn() * 50, 20 + rn() * 50); x.fillStyle = g; x.fillRect(-1, -1, 2, 2); x.restore(); }
  for (let t = 0; t < 4; t++) { const ox = (t & 1) * 256, oy = (t >> 1) * 256; for (let c = 0; c < 3 + (rn() * 3 | 0); c++) { let px = ox + 20 + rn() * 216, py = oy + 20 + rn() * 216, an = rn() * 6.3; const pts = [[px, py]];
      for (let k = 0; k < 6 + rn() * 8; k++) { an += (rn() - .5) * 1.3; px += Math.cos(an) * (8 + rn() * 14); py += Math.sin(an) * (8 + rn() * 14); px = Math.max(ox + 4, Math.min(ox + 252, px)); py = Math.max(oy + 4, Math.min(oy + 252, py)); pts.push([px, py]); }
      for (const [col, off, w] of [['rgba(255,250,255,.35)', 1, 1.2], ['rgba(40,32,56,.85)', 0, 1.6]]) { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); pts.forEach((q, i) => i ? x.lineTo(q[0] + off, q[1] + off) : x.moveTo(q[0] + off, q[1] + off)); x.stroke(); } } }
  for (const [t, s] of [[0, 'CY'], [3, 'X']]) { const cx = (t & 1) * 256 + 128, cy = (t >> 1) * 256 + 132; x.save(); x.translate(cx, cy); x.rotate(-.18); x.font = 'italic 900 64px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.lineWidth = 5; x.strokeStyle = 'rgba(60,50,78,.5)'; x.strokeText(s, 0, 0); x.fillStyle = 'rgba(126,114,146,.7)'; x.fillText(s, 0, 0); x.lineWidth = 1.5; x.strokeStyle = 'rgba(255,250,255,.35)'; x.strokeText(s, 2, 2); x.restore(); }   /* the ETCHED MARK */
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; return tx; })();
const CLH = .47;   /* a block's half size */
function clamMat(d, mix, id) { const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .62, metalness: .25 }), U = { uSeam: { value: 0 }, uSeamC: { value: new THREE.Color(2.4, .35, 1.5) }, uLit: { value: 0 }, uDir: { value: d.clone() },
    uMix: { value: mix }, uId: { value: id }, uShut: { value: 0 }, uOpen: { value: 1 }, uFlash: { value: 0 }, uBlink: { value: 1 }, uStone: { value: CLTEX } }; m.userData.clamU = U;
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U); sh.vertexShader = 'varying vec3 vClO; varying vec3 vClN;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vClO = position; vClN = normal;');
    sh.fragmentShader = `uniform float uSeam, uLit, uMix, uId, uShut, uOpen, uFlash, uBlink; uniform vec3 uSeamC, uDir; uniform sampler2D uStone; varying vec3 vClO; varying vec3 vClN;
      const float CH = ${CLH.toFixed(3)};
      vec3 clA() { return vClO * uDir; } vec3 clNn() { return vClN * uDir; }
      int clAx(vec3 n) { vec3 b = abs(n); return b.x > b.y && b.x > b.z ? 0 : b.y > b.z ? 1 : 2; }
` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 a = clA(), n = clNn(); int ax = clAx(n); vec2 q = ax == 0 ? a.zy : ax == 1 ? a.xz : a.xy; float tl = mod(uId * 3. + float(ax) * 5. + (n[ax] > 0. ? 1. : 0.) * 2., 4.);
        vec2 uv = (q / (2. * CH) + .5) * .5 + vec2(mod(tl, 2.), floor(tl / 2.)) * .5; diffuseColor.rgb *= texture2D(uStone, uv).rgb * vec3(.78, .74, .86); }`)   /* STONE per face */
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec3 a = clA(), n = clNn(); const float W = .045; vec3 CY = vec3(.25, 1.7, 2.6), PK = vec3(2.6, .35, 1.7);
        vec3 ex = vec3(max(CH - a.y, CH - a.z), max(CH - a.x, CH - a.z), max(CH - a.x, CH - a.y));   /* distance to each OUTER edge (x-, y-, z-running) */
        vec3 on = vec3(step(-.08, a.x), step(-.08, a.y), step(-.08, a.z));                            /* the strip runs the outer ~60 % of the edge */
        vec3 st = (1. - smoothstep(W * .5, W, ex)) * on, ha = (1. - smoothstep(0., .2, ex)) * on * .22;
        vec3 cY = mix(CY, PK, uMix), cXZ = mix(PK, CY, uMix); cXZ = mix(cXZ, CY, uLit);
        vec3 neon = (cXZ * (st.x + st.z) + cY * st.y) * 1.6 + (cXZ * (ha.x + ha.z) + cY * ha.y);
        totalEmissiveRadiance += neon * uBlink;
        int ax = clAx(n); float outF = step(CH - .035, a[ax]) * step(0., n[ax]);                     /* on an OUTER face */
        vec3 ix = a + CH; float sm = 0.; for (int k = 0; k < 3; k++) if (k != ax) sm = max(sm, 1. - smoothstep(W * .4, W * .9, ix[k]));
        totalEmissiveRadiance += CY * sm * outF * uShut * 1.5 * uBlink;                                     /* the SHUT cube's CYAN SEAMS */
        vec2 pq = ax == 0 ? ix.zy : ax == 1 ? ix.xz : ix.xy; float b = max(pq.x, pq.y), pan = step(.22, b) * step(b, .27) * step(min(pq.x, pq.y), .27);
        totalEmissiveRadiance += PK * pan * outF * uShut * 1.3 * uBlink;                                    /* PINK PANEL squares across the seams */
        float inF = step(.5, -dot(n, normalize(vec3(1.)))); totalEmissiveRadiance += PK * inF * uOpen * .16 * (1. - smoothstep(.0, 1.1, length(a + CH)));   /* the core lights the inner faces */
        totalEmissiveRadiance += uSeamC * uSeam * smoothstep(.37, .45, max(max(min(abs(vClO.x), abs(vClO.y)), min(abs(vClO.y), abs(vClO.z))), min(abs(vClO.x), abs(vClO.z)))) * 1.6;
        totalEmissiveRadiance += vec3(1.6, 1.3, 1.8) * uFlash; }`); };
  m.customProgramCacheKey = () => 'clam3'; return m; }
const CLCORE = { house: new THREE.CylinderGeometry(.5, .5, .55, 8).rotateX(Math.PI / 2).rotateZ(Math.PI / 8), lens: new THREE.CylinderGeometry(.3, .3, .08, 8).rotateX(Math.PI / 2).rotateZ(Math.PI / 8),
  pupil: new THREE.CylinderGeometry(.13, .13, .1, 8).rotateX(Math.PI / 2).rotateZ(Math.PI / 8), seg: new THREE.BoxGeometry(.17, .055, .05), rail: new THREE.BoxGeometry(.13, .13, 1), beam: new THREE.BoxGeometry(.07, .07, 1).translate(0, 0, .5),
  dark: new THREE.MeshStandardMaterial({ color: 0x2c2636, roughness: .38, metalness: .75 }), PK: new THREE.Color(3.0, .45, 2.0), CY: new THREE.Color(.3, 1.9, 2.8), DIM: new THREE.Color(.5, .08, .35) };
function clamCore(C) { const g = new THREE.Group(), K = CLCORE, lm = new THREE.MeshBasicMaterial({ color: K.PK.clone(), toneMapped: false }), pm = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 2.2, 3.2), toneMapped: false });
  const house = new THREE.Mesh(K.house, K.dark), lens = new THREE.Mesh(K.lens, lm), pupil = new THREE.Mesh(K.pupil, pm); lens.position.z = .27; pupil.position.z = .3;
  const ring = new THREE.InstancedMesh(K.seg, new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), 8), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), Sc = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < 8; i++) { const an = i / 8 * Math.PI * 2 + Math.PI / 2; Q.setFromAxisAngle(V.set(0, 0, 1), an + Math.PI / 2); M.compose(V.set(Math.cos(an) * .4, Math.sin(an) * .4, .29), Q, Sc); ring.setMatrixAt(i, M); ring.setColorAt(i, K.DIM); }
  const rails = new THREE.InstancedMesh(K.rail, K.dark, 8); rails.castShadow = true;
  g.add(house, lens, pupil, ring); C.root.add(g, rails); Object.assign(C, { core: g, lens, pupil, lm, pm, ring, rails, coreK: 1 }); C.eye = g;
  const beam = new THREE.Mesh(K.beam, new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, .5, 2.2), toneMapped: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); beam.visible = false; scene.add(beam); C.beam = beam; C.beamT = 0; }
// ---- one clam: root (the centre, turning to her) -> 8 blocks on rails round the core
function clamMake(x, y, z) { const root = new THREE.Group(), oct = [], mats = []; root.position.set(x, y, z); scene.add(root); let id = 0;
  for (let a = -1; a <= 1; a += 2) for (let b = -1; b <= 1; b += 2) for (let c = -1; c <= 1; c += 2) { const d = new THREE.Vector3(a, b, c), mat = clamMat(d, (a * b * c > 0) ? 0 : 1, id++); mats.push(mat); const m = new THREE.Mesh(CLG, mat); m.castShadow = m.receiveShadow = true;
    root.add(m); oct.push({ m, d, rate: rand(.28, .4), delay: 0, u: 0 }); }
  const ord = oct.map((_, i) => i).sort(() => Math.random() - .5); ord.forEach((i, k) => oct[i].delay = k * .055);   /* the STAGGER: one after another */
  const C = { root, mats, oct, x, y, z, st: 'open', t: 0, taken: 0, hitAt: -9, src: '', fireCd: rand(.8, CLAM.fire + .8), yaw: 0, pitch: 0, k: 1, flash: 0, sb: null, seed: rand(0, 9), lastEye: new THREE.Vector3(x, y, z) };
  clamCore(C); clamPose(C, 1); clamLit(C); CLAM.list.push(C);
  try { for (const m of [...mats, C.lm, C.pm, C.ring.material, C.beam.material]) facPatch(m, 'enemy', 0, -1); } catch (e) {}   /* (2164) the enemy patch: ENEMY ACCENT turns its pinks cyan; its own cyan kept (no ENEMY CYAN) */
  return C; }
// e per block: 1 = OPEN, 0 = shut (negative = the overshoot past home)
const _cmV = new THREE.Vector3(), _cmQ = new THREE.Quaternion(), _cmW = new THREE.Vector3(), _cmM = new THREE.Matrix4(), _cmS = new THREE.Vector3(), _cmZ = new THREE.Vector3(0, 0, 1);
function clamBlock(C, i, e) { const O = C.oct[i], o = .5 + CLAM.open * e; O.m.position.set(O.d.x * o, O.d.y * o, O.d.z * o); O.e = e;
  const L = Math.max(.01, o * 1.732 - .2); _cmV.copy(O.d).normalize(); _cmQ.setFromUnitVectors(_cmZ, _cmV); _cmM.compose(_cmW.copy(_cmV).multiplyScalar(L / 2), _cmQ, _cmS.set(1, 1, L)); C.rails.setMatrixAt(i, _cmM); C.rails.instanceMatrix.needsUpdate = true; }
function clamPose(C, k) { for (let i = 0; i < 8; i++) clamBlock(C, i, k); clamCoreK(C, k); }
function clamCoreK(C, k) { C.coreK = k; C.lm.color.copy(CLCORE.PK).multiplyScalar(.08 + .92 * k); C.pm.color.setRGB(3.4 * k + .1, 2.2 * k + .02, 3.2 * k + .08); C.core.scale.setScalar(.75 + .25 * k);
  for (const m of C.mats) { m.userData.clamU.uOpen.value = k; m.userData.clamU.uShut.value = 1 - k; } }
const clamSeam = (C, v, col) => { for (const m of C.mats) { const U = m.userData.clamU; U.uSeam.value = v; if (col) U.uSeamC.value.setRGB(col[0], col[1], col[2]); } };
const clamBlink = (C, v) => { for (const m of C.mats) m.userData.clamU.uBlink.value = v; };
const clamLit = C => { const f = C.taken / Math.max(1, CLAM.hits), n = C.taken >= CLAM.hits ? 8 : Math.round(8 * f); C.mats.forEach((m, i) => m.userData.clamU.uLit.value = i < n ? 1 : 0);
  if (C.ring) { for (let i = 0; i < 8; i++) C.ring.setColorAt(i, i < n ? CLCORE.CY : CLCORE.DIM); C.ring.instanceColor.needsUpdate = true; } };   /* the RIM fills pink -> cyan, one arc per hit */
function clamEyeW(C, out) { return C.lens.getWorldPosition(out); }
// ---- the state machine (per frame)
function clamTick(C, dt) { C.t += dt; const P = player, R = C.root;
  if (C.beamT > 0) { C.beamT -= dt; const f = Math.max(0, C.beamT / .14); C.beam.scale.x = C.beam.scale.y = .3 + f; C.beam.material.opacity = f; if (C.beamT <= 0) C.beam.visible = false; }
  if (C.flash > 0) { C.flash -= dt; const f = Math.max(0, C.flash / .1) * .5; for (const m of C.mats) m.userData.clamU.uFlash.value = f; }
  if (C.st === 'open' || C.st === 'opening') { /* hover + track her + fire */ R.position.y = C.y + Math.sin(clock * 1.6 + C.seed) * CLAM.bob;
    const dx = P.pos.x - R.position.x, dz = P.pos.z - R.position.z, dy = P.pos.y + 1 - R.position.y, ty = Math.atan2(dx, dz), tp = -Math.atan2(dy, Math.hypot(dx, dz)), mx = CLAM.turn * Math.PI / 180 * dt;
    C.yaw += clamp(wrapA(ty - C.yaw), -mx, mx); C.pitch += clamp(tp - C.pitch, -mx, mx); R.rotation.set(C.pitch, C.yaw, 0, 'YXZ');
    C.pupil.scale.setScalar(.85 + .25 * Math.sin(clock * 5 + C.seed)); C.ring.rotation.z = 0;
    if (C.st === 'opening') { let done = true, s = 0; for (let i = 0; i < 8; i++) { const O = C.oct[i], u = clamp((C.t - O.delay * .7) / (O.rate * 1.1), 0, 1); if (u < 1) done = false; s += u;
        const e = u < 1 ? (u * u * (3 - 2 * u)) * (1 + .14 * Math.sin(u * Math.PI)) : 1; clamBlock(C, i, e); if (u >= 1 && !O.clk) { O.clk = 1; sfxSet('clang', .16, 1.2 + Math.random() * .3, 1.5); } }   /* staggered, overshooting OUT */
      clamCoreK(C, s / 8); if (done) { C.st = 'open'; C.t = 0; clamPose(C, 1); } }
    else { C.fireCd -= dt; const d = Math.hypot(dx, dz, dy); if (C.fireCd <= 0 && d < CLAM.range && !P.down && !selecting) { C.fireCd = CLAM.fire * rand(.85, 1.2); clamFire(C); } }
    clamEyeW(C, C.lastEye); return; }
  if (C.st === 'folding') { let done = true, s = 0; const R0 = R.rotation; R.rotation.set(R0.x * Math.exp(-9 * dt), R0.y + wrapA(Math.round(R0.y / (Math.PI / 2)) * Math.PI / 2 - R0.y) * Math.min(1, 9 * dt), 0, 'YXZ');   /* squares up */
    R.position.y += (C.y - R.position.y) * Math.min(1, 8 * dt);
    for (let i = 0; i < 8; i++) { const O = C.oct[i], u = clamp((C.t - O.delay) / O.rate, 0, 1); if (u < 1) done = false; s += u;
      const e = u < 1 ? 1 - (u * u * (3 - 2 * u)) * (1 + .1 * Math.sin(u * Math.PI)) : 0; clamBlock(C, i, Math.max(-.06, e));   /* a SLIDE home on its rail, a little past, back */
      if (u >= 1 && !O.clk) { O.clk = 1; sfxSet('clang', .26, .85 + Math.random() * .25, 1.1); const p = O.m.getWorldPosition(new THREE.Vector3()); for (let q = 0; q < 3; q++) spark(p, new THREE.Vector3(rand(-2, 2), rand(0, 2), rand(-2, 2)), rand(.15, .3), rand(.2, .3), q % 4, [2.6, 1.8, 1.4], { drag: 4 }); } }   /* CLANK */
    clamCoreK(C, Math.max(0, 1 - s / 8 * 1.15));   /* the core DIMS as it is covered */
    if (done) clamShut(C); return; }
  if (C.st === 'closed' || C.st === 'warn') { const left = CLAM.closed - C.t;
    if (left <= CLAM.warn) { if (C.st !== 'warn') { C.st = 'warn'; C.wb = 0; C.blk = 0; } const w = 1 - left / CLAM.warn;
      if ((C.wb -= dt) <= 0) { C.blk ^= 1; C.wb = (.42 - .35 * w) / 2; if (C.blk) sfxSet('deb_tok', .25 + .25 * w, 1.6 + .8 * w, 1.8 + .9 * w); }   /* the edges BLINK faster and faster, a click on each */
      clamBlink(C, C.blk ? 1.5 + w : .12); clamSeam(C, C.blk ? .6 + w : 0, [2.4, .35, 1.5]);
      if (w > .6) R.position.set(C.x + rand(-1, 1) * .03 * w, C.y + rand(-1, 1) * .02 * w, C.z + rand(-1, 1) * .03 * w); }   /* a shudder at the very end */
    if (left <= 0) clamOpen(C); } }
function clamFire(C) { const P = player, from = clamEyeW(C, new THREE.Vector3()), aim = new THREE.Vector3(P.pos.x, P.pos.y + 1, P.pos.z), dist = aim.distanceTo(from), dir = aim.clone().sub(from).normalize(); from.addScaledVector(dir, .35);
  if (CLAM.shot === 'MISSILE' && typeof mslLaunch === 'function') mslLaunch(from, dir);
  else if (typeof mshots !== 'undefined') { mshots.push({ p: from.clone(), v: dir.clone().multiplyScalar(MECH2.shot.v), t: 0, by: null }); sfxSet('en_plasmaHit', .4, 1.3, 1.5); }
  C.beam.position.copy(from); C.beam.lookAt(aim); C.beam.scale.z = Math.min(dist, 30); C.beam.visible = true; C.beamT = .14;   /* the BEAM flash */
  for (let q = 0; q < 8; q++) spark(from, new THREE.Vector3(rand(-2, 2), rand(-2, 2), rand(-2, 2)), rand(.2, .35), rand(.25, .4), q % 4, [3, .5, 2.1], { drag: 4 }); }
function clamHurt(C, n, at, src) { if (C.st !== 'open' && C.st !== 'opening') return false; if (src === 'shot' && clock - C.hitAt < CLAM.gap) return true; C.hitAt = clock; C.src = src; C.srcT = clock;
  C.taken += n; clamLit(C); C.flash = .1; const p = at || C.lastEye;
  for (let q = 0; q < 10; q++) spark(p, new THREE.Vector3(rand(-3, 3), rand(-1, 3), rand(-3, 3)), rand(.2, .4), rand(.25, .45), q % 4, q % 2 ? [.3, 1.9, 2.8] : [2.8, .5, 1.9], { drag: 3 });
  sfxSet('clang', .35, 1.2 + .15 * C.taken, 1.4 + .15 * C.taken); if (C.taken >= CLAM.hits) clamFold(C); return true; }
function clamFold(C) { C.st = 'folding'; C.t = 0; for (const O of C.oct) O.clk = 0; const p = C.lastEye.clone();
  sfxSet('whoosh', .4, .6, .7); sfxSet('powerup', .3, .5, .55); for (let q = 0; q < 16; q++) spark(p, new THREE.Vector3(rand(-5, 5), rand(-2, 5), rand(-5, 5)), rand(.3, .6), rand(.3, .5), 8 + (q % 4), [3, .5, 2.1], { drag: 2 }); }
function clamShut(C) { C.st = 'closed'; C.t = 0; const R = C.root; R.rotation.set(0, Math.round(R.rotation.y / (Math.PI / 2)) * Math.PI / 2, 0); R.position.set(C.x, C.y, C.z); clamPose(C, 0); clamSeam(C, 0); clamBlink(C, 1);
  const h = CLAM.S / 2; C.sb = { min: new THREE.Vector3(C.x - h, C.y - h, C.z - h), max: new THREE.Vector3(C.x + h, C.y + h, C.z + h), m: null, surf: 'metal', clam: C }; STATIC.push(C.sb);   /* the REAL collider */
  sfxSet('clang', .55, .55, .65); sfxSet('stone', .4, .7, .85); sfxSet('whoosh', .25, .4, .5); shk('misc', .08);
  for (let q = 0; q < 18; q++) { const ax = q % 3, p = new THREE.Vector3(C.x + rand(-.9, .9), C.y + rand(-.9, .9), C.z + rand(-.9, .9)), v = new THREE.Vector3(rand(-.6, .6), rand(.8, 2), rand(-.6, .6));
    const sd = Math.random() < .5 ? -1 : 1; if (ax === 0) { p.x = C.x; v.x += sd * 2.5; } else if (ax === 1) { p.z = C.z; v.z += sd * 2.5; } else { p.y = C.y + h; v.y += 1; }   /* STEAM out of the seams */
    puff(p, v, rand(.9, 1.4), .2, rand(.9, 1.4), 0xf4f0ff, 0x9a90aa, false, .55, 1.6, 1.4); }
  for (let q = 0; q < 6; q++) spawnDebris(C.x + rand(-1, 1), C.y + rand(-1, 1), C.z + rand(-1, 1), rand(-3, 3), rand(1, 4), rand(-3, 3), 0xa69fb8, rand(.06, .12), rand(1, 2), 10); }
function clamOpen(C) { const P = player, h = CLAM.S / 2; if (C.sb) { const i = STATIC.indexOf(C.sb); if (i >= 0) STATIC.splice(i, 1); C.sb = null; }
  if (Math.abs(P.pos.x - C.x) < h + .35 && Math.abs(P.pos.z - C.z) < h + .35 && P.pos.y > C.y + h - .4 && P.pos.y < C.y + h + .8) {   /* she stands on it: SHOVED off, no damage */
    const a = Math.atan2(P.pos.x - C.x, P.pos.z - C.z) || P.yaw; P.vel.set(Math.sin(a) * 7.5, 7, Math.cos(a) * 7.5); P.grounded = false; P.blastT = .35; shk('hurt', .15); C.shoves = (C.shoves || 0) + 1; }
  C.st = 'opening'; C.t = 0; C.taken = 0; for (const O of C.oct) O.clk = 0; clamLit(C); clamBlink(C, 1); C.fireCd = CLAM.fire + .6; clamSeam(C, 0); C.root.position.set(C.x, C.y, C.z); sfxSet('whoosh', .45, 1.1, 1.3); sfxSet('clang', .4, 1.1, 1.3);
  for (let q = 0; q < 12; q++) spark(new THREE.Vector3(C.x, C.y, C.z), new THREE.Vector3(rand(-6, 6), rand(-3, 6), rand(-6, 6)), rand(.3, .5), rand(.3, .5), 8 + (q % 4), [3, .5, 2.1], { drag: 2 }); }
// ---- hits: the shared bullet + blast paths (any round inside the open hull = 1 hit; a shut clam is a block: the bullet stops on it)
bulletHit = (bh => function (p, dir, dmg) { try { if (CLAM.list.length) for (const C of CLAM.list) {
      if ((C.st === 'open' || C.st === 'opening') && clamIn(C, p)) { if (dmg === 0) return 'robot'; clamHurt(C, 1, p.clone(), 'shot'); return p.distanceTo(C.lastEye) < .7 ? 'robot' : 'block_metal'; }
      else if (C.sb && p.x > C.sb.min.x && p.x < C.sb.max.x && p.y > C.sb.min.y && p.y < C.sb.max.y && p.z > C.sb.min.z && p.z < C.sb.max.z) return 'block_metal'; } } catch (e) {} return bh.apply(this, arguments); })(bulletHit);
explode = (ex => function (p, R = 2.3, power = 1) { try { for (const C of CLAM.list) if ((C.st === 'open' || C.st === 'opening') && p.distanceTo(C.root.position) < R + 1.3) clamHurt(C, CLAM.blast, C.lastEye.clone(), 'blast'); } catch (e) {} return ex.apply(this, arguments); })(explode);
/* the open cube's HULL: a point in the root's frame inside the sections' outer faces (the gaps between them count too: a round through the cube is a hit) */
const _cmL = new THREE.Vector3(); function clamIn(C, p, pad = 0) { const R = C.root; R.updateMatrixWorld(); R.worldToLocal(_cmL.copy(p)); const e = .5 + CLAM.open * (C.st === 'opening' ? Math.min(1, C.t / .45) : 1) + .47 + pad; return Math.abs(_cmL.x) < e && Math.abs(_cmL.y) < e && Math.abs(_cmL.z) < e; }
/* MELEE: her strike's limb sweep (09 melSweep, through the Construct's conMelee hook it already calls each segment) -- one hit per clam per strike */
if (typeof conMelee === 'function') conMelee = (cm => function (a, b, m, push) { let at = null; try { for (const C of CLAM.list) { if (C.st !== 'open' && C.st !== 'opening') continue; if (!clamIn(C, b, .35) && segDist(C.root.position, a, b) > 1.7) continue;
      if (m.hitT.has(C)) continue; m.hitT.set(C, m.t); if (clamHurt(C, 1, b.clone(), 'melee')) at = b.clone(); } } catch (e) {} const r = cm.apply(this, arguments); return r || at; })(conMelee);
// ---- the sandbox (?sb=clam): the climb in front of her start -- 4 clams zig-zagging up, CLAM.step m apart, to a ledge tower
/* (2114, his: out of the city clutter) the climb stands on its OWN PAD: a 50 m square of his painted deck plating CLAM.padY m up in the open sky, her start on its near edge facing the
   climb -- the clams and the tower read against the sky from the start */
function clamPad() { const P = player, Y = groundUnder(P.pos.x, P.pos.z, P.pos.y + 1) + CLAM.padY, f = new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw)), c = P.pos.clone().addScaledVector(f, 14).setY(Y), S = 50, T = 1.2;
  const tex = typeof GTEX !== 'undefined' && GTEX.plate ? GTEX.plate.clone() : null; if (tex) { tex.needsUpdate = true; tex.repeat.set(S / 4, S / 4); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; }
  const m = new THREE.Mesh(new THREE.BoxGeometry(S, T, S), new THREE.MeshStandardMaterial({ color: 0xb8aec8, map: tex, roughness: .7, metalness: .35 })); m.position.set(c.x, Y - T / 2, c.z); m.receiveShadow = true; scene.add(m);
  const edge = new THREE.Mesh(new THREE.BoxGeometry(S + .1, .08, S + .1), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, .5, 1.5), toneMapped: false })); edge.position.set(c.x, Y + .01, c.z); edge.scale.set(1, 1, 1); scene.add(edge); edge.visible = false;
  STATIC.push({ min: new THREE.Vector3(c.x - S / 2, Y - T, c.z - S / 2), max: new THREE.Vector3(c.x + S / 2, Y, c.z + S / 2), m, surf: 'metal' });
  P.pos.set(c.x - f.x * 14, Y + .2, c.z - f.z * 14); P.vel.set(0, 0, 0); P.safe = P.pos.clone(); P.grounded = true; CLAM.pad = { c, Y, S, m, home: P.pos.clone(), yaw: P.yaw, hold: 3 }; return Y; }
/* the start spot holds for her first 3 s (the sandbox spawn moved her back to the street after the build); a fall off the pad brings her back to it */
function clamPadKeep(dt) { const D = CLAM.pad, P = player; if (!D) return; D.hold -= dt; if ((D.hold > 0 && P.pos.y < D.Y - 1.5) || P.pos.y < D.Y - 25) { P.pos.copy(D.home); P.vel.set(0, 0, 0); P.yaw = D.yaw; P.safe = D.home.clone(); P.grounded = true; if (typeof GF !== 'undefined') GF.tpTag = 'clam pad'; } }
function clamBuild() { CLAM.built = true; const P = player; if (CLAM.padY > 0) clamPad(); const f = new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw)), r = new THREE.Vector3(f.z, 0, -f.x), g0 = groundUnder(P.pos.x, P.pos.z, P.pos.y + 1), h = CLAM.S / 2;
  for (let k = 0; k < CLAM.n; k++) { const top = g0 + 3.4 + k * CLAM.step, c = P.pos.clone().addScaledVector(f, 6 + k * 2.8).addScaledVector(r, (k % 2 ? 1.3 : -1.3)); clamMake(c.x, top - h, c.z); }
  const lt = g0 + 3.4 + CLAM.n * CLAM.step, lc = P.pos.clone().addScaledVector(f, 6 + CLAM.n * 2.8 + 2.2), w = 6, d = 3.4;
  const box = new THREE.Mesh(new THREE.BoxGeometry(w, lt - g0, d), new THREE.MeshStandardMaterial({ color: 0x3a3442, roughness: .7, metalness: .3 })); box.position.set(lc.x, g0 + (lt - g0) / 2, lc.z); box.rotation.y = P.yaw; box.castShadow = box.receiveShadow = true; scene.add(box);
  const ex = Math.abs(f.x) * d / 2 + Math.abs(r.x) * w / 2, ez = Math.abs(f.z) * d / 2 + Math.abs(r.z) * w / 2;   /* its axis-aligned footprint (the STATIC box) */
  CLAM.ledge = { min: new THREE.Vector3(lc.x - ex, g0, lc.z - ez), max: new THREE.Vector3(lc.x + ex, lt, lc.z + ez), m: box, surf: 'metal' }; STATIC.push(CLAM.ledge);
  const lip = new THREE.Mesh(new THREE.BoxGeometry(w, .12, .12), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, .6, 1.6), toneMapped: false })); lip.position.set(lc.x, lt + .06, lc.z).addScaledVector(f, -d / 2); lip.rotation.y = P.yaw; scene.add(lip);   /* the goal lip */
  try { lootToast('TURRET CLAMS: SHOOT THE EYE -- IT SHUTS: JUMP ON, CLIMB TO THE LEDGE', 0xffb050); } catch (e) {} }
update = (up => function (dt) { const r = up.apply(this, arguments); try { if (CLAM.sb && !CLAM.built && model && !selecting) clamBuild();
    if (CLAM.pad && !selecting) clamPadKeep(dt);
    if (CLAM.list.length && !selecting) { for (const C of CLAM.list) clamTick(C, dt); if (typeof ENEMY !== 'undefined' && !ENEMY.on && typeof mshots !== 'undefined' && mshots.length) updateMechShots(dt);
      if (typeof EMP !== 'undefined' && !EMP.sb && typeof missiles !== 'undefined' && missiles.length && typeof mslTick === 'function') mslTick(dt); } } catch (e) { if (!CLAM.err) { CLAM.err = 1; console.warn('clam', e); } } return r; })(update);
setTimeout(() => { try { if (typeof aimRegister === 'function') aimRegister(1, 'clam', add => { for (const C of CLAM.list) if (C.st === 'open') add(() => C.lastEye.clone(), .5, C); }); } catch (e) {}   /* the eye: a shared aim target */
  if (window.JAX) window.JAX.clam = { CLAM, list: CLAM.list, make: (x, y, z) => clamMake(x, y, z), fold: i => CLAM.list[i] && clamFold(CLAM.list[i]), open: i => CLAM.list[i] && clamOpen(CLAM.list[i]), hit: (i, d = 1) => CLAM.list[i] && clamHurt(CLAM.list[i], d, null, 'debug'), inHull: (i, x, y, z) => clamIn(CLAM.list[i], new THREE.Vector3(x, y, z)) };
  if (typeof fpsChip === 'function') fpsChip = (fc => function (fps, worst, more) { let t = ''; try { if (CLAM.list.length) { t = 'CLAM ' + CLAM.list.map(C => C.st === 'open' || C.st === 'opening' ? C.taken + '/' + CLAM.hits : C.st === 'folding' ? 'shut' : 'S' + Math.max(0, CLAM.closed - C.t).toFixed(0)).join(' ');
      const L = CLAM.list.reduce((a, C) => C.srcT > (a ? a.srcT : -1) ? C : a, null); if (L && clock - L.srcT < 4) t += ' (' + L.src + ')'; } } catch (e) {} return fc.call(this, fps, worst, t ? (more ? more + ' · ' + t : t) : more); })(fpsChip);
  if (typeof perfStep !== 'function') return;
  perfStep('CLAM CLOSED TIME', () => CLAM.closed, v => { CLAM.closed = v; clamSave(); }, 1, 3, 30, v => v + ' s', 'DEBUG'); perfStep('CLAM HITS TO CLOSE', () => CLAM.hits, v => { CLAM.hits = v; clamSave(); }, 1, 1, 12, v => String(v), 'DEBUG');
  perfStep('CLAM BLAST COUNTS (hits)', () => CLAM.blast, v => { CLAM.blast = v; clamSave(); }, 1, 1, 12, v => String(v), 'DEBUG'); perfStep('CLAM WARN (blink before it opens)', () => CLAM.warn, v => { CLAM.warn = +v.toFixed(1); clamSave(); }, .5, .5, 6, v => v.toFixed(1) + ' s', 'DEBUG');
  perfStep('CLAM TURN', () => CLAM.turn, v => { CLAM.turn = v; clamSave(); }, 20, 20, 360, v => v + '\u00b0/s', 'DEBUG'); perfStep('CLAM FIRE (s between shots)', () => CLAM.fire, v => { CLAM.fire = +v.toFixed(1); clamSave(); }, .2, .4, 6, v => v.toFixed(1) + ' s', 'DEBUG');
  perfStep('CLAM PAD HEIGHT (0 = on the street; reload)', () => CLAM.padY, v => { CLAM.padY = v; clamSave(); }, 20, 0, 300, v => v ? v + ' m up' : 'STREET', 'DEBUG');
  perfStep('CLAM BOB', () => CLAM.bob, v => { CLAM.bob = +v.toFixed(2); clamSave(); }, .05, 0, .6, v => v.toFixed(2) + ' m', 'DEBUG');
  if (typeof perfRow === 'function') { const b = document.createElement('button'), l = () => b.textContent = 'CLAM SHOT: ' + (CLAM.shot === 'MISSILE' ? 'MISSILE (homing)' : 'PLASMA (the mech bolt)'); l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); CLAM.shot = CLAM.shot === 'MISSILE' ? 'PLASMA' : 'MISSILE'; clamSave(); l(); }); perfRow('DEBUG', b); } }, 0);
