// ---------------------------------------------------------------- THE HELPER ROBOT, rig + look pass (his model models/powerups/helper_robot_01.fbx + his reference
// sheet images/feedback/colin_helper_robot_refsheet.webp). DESIGNED IN ISOLATION, DEV only (?sb=robot, or perf HELPER ROBOT (DEV): ON = 3 m in front
// of her) -- it FOLLOWS her since Dec 9 (hbFollow; ?sb=robot&still = parked), nothing more yet (dock / carry / tasks / the summon are undecided). It is NOT the helper drone (12c) and replaces nothing.
//   THE ASSET: models/powerups/helper_robot_01.glb, converted from his FBX (tools: the FBX parts baked + merged): ONE SkinnedMesh, one material, one draw,
//   3354 tris, a RIGID rig of 21 bones -- root (the thruster) > body > head (split off the body chunk: the small box with the camera-eye lens) + its eye,
//   antenna (split off too: it sways), arm_/fore_/hand_/fing_{L,R}_0..2 at the FBX pivots, + per hand the two prop bones weapon_{L,R} and prop_{L,R} (rig
//   rule). L = the robot's left (+x, facing +z = its screen). Its texture: his 1024 atlas on top of a 1024 x 1280 map; the strip under it is the FACE (a
//   quad on the screen glass, part of the same mesh): hbFaceDraw paints it -- FACE: HAPPY (his ^ ^) / NEUTRAL / ALERT (perf), swappable at run time.
//   THE GLOW: the cyan bits (screen, eye, canisters, thruster ring, antenna tube) glow: an emissive mask made from the map's cyan pixels, brighter at night.
//   THE HEAD LIGHT (faked since Dec 9: a real SpotLight recompiled every lit material): the cone + a lit ground pool, turning with the head; a faint visible beam (a cone, additive, fading); a
//   switch (HEAD LIGHT: ON / OFF -- off = intensity 0, no recompile). THE THRUSTER: a heat shimmer (the freighter's crossed-plane shader) + a soft cyan ring
//   of light on the ground under it, never a glow ball. THE IDLE: a calm hover bob + sway, the arms hanging and floating with a lag, the forearms swinging,
//   the claws opening / closing a little, the head looking around now and then, the antenna lagging the bob.
const HB = { on: /[?&]sb=robot\b/.test(location.search) || (() => { try { return localStorage.getItem('jax.hbdev') === '1'; } catch (e) { return false; } })(), file: 'models/powerups/helper_robot_01.glb',
  light: (() => { try { return localStorage.getItem('jax.hblight') !== '0'; } catch (e) { return true; } })(), face: (() => { try { return localStorage.getItem('jax.hbface') || 'happy'; } catch (e) { return 'happy'; } })(),
  faces: null, g: null, loading: false, t: 0, bones: {}, rest: {}, look: { y: 0, p: 0, ty: 0, tp: 0, t: 1.5 }, err: 0, hover: 1.35, follow: !/[?&]still\b/.test(location.search), fol: { sx: .62, back: .4, up: .85, K: 11, C: 5.2 }, ready: false, warm: 0, pose: { armY: .18, armZ: .38, foreY: .22, foreZ: 1.12 }, pinkK: .4, glowDay: .8, glowNight: 2.6 };
/* (Dec 9, his: "generic symbols like alert, searching, warning ... on his face") the faces: HAPPY (his ^ ^), NEUTRAL, TALKING (equaliser bars), EXCITED (^ ^
   chevrons), ALERT (!), SEARCHING (a turning reticle), THINKING (three dots in turn), DIRECTING (>>> marching), WARNING (a pink triangle !), SURPRISED (O o).
   Animated ones (t = seconds) are redrawn ~10 x a second, the strip only. */
const HB_FACES = ['happy', 'neutral', 'talking', 'excited', 'alert', 'searching', 'thinking', 'directing', 'warning', 'surprised'], HB_ANIM = new Set(['talking', 'searching', 'thinking', 'directing', 'warning']);
function hbFaceDraw(g, x0, y0, W, H, kind, t = 0) { g.save(); g.translate(x0, y0); g.fillStyle = '#05070c'; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(60,240,255,.05)'; for (let y = 0; y < H; y += 6) g.fillRect(0, y, W, 2);
  const warn = kind === 'warning', C = warn ? '#ff3aa8' : '#46f4ff', cx = W / 2, cy = H / 2, ex = W * .22, ey = H * .44, lw = H * .085; g.strokeStyle = C; g.fillStyle = C; g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round'; g.shadowColor = C; g.shadowBlur = H * .12;
  const arcEye = s => { g.beginPath(); g.arc(cx + s * ex, ey + H * .1, H * .16, Math.PI * 1.08, Math.PI * 1.92); g.stroke(); };
  const bang = (h, y) => { g.beginPath(); g.moveTo(cx, y - h * .5); g.lineTo(cx, y + h * .2); g.stroke(); g.beginPath(); g.arc(cx, y + h * .45, lw * .62, 0, Math.PI * 2); g.fill(); };
  if (kind === 'happy') { arcEye(-1); arcEye(1); g.lineWidth = lw * .7; g.beginPath(); g.arc(cx, cy + H * .14, H * .07, Math.PI * .15, Math.PI * .85); g.stroke(); }
  else if (kind === 'surprised') { for (const s of [-1, 1]) { g.beginPath(); g.arc(cx + s * ex, ey, H * .13, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.arc(cx + s * ex, ey, H * .045, 0, Math.PI * 2); g.fill(); }
    g.lineWidth = lw * .7; g.beginPath(); g.arc(cx, cy + H * .24, H * .055, 0, Math.PI * 2); g.stroke(); }
  else if (kind === 'excited') { for (const s of [-1, 1]) { const x = cx + s * ex, w = H * .17; g.beginPath(); g.moveTo(x - w, ey + w * .55); g.lineTo(x, ey - w * .45); g.lineTo(x + w, ey + w * .55); g.stroke(); } }
  else if (kind === 'talking') { const n = 7, bw = W * .045, gap = W * .022, x0b = cx - (n * bw + (n - 1) * gap) / 2; g.shadowBlur = H * .08;
    for (let k = 0; k < n; k++) { const v = .25 + .75 * Math.abs(Math.sin(t * 7.3 + k * 1.9) * Math.sin(t * 3.1 + k * .7)), h = H * .55 * v * (1 - Math.abs(k - (n - 1) / 2) / n * .9); g.fillRect(x0b + k * (bw + gap), cy + H * .2 - h, bw, h); } }
  else if (kind === 'alert') bang(H * .62, cy - H * .06);
  else if (kind === 'searching') { const r = H * .26; g.lineWidth = lw * .75; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.arc(cx, cy, lw * .5, 0, Math.PI * 2); g.fill();
    g.save(); g.translate(cx, cy); g.rotate(t * 1.6); for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(0, -r * .55); g.lineTo(0, -r * 1.32); g.stroke(); } g.restore(); }
  else if (kind === 'thinking') { for (let k = -1; k <= 1; k++) { const on = Math.floor(t * 3) % 3 === k + 1; g.globalAlpha = on ? 1 : .35; g.beginPath(); g.arc(cx + k * W * .12, cy + (on ? -H * .04 : 0), H * .055, 0, Math.PI * 2); g.fill(); } g.globalAlpha = 1; }
  else if (kind === 'directing') { const w = H * .13, s0 = (t * 1.8) % 1; for (let k = 0; k < 3; k++) { const ph = (k + s0) / 3, x = cx - W * .2 + ph * W * .4; g.globalAlpha = Math.sin(ph * Math.PI); g.beginPath(); g.moveTo(x - w * .5, cy - w); g.lineTo(x + w * .5, cy); g.lineTo(x - w * .5, cy + w); g.stroke(); } g.globalAlpha = 1; }
  else if (warn) { const r = H * .36, blink = .7 + .3 * Math.sin(t * 6); g.globalAlpha = blink; g.lineWidth = lw * .8; g.beginPath(); g.moveTo(cx, cy - r); g.lineTo(cx + r * 1.1, cy + r * .78); g.lineTo(cx - r * 1.1, cy + r * .78); g.closePath(); g.stroke(); g.lineWidth = lw * .7; bang(r * .8, cy + r * .1); g.globalAlpha = 1; }
  else { for (const s of [-1, 1]) { const w = H * .26, h = H * .16; g.beginPath(); g.roundRect(cx + s * ex - w / 2, ey - h / 2, w, h, h / 2); g.fill(); }
    g.lineWidth = lw * .7; g.beginPath(); g.moveTo(cx - H * .09, cy + H * .2); g.lineTo(cx + H * .09, cy + H * .2); g.stroke(); }
  g.restore(); }
/* (Dec 9, his "load hitches") THE FACE: a small 512 x 250 canvas, copied into the map's + the glow map's face strip on the GPU (copyTextureToTexture: one
   sub-upload of the strip, not a 1024 x 1280 re-upload). Drawn only when the face changes; the animated faces at ~8 Hz. The glow mask itself is baked into
   the GLB (was a 1.3 M-pixel loop at run time). */
function hbFaceStrip(t) { if (!HB.ready || !HB.mat || !HB.mat.map) return; if (!HB.fcv) { HB.fcv = document.createElement('canvas'); HB.fcv.width = 512; HB.fcv.height = 250; HB.fct = new THREE.CanvasTexture(HB.fcv); HB.fct.flipY = false; }
  hbFaceDraw(HB.fcv.getContext('2d'), 0, 0, 512, 250, HB.face, t || 0); const k = HB.mat.map.image.width / 1024, at = new THREE.Vector2(0, Math.round(1027 * k));
  try { renderer.copyTextureToTexture(HB.fct, HB.mat.map, null, at); if (HB.mat.emissiveMap) renderer.copyTextureToTexture(HB.fct, HB.mat.emissiveMap, null, at); } catch (e) { HB.err++; } }
/* THE HEAD LIGHT, faked (was a real SpotLight: adding it changed the scene's light count = EVERY lit material recompiled, 68 programs in one frame): the
   visible cone from the eye + a lit pool on the ground where the cone lands (an additive soft ellipse, stretched along the beam). No light, no recompile. */
function hbGlowTex(stops) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 2, 64, 64, 62); for (const [o, col] of stops) gr.addColorStop(o, col); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); }
function hbBuild() { if (HB.g || HB.loading) return; HB.loading = true; HB.tLoad = performance.now();
  gltfLoader.load(HB.file + '?v=' + BUILD, gl => { const root = HB.g = new THREE.Group(); root.name = 'helper robot'; const sc = gl.scene; root.add(sc);
    sc.traverse(o => { if (o.isSkinnedMesh) { HB.mesh = o; o.frustumCulled = false; o.castShadow = true; o.receiveShadow = true; HB.mat = o.material; } if (o.isBone) { HB.bones[o.name] = o; HB.rest[o.name] = { p: o.position.clone(), q: o.quaternion.clone() }; } });
    HB.mat.roughness = .55; HB.mat.metalness = .25; HB.mat.emissive.setRGB(1, 1, 1);
    const eye = HB.bones.eye;
    { const L = 3.2, geo = new THREE.ConeGeometry(L * Math.tan(.38), L, 24, 1, true); geo.translate(0, -L / 2, 0); geo.rotateX(-Math.PI / 2 - Math.atan2(1.7, 3.2)); const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
        uniforms: { uK: { value: .12 } }, vertexShader: 'varying float vD; void main(){ vD = clamp(length(position) / 3.2, 0., 1.); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: 'uniform float uK; varying float vD; void main(){ float a = uK * (1. - vD) * (1. - vD) * smoothstep(0., .08, vD); gl_FragColor = vec4(vec3(.55, .95, 1.) * a, a); }' });
      HB.beam = new THREE.Mesh(geo, mat); HB.beam.position.set(0, 0, .02); HB.beam.renderOrder = 5; eye.add(HB.beam); HB.aim = new THREE.Object3D(); HB.aim.position.set(0, -1.7, 3.2); eye.add(HB.aim); }
    HB.shim = []; if (typeof SFJ_FS !== 'undefined') { const pl = new THREE.PlaneGeometry(.42, .9); pl.translate(0, -.45, 0); for (let k = 0; k < 2; k++) { const m = new THREE.Mesh(pl, new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uC: { value: new THREE.Color(.4, .85, 1) } }, vertexShader: SFJ_VS, fragmentShader: SFJ_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false }));
        m.position.y = -.04; m.rotation.y = k * Math.PI / 2 + .3; m.renderOrder = 4; HB.bones.root.add(m); HB.shim.push(m); } }
    const decal = (tex, w) => new THREE.Mesh(new THREE.PlaneGeometry(w, w).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    HB.pool = decal(hbGlowTex([[0, 'rgba(120,240,255,0)'], [.35, 'rgba(120,240,255,.55)'], [.6, 'rgba(80,200,255,.22)'], [1, 'rgba(60,160,255,0)']]), 1.3);
    HB.lit = decal(hbGlowTex([[0, 'rgba(225,252,255,.85)'], [.45, 'rgba(170,240,255,.38)'], [1, 'rgba(120,220,255,0)']]), 1);
    for (const s of ['L', 'R']) { const hp = HB.bones['hand_' + s].getWorldPosition(new THREE.Vector3()), ds = [0, 1, 2].map(i => HB.bones['fing_' + s + '_' + i].getWorldPosition(new THREE.Vector3()).sub(hp)), avg = ds.reduce((a, b) => a.clone().add(b), new THREE.Vector3()).normalize();
      ds.forEach((d, i) => { const ax = new THREE.Vector3().crossVectors(d, avg); if (ax.lengthSq() < 1e-8) ax.set(0, 0, 1); HB.bones['fing_' + s + '_' + i].userData.ax = ax.normalize(); }); }
    HB.loading = false; HB.warm = 1; HB.tParsed = performance.now(); }, undefined, e => { HB.loading = false; HB.err++; console.warn('helper robot', e); }); }
/* the pre-warm, one step a frame, hidden (not in the scene yet): the map, the glow map, then every program (async: KHR_parallel_shader_compile where
   the device has it); only then is it added. Steps it took are timed (HB.warmLog). */
function hbWarmStep() { const t0 = performance.now(), M = HB.mat, step = HB.warm;
  if (step === 1) { if (M.map) renderer.initTexture(M.map); HB.warm = 2; }
  else if (step === 2) { if (M.emissiveMap) renderer.initTexture(M.emissiveMap); HB.warm = 3; }
  else if (step === 3) { HB.warm = 4; const G = new THREE.Group(); G.add(HB.pool, HB.lit); HB.g.add(G);
    const done = () => { HB.g.remove(G); scene.add(HB.pool, HB.lit); scene.add(HB.g); HB.ready = true; HB.warm = 9; hbFaceStrip(HB.t); hbLight(); if (HB.on && !HB.ext) hbPlace(); HB.tReady = performance.now(); };
    (renderer.compileAsync ? renderer.compileAsync(HB.g, camera, scene) : Promise.resolve(renderer.compile(HB.g, camera, scene))).then(done, done); }
  (HB.warmLog = HB.warmLog || []).push([step, +(performance.now() - t0).toFixed(1)]); }
function hbPlace() { if (!HB.g || !player) return; const P = player; let best = null;   /* (on its own: the nearest clear, flat 3 m patch round her -- not against a wall / in crates) */
  for (let r = 3; r <= 24 && !best; r += 1.5) for (let a = 0; a < 6.283; a += .3) { const x = P.pos.x + Math.sin(P.yaw + a) * r, z = P.pos.z + Math.cos(P.yaw + a) * r, gy = floorBelow(x, z, P.pos.y + 3); let ok = Math.abs(gy - P.pos.y) < 1.2;
    for (let dx = -1.5; dx <= 1.5 && ok; dx += .75) for (let dz = -1.5; dz <= 1.5 && ok; dz += .75) { if (Math.abs(floorBelow(x + dx, z + dz, gy + 3) - gy) > .15) ok = false; for (const h of [.6, 1.4, 2.4]) if (wSolid(_hbV.set(x + dx, gy + h, z + dz))) ok = false; }
    if (ok) { best = { x, z, gy }; break; } }
  if (!best) { const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw); best = { x: P.pos.x + fx * 3, z: P.pos.z + fz * 3 }; best.gy = groundUnder(best.x, best.z, P.pos.y + 2); }
  HB.home = new THREE.Vector3(best.x, best.gy + HB.hover, best.z); HB.yaw = Math.atan2(P.pos.x - best.x, P.pos.z - best.z); }
function hbLight() { if (!HB.beam) return; HB.beam.visible = HB.light; HB.lit.visible = HB.light; }
const _hbQ = new THREE.Quaternion(), _hbE = new THREE.Euler(), _hbV = new THREE.Vector3();
function hbRot(name, x, y, z) { const b = HB.bones[name], r = HB.rest[name]; if (!b) return; b.quaternion.copy(r.q).multiply(_hbQ.setFromEuler(_hbE.set(x, y, z))); }
/* HB.ext = { home, dy, vis, yaw } -- another system drives where it is (the 05x summon puck): it shows + idles there, whatever HB.on says */
/* (Dec 9, his "he doesn't follow") THE FOLLOW (HB.on, HB.follow): beside her in the camera's frame at her shoulder height (HB.fol: sx / back / up), on
   the side with room (flips when a wall is there; over her shoulder when both are blocked), pulled by a damped spring like the drone's CLOSE leash
   (HB.fol.K / C), facing where she is going (her heading when she moves, her when she stands); the head looks at the nearest robot within 18 m, else her.
   Nothing more yet: no combat, no tasks. */
const _hbT = new THREE.Vector3(), _hbW = new THREE.Vector3();
function hbFollow(dt) { const P = player, F = HB.fol; if (!HB.home || !HB.vel) { HB.vel = new THREE.Vector3(); hbPlace(); if (!HB.home) return; }
  /* (Dec 9, 1453 on his phone: "he doesn't follow me, he doesn't do anything") 1.5 m beside + 1.6 m behind her is OFF SCREEN in portrait (her camera
     shows ~1.4 m either side of her): the spot is now placed IN THE CAMERA'S FRAME like the drone's CLOSE leash -- F.sx of the screen's half-width to
     one side, F.back m nearer the camera than her, at her shoulder height (F.up) -- so he is always in view beside her */
  const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw); let side = HB.side || -1; camera.updateMatrixWorld();
  const dep = Math.max(2, camera.position.distanceTo(_hbW.set(P.pos.x, P.pos.y + 1.2, P.pos.z)) - F.back), tv = Math.tan(camera.fov * Math.PI / 360), th = tv * camera.aspect;
  const hc = _hbW.set(P.pos.x, P.pos.y + 1.2, P.pos.z).applyMatrix4(camera.matrixWorldInverse), hx0 = hc.z < -.1 ? hc.x * dep / -hc.z : 0;   /* (her own place on screen: the camera does not centre her) */
  const spot = sd => { _hbT.set(clamp(hx0 + F.sx * sd * th * dep, -.68 * th * dep, .68 * th * dep), 0, -dep).applyMatrix4(camera.matrixWorld); _hbT.y = P.pos.y + F.up; return _hbT; }, clear = v => !wSolid(_hbW.set(v.x, v.y, v.z)) && !wSolid(_hbW.set(v.x, v.y + .45, v.z)) && !wSolid(_hbW.set((v.x + P.pos.x) / 2, v.y + .2, (v.z + P.pos.z) / 2));   /* (his body's own height: a probe under him hit the floor tiles = 'blocked' everywhere) */
  if (!clear(spot(side))) { if (clear(spot(-side))) side = -side; else _hbT.set(P.pos.x - fx * .5, P.pos.y + 2.25, P.pos.z - fz * .5); }   /* (no room either side: just over her head, never in front of her) */ else spot(side); HB.side = side;
  _hbT.y = Math.max(_hbT.y, groundUnder(_hbT.x, _hbT.z, _hbT.y + 1) + .45);
  if (HB.home.distanceTo(_hbT) > 14) { HB.home.copy(_hbT); HB.vel.set(0, 0, 0); }   /* (left behind: a warp, a respawn) */
  HB.vel.addScaledVector(_hbW.subVectors(_hbT, HB.home), F.K * dt).multiplyScalar(Math.max(0, 1 - F.C * dt)); HB.home.addScaledVector(HB.vel, dt);
  const sp = Math.hypot(P.vel.x, P.vel.z), want = sp > 1.2 ? Math.atan2(P.vel.x, P.vel.z) : Math.atan2(P.pos.x - HB.home.x, P.pos.z - HB.home.z); let dy = want - HB.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); HB.yaw += dy * Math.min(1, dt * 3.2);
  // the head's target: the nearest standing robot in 18 m, else her head
  let tg = null, best = 18 * 18; if (typeof BOT !== 'undefined' && BOT.list) for (const B of BOT.list) { if (B.down) continue; const d = B.pos.distanceToSquared(HB.home); if (d < best) { best = d; tg = B.pos; } }
  if (tg) _hbW.set(tg.x, tg.y + 1.2, tg.z); else _hbW.set(P.pos.x, P.pos.y + 1.5, P.pos.z); const hx = _hbW.x - HB.home.x, hz = _hbW.z - HB.home.z, hy = _hbW.y - (HB.home.y + .5);
  let ly = Math.atan2(hx, hz) - HB.yaw; ly = Math.atan2(Math.sin(ly), Math.cos(ly)); HB.look.ty = clamp(ly, -1.2, 1.2); HB.look.tp = clamp(-Math.atan2(hy, Math.hypot(hx, hz)), -.5, .4); HB.look.t = 1; HB.lookAt = tg ? 'robot' : 'her'; }
function hbTick(dt) { const X = HB.ext; if (!HB.on && !X) { if (HB.g) { HB.g.visible = false; if (HB.pool) { HB.pool.visible = false; HB.lit.visible = false; } } return; } if (selecting) return;
  if (!HB.g) { if (model && player) hbBuild(); return; } if (!HB.ready) { if (HB.warm > 0 && HB.warm < 4) hbWarmStep(); return; }
  const t = (HB.t += dt); if (X) { HB.home = X.home; HB.yaw = X.yaw ?? HB.yaw; } else if (HB.follow) hbFollow(dt); else if (!HB.home) hbPlace(); if (!HB.home) return;
  const vis = X ? X.vis !== false : true; HB.g.visible = vis; HB.pool.visible = vis; HB.lit.visible = vis && HB.light; if (!vis) return;
  // the hover: a bob + a lazy sway, facing its yaw
  const bob = Math.sin(t * 1.6) * .07, B = HB.bones; HB.g.position.set(HB.home.x, HB.home.y + bob + (X ? X.dy || 0 : 0), HB.home.z); HB.g.rotation.set(Math.sin(t * .9 + 1) * .04, HB.yaw + Math.sin(t * .37) * .12, Math.sin(t * .7) * .05);
  /* (Dec 9 fix, his: "forearms bend the wrong way") the arm bones rest along +-x with identity frames, the robot faces +z: a +y turn swings +x toward -z,
     so for the L arm (+x, sg -1) FORWARD is a -y turn = sg * (+); it was sg * (-) = the elbows bent backward. (1453's pose still read wrong on his phone: the upper arm hung 60 deg and the forearm swung forward.) NOW HIS SHEET'S POSE: the upper arm OUT with a small droop, the forearm hanging DOWN from the elbow (+ a little forward), the claws under it. The
     forearm's pivot is now the ELBOW (the GLB rebuilt: his FBX forearm origin sat at its wrist end, so it swung off the upper arm). */
  // the arms: hang (the T-pose's arms down), float with a lag behind the bob; the forearms forward + in; the claws open / close
  for (const s of ['L', 'R']) { const sg = s === 'L' ? -1 : 1, lag = Math.sin(t * 1.6 - .7 + (s === 'L' ? 0 : .4)) * .09;
    hbRot('arm_' + s, 0, sg * HB.pose.armY, sg * (HB.pose.armZ + lag)); hbRot('fore_' + s, 0, sg * HB.pose.foreY, sg * (HB.pose.foreZ + lag * .6)); hbRot('hand_' + s, 0, 0, sg * .1 + Math.sin(t * 1.1 + (s === 'L' ? 0 : 2)) * .08);
    const open = .22 + .18 * Math.sin(t * .8 + (s === 'L' ? 0 : 1.7)); for (let i = 0; i < 3; i++) { const f = B['fing_' + s + '_' + i], r = HB.rest[f.name]; f.quaternion.copy(r.q).multiply(_hbQ.setFromAxisAngle(f.userData.ax, -open + .2)); } }
  // the head: looks around now and then (eased) -- or, following, at a robot / her; the antenna lags the bob
  const L = HB.look; if ((L.t -= dt) <= 0) { L.t = rand(2.2, 5); L.ty = Math.random() < .3 ? 0 : rand(-.9, .9); L.tp = rand(-.25, .18); }
  L.y = damp(L.y, L.ty, 3.2, dt); L.p = damp(L.p, L.tp, 3.2, dt); hbRot('head', L.p, L.y, 0); hbRot('antenna', Math.sin(t * 1.6 - 1.3) * .08, 0, Math.sin(t * 1.1 - 1.6) * .1);
  // glow: brighter at night; the shimmer + the ground ring
  const night = typeof TIME !== 'undefined' ? Math.max(TIME.f || 0, (TIME.e || 0) * .6) : 0; HB.mat.emissiveIntensity = HB.glowDay + (HB.glowNight - HB.glowDay) * night + (HB.flick || 0);   /* (+ HB.flick: the 05x puck's materialise flicker) */
  for (const m of HB.shim) m.material.uniforms.uT.value = t;
  if (HB_ANIM.has(HB.face) && (HB.faceT = (HB.faceT || 0) - dt) <= 0) { HB.faceT = .125; hbFaceStrip(t); }   /* the animated faces, ~8 Hz, the strip only */
  HB.g.updateMatrixWorld(true); const rp = B.root.getWorldPosition(_hbV), gy = groundUnder(rp.x, rp.z, rp.y); HB.pool.position.set(rp.x, gy + .03, rp.z); const hgt = Math.max(.2, rp.y - gy); HB.pool.scale.setScalar(.7 + hgt * .35); HB.pool.material.opacity = clamp(1.1 - hgt * .35, .15, .9) * (.75 + .25 * Math.sin(t * 9));
  // the head light's pool: where the eye's cone meets the ground (stretched along it, fading with range)
  if (HB.light) { const E = B.eye.getWorldPosition(_hbT), A = HB.aim.getWorldPosition(_hbW).sub(E); let ok = A.y < -.05;
    if (ok) { let g = groundUnder(E.x, E.z, E.y), k = (g - E.y) / A.y; const hx = E.x + A.x * k, hz = E.z + A.z * k; g = groundUnder(hx, hz, E.y); k = (g - E.y) / A.y; ok = k > 0 && k < 3.2;
      if (ok) { const d = A.length() * k, hor = Math.hypot(A.x, A.z) || 1, str = clamp(A.length() / Math.max(.2, -A.y), 1, 2.6); HB.lit.position.set(E.x + A.x * k, g + .035, E.z + A.z * k); HB.lit.rotation.set(0, Math.atan2(A.x, A.z), 0);
        const w = .55 + d * .32; HB.lit.scale.set(w, 1, w * str); HB.lit.material.opacity = clamp(1.25 - d * .16, .2, 1) * (HB.mat.emissiveIntensity > 1.5 ? 1 : .75); } }
    HB.lit.visible = ok; } }
// ---- perf + debug
setTimeout(() => { if (typeof perfRow !== 'function') return; const row = (lbl, fn, tap) => { const b = document.createElement('button'), l = () => b.textContent = lbl + ': ' + fn(); l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); tap(); l(); }); perfRow('PLAYER & MOVES', b); };
  row('HELPER ROBOT (DEV: follows her)', () => HB.on ? 'ON' : 'OFF', () => { HB.on = !HB.on; try { localStorage.setItem('jax.hbdev', HB.on ? '1' : '0'); } catch (e) {} HB.home = null; });
  row('ROBOT HEAD LIGHT', () => HB.light ? 'ON (spot + beam)' : 'OFF', () => { HB.light = !HB.light; try { localStorage.setItem('jax.hblight', HB.light ? '1' : '0'); } catch (e) {} hbLight(); });
  row('ROBOT FACE', () => HB.face.toUpperCase(), () => { HB.face = HB_FACES[(HB_FACES.indexOf(HB.face) + 1) % HB_FACES.length]; try { localStorage.setItem('jax.hbface', HB.face); } catch (e) {} hbFaceStrip(HB.t); }); }, 0);
setTimeout(() => { if (window.JAX) window.JAX.hb = { HB, face: f => { HB.face = f; hbFaceStrip(HB.t); }, faces: HB_FACES, light: on => { HB.light = !!on; hbLight(); }, place: () => hbPlace(), look: (y, p) => { HB.look.ty = y; HB.look.tp = p; HB.look.t = 99; }, follow: on => { HB.follow = !!on; if (!on) HB.home = null; } }; }, 0);
