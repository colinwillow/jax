// ================================================================ THE CAPTURE LOOP (?sb=nature, on top of 12m BACK TO NATURE)
// Colin (like a Poke ball): a machine GENERATOR with health. A plant bomb on a HEALTHY machine: the vines wrap it, then it BURSTS OUT (vines blown off).
// DAMAGED: a BURNER drone flies in and burns the vines off (shoot it down and the vines hold). So you WEAKEN it first; then little REPAIR robots rush in to
// weld it back up -- shoot them -- and throw the plant bomb while it's BROKEN. Now it takes: the vines tighten and hold, the core dies, the overgrowth
// rounds the tower into a mound, grass and a tree grow out of it, the sun shines through: a SELF-SUSTAINING GARDEN that never grows back into robots.
// READING IT: the core's colour + flicker (cyan steady / amber pulse / red stutter), cracks that open, sparks + smoke, a 10-segment ring of lights on top, and a
// green halo pulsing round its foot when it is weak enough to SEAL.
// Rock-paper-scissors: BLASTS + SHOTS break the machine and the bots; REPAIR undoes the damage; FIRE undoes the vines; VINES win once it's broken.
// Perf MISC: CAPTURE: GENERATOR HP / RESET / SPAWN REPAIR BOTS. JAX.nature.cap(). tools/natcap.mjs.
var CAP = { on: false, G: null, bots: [], burner: null, wraps: [], cd: 0, max: 40, log: [] };
const CAPST = { HEALTHY: 'HEALTHY', DAMAGED: 'DAMAGED', BROKEN: 'BROKEN', SEALED: 'SEALED' };
function capState(G = CAP.G) { if (!G) return null; if (G.sealed) return CAPST.SEALED; const k = G.hp / CAP.max; return k > .6 ? CAPST.HEALTHY : k > .3 ? CAPST.DAMAGED : CAPST.BROKEN; }
function capSay(a) { CAP.log.push(a); try { if (typeof hiveToast === 'function') hiveToast(a, ''); } catch (e) {} }
const _capv = new THREE.Vector3();
function capBuild() { capClear(); const P = player; let spot = null;
  for (let r = 13; r < 34 && !spot; r += 1.5) for (let a = 0; a < 6.28 && !spot; a += .35) { const x = P.pos.x - Math.sin(P.yaw || 0) * 4 + Math.cos(a) * r, z = P.pos.z - Math.cos(P.yaw || 0) * 4 + Math.sin(a) * r;
    if (natClear(x, z) && natClear(x + 2, z) && natClear(x - 2, z) && natClear(x, z + 2) && natClear(x, z - 2) && !NATO.list.some(o => Math.hypot(o.x - x, o.z - z) < 7)) spot = [x, z]; }
  if (!spot) return; const o = natObjMake('gen', spot[0], spot[1], 0); o.lock = true; o.m.material.color.setHex(0x23262e);
  const g = new THREE.Group(); g.position.set(o.x, o.y0, o.z); scene.add(g);
  const core = new THREE.Mesh(new THREE.BoxGeometry(1.95, .7, 1.95), new THREE.MeshBasicMaterial({ color: 0x4ff6ff })); core.position.y = 2.2; g.add(core);
  const cm = new THREE.MeshBasicMaterial({ color: 0xff6a2a }), cracks = [];   /* the CRACKS: thin glowing seams that open on the tower's faces */
  const CR = natRng(99); for (let i = 0; i < 14; i++) { const f = i % 4, len = .5 + CR() * .9, c = new THREE.Mesh(new THREE.BoxGeometry(.06, len, .06), cm), u = (CR() - .5) * 1.5, y = .8 + CR() * 2.6;
    c.position.set(f < 2 ? (f ? 1 : -1) * .97 : u, y, f < 2 ? u : (f === 2 ? 1 : -1) * .97); c.rotation.set(0, 0, (CR() - .5) * 1.6); if (f >= 2) c.rotation.set((CR() - .5) * 1.6, 0, 0); c.userData.k = i / 14; g.add(c); cracks.push(c); }
  const seg = []; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283, b = new THREE.Mesh(new THREE.BoxGeometry(.26, .16, .26), new THREE.MeshBasicMaterial({ color: 0x4ff6ff })); b.position.set(Math.cos(a) * .8, 4.12, Math.sin(a) * .8); g.add(b); seg.push(b); }
  const halo = new THREE.Mesh(new THREE.RingGeometry(1.9, 2.5, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x6dff8a, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })); halo.position.y = .06; g.add(halo);
  const bay = new THREE.Vector3(o.x + 9, o.y0, o.z + 9); for (let a = 0; a < 6.28; a += .4) { const x = o.x + Math.cos(a) * 12, z = o.z + Math.sin(a) * 12; if (natClear(x, z)) { bay.set(x, natTop(x, z), z); break; } }
  const hatch = new THREE.Mesh(new THREE.CylinderGeometry(.9, .9, .12, 8), new THREE.MeshStandardMaterial({ color: 0x30343e, metalness: .8, roughness: .4, emissive: 0x401010 })); hatch.position.copy(bay).add(new THREE.Vector3(0, .06, 0)); scene.add(hatch);
  CAP.G = { o, g, core, cracks, seg, halo, hatch, bay, x: o.x, z: o.z, y0: o.y0, hx: 1.3, hz: 1.3, h: 3.95, hp: CAP.max, sealed: false, t: 0, sp: 0, hitT: 0 }; CAP.on = true; }
function capClear() { const G = CAP.G; if (G) { scene.remove(G.g); scene.remove(G.hatch); const i = NATO.list.indexOf(G.o); if (i >= 0) { for (const q of [G.o.m, G.o.sh, G.o.tf]) scene.remove(q); NATO.list.splice(i, 1); } const si = STATIC.indexOf(G.o.st); if (si >= 0) STATIC.splice(si, 1); }
  for (const b of CAP.bots) scene.remove(b.m); CAP.bots.length = 0; if (CAP.burner) scene.remove(CAP.burner.m); CAP.burner = null; for (const W of CAP.wraps) scene.remove(W.V.g); CAP.wraps.length = 0; CAP.G = null; }
// ---------------------------------------------------------------- the bots: REPAIR (small, welding, they rush in when it's hurt) + the BURNER (flies in, burns vines)
/* REAL ROBOTS (Colin: "make the repair bots look like real robots"). Each bot is ONE draw: its bevelled parts are merged into one geometry with a bone index
   per vertex, and a small skeleton of empties (body > head, shoulder > elbow > torch x2, hip > knee x4 -- or the burner's nozzle + 4 rotors) is posed in JS
   each frame and handed to the shader as a mat4 array. Dark metal + neon accents, panel lines, a hazard decal, a visor eye, an antenna beacon.
   Vertex colour + an emissive tag (1 eye, 2 beacon, 3 torch / pilot flame, 4 neon) -- the GLLIT band light like the rest of the sandbox. */
function capBev(w, h, d, b = .018) { const s = new THREE.Shape(), x = w / 2 - b, y = h / 2 - b; s.moveTo(-x, -y); s.lineTo(x, -y); s.lineTo(x, y); s.lineTo(-x, y); s.lineTo(-x, -y);
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(.001, d - 2 * b), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 1, curveSegments: 1 }); g.translate(0, 0, -(d - 2 * b) / 2); return g.toNonIndexed(); }
const CAPC = { dark: [.16, .18, .22], mid: [.24, .27, .32], deep: [.08, .09, .11], tank: [.36, .14, .1], warn: [.95, .72, .12] };
function capRig(spec) { const pos = [], nor = [], col = [], bon = [], emi = [], bones = [];
  spec.forEach((P, i) => { const o = new THREE.Object3D(); o.position.set(...P.at); (P.parent >= 0 ? bones[P.parent] : null)?.add(o); bones.push(o);
    for (const [g0, c, e, t, r] of P.g) { const g = g0.index ? g0.toNonIndexed() : g0.clone(); if (r) g.rotateX(r[0] || 0).rotateY(r[1] || 0).rotateZ(r[2] || 0); if (t) g.translate(...t); g.computeVertexNormals();
      const n = g.attributes.position.count; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); for (let k = 0; k < n; k++) { col.push(...c); bon.push(i); emi.push(e || 0); } } });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setAttribute('aBone', new THREE.Float32BufferAttribute(bon, 1)); geo.setAttribute('aE', new THREE.Float32BufferAttribute(emi, 1));
  const NB = bones.length, U = { uB: { value: bones.map(() => new THREE.Matrix4()) }, uEye: { value: new THREE.Color(0xff2a4a) }, uBea: { value: new THREE.Color(0xff2a3a) }, uTorch: { value: new THREE.Color(0x7fd0ff) }, uNeon: { value: new THREE.Color(0x40f0ff) },
    uHit: { value: 0 }, uSunD: NATU.uSunD, uSunC: NATU.uSunC, uAmb: NATU.uAmb };
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: U, vertexColors: true,
    vertexShader: `attribute float aBone, aE; uniform mat4 uB[${NB}]; varying vec3 vC, vN, vV; varying float vE;
      void main() { mat4 B = uB[int(aBone + .5)]; vec4 lp = B * vec4(position, 1.); vN = normalize(normalMatrix * (mat3(B) * normal)); vC = color; vE = aE; vec4 mv = modelViewMatrix * lp; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: GLLIT + `uniform vec3 uEye, uBea, uTorch, uNeon; uniform float uHit; varying vec3 vC, vN, vV; varying float vE;
      void main() { vec3 c = band(vC, vN) * 1.25; vec3 v = normalize(vV); float rim = pow(1. - max(dot(normalize(vN), v), 0.), 3.); c += vec3(.25, .3, .4) * rim * .5;   /* metal: a cool rim */
        float sp = pow(max(dot(reflect(-normalize(uSunD), normalize(vN)), v), 0.), 24.); c += uSunC * sp * .35;
        if (vE > .5) c = vE < 1.5 ? uEye : vE < 2.5 ? uBea : vE < 3.5 ? uTorch : uNeon;
        gl_FragColor = vec4(mix(c, vec3(1.), uHit), 1.); }` }));
  m.frustumCulled = false; m.castShadow = true; scene.add(m); return { m, bones, U }; }
function capRigSync(R) { R.bones[0].updateMatrixWorld(true); R.bones.forEach((b, i) => R.U.uB.value[i].copy(b.matrixWorld)); }
function capBotMesh(burner) { const C = CAPC, S = THREE.SphereGeometry, Cy = THREE.CylinderGeometry, B = capBev;
  if (!burner) { const sp = [
      { parent: -1, at: [0, 0, 0], g: [[B(.56, .26, .66), C.dark], [B(.4, .08, .46, .012), C.mid, 0, [0, .16, -.04]], [B(.58, .012, .012, .004), C.deep, 0, [0, .05, 0]], [B(.012, .012, .62, .004), C.deep, 0, [0, .135, 0]],
        [new THREE.BoxGeometry(.02, .035, .5), C.mid, 4, [.285, 0, 0]], [new THREE.BoxGeometry(.02, .035, .5), C.mid, 4, [-.285, 0, 0]], [new THREE.BoxGeometry(.13, .006, .13), C.warn, 0, [.12, .203, .08]],
        [new THREE.BoxGeometry(.04, .006, .13), C.deep, 0, [.12, .207, .08]], [B(.2, .1, .1, .012), C.mid, 0, [0, -.12, -.26]], [new Cy(.045, .06, .06, 8), C.deep, 3, [0, -.17, -.26]]] },   /* 0 body: shell, top plate, panel lines, neon strips, hazard decal, a belly thruster */
      { parent: 0, at: [0, .14, .3], g: [[B(.3, .15, .16, .02), C.dark, 0, [0, .06, .04]], [new THREE.BoxGeometry(.22, .045, .02), C.dark, 1, [0, .07, .125]], [B(.32, .03, .04, .008), C.mid, 0, [0, .14, .06]],
        [new Cy(.01, .012, .22, 5), C.deep, 0, [-.1, .24, -.02]], [new S(.035, 8, 6), C.dark, 2, [-.1, .36, -.02]]] },   /* 1 head: visor, eye strip, brow, antenna + beacon */
      ...[1, -1].flatMap(sd => [
        { parent: 0, at: [sd * .31, .02, .2], g: [[new S(.07, 8, 6), C.mid], [B(.075, .075, .24, .012), C.dark, 0, [0, 0, .12]], [new THREE.BoxGeometry(.08, .012, .1), C.mid, 4, [0, .04, .12]]] },   /* shoulder */
        { parent: -2, at: [0, 0, .24], g: [[new S(.05, 8, 6), C.mid], [B(.06, .06, .22, .01), C.dark, 0, [0, 0, .11]]] },   /* elbow */
        { parent: -2, at: [0, 0, .22], g: [[new Cy(.028, .022, .1, 8), C.mid, 0, [0, 0, .05], [Math.PI / 2, 0, 0]], [new S(.022, 6, 5), C.dark, 3, [0, 0, .11]]] }]),   /* torch */
      ...[[1, 1], [-1, 1], [1, -1], [-1, -1]].flatMap(([sx, sz]) => [
        { parent: 0, at: [sx * .25, -.06, sz * .26], g: [[new S(.055, 8, 6), C.mid], [B(.05, .05, .26, .01), C.dark, 0, [0, 0, .13]]] },   /* hip > thigh */
        { parent: -2, at: [0, 0, .26], g: [[new S(.04, 6, 5), C.mid], [B(.045, .045, .34, .01), C.dark, 0, [0, 0, .17]], [B(.08, .03, .08, .01), C.deep, 0, [0, 0, .34]]] }])];   /* knee > shin + foot */
    sp.forEach((P, i) => { if (P.parent < -1) P.parent = i + P.parent + 1; });   /* relative parents (-2 = the part before) */
    const R = capRig(sp); R.kind = 'repair'; R.arm = [[2, 3, 4], [5, 6, 7]]; R.leg = [[8, 9, 1, 1], [10, 11, -1, 1], [12, 13, 1, -1], [14, 15, -1, -1]]; R.m.scale.setScalar(1.3); return R; }
  const sp = [
    { parent: -1, at: [0, 0, 0], g: [[B(.62, .3, .86, .03), C.dark], [B(.5, .06, .6, .012), C.mid, 0, [0, .18, -.05]], [new Cy(.15, .15, .62, 12), C.tank, 0, [0, .32, -.1], [0, 0, Math.PI / 2]], [new Cy(.155, .155, .06, 12), C.warn, 0, [.18, .32, -.1], [0, 0, Math.PI / 2]],
      [new Cy(.155, .155, .06, 12), C.warn, 0, [-.18, .32, -.1], [0, 0, Math.PI / 2]], [new THREE.BoxGeometry(.4, .05, .02), C.dark, 1, [0, .03, .44]], [new THREE.BoxGeometry(.02, .04, .7), C.mid, 4, [.31, 0, 0]], [new THREE.BoxGeometry(.02, .04, .7), C.mid, 4, [-.31, 0, 0]],
      ...[[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([sx, sz]) => [new THREE.BoxGeometry(.42, .04, .05), C.mid, 0, [sx * .38, .1, sz * .34], [0, sx * sz * .6, 0]]), [new S(.03, 6, 5), C.dark, 2, [0, .48, -.1]]] },   /* 0 body + fuel tank + struts */
    { parent: 0, at: [0, -.14, .4], g: [[new Cy(.05, .085, .46, 10), C.mid, 0, [0, 0, .2], [Math.PI / 2, 0, 0]], [new Cy(.07, .07, .05, 10), C.deep, 3, [0, 0, .45], [Math.PI / 2, 0, 0]], [new Cy(.02, .02, .3, 5), C.tank, 0, [0, .08, -.05], [Math.PI / 2, 0, 0]]] },   /* 1 nozzle + fuel line */
    ...[[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([sx, sz]) => ({ parent: 0, at: [sx * .55, .14, sz * .5], g: [[new Cy(.04, .05, .08, 8), C.mid], [new THREE.BoxGeometry(.56, .012, .06), C.deep, 0, [0, .05, 0]], [new THREE.BoxGeometry(.06, .012, .56), C.deep, 0, [0, .05, 0]], [new THREE.TorusGeometry(.3, .015, 4, 18), C.mid, 4, [0, .05, 0], [Math.PI / 2, 0, 0]]] }))];   /* 2-5 rotors in guards */
  const R = capRig(sp); R.kind = 'burner'; R.U.uEye.value.setHex(0xff7a1a); R.U.uTorch.value.setHex(0xffa030); R.U.uNeon.value.setHex(0xff5a20); return R; }
function capBotPose(b, dt, G) { const R = b.R, bo = R.bones, t = b.t, P = player.pos, wp = b.m.position;
  const un = Math.min(1, Math.max(0, (t - b.dl) / .7)), e = un * un * (3 - 2 * un);   /* UNFOLD out of the hatch */
  const moving = b.st === 'run', weld = b.st === 'weld'; b.ph += dt * (moving ? 13 : 0);
  bo[0].position.y = (weld ? -.05 : 0) + Math.sin(t * (weld ? 6 : 12)) * (weld ? .012 : .02); bo[0].rotation.set(-b.hit * .7 + (moving ? .08 : 0), 0, Math.sin(t * 3.1) * .03);
  for (const [h, k, sx, sz] of R.leg) { const pair = (sx * sz > 0) ? 0 : Math.PI, lift = moving ? Math.max(0, Math.sin(b.ph + pair)) : 0, sw = moving ? Math.cos(b.ph + pair) * .32 : 0;
    bo[h].rotation.set(0, 0, 0); bo[h].rotation.order = 'YXZ'; bo[h].rotation.y = Math.atan2(sx, sz) + sw * sz; bo[h].rotation.x = (-1.4 + .8 * e) - lift * .4 - (weld ? -.12 : 0); bo[k].rotation.x = -1 + 2.9 * e - lift * .3; }
  // the head: glances at her when she's close, else watches the weld / the way
  const dP = Math.hypot(P.x - wp.x, P.z - wp.z), look = dP < 6 ? Math.atan2(P.x - wp.x, P.z - wp.z) : Math.atan2(G.x - wp.x, G.z - wp.z); let yaw = look - b.m.rotation.y; yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw));
  b.hy = (b.hy || 0) + (Math.max(-1.1, Math.min(1.1, yaw)) - (b.hy || 0)) * Math.min(1, dt * 6); bo[1].rotation.set((1 - e) * .8 + (weld ? .25 : 0) + (dP < 6 ? -.15 : 0), b.hy, 0);
  R.arm.forEach(([s, el, tc], i) => { const act = weld && Math.floor(t * 1.1 + i * .5) % 2 === i;   /* the arms take turns */
    if (act) { bo[s].rotation.set(.35 + Math.sin(t * 9 + i) * .05, (i ? 1 : -1) * .25, 0); bo[el].rotation.set(.55 + Math.sin(t * 15) * .1, 0, 0); bo[tc].rotation.set(.2 + Math.sin(t * 31) * .08, 0, 0); }
    else { bo[s].rotation.set(1.2 - .3 * e * (moving ? 0 : 1) + (1 - e) * .6, (i ? 1 : -1) * .1, 0); bo[el].rotation.set(-1.9 * e, 0, 0); bo[tc].rotation.set(.3, 0, 0); } });
  R.U.uHit.value = Math.max(0, b.hit) * 1.4; b.hit = Math.max(0, b.hit - dt * 4); R.U.uBea.value.setHex(Math.sin(t * 12) > 0 ? 0xff2a3a : 0xffe0e0);
  b.m.updateMatrixWorld(); capRigSync(R); }
function capTip(b, i) { const R = b.R, tc = R.bones[R.arm[i][2]]; return _capv.set(0, 0, .11).applyMatrix4(tc.matrixWorld).applyMatrix4(b.m.matrixWorld); }
function capSpawnBots(n = 3) { const G = CAP.G; if (!G || G.sealed) return; for (let i = 0; i < n; i++) { const R = capBotMesh(false), m = R.m; m.position.copy(G.bay).add(new THREE.Vector3((Math.random() - .5) * 1.2, -.3, (Math.random() - .5) * 1.2));
    CAP.bots.push({ R, m, hp: 2, st: 'out', t: 0, dl: i * .35, a: i / n * 6.283 + Math.random(), sp: 0, ph: Math.random() * 6, hit: 0 }); }
  for (let k = 0; k < 10; k++) spawnDebris(G.bay.x, G.bay.y + .2, G.bay.z, (Math.random() - .5) * 3, 2 + Math.random() * 2, (Math.random() - .5) * 3, 0xff3050, .06, .5, 8); try { natTone(220, AC.currentTime, .3, .05, 'square'); natTone(330, AC.currentTime + .12, .3, .05, 'square'); } catch (e) {} capSay('REPAIR BOTS!'); }
function capPopFx(p, burner) { const c = p.clone(); try { for (let q = 0; q < 14; q++) spawnDebris(c.x, c.y + .1, c.z, (Math.random() - .5) * 7, 2 + Math.random() * 5, (Math.random() - .5) * 7, q % 4 ? 0x2a2f38 : (burner ? 0xff6a20 : 0x40f0ff), .05 + Math.random() * .08, .9 + Math.random() * .6, 12);   /* a pop of PARTS */
    for (let q = 0; q < 10; q++) puff(c, new THREE.Vector3((Math.random() - .5) * 10, Math.random() * 6, (Math.random() - .5) * 10), .25, .1, .02, facE(0xffffff), facE(burner ? 0xffa040 : 0x7fd0ff), true, 1, 1.5, -10);   /* + sparks */
    explodeSmall(c); sfxSet('imp_knock', .6, 1.1, 1.3, c); sfxImpact('metal', true, .7); } catch (e) {} }
function capBotDie(b, i) { capPopFx(b.m.position, false); scene.remove(b.m); b.m.geometry.dispose(); CAP.bots.splice(i, 1); }
// ---------------------------------------------------------------- the plant bomb on the generator: BURST / BURN / SEAL by its state
function capTarget(p) { const G = CAP.G; if (!G || G.sealed) return null; return Math.hypot(p.x - G.x, p.z - G.z) < 4.5 ? { kind: 'gen', G, x: G.x, z: G.z, y0: G.y0, r: 1.55, h: G.h } : null; }
function capPop(p, Tg) { const G = Tg.G; try { natSporeBurst(p); natSndGrow(); } catch (e) {}
  const V = natVines(Tg, natRng(Math.floor(Math.random() * 1e9))); V.g.position.set(G.x, G.y0, G.z); scene.add(V.g); const st = capState(G);
  const W = { V, G, t: 0, mode: st === CAPST.HEALTHY ? 'burst' : st === CAPST.DAMAGED ? 'burn' : 'seal', done: false, sp: 0 }; CAP.wraps.push(W);
  if (W.mode === 'burn') { const R = capBotMesh(true), m = R.m; m.scale.setScalar(1.2); m.position.set(G.x + 22, G.y0 + 12, G.z - 14); CAP.burner = { R, m, hp: 4, W, st: 'fly', t: 0, hit: 0 }; } }
function capWrapTick(W, dt) { const G = W.G, U = W.V.U; W.t += dt / (W.mode === 'burst' ? 1.3 : Math.min(2, NAT.slow)); W.sq = (W.sq || 0) - dt; if (W.sq <= 0 && !W.done) { W.sq = .5 + Math.random() * .4; natSfx('stretch', new THREE.Vector3(G.x, G.y0 + 1.5, G.z)); }
  if (W.mode === 'burst') { U.uGr.value = Math.min(1, W.t / 1.1); U.uTi.value = Math.min(.6, Math.max(0, (W.t - .9) / .5));
    if (W.t > 1.45 && !W.done) { W.done = true;   /* IT BURSTS OUT: a power surge throws the vines off */
      for (let k = 0; k < 40; k++) { const a = Math.random() * 6.283, y = G.y0 + Math.random() * G.h; spawnDebris(G.x + Math.cos(a) * 1.5, y, G.z + Math.sin(a) * 1.5, Math.cos(a) * (6 + Math.random() * 6), 2 + Math.random() * 5, Math.sin(a) * (6 + Math.random() * 6), k % 3 ? 0x2f8a34 : 0x8fffe0, .07 + Math.random() * .08, .7 + Math.random() * .5, 10); }
      try { puff(new THREE.Vector3(G.x, G.y0 + 2, G.z), new THREE.Vector3(0, 1, 0), .5, 1, 5, facH(0x9ffcff), facH(0x2a6a8a), true, .8, 1); sfxImpact('metal', true, 1); natTone(70, AC.currentTime, .6, .2); natTone(1200, AC.currentTime, .25, .04, 'sawtooth'); } catch (e) {}
      G.hitT = .6; capSay('IT BURST FREE -- WEAKEN IT FIRST'); }
    if (W.done) { U.uFade.value = Math.max(0, 1 - (W.t - 1.45) * 6); return W.t > 1.8; } return false; }
  if (W.mode === 'burn') { U.uGr.value = Math.min(1, W.t / 1.6); U.uTi.value = Math.min(.4, Math.max(0, (W.t - 1.5) / 3));
    const B = CAP.burner; if (B && B.W === W) return false;   /* the burner decides it (below) */
    if (W.burned) { U.uFade.value = Math.max(0, U.uFade.value - dt * 1.5); return U.uFade.value <= 0; }
    W.mode = 'seal'; W.t = Math.max(W.t, 1.6); capSay('BURNER DOWN -- THE VINES HOLD'); return false; }
  // SEAL: the strangle timeline, but it HOLDS: the core dies, the machine becomes ground
  U.uGr.value = Math.min(1, W.t / 1.6); U.uTi.value = Math.min(1, Math.max(0, (W.t - 1.5) / 1.7));
  if (W.t > 1.6 && W.t < 3.3) { W.sp -= dt; if (W.sp <= 0) { W.sp = .1; const a = Math.random() * 6.283; spawnDebris(G.x + Math.cos(a) * 1.3, G.y0 + Math.random() * G.h, G.z + Math.sin(a) * 1.3, (Math.random() - .5) * 3, Math.random() * 2 + 1, (Math.random() - .5) * 3, 0xffd27a, .05, .4, 12); if (Math.random() < .4) natCreak(); } }
  if (W.t > 3.3 && !W.done) { W.done = true; G.sealed = true; G.o.lock = false; G.o.force = true; capSay('SEALED -- A GARDEN NOW');
    try { puff(new THREE.Vector3(G.x, G.y0 + 2.2, G.z), new THREE.Vector3(0, 1.5, 0), 1.6, .8, 3.5, facH(0xbfffd0), facH(0x3a6a3a), false, .7, 1.5); natSndChime && natSndChime(); } catch (e) {}
    for (let i = CAP.bots.length - 1; i >= 0; i--) capBotDie(CAP.bots[i], i);
    for (let a = 0; a < 6.28; a += .5) { const x = G.x + Math.cos(a) * 3.2, z = G.z + Math.sin(a) * 3.2; if (natClear(x, z)) { try { natSpot(x, z, undefined, false, false, 'MEADOW'); } catch (e) {} break; } }   /* the green round its foot */
    NAT.level = Math.min(3, NAT.level + NAT.steps); try { natUI(); } catch (e) {} }
  return false; }   /* sealed vines stay: they are part of the garden now */
// ---------------------------------------------------------------- the machine's state + the bots each frame
function capTick(dt) { const G = CAP.G; if (!G) return; G.t += dt; const st = capState(G), k = G.hp / CAP.max;
  if (!G.sealed) { const fl = st === CAPST.BROKEN ? (Math.sin(G.t * 31) > .2 && Math.random() > .12 ? 1 : .15) : st === CAPST.DAMAGED ? .65 + .35 * Math.sin(G.t * 5) : 1;
    G.core.material.color.setHex(st === CAPST.HEALTHY ? 0x4ff6ff : st === CAPST.DAMAGED ? 0xffa23a : 0xff2a3a).multiplyScalar(fl * (1 + G.hitT * 2));
    for (const c of G.cracks) c.visible = (1 - k) > c.userData.k * .9 + .08;
    const lit = Math.ceil(k * 10); G.seg.forEach((b, i) => { b.material.color.setHex(i < lit ? (st === CAPST.HEALTHY ? 0x4ff6ff : st === CAPST.DAMAGED ? 0xffa23a : 0xff2a3a) : 0x15171c); });
    G.halo.material.opacity = st === CAPST.BROKEN ? .35 + .3 * Math.sin(G.t * 6) : 0;
    G.sp -= dt; if (st !== CAPST.HEALTHY && G.sp <= 0) { G.sp = st === CAPST.BROKEN ? .08 : .45; const a = Math.random() * 6.283, y = G.y0 + .6 + Math.random() * 3;
      for (let j = 0; j < (st === CAPST.BROKEN ? 4 : 2); j++) spawnDebris(G.x + Math.cos(a) * 1, y, G.z + Math.sin(a) * 1, Math.cos(a) * 3 + (Math.random() - .5) * 2, Math.random() * 3, Math.sin(a) * 3 + (Math.random() - .5) * 2, j ? 0xfff0a0 : 0xff8a2a, .04, .35, 10);
      if (st === CAPST.BROKEN && Math.random() < .5) try { puff(new THREE.Vector3(G.x + (Math.random() - .5), G.y0 + G.h, G.z + (Math.random() - .5)), new THREE.Vector3(0, 1.6, 0), 1.4, .3, 1.4, facH(0x3a3a3e), facH(0x1a1a1c), false, .6, .6, .8); } catch (e) {} }
    // repair bots: whenever it's hurt and none are out, after a beat they rush in
    if (k < .6 && !CAP.bots.length) { CAP.cd -= dt; if (CAP.cd <= 0) { capSpawnBots(3); CAP.cd = 7; } } else if (k >= .6) CAP.cd = 2.5; }
  else { G.core.material.color.setHex(0x101410); for (const c of G.cracks) c.visible = false; G.seg.forEach(b => b.material.color.setHex(0x1a2a1a)); G.halo.material.opacity = 0; }
  G.hitT = Math.max(0, G.hitT - dt * 3);
  for (let i = CAP.bots.length - 1; i >= 0; i--) { const b = CAP.bots[i], p = b.m.position; b.t += dt;
    const tx = G.x + Math.cos(b.a) * 1.85, tz = G.z + Math.sin(b.a) * 1.85, dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz), gy = natTop(p.x, p.z) + .32;
    if (b.st === 'out') { p.y += (gy - p.y) * Math.min(1, dt * 5); if (b.t > b.dl + .8) b.st = 'run'; b.m.rotation.y += dt * 2; }   /* rising out of the hatch, unfolding */
    else if (d > .25) { b.st = 'run'; const s = Math.min(d, dt * 4.5); p.x += dx / d * s; p.z += dz / d * s; let r = Math.atan2(dx, dz) - b.m.rotation.y; r = Math.atan2(Math.sin(r), Math.cos(r)); b.m.rotation.y += r * Math.min(1, dt * 8); p.y = natTop(p.x, p.z) + .32; }
    else { b.st = 'weld'; let r = Math.atan2(G.x - p.x, G.z - p.z) - b.m.rotation.y; r = Math.atan2(Math.sin(r), Math.cos(r)); b.m.rotation.y += r * Math.min(1, dt * 6); p.y = G.y0 + .32; G.hp = Math.min(CAP.max, G.hp + dt * 1.6); }
    capBotPose(b, dt, G);
    if (b.st === 'weld') { b.sp -= dt; if (b.sp <= 0) { b.sp = .06; const k = Math.floor(b.t * 1.1) % 2 === 0 ? 0 : 1, q = capTip(b, k);   /* the WELD: blue sparks at the working torch */
        for (let j = 0; j < 3; j++) spawnDebris(q.x, q.y, q.z, (Math.random() - .5) * 2.8, Math.random() * 2.2, (Math.random() - .5) * 2.8, j ? 0xbfe8ff : 0x4fa8ff, .03, .3, 10); } }
    if (G.hp >= CAP.max) { b.a += dt * .5; } }
  // the BURNER: flies to the vines, hovers, burns them off -- unless she brings it down first
  const B = CAP.burner; if (B) { const p = B.m.position, W = B.W; B.t += dt; for (let r = 2; r < 6; r++) B.R.bones[r].rotation.y += dt * 38 * (r % 2 ? 1 : -1); B.R.bones[1].rotation.x = B.st === 'burn' ? .35 + Math.sin(B.t * 9) * .1 : 0; B.R.bones[0].rotation.z = Math.sin(B.t * 2.3) * .06; B.R.U.uHit.value = Math.max(0, (B.hit || 0) * 1.4); B.hit = Math.max(0, (B.hit || 0) - dt * 4); B.R.U.uTorch.value.setHex(B.st === 'burn' ? 0xffe070 : 0xff8a30); B.m.updateMatrixWorld(); capRigSync(B.R);
    const tx = G.x + 3, ty = G.y0 + 3.2, tz = G.z - 2; _capv.set(tx - p.x, ty - p.y, tz - p.z); const d = _capv.length();
    if (B.st === 'fly') { p.addScaledVector(_capv.normalize(), Math.min(d, dt * 11)); B.m.lookAt(G.x, G.y0 + 2, G.z); if (d < .4) { B.st = 'burn'; B.t = 0; capSay('A BURNER -- SHOOT IT DOWN'); } }
    else if (B.st === 'burn') { B.m.lookAt(G.x, G.y0 + 1.5, G.z); p.y = ty + Math.sin(B.t * 3) * .15; W.V.U.uFade.value = Math.max(0, 1 - B.t / 2.4);
      if (Math.random() < .8) { const v = new THREE.Vector3(G.x - p.x, G.y0 + 1.2 - p.y, G.z - p.z).normalize().multiplyScalar(7); try { puff(p.clone().addScaledVector(v, .08), v.add(new THREE.Vector3((Math.random() - .5) * 2, (Math.random() - .5), (Math.random() - .5) * 2)), .45, .15, .9, facH(0xffe07a), facH(0xff4a10), true, .9, .5); } catch (e) {} }
      if (B.t > 2.4) { W.burned = true; B.st = 'leave'; capSay('BURNED OFF -- BREAK IT MORE'); } }
    else { p.y += dt * 6; p.x += dt * 8; if (p.y > G.y0 + 30) { scene.remove(B.m); CAP.burner = null; } } }
  for (let i = CAP.wraps.length - 1; i >= 0; i--) { const W = CAP.wraps[i]; if (capWrapTick(W, dt)) { scene.remove(W.V.g); CAP.wraps.splice(i, 1); } } }
function capHurt(dmg) { const G = CAP.G; if (!G || G.sealed) return; G.hp = Math.max(0, G.hp - dmg); G.hitT = Math.min(1, G.hitT + .3); }
// ---------------------------------------------------------------- hooks: shots, blasts, the plant bomb, the sandbox tick + placement
bulletHit = (bh => function (p, dir, dmg = 1) { if (CAP.on && !BOT.shooter) { const G = CAP.G;
    if (CAP.burner && CAP.burner.st !== 'leave' && p.distanceTo(CAP.burner.m.position) < .8) { CAP.burner.hit = .3; if (--CAP.burner.hp <= 0) { const B = CAP.burner; capPopFx(B.m.position, true); try { explode(B.m.position.clone(), 1.4, .4, .2); } catch (e) {} scene.remove(B.m); CAP.burner = null; } return 'robot'; }
    for (let i = CAP.bots.length - 1; i >= 0; i--) { const b = CAP.bots[i]; if (p.distanceTo(b.m.position) < .55) { b.hp -= dmg; b.hit = .3; if (b.hp <= 0) capBotDie(b, i); return 'robot'; } }
    if (G && !G.sealed && Math.abs(p.x - G.x) < G.hx && Math.abs(p.z - G.z) < G.hz && p.y > G.y0 && p.y < G.y0 + G.h) { capHurt(dmg); return 'block_metal'; } }
  return bh.apply(this, arguments); })(bulletHit);
explode = (ex => function (p, R = 2.3, power = 1) { try { if (CAP.on) { const G = CAP.G;
      for (let i = CAP.bots.length - 1; i >= 0; i--) if (CAP.bots[i].m.position.distanceTo(p) < R + .5) capBotDie(CAP.bots[i], i);
      if (CAP.burner && CAP.burner.m.position.distanceTo(p) < R + .8) { capPopFx(CAP.burner.m.position, true); scene.remove(CAP.burner.m); CAP.burner = null; }
      if (G && !G.sealed) { const d = Math.max(0, Math.hypot(p.x - G.x, p.z - G.z) - 1.3); if (d < R + 1.5) capHurt(14 * power * (1 - d / (R + 1.5))); } } } catch (e) {}
  return ex.apply(this, arguments); })(explode);
natPop = (np => function (p) { const Tg = CAP.on ? capTarget(p) : null; if (Tg) return capPop(p, Tg); return np(p); })(natPop);
natObjsPlace = (op => function (P) { const r = op(P); try { capBuild(); } catch (e) { NAT.err = 'cap: ' + e.message; } return r; })(natObjsPlace);
natTick = (nt => function (dt) { nt(dt); if (NAT.on && CAP.on) try { capTick(dt); } catch (e) { NAT.err = 'cap tick: ' + e.message; } })(natTick);
setTimeout(() => { if (!NAT.on) return;
  if (typeof perfStep === 'function') perfStep('CAPTURE: GENERATOR HP', () => CAP.G ? Math.round(CAP.G.hp) : 0, v => { if (CAP.G && !CAP.G.sealed) CAP.G.hp = v; }, 4, 0, CAP.max, v => v + ' / ' + CAP.max + ' ' + (capState() || ''), 'MISC');
  if (typeof perfRow === 'function') for (const [t, f] of [['CAPTURE: RESET THE GENERATOR', () => capBuild()], ['CAPTURE: SPAWN REPAIR BOTS', () => capSpawnBots(3)]]) { const b = document.createElement('button'); b.textContent = t; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); f(); }); perfRow('MISC', b); }
  if (window.JAX && window.JAX.nature) window.JAX.nature.cap = () => { const G = CAP.G; return G ? { x: +G.x.toFixed(1), z: +G.z.toFixed(1), y0: G.y0, hp: +G.hp.toFixed(1), st: capState(), bots: CAP.bots.length, burner: CAP.burner && CAP.burner.st, wraps: CAP.wraps.map(W => W.mode + (W.done ? ':done' : '')), k: +G.o.k.toFixed(2), tree: !!G.o.tree, log: CAP.log.slice(-6) } : null; };
  if (window.JAX && window.JAX.nature) { window.JAX.nature.capHurt = d => capHurt(d); window.JAX.nature.capBots = () => CAP.bots.map(b => b.m.position.toArray()); window.JAX.nature.capHitBot = i => { const b = CAP.bots[i]; return b ? bulletHit(b.m.position.clone(), new THREE.Vector3(1, 0, 0), 1) : null; }; window.JAX.nature.capBotSt = () => CAP.bots.map(b => b.st); window.JAX.nature.capBurner = () => CAP.burner && { p: CAP.burner.m.position.toArray(), st: CAP.burner.st }; } }, 0);
