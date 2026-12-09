// ---------------------------------------------------------------- THE HELPER ROBOT, rig + look pass (his model models/powerups/helper_robot_01.fbx + his reference
// sheet images/feedback/colin_helper_robot_refsheet.webp). DESIGNED IN ISOLATION: a DEV placement only (?sb=robot, or perf HELPER ROBOT (DEV): ON = 3 m in front
// of her) -- no behaviour yet (follow / dock / carry / tasks / the summon are undecided). It is NOT the helper drone (12c) and replaces nothing.
//   THE ASSET: models/powerups/helper_robot_01.glb, converted from his FBX (tools: the FBX parts baked + merged): ONE SkinnedMesh, one material, one draw,
//   3354 tris, a RIGID rig of 21 bones -- root (the thruster) > body > head (split off the body chunk: the small box with the camera-eye lens) + its eye,
//   antenna (split off too: it sways), arm_/fore_/hand_/fing_{L,R}_0..2 at the FBX pivots, + per hand the two prop bones weapon_{L,R} and prop_{L,R} (rig
//   rule). L = the robot's left (+x, facing +z = its screen). Its texture: his 1024 atlas on top of a 1024 x 1280 map; the strip under it is the FACE (a
//   quad on the screen glass, part of the same mesh): hbFaceDraw paints it -- FACE: HAPPY (his ^ ^) / NEUTRAL / ALERT (perf), swappable at run time.
//   THE GLOW: the cyan bits (screen, eye, canisters, thruster ring, antenna tube) glow: an emissive mask made from the map's cyan pixels, brighter at night.
//   THE HEAD LIGHT: a real SpotLight from the eye, turning with the head, lighting the ground / walls; a faint visible beam (a cone, additive, fading); a
//   switch (HEAD LIGHT: ON / OFF -- off = intensity 0, no recompile). THE THRUSTER: a heat shimmer (the freighter's crossed-plane shader) + a soft cyan ring
//   of light on the ground under it, never a glow ball. THE IDLE: a calm hover bob + sway, the arms hanging and floating with a lag, the forearms swinging,
//   the claws opening / closing a little, the head looking around now and then, the antenna lagging the bob.
const HB = { on: /[?&]sb=robot\b/.test(location.search) || (() => { try { return localStorage.getItem('jax.hbdev') === '1'; } catch (e) { return false; } })(), file: 'models/powerups/helper_robot_01.glb',
  light: (() => { try { return localStorage.getItem('jax.hblight') !== '0'; } catch (e) { return true; } })(), face: (() => { try { return localStorage.getItem('jax.hbface') || 'happy'; } catch (e) { return 'happy'; } })(),
  faces: null, g: null, loading: false, t: 0, bones: {}, rest: {}, look: { y: 0, p: 0, ty: 0, tp: 0, t: 1.5 }, err: 0, hover: 1.35, pinkK: .4, glowDay: .8, glowNight: 2.6 };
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
/* the strip only (the colour map + its glow), for the animated faces + a swap after the first paint */
function hbFaceStrip(t) { if (!HB.cv) return hbPaint(); const k = HB.cv.width / 1024, a = [0, 1027 * k, 512 * k, 250 * k];
  hbFaceDraw(HB.cv.getContext('2d'), ...a, HB.face, t); hbFaceDraw(HB.ev.getContext('2d'), ...a, HB.face, t);   /* (the glow map's strip: the same face -- its glass is near-black, its glyphs glow) */
  HB.tex.needsUpdate = true; HB.etex.needsUpdate = true; }
// the map -> a canvas (the face repainted in its strip) + the emissive mask (its cyan pixels)
function hbPaint() { const M = HB.mat, img = HB.img; if (!M || !img) return; const W = img.width, H = img.height, k = W / 1024;
  if (!HB.cv) { HB.cv = document.createElement('canvas'); HB.cv.width = W; HB.cv.height = H; HB.ev = document.createElement('canvas'); HB.ev.width = W; HB.ev.height = H; }
  const g = HB.cv.getContext('2d'); g.drawImage(img, 0, 0, W, H); hbFaceDraw(g, 0, 1027 * k, 512 * k, 250 * k, HB.face, HB.t || 0);
  const d = g.getImageData(0, 0, W, H), e = HB.ev.getContext('2d'), o = e.createImageData(W, H), a = d.data, b = o.data;
  /* (Dec 9, his: "thorough glowing bits") by HUE, soft: cyan / teal (the screen, the eye lens, the canisters, the thruster ring, the antenna tube, the
     vents) glow in full by their brightness; the bright PINK accents (claw tips, the antenna tip, the triangles, the stripes) glow at HB.pinkK */
  for (let i = 0; i < a.length; i += 4) { const r = a[i] / 255, gg = a[i + 1] / 255, bb = a[i + 2] / 255, mx = Math.max(r, gg, bb), mn = Math.min(r, gg, bb), dd = mx - mn, sat = mx > 0 ? dd / mx : 0; let k = 0;
    if (dd > 1e-3) { let h = mx === r ? ((gg - bb) / dd) % 6 : mx === gg ? (bb - r) / dd + 2 : (r - gg) / dd + 4; h *= 60; if (h < 0) h += 360;
      if (h >= 160 && h <= 205 && sat > .35 && mx > .28) k = Math.min(1, (mx - .28) / .5) * Math.min(1, (sat - .35) / .3);
      else if (h >= 300 && h <= 345 && sat > .55 && mx > .6) k = Math.min(1, (mx - .6) / .3) * HB.pinkK; }
    b[i] = a[i] * k; b[i + 1] = a[i + 1] * k; b[i + 2] = a[i + 2] * k; b[i + 3] = 255; }
  e.putImageData(o, 0, 0);
  if (!HB.tex) { HB.tex = new THREE.CanvasTexture(HB.cv); HB.etex = new THREE.CanvasTexture(HB.ev); for (const t of [HB.tex, HB.etex]) { t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; } M.map = HB.tex; M.emissiveMap = HB.etex; M.emissive = new THREE.Color(1, 1, 1); M.needsUpdate = true; }
  else { HB.tex.needsUpdate = true; HB.etex.needsUpdate = true; } }
function hbBuild() { if (HB.g || HB.loading) return; HB.loading = true;
  gltfLoader.load(HB.file + '?v=' + BUILD, gl => { const root = HB.g = new THREE.Group(); root.name = 'helper robot'; const sc = gl.scene; root.add(sc);
    sc.traverse(o => { if (o.isSkinnedMesh) { HB.mesh = o; o.frustumCulled = false; o.castShadow = true; o.receiveShadow = true; HB.mat = o.material; } if (o.isBone) { HB.bones[o.name] = o; HB.rest[o.name] = { p: o.position.clone(), q: o.quaternion.clone() }; } });
    HB.img = HB.mat.map && HB.mat.map.image; HB.mat.roughness = .55; HB.mat.metalness = .25; try { hbPaint(); } catch (e) { console.warn('hb paint', e); }
    // the head light: a spot from the eye, aimed along the head's forward, a little down; a faint beam cone
    const eye = HB.bones.eye, sp = HB.spot = new THREE.SpotLight(0xbff8ff, 0, 14, .42, .55, 1.4); sp.position.set(0, 0, .08); eye.add(sp); const tg = new THREE.Object3D(); tg.position.set(0, -1.7, 3.2); eye.add(tg); sp.target = tg;
    { const L = 3.2, geo = new THREE.ConeGeometry(L * Math.tan(.38), L, 24, 1, true); geo.translate(0, -L / 2, 0); geo.rotateX(-Math.PI / 2 - Math.atan2(1.7, 3.2)); const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
        uniforms: { uK: { value: .12 } }, vertexShader: 'varying float vD; void main(){ vD = clamp(length(position) / 3.2, 0., 1.); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: 'uniform float uK; varying float vD; void main(){ float a = uK * (1. - vD) * (1. - vD) * smoothstep(0., .08, vD); gl_FragColor = vec4(vec3(.55, .95, 1.) * a, a); }' });
      HB.beam = new THREE.Mesh(geo, mat); HB.beam.position.set(0, 0, .02); HB.beam.renderOrder = 5; eye.add(HB.beam); }
    // the thruster: a heat shimmer (05u's shader) + a soft ring of cyan light on the ground under it
    HB.shim = []; if (typeof SFJ_FS !== 'undefined') { const pl = new THREE.PlaneGeometry(.42, .9); pl.translate(0, -.45, 0); for (let k = 0; k < 2; k++) { const m = new THREE.Mesh(pl, new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uC: { value: new THREE.Color(.4, .85, 1) } }, vertexShader: SFJ_VS, fragmentShader: SFJ_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false }));
        m.position.y = -.04; m.rotation.y = k * Math.PI / 2 + .3; m.renderOrder = 4; HB.bones.root.add(m); HB.shim.push(m); } }
    { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 6, 64, 64, 62); gr.addColorStop(0, 'rgba(120,240,255,.0)'); gr.addColorStop(.35, 'rgba(120,240,255,.55)'); gr.addColorStop(.6, 'rgba(80,200,255,.22)'); gr.addColorStop(1, 'rgba(60,160,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
      const t = new THREE.CanvasTexture(c); HB.pool = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 })); scene.add(HB.pool); }
    // the idle's per-finger curl axes (toward the claw's centre line)
    for (const s of ['L', 'R']) { const hp = HB.bones['hand_' + s].getWorldPosition(new THREE.Vector3()), ds = [0, 1, 2].map(i => HB.bones['fing_' + s + '_' + i].getWorldPosition(new THREE.Vector3()).sub(hp)), avg = ds.reduce((a, b) => a.add(b), new THREE.Vector3()).normalize();
      ds.forEach((d, i) => { const ax = new THREE.Vector3().crossVectors(d, avg); if (ax.lengthSq() < 1e-8) ax.set(0, 0, 1); HB.bones['fing_' + s + '_' + i].userData.ax = ax.normalize(); }); }
    scene.add(root); HB.loading = false; hbPlace(); hbLight(); }, undefined, e => { HB.loading = false; HB.err++; console.warn('helper robot', e); }); }
function hbPlace() { if (!HB.g || !player) return; const P = player; let best = null;   /* (on its own: the nearest clear, flat 3 m patch round her -- not against a wall / in crates) */
  for (let r = 3; r <= 24 && !best; r += 1.5) for (let a = 0; a < 6.283; a += .3) { const x = P.pos.x + Math.sin(P.yaw + a) * r, z = P.pos.z + Math.cos(P.yaw + a) * r, gy = floorBelow(x, z, P.pos.y + 3); let ok = Math.abs(gy - P.pos.y) < 1.2;
    for (let dx = -1.5; dx <= 1.5 && ok; dx += .75) for (let dz = -1.5; dz <= 1.5 && ok; dz += .75) { if (Math.abs(floorBelow(x + dx, z + dz, gy + 3) - gy) > .15) ok = false; for (const h of [.6, 1.4, 2.4]) if (wSolid(_hbV.set(x + dx, gy + h, z + dz))) ok = false; }
    if (ok) { best = { x, z, gy }; break; } }
  if (!best) { const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw); best = { x: P.pos.x + fx * 3, z: P.pos.z + fz * 3 }; best.gy = groundUnder(best.x, best.z, P.pos.y + 2); }
  HB.home = new THREE.Vector3(best.x, best.gy + HB.hover, best.z); HB.yaw = Math.atan2(P.pos.x - best.x, P.pos.z - best.z); }
function hbLight() { if (!HB.spot) return; HB.spot.intensity = HB.light ? 14 : 0; HB.beam.visible = HB.light; }
const _hbQ = new THREE.Quaternion(), _hbE = new THREE.Euler(), _hbV = new THREE.Vector3();
function hbRot(name, x, y, z) { const b = HB.bones[name], r = HB.rest[name]; if (!b) return; b.quaternion.copy(r.q).multiply(_hbQ.setFromEuler(_hbE.set(x, y, z))); }
/* HB.ext = { home, dy, vis, yaw } -- another system drives where it is (the 05x summon puck): it shows + idles there, whatever HB.on says */
function hbTick(dt) { const X = HB.ext; if (!HB.on && !X) { if (HB.g) { HB.g.visible = false; HB.pool.visible = false; if (HB.spot) HB.spot.intensity = 0; } return; } if (selecting) return;
  if (!HB.g) { if (model && player) hbBuild(); return; } if (X) { HB.home = X.home; HB.yaw = X.yaw ?? HB.yaw; } if (!HB.home) hbPlace(); if (!HB.home) return; const vis = X ? X.vis !== false : true; HB.g.visible = vis; HB.pool.visible = vis; if (!vis) { if (HB.spot) HB.spot.intensity = 0; return; } if (HB.spot) HB.spot.intensity = HB.light ? 14 : 0; const t = HB.t += dt;
  // the hover: a bob + a lazy sway, facing its yaw
  const bob = Math.sin(t * 1.6) * .07, B = HB.bones; HB.g.position.set(HB.home.x, HB.home.y + bob + (X ? X.dy || 0 : 0), HB.home.z); HB.g.rotation.set(Math.sin(t * .9 + 1) * .04, HB.yaw + Math.sin(t * .37) * .12, Math.sin(t * .7) * .05);
  // the arms: hang (the T-pose's arms down), float with a lag behind the bob; the forearms forward + in; the claws open / close
  for (const s of ['L', 'R']) { const sg = s === 'L' ? -1 : 1, lag = Math.sin(t * 1.6 - .7 + (s === 'L' ? 0 : .4)) * .09;
    hbRot('arm_' + s, 0, sg * -.15, sg * (1.05 + lag)); hbRot('fore_' + s, sg * .0, sg * -.55, sg * (.35 + lag * .6)); hbRot('hand_' + s, 0, 0, sg * .1 + Math.sin(t * 1.1 + (s === 'L' ? 0 : 2)) * .08);
    const open = .22 + .18 * Math.sin(t * .8 + (s === 'L' ? 0 : 1.7)); for (let i = 0; i < 3; i++) { const f = B['fing_' + s + '_' + i], r = HB.rest[f.name]; f.quaternion.copy(r.q).multiply(_hbQ.setFromAxisAngle(f.userData.ax, -open + .2)); } }
  // the head: looks around now and then (eased); the antenna lags the bob
  const L = HB.look; if ((L.t -= dt) <= 0) { L.t = rand(2.2, 5); L.ty = Math.random() < .3 ? 0 : rand(-.9, .9); L.tp = rand(-.25, .18); }
  L.y = damp(L.y, L.ty, 3.2, dt); L.p = damp(L.p, L.tp, 3.2, dt); hbRot('head', L.p, L.y, 0); hbRot('antenna', Math.sin(t * 1.6 - 1.3) * .08, 0, Math.sin(t * 1.1 - 1.6) * .1);
  // glow: brighter at night; the shimmer + the ground ring
  const night = typeof TIME !== 'undefined' ? Math.max(TIME.f || 0, (TIME.e || 0) * .6) : 0; HB.mat.emissiveIntensity = HB.glowDay + (HB.glowNight - HB.glowDay) * night + (HB.flick || 0);   /* (+ HB.flick: the 05x puck's materialise flicker) */
  for (const m of HB.shim) m.material.uniforms.uT.value = t;
  if (HB_ANIM.has(HB.face) && (HB.faceT = (HB.faceT || 0) - dt) <= 0) { HB.faceT = .1; hbFaceStrip(t); }   /* the animated faces, ~10 Hz, the strip only */
  HB.g.updateMatrixWorld(true); const rp = B.root.getWorldPosition(_hbV), gy = groundUnder(rp.x, rp.z, rp.y); HB.pool.position.set(rp.x, gy + .03, rp.z); const hgt = Math.max(.2, rp.y - gy); HB.pool.scale.setScalar(.7 + hgt * .35); HB.pool.material.opacity = clamp(1.1 - hgt * .35, .15, .9) * (.75 + .25 * Math.sin(t * 9)); }
// ---- perf + debug
setTimeout(() => { if (typeof perfRow !== 'function') return; const row = (lbl, fn, tap) => { const b = document.createElement('button'), l = () => b.textContent = lbl + ': ' + fn(); l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); tap(); l(); }); perfRow('PLAYER & MOVES', b); };
  row('HELPER ROBOT (DEV, 3 m in front of her)', () => HB.on ? 'ON' : 'OFF', () => { HB.on = !HB.on; try { localStorage.setItem('jax.hbdev', HB.on ? '1' : '0'); } catch (e) {} HB.home = null; });
  row('ROBOT HEAD LIGHT', () => HB.light ? 'ON (spot + beam)' : 'OFF', () => { HB.light = !HB.light; try { localStorage.setItem('jax.hblight', HB.light ? '1' : '0'); } catch (e) {} hbLight(); });
  row('ROBOT FACE', () => HB.face.toUpperCase(), () => { HB.face = HB_FACES[(HB_FACES.indexOf(HB.face) + 1) % HB_FACES.length]; try { localStorage.setItem('jax.hbface', HB.face); } catch (e) {} hbFaceStrip(HB.t); }); }, 0);
setTimeout(() => { if (window.JAX) window.JAX.hb = { HB, face: f => { HB.face = f; hbFaceStrip(HB.t); }, faces: HB_FACES, light: on => { HB.light = !!on; hbLight(); }, place: () => hbPlace(), look: (y, p) => { HB.look.ty = y; HB.look.tp = p; HB.look.t = 99; } }; }, 0);
