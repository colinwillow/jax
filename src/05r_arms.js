// ---------------------------------------------------------------- THE ROBOTIC ARMS + THE FLOOR IRIS (05r, his ASSEMBLY CHAMBER sheet:
// images/reference/assembly_chamber/sheet_01.webp, the "ROBOTIC ARMS (VARIATIONS)" row; docs/ASSEMBLY_CHAMBER.md is the chamber's own doc).
// His: "the arms assemble pieces" -- in the LOCKER they put armour pieces onto the hero; the chamber hangs them off its ceiling ring.
//  * ONE ARM = ONE RIG: a Skeleton (mount > swivel (yaw) > shoulder (pitch) > elbow (pitch) > wrist (pitch) > tool (roll) > fingers) skinning TWO meshes:
//    the BODY (worn gunmetal + light shell + pink panels + orange joint rings: one vertex-coloured standard material shared by every arm) and the GLOW
//    (the pink / cyan light strips: one unlit material per arm, a pulse that runs DOWN the arm toward the tool while it works). = 2 draws an arm.
//  * IK: analytic -- the swivel turns to the target, a two-bone solve puts the wrist where the tool's length short of the target is (elbow OUT, away
//    from the work, as on his sheet), the wrist sets the tool's approach angle. The joints are SERVOS: a spring-damper on each angle toward the
//    solve (a touch of overshoot = the clunk), so nothing snaps.
//  * CHOREOGRAPHY: arm.play([{ go: 'reach' | 'grip' | 'grab' | 'place' | 'weld' | 'retract' | 'wait' | 'call', ... }]) -- a queue of steps.
//    IDLE (no queue): small servo twitches + a slow scan, the strips breathe.
//  * CABLES: every arm's hanging tubes (ceiling ring -> upper arm / forearm) are cubic beziers evaluated in the VERTEX shader (control points are
//    uniforms, refreshed each frame) -- ALL cables of ALL arms are ONE draw.
//  * SPARKS (the weld): one LineSegments pool, one draw, only while alive. No glow balls, no lights added (a new light recompiles every material).
//  * SOUND (through the game's audio, 06: AC / OUT / sfxSet): a synth servo WHIRR (one voice for all arms, its level = the joints' speed), a CLUNK
//    when a move lands (the 'clang' set, pitched down), the WELD crackle (band-passed noise, flickered).
// Perf panel (MISC): ARMS ON/OFF, ARM STRIPS, ARM CABLES, ARM IDLE, ARM SOUND, ARM SPARKS, ARM SHADOWS, ARM DEMO (?sb=armlab: the bench).
// API: RARM.make(kind, { at, yaw, parent, cableFrom }) -> arm; arm.play(steps); arm.reachNow(p); RARM.tick(dt) (10_update). Debug: window.JAX.arms.
const RARM = { on: true, strips: true, cables: true, idle: true, sfx: true, sparks: true, shadows: false, list: [], err: 0, t: 0,
  lab: /[?&]sb=armlab\b/.test(location.search), row: /[?&]row=1\b/.test(location.search), KINDS: ['claw', 'grip3', 'hand', 'drill', 'laser', 'ring'] };
try { const o = JSON.parse(localStorage.getItem('jax.arms') || 'null'); if (o) for (const k of ['on', 'strips', 'cables', 'idle', 'sfx', 'sparks', 'shadows']) if (o[k] != null) RARM[k] = !!o[k]; } catch (e) {}
function armsSave() { try { localStorage.setItem('jax.arms', JSON.stringify({ on: RARM.on, strips: RARM.strips, cables: RARM.cables, idle: RARM.idle, sfx: RARM.sfx, sparks: RARM.sparks, shadows: RARM.shadows })); } catch (e) {} }
// ---- the palette (his sheet): light worn shells, gunmetal + dark internals, hot pink panels, orange joint rings, pink / cyan light
const RAC = { shell: new THREE.Color(0x9a959c), shell2: new THREE.Color(0x7d7980), gun: new THREE.Color(0x474b55), dark: new THREE.Color(0x1f2127), pink: new THREE.Color(0xd8327f),
  orange: new THREE.Color(0xf09a1c), hub: new THREE.Color(0x2b2d33), steel: new THREE.Color(0xb7bcc4), gPink: new THREE.Color(0xff2bd6), gCyan: new THREE.Color(0x19f2ff) };
// ---- the WEAR map: one 256 canvas (grime blotches, scratches, chipped edges), multiplied over the vertex colours of every arm body
const ARMWEAR = (() => { const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'); if (!g || !g.fillRect) return null;
  g.fillStyle = '#e8e8e8'; g.fillRect(0, 0, N, N); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 90; i++) { const x = r() * N, y = r() * N, R = 6 + r() * 26, gr = g.createRadialGradient(x, y, 0, x, y, R); const a = .08 + r() * .18; gr.addColorStop(0, `rgba(40,34,30,${a})`); gr.addColorStop(1, 'rgba(40,34,30,0)'); g.fillStyle = gr; g.fillRect(x - R, y - R, R * 2, R * 2); }
  for (let i = 0; i < 160; i++) { const x = r() * N, y = r() * N, l = 3 + r() * 18, a = r() * 6.283; g.strokeStyle = r() < .6 ? `rgba(255,255,255,${.25 + r() * .35})` : `rgba(20,18,16,${.2 + r() * .3})`; g.lineWidth = .6 + r(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(60,40,25,${.15 + r() * .25})`; g.fillRect(r() * N, r() * N, 1 + r() * 4, 1 + r() * 3); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 2; return t; })();
const ARMMAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .45, map: ARMWEAR }); ARMMAT.name = 'armBody';
// the strips: unlit vertex colour x a per-arm pulse. aK = how far along the arm (0 = mount, 1 = tool tip): the pulse runs down it while it works.
function armGlowMat() { const U = { uT: { value: 0 }, uAct: { value: 0 }, uOn: { value: 1 } };
  const m = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); m.name = 'armGlow'; m.userData.U = U;
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U);
    sh.vertexShader = 'attribute float aK;\nvarying float vK;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvK = aK;');
    sh.fragmentShader = 'uniform float uT, uAct, uOn;\nvarying float vK;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float bre = .55 + .2 * sin(uT * 1.7 + vK * 3.0);
      float run = pow(max(0.0, sin((vK * 7.0 - uT * 5.5) * 1.0)), 6.0);
      diffuseColor.rgb *= uOn * (bre + uAct * (.6 + 2.2 * run));`); };
  m.customProgramCacheKey = () => 'armGlow1'; return m; }
// ---- geometry helpers: every piece is made in its BONE's frame (the segment hangs along -Y), then tagged with that bone + a colour (+ aK for strips)
const _aM = new THREE.Matrix4(), _aV = new THREE.Vector3(), _aQ = new THREE.Quaternion(), _aE = new THREE.Euler(), _aS = new THREE.Vector3(1, 1, 1);
function armTag(geo, col, k = null) { geo = geo.index ? geo.toNonIndexed() : geo; for (const n of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(n)) geo.deleteAttribute(n);
  if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
  const n = geo.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); if (k != null) geo.userData.k = k; return geo; }
function armXf(geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) { _aE.set(rx, ry, rz); _aQ.setFromEuler(_aE); _aM.compose(_aV.set(x, y, z), _aQ, _aS.set(sx, sy, sz)); geo.applyMatrix4(_aM); return geo; }
/* a CHAMFERED SLAB: an octagon-cornered w x d profile extruded along the bone (length h, from y0 down), its bevel = the panel edge highlight */
function raSlab(w, d, h, c = .3, bev = .018) { const s = new THREE.Shape(), cw = Math.min(w, d) * c, x = w / 2, z = d / 2;
  s.moveTo(-x + cw, -z); s.lineTo(x - cw, -z); s.lineTo(x, -z + cw); s.lineTo(x, z - cw); s.lineTo(x - cw, z); s.lineTo(-x + cw, z); s.lineTo(-x, z - cw); s.lineTo(-x, -z + cw); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(.001, h - 2 * bev), bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelSegments: 1, curveSegments: 1 });
  g.rotateX(Math.PI / 2); g.translate(0, h / 2 - bev, 0); /* extrude axis -> -Y, centred: spans y = +h/2 .. -h/2 */
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 1.6, uv.getY(i) * 1.6); return g; }
/* a JOINT DRUM along X (the swing axis): an orange outer ring, a dark disc, a hub -- both faces. r = radius, w = width across */
function armJoint(r, w, parts, bone, ring = RAC.orange) {
  parts.push([armXf(new THREE.CylinderGeometry(r * .92, r * .92, w, 18), 0, 0, 0, 0, 0, Math.PI / 2), bone, RAC.gun]);
  for (const sx of [-1, 1]) { const lip = new THREE.LatheGeometry([new THREE.Vector2(r * .62, 0), new THREE.Vector2(r, 0), new THREE.Vector2(r * 1.04, .025), new THREE.Vector2(r * 1.0, .05), new THREE.Vector2(r * .62, .05)], 18);
    parts.push([armXf(lip, sx * (w / 2 - .01), 0, 0, 0, 0, -sx * Math.PI / 2), bone, ring]);
    parts.push([armXf(new THREE.CylinderGeometry(r * .62, r * .66, .04, 14), sx * (w / 2 + .02), 0, 0, 0, 0, Math.PI / 2), bone, RAC.hub]);
    parts.push([armXf(new THREE.CylinderGeometry(r * .24, r * .3, .05, 10), sx * (w / 2 + .05), 0, 0, 0, 0, Math.PI / 2), bone, RAC.dark]); } }
function raStrip(parts, bone, x, y0, y1, z, k0, k1, col, w = .026, d = .016) { const g = new THREE.BoxGeometry(w, Math.abs(y1 - y0), d, 1, 4, 1); armXf(g, x, (y0 + y1) / 2, z);
  const p = g.attributes.position, K = new Float32Array(p.count); for (let i = 0; i < p.count; i++) { const f = (p.getY(i) - y0) / (y1 - y0); K[i] = k0 + (k1 - k0) * f; } g.userData.K = K; parts.push([g, bone, col, 'glow']); }
// ---- THE RIG + its look. D = the arm's dimensions; kind = the tool. Returns { root, bones, body, glow, ... }
const ARMD = { s0: .42, L1: 1.25, L2: 1.12, lw: .2, ts: 1.32 };
function raBuild(kind) { const D = ARMD, root = new THREE.Group(); root.name = 'arm_' + kind;
  const B = n => { const b = new THREE.Bone(); b.name = n; return b; };
  const mount = B('mount'), swivel = B('swivel'), shoulder = B('shoulder'), elbow = B('elbow'), wrist = B('wrist'), tool = B('tool');
  mount.add(swivel); swivel.add(shoulder); shoulder.position.y = -D.s0; shoulder.add(elbow); elbow.position.y = -D.L1; elbow.add(wrist); wrist.position.y = -D.L2; wrist.add(tool); tool.position.y = -D.lw;
  const bones = [mount, swivel, shoulder, elbow, wrist, tool], parts = [];
  // MOUNT: the clamp under the ceiling ring + the swivel housing (dark, a pink band, an orange bearing ring)
  parts.push([armXf(raSlab(.42, .42, .16, .28), 0, -.03, 0), mount, RAC.gun]);
  parts.push([armXf(new THREE.CylinderGeometry(.19, .21, .24, 16), 0, -.2, 0), swivel, RAC.shell2]);
  parts.push([armXf(new THREE.CylinderGeometry(.215, .215, .045, 16), 0, -.12, 0), swivel, RAC.orange]);
  parts.push([armXf(new THREE.CylinderGeometry(.205, .205, .05, 16), 0, -.25, 0), swivel, RAC.pink]);
  raStrip(parts, swivel, 0, -.14, -.3, .205, 0, .06, RAC.gCyan, .03, .02);
  // the shoulder yoke: two cheeks hanging from the swivel, the big joint drum between them
  for (const sx of [-1, 1]) parts.push([armXf(raSlab(.07, .3, .34, .25), sx * .2, -.36, 0), swivel, RAC.shell]);
  armJoint(.25, .3, parts, shoulder);
  // UPPER ARM: a chunky shell (light, worn), a dark spine, a pink panel each side, a pink strip down the back + a cyan one on the front
  parts.push([armXf(raSlab(.26, .3, D.L1 - .42, .3), 0, -D.L1 / 2, 0), shoulder, RAC.shell]);
  parts.push([armXf(raSlab(.3, .2, .5, .2), 0, -D.L1 * .42, -.06), shoulder, RAC.shell2]);
  for (const sx of [-1, 1]) parts.push([armXf(raSlab(.02, .17, .42, .25, .006), sx * .142, -D.L1 * .5, .02), shoulder, RAC.pink]);
  parts.push([armXf(raSlab(.12, .06, D.L1 - .3, .3, .01), 0, -D.L1 / 2, .16), shoulder, RAC.dark]);
  raStrip(parts, shoulder, 0, -.3, -D.L1 + .3, .195, .08, .45, RAC.gPink, .03, .02);
  raStrip(parts, shoulder, 0, -.32, -D.L1 + .34, -.162, .08, .45, RAC.gCyan, .022, .016);
  // ELBOW + FOREARM (slimmer, a pink armour plate on the outside, a hydraulic ram along the inside)
  armJoint(.19, .24, parts, elbow);
  parts.push([armXf(raSlab(.2, .22, D.L2 - .32, .3), 0, -D.L2 / 2 - .02, 0), elbow, RAC.shell]);
  parts.push([armXf(raSlab(.215, .1, .52, .3, .012), 0, -D.L2 * .45, .1), elbow, RAC.pink]);
  parts.push([armXf(new THREE.CylinderGeometry(.03, .03, D.L2 - .45, 8), 0, -D.L2 / 2, -.14), elbow, RAC.steel]);
  parts.push([armXf(new THREE.CylinderGeometry(.045, .045, .3, 8), 0, -.35, -.14), elbow, RAC.dark]);
  raStrip(parts, elbow, .112, -.25, -D.L2 + .26, 0, .5, .82, RAC.gPink, .016, .05);
  raStrip(parts, elbow, -.112, -.25, -D.L2 + .26, 0, .5, .82, RAC.gPink, .016, .05);
  // WRIST: a small drum, the collar the tool turns in
  armJoint(.12, .2, parts, wrist, RAC.orange);
  parts.push([armXf(new THREE.CylinderGeometry(.1, .11, .12, 14), 0, -.13, 0), wrist, RAC.gun]);
  parts.push([armXf(new THREE.CylinderGeometry(.115, .115, .03, 14), 0, -.19, 0), tool, RAC.orange]);
  const T = { fingers: [], tip: .3, spin: null, grip: 0 }; armTool(kind, tool, bones, parts, T, B); tool.scale.setScalar(ARMD.ts); T.tip *= ARMD.ts; /* the tools read bigger on his sheet */
  // ---- bind: every part into the arm's rest space, skinned rigidly to its bone
  root.add(mount); root.updateMatrixWorld(true); const bi = new Map(bones.map((b, i) => [b, i]));
  const geoOf = which => { const L = []; for (const [g0, bone, col, kd] of parts) { if ((kd === 'glow') !== (which === 'glow')) continue;
      const g = armTag(g0.clone().applyMatrix4(bone.matrixWorld), col); const n = g.attributes.position.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), j = bi.get(bone);
      for (let i = 0; i < n; i++) { si[i * 4] = j; sw[i * 4] = 1; }
      g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
      if (which === 'glow') { const K0 = g0.userData.K, K = new Float32Array(n); if (K0) { /* K is per ORIGINAL vertex */ const idx = g0.index ? g0.index.array : null; for (let i = 0; i < n; i++) K[i] = K0[idx ? idx[i] : i]; } g.setAttribute('aK', new THREE.BufferAttribute(K, 1)); }
      L.push(g); } return L.length ? mergeGeometries(L) : null; };
  const skel = new THREE.Skeleton(bones), body = new THREE.SkinnedMesh(geoOf('body'), ARMMAT); body.add(mount); root.add(body); body.bind(skel);
  const gm = armGlowMat(), glow = new THREE.SkinnedMesh(geoOf('glow'), gm); root.add(glow); glow.bind(skel, body.matrixWorld);
  const reach = ARMD.s0 + D.L1 + D.L2 + D.lw + T.tip + .3; for (const m of [body, glow]) { m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -reach * .45, 0), reach); m.castShadow = RARM.shadows; }
  body.name = 'armBody_' + kind; glow.name = 'armGlow_' + kind;
  return { root, bones, mount, swivel, shoulder, elbow, wrist, tool, body, glow, gm, T, tris: (body.geometry.index ? body.geometry.index.count : body.geometry.attributes.position.count) / 3 + glow.geometry.attributes.position.count / 3 }; }
// ---- THE TOOLS (in the tool bone's frame, pointing -Y). Each sets T.tip (the working point's distance down the tool) + its moving bones.
function armTool(kind, tool, bones, parts, T, B) {
  if (kind === 'claw') { /* two hooked jaws on side hinges (his sheet, first in the row): they open in X */
    parts.push([armXf(raSlab(.24, .16, .14, .3), 0, -.27, 0), tool, RAC.gun]);
    parts.push([armXf(raSlab(.26, .1, .05, .3, .008), 0, -.21, 0), tool, RAC.pink]);
    raStrip(parts, tool, 0, -.22, -.32, .082, .84, .9, RAC.gCyan, .05, .012);
    for (const sx of [-1, 1]) { const f = B('jaw' + (sx > 0 ? 'R' : 'L')); f.position.set(sx * .09, -.33, 0); tool.add(f); bones.push(f); T.fingers.push({ b: f, ax: 'z', open: sx * .55, shut: -sx * .12 });
      parts.push([armXf(new THREE.CylinderGeometry(.04, .04, .1, 10), 0, 0, 0, Math.PI / 2), f, RAC.orange]);
      parts.push([armXf(raSlab(.06, .08, .2, .3, .008), sx * .02, -.1, 0, 0, 0, sx * .12), f, RAC.shell]);
      parts.push([armXf(raSlab(.05, .07, .16, .3, .008), -sx * .015, -.25, 0, 0, 0, -sx * .45), f, RAC.shell2]);
      parts.push([armXf(raSlab(.035, .06, .08, .3, .006), -sx * .07, -.33, 0, 0, 0, -sx * 1.1), f, RAC.dark]); }
    T.tip = .55; return; }
  if (kind === 'grip3') { /* three hooked fingers at 120 deg round a round palm (second on his sheet): they close toward the axis */
    parts.push([armXf(new THREE.CylinderGeometry(.12, .1, .12, 14), 0, -.27, 0), tool, RAC.gun]);
    parts.push([armXf(new THREE.CylinderGeometry(.125, .125, .03, 14), 0, -.23, 0), tool, RAC.pink]);
    raStrip(parts, tool, 0, -.23, -.31, .118, .84, .9, RAC.gCyan, .04, .012);
    for (let i = 0; i < 3; i++) { const a = i / 3 * 6.2832, f = B('f' + i), piv = B('fp' + i); piv.rotation.y = a; piv.position.y = -.33; tool.add(piv); piv.add(f); f.position.z = .085; bones.push(piv, f);
      T.fingers.push({ b: f, ax: 'x', open: -.55, shut: .35 });
      parts.push([armXf(new THREE.CylinderGeometry(.03, .03, .07, 8), 0, 0, 0, 0, 0, Math.PI / 2), f, RAC.orange]);
      parts.push([armXf(raSlab(.05, .045, .17, .3, .006), 0, -.09, .01, -.15), f, RAC.shell]);
      parts.push([armXf(raSlab(.04, .04, .13, .3, .006), 0, -.21, -.02, .45), f, RAC.shell2]);
      parts.push([armXf(raSlab(.03, .03, .06, .3, .004), 0, -.28, -.06, 1.0), f, RAC.dark]); }
    T.tip = .5; return; }
  if (kind === 'hand') { /* a five-finger hand (third on his sheet): a palm, four two-joint fingers + a thumb, curl to close */
    parts.push([armXf(raSlab(.2, .08, .2, .25, .01), 0, -.33, 0), tool, RAC.shell]);
    parts.push([armXf(raSlab(.16, .03, .12, .25, .006), 0, -.33, .045), tool, RAC.pink]);
    raStrip(parts, tool, 0, -.26, -.4, -.045, .84, .92, RAC.gPink, .03, .01);
    const fx = [-.072, -.024, .024, .072], fl = [.09, .105, .1, .08];
    for (let i = 0; i < 5; i++) { const th = i === 4, f1 = B('h' + i + 'a'), f2 = B('h' + i + 'b'); const L = th ? .08 : fl[i];
      if (th) { f1.position.set(-.11, -.3, .02); f1.rotation.set(0, 0, -.7); } else f1.position.set(fx[i], -.43, 0);
      tool.add(f1); f1.add(f2); f2.position.y = -L; bones.push(f1, f2);
      T.fingers.push({ b: f1, ax: 'x', open: -.1, shut: 1.1 }, { b: f2, ax: 'x', open: 0, shut: 1.2 });
      parts.push([armXf(raSlab(.036, .036, L, .3, .005), 0, -L / 2, 0), f1, RAC.shell2]);
      parts.push([armXf(new THREE.CylinderGeometry(.019, .019, .04, 8), 0, 0, 0, 0, 0, Math.PI / 2), f1, RAC.orange]);
      parts.push([armXf(raSlab(.032, .032, L * .85, .3, .005), 0, -L * .42, 0), f2, RAC.shell]);
      parts.push([armXf(raSlab(.026, .02, .03, .3, .004), 0, -L * .85, .005), f2, RAC.dark]); }
    T.tip = .58; return; }
  if (kind === 'drill') { /* the drill / probe (fourth): a housing, a spinning fluted bit to a point */
    parts.push([armXf(new THREE.CylinderGeometry(.11, .13, .2, 14), 0, -.3, 0), tool, RAC.shell]);
    parts.push([armXf(new THREE.CylinderGeometry(.135, .135, .05, 14), 0, -.36, 0), tool, RAC.pink]);
    parts.push([armXf(new THREE.CylinderGeometry(.07, .1, .07, 12), 0, -.43, 0), tool, RAC.gun]);
    raStrip(parts, tool, 0, -.22, -.34, .118, .84, .9, RAC.gPink, .035, .012);
    const bit = B('bit'); bit.position.y = -.46; tool.add(bit); bones.push(bit); T.spin = bit;
    parts.push([armXf(new THREE.CylinderGeometry(.045, .05, .05, 10), 0, -.02, 0), bit, RAC.orange]);
    for (let k = 0; k < 6; k++) parts.push([armXf(raSlab(.06 - k * .007, .025, .05, .3, .004), 0, -.07 - k * .045, 0, 0, k * .55), bit, RAC.steel]);
    parts.push([armXf(new THREE.ConeGeometry(.03, .14, 8), 0, -.4, 0, Math.PI), bit, RAC.steel]);
    T.tip = .93; return; }
  if (kind === 'laser') { /* the laser cutter (fifth): a long nozzle, a pink beam (a glow strip the length of the cut) */
    parts.push([armXf(raSlab(.16, .16, .22, .3), 0, -.31, 0), tool, RAC.shell]);
    parts.push([armXf(new THREE.CylinderGeometry(.04, .07, .2, 10), 0, -.52, 0), tool, RAC.gun]);
    parts.push([armXf(new THREE.CylinderGeometry(.075, .075, .03, 10), 0, -.42, 0), tool, RAC.orange]);
    parts.push([armXf(raSlab(.17, .05, .1, .3, .006), 0, -.3, .07), tool, RAC.pink]);
    const beam = B('beam'); beam.position.y = -.62; tool.add(beam); bones.push(beam); T.beam = beam;
    raStrip(parts, beam, 0, 0, -.32, 0, .92, 1, RAC.gPink, .022, .022); raStrip(parts, tool, 0, -.22, -.38, -.082, .84, .9, RAC.gCyan, .035, .012);
    T.tip = .62; return; }
  if (kind === 'ring') { /* the ring tool (sixth): a yoke holding a glowing pink ring that turns */
    parts.push([armXf(raSlab(.14, .14, .16, .3), 0, -.28, 0), tool, RAC.gun]);
    for (const sx of [-1, 1]) parts.push([armXf(raSlab(.04, .06, .26, .3, .006), sx * .19, -.44, 0), tool, RAC.shell]);
    parts.push([armXf(raSlab(.42, .06, .05, .3, .006), 0, -.32, 0), tool, RAC.shell2]);
    const rg = B('ring'); rg.position.y = -.55; tool.add(rg); bones.push(rg); T.spin = rg; T.spinAx = 'x';
    parts.push([armXf(new THREE.TorusGeometry(.17, .03, 6, 28), 0, 0, 0, 0, Math.PI / 2), rg, RAC.gun]);
    for (const sx of [-1, 1]) parts.push([armXf(new THREE.CylinderGeometry(.03, .03, .05, 8), sx * .175, 0, 0, 0, 0, Math.PI / 2), rg, RAC.orange]);
    const tor = armXf(new THREE.TorusGeometry(.17, .016, 5, 32), 0, 0, 0, 0, Math.PI / 2); const K = new Float32Array(tor.attributes.position.count); for (let i = 0; i < K.length; i++) K[i] = .9 + .1 * (Math.atan2(tor.attributes.position.getY(i), tor.attributes.position.getZ(i)) / 6.283 + .5); tor.userData.K = K; parts.push([tor, rg, RAC.gPink, 'glow']);
    T.tip = .55; return; }
}
// ---- IK (in the MOUNT's frame: y up, the arm hangs down). tgt = the tool tip's goal; app = the approach angle (from straight down, + = toward the target side)
//      out: q = [yaw, shoulder, elbow, wrist]. The plane: h along the swivel's -Z, v up. Rx(a) swings the -Y bone toward -Z: dir(a) = (sin a, -cos a).
function armIK(A, tgt, out, app = null) { const D = ARMD, h = Math.hypot(tgt.x, tgt.z);
  const yaw = h > .05 ? Math.atan2(-tgt.x, -tgt.z) : out[0];
  const H = h, V = tgt.y, tipL = D.lw + A.T.tip;
  const S = -D.s0; /* shoulder (0, S) */
  const aT = Math.atan2(H, -(V - S)); /* the target's angle from straight down, seen from the shoulder */
  let ap = app != null ? app : clamp(aT * .55, -.5, 1.1); /* the tool leans a little toward its target */
  let wh = H - tipL * Math.sin(ap), wv = V + tipL * Math.cos(ap);
  let dh = wh, dv = wv - S, d = Math.hypot(dh, dv); const dMax = D.L1 + D.L2 - .02, dMin = Math.abs(D.L1 - D.L2) + .08;
  if (d > dMax) { dh *= dMax / d; dv *= dMax / d; d = dMax; } if (d < dMin) { const k = dMin / Math.max(d, 1e-4); dh *= k; dv *= k; d = dMin; }
  const aD = Math.atan2(dh, -dv), c1 = Math.acos(clamp((D.L1 * D.L1 + d * d - D.L2 * D.L2) / (2 * D.L1 * d), -1, 1)), c2 = Math.acos(clamp((D.L2 * D.L2 + d * d - D.L1 * D.L1) / (2 * D.L2 * d), -1, 1));
  const A1 = aD - c1, A2 = aD + c2; /* elbow OUT (away from the work), as on his sheet */
  out[0] = yaw; out[1] = A1; out[2] = A2 - A1; out[3] = ap - A2; return out; }
// forward kinematics of a pose (mount frame) -> the tool tip, for the checks
function armFK(A, q, out) { const D = ARMD, A1 = q[1], A2 = A1 + q[2], A3 = A2 + q[3], tl = D.lw + A.T.tip;
  const h = D.L1 * Math.sin(A1) + D.L2 * Math.sin(A2) + tl * Math.sin(A3), v = -D.s0 - D.L1 * Math.cos(A1) - D.L2 * Math.cos(A2) - tl * Math.cos(A3);
  return out.set(-Math.sin(q[0]) * h, v, -Math.cos(q[0]) * h); }
// ---- THE CABLES: ONE mesh, every cable a cubic bezier in the vertex shader. Slot i: uP[i*4 .. i*4+3] (world), uC[i] = (glow colour), uG[i] = (g0, g1, radius, length)
const ACAB = { N: 24, seg: 22, sides: 7, used: 0, mesh: null, P: [], C: [], G: [] };
function armCablesInit() { if (ACAB.mesh) return ACAB.mesh; const N = ACAB.N, S = ACAB.seg, R = ACAB.sides, pos = [], idx = [];
  for (let c = 0; c < N; c++) { const base = pos.length / 3; for (let s = 0; s <= S; s++) for (let r = 0; r < R; r++) pos.push(s / S, r / R * 6.2832, c);
    for (let s = 0; s < S; s++) for (let r = 0; r < R; r++) { const a = base + s * R + r, b = base + s * R + (r + 1) % R, c2 = a + R, d = b + R; idx.push(a, c2, b, b, c2, d); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  for (let i = 0; i < N * 4; i++) ACAB.P.push(new THREE.Vector3(0, -999, 0)); for (let i = 0; i < N; i++) { ACAB.C.push(new THREE.Vector3()); ACAB.G.push(new THREE.Vector4(0, 0, 0, 1)); }
  const m = new THREE.ShaderMaterial({ fog: true, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uT: { value: 0 } }]), vertexShader: `
    uniform vec3 uP[${N * 4}]; uniform vec4 uG[${N}]; varying float vT; varying float vI; varying vec3 vN; varying vec3 vW; varying float vL;
    #include <fog_pars_vertex>
    void main() { int i = int(position.z + .5); vT = position.x; vI = position.z; vec4 G = uG[i]; vL = G.w;
      vec3 p0 = uP[i*4], p1 = uP[i*4+1], p2 = uP[i*4+2], p3 = uP[i*4+3]; float t = position.x, u = 1. - t;
      vec3 C = u*u*u*p0 + 3.*u*u*t*p1 + 3.*u*t*t*p2 + t*t*t*p3, Tn = normalize(3.*u*u*(p1-p0) + 6.*u*t*(p2-p1) + 3.*t*t*(p3-p2) + vec3(1e-5));
      vec3 rf = abs(Tn.y) < .95 ? vec3(0,1,0) : vec3(1,0,0); vec3 N = normalize(cross(Tn, rf)), Bn = cross(Tn, N);
      float r = G.z * (1. + .18 * smoothstep(.0, .06, t) * (1. - smoothstep(.94, 1., t)) * 0.) ; vec3 n = cos(position.y) * N + sin(position.y) * Bn; vN = n;
      vec3 W = C + n * r * (t < .03 || t > .97 ? 1.35 : 1.); vW = W; vec4 mvPosition = viewMatrix * vec4(W, 1.); gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
    }`, fragmentShader: `
    uniform vec3 uC[${N}]; uniform vec4 uG[${N}]; uniform float uT; varying float vT; varying float vI; varying vec3 vN; varying vec3 vW; varying float vL;
    #include <fog_pars_fragment>
    void main() { int i = int(vI + .5); vec4 G = uG[i]; vec3 n = normalize(vN), V = normalize(cameraPosition - vW);
      float rib = .55 + .45 * smoothstep(.2, .5, abs(fract(vT * vL / .045) - .5) * 2.);
      float l = .35 + .65 * max(dot(n, normalize(vec3(.3, .8, .4))), 0.), rim = pow(1. - max(dot(n, V), 0.), 3.);
      vec3 col = vec3(.035, .036, .045) * (l * rib + .25) + vec3(.09, .08, .1) * rim;
      float g = step(G.x, vT) * step(vT, G.y); float clamp_ = step(abs(vT - G.x), .012) + step(abs(vT - G.y), .012);
      vec3 gc = uC[i] * (1.2 + .5 * sin(uT * 3. + vT * 9. + vI) ) * (.6 + .4 * rib);
      col = mix(col, gc, g * (1. - clamp_)); col = mix(col, vec3(.5, .42, .3) * l, min(clamp_, 1.));
      gl_FragColor = vec4(col, 1.);
      #include <colorspace_fragment>
      #include <fog_fragment>
    }` });
  m.uniforms.uP = { value: ACAB.P }; m.uniforms.uC = { value: ACAB.C }; m.uniforms.uG = { value: ACAB.G }; m.name = 'armCables';
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.name = 'armCables'; mesh.matrixAutoUpdate = false; ACAB.mesh = mesh; scene.add(mesh); return mesh; }
function armCableAdd(glowCol, g0, g1, r) { armCablesInit(); if (ACAB.used >= ACAB.N) return -1; const i = ACAB.used++; ACAB.C[i].set(glowCol.r * 2.2, glowCol.g * 2.2, glowCol.b * 2.2); ACAB.G[i].set(g0, g1, r, 3); return i; }
// ---- SPARKS: one LineSegments pool (each spark a short streak along its velocity), additive, hot white -> orange
const ASPK = { N: 120, live: [], mesh: null, pos: null, col: null };
function armSparksInit() { if (ASPK.mesh) return; const g = new THREE.BufferGeometry(); ASPK.pos = new Float32Array(ASPK.N * 6); ASPK.col = new Float32Array(ASPK.N * 6);
  g.setAttribute('position', new THREE.BufferAttribute(ASPK.pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(ASPK.col, 3).setUsage(THREE.DynamicDrawUsage));
  const m = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }); m.name = 'armSparks';
  ASPK.mesh = new THREE.LineSegments(g, m); ASPK.mesh.frustumCulled = false; ASPK.mesh.name = 'armSparks'; ASPK.mesh.visible = false; scene.add(ASPK.mesh); }
function armSpark(p, n, dir, floor = null) { if (!RARM.sparks) return; armSparksInit(); for (let i = 0; i < n; i++) { if (ASPK.live.length >= ASPK.N) ASPK.live.shift();
  const v = new THREE.Vector3(rand(-1, 1), rand(-.2, 1), rand(-1, 1)).normalize().multiplyScalar(rand(1.2, 4.2)); if (dir) v.addScaledVector(dir, 1.5);
  ASPK.live.push({ p: p.clone(), v, t: 0, life: rand(.25, .7), floor }); } }
function armSparksTick(dt) { if (!ASPK.mesh) return; const L = ASPK.live; let w = 0;
  for (let i = 0; i < L.length; i++) { const s = L[i]; s.t += dt; if (s.t >= s.life) continue; s.v.y -= 9.8 * dt; s.p.addScaledVector(s.v, dt);
    if (s.p.y < (s.floor != null ? s.floor : -1e9)) { s.p.y = s.floor; s.v.y *= -.35; s.v.x *= .6; s.v.z *= .6; } L[w++] = s; }
  L.length = w; ASPK.mesh.visible = w > 0; if (!w) return; const P = ASPK.pos, C = ASPK.col;
  for (let i = 0; i < ASPK.N; i++) { const o = i * 6; if (i >= w) { for (let k = 0; k < 6; k++) P[o + k] = 0, C[o + k] = 0; continue; } const s = L[i], f = 1 - s.t / s.life, len = .035 + .02 * f;
    P[o] = s.p.x; P[o + 1] = s.p.y; P[o + 2] = s.p.z; P[o + 3] = s.p.x - s.v.x * len; P[o + 4] = s.p.y - s.v.y * len; P[o + 5] = s.p.z - s.v.z * len;
    const r = 3 * f + .4, g = 2.2 * f * f + .15, b = 1.4 * f * f * f; C[o] = r; C[o + 1] = g; C[o + 2] = b; C[o + 3] = r * .3; C[o + 4] = g * .2; C[o + 5] = b * .1; }
  ASPK.mesh.geometry.attributes.position.needsUpdate = true; ASPK.mesh.geometry.attributes.color.needsUpdate = true; }
// ---- SOUND: one whirr voice for every arm (its level + pitch follow the fastest joints), the weld crackle, the clunk
const ASND = { w: null, weld: null, wl: 0, fail: 0 };
function armSndInit() { if (ASND.w || ASND.fail || typeof AC === 'undefined' || !AC || typeof OUT !== 'function') return !!ASND.w;
  try { const o1 = AC.createOscillator(), o2 = AC.createOscillator(), bp = AC.createBiquadFilter(), g = AC.createGain(); o1.type = 'sawtooth'; o2.type = 'square'; o1.frequency.value = 180; o2.frequency.value = 271;
    const g2 = AC.createGain(); g2.gain.value = .3; bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 2.5; g.gain.value = 0; o1.connect(bp); o2.connect(g2); g2.connect(bp); bp.connect(g); g.connect(OUT()); o1.start(); o2.start();
    const n = AC.createBufferSource(), buf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    n.buffer = buf; n.loop = true; const nb = AC.createBiquadFilter(), ng = AC.createGain(); nb.type = 'bandpass'; nb.frequency.value = 3800; nb.Q.value = .8; ng.gain.value = 0; n.connect(nb); nb.connect(ng); ng.connect(OUT()); n.start();
    ASND.w = { o1, o2, bp, g }; ASND.weld = { ng, nb }; } catch (e) { ASND.fail = 1; } return !!ASND.w; }
function armSndTick(speed, weld, dt) { if (!RARM.sfx || (typeof IMPMUTE !== 'undefined' && IMPMUTE)) { speed = 0; weld = 0; } if (!armSndInit()) return; const now = AC.currentTime, W = ASND.w;
  const k = clamp(speed / 3.5, 0, 1); W.g.gain.setTargetAtTime(.055 * k, now, .04); W.o1.frequency.setTargetAtTime(140 + 260 * k, now, .05); W.o2.frequency.setTargetAtTime(211 + 390 * k, now, .05); W.bp.frequency.setTargetAtTime(700 + 1400 * k, now, .05);
  ASND.weld.ng.gain.setTargetAtTime(weld ? .05 + .09 * Math.random() * Math.random() : 0, now, .012); ASND.weld.nb.frequency.setTargetAtTime(2600 + 2600 * Math.random(), now, .01); }
function armClunk(k = 1) { if (!RARM.sfx || typeof sfxSet !== 'function') return; try { sfxSet('clang', .16 * k, .42, .55); sfxSet('deb_tok', .3 * k, .6, .7); } catch (e) {} }
// ---- AN ARM: make + its behaviour
const _aT = new THREE.Vector3(), _aW = new THREE.Vector3(), _aP = new THREE.Vector3(), _aQ2 = new THREE.Quaternion();
RARM.make = function (kind = 'claw', o = {}) { const R = raBuild(kind), A = Object.assign(R, { kind, q: [0, 0, 0, 0], qv: [0, 0, 0, 0], qt: [0, 0, 0, 0], roll: 0, rollT: 0, grip: 0, gripT: 0,
    tgt: new THREE.Vector3(), from: new THREE.Vector3(), to: new THREE.Vector3(), app: null, steps: [], cur: null, st: 0, act: 0, held: null, weld: 0, idleT: rand(.5, 2), twitch: new THREE.Vector3(), scan: rand(0, 6),
    home: o.home ? o.home.clone() : new THREE.Vector3(0, -1.6, -1.1), cab: [], omega: o.omega || 7.5, zeta: o.zeta || .72, speed: 0 });
  const par = o.parent || scene; if (o.at) A.root.position.copy(o.at); if (o.yaw) A.root.rotation.y = o.yaw; par.add(A.root);
  A.tgt.copy(A.home); armIK(A, A.tgt, A.q); A.qt = A.q.slice(); armPose(A);
  /* its cables: from the ceiling (o.cableFrom: points in the MOUNT's frame; default a ring of three round the mount) to the upper arm / forearm */
  if (RARM.cables) { const C = o.cables || [[new THREE.Vector3(.35, .1, .25), 'shoulder', new THREE.Vector3(0, -.55, .2), RAC.gCyan, .3, .55, .035], [new THREE.Vector3(-.3, .1, .3), 'elbow', new THREE.Vector3(0, -.3, -.15), RAC.gPink, .35, .62, .028], [new THREE.Vector3(0, .1, .42), 'elbow', new THREE.Vector3(.1, -.75, .05), RAC.gPink, .62, .8, .022]];
    for (const [p0, bn, p3, col, g0, g1, r] of C) { const i = armCableAdd(col, g0, g1, r); if (i >= 0) A.cab.push({ i, p0, bone: A[bn], p3 }); } }
  A.play = steps => { A.steps.push(...steps); if (!A.cur) armNext(A); return A; }; A.stop = () => { A.steps.length = 0; A.cur = null; A.weld = 0; };
  RARM.list.push(A); return A; };
function armPose(A) { A.swivel.rotation.y = A.q[0]; A.shoulder.rotation.x = A.q[1]; A.elbow.rotation.x = A.q[2]; A.wrist.rotation.x = A.q[3]; A.tool.rotation.y = A.roll;
  for (const F of A.T.fingers) F.b.rotation[F.ax] = F.shut + (F.open - F.shut) * (1 - A.grip); if (A.T.spin) A.T.spin.rotation[A.T.spinAx || 'y'] = A.spinA || 0; if (A.T.beam) A.T.beam.scale.y = Math.max(.001, A.beamK || 0); }
// world point -> the arm's mount frame
function armLocal(A, p, out) { A.root.updateMatrixWorld(); return A.mount.worldToLocal(out.copy(p)); }
function armTipWorld(A, out) { A.tool.updateMatrixWorld(); return A.tool.localToWorld(out.set(0, -A.T.tip, 0)); }
// the steps
function armNext(A) { A.cur = A.steps.shift() || null; A.st = 0; const S = A.cur; if (!S) return; A.from.copy(A.tgt);
  if (S.go === 'reach' || S.go === 'place') { armLocal(A, S.p, A.to); if (S.up != null) A.to.y += S.up; A.app = S.app != null ? S.app : null; S.t = S.t || clamp(.5 + A.from.distanceTo(A.to) * .45, .5, 1.8); }
  if (S.go === 'retract') { A.to.copy(A.home); A.app = null; S.t = S.t || 1.1; }
  if (S.go === 'grab' && S.obj) { A.gripT = 1; armClunk(.6); A.held = S.obj; A.tool.attach(S.obj); }
  if (S.go === 'release') armRelease(A, S.into);
  if (S.go === 'grip') { A.gripT = S.v != null ? S.v : 1; S.t = S.t || .25; }
  if (S.go === 'call') { try { S.f(A); } catch (e) {} } }
function armRelease(A, into) { if (!A.held) return; (into || scene).attach(A.held); A.held = null; A.gripT = 0; armClunk(.5); }
const easeIO = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
function armStep(A, dt) { const S = A.cur; if (!S) { if (A.steps.length) armNext(A); return false; } S.dt = S.dt || 0; A.st += dt; const f = clamp(A.st / (S.t || .001), 0, 1);
  if (S.go === 'reach' || S.go === 'place' || S.go === 'retract') { const e = easeIO(f); A.tgt.lerpVectors(A.from, A.to, e); A.tgt.y += Math.sin(Math.PI * e) * (S.arc != null ? S.arc : .25);
    if (f >= 1) { if (S.go === 'place') armRelease(A, S.into); else armClunk(.35); armNext(A); } return true; }
  if (S.go === 'weld') { const T = S.t || 1.6; A.weld = 1; const a = A.st * 11; A.tgt.copy(A.from); A.tgt.x += Math.cos(a) * .012; A.tgt.z += Math.sin(a * 1.3) * .012;
    S.k = (S.k || 0) + dt; if (S.k > .03) { S.k = 0; armTipWorld(A, _aP); armSpark(_aP, 2 + (Math.random() * 3 | 0), null, S.floor); } if (A.st >= T) { A.weld = 0; armNext(A); } return true; }
  if (S.go === 'wait' || S.go === 'grip') { if (A.st >= (S.t || .3)) armNext(A); return S.go === 'grip'; }
  armNext(A); return false; }
// idle: a slow scan round its home + now and then a quick small servo TWITCH
function armIdle(A, dt) { if (!RARM.idle) { A.tgt.lerp(A.home, 1 - Math.exp(-3 * dt)); return; } A.scan += dt * .35; A.idleT -= dt;
  if (A.idleT <= 0) { A.idleT = rand(1.1, 3.4); A.twitch.set(rand(-.08, .08), rand(-.05, .05), rand(-.08, .08)); A.rollT = A.roll + rand(-.6, .6); if (Math.random() < .5) A.gripT = rand(0, .5); }
  _aT.copy(A.home).add(A.twitch); _aT.x += Math.sin(A.scan) * .22; _aT.z += Math.sin(A.scan * .7 + 1) * .1; A.tgt.lerp(_aT, 1 - Math.exp(-6 * dt)); }
function armUpdate(A, dt) { const busy = armStep(A, dt); if (!busy && !A.cur && !A.steps.length) armIdle(A, dt);
  armIK(A, A.tgt, A.qt, A.app); let sp = 0; const w = A.omega, z = A.zeta;
  for (let j = 0; j < 4; j++) { let d = A.qt[j] - A.q[j]; if (j === 0) d = Math.atan2(Math.sin(d), Math.cos(d)); /* yaw: the short way round */
    const acc = w * w * d - 2 * z * w * A.qv[j]; A.qv[j] += acc * dt; A.qv[j] = clamp(A.qv[j], -4, 4); A.q[j] += A.qv[j] * dt; sp = Math.max(sp, Math.abs(A.qv[j])); }
  A.roll += (A.rollT - A.roll) * (1 - Math.exp(-5 * dt)); A.grip += (A.gripT - A.grip) * (1 - Math.exp(-9 * dt)); armPose(A); A.speed = sp;
  A.act += ((busy || A.weld ? 1 : 0) - A.act) * (1 - Math.exp(-4 * dt)); const U = A.gm.userData.U; U.uT.value = RARM.t; U.uAct.value = A.act; U.uOn.value = RARM.strips ? 1 : 0;
  if (A.cab.length) { A.root.updateMatrixWorld(); A.mount.updateMatrixWorld(); for (const C of A.cab) { const P = ACAB.P, b = C.i * 4;
      A.mount.localToWorld(P[b].copy(C.p0)); C.bone.localToWorld(P[b + 3].copy(C.p3)); const L = P[b].distanceTo(P[b + 3]);
      P[b + 1].copy(P[b]); P[b + 1].y -= L * .55; P[b + 2].copy(P[b + 3]); P[b + 2].y -= L * .35; ACAB.G[C.i].w = L * 1.15; } } }
RARM.tick = function (dt) { if (!RARM.list.length && !IRIS.list.length && !ASPK.live.length) return; dt = Math.min(dt, 1 / 20); RARM.t += dt; let sp = 0, weld = 0;
  for (const A of RARM.list) { const vis = RARM.on; A.root.visible = vis; if (!vis) continue; armUpdate(A, dt); sp = Math.max(sp, A.speed); weld = weld || A.weld; }
  if (ACAB.mesh) { ACAB.mesh.visible = RARM.on && RARM.cables; ACAB.mesh.material.uniforms.uT.value = RARM.t; }
  if (IRIS.list.length) sp = Math.max(sp, IRIS.tick(dt));
  armSparksTick(dt); armSndTick(sp, weld, dt); };
// reach a point at once (no servo): for set-ups + the frames
RARM.reachNow = function (A, p, app = null) { armLocal(A, p, A.tgt); A.app = app; armIK(A, A.tgt, A.q, app); A.qt = A.q.slice(); A.qv.fill(0); armPose(A); };
RARM.ik = armIK; RARM.fk = armFK; RARM.D = ARMD; RARM.CAB = ACAB; RARM.SPK = ASPK;
// ---- THE BENCH (?sb=armlab): a dark stage, a stub ceiling ring, the arm(s), a rack with an ARMOUR PIECE: reach -> grab -> carry -> place on the
// mannequin's shoulder -> weld (sparks) -> retract, on a loop. The chamber (docs/ASSEMBLY_CHAMBER.md) mounts arms on its own ring with RARM.make.
const ALAB = { built: false, at: new THREE.Vector3(0, 60, -14), /* up in the open sky: nothing of the city inside it */ irisAt: new THREE.Vector3(-1.9, 0, 1.6), dropT: 3, drops: 0, live: [], loop: 0, arms: [], piece: null };
function armLabBuild() { if (ALAB.built) return; ALAB.built = true; const c = ALAB.at, g = new THREE.Group(); g.position.copy(c); scene.add(g); ALAB.g = g;
  const dark = new THREE.MeshStandardMaterial({ color: 0x24252c, roughness: .6, metalness: .4 }), pinkL = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff2bd6).multiplyScalar(2), toneMapped: false });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.7, .28, 8, 32), dark); ring.rotation.x = Math.PI / 2; ring.position.y = 5; g.add(ring);
  const rl = new THREE.Mesh(new THREE.TorusGeometry(1.42, .04, 6, 48), pinkL); rl.rotation.x = Math.PI / 2; rl.position.y = 4.85; g.add(rl);
  const plat = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.7, .3, 32), dark); plat.position.y = .15; g.add(plat);
  const pl = new THREE.Mesh(new THREE.TorusGeometry(1.52, .03, 6, 48), pinkL); pl.rotation.x = Math.PI / 2; pl.position.y = .3; g.add(pl);
  // the mannequin stand-in (a column) + the rack with the piece
  const man = new THREE.Mesh(new THREE.CylinderGeometry(.22, .26, 1.7, 12), new THREE.MeshStandardMaterial({ color: 0x8a8f99, roughness: .5, metalness: .3 })); man.position.y = 1.15; g.add(man); ALAB.man = man;
  const rack = new THREE.Mesh(new THREE.BoxGeometry(.5, 1.1, .5), dark); rack.position.set(1.15, .85, 1.05); g.add(rack); ALAB.rack = rack;
  const piece = new THREE.Mesh(raSlab(.32, .16, .26, .3), new THREE.MeshStandardMaterial({ color: 0xe0e0e6, roughness: .4, metalness: .2 }));
  const pp = new THREE.Mesh(raSlab(.33, .06, .12, .3, .008), new THREE.MeshStandardMaterial({ color: 0xd8327f, roughness: .45, metalness: .2 })); pp.position.z = .06; piece.add(pp); ALAB.piece = piece;
  g.add(piece); armLabReset();
  // the ROOM: a dark shell round the bench (back side), pink + cyan light bars on its walls, so the frames read like the chamber, not the street
  const room = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 8, 16, 1, true), new THREE.MeshStandardMaterial({ color: 0x15141b, roughness: .8, metalness: .2, side: THREE.BackSide })); room.position.y = 4; g.add(room);
  const fsh = new THREE.Shape(); fsh.absarc(0, 0, 9, 0, Math.PI * 2, false); const hole = new THREE.Path(); hole.absarc(ALAB.irisAt.x, -ALAB.irisAt.z, .9, 0, Math.PI * 2, true); /* exactly 2 pi: 6.2832 overlaps the start and the triangulation drops most of the floor */ fsh.holes.push(hole);
  const fl = new THREE.Mesh(new THREE.ShapeGeometry(fsh, 24), new THREE.MeshStandardMaterial({ color: 0x1b1b22, roughness: .55, metalness: .5 })); fl.rotation.x = -Math.PI / 2; fl.position.y = .02; g.add(fl);
  const cyL = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x19f2ff).multiplyScalar(1.6), toneMapped: false });
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, b = new THREE.Mesh(new THREE.BoxGeometry(.12, 2.4, .12), i % 3 ? pinkL : cyL); b.position.set(Math.sin(a) * 8.8, 3, Math.cos(a) * 8.8); g.add(b); }
  // her floor: a solid slab (STATIC) under the room, and she starts on it (the bench is a place to walk round, not only a camera)
  if (typeof STATIC !== 'undefined') STATIC.push({ min: new THREE.Vector3(c.x - 8, c.y - 1, c.z - 8), max: new THREE.Vector3(c.x + 8, c.y + .02, c.z + 8), m: null, surf: 'metal' });
  if (typeof player !== 'undefined' && player.pos) { player.pos.set(c.x - .5, c.y + .1, c.z + 4.5); if (player.vel) player.vel.set(0, 0, 0); }
  if (RARM.row) { ALAB.row = true; man.visible = rack.visible = piece.visible = plat.visible = pl.visible = ring.visible = rl.visible = false;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(7.4, .3, .5), dark); beam.position.set(0, 5.1, 0); g.add(beam);
    RARM.KINDS.forEach((k, i) => { const x = (i - 2.5) * 1.3, A = RARM.make(k, { at: new THREE.Vector3(c.x + x, c.y + 4.95, c.z), yaw: Math.PI / 2 + .25, home: new THREE.Vector3(-.15, -2.2, -1.25) }); ALAB.arms.push(A); A.gripT = .3; });
    return; }
  ALAB.iris = IRIS.make({ at: c.clone().add(ALAB.irisAt).setY(c.y + .02), r: .8, depth: 2.6 });
  const A = RARM.make('claw', { at: new THREE.Vector3(c.x + 1.5, c.y + 5, c.z), yaw: -Math.PI / 2, home: new THREE.Vector3(0, -1.5, -.9) }); ALAB.arms.push(A); }
function armLabReset() { const P = ALAB.piece; ALAB.g.attach(P); P.position.set(1.15, 1.45 + .13, 1.05); P.rotation.set(0, -.6, 0); }
function armLabDrops(dt) { const I = ALAB.iris; if (!I) return; ALAB.dropT -= dt; if (ALAB.dropT > 0 || I.st !== 'shut') return; ALAB.dropT = 7;
  for (const L of ALAB.live.splice(0)) armLabGone(L); I.drop(ALAB.drops++ % 3 === 2 ? 'barrel' : 'crate', (I2, L) => { if (L) ALAB.live.push(L); }); }
function armLabGone(L) { try { if (L.g) { scene.remove(L.g); if (typeof PROPS !== 'undefined') { const i = PROPS.findIndex(R => R.g === L.g); if (i >= 0) { const R = PROPS[i]; R.alive = false; PROPS.splice(i, 1); const j = STATIC.indexOf(R.st); if (j >= 0) STATIC.splice(j, 1); } } }
  if (L.b) { L.b.alive = false; const i = barrels.indexOf(L.b); if (i >= 0) barrels.splice(i, 1); if (L.b.m) scene.remove(L.b.m); } } catch (e) {} }
function armLabLoop() { if (ALAB.row) return; const A = ALAB.arms[0]; if (!A || A.cur || A.steps.length) return; const g = ALAB.g, W = v => g.localToWorld(v.clone());
  const grab = W(new THREE.Vector3(1.15, 1.58 + .02, 1.05)), put = W(new THREE.Vector3(.28, 1.75, .05)), weld = W(new THREE.Vector3(.3, 1.65, .12));
  A.play([{ go: 'wait', t: .6 }, { go: 'reach', p: grab, up: .25, app: .15 }, { go: 'reach', p: grab, t: .45, arc: 0, app: .05 }, { go: 'grab', obj: ALAB.piece }, { go: 'wait', t: .25 },
    { go: 'reach', p: put, up: .1, arc: .45, app: .5 }, { go: 'place', p: put, t: .5, arc: 0, app: .55, into: ALAB.man }, { go: 'reach', p: weld, t: .4, arc: .05, app: .9 }, { go: 'weld', t: 1.8, floor: g.position.y + .3 },
    { go: 'retract', t: 1.2 }, { go: 'wait', t: 1.2 }, { go: 'call', f: () => armLabReset() }]); }
function armsTick(dt) { if (RARM.lab && RARM.on) { try { armLabBuild(); armLabLoop(); armLabDrops(Math.min(dt, .05)); } catch (e) { if (!RARM.err) { RARM.err = 1; console.warn('armlab', e); } } }
  try { RARM.tick(dt); } catch (e) { if (!RARM.err) { RARM.err = 1; console.warn('arms', e); } } }
// ---- PERF PANEL (MISC): every switch
setTimeout(() => { if (typeof perfRow !== 'function') return;
  const sw = (lbl, key, after) => { const b = document.createElement('button'), lb = () => b.textContent = lbl + ' ' + (RARM[key] ? 'ON' : 'OFF'); lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); RARM[key] = !RARM[key]; armsSave(); lb(); if (after) after(); }); perfRow('MISC', b); };
  sw('ARMS', 'on'); sw('ARM STRIPS', 'strips'); sw('ARM CABLES', 'cables'); sw('ARM IDLE', 'idle'); sw('ARM SOUND', 'sfx'); sw('ARM SPARKS', 'sparks');
  sw('ARM SHADOWS', 'shadows', () => { for (const A of RARM.list) A.body.castShadow = RARM.shadows; });
  const d = document.createElement('button'); d.textContent = 'ARM LAB (?sb=armlab)'; d.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); location.href = './index.html?sb=armlab&go=1'; }); perfRow('MISC', d);
  if (window.JAX) window.JAX.arms = { RARM, ALAB, ACAB, ASPK }; }, 0);
// ================================================================ THE FLOOR IRIS (his sheet: the platform's porthole; "loot drops come up through it")
// IRIS.make({ at: floor centre (world), r: the opening's radius, depth: the shaft, parent }) -> iris: { root, open(), close(), drop('crate' | 'barrel'), st }
//  * the RIM: a lathed collar (worn gunmetal, a hazard-striped bevel, an orange lip) whose top lip overhangs the blade pockets.
//  * THE BLADES (IRIS.n, one InstancedMesh): wedges, each pinned at the rim; open = every blade swings about its pin out under the lip (a camera iris).
//  * the RIM LIGHT: a ring strip with a CHASE running round (the arms' strip material: the pulse runs round instead of down), faster when it works.
//  * BELOW: the shaft (dark walls, cyan light ribs), the LIFT (a plate on a piston), and the LIGHT SPILL: an additive column fading upward (no ball).
//  * THE DROP: warn (the chase races, a blip) -> blades open -> the lift brings the crate / barrel up into the light -> the blades close round the
//    piston -> the piston drops away -> the crate lands on the shut blades (clunk) -> the blades close all the way, the light dies -> it's LOOT
//    (a breakable 05g crate / a 01 red barrel). Floor note: whatever floor the iris sits in needs a hole of radius r + .1 and `depth` m of room under it.
// Draws: shut = rim + rim light + blades (3); while open + the shaft, the lift, the spill, the crate.
const IRIS = { n: 9, list: [] };
const _iM = new THREE.Matrix4(), _iQ = new THREE.Quaternion(), _iP = new THREE.Vector3(), _iY = new THREE.Vector3(0, 1, 0), _iS = new THREE.Vector3(1, 1, 1);
IRIS.make = function (o = {}) { const r = o.r || .8, depth = o.depth || 2.6, n = IRIS.n, root = new THREE.Group(); root.name = 'iris'; if (o.at) root.position.copy(o.at); (o.parent || scene).add(root);
  const W = r * .62; /* the rim's width (it hides the open blades) */
  // the RIM: lathe profile (outer wall up, the lip in over the blades, down into the bore); vertex colours: hazard wedges on the bevel, orange lip edge
  const prof = [[r + W + .06, -.12], [r + W + .06, .05], [r + W, .09], [r + W * .35, .09], [r + .06, .07], [r, .05], [r, -.03], [r - .005, -.12]].map(([x, y]) => new THREE.Vector2(x, y));
  const lg = new THREE.LatheGeometry(prof, n * 8).toNonIndexed(), lp = lg.attributes.position, lc = new Float32Array(lp.count * 3);
  for (let i = 0; i < lp.count; i += 3) { let cx = 0, cy = 0, cz = 0; for (let k = 0; k < 3; k++) { cx += lp.getX(i + k); cy += lp.getY(i + k); cz += lp.getZ(i + k); } cx /= 3; cy /= 3; cz /= 3;
    const rr = Math.hypot(cx, cz), a = Math.atan2(cz, cx), haz = rr > r + W * .4 && rr < r + W + .01 && cy > .065, lip = rr < r + .08 && cy > .03;
    const c = haz ? ((Math.floor((a / 6.2832 + rr * .6) * 36) & 1) ? RAC.orange : RAC.dark) : lip ? RAC.orange : cy < -.02 ? RAC.dark : RAC.gun;
    for (let k = 0; k < 3; k++) { lc[(i + k) * 3] = c.r; lc[(i + k) * 3 + 1] = c.g; lc[(i + k) * 3 + 2] = c.b; } }
  lg.setAttribute('color', new THREE.BufferAttribute(lc, 3)); lg.computeVertexNormals();
  const rim = new THREE.Mesh(lg, ARMMAT); rim.name = 'irisRim'; root.add(rim);
  // the RIM LIGHT + the shaft's light ribs: one glow mesh (aK = round the ring: the chase)
  const gl = [], ring = new THREE.TorusGeometry(r + W * .2, .018, 4, n * 8).rotateX(Math.PI / 2).translate(0, .095, 0).toNonIndexed(), rp = ring.attributes.position, rk = new Float32Array(rp.count);
  for (let i = 0; i < rp.count; i++) rk[i] = (Math.atan2(rp.getZ(i), rp.getX(i)) / 6.2832 + .5) * 2;
  ring.setAttribute('aK', new THREE.BufferAttribute(rk, 1)); gl.push(armTag(ring, RAC.gPink)); gl[0].setAttribute('aK', new THREE.BufferAttribute(rk, 1));
  const rimGm = armGlowMat(), rimL = new THREE.Mesh(gl[0], rimGm); rimL.name = 'irisRimLight'; root.add(rimL);
  // the BLADES: one wedge (centre -> rim, a little over 1/n of the turn) in its PIN's frame, n instances
  const da = 6.2832 / n, sh = new THREE.Shape(), seg = 6, a0 = -da * .5, a1 = da * 1.05; const pin = new THREE.Vector2(Math.cos(a1) * r * 1.04, Math.sin(a1) * r * 1.04);
  sh.moveTo(-pin.x, -pin.y); for (let k = 0; k <= seg; k++) { const a = a0 + (a1 - a0) * k / seg; sh.lineTo(Math.cos(a) * r * 1.04 - pin.x, Math.sin(a) * r * 1.04 - pin.y); } sh.closePath();
  const bg = new THREE.ExtrudeGeometry(sh, { depth: .03, bevelEnabled: true, bevelThickness: .006, bevelSize: .006, bevelSegments: 1 }); bg.rotateX(-Math.PI / 2);
  armTag(bg, RAC.shell2); { const p = bg.attributes.position, c = bg.attributes.color; for (let i = 0; i < p.count; i++) { const x = p.getX(i) + pin.x, z = -(p.getZ(i)) + pin.y, rr = Math.hypot(x, z);
      const col = rr > r * .93 ? RAC.dark : (rr < r * .2 ? RAC.gun : (p.getY(i) > .03 && Math.abs(Math.atan2(z, x) - a1) < .05 ? RAC.orange : RAC.shell2)); c.setXYZ(i, col.r, col.g, col.b); }
    const uv = bg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 1.5, uv.getY(i) * 1.5); }
  const blades = new THREE.InstancedMesh(bg, ARMMAT, n); blades.name = 'irisBlades'; root.add(blades);
  // BELOW: the shaft walls (inside faces), the ribs, the lift (plate + piston), the light spill
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(r, r, depth, 18, 1, true), new THREE.MeshStandardMaterial({ color: 0x1a1a22, roughness: .7, metalness: .4, side: THREE.BackSide })); shaft.position.y = -depth / 2 - .1; root.add(shaft);
  const ribs = []; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832; ribs.push(armTag(armXf(new THREE.BoxGeometry(.04, depth * .8, .04), Math.cos(a) * (r - .03), -depth / 2 - .1, Math.sin(a) * (r - .03)), i % 2 ? RAC.gCyan : RAC.gPink)); }
  ribs.push(armTag(armXf(new THREE.CircleGeometry(r * .98, 18), 0, -depth - .05, 0, -Math.PI / 2), new THREE.Color(.16, .5, .62))); for (const g of ribs) g.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(.5), 1));
  const ribM = new THREE.Mesh(mergeGeometries(ribs), rimGm); ribM.name = 'irisShaftLight'; root.add(ribM);
  const lift = new THREE.Group(); lift.name = 'irisLift'; root.add(lift);
  const lg2 = [armTag(armXf(new THREE.CylinderGeometry(r * .78, r * .82, .1, 18), 0, -.05, 0), RAC.gun), armTag(armXf(new THREE.CylinderGeometry(r * .8, r * .8, .02, 18), 0, -.005, 0), RAC.shell2), armTag(armXf(new THREE.TorusGeometry(r * .62, .02, 4, 24), 0, .005, 0, Math.PI / 2), RAC.orange),
    armTag(armXf(new THREE.CylinderGeometry(.11, .11, depth + .5, 10), 0, -.1 - (depth + .5) / 2, 0), RAC.steel), armTag(armXf(new THREE.CylinderGeometry(.16, .16, .14, 10), 0, -.17, 0), RAC.dark)];
  const liftM = new THREE.Mesh(mergeGeometries(lg2), ARMMAT); liftM.name = 'irisLiftBody'; lift.add(liftM);
  const spillM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, uniforms: { uK: { value: 0 }, uT: { value: 0 }, uC: { value: new THREE.Color(0xff4fe0) }, uC2: { value: new THREE.Color(0x30f0ff) } },
    vertexShader: 'varying vec2 vU; varying vec3 vN, vV; void main() { vU = uv; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform float uK, uT; uniform vec3 uC, uC2; varying vec2 vU; varying vec3 vN, vV; void main() { float h = vU.y; float f = pow(1. - h, 2.2) * uK; float edge = pow(1. - abs(dot(vN, vV)), 1.5);\n float ripple = .75 + .25 * sin(h * 18. - uT * 6. + vU.x * 12.56);\n gl_FragColor = vec4(mix(uC2, uC, h) * f * (.25 + .75 * edge) * ripple * 1.6, 1.); }' });
  const spill = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.15, r * .95, 3.2, 20, 1, true), spillM); spill.position.y = 1.6 + .05; spill.name = 'irisSpill'; spill.renderOrder = 5; root.add(spill);
  const I = { root, r, W, depth, n, blades, rim, rimL, rimGm, shaft, ribM, lift, spill, spillM, ap: 0, apT: 0, apV: 0, lightK: 0, lightT: 0, liftY: -depth - .1, liftT: -depth - .1, st: 'shut', t: 0, load: null, kind: null, onDone: null, act: 0, pin, a1 };
  I.open = () => { I.apT = 1; I.lightT = 1; }; I.close = () => { I.apT = 0; I.lightT = 0; }; I.drop = (kind = 'crate', done) => irisDrop(I, kind, done);
  irisPose(I); IRIS.list.push(I); return I; };
/* the aperture ap (0 shut .. 1 open) -> each blade's swing about its pin; ap -> the radius left open ~ r * ap */
function irisPose(I) { const n = I.n, r = I.r, sw = 2 * Math.asin(clamp(I.ap, 0, 1) * .5) * 1.85;
  for (let i = 0; i < n; i++) { const a = i / n * 6.2832; _iQ.setFromAxisAngle(_iY, -a); const px = I.pin.x, pz = I.pin.y; const ca = Math.cos(a), sa = Math.sin(a);
    _iP.set(px * ca - pz * sa, .045 - i * .0009, -(px * sa + pz * ca)); const q2 = new THREE.Quaternion().setFromAxisAngle(_iY, -a - sw); _iM.compose(_iP, q2, _iS); I.blades.setMatrixAt(i, _iM); }
  I.blades.instanceMatrix.needsUpdate = true; const vis = I.ap > .01 || I.lightK > .01 || I.liftY > -I.depth; I.shaft.visible = I.ribM.visible = I.lift.visible = vis; I.spill.visible = I.lightK > .01; }
function irisDrop(I, kind, done) { if (I.st !== 'shut' && I.st !== 'idle') return false; I.kind = kind; I.onDone = done || null; I.st = 'warn'; I.t = 0; I.liftY = I.liftT = -I.depth - .1;
  const w = I.root.getWorldPosition(new THREE.Vector3());
  if (kind === 'barrel' && typeof addBarrel === 'function') { addBarrel(w.x, w.z, w.y - I.depth); const b = barrels[barrels.length - 1]; I.load = { b, off: .55 }; }
  else { const g = typeof lootCrate === 'function' ? lootCrate(w.x, w.y - I.depth, w.z) : new THREE.Mesh(new THREE.BoxGeometry(.9, .9, .9), ARMMAT); I.load = { g, off: .45 }; }
  try { if (typeof sfxBeep === 'function' && RARM.sfx) sfxBeep(1200, .05); } catch (e) {} return true; }
function irisLoadY(I, y) { const L = I.load; if (!L) return; const w = I.root.getWorldPosition(_iP); if (L.g) L.g.position.y = w.y + y + L.off; if (L.b) L.b.pos.y = w.y + y + L.off; }
function irisTick(I, dt) { I.t += dt; const S = I.st, lift0 = -I.depth - .1, up = .35;
  if (S === 'warn' && I.t > .7) { I.st = 'open'; I.t = 0; I.open(); }
  if (S === 'open' && I.ap > .97) { I.st = 'rise'; I.t = 0; I.liftT = up; armClunk(.7); }
  if (S === 'rise' && Math.abs(I.liftY - up) < .01) { I.st = 'hold'; I.t = 0; armClunk(.5); }
  if (S === 'hold' && I.t > .45) { I.st = 'clamp'; I.t = 0; I.apT = .17 / I.r * 1.1; }
  if (S === 'clamp' && Math.abs(I.ap - I.apT) < .02) { I.st = 'sink'; I.t = 0; I.liftT = lift0; I.fall = { y: up, v: 0 }; armClunk(.6); }
  if (S === 'sink') { const F = I.fall; if (F) { F.v -= 9.8 * dt; F.y += F.v * dt; const top = .075; if (F.y <= top) { F.y = top; if (F.v < -1) { armClunk(1); try { if (RARM.sfx && typeof sfxThud === 'function') sfxThud(); } catch (e) {} const w = I.root.getWorldPosition(new THREE.Vector3()); armSpark(w.setY(w.y + .1), 10, null, w.y); } F.v = 0; } irisLoadY(I, F.y); }
    if (I.t > .45) { I.apT = 0; I.lightT = 0; } if (I.t > 1.4) { I.st = 'shut'; irisLand(I); } }
  if (S === 'rise' || S === 'hold' || S === 'clamp' || S === 'warn' || S === 'open') irisLoadY(I, Math.max(I.liftY, lift0) );
  // the servos: aperture + light + lift
  const w = 9, z = .8; I.apV += (w * w * (I.apT - I.ap) - 2 * z * w * I.apV) * dt; I.ap = clamp(I.ap + I.apV * dt, 0, 1);
  I.lightK += (I.lightT - I.lightK) * (1 - Math.exp(-(I.lightT > I.lightK ? 4 : 2) * dt));
  const ly = I.liftT - I.liftY; I.liftY += clamp(ly, -dt * (S === 'sink' ? 4 : 1.9), dt * 1.9) ; I.lift.position.y = I.liftY;
  I.act += ((S !== 'shut' ? 1 : 0) - I.act) * (1 - Math.exp(-4 * dt)); const U = I.rimGm.userData.U; U.uT.value = RARM.t * (1 + I.act * 1.5); U.uAct.value = .35 + I.act * .65 + (S === 'warn' ? .6 * (Math.sin(I.t * 30) > 0) : 0); U.uOn.value = RARM.strips ? 1 : 0;
  I.spillM.uniforms.uK.value = I.lightK * (.6 + .4 * I.ap); I.spillM.uniforms.uT.value = RARM.t; irisPose(I); return Math.abs(I.apV) + Math.abs(ly) * 2; }
/* landed: the presentation becomes real loot (a 05g breakable crate, the barrel is already live) */
function irisLand(I) { const L = I.load; I.load = null; if (L && L.g && typeof PROPS !== 'undefined' && typeof STATIC !== 'undefined') { const p = L.g.position, y = p.y - .45;
    const st = { min: new THREE.Vector3(p.x - .45, y, p.z - .45), max: new THREE.Vector3(p.x + .45, y + .9, p.z + .45), m: null, surf: 'metal' }; STATIC.push(st);
    PROPS.push({ g: L.g, st, hp: 2, id: 'crate', alive: true, c: new THREE.Vector3(p.x, y + .45, p.z), home: p.clone(), test: 1 }); }
  if (I.onDone) try { I.onDone(I, L); } catch (e) {} }
RARM.iris = IRIS; IRIS.tick = dt => { let sp = 0; for (const I of IRIS.list) sp = Math.max(sp, irisTick(I, dt)); return sp; };
