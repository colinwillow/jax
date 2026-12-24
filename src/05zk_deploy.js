// ---------------------------------------------------------------- THE DEPLOYABLES WORKSHOP (his, Dec 17: "she crouches and quickly sets a device on the ground ... the device then
// UNFOLDS very articulately: a contraption expanding this way, something coming out of it, two things coming out of that, something folding round the whole thing"). Slice 1:
// the LOOK of the transforms (uses come later). Built on docs/DEPLOY_MOTION.md -- his rule "a scale-up is not a transform": NO piece ever changes size. Every device is a
// RIG: pivots (THREE.Group) in a hierarchy, each with keyframed channels (px py pz rx ry rz, ADDED to its rest pose), every track on its own start / length / ease (a 'back'
// ease = the overshoot + settle of a lock), + timed EVENTS (a clank / click / servo whirr per lock, sparks at the joint, steam) + LIGHT tracks (emissive strips that wake in
// a sequence along the device, after the part they sit on has locked). The packed form (T = 0) is a compact bevelled case whose REAL panels become the deployed shape;
// FOLD UP plays the same timeline backwards (a little faster). Real collision on the final shape (STATIC boxes while deployed).
//   TURRET TOWER: walls -> feet (+ extensions + claws), a 3-stage mast, the lid splits into side shields, gun pods swing forward, barrels telescope + spin up, a sensor flap.
//   HEALTH STATION: a bayonet lid, walls -> deck, corner fins swing round, a 2-stage column, an umbrella collar + 4 ribs, a ring of 8 segments slides out + turns, a cross flap.
//   SHIELD PYLON: a bayonet cap, the skirt splays into legs (the body lifts), a 3-stage mast, a fork of two prongs; two deployed pylons LINK: a beam runs tip to tip, then
//   the wall fills down from it (a hex shimmer you can walk through).
// Her PLANT (depPlantIK, after the clips, 10_update): the hard landing's kneel (07b HLAND: left foot forward, right knee down, chest over the knee) + BOTH hands carry the
// case down to the floor in front of her and work on it (alternating taps, clicks), then she rises and it deploys. She holds still while she plants.
// THE WORKSHOP: ?sb=workshop (DEV PLACES: DEPLOY WORKSHOP) -- a clean 60 m pad high in the sky, enemies off; a menu (touch: the bar at the top; pad: d-pad L/R pick,
// d-pad DOWN place, d-pad UP fold up): TURRET / HEALTH / PYLON, FOLD UP, SLOW (1x / .25x / .1x), REPLAY (the last one again), +ENEMY (one test robot). Debug: JAX.dep.
const DEP = { sb: /[?&]sb=workshop\b/.test(location.search), list: [], kinds: ['turret', 'health', 'pylon'], kind: 0, slow: 1, built: false, pad: null, plant: null, err: 0, ui: null, links: [], max: 8, foldK: 1.35 };
// ---- geometry: no clean box edges (a rounded rectangle extruded with a bevel), bevelled n-gon prisms for the round parts; made once per size
const DPG = new Map();
function dpRR(w, h, r) { const s = new THREE.Shape(), x = w / 2, y = h / 2; r = Math.min(r, x * .9, y * .9); s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y);
  s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y); return s; }
/* a bevelled box w x h x d, centred */
function dpBox(w, h, d, b) { b = b ?? Math.min(.03, Math.min(w, h, d) * .22); const k = 'b' + [w, h, d, b].map(v => v.toFixed(3)).join(); let g = DPG.get(k); if (g) return g;
  const sh = dpRR(Math.max(.002, w - 2 * b), Math.max(.002, h - 2 * b), Math.min(w, h) * .12); g = new THREE.ExtrudeGeometry(sh, { depth: Math.max(.001, d - 2 * b), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 1, curveSegments: 2 });
  g.translate(0, 0, -(d - 2 * b) / 2); g.computeVertexNormals(); DPG.set(k, g); return g; }
/* a bevelled n-gon prism (radius r, height h), its axis Y, its base at y = 0 */
function dpPrism(n, r, h, b) { b = b ?? Math.min(.02, r * .2, h * .2); const k = 'p' + [n, r, h, b].map(v => v.toFixed(3)).join(); let g = DPG.get(k); if (g) return g; const s = new THREE.Shape(), rr = r - b;
  for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2 + Math.PI / n; i ? s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  g = new THREE.ExtrudeGeometry(s, { depth: Math.max(.001, h - 2 * b), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 1 }); g.rotateX(-Math.PI / 2); g.translate(0, b, 0); g.computeVertexNormals(); DPG.set(k, g); return g; }
// ---- materials: the gunmetal shell (panel lines in the shader), a dark trim, a hazard accent; LIGHT strips (MeshBasic, toneMapped off, their colour = base x the track's level)
/* (Dec 18, Colin: "none of the things we built are self-illuminated, and they need better textures") every DPM material now wears his deck PLATING
   (textures/ground/plating.webp -- the city ground's own GTEX.plate: already loaded, no new texture) sampled TRIPLANAR in the piece's own space (attributes
   dpo / dpn = its build-time local position + normal, so a later merge does not move the pattern; dpPrep adds them), tinted by the material's colour
   (tk = how much of the plate's purple shows: 0 = its light / dark only), the old panel lines on top; then the heroes' SELF-LIGHT (01 glowPatch o.self)
   and the plate's cyan seams + any cyan / magenta paint lit by its keys. dpKeep(clone, src): a material clone keeps all that (three's clone drops it). */
const DPTX = { k: 1.6, mix: .85, self: .7, selfU: { get value() { return typeof ESLU !== 'undefined' ? ESLU.uELum.value * DPTX.self : .2; } } };
function dpPl(m, tk = .5, lines = .3) { if (m.userData.dpTex) return m; m.userData.dpTex = 1;
  m.onBeforeCompile = sh => { sh.uniforms.uDpT = { value: typeof GTEX !== 'undefined' ? GTEX.plate : null };
    sh.vertexShader = 'attribute vec3 dpo; attribute vec3 dpn; varying vec3 vDpO; varying vec3 vDpN;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vDpO = dpo; vDpN = dpn;');
    sh.fragmentShader = 'uniform sampler2D uDpT; varying vec3 vDpO; varying vec3 vDpN;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 f = abs(fract(vDpO * 7.5 + .5) - .5); float l = 1. - smoothstep(.0, .045, min(f.x, min(f.y, f.z))); diffuseColor.rgb *= 1. - l * ${lines.toFixed(2)};
        vec3 w = pow(abs(vDpN) + 1e-3, vec3(4.)); w /= (w.x + w.y + w.z); vec3 p = vDpO * ${DPTX.k.toFixed(2)};
        vec3 t = texture2D(uDpT, p.yz).rgb * w.x + texture2D(uDpT, p.xz).rgb * w.y + texture2D(uDpT, p.xy).rgb * w.z;
        { float cs = smoothstep(.08, .25, min(t.g, t.b) - t.r); t = mix(t, vec3(1., .28, .55) * max(t.g, t.b), cs); }   /* (the plate's cyan seams -> PINK: the good side's colour) */
        vec3 tl = vec3(dot(t, vec3(.3333))) * 3.4, tc = t * 2.7; diffuseColor.rgb *= mix(vec3(1.), mix(tl, tc, ${tk.toFixed(2)}), ${DPTX.mix.toFixed(2)}); }`); };
  { const ob = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { ob(sh, r); sh.uniforms.uDpSelf = DPTX.selfU; sh.fragmentShader = 'uniform float uDpSelf;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * uDpSelf;\n#include <opaque_fragment>'); }; }   /* (a bit more self-light than the enemies' share: ours read at night) */
  m.customProgramCacheKey = () => 'dpm2|' + tk + '|' + lines;
  if (typeof glowPatch === 'function') glowPatch(m, { self: 1, kC: 1.5, vC: .5, kM: 1.1, vM: .55 }); return m; }
function dpKeep(c, src) { c.onBeforeCompile = src.onBeforeCompile; c.customProgramCacheKey = src.customProgramCacheKey; return c; }
/* the attributes the plating reads: a mesh's own position / normal (shared buffers, no copy) */
function dpPrep(root) { root.traverse(o => { if (!o.isMesh || !o.material || !o.material.userData || !o.material.userData.dpTex) return; const g = o.geometry; if (!g || g.attributes.dpo) return;
  if (!g.attributes.normal) g.computeVertexNormals(); g.setAttribute('dpo', g.attributes.position); g.setAttribute('dpn', g.attributes.normal); }); }
const DPM = (() => { const pl = dpPl;
  return { shell: pl(new THREE.MeshStandardMaterial({ color: 0x8a8498, roughness: .45, metalness: .4 }), .55), trim: pl(new THREE.MeshStandardMaterial({ color: 0x3a3644, roughness: .55, metalness: .45 }), .5, .15),
    acc: pl(new THREE.MeshStandardMaterial({ color: 0xc98a2c, roughness: .45, metalness: .45 }), 0), pink: pl(new THREE.MeshStandardMaterial({ color: 0x8a3a6e, roughness: .45, metalness: .5 }), .2),
    steel: pl(new THREE.MeshStandardMaterial({ color: 0x8f8a99, roughness: .3, metalness: .85 }), .15, .1), glass: new THREE.MeshStandardMaterial({ color: 0x0b1620, roughness: .15, metalness: .7 }) }; })();
/* (Dec 18, Colin's colour rule: ENEMIES are CYAN, the GOOD side is PINK) our machines' 'cyan' light strips now burn PINK-RED (the key keeps its name: every rig
   reads DPL.cyan); DPL.ice = the old cyan, for a small detail only */
const DPL = { ice: [.35, 1.9, 2.4], cyan: [2.7, .5, 1.05], pink: [2.4, .45, 1.7], amber: [2.6, 1.2, .3], green: [.5, 2.5, .9], red: [2.8, .35, .3] };
// ---- the rig
function dpRig(kind) { const R = { kind, root: new THREE.Group(), nodes: [], tracks: [], evs: [], lights: [], solids: [], T: 1, t: 0, st: 'packed', dir: 0, after: null, tip: null, hold: 0 }; R.root.userData.dp = R; return R; }
/* a pivot under p at (x, y, z), turned (rx, ry, rz): its rest pose is kept (the tracks add to it) */
function dpN(R, p, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { const n = new THREE.Group(); n.position.set(x, y, z); n.rotation.set(rx, ry, rz); p.add(n); n.userData.b = { p: n.position.clone(), r: n.rotation.clone() }; R.nodes.push(n); return n; }
function dpM(p, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; m.receiveShadow = true; p.add(m); return m; }
/* a LIGHT strip: its own material (so it can wake on its own beat), dark until its track lights it */
function dpLight(R, p, w, h, d, col, x, y, z, t0, rx = 0, ry = 0, rz = 0) { const mat = new THREE.MeshBasicMaterial({ color: 0x000000, toneMapped: false }), m = new THREE.Mesh(dpBox(w, h, d, Math.min(w, h, d) * .3), mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); p.add(m);
  R.lights.push({ mat, c: new THREE.Color(...col), t0, d: .18, dark: new THREE.Color(col[0] * .03, col[1] * .03, col[2] * .03) }); return m; }
const DPE = { lin: u => u, io: u => u * u * (3 - 2 * u), out: u => 1 - (1 - u) ** 3, in: u => u * u * u,
  back: u => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * (u - 1) ** 3 + c1 * (u - 1) ** 2; },   /* the overshoot + settle of a lock */
  heavy: u => { const c1 = 1.1, c3 = c1 + 1, v = u * u * (3 - 2 * u) * .25 + u * .75; return 1 + c3 * (v - 1) ** 3 + c1 * (v - 1) ** 2; } };   /* a heavy member: slower out, a short settle */
/* a track: node n, channel ch, from a to b over [t0, t0 + d]; lock = a sound at its end ('clank' / 'click' / 'hiss' / null) with sparks at the joint */
function dpT(R, n, ch, a, b, t0, d, e = 'back', lock = null) { R.tracks.push({ n, ch, a, b, t0, d, e: DPE[e] || DPE.back }); R.T = Math.max(R.T, t0 + d); if (lock) R.evs.push({ t: t0 + d * .92, k: lock, n }); }
function dpEv(R, t, k, n = null, x = null) { R.evs.push({ t, k, n, x }); R.T = Math.max(R.T, t); }
const _dpV = new THREE.Vector3(), _dpW = new THREE.Vector3();
function dpPose(R, T) { for (const n of R.nodes) { const b = n.userData.b; n.position.copy(b.p); n.rotation.copy(b.r); }
  for (const k of R.tracks) { const u = Math.max(0, Math.min(1, (T - k.t0) / k.d)), v = k.a + (k.b - k.a) * k.e(u), n = k.n;
    switch (k.ch) { case 'px': n.position.x += v; break; case 'py': n.position.y += v; break; case 'pz': n.position.z += v; break; case 'rx': n.rotation.x += v; break; case 'ry': n.rotation.y += v; break; case 'rz': n.rotation.z += v; break; } }
  for (const L of R.lights) { const u = (T - L.t0) / L.d; if (u <= 0) { L.mat.color.copy(L.dark); continue; } const f = u < 1 ? (Math.sin(u * 37) > -.2 ? u : u * .2) : 1; L.mat.color.copy(L.dark).lerp(L.c, f); }   /* a flicker as it wakes */
  if (R.onPose) R.onPose(R, T); R.root.updateMatrixWorld(true); }
// ---- the FX of a beat (sound + a little FX at the joint)
function dpSnd(k, p = 1) { try { if (k === 'clank') { sfxSet('clang', .3, .8 * p, .95 * p); } else if (k === 'click') { sfxSet('ui', .22, 1.5 * p, 1.75 * p); } else if (k === 'servo') { if (typeof hbSfx === 'function') hbSfx('whirr', .22, .9 * p, 1.05 * p); else sfxSet('ui', .12, .6 * p, .7 * p); }
  else if (k === 'servoDn') { if (typeof hbSfx === 'function') hbSfx('whirrDn', .2, .9 * p, 1.05 * p); } else if (k === 'hiss') { sfxSet('whoosh', .22, .45, .55); } else if (k === 'spin') { sfxSet('whoosh', .25, 1.3 * p, 1.5 * p); }
  else if (k === 'latch') { sfxSet('ui', .3, 2.1, 2.3); sfxSet('clang', .15, 1.8, 2); } else if (k === 'thunk') { sfxSet('land', .45, .8, .9); sfxSet('clang', .22, .55, .62); } else if (k === 'wake') { sfxSet('powerup', .25, 1.2 * p, 1.3 * p); } } catch (e) {} }
function dpFx(R, e, rev) { const pitch = (.9 + .35 * (e.t / R.T)) * (R.pk || 1),   /* (a bigger machine = heavier clanks, a deeper servo) */ p = e.n ? e.n.getWorldPosition(_dpV) : R.root.getWorldPosition(_dpV).setY(R.root.position.y + .2), k = e.k;
  if (e.x) { try { e.x(R, rev); } catch (er) {} }
  if (k === 'clank' || k === 'click' || k === 'latch' || k === 'thunk') { dpSnd(k, pitch); const n = k === 'clank' ? 6 : k === 'thunk' ? 0 : 3; for (let q = 0; q < n; q++) { try { spark(p, _dpW.set(rand(-1.6, 1.6), rand(.4, 2.2), rand(-1.6, 1.6)), rand(.1, .22), rand(.04, .08), q, [2.4, 1.3, .5], { drag: 4 }); } catch (er) {} } }
  if (k === 'clank' || k === 'thunk') for (let q = 0; q < (k === 'thunk' ? 8 : 2); q++) { try { puff(p.clone().add(_dpW.set(rand(-.15, .15), 0, rand(-.15, .15))), _dpW.set(rand(-.6, .6), rand(.05, .4), rand(-.6, .6)), rand(.4, .7), .08, .3, 0xc8c0cc, 0x5a5262, false, .35, 2.5); } catch (er) {} }
  if (k === 'hiss') { dpSnd('hiss'); for (let q = 0; q < 7; q++) { try { puff(p.clone(), _dpW.set(rand(-.5, .5), rand(.6, 1.4), rand(-.5, .5)), rand(.5, .9), .06, .4, 0xffffff, 0xb8c0cc, false, .45, 1.5, .4); } catch (er) {} } }
  if (k === 'servo' || k === 'servoDn' || k === 'spin' || k === 'wake') dpSnd(rev && k === 'servo' ? 'servoDn' : k, pitch); }
// ===================================================================== THE TURRET TOWER (~3.6 s)
function dpTurret() { const R = dpRig('turret'), r = R.root, S = DPM.shell, A = DPM.acc, Tm = DPM.trim, W = .66, H = .58;
  dpM(r, dpBox(W, .08, W), Tm, 0, .04, 0);   /* the tray */
  for (let i = 0; i < 4; i++) { const yaw = i * Math.PI / 2, side = dpN(R, r, 0, 0, 0, 0, yaw, 0), hinge = dpN(R, side, 0, .03, W / 2 - .03);   /* each wall hinged at the tray's outer bottom edge */
    const wall = dpM(hinge, dpBox(W - .04, H, .05), i % 2 ? S : A, 0, H / 2, -.025); dpM(hinge, dpBox(.2, .06, .03), Tm, 0, H * .72, .005);   /* a grip */
    dpLight(R, hinge, .32, .025, .02, DPL.amber, 0, H * .3, .004, 2.9 + i * .05);
    dpT(R, hinge, 'rx', 0, Math.PI / 2, .3 + i * .07, .42, 'heavy', 'clank');   /* the walls fall open, one, two, three, four */
    const ext = dpN(R, hinge, 0, H - .01, -.05, Math.PI, 0, 0); dpM(ext, dpBox(W - .14, .24, .04), S, 0, .12, .02); dpLight(R, ext, .26, .022, .02, DPL.cyan, 0, .16, .042, 3.0 + i * .05);   /* the foot extension, folded back inside the wall */
    dpT(R, ext, 'rx', 0, -Math.PI, .72 + i * .06, .38, 'back', 'click');
    const claw = dpN(R, ext, 0, .24, .02, 0, 0, 0); dpM(claw, dpBox(.16, .08, .05), Tm, 0, .03, -.01); dpT(R, claw, 'rx', 0, .55, 1.02 + i * .04, .2, 'back', 'clank'); }   /* the claw bites the floor */
  const m1 = dpN(R, r, 0, .08, 0), m2 = dpN(R, m1, 0, 0, 0), m3 = dpN(R, m2, 0, 0, 0);   /* the MAST: three nested octagon sections */
  dpM(r, dpPrism(8, .168, .29), Tm, 0, .07, 0); dpM(r, dpPrism(8, .178, .04), S, 0, .33, 0);   /* (Colin: the head 'floats off its base') a fixed COLLAR on the tray: the raised mast seats in it, no gap */
  dpM(m1, dpPrism(8, .15, .3), S, 0, 0, 0); dpM(m1, dpPrism(8, .158, .04), Tm, 0, .27, 0); dpLight(R, m1, .03, .2, .02, DPL.cyan, 0, .06, .148, 3.08);
  dpM(m2, dpPrism(8, .12, .3), A, 0, .02, 0); dpM(m2, dpPrism(8, .128, .04), Tm, 0, .28, 0); dpLight(R, m2, .025, .18, .02, DPL.cyan, 0, .08, .118, 3.14);
  dpM(m3, dpPrism(8, .095, .3), S, 0, .04, 0); dpLight(R, m3, .022, .16, .02, DPL.cyan, 0, .1, .093, 3.2);
  dpT(R, m1, 'py', 0, .27, 1.1, .4, 'heavy', 'clank'); dpT(R, m2, 'py', 0, .27, 1.36, .38, 'heavy', 'clank'); dpT(R, m3, 'py', 0, .27, 1.6, .36, 'heavy', 'clank'); dpEv(R, 1.98, 'hiss', m2);
  const head = dpN(R, m3, 0, .34, 0); R.head = head; R.tips = []; dpM(head, dpBox(.3, .15, .34), Tm, 0, .075, 0); dpM(head, dpBox(.22, .05, .26), S, 0, .17, -.02);   /* the HEAD (packed: its top is the case's lid) */
  const lid = []; for (const s of [-1, 1]) { const sl = dpN(R, head, 0, .225, 0), hg = dpN(R, sl, s * .15, 0, 0); dpM(hg, dpBox(.3, .04, .62), S, -s * .15, 0, 0); dpM(hg, dpBox(.12, .02, .5), A, -s * .12, .025, 0);
    dpLight(R, hg, .02, .03, .4, DPL.pink, -s * .26, .025, 0, 3.25); lid.push(hg);
    dpT(R, sl, 'py', 0, .025, .15, .12, 'out', s > 0 ? 'latch' : null); dpT(R, sl, 'px', 0, s * .07, 1.95, .25, 'back', 'click'); dpT(R, hg, 'rz', 0, s * Math.PI / 2, 2.08, .36, 'back', 'clank'); }   /* the LID splits: slides out, swings up into side shields */
  for (const s of [-1, 1]) { const pod = dpN(R, head, s * .2, .09, .02, Math.PI / 2, 0, 0); dpM(pod, dpBox(.1, .11, .3), S, 0, 0, .08); dpM(pod, dpBox(.11, .03, .16), A, 0, .06, .02);   /* a GUN POD: packed hanging down beside the mast */
    dpT(R, pod, 'rx', 0, -Math.PI / 2, 2.2 + (s > 0 ? .07 : 0), .34, 'back', 'clank');
    const brl = dpN(R, pod, 0, 0, .1), spin = dpN(R, brl, 0, 0, 0); R.tips.push(spin); for (let q = 0; q < 3; q++) { const a = q / 3 * Math.PI * 2; const b = dpM(spin, dpPrism(6, .018, .3), DPM.steel, Math.cos(a) * .028, Math.sin(a) * .028, 0); b.rotation.x = Math.PI / 2; }
    dpLight(R, spin, .07, .07, .015, DPL.red, 0, 0, .31, 3.45);
    dpT(R, brl, 'pz', 0, .2, 2.5 + (s > 0 ? .06 : 0), .26, 'back', 'click'); dpT(R, spin, 'rz', 0, Math.PI * 4, 2.75, .7, 'io'); }   /* barrels telescope out, then SPIN UP */
  dpEv(R, 2.74, 'spin', head);
  const flap = dpN(R, head, 0, .198, -.16); dpM(flap, dpBox(.18, .02, .14), A, 0, .01, .07); dpLight(R, flap, .12, .012, .02, DPL.green, 0, .022, .11, 3.35); dpT(R, flap, 'rx', 0, -1.25, 2.62, .3, 'back', 'click');   /* a SENSOR flap */
  const ant = dpN(R, flap, .06, .02, .02), ant2 = dpN(R, ant, 0, 0, 0); dpM(ant, dpPrism(6, .01, .14), DPM.steel); dpM(ant2, dpPrism(6, .007, .14), DPM.steel, 0, .02, 0); dpT(R, ant2, 'py', 0, .11, 2.86, .2, 'back');
  dpT(R, head, 'ry', 0, .9, 2.3, .3, 'io'); dpT(R, head, 'ry', 0, -1.5, 2.6, .42, 'io'); dpT(R, head, 'ry', 0, .6, 3.02, .32, 'back');   /* the sweep: look left, right, home */
  dpEv(R, 0, 'latch'); dpEv(R, .28, 'servo'); dpEv(R, 1.08, 'servo', m1); dpEv(R, 2.25, 'servo', head); dpEv(R, 2.9, 'wake'); dpEv(R, 3.5, 'hiss', head);
  R.solid = [{ o: r, x: W / 2 + .12, y0: 0, y1: .1 }, { o: m1, x: .16, y0: 0, y1: 1.4 }]; R.T = Math.max(R.T, 3.6); return R; }
// ===================================================================== THE HEALTH STATION (~3.4 s)
function dpHealth() { const R = dpRig('health'), r = R.root, S = DPM.shell, A = DPM.pink, Tm = DPM.trim, W = .6, H = .34;
  dpM(r, dpBox(W, .08, W), Tm, 0, .04, 0);
  for (let i = 0; i < 4; i++) { const side = dpN(R, r, 0, 0, 0, 0, i * Math.PI / 2, 0), hinge = dpN(R, side, 0, .06, W / 2 - .03); dpM(hinge, dpBox(W - .04, H, .05), i % 2 ? A : S, 0, H / 2, -.025);
    if (!i) R.front = hinge; dpLight(R, hinge, .04, H * .6, .02, DPL.green, 0, H * .5, .004, 2.55 + i * .06); dpT(R, hinge, 'rx', 0, Math.PI / 2, .34 + i * .06, .4, 'heavy', 'clank');
    const cx = [1, -1, -1, 1][i] * (W / 2 - .07), cz = [1, 1, -1, -1][i] * (W / 2 - .07), fin = dpN(R, r, cx, .09, cz, 0, Math.atan2(-cx, -cz), 0);   /* a CORNER FIN, tucked inward along the diagonal */
    dpM(fin, dpBox(.05, .04, .3), S, 0, 0, .15); dpLight(R, fin, .02, .015, .2, DPL.green, 0, .025, .16, 2.75 + i * .06); dpT(R, fin, 'ry', 0, Math.PI, .72 + i * .07, .42, 'back', 'click'); }
  const c1 = dpN(R, r, 0, .08, 0), c2 = dpN(R, c1, 0, 0, 0); dpM(c1, dpPrism(8, .11, .3), S); dpM(c2, dpPrism(8, .085, .3), A, 0, .02, 0); dpM(c1, dpPrism(8, .118, .03), Tm, 0, .28, 0);
  dpT(R, c1, 'py', 0, .28, 1.05, .4, 'heavy', 'clank'); dpT(R, c2, 'py', 0, .28, 1.3, .38, 'heavy', 'clank'); dpEv(R, 1.7, 'hiss', c1);
  const cap = dpN(R, c2, 0, .33, 0); dpM(cap, dpPrism(8, .14, .06), Tm); dpM(cap, dpPrism(8, .1, .04), S, 0, .06, 0); dpT(R, cap, 'ry', 0, Math.PI / 4, .1, .2, 'back', 'latch'); dpT(R, cap, 'py', 0, .02, .2, .1, 'out');   /* the bayonet lid */
  const col = dpN(R, c2, 0, .06, 0); dpM(col, dpPrism(8, .105, .05), Tm); dpT(R, col, 'py', 0, .2, 1.52, .4, 'back', 'click');   /* the umbrella COLLAR slides up the column */
  for (let i = 0; i < 4; i++) { const yaw = i * Math.PI / 2 + Math.PI / 4, arm = dpN(R, col, Math.sin(yaw) * .1, .03, Math.cos(yaw) * .1, 0, yaw, 0), rib = dpN(R, arm, 0, 0, 0, -Math.PI / 2, 0, 0);   /* a RIB, packed standing up beside the column */
    dpM(rib, dpBox(.04, .03, .19), S, 0, 0, .095); const tip = dpN(R, rib, 0, 0, .19, 0, 0, 0); dpM(tip, dpBox(.09, .035, .05), A, 0, 0, .02); dpLight(R, tip, .07, .012, .02, DPL.green, 0, .02, .03, 2.95 + i * .05);
    dpT(R, rib, 'rx', 0, 1.2, 1.78 + i * .06, .42, 'back', 'clank'); dpT(R, tip, 'rx', 0, -.6, 2.12 + i * .05, .22, 'back', 'click'); }   /* the ribs swing up + out, the emitter tips flip level */
  const ring = dpN(R, c2, 0, .2, 0); R.spin = ring;   /* a RING of 8 segments: packed against the column, they slide out radially, then it turns */
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, seg = dpN(R, ring, 0, 0, 0, 0, a, 0), sl = dpN(R, seg, 0, 0, .1); dpM(sl, dpBox(.17, .04, .045), i % 2 ? S : Tm, 0, 0, 0);
    dpLight(R, sl, .1, .012, .02, DPL.cyan, 0, .022, .015, 3.0 + i * .035); dpT(R, sl, 'pz', 0, .26, 2.0 + i * .03, .32, 'back', i % 2 ? 'click' : null); }
  dpT(R, ring, 'ry', 0, Math.PI / 4, 2.5, .6, 'io'); dpEv(R, 2.5, 'spin', ring);
  const flap = dpN(R, R.front, 0, H * .32, -.065, 0, 0, 0);   /* the CROSS flap, lying on the front wall's inner face (the deck once it is down): it stands up */
  dpM(flap, dpBox(.22, .2, .025), Tm, 0, .1, 0); const cr = dpN(R, flap, 0, .1, .016); dpLight(R, cr, .16, .045, .02, DPL.green, 0, 0, 0, 3.2); dpLight(R, cr, .045, .16, .02, DPL.green, 0, 0, 0, 3.2);
  dpT(R, flap, 'rx', 0, -1.3, 2.3, .36, 'back', 'clank');
  dpEv(R, 0, 'latch'); dpEv(R, .3, 'servo'); dpEv(R, 1.0, 'servo', c1); dpEv(R, 1.75, 'servo', col); dpEv(R, 2.6, 'wake'); dpEv(R, 3.3, 'hiss', c2);
  R.solid = [{ o: r, x: W / 2 + .1, y0: 0, y1: .1 }, { o: c1, x: .12, y0: 0, y1: 1.0 }]; R.T = Math.max(R.T, 3.4); return R; }
// ===================================================================== THE SHIELD PYLON (~2.9 s)
function dpPylon() { const R = dpRig('pylon'), r = R.root, S = DPM.shell, A = DPM.acc, Tm = DPM.trim, W = .36, H = .5;
  const body = dpN(R, r, 0, 0, 0); dpM(body, dpBox(W - .06, .1, W - .06), Tm, 0, .07, 0);
  for (let i = 0; i < 4; i++) { const side = dpN(R, body, 0, 0, 0, 0, i * Math.PI / 2, 0), hinge = dpN(R, side, 0, H, W / 2 - .03); dpM(hinge, dpBox(W - .03, H - .02, .045), i % 2 ? S : A, 0, -H / 2, 0);   /* the SKIRT, hinged at the top */
    const foot = dpN(R, hinge, 0, -H + .02, 0); dpM(foot, dpBox(.14, .04, .1), Tm, 0, 0, .02); dpLight(R, hinge, .02, .2, .02, DPL.cyan, 0, -H * .45, .025, 2.4 + i * .04);
    dpT(R, hinge, 'rx', 0, .62, .32 + i * .06, .42, 'heavy', 'clank'); dpT(R, foot, 'rx', 0, -.62, .32 + i * .06, .42, 'heavy'); }
  dpT(R, body, 'py', 0, .09, .32, .5, 'heavy');   /* the legs lift the body as they splay */
  const m1 = dpN(R, body, 0, .1, 0), m2 = dpN(R, m1, 0, 0, 0), m3 = dpN(R, m2, 0, 0, 0);
  dpM(m1, dpPrism(8, .11, .38), S); dpM(m1, dpPrism(8, .118, .03), Tm, 0, .35, 0); dpM(m2, dpPrism(8, .085, .38), A, 0, .02, 0); dpM(m2, dpPrism(8, .092, .03), Tm, 0, .37, 0); dpM(m3, dpPrism(8, .062, .38), S, 0, .04, 0);
  for (const [n, rr, t] of [[m1, .108, 2.45], [m2, .083, 2.52], [m3, .06, 2.6]]) dpLight(R, n, .02, .26, .02, DPL.cyan, 0, .18, rr, t);
  dpT(R, m1, 'py', 0, .35, .75, .38, 'heavy', 'clank'); dpT(R, m2, 'py', 0, .35, 1.0, .36, 'heavy', 'clank'); dpT(R, m3, 'py', 0, .35, 1.24, .34, 'heavy', 'clank'); dpEv(R, 1.62, 'hiss', m2);
  const cap = dpN(R, m3, 0, .42, 0); dpM(cap, dpPrism(8, .1, .06), Tm); dpT(R, cap, 'ry', 0, Math.PI / 4, .1, .2, 'back', 'latch'); dpT(R, cap, 'py', 0, .02, .2, .1, 'out');
  const tips = []; for (const s of [-1, 1]) { const pr = dpN(R, cap, s * .125, .02, 0, 0, 0, s * Math.PI); dpM(pr, dpBox(.045, .36, .05), s > 0 ? A : S, 0, .18, 0); const tp = dpN(R, pr, 0, .36, 0); dpM(tp, dpBox(.08, .05, .07), Tm, 0, 0, 0);
    dpLight(R, tp, .05, .02, .075, DPL.cyan, 0, .03, 0, 2.7); tips.push(tp); dpT(R, pr, 'rz', 0, s * (Math.PI - .43), 1.55 + (s > 0 ? .06 : 0), .42, 'back', 'clank'); }   /* the FORK: two prongs swing up from along the mast */
  const ring = dpN(R, m2, 0, .2, 0); for (let i = 0; i < 3; i++) { const seg = dpN(R, ring, 0, 0, 0, 0, i / 3 * Math.PI * 2, 0), sl = dpN(R, seg, 0, 0, .06); dpM(sl, dpBox(.12, .035, .04), Tm); dpT(R, sl, 'pz', 0, .1, 1.95 + i * .05, .28, 'back', 'click'); }
  dpT(R, ring, 'ry', 0, Math.PI * 2 / 3, 2.25, .5, 'io'); dpEv(R, 2.25, 'spin', ring);
  dpEv(R, 0, 'latch'); dpEv(R, .3, 'servo'); dpEv(R, .72, 'servo', m1); dpEv(R, 1.5, 'servo', cap); dpEv(R, 2.4, 'wake');
  R.tips = tips; R.solid = [{ o: r, x: .28, y0: 0, y1: .15 }, { o: m1, x: .12, y0: 0, y1: 1.5 }]; R.T = Math.max(R.T, 2.9); return R; }
const DPMAKE = { turret: dpTurret, health: dpHealth, pylon: dpPylon };
// ---- a device in the world: its own state (packed / deploying / up / folding), its clock (slow-mo), its colliders
function dpSpawn(kind, x, y, z, yaw) { const R = DPMAKE[kind](); dpPrep(R.root); R.root.position.set(x, y, z); R.root.rotation.y = yaw; scene.add(R.root); R.t = 0; dpPose(R, 0); DEP.list.push(R);
  while (DEP.list.length > DEP.max) dpRemove(DEP.list[0]); return R; }
function dpRemove(R) { dpSolidOff(R); scene.remove(R.root); const i = DEP.list.indexOf(R); if (i >= 0) DEP.list.splice(i, 1); dpLinkCheck(); }
function dpDeploy(R) { if (R.st === 'deploy' || R.st === 'up') return; dpSolidOff(R); R.st = 'deploy'; R.dir = 1; }
function dpFold(R) { if (R.st === 'packed' || R.st === 'fold') return; dpSolidOff(R); R.st = 'fold'; R.dir = -1; dpLinkCheck(); }
function dpSolidOn(R) { if (R.sb) return; R.sb = []; R.root.updateMatrixWorld(true);
  for (const s of R.solid || []) { const c = s.o.getWorldPosition(new THREE.Vector3()), b = R.root.position.y; const sb = { min: new THREE.Vector3(c.x - s.x, b + s.y0, c.z - s.x), max: new THREE.Vector3(c.x + s.x, b + s.y1, c.z + s.x), m: null, surf: 'metal', dep: R }; STATIC.push(sb); R.sb.push(sb); } }
function dpSolidOff(R) { if (!R.sb) return; for (const sb of R.sb) { const i = STATIC.indexOf(sb); if (i >= 0) STATIC.splice(i, 1); } R.sb = null; }
function dpTick(R, dt) { const sp = (DEP.slow || 1) * (R.dir < 0 ? DEP.foldK : 1); if (R.st === 'deploy' || R.st === 'fold') { const t0 = R.t; R.t = Math.max(0, Math.min(R.T, R.t + R.dir * dt * sp));
    for (const e of R.evs) if (R.dir > 0 ? (e.t > t0 && e.t <= R.t) || (t0 === 0 && e.t === 0 && R.t > 0 && !R.ev0) : (e.t <= t0 && e.t > R.t)) dpFx(R, e, R.dir < 0);
    if (R.dir > 0 && t0 === 0) R.ev0 = 1; if (R.pin != null) R.t = R.pin; dpPose(R, R.t);
    if (R.dir > 0 && R.t >= R.T) { R.st = 'up'; dpSolidOn(R); dpLinkCheck(); } else if (R.dir < 0 && R.t <= 0) { R.st = 'packed'; R.ev0 = 0; dpSnd('thunk'); } }
  else if (R.st === 'up') { if (R.kind === 'health' && R.spin) R.spin.rotation.y += dt * .6 * (DEP.slow || 1); if (R.kind === 'turret') { /* idle: the head breathes a little */ } } }
// ---- THE PYLON LINK: two deployed pylons within DEP.linkR m -> a beam runs from one fork to the other, then the wall fills down from it (walk-through)
DEP.linkR = 14;
const DPWALL = { mat: null };
function dpWallMat() { if (DPWALL.mat) return DPWALL.mat.clone(); DPWALL.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false,
    uniforms: { uFill: { value: 0 }, uT: { value: 0 }, uA: { value: 1 }, uC: { value: 0 } /* 0 whole .. 1 about to fall: cells crack, then drop out */, uS: { value: new THREE.Vector2(10, 3) } /* its size in m */, uK: { value: new THREE.Color(.25, 1.2, 1.9) } },
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float uFill, uT, uA, uC; uniform vec3 uK; uniform vec2 uS; varying vec2 vU; vec2 hid;
      float hexd(vec2 p){ vec2 a = mod(p, vec2(1., 1.732)) - vec2(.5, .866), b = mod(p - vec2(.5, .866), vec2(1., 1.732)) - vec2(.5, .866); vec2 g = dot(a, a) < dot(b, b) ? a : b; hid = p - g; vec2 q = abs(g); return max(q.x * .5 + q.y * .866, q.x); }
      void main(){ float top = 1. - vU.y; if (top > uFill) discard; vec2 p = vU * uS * 1.7; float h = hexd(p), aa = fwidth(h) * 1.2, edge = smoothstep(.465 - aa, .475 + aa, h) * clamp(.06 / (aa + .02), .35, 1.);
        float front = smoothstep(uFill - .08, uFill, top), scan = .5 + .5 * sin(vU.y * 60. - uT * 7.), fade = smoothstep(0., .08, vU.x) * smoothstep(0., .08, 1. - vU.x);
        float rn = fract(sin(dot(floor(hid * 4. + .5), vec2(12.99, 78.23))) * 43758.5), hot = 0.; if (uC > 0.) { if (rn < uC * .5) discard; hot = step(rn, uC * .95) * (.45 + .55 * step(.35, fract(uT * (1.5 + rn * 3.) + rn * 9.))); }
        vec3 c = mix(uK, vec3(2.2, 1.5, .8), hot * .65) * (edge * .8 + .1 + scan * .08 + .35 * smoothstep(.86, 1., vU.y) + .35 * smoothstep(.12, 0., vU.y)) + vec3(1.6, .6, 1.8) * front * 1.4; gl_FragColor = vec4(c * fade * uA * (.2 + .42 * edge + hot * .25), 1.); }` }); return DPWALL.mat.clone(); }
const dpNear = R => !R.sd || camera.position.distanceTo(R.root.position) < 30; /* (a rival's makes no sound from afar) */
function dpLinkCheck() { const up = DEP.list.filter(R => R.kind === 'pylon' && R.st === 'up');
  for (const L of DEP.links.slice()) if (!up.includes(L.a) || !up.includes(L.b)) { L.dying = true; }
  for (let i = 0; i < up.length; i++) for (let j = i + 1; j < up.length; j++) { const a = up[i], b = up[j]; if ((a.sd || 0) !== (b.sd || 0)) continue; /* (a rival's never joins hers) */ if (DEP.links.some(L => !L.dying && ((L.a === a && L.b === b) || (L.a === b && L.b === a)))) continue;
    if (a.root.position.distanceTo(b.root.position) > DEP.linkR || DEP.links.some(L => !L.dying && (L.a === a || L.b === a || L.a === b || L.b === b))) continue;
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, 1, 6, 1, true).translate(0, .5, 0).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(.5, 2.2, 2.8), toneMapped: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(.5, .5, 0), dpWallMat()); scene.add(beam, wall); DEP.links.push({ a, b, beam, wall, t: 0, dying: false }); if (dpNear(a)) dpSnd('wake', 1.3); } }
function dpLinkTick(dt) { for (const L of DEP.links.slice()) { const sp = DEP.slow || 1; if (L.dying) L.t = Math.min(L.t, 1.25); /* (however long it has stood) */ L.t += (L.dying ? -1.6 : 1) * dt * sp;
    const A = L.a.tips[0].getWorldPosition(new THREE.Vector3()).lerp(L.a.tips[1].getWorldPosition(new THREE.Vector3()), .5), B = L.b.tips[0].getWorldPosition(new THREE.Vector3()).lerp(L.b.tips[1].getWorldPosition(new THREE.Vector3()), .5);
    const d = A.distanceTo(B), run = Math.max(0, Math.min(1, L.t / .55)), fill = Math.max(0, Math.min(1, (L.t - .55) / .7));   /* the beam RUNS from a to b, then the wall FILLS down from it */
    L.beam.position.copy(A); L.beam.lookAt(B); L.beam.scale.set(1, 1, Math.max(.001, d * run)); L.beam.visible = run > 0;
    const g = Math.min(L.a.root.position.y, L.b.root.position.y), h = Math.max(.1, Math.min(A.y, B.y) - g); L.wall.position.set(A.x, g, A.z); L.wall.rotation.set(0, Math.atan2(-(B.z - A.z), B.x - A.x), 0); L.wall.scale.set(d, h, 1); L.wall.material.uniforms.uS.value.set(d, h);
    const U = L.wall.material.uniforms; U.uFill.value = fill; U.uT.value += dt; U.uA.value = .8 + .2 * Math.sin(U.uT.value * 9) * (fill < 1 ? 1 : .25); L.wall.visible = fill > 0;
    if (L.t > .55 && !L.hum) { L.hum = 1; if (dpNear(L.a)) { dpSnd('hiss'); dpSnd('wake', 1.5); } }
    if (L.dying && L.t <= 0) { scene.remove(L.beam, L.wall); DEP.links.splice(DEP.links.indexOf(L), 1); } } }
// ===================================================================== HER PLANT: kneel, carry the case down, work on it, rise (then it deploys)
const DPP = { dur: 1.15, inT: .2, carry: [.16, .46], work: [.46, .86], outT: .28, dist: .62, hoff: .14 };
function depPlace(kind) { const P = player; if (!P || DEP.plant || !P.grounded || selecting) return false; const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), x = P.pos.x + fx * DPP.dist, z = P.pos.z + fz * DPP.dist;
  let gy = P.pos.y; try { const f = floorBelow(x, z, P.pos.y + .6); if (Math.abs(f - P.pos.y) < .6) gy = f; } catch (e) {}
  const R = dpSpawn(kind, x, gy, z, P.yaw); R.st = 'carried'; DEP.plant = { R, t: 0, at: P.pos.clone(), yaw: P.yaw, gy, x, z, clk: 0 }; dpSnd('click', .8); return true; }
function depPlantTick(dt) { const D = DEP.plant; if (!D) return; const P = player, sp = DEP.slow || 1; D.t += dt * sp; if (DEP.plantPin != null) D.t = DEP.plantPin;
  P.pos.x = D.at.x; P.pos.z = D.at.z; P.vel.x = P.vel.z = 0; P.yaw = D.yaw;   /* she holds still while she plants */
  const R = D.R, u = Math.max(0, Math.min(1, (D.t - DPP.carry[0]) / (DPP.carry[1] - DPP.carry[0]))), e = u * u * (3 - 2 * u);   /* the case comes down from her hands to the floor (moved, never grown) */
  R.root.position.set(D.x, D.gy + .5 * (1 - e) + Math.sin(e * Math.PI) * .04, D.z); R.root.rotation.set((1 - e) * .25, D.yaw, 0); R.root.updateMatrixWorld(true); R.root.visible = D.t >= DPP.carry[0];
  if (u >= 1 && !D.down) { D.down = 1; dpSnd('thunk'); dpFx(R, { t: 0, k: 'thunk', n: null }, false); }
  const w = [.54, .63, .71, .8]; while (D.clk < w.length && D.t >= w[D.clk]) { dpSnd('click', 1 + D.clk * .1); try { const h = R.root.position.clone(); h.y += .4; for (let q = 0; q < 3; q++) spark(h, _dpW.set(rand(-1, 1), rand(.5, 1.5), rand(-1, 1)), .15, .05, q, [2.4, 1.6, .6], { drag: 4 }); } catch (er) {} D.clk++; }
  if (D.t >= DPP.dur - .12 && R.st === 'carried') { R.st = 'packed'; dpDeploy(R); }
  if (D.t >= DPP.dur) DEP.plant = null; }
/* the pose: after the clips (10_update, beside wrIK): the hard landing's kneel + both hands on the case */
function depPlantIK() { const D = DEP.plant; if (!D || !model || selecting) return; const P = player, B = wrBones(); if (!B) return; const t = D.t, sm = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const k = t < DPP.inT ? sm(t / DPP.inT) : t < DPP.dur - DPP.outT ? 1 : 1 - sm((t - (DPP.dur - DPP.outT)) / DPP.outT); if (k < .002) return;
  const H = WR.hip, fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), rx = -fz, rz = fx; model.position.y -= HLAND.drop * H * k * 1.05; model.updateMatrixWorld(true);
  if (B.Spine) { _wrPl.set(rx, 0, rz); _wrIkD(_wrPl, _wrPw); _ik.q.setFromAxisAngle(_wrPw, -(HLAND.lean + .12) * k); B.Spine.getWorldQuaternion(_ik.wq); B.Spine.parent.getWorldQuaternion(_ik.pq).invert(); B.Spine.quaternion.copy(_ik.pq.multiply(_ik.q.multiply(_ik.wq))); B.Spine.updateMatrixWorld(true); }
  const x = P.pos.x, y = P.pos.y, z = P.pos.z;
  for (const [sd, S] of [[-1, 'Left'], [1, 'Right']]) { const along = sd < 0 ? HLAND.foot * H : -HLAND.back * H; _wrPt.set(x + fx * along + rx * sd * HLAND.w * H * 1.3, y + .09, z + fz * along + rz * sd * HLAND.w * H * 1.3); _wrIkW(_wrPt, _wrTw);
    _wrPl.set(fx + rx * sd * .3, sd < 0 ? .3 : -.6, fz + rz * sd * .3); _wrIkD(_wrPl, _wrPw); wrLimb(B[S + 'UpLeg'], B[S + 'Leg'], B[S + 'Foot'], _wrTw, _wrPw, k); }
  /* the HANDS: on the case's sides while it comes down, then on its top working (alternating taps) */
  const R = D.R, c = R.root.position, top = t < DPP.work[0] ? .22 : .4, wk = t >= DPP.work[0] && t < DPP.work[1];
  for (const [sd, S] of [[-1, 'Left'], [1, 'Right']]) { const tap = wk ? Math.max(0, Math.sin((t - DPP.work[0]) * 22 + (sd > 0 ? Math.PI : 0))) * .045 : 0, wide = t < DPP.work[0] ? .36 : .16;
    _wrPt.set(c.x + rx * sd * wide - fx * .06, c.y + top + .03 + tap, c.z + rz * sd * wide - fz * .06);
    const hk = k * (t < DPP.carry[0] * .7 ? sm(t / (DPP.carry[0] * .7)) : 1); _wrPl.set(rx * sd * .9 - fx * .45, -.35, rz * sd * .9 - fz * .45); _wrIkD(_wrPl, _wrPw); wrLimb(B[S + 'Arm'], B[S + 'ForeArm'], B[S + 'Hand'], _wrPt, _wrPw, hk); }
  model.updateMatrixWorld(true); }
// ===================================================================== THE WORKSHOP SANDBOX: a clean pad in the sky, enemies off, the menu
DEP.padY = +(/[?&]dpy=(\d+)/.exec(location.search) || [0, 160])[1];
function depPad() { const P = player, Y = groundUnder(P.pos.x, P.pos.z, P.pos.y + 1) + DEP.padY, f = new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw)), c = P.pos.clone().addScaledVector(f, 10).setY(Y), S = 60, T = 1.2;
  const tex = typeof GTEX !== 'undefined' && GTEX.plate ? GTEX.plate.clone() : null; if (tex) { tex.needsUpdate = true; tex.repeat.set(S / 4, S / 4); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; }
  const m = new THREE.Mesh(new THREE.BoxGeometry(S, T, S), new THREE.MeshStandardMaterial({ color: 0x9a92aa, map: tex, roughness: .75, metalness: .3 })); m.position.set(c.x, Y - T / 2, c.z); m.receiveShadow = true; scene.add(m);
  STATIC.push({ min: new THREE.Vector3(c.x - S / 2, Y - T, c.z - S / 2), max: new THREE.Vector3(c.x + S / 2, Y, c.z + S / 2), m, surf: 'metal' });
  P.pos.set(c.x - f.x * 6, Y + .2, c.z - f.z * 6); P.vel.set(0, 0, 0); P.safe = P.pos.clone(); P.grounded = true; DEP.pad = { c, Y, S, m, home: P.pos.clone(), yaw: P.yaw, hold: 3 }; return Y; }
function depPadKeep(dt) { const D = DEP.pad, P = player; if (!D) return; D.hold -= dt; if ((D.hold > 0 && P.pos.y < D.Y - 1.5) || P.pos.y < D.Y - 25) { P.pos.copy(D.home); P.vel.set(0, 0, 0); P.yaw = D.yaw; P.safe = D.home.clone(); P.grounded = true; } }
function depEnemy() { const P = player, fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), x = P.pos.x + fx * 12, z = P.pos.z + fz * 12, n0 = golems.length; ENEMY.on = true; try { spawnRobot(x, z); } catch (e) {}
  let tries = 0; const fix = () => { const G = golems.slice(n0).find(g => g.robot); if (G) { G.pos.y = DEP.pad ? DEP.pad.Y : P.pos.y; return; } if (++tries < 400) setTimeout(fix, 150); }; fix(); }   /* (the robot GLB can take a while to load: up to a minute) */
function depUI() { if (DEP.ui) return; const bar = document.createElement('div'); bar.id = 'depui'; bar.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 74px);transform:translateX(-50%);z-index:42;display:flex;gap:6px;flex-wrap:wrap;justify-content:center;max-width:96vw;font:800 11px system-ui,sans-serif';
  const B = (lbl, fn, id) => { const b = document.createElement('button'); b.textContent = lbl; if (id) b.dataset.k = id; b.style.cssText = 'padding:7px 9px;border-radius:9px;border:1px solid rgba(120,230,255,.45);background:rgba(8,12,20,.78);color:#bff;letter-spacing:.04em;touch-action:none';
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); fn(); depUIRef(); }); bar.appendChild(b); return b; };
  DEP.kinds.forEach((k, i) => B(k.toUpperCase(), () => { DEP.kind = i; depPlace(k); }, k));
  B('FOLD UP', () => { for (const R of DEP.list) dpFold(R); }); DEP.slowB = B('SLOW 1x', () => { DEP.slow = DEP.slow === 1 ? .25 : DEP.slow === .25 ? .1 : 1; });
  B('REPLAY', () => { const R = DEP.list[DEP.list.length - 1]; if (!R) return; dpSolidOff(R); R.t = 0; R.ev0 = 0; dpPose(R, 0); R.st = 'packed'; dpDeploy(R); }); B('CLEAR', () => { while (DEP.list.length) dpRemove(DEP.list[0]); if (typeof BALLS !== 'undefined') while (BALLS.list.length) ballRemove(BALLS.list[0]); }); B('+ENEMY', depEnemy);
  B('SPIDER BALL', () => { if (typeof ballThrow === 'function') ballThrow('spider'); });
  B('DRONE BALL', () => { if (typeof ballThrow === 'function') ballThrow('drone'); });
  B('TURRET BALL', () => { if (typeof ballThrow === 'function') ballThrow('turret'); });
  B('GUARD DRONE', () => { if (typeof ballThrow === 'function') ballThrow('guard'); });   /* (05zm) DEPLOY BALLS: throw it, it pops, the machine builds itself + works */
  B('BUILD HIVE', () => depBuildTest());   /* (05zl) the BUILDER ROBOT puts up a FLYER HIVE (12l's block list) 6 m ahead of her */
  document.body.appendChild(bar); DEP.ui = bar; depUIRef(); }
function depUIRef() { if (!DEP.ui) return; if (DEP.slowB) DEP.slowB.textContent = 'SLOW ' + (DEP.slow === 1 ? '1x' : DEP.slow + 'x'); for (const b of DEP.ui.children) if (b.dataset.k) b.style.borderColor = b.dataset.k === DEP.kinds[DEP.kind] ? '#ffcf5a' : 'rgba(120,230,255,.45)'; }
/* the pad: d-pad LEFT / RIGHT pick, DOWN place, UP fold up (the workshop only) */
function depPadInput() { let gp = null; try { gp = (navigator.getGamepads ? [...navigator.getGamepads()] : []).find(g => g && g.connected); } catch (e) {} if (!gp) return; const b = i => !!(gp.buttons[i] && gp.buttons[i].pressed), was = DEP.gpb || {}, now = {};
  for (const i of [12, 13, 14, 15]) now[i] = b(i); const hit = i => now[i] && !was[i]; DEP.gpb = now;
  if (hit(14)) { DEP.kind = (DEP.kind + DEP.kinds.length - 1) % DEP.kinds.length; depUIRef(); } if (hit(15)) { DEP.kind = (DEP.kind + 1) % DEP.kinds.length; depUIRef(); }
  if (hit(13)) depPlace(DEP.kinds[DEP.kind]); if (hit(12)) for (const R of DEP.list) dpFold(R); }
function depBuildTest() { const P = player, f = new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw)), c = P.pos.clone().addScaledVector(f, 6), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), P.yaw);
  const blocks = typeof CBK !== 'undefined' ? CBK.flyer.blocks : [[0, .25, 0, 2.6, .5, 2.6], [0, 1.15, 0, 1.6, 1.1, 1.6], [0, 2.3, 0, 1.2, .85, 1.2]], up = new THREE.Vector3(0, 1, 0);
  if (DEP.bjob) try { bldCancel(DEP.bjob); } catch (e) {}
  DEP.bjob = bldJob({ pieces: blocks.map(b => ({ p: c.clone().add(new THREE.Vector3(b[0], b[1], b[2]).applyQuaternion(q)), q: q.clone(), s: new THREE.Vector3(b[3], b[4], b[5]) })), up, site: c.clone(), side: new THREE.Vector3(f.z, 0, -f.x), robot: true, h: 3.3 }); return DEP.bjob; }
function depBuild() { DEP.built = true; ENEMY.on = false; TIME.mode = 'DAY'; /* (a clean, bright workshop: this session only, not saved) */ try { enemyHide(); } catch (e) {} depPad(); depUI(); try { lootToast('DEPLOY WORKSHOP: PICK A DEVICE AT THE TOP -- SHE PLANTS IT, IT UNFOLDS', 0x7fe8ff); } catch (e) {} }
update = (up => function (dt) { const r = up.apply(this, arguments); try { if (DEP.sb && !DEP.built && model && !selecting) depBuild(); if (DEP.pad && !selecting) { depPadKeep(dt); if (DEP.sb) depPadInput(); }
    if (DEP.ui) DEP.ui.style.display = selecting ? 'none' : 'flex'; if (!selecting) { depPlantTick(dt); for (const R of DEP.list) dpTick(R, dt); if (DEP.links.length) dpLinkTick(dt); } } catch (e) { if (!DEP.err++) console.warn('deploy', e); } return r; })(update);
setTimeout(() => { if (window.JAX) window.JAX.dep = { DEP, place: k => depPlace(k), spawn: (k, x, y, z, yaw = 0) => dpSpawn(k, x, y, z, yaw), deploy: R => dpDeploy(R), fold: R => dpFold(R), pose: (R, T) => { R.pin = T; dpPose(R, T); }, list: DEP.list, links: DEP.links }; }, 0);
