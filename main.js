// JAX -- twin-stick rocket sandbox. Three.js r180, native ES modules, no build step.
// The Gillie suit (Auto-Rig Pro, Mixamo-named bones, rifle clips baked from the retarget-anims library) runs around a
// voxel playground; rockets carve the voxels, unsupported pieces collapse, barrels chain, blasts rocket-jump you.
import * as THREE from 'three';
import { GLTFLoader } from './vendor/GLTFLoader.js';
import { DRACOLoader } from './vendor/DRACOLoader.js';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';
import { clone as skClone } from './vendor/SkeletonUtils.js';
import { makeGI } from './gi.js?v=102';
import { KL, LSU, LOOKU, kSweep, bevTag, postDraw } from './look.js?v=127';
import { NIGHTSKY, nightSkyBuild } from './nightsky.js';
import { cbox, kitMats, kitBuild, kitTick } from './kit.js?v=63';
import { ORB_KINDS, makeOrb, tickOrb, updateFX, plasmaBlast, fireworkStar, clusterPop, vortexPull, vortexBlast } from './fx_orbs.js?v=64';
import { buildSlice, SLICE } from './slice_arch.js?v=155';

const BUILD = 176;
document.getElementById('build').textContent = 'BUILD ' + BUILD;

// ---------------------------------------------------------------- renderer / scene
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', stencil: true }); // (stencil: the x-ray silhouette, build 127)
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xc8dcf8);
scene.fog = new THREE.Fog(0xbcd4ec, 45, 110); // CREAMY's aerial blue
const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 300);

const hemi = new THREE.HemisphereLight(0xb4cbff, 0x7d8aa0, .9); scene.add(hemi); // Korajin CREAMY shade: cool sky + ground, so shade is never grey or brown
const fill = new THREE.DirectionalLight(0x9fc0ff, .55); scene.add(fill, fill.target); // the cool fill, from opposite the sun
// IMAGE-BASED LIGHT: a painted sky gradient (warm horizon, blue zenith, warm ground bounce) prefiltered into an environment map,
// so every PBR surface gets soft coloured light from all sides instead of one sun + flat fill.
{
  const envScene = new THREE.Scene();
  const skyGeo = new THREE.SphereGeometry(10, 32, 16);
  const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: {}, vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `varying vec3 vP; void main(){ float y = vP.y;
      vec3 zen = vec3(.32,.55,.95), hor = vec3(1.0,.86,.68), gnd = vec3(.42,.36,.28);
      vec3 c = y > 0. ? mix(hor, zen, pow(y, .55)) : mix(hor * .8, gnd, pow(-y, .45));
      c += vec3(1.,.85,.6) * 2.5 * pow(max(0., dot(vP, normalize(vec3(-.5,.6,-.35)))), 24.); // the sun
      gl_FragColor = vec4(c, 1.); }` });
  envScene.add(new THREE.Mesh(skyGeo, skyMat));
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(envScene, .02).texture; scene.environmentIntensity = .75;
  pm.dispose();
}
// THE SELECT STAGE: a three-point light on him (warm key, cool rim from behind, soft fill), the world pulled back into haze
const selKey = new THREE.DirectionalLight(0xffe2c0, 0), selRim = new THREE.DirectionalLight(0x9fd0ff, 0), selFill = new THREE.DirectionalLight(0xffc9a0, 0);
scene.add(selKey, selKey.target, selRim, selRim.target, selFill, selFill.target);
let selK = 1;
function selLights(on, dt) {
  selK = damp(selK, on ? 1 : 0, 4, dt);
  const P = player, t = new THREE.Vector3(P.pos.x, P.pos.y + 1, P.pos.z);
  selKey.position.set(P.pos.x - 2.5, P.pos.y + 3.5, P.pos.z + 4); selKey.intensity = 2.4 * selK;
  selRim.position.set(P.pos.x + 2, P.pos.y + 2.8, P.pos.z - 3.5); selRim.intensity = 3.2 * selK;
  selFill.position.set(P.pos.x + 3.5, P.pos.y + .8, P.pos.z + 2.5); selFill.intensity = .8 * selK;
  for (const L of [selKey, selRim, selFill]) L.target.position.copy(t);
  const fn = CAM.fogNear || 45, ff = CAM.fogFar || 110;
  scene.fog.near = fn - (fn - 8) * selK; scene.fog.far = ff - (ff - 30) * selK;
  renderer.toneMappingExposure = 1.0 + .1 * selK;
}
const sun = new THREE.DirectionalLight(0xffdcae, 2.3);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 90 });
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);
// THE SKY: Korajin's painted sunset panorama (images/sky_sunset.webp = korajin images/hdri_game.webp) is the background AND the image
// light (prefiltered). Its painted sun sits at u .272 / ~18 deg up (Korajin's RWSKY.DAY), so the sun light comes from there.
const SKY = { file: './images/sky_sunset.webp', env: .65, u: .272, el: 18 * Math.PI / 180 };
// ---------------------------------------------------------------- TIME OF DAY: DAY / EVENING / NIGHT (the pill top right), eased between.
// Palettes after Korajin's NIGHT.pal (dusk sun / fog / hemi, the night's cold moon, blue hemi, deep fog, lowered exposure and env). At NIGHT
// Korajin's sky dome (nightsky.js: stars, Milky Way, shooting stars, the veiled moon, the aurora) fades in over the painted sky, the sun becomes
// the MOON (lit from the drawn moon), and the night lights come up: lamp posts, burning barrels, the light on the gun, the golems' eyes.
const TIME = { mode: 'NIGHT', e: 0, f: 0, sunOff: new THREE.Vector3(), order: ['DAY', 'EVENING', 'NIGHT'],
  P: { DAY:     { sun: 0xffdcae, sunI: 2.3, sky: 0xb4cbff, gnd: 0x7d8aa0, hemiI: .9, fog: 0xbcd4ec, fillI: .55, env: .65, exp: 1.0 },
       EVENING: { sun: 0xff8a4a, sunI: 1.7, sky: 0xd08a9a, gnd: 0x7a6478, hemiI: .78, fog: 0xc08a8a, fillI: .45, env: .5, exp: .95 },
       NIGHT:   { sun: 0x9cb6ff, sunI: .75, sky: 0x4a62b0, gnd: 0x1a2440, hemiI: .42, fog: 0x101a30, fillI: .12, env: .2, exp: .82 } } };
try { const v = localStorage.getItem('jax.time'); if (TIME.order.includes(v)) TIME.mode = v; } catch (e) {}
const nightG = new THREE.Group(); nightSkyBuild(nightG); nightG.scale.setScalar(.34); nightG.visible = false; scene.add(nightG);
// THE OTHER REALITY in the sky (his: "big weird alternate-reality things in the sky... tubes, glowing things, very cyberpunk"): two vast tilted
// rings of light, a slow vertical tube of energy, and black monolith cubes with neon edges drifting high up. Additive, unfogged, inside the dome.
const SKYX = [];
{
  const neon = (c, o = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(2.2), transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide });
  const r1 = new THREE.Mesh(new THREE.TorusGeometry(170, 2.2, 8, 160), neon(0xff3ad0, .75)); r1.position.set(-120, 260, -420); r1.rotation.set(1.1, .4, .2);
  const r2 = new THREE.Mesh(new THREE.TorusGeometry(110, 1.4, 8, 140), neon(0x35fff0, .7)); r2.position.set(260, 330, -300); r2.rotation.set(.5, -.7, .9);
  const r3 = new THREE.Mesh(new THREE.TorusGeometry(60, 6, 10, 90), neon(0x8a46ff, .35)); r3.position.set(-320, 200, 210); r3.rotation.set(1.4, 0, .6);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 900, 24, 1, true), neon(0x3affc8, .22)); tube.position.set(380, 300, 120);
  const core = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 900, 12, 1, true), neon(0xd8fff6, .6)); core.position.copy(tube.position);
  for (const m of [r1, r2, r3, tube, core]) { m.frustumCulled = false; m.renderOrder = -2; nightG.add(m); SKYX.push(m); }
  for (let i = 0; i < 6; i++) { // monoliths: dark cubes with neon edges
    const sz = 18 + Math.random() * 30, g = new THREE.BoxGeometry(sz, sz * 1.6, sz);
    const box = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x05060c, fog: false }));
    const edge = new THREE.LineSegments(new THREE.EdgesGeometry(g), new THREE.LineBasicMaterial({ color: new THREE.Color(i % 2 ? 0xff3ad0 : 0x35fff0).multiplyScalar(2), fog: false }));
    box.add(edge); const a = i / 6 * Math.PI * 2 + .3; box.position.set(Math.cos(a) * 420, 230 + Math.random() * 140, Math.sin(a) * 420);
    box.rotation.set(Math.random(), Math.random() * 6, Math.random()); box.userData.spin = (Math.random() - .5) * .05; box.frustumCulled = false; nightG.add(box); SKYX.push(box);
  }
}
const NSU = NIGHTSKY.U, AUG = NIGHTSKY.AU.uGain.value;
const MOON_OFF = new THREE.Vector3(...NIGHTSKY.moon.dir).normalize(); MOON_OFF.y = Math.max(MOON_OFF.y, .5); MOON_OFF.normalize().multiplyScalar(45); // raised so shadows stay sane
const _c1 = new THREE.Color(), _c2 = new THREE.Color();
function timeMix(k, out) { const D = TIME.P.DAY, E = TIME.P.EVENING, N = TIME.P.NIGHT;
  if (typeof D[k] === 'number' && D[k] > 1000) { out.setHex(D[k]).lerp(_c2.setHex(E[k]), TIME.e).lerp(_c1.setHex(N[k]), TIME.f); return out; }
  return (D[k] + (E[k] - D[k]) * TIME.e) * (1 - TIME.f) + N[k] * TIME.f; }
// ---------------------------------------------------------------- THE FAR MOUNTAINS (Korajin's rule: 2+ layers of big far mountains in every
// scene, unreachable, with mist at their feet, composed with the sky). Two rings of ridgeline around the camera (inside the far plane), shaded by
// height (dark peaks, bases melting into the haze) and tinted by the time of day; a band of mist at their feet.
const FAR = { layers: [{ r: 175, h: 34, col: [0x7d8fb0, 0x8a6a88, 0x101830], k: .55 }, { r: 235, h: 58, col: [0x9fb0cc, 0xa07a98, 0x182444], k: .35 }] };
const farG = new THREE.Group(); scene.add(farG);
const farMats = [];
{
  const ridge = (a, seed) => { let v = 0, amp = 1, fq = 1; for (let o = 0; o < 4; o++) { v += amp * (Math.sin(a * fq * 3 + seed * (o + 1)) * .5 + Math.sin(a * fq * 7.3 + seed * 2.1 * (o + 1)) * .5); amp *= .5; fq *= 2.1; } return .45 + v * .4; };
  FAR.layers.forEach((L, li) => {
    const n = 220, pos = [], idx = [], ht = [];
    for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, h = Math.max(.12, ridge(a, 1.7 + li * 3.3)) * L.h, x = Math.sin(a) * L.r, z = Math.cos(a) * L.r;
      pos.push(x, -8, z, x, h, z); ht.push(0, 1); if (i < n) { const b = i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aH', new THREE.Float32BufferAttribute(ht, 1)); g.setIndex(idx);
    const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, depthWrite: false, fog: false, transparent: true,
      uniforms: { uCol: { value: new THREE.Color(L.col[0]) }, uFog: { value: new THREE.Color() }, uK: { value: L.k } },
      vertexShader: 'attribute float aH; varying float vH; void main() { vH = aH; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 uCol, uFog; uniform float uK; varying float vH; void main() { vec3 c = mix(uFog, uCol, mix(uK * .35, uK + .25, smoothstep(.0, 1.0, vH))); gl_FragColor = vec4(c, 1.0);\n#include <colorspace_fragment>\n}' });
    const mesh = new THREE.Mesh(g, m); mesh.renderOrder = -1 - li; mesh.frustumCulled = false; farG.add(mesh); farMats.push([m, L]);
  });
  // the MIST at their feet: a soft band, brightest at the base
  const mist = new THREE.Mesh(new THREE.CylinderGeometry(165, 165, 16, 96, 1, true), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, fog: false,
    uniforms: { uFog: { value: new THREE.Color() } }, vertexShader: 'varying float vY; void main() { vY = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 uFog; varying float vY; void main() { gl_FragColor = vec4(uFog, (1.0 - smoothstep(.0, 1.0, vY)) * .8);\n#include <colorspace_fragment>\n}' }));
  mist.position.y = 2; mist.renderOrder = -1; farG.add(mist); farMats.push([mist.material, null]);
}
function farTick() {
  farG.position.set(camera.position.x, 0, camera.position.z);
  for (const [m, L] of farMats) { m.uniforms.uFog.value.copy(scene.fog.color);
    if (L) m.uniforms.uCol.value.setHex(L.col[0]).lerp(_c2.setHex(L.col[1]), TIME.e).lerp(_c1.setHex(L.col[2]), TIME.f); }
}
// ---------------------------------------------------------------- SUN SHAFTS (Korajin: billboard shafts on the sun vector, never a volumetric pass):
// a few long soft additive cards leaning from the sun's direction around him, drifting; strongest in the evening, a faint cold moonbeam at night.
const RAYS = { n: 7, k: [.07, .16, .05] };
const rayTex = canvasTex(64, 256, (g2, w, h) => { const gr = g2.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g2.fillStyle = gr; g2.fillRect(0, 0, w, h); const v = g2.createLinearGradient(0, 0, 0, h); v.addColorStop(0, 'rgba(0,0,0,1)'); v.addColorStop(.25, 'rgba(0,0,0,0)'); v.addColorStop(.8, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,1)');
  g2.globalCompositeOperation = 'destination-out'; g2.fillStyle = v; g2.fillRect(0, 0, w, h); });
const rays = [];
for (let i = 0; i < RAYS.n; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: rayTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, opacity: 0, fog: false }));
  const rr = (a, b) => a + Math.random() * (b - a); // (rand is declared further down: a const read above its declaration is a blank page)
  m.userData.o = new THREE.Vector3(rr(-14, 14), 0, rr(-6, 22)); m.userData.w = rr(1.5, 4); m.userData.ph = rr(0, 9); scene.add(m); rays.push(m); }
const _ry = new THREE.Vector3();
function raysTick(dt) {
  const k = (RAYS.k[0] * (1 - TIME.e) + RAYS.k[1] * TIME.e) * (1 - TIME.f) + RAYS.k[2] * TIME.f;
  _ry.copy(TIME.sunOff).normalize();
  for (const m of rays) { const o = m.userData.o, P = player.pos;
    m.position.set(P.x + o.x * camR.x + o.z * camF.x, 9, P.z + o.x * camR.z + o.z * camF.z);
    m.scale.set(m.userData.w, 26, 1);
    m.lookAt(m.position.x + camF.x * -1, m.position.y, m.position.z + camF.z * -1); // face the camera's side
    m.rotateZ(Math.atan2(_ry.x * camR.x + _ry.z * camR.z, _ry.y) * -1);    // lean along the light
    m.material.opacity = k * (.6 + .4 * Math.sin(clock * .4 + m.userData.ph));
    m.material.color.copy(sun.color); m.visible = k > .005; }
}
function timeTick(dt) {
  // (build 169, his: "the start screen should look like the game and the loading screen -- night"): the title / select stage is always NIGHT
  // (the player's own choice is kept for play); the time pill is hidden there (it sat under the select overlay and did nothing)
  const tMode = selecting ? 'NIGHT' : TIME.mode;
  TIME.e = damp(TIME.e, tMode === 'EVENING' ? 1 : 0, 2.5, dt); TIME.f = damp(TIME.f, tMode === 'NIGHT' ? 1 : 0, 2.5, dt);
  timeMix('sun', sun.color); sun.intensity = timeMix('sunI'); timeMix('sky', hemi.color); timeMix('gnd', hemi.groundColor); hemi.intensity = timeMix('hemiI');
  timeMix('fog', scene.fog.color); fill.intensity = timeMix('fillI'); scene.environmentIntensity = timeMix('env'); KL.exposure = timeMix('exp');
  // the evening sun sinks; at night the light comes from the moon
  const dusk = new THREE.Vector3(SUN_OFF.x, SUN_OFF.y * .45, SUN_OFF.z).normalize().multiplyScalar(45);
  TIME.sunOff.copy(SUN_OFF).lerp(dusk, TIME.e).lerp(MOON_OFF, TIME.f);
  nightG.visible = TIME.f > .01; NSU.uFade.value = TIME.f; NIGHTSKY.AU.uGain.value = AUG * TIME.f; NSU.uDusk.value = TIME.e * (1 - TIME.f);
  if (nightG.visible) { for (const m of SKYX) { if (m.userData.spin) { m.rotation.y += m.userData.spin * dt; m.rotation.x += m.userData.spin * .5 * dt; } else if (m.geometry.type === 'TorusGeometry') m.rotation.z += dt * .01; }
    NSU.uT.value += dt; NSU.uHor.value.copy(scene.fog.color); nightG.position.copy(camera.position); }
  farTick(dt); raysTick(dt);
}
const timeEl = document.getElementById('time');
function setTime(m) { TIME.mode = m; try { localStorage.setItem('jax.time', m); } catch (e) {} for (const b of timeEl.querySelectorAll('[data-t]')) b.classList.toggle('on', b.dataset.t === m); }
for (const b of timeEl.querySelectorAll('[data-t]')) b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); audio(); setTime(b.dataset.t); });
setTimeout(() => setTime(TIME.mode), 0);
const SUN_OFF = (() => { const ph = (SKY.u - .5) * Math.PI * 2; return new THREE.Vector3(Math.cos(ph) * Math.cos(SKY.el), Math.sin(SKY.el), Math.sin(ph) * Math.cos(SKY.el)).multiplyScalar(45); })();
new THREE.TextureLoader().load(SKY.file, t => {
  t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
  scene.background = t; // (build 75: the start stage keeps its own night-cyber sky -- the painted sky only lights it, below)
  const pm = new THREE.PMREMGenerator(renderer); const env = pm.fromEquirectangular(t).texture; pm.dispose();
  scene.environment = env; scene.environmentIntensity = SKY.env; stage.environment = env; stage.environmentIntensity = SKY.env;
});

addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
});

// ---------------------------------------------------------------- helpers
const rand = (a, b) => a + Math.random() * (b - a);
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---------------------------------------------------------------- ground + unbreakable world
const WORLD = 140; // half size of the ground plane, which follows the player (the world itself is endless)
// ---------------------------------------------------------------- PAINTED TEXTURES (his Korajin library: textures/*.webp, hand-painted, 1024 px)
const texL = new THREE.TextureLoader();
function painted(name, rx = 1, ry = rx) { const t = texL.load('./textures/' + name + '.webp'); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry); t.anisotropy = 8; return t; }
const groundTex0 = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#6f8f4a'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = `hsla(${rand(70, 105)},${rand(25, 45)}%,${rand(28, 46)}%,${rand(.25, .6)})`;
    const s = rand(2, 9); g.fillRect(rand(0, w), rand(0, h), s, s * rand(.4, 1.2));
  }
  g.strokeStyle = 'rgba(0,0,0,.08)'; g.lineWidth = 2;
  for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); }
});
const groundTex = groundTex0; groundTex.wrapS = groundTex.wrapT = THREE.RepeatWrapping; groundTex.repeat.set(WORLD / 4, WORLD / 4); groundTex.anisotropy = 4;
// (build 44: the Korajin nature textures are out again -- his direction is CYBER / blocky, not Japanese nature; `painted()` stays for our own)
const ground = new THREE.Mesh(new THREE.PlaneGeometry(WORLD * 2, WORLD * 2), new THREE.MeshStandardMaterial({ map: groundTex, roughness: 1 }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

const STATIC = []; // unbreakable boxes {min, max}
const concreteTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#8d8a83'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${rand(60, 200)},${rand(60, 190)},${rand(60, 180)},.12)`; g.fillRect(rand(0, w), rand(0, h), rand(1, 6), rand(1, 6)); }
  g.strokeStyle = 'rgba(40,36,30,.35)'; g.lineWidth = 3; g.strokeRect(1, 1, w - 2, h - 2);
});
concreteTex.wrapS = concreteTex.wrapT = THREE.RepeatWrapping;
const staticGroup = new THREE.Group(); scene.add(staticGroup);
let CUR = null; // the chunk being generated: everything made while it is set belongs to it and unloads with it
function addStatic(cx, cy, cz, sx, sy, sz, color = 0xb0aaa0, kind = 'stone') {
  const tex = concreteTex.clone(); tex.needsUpdate = true; tex.repeat.set(Math.max(1, sx / 2), Math.max(1, sy / 2));
  const tint = color;
  const m = new THREE.Mesh(bevTag(new THREE.BoxGeometry(sx, sy, sz)), new THREE.MeshStandardMaterial({ color: tint, map: tex, roughness: .9 }));
  m.position.set(cx, cy, cz); m.castShadow = m.receiveShadow = true; staticGroup.add(m);
  const b = { min: new THREE.Vector3(cx - sx / 2, cy - sy / 2, cz - sz / 2), max: new THREE.Vector3(cx + sx / 2, cy + sy / 2, cz + sz / 2), m };
  STATIC.push(b); if (CUR) CUR.statics.push(b);
}
// a stepped jump tower (each step under a jump, the top needs the double jump)
for (let i = 0; i < 6; i++) addStatic(-14 + i * 0, 0.75 + i * 0.75, 12 + i * 2.2, 4, 1.5 + i * 1.5, 2.2, 0xa59f92);
addStatic(-14, 4.5, 27, 8, 9, 4, 0x9a9488);     // the summit block
addStatic(-6, 5.6, 27, 6, 0.6, 3, 0x9a9488);    // a bridge off the summit
addStatic(2, 5.6, 27, 6, 0.6, 3, 0x9a9488);
// floating hop pads
addStatic(14, 2.0, -6, 3, 0.6, 3); addStatic(19, 3.6, -9, 3, 0.6, 3); addStatic(24, 5.2, -5, 3, 0.6, 3); addStatic(20, 6.8, 0, 4, 0.6, 4);
// low cover blocks
addStatic(6, 0.6, -14, 4, 1.2, 1.2); addStatic(-4, 0.6, -18, 1.2, 1.2, 4); addStatic(-20, 0.6, -6, 3, 1.2, 3);
// SLICE 1, THE ARCH GATE (slice_arch.js, built from kit.js): its skin is merged meshes, its colliders plain boxes in STATIC (no mesh)
const SL = buildSlice(); scene.add(SL.group);
// TOWER ROOF PROPS (build 88, his modular sheet): a satellite dish and an antenna mast with a blinking magenta tip on the tower's deck (y 8).
// Static set dressing (not cells yet). Lights would recompile every shader: the tip is an unlit HDR mesh that blinks by colour only.
const ROOFP = { tip: null };
{ const met = new THREE.MeshStandardMaterial({ color: 0x8a8796, roughness: .5, metalness: .4 }), dark = new THREE.MeshStandardMaterial({ color: 0x3a3844, roughness: .6, metalness: .3 });
  const yel = new THREE.MeshStandardMaterial({ color: 0xd9a01e, roughness: .6 }), G = new THREE.Group(); G.position.set(0, 8, -22.5);
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; G.add(m); return m; };
  // the dish: a yellow base block, a short post, a tilted bowl with a feed arm
  add(new THREE.BoxGeometry(.5, .25, .5), yel, -.85, .125, .85); add(new THREE.CylinderGeometry(.05, .07, .55, 8), dark, -.85, .5, .85);
  const bowl = add(new THREE.SphereGeometry(.42, 16, 6, 0, Math.PI * 2, 0, Math.PI * .38), met, -.85, .85, .85, -2.2, .6, 0); bowl.material = met.clone(); bowl.material.side = THREE.DoubleSide;
  add(new THREE.CylinderGeometry(.015, .015, .45, 5), dark, -.85 - .12, 1.0, .85 - .1, .9, .6, 0);
  // the mast: a lattice of three thin legs + rungs, a magenta tip
  for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; add(new THREE.CylinderGeometry(.018, .025, 2.2, 5), dark, .9 + Math.cos(a) * .1, 1.1, -.9 + Math.sin(a) * .1); }
  for (let y = .4; y < 2.1; y += .45) add(new THREE.TorusGeometry(.11, .012, 4, 10), dark, .9, y, -.9, Math.PI / 2);
  add(new THREE.CylinderGeometry(.01, .01, .6, 4), met, .9, 2.5, -.9);
  ROOFP.tip = add(new THREE.SphereGeometry(.05, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, .5, 2.2), toneMapped: false }), .9, 2.82, -.9);
  add(new THREE.BoxGeometry(.4, .2, .4), yel, .9, .1, -.9);
  scene.add(G); }
// PIPES & CONDUITS (build 89, his sheet images/reference/pj_pipes.png, NEON TECH style): a pipe RUN is a list of points; straight legs with
// rounded elbows (one TubeGeometry along a path), gold collars at every joint and every ~1.2 m, a magenta glow window along each straight
// leg (on the side away from the wall), dark wall brackets, and a REACTOR CANISTER where it starts. Merged per material: 4 draws a run.
function pipeRun(pts, o = {}) {
  const r = o.r || .14, out = o.out || new THREE.Vector3(1, 0, 0), V = (a) => new THREE.Vector3(...a), P = pts.map(V), path = new THREE.CurvePath();
  const rr = r * 2.2; let prev = P[0].clone();
  for (let i = 1; i < P.length; i++) {
    const a = P[i - 1], b = P[i], d = b.clone().sub(a).normalize();
    if (i < P.length - 1) { const d2 = P[i + 1].clone().sub(b).normalize(), e0 = b.clone().addScaledVector(d, -rr), e1 = b.clone().addScaledVector(d2, rr);
      path.add(new THREE.LineCurve3(prev, e0)); path.add(new THREE.QuadraticBezierCurve3(e0, b.clone(), e1)); prev = e1; }
    else path.add(new THREE.LineCurve3(prev, b.clone()));
  }
  const body = [new THREE.TubeGeometry(path, Math.max(24, Math.round(path.getLength() * 14)), r, 12, false)], gold = [], glow = [], dark = [];
  const along = (geo, a, b, t) => { const d = b.clone().sub(a), L = d.length(); geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); geo.translate(...a.clone().lerp(b, t).toArray()); return geo; };
  for (let i = 1; i < P.length; i++) {
    const a = P[i - 1], b = P[i], L = a.distanceTo(b), d = b.clone().sub(a).normalize(), n = Math.max(2, Math.round(L / 1.2) + 1);
    for (let k = 0; k < n; k++) { const t = (k / (n - 1)) * (L - rr * 2.4) / L + rr * 1.2 / L; gold.push(along(new THREE.CylinderGeometry(r * 1.32, r * 1.32, .11, 14), a, b, t)); }
    if (L > 1) { const side = out.clone().sub(d.clone().multiplyScalar(out.dot(d))).normalize(); if (side.lengthSq() > .5) {
      const g = along(new THREE.BoxGeometry(.055, L - rr * 3.2, .055), a, b, .5); g.translate(...side.multiplyScalar(r * .97).toArray()); glow.push(g); } }
    if (o.wall && Math.abs(d.y) > .9) for (let y = 1; y < L; y += 1.5) { const p = a.clone().lerp(b, y / L), g = new THREE.BoxGeometry(...(Math.abs(o.wall.x) > .5 ? [o.gap, .08, .14] : [.14, .08, o.gap]));
      g.translate(p.x + o.wall.x * o.gap / 2, p.y, p.z + o.wall.z * o.gap / 2); dark.push(g); }
  }
  const G = new THREE.Group(), add = (list, mat) => { if (!list.length) return; const m = new THREE.Mesh(mergeGeometries(list.map(g => g.index ? g.toNonIndexed() : g).map(g => { for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); return g; })), mat); m.castShadow = mat !== PIPEMAT.glow; G.add(m); };
  if (o.can) { const c = V(o.can), h = 1.1; // the reactor canister: gold caps, a glowing core behind three dark ribs
    for (const y of [.09, h - .09]) { const g = new THREE.CylinderGeometry(.36, .38, .18, 16); g.translate(c.x, c.y + y, c.z); gold.push(g); }
    const core = new THREE.CylinderGeometry(.27, .27, h - .3, 16); core.translate(c.x, c.y + h / 2, c.z); glow.push(core);
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + .5, g = new THREE.BoxGeometry(.07, h - .3, .07); g.translate(c.x + Math.cos(a) * .29, c.y + h / 2, c.z + Math.sin(a) * .29); dark.push(g); }
    const ring = new THREE.CylinderGeometry(.33, .33, .08, 16); ring.translate(c.x, c.y + h / 2, c.z); gold.push(ring); }
  add(body, PIPEMAT.body); add(gold, PIPEMAT.gold); add(glow, PIPEMAT.glow); add(dark, PIPEMAT.dark); return G;
}
const PIPEMAT = { body: new THREE.MeshStandardMaterial({ color: 0x6a3f8c, roughness: .45, metalness: .35 }), gold: new THREE.MeshStandardMaterial({ color: 0xd49a2a, roughness: .45, metalness: .55 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x2c2a33, roughness: .7, metalness: .2 }), glow: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, .45, 1.9), toneMapped: false }) };
// OUTPOST CAPS (build 90): chunky chamfered caps on the outpost's corner pillars -- grey at the foot and mid height, yellow under the roof
// rim -- standing proud of the cells (static set dressing, one merged draw per colour; cbox = the kit's chamfered box).
{ const grey = [], yel = [], cap = (x, y, z, Y) => { const g = cbox(.62, .42, .62, .07).clone(); g.translate(x, y, z); (Y ? yel : grey).push(g.index ? g.toNonIndexed() : g); };
  for (const [x, z] of [[-11.5, -23.5], [-5.5, -23.5], [-11.5, -17.5], [-5.5, -17.5]]) { const X = x - Math.sign(x + 8.5) * .25, Z = z - Math.sign(z + 20.5) * .25;   // the corner, caps poking out .06
    cap(X, .25, Z, 0); cap(X, 1.75, Z, 0); cap(X, 3.3, Z, 1); }
  for (const [x, z] of [[-8.5, -20.5], [-5.5, -20.5], [-8.5, -17.5], [-5.5, -17.5]]) { const X = x - Math.sign(x + 7) * .25, Z = z - Math.sign(z + 19) * .25; cap(X, 4.25, Z, 0); cap(X, 6.3, Z, 1); }
  const clean = l => l.map(g => { for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); return g; });
  for (const [l, m] of [[grey, new THREE.MeshStandardMaterial({ color: 0x8a8696, roughness: .55, metalness: .25 })], [yel, PIPEMAT.gold]]) { const me = new THREE.Mesh(mergeGeometries(clean(l)), m); me.castShadow = me.receiveShadow = true; scene.add(me); } }
// the tower's conduit: from a reactor canister on the ground at its right side, up the +x face, across, and into the roof band
scene.add(pipeRun([[2.45, 1.1, -21.75], [2.45, 1.9, -21.75], [1.72, 1.9, -21.75], [1.72, 6.5, -21.75], [1.72, 6.5, -23.2], [1.72, 7.35, -23.2], [1.45, 7.35, -23.2]],
  { r: .14, out: new THREE.Vector3(1, 0, 0), wall: new THREE.Vector3(-1, 0, 0), gap: .22, can: [2.45, 0, -21.75] }));
for (const c of SL.colliders) STATIC.push({ min: new THREE.Vector3(c[0], c[1], c[2]), max: new THREE.Vector3(c[3], c[4], c[5]), m: null });
// LOOT CRATES (build 116, his: "crates that don't break... they look like they'd break -- loot boxes, power-ups"): every kit crate / crate stack in the
// slice is its own prop with its own collider; a shot, a blow, a blast or the slam SMASHES it into planks with a crack and it drops a POWER ORB
const PROPS = SL.breakables.map(B => { const st = { min: new THREE.Vector3(B.box[0], B.box[1], B.box[2]), max: new THREE.Vector3(B.box[3], B.box[4], B.box[5]), m: null }; STATIC.push(st);
  return { g: B.g, st, hp: B.id === 'crates' ? 3 : 2, id: B.id, alive: true, c: st.min.clone().add(st.max).multiplyScalar(.5), home: B.g.position.clone() }; });
console.log('[slice] arch gate', SL.tris, 'tris,', SL.draws, 'merged draws,', SL.colliders.length, 'colliders');

// ---------------------------------------------------------------- STREETS (build 157, his: "procedurally generate paths... a retro synthwave
// street, urban, and rural / natural" -- the synthwave street first). DATA FIRST: STREETS rows = a centreline (x, z points) + widths; streetBuild
// is a pure function of a row. Per row: a Catmull-Rom centreline sampled every .5 m ->
//   ROAD: painted asphalt (textures/asphalt.webp) + NEON markings drawn in its shader: cyan edge lines, a dashed magenta centre line, a soft
//         violet sheen; SIDEWALKS: painted lavender slabs (textures/sidewalk.webp) raised SW.h on both sides, a KERB face, a cyan glow strip on the
//         kerb lip; NEON LAMPS every `lampEvery` m, alternating sides (dark post + arm + a glowing tube + a soft glow decal on the slabs -- NO
//         lights: a light-count change recompiles every shader). Textures from gpt-image-2 (tools/street_tex_prompt.json). Everything merges per
//         material (a handful of draws per street).
const SW = { h: .09 };
const STREETS = [
  { id: 'neon_ave', pts: [[-3.5, -44], [-11, -44.5], [-16.5, -40.5], [-17.5, -32], [-17, -22], [-16.5, -12], [-14, -3]], road: 6, side: 2.4, lampEvery: 11 } ];
const STREETTEX = { asphalt: painted('asphalt'), walk: painted('sidewalk') };
// (build 160) the builder is split: streetGeo(S, acc) adds a street's pieces (world-space geometry) to per-material lists, streetMeshes(acc,
// width, centre) merges each list into ONE mesh -- so a chunk's whole street grid costs the same few draws as one street.
const STREETM = {};
function streetMats(w) { if (STREETM[w]) return STREETM[w];
  const roadM = new THREE.MeshStandardMaterial({ map: STREETTEX.asphalt, roughness: .55, metalness: .15 });
  roadM.onBeforeCompile = sh => { sh.uniforms.uGT = GLOWU.uGT;
    sh.vertexShader = 'varying vec2 vSU;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n vSU = uv;');
    sh.fragmentShader = 'varying vec2 vSU; uniform float uGT;\nfloat stL(float d, float w) { float f = max(fwidth(d), 1e-4), w2 = max(w, f * .85); return (1. - smoothstep(w2 - f * .5, w2 + f * .5, d)) * (w / w2); }\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float w = ${w.toFixed(1)}, x = vSU.x * w;
        float edge = stL(abs(x - .35), .07) + stL(abs(x - (w - .35)), .07); /* (build 162) anti-aliased, pre-filtered (see pjL) */
        float dash = step(fract(vSU.y * 2.), .55) * stL(abs(x - w * .5), .055); /* v is in 6 m units: a 3 m dash period */
        float pulse = .8 + .2 * sin(uGT * 2. - vSU.y * .9);
        totalEmissiveRadiance += vec3(.2, 1.5, 2.2) * edge * 1.6 * pulse + vec3(2.4, .3, 1.6) * dash * 1.5;
        totalEmissiveRadiance += diffuseColor.rgb * vec3(.35, .15, .6) * .35; }`); };
  roadM.customProgramCacheKey = () => 'neonroad' + w;
  return (STREETM[w] = { road: roadM, walk: new THREE.MeshStandardMaterial({ map: STREETTEX.walk, roughness: .8 }),
    kerb: new THREE.MeshStandardMaterial({ color: 0x3a3450, roughness: .6, metalness: .2, side: THREE.DoubleSide }),
    lip: new THREE.MeshBasicMaterial({ color: new THREE.Color(.25, 1.6, 2.3), toneMapped: false }),
    flat: new THREE.MeshStandardMaterial({ map: STREETTEX.asphalt, roughness: .55, metalness: .15, emissive: new THREE.Color(.05, .02, .09) }), // node asphalt: no markings
    zebra: new THREE.MeshBasicMaterial({ color: new THREE.Color(.9, 1.6, 2), toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 }),
    post: new THREE.MeshStandardMaterial({ color: 0x1c1a26, roughness: .4, metalness: .7 }),
    tubeP: new THREE.MeshBasicMaterial({ color: new THREE.Color(3, .5, 2.2), toneMapped: false }), tubeC: new THREE.MeshBasicMaterial({ color: new THREE.Color(.4, 2.2, 3), toneMapped: false }),
    glow: new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
      vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'varying vec2 vU; void main() { float r = length(vU - .5) * 2.; gl_FragColor = vec4(vec3(.9, .35, 1.) * exp(-r * r * 4.) * .45 * (1. - smoothstep(.85, 1., r)), 1.); }' }) }); }
function streetGeo(S, acc) {
  for (const k of ['road', 'walk', 'kerb', 'lip', 'post', 'tubeP', 'tubeC', 'glow']) acc[k] = acc[k] || [];
  const curve = new THREE.CatmullRomCurve3(S.pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'), L = curve.getLength(), n = Math.max(2, Math.ceil(L / .5));
  const P = [], N = []; for (let i = 0; i <= n; i++) { const u = i / n, p = curve.getPointAt(u), t = curve.getTangentAt(u); P.push(p); N.push(new THREE.Vector3(-t.z, 0, t.x)); }
  const hf = S.hf || (() => 0); // (build 166) a height profile along the street: ramps + raised decks
  const strip = (a, b, ya, yb, vScale) => { const pos = [], uv = [], idx = []; let d = 0;
    for (let i = 0; i <= n; i++) { if (i) d += P[i].distanceTo(P[i - 1]); const pa = P[i].clone().addScaledVector(N[i], a), pb = P[i].clone().addScaledVector(N[i], b);
      const hy = hf(i / n); pos.push(pa.x, ya + hy, pa.z, pb.x, yb + hy, pb.z); uv.push(0, d / vScale, 1, d / vScale);
      if (i) { const k = (i - 1) * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    if (ya === yb && g.attributes.normal.getY(0) < 0) { g.setIndex(idx.map((v, i) => idx[i - i % 3 + [0, 2, 1][i % 3]])); g.computeVertexNormals(); } return g.toNonIndexed(); };
  const W = S.road / 2;
  const ry = S.y ?? .02; acc.road.push(strip(-W, W, ry, ry, 6));
  for (const s of [-1, 1]) { const a = s * W, b = s * (W + S.side); acc.walk.push(strip(Math.min(a, b), Math.max(a, b), SW.h, SW.h, S.side * 2));
    acc.kerb.push(strip(a, a, ry, SW.h, 4)); const l1 = s * (W + .02), l2 = s * (W + .09); acc.lip.push(strip(Math.min(l1, l2), Math.max(l1, l2), SW.h + .004, SW.h + .004, 4)); }
  if (S.raised) { const E = W + S.side; // (build 166) RAISED: a barrier wall + fascia on both outer edges, the underside, PILLARS where it is high
    for (const s2 of [-1, 1]) acc.kerb.push(strip(s2 * E, s2 * E, ry - .5, SW.h + .9, 4));
    acc.kerb.push(strip(-E, E, ry - .5, ry - .5, 6));
    for (let d = 4; d < L - 1; d += 8) { const u = d / L, h = hf(u); if (h < 1.2) continue; const p = curve.getPointAt(u), pg = new THREE.BoxGeometry(.9, h - .5, .9); pg.translate(p.x, (h - .5) / 2, p.z); acc.post.push(pg); } }
  const postG = new THREE.CylinderGeometry(.06, .09, 4.2, 8), armG = new THREE.BoxGeometry(.08, .08, 1.3), tubeG = new THREE.CylinderGeometry(.05, .05, 1.1, 8);
  let side = 1, k = 0;
  for (let d = S.lampEvery * .5; d < L - 2; d += S.lampEvery, side = -side, k++) { const u = d / L, p = curve.getPointAt(u), t = curve.getTangentAt(u), nn = new THREE.Vector3(-t.z, 0, t.x).multiplyScalar(side);
    const base = p.clone().addScaledVector(nn, W + S.side - .45), yaw = Math.atan2(-nn.x, -nn.z); base.y += hf(u);
    const m4 = (g, x, y, z, rx = 0) => { const o = new THREE.Object3D(); o.position.copy(base); o.rotation.y = yaw; o.updateMatrix(); const l = new THREE.Matrix4().makeTranslation(x, y, z); if (rx) l.multiply(new THREE.Matrix4().makeRotationX(rx)); return g.clone().applyMatrix4(o.matrix.clone().multiply(l)); };
    acc.post.push(m4(postG, 0, SW.h + 2.1, 0), m4(armG, 0, SW.h + 4.15, .6));
    (k % 2 ? acc.tubeC : acc.tubeP).push(m4(tubeG, 0, SW.h + 4.05, .75, Math.PI / 2));
    const gl = new THREE.PlaneGeometry(3.2, 3.2); gl.rotateX(-Math.PI / 2); acc.glow.push(m4(gl, 0, SW.h + .012, 1.1)); }
  return acc; }
function streetMeshes(acc, w, cx = 0, cz = 0) { const M = streetMats(w), out = [];
  for (const k in acc) { if (!acc[k].length) continue; const geo = mergeGeometries(acc[k].map(g => { g = g.index ? g.toNonIndexed() : g; for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal' && a !== 'uv') g.deleteAttribute(a); return g; }));
    geo.translate(-cx, 0, -cz); const m = new THREE.Mesh(geo, M[k]); m.position.set(cx, 0, cz); m.receiveShadow = k !== 'glow'; m.castShadow = k === 'post'; out.push(m); }
  return out; }
function streetBuild(S) { const G = new THREE.Group(); G.name = 'street_' + S.id; for (const m of streetMeshes(streetGeo(S, {}), S.road)) G.add(m); scene.add(G); return G; }
// THE STREET KIT (build 163, his: "where two streets come together it's a cluster -- design a street kit: T joint, + joint, curves... every spot is
// one of a few designed pieces, so it works perfectly"). The city street grid runs on the CHUNK EDGES; its NODES are the chunk corners. Each node
// reads which of its 4 arms exist (N S E W) and lays exactly one KIT piece for that mask -- CAP (1 arm), STRAIGHT (2 opposite), CORNER (2 adjacent),
// TEE (3), CROSS (4) -- and every SEGMENT stops short of the nodes by the node's half size. A node piece is a 3 x 3 layout over its square:
// the centre is road, each side's middle band is road if that arm exists else sidewalk, the four corners are always sidewalk; kerb faces + the
// glowing lip run along every road / sidewalk border, and CROSSWALKS (glowing stripes) sit on every arm of a TEE or CROSS. Segments join the node
// bands edge to edge (same widths, same heights), so there is never an overlap, a gap or the ground showing through.
const GRID = { road: 5, side: 1.6, lampEvery: 14, y: .04 };
function themeOf(cx, cz) { return pickOf(rng(cx, cz), Object.keys(THEMES)); }
const cityAt = (a, b) => !!THEMES[themeOf(a, b)].mega && Math.max(Math.abs(a), Math.abs(b)) > CH.home;
function kitQuad(acc, k, xa, za, xb, zb, y, uvS = 0) { const g = new THREE.PlaneGeometry(Math.abs(xb - xa), Math.abs(zb - za)); g.rotateX(-Math.PI / 2); g.translate((xa + xb) / 2, y, (za + zb) / 2);
  if (uvS) { const pa = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, pa.getX(i) / uvS, pa.getZ(i) / uvS); } (acc[k] = acc[k] || []).push(g.toNonIndexed()); }
function kitKerb(acc, x0, z0, x1, z1, out) { // a kerb face from (x0,z0) to (x1,z1) facing `out` (the road side), + its glowing lip on top
  const L = Math.hypot(x1 - x0, z1 - z0), g = new THREE.PlaneGeometry(L, SW.h - GRID.y); g.rotateY(Math.atan2(out[0], out[1])); g.translate((x0 + x1) / 2, (SW.h + GRID.y) / 2, (z0 + z1) / 2); (acc.kerb = acc.kerb || []).push(g.toNonIndexed());
  const lw = .07, lx = out[0] * -lw / 2, lz = out[1] * -lw / 2; kitQuad(acc, 'lip', Math.min(x0, x1) + lx - (out[0] ? lw / 2 : 0), Math.min(z0, z1) + lz - (out[1] ? lw / 2 : 0), Math.max(x0, x1) + lx + (out[0] ? lw / 2 : 0), Math.max(z0, z1) + lz + (out[1] ? lw / 2 : 0), SW.h + .004); }
// (build 164) the CORNER piece is a real CURVE: the road sweeps round a quarter ANNULUS (inner radius = the sidewalk width, outer = sidewalk +
// road) centred on the inside corner, so it meets both arms' edges exactly; the outside sidewalk is the square minus the big quarter disc, the
// inside one a small quarter disc; curved kerbs + lips follow both arcs. Designed once for N+E, turned for the other three.
function kitCorner(acc, X, Z, m) {
  const r = GRID.road / 2, sd = GRID.side, H = r + sd, R1 = sd, R2 = sd + GRID.road, rot = m.N && m.E ? 0 : m.E && m.S ? 1 : m.S && m.W ? 2 : 3, th = rot * Math.PI / 2;
  const put = (g, k) => { g.rotateY(th); g.translate(X, 0, Z); (acc[k] = acc[k] || []).push(g.index ? g.toNonIndexed() : g); };
  const flat = (shape, y, k, uvS) => { const g = new THREE.ShapeGeometry(shape, 16); g.rotateX(Math.PI / 2); g.translate(0, y, 0); // shape (x, z) -> world (x, y, z)
    if (g.attributes.normal.getY(0) < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } g.computeVertexNormals(); }
    const pa = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (pa.getX(i) + X) / uvS, (pa.getZ(i) + Z) / uvS); put(g, k); };
  const cx = H, cz = H; // the inside corner (local, arms N +z and E +x)
  const road = new THREE.Shape(); road.absarc(cx, cz, R2, Math.PI, Math.PI * 1.5, false); road.absarc(cx, cz, R1, Math.PI * 1.5, Math.PI, true); flat(road, GRID.y, 'flat', 6);
  const out = new THREE.Shape(); out.moveTo(-H, -H); out.lineTo(H, -H); out.lineTo(H, cz - R2); out.absarc(cx, cz, R2, Math.PI * 1.5, Math.PI, true); out.lineTo(-H, H); out.lineTo(-H, -H); flat(out, SW.h, 'walk', sd * 2);
  const ins = new THREE.Shape(); ins.moveTo(cx, cz); ins.lineTo(cx - R1, cz); ins.absarc(cx, cz, R1, Math.PI, Math.PI * 1.5, false); ins.lineTo(cx, cz); flat(ins, SW.h, 'walk', sd * 2);
  for (const [R0, face] of [[R2, -1], [R1, 1]]) for (let q = 0; q < 12; q++) { const a0 = Math.PI + q / 12 * Math.PI / 2, a1 = Math.PI + (q + 1) / 12 * Math.PI / 2;
    const x0 = cx + Math.cos(a0) * R0, z0 = cz + Math.sin(a0) * R0, x1 = cx + Math.cos(a1) * R0, z1 = cz + Math.sin(a1) * R0, L = Math.hypot(x1 - x0, z1 - z0), am = (a0 + a1) / 2;
    const nx = Math.cos(am) * face, nz = Math.sin(am) * face; // the face looks at the road
    const k = new THREE.PlaneGeometry(L, SW.h - GRID.y); k.rotateY(Math.atan2(nx, nz)); k.translate((x0 + x1) / 2, (SW.h + GRID.y) / 2, (z0 + z1) / 2); put(k, 'kerb');
    const lw = .07, lp = new THREE.PlaneGeometry(L, lw); lp.rotateX(-Math.PI / 2); lp.rotateY(Math.atan2(nx, nz)); lp.translate((x0 + x1) / 2 - nx * lw / 2, SW.h + .004, (z0 + z1) / 2 - nz * lw / 2); put(lp, 'lip'); }
}
function kitNode(acc, X, Z, m) { // m = { N, S, E, W } arms
  { const n = (m.N ? 1 : 0) + (m.S ? 1 : 0) + (m.E ? 1 : 0) + (m.W ? 1 : 0); if (n === 2 && !((m.N && m.S) || (m.E && m.W))) { kitCorner(acc, X, Z, m); return 'CORNER'; } }
  const r = GRID.road / 2, H = r + GRID.side, y = GRID.y, band = (lo, hi) => [lo, hi];
  const xs = [[X - H, X - r], [X - r, X + r], [X + r, X + H]], zs = [[Z - H, Z - r], [Z - r, Z + r], [Z + r, Z + H]];
  const road = (a, b) => (a === 1 && b === 1) || (a === 1 && b === 2 && m.N) || (a === 1 && b === 0 && m.S) || (a === 2 && b === 1 && m.E) || (a === 0 && b === 1 && m.W);
  for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) { const [xa, xb] = xs[a], [za, zb] = zs[b];
    if (road(a, b)) kitQuad(acc, 'flat', xa, za, xb, zb, y, 6); else { kitQuad(acc, 'walk', xa, za, xb, zb, SW.h, GRID.side * 2);
      // kerbs on the sides of this sidewalk square that touch road
      if (a < 2 && road(a + 1, b)) kitKerb(acc, xb, za, xb, zb, [1, 0]); if (a > 0 && road(a - 1, b)) kitKerb(acc, xa, za, xa, zb, [-1, 0]);
      if (b < 2 && road(a, b + 1)) kitKerb(acc, xa, zb, xb, zb, [0, 1]); if (b > 0 && road(a, b - 1)) kitKerb(acc, xa, za, xb, za, [0, -1]); } }
  const n = (m.N ? 1 : 0) + (m.S ? 1 : 0) + (m.E ? 1 : 0) + (m.W ? 1 : 0);
  if (n >= 3) { // CROSSWALKS: stripes across every arm, just outside the centre square
    const stripe = (cx, cz, along) => { for (let q = -2; q <= 2; q++) { const o = q * .9; along === 'x' ? kitQuad(acc, 'zebra', cx + o - .25, cz - .7, cx + o + .25, cz + .7, y + .006) : kitQuad(acc, 'zebra', cx - .7, cz + o - .25, cx + .7, cz + o + .25, y + .006); } };
    if (m.N) stripe(X, Z + r + .9, 'x'); if (m.S) stripe(X, Z - r - .9, 'x'); if (m.E) stripe(X + r + .9, Z, 'z'); if (m.W) stripe(X - r - .9, Z, 'z'); }
  return ['', 'CAP', n === 2 && ((m.N && m.S) || (m.E && m.W)) ? 'STRAIGHT' : 'CORNER', 'TEE', 'CROSS'][n]; }
// HIGHWAYS (build 166, his: "the topology changes and the streets follow -- ramps and highways"). Some east-west grid ROWS are SKYWAYS: their
// segments rise HW.h m on pillars and pass OVER the north-south streets. A run of skyway segments RAMPS up from grade at its first segment and
// down at its last (a lone segment stays at grade); the deck crosses each node on a bridge square. Under a skyway the ground node has no east /
// west arms, so the cross streets just run beneath. Collision: deck boxes, the ramp as .5 m steps (each rise < her step), barrier walls.
const HW = { h: 6, p: .4 };
const hwRow = cz => Math.abs(cz) > CH.home + 1 && hash01(((cz * 7919) % 100003 + 100003) % 100003 + .5) < HW.p;
const segE = (cx, cz) => cityAt(cx, cz) || cityAt(cx, cz - 1); // the x-segment on chunk (cx, cz)'s south edge exists
function hwKind(cx, cz) { if (!segE(cx, cz)) return null; if (!hwRow(cz)) return 'grade'; const L = segE(cx - 1, cz), R = segE(cx + 1, cz);
  return L && R ? 'deck' : L ? 'down' : R ? 'up' : 'grade'; } // 'up' rises west -> east, 'down' falls west -> east
function hwStatic(ch, minx, miny, minz, maxx, maxy, maxz) { const st = { min: new THREE.Vector3(minx, miny, minz), max: new THREE.Vector3(maxx, maxy, maxz), m: null, hw: 1 }; STATIC.push(st); (ch.hw = ch.hw || []).push(st); }
function streetGrid(cx, cz) { const cs = CH.size, x0 = cx * cs - cs / 2, z0 = cz * cs - cs / 2, acc = {}, H = GRID.road / 2 + GRID.side; let n = 0;
  const kE = hwKind(cx, cz), kW = hwKind(cx - 1, cz), hwN = (k, end) => k === 'grade' || (k === 'up' && end === 'lo') || (k === 'down' && end === 'hi');
  // ground arms: E / W only where that segment meets this node AT GRADE (a ramp's low end, or a grade road)
  const arms = { N: cityAt(cx, cz) || cityAt(cx - 1, cz), S: cityAt(cx, cz - 1) || cityAt(cx - 1, cz - 1), E: !!kE && hwN(kE, 'lo'), W: !!kW && hwN(kW, 'hi') };
  const ch = CUR, y0 = GRID.y, Hh = HW.h;
  const seg = pts => streetGeo({ pts, road: GRID.road, side: GRID.side, lampEvery: GRID.lampEvery, y: GRID.y }, acc);
  if (arms.N) { seg([[x0, z0 + H], [x0, z0 + cs - H]]); n++; }  // this chunk owns its WEST edge (the node's north arm) ...
  if (kE) { // ... and its SOUTH edge, each trimmed to the nodes; on a skyway row it is a ramp or a deck
    const xa = x0 + H, xb = x0 + cs - H, len = xb - xa, W2 = GRID.road / 2 + GRID.side;
    const hf = kE === 'deck' ? () => Hh : kE === 'up' ? u => Hh * u : kE === 'down' ? u => Hh * (1 - u) : null;
    streetGeo({ pts: [[xa, z0], [xb, z0]], road: GRID.road, side: GRID.side, lampEvery: GRID.lampEvery, y: GRID.y, hf, raised: !!hf }, acc); n++;
    if (hf) { // collision: the deck / the ramp's steps, and the barrier walls
      const steps = kE === 'deck' ? 1 : Math.ceil(len / .5);
      for (let q = 0; q < steps; q++) { const u0 = q / steps, u1 = (q + 1) / steps, top = y0 + hf(kE === 'up' ? u1 : u0) + (kE === 'deck' ? 0 : 0);
        const yy = kE === 'deck' ? y0 + Hh : y0 + Math.max(hf(u0), hf(u1)); if (yy < .15) continue;
        hwStatic(ch, xa + len * u0, yy - .5, z0 - W2, xa + len * u1, yy, z0 + W2); }
      for (const s2 of [-1, 1]) hwStatic(ch, xa, (kE === 'deck' ? Hh : 0) + y0 - .5, z0 + s2 * W2 - (s2 > 0 ? .25 : 0), xb, y0 + Hh + .9 + SW.h, z0 + s2 * W2 + (s2 < 0 ? .25 : 0)); } }
  // the BRIDGE SQUARE carrying a skyway over this node (both its east + west segments are raised up to here)
  if (kE && kW && kE !== 'grade' && kW !== 'grade' && !hwN(kE, 'lo') && !hwN(kW, 'hi')) {
    streetGeo({ pts: [[x0 - H, z0], [x0 + H, z0]], road: GRID.road, side: GRID.side, lampEvery: 999, y: GRID.y, hf: () => Hh, raised: true }, acc);
    hwStatic(ch, x0 - H, y0 + Hh - .5, z0 - H, x0 + H, y0 + Hh, z0 + H);
    for (const s2 of [-1, 1]) hwStatic(ch, x0 - H, y0 + Hh - .5, z0 + s2 * H - (s2 > 0 ? .25 : 0), x0 + H, y0 + Hh + .9 + SW.h, z0 + s2 * H + (s2 < 0 ? .25 : 0)); }
  let piece = ''; if (arms.N || arms.S || arms.E || arms.W) { piece = kitNode(acc, x0, z0, arms); n++; }
  if (!n) return 0; for (const m of streetMeshes(acc, GRID.road, cx * cs, cz * cs)) { scene.add(m); CUR.decor.push(m); } return piece || n; }
for (const S of STREETS) streetBuild(S);
// ---------------------------------------------------------------- breakable voxels
const CELL = 0.5;
const MAXCELLS = 22000;
const cellGeo = bevTag(new THREE.BoxGeometry(CELL * 0.985, CELL * 0.985, CELL * 0.985)); // shader-bevelled edges (look.js)
const cellMat = new THREE.MeshStandardMaterial({ roughness: .85, metalness: 0 });
const GRAIN = { tex: painted('grain'), scale: .5, k: .7 }; GRAIN.tex.colorSpace = THREE.NoColorSpace; // data, not colour: mean grey .5 stays .5
function grainPatch(m) { // world-space triplanar (blocks are axis-aligned: the face's axis picks the plane), instancing included
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => { if (prev) prev(sh, r);
    sh.uniforms.uGrain = { value: GRAIN.tex }; sh.uniforms.uGrainS = { value: GRAIN.scale }; sh.uniforms.uGrainK = { value: GRAIN.k };
    sh.vertexShader = 'varying vec3 vGW; varying vec3 vGN;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 gp = vec4(transformed, 1.0); vec3 gn = objectNormal;
      #ifdef USE_INSTANCING
        gp = instanceMatrix * gp; gn = mat3(instanceMatrix) * gn;
      #endif
      vGW = (modelMatrix * gp).xyz; vGN = gn;`);
    sh.fragmentShader = 'uniform sampler2D uGrain; uniform float uGrainS, uGrainK; varying vec3 vGW; varying vec3 vGN;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 an = abs(normalize(vGN)); vec2 tuv = an.x > .5 ? vGW.zy : an.y > .5 ? vGW.xz : vGW.xy;
        float gr = texture2D(uGrain, tuv * uGrainS).r; diffuseColor.rgb *= mix(1.0, gr * 2.0, uGrainK); }`); };
  m.customProgramCacheKey = () => 'grain1';
}
// PAINTED BLOCKS (build 155, his: "the brown pillars and tan blocks look untextured -- keep how each kind is different, but every one goes from
// unpainted to painted, like the building we painted"): the flat-coloured 'base' cells sample a hand-painted NEUTRAL GREY atlas
// (textures/block_atlas.webp, gpt-image-2, prompt in tools/block_atlas_prompt.json: smooth carved stone | small bricks / cracked rock | riveted
// metal) and keep their own colour on top. The tile is picked from the block's COLOUR, so one structure stays one style and the kinds stay
// apart: saturated reds = BRICK, dark warm browns = ROCK, light tans / pale = STONE, dull greys + cool darks = METAL.
const BLOCKTEX = painted('block_atlas'); BLOCKTEX.wrapS = BLOCKTEX.wrapT = THREE.ClampToEdgeWrapping; BLOCKTEX.anisotropy = 4;
{ const prev = cellMat.onBeforeCompile;
  cellMat.onBeforeCompile = (sh, r) => { if (prev) prev(sh, r); sh.uniforms.uBlk = { value: BLOCKTEX };
    sh.vertexShader = 'varying vec2 vBU; varying float vBT;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vBU = uv; vBT = 0.;
      #ifdef USE_INSTANCING_COLOR
        { vec3 c = instanceColor; float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b)), sat = mx > 0. ? (mx - mn) / mx : 0.;
          bool warm = c.r >= c.b; vBT = (sat > .55 && c.r > c.g * 1.6 && warm) ? 1. : (warm && sat > .2 && mx < .5) ? 2. : (sat < .2 && mx < .55) || (!warm && mx < .45) ? 3. : 0.; }
      #endif`);
    sh.fragmentShader = 'uniform sampler2D uBlk; varying vec2 vBU; varying float vBT;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 o = vec2(mod(vBT, 2.), 1. - floor(vBT / 2.)) * .5; vec3 t = texture2D(uBlk, o + .008 + clamp(vBU, 0., 1.) * .484).rgb;
        diffuseColor.rgb *= mix(vec3(1.), t / .31, .9); }`); };
  cellMat.customProgramCacheKey = () => 'blockpaint1'; }
const cellMesh = new THREE.InstancedMesh(cellGeo, cellMat, MAXCELLS);
cellMesh.castShadow = cellMesh.receiveShadow = true; cellMesh.count = 0;
cellMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
cellMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAXCELLS * 3), 3);
cellMesh.frustumCulled = false;
scene.add(cellMesh);
// CELL FAMILIES (build 63): the old flat-coloured bricks are family 'base' (cellMesh, coloured per instance); the KIT's bricks are families
// of their own -- the kit's chamfered painted .5 m cell, one instanced mesh (one draw) per family. A cell remembers its family; blasts,
// collapse, debris, the rebuild rain all treat every family alike.
const FAM = { base: cellMesh }; cellMesh.userData.by = [];
// ---------------------------------------------------------------- GLOW CRATES (build 86, his four: images/reference/cyber_blocks_4.png)
// One .5 m cell = one crate, built as GEOMETRY, no texture mapping: a dark metal body, eight chunky corner caps standing proud of it, and
// the glow as LINES -- thin flat strips 2 mm off the faces (2 tris each) in an unlit HDR material. Four designs from his sheet:
// A magenta rim + X on top, cyan side strips | B cyan edge bars on top, cyan triangle on the sides | C cyan ring on top, magenta band,
// yellow caps | D cyan diamond on top, a glass panel on the sides, magenta lights. ~CRATE.p of each kit structure's cells are crates,
// picked by the cell's hash (stable through a rebuild). Two draws per design (body + lines); ~150 tris a crate.
const CRATE = { p: 0, glow: 2.6, body: 0x3d3a46, cap: 0x8e8a99, yel: 0xd9a01e };
function crateGeo(v) {
  const h = CELL * .4925, body = [], C = new THREE.Color();
  const box = (cx, cy, cz, sx, sy, sz, col) => { const g = new THREE.BoxGeometry(sx, sy, sz).toNonIndexed(); g.translate(cx, cy, cz); C.setHex(col);
    const n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.set([C.r, C.g, C.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.deleteAttribute('uv'); body.push(g); };
  box(0, 0, 0, h * 1.86, h * 1.86, h * 1.86, CRATE.body);
  const cs = h * .5, co = h - cs / 2 + h * .03, capC = v >= 2 ? CRATE.yel : CRATE.cap;
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) box(x * co, y * co, z * co, cs, cs, cs, capC);
  const faces = [[[0, 1, 0], [1, 0, 0], [0, 0, -1], 'top'], [[0, -1, 0], [1, 0, 0], [0, 0, 1], 'top'],
    [[1, 0, 0], [0, 0, -1], [0, 1, 0], 'side'], [[-1, 0, 0], [0, 0, 1], [0, 1, 0], 'side'], [[0, 0, 1], [1, 0, 0], [0, 1, 0], 'side'], [[0, 0, -1], [-1, 0, 0], [0, 1, 0], 'side']];
  const MG = [1, .2, .8], CY = [.25, .95, 1], pos = [], col = [];
  const pt = (f, u, w) => { const [n, t, b] = f, d = h * .935 + .002; return [n[0] * d + (t[0] * u + b[0] * w) * h, n[1] * d + (t[1] * u + b[1] * w) * h, n[2] * d + (t[2] * u + b[2] * w) * h]; };
  const line = (f, u0, w0, u1, w1, wd, c) => { const du = u1 - u0, dw = w1 - w0, L = Math.hypot(du, dw) || 1, pu = -dw / L * wd / 2, pw = du / L * wd / 2;
    const a = pt(f, u0 + pu, w0 + pw), b = pt(f, u1 + pu, w1 + pw), cc = pt(f, u1 - pu, w1 - pw), d = pt(f, u0 - pu, w0 - pw);
    pos.push(...a, ...d, ...b, ...b, ...d, ...cc); for (let i = 0; i < 6; i++) col.push(...c); };
  const rect = (f, r, wd, c) => { line(f, -r, -r, r, -r, wd, c); line(f, r, -r, r, r, wd, c); line(f, r, r, -r, r, wd, c); line(f, -r, r, -r, -r, wd, c); };
  const panel = (f, u0, w0, u1, w1, c) => { const a = pt(f, u0, w0), b = pt(f, u1, w0), cc = pt(f, u1, w1), d = pt(f, u0, w1); pos.push(...a, ...b, ...cc, ...a, ...cc, ...d); for (let i = 0; i < 6; i++) col.push(...c); };
  for (const f of faces) {
    if (f[3] === 'top') {
      if (v === 0) { rect(f, .66, .09, MG); line(f, -.38, -.38, .38, .38, .13, MG); line(f, -.38, .38, .38, -.38, .13, MG); }
      if (v === 1) { line(f, -.4, .78, .4, .78, .1, CY); line(f, -.4, -.78, .4, -.78, .1, CY); line(f, .78, -.4, .78, .4, .1, CY); line(f, -.78, -.4, -.78, .4, .1, CY); }
      if (v === 2) { for (let i = 0; i < 10; i++) { const a0 = i / 10 * 6.283, a1 = (i + 1) / 10 * 6.283; line(f, Math.cos(a0) * .42, Math.sin(a0) * .42, Math.cos(a1) * .42, Math.sin(a1) * .42, .12, CY); } }
      if (v === 3) { line(f, 0, .45, .45, 0, .09, CY); line(f, .45, 0, 0, -.45, .09, CY); line(f, 0, -.45, -.45, 0, .09, CY); line(f, -.45, 0, 0, .45, .09, CY); }
    } else {
      if (v === 0) { line(f, -.8, -.42, -.8, .42, .08, CY); line(f, .8, -.42, .8, .42, .08, CY); line(f, -.42, -.8, .42, -.8, .08, MG); }
      if (v === 1) { line(f, -.38, .28, .38, .28, .09, CY); line(f, .38, .28, 0, -.38, .09, CY); line(f, 0, -.38, -.38, .28, .09, CY); line(f, -.8, -.2, -.8, .2, .1, MG); line(f, .8, -.2, .8, .2, .1, MG); }
      if (v === 2) { line(f, -.6, .3, .6, .3, .12, MG); for (const w of [-.25, -.45]) line(f, -.45, w, .45, w, .07, [.3, .3, .38]); }
      if (v === 3) { panel(f, -.6, -.6, .6, .6, [.12, .55, .65]); rect(f, .6, .05, CY); }
    }
  }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); lg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); lg.computeVertexNormals();
  const bg = mergeGeometries(body); bg.computeVertexNormals();
  return mergeGeometries([bg, lg], true); // group 0 = body, group 1 = the glow lines
}
const CRATEMAT = [new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .25 }),
  new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(CRATE.glow, CRATE.glow, CRATE.glow), toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })];
const KITCELL = bevTag(new THREE.BoxGeometry(CELL * .985, CELL * .985, CELL * .985));
// ---------------------------------------------------------------- PJ BLOCK STYLES (build 87, his MODULAR BUILDING SYSTEM sheet). A structure
// is built BY ROLE from a few block styles, each painted per .5 m cell in the shader (the cell's own 0..1 face uv: nothing stretches,
// every pattern tiles into its neighbour -- a pillar's strip runs unbroken up the column, a trim band runs unbroken along a wall):
// 0 BASIC bolted grey stone (unlit) | 1 PILLAR cyan light strip, grey collar every 2 m, yellow top | 2 TRIM magenta neon band |
// 3 ROOF yellow painted course | 4 GLASS cyan glass, frame + mullion | 5 FOUNDATION dark heavy stone. One program for all six (uStyle).
const PJ = { glow: 2.4 };
const PJCODE = `
float pjH(vec3 p) { return fract(sin(dot(floor(p), vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
float pjN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(pjH(i), pjH(i + vec3(1,0,0)), f.x), mix(pjH(i + vec3(0,1,0)), pjH(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(pjH(i + vec3(0,0,1)), pjH(i + vec3(1,0,1)), f.x), mix(pjH(i + vec3(0,1,1)), pjH(i + vec3(1,1,1)), f.x), f.y), f.z); }
/* (build 162, his: "the thin glowing lines turn into crawling dashes as the camera moves") an ANTI-ALIASED, PRE-FILTERED line: d = distance from
   the line's centre, w = its half width (both in face uv). Its edge is smoothed over exactly one screen pixel (fwidth), and a line thinner than
   ~1 pixel is WIDENED to a pixel but DIMMED by the same factor -- so far-off strips stay a steady soft line instead of breaking into dashes. */
float pjL(float d, float w) { float f = max(fwidth(d), 1e-4), w2 = max(w, f * .85); return (1. - smoothstep(w2 - f * .5, w2 + f * .5, d)) * (w / w2); }
void pjPaint(float st, vec2 u, float top, vec3 W, inout vec3 c, out vec3 g) {
  g = vec3(0.); vec2 q = abs(u - .5); float e = .5 - max(q.x, q.y), wear = texture2D(uPJGrain, u * .5 + fract(floor(W * 2.).xy * .37 + floor(W * 2.).z * .61)).r;   // (build 91: one texture read, was 16 sin-hashes)
  vec3 grey = vec3(.25, .24, .29) * (.85 + .25 * wear), yel = vec3(.85, .56, .1) * (.8 + .3 * wear), CY = vec3(.2, .95, 1.), MG = vec3(1., .18, .75);
  c = st > 4.5 && st < 5.5 ? grey * .62 : grey;
  if (top < .5) {
    if (st > .5 && st < 1.5) { float r = pjL(abs(u.x - .5), .16), s = pjL(abs(u.x - .5), .075), col = step(fract(W.y * .5 + .02), .25);
      c = mix(c, c * .32, r * (1. - col)); g = CY * s * (1. - col); c = mix(c, CY * .6, s * (1. - col)); c = mix(c, grey * 1.25, col * step(.06, e)); }
    else if (st > 9.5) { float d = fract((u.x + u.y + W.x + W.z + W.y) * 1.5); c = mix(vec3(.13, .12, .15), yel, step(.5, d)); c = mix(c, c * .6, 1. - step(.08, e)); }   // HAZARD: diagonal yellow / black, tiling into its neighbours
    else if (st > 8.5) { float r = pjL(abs(u.x - .5), .17), s = pjL(abs(u.x - .5), .08); c = mix(c, c * .3, r); g = MG * s; c = mix(c, MG * .6, s); }   // NEON frame: a vertical magenta strip
    else if (st > 7.5) { float r = step(.1, e); c = mix(c, c * .45, r);                                       // TECH: a recessed panel, a little screen + status lights
      float scr = step(abs(u.x - .42), .2) * step(abs(u.y - .6), .13); c = mix(c, vec3(.05, .12, .16), scr); g = CY * scr * (.25 + .2 * step(.5, fract(u.y * 12. + uGT * .5)));
      vec2 l = vec2(abs(u.x - .76), abs(u.y - .66)); float ld = step(l.x, .05) * step(l.y, .04); g += MG * ld * (.6 + .4 * step(.5, fract(uGT * .7 + W.y))); c = mix(c, MG * .5, ld);
      float l2 = step(abs(u.x - .76), .05) * step(abs(u.y - .5), .04); g += CY * l2 * .7; }
    else if (st > 6.5) { float r = step(.1, e); c = mix(c, c * .3, r); float sl = step(.5, fract(u.y * 6.)) * step(.13, e);   // VENT: dark grille slats
      c = mix(c, grey * .8, sl); }
    else if (st > 5.5) { float col = step(fract(W.y * .5 + .02), .25); c = grey * mix(1.15, 1.35, col); }   // pillar body, a collar every 2 m
    else if (st > 1.5 && st < 2.5) { float r = pjL(abs(u.y - .5), .17), s = pjL(abs(u.y - .5), .08); c = mix(c, c * .3, r); g = MG * s; c = mix(c, MG * .6, s); }
    else if (st > 2.5 && st < 3.5) { c = mix(yel, yel * .55, step(u.y, .14)); c = mix(c, grey, step(.72, wear) * .7); }
    else if (st > 3.5 && st < 4.5) { float fr = step(.1, e), mul = pjL(abs(u.x - .5), .025); vec3 gl = vec3(.06, .3, .36);
      c = mix(c * .8, gl, fr * (1. - mul)); g = CY * fr * (1. - mul) * (.35 + .25 * smoothstep(.2, .5, u.y) + .3 * pjL(abs(u.x - u.y + .1), .03)); }
  } else {
    if (st > .5 && st < 1.5 || st > 2.5 && st < 3.5 || st > 5.5) c = mix(c, yel, step(.08, e));
    c = mix(c, c * 1.12, step(.06, e) * (1. - step(.12, e)));
  }
  c *= mix(.45, 1., smoothstep(.0, .035, e)); c += vec3(.06) * smoothstep(.03, .045, e) * (1. - smoothstep(.06, .08, e));   // grout + bevel highlight
  float rv = length(q - .39); c = mix(c, grey * 1.6, (1. - smoothstep(.022, .03, rv)) * (step(st, 3.5) + step(6.5, st)) * (1. - top * step(.5, st)));   // rivets
}`;
function pjMat(style) {
  const m = new THREE.MeshStandardMaterial({ roughness: .72, metalness: .12 });
  m.onBeforeCompile = sh => { sh.uniforms.uStyle = { value: style }; sh.uniforms.uGT = GLOWU.uGT; sh.uniforms.uPJGrain = { value: GRAIN.tex };
    sh.vertexShader = 'varying vec2 vPU; varying float vPT; varying vec3 vPW;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vPU = uv; vPT = objectNormal.y > .5 ? 1. : 0.; vec4 pw = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
        pw = instanceMatrix * pw;
      #endif
      vPW = (modelMatrix * pw).xyz;`);
    sh.fragmentShader = 'uniform float uStyle; uniform float uGT; uniform sampler2D uPJGrain; varying vec2 vPU; varying float vPT; varying vec3 vPW;\n' + PJCODE + '\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec3 pjG; { vec3 pc; pjPaint(uStyle, vPU, vPT, vPW, pc, pjG); diffuseColor.rgb *= pc; }`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += pjG * ${PJ.glow.toFixed(2)};`); };
  m.customProgramCacheKey = () => 'pj1'; return m;
}
function famMesh(name) {
  if (FAM[name]) return FAM[name];
  if (name.startsWith('pj')) { const m = new THREE.InstancedMesh(KITCELL, pjMat(+name.slice(2)), 14000); m.count = 0; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; /* (build 158) MEGA needs room */
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(14000 * 3), 3);
    m.userData.by = []; scene.add(m); return FAM[name] = m; }
  if (name.startsWith('crate')) { const m = new THREE.InstancedMesh(crateGeo(+name[5]), CRATEMAT, 3000); m.count = 0; m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3000 * 3), 3);
    m.userData.by = []; scene.add(m); return FAM[name] = m; }
  const M = kitMats(), mat = { stone: M.stone, moss: M.stoneMoss, tile: M.tile, orange: M.orange }[name] || M.stone;
  glowPatch(mat, { cells: 1 });
  const m = new THREE.InstancedMesh(KITCELL, mat, 6000); m.count = 0; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; // 12 tris; the edges round in the look shader (bevTag), like the old bricks
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(6000 * 3), 3);
  m.userData.by = []; scene.add(m); return FAM[name] = m;
}
// ---------------------------------------------------------------- GLOW ACCENTS (his, build 70: "what made Korajin look nice at evening and
// night was glowing materials... ~20% of each thing has an intentional part that glows"). glowPatch reads a material's OWN painted colour:
// what is saturated CYAN / TEAL (bright enough) or very bright MAGENTA becomes emissive -- her gem lights, the guns' light strips -- so the
// glow sits exactly on the painted details. Kit cells (instanced) also get a glowing inset slit on ~GLOW.cellP of them.
const GLOWU = { uGT: { value: 0 } };
const GLOW = { cellK: 0 };
// THE BLOCK LOOK (build 86, his on 85: "so messy... everything is the same... build the crate with lines that glow"). Plain kit cells
// keep their own painted families with darker grout at each cell's edges; the glow lives on GLOW CRATES (CRATE below): real little
// crates -- body, chunky corner caps, glowing LINE geometry -- mixed into the structures as a family of their own.
const GLOWPAT = '';
function glowPatch(m, o) {
  if (!m || m.userData.glowP) return; m.userData.glowP = 1;
  const prev = m.onBeforeCompile, pk = m.customProgramCacheKey;
  const key = `g|${o.kC || 0}|${o.vC || 0}|${o.kM || 0}|${o.vM || 0}|${o.kP || 0}|${o.cells ? 1 : 0}|${o.pulse ? 1 : 0}`;
  m.onBeforeCompile = function (sh, r) { if (prev) prev.call(this, sh, r); Object.assign(sh.uniforms, GLOWU); if (o.pulse) sh.uniforms.uGlowPulse = o.pulse;
    if (o.cells) sh.vertexShader = 'varying vec2 vGUv; varying float vGSeed; varying float vGTop;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vGUv = uv; vGSeed = -2.; vGTop = 0.; // -2 = not a block cell (the slice's merged set pieces share the material)
      #ifdef USE_INSTANCING
        vGSeed = 0.;
      #endif`);
    sh.fragmentShader = 'uniform float uGT;' + (o.pulse ? 'uniform float uGlowPulse;' : '') + (o.cells ? 'varying vec2 vGUv; varying float vGSeed; varying float vGTop;' + GLOWPAT : '') + '\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      ${o.cells ? `vec3 gGlow = vec3(0.); if (vGSeed > -1.5) { float e = min(min(vGUv.x, 1. - vGUv.x), min(vGUv.y, 1. - vGUv.y)); diffuseColor.rgb *= .72 + .28 * smoothstep(.0, .08, e); }` : ''}`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec3 s = pow(max(diffuseColor.rgb, vec3(0.)), vec3(.4545)); float mx = max(s.r, max(s.g, s.b)), mn = min(s.r, min(s.g, s.b)), sat = (mx - mn) / max(mx, 1e-3);
        float cy = smoothstep(.5, .7, sat) * smoothstep(${(o.vC || .7).toFixed(2)} - .08, ${(o.vC || .7).toFixed(2)} + .04, mx) * step(s.r, .62 * max(s.g, s.b));
        float mg = smoothstep(.5, .7, sat) * smoothstep(${(o.vM || .9).toFixed(2)} - .05, ${(o.vM || .9).toFixed(2)} + .04, mx) * step(s.g, .55 * min(s.r, s.b));
        totalEmissiveRadiance += diffuseColor.rgb * (cy * ${(o.kC || 0).toFixed(2)}${o.pulse ? ' * uGlowPulse' : ''} + mg * ${(o.kM || 0).toFixed(2)});
        ${o.kP ? `{ float d = mx - mn, hue = d < 1e-4 ? 0. : (mx == s.r ? mod((s.g - s.b) / d, 6.) : mx == s.g ? (s.b - s.r) / d + 2. : (s.r - s.g) / d + 4.) * 60.;
          float band = smoothstep(262., 280., hue) * (1. - smoothstep(330., 342., hue)) * smoothstep(.22, .38, sat) * smoothstep(.28, .45, mx);   // pink / magenta / violet: armour, not skin
          totalEmissiveRadiance += diffuseColor.rgb * band * ${o.kP.toFixed(2)}; }` : ''} }
      ${o.cells ? `totalEmissiveRadiance += gGlow * ${GLOW.cellK.toFixed(2)};` : ''}`); };
  m.customProgramCacheKey = function () { return (pk ? pk.call(this) : '') + key; }; m.needsUpdate = true;
}
const FAMCOL = { stone: 0x5b5162, moss: 0x5f6a3c, tile: 0xb59fa3, orange: 0xe0961c, crate0: 0x6a5f7a, crate1: 0x6a5f7a, crate2: 0x6a5f7a, crate3: 0x6a5f7a, pj0: 0x56525e, pj1: 0x5d6a78, pj2: 0x6a4a66, pj3: 0xc08a20, pj4: 0x3a7c88, pj5: 0x3c3944, pj6: 0x5d5a68, pj7: 0x3a3842, pj8: 0x45424f, pj9: 0x6a4a66, pj10: 0x8a6a20 }; // debris / rain colour per family
function cellsDirty() { for (const k in FAM) { FAM[k].instanceMatrix.needsUpdate = true; if (FAM[k].instanceColor) FAM[k].instanceColor.needsUpdate = true; } }
const cells = new Map();        // key -> cell
const byIndex = [];             // instance index -> cell
const structs = new Map();      // structure id -> Set(key)
const key = (i, j, k) => ((i + 32768) * 4096 + j) * 65536 + (k + 32768); // +-16 km of cells
const _m = new THREE.Matrix4(), _c = new THREE.Color(), _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();
let nextSid = 1;
// ---------------------------------------------------------------- SELF-REBUILD: a structure left alone for REB.delay seconds has
// its missing bricks rain back down from the sky, lowest course first, each landing exactly in its old slot.
const ORIG = new Map();      // key -> the brick as the level was built
const SIDHIT = new Map();    // structure id -> clock time of its last hit
const rebuildQ = new Map();  // structure id -> bricks still to drop, lowest first
const inFlight = new Set();  // keys of bricks falling right now
const rain = [];             // { c, t }
let recording = false, clock = 0;
const REB = { delay: 6, rate: 22, fall: .7, height: 16 };

function staticTopAt(x, z) { // top of an unbreakable box under (x, z), else 0
  let top = 0;
  for (const b of STATIC) if (x > b.min.x && x < b.max.x && z > b.min.z && z < b.max.z) top = Math.max(top, b.max.y);
  return top;
}
function addCell(i, j, k, color, sid, fam = 'base') {
  const K = key(i, j, k);
  if (recording) { ORIG.set(K, { i, j, k, K, color, sid, fam }); if (CUR) CUR.keys.push(K); }
  if (fam !== 'base' && !fam.startsWith('crate') && hash01((K * 7 + 13) % 1000003) < CRATE.p) fam = 'crate' + Math.floor(hash01(K % 99991) * 4); // the glow crates, mixed in
  const M = famMesh(fam), cap = fam === 'base' ? MAXCELLS : fam.startsWith('crate') ? 3000 : 14000;
  if (cells.has(K) || M.count >= cap) return;
  const x = (i + .5) * CELL, y = (j + .5) * CELL, z = (k + .5) * CELL;
  const anchored = j === 0 || Math.abs(staticTopAt(x, z) - j * CELL) < 1e-3;
  const c = { i, j, k, K, idx: -1, color, sid, anchored, fam, m: M };
  cells.set(K, c); showCell(c);
  if (!structs.has(sid)) structs.set(sid, new Set());
  structs.get(sid).add(K);
  if (!recording) { cullCell(c); for (const [a, b, d] of NB6) { const n = cells.get(key(i + a, j + b, k + d)); if (n) cullCell(n); } } // a rebuilt block may bury its neighbours
}
// BURIED BLOCKS (build 92, PERF: ~126k of the frame's triangles were cell faces nobody can see). A cell with a neighbour on all six sides is
// taken OUT of its instanced mesh (idx -1): it still exists -- collision, structure, blasts all read the cells map -- it is just not drawn.
// The moment a neighbour goes (removeCell), every buried neighbour is put back. Culled after the level builds and after a chunk lands.
const REMOVED = []; // cells removed since the last collapse check (build 95)
const NB6 = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const CULL = { on: true, hidden: 0 };
function showCell(c) {
  if (c.idx >= 0) return; const M = c.m, cap = c.fam === 'base' ? MAXCELLS : c.fam.startsWith('crate') ? 3000 : 14000; if (M.count >= cap) return;
  const idx = c.idx = M.count++; M.userData.by[idx] = c; if (M === cellMesh) byIndex[idx] = c;
  _m.makeTranslation((c.i + .5) * CELL, (c.j + .5) * CELL, (c.k + .5) * CELL); M.setMatrixAt(idx, _m);
  if (c.fam === 'base') _c.setHex(c.color); else { const v = .86 + hash01(c.K % 100003) * .14; _c.setRGB(v, v * (.97 + hash01(c.K % 9973) * .03), v); } // kit cells: the painted look, a little value jitter
  M.setColorAt(idx, _c); M.instanceMatrix.needsUpdate = true; if (M.instanceColor) M.instanceColor.needsUpdate = true;
}
function hideCell(c) {
  if (c.idx < 0) return; const M = c.m || cellMesh, by = M.userData.by, last = M.count - 1;
  if (c.idx !== last) {
    const o = by[last];
    M.getMatrixAt(last, _m); M.setMatrixAt(c.idx, _m);
    M.getColorAt(last, _c); M.setColorAt(c.idx, _c);
    o.idx = c.idx; by[c.idx] = o; if (M === cellMesh) byIndex[c.idx] = o;
  }
  by[last] = undefined; if (M === cellMesh) byIndex[last] = undefined; M.count = last; c.idx = -1;
  M.instanceMatrix.needsUpdate = true; if (M.instanceColor) M.instanceColor.needsUpdate = true;
}
function cullCell(c) { if (!CULL.on || c.idx < 0) return; for (const [a, b, d] of NB6) if (!cells.has(key(c.i + a, c.j + b, c.k + d))) return; hideCell(c); }
function cullKeys(keys) { for (const K of keys) { const c = cells.get(K); if (c) cullCell(c); } }
function removeCell(c) {
  hideCell(c); if (REMOVED.length < 4000) REMOVED.push([c.i, c.j, c.k]);
  cells.delete(c.K); structs.get(c.sid)?.delete(c.K);
  for (const [a, b, d] of NB6) { const n = cells.get(key(c.i + a, c.j + b, c.k + d)); if (n && n.idx < 0) showCell(n); } // uncovered: drawn again
}
const cellAt = (x, y, z) => cells.get(key(Math.floor(x / CELL), Math.floor(y / CELL), Math.floor(z / CELL)));
const jitter = (hex, amt = .07) => { _c.setHex(hex); _c.offsetHSL(rand(-.01, .01), rand(-amt, amt) * .5, rand(-amt, amt)); return _c.getHex(); };

// builders take world metres (snapped to the cell grid)
const g = x => Math.round(x / CELL);
function buildBox(x0, y0, z0, w, h, d, colorFn, { hollow = false, door = null, windows = false, roof = true, sid = 0 } = {}) {
  if (!sid) { sid = nextSid++; if (CUR) CUR.sids.push(sid); }
  const I = g(x0), J = g(y0), K = g(z0), W = g(w), H = g(h), D = g(d);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) for (let k = 0; k < D; k++) {
    const edge = i === 0 || k === 0 || i === W - 1 || k === D - 1;
    const top = j === H - 1;
    if (hollow && !edge && !(roof && top)) continue;
    if (door && k === 0 && Math.abs(i - W / 2 + .5) < door.w / 2 && j < door.h) continue;
    if (windows && edge && !top && j % 6 >= 2 && j % 6 <= 3 && ((i % 4 === 2 && (k === 0 || k === D - 1)) || (k % 4 === 2 && (i === 0 || i === W - 1)))) continue;
    addCell(I + i, J + j, K + k, colorFn(i, j, k), sid);
  }
}
const brick = (i, j, k) => jitter(((i + k + (j & 1)) % 2) ? 0xa8513c : 0x9a4634, .06);
const concrete = () => jitter(0xb8b2a6, .05);
const wood = (i, j) => jitter(j % 2 ? 0x8a5a32 : 0x7b4f2b, .05);
const stone = () => jitter(0x8f8c86, .08);
const glassy = (i, j) => jitter(j % 4 === 0 ? 0x6b7f8f : 0xd9d2c2, .04);

const barrels = [];
const barrelGeo = new THREE.CylinderGeometry(.42, .42, 1.1, 14);
const barrelMat = new THREE.MeshStandardMaterial({ color: 0xc2311f, roughness: .55, metalness: .3 });
const barrelBand = new THREE.MeshStandardMaterial({ color: 0xf2c230, roughness: .5 });
function addBarrel(x, z, y = 0) {
  const m = new THREE.Group();
  const body = new THREE.Mesh(barrelGeo, barrelMat); body.castShadow = body.receiveShadow = true; body.userData.shKeep = 1; m.add(body);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(.43, .43, .12, 14), barrelBand); band.position.y = .2; m.add(band);
  m.position.set(x, y + .55, z); scene.add(m);
  const b = { m, pos: m.position, alive: true, fuse: -1 }; barrels.push(b); if (CUR) CUR.barrels.push(b);
}

function buildLevel() {
  // clear
  cells.clear(); structs.clear(); byIndex.length = 0; for (const k in FAM) { FAM[k].count = 0; FAM[k].userData.by.length = 0; } nextSid = 1;
  ORIG.clear(); SIDHIT.clear(); rebuildQ.clear(); inFlight.clear(); rain.length = 0; recording = true;
  for (const b of barrels) scene.remove(b.m); barrels.length = 0;
  for (const ch of [...chunks.values()]) unloadChunk(ch); chunks.clear();
  // brick house with door + windows
  buildBox(6, 0, 6, 6, 4, 5, brick, { hollow: true, door: { w: 3, h: 5 }, windows: true });
  // concrete tower (hollow, tall) -- the collapse toy
  buildBox(-4, 0, 14, 3.5, 13, 3.5, concrete, { hollow: true, windows: true });
  // a long brick wall to tunnel through
  buildBox(-12, 0, -2, 12, 3, 1, brick);
  // wooden crate stacks
  for (const [x, z, n] of [[10, -4, 3], [11.5, -4, 2], [10.5, -5.5, 1], [-8, 6, 2], [-7, 7.5, 1]])
    for (let s = 0; s < n; s++) buildBox(x, s * 1, z, 1, 1, 1, wood);
  // stone arch bridge
  buildBox(14, 0, 12, 2, 4, 2, stone); buildBox(20, 0, 12, 2, 4, 2, stone); buildBox(14, 4, 12, 8, 1, 2, stone);
  // a glass-and-steel office block on the summit side
  buildBox(-24, 0, 18, 5, 8, 5, glassy, { hollow: true, door: { w: 3, h: 5 }, windows: true });
  // a little castle keep
  buildBox(22, 0, 22, 7, 5, 7, stone, { hollow: true, door: { w: 3, h: 6 } });
  for (const [x, z] of [[22, 22], [27.5, 22], [22, 27.5], [27.5, 27.5]]) buildBox(x, 5, z, 1.5, 1, 1.5, stone);
  // the pillar row on the hop pads' line
  for (let p = 0; p < 5; p++) buildBox(10 + p * 3, 0, -17, 1, 5, 1, concrete); // (moved off the arch-gate slice, build 54)
  // SLICE 1's breakable stone (slice_arch.js SL.cells: the gate walls, the tier's upper metre, the tower's shell), one structure each
  { const sidOf = {}; for (const [i, j, k, fam, grp] of SL.cells) { const sid = sidOf[grp] || (sidOf[grp] = nextSid++); addCell(i, j, k, FAMCOL[fam], sid, fam); } }
  // a crate on top of the static summit (rests on unbreakable ground)
  buildBox(-15, 9, 26, 1.5, 1.5, 1.5, wood);
  recording = false; cullKeys([...cells.keys()]);
  cellsDirty();
  // barrels
  for (const [x, z] of [[4, 2], [5, 2.9], [12.5, 8], [-6, -4], [-5.2, -4.6], [-2, 13], [18, -2], [24, 18], [9, -8]]) addBarrel(x, z);
  addBarrel(6, -27.6, 2); // on the slice's tier
  for (const G of [...golems]) removeGolem(G);
  for (const [x, z] of GOLEM_HOME) { if (quietAt(x, z)) continue; const G = addGolem(x, z, 0); G.home = [x, z]; }
  for (const L of [...LAMPS]) if (L.home) removeLamp(L);
  for (const [x, z] of LAMP_HOME) addLamp(x, z).home = 1;
  for (const C of [...CRYSTALS]) if (C.home) removeCrystals(C);
  for (const [x, z] of CRYSTAL_HOME) addCrystals(x, z).home = 1;
}

// ================================================================ ENDLESS WORLD
// The hand-built sandbox is HOME (chunks -1..1 each way, never unloaded). Everything else is 32 m chunks generated from a seed as he
// gets near them (one per frame, so no hitch) and unloaded once far behind; a chunk is the same every time it comes back.
const CH = { size: 32, load: 52, unload: 80, home: 1, seed: 1337 };
const chunks = new Map(); // "cx,cz" -> chunk
function rng(cx, cz, salt = 0) { // mulberry32 seeded by the chunk
  let a = (Math.imul(cx | 0, 73856093) ^ Math.imul(cz | 0, 19349663) ^ Math.imul(CH.seed + salt, 83492791)) >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const pickOf = (R, arr) => arr[Math.floor(R() * arr.length)];
const between = (R, a, b) => a + R() * (b - a);
function updateChunks() {
  const P = player, cs = CH.size;
  const pcx = Math.round(P.pos.x / cs), pcz = Math.round(P.pos.z / cs);
  // unload far ones
  for (const [k, ch] of chunks) if (Math.hypot(ch.cx * cs - P.pos.x, ch.cz * cs - P.pos.z) > CH.unload) { unloadChunk(ch); chunks.delete(k); }
  // load the nearest missing one
  let best = null, bd = 1e9;
  for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
    const cx = pcx + dx, cz = pcz + dz;
    if (Math.max(Math.abs(cx), Math.abs(cz)) <= CH.home) continue;
    if (chunks.has(cx + ',' + cz)) continue;
    const d = Math.hypot(cx * cs - P.pos.x, cz * cs - P.pos.z);
    if (d < CH.load && d < bd) { bd = d; best = [cx, cz]; }
  }
  if (best) genChunk(best[0], best[1]);
}
function unloadChunk(ch) {
  for (const K of ch.keys) { const c = cells.get(K); if (c) removeCell(c); ORIG.delete(K); inFlight.delete(K); }
  REMOVED.length = 0; // (an unloaded chunk is not a collapse)
  for (const sid of ch.sids) { structs.delete(sid); SIDHIT.delete(sid); rebuildQ.delete(sid); }
  for (const b of ch.statics) { const i = STATIC.indexOf(b); if (i >= 0) STATIC.splice(i, 1); staticGroup.remove(b.m); b.m.geometry.dispose(); b.m.material.map?.dispose(); b.m.material.dispose(); }
  for (const b of ch.barrels) { b.alive = false; scene.remove(b.m); const i = barrels.indexOf(b); if (i >= 0) barrels.splice(i, 1); }
  for (const G of ch.golems) removeGolem(G);
  for (const J of ch.pickups) { scene.remove(J.m); scene.remove(J.ring); const i = jetPickups.indexOf(J); if (i >= 0) jetPickups.splice(i, 1); }
  for (const m of ch.decor) { scene.remove(m); m.geometry?.dispose(); }
  skyUnload(ch); // (build 165)
  for (const st of ch.hw || []) { const i = STATIC.indexOf(st); if (i >= 0) STATIC.splice(i, 1); } // (build 166) the skyway colliders
  for (const L of ch.lamps || []) removeLamp(L);
  for (const C of ch.crystals || []) removeCrystals(C);
  cellsDirty();
}

// ground patches give each theme its own floor (sand, asphalt, dirt, moss)
function patchTex(base, specks) {
  const t = canvasTex(256, 256, (g2, w, h) => {
    g2.fillStyle = base; g2.fillRect(0, 0, w, h);
    for (let i = 0; i < 1400; i++) { g2.fillStyle = pickOf(Math.random, specks); const sz = rand(1, 5); g2.globalAlpha = rand(.2, .6); g2.fillRect(rand(0, w), rand(0, h), sz, sz * rand(.4, 1.3)); }
    g2.globalAlpha = 1;
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 6); return t;
}
const PATCH = {
  sand: new THREE.MeshStandardMaterial({ map: patchTex('#c9b07a', ['#b39a62', '#ddc48e', '#a88d58']), roughness: 1 }),
  asphalt: new THREE.MeshStandardMaterial({ map: patchTex('#55534f', ['#45433f', '#6a6762', '#3a3835']), roughness: .95 }),
  dirt: new THREE.MeshStandardMaterial({ map: patchTex('#7a6244', ['#6a5338', '#8c7350', '#5c4830']), roughness: 1 }),
  moss: new THREE.MeshStandardMaterial({ map: patchTex('#4f6e38', ['#3f5c2c', '#5f8044', '#6b7a3a']), roughness: 1 }),
  paving: new THREE.MeshStandardMaterial({ map: patchTex('#8f8a80', ['#7c776e', '#a39e94', '#6e6a62']), roughness: .95 }),
};
for (const m of Object.values(PATCH)) { m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; }
function groundPatch(x, z, w, d, mat, R) {
  // a slightly irregular outline (an octagon with jittered corners) so it does not read as a pasted square
  const shape = new THREE.Shape(); const n = 10;
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, r = .5 + R() * .08; const px = Math.cos(a) * w * r * 1.25, pz = Math.sin(a) * d * r * 1.25;
    i ? shape.lineTo(clamp(px, -w / 2, w / 2), clamp(pz, -d / 2, d / 2)) : shape.moveTo(clamp(px, -w / 2, w / 2), clamp(pz, -d / 2, d / 2)); }
  const geo = new THREE.ShapeGeometry(shape); geo.rotateX(-Math.PI / 2);
  const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 32, uv.getY(i) / 32);
  const m = new THREE.Mesh(geo, mat); m.position.set(x, .02, z); m.receiveShadow = true; scene.add(m); CUR.decor.push(m);
}

// ---------------- palettes for the new pieces
const plaster = () => jitter(pickOf(Math.random, [0xd8cdb4, 0xcfc2a4]), .04);
const roofTile = (i, j, k) => jitter((i + k) % 2 ? 0x8c3b2a : 0x7a3224, .05);
const sandstone = (i, j) => jitter(j % 2 ? 0xc9a36a : 0xbd955c, .05);
const leaf = () => jitter(pickOf(Math.random, [0x4c7a32, 0x5a8a3a, 0x3f6a2a]), .08);
const bark = () => jitter(0x5e4128, .06);
const sandbag = () => jitter(0xb8a275, .07);
const steelC = () => jitter(0x7d8288, .05);
const rust = () => jitter(0x8a4a2a, .08);
const containerCol = hex => (i, j, k) => jitter((i + k) % 2 ? hex : new THREE.Color(hex).multiplyScalar(.82).getHex(), .03);
const C2 = CELL; // shorthand: one cell in metres
function cellSphere(cx, cy, cz, r, colorFn, sid, squash = 1) {
  const I0 = g(cx - r), I1 = g(cx + r), J0 = Math.max(0, g(cy - r * squash)), J1 = g(cy + r * squash), K0 = g(cz - r), K1 = g(cz + r);
  for (let i = I0; i <= I1; i++) for (let j = J0; j <= J1; j++) for (let k = K0; k <= K1; k++) {
    const dx = (i + .5) * C2 - cx, dy = ((j + .5) * C2 - cy) / squash, dz = (k + .5) * C2 - cz;
    if (dx * dx + dy * dy + dz * dz <= r * r) addCell(i, j, k, colorFn(i, j, k), sid);
  }
}
function newSid() { const sid = nextSid++; CUR.sids.push(sid); return sid; }

// ---------------- the pieces (x, z = the centre of an 8 m slot; R = the chunk's seeded random)
// ---------------------------------------------------------------- MEGA (build 158, his: "the hero building never generates anywhere else... the
// pieces should lay down in new variations... like TETRIS: sub-structures that fit together into super-structures... build SYSTEMS that work on
// systems, so you get unforeseen structures to explore and blow up"). A grammar, not a model:
//   1. FOOTPRINT: a random polyomino of 3 m TILES (3-7 of them, grown cell by cell in a 4 x 4 box -- tetrominoes and friends).
//   2. STACKING: each LEVEL (2.5 m: a slab + 2 m of wall) is a smaller connected polyomino carved out of the one below, so it climbs in
//      TERRACES you double-jump up; sometimes one tile shoots up as a TOWER.
//   3. ROLES paint every .5 m cell with the hero building's styles: foundation course, corner PILLARS + light strips at convex corners, a TRIM
//      band at every floor, a yellow ROOF rim on every exposed deck, DOORS into the ground floor, and each face's middle gets the structure's
//      ACCENT (glass / vents / tech / neon / hazard -- one PALETTE per structure, so it reads as one building); tower levels are all energy glass.
//   4. Hollow inside (2 m rooms you walk into), every cell breakable and collapsing like the rest.
// One per chunk in the MEGA themes (megablock / megaport), plus a satellite in town / industrial / outpost chunks.
const MEGA = { tile: 6, lvl: 5, maxTiles: 7, minTiles: 3, box: 4, towerP: .45,
  palettes: [ { name: 'glass', acc: ['pj4', 'pj4', 'pj8'], low: 'pj5' }, { name: 'industrial', acc: ['pj7', 'pj8', 'pj7'], low: 'pj10' },
    { name: 'neon', acc: ['pj9', 'pj4', 'pj9'], low: 'pj5' }, { name: 'tech', acc: ['pj8', 'pj4', 'pj7'], low: 'pj5' } ] };
// (build 161) THE OLD STYLES, GENERATED: the same grammar in the plain painted blocks (family 'base', the colour picks the painted atlas tile).
// A STYLE maps each ROLE to a colour; `win` = 'hole' cuts real windows; `erode` knocks courses out of the top (ruins); `hat` lays a stepped
// tile roof over each top deck (houses).
const MSTYLE = {
  brick:  { found: () => jitter(0x6a6460, .05), wall: (i, j, k) => jitter(((i + k + (j & 1)) % 2) ? 0xa8513c : 0x9a4634, .06), pillar: () => jitter(0x8a8278, .05),
            trim: () => jitter(0xb8b2a6, .04), rim: () => jitter(0x7a3224, .05), deck: () => jitter(0x6f6a64, .04), win: 'hole', hat: true },
  plaster:{ found: () => jitter(0x7a6f60, .05), wall: () => jitter(pickOf(Math.random, [0xd8cdb4, 0xcfc2a4]), .04), pillar: () => jitter(0x8a5a32, .05),
            trim: () => jitter(0x7b4f2b, .05), rim: () => jitter(0x8c3b2a, .05), deck: () => jitter(0x8a8076, .04), win: 'hole', hat: true },
  ruin:   { found: () => jitter(0x8f8c86, .08), wall: (i, j) => jitter(j % 2 ? 0xc9a36a : 0xbd955c, .05), pillar: () => jitter(0xa8885a, .05),
            trim: () => jitter(0x9a7e56, .05), rim: () => jitter(0xb89260, .05), deck: () => jitter(0xa48a62, .05), win: 'hole', erode: .5 },
  works:  { found: () => jitter(0x3a3a40, .05), wall: () => jitter(0x6a6e74, .05), pillar: () => jitter(0x2e3036, .04), trim: () => jitter(0xd0a020, .05),
            rim: () => jitter(0xd0a020, .05), deck: () => jitter(0x55585e, .04), win: () => jitter(0x7a8a96, .04) } };
function megaPoly(R, n, within, box = MEGA.box) { // grow a connected polyomino of n tiles inside `within` (a Set of 'a,b'), else a box x box square
  const inside = (a, b) => within ? within.has(a + ',' + b) : a >= 0 && b >= 0 && a < box && b < box;
  const start = within ? pickOf(R, [...within]).split(',').map(Number) : [Math.floor(R() * box), Math.floor(R() * box)];
  const S = new Set([start.join(',')]);
  for (let guard = 0; S.size < n && guard < 200; guard++) { const [a, b] = pickOf(R, [...S]).split(',').map(Number), [da, db] = pickOf(R, [[1, 0], [-1, 0], [0, 1], [0, -1]]);
    if (inside(a + da, b + db)) S.add((a + da) + ',' + (b + db)); }
  return S; }
// (build 159) PLAN then EMIT: a plan is the stack (tile heights) + where it sits, so a CITY BLOCK can route sky-bridges between plans and carve
// their doorways BEFORE any cell is laid (megaEmit skips the carved keys).
function megaPlan(cx, cz, R, o = {}) {
  const box = o.box || MEGA.box, minT = o.minT || MEGA.minTiles, maxT = Math.min(o.maxT || MEGA.maxTiles, box * box), T = MEGA.tile, Lc = MEGA.lvl;
  const H = new Map(); let lvl = megaPoly(R, minT + Math.floor(R() * (maxT - minT + 1)), null, box), L = 1;
  for (const t of lvl) H.set(t, 1);
  while (lvl.size > 1 && R() < .85) { const n = Math.max(1, Math.round(lvl.size * between(R, .45, .75))); lvl = megaPoly(R, n, lvl); L++; for (const t of lvl) H.set(t, L); }
  let tower = null; if (R() < (o.towerP ?? MEGA.towerP)) { tower = pickOf(R, [...lvl]); H.set(tower, H.get(tower) + 2 + Math.floor(R() * 3)); }
  const hAt = (a, b) => H.get(a + ',' + b) || 0, doors = [];
  for (const t of H.keys()) { const [a, b] = t.split(',').map(Number); for (const [da, db] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) if (!hAt(a + da, b + db)) doors.push([a, b, da, db]); }
  const door = new Set(); for (let q = 0; q < 1 + (R() < .5 ? 1 : 0); q++) door.add(pickOf(R, doors).join(','));
  let tall = null; for (const t of H.keys()) if (!tall || H.get(t) > H.get(tall)) tall = t;
  return { H, hAt, tower, door, tall, pal: pickOf(R, MEGA.palettes), st: o.style ? MSTYLE[o.style] : null, R, I0: g(cx) - box * T / 2, K0: g(cz) - box * T / 2, box, sid: 0 };
}
function megaEmit(Pl, skip) {
  const T = MEGA.tile, Lc = MEGA.lvl, { H, hAt, door, pal, I0, K0 } = Pl, sid = newSid(); let n = 0, top = { y: 0, x: 0, z: 0 };
  const facAcc = (a, b, da, db) => pal.acc[Math.floor(hash01((a * 7 + b * 13 + da * 3 + db * 5 + 101) % 99991) * pal.acc.length)];
  for (const t of H.keys()) { const [ta, tb] = t.split(',').map(Number), h = H.get(t), tower = Pl.tower === t, topY = h * Lc;
    if (topY * CELL + CELL > top.y) top = { y: topY * CELL + CELL, x: (I0 + ta * T + T / 2) * CELL, z: (K0 + tb * T + T / 2) * CELL };
    for (let la = 0; la < T; la++) for (let lb = 0; lb < T; lb++) for (let b = 0; b <= topY; b++) {
      const I = I0 + ta * T + la, K = K0 + tb * T + lb; if (skip && skip.has(I + ',' + b + ',' + K)) continue;
      const L0 = Math.floor(b / Lc), lc = b % Lc, lvlN = L0 + 1;
      const exW = la === 0 && hAt(ta - 1, tb) < lvlN, exE = la === T - 1 && hAt(ta + 1, tb) < lvlN, exS = lb === 0 && hAt(ta, tb - 1) < lvlN, exN = lb === T - 1 && hAt(ta, tb + 1) < lvlN;
      const exX = exW || exE, exZ = exS || exN, ext = exX || exZ;
      let fam = null;
      if (lc === 0) fam = b === 0 ? (ext ? 'pj5' : 'pj0') : ext ? (b === topY ? 'pj3' : 'pj2') : 'pj0';
      else if (ext) { const along = exX ? lb : la, mid = along >= 2 && along <= 3, dirA = exW ? -1 : exE ? 1 : 0, dirB = exS ? -1 : exN ? 1 : 0, dk = [ta, tb, dirA, dirB].join(',');
        if (exX && exZ) fam = 'pj1';
        else if ((exX && (lb === 0 || lb === T - 1) && !hAt(ta, tb + (lb === 0 ? -1 : 1))) || (exZ && (la === 0 || la === T - 1) && !hAt(ta + (la === 0 ? -1 : 1), tb))) fam = 'pj6';
        else if (L0 === 0 && door.has(dk) && mid && lc <= 3) fam = null;
        else if (L0 === 0 && door.has(dk) && (along === 1 || along === 4) && lc <= 3) fam = 'pj9';
        else if (tower && L0 >= 1 && mid) fam = 'pj4';
        else if (mid && (lc === 2 || lc === 3)) fam = facAcc(ta, tb + L0 * 17, dirA, dirB);
        else if (L0 === 0 && lc === 1) fam = pal.low;
        else fam = 'pj0'; }
      if (!fam) continue;
      if (Pl.st) { const S = Pl.st, role = { pj5: 'found', pj1: 'pillar', pj6: 'pillar', pj2: 'trim', pj3: 'rim', pj9: 'pillar', pj10: 'found' }[fam];
        let col; if (role) col = S[role](la, b, lb); else if (fam === 'pj0') col = ext ? S.wall(I, b, K) : S.deck(); else { if (S.win === 'hole') continue; col = S.win(); } // accents -> windows
        if (S.erode && b > topY - 4 && hash01((I * 31 + b * 7 + K * 13) % 100003) < S.erode * (b - (topY - 4)) / 4) continue; // ruins: the top crumbles
        addCell(I, b, K, col, sid); n++; continue; }
      addCell(I, b, K, FAMCOL[fam] || 0x56525e, sid, fam); n++; } }
  if (Pl.st && Pl.st.hat) for (const t of H.keys()) { const [ta, tb] = t.split(',').map(Number), h = H.get(t); // a stepped tile roof on each top deck
    for (let st = 0; st < 3; st++) for (let la = st; la < T - st; la++) for (let lb = st; lb < T - st; lb++) { const I = I0 + ta * T + la, K = K0 + tb * T + lb; addCell(I, h * Lc + 1 + st, K, Pl.st.rim(), sid); n++; } }
  return { n, top, tiles: H.size, pal: pal.name };
}
function megaBuild(cx, cz, R, o) { return megaEmit(megaPlan(cx, cz, R, o)); }
// CITY BLOCK (build 159): 2-4 smaller superstructures round a plaza in one chunk, and SKY-BRIDGES between neighbours' tallest tiles: a 1.5 m
// deck at the LOWER of the two roofs (a floor slab of the taller one), L-routed, neon rails where it hangs in the air, and a 2 m doorway
// carved through every wall it enters. Climb one, cross, keep going up.
function cityBlock(cx, cz, R) {
  const T = MEGA.tile, Lc = MEGA.lvl, Q = [[-1, -1], [1, -1], [1, 1], [-1, 1]], plans = [];
  const k = 2 + Math.floor(R() * 3), start = Math.floor(R() * 4);
  for (let q = 0; q < k; q++) { const [sx, sz] = Q[(start + q) % 4], big = R() < .4;
    plans.push(megaPlan(cx + sx * 6.5 + between(R, -.5, .5), cz + sz * 6.5 + between(R, -.5, .5), R, big ? { box: 3, minT: 3, maxT: 6 } : { box: 2, minT: 2, maxT: 4, towerP: .6 })); }
  const tc = P => { const [a, b] = P.tall.split(',').map(Number); return [P.I0 + a * T + T / 2, P.K0 + b * T + T / 2, P.H.get(P.tall)]; };
  const skip = new Set(), deck = [], rails = []; let bridges = 0;
  for (let q = 0; q < plans.length; q++) { const A = plans[q], B = plans[(q + 1) % plans.length]; if (plans.length === 2 && q === 1) break; if (R() < .25) continue;
    const [ai, ak, ah] = tc(A), [bi, bk, bh] = tc(B), lv = Math.min(ah, bh); if (lv < 2) continue; const y = lv * Lc; bridges++;
    const path = []; for (let i = Math.min(ai, bi); i <= Math.max(ai, bi); i++) path.push([i, ak, 'x']); for (let kk = Math.min(ak, bk); kk <= Math.max(ak, bk); kk++) path.push([bi, kk, 'z']);
    for (const [i, kk, ax] of path) for (let w = -1; w <= 1; w++) { const I = ax === 'x' ? i : i + w, K = ax === 'x' ? kk + w : kk;
      deck.push([I, y, K]); for (let h = 1; h <= 4; h++) skip.add(I + ',' + (y + h) + ',' + K); }
    for (const [i, kk, ax] of path) for (const w of [-2, 2]) rails.push([ax === 'x' ? i : i + w, y + 1, ax === 'x' ? kk + w : kk]); }
  const out = plans.map(P => megaEmit(P, skip)), sid = newSid();
  for (const [I, y, K] of deck) if (!cells.has(key(I, y, K))) addCell(I, y, K, FAMCOL.pj0, sid, 'pj0');
  const deckSet = new Set(deck.map(d => d.join(',')));
  for (const [I, y, K] of rails) if (!deckSet.has(I + ',' + (y - 1) + ',' + K) && !cells.has(key(I, y - 1, K)) && !cells.has(key(I, y, K)) && !skip.has(I + ',' + y + ',' + K)) addCell(I, y, K, FAMCOL.pj9, sid, 'pj9'); // rails only where the deck hangs in the air
  let top = out[0].top; for (const o of out) if (o.top.y > top.y) top = o.top;
  return { n: out.reduce((a, o) => a + o.n, 0) + deck.length, top, tiles: out.length, pal: out.map(o => o.pal).join('+'), bridges };
}
const PIECES = {
  mTown(x, z, R) { megaBuild(x, z, R, { box: 2, minT: 2, maxT: 4, towerP: .2, style: R() < .5 ? 'brick' : 'plaster' }); }, // (build 161) generated, in the old styles
  mRuin(x, z, R) { megaBuild(x, z, R, { box: 2, minT: 2, maxT: 4, towerP: .5, style: 'ruin' }); },
  mWorks(x, z, R) { megaBuild(x, z, R, { box: 2, minT: 2, maxT: 4, towerP: .3, style: 'works' }); },
  house(x, z, R) { // plaster house with a stepped, overhanging tile roof
    const w = 4 + Math.floor(R() * 3), d = 4 + Math.floor(R() * 2), h = 3 + Math.floor(R() * 2) * .5;
    const x0 = x - w / 2, z0 = z - d / 2; const sid = newSid();
    buildBox(x0, 0, z0, w, h, d, plaster, { hollow: true, door: { w: 2, h: 4 }, windows: true, roof: false, sid });
    for (let s = 0; s < Math.ceil(d / 2) + 1; s++) buildBox(x0 - .5, h + s * .5, z0 - .5 + s * .5, w + 1, .5, Math.max(.5, d + 1 - s), roofTile, { sid });
  },
  tower(x, z, R) { buildBox(x - 1.75, 0, z - 1.75, 3.5, 8 + Math.floor(R() * 8), 3.5, pickOf(R, [concrete, brick, stone]), { hollow: true, windows: true }); },
  ruins(x, z, R) { // broken walls: every column its own height, gaps knocked out
    const sid = newSid(), len = 10 + Math.floor(R() * 6), alongX = R() < .5;
    for (let a = 0; a < len; a++) {
      const hgt = Math.max(0, Math.floor((3 + Math.sin(a * .7 + R() * 3) * 2 + R() * 2) / .5));
      if (R() < .12) continue;
      for (let j = 0; j < hgt; j++) for (let t = 0; t < 2; t++) {
        const i = g(x - len * .25) + (alongX ? a : t), k = g(z) + (alongX ? t : a - Math.floor(len / 2));
        addCell(i, j, k, stone(), sid);
      }
    }
    if (R() < .6) for (let c = 0; c < 6; c++) cellSphere(x + between(R, -3, 3), .25, z + between(R, -3, 3), .5, stone, sid); // rubble
  },
  ziggurat(x, z, R) { // a stepped sandstone pyramid: climb it, or blow the top off
    const sid = newSid(), base = 7 + Math.floor(R() * 2) * 1;
    for (let s = 0; s * 1 < base / 2; s++) buildBox(x - base / 2 + s, s, z - base / 2 + s, base - 2 * s, 1, base - 2 * s, sandstone, { sid });
  },
  watchtower(x, z, R) { // four stilts, a platform with rails, a little roof; a crate stair beside it
    const sid = newSid(), H = 4.5;
    for (const [dx, dz] of [[-1.5, -1.5], [1, -1.5], [-1.5, 1], [1, 1]]) buildBox(x + dx, 0, z + dz, .5, H, .5, wood, { sid });
    buildBox(x - 2, H, z - 2, 4, .5, 4, wood, { sid });
    for (let a = 0; a < 8; a++) for (const [i, k] of [[a, 0], [a, 7], [0, a], [7, a]]) if (a % 2 === 0) addCell(g(x - 2) + i, g(H) + 1, g(z - 2) + k, wood(0, 1), sid);
    for (const [dx, dz] of [[-2, -2], [1.5, -2], [-2, 1.5], [1.5, 1.5]]) buildBox(x + dx, H + .5, z + dz, .5, 2, .5, wood, { sid });
    buildBox(x - 2.5, H + 2.5, z - 2.5, 5, .5, 5, roofTile, { sid });
    buildBox(x + 2.5, 0, z - .5, 1, 1, 1, wood); buildBox(x + 2.5, 1, z - .5, 1, 1, 1, wood); buildBox(x + 3.5, 0, z - .5, 1, 1, 1, wood);
  },
  container(x, z, R) { // shipping containers, sometimes stacked; open at one end
    const n = 1 + (R() < .45 ? 1 : 0) + (R() < .2 ? 1 : 0);
    for (let s = 0; s < n; s++) {
      const col = pickOf(R, [0xb0402c, 0x2f5f8f, 0x3f7a45, 0xd08a2a, 0x6f6f72]);
      const rot = R() < .5, ox = between(R, -.5, .5) * s;
      if (rot) buildBox(x - 1.25 + ox, s * 2.5, z - 3, 2.5, 2.5, 6, containerCol(col), { hollow: true, door: { w: 4, h: 4 } });
      else buildBox(x - 3 + ox, s * 2.5, z - 1.25, 6, 2.5, 2.5, containerCol(col), { hollow: true });
    }
  },
  watertank(x, z, R) { // a tank on legs: shoot a leg and it comes down
    const sid = newSid(), H = 4;
    for (const [dx, dz] of [[-1.5, -1.5], [1, -1.5], [-1.5, 1], [1, 1]]) buildBox(x + dx, 0, z + dz, .5, H, .5, steelC, { sid });
    const I0 = g(x - 2), K0 = g(z - 2);
    for (let j = 0; j < 6; j++) for (let i = 0; i < 8; i++) for (let k = 0; k < 8; k++) {
      const dx = i - 3.5, dk = k - 3.5, r = Math.hypot(dx, dk);
      if (r > 3.9 || (r < 2.9 && j > 0 && j < 5)) continue;
      addCell(I0 + i, g(H) + j, K0 + k, j === 5 ? steelC() : rust(), sid);
    }
  },
  tree(x, z, R) {
    const sid = newSid(), th = 2 + Math.floor(R() * 3) * .5, r = 1.3 + R() * .9;
    buildBox(x - .25, 0, z - .25, .5, th + r * .6, .5, bark, { sid });
    cellSphere(x, th + r * .7, z, r, leaf, sid, .85);
    if (R() < .5) cellSphere(x + between(R, -.8, .8), th + r * 1.35, z + between(R, -.8, .8), r * .6, leaf, sid);
  },
  grove(x, z, R) { for (let t = 0; t < 3; t++) PIECES.tree(x + between(R, -2.5, 2.5), z + between(R, -2.5, 2.5), R); },
  sandbags(x, z, R) { // a curved low wall to hide behind
    const sid = newSid(), r = 2.5 + R() * 1.5, a0 = R() * 6.28;
    for (let a = 0; a < 2.4; a += .12) for (let j = 0; j < 2; j++) addCell(g(x + Math.cos(a0 + a) * r), j, g(z + Math.sin(a0 + a) * r), sandbag(), sid);
  },
  fence(x, z, R) {
    const sid = newSid(), along = R() < .5, len = 12 + Math.floor(R() * 6);
    for (let a = 0; a < len; a++) { const i = along ? g(x - len / 4) + a : g(x), k = along ? g(z) : g(z - len / 4) + a;
      if (a % 4 === 0) { for (let j = 0; j < 3; j++) addCell(i, j, k, wood(0, 0), sid); } else addCell(i, 1, k, wood(0, 1), sid); }
  },
  statue(x, z, R) { // an obelisk on a plinth
    const sid = newSid(); buildBox(x - 1, 0, z - 1, 2, 1, 2, stone, { sid }); buildBox(x - .5, 1, z - .5, 1, 5 + Math.floor(R() * 4), 1, sandstone, { sid });
    buildBox(x - .75, 1, z - .75, 1.5, .5, 1.5, stone, { sid });
  },
  rocks(x, z, R) { // UNBREAKABLE boulders: cover and steps that stay
    const n = 2 + Math.floor(R() * 3);
    for (let r = 0; r < n; r++) { const s = between(R, 1.2, 3), h = between(R, .8, 2.6);
      addStatic(x + between(R, -2.5, 2.5), h / 2, z + between(R, -2.5, 2.5), s, h, s * between(R, .7, 1.3), pickOf(R, [0x9a958c, 0xa8a296, 0x8f8a82]), 'rock'); }
  },
  parkour(x, z, R) { // unbreakable pillars climbing to a jetpack
    let h = 1, px = x - 3, pz = z - 3;
    for (let s = 0; s < 4; s++) { addStatic(px, h / 2, pz, 1.8, h, 1.8, 0xa59f92); px += between(R, 1.6, 2.6); pz += between(R, 1.2, 2.2); h += between(R, 1.1, 1.7); }
    addStatic(px, h / 2, pz, 3, h, 3, 0x9a9488);
    addJetPickup(px, pz);
  },
  crates(x, z, R) { const n = 2 + Math.floor(R() * 4); for (let c = 0; c < n; c++) { const cx = x + between(R, -2, 2), cz = z + between(R, -2, 2), st = 1 + Math.floor(R() * 3); for (let s = 0; s < st; s++) buildBox(cx, s, cz, 1, 1, 1, wood); } },
};
const THEMES = {
  town:       { floor: 'paving',  big: ['mTown', 'mTown', 'house', 'tower'], small: ['tree', 'fence', 'crates', 'statue'], barrels: 4 },
  ruins:      { floor: 'sand',    big: ['mRuin', 'mRuin', 'ziggurat', 'ruins'], small: ['statue', 'rocks', 'ruins', 'sandbags'], barrels: 2 },
  forest:     { floor: 'moss',    big: ['grove', 'watchtower'], small: ['tree', 'tree', 'rocks', 'grove'], barrels: 1 },
  industrial: { floor: 'asphalt', big: ['mWorks', 'mWorks', 'container', 'watertank'], small: ['crates', 'sandbags', 'container'], barrels: 8 },
  outpost:    { floor: 'dirt',    big: ['watchtower', 'parkour'], small: ['sandbags', 'rocks', 'crates', 'fence'], barrels: 4 },
  // (build 158) the MEGA themes: a generated superstructure in the middle of the chunk (megaBuild), small pieces round it
  megablock:  { floor: 'asphalt', mega: 1, big: [], small: ['crates', 'container', 'sandbags'], barrels: 3 },
  megaport:   { floor: 'paving',  mega: 1, big: [], small: ['crates', 'fence', 'statue'], barrels: 2 },
  megaplex:   { floor: 'asphalt', mega: 1, big: [], small: ['crates', 'container'], barrels: 4 },
};
// ---------------- MATERIALISE: a new chunk does not pop. Every block falls into place from APPEAR.height, staggered lowest-first with
// a little randomness (so a house assembles course by course), boulders / barrels / pickups drop after, the ground patch spreads out.
// Collision is final from the first frame (he is never near a chunk when it appears).
// staggered (his, build 34: "so it doesn't look so uniform"): each STRUCTURE starts at its own moment, and every block gets its own
// drop height, fall time, delay and tumble; still roughly bottom-up within a structure
const APPEAR = { hMin: 7, hMax: 26, fMin: .35, fMax: 1.05, perCourse: .03, jitter: 1.1, perStruct: 1.4, spin: 5, props: .9 };
const appearing = [];
const hash01 = k => { const x = Math.sin(k * 12.9898) * 43758.5453; return x - Math.floor(x); };
function appearStep(ch, dt) {
  ch.appear += dt; const T = ch.appear; let done = true;
  const fallOf = (d, fall = .55, h = 14) => { const u = clamp((T - d) / fall, 0, 1); if (u < 1) done = false; return { u, off: h * (1 - u) * (1 - u) }; };
  for (const K of ch.keys) {
    const c = cells.get(K); if (!c) continue;
    const r1 = hash01(K % 100003), r2 = hash01((K % 99991) + 7.3), r3 = hash01((K % 99989) + 19.1), rs = hash01(c.sid * 3.7 + .5);
    const delay = rs * APPEAR.perStruct + c.j * APPEAR.perCourse + r1 * APPEAR.jitter;
    const fall = APPEAR.fMin + r2 * (APPEAR.fMax - APPEAR.fMin), h = APPEAR.hMin + r3 * (APPEAR.hMax - APPEAR.hMin);
    const { u, off } = fallOf(delay, fall, h);
    const sp = (1 - u) * APPEAR.spin * (r1 - .5), sc = .3 + .7 * u;
    _q.setFromEuler(_e.set(sp, sp * (r2 - .5) * 2, sp * (r3 - .5) * 2));
    _m.compose(_v.set((c.i + .5) * CELL, (c.j + .5) * CELL + off, (c.k + .5) * CELL), _q, _s.set(sc, sc, sc));
    if (c.idx >= 0) c.m.setMatrixAt(c.idx, _m);
  }
  const tProps = APPEAR.props;
  ch.statics.forEach((b, i) => { if (b.y0 === undefined) b.y0 = b.m.position.y; b.m.position.y = b.y0 + fallOf(tProps + hash01(i + 3.1) * 1.2, .5 + hash01(i + 9.7) * .5, 12 + hash01(i) * 10).off; });
  ch.barrels.forEach((b, i) => { if (b.y0 === undefined) b.y0 = b.pos.y; b.pos.y = b.y0 + fallOf(tProps + .3 + hash01(i + 5.5) * 1.4, .4 + hash01(i + 2.2) * .5, 10 + hash01(i + 8) * 12).off; });
  for (const J of ch.pickups) { J.m.visible = fallOf(tProps + 1.6).u >= 1 && J.taken < 0; }
  for (const m of ch.decor) m.scale.setScalar(Math.max(.001, clamp(T / .6, 0, 1)));
  cellsDirty();
  return done;
}
function updateAppear(dt) { for (let i = appearing.length - 1; i >= 0; i--) { const ch = appearing[i], done = appearStep(ch, dt); if (done || !chunks.has(ch.cx + ',' + ch.cz)) { if (done) { cullKeys(ch.keys); cellsDirty(); } appearing.splice(i, 1); } } }

function genChunk(cx, cz) {
  const R = rng(cx, cz), cs = CH.size, x0 = cx * cs - cs / 2, z0 = cz * cs - cs / 2;
  const ch = { cx, cz, keys: [], sids: [], statics: [], barrels: [], pickups: [], decor: [], golems: [], lamps: [], crystals: [] };
  chunks.set(cx + ',' + cz, ch);
  CUR = ch; recording = true;
  const themeName = pickOf(R, Object.keys(THEMES)), T = THEMES[themeName];
  groundPatch(cx * cs, cz * cs, cs * between(R, .7, .95), cs * between(R, .7, .95), PATCH[T.floor], R);
  ch.theme = themeName;
  ch.streets = streetGrid(cx, cz);
  // (build 163) streets round the chunk: its slots pull in so nothing (barrels, lamps, golems, pieces) sits on a road or a junction
  const stOn = ch.streets || cityAt(cx, cz) || cityAt(cx + 1, cz) || cityAt(cx, cz + 1) || cityAt(cx - 1, cz) || cityAt(cx, cz - 1), S0 = stOn ? 6.5 : 4, SP = stOn ? 6.33 : 8; // (build 160) the neon avenue grid round city chunks
  // a 4x4 grid of 8 m slots; a few stay empty so there is room to run and fight
  const slots = []; for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) slots.push([a, b]);
  for (let i = slots.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [slots[i], slots[j]] = [slots[j], slots[i]]; }
  let n = 5 + Math.floor(R() * 4);
  if (T.mega || R() < .3) { // (build 158) a generated SUPERSTRUCTURE: in the middle for the mega themes, else a smaller satellite in a corner
    const sat = stOn ? [10.5, 21.5] : [8, 24], mx = T.mega ? cx * cs + between(R, -2, 2) : x0 + (R() < .5 ? sat[0] : sat[1]), mz = T.mega ? cz * cs + between(R, -2, 2) : z0 + (R() < .5 ? sat[0] : sat[1]);
    const M = T.mega ? cityBlock(mx, mz, R) : megaBuild(mx, mz, R, { box: 3, maxT: 6 }); ch.mega = M;
    if (R() < .35) addJetPickup(M.top.x, M.top.z); // a reward on the roof
    const reach = T.mega ? 15 : 7, free = slots.filter(([a, b]) => !(Math.abs(x0 + S0 + a * SP - mx) < reach && Math.abs(z0 + S0 + b * SP - mz) < reach));
    if (!free.length) free.push([0, 0]);
    slots.length = 0; for (let q = 0; q < 16; q++) slots.push(free[q % free.length]); // (the later picks index 0..15: the free slots, cycled)
    n = Math.min(n, T.mega ? 3 : 4, free.length); }
  for (let s = 0; s < n; s++) {
    const [a, b] = slots[s], x = x0 + S0 + a * SP + between(R, -1, 1), z = z0 + S0 + b * SP + between(R, -1, 1);
    const big = s < 2 && T.big.length; PIECES[big ? pickOf(R, T.big) : pickOf(R, T.small)](x, z, R);
  }
  for (let b = 0; b < T.barrels; b++) { const [a, c] = slots[n + (b % (16 - n))] || slots[15]; addBarrel(x0 + S0 + a * SP + between(R, -3, 3), z0 + S0 + c * SP + between(R, -3, 3)); }
  if (R() < .15) { const [a, c] = slots[15]; addJetPickup(x0 + S0 + a * SP, z0 + S0 + c * SP); }
  if (themeName === 'ruins' || themeName === 'forest' || R() < .25) { const [a, c] = slots[(n + 10) % 16]; addCrystals(x0 + S0 + a * SP - 2, z0 + S0 + c * SP - 2); }
  for (let l = 0; l < (themeName === 'town' || themeName === 'outpost' ? 3 : 1); l++) { const [a, c] = slots[(n + 7 + l) % 16]; addLamp(x0 + S0 + a * SP + 3, z0 + S0 + c * SP + 3); }
  const ng = 2 + Math.floor(R() * 3); for (let g2 = 0; g2 < ng; g2++) { const [a, c] = slots[(n + 3 + g2) % 16]; if (quietAt(x0 + S0 + a * SP, z0 + S0 + c * SP)) continue; addGolem(x0 + S0 + a * SP + between(R, -2, 2), z0 + S0 + c * SP + between(R, -2, 2), 1.2 + g2 * .4); }
  if (T.mega ? R() < .8 : R() < .35) { const [a, c] = slots[(n + 5) % 16]; skyRoute(x0 + S0 + a * SP, z0 + S0 + c * SP, R); } // (build 165) a SKY ROUTE of jet platforms
  recording = false; CUR = null;
  ch.appear = 0; appearing.push(ch); appearStep(ch, 0); // it builds itself in: blocks drop from the sky, props after
  cellsDirty();
}

// connectivity: after a blast, every cell of a touched structure that cannot reach an anchored cell falls
// COLLAPSE (build 95, his: "you blow them up, they fall, but pieces are still floating in the air"): support was checked only inside the
// structure that was hit, so anything RESTING ON another structure (a crate on a crate, the outpost's glass tower on its roof) hung in the
// air when what held it went. Now the check floods every block TOUCHING the hit area, whatever structure it belongs to, from the hit
// structures' blocks and the neighbours of every block removed since the last check (REMOVED); what no longer reaches the ground falls.
function collapse(sids) {
  const seeds = [];
  for (const sid of sids) { const set = structs.get(sid); if (set) for (const K of set) { const c = cells.get(K); if (c) seeds.push(c); } }
  for (const [i, j, k] of REMOVED) for (const [a, b, d] of NB6) { const n = cells.get(key(i + a, j + b, k + d)); if (n) seeds.push(n); }
  REMOVED.length = 0;
  const region = new Set(), stack = [];
  for (const c of seeds) if (!region.has(c.K)) { region.add(c.K); stack.push(c); }
  while (stack.length && region.size < 30000) { const c = stack.pop();
    for (const [a, b, d] of NB6) { const K = key(c.i + a, c.j + b, c.k + d); if (region.has(K)) continue; const n = cells.get(K); if (n) { region.add(K); stack.push(n); } } }
  const held = new Set();
  for (const K of region) { const c = cells.get(K); if (c.anchored) { held.add(K); stack.push(c); } }
  while (stack.length) { const c = stack.pop();
    for (const [a, b, d] of NB6) { const K = key(c.i + a, c.j + b, c.k + d); if (held.has(K) || !region.has(K)) continue; held.add(K); stack.push(cells.get(K)); } }
  const drift = new Map();
  for (const K of region) { if (held.has(K)) continue; const c = cells.get(K); if (!c) continue;
    let dv = drift.get(c.sid); if (!dv) drift.set(c.sid, dv = new THREE.Vector3(rand(-1, 1), 0, rand(-1, 1)));   // a loose block falls as debris that keeps its structure's shared drift + a little spin
    _c.setHex(c.color);
    spawnDebris((c.i + .5) * CELL, (c.j + .5) * CELL, (c.k + .5) * CELL, dv.x + rand(-.4, .4), rand(-.5, .5), dv.z + rand(-.4, .4), _c.getHex(), CELL * .98, rand(5, 8), .6, c.fam);
    removeCell(c); }
  REMOVED.length = 0;
}

function markHit(sids) { for (const sid of sids) { SIDHIT.set(sid, clock); rebuildQ.delete(sid); } }
const rainMesh = new THREE.InstancedMesh(cellGeo, cellMat, 600);
rainMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(600 * 3), 3);
rainMesh.castShadow = true; rainMesh.frustumCulled = false; rainMesh.count = 0; rainMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
scene.add(rainMesh);
let rebAcc = 0;
function updateRebuild(dt) {
  clock += dt; for (const f in FAMDEB) FAMDEB[f].userData.rn = 0;
  // start / feed the queues
  for (const [sid, t] of SIDHIT) {
    if (clock - t < REB.delay) continue;
    let q = rebuildQ.get(sid);
    if (!q) {
      q = []; for (const o of ORIG.values()) if (o.sid === sid && !cells.has(o.K) && !inFlight.has(o.K)) q.push(o);
      q.sort((a, b) => a.j - b.j || Math.random() - .5);
      if (!q.length) { SIDHIT.delete(sid); continue; }
      rebuildQ.set(sid, q);
    }
  }
  rebAcc += dt * REB.rate;
  while (rebAcc >= 1 && rebuildQ.size && rain.length < 600) {
    rebAcc -= 1;
    for (const [sid, q] of rebuildQ) {
      const o = q.shift();
      if (!q.length) rebuildQ.delete(sid);
      if (o && !cells.has(o.K) && !inFlight.has(o.K)) { inFlight.add(o.K); rain.push({ c: o, t: 0, spin: rand(-1, 1) }); }
      break;
    }
  }
  if (!rebuildQ.size) rebAcc = 0;
  // fall + land
  let n = 0, landed = false;
  for (let r = rain.length - 1; r >= 0; r--) {
    const R = rain[r]; R.t += dt; const c = R.c;
    if (!ORIG.has(c.K)) { rain.splice(r, 1); inFlight.delete(c.K); continue; } // its chunk unloaded
    const x = (c.i + .5) * CELL, y = (c.j + .5) * CELL, z = (c.k + .5) * CELL;
    if (R.t >= REB.fall) {
      // never drop a brick into him: it hovers until he steps out of its slot
      const P = player;
      const inMe = x + CELL / 2 > P.pos.x - HALF && x - CELL / 2 < P.pos.x + HALF && z + CELL / 2 > P.pos.z - HALF && z - CELL / 2 < P.pos.z + HALF && y + CELL / 2 > P.pos.y && y - CELL / 2 < P.pos.y + HEIGHT;
      if (!inMe) {
        addCell(c.i, c.j, c.k, c.color, c.sid, c.fam); inFlight.delete(c.K); rain.splice(r, 1); landed = true;
        if (Math.random() < .25) puff(new THREE.Vector3(x, y - CELL * .4, z), new THREE.Vector3(rand(-1, 1), .3, rand(-1, 1)), .6, .2, .7, 0xcfc4b0, 0x9a907f, false, .4, 2);
        if (Math.random() < .12) sfxTick();
        continue;
      }
      R.t = REB.fall;
    }
    const f = R.t / REB.fall, yy = y + REB.height * (1 - f * f);
    _q.setFromEuler(_e.set(0, R.spin * (1 - f) * 3, R.spin * (1 - f) * 2));
    const F = famDeb(c.fam); if (F) { const k = F.userData.rn; if (k < 200) { _m.compose(_v.set(x, yy, z), _q, _s.setScalar(F.userData.k === 1 ? CELL * .985 : 1)); F.setMatrixAt(k, _m); F.userData.rn++; } continue; }
    _m.compose(_v.set(x, yy, z), _q, _s.set(1, 1, 1)); rainMesh.setMatrixAt(n, _m);
    _c.setHex(c.color); rainMesh.setColorAt(n, _c); n++;
  }
  rainMesh.count = n; rainMesh.instanceMatrix.needsUpdate = true; if (rainMesh.instanceColor) rainMesh.instanceColor.needsUpdate = true;
  if (landed) { cellsDirty(); }
}

// ---------------------------------------------------------------- debris
const MAXDEB = 1400;
const debMat = new THREE.MeshStandardMaterial({ roughness: .9 });
const debMesh = new THREE.InstancedMesh(bevTag(new THREE.BoxGeometry(1, 1, 1)), debMat, MAXDEB);
debMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAXDEB * 3), 3);
debMesh.castShadow = true; debMesh.receiveShadow = true; debMesh.frustumCulled = false; debMesh.count = 0;
debMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
scene.add(debMesh);
const debris = []; // ring of live pieces
let debHead = 0;
// (build 115, his: "the bricks are normal when I shoot them but when they fall they turn into plain grey cubes") debris and the rebuild rain from a
// KIT / neon block draw with THAT family's own painted material (FAMDEB, one instanced mesh per family, made on first use) -- not the flat-colour one
const FAMDEB = {};
function famDeb(fam) { if (!fam || fam === 'base') return null; if (FAMDEB[fam]) return FAMDEB[fam]; const src = famMesh(fam); if (!src) return null;
  const m = new THREE.InstancedMesh(fam.startsWith('crate') ? src.geometry : bevTag(new THREE.BoxGeometry(1, 1, 1)), src.material, 400); m.count = 0; m.castShadow = true; m.frustumCulled = false;
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(400 * 3).fill(1), 3); m.userData.n = 0; m.userData.k = fam.startsWith('crate') ? 1 / (CELL * .985) : 1; scene.add(m); return FAMDEB[fam] = m; }
function spawnDebris(x, y, z, vx, vy, vz, color, size, life, spin = 6, fam = null) {
  const d = { p: new THREE.Vector3(x, y, z), v: new THREE.Vector3(vx, vy, vz), q: new THREE.Quaternion(),
    w: new THREE.Vector3(rand(-spin, spin), rand(-spin, spin), rand(-spin, spin)), size, life, age: 0, color, rest: false, fm: famDeb(fam) };
  if (debris.length < MAXDEB) debris.push(d); else { const old = debris[debHead]; if (old && old.piled) pileAdd(old, -1); debris[debHead] = d; debHead = (debHead + 1) % MAXDEB; }
}
const _e = new THREE.Euler(), _dq = new THREE.Quaternion();
function groundUnder(x, z, y) { // highest solid top at or below y (static boxes + ground)
  let top = 0;
  for (const b of STATIC) if (x > b.min.x && x < b.max.x && z > b.min.z && z < b.max.z && b.max.y <= y + .3) top = Math.max(top, b.max.y);
  return top;
}
// RUBBLE THAT PILES (his, build 66: "when this building falls all of the cubes go through each other"): no rigid bodies -- two cheap rules.
// 1. a HEIGHT MAP of rubble on a PILE.cell grid: a piece that comes to rest sits on what is already there and raises the columns under it
//    (by its footprint), so a collapse heaps into a mound; when it fades it gives the height back.
// 2. in the air, pieces in the same PILE.hash cell are PUSHED APART (a spatial hash: only neighbours are tested) so a falling wall tumbles
//    as separate blocks, not one overlapping mass.
const PILE = { cell: .25, hash: .6, fill: .8 }, pileH = new Map();
const pk = (i, k) => i * 73856093 ^ k * 19349663;
function pileAt(x, z, s) { const r = Math.max(0, Math.floor(s / 2 / PILE.cell)), i0 = Math.floor(x / PILE.cell), k0 = Math.floor(z / PILE.cell); let h = 0;
  for (let i = i0 - r; i <= i0 + r; i++) for (let k = k0 - r; k <= k0 + r; k++) h = Math.max(h, pileH.get(pk(i, k)) || 0); return h; }
function pileAdd(d, sign) { const r = Math.max(0, Math.floor(d.size / 2 / PILE.cell)), i0 = Math.floor(d.p.x / PILE.cell), k0 = Math.floor(d.p.z / PILE.cell);
  for (let i = i0 - r; i <= i0 + r; i++) for (let k = k0 - r; k <= k0 + r; k++) { const K = pk(i, k), v = Math.max(0, (pileH.get(K) || 0) + sign * d.size * PILE.fill); if (v > 1e-3) pileH.set(K, v); else pileH.delete(K); } }
const _hash = new Map();
function debrisPush() {
  _hash.clear(); const H = PILE.hash;
  for (const d of debris) if (d && !d.rest) { const K = pk(Math.floor(d.p.x / H), Math.floor(d.p.z / H)) ^ Math.floor(d.p.y / H) * 83492791; let a = _hash.get(K); if (!a) _hash.set(K, a = []); a.push(d); }
  for (const a of _hash.values()) for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) {
    const A = a[i], B = a[j]; _v.subVectors(B.p, A.p); const want = (A.size + B.size) * .48, d2 = _v.lengthSq();
    if (d2 >= want * want) continue; const dd = Math.sqrt(d2) || 1e-3; if (d2 < 1e-6) _v.set(rand(-1, 1), rand(0, 1), rand(-1, 1)).normalize(); else _v.divideScalar(dd);
    const push = (want - dd) * .5; A.p.addScaledVector(_v, -push); B.p.addScaledVector(_v, push);
    const rel = (B.v.x - A.v.x) * _v.x + (B.v.y - A.v.y) * _v.y + (B.v.z - A.v.z) * _v.z; if (rel < 0) { A.v.addScaledVector(_v, rel * .5); B.v.addScaledVector(_v, -rel * .5); }
  }
}
function updateDebris(dt) {
  let n = 0;
  debrisPush();
  for (const f in FAMDEB) FAMDEB[f].userData.n = FAMDEB[f].userData.rn || 0; // (the rain already filled the front of each family mesh this frame)
  for (let idx = 0; idx < debris.length; idx++) {
    const d = debris[idx]; if (!d) continue;
    d.age += dt;
    if (d.age > d.life) { if (d.piled) pileAdd(d, -1); debris[idx] = null; continue; }
    if (!d.rest) {
      d.v.y -= 24 * dt;
      d.p.addScaledVector(d.v, dt);
      const base = floorBelow(d.p.x, d.p.z, d.p.y + d.size), floor = base + pileAt(d.p.x, d.p.z, d.size) + d.size * .5;
      if (d.p.y < floor) {
        d.p.y = floor;
        if (Math.abs(d.v.y) < 2.2) { d.v.set(0, 0, 0); d.w.multiplyScalar(0); d.rest = true; if (d.size > .12) { pileAdd(d, 1); d.piled = true; } }
        else { d.v.y *= -.32; d.v.x *= .6; d.v.z *= .6; d.w.multiplyScalar(.6); }
      }
      _dq.setFromEuler(_e.set(d.w.x * dt, d.w.y * dt, d.w.z * dt)); d.q.premultiply(_dq);
    }
    const fade = Math.min(1, (d.life - d.age) / .6);
    _s.setScalar(d.size * fade);
    if (d.fm) { const F = d.fm, k = F.userData.n; if (k < 400) { _s.multiplyScalar(F.userData.k); _m.compose(d.p, d.q, _s); F.setMatrixAt(k, _m); F.userData.n++; } continue; }
    _m.compose(d.p, d.q, _s); debMesh.setMatrixAt(n, _m);
    _c.setHex(d.color); debMesh.setColorAt(n, _c); n++;
  }
  // compact nulls occasionally
  if (debris.length > 64 && n < debris.length * .5) { const live = debris.filter(Boolean); debris.length = 0; debris.push(...live); debHead = 0; }
  debMesh.count = n;
  debMesh.instanceMatrix.needsUpdate = true; if (debMesh.instanceColor) debMesh.instanceColor.needsUpdate = true;
  for (const f in FAMDEB) { const F = FAMDEB[f]; F.count = F.userData.n; F.instanceMatrix.needsUpdate = true; }
}

// ---------------------------------------------------------------- particles (fire, smoke, sparks) -- one pool of sprites
const puffTex = canvasTex(64, 64, (g2, w, h) => {
  const gr = g2.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.45, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g2.fillStyle = gr; g2.fillRect(0, 0, w, h);
  for (let i = 0; i < 40; i++) { g2.fillStyle = `rgba(0,0,0,${rand(.03, .12)})`; g2.beginPath(); g2.arc(rand(10, 54), rand(10, 54), rand(2, 7), 0, 7); g2.fill(); }
});
const PARTS = [];
for (let i = 0; i < 340; i++) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, transparent: true, depthWrite: false, fog: true }));
  s.visible = false; scene.add(s);
  PARTS.push({ s, v: new THREE.Vector3(), age: 0, life: 1, s0: 1, s1: 2, c0: new THREE.Color(), c1: new THREE.Color(), a: 1, drag: 1, rise: 0, live: false });
}
let partHead = 0;
function puff(p, v, life, s0, s1, c0, c1, add, a = 1, drag = 2, rise = 0) {
  const P = PARTS[partHead]; partHead = (partHead + 1) % PARTS.length;
  P.s.position.copy(p); P.v.copy(v); P.age = 0; P.life = life; P.s0 = s0; P.s1 = s1; P.c0.setHex(c0); P.c1.setHex(c1);
  P.a = a; P.drag = drag; P.rise = rise; P.live = true; P.s.visible = true;
  P.s.material.blending = add ? THREE.AdditiveBlending : THREE.NormalBlending;
  P.s.material.rotation = rand(0, 6.28);
}
function updateParts(dt) {
  for (const P of PARTS) {
    if (!P.live) continue;
    P.age += dt; const t = P.age / P.life;
    if (t >= 1) { P.live = false; P.s.visible = false; continue; }
    P.v.multiplyScalar(Math.exp(-P.drag * dt)); P.v.y += P.rise * dt;
    P.s.position.addScaledVector(P.v, dt);
    const sc = P.s0 + (P.s1 - P.s0) * Math.sqrt(t); P.s.scale.setScalar(sc);
    P.s.material.color.copy(P.c0).lerp(P.c1, Math.min(1, t * 1.6));
    P.s.material.opacity = P.a * (1 - t) * Math.min(1, t * 12 + .3);
  }
}

// blast light + ground scorch ring
const flash = new THREE.PointLight(0xffa040, 0, 18, 1.6); scene.add(flash);
let shake = 0;

// ---------------------------------------------------------------- explosions
// GROUND FX (his, build 132: "the bazooka, the robot slam, shooting down at the ground all make this yellow 2-D ring... they should all be
// different custom particle / plasma effects, some subtle, some literal plasma rings"): the flat ring is GONE. Each kind of impact writes
// its own ground mark out of particles, skimming along the ground under it:
//   blast  -- rockets, barrels, grenades: a low skirt of fire licking outward, a dark smoke roll behind it, embers skittering
//   plasma -- plasma orbs: a violet / cyan plasma ripple in two waves
//   pop    -- bomblets: a small ring of coloured sparks
//   vortex -- the vortex: a swirl of violet wisps spiralling outward
//   robot  -- the robot's leap / death: a heavy dust WALL rolling out, rock chunks, hot orange sparks, a second slower dust wave
//   land   -- her hard landing: a soft dust skirt, scaled by the fall
// (her height SLAM has its own plasma burst in slamImpact.) Only when the blast is near the ground.
function groundFx(p, kind, power = 1, R = 2.3) {
  const gy = groundUnder(p.x, p.z, p.y + .5); if (p.y - gy > R + 1) return;
  const g = new THREE.Vector3(p.x, gy + .15, p.z), V = (a, sp, up) => new THREE.Vector3(Math.sin(a) * sp, up, Math.cos(a) * sp);
  if (kind === 'blast') {
    const n = Math.round(12 + power * 6); for (let q = 0; q < n; q++) { const a = q / n * 6.283 + rand(-.15, .15); puff(g, V(a, rand(6, 10) * (.6 + R * .15), rand(0, .6)), rand(.3, .5), .4, R * .55, 0xffe0a0, 0xff3a08, true, .9, 3.2); }
    for (let q = 0; q < n; q++) { const a = rand(0, 6.283); puff(g, V(a, rand(3, 6) * (.6 + R * .15), rand(.2, .8)), rand(1, 1.8), R * .3, R * .8, 0x4a423c, 0x262422, false, .55, 2, .5); }
    for (let q = 0; q < 10; q++) { const a = rand(0, 6.283); puff(g, V(a, rand(8, 14), rand(1, 3)), rand(.4, .7), .1, .03, 0xffd890, 0xff5010, true, 1, 1, -16); }
  } else if (kind === 'plasma') {
    for (const [n, sp, c1, life] of [[22, 10, 0xb060ff, .45], [16, 5.5, 0x40e8ff, .7]]) for (let q = 0; q < n; q++) { const a = q / n * 6.283 + rand(-.06, .06); puff(g, V(a, sp * rand(.9, 1.1) * (.7 + R * .12), rand(0, .5)), life, .45, 1.3, 0xf0e8ff, c1, true, .9, 2.4); }
  } else if (kind === 'pop') {
    const c = pickOf(Math.random, [0xff60c0, 0x60f0ff, 0xfff060, 0x80ff80]); for (let q = 0; q < 14; q++) { const a = q / 14 * 6.283; puff(g, V(a, rand(5, 7), rand(.5, 1.5)), rand(.3, .45), .18, .05, 0xffffff, c, true, 1, 2, -6); }
  } else if (kind === 'vortex') {
    for (let q = 0; q < 26; q++) { const a = q / 26 * 6.283, sp = rand(3, 6); const v = new THREE.Vector3(Math.sin(a) * sp + Math.cos(a) * sp * 1.3, rand(.2, 1), Math.cos(a) * sp - Math.sin(a) * sp * 1.3); puff(g, v, rand(.6, 1), .3, 1.1, 0xe8d0ff, 0x7040ff, true, .85, 1.6); }
  } else if (kind === 'robot') {
    for (const [n, sp, life, s1] of [[22, 9, .9, 2.4], [16, 4.5, 1.4, 3]]) for (let q = 0; q < n; q++) { const a = q / n * 6.283 + rand(-.1, .1); puff(g, V(a, sp * rand(.85, 1.15), rand(.5, 2)), life * rand(.85, 1.2), .6, s1, 0xd0c2a8, 0x7a6e60, false, .7, 2.2, .4); }
    for (let q = 0; q < 16; q++) { const a = rand(0, 6.283); puff(g, V(a, rand(9, 16), rand(2, 6)), rand(.3, .6), .14, .04, 0xfff0c0, 0xff6a10, true, 1, 1, -18); }
    for (let q = 0; q < 12; q++) { const a = rand(0, 6.283), sp = rand(3, 7); spawnDebris(g.x, g.y, g.z, Math.sin(a) * sp, rand(5, 10), Math.cos(a) * sp, jitter(0x5f4a30, .1), rand(.15, .32), rand(1.5, 3), 12); }
  } else if (kind === 'land') {
    const n = Math.round(8 + power * 10); for (let q = 0; q < n; q++) { const a = q / n * 6.283 + rand(-.2, .2); puff(g, V(a, rand(3, 5) * (.6 + power * .6), rand(.1, .5)), rand(.45, .7), .2, .6 + power * .5, 0xcfc4b0, 0x8a8174, false, .5, 3); }
  }
}
function explode(p, R = 2.3, power = 1, launch = 1, knock = false, snd = 'boom', fx = null) {
  for (const SP of [...skyPads]) if (!SP.broken && SP.g.position.distanceTo(p) < R + SKYP.r) padHurt(SP, 3); // (build 171) a blast breaks pads
  // fireball + smoke + sparks
  for (let i = 0; i < 16; i++) puff(p, new THREE.Vector3(rand(-1, 1), rand(-.3, 1.2), rand(-1, 1)).multiplyScalar(rand(2, 6) * power), rand(.35, .6), .8 * R * .5, R * 1.3, 0xffe9a0, 0xff4a10, true, 1, 3.5);
  for (let i = 0; i < 14; i++) puff(p, new THREE.Vector3(rand(-1, 1), rand(0, 1.4), rand(-1, 1)).multiplyScalar(rand(1, 4) * power), rand(1.4, 2.6), R * .5, R * 1.8, 0x5a5048, 0x2c2a28, false, .75, 1.6, 1.2);
  for (let i = 0; i < 18; i++) puff(p, new THREE.Vector3(rand(-1, 1), rand(.2, 1.5), rand(-1, 1)).multiplyScalar(rand(8, 16)), rand(.25, .5), .18, .05, 0xffffd0, 0xff8020, true, 1, 1.5, -12);
  flash.color.setHex(0xffa040); flash.position.copy(p).y += .6; flash.intensity = 60 * power;
  groundFx(p, fx || (snd === 'plasma' ? 'plasma' : snd === 'pop' ? 'pop' : 'blast'), power, R);
  const dCam = player.pos.distanceTo(p); shake = Math.max(shake, clamp(1.1 - dCam / 25, .15, 1) * power);
  { const v = clamp(1.15 - dCam / 45, .2, 1) * Math.min(1.2, power); // the recorded blast by kind (plasma / zap / pop), the synth only until it decodes
    if (!sfxSet(snd, .9 * v, snd === 'pop' ? 1.2 : .9, snd === 'pop' ? 1.5 : 1.08)) sfxBoom(power, dCam); else if (snd === 'boom' && power > 1) sfxBoom(power * .5, dCam); }

  // carve the voxels
  const touched = new Set(); let spawned = 0;
  const r1 = R + CELL, i0 = Math.floor((p.x - r1) / CELL), i1 = Math.floor((p.x + r1) / CELL);
  const j0 = Math.max(0, Math.floor((p.y - r1) / CELL)), j1 = Math.floor((p.y + r1) / CELL);
  const k0 = Math.floor((p.z - r1) / CELL), k1 = Math.floor((p.z + r1) / CELL);
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (let k = k0; k <= k1; k++) {
    const c = cells.get(key(i, j, k)); if (!c) continue;
    _v.set((i + .5) * CELL - p.x, (j + .5) * CELL - p.y, (k + .5) * CELL - p.z);
    const d = _v.length();
    if (d > R + Math.random() * CELL * 1.2) continue;
    touched.add(c.sid);
    const col = c.color;
    if (spawned < 70 || Math.random() < .25) {
      const sp = (1 - d / (R + CELL)) * 13 + 3;
      _v.normalize();
      const n = Math.random() < .4 ? 2 : 1;
      for (let q = 0; q < n; q++)
        spawnDebris((i + .5) * CELL, (j + .5) * CELL, (k + .5) * CELL, _v.x * sp + rand(-2, 2), _v.y * sp + rand(2, 7), _v.z * sp + rand(-2, 2), col, CELL * (n === 2 ? rand(.35, .6) : rand(.6, .9)), rand(3, 6), 10, c.fam);
      spawned++;
    }
    removeCell(c);
  }
  if (touched.size) { collapse(touched); markHit(touched); }
  cellsDirty();
  // dirt kicked from the ground
  if (p.y < 1) for (let i = 0; i < 10; i++) spawnDebris(p.x + rand(-.5, .5), .1, p.z + rand(-.5, .5), rand(-5, 5), rand(5, 10), rand(-5, 5), jitter(0x5f4a30, .08), rand(.1, .25), rand(1.5, 3), 12);

  for (const G of golems) if (G.alive) { const d = Math.hypot(G.pos.x - p.x, G.pos.y + (G.cy || .6) - p.y, G.pos.z - p.z); if (d < R + (G.r || .9)) hurtGolem(G, 3, G.pos.clone().sub(p), p.clone()); }
  for (const PR of PROPS) if (PR.alive && PR.c.distanceTo(p) < R + .9) smashProp(PR, PR.c.clone().sub(p));
  // barrels in range light their fuse
  for (const b of barrels) if (b.alive && b.fuse < 0 && b.pos.distanceTo(p) < R + 1.2) b.fuse = rand(.08, .22);
  // the player is pushed -- rocket jumps
  _v.copy(player.pos).add(new THREE.Vector3(0, .9, 0)).sub(p);
  const d = _v.length(), reach = R + 2.2 * Math.max(1, launch); // a stronger launch (the down shot) also reaches further up
  if (d < reach) {
    const f = (1 - d / reach);
    _v.y = Math.max(_v.y, .25); _v.normalize();
    player.vel.addScaledVector(_v, 15 * f * power * launch);
    player.vel.y += 9 * f * power * launch;
    // standing right over it throws you STRAIGHT UP (a grenade under your feet is a launch pad)
    const over = clamp((player.pos.y + .2 - p.y) / 1.2, 0, 1) * clamp(1 - Math.hypot(player.pos.x - p.x, player.pos.z - p.z) / 1.8, 0, 1);
    player.vel.y += over * 11 * launch;
    player.grounded = false; player.air = Math.max(player.air, .01); player.jumps = Math.max(player.jumps, 1);
    if (!player.jumpSide) { player.jumpSide = pads.L.id !== null ? 'R' : 'L'; player.jumpAt = performance.now(); } // launched by a blast: the free thumb flies
    player.blastT = .5;
    // KNOCKED DOWN (barrels; later anyone else's rockets -- his own rockets / grenades only launch him, so rocket jumps stay)
    // (his, build 59: he jumped over a barrel and shot down to ride its blast -- and got knocked down) ABOVE the blast it is a launch
    // pad, never a knockdown: over its centre (within 2 m sideways) and his feet at least .4 m above it
    const above = player.pos.y > p.y + .4 && Math.hypot(player.pos.x - p.x, player.pos.z - p.z) < 2;
    if (knock && f > .12 && !player.kd && !above) {
      const fx = Math.sin(player.yaw), fz = Math.cos(player.yaw);
      player.kd = { ph: 'fly', t: 0, back: _v.x * fx + _v.z * fz < 0 }; // blown backwards = flies head-first on his back
      player.vel.y = Math.max(player.vel.y, KD.lift); player.rollT = 0; player.swingT = 9;
      player.hitN = (player.hitN || 0) + 1; player.hitDmg = Math.max(player.hitDmg || 0, 2); // (build 142) a blast that knocks her down hurts
    }
  }
}

// ---------------------------------------------------------------- ENEMIES: CUBE GOLEMS (the little stone block creatures of his icon)
// Stone body + head + arms + stubby feet, glowing orange eyes. They wander, spot him inside GOLEM.see m, waddle after him and SHOVE
// him when close. 3 HP: a blast is 3 (dead), a pickaxe hit 1. They die by SHATTERING into their own stone blocks. Home golems drop
// back out of the sky GOLEM.respawn s later; chunk golems come and go with their chunk.
// (build 144, his: "it's mayhem -- I start out and get my ass kicked... you've gotta go FIND it; the big robot could be a boss"): nothing
// hostile spawns within QUIET.r m of her start; the robot lives far off as a boss; the Kasas + wasps out past the quiet ring.
const QUIET = { r: 38 };
const quietAt = (x, z) => Math.hypot(x - SLICE.spawn[0], z - SLICE.spawn[2]) < QUIET.r;
const GOLEM = { space: .95, hp: 2, speed: 2.6, see: 18, reach: 1.25, shove: 7, shoveUp: 3.5, cd: 1.4, respawn: 14, half: .42, height: 1.3 };
const GOLEM_HOME = [[-8, -12], [12, -12], [-18, 4], [16, 4], [2, 20], [-3, -27], [4.5, -27.5]]; // the last two guard the slice's tier
const golems = [];
// THE GOLEM, detail pass (build 117, his: "make them a little more interesting, in line with the game") -- same size, same eyes + scowl: bevelled
// stone blocks in two tones (cbox, the kit's chamfered box), a heavier chest, shoulder boulders, chunky fists + feet, a mossy brow; and a GLOW
// mesh -- neon cracks down the chest + arms, a pulsing chest core, crystal shards on the back (golemGlow, one HDR material, it pulses)
// (build 121, his: "the little golems could use a rig so they actually walk instead of hobbling") THE GOLEM RIG: the same stone + glow, split into
// SIX parts on pivots -- torso (bobs + twists), head (on the neck), two arms (shoulder boulder + arm + fist, from the shoulder), two legs (leg + foot,
// from the hip) -- each part's geometry built round its own pivot (GOLEMRIG.piv). The walk is driven by distance travelled (golemPose).
const GOLEMRIG = { piv: { torso: [0, .32, 0], head: [0, .98, 0], armL: [.5, .95, 0], armR: [-.5, .95, 0], legL: [.2, .32, .02], legR: [-.2, .32, .02] } };
const golemParts = (() => {
  const part = (w, h, d, x, y, z, col, rz = 0, rx = 0) => { const g = cbox(w, h, d, Math.min(w, h, d) * .16).clone(); if (rz) g.rotateZ(rz); if (rx) g.rotateX(rx); g.translate(x, y, z);
    const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal') n.deleteAttribute(k);
    const c = new THREE.Color(col), cnt = n.attributes.position.count, a = new Float32Array(cnt * 3); for (let i = 0; i < cnt; i++) { const v = .9 + Math.random() * .12; a[i * 3] = c.r * v; a[i * 3 + 1] = c.g * v; a[i * 3 + 2] = c.b * v; }
    n.setAttribute('color', new THREE.BufferAttribute(a, 3)); return n; };
  const glow = (w, h, d, x, y, z, rz = 0, rx = 0, cone = 0) => { const g = cone ? new THREE.ConeGeometry(w, h, 5) : new THREE.BoxGeometry(w, h, d); if (rz) g.rotateZ(rz); if (rx) g.rotateX(rx); g.translate(x, y, z);
    const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal') n.deleteAttribute(k); return n; };
  const ST = 0x6c6670, ST2 = 0x57525c, DK = 0x3b3640, MOSS = 0x4f7a34, P = GOLEMRIG.piv;
  const grp = (name, list, glows = []) => { const pv = P[name], mv = g => { g.translate(-pv[0], -pv[1], -pv[2]); return g; };
    return { stone: mergeGeometries(list.map(mv)), glow: glows.length ? mergeGeometries(glows.map(mv)) : null }; };
  return {
    torso: grp('torso', [part(.82, .44, .6, 0, .74, 0, ST), part(.7, .3, .52, 0, .43, .01, ST2), part(.16, .12, .1, .3, .66, -.3, ST2), part(.18, .14, .1, -.26, .82, -.3, ST2)],
      [glow(.03, .3, .02, .12, .76, .305, .35), glow(.03, .22, .02, -.15, .7, .305, -.5), glow(.025, .16, .02, -.05, .55, .265, .2), glow(.14, .1, .03, 0, .72, .305),
       ...[[.12, .98, .26, .3, -.4], [-.1, 1.02, .32, -.25, -.5], [.02, .9, .2, .05, -.35], [-.22, .82, .18, -.5, -.3]].map(([x, y, h, rz, rx]) => glow(.06, h, 0, x, y, -.32, rz, rx, 1))]),
    head: grp('head', [part(.58, .46, .5, 0, 1.13, .02, ST), part(.64, .12, .54, 0, 1.41, -.01, MOSS), part(.3, .08, .3, -.12, 1.49, -.05, MOSS), part(.4, .12, .05, 0, .98, .27, 0x2b262a)]),
    armL: grp('armL', [part(.36, .3, .36, .5, .9, 0, ST2, -.25), part(.2, .36, .22, .56, .62, .02, ST), part(.3, .26, .3, .58, .36, .05, DK)], [glow(.025, .26, .02, .66, .62, .03)]),
    armR: grp('armR', [part(.36, .3, .36, -.5, .9, 0, ST2, .25), part(.2, .36, .22, -.56, .62, .02, ST), part(.3, .26, .3, -.58, .36, .05, DK)], [glow(.025, .26, .02, -.66, .62, .03)]),
    legL: grp('legL', [part(.26, .22, .3, .2, .2, .02, ST2), part(.3, .16, .38, .2, .07, .05, DK)]),
    legR: grp('legR', [part(.26, .22, .3, -.2, .2, .02, ST2), part(.3, .16, .38, -.2, .07, .05, DK)]) };
})();
const golemGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color(.25, 1.9, 2.2), toneMapped: false });
const golemMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, metalness: .05 });
const eyeGeo = new THREE.PlaneGeometry(.12, .09); const eyeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffb030).multiplyScalar(3.2), toneMapped: false }); // (build 71: HDR -- the eyes bloom at night)
const MECH2 = { file: './models/mech_02_w.glb', S: 1.6, glb: null, piv: null, shot: { min: 4.5, max: 14, cd: [2.8, 4.6], wind: .6, v: 15, r: .75, push: 7, life: 2 } };
const mshots = [];
function addGolem(x, z, drop = 0) {
  const y = groundUnder(x, z, 40);
  const m = new THREE.Group(), rig = {}, P = GOLEMRIG.piv;
  for (const k of ['torso', 'head', 'armL', 'armR', 'legL', 'legR']) { const g = new THREE.Group(); const me = new THREE.Mesh(golemParts[k].stone, golemMat); me.castShadow = true; me.userData.shKeep = 1; g.add(me);
    if (golemParts[k].glow) g.add(new THREE.Mesh(golemParts[k].glow, golemGlow)); rig[k] = g; }
  m.add(rig.torso, rig.legL, rig.legR); for (const k of ['head', 'armL', 'armR']) rig.torso.add(rig[k]);
  for (const k in rig) { const pv = P[k], par = ['head', 'armL', 'armR'].includes(k) ? P.torso : [0, 0, 0]; rig[k].position.set(pv[0] - par[0], pv[1] - par[1], pv[2] - par[2]); }
  for (const ex of [-.13, .13]) { const e = new THREE.Mesh(eyeGeo, eyeMat); e.position.set(ex, 1.16 - P.head[1], .275 - P.head[2]); rig.head.add(e); }
  const body = rig.torso;
  m.position.set(x, y + (drop > 0 ? 16 : 0), z); scene.add(m);
  const G = { m, body, rig, pos: m.position, vel: new THREE.Vector3(), yaw: rand(0, 6.28), hp: GOLEM.hp, alive: true, cd: rand(0, 1), state: 'wander',
    wander: rand(1, 3), wdir: rand(0, 6.28), t: rand(0, 9), drop, flash: 0, grounded: true };
  golems.push(G); if (CUR) CUR.golems.push(G); if (MECH2.glb) mechSkin(G);
  return G;
}
function removeGolem(G) { G.alive = false; scene.remove(G.m); const i = golems.indexOf(G); if (i >= 0) golems.splice(i, 1); }
function hurtGolem(G, dmg, push, at) {
  if (G.robot) { robotHurt(G.robot, dmg, push, at); return; }
  if (G.kasa) { kasaHurt(G.kasa, dmg, push, at); return; }
  if (G.wasp) { waspHurt(G.wasp, dmg, push); return; }
  if (!G.alive || G.drop > 0) return;
  G.hp -= dmg; G.flash = .15; G.flinch = 1; G.flinchDir = Math.atan2(push.x, push.z) - G.yaw;
  push.y = 0; if (push.lengthSq() > .01) push.normalize();
  if (G.mech) G.vel.addScaledVector(push, 2.5); // (build 144, his: "the bouncy thing") a mech staggers, it does not pop up
  else { G.vel.addScaledVector(push, 6); G.vel.y = Math.max(G.vel.y, 4); G.grounded = false; }
  if (G.hp > 0) { sfxThud(); return; }
  // SHATTER: the golem comes apart into its own stone blocks
  if (G.mech) { G.alive = false; powerBurst(G.pos.clone().setY(G.pos.y + .9), POWER.per.fodder); mechBlowApart(G, push); scene.remove(G.m); const i = golems.indexOf(G); if (i >= 0) golems.splice(i, 1);
    if (G.home) setTimeout(() => { if (!selecting) { const N = addGolem(G.home[0], G.home[1], 1.5); N.home = G.home; } }, GOLEM.respawn * 1000); return; }
  G.alive = false; scene.remove(G.m); powerBurst(G.pos.clone().setY(G.pos.y + .9), POWER.per.fodder);
  for (let i = 0; i < 18; i++) spawnDebris(G.pos.x + rand(-.35, .35), G.pos.y + rand(.2, 1.3), G.pos.z + rand(-.35, .35),
    push.x * rand(2, 6) + rand(-3, 3), rand(3, 9), push.z * rand(2, 6) + rand(-3, 3), pickOf(Math.random, [0x8d877d, 0x9a948a, 0x7d776e, 0x5f8a3c]), rand(.15, .35), rand(2.5, 4.5), 9);
  for (let i = 0; i < 6; i++) puff(G.pos.clone().setY(G.pos.y + .7), new THREE.Vector3(rand(-2, 2), rand(.5, 2.5), rand(-2, 2)), rand(.5, .9), .3, 1, 0xbdb3a3, 0x8a8174, false, .55, 2);
  puff(G.pos.clone().setY(G.pos.y + 1.15), new THREE.Vector3(0, 1, 0), .25, .4, .05, 0xffd070, 0xff8020, true); // the eyes go out
  if (!sfxSet('stone', .7, .7, .85)) sfxThud(); sfxThud(); shake = Math.max(shake, .15); // (his: the "stupid tingle" -- a stone crack now)
  const i = golems.indexOf(G); if (i >= 0) golems.splice(i, 1);
  if (G.home) setTimeout(() => { if (!selecting) { const N = addGolem(G.home[0], G.home[1], 1.5); N.home = G.home; } }, GOLEM.respawn * 1000);
}
// ---------------------------------------------------------------- THE ROBOT (build 104, his models/robot_01.glb: "hard surface rig it... blown
// apart in Tripo so we can shoot parts of it off... walk like a robot, punch you up close, shoot you from afar -- out of its eye, or launch its fist,
// maybe it gets lodged in the ground and launches back to the hand"). HARD-SURFACE RIG IN CODE: the 121 Tripo parts are sorted by where they sit
// (ROBOT.joints, measured off the model -- work/robot_parts.json) into 15 rigid SECTIONS (pelvis, chest, head, L/R upper arm, forearm, hand, thigh,
// shin, foot), each merged into ONE mesh hung on its own joint (15 draws, not 121). The joints walk procedurally (a heavy mech stomp: hips swing,
// knees lift, the pelvis drops on each footfall with a thud + a shake). Every section has HP: shoot it off and it falls as a piece (its children with
// it -- an upper arm takes the forearm + fist). A lost leg drops the robot (it dies); a lost head = no eye laser; a lost arm = no punch / fist.
//   AI: WALK at her (turning slowly) -- PUNCH under ROBOT.punchR (wind-up, a swing, a big shove) -- EYE LASER between laserMin and laserMax (a .8 s
//   charge with an aiming line that LOCKS .25 s before the shot, so a sidestep dodges it) -- ROCKET FIST between fistMin and fistMax (the fist
//   flies at her, digs into the ground with a blast, waits, flies back and re-attaches). It registers in `golems` as a proxy (G.robot), so every
//   bullet / rocket / blast / melee hit already reaches it; hurtGolem routes the blow to the section nearest the hit.
const ROBOT = { file: './models/robot_01.glb', S: 4.5, hp: 40, speed: 6.4, turn: 3.4, see: 42, punchR: 4.8, jumpMin: 8, jumpMax: 15, cdJump: 5.5, fps: 12, crush: 40, stuck: .45, stance: .42, glow: { kC: 2.8, vC: .6, kM: 1.6, vM: .78, kP: 0 }, stepped: false, ts: { jump: 1.7, punch: 1.25, swipe: 1.2, run: 1.05 }, laserMin: 8, laserMax: 30, fistMin: 9, fistMax: 22,
  cdPunch: 2.0, cdLaser: 4.2, cdFist: 6, stride: 2.5, armBreak: .5, chestDie: .5, pieceHp: .7, legKeep: .45, frameHp: { sh: 3, el: 3, wr: 2, head: 4, chest: 7 }, frameK: .62, // (build 107) a part flies off after pieceHp x its size; an arm section goes when armBreak of it is shot away
  spawn: [-12, 78], respawn: 45, // (build 144) the BOSS: far from her start (was [-16, -12])
  // joints in MODEL units (the file is 1 m tall, +Z forward)
  joints: { pelvis: [0, .47, 0], chest: [0, .56, 0], head: [0, .78, 0], shL: [.27, .72, -.03], elL: [.33, .56, -.03], wrL: [.37, .41, .06], hipL: [.13, .45, .03], knL: [.15, .22, .05], anL: [.16, .08, .02] },
  parent: { pelvis: 'root', chest: 'pelvis', head: 'chest', shL: 'chest', elL: 'shL', wrL: 'elL', hipL: 'pelvis', knL: 'hipL', anL: 'knL' },
  hpOf: { pelvis: 16, chest: 22, head: 6, sh: 7, el: 7, wr: 5, hip: 9, kn: 8, an: 7 } };
const robots = [];
try { ROBOT.stepped = localStorage.getItem('jax.rstep') === '1'; } catch (e) {}
// (build 119, his: "quicker, running around like a human with maximum animations... the mutant animations, big like an oaf, with STEPPED timing --
// pauses on each step, a little recoil and rebound... crush through the blocks") THE MUTANT RIG: Mixamo's Mutant clips (retarget-anims library, on the
// Y Bot skeleton -- bones only) play on an invisible skeleton scaled to the robot's hips; each of the 15 sections is ATTACHED to its Mixamo bone in
// the idle pose (whose arms hang like the robot's), so the clips drive the whole robot rigidly. The pose advances in STEPS (ROBOT.fps, stop-motion)
// while the body moves smoothly; every footfall drops it and springs it back up (a recoil + rebound) with a thud.
const ROBOANIM = { names: { idle: 'Mutant_Idle', run: 'Mutant_Run', punch: 'Mutant_Punch', swipe: 'Mutant_Swiping', jump: 'Mutant_Jump_Attack', die: 'Mutant_Dying', roar: 'Mutant_Roaring' }, clips: {}, base: null, ready: false, loading: false };
const ROBOBONE = { pelvis: 'Hips', chest: 'Spine2', head: 'Head', shL: 'LeftArm', elL: 'LeftForeArm', wrL: 'LeftHand', hipL: 'LeftUpLeg', knL: 'LeftLeg', anL: 'LeftFoot',
  shR: 'RightArm', elR: 'RightForeArm', wrR: 'RightHand', hipR: 'RightUpLeg', knR: 'RightLeg', anR: 'RightFoot' };
const ROBOKIDS = { shL: ['elL', 'wrL'], elL: ['wrL'], shR: ['elR', 'wrR'], elR: ['wrR'] };
function robotAnimsLoad(done) {
  if (ROBOANIM.ready) return done(); if (ROBOANIM.loading) { ROBOANIM.wait.push(done); return; } ROBOANIM.loading = true; ROBOANIM.wait = [done];
  const keys = Object.keys(ROBOANIM.names); let n = 0;
  for (const k of keys) gltfLoader.load('./models/robot_anims/' + ROBOANIM.names[k] + '.glb?v=' + BUILD, g => {
    const c = g.animations[0]; c.tracks = c.tracks.filter(t => !(/Hips\.position$/.test(t.name)) || k === 'jump' || k === 'die'); // in place (the code moves it)
    // (build 120) the hips' track is in its PARENT's frame, and the parent is rotated in these files -- its local y is FORWARD (that was the hover):
    // keep only the part along the parent's true UP, measured; the jump's take-off + landing come from it
    g.scene.updateMatrixWorld(true); const hp = g.scene.getObjectByName('mixamorig_Hips'), up = new THREE.Vector3(0, 1, 0).applyQuaternion(hp.parent.getWorldQuaternion(new THREE.Quaternion()).invert()).normalize();
    for (const t of c.tracks) if (/Hips\.position$/.test(t.name)) { const v = t.values, v0 = [v[0], v[1], v[2]], ys = [];
      for (let i = 0; i < v.length; i += 3) { const a = (v[i] - v0[0]) * up.x + (v[i + 1] - v0[1]) * up.y + (v[i + 2] - v0[2]) * up.z; v[i] = v0[0] + up.x * a; v[i + 1] = v0[1] + up.y * a; v[i + 2] = v0[2] + up.z * a; ys.push(a); }
      if (k === 'jump') { const mx = Math.max(...ys), pk = ys.indexOf(mx), n = ys.length - 1, i0 = ys.findIndex(y => y > mx * .12), i1 = ys.findIndex((y, i) => i > pk && y < mx * .15);
        ROBOANIM.jk = [Math.max(0, i0) / n, (i1 > 0 ? i1 : n) / n]; } }
    ROBOANIM.clips[k] = c; if (k === 'idle') ROBOANIM.base = g.scene;
    if (++n === keys.length) { ROBOANIM.ready = true; for (const f of ROBOANIM.wait) f(); } }, undefined, e => console.warn('robot anim', k, e));
}
function robotRig(R) {
  const RS = ROBOANIM.base.clone(true); R.root.add(RS); R.rs = RS; R.mx = new THREE.AnimationMixer(RS); R.acts = {};
  for (const k in ROBOANIM.clips) { const a = R.mx.clipAction(ROBOANIM.clips[k]); if (!['idle', 'run'].includes(k)) { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; } a.timeScale = ROBOT.ts[k] || 1; R.acts[k] = a; }
  R.acts.idle.play(); R.mx.update(0); R.cur = 'idle';
  const bone = n => RS.getObjectByName('mixamorig_' + n) || RS.getObjectByName('mixamorig' + n);
  R.root.updateMatrixWorld(true); const hy = bone('Hips').getWorldPosition(new THREE.Vector3()).y - R.root.position.y;
  RS.scale.setScalar(ROBOT.joints.pelvis[1] * ROBOT.S / Math.max(.01, hy)); R.root.updateMatrixWorld(true);
  for (const sec in ROBOBONE) { const b = bone(ROBOBONE[sec]); if (b && R.J[sec]) b.attach(R.J[sec]); }
  // (build 124, his: "his legs are too close together -- when he runs they intersect; widen the stance") the mutant's hip joints are much narrower
  // than the robot's hips: push both THIGH joints out sideways by ROBOT.stance m (in world, converted to the hips' own frame -- only the Hips has a
  // position track, so the offset holds), and the legs + feet hanging under them move out with them
  { const hl = bone('LeftUpLeg'), hr = bone('RightUpLeg'), hips = bone('Hips'); if (hl && hr && hips) { R.root.updateMatrixWorld(true);
      const wl = hl.getWorldPosition(new THREE.Vector3()), wr = hr.getWorldPosition(new THREE.Vector3()), side = wl.clone().sub(wr).normalize(), hs = hips.getWorldScale(new THREE.Vector3()).x;
      for (const [b, sg] of [[hl, 1], [hr, -1]]) { const w = b.getWorldPosition(new THREE.Vector3()).addScaledVector(side, sg * ROBOT.stance), loc = b.parent.worldToLocal(w); b.position.copy(loc); } } }
  R.feet = [bone('LeftFoot'), bone('RightFoot')]; R.fst = [1, 1]; R.by = 0; R.bv = 0; R.animT = 0;
}
const ROBOLINK = [['pelvis', 'chest'], ['chest', 'head'], ['chest', 'shL'], ['shL', 'elL'], ['chest', 'shR'], ['shR', 'elR'], /* (build 123: no forearm-to-fist link -- the fist is its own rocket) */ ['pelvis', 'hipL'], ['hipL', 'knL'], ['knL', 'anL'], ['pelvis', 'hipR'], ['hipR', 'knR'], ['knR', 'anR']];
const RLINK = { sleeve: null, rod: null };
function robotLinks() { if (RLINK.sleeve) return; const g = new THREE.CylinderGeometry(1, 1, 1, 10); g.translate(0, .5, 0);
  RLINK.sleeve = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: 0x34313c, roughness: .55, metalness: .5 }), 64); RLINK.rod = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: 0xd2d6de, roughness: .3, metalness: .6 }), 64);
  for (const m of [RLINK.sleeve, RLINK.rod]) { m.count = 0; m.frustumCulled = false; m.castShadow = true; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.userData.shKeep = 1; scene.add(m); } }
// (build 120, his: "a lot of things floating... non-connective tissue") every frame, between each pair of neighbouring joints still on: a dark sleeve from
// the parent joint half way, a chrome rod the rest -- so the sections always read as one machine, armour on or off
function robotLinksDraw() { robotLinks(); let n = 0; const a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), q = new THREE.Quaternion(), M = new THREE.Matrix4(), S = new THREE.Vector3();
  for (const R of robots) { if (!R.alive || !R.rs) continue; const k = ROBOT.S / 4.5;
    for (const [x, y] of ROBOLINK) { if (R.sec[x].off || R.sec[y].off || n >= 64) continue; R.J[x].getWorldPosition(a); R.J[y].getWorldPosition(b); d.subVectors(b, a); const L = d.length(); if (L < .05) continue;
      q.setFromUnitVectors(_up, d.multiplyScalar(1 / L)); M.compose(a, q, S.set(.11 * k, L * .55, .11 * k)); RLINK.sleeve.setMatrixAt(n, M); M.compose(a, q, S.set(.055 * k, L, .055 * k)); RLINK.rod.setMatrixAt(n, M); n++; } }
  for (const m of [RLINK.sleeve, RLINK.rod]) { m.count = n; m.instanceMatrix.needsUpdate = true; } }
function robotPlay(R, k, fade = .14) { if (!R.acts || R.cur === k && ['idle', 'run'].includes(k)) return; const a = R.acts[k], p = R.acts[R.cur]; a.reset().setEffectiveWeight(1).play(); if (p && p !== a) a.crossFadeFrom(p, fade, false); R.cur = k; R.clipT = 0; }
let ROBOGLB = null;
function robotSection(c) { // c = [x, y, z] part centre (model units) -> the joint it rides
  const ax = Math.abs(c[0]), sd = c[0] >= 0 ? 'L' : 'R'; // +X is HIS LEFT
  if (ax < .12 && c[1] > .77 && c[2] > -.02) return 'head';
  if (ax >= .24 && c[1] > .22) return (c[1] >= .62 ? 'sh' : c[1] >= .45 ? 'el' : 'wr') + sd;
  if (c[1] < .44) return (c[1] >= .25 ? 'hip' : c[1] >= .09 ? 'kn' : 'an') + sd;
  if (c[1] < .55) return 'pelvis';
  return 'chest';
}
function robotBuild(glb) {
  const S = ROBOT.S, J = {}, root = new THREE.Group(), R = { root, J, sec: {}, alive: true };
  const jp = n => { if (ROBOT.joints[n]) return ROBOT.joints[n]; const p = ROBOT.joints[n.replace(/R$/, 'L')]; return [-p[0], p[1], p[2]]; };
  const names = ['pelvis', 'chest', 'head', 'shL', 'elL', 'wrL', 'hipL', 'knL', 'anL', 'shR', 'elR', 'wrR', 'hipR', 'knR', 'anR'];
  for (const n of names) { J[n] = new THREE.Group(); J[n].name = n; }
  const PAR = { pelvis: 'root', chest: 'pelvis', head: 'chest', shL: 'chest', elL: 'shL', wrL: 'elL', hipL: 'pelvis', knL: 'hipL', anL: 'knL', shR: 'chest', elR: 'shR', wrR: 'elR', hipR: 'pelvis', knR: 'hipR', anR: 'knR' };
  for (const n of names) { const pn = PAR[n], a = jp(n), b = pn === 'root' ? [0, 0, 0] : jp(pn); J[n].position.set((a[0] - b[0]) * S, (a[1] - b[1]) * S, (a[2] - b[2]) * S); (pn === 'root' ? root : J[pn]).add(J[n]); }
  root.updateMatrixWorld(true);
  // sort + merge the parts per section, re-expressed in their joint's frame
  const lists = {}; let mat = null;
  glb.scene.updateMatrixWorld(true);
  glb.scene.traverse(o => { if (!o.isMesh) return; mat = mat || o.material; o.geometry.computeBoundingBox(); const c = o.geometry.boundingBox.getCenter(new THREE.Vector3()).applyMatrix4(o.matrixWorld);
    const sec = robotSection(c.toArray()); const g = o.geometry.clone().applyMatrix4(o.matrixWorld); g.scale(S, S, S); const jw = J[sec].getWorldPosition(new THREE.Vector3()); g.translate(-jw.x, -jw.y, -jw.z);
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); (lists[sec] = lists[sec] || []).push(g.index ? g.toNonIndexed() : g); });
  const rmat = mat.clone(); rmat.emissive = new THREE.Color(0, 0, 0); R.mat = rmat;
  glowPatch(rmat, ROBOT.glow); // (build 122, his: "she has parts glowing... I'd love the robot to have the same vibe") HER glow: its painted cyan + bright magenta glow
  // (build 107) PIECES: every Tripo part keeps its vertex range inside its section's merged mesh -- shot off = its range collapsed in place and a
  // free copy of it flies (still 15 draws), its centre + radius (section-local) for the hit test
  for (const sec in lists) { const m = new THREE.Mesh(mergeGeometries(lists[sec]), rmat); m.castShadow = m.receiveShadow = true; m.userData.shKeep = 1; m.frustumCulled = false; J[sec].add(m);
    m.geometry.attributes.position.setUsage(THREE.DynamicDrawUsage);
    const parts = []; let at = 0; for (const g of lists[sec]) { g.computeBoundingSphere(); const n = g.attributes.position.count; parts.push({ start: at, n, c: g.boundingSphere.center.clone(), r: g.boundingSphere.radius, geo: g, hp: ROBOT.pieceHp * (.6 + g.boundingSphere.radius / ROBOT.S * 6), alive: true }); at += n; }
    const base = sec.replace(/[LR]$/, ''); R.sec[sec] = { mesh: m, hp: ROBOT.hpOf[base] || 6, off: false, j: J[sec], parts, left: parts.length };
    // (build 112) THE INNER FRAME: the same section shrunk to ROBOT.frameK round its centre, dark metal glowing hot -- hidden until its armour is shot away
    if (ROBOT.frameHp[base]) { m.geometry.computeBoundingSphere(); const c = m.geometry.boundingSphere.center.clone(), r = m.geometry.boundingSphere.radius;
      const f = robotFrame(R, sec, base, c, r); f.visible = false; J[sec].add(f); Object.assign(R.sec[sec], { frame: f, fc: c, fr: r * ROBOT.frameK, fhp: ROBOT.frameHp[base], exposed: false }); } }
  // the EYE (a glowing slit on the head) + the laser beam + the aim line
  R.eye = new THREE.Mesh(new THREE.BoxGeometry(.32, .05, .04), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, .4, .9), toneMapped: false }));
  R.eye.position.set(0, (.86 - .78) * S, .13 * S); J.head.add(R.eye);
  R.beam = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, 1, 8, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, .6, 1.6), transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  R.beam.visible = false; scene.add(R.beam);
  R.aim = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, 1, 4, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(2, .2, .5), transparent: true, opacity: .5, depthWrite: false, toneMapped: false }));
  R.aim.visible = false; scene.add(R.aim);
  return R;
}
function spawnRobot(x, z) {
  if (!ROBOGLB) { gltfLoader.load(ROBOT.file + '?v=' + BUILD, g => { ROBOGLB = g; spawnRobot(x, z); }, undefined, e => console.warn('robot', e)); return; }
  if (!ROBOANIM.ready) { robotAnimsLoad(() => spawnRobot(x, z)); return; }
  const R = robotBuild(ROBOGLB); R.root.position.set(x, groundUnder(x, z, 40), z); scene.add(R.root); robotRig(R);
  Object.assign(R, { holes: [], yaw: rand(0, 6.28), ph: 0, cdP: 1, cdL: 2, cdF: 3, act: null, at: 0, hp: ROBOT.hp, flash: 0, home: [x, z], fist: null, fall: 0 });
  R.G = { robot: R, pos: R.root.position, alive: true, drop: 0, hp: 1, r: ROBOT.S * .3, h: ROBOT.S, cy: ROBOT.S * .5, vel: new THREE.Vector3(), yaw: 0, m: R.root };
  golems.push(R.G); robots.push(R); return R;
}
function robotHurt(R, dmg, push, at) {
  if (!R.alive || R.dying) return;
  at = at || R.root.position.clone().setY(R.root.position.y + ROBOT.S * .6);
  // the nearest thing to the hit: a live armour PIECE, or an EXPOSED FRAME
  let best = null, bs = null, bd = Infinity, frameSec = null; const wc = new THREE.Vector3();
  for (const k in R.sec) { const S2 = R.sec[k]; if (S2.off) continue; S2.mesh.updateMatrixWorld();
    for (const pc of S2.parts) { if (!pc.alive) continue; wc.copy(pc.c).applyMatrix4(S2.mesh.matrixWorld); const d = wc.distanceTo(at) - pc.r * .5; if (d < bd) { bd = d; best = pc; bs = k; frameSec = null; } }
    if (S2.exposed) { wc.copy(S2.fc).applyMatrix4(S2.mesh.matrixWorld); const d = wc.distanceTo(at) - S2.fr * .8; if (d < bd) { bd = d; best = null; bs = k; frameSec = k; } } }
  for (let q = 0; q < 10; q++) puff(at.clone(), new THREE.Vector3(rand(-5, 5), rand(1, 6), rand(-5, 5)), rand(.1, .25), .06, .01, 0xffffe0, 0xffa030, true, 1, 1, -14);
  puff(at.clone(), new THREE.Vector3(0, 0, 0), .07, .35, .1, 0xffffff, 0xffd090, true, 1, 2);
  if (frameSec) { // the INSIDES: hot sparks + a flicker, and when it gives, the whole section goes
    const S1 = R.sec[frameSec]; S1.fhp -= dmg; R.frameMat.emissiveIntensity = 1.4;
    for (let q = 0; q < 8; q++) puff(at.clone(), new THREE.Vector3(rand(-4, 4), rand(1, 5), rand(-4, 4)), rand(.2, .4), .08, .02, 0xffd070, 0xff5010, true, 1, 1, -10);
    sfxSet('imp_metal', .5, .6, .8);
    if (S1.fhp <= 0) { if (frameSec === 'chest') robotFall(R); else robotDetach(R, frameSec, push); }
    return; }
  if (!best) return; const S1 = R.sec[bs], leg = /^(hip|kn|an|pelvis)/.test(bs);
  if (leg && S1.left / S1.parts.length <= ROBOT.legKeep) { if (Math.random() < .5) sfxSet('ping', .3, 1.1, 1.5); return; } // leg + pelvis PLATING chips off down to legKeep; the frame left never breaks
  best.hp -= dmg; if (best.hp > 0) return;
  robotPiece(R, bs, best, push);
  // ARMOUR BROKEN: half a section's plates gone -> the rest fall away and its inner frame shows
  if (S1.frame && !S1.exposed && S1.left / S1.parts.length < 1 - ROBOT.armBreak) { S1.exposed = true; S1.frame.visible = true;
    for (const pc of S1.parts) if (pc.alive) robotPiece(R, bs, pc, push); sfxSet('clang', .6, .6, .75); }
}
// THE DEATH (build 112): the chest frame gives -- the legs buckle, it slumps forward over ~1.3 s with sparks, then it blows apart
function robotFall(R) { if (R.dying) return; R.dying = .001; R.act = null; R.beam.visible = R.aim.visible = false; sfxSet('boom', .6, .6, .7); robotPlay(R, 'die', .1); }
// THE INSIDES (build 113, his: "make the inner frame look like real pistons and cables"): built per section in its joint's frame, merged per material
// (4 draws a section, only once exposed). Arms: a motor hub at the joint, a main piston (dark sleeve + chrome rod) and a slimmer twin, two looping
// cables with hot collars. Fist: a palm hub + chrome finger rods. Head: a neck piston to a sensor block with a glowing eye. Chest: a stacked spine,
// a glowing REACTOR CORE in a chrome cage, cable bundles to both shoulders and the hips, two diagonal support pistons.
function robotFrame(R, sec, base, c, r) {
  if (!R.fmat) { R.frameMat = new THREE.MeshStandardMaterial({ color: 0x34313c, roughness: .55, metalness: .5, emissive: new THREE.Color(1, .35, .1), emissiveIntensity: .05 });
    R.fmat = { dark: R.frameMat, chrome: new THREE.MeshStandardMaterial({ color: 0xd2d6de, roughness: .3, metalness: .6 }), cable: new THREE.MeshStandardMaterial({ color: 0x1c1a20, roughness: .75, metalness: .1 }),
      glow: new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 1.1, .3), toneMapped: false }) }; }
  const L = { dark: [], chrome: [], cable: [], glow: [] }, Y = new THREE.Vector3(0, 1, 0), S = ROBOT.S / 4.5;
  const cyl = (k, a, b, ra, rb = ra, seg = 10) => { const d = b.clone().sub(a), len = d.length(); if (len < 1e-4) return; const g = new THREE.CylinderGeometry(rb * S, ra * S, len, seg); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Y, d.normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); L[k].push(g); };
  const hub = (k, p, ax, rad, w) => { const a = p.clone().addScaledVector(ax, -w / 2 * S), b = p.clone().addScaledVector(ax, w / 2 * S); cyl(k, a, b, rad, rad, 14); };
  const tube = (k, pts, rad) => { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, rad * S, 6, false); L[k].push(g); };
  const ring = (k, p, ax, rad, w) => hub(k, p, ax, rad, w);
  const piston = (a, b, rs) => { const m = a.clone().lerp(b, .55); cyl('dark', a, m, rs * 1.6, rs * 1.5); cyl('chrome', m.clone().lerp(a, .12), b, rs * .8); ring('dark', b, b.clone().sub(a).normalize(), rs * 1.4, .08); };
  const perp = d => { const p = new THREE.Vector3().crossVectors(d, Math.abs(d.y) > .9 ? new THREE.Vector3(1, 0, 0) : Y).normalize(); return p; };
  const child = { shL: 'elL', elL: 'wrL', shR: 'elR', elR: 'wrR' }[sec];
  if (base === 'sh' || base === 'el') {
    const a = new THREE.Vector3(), b = R.J[child].position.clone(), d = b.clone().sub(a).normalize(), q = perp(d), q2 = new THREE.Vector3().crossVectors(d, q);
    hub('dark', a, new THREE.Vector3(1, 0, 0), .13, .34); ring('glow', a, new THREE.Vector3(1, 0, 0), .135, .05);
    piston(a.clone().addScaledVector(d, .08 * S), b.clone().addScaledVector(d, -.06 * S), .075);
    piston(a.clone().addScaledVector(q, .14 * S).addScaledVector(d, .1 * S), b.clone().addScaledVector(q, .12 * S).addScaledVector(d, -.12 * S), .04);
    for (const sg of [-1, 1]) { const mid = a.clone().lerp(b, .5).addScaledVector(q2, sg * .2 * S).addScaledVector(q, -.08 * S);
      tube('cable', [a.clone().addScaledVector(q2, sg * .08 * S), mid, b.clone().addScaledVector(q2, sg * .07 * S)], .028); ring('glow', mid, d, .04, .05); }
  } else if (base === 'wr') {
    const a = new THREE.Vector3(), d = c.clone().normalize(), q = perp(d);
    piston(a, c.clone().addScaledVector(d, -.05 * S), .05); hub('dark', c, q, .12, .22); ring('glow', c, q, .125, .04);
    for (let k = -1; k <= 1; k++) cyl('chrome', c.clone().addScaledVector(q, k * .07 * S), c.clone().addScaledVector(q, k * .07 * S).addScaledVector(d, .2 * S), .022);
  } else if (base === 'head') {
    const a = new THREE.Vector3(); cyl('chrome', a, c.clone().addScaledVector(Y, -.06 * S), .05); cyl('dark', a, a.clone().addScaledVector(Y, .06 * S), .1);
    const box = new THREE.BoxGeometry(.22 * S, .14 * S, .18 * S); box.translate(c.x, c.y, c.z); L.dark.push(box);
    const eye = new THREE.BoxGeometry(.16 * S, .03 * S, .02 * S); eye.translate(c.x, c.y + .01 * S, c.z + .09 * S); L.glow.push(eye);
    tube('cable', [new THREE.Vector3(-.06 * S, 0, -.04 * S), new THREE.Vector3(-.12 * S, c.y * .5, -.08 * S), c.clone().add(new THREE.Vector3(-.1 * S, 0, -.06 * S))], .02);
  } else if (base === 'chest') {
    const top = c.clone().addScaledVector(Y, .1 * S); for (let k = 0; k < 4; k++) { const y0 = -.12 * S + k * (top.y + .12 * S) / 4; cyl('dark', new THREE.Vector3(0, y0, -.05 * S), new THREE.Vector3(0, y0 + (top.y + .12 * S) / 4 * .8, -.05 * S), .09, .08); }
    const core = c.clone(); cyl('glow', core.clone().addScaledVector(Y, -.09 * S), core.clone().addScaledVector(Y, .09 * S), .11, .11, 16);
    for (const dy of [-.1, 0, .1]) ring('chrome', core.clone().addScaledVector(Y, dy * S), Y, .14, .025);
    for (let k = 0; k < 4; k++) { const an = k / 4 * Math.PI * 2; cyl('chrome', core.clone().add(new THREE.Vector3(Math.cos(an) * .14 * S, -.1 * S, Math.sin(an) * .14 * S)), core.clone().add(new THREE.Vector3(Math.cos(an) * .14 * S, .1 * S, Math.sin(an) * .14 * S)), .015); }
    for (const sh of ['shL', 'shR']) { const p = R.J[sh].position.clone(); for (const o of [-.04, .04]) tube('cable', [core.clone().add(new THREE.Vector3(0, .05 * S, o * S)), core.clone().lerp(p, .5).add(new THREE.Vector3(0, .12 * S, o * 2 * S)), p.clone().add(new THREE.Vector3(0, -.02 * S, o * S))], .03); }
    for (const sg of [-1, 1]) { tube('cable', [core.clone().add(new THREE.Vector3(sg * .05 * S, -.08 * S, .02 * S)), new THREE.Vector3(sg * .12 * S, -.05 * S, .05 * S), new THREE.Vector3(sg * .1 * S, -.16 * S, 0)], .03);
      piston(new THREE.Vector3(sg * .14 * S, -.1 * S, .02 * S), new THREE.Vector3(sg * .2 * S, top.y * .9, -.02 * S), .045); }
  }
  const G = new THREE.Group(); for (const k in L) if (L[k].length) { const geo = mergeGeometries(L[k].map(g => { const n = g.index ? g.toNonIndexed() : g; for (const a of Object.keys(n.attributes)) if (a !== 'position' && a !== 'normal') n.deleteAttribute(a); return n; }));
    const me = new THREE.Mesh(geo, R.fmat[k]); me.castShadow = k !== 'glow'; me.frustumCulled = false; me.userData.shKeep = 1; G.add(me); }
  return G;
}
// one PIECE off: its range collapses inside the merged mesh, a copy of it flies with a spin, sparks + smoke + a metal bang
function robotPiece(R, sec, pc, push) {
  if (!pc.alive) return; pc.alive = false; const S1 = R.sec[sec]; S1.left--;
  const pos = S1.mesh.geometry.attributes.position; for (let i = pc.start; i < pc.start + pc.n; i++) pos.setXYZ(i, pc.c.x, pc.c.y, pc.c.z); pos.needsUpdate = true;
  const g = pc.geo.clone(); g.translate(-pc.c.x, -pc.c.y, -pc.c.z); const m = new THREE.Mesh(g, R.mat); m.castShadow = true;
  S1.mesh.updateMatrixWorld(); m.position.copy(pc.c).applyMatrix4(S1.mesh.matrixWorld); m.quaternion.copy(S1.mesh.getWorldQuaternion(new THREE.Quaternion())); scene.add(m);
  const out = m.position.clone().sub(R.root.position).setY(0).normalize(), v = out.clone().multiplyScalar(rand(3, 7)).addScaledVector(push && push.lengthSq() > 1e-4 ? push.clone().setY(0).normalize() : out, rand(1, 4)); v.y = rand(4, 9);
  robotBits.push({ o: m, v, w: new THREE.Vector3(rand(-9, 9), rand(-7, 7), rand(-9, 9)), t: 0, small: 1 });
  while (robotBits.length > 70) { const b = robotBits.shift(); scene.remove(b.o); }
  for (let q = 0; q < 14; q++) puff(m.position.clone(), new THREE.Vector3(rand(-6, 6), rand(2, 7), rand(-6, 6)), rand(.15, .35), .07, .01, 0xffffd0, 0xff9020, true, 1, 1, -14);
  puff(m.position.clone(), new THREE.Vector3(0, 1, 0), .6, .3, 1.2, 0x5a5048, 0x2c2a28, false, .6, 1.5);
  sfxSet('imp_metal', .55, .75, 1.0); if (Math.random() < .6) sfxSet('ping', .35, .9, 1.3);
}
const robotBits = [];
function robotDetach(R, sec, push) {   // a whole section off: every piece left in it (and below it) flies; a SMOKING HOLE stays at the joint it hung from
  const S1 = R.sec[sec]; if (!S1 || S1.off) return; const j = S1.j;
  const under = [sec, ...(ROBOKIDS[sec] || [])].filter(k => R.sec[k] && !R.sec[k].off);
  for (const k of under) { R.sec[k].off = true; for (const pc of R.sec[k].parts) if (pc.alive) robotPiece(R, k, pc, push); if (R.sec[k].frame) R.sec[k].frame.visible = false; }
  for (const sd of ['L', 'R']) { const F = R.fists && R.fists[sd]; if (F && (under.includes('el' + sd) || under.includes('sh' + sd))) { R.fists[sd] = null; R.sec['wr' + sd].off = true; for (const pc of R.sec['wr' + sd].parts) if (pc.alive) robotPiece(R, 'wr' + sd, pc, push); scene.remove(F.j); scene.remove(F.fl); } } // its fist was out: nothing to go back to
  R.holes.push({ j: j.parent, t: 0 });
  explodeSmall(j.getWorldPosition(new THREE.Vector3())); sfxSet('boom', .5, 1.2, 1.4);
  if (sec === 'head') R.eye.visible = false;
}
function explodeSmall(p) { for (let i = 0; i < 10; i++) puff(p, new THREE.Vector3(rand(-1, 1), rand(0, 1.2), rand(-1, 1)).multiplyScalar(rand(2, 5)), rand(.3, .5), .3, .9, 0xffe9a0, 0xff4a10, true, 1, 2); shake = Math.max(shake, .18); }
// THE POWER CORE (build 123, his: "a glowing orb in the middle... a little machine that's glowing -- after you kill him you go collect it"): his chest's
// reactor -- a glowing orb in a chrome cage of spinning rings -- drops when he dies and hovers; walk into it: a VORTEX charge + a burst
const CORES = [];
// (build 125, his: "a better jewel power-up") THE JEWEL: a faceted gem (cyan, lit from within) turning inside a gold ring, five crystal shards orbiting it,
// a soft LIGHT PILLAR rising from it so it reads from across the level; it hovers + pulses; walk into it: a VORTEX charge and a burst of light
// THE POWER CORE (his, build 136: "this power-up is horrendous... needs more detail, the beam needs to be much higher quality... real
// particles"): rebuilt.
//  * the GEM: a cut crystal (hexagonal bipyramid with a girdle band), its own shader -- deep sapphire facets lit by their angle, a hot
//    FRESNEL rim, an inner light that breathes, a glint that sweeps the facets; a white-hot core inside; two gold gyroscope RINGS
//    (counter-rotating, beaded with tiny gems); six small crystal shards drifting in a halo.
//  * the BEAM: a camera-facing shader column 14 m tall -- a white-hot core line inside a soft cyan sheath, streaks rising up it, a
//    flicker, fading into the sky at the top and into a soft floor glow at the bottom (no hard ring).
//  * PARTICLES: motes spiralling up the beam, twinkles round the gem, a pulse puff from the base.
// HEALTH (build 142, his: "build it" -- the Power of Green refills it). HP.max chunks; every enemy hit already bumps P.hitN, and the site
// sets P.hitDmg (wasp / mech / golem 1, Kasa wisp / robot bolt / rocket fist / a blast knockdown 2, robot punch + leap slam 3); hpTick turns
// the new hits into damage. After a hit: HP.iframes s of grace (she blinks). At 0: she is knocked flat (the knock-down flight), the screen
// goes red, and after HP.downT s she is back at the LAST SAFE SPOT (where she last stood on the ground with no enemy near) with full HP and
// a longer grace. The Power of Green refills it all. HUD: a segmented bar under the JET bar (red when low, flashing on a hit).
const HP = { max: 10, iframes: .9, downT: 2.2, respawnGrace: 2.5, safeEvery: .5, safeR: 8 };
const hpEl = document.createElement('div'); hpEl.id = 'hp';
hpEl.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top) + 24px);transform:translateX(-50%);display:none;gap:2px;z-index:20;pointer-events:none';
const hpSegs = []; for (let i = 0; i < HP.max; i++) { const d = document.createElement('div'); d.style.cssText = 'width:min(3.2vw,24px);height:7px;border-radius:2px;background:#5dff9a;box-shadow:0 0 0 1px rgba(0,0,0,.45);transition:background .15s'; hpEl.appendChild(d); hpSegs.push(d); }
document.body.appendChild(hpEl);
const hpVeil = document.createElement('div'); hpVeil.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:19;background:radial-gradient(ellipse at center, rgba(255,0,40,0) 45%, rgba(255,0,40,.55) 100%);opacity:0;transition:opacity .25s';
document.body.appendChild(hpVeil);
function hpDraw(flash) { const P = player, low = P.hp <= HP.max * .3;
  hpSegs.forEach((d, i) => { d.style.background = i < P.hp ? (flash ? '#ffffff' : low ? '#ff4a5a' : '#5dff9a') : 'rgba(20,20,30,.55)'; }); }
function hpHeal(n = HP.max) { const P = player; P.hp = Math.min(HP.max, (P.hp ?? HP.max) + n); hpDraw(); }
// THE SHIELD (build 172, his: "the blinking is dumb -- a pulse where you get hit, like a small shield"): a fresnel energy shell round her,
// invisible until a hit: then it FLASHES with a ripple spreading from the side the blow came from (the knock-back points away from it), sparks
// burst at that spot, and a short pink-cyan pulse rims the screen. While the grace lasts it keeps a faint shimmer.
// THE HIT FLASH ON HER BODY (build 175, his: "a flash on the MESH of the body, not a sphere around it"): every material of a playable character
// gets a hit term -- a bright rim (fresnel) over her whole body + a hot spot that blooms out from the WORLD point the blow landed on and fades.
const HITU = { uHitK: { value: 0 }, uHitP: { value: new THREE.Vector3(0, -999, 0) }, uHitR: { value: 0 } };
function hitPatch(m) { if (!m || m.userData.hitP) return; m.userData.hitP = 1; const prev = m.onBeforeCompile, pk = m.customProgramCacheKey;
  m.onBeforeCompile = function (sh, r) { if (prev) prev.call(this, sh, r); Object.assign(sh.uniforms, HITU);
    sh.vertexShader = 'varying vec3 vHW;\n' + sh.vertexShader.replace('#include <project_vertex>', 'vHW = (modelMatrix * vec4(transformed, 1.)).xyz;\n#include <project_vertex>');
    sh.fragmentShader = 'uniform float uHitK; uniform vec3 uHitP; uniform float uHitR; varying vec3 vHW;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `
      { float rim = pow(1. - abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.);
        float d = distance(vHW, uHitP), spot = exp(-d * d / max(uHitR * uHitR, .001)) ;
        outgoingLight += (vec3(1.8, 2.4, 2.6) * spot * 1.5 + vec3(1.6, .5, 1.5) * rim * .8) * uHitK; }
      #include <opaque_fragment>`); };
  m.customProgramCacheKey = function () { return (pk ? pk.call(this) : '') + '|hit1'; }; m.needsUpdate = true; }
const SHIELD = (() => { const U = { uT: { value: 9 }, uDir: { value: new THREE.Vector3(0, 0, 1) }, uK: { value: 0 }, uG: { value: 0 } };
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec3 vL; void main() { vL = normalize(position); vec4 w = modelMatrix * vec4(position, 1.); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uT; uniform vec3 uDir; uniform float uK; uniform float uG; varying vec3 vN; varying vec3 vV; varying vec3 vL;
      void main() { float f = pow(1. - abs(dot(normalize(vN), vV)), 2.2); float ang = acos(clamp(dot(vL, uDir), -1., 1.));
        float ring = exp(-pow(ang - uT * 4.5, 2.) * 18.) * exp(-uT * 3.), spot = exp(-ang * ang * 6.) * exp(-uT * 7.);
        float hexl = .5 + .5 * sin(vL.x * 40.) * sin(vL.y * 40.) * sin(vL.z * 40.);
        float rim = pow(f, 1.6); /* the effect lives on the RIM: her body stays readable through the middle */
        vec3 c = (vec3(.4, 1.6, 2.4) * (ring * (.6 + .6 * hexl) + spot * 1.2) * uK * (.25 + .75 * rim) + vec3(1.6, .5, 1.4) * rim * (uK * .6 * exp(-uT * 5.) + uG * .12)) * .7;
        gl_FragColor = vec4(c, 1.); }` }));
  m.scale.set(.8, 1.1, .8); m.frustumCulled = false; m.visible = false; scene.add(m); return { m, U }; })();
const shieldVeil = document.createElement('div'); shieldVeil.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:19;opacity:0;transition:opacity .18s;background:radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(255,60,190,.35) 85%, rgba(60,230,255,.45) 100%)'; document.body.appendChild(shieldVeil);
function shieldHit(dmg) { const P = player, U = SHIELD.U; const d = new THREE.Vector3(-P.vel.x, rand(-.1, .4), -P.vel.z); if (d.lengthSq() < .01) d.set(rand(-1, 1), .2, rand(-1, 1)); d.normalize();
  U.uDir.value.copy(d); U.uT.value = 0; U.uK.value = 0; // (build 175) the sphere is gone: the flash is on her body
  HITU.uHitP.value.copy(P.pos).add(new THREE.Vector3(d.x * .3, 1.05 + d.y * .5, d.z * .3)); HITU.uHitK.value = Math.min(1.5, .8 + dmg * .25); HITU.uHitR.value = .12;
  const at = P.pos.clone().add(new THREE.Vector3(d.x * .7, 1 + d.y * .9, d.z * .7));
  for (let q = 0; q < 12 + dmg * 4; q++) spark(at, d.clone().multiplyScalar(rand(2, 5)).add(new THREE.Vector3(rand(-2, 2), rand(-1, 2), rand(-2, 2))), rand(.25, .4), rand(.15, .3), q % 2 ? Math.floor(rand(0, 4)) : 8 + Math.floor(rand(0, 4)), [.5, 1.6, 2.2], { drag: 3 });
  shieldVeil.style.opacity = .55; setTimeout(() => { shieldVeil.style.opacity = 0; }, 120); haptic(25); sfxSet('imp_metal', .45, 1.3, 1.5); }
function shieldTick(dt) { const P = player, U = SHIELD.U; HITU.uHitK.value *= Math.exp(-6 * dt); HITU.uHitR.value = Math.min(.9, HITU.uHitR.value + dt * 2.6); // the spot blooms out + fades U.uT.value += dt; U.uG.value = damp(U.uG.value, P.grace > 0 && !P.down ? 1 : 0, 8, dt);
  SHIELD.m.visible = false; if (SHIELD.m.visible) SHIELD.m.position.set(P.pos.x, P.pos.y + .95, P.pos.z);
  if (model && !model.visible && !selecting) model.visible = true; }
function hpTick(dt) { const P = player; { const want = selecting ? 'none' : 'flex'; if (hpEl.style.display !== want) hpEl.style.display = want; } /* (build 145) only in play: not over the loading or select screens */ if (!P.safe) { P.hp = HP.max; P.hitSeen = P.hitN || 0; P.grace = 0; P.safe = P.pos.clone(); hpDraw(); }
  P.grace = Math.max(0, P.grace - dt);
  // the last safe spot: on the ground, alive, nothing hostile within HP.safeR
  P.safeT = (P.safeT || 0) - dt; if (P.safeT <= 0 && P.grounded && !P.down && P.pos.y > -5) { P.safeT = HP.safeEvery; let near = false;
    for (const G of golems) if (G.alive && Math.hypot(G.pos.x - P.pos.x, G.pos.z - P.pos.z) < HP.safeR) { near = true; break; } if (!near) P.safe.copy(P.pos); }
  const n = (P.hitN || 0) - P.hitSeen; P.hitSeen = P.hitN || 0;
  if (n > 0 && !P.down) { const dmg = P.grace > 0 ? 0 : Math.max(1, P.hitDmg || 1); P.hitDmg = 0;
    if (dmg > 0) { P.hp = Math.max(0, P.hp - dmg); P.grace = HP.iframes; hpDraw(true); shieldHit(dmg); setTimeout(() => hpDraw(), 120); hpVeil.style.opacity = .7; setTimeout(() => { if (!P.down) hpVeil.style.opacity = 0; }, 220);
      if (P.hp <= 0) { P.down = HP.downT; hpVeil.style.opacity = 1; sfxSet('slam', .6, .6, .7);
        if (!P.kd) { P.kd = { ph: 'fly', t: 0, back: true }; P.vel.y = Math.max(P.vel.y, KD.lift); P.grounded = false; } } } }
  else P.hitDmg = 0;
  if (P.down) { P.down -= dt; if (P.down <= 0) { P.down = 0; P.kd = null; P.pos.copy(P.safe); P.vel.set(0, 0, 0); P.hp = HP.max; P.grace = HP.respawnGrace; hpVeil.style.opacity = 0; hpDraw();
      for (let q = 0; q < 20; q++) spark(P.pos.clone().setY(P.pos.y + 1), new THREE.Vector3(rand(-3, 3), rand(0, 4), rand(-3, 3)), rand(.4, .7), rand(.3, .5), 8 + Math.floor(rand(0, 4)), [.6, 1.7, .9], { drag: 2 }); sfxPickup(); } }
  // the grace blink
  shieldTick(dt); // (build 172) no more blinking: the SHIELD shows the hit
}
// POWER (build 147, his: "the loop should be about POWER -- you're a robot, when you kill the robots you suck up their power"): every kill
// bursts POWER MOTES (spark-sheet glints) that hang a beat, then stream into her chest; each one that lands adds to POWER (the counter
// under the HP bar pulses, a soft chime, her glow flashes). What POWER buys is still his call -- for now it is the score the loop grows on.
const POWER = { n: 0, motes: [], per: { fodder: 3, wasp: 2, kasa: 12, robot: 60 } };
const powEl = document.createElement('div');
powEl.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top) + 36px);transform:translateX(-50%);z-index:20;pointer-events:none;display:none;font:800 12px/1 system-ui,sans-serif;letter-spacing:.12em;color:#ff7ad0;text-shadow:0 0 6px #ff2aa8,0 1px 2px #000;transition:transform .12s';
document.body.appendChild(powEl);
function powDraw(kick) { powEl.textContent = '⚡ POWER ' + POWER.n; if (kick) { powEl.style.transform = 'translateX(-50%) scale(1.25)'; setTimeout(() => { powEl.style.transform = 'translateX(-50%)'; }, 110); } }
function powerBurst(p, amt) { // amt motes of 1 power each (capped; a big kill gives bigger motes)
  const n = Math.min(14, amt), each = amt / n;
  for (let i = 0; i < n; i++) POWER.motes.push({ p: p.clone().add(new THREE.Vector3(rand(-.4, .4), rand(0, .8), rand(-.4, .4))), v: new THREE.Vector3(rand(-4, 4), rand(2, 6), rand(-4, 4)), t: -i * .03, amt: each, big: amt > 20 });
}
const HOVER = { fall: 1.6, budget: 2.6, grip: 10 }; // (build 171: "it's not really working") a hard cap once it is in, longer, and the boots catch her
const _bf = new THREE.Vector3();
function bootFx(dt) { // the BOOT JETS: a little flame + sparks out of each sole, down, while she hangs or right after a jump
  const P = player, rec = RECS[charId]; if (!rec || selecting) return; P.bootKick = Math.max(0, (P.bootKick || 0) - dt);
  if (!rec.feetB) { rec.feetB = []; rec.scene.traverse(o => { if (o.isBone && /(Left|Right)Foot$/.test(o.name)) rec.feetB.push(o); }); }
  const k = Math.max(P.hoverK || 0, P.bootKick > 0 ? 1 : 0); if (k < .05 || P.grounded) { P.bootSnd = 0; return; }
  for (const f of rec.feetB) { f.getWorldPosition(_bf); _bf.y -= .06;
    if (Math.random() < .95 * k) puff(_bf, new THREE.Vector3(rand(-.3, .3), -rand(4, 8), rand(-.3, .3)), rand(.16, .26), .2, .04, 0xffe8fa, 0xff3ab0, true, 1, 3); // (build 171) a bigger flame
    if (Math.random() < .5 * k) puff(_bf, new THREE.Vector3(rand(-.5, .5), -rand(1, 3), rand(-.5, .5)), rand(.3, .45), .3, .6, 0x9ff4ff, 0x3060ff, true, .5, 2);
    if (Math.random() < .35 * k) spark(_bf, new THREE.Vector3(rand(-.6, .6), -rand(2, 4), rand(-.6, .6)), rand(.2, .3), rand(.1, .18), Math.floor(rand(0, 4)), [1.9, .7, 1.6], { drag: 3 }); }
  if (!P.bootSnd) { P.bootSnd = 1; sfxSet('whoosh', .18 * k + .08, 1.7, 2); } }
// THE LANDING MARKER (build 170, his: "I need a way to see what I'm going to land on -- the shadows aren't doing it"): a soft dark blob + a
// cyan ring on whatever is under her (blocks, platforms, decks, the ground), shown in the air; the ring tightens and brightens as she nears it.
const LANDM = (() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), new THREE.ShaderMaterial({ uniforms: { uK: { value: 0 } }, transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float uK; varying vec2 vU; void main() { float r = length(vU - .5) * 2.; float blob = (1. - smoothstep(.0, .55, r)) * .55;
      float rr = .62 + .3 * (1. - uK); float ring = smoothstep(.05, .0, abs(r - rr)) ;
      vec3 c = mix(vec3(0.), vec3(.3, 1.6, 2.2), ring); gl_FragColor = vec4(c, max(blob, ring * (.35 + .55 * uK))); }` }));
  m.geometry.rotateX(-Math.PI / 2); m.renderOrder = 4; m.frustumCulled = false; scene.add(m); return m; })();
function landTick() { const P = player, air = !P.grounded && !selecting && !P.kd; LANDM.visible = air; if (!air) return;
  const top = floorBelow(P.pos.x, P.pos.z, P.pos.y + .05), h = P.pos.y - top; LANDM.position.set(P.pos.x, top + .03, P.pos.z);
  LANDM.material.uniforms.uK.value = clamp(1 - h / 6, 0, 1); LANDM.scale.setScalar(.8 + Math.min(h, 8) * .06); }
function powerTick(dt) { const P = player, chest = _v.set(P.pos.x, P.pos.y + 1.1, P.pos.z);
  { const want = selecting ? 'none' : 'block'; if (powEl.style.display !== want) { powEl.style.display = want; powDraw(); } }
  for (let i = POWER.motes.length - 1; i >= 0; i--) { const M = POWER.motes[i]; M.t += dt; if (M.t < 0) continue;
    if (M.t < .35) { M.v.multiplyScalar(Math.exp(-4 * dt)); M.v.y -= 4 * dt; } // the burst hangs a beat
    else { const to = chest.clone().sub(M.p), d = to.length(), sp = 6 + (M.t - .35) * 30; M.v.lerp(to.normalize().multiplyScalar(sp), 1 - Math.exp(-8 * dt)); // then streams in, faster and faster
      if (d < .5 || M.t > 3) { POWER.motes.splice(i, 1); POWER.n += Math.round(M.amt) || 1; powDraw(true); if (Math.random() < .5) sfxSet('ui', .25, 1.6, 2); continue; } }
    M.p.addScaledVector(M.v, dt);
    spark(M.p, M.v.clone().multiplyScalar(-.08), .22, M.big ? .55 : .38, Math.random() < .5 ? Math.floor(rand(0, 4)) : 4 + Math.floor(rand(0, 4)), [1.9, .7, 1.6], { drag: 3, spin: rand(-3, 3) });
  }
}
// SPARKS (build 138, his: "generate a sprite sheet, could be kind of cool"): textures/spark_sheet.webp -- a hand-painted 4x4 sheet
// (gpt-image-2, prompt in tools/spark_sheet_prompt.json): row 0 star glints, 1 rising wisps, 2 crystal flecks, 3 plasma ribbons, small to big.
// One Points cloud (one draw), additive; each spark picks its cell, size, tint, spin, and fades in / out.
const SPARKS = { n: 220 };
{ const g = new THREE.BufferGeometry(), n = SPARKS.n;
  for (const [k, w] of [['position', 3], ['aCell', 1], ['aSize', 1], ['aA', 1], ['aRot', 1], ['aCol', 3]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * w), w).setUsage(THREE.DynamicDrawUsage));
  const tex = new THREE.TextureLoader().load('./textures/spark_sheet.webp?v=' + BUILD); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.ShaderMaterial({ uniforms: { uMap: { value: tex }, uScale: { value: 600 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: `attribute float aCell; attribute float aSize; attribute float aA; attribute float aRot; attribute vec3 aCol; uniform float uScale; varying float vCell; varying float vA; varying float vRot; varying vec3 vCol;
      void main() { vCell = aCell; vA = aA; vRot = aRot; vCol = aCol; vec4 mv = modelViewMatrix * vec4(position, 1.); gl_PointSize = aA > 0. ? aSize * uScale / -mv.z : 0.; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D uMap; varying float vCell; varying float vA; varying float vRot; varying vec3 vCol;
      void main() { vec2 q = gl_PointCoord - .5; float c = cos(vRot), s = sin(vRot); q = vec2(c * q.x - s * q.y, s * q.x + c * q.y) + .5; if (q.x < 0. || q.y < 0. || q.x > 1. || q.y > 1.) discard;
        float col = mod(vCell, 4.), row = floor(vCell / 4.); vec2 uv = vec2((col + q.x) / 4., 1. - (row + q.y) / 4.);
        vec3 t = texture2D(uMap, uv).rgb; gl_FragColor = vec4(t * vCol * vA, 1.); }` });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; scene.add(pts);
  SPARKS.g = g; SPARKS.list = Array.from({ length: n }, () => ({ live: false, p: new THREE.Vector3(), v: new THREE.Vector3() })); SPARKS.head = 0; }
function spark(p, v, life, size, cell, col = 1, o = {}) {
  const S = SPARKS.list[SPARKS.head]; SPARKS.head = (SPARKS.head + 1) % SPARKS.n;
  S.live = true; S.p.copy(p); S.v.copy(v); S.t = 0; S.life = life; S.size = size; S.cell = cell; S.col = typeof col === 'number' ? [col, col, col] : col;
  S.drag = o.drag ?? 1; S.rise = o.rise ?? 0; S.spin = o.spin ?? rand(-2, 2); S.rot = rand(0, 6.28); S.grow = o.grow ?? 0; S.tw = o.tw || 0; }
function updateSparks(dt) {
  const g = SPARKS.g, P = g.attributes.position.array, C = g.attributes.aCell.array, Z = g.attributes.aSize.array, A = g.attributes.aA.array, R = g.attributes.aRot.array, K = g.attributes.aCol.array;
  SPARKS.list.forEach((S, i) => { if (!S.live) { A[i] = 0; return; } S.t += dt; const u = S.t / S.life; if (u >= 1) { S.live = false; A[i] = 0; return; }
    S.v.multiplyScalar(Math.exp(-S.drag * dt)); S.v.y += S.rise * dt; S.p.addScaledVector(S.v, dt); S.rot += S.spin * dt;
    P[i * 3] = S.p.x; P[i * 3 + 1] = S.p.y; P[i * 3 + 2] = S.p.z; C[i] = S.cell; Z[i] = S.size * (1 + S.grow * u); R[i] = S.rot;
    A[i] = Math.min(1, u * 8) * (1 - u) * (S.tw ? .6 + .4 * Math.sin(S.t * S.tw) : 1); K[i * 3] = S.col[0]; K[i * 3 + 1] = S.col[1]; K[i * 3 + 2] = S.col[2]; });
  for (const k of ['position', 'aCell', 'aSize', 'aA', 'aRot', 'aCol']) g.attributes[k].needsUpdate = true;
}
// (build 141, his: "a pretty big hitch when I killed the robot"): each pickup used to ADD its own PointLight -- a change in the scene's light
// count recompiles EVERY lit shader. Now one persistent PICKLIGHT (in the scene from boot, intensity 0 when idle) sits on the nearest pickup.
// And the pickups' own shaders + the green model are WARMED at boot (warmPickups: one of each built far below the level, drawn once, removed).
const PICKLIGHT = new THREE.PointLight(0x60d0ff, 0, 7, 1.6); scene.add(PICKLIGHT);
const CORE = { beamH: 14, beamW: 1.5 };
const CRYSTAL_VS = `varying vec3 vN; varying vec3 vV; varying vec3 vP; void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = position; vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`;
const CRYSTAL_FS = `uniform float uT; uniform float uGlow; varying vec3 vN; varying vec3 vV; varying vec3 vP;
  void main() { vec3 n = normalize(vN); float f = 1. - max(dot(n, vV), 0.); float fr = pow(f, 2.2);
    float fid = fract(sin(dot(floor(n * 4.), vec3(12.9, 78.2, 37.7))) * 43758.5); /* each facet its own shade */
    vec3 deep = vec3(.01, .05, .22), mid = vec3(.06, .38, .85), hot = vec3(.7, 1.5, 2.1);
    vec3 c = mix(deep, mid, .25 + .75 * fid * (.6 + .4 * n.y));
    c += hot * fr * (.55 + .25 * uGlow);
    float glint = pow(max(0., sin(fid * 6.283 + uT * 1.7)), 30.); c += vec3(1.8, 2.2, 2.6) * glint;
    gl_FragColor = vec4(c, 1.); }`;
const BEAM_VS = `varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const BEAM_FS = `uniform float uT; uniform float uA; varying vec2 vU;
  float h(float x) { return fract(sin(x * 91.3) * 43758.5); }
  void main() { float x = vU.x * 2. - 1., y = vU.y;
    float core = exp(-x * x * 140.), sheath = exp(-x * x * 7.), halo = exp(-x * x * 2.2) * .35;
    float lane = floor((x + 1.) * 7.); float st = smoothstep(.55, 1., fract(y * 3.2 - uT * (.55 + h(lane) * .6) + h(lane + 3.))) * exp(-x * x * 9.);
    float wob = .85 + .15 * sin(uT * 13. + y * 9.) * sin(uT * 7.3);
    float vfade = smoothstep(0., .05, y) * pow(1. - y, 1.6);
    vec3 col = vec3(2.6, 3.2, 3.6) * core + vec3(.25, .9, 1.6) * (sheath * .55 + halo) + vec3(.7, 1.7, 2.4) * st * .55;
    gl_FragColor = vec4(col * vfade * wob * uA, 1.); }`;
const FLOOR_FS = `uniform float uT; uniform float uA; varying vec2 vU;
  void main() { vec2 q = vU * 2. - 1.; float r = length(q); float g = exp(-r * r * 6.) * .9 + exp(-r * r * 40.) * 1.2;
    float sw = .5 + .5 * sin(atan(q.y, q.x) * 3. - uT * 1.5 + r * 6.); g *= .8 + .2 * sw;
    gl_FragColor = vec4(vec3(.25, .85, 1.5) * g * (1. - smoothstep(.8, 1., r)) * uA, 1.); }`;
function coreGemGeo() { // a cut crystal: crown point, girdle band, longer pavilion point -- hexagonal
  const top = new THREE.ConeGeometry(.3, .32, 6, 1, true); top.translate(0, .16 + .09, 0);
  const band = new THREE.CylinderGeometry(.3, .3, .18, 6, 1, true);
  const bot = new THREE.ConeGeometry(.3, .62, 6, 1, true); bot.rotateX(Math.PI); bot.translate(0, -.31 - .09, 0);
  const g = mergeGeometries([top, band, bot].map(x => x.toNonIndexed())); g.computeVertexNormals(); return g; }
function dropCore(p) {
  const g = new THREE.Group(), U = { uT: { value: 0 }, uGlow: { value: 0 }, uA: { value: 0 } };
  const crys = new THREE.ShaderMaterial({ uniforms: U, vertexShader: CRYSTAL_VS, fragmentShader: CRYSTAL_FS, toneMapped: false }); crys.flatShading = true;
  const gemG = coreGemGeo(); const flat = gemG.toNonIndexed(); flat.computeVertexNormals();
  const gem = new THREE.Mesh(flat, crys); g.add(gem);
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(.09, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 4.2, 4.5), toneMapped: false })); core.scale.y = 1.6; g.add(core);
  const gold = new THREE.MeshStandardMaterial({ color: 0xffc24a, roughness: .25, metalness: .9, emissive: new THREE.Color(.35, .2, .02) });
  const rings = [];
  for (const [rad, tilt] of [[.58, .55], [.68, -.75]]) { const r = new THREE.Group(); r.add(new THREE.Mesh(new THREE.TorusGeometry(rad, .016, 6, 64), gold));
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2, b = new THREE.Mesh(new THREE.OctahedronGeometry(.035, 0), crys); b.position.set(Math.cos(a) * rad, Math.sin(a) * rad, 0); r.add(b); }
    const piv = new THREE.Group(); piv.rotation.x = Math.PI / 2 + tilt; piv.add(r); g.add(piv); rings.push(r); }
  const shards = []; for (let k = 0; k < 6; k++) { const sh = new THREE.Mesh(gemG, crys); sh.scale.setScalar(rand(.16, .26)); g.add(sh); shards.push(sh); }
  const beamM = new THREE.ShaderMaterial({ uniforms: U, vertexShader: BEAM_VS, fragmentShader: BEAM_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide });
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(CORE.beamW, CORE.beamH), beamM); beam.geometry.translate(0, CORE.beamH / 2, 0); beam.frustumCulled = false; scene.add(beam);
  const floorM = new THREE.ShaderMaterial({ uniforms: U, vertexShader: BEAM_VS, fragmentShader: FLOOR_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), floorM); floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const light = { intensity: 0, color: 0x60d0ff };
  g.position.copy(p); scene.add(g); CORES.push({ g, gem, core, rings, shards, beam, floor, light, U, v: new THREE.Vector3(rand(-2, 2), 6, rand(-2, 2)), t: 0, rest: false });
}
function pickLightTick() { let best = null, bd = 40;
  for (const C of [...CORES, ...GREENS]) { if (C.warm) continue; const d = C.g.position.distanceTo(player.pos); if (d < bd) { bd = d; best = C; } }
  if (!best) { PICKLIGHT.intensity = 0; return; } PICKLIGHT.position.copy(best.g.position).y += .5; PICKLIGHT.color.setHex(best.light.color); PICKLIGHT.intensity = best.light.intensity; }
function updateCores(dt) { const P = player; pickLightTick();
  for (let i = CORES.length - 1; i >= 0; i--) { const C = CORES[i], g = C.g; C.t += dt;
    if (C.warm) { if (C.t > .4) { scene.remove(g); scene.remove(C.beam); scene.remove(C.floor); CORES.splice(i, 1); } continue; } const gy = groundUnder(g.position.x, g.position.z, g.position.y + 1), fl = gy + 1.1;
    if (!C.rest) { C.v.y -= 20 * dt; g.position.addScaledVector(C.v, dt); if (g.position.y < fl && C.v.y < 0) { g.position.y = fl; C.v.set(0, 0, 0); C.rest = true; C.restT = 0;
        for (let q = 0; q < 24; q++) { const a = q / 24 * 6.283; spark(new THREE.Vector3(g.position.x, gy + .2, g.position.z), new THREE.Vector3(Math.sin(a) * 4, rand(.2, 1.4), Math.cos(a) * 4), rand(.5, .8), rand(.35, .6), 8 + (q % 4), 1.3, { drag: 2.5, rise: -4 }); }
        for (let q = 0; q < 4; q++) spark(g.position, new THREE.Vector3(0, 0, 0), .5, 2.2 + q * .4, q, 1.6, { spin: 0 }); } }
    else { C.restT += dt; g.position.y = fl + Math.sin(C.t * 2.2) * .1; }
    const U = C.U; U.uT.value = C.t; const pulse = .5 + .5 * Math.sin(C.t * 4); U.uGlow.value = pulse; U.uA.value = C.rest ? Math.min(1, C.restT * 1.5) : 0;
    C.gem.rotation.y += dt * 1.1; C.core.rotation.y -= dt * 2.5; C.core.scale.set(1 + .2 * pulse, 1.6 * (1 + .2 * pulse), 1 + .2 * pulse);
    C.rings[0].rotation.z += dt * 1.2; C.rings[1].rotation.z -= dt * .8;
    C.shards.forEach((sh, k) => { const a = C.t * .9 + k / 6 * Math.PI * 2; sh.position.set(Math.cos(a) * 1, .15 * Math.sin(C.t * 1.7 + k * 2), Math.sin(a) * 1); sh.rotation.y += dt * 2; sh.rotation.z = .4 * Math.sin(C.t + k); });
    C.light.intensity = 3 + 2 * pulse;
    // the beam: a cylinder billboard (turns about Y to the camera), its base on the ground
    C.beam.position.set(g.position.x, gy, g.position.z); C.beam.rotation.y = Math.atan2(camera.position.x - g.position.x, camera.position.z - g.position.z);
    C.floor.position.set(g.position.x, gy + .04, g.position.z);
    if (C.rest) { // motes spiralling up the beam, twinkles round the gem, a pulse from the base
      if (Math.random() < .55) { const a = rand(0, 6.283), r = rand(.15, .5); spark(new THREE.Vector3(g.position.x + Math.cos(a) * r, gy + rand(0, 1.5), g.position.z + Math.sin(a) * r), new THREE.Vector3(-Math.sin(a) * 1.2, rand(2.5, 5), Math.cos(a) * 1.2), rand(1.4, 2.4), rand(.3, .55), 4 + Math.floor(rand(0, 4)), 1, { drag: .3, spin: rand(-.8, .8) }); }
      if (Math.random() < .12) { const a = rand(0, 6.283); spark(new THREE.Vector3(g.position.x + Math.cos(a) * .2, gy + rand(.5, 3), g.position.z + Math.sin(a) * .2), new THREE.Vector3(0, rand(3, 5), 0), rand(1.5, 2.5), rand(.9, 1.4), 12 + Math.floor(rand(0, 4)), .8, { drag: .2, spin: rand(-1, 1), grow: .6 }); }
      if (Math.random() < .25) spark(g.position.clone().add(new THREE.Vector3(rand(-.7, .7), rand(-.6, .7), rand(-.7, .7))), new THREE.Vector3(0, .2, 0), rand(.4, .7), rand(.5, 1.1), Math.floor(rand(0, 4)), 1.5, { spin: 0, tw: 25 });
      if ((C.t % 1.6) < dt) for (let q = 0; q < 14; q++) { const a = q / 14 * 6.283; spark(new THREE.Vector3(g.position.x, gy + .15, g.position.z), new THREE.Vector3(Math.sin(a) * 2.4, .3, Math.cos(a) * 2.4), .8, .45, 8 + (q % 4), 1, { drag: 1.5 }); } }
    if (C.rest && P.pos.distanceTo(_v.copy(g.position).setY(g.position.y - 1)) < 1.8) { scene.remove(g); scene.remove(C.beam); scene.remove(C.floor); CORES.splice(i, 1); setCharges('vortex');
      for (let q = 0; q < 34; q++) spark(g.position, new THREE.Vector3(rand(-5, 5), rand(1, 8), rand(-5, 5)), rand(.5, .9), rand(.35, .7), 8 + Math.floor(rand(0, 4)), 1.3, { drag: 2, rise: -6 });
      for (let q = 0; q < 16; q++) spark(new THREE.Vector3(g.position.x, gy + rand(0, 8), g.position.z), new THREE.Vector3(rand(-.5, .5), rand(5, 10), rand(-.5, .5)), rand(.5, .8), rand(.8, 1.4), 12 + Math.floor(rand(0, 4)), 1, { drag: .5 });
      for (let q = 0; q < 6; q++) spark(g.position, new THREE.Vector3(0, 0, 0), .45, 2 + q * .5, q % 4, 1.8, { spin: 0 });
      if (!sfxSet('powerup', .8)) sfxPickup(); shake = Math.max(shake, .2); } }
}
function robotDie(R, push) {
  if (!R.alive) return; R.alive = false; R.G.alive = false; powerBurst(R.root.position.clone().setY(R.root.position.y + ROBOT.S * .55), POWER.per.robot); const i = golems.indexOf(R.G); if (i >= 0) golems.splice(i, 1);
  for (const k of Object.keys(R.sec)) { R.sec[k].off = true; for (const pc of R.sec[k].parts) if (pc.alive) robotPiece(R, k, pc, new THREE.Vector3(rand(-1, 1), 0, rand(-1, 1))); if (R.sec[k].frame) R.sec[k].frame.visible = false; }
  const c = R.root.position.clone().setY(R.root.position.y + ROBOT.S * .55); explode(c, 4.5, 1.8, 1, true, 'boom', 'robot'); dropGreen(c.clone()); // (build 141, his: the POWER OF GREEN comes out of the robot)
  if (R.fists) for (const sd of ['L', 'R']) { const F = R.fists[sd]; if (F) { scene.remove(F.j); scene.remove(F.fl); } }
  setTimeout(() => explode(c.clone().add(new THREE.Vector3(rand(-1, 1), rand(0, 1), rand(-1, 1))), 3, 1.2, 1, false), 220);
  R.beam.visible = R.aim.visible = false; R.holes.length = 0;
  setTimeout(() => { scene.remove(R.root); const k = robots.indexOf(R); if (k >= 0) robots.splice(k, 1); }, 300);
  setTimeout(() => { if (!selecting) spawnRobot(R.home[0], R.home[1]); }, ROBOT.respawn * 1000);
}
function updateRobotBits(dt) {
  for (let i = robotBits.length - 1; i >= 0; i--) { const b = robotBits[i]; b.t += dt; const fl = groundUnder(b.o.position.x, b.o.position.z, b.o.position.y + 1) + .25;
    const sinking = b.mode === 'sink' && b.t > b.die;
    if (!sinking && (b.o.position.y > fl || b.v.y > 0)) { b.v.y -= 24 * dt; b.o.position.addScaledVector(b.v, dt); b.o.rotateX(b.w.x * dt); b.o.rotateY(b.w.y * dt); b.o.rotateZ(b.w.z * dt); }
    if (!sinking && b.o.position.y < fl && b.v.y < 0) { b.o.position.y = fl; if (b.v.y < -3) { sfxThud(); puff(b.o.position.clone(), new THREE.Vector3(0, .5, 0), .5, .3, 1, 0xcfc4b0, 0x9a907f, false, .5, 2); } b.v.y *= -.25; b.v.x *= .5; b.v.z *= .5; b.w.multiplyScalar(.4); }
    // (build 122, his: "the parts just sit there and then pop out of existence all at once") each piece goes at its OWN time, its own way:
    // SINK into the ground smoking, FIZZLE away in sparks, or crumble to DUST that the wind carries off
    if (b.die === undefined) { b.die = rand(3, 9) * (b.small ? 1 : 1.3); b.mode = pickOf(Math.random, ['sink', 'sink', 'fizzle', 'dust']); b.s0 = b.o.scale.x; b.f = 0; b.pt = 0; }
    if (b.t > b.die) { b.f += dt; b.pt -= dt; const o = b.o, pos = o.position;
      if (b.mode === 'sink') { pos.y -= dt * .45; o.rotateZ(Math.sin(b.f * 31) * dt * .4); if (b.pt <= 0) { b.pt = .12; puff(pos.clone().setY(fl), new THREE.Vector3(rand(-.3, .3), rand(.6, 1.2), rand(-.3, .3)), rand(.8, 1.3), .2, .8, 0x4a443e, 0x1e1c1a, false, .5, 1, .4); } if (b.f > 2.4) b.gone = 1; }
      else if (b.mode === 'fizzle') { const k = Math.max(0, 1 - b.f / 1.1); o.scale.setScalar(b.s0 * k); o.rotateY(dt * 6);
        if (b.pt <= 0) { b.pt = .04; puff(pos.clone(), new THREE.Vector3(rand(-2, 2), rand(1, 3), rand(-2, 2)), rand(.15, .3), .05, .01, 0xffffd0, 0xff8020, true, 1, 1, -6); } if (k <= 0) { puff(pos.clone(), new THREE.Vector3(0, .6, 0), .5, .2, .6, 0x8a8078, 0x3a3530, false, .5, 2); b.gone = 1; } }
      else { const k = Math.max(0, 1 - b.f / 1.8); o.scale.setScalar(b.s0 * k); pos.x += dt * 1.1; pos.z += dt * .5; pos.y += dt * .35;
        if (b.pt <= 0) { b.pt = .07; puff(pos.clone(), new THREE.Vector3(1.4 + rand(-.3, .3), rand(.2, .6), .6 + rand(-.3, .3)), rand(.6, 1.1), .12, .45, 0xb8a890, 0x6a6050, false, .55, .6); } if (k <= 0) b.gone = 1; } }
    if (b.gone || b.t > 30) { scene.remove(b.o); robotBits.splice(i, 1); } }
}
const ROV = [];
function updateRobots(dt) {
  updateRobotBits(dt); robotLinksDraw(); updateCores(dt); updateBolts(dt);
  const P = player;
  for (const R of robots) {
    if (!R.alive) continue; const J = R.J, rp = R.root.position;
    R.cdP -= dt; R.cdL -= dt; R.cdF -= dt; R.flash = Math.max(0, R.flash - dt);
    for (const H of R.holes) { H.t -= dt; if (H.t > 0) continue; H.t = rand(.05, .11); const p = H.j.getWorldPosition(new THREE.Vector3());   // SMOKING HOLES where a section was
      puff(p, new THREE.Vector3(rand(-.4, .4), rand(1.5, 2.6), rand(-.4, .4)), rand(1, 1.6), .3, 1.4, 0x3a3530, 0x161412, false, .55, .8, .5);
      if (Math.random() < .25) for (let q = 0; q < 4; q++) puff(p, new THREE.Vector3(rand(-3, 3), rand(1, 4), rand(-3, 3)), rand(.15, .3), .05, .01, 0xffffd0, 0xff9020, true, 1, 1, -12); }
    if (R.frameMat) R.frameMat.emissiveIntensity = damp(R.frameMat.emissiveIntensity, .05 + .03 * Math.sin(clock * 9), 6, dt);
    // the STEPPED pose: the mixer advances only every 1/ROBOT.fps s (stop-motion), the body moves every frame
    R.animT += dt; R.clipT = (R.clipT || 0) + dt; if (!ROBOT.stepped || R.animT >= 1 / ROBOT.fps) { R.mx.update(R.animT); R.animT = 0; } // (build 120: smooth by default; MENU > ROBOT MOTION: STEPPED = the stop-motion)
    // FOOTFALLS: a foot that lifts and comes down = a stomp: the body DROPS and springs back (recoil + rebound), a thud, the camera feels it near
    R.feet.forEach((f, i) => { if (!f) return; const y = f.getWorldPosition(_t).y - rp.y; if (y > .55) R.fst[i] = 1; else if (y < .32 && R.fst[i]) { R.fst[i] = 0;
      if (R.cur === 'run' || R.cur === 'jump') { R.bv = -2.4; const near = 1 - clamp(Math.hypot(P.pos.x - rp.x, P.pos.z - rp.z) / 30, 0, 1); if (near > 0) { shake = Math.max(shake, .1 * near); sfxSet('land', .45 * near, .4, .55); } } } });
    R.bv += (-R.by * 140 - R.bv * 11) * dt; R.by += R.bv * dt; R.rs.position.y = R.by;
    if (R.dying) { R.dying += dt; const u = R.dying, dd = ROBOANIM.clips.die.duration;
      if (Math.random() < .5) { const p = R.J.chest.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(rand(-1, 1), rand(-.5, 1), rand(-1, 1))); for (let q = 0; q < 5; q++) puff(p, new THREE.Vector3(rand(-4, 4), rand(1, 5), rand(-4, 4)), rand(.2, .35), .07, .01, 0xffffd0, 0xff8020, true, 1, 1, -12); }
      // (build 134, his: "when you kill him he floats up and dies lying in the air"): the old guess (each section's bounding-sphere centre minus
      // .55 r) sat BELOW a long section lying flat, so the settle LIFTED the body. Now: the true lowest point of everything still showing (armour
      // sections + inner frames), from every 6th vertex in world space
      { let lo = Infinity; R.root.updateMatrixWorld(true);
        R.root.traverse(o => { if (!o.isMesh || !o.visible || o === R.beam || o === R.aim || !o.geometry.attributes.position) return; let vis = true; for (let q = o.parent; q && q !== R.root; q = q.parent) if (!q.visible) { vis = false; break; } if (!vis) return;
          const pa = o.geometry.attributes.position, e = o.matrixWorld.elements, st = Math.max(1, Math.floor(pa.count / 400));
          for (let i = 0; i < pa.count; i += st) { const x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i); const wy = e[1] * x + e[5] * y + e[9] * z + e[13]; if (wy < lo) lo = wy; } });
        if (isFinite(lo)) rp.y = damp(rp.y, rp.y - (lo - groundUnder(rp.x, rp.z, rp.y + 2)), 8, dt); } // (build 120) the body SETTLES on the floor -- it never hovers
      if (u > Math.min(2.6, dd * .85)) robotDie(R, new THREE.Vector3(0, 0, 1)); continue; }
    const dx = P.pos.x - rp.x, dz = P.pos.z - rp.z, d = Math.hypot(dx, dz), want = Math.atan2(dx, dz), see = d < ROBOT.see && !selecting && !P.kd;
    const armL = !R.sec.wrL.off && !R.sec.elL.off && !R.sec.shL.off, armR = !R.sec.wrR.off && !R.sec.elR.off && !R.sec.shR.off, head = !R.sec.head.off;
    if (R.detour) { R.detour.t -= dt; if (R.detour.t <= 0) R.detour = null; }
    let dy = (R.detour ? R.detour.yaw : see ? want : R.yaw) - R.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); R.yaw += clamp(dy, -ROBOT.turn * dt, ROBOT.turn * dt) * (R.act === 'jump' ? .3 : 1);
    let speed = 0;
    if (!R.act) {
      if (see && d < ROBOT.punchR && (armL || armR) && R.cdP <= 0 && Math.abs(dy) < .7) { R.act = R.nextSwipe ? 'swipe' : 'punch'; R.nextSwipe = !R.nextSwipe; R.cdP = ROBOT.cdPunch * .5; robotPlay(R, R.act); }
      else if (see && d > ROBOT.jumpMin && d < ROBOT.jumpMax && (R.cdJ || 0) <= 0 && Math.abs(dy) < .5) { R.act = 'jump'; R.cdJ = ROBOT.cdJump + rand(0, 2); R.jFrom = rp.clone(); R.jTo = P.pos.clone().addScaledVector(P.vel, .5); robotPlay(R, 'jump', .1); }
      else if (see && head && d > ROBOT.laserMin + 4 && d < ROBOT.laserMax && R.cdL <= 0 && Math.abs(dy) < .4) { R.act = 'laser'; R.at = 0; R.cdL = ROBOT.cdLaser + rand(0, 2); robotPlay(R, 'roar', .2); }
      else if (see && (armR || armL) && !(R.fists && (R.fists.L || R.fists.R)) && d > ROBOT.fistMin && d < ROBOT.fistMax && R.cdF <= 0 && Math.abs(dy) < .35) { R.act = 'fist'; R.cdF = ROBOT.cdFist + rand(0, 3); robotPlay(R, 'punch'); }
      else if (see && d > ROBOT.punchR * .75) { speed = ROBOT.speed; robotPlay(R, 'run'); }
      else robotPlay(R, 'idle', .25);
    }
    R.cdJ = (R.cdJ || 0) - dt;
    // MOVE: it runs, and anything made of blocks in its way is CRUSHED (the slice's set pieces + hard boxes still turn it)
    const px0 = rp.x, pz0 = rp.z;
    if (speed > 0) { const fx = Math.sin(R.yaw), fz = Math.cos(R.yaw); robotCrush(R, rp.x + fx * 1.1, rp.z + fz * 1.1);
      const nx = rp.x + fx * speed * dt, nz = rp.z + fz * speed * dt;
      overlaps(nx - 1.1, rp.y + .6, nz - 1.1, nx + 1.1, rp.y + 3.6, nz + 1.1, ROV); if (!ROV.length) { rp.x = nx; rp.z = nz; } else { overlaps(nx - 1.1, rp.y + .6, rp.z - 1.1, nx + 1.1, rp.y + 3.6, rp.z + 1.1, ROV); if (!ROV.length) rp.x = nx; else { overlaps(rp.x - 1.1, rp.y + .6, nz - 1.1, rp.x + 1.1, rp.y + 3.6, nz + 1.1, ROV); if (!ROV.length) rp.z = nz; } } }
    // (build 123, his: "he gets stuck on a building, just trying to walk forward -- break through it, go around it, jump over it") STUCK = running but not
    // getting anywhere for ROBOT.stuck s: first SMASH a wider + taller swath ahead (blocks); if it is something solid, go ROUND it (the first side
    // that is clear 3 m out) for a second; if there is no way round, LEAP over it
    if (speed > 0) { const moved = Math.hypot(rp.x - px0, rp.z - pz0); R.stuckT = moved < speed * dt * .3 ? (R.stuckT || 0) + dt : Math.max(0, (R.stuckT || 0) - dt * 2); }
    if ((R.stuckT || 0) > ROBOT.stuck && !R.act) { R.stuckT = 0; const fx = Math.sin(R.yaw), fz = Math.cos(R.yaw);
      if (!robotCrush(R, rp.x + fx * 2.2, rp.z + fz * 2.2, 2)) { let way = null;
        for (const off of [.6, -.6, 1.1, -1.1, 1.6, -1.6]) { const a = R.yaw + off, cx = rp.x + Math.sin(a) * 3, cz = rp.z + Math.cos(a) * 3; overlaps(cx - 1.1, rp.y + .6, cz - 1.1, cx + 1.1, rp.y + 3.6, cz + 1.1, ROV); if (!ROV.length) { way = a; break; } }
        if (way !== null) R.detour = { yaw: way, t: 1.1 };
        else { R.act = 'jump'; R.jFrom = rp.clone(); R.jTo = rp.clone().add(new THREE.Vector3(fx * 7, 0, fz * 7)); robotPlay(R, 'jump', .1); } } }
    if (R.act !== 'jump') rp.y = damp(rp.y, groundUnder(rp.x, rp.z, rp.y + 1.5), 10, dt);
    R.root.rotation.set(0, R.yaw, 0);
    // ATTACKS, on the clip's clock
    const cd = R.acts[R.cur] ? ROBOANIM.clips[R.cur].duration / (ROBOT.ts[R.cur] || 1) : 1, u = R.clipT / cd;
    if (R.act === 'punch' || R.act === 'swipe') {
      if (u >= (R.act === 'punch' ? .42 : .5) && !R.hitDone) { R.hitDone = true; const fx = Math.sin(R.yaw), fz = Math.cos(R.yaw), ahead = dx * fx + dz * fz;
        if (d < ROBOT.punchR + .8 && ahead > 0 && Math.abs(P.pos.y - rp.y) < 3 && !P.kd) { P.vel.x += fx * 13; P.vel.z += fz * 13; P.vel.y = Math.max(P.vel.y, 6); P.grounded = false; P.blastT = .4; P.hitT = .55; P.hitN++; P.hitDmg = Math.max(P.hitDmg || 0, 3); shake = Math.max(shake, .35); sfxSet('mhit', .8, .7, .8); sfxSet('clang', .5, .7, .8); }
        else sfxSet('whoosh', .55, .55, .7); robotCrush(R, rp.x + Math.sin(R.yaw) * 2.6, rp.z + Math.cos(R.yaw) * 2.6, 1.4); }
      if (u > .92) { R.act = null; R.hitDone = false; } }
    else if (R.act === 'jump') { // the LEAP: it flies the arc at her (the clip rises + drops), and lands in a crushing SLAM
      const [k0, k1] = ROBOANIM.jk || [.2, .55], w = clamp((u - k0) / (k1 - k0), 0, 1); if (u > k0 && u < k1 + .02) { rp.x = R.jFrom.x + (R.jTo.x - R.jFrom.x) * w; rp.z = R.jFrom.z + (R.jTo.z - R.jFrom.z) * w; }
      rp.y = damp(rp.y, groundUnder(rp.x, rp.z, rp.y + 3), 14, dt); // (the clip carries the rise + fall)
      if (u >= k1 && !R.hitDone) { R.hitDone = true; const p = rp.clone().setY(rp.y + .4); robotCrush(R, rp.x, rp.z, 2.6);
        explode(p, 2.6, 1, 1, false, 'boom', 'robot'); shake = Math.max(shake, .5); sfxSet('slam', .8, .6, .7);
        if (Math.hypot(P.pos.x - rp.x, P.pos.z - rp.z) < 4.5 && !P.kd) { const k = P.pos.clone().sub(rp).setY(0).normalize(); P.vel.x += k.x * 11; P.vel.z += k.z * 11; P.vel.y = Math.max(P.vel.y, 7); P.grounded = false; P.blastT = .4; P.hitT = .55; P.hitN++; P.hitDmg = Math.max(P.hitDmg || 0, 3); } }
      if (u > Math.min(.95, (ROBOANIM.jk ? ROBOANIM.jk[1] : .55) + .12)) { R.act = null; R.hitDone = false; } }
    else if (R.act === 'laser') { R.at += dt; const t = R.at, eye = R.eye.getWorldPosition(new THREE.Vector3());
      // (build 125, his: "I don't love his laser eye... just straight lines") THE PLASMA VOLLEY: the eye CHARGES (it flares, sparks are drawn into it), then
      // three glowing bolts with trails, a beat apart, each curving after her; they blast where they land
      const ch = clamp(t / .75, 0, 1); R.eye.material.color.setRGB(3 + ch * 8, .4 + ch * 2, .9 + ch * 4);
      if (t < .75 && Math.random() < .7) { const o = new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize().multiplyScalar(rand(1, 1.8)); puff(eye.clone().add(o), o.clone().multiplyScalar(-2.4), .4, .12, .02, 0xffd0ff, 0xff40c0, true, 1, 0); }
      for (const [k, at] of [[0, .75], [1, .95], [2, 1.15]]) if (t >= at && (R.shots || 0) <= k) { R.shots = k + 1; robotBolt(eye, P.pos.clone().setY(P.pos.y + 1).addScaledVector(P.vel, .35 + k * .1)); sfxSet('plasma', .7, .8, .95); }
      if (t > 1.45) { R.act = null; R.shots = 0; R.eye.material.color.setRGB(3, .4, .9); } }
    else if (R.act === 'fist') { // BOTH fists, a beat apart
      if (u > .4 && !R.f1) { R.f1 = 1; robotFistGo(R, armR ? 'R' : 'L', P.pos.clone().addScaledVector(P.vel, .45)); }
      if (u > .62 && !R.f2) { R.f2 = 1; if (armL && armR) robotFistGo(R, 'L', P.pos.clone().addScaledVector(P.vel, .7).add(new THREE.Vector3(rand(-1.5, 1.5), 0, rand(-1.5, 1.5)))); }
      if (u > .75) { R.act = null; R.f1 = R.f2 = 0; } }
    if (R.beam.visible) { R.beamT -= dt; R.beam.material.opacity = Math.max(0, R.beamT / .22) * .9; if (R.beamT <= 0) R.beam.visible = false; }
    robotFistTick(R, dt);
  }
}
// THE CRUSH: blocks inside a disc of r m at (x, z), from its feet up to its shoulders, come down as rubble (their own material), the rest collapses
function robotCrush(R, x, z, r = 1.3) {
  const rp = R.root.position, y0 = rp.y + .1, y1 = rp.y + ROBOT.S * .85, touched = new Set(); let n = 0;
  for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL) && n < ROBOT.crush; i++) for (let k = Math.floor((z - r) / CELL); k <= Math.floor((z + r) / CELL) && n < ROBOT.crush; k++) {
    if (Math.hypot((i + .5) * CELL - x, (k + .5) * CELL - z) > r) continue;
    for (let j = Math.max(0, Math.floor(y0 / CELL)); j <= Math.floor(y1 / CELL) && n < ROBOT.crush; j++) { const cl = cells.get(key(i, j, k)); if (!cl) continue;
      touched.add(cl.sid); spawnDebris((i + .5) * CELL, (j + .5) * CELL, (k + .5) * CELL, Math.sin(R.yaw) * rand(3, 7) + rand(-2, 2), rand(2, 6), Math.cos(R.yaw) * rand(3, 7) + rand(-2, 2), cl.color, CELL * rand(.5, .85), rand(2.5, 4.5), 8, cl.fam); removeCell(cl); n++; } }
  if (touched.size) { collapse(touched); markHit(touched); cellsDirty(); shake = Math.max(shake, .12);
    // (build 125, his: "when he breaks through walls it should make a noise -- like he's breaking through walls") a stone-break CRASH (at most every .3 s),
    // louder the more came down; a big breach adds the cave-in rumble
    const near = 1 - clamp(Math.hypot(player.pos.x - x, player.pos.z - z) / 40, 0, 1);
    if (near > 0 && clock - (R.crashT || -9) > .3) { R.crashT = clock; sfxSet('crash', Math.min(1, .45 + n / 18) * near, .75, 1.0); if (n > 8) sfxSet('rumble', .55 * near, .8, 1); } }
  return n;
}
// a PLASMA BOLT: a hot core with a trail; it curves toward her (BOLT.turn rad/s) and blasts on whatever it meets
const BOLTS = [], BOLT = { v: 21, turn: 1.6, life: 2.6, geo: new THREE.IcosahedronGeometry(.22, 1), mat: new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, .7, 2.6), toneMapped: false }) };
function robotBolt(from, to) { const m = new THREE.Mesh(BOLT.geo, BOLT.mat); m.position.copy(from); scene.add(m); BOLTS.push({ m, v: to.clone().sub(from).normalize().multiplyScalar(BOLT.v), t: 0 }); }
function updateBolts(dt) { const P = player;
  for (let i = BOLTS.length - 1; i >= 0; i--) { const B = BOLTS[i], p = B.m.position; B.t += dt;
    const want = P.pos.clone().setY(P.pos.y + 1).sub(p).normalize().multiplyScalar(BOLT.v); B.v.lerp(want, Math.min(1, BOLT.turn * dt)).setLength(BOLT.v); p.addScaledVector(B.v, dt);
    B.m.scale.setScalar(.85 + .3 * Math.sin(B.t * 40)); puff(p.clone(), B.v.clone().multiplyScalar(-.08), .35, .3, .05, 0xffb0f0, 0xff2090, true, .9, 2);
    const hitP = P.pos.distanceTo(_v.copy(p).setY(p.y - 1)) < .9 && !P.kd, hitW = solidAt(p) || p.y < groundUnder(p.x, p.z, p.y + 1);
    if (hitP || hitW || B.t > BOLT.life) { scene.remove(B.m); BOLTS.splice(i, 1);
      if (hitP) { const k = B.v.clone().setY(0).normalize(); P.vel.x += k.x * 7; P.vel.z += k.z * 7; P.vel.y = Math.max(P.vel.y, 4); P.grounded = false; P.blastT = .3; P.hitT = .55; P.hitN++; P.hitDmg = Math.max(P.hitDmg || 0, 2); shake = Math.max(shake, .25); }
      explode(p.clone(), 1.3, .7, .6, false); } } }
function robotLine(m, a, b) { const d = b.clone().sub(a), L = d.length(); m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(_up, d.normalize()); m.scale.set(1, L, 1); }
// THE ROCKET FIST: the hand section flies an arc to the spot, digs in with a blast, waits, flies back and re-attaches
// THE ROCKET FISTS (build 123, his: "he has two hands -- why don't they BOTH launch and shoot you... just have rocket fire on the back of the hand"):
// either fist flies an arc at her, digs in with a blast, waits, flies back and re-attaches; a ROCKET FLAME burns on its back the whole way
const RFLAME = { geo: (() => { const g = new THREE.ConeGeometry(.22, 1, 10, 1, true); g.rotateX(Math.PI / 2); g.translate(0, 0, -.5); return g; })(),
  mat: new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 1.3, .35), transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }) };
function robotFistGo(R, side, to) {
  const j = R.J['wr' + side]; if (!j || R.sec['wr' + side].off) return; const wp = j.getWorldPosition(new THREE.Vector3());
  R.fists = R.fists || {}; const fl = new THREE.Mesh(RFLAME.geo, RFLAME.mat); scene.add(fl);
  R.fists[side] = { j, par: j.parent, lp: j.position.clone(), lq: j.quaternion.clone(), ls: j.scale.clone(), from: wp, to: to.setY(groundUnder(to.x, to.z, to.y + 2) + .3), t: 0, st: 'out', fl, prev: wp.clone() };
  scene.attach(j); sfxSet('whoosh', .7, .6, .7); sfxLaunch(); // (attach keeps its true size off the scaled skeleton)
}
function robotFistTick(R, dt) {
  if (!R.fists) return;
  for (const side of ['L', 'R']) { const F = R.fists[side]; if (!F) continue; F.t += dt; const j = F.j;
    if (R.sec['wr' + side].off) { scene.remove(F.fl); R.fists[side] = null; continue; }
    const fire = F.st !== 'stuck';
    if (F.st === 'out') { const u = clamp(F.t / .7, 0, 1); j.position.lerpVectors(F.from, F.to, u); j.position.y += Math.sin(u * Math.PI) * 3;
      if (u >= 1) { F.st = 'stuck'; F.t = 0; explode(F.to.clone(), 1.8, .8, 1, false); const P = player; if (P.pos.distanceTo(F.to) < 2.2 && !P.kd) { P.hitT = .55; P.hitN++; P.hitDmg = Math.max(P.hitDmg || 0, 2); } } }
    else if (F.st === 'stuck') { if (F.t > 1.4) { F.st = 'back'; F.t = 0; F.from2 = j.position.clone(); sfxSet('whoosh', .5, .7, .8); } }
    else { const home = F.par.localToWorld(F.lp.clone()), u = clamp(F.t / .55, 0, 1); j.position.lerpVectors(F.from2, home, u * u); j.position.y += Math.sin(u * Math.PI) * 1.5;
      if (u >= 1) { scene.remove(j); F.par.add(j); j.position.copy(F.lp); j.quaternion.copy(F.lq); j.scale.copy(F.ls); scene.remove(F.fl); R.fists[side] = null; sfxSet('clang', .5, .6, .7); continue; } }
    // it flies KNUCKLES FIRST, the flame out of its back along the flight
    const v = j.position.clone().sub(F.prev); F.prev.copy(j.position);
    if (fire && v.lengthSq() > 1e-6) { const d = v.normalize(); j.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), d);
      F.fl.visible = true; F.fl.position.copy(j.position).addScaledVector(d, -.35); F.fl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.clone().negate());
      F.fl.scale.set(1, 1, 1.4 + Math.random() * .8); puff(F.fl.position.clone().addScaledVector(d, -.6), d.clone().multiplyScalar(-3), .3, .25, .6, 0xffd080, 0xff5020, true, .8, 2); }
    else F.fl.visible = false; }
}
// THE WALK (build 121): the phase runs with the distance it covers (so the feet never skate): legs swing from the hips, the torso bobs on each step and
// twists against them, the arms counter-swing, the head nods; standing, it breathes; attacking, both fists SLAM forward
function golemPose(G, sp, dt) {
  const R = G.rig; if (!R) return; G.wph = (G.wph || 0) + sp * dt * 2.6; G.wk = damp(G.wk || 0, Math.min(1, sp / 1.6), 8, dt);
  const ph = G.wph, w = G.wk, s = Math.sin(ph), c = Math.cos(ph), P = G.piv || GOLEMRIG.piv, L = clamp((G.lunge || 0) / .25, 0, 1) * .7, mk = G.mech ? .3 : 1; // (build 172) a mech walks heavy + level: no cute rocking
  R.legL.rotation.x = s * .62 * w; R.legR.rotation.x = -s * .62 * w;
  R.legL.position.y = P.legL[1] + Math.max(0, -c) * .05 * w; R.legR.position.y = P.legR[1] + Math.max(0, c) * .05 * w; // each foot lifts on its swing
  R.torso.position.y = P.torso[1] + Math.abs(c) * .05 * w - (1 - Math.abs(c)) * .02 * w + Math.sin(clock * 2.2 + G.t) * .008 * (1 - w);
  R.torso.rotation.set(.08 * w + L * .5, s * .16 * w * mk, -s * .06 * w * mk);
  R.armL.rotation.set(-s * .55 * w - L * 2.4, 0, .06); R.armR.rotation.set(s * .55 * w - L * 2.4, 0, -.06);
  R.head.rotation.set(Math.abs(c) * .06 * w * mk - L * .2, -s * .1 * w * mk, 0);
  if (G.wind > 0) R.armR.rotation.set(-1.45, 0, -.15); // (MECH-02) the plasma arm comes up and aims
}
const GOV = [];
function golemBlocked(x, y, z) { overlaps(x - GOLEM.half, y + .05, z - GOLEM.half, x + GOLEM.half, y + GOLEM.height, z + GOLEM.half, GOV); return GOV.length > 0; }
// ---------------------------------------------------------------- KASA (his enemy_01, build 135)
// (his: "an enemy in the enemies folder... a bunch of floating parts that need to be broken apart, his little ribbons dynamic, he basically
// floats around... you shoot him"). models/enemies/enemy_01_parts.glb is his Tripo model WELDED and split into named pieces (Blender, tools
// note in the commit): body / rock_1..8 / rib_1..6 / banner_1..2 / flame_1..4, each rock + flame pivoting on its own centre, each ribbon on its TOP.
// It floats (hover + bob), drifts to keep a firing distance, the rocks ORBIT round it, the ribbons + banners SWAY (a vertex sway weighted
// down their length, lagging its motion), the flames flicker. ROCKS break off one by one (each its own hit points; a blast takes the two
// nearest) -- while half or more still orbit, the body takes HALF damage (the tactic: strip the rocks, then the body). ATTACK: the eye
// flares, then it throws a green FLAME WISP that homes slowly on her (shoot it down, or dodge); a hit knocks her back. Death: every piece
// left flies apart, tumbles, lands and sinks; a green burst.
const KASA = { file: './models/enemies/enemy_01_parts.glb', S: 2.6, hover: 2.4, hp: 6, rockHp: 1, see: 28, near: 8, far: 14, speed: 2.4,
  orbit: .55, fireEvery: [2.8, 4.2], flare: .6, bolt: { v: 7.5, turn: 1.6, life: 4.5, r: .7, push: 9 }, respawn: 25, sway: .035,
  homes: [[-26, 46], [44, 12]] }; // (build 144) out past the quiet ring
let KASAGLB = null; const kasas = [], kbolts = [];
function kasaClothMat(base, U) { // the body material + a sway down the cloth (weight = how far below its pivot the vertex hangs)
  const m = base.clone(); m.onBeforeCompile = sh => { sh.uniforms.uKT = U.t; sh.uniforms.uLag = U.lag;
    sh.vertexShader = 'uniform float uKT; uniform vec3 uLag; attribute float aSw;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float kph = uKT * 2.3 + position.y * 7.0 + modelMatrix[3].x * 3.1 + modelMatrix[3].z * 2.3;
      transformed.x += (sin(kph) * ${KASA.sway.toFixed(3)} - uLag.x) * aSw; transformed.z += (cos(kph * .83) * ${(KASA.sway * .8).toFixed(3)} - uLag.z) * aSw;
      transformed.y += abs(uLag.x + uLag.z) * -.3 * aSw;`); };
  m.customProgramCacheKey = () => 'kasacloth'; return m; }
function spawnKasa(x, z) {
  if (!KASAGLB) { gltfLoader.load(KASA.file + '?v=' + BUILD, g => { KASAGLB = g; spawnKasa(x, z); }, undefined, e => console.warn('kasa', e)); return; }
  const root = KASAGLB.scene.clone(true), S = KASA.S, U = { t: { value: 0 }, lag: { value: new THREE.Vector3() } };
  root.scale.setScalar(S); const K = { root, U, hp: KASA.hp, alive: true, home: [x, z], vel: new THREE.Vector3(), t: rand(0, 9), cd: rand(1.5, 3), flareT: 0,
    rocks: [], cloth: [], flames: [], body: null, yaw: 0, orb: rand(0, 6.28), dead: null, flash: 0 };
  const mats = new Map(), clothMats = new Map();
  root.traverse(o => { if (!o.isMesh) return; o.castShadow = true; o.frustumCulled = false; const kind = o.name.split('_')[0];
    let m = mats.get(o.material); if (!m) { m = o.material.clone(); glowPatch(m, { kC: 2.6, vC: .45 }); m.emissive = new THREE.Color(0); mats.set(o.material, m); }
    if (kind === 'rib' || kind === 'banner') { let c = clothMats.get(o.material); if (!c) { c = kasaClothMat(m, U); clothMats.set(o.material, c); } c.side = THREE.DoubleSide;
      const pa = o.geometry.attributes.position, n = pa.count; o.geometry.computeBoundingBox(); const len = Math.max(.02, -o.geometry.boundingBox.min.y), w = new Float32Array(n);
      for (let i = 0; i < n; i++) w[i] = Math.pow(clamp(-pa.getY(i) / len, 0, 1), 1.4); o.geometry = o.geometry.clone(); o.geometry.setAttribute('aSw', new THREE.BufferAttribute(w, 1)); o.material = c; K.cloth.push(o); }
    else { o.material = m; if (kind === 'rock') K.rocks.push({ m: o, rest: o.position.clone(), hp: KASA.rockHp, alive: true, spin: new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(.8), ph: rand(0, 6.28) });
      else if (kind === 'flame') K.flames.push({ m: o, rest: o.position.clone(), ph: rand(0, 6.28) }); else if (kind === 'body') K.body = o; } });
  K.mats = [...mats.values(), ...clothMats.values()];
  const y = groundUnder(x, z, 40) + KASA.hover; root.position.set(x, y, z); scene.add(root);
  K.G = { kasa: K, pos: new THREE.Vector3(), alive: true, drop: 0, hp: 1, r: .32 * S, h: .86 * S, cy: .43 * S, vel: new THREE.Vector3(), yaw: 0, m: root };
  golems.push(K.G); kasas.push(K); if (CUR) (CUR.kasas = CUR.kasas || []).push(K);
  return K;
}
function kasaRockBreak(K, R, push) {
  if (!R.alive) return; R.alive = false; const p = R.m.getWorldPosition(new THREE.Vector3()); R.m.visible = false;
  for (let q = 0; q < 7; q++) spawnDebris(p.x + rand(-.2, .2), p.y + rand(-.2, .2), p.z + rand(-.2, .2), (push ? push.x * 3 : 0) + rand(-4, 4), rand(2, 6), (push ? push.z * 3 : 0) + rand(-4, 4), jitter(0xc99a64, .1), rand(.12, .26), rand(1.5, 3), 12);
  for (let q = 0; q < 10; q++) puff(p, new THREE.Vector3(rand(-3, 3), rand(-1, 3), rand(-3, 3)), rand(.3, .5), .25, .05, 0xd0fff0, 0x30ffb0, true, 1, 2); // the rune's glow escaping
  sfxSet('imp_rock', .7, .85, 1.05); sfxSet('stone', .4, .8, 1);
}
function kasaHurt(K, dmg, push, at) {
  if (!K.alive) return; push = push ? push.clone() : new THREE.Vector3();
  const live = K.rocks.filter(r => r.alive);
  // a shot that lands on a rock breaks the rock (bulletHit passes `at`); a blast (dmg >= 3) takes the two nearest rocks too
  if (at) { let best = null, bd = .55 * KASA.S * .3 + .25; for (const R of live) { const d = R.m.getWorldPosition(_v).distanceTo(at); if (d < bd) { bd = d; best = R; } }
    if (best) { best.hp -= dmg; K.flash = .08; sfxSet('imp_rock', .45, 1, 1.2); if (best.hp <= 0) kasaRockBreak(K, best, push); return; } }
  if (dmg >= 3) { const c = K.root.position; live.sort((a, b) => a.m.getWorldPosition(_v).distanceTo(c) - b.m.getWorldPosition(_t).distanceTo(c)); for (const R of live.slice(0, 2)) kasaRockBreak(K, R, push); }
  const shield = K.rocks.filter(r => r.alive).length > K.rocks.length / 2;
  K.hp -= dmg * (shield ? .5 : 1); K.flash = .15; push.y = 0; if (push.lengthSq() > .01) K.vel.addScaledVector(push.normalize(), 3);
  sfxSet(shield ? 'clang' : 'imp_metal', .5, .8, 1); if (K.hp <= 0) kasaDie(K, push);
}
function kasaCuts(body) { // the body's triangles in 6 chunks: 3 sectors round its vertical axis x top / bottom (cached on the geometry)
  const g = body.geometry; if (g.userData.cuts) return g.userData.cuts; g.computeBoundingBox(); const bb = g.boundingBox, cy = (bb.min.y + bb.max.y) / 2;
  const pos = g.attributes.position, uv = g.attributes.uv, idx = g.index ? g.index.array : [...Array(pos.count).keys()], P = [...Array(6)].map(() => []), U = [...Array(6)].map(() => []);
  for (let t = 0; t < idx.length; t += 3) { let x = 0, y = 0, z = 0; for (let k = 0; k < 3; k++) { x += pos.getX(idx[t + k]); y += pos.getY(idx[t + k]); z += pos.getZ(idx[t + k]); }
    const sec = Math.floor(((Math.atan2(z, x) + Math.PI) / (2 * Math.PI)) * 3) % 3, b = sec + (y / 3 > cy ? 3 : 0);
    for (let k = 0; k < 3; k++) { const v = idx[t + k]; P[b].push(pos.getX(v), pos.getY(v), pos.getZ(v)); if (uv) U[b].push(uv.getX(v), uv.getY(v)); } }
  return (g.userData.cuts = P.map((p, b) => { if (!p.length) return null; const n = new THREE.BufferGeometry(); n.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); if (uv) n.setAttribute('uv', new THREE.Float32BufferAttribute(U[b], 2)); n.computeVertexNormals(); return n; }).filter(Boolean)); }
function kasaDie(K, push) {
  K.alive = false; K.G.alive = false; powerBurst(K.root.position.clone().setY(K.root.position.y + 1.4), POWER.per.kasa); const i = golems.indexOf(K.G); if (i >= 0) golems.splice(i, 1);
  const c = K.root.position.clone().setY(K.root.position.y + .55 * KASA.S);
  for (let q = 0; q < 26; q++) puff(c, new THREE.Vector3(rand(-1, 1), rand(-.4, 1.2), rand(-1, 1)).multiplyScalar(rand(3, 8)), rand(.4, .8), .5, 1.6, 0xe0fff4, 0x20e0a0, true, .95, 2.2);
  flash.color.setHex(0x40ffc0); flash.position.copy(c); flash.intensity = 50; shake = Math.max(shake, .35); sfxSet('plasmaHit', .8, .7, .85); sfxSet('boom', .5, .9, 1.05);
  // (build 154, his: "the first flying enemy does the same thing -- it needs to blow into pieces"): the BODY (one mesh) is CUT into chunks
  // (its triangles by sector round its axis x top / bottom, once per model -- kasaCuts) and every chunk, rock, ribbon and banner flies off
  // spinning, lands, then sinks / fizzles / dusts like the robot parts; the flames burst into green sparks.
  K.root.updateMatrixWorld(true); const flingK = (geo, mat, wm, k) => { geo.computeBoundingBox(); const ctr = geo.boundingBox.getCenter(new THREE.Vector3());
      const g2 = geo.clone(); g2.translate(-ctr.x, -ctr.y, -ctr.z); const m = new THREE.Mesh(g2, mat); m.castShadow = true;
      wm.clone().multiply(new THREE.Matrix4().makeTranslation(ctr.x, ctr.y, ctr.z)).decompose(m.position, m.quaternion, m.scale); scene.add(m);
      const d = m.position.clone().sub(c); d.y = Math.max(d.y, 0) + .3; d.normalize();
      robotBits.push({ o: m, v: d.multiplyScalar(rand(4, 9) * k).add(new THREE.Vector3(push.x * 3, rand(2, 6), push.z * 3)), w: new THREE.Vector3(rand(-8, 8), rand(-6, 6), rand(-8, 8)), t: 0, small: 1 }); };
  if (K.body) for (const geo of kasaCuts(K.body)) flingK(geo, K.body.material, K.body.matrixWorld, 1);
  for (const R of K.rocks) if (R.alive) flingK(R.m.geometry, R.m.material, R.m.matrixWorld, 1.2);
  for (const o of K.cloth) flingK(o.geometry, o.material, o.matrixWorld, .7);
  for (const F of K.flames) { const p = F.m.getWorldPosition(new THREE.Vector3()); for (let q = 0; q < 8; q++) spark(p, new THREE.Vector3(rand(-3, 3), rand(1, 4), rand(-3, 3)), rand(.4, .7), rand(.2, .4), 4 + Math.floor(rand(0, 4)), [.5, 1.8, 1], { drag: 2 }); }
  K.dead = [];
  scene.remove(K.root); K.deadT = 0; dropCore(c.clone()); // (build 141) the Kasa drops the crystal core (the robot drops the green)
}
function kasaBolt(K) {
  const p = K.root.position.clone().add(new THREE.Vector3(0, .62 * KASA.S, 0)), aim = player.pos.clone().add(new THREE.Vector3(0, 1, 0)).sub(p).normalize();
  kbolts.push({ p, v: aim.multiplyScalar(KASA.bolt.v), t: 0 }); sfxSet('whoosh', .5, .6, .7);
}
const _kq = new THREE.Quaternion(), _ke = new THREE.Euler();
function updateKasas(dt) {
  const P = player;
  for (let i = kasas.length - 1; i >= 0; i--) { const K = kasas[i];
    if (!K.alive) { K.deadT += dt; if (K.deadT > .5) { kasas.splice(i, 1); const h = K.home; setTimeout(() => { if (!selecting) spawnKasa(h[0], h[1]); }, KASA.respawn * 1000); } continue; }
    K.t += dt; K.U.t.value = K.t; const r = K.root.position, S = KASA.S;
    const dx = P.pos.x - r.x, dz = P.pos.z - r.z, d = Math.hypot(dx, dz), see = d < KASA.see && !selecting;
    // drift: close in to `far`, back off inside `near`, circle a little in between; float at `hover` over the ground, bobbing
    const want = new THREE.Vector3(); if (see) { const ux = dx / (d || 1), uz = dz / (d || 1); const radial = d > KASA.far ? 1 : d < KASA.near ? -1 : 0;
      want.set(ux * radial - uz * .45, 0, uz * radial + ux * .45).multiplyScalar(KASA.speed); }
    else { want.set(K.home[0] - r.x, 0, K.home[1] - r.z); if (want.length() > 1) want.setLength(KASA.speed * .5); else want.set(0, 0, 0); }
    K.vel.x = damp(K.vel.x, want.x, 1.5, dt); K.vel.z = damp(K.vel.z, want.z, 1.5, dt); K.vel.add(K.G.vel); K.G.vel.set(0, 0, 0);
    r.x += K.vel.x * dt; r.z += K.vel.z * dt;
    const gy = groundUnder(r.x, r.z, r.y + 2); r.y = damp(r.y, gy + KASA.hover + Math.sin(K.t * 1.3) * .25, 2.2, dt);
    // face her (slowly), lean into the drift
    if (see) { let dy = Math.atan2(dx, dz) - K.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); K.yaw += clamp(dy, -1.5 * dt, 1.5 * dt); }
    K.root.rotation.set(clamp(K.vel.z * .05, -.2, .2) * Math.cos(K.yaw) * 0, K.yaw, 0); K.root.rotateX(clamp((K.vel.x * Math.sin(K.yaw) + K.vel.z * Math.cos(K.yaw)) * .045, -.18, .18));
    // the cloth lags the drift (in the model's own frame)
    _v.set(K.vel.x, 0, K.vel.z).applyAxisAngle(new THREE.Vector3(0, 1, 0), -K.yaw).multiplyScalar(.012); K.U.lag.value.lerp(_v, 1 - Math.exp(-3 * dt));
    // rocks orbit + tumble; flames flicker
    K.orb += KASA.orbit * dt; const ca = Math.cos(K.orb), sa = Math.sin(K.orb);
    for (const R of K.rocks) if (R.alive) { const q = R.rest; R.m.position.set(q.x * ca + q.z * sa, q.y + Math.sin(K.t * 1.7 + R.ph) * .025, -q.x * sa + q.z * ca); R.m.rotation.x += R.spin.x * dt; R.m.rotation.y += R.spin.y * dt; R.m.rotation.z += R.spin.z * dt; }
    for (const F of K.flames) { const f = Math.sin(K.t * 9 + F.ph) * .5 + Math.sin(K.t * 15.3 + F.ph * 2) * .5; F.m.scale.set(1 - f * .07, 1 + f * .14, 1 - f * .07); F.m.position.y = F.rest.y + Math.sin(K.t * 2 + F.ph) * .02; }
    // the hit flash + the eye flare before a throw
    K.flash = Math.max(0, K.flash - dt); const fl = K.flareT > 0 ? (1 - K.flareT / KASA.flare) * .8 : 0;
    for (const m of K.mats) m.emissive.setRGB(K.flash * 6 + fl * .1, K.flash * 6 + fl * 1.2, K.flash * 6 + fl * .9);
    if (see && K.flareT <= 0) { K.cd -= dt; if (K.cd <= 0) K.flareT = KASA.flare; }
    if (K.flareT > 0) { K.flareT -= dt; if (K.flareT <= 0) { kasaBolt(K); K.cd = rand(...KASA.fireEvery); } }
    K.G.pos.set(r.x, r.y + .13 * S, r.z);
  }
  // the flame wisps: home slowly on her, trail green flame, burst on her / the ground / a shot
  for (let i = kbolts.length - 1; i >= 0; i--) { const B = kbolts[i]; B.t += dt;
    const to = P.pos.clone().add(new THREE.Vector3(0, 1, 0)).sub(B.p).normalize().multiplyScalar(KASA.bolt.v); B.v.lerp(to, 1 - Math.exp(-KASA.bolt.turn * dt)); B.p.addScaledVector(B.v, dt);
    puff(B.p, B.v.clone().multiplyScalar(-.15).add(new THREE.Vector3(rand(-.4, .4), rand(.2, .9), rand(-.4, .4))), rand(.25, .4), .45, .1, 0xe8fff4, 0x20e8a0, true, .95, 1.5, 2);
    const hitP = B.p.distanceTo(P.pos.clone().setY(P.pos.y + 1)) < KASA.bolt.r && !P.kd, gnd = B.p.y < groundUnder(B.p.x, B.p.z, B.p.y + .5) + .1;
    if (hitP || gnd || B.t > KASA.bolt.life || B.dead) {
      for (let q = 0; q < 14; q++) puff(B.p, new THREE.Vector3(rand(-3, 3), rand(0, 3), rand(-3, 3)), rand(.3, .5), .35, .05, 0xe8fff4, 0x20e8a0, true, 1, 2);
      if (hitP) { const k = B.v.clone().setY(0).normalize(); P.vel.x += k.x * KASA.bolt.push; P.vel.z += k.z * KASA.bolt.push; P.vel.y = Math.max(P.vel.y, 5); P.grounded = false; P.blastT = .35; P.hitT = .55; P.hitN++; P.hitDmg = Math.max(P.hitDmg || 0, 2); shake = Math.max(shake, .3); sfxSet('plasmaHit', .7, .9, 1.1); }
      else sfxSet('plasmaHit', .35, 1.1, 1.3);
      kbolts.splice(i, 1); }
  }
}
function kasaShot(p) { // bulletHit: a shot that meets a wisp pops it
  for (const B of kbolts) if (!B.dead && B.p.distanceTo(p) < .55) { B.dead = true; return true; } return false; }
// ---------------------------------------------------------------- WASPS (his enemy_wasp, build 137)
// (his: "a wasp enemy that needs to be rigged and then he can become an enemy"). RIG (non-humanoid, so our own, Blender -- the script is in
// the commit note): the Tripo mesh WELDED, split; the body SKINNED to three bones (thorax -> head, abdomen; weights blended across the neck +
// the waist), the wings / antennae / scythe blades / claws are rigid pieces with their own pivots (wing roots, antenna bases, blade tops),
// attached to thorax / head here. models/enemies/enemy_wasp_rig.glb.
// A SWARM enemy (FLOW FIRST: fodder you cut through): 2 hits. They hover 2.5-4 m up and CIRCLE her at 6-9 m, buzzing; ONE at a time
// (WASP.slots) takes a turn: the abdomen curls under, the wings scream, a short wind-up, then it DIVES at her stinger-first; a miss
// overshoots and climbs back. Death: the wings snap off and flutter down, the body tumbles to the ground with a burst of yellow ichor.
const WASP = { file: './models/enemies/enemy_wasp_rig.glb', S: 1.9, hp: 1, ring: [6, 9], fly: [2.6, 4], speed: 7, dive: 17, wind: .55, cd: [1.6, 3.4],
  slots: 1, push: 8, flapHz: 14, respawn: 18, swarms: [[34, 32, 3], [-42, 22, 3]] }; // (build 144) out past the quiet ring
let WASPGLB = null; const wasps = [];
function spawnWasp(x, z, home) {
  if (!WASPGLB) { gltfLoader.load(WASP.file + '?v=' + BUILD, g => { WASPGLB = g; spawnWasp(x, z, home); }, undefined, e => console.warn('wasp', e)); return; }
  const root = new THREE.Group(), model = skClone(WASPGLB.scene); root.add(model); model.scale.setScalar(WASP.S);
  const B = {}; model.traverse(o => { if (o.isBone) B[o.name] = o; if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; if (!o.material.userData.wg) { o.material = o.material.clone(); o.material.userData.wg = 1; glowPatch(o.material, { kC: 2.2, vC: .45, kM: 1.6, vM: .4 }); o.material.emissive = new THREE.Color(0); } } });
  model.updateMatrixWorld(true); const P = {};
  for (const n of ['wing_up_L', 'wing_up_R', 'wing_lo_L', 'wing_lo_R', 'ant_L', 'ant_R', 'blade_L', 'blade_R', 'claw_L', 'claw_R']) { const o = model.getObjectByName(n); if (!o) continue;
    (n.startsWith('ant') ? B.head : B.thorax).attach(o); P[n] = { o, q: o.quaternion.clone() }; }
  const W = { root, model, B, P, rq: { head: B.head.quaternion.clone(), abdomen: B.abdomen.quaternion.clone() }, hp: WASP.hp, alive: true, home: home || [x, z],
    vel: new THREE.Vector3(), t: rand(0, 9), ang: rand(0, 6.28), rad: rand(...WASP.ring), alt: rand(...WASP.fly), cd: rand(...WASP.cd), st: 'circle', st_t: 0, yaw: 0, flash: 0, mats: [] };
  model.traverse(o => { if (o.isMesh && !W.mats.includes(o.material)) W.mats.push(o.material); });
  model.traverse(o => { if (o.isSkinnedMesh) W.body = o; });
  root.position.set(x, groundUnder(x, z, 40) + W.alt, z); scene.add(root);
  W.G = { wasp: W, pos: new THREE.Vector3(), alive: true, drop: 0, hp: 1, r: .55, h: 1.1, cy: .55, vel: new THREE.Vector3(), yaw: 0, m: root };
  golems.push(W.G); wasps.push(W); return W;
}
function waspHurt(W, dmg, push) {
  if (!W.alive) return; W.hp -= dmg; W.flash = .12; if (push) { _v.copy(push).setY(0); if (_v.lengthSq() > .01) W.vel.addScaledVector(_v.normalize(), 6); }
  if (W.st === 'wind' || W.st === 'dive') { W.st = 'recover'; W.st_t = 0; } // a hit knocks it out of its attack
  sfxSet('mhit', .45, 1.2, 1.4); if (W.hp <= 0) waspDie(W, push || new THREE.Vector3());
}
function waspCuts(W) { // the skinned body split by its dominant bone (thorax / head / abdomen), in bind space; cached on the GLB
  if (WASPGLB.cuts) return WASPGLB.cuts; const sk = W.body.skeleton, g = W.body.geometry, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, pos = g.attributes.position;
  const idx = g.index ? g.index.array : [...Array(pos.count).keys()], out = [];
  for (const bone of ['thorax', 'head', 'abdomen']) { const bi = sk.bones.findIndex(b => b.name === bone); if (bi < 0) continue; const dom = v => { let best = -1, bw = -1; for (let k = 0; k < 4; k++) { const w = sw.getComponent(v, k); if (w > bw) { bw = w; best = si.getComponent(v, k); } } return best; };
    const P = []; for (let t = 0; t < idx.length; t += 3) { const a = idx[t], b = idx[t + 1], c2 = idx[t + 2]; if (dom(a) !== bi) continue; for (const v of [a, b, c2]) P.push(pos.getX(v), pos.getY(v), pos.getZ(v)); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.computeVertexNormals();
    if (g.attributes.uv) { const U = []; for (let t = 0; t < idx.length; t += 3) { if (dom(idx[t]) !== bi) continue; for (const v of [idx[t], idx[t + 1], idx[t + 2]]) U.push(g.attributes.uv.getX(v), g.attributes.uv.getY(v)); } geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); }
    out.push({ bone, bi, geo }); }
  return (WASPGLB.cuts = out); }
function waspDie(W, push) {
  W.alive = false; W.G.alive = false; powerBurst(W.root.position, POWER.per.wasp); const i = golems.indexOf(W.G); if (i >= 0) golems.splice(i, 1);
  const c = W.root.position.clone().setY(W.root.position.y + .3);
  for (let q = 0; q < 16; q++) puff(c, new THREE.Vector3(rand(-4, 4), rand(-1, 4), rand(-4, 4)), rand(.3, .55), .18, .5, 0xfff080, 0xc08a10, false, .9, 2.5, -6); // ichor
  for (let q = 0; q < 10; q++) puff(c, new THREE.Vector3(rand(-6, 6), rand(0, 5), rand(-6, 6)), rand(.2, .35), .1, .02, 0xffffff, 0xffd040, true, 1, 1.5, -10);
  sfxSet('imp_knock', .6, 1.1, 1.3); sfxSet('mhit', .6, .8, .95); shake = Math.max(shake, .12);
  // (build 153, his: "the wings come off, the body falls and then just disappears -- break it up"): it BURSTS APART. Every rigid piece
  // (wings, antennae, scythe blades, claws) and the body cut into HEAD / THORAX / ABDOMEN (each vertex goes with the bone it follows most;
  // the cut is made once per model, waspCuts) fly off with their own spin, land, and go the robot-parts way (sink / fizzle / dust).
  W.model.updateMatrixWorld(true); const cuts = waspCuts(W), mk = (geo, mat, wm) => { geo.computeBoundingBox(); const ctr = geo.boundingBox.getCenter(new THREE.Vector3());
      const g2 = geo.clone(); g2.translate(-ctr.x, -ctr.y, -ctr.z); const m = new THREE.Mesh(g2, mat); m.castShadow = true;
      wm.clone().multiply(new THREE.Matrix4().makeTranslation(ctr.x, ctr.y, ctr.z)).decompose(m.position, m.quaternion, m.scale); scene.add(m); return m; };
  const fling = (o, k) => { const d = o.position.clone().sub(c); d.y = Math.max(d.y, 0) + .3; d.normalize();
    robotBits.push({ o, v: d.multiplyScalar(rand(3, 7) * k).add(new THREE.Vector3(push.x * 3 + W.vel.x * .3, rand(2, 5), push.z * 3 + W.vel.z * .3)), w: new THREE.Vector3(rand(-10, 10), rand(-8, 8), rand(-10, 10)), t: 0, small: 1 }); };
  for (const n in W.P) { const o = W.P[n].o; fling(mk(o.geometry, o.material, o.matrixWorld), n.startsWith('wing') ? .6 : 1); }
  for (const cut of cuts) { const B = W.B[cut.bone], wm = W.body.matrixWorld.clone().multiply(W.body.bindMatrixInverse).multiply(B.matrixWorld).multiply(W.body.skeleton.boneInverses[cut.bi]).multiply(W.body.bindMatrix);
    fling(mk(cut.geo, W.body.material, wm), .8); }
  for (let q = 0; q < 14; q++) spark(c, new THREE.Vector3(rand(-5, 5), rand(0, 6), rand(-5, 5)), rand(.3, .5), rand(.2, .4), 8 + Math.floor(rand(0, 4)), [1.9, 1.5, .4], { drag: 2, rise: -6 });
  scene.remove(W.root);
  W.deadT = 0;
}
let _buzz = null;
function buzzTick(near, angry) { // one shared buzz voice, its loudness from the nearest wasp, its pitch up while one winds up / dives
  if (!AC) return; if (!_buzz) { const o = AC.createOscillator(), o2 = AC.createOscillator(), lf = AC.createOscillator(), lg = AC.createGain(), f = AC.createBiquadFilter(), g = AC.createGain();
    o.type = 'sawtooth'; o2.type = 'sawtooth'; o.frequency.value = 170; o2.frequency.value = 173.5; lf.frequency.value = 28; lg.gain.value = 22; lf.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency);
    f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = .9; g.gain.value = 0; o.connect(f); o2.connect(f); f.connect(g); g.connect(OUT()); o.start(); o2.start(); lf.start(); _buzz = { o, o2, g, f }; }
  const t = AC.currentTime, v = clamp(1 - near / 22, 0, 1) * .09;
  _buzz.g.gain.setTargetAtTime(v, t, .08); _buzz.o.frequency.setTargetAtTime(angry ? 250 : 170, t, .1); _buzz.o2.frequency.setTargetAtTime(angry ? 254 : 173.5, t, .1); _buzz.f.frequency.setTargetAtTime(angry ? 1500 : 900, t, .1);
}
const _wsq = new THREE.Quaternion(), _wsx = new THREE.Vector3(1, 0, 0), _wsy = new THREE.Vector3(0, 1, 0), _wsz = new THREE.Vector3(0, 0, 1);
function updateWasps(dt) {
  const P = player; let near = 99, angry = false, diving = wasps.filter(w => w.alive && (w.st === 'wind' || w.st === 'dive')).length;
  for (let i = wasps.length - 1; i >= 0; i--) { const W = wasps[i];
    if (!W.alive) { W.deadT += dt; if (W.deadT > .5) { wasps.splice(i, 1); const h = W.home; setTimeout(() => { if (!selecting) spawnWasp(h[0] + rand(-3, 3), h[1] + rand(-3, 3), h); }, WASP.respawn * 1000); } continue; }
    W.t += dt; W.st_t += dt; const r = W.root.position, dx = P.pos.x - r.x, dz = P.pos.z - r.z, d = Math.hypot(dx, dz), see = d < 30 && !selecting; near = Math.min(near, Math.hypot(dx, dz, P.pos.y - r.y));
    const gy = groundUnder(r.x, r.z, r.y + 1); let want = new THREE.Vector3(), curl = 0, flapK = 1, face = Math.atan2(dx, dz);
    if (W.st === 'circle') { // orbit her at its own radius + height, weaving
      if (see) { W.ang += dt * .7 * (W.rad < 7.5 ? 1 : -1); const tx = P.pos.x + Math.sin(W.ang) * W.rad, tz = P.pos.z + Math.cos(W.ang) * W.rad;
        want.set(tx - r.x, 0, tz - r.z); if (want.length() > 1) want.setLength(WASP.speed); else want.multiplyScalar(WASP.speed);
        W.cd -= dt; if (W.cd <= 0 && diving < WASP.slots && d < 14) { W.st = 'wind'; W.st_t = 0; diving++; } }
      else { want.set(W.home[0] - r.x, 0, W.home[1] - r.z); if (want.length() > 1) want.setLength(WASP.speed * .5); }
      want.y = (Math.max(gy, P.pos.y) + W.alt + Math.sin(W.t * 2.1) * .35 - r.y) * 2.5; }
    else if (W.st === 'wind') { // hangs, curls the stinger under, wings scream -- then commits
      want.set(-dx, 0, -dz).setLength(1.2); want.y = (P.pos.y + W.alt + .6 - r.y) * 2; curl = Math.min(1, W.st_t / WASP.wind); flapK = 1.6; angry = true;
      if (W.st_t > WASP.wind) { W.st = 'dive'; W.st_t = 0; W.aim = P.pos.clone().add(new THREE.Vector3(0, .9, 0)).sub(r).normalize(); W.vel.copy(W.aim).multiplyScalar(WASP.dive); sfxSet('whoosh', .5, 1.3, 1.5); } }
    else if (W.st === 'dive') { curl = 1; flapK = 1.4; angry = true; face = Math.atan2(W.aim.x, W.aim.z);
      const hb = r.clone().add(W.aim.clone().multiplyScalar(.6));
      if (hb.distanceTo(P.pos.clone().setY(P.pos.y + .9)) < .95 && !P.kd) { const k = W.aim.clone().setY(0).normalize(); P.vel.x += k.x * WASP.push; P.vel.z += k.z * WASP.push; P.vel.y = Math.max(P.vel.y, 4.5); P.grounded = false; P.blastT = .3; P.hitT = .55; P.hitN++; P.hitDmg = Math.max(P.hitDmg || 0, 1); shake = Math.max(shake, .25); sfxSet('mhit', .7, .9, 1.1); W.st = 'recover'; W.st_t = 0; }
      if (W.st_t > .55 || r.y < gy + .6) { W.st = 'recover'; W.st_t = 0; } }
    else if (W.st === 'recover') { want.y = (P.pos.y + W.alt - r.y) * 2; flapK = 1.2; if (W.st_t > .8) { W.st = 'circle'; W.cd = rand(...WASP.cd); W.rad = rand(...WASP.ring); W.ang = Math.atan2(r.x - P.pos.x, r.z - P.pos.z); } }
    if (W.st !== 'dive') { W.vel.x = damp(W.vel.x, want.x, 3, dt); W.vel.z = damp(W.vel.z, want.z, 3, dt); W.vel.y = damp(W.vel.y, want.y, 3, dt); }
    r.addScaledVector(W.vel, dt); if (r.y < gy + .4) { r.y = gy + .4; W.vel.y = Math.max(0, W.vel.y); }
    // wasps keep their space (no stacking)
    for (const O of wasps) if (O !== W && O.alive) { _v.subVectors(r, O.root.position); const dd = _v.length(); if (dd < 1.4 && dd > 1e-3) r.addScaledVector(_v, (1.4 - dd) / dd * .5); }
    // body: face her (or the dive line), pitch with speed, a bob
    let dyaw = face - W.yaw; dyaw = Math.atan2(Math.sin(dyaw), Math.cos(dyaw)); W.yaw += clamp(dyaw, -5 * dt, 5 * dt);
    const fwd = W.vel.x * Math.sin(W.yaw) + W.vel.z * Math.cos(W.yaw), side = W.vel.x * Math.cos(W.yaw) - W.vel.z * Math.sin(W.yaw);
    W.root.rotation.set(0, W.yaw, 0); W.model.rotation.set(clamp(fwd * .04, -.5, .5) + (W.st === 'dive' ? Math.atan2(-W.aim.y, Math.hypot(W.aim.x, W.aim.z)) * .7 : 0), 0, clamp(-side * .05, -.4, .4));
    W.model.position.y = Math.sin(W.t * 3.3) * .05;
    // the rig: wings flap (about the body axis), antennae twitch, abdomen pumps / curls, the head tracks her, the blades swing on the dive
    const B = W.B, fl = Math.sin(W.t * WASP.flapHz * flapK * Math.PI * 2);
    for (const [n, s, a0] of [['wing_up_L', 1, .1], ['wing_up_R', -1, .1], ['wing_lo_L', 1, -.05], ['wing_lo_R', -1, -.05]]) { const p = W.P[n]; if (!p) continue;
      p.o.quaternion.copy(p.q).premultiply(_wsq.setFromAxisAngle(_wsz, s * (a0 + fl * .55 * (n.includes('lo') ? .8 : 1)))); }
    for (const [n, s] of [['ant_L', 1], ['ant_R', -1]]) { const p = W.P[n]; if (p) p.o.quaternion.copy(p.q).premultiply(_wsq.setFromAxisAngle(_wsx, .12 * Math.sin(W.t * 5 + s) + .08 * Math.sin(W.t * 13 * s))); }
    B.abdomen.quaternion.copy(W.rq.abdomen).multiply(_wsq.setFromAxisAngle(_wsx, .12 * Math.sin(W.t * 4) + curl * .75));
    B.head.quaternion.copy(W.rq.head).multiply(_wsq.setFromAxisAngle(_wsx, -.15 * curl + .05 * Math.sin(W.t * 2.7)));
    const sw = W.st === 'dive' ? -1.1 : W.st === 'wind' ? .5 * curl : .12 * Math.sin(W.t * 2);
    for (const n of ['blade_L', 'blade_R', 'claw_L', 'claw_R']) { const p = W.P[n]; if (p) p.o.quaternion.copy(p.q).premultiply(_wsq.setFromAxisAngle(_wsx, sw * (n.startsWith('claw') ? .6 : 1))); }
    W.flash = Math.max(0, W.flash - dt); const wf = W.st === 'wind' ? .4 + .4 * Math.sin(W.t * 30) : 0;
    for (const m of W.mats) m.emissive.setRGB(W.flash * 7 + wf, W.flash * 7 + wf * .7, W.flash * 7);
    W.G.pos.set(r.x, r.y - .5, r.z);
  }
  buzzTick(near, angry);
}
// POWER OF GREEN (his models/powerups/powerup_green.glb, build 139: "the thing that comes out of him [the Kasa]... make the part with the
// green inside clear GLASS and put a swirly thing inside"): split in Blender (tools/split_green.py) into body / glass / tassel_L/R.
//  * the GLASS: clear -- a fresnel shader, almost invisible face-on, bright green-white at its edges, a vertical highlight that slides round
//  * inside it, the SWIRL: two helix bands of green energy twisting up through the cylinder + a turbulent core column (own shader, additive)
//  * green spark-sheet wisps rising inside, a soft green light, the brass lantern bobs + turns, the tassels sway; picked up = a green burst.
// It drops from a dying Kasa. Its POWER for now: the PLASMA charges (placeholder until he names what green does).
const GREENP = { file: './models/powerups/powerup_green_parts.glb', S: 1.15, glassR: .124, glassY: [.257, .652] };
let GREENGLB = null; const GREENS = [];
const GLASS_FS = `uniform float uT; varying vec3 vN; varying vec3 vV; varying vec3 vP;
  void main() { vec3 n = normalize(vN); float f = 1. - abs(dot(n, vV)); float fr = pow(f, 3.);
    float ang = atan(vP.z, vP.x); float hl = pow(max(0., cos(ang - uT * .6)), 40.) + .5 * pow(max(0., cos(ang - uT * .6 + 2.4)), 60.);
    vec3 c = vec3(.6, 1.4, .8) * fr * 1.4 + vec3(1.6, 2.2, 1.7) * hl * .6; gl_FragColor = vec4(c, clamp(fr * .8 + hl * .5 + .03, 0., 1.)); }`;
const SWIRL_VS = `varying vec2 vU; varying vec3 vN; varying vec3 vV; void main() { vU = uv; vec4 w = modelMatrix * vec4(position, 1.); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`;
const SWIRL_FS = `uniform float uT; uniform float uK; varying vec2 vU; varying vec3 vN; varying vec3 vV;
  void main() { float a = vU.x * 6.2832, y = vU.y;
    float b1 = pow(max(0., cos(a * 2. - y * 9. + uT * 3.2)), 10.), b2 = pow(max(0., cos(a * 3. + y * 7. - uT * 2.3 + 1.)), 14.);
    float turb = .5 + .5 * sin(a * 5. + y * 13. - uT * 4. + sin(y * 6. + uT) * 2.);
    float edge = smoothstep(0., .12, y) * smoothstep(1., .88, y), side = .4 + .6 * abs(dot(normalize(vN), vV));
    vec3 c = vec3(.25, 1.6, .55) * (b1 * 1.2 + b2 * .9) + vec3(.1, .7, .3) * turb * .35;
    gl_FragColor = vec4(c * edge * side * uK, 1.); }`;
const CORECOL_FS = `uniform float uT; uniform float uK; varying vec2 vU; varying vec3 vN; varying vec3 vV;
  void main() { float y = vU.y; float s = .5 + .5 * sin(y * 20. - uT * 6.); float f = abs(dot(normalize(vN), vV));
    gl_FragColor = vec4(vec3(.7, 2.2, 1.) * pow(f, 2.) * (.6 + .4 * s) * smoothstep(0., .15, y) * smoothstep(1., .85, y) * uK, 1.); }`;
function dropGreen(p) {
  if (!GREENGLB) { gltfLoader.load(GREENP.file + '?v=' + BUILD, g => { GREENGLB = g; dropGreen(p); }, undefined, e => console.warn('green', e)); return; }
  const g = new THREE.Group(), m = GREENGLB.scene.clone(true), S = GREENP.S, U = { uT: { value: 0 }, uK: { value: 1 } }; m.scale.setScalar(S); g.add(m);
  const T = {}; m.traverse(o => { if (!o.isMesh) return; o.castShadow = true; T[o.name] = o;
    if (o.name === 'glass') { o.material = new THREE.ShaderMaterial({ uniforms: U, vertexShader: CRYSTAL_VS, fragmentShader: GLASS_FS, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }); o.renderOrder = 3; }
    else { o.material = o.material.clone(); glowPatch(o.material, { kC: 1.1, vC: .45 }); } });
  const [y0, y1] = GREENP.glassY, h = y1 - y0, r = GREENP.glassR;
  const sw = new THREE.Mesh(new THREE.CylinderGeometry(r * .82, r * .82, h * .96, 24, 1, true), new THREE.ShaderMaterial({ uniforms: U, vertexShader: SWIRL_VS, fragmentShader: SWIRL_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide }));
  sw.position.y = (y0 + y1) / 2; sw.renderOrder = 2; m.add(sw);
  const cc = new THREE.Mesh(new THREE.CylinderGeometry(r * .22, r * .22, h * .9, 12, 1, true), new THREE.ShaderMaterial({ uniforms: U, vertexShader: SWIRL_VS, fragmentShader: CORECOL_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  cc.position.y = (y0 + y1) / 2; cc.renderOrder = 2; m.add(cc);
  const light = { intensity: 0, color: 0x50ff90 };
  const tq = {}; for (const k of ['tassel_L', 'tassel_R']) if (T[k]) tq[k] = T[k].quaternion.clone();
  g.position.copy(p); scene.add(g); GREENS.push({ g, m, T, tq, U, sw, light, v: new THREE.Vector3(rand(-2, 2), 6, rand(-2, 2)), t: 0, rest: false });
}
function warmPickups() { // build one of each far under the level, every mesh un-culled so it is drawn (= compiled) once, off screen
  const p = new THREE.Vector3(0, -400, 0), mark = arr => { const C = arr.at(-1); C.warm = true; for (const o of [C.g, C.beam, C.floor]) if (o) o.traverse(m => { m.frustumCulled = false; }); };
  dropCore(p.clone()); mark(CORES);
  const go = () => { dropGreen(p.clone()); mark(GREENS); }; if (GREENGLB) go(); else gltfLoader.load(GREENP.file + '?v=' + BUILD, g => { GREENGLB = g; go(); });
}
function updateGreens(dt) { const P = player;
  for (let i = GREENS.length - 1; i >= 0; i--) { const C = GREENS[i], g = C.g; C.t += dt;
    if (C.warm) { if (C.t > .4) { scene.remove(g); GREENS.splice(i, 1); } continue; } const gy = groundUnder(g.position.x, g.position.z, g.position.y + 1), fl = gy + .45;
    if (!C.rest) { C.v.y -= 20 * dt; g.position.addScaledVector(C.v, dt); if (g.position.y < fl && C.v.y < 0) { g.position.y = fl; C.v.set(0, 0, 0); C.rest = true;
        for (let q = 0; q < 18; q++) { const a = q / 18 * 6.283; spark(new THREE.Vector3(g.position.x, gy + .15, g.position.z), new THREE.Vector3(Math.sin(a) * 3.5, rand(.2, 1.2), Math.cos(a) * 3.5), rand(.5, .8), rand(.3, .5), 8 + (q % 4), [.5, 1.6, .7], { drag: 2.5, rise: -4 }); } } }
    else g.position.y = fl + .12 + Math.sin(C.t * 2) * .1;
    C.U.uT.value = C.t; C.U.uK.value = .85 + .15 * Math.sin(C.t * 3.3); C.m.rotation.y += dt * .5; C.light.intensity = 1.4 + .5 * Math.sin(C.t * 3.3);
    for (const k in C.tq) C.T[k].quaternion.copy(C.tq[k]).multiply(_wsq.setFromAxisAngle(_wsx, .18 * Math.sin(C.t * 2.4 + (k === 'tassel_L' ? 0 : 1.3))));
    if (Math.random() < .35) { const a = rand(0, 6.283), rr = rand(0, GREENP.glassR * .7 * GREENP.S), y = g.position.y + GREENP.glassY[0] * GREENP.S;
      spark(new THREE.Vector3(g.position.x + Math.cos(a) * rr, y, g.position.z + Math.sin(a) * rr), new THREE.Vector3(0, rand(.25, .5), 0), rand(.8, 1.2), rand(.08, .15), 4 + Math.floor(rand(0, 4)), [.45, 1.7, .7], { drag: .2 }); }
    if (Math.random() < .15) spark(g.position.clone().add(new THREE.Vector3(rand(-.5, .5), rand(.1, 1.1), rand(-.5, .5))), new THREE.Vector3(0, .15, 0), rand(.4, .6), rand(.25, .5), Math.floor(rand(0, 4)), [.6, 1.8, .9], { spin: 0, tw: 25 });
    if (C.rest && P.pos.distanceTo(_v.copy(g.position).setY(g.position.y - .3)) < 1.6) { scene.remove(g); GREENS.splice(i, 1); hpHeal(HP.max); // (build 142) the POWER OF GREEN = full health
      for (let q = 0; q < 30; q++) spark(g.position.clone().setY(g.position.y + .5), new THREE.Vector3(rand(-5, 5), rand(1, 7), rand(-5, 5)), rand(.5, .9), rand(.3, .6), 8 + Math.floor(rand(0, 4)), [.5, 1.7, .8], { drag: 2, rise: -6 });
      for (let q = 0; q < 12; q++) spark(g.position.clone().setY(g.position.y + .5), new THREE.Vector3(rand(-1, 1), rand(3, 7), rand(-1, 1)), rand(.6, .9), rand(.7, 1.2), 12 + Math.floor(rand(0, 4)), [.4, 1.5, .6], { drag: .6 });
      if (!sfxSet('powerup', .8, 1.1, 1.2)) sfxPickup(); shake = Math.max(shake, .15); } }
}
// ---------------------------------------------------------------- MECH-02 (his models/mech_02.glb, build 140: "hard surface... a bunch of separate
// pieces so we can blow it apart... stand in for the golems... shoot plasma at you, or a plasma punch"). Each of its 87 Tripo pieces welded on
// its own (tools/weld_parts.py -> mech_02_w.glb, 6.2k -> 3.4k verts) and kept separate. It REPLACES THE GOLEM'S BODY: the golem AI / walk /
// flinch / hits stay; its pieces are sorted by where they sit into the golem rig (torso / head / arms / legs on MECH2.piv), so golemPose
// walks it. NEW: a PLASMA BOLT at range (the arm comes up, plasma gathers in the fist, a straight bolt -- sidestep it) and the shove is a
// PLASMA PUNCH (a burst on contact). Death: it BLOWS APART -- every piece flies off on its own and goes the robot-parts way (sink / fizzle / dust).
setTimeout(() => gltfLoader.load(MECH2.file + '?v=' + BUILD, g => { MECH2.glb = g; const S = MECH2.S;
  MECH2.piv = { torso: [0, .47 * S, 0], head: [0, .8 * S, -.05 * S], armL: [.3 * S, .7 * S, 0], armR: [-.3 * S, .7 * S, 0], legL: [.13 * S, .47 * S, 0], legR: [-.13 * S, .47 * S, 0] };
  g.scene.updateMatrixWorld(true); const seen = new Set();
  g.scene.traverse(o => { if (!o.isMesh) return; o.geometry.computeBoundingBox(); const c = o.geometry.boundingBox.getCenter(new THREE.Vector3()).applyMatrix4(o.matrixWorld);
    o.userData.grp = c.y > .82 ? 'head' : (c.y < .3 || (c.y < .5 && Math.abs(c.x) < .2)) ? (c.x > 0 ? 'legL' : 'legR') : Math.abs(c.x) > .2 ? (c.x > 0 ? 'armL' : 'armR') : 'torso';
    const gc = o.geometry.boundingBox.getCenter(new THREE.Vector3()); o.geometry = o.geometry.clone(); o.geometry.translate(-gc.x, -gc.y, -gc.z); o.geometry.computeBoundingBox(); o.geometry.computeBoundingSphere();
    o.userData.wm = o.matrixWorld.clone().multiply(new THREE.Matrix4().makeTranslation(gc.x, gc.y, gc.z)); // (build 144) each piece pivots on its OWN centre: a flying piece lands ON the ground, not its origin
    if (!seen.has(o.material)) { seen.add(o.material); glowPatch(o.material, { kC: 2.2, vC: .45, kM: 1.4, vM: .5 }); } });
  for (const G of golems) if (G.alive && !G.robot && !G.kasa && !G.wasp && !G.mech) mechSkin(G);
}, undefined, e => console.warn('mech02', e)), 0); // (after the module has run: gltfLoader is declared further down)
function mechSkin(G) { // swap a golem's stone body for MECH-02
  const P = MECH2.piv, S = MECH2.S, rig = {};
  for (const k of ['torso', 'head', 'armL', 'armR', 'legL', 'legR']) rig[k] = new THREE.Group();
  const inv = new THREE.Matrix4(), sc = new THREE.Matrix4().makeScale(S, S, S);
  // (build 170, his: "1412 draws, it's getting slow"): each mech was 87 meshes (~20 mechs = ~1700 draws). Now the pieces are MERGED once per
  // body part (6 shared geometries, MECH2.parts) and every mech draws 6 meshes; the separate pieces (MECH2.pieces) are only made when it blows apart
  if (!MECH2.parts) { MECH2.parts = {}; MECH2.pieces = {}; const lists = {};
    MECH2.glb.scene.traverse(o => { if (!o.isMesh) return; const k = o.userData.grp, pv = P[k]; MECH2.mat = o.material;
      const m4 = new THREE.Matrix4().makeTranslation(-pv[0], -pv[1], -pv[2]).multiply(sc).multiply(o.userData.wm);
      (MECH2.pieces[k] = MECH2.pieces[k] || []).push({ geo: o.geometry, m4 }); (lists[k] = lists[k] || []).push(o.geometry.clone().applyMatrix4(m4)); });
    for (const k in lists) MECH2.parts[k] = mergeGeometries(lists[k].map(g => g.index ? g.toNonIndexed() : g)); }
  for (const k in MECH2.parts) { const m = new THREE.Mesh(MECH2.parts[k], MECH2.mat); m.castShadow = true; m.userData.shKeep = 1; m.userData.mechPart = k; rig[k].add(m); }
  for (const c of [...G.m.children]) G.m.remove(c);
  G.m.add(rig.torso, rig.legL, rig.legR); for (const k of ['head', 'armL', 'armR']) rig.torso.add(rig[k]);
  for (const k in rig) { const pv = P[k], par = ['head', 'armL', 'armR'].includes(k) ? P.torso : [0, 0, 0]; rig[k].position.set(pv[0] - par[0], pv[1] - par[1], pv[2] - par[2]); }
  G.rig = rig; G.body = rig.torso; G.piv = P; G.mech = true; G.r = .55; G.h = 1.55; G.cy = .85; G.scd = rand(...MECH2.shot.cd);
}
function mechBlowApart(G, push) { // every piece flies off on its own
  G.m.updateMatrixWorld(true); const c = G.pos.clone().setY(G.pos.y + .8);
  const parts = []; // (build 170) the merged parts break back into their real pieces here
  for (const k in G.rig) { const R = G.rig[k]; R.updateMatrixWorld(true); for (const pc of MECH2.pieces[k] || []) { const o = new THREE.Mesh(pc.geo, MECH2.mat); o.castShadow = true;
      R.matrixWorld.clone().multiply(pc.m4).decompose(o.position, o.quaternion, o.scale); scene.add(o); parts.push(o); } }
  for (const o of parts) { const d = o.getWorldPosition(new THREE.Vector3()).sub(c); d.y = Math.max(0, d.y) + .4; d.normalize();
    robotBits.push({ o, v: d.multiplyScalar(rand(3, 8)).add(new THREE.Vector3(push.x * 3, rand(2, 5), push.z * 3)), w: new THREE.Vector3(rand(-9, 9), rand(-7, 7), rand(-9, 9)), t: 0, small: 1 }); }
  for (let q = 0; q < 18; q++) spark(c, new THREE.Vector3(rand(-6, 6), rand(1, 7), rand(-6, 6)), rand(.4, .7), rand(.3, .6), 8 + Math.floor(rand(0, 4)), [1.8, .6, 1.4], { drag: 2, rise: -6 });
  explode(c, 1.6, .8, .6, false, 'plasma'); sfxSet('clang', .6, .8, 1); sfxSet('imp_metal', .6, .8, 1);
}
function mechThink(G, dt, d, dx, dz) { // the ranged PLASMA BOLT: wind-up (arm up, plasma gathering in the fist), then a straight bolt
  const SH = MECH2.shot;
  if (G.wind > 0) { G.wind -= dt; const f = G.rig.armR.localToWorld(new THREE.Vector3(-.05, -.4, .25));
    if (Math.random() < .7) spark(f.clone().add(new THREE.Vector3(rand(-.4, .4), rand(-.4, .4), rand(-.4, .4))), f.clone().sub(new THREE.Vector3()).multiplyScalar(0).add(new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1))), .3, rand(.2, .35), Math.floor(rand(0, 4)), [1.6, .6, 2], { drag: 4 });
    if (G.wind <= 0) { const aim = player.pos.clone().add(new THREE.Vector3(0, .9, 0)).sub(f).normalize(); mshots.push({ p: f, v: aim.multiplyScalar(SH.v), t: 0 }); sfxSet('plasmaHit', .5, 1.3, 1.5); G.scd = rand(...SH.cd); }
    return; }
  G.scd -= dt; if (G.scd <= 0 && d > SH.min && d < SH.max && G.state === 'chase') { G.wind = SH.wind; sfxSet('whoosh', .3, .6, .7); }
}
function updateMechShots(dt) { const P = player;
  for (let i = mshots.length - 1; i >= 0; i--) { const B = mshots[i]; B.t += dt; B.p.addScaledVector(B.v, dt);
    spark(B.p, B.v.clone().multiplyScalar(-.05), rand(.2, .35), rand(.35, .55), 12 + Math.floor(rand(0, 4)), [1.5, .55, 1.9], { drag: 3, spin: rand(-6, 6) });
    if (Math.random() < .5) spark(B.p, new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)), .25, .25, Math.floor(rand(0, 4)), [1.2, 1.6, 2], { drag: 2 });
    const hitP = B.p.distanceTo(_v.copy(P.pos).setY(P.pos.y + .9)) < MECH2.shot.r && !P.kd, gnd = B.p.y < groundUnder(B.p.x, B.p.z, B.p.y + .5) + .05;
    if (hitP || gnd || B.t > MECH2.shot.life || B.dead) {
      for (let q = 0; q < 12; q++) spark(B.p, new THREE.Vector3(rand(-4, 4), rand(0, 4), rand(-4, 4)), rand(.3, .5), rand(.3, .5), 8 + Math.floor(rand(0, 8)), [1.6, .6, 2], { drag: 2.5 });
      if (hitP) { const k = B.v.clone().setY(0).normalize(); P.vel.x += k.x * MECH2.shot.push; P.vel.z += k.z * MECH2.shot.push; P.vel.y = Math.max(P.vel.y, 4); P.grounded = false; P.blastT = .3; P.hitT = .55; P.hitN++; P.hitDmg = Math.max(P.hitDmg || 0, 1); shake = Math.max(shake, .25); sfxSet('plasmaHit', .7, .9, 1.1); }
      mshots.splice(i, 1); } }
}
// ---------------------------------------------------------------- SKYP PADS (build 165, his: "floating platforms with jets on them so you have to
// figure out how to get up to them"). A ROUTE of 4-6 hex platforms climbs from a launch spot: each a step of 3.5-5 m across and 2.4-3.3 m up (a
// double jump, the AIR HANG + boot jets, or the jetpack / a rocket jump for the long ones), the first 3 m up. Every platform hovers on THREE JETS
// (flames + sparks out of the nozzles, a cyan ring underneath) and bobs; every other one SLIDES back and forth and carries her. The TOP one holds
// a POWER CACHE (a spinning crystal): land on it = a burst of power + bomb charges. Colliders are live STATIC boxes moved each frame; a route
// avoids the chunk's blocks (a platform that would sit in a building is raised until it is clear).
const SKYP = { hp: 4, back: 25, r: 1.6, th: .4, first: 3, step: [3.5, 5], rise: [2.4, 3.3], n: [4, 6], slide: 2.4, period: 7 };
const skyPads = [];
const SKYM = { deck: new THREE.MeshStandardMaterial({ color: 0x3a3646, roughness: .45, metalness: .5 }), rim: new THREE.MeshStandardMaterial({ color: 0xd49a2a, roughness: .35, metalness: .7, emissive: new THREE.Color(.25, .14, 0) }),
  ring: new THREE.MeshBasicMaterial({ color: new THREE.Color(.3, 1.8, 2.4), toneMapped: false }), noz: new THREE.MeshStandardMaterial({ color: 0x22202a, roughness: .4, metalness: .8 }) };
const SKYG = { deck: new THREE.CylinderGeometry(SKYP.r, SKYP.r * .85, SKYP.th, 6), rim: new THREE.CylinderGeometry(SKYP.r + .06, SKYP.r + .06, .09, 6), ring: new THREE.TorusGeometry(SKYP.r * .62, .05, 6, 24), noz: new THREE.CylinderGeometry(.13, .2, .35, 8) };
SKYG.ring.rotateX(Math.PI / 2);
function skyRoute(x, z, R) {
  const n = SKYP.n[0] + Math.floor(R() * (SKYP.n[1] - SKYP.n[0] + 1)); let a = R() * 6.28, px = x, pz = z, py = SKYP.first; const made = [];
  for (let q = 0; q < n; q++) {
    if (q) { a += between(R, -.9, .9); const d = between(R, ...SKYP.step); px += Math.cos(a) * d; pz += Math.sin(a) * d; py += between(R, ...SKYP.rise); }
    { const clear = (x, y, zz) => { overlaps(x - SKYP.r, y - .6, zz - SKYP.r, x + SKYP.r, y + 2.4, zz + SKYP.r, GOV); return !GOV.length; };
      let ok = clear(px, py, pz); // blocked: slide sideways first (keeps the climb reachable), only then rise
      for (let t = 1; !ok && t <= 8; t++) { const aa = a + (t % 2 ? 1 : -1) * Math.ceil(t / 2) * .8, d = 2 + Math.ceil(t / 2) * 1.5, nx = px + Math.cos(aa) * d, nz = pz + Math.sin(aa) * d; if (clear(nx, py, nz)) { px = nx; pz = nz; ok = true; } }
      for (let t = 0; !ok && t < 6; t++) { py += 2.5; ok = clear(px, py, pz); } }
    const g = new THREE.Group(), deck = new THREE.Mesh(SKYG.deck, SKYM.deck), rim = new THREE.Mesh(SKYG.rim, SKYM.rim), ring = new THREE.Mesh(SKYG.ring, SKYM.ring);
    rim.position.y = SKYP.th / 2; ring.position.y = -SKYP.th / 2 - .02; g.add(deck, rim, ring); const noz = [];
    for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(SKYG.noz, SKYM.noz), aa = k / 3 * 6.283; m.position.set(Math.cos(aa) * SKYP.r * .55, -SKYP.th / 2 - .15, Math.sin(aa) * SKYP.r * .55); g.add(m); noz.push(m); }
    deck.castShadow = true; deck.receiveShadow = true; g.position.set(px, py, pz); scene.add(g);
    const st = { min: new THREE.Vector3(), max: new THREE.Vector3(), m: null, sky: 1 }; STATIC.push(st);
    const P = { g, st, noz, home: new THREE.Vector3(px, py, pz), ph: R() * 6.28, slide: q % 2 === 1 ? new THREE.Vector3(Math.cos(a + 1.57), 0, Math.sin(a + 1.57)) : null, ch: CUR, top: q === n - 1, prev: new THREE.Vector3(px, py, pz) };
    if (P.top) { const gem = new THREE.Mesh(coreGemGeo(), new THREE.ShaderMaterial({ uniforms: { uT: GLOWU.uGT, uGlow: { value: .7 } }, vertexShader: CRYSTAL_VS, fragmentShader: CRYSTAL_FS, toneMapped: false }));
      gem.scale.setScalar(1.3); gem.position.y = SKYP.th / 2 + 1.1; g.add(gem); P.gem = gem; }
    skyPads.push(P); made.push(P); (CUR.skies = CUR.skies || []).push(P); }
  return made; }
const _sk = new THREE.Vector3();
function updateSky(dt) { const Pl = player;
  for (const P of skyPads) { if (P.broken) continue; P.prev.copy(P.g.position);
    const t = clock + P.ph; P.g.position.copy(P.home); P.g.position.y += Math.sin(t * .9) * .22;
    if (P.slide) P.g.position.addScaledVector(P.slide, Math.sin(t * 6.283 / SKYP.period) * SKYP.slide);
    P.g.rotation.y += dt * .15;
    const p = P.g.position; P.st.min.set(p.x - SKYP.r * .9, p.y - SKYP.th / 2, p.z - SKYP.r * .9); P.st.max.set(p.x + SKYP.r * .9, p.y + SKYP.th / 2, p.z + SKYP.r * .9);
    // she rides it: standing on top, take its motion
    const on = Pl.grounded && Math.abs(Pl.pos.y - P.st.max.y) < .15 && Pl.pos.x > P.st.min.x && Pl.pos.x < P.st.max.x && Pl.pos.z > P.st.min.z && Pl.pos.z < P.st.max.z;
    if (on) { Pl.pos.x += p.x - P.prev.x; Pl.pos.z += p.z - P.prev.z; Pl.pos.y = P.st.max.y;
      if (P.top && !P.claimed) { P.claimed = true; powerBurst(p.clone().setY(p.y + 1.2), 30); setCharges(pickOf(Math.random, ['plasma', 'cluster', 'vortex'])); sfxSet('powerup', .8, 1, 1.1) || sfxPickup(); if (P.gem) P.gem.visible = false; } }
    if (P.gem && !P.claimed) P.gem.rotation.y += dt * 1.3;
    // the jets (only near her)
    if (p.distanceTo(Pl.pos) < 34) for (const nz of P.noz) { if (Math.random() < .5) { nz.getWorldPosition(_sk); _sk.y -= .2;
        puff(_sk, new THREE.Vector3(rand(-.3, .3), -rand(3, 6), rand(-.3, .3)), rand(.14, .24), .12, .03, 0xd8f8ff, 0x30a0ff, true, 1, 3); } }
  } }
// (build 171, his: "these platforms should be destructible"): every pad has SKYP.hp; shots chip it, a blast in reach takes 3; at 0 it BREAKS --
// gold + dark chunks, a plasma burst, its jets cut out -- and drops out of the route (she falls with it). It is rebuilt SKYP.back s later.
function padHurt(P, dmg) { if (P.broken) return; P.hp = (P.hp ?? SKYP.hp) - dmg; P.g.position.y -= .06; sfxSet('imp_metal', .5, .9, 1.1);
  if (P.hp > 0) return; P.broken = true; P.g.visible = false; const i = STATIC.indexOf(P.st); if (i >= 0) STATIC.splice(i, 1); const p = P.g.position;
  for (let q = 0; q < 16; q++) spawnDebris(p.x + rand(-1.2, 1.2), p.y, p.z + rand(-1.2, 1.2), rand(-4, 4), rand(1, 6), rand(-4, 4), q % 3 ? 0x3a3646 : 0xd49a2a, rand(.15, .35), rand(2, 4), 12);
  explode(p.clone(), 1.6, .7, .5, false, 'plasma'); sfxSet('clang', .7, .7, .85);
  setTimeout(() => { if (!skyPads.includes(P)) return; P.broken = false; P.hp = SKYP.hp; P.g.visible = true; STATIC.push(P.st); }, SKYP.back * 1000); }
function padAt(p, pad = .25) { for (const P of skyPads) { if (P.broken) continue; const a = P.st.min, b = P.st.max; if (p.x > a.x - pad && p.x < b.x + pad && p.y > a.y - pad - .4 && p.y < b.y + pad && p.z > a.z - pad && p.z < b.z + pad) return P; } return null; }
function skyUnload(ch) { for (const P of ch.skies || []) { scene.remove(P.g); const i = STATIC.indexOf(P.st); if (i >= 0) STATIC.splice(i, 1); const j = skyPads.indexOf(P); if (j >= 0) skyPads.splice(j, 1); } }
function updateGolems(dt) {
  const P = player;
  for (const G of [...golems]) {
    if (!G.alive || G.robot || G.kasa || G.wasp) continue;
    G.t += dt;
    if (G.drop > 0) { // falling in from the sky
      G.drop -= dt; const floor = groundUnder(G.pos.x, G.pos.z, G.pos.y);
      G.pos.y = Math.max(floor, G.pos.y - dt * 24);
      if (G.pos.y <= floor + .01 && G.drop > 0) { G.drop = 0; shake = Math.max(shake, .08); puff(G.pos.clone(), new THREE.Vector3(0, .5, 0), .7, .4, 1.4, 0xcfc4b0, 0x9a907f, false, .5, 2); }
      continue;
    }
    const dx = P.pos.x - G.pos.x, dz = P.pos.z - G.pos.z, d = Math.hypot(dx, dz);
    G.state = d < GOLEM.see && !selecting ? 'chase' : 'wander';
    let want = 0, wyaw = G.yaw;
    if (G.state === 'chase') { wyaw = Math.atan2(dx, dz); want = d > GOLEM.reach * .8 ? GOLEM.speed : 0; }
    else { G.wander -= dt; if (G.wander <= 0) { G.wander = rand(1.5, 4); G.wdir = rand(0, 6.28); G.idle = Math.random() < .4; } wyaw = G.wdir; want = G.idle ? 0 : GOLEM.speed * .4; }
    let dy = wyaw - G.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); G.yaw += dy * (1 - Math.exp(-6 * dt));
    if (G.grounded) { G.vel.x = damp(G.vel.x, Math.sin(G.yaw) * want, 8, dt); G.vel.z = damp(G.vel.z, Math.cos(G.yaw) * want, 8, dt); }
    G.vel.y -= 24 * dt;
    // move, sliding on walls; a low block is hopped
    const nx = G.pos.x + G.vel.x * dt, nz = G.pos.z + G.vel.z * dt;
    const hop = G.mech ? 0 : 6; // (build 144) mechs do not hop: blocked = they turn and go round
    if (!golemBlocked(nx, G.pos.y, G.pos.z)) G.pos.x = nx; else if (hop && G.grounded && !golemBlocked(nx, G.pos.y + .6, G.pos.z)) G.vel.y = hop; else { G.vel.x = 0; G.wdir += 2; }
    if (!golemBlocked(G.pos.x, G.pos.y, nz)) G.pos.z = nz; else if (hop && G.grounded && !golemBlocked(G.pos.x, G.pos.y + .6, nz)) G.vel.y = hop; else { G.vel.z = 0; G.wdir += 2; }
    G.pos.y += G.vel.y * dt;
    const floor = groundUnder(G.pos.x, G.pos.z, G.pos.y + .3);
    let top = floor; overlaps(G.pos.x - GOLEM.half, G.pos.y, G.pos.z - GOLEM.half, G.pos.x + GOLEM.half, G.pos.y + .5, G.pos.z + GOLEM.half, GOV);
    for (let o = 0; o < GOV.length; o += 6) if (GOV[o + 4] <= G.pos.y + .55) top = Math.max(top, GOV[o + 4]);
    if (G.pos.y <= top) { G.pos.y = top; G.vel.y = 0; G.grounded = true; } else G.grounded = false;
    if (G.mech) mechThink(G, dt, d, dx, dz);
    // the shove
    G.cd -= dt;
    if (G.state === 'chase' && d < GOLEM.reach && Math.abs(P.pos.y - G.pos.y) < 1.2 && G.cd <= 0 && !P.kd) {
      G.cd = GOLEM.cd; G.lunge = .25;
      P.vel.x += dx / (d || 1) * GOLEM.shove; P.vel.z += dz / (d || 1) * GOLEM.shove; P.vel.y = Math.max(P.vel.y, GOLEM.shoveUp); P.grounded = false; P.blastT = .25;
      shake = Math.max(shake, .2); sfxThud(); P.hitT = .55; P.hitN++; P.hitDmg = Math.max(P.hitDmg || 0, 1);
      if (G.mech) { const hp = P.pos.clone().setY(P.pos.y + .9); for (let q = 0; q < 16; q++) spark(hp, new THREE.Vector3(rand(-4, 4), rand(0, 4), rand(-4, 4)), rand(.3, .5), rand(.3, .6), q < 4 ? q : 12 + (q % 4), [1.6, .6, 2], { drag: 3 }); sfxSet('plasmaHit', .6, 1, 1.2); } // the PLASMA PUNCH
    }
    // the waddle: a rock side to side and a bob in step with its speed, a lean into a lunge, a white flash when hit
    const sp = Math.hypot(G.vel.x, G.vel.z), ph = G.t * (4 + sp * 2.2);
    G.lunge = Math.max(0, (G.lunge || 0) - dt);
    // THE FLINCH (his, build 54: "no hit animations"): a hit rocks it back AWAY from the shot and it springs upright again
    G.flinch = Math.max(0, (G.flinch || 0) - dt * 3.2); const fl = Math.sin(G.flinch * Math.PI) * G.flinch * .55, fd = G.flinchDir || 0;
    { const fk = G.mech ? .35 : 1; G.m.rotation.set(G.lunge * .5 * fk - Math.cos(fd) * fl * fk, G.yaw, Math.sin(fd) * fl * fk); }
    golemPose(G, sp, dt);
    G.flash = Math.max(0, G.flash - dt);
    if (!G.mech) G.body.scale.setScalar(1 + G.flash * .8); // (build 172, his: "the robot shouldn't do the cute squash")
    if (G.pos.y < -20) removeGolem(G);
  }
  // THEY DON'T STACK INTO EACH OTHER (his, build 55): any two golems closer than GOLEM.space shove apart, half each, softly (a body width
  // per ~.15 s), never into a wall; a tiny nudge when they sit exactly on top of each other
  for (let a = 0; a < golems.length; a++) for (let c = a + 1; c < golems.length; c++) {
    const A = golems[a], C = golems[c]; if (!A.alive || !C.alive || A.drop > 0 || C.drop > 0 || Math.abs(A.pos.y - C.pos.y) > 1.2) continue;
    let dx = C.pos.x - A.pos.x, dz = C.pos.z - A.pos.z, d = Math.hypot(dx, dz);
    if (d >= GOLEM.space) continue; if (d < 1e-3) { dx = Math.random() - .5; dz = Math.random() - .5; d = Math.hypot(dx, dz); }
    const push = Math.min(GOLEM.space - d, 6 * dt) / 2, ux = dx / d * push, uz = dz / d * push;
    if (!golemBlocked(A.pos.x - ux, A.pos.y, A.pos.z - uz)) { A.pos.x -= ux; A.pos.z -= uz; }
    if (!golemBlocked(C.pos.x + ux, C.pos.y, C.pos.z + uz)) { C.pos.x += ux; C.pos.z += uz; }
  }
}

// ---------------------------------------------------------------- NIGHT LIGHTS: lamp posts, burning barrels, the gun light, glowing eyes.
// A POOL of real PointLights made at boot (intensity 0 by day -- adding a light later recompiles every material: Korajin's torch rule), handed each
// frame to the light sources nearest him. The lamps' glass and the flames are HDR emissive so the bloom picks them up.
const NL = { pool: 4, dist: 13, lampI: 10, fireI: 12, gunI: 5 };
const NLIGHTS = []; for (let i = 0; i < NL.pool; i++) { const L = new THREE.PointLight(0xffb060, 0, NL.dist, 1.8); scene.add(L); NLIGHTS.push(L); }
const LAMPS = [];
const LAMP_HOME = [[-3, -4], [3, -4], [-10, 8], [9, 3], [-6, 22], [14, 18], [1, -20], [-16, -8]];
const lampPostMat = new THREE.MeshStandardMaterial({ color: 0x2b2a28, roughness: .6, metalness: .4 });
const lampGlassMat = new THREE.MeshStandardMaterial({ color: 0xffe0a0, emissive: 0xffb050, emissiveIntensity: .2, roughness: .4 });
const lampGeo = { post: new THREE.CylinderGeometry(.07, .1, 3, 8), arm: new THREE.BoxGeometry(.6, .08, .08), glass: new THREE.CylinderGeometry(.16, .12, .34, 8), cap: new THREE.ConeGeometry(.24, .16, 8) };
function addLamp(x, z) {
  const y = groundUnder(x, z, 40), g = new THREE.Group();
  const post = new THREE.Mesh(lampGeo.post, lampPostMat); post.position.y = 1.5; post.castShadow = true;
  const arm = new THREE.Mesh(lampGeo.arm, lampPostMat); arm.position.set(.25, 2.9, 0);
  const glass = new THREE.Mesh(lampGeo.glass, lampGlassMat); glass.position.set(.5, 2.68, 0);
  const cap = new THREE.Mesh(lampGeo.cap, lampPostMat); cap.position.set(.5, 2.92, 0);
  g.add(post, arm, glass, cap); g.position.set(x, y, z); g.rotation.y = rand(0, 6.28); scene.add(g);
  const L = { g, pos: new THREE.Vector3(), col: 0xffb060, k: NL.lampI, ph: rand(0, 9) };
  glass.getWorldPosition(L.pos); g.updateMatrixWorld(true); glass.getWorldPosition(L.pos);
  LAMPS.push(L); if (CUR) CUR.lamps.push(L); return L;
}
function removeLamp(L) { scene.remove(L.g); const i = LAMPS.indexOf(L); if (i >= 0) LAMPS.splice(i, 1); }
const CRYSTALS = [];
const crystalMat = new THREE.MeshStandardMaterial({ color: 0x9effe6, emissive: 0x3fe6c0, emissiveIntensity: .35, roughness: .3, metalness: .1, flatShading: true });
const crystalGeo = new THREE.OctahedronGeometry(.5, 0); crystalGeo.scale(.55, 1.6, .55);
function addCrystals(x, z) { // a grounded CLUSTER (never a lone floating diamond): a big one, two leaning ones, little ones at the foot
  const y = groundUnder(x, z, 40), g = new THREE.Group();
  for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(crystalGeo, crystalMat), s = i === 0 ? 1.1 : rand(.35, .75);
    c.scale.setScalar(s); c.position.set(i ? rand(-.6, .6) : 0, .55 * s * 1.2 - .15, i ? rand(-.6, .6) : 0); c.rotation.set(i ? rand(-.5, .5) : 0, rand(0, 6), i ? rand(-.5, .5) : 0); c.castShadow = true; g.add(c); }
  g.position.set(x, y, z); scene.add(g);
  const C = { g, pos: new THREE.Vector3(x, y + 1, z), col: 0x5fffd0, k: 7, ph: rand(0, 9) }; CRYSTALS.push(C); if (CUR) CUR.crystals.push(C); return C;
}
function removeCrystals(C) { scene.remove(C.g); const i = CRYSTALS.indexOf(C); if (i >= 0) CRYSTALS.splice(i, 1); }
const CRYSTAL_HOME = [[-20, 14], [18, -12], [-12, -22], [26, 10]];
const _nlc = [];
function updateNightLights(dt) {
  const f = TIME.f, P = player;
  lampGlassMat.emissiveIntensity = .15 + 4.5 * f;
  crystalMat.emissiveIntensity = .35 + 3.2 * f + .4 * Math.sin(clock * 1.3);
  gunLight.intensity = NL.gunI * f * (launcher.visible ? 1 : 0);
  if (launcher.visible) { launcher.updateMatrixWorld(true); gunLight.position.set(0, .12, .7).applyMatrix4(launcher.matrixWorld); }
  eyeMat.color.setRGB(1 + 2.5 * f, .69 * (1 + 2.5 * f), .19 * (1 + 2.5 * f));
  barrelBand.emissiveIntensity = 1.2 + 2.5 * f;
  _nlc.length = 0;
  if (f > .03) {
    for (const L of LAMPS) _nlc.push([L.pos.distanceToSquared(P.pos), L.pos, L.col, L.k * (.92 + .08 * Math.sin(clock * 9 + L.ph))]);
    for (const C of CRYSTALS) _nlc.push([C.pos.distanceToSquared(P.pos), C.pos, C.col, C.k * (.8 + .2 * Math.sin(clock * 1.6 + C.ph))]);
    // BURNING BARRELS at night: a flame on top (pooled puffs) and a flickering light
    for (const b of barrels) { if (!b.alive) continue; const d2 = b.pos.distanceToSquared(P.pos); if (d2 > 900) continue;
      const fl = .8 + .2 * Math.sin(clock * 17 + b.pos.x) * Math.sin(clock * 11 + b.pos.z);
      if (Math.random() < dt * 22 * f) puff(_v.set(b.pos.x + rand(-.15, .15), b.pos.y + .6, b.pos.z + rand(-.15, .15)), new THREE.Vector3(rand(-.2, .2), rand(1.2, 2.2), rand(-.2, .2)), rand(.35, .6), .32, .08, 0xffe080, 0xff4010, true, 1, 1.2, 1.5);
      if (Math.random() < dt * 5 * f) puff(_v.set(b.pos.x, b.pos.y + 1.1, b.pos.z), new THREE.Vector3(rand(-.3, .3), rand(1, 1.6), rand(-.3, .3)), rand(1.4, 2.2), .25, 1.1, 0x5a5048, 0x2c2a28, false, .45, .6, .4);
      _nlc.push([d2, b.pos.clone().setY(b.pos.y + .9), 0xff7a28, NL.fireI * fl]); }
    _nlc.sort((a, b) => a[0] - b[0]);
  }
  for (let i = 0; i < NLIGHTS.length; i++) { const L = NLIGHTS[i], c = _nlc[i];
    if (c) { L.position.copy(c[1]); L.color.setHex(c[2]); L.intensity = c[3] * f; } else L.intensity = 0; }
}

// ---------------------------------------------------------------- FLYING SAUCERS: drifting overhead, wobbling, a ring of blinking lights under
// the rim, a glowing glass dome, and now and then a TRACTOR BEAM sweeping the ground. They keep to a ring round him so there are always a few up.
const SAUCER = { n: 0, alt: [16, 30], ring: [18, 60] };
const saucers = [];
{
  const hull = new THREE.MeshStandardMaterial({ color: 0x8e96a6, roughness: .35, metalness: .7 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x7affe6, emissive: 0x35ffd8, emissiveIntensity: 1.6, roughness: .2, transparent: true, opacity: .85 });
  const lit = [0xff3ad0, 0x35fff0, 0xfff07a].map(c => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(3) }));
  const beamMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x6affe0).multiplyScalar(.7), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const discG = new THREE.SphereGeometry(2.4, 24, 10); discG.scale(1, .26, 1);
  const domeG = new THREE.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  const bulbG = new THREE.SphereGeometry(.14, 6, 4);
  for (let i = 0; i < SAUCER.n; i++) {
    const g = new THREE.Group(), disc = new THREE.Mesh(discG, hull); disc.castShadow = true;
    const dome = new THREE.Mesh(domeG, glass); dome.position.y = .35; dome.scale.set(1, .85, 1);
    g.add(disc, dome);
    const bulbs = [];
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, b = new THREE.Mesh(bulbG, lit[k % 3]); b.position.set(Math.cos(a) * 2.1, -.2, Math.sin(a) * 2.1); g.add(b); bulbs.push(b); }
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(.6, 5, 1, 24, 1, true), beamMat.clone()); beam.position.y = -.5; g.add(beam);
    scene.add(g);
    saucers.push({ g, bulbs, beam, a: Math.random() * 6.28, r: SAUCER.ring[0] + Math.random() * (SAUCER.ring[1] - SAUCER.ring[0]), y: SAUCER.alt[0] + Math.random() * (SAUCER.alt[1] - SAUCER.alt[0]),
      sp: (.04 + Math.random() * .06) * (Math.random() < .5 ? -1 : 1), ph: Math.random() * 9, beamT: 0, cx: 0, cz: 0 });
  }
}
function updateSaucers(dt) {
  const P = player;
  for (const S of saucers) {
    S.a += S.sp * dt; S.ph += dt;
    S.cx = damp(S.cx, P.pos.x, .15, dt); S.cz = damp(S.cz, P.pos.z, .15, dt); // the ring drifts after him, slowly
    S.g.position.set(S.cx + Math.cos(S.a) * S.r, S.y + Math.sin(S.ph * .7) * 1.2, S.cz + Math.sin(S.a) * S.r);
    S.g.rotation.set(Math.sin(S.ph * 1.1) * .08, S.ph * .6, Math.cos(S.ph * .9) * .08);
    S.bulbs.forEach((b, k) => { b.visible = Math.sin(S.ph * 6 - k * .9) > -.2; });
    // a TRACTOR BEAM now and then: grows down to the ground, holds, withdraws
    if (S.beamT <= 0 && Math.random() < dt * .06) S.beamT = 5;
    S.beamT -= dt; const k = S.beamT > 0 ? Math.min(1, Math.min(S.beamT, 5 - S.beamT) / .8) : 0;
    const h = S.g.position.y - groundUnder(S.g.position.x, S.g.position.z, 60);
    S.beam.scale.set(1, Math.max(.01, h * k), 1); S.beam.position.y = -.5 - h * k / 2; S.beam.material.opacity = .28 * k; S.beam.visible = k > .01;
  }
}

// ---------------------------------------------------------------- rockets
const rockets = [];
const rocketGeo = new THREE.CylinderGeometry(.07, .09, .55, 8); rocketGeo.rotateX(Math.PI / 2);
const rocketMat = new THREE.MeshStandardMaterial({ color: 0x4e5a3a, roughness: .6, metalness: .3 });
const noseGeo = new THREE.ConeGeometry(.09, .22, 8); noseGeo.rotateX(Math.PI / 2); noseGeo.translate(0, 0, .38);
const noseMat = new THREE.MeshStandardMaterial({ color: 0x8b8f80, roughness: .4, metalness: .6 });
function fireRocket(from, dir, launch = 1) {
  const m = new THREE.Group(); m.add(new THREE.Mesh(rocketGeo, rocketMat), new THREE.Mesh(noseGeo, noseMat));
  m.position.copy(from); m.lookAt(from.clone().add(dir)); scene.add(m);
  rockets.push({ m, v: dir.clone().multiplyScalar(26), age: 0, launch });
  // back-blast + muzzle
  for (let i = 0; i < 6; i++) puff(from.clone().addScaledVector(dir, -1.2), dir.clone().multiplyScalar(-rand(3, 7)).add(new THREE.Vector3(rand(-1, 1), rand(0, 1), rand(-1, 1))), rand(.5, .9), .3, 1.1, 0xbdb6aa, 0x777068, false, .6, 2.5, .8);
  puff(from, dir.clone().multiplyScalar(2), .12, .35, .6, 0xffe9a0, 0xff7020, true);
  sfxLaunch();
}
function solidAt(p) {
  for (const G of golems) if (G.alive && G.drop <= 0 && Math.hypot(p.x - G.pos.x, p.z - G.pos.z) < (G.r || .55) && p.y > G.pos.y && p.y < G.pos.y + (G.h || 1.4)) return true;
  if (p.y <= 0) return true;
  if (cellAt(p.x, p.y, p.z)) return true;
  for (const b of STATIC) if (p.x > b.min.x && p.x < b.max.x && p.y > b.min.y && p.y < b.max.y && p.z > b.min.z && p.z < b.max.z) return true;
  for (const b of barrels) if (b.alive && Math.hypot(p.x - b.pos.x, p.z - b.pos.z) < .5 && Math.abs(p.y - b.pos.y) < .6) { b.fuse = .001; return true; }
  return false;
}
const _step = new THREE.Vector3();
function updateRockets(dt) {
  for (let r = rockets.length - 1; r >= 0; r--) {
    const R = rockets[r]; R.age += dt;
    R.v.multiplyScalar(1 + dt * .9); // a little acceleration -- the motor
    const dist = R.v.length() * dt, n = Math.ceil(dist / .2);
    _step.copy(R.v).multiplyScalar(dt / n);
    let hit = false;
    for (let s = 0; s < n && !hit; s++) {
      R.m.position.add(_step);
      if (solidAt(R.m.position)) { R.m.position.sub(_step); hit = true; }
    }
    if (Math.random() < .9) puff(R.m.position.clone(), new THREE.Vector3(rand(-.3, .3), rand(0, .4), rand(-.3, .3)), rand(.5, 1), .18, .7, 0xddd6cc, 0x8a857e, false, .55, 1.5, .6);
    puff(R.m.position.clone(), new THREE.Vector3(), .06, .22, .1, 0xfff0a0, 0xff6010, true);
    if (hit || R.age > 3) {
      explode(R.m.position.clone(), 2.3, 1, R.launch);
      scene.remove(R.m); rockets.splice(r, 1);
    }
  }
  for (const b of barrels) {
    if (!b.alive || b.fuse < 0) continue;
    b.fuse -= dt;
    if (b.fuse <= 0) { b.alive = false; scene.remove(b.m); explode(b.pos.clone(), 3.2, 1.35, 1, true);
      for (let i = 0; i < 6; i++) spawnDebris(b.pos.x, b.pos.y, b.pos.z, rand(-8, 8), rand(6, 14), rand(-8, 8), i % 2 ? 0xc2311f : 0x3a3a3a, rand(.15, .3), 4, 14); }
  }
}

// ---------------------------------------------------------------- FIRE (build 126, his: "borrow the fire sprites from KORAJIN so we can do actual fire in the
// barrels"): Korajin's flame flipbook (images/fire_sprites_01 -> textures/fire_sheet.webp, 4 x 4: a tongue flares, curls and burns out over its life) on
// ONE points system (every fire in the level = 1 draw). Every barrel burns in its open top; a lit fuse makes it ROAR; the fires light the ground (GI).
const FLAME = { max: 700, n: 0, i: 0, rate: 16, fuseRate: 70, life: [.6, 1.0], size: [.55, .95] };
{ const N = FLAME.max, geo = new THREE.BufferGeometry();
  FLAME.pos = new Float32Array(N * 3); FLAME.siz = new Float32Array(N); FLAME.frm = new Float32Array(N); FLAME.alp = new Float32Array(N); FLAME.age = new Float32Array(N).fill(9); FLAME.lf = new Float32Array(N).fill(1); FLAME.vy = new Float32Array(N); FLAME.vx = new Float32Array(N); FLAME.vz = new Float32Array(N); FLAME.s0 = new Float32Array(N);
  geo.setAttribute('position', new THREE.BufferAttribute(FLAME.pos, 3)); geo.setAttribute('aSize', new THREE.BufferAttribute(FLAME.siz, 1)); geo.setAttribute('aFrame', new THREE.BufferAttribute(FLAME.frm, 1)); geo.setAttribute('aAlpha', new THREE.BufferAttribute(FLAME.alp, 1));
  const tex = texL.load('./textures/fire_sheet.webp?v=' + BUILD); tex.colorSpace = THREE.SRGBColorSpace;
  FLAME.mat = new THREE.ShaderMaterial({ uniforms: { uMap: { value: tex }, uScale: { value: 600 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute float aSize, aFrame, aAlpha; varying float vF, vA; uniform float uScale; void main() { vF = aFrame; vA = aAlpha; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = aSize * uScale / max(.1, -mv.z); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform sampler2D uMap; varying float vF, vA; void main() { if (vA <= .001) discard; float f = floor(vF); vec2 cell = vec2(mod(f, 4.), 3. - floor(f / 4.)); vec2 uv = (cell + vec2(gl_PointCoord.x, 1. - gl_PointCoord.y)) / 4.; vec4 c = texture2D(uMap, uv); gl_FragColor = vec4(c.rgb * c.a * vA * 2.2, c.a * vA); }' });
  FLAME.pts = new THREE.Points(geo, FLAME.mat); FLAME.pts.frustumCulled = false; FLAME.pts.renderOrder = 5; scene.add(FLAME.pts); }
function fireEmit(x, y, z, k = 1, v = null) { const i = FLAME.i; FLAME.i = (FLAME.i + 1) % FLAME.max; // (build 174) v: a thrust velocity (a jet nozzle)
  FLAME.pos[i * 3] = x + rand(-.12, .12); FLAME.pos[i * 3 + 1] = y; FLAME.pos[i * 3 + 2] = z + rand(-.12, .12); FLAME.age[i] = 0; FLAME.lf[i] = rand(FLAME.life[0], FLAME.life[1]) * (.8 + .4 * k);
  FLAME.s0[i] = rand(FLAME.size[0], FLAME.size[1]) * k; FLAME.vy[i] = rand(.7, 1.3) * (.8 + .5 * k); FLAME.vx[i] = rand(-.15, .15); FLAME.vz[i] = rand(-.15, .15);
  if (v) { FLAME.vx[i] = v.x; FLAME.vy[i] = v.y; FLAME.vz[i] = v.z; FLAME.lf[i] *= .35; } }
function updateFire(dt) {
  FLAME.mat.uniforms.uScale.value = renderer.domElement.height * .5 / Math.tan(camera.fov * Math.PI / 360);
  for (const b of barrels) { if (!b.alive) continue; const d2 = b.pos.distanceToSquared(player.pos); if (d2 > 1600) continue;
    const fuse = b.fuse >= 0, rate = fuse ? FLAME.fuseRate : FLAME.rate; b.fireAcc = (b.fireAcc || 0) + dt * rate;
    while (b.fireAcc >= 1) { b.fireAcc--; fireEmit(b.pos.x, b.pos.y + .5, b.pos.z, fuse ? 1.6 : 1); } }
  for (let i = 0; i < FLAME.max; i++) { if (FLAME.age[i] >= FLAME.lf[i]) { FLAME.alp[i] = 0; continue; } FLAME.age[i] += dt; const u = FLAME.age[i] / FLAME.lf[i];
    FLAME.pos[i * 3] += FLAME.vx[i] * dt; FLAME.pos[i * 3 + 1] += FLAME.vy[i] * dt; FLAME.pos[i * 3 + 2] += FLAME.vz[i] * dt;
    FLAME.frm[i] = Math.min(15.99, u * 16); FLAME.siz[i] = FLAME.s0[i] * (.7 + .5 * u); FLAME.alp[i] = Math.min(1, u * 8) * (1 - Math.max(0, u - .75) * 4); }
  const g = FLAME.pts.geometry; for (const k of ['position', 'aSize', 'aFrame', 'aAlpha']) g.attributes[k].needsUpdate = true;
}

// ---------------------------------------------------------------- grenades
const grenades = [];
const nadeGeo = new THREE.SphereGeometry(.13, 12, 9); nadeGeo.scale(1, 1.2, 1);
const nadeMat = new THREE.MeshStandardMaterial({ color: 0x3f4a2c, roughness: .6, metalness: .3 });
const nadeLed = new THREE.MeshBasicMaterial({ color: 0xff2a10 });
const NADE_G = 24;
// THE THROW GUIDE (his, build 61: "the arc feels cheap... a white dash line... glitches when you go higher and lower... something more
// stylized that shows height and distance"): a glowing RIBBON (thin at the hand, fullest at the apex, soft beads flowing toward the
// target), its SHADOW on the ground beneath (the gap between them IS the height), and a RETICLE on the ground the size of the real blast
// (3 m) -- turning segments, a pulse. The landing height glides onto ledges instead of snapping (no more jumping arc).
const NG = { n: 48, w: .085, beadLen: .55, beadSpeed: 1.6, col: new THREE.Color(0x7dffd8), blast: 3.0 };
function stripGeo(n) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 2 * 3), 3));
  const uv = new Float32Array(n * 4); for (let i = 0; i < n; i++) { uv[i * 4] = uv[i * 4 + 2] = i / (n - 1); uv[i * 4 + 1] = -1; uv[i * 4 + 3] = 1; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  const ix = []; for (let i = 0; i < n - 1; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(ix); return g; }
const ribbonMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide,
  uniforms: { uT: { value: 0 }, uLen: { value: 10 }, uC: { value: NG.col } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform float uT, uLen; uniform vec3 uC; varying vec2 vUv;
    void main(){ float edge = 1. - smoothstep(.35, 1., abs(vUv.y));                                   // soft sides
      float s = vUv.x * uLen / ${NG.beadLen.toFixed(2)} - uT * ${NG.beadSpeed.toFixed(2)}; float f = fract(s);
      float bead = smoothstep(0., .18, f) * (1. - smoothstep(.45, .7, f));                           // a soft pill every beadLen m, flowing
      float a = edge * (.28 + .72 * bead) * smoothstep(0., .12, vUv.x) * (1. - smoothstep(.9, 1., vUv.x) * .6);
      gl_FragColor = vec4(uC * (1.2 + bead * .8), a); }` });
const shadowMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide,
  uniforms: {}, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: 'varying vec2 vUv; void main(){ float a = (1. - smoothstep(.2, 1., abs(vUv.y))) * smoothstep(0., .15, vUv.x) * .38; gl_FragColor = vec4(.02, .04, .08, a); }' });
const ribbon = new THREE.Mesh(stripGeo(NG.n), ribbonMat), ribShadow = new THREE.Mesh(stripGeo(NG.n), shadowMat);
for (const m of [ribbon, ribShadow]) { m.frustumCulled = false; m.visible = false; scene.add(m); } ribbon.renderOrder = 6; ribShadow.renderOrder = 4;
const reticleMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide,
  uniforms: { uT: { value: 0 }, uC: { value: NG.col } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform float uT; uniform vec3 uC; varying vec2 vUv;
    void main(){ float r = length(vUv), a = atan(vUv.y, vUv.x);
      float seg = step(.28, fract((a + uT * .5) / 6.2832 * 6.));                                     // the blast edge: six turning segments
      float ring = (1. - smoothstep(.0, .035, abs(r - .93))) * seg;
      float tick = (1. - smoothstep(.0, .02, abs(r - .8))) * step(.9, fract(a / 6.2832 * 24.)) * .6;  // fine inner ticks
      float pulse = fract(uT * .9); float pr = (1. - smoothstep(0., .03, abs(r - pulse * .9))) * (1. - pulse) * .7;
      float core = (1. - smoothstep(.05, .14, r)) + (1. - smoothstep(.0, .025, abs(r - .22))) * .8;
      float fill = (1. - smoothstep(.6, .95, r)) * .06;
      float v = ring + tick + pr + core + fill; if (r > 1.) v = 0.;
      gl_FragColor = vec4(uC * 1.4, clamp(v, 0., 1.)); }` });
const reticle = new THREE.Mesh(new THREE.PlaneGeometry(NG.blast * 2, NG.blast * 2), reticleMat);
reticle.rotation.x = -Math.PI / 2; reticle.renderOrder = 5; reticle.visible = false; scene.add(reticle);
const arc = ribbon, mark = reticle; // (old names, still read elsewhere)
const _rc = new THREE.Vector3(), _rt = new THREE.Vector3(), _rs = new THREE.Vector3(), _rp = [];
function drawGuide(from, vel, T, dt) {
  const n = NG.n, pr = ribbon.geometry.attributes.position, ps = ribShadow.geometry.attributes.position;
  for (let i = 0; i < n; i++) { const t = T * i / (n - 1); (_rp[i] = _rp[i] || new THREE.Vector3()).set(from.x + vel.x * t, from.y + vel.y * t - .5 * NADE_G * t * t, from.z + vel.z * t); }
  let len = 0; for (let i = 1; i < n; i++) len += _rp[i].distanceTo(_rp[i - 1]);
  camera.getWorldPosition(_rc);
  for (let i = 0; i < n; i++) {
    const p = _rp[i], q = _rp[Math.min(n - 1, i + 1)], o = _rp[Math.max(0, i - 1)], u = i / (n - 1);
    _rt.subVectors(q, o).normalize(); _rs.subVectors(_rc, p).cross(_rt).normalize();
    const w = NG.w * (.45 + .9 * Math.sin(Math.PI * Math.min(1, u * 1.15))); // thin at the hand, fullest near the apex
    pr.setXYZ(i * 2, p.x - _rs.x * w, p.y - _rs.y * w, p.z - _rs.z * w); pr.setXYZ(i * 2 + 1, p.x + _rs.x * w, p.y + _rs.y * w, p.z + _rs.z * w);
    const gy = groundUnder(p.x, p.z, p.y) + .035, sx = -_rt.z, sz = _rt.x, sl = Math.hypot(sx, sz) || 1, sw = .07 + .05 * u;
    ps.setXYZ(i * 2, p.x - sx / sl * sw, gy, p.z - sz / sl * sw); ps.setXYZ(i * 2 + 1, p.x + sx / sl * sw, gy, p.z + sz / sl * sw);
  }
  pr.needsUpdate = ps.needsUpdate = true; ribbonMat.uniforms.uLen.value = len; ribbonMat.uniforms.uT.value += dt; reticleMat.uniforms.uT.value += dt;
}
const nadeTarget = new THREE.Vector3();
let nadeCd = 0;
function throwVel(from, to, out) { // a lob that lands on `to`: the flight is longer the further it goes
  const dx = to.x - from.x, dz = to.z - from.z, d = Math.hypot(dx, dz), T = .45 + d * .055;
  return out.set(dx / T, (to.y - from.y + .5 * NADE_G * T * T) / T, dz / T);
}
const _hand = new THREE.Vector3(), _tv = new THREE.Vector3();
const NADE_SMOOTH = 7; // how fast the landing ring follows the thumb (lower = more drag)
const nadeOff = new THREE.Vector2(); let nadeShown = false, nadeY = 0;
// THE RELEASE POINT: one fixed spot over her right shoulder -- the guide starts here and the grenade leaves from here (it used to start
// from a guess while the real throw left the moving hand, so the arc never began where the grenade did)
function handPos(out) { const P = player, fx = Math.sin(P.yaw), fz = Math.cos(P.yaw); return out.set(P.pos.x - fz * .22 + fx * .15, P.pos.y + 1.75, P.pos.z + fx * .22 + fz * .15); }
function grenadeAim(dt, aimNow) {
  nadeCd -= dt;
  // (build 118, his: "back to equipping a bomb and throwing it with the right stick how it was -- I'm not feeling the down thing") the slingshot is gone:
  // the GRENADE slot in the weapon pill, then the right stick UP aims (orbit; any push in twin aim), its push = distance, letting go throws
  const P = player, showPad = weapon() === 'grenade' && pads.R.id !== null && (CTRL.mode === 'orbit' && !nadeShown ? -pads.R.y > .3 : Math.hypot(pads.R.x, Math.min(pads.R.y, 0)) > .3); // (build 152) up starts it; once shown, any push up-or-sideways holds it
  const showMouse = weapon() === 'grenade' && mouse.active && !TPS.lock && pads.R.id === null && pads.L.id === null && aimNow;
  if (showPad) { // stick push = distance, 3 .. 18 m, eased (fine control near), and the landing point DRAGS after the thumb
    const push = CTRL.mode === 'orbit' ? Math.max(.31, -pads.R.y) : Math.hypot(pads.R.x, pads.R.y); // (build 173) the UP push = the distance; sideways only steers
    const m = Math.pow(clamp((push - .3) / .7, 0, 1), 1.4), dist = 3 + m * 15;
    const rx = aimW.x * dist, rz = aimW.z * dist;
    if (!nadeShown) nadeOff.set(rx, rz); else { nadeOff.x = damp(nadeOff.x, rx, NADE_SMOOTH, dt); nadeOff.y = damp(nadeOff.y, rz, NADE_SMOOTH, dt); }
    nadeTarget.set(P.pos.x + nadeOff.x, 0, P.pos.z + nadeOff.y);
  } else if (showMouse) {
    raycaster.setFromCamera(new THREE.Vector2(mouse.x / innerWidth * 2 - 1, -(mouse.y / innerHeight) * 2 + 1), camera);
    plane.set(new THREE.Vector3(0, 1, 0), 0); raycaster.ray.intersectPlane(plane, nadeTarget);
    const dx = nadeTarget.x - P.pos.x, dz = nadeTarget.z - P.pos.z, d = Math.hypot(dx, dz);
    if (d > 20) { nadeTarget.x = P.pos.x + dx / d * 20; nadeTarget.z = P.pos.z + dz / d * 20; }
  }
  if (showPad || showMouse) {
    nadeTarget.y = groundUnder(nadeTarget.x, nadeTarget.z, 50);
    const cTop = Math.max(floorBelow(nadeTarget.x, nadeTarget.z, 40), (() => { let y = nadeTarget.y; for (let j = 0; j < 60; j++) if (cellAt(nadeTarget.x, (j + .5) * CELL, nadeTarget.z)) y = Math.max(y, (j + 1) * CELL); return y; })()); // (build 173) every surface: blocks, street decks, sky pads, static boxes
    nadeY = arc.visible ? damp(nadeY, cTop, 10, dt) : cTop; nadeTarget.y = nadeY; // glides onto a ledge, never snaps
    handPos(_hand); throwVel(_hand, nadeTarget, _tv);
    drawGuide(_hand, _tv, .45 + Math.hypot(nadeTarget.x - _hand.x, nadeTarget.z - _hand.z) * .055, dt);
    ribbon.visible = ribShadow.visible = true;
    mark.position.set(nadeTarget.x, nadeTarget.y + .04, nadeTarget.z); mark.visible = true;
  } else { ribbon.visible = ribShadow.visible = false; mark.visible = false; }
  const wasShown = nadeShown; nadeShown = showPad;
  if (throwReq.z) {
    const ok = weapon() === 'grenade' && nadeCd <= 0 && P.rollT <= 0;
    if (ok && throwReq.z === 1 && wasShown) { // the pad came off: throw exactly where the (smoothed) arc was showing
      nadeTarget.set(P.pos.x + nadeOff.x, nadeY, P.pos.z + nadeOff.y); // exactly the landing the guide showed
      P.yaw = Math.atan2(nadeOff.x, nadeOff.y);
    } else if (ok && throwReq.z === 2) { // (build 147) the QUICK TOSS: along the swipe (screen direction), onto the nearest enemy within 30 deg + 22 m that way, else 11 m out
      const dir = _tv.copy(camR).multiplyScalar(throwReq.x).addScaledVector(camF, throwReq.y).setY(0).normalize(); let best = null, bs = 0;
      for (const G of golems) { if (!G.alive || G.drop > 0) continue; const dx = G.pos.x - P.pos.x, dz = G.pos.z - P.pos.z, d = Math.hypot(dx, dz); if (d < 2 || d > 22) continue;
        const c = (dx * dir.x + dz * dir.z) / d; if (c > .866 && c / d > bs) { bs = c / d; best = G; } }
      if (best) nadeTarget.set(best.pos.x, groundUnder(best.pos.x, best.pos.z, best.pos.y + 1), best.pos.z);
      else { nadeTarget.set(P.pos.x + dir.x * 11, 0, P.pos.z + dir.z * 11); nadeTarget.y = groundUnder(nadeTarget.x, nadeTarget.z, 50); }
      P.yaw = Math.atan2(nadeTarget.x - P.pos.x, nadeTarget.z - P.pos.z);
    } else if (ok && throwReq.z === 1) { // a quick release that never showed an arc: from the stick
      const m = clamp((Math.hypot(throwReq.x, throwReq.y) - .3) / .7, 0, 1), dist = 3 + m * 15;
      const dir = _tv.copy(camR).multiplyScalar(throwReq.x).addScaledVector(camF, throwReq.y).normalize();
      P.yaw = Math.atan2(dir.x, dir.z);
      nadeTarget.set(P.pos.x + dir.x * dist, 0, P.pos.z + dir.z * dist); nadeTarget.y = groundUnder(nadeTarget.x, nadeTarget.z, 50);
    }
    if (ok) { P.throwT = 0; P.nadePend = nadeTarget.clone(); nadeCd = throwReq.z === 2 ? .38 : .6; sfxWhoosh(); } // released at the throw's release frame (updateThrow)
    throwReq.set(0, 0, 0);
  }
}
// the grenade in his hand while cocked / mid-throw, and the release itself
const handNade = new THREE.Mesh(nadeGeo, nadeMat); handNade.castShadow = true; handNade.visible = false; scene.add(handNade);
// FOOT CONTACT: each toe's height above her feet, per frame -- a toe that was LIFTED (STEPS.up) and comes DOWN (STEPS.down) is a footfall:
// the sound of the surface under it (a block by its family, a set piece = stone, the ground = grass), louder the faster she goes
const STEPS = { up: .11, down: .055, gap: .16, vol: .42, feet: null, st: [1, 1], t: [0, 0] };
function stepSurf(x, y, z) { const cl = cellAt(x, y - .15, z); if (cl) { const m = cellSurf(cl); return m === 'metal' ? 'metal' : m === 'wood' ? 'wood' : 'stone'; }
  for (const b of STATIC) if (x > b.min.x && x < b.max.x && z > b.min.z && z < b.max.z && Math.abs(b.max.y - y) < .3) return 'stone'; return y > .05 ? 'stone' : 'grass'; }
function updateSteps(dt) {
  const P = player, rec = RECS[charId]; if (!rec || !model || selecting) return;
  if (!rec.toes) { rec.toes = []; rec.scene.traverse(o => { if (o.isBone && /(Left|Right)ToeBase$/.test(o.name)) rec.toes.push(o); }); if (rec.toes.length < 2) { rec.toes = []; rec.scene.traverse(o => { if (o.isBone && /(Left|Right)Foot$/.test(o.name)) rec.toes.push(o); }); } }
  const sp = Math.hypot(P.vel.x, P.vel.z), on = P.grounded && !P.kd && !P.mel && P.slideT <= 0 && P.rollT <= 0 && sp > .6;
  rec.toes.forEach((b, i) => { STEPS.t[i] += dt; const y = b.getWorldPosition(_t).y - P.pos.y;
    if (y > STEPS.up) STEPS.st[i] = 1;
    else if (y < STEPS.down && STEPS.st[i] && on && STEPS.t[i] > STEPS.gap) { STEPS.st[i] = 0; STEPS.t[i] = 0; STEPS.n = (STEPS.n || 0) + 1;
      sfxSet('step_' + stepSurf(_t.x, P.pos.y, _t.z), STEPS.vol * clamp(.35 + sp / RUN * .8, .35, 1.1), .92, 1.08); }
    else if (y < STEPS.down) STEPS.st[i] = 0; });
}
function updateThrow(dt) {
  const P = player;
  const before = P.throwT; P.throwT += dt;
  const hb = handBone();
  const show = weapon() === 'grenade' && !!hb && (nadeShown || (P.throwT < THROW.relT));
  handNade.visible = show && !selecting;
  if (hb) { hb.getWorldPosition(_hand); handNade.position.copy(_hand); }
  if (P.nadePend && before < THROW.relT && P.throwT >= THROW.relT) {
    handPos(_hand); // from the guide's own start point, so it flies the arc that was shown
    throwGrenade(_hand.clone(), throwVel(_hand, P.nadePend, new THREE.Vector3()), CHARGES.shift() || null); P.nadePend = null; nadeHud();
  }
}
function throwGrenade(p, v, kind = null) {
  let m, led = null;
  if (kind && kind !== 'bomblet') { m = makeOrb(kind); m.scale.setScalar(.55); } // a POWER ORB flies as itself
  else { m = new THREE.Group(); const b = new THREE.Mesh(nadeGeo, nadeMat); b.castShadow = true; led = new THREE.Mesh(new THREE.SphereGeometry(.035, 6, 4), nadeLed); led.position.y = .16; m.add(b, led);
    if (kind === 'bomblet') m.scale.setScalar(.6); }
  m.position.copy(p); scene.add(m);
  grenades.push({ m, led, v, kind, fuse: kind === 'bomblet' ? rand(.55, 1.0) : 1.7, spin: new THREE.Vector3(rand(-9, 9), rand(-9, 9), rand(-9, 9)) });
  if (kind !== 'bomblet') sfxThrow();
}
// ---------------------------------------------------------------- POWER ORBS (his, build 64: "little power-up balls... single, double, triple...
// designing the visual around what they do when they explode"): pick one up = your grenade slot holds that many charges of it (CHARGES);
// a throw uses the next charge. fx_orbs.js draws them all as shader NOISE BALLS.
const CHARGES = [];
const STARCOLS = [[0xffc23a, 0xff3a7a, 0xffffff], [0x3affd0, 0x3a8aff, 0xffffff], [0xff5a2a, 0xffe03a], [0xc23aff, 0xff3ad2, 0xffffff], [0x7dff3a, 0x3affd0]];
// [kind, x, z, floor y] -- the floor given where it is breakable cells (groundUnder sees only solid boxes): the tier top 2 m, the lookout 8 m
const ORB_HOME = [['plasma', -4, -32], ['cluster', 5.5, -25.2, 2], ['vortex', 0, -22.5, 8], ['plasma', 8, -6], ['cluster', -10, 2]];
const ORBS = ORB_HOME.map(([kind, x, z, fy]) => { const g = makeOrb(kind); const y = (fy ?? groundUnder(x, z, 40)) + .9; g.position.set(x, y, z); scene.add(g); return { g, kind, t: -1 }; });
const PULLS = [];
function setCharges(kind) { CHARGES.length = 0; for (let i = 0; i < ORB_KINDS[kind].charges; i++) CHARGES.push(kind); nadeHud(); }
function nadeHud() {
  const el = document.getElementById('nadeq'); if (!el) return;
  const k = CHARGES[0]; el.textContent = k ? CHARGES.length : ''; el.style.background = k ? '#' + new THREE.Color(ORB_KINDS[k].a).getHexString() : 'transparent';
  NG.col.set(k ? ORB_KINDS[k].a : 0x7dffd8); reticle.scale.setScalar(k ? ORB_KINDS[k].R / NG.blast : 1);
}
function updateOrbs(dt) {
  const P = player;
  for (const O of ORBS) {
    if (O.t > 0) { O.t -= dt; if (O.t <= 0) O.g.visible = true; }
    tickOrb(O.g, clock + O.g.position.x);
    if (O.g.visible && P.pos.distanceTo(_v.copy(O.g.position).setY(O.g.position.y - .9)) < 1.2) {
      O.g.visible = false; O.t = O.drop ? 1e9 : 25; if (O.drop) scene.remove(O.g); setCharges(O.kind); if (!sfxSet('powerup', .6)) sfxPickup();
      for (let q = 0; q < 14; q++) puff(O.g.position.clone(), new THREE.Vector3(rand(-3, 3), rand(1, 5), rand(-3, 3)), rand(.3, .6), .1, .02, ORB_KINDS[O.kind].a, ORB_KINDS[O.kind].b, true, 1, 2);
    }
  }
  // VORTEX pulls: golems, barrels and (gently) her drawn to the centre for the beat before it blows
  for (let i = PULLS.length - 1; i >= 0; i--) { const V = PULLS[i]; V.t -= dt;
    for (const G of golems) if (G.alive) { _a.subVectors(V.p, G.pos).setY(0); const d = _a.length(); if (d < 7 && d > .3) G.vel.addScaledVector(_a.normalize(), 22 * dt * (1 - d / 7)); }
    _a.subVectors(V.p, P.pos).setY(0); { const d = _a.length(); if (d < 6 && d > .5 && !P.kd) P.vel.addScaledVector(_a.normalize(), 9 * dt * (1 - d / 6)); }
    if (V.t <= 0) { explode(V.p.clone(), ORB_KINDS.vortex.R, 1.6, 1.8, false, 'boom', 'vortex'); sfxSet('boom', .7, .7, .8); vortexBlast(scene, V.p); PULLS.splice(i, 1); }
  }
  updateFX(dt);
}
function updateGrenades(dt) {
  for (let i = grenades.length - 1; i >= 0; i--) {
    const G = grenades[i], p = G.m.position;
    G.fuse -= dt;
    if (G.led) G.led.visible = Math.sin(G.fuse * (G.fuse < .6 ? 60 : 22)) > 0;
    G.v.y -= NADE_G * dt;
    // move each axis on its own so a wall bounces the right component
    for (const ax of ['x', 'y', 'z']) {
      const d = G.v[ax] * dt; p[ax] += d;
      if (solidAt(p)) { p[ax] -= d; G.v[ax] *= -.38; if (ax === 'y') { G.v.x *= .7; G.v.z *= .7; G.spin.multiplyScalar(.7); if (Math.abs(G.v.y) > 2) sfxClink(); } }
    }
    G.m.rotation.x += G.spin.x * dt; G.m.rotation.z += G.spin.z * dt;
    if (G.kind && G.kind !== 'bomblet') tickOrb(G.m, clock * 2);
    if (G.fuse <= 0) {
      const q = p.clone().setY(p.y + .2);
      if (G.kind === 'plasma') { explode(q, ORB_KINDS.plasma.R, 1.3, 1.7, false, 'plasma'); sfxSet('plasmaHit', .7, .8, .9); plasmaBlast(scene, q); }
      else if (G.kind === 'cluster') { explode(q, ORB_KINDS.cluster.R, .7, 1); clusterPop(scene, q);
        for (let b = 0; b < 5; b++) { const a = b / 5 * 6.283 + rand(-.3, .3), sp = rand(4.5, 7.5); throwGrenade(q.clone().setY(q.y + .3), new THREE.Vector3(Math.sin(a) * sp, rand(6, 9), Math.cos(a) * sp), 'bomblet'); } }
      else if (G.kind === 'bomblet') { explode(q, 1.9, .8, 1, false, 'pop'); fireworkStar(scene, q, pickOf(Math.random, STARCOLS)); }
      else if (G.kind === 'vortex') { vortexPull(scene, q, .75); PULLS.push({ p: q, t: .75 }); }
      else explode(q, 3.0, 1.2, 1.7);
      scene.remove(G.m); grenades.splice(i, 1);
    }
  }
}

// ---------------------------------------------------------------- audio (tiny synth, unlocked on the first input)
let AC = null;
let MASTER = null, VOL = (() => { try { const v = parseFloat(localStorage.getItem('jax.vol')); return isFinite(v) ? v : 1; } catch (e) { return 1; } })();
function OUT() { if (!MASTER) { MASTER = AC.createGain(); MASTER.gain.value = VOL; MASTER.connect(AC.destination); } return MASTER; }
function setVol(v) { VOL = v; if (MASTER) MASTER.gain.value = v; try { localStorage.setItem('jax.vol', v); } catch (e) {} }
function audio() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); setTimeout(() => { for (const n in SNDRAW) sndGet(n); }, 0); } catch (e) {} } if (AC && AC.state === 'suspended') AC.resume(); return AC; }
// RECORDED sounds (audio/, CC0 -- audio/CREDITS.txt): fetched at boot, decoded once the audio unlocks; a synth stands in until then
const SND = {}, SNDRAW = {};
const SNDS = { ui: ['ui_tick_1', 'ui_tick_2'],
  // KORAJIN'S ACTION SOUNDS (build 80, his: "steal the ones from my other game")
  slam: ['k_slam'], land: ['k_ground_1', 'k_ground_2'], whoosh: ['k_swoosh_1', 'k_swoosh_2', 'k_swoosh_3', 'k_swoosh_4'], mhit: ['k_hit_1', 'k_hit_2', 'k_hit_3'],
  // (build 106, his: "when you shoot rocks or metal or a robot you need bangs, clangs, tins") IMPACTS by surface -- the CC0 "75 breaking / falling / hit
  // sfx" pack (OpenGameArt) + Korajin's CC0 stone set
  imp_metal: ['imp_metal_hit_01', 'imp_metal_hit_02', 'imp_metal_hit_03', 'imp_metal_hit_04', 'imp_metal_hit_05', 'imp_metal_hit_06'],
  imp_rock: ['stone_chip_a', 'stone_chip_b', 'stone_crack_a', 'stone_hit_a', 'stone_hit_b', 'imp_rock_hit_01'], imp_knock: ['stone_knock_a', 'stone_knock_b'],
  imp_wood: ['imp_wood_hit_01', 'imp_wood_hit_02', 'imp_wood_hit_03'], imp_glass: ['imp_glass_hit_01', 'imp_glass_hit_02'],
  // FOOTSTEPS (build 114, his: "borrow footsteps from my last game and link them to her actual steps") -- Korajin's audio/steps (see CREDITS)
  step_grass: ['step_grass_1', 'step_grass_2', 'step_grass_3', 'step_grass_4'], step_stone: ['step_stone_1', 'step_stone_2', 'step_stone_3', 'step_stone_4'],
  step_wood: ['step_wood_1', 'step_wood_2', 'step_wood_3', 'step_wood_4'], step_metal: ['step_metal_1', 'step_metal_2', 'step_metal_3', 'step_metal_4', 'step_metal_5', 'step_metal_6'],
  crash: ['stone_break_a', 'stone_break_b', 'stone_crack_b'], rumble: ['stone_rumble'], // (build 125) the robot smashing through a wall
  clang: ['metal_clang_01', 'metal_clang_02', 'metal_clang_03'], ping: ['metal_ping_01'], // (build 103, his: "clang and clash when we hit stuff" -- Korajin's metal clang, a LAYER over the hit)
  boom: ['k_boom'], plasma: ['k_plasma_1', 'k_plasma_2', 'k_plasma_3'], plasmaHit: ['k_plasma_hit'], pop: ['k_pop'], powerup: ['k_powerup'], shot: ['pistol_shot_1', 'pistol_shot_2', 'pistol_shot_3', 'pistol_shot_4'], rifle: ['rifle_shot_1', 'rifle_shot_2', 'rifle_shot_3'], auto: ['auto_shot_1', 'auto_shot_2', 'auto_shot_3'], stone: ['impact_chip_a', 'impact_chip_b', 'impact_hit_a', 'impact_knock_a'], body: ['impact_thud_a_1', 'impact_thud_a_2'] };
for (const n of Object.values(SNDS).flat()) fetch('./audio/' + n + '.mp3?v=' + BUILD).then(r => r.arrayBuffer()).then(b => { SNDRAW[n] = b; }).catch(() => {});
function sndGet(n) {
  if (SND[n] || !AC || !SNDRAW[n]) return SND[n];
  const b = SNDRAW[n]; SNDRAW[n] = null; AC.decodeAudioData(b, d => { SND[n] = d; }, () => {}); return null;
}
// play one of a set (never the same one twice running), a little pitch variety; false if none is decoded yet
const SLAST = {};
function sfxSet(set, vol, r0 = .94, r1 = 1.06) {
  if (!AC) return false; const L = SNDS[set]; let i = Math.floor(Math.random() * L.length); if (i === SLAST[set]) i = (i + 1) % L.length; SLAST[set] = i;
  let buf = sndGet(L[i]); for (let k = 1; !buf && k < L.length; k++) buf = sndGet(L[(i + k) % L.length]); if (!buf) return false;
  const gn = AC.createGain(); gn.gain.value = vol; gn.connect(OUT()); const src = AC.createBufferSource(); src.buffer = buf; src.playbackRate.value = rand(r0, r1); src.connect(gn); src.start(); return true;
}
function sfxPistol() { // his: "doesn't sound like a gun" (two .22s) -> four shots of a real 9 mm (CZ), rotated
  if (sfxSet('shot', .55, .95, 1.05)) return; const t = AC.currentTime, gn = AC.createGain(); gn.connect(OUT());
  const src = AC.createBufferSource(); src.buffer = noiseBuf(.18); const hp = AC.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 700;
  gn.gain.setValueAtTime(.5, t); gn.gain.exponentialRampToValueAtTime(.001, t + .16); src.connect(hp).connect(gn); src.start(t);
}
function noiseBuf(sec) { const b = AC.createBuffer(1, AC.sampleRate * sec, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; }
function sfxBoom(power, dist) {
  if (!AC) return; const t = AC.currentTime, vol = clamp(1.2 - dist / 40, .15, 1) * .9 * power;
  const src = AC.createBufferSource(); src.buffer = noiseBuf(1.6);
  const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(1800, t); lp.frequency.exponentialRampToValueAtTime(120, t + 1.2);
  const gn = AC.createGain(); gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(.001, t + 1.5);
  src.connect(lp).connect(gn).connect(OUT()); src.start(t);
  const o = AC.createOscillator(); o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(30, t + .5);
  const og = AC.createGain(); og.gain.setValueAtTime(vol * .9, t); og.gain.exponentialRampToValueAtTime(.001, t + .6);
  o.connect(og).connect(OUT()); o.start(t); o.stop(t + .6);
}
function sfxThrow() {
  if (!AC) return; const t = AC.currentTime;
  const src = AC.createBufferSource(); src.buffer = noiseBuf(.3);
  const bp = AC.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.setValueAtTime(900, t); bp.frequency.exponentialRampToValueAtTime(300, t + .25);
  const gn = AC.createGain(); gn.gain.setValueAtTime(.25, t); gn.gain.exponentialRampToValueAtTime(.001, t + .28);
  src.connect(bp).connect(gn).connect(OUT()); src.start(t);
}
function sfxWhoosh() {
  if (!AC) return; const t = AC.currentTime + .1;
  const src = AC.createBufferSource(); src.buffer = noiseBuf(.35);
  const bp = AC.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.4; bp.frequency.setValueAtTime(400, t); bp.frequency.exponentialRampToValueAtTime(1600, t + .2);
  const gn = AC.createGain(); gn.gain.setValueAtTime(.001, t); gn.gain.exponentialRampToValueAtTime(.22, t + .12); gn.gain.exponentialRampToValueAtTime(.001, t + .3);
  src.connect(bp).connect(gn).connect(OUT()); src.start(t);
}
// (build 174, his: "standard AI-made noises -- replace them"): every little synth helper tries a RECORDED CC0 set first (audio/); the synth
// only plays before the files decode. thud -> ground / knock hits, pickup -> the Korajin power-up, tick -> a stone chip, clink -> a metal ping.
function sfxThud() { if (sfxSet('imp_knock', .45, .85, 1.05)) return;
  if (!AC) return; const t = AC.currentTime, o = AC.createOscillator(), gn = AC.createGain();
  o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(55, t + .15);
  gn.gain.setValueAtTime(.35, t); gn.gain.exponentialRampToValueAtTime(.001, t + .2);
  o.connect(gn).connect(OUT()); o.start(t); o.stop(t + .21);
}
function sfxPickup() { if (sfxSet('powerup', .55, 1.05, 1.2)) return;
  if (!AC) return; const t = AC.currentTime;
  for (const [f, d] of [[660, 0], [880, .08], [1320, .16]]) {
    const o = AC.createOscillator(), gn = AC.createGain(); o.type = 'triangle'; o.frequency.value = f;
    gn.gain.setValueAtTime(.001, t + d); gn.gain.exponentialRampToValueAtTime(.2, t + d + .02); gn.gain.exponentialRampToValueAtTime(.001, t + d + .25);
    o.connect(gn).connect(OUT()); o.start(t + d); o.stop(t + d + .26);
  }
}
function sfxTick() { if (sfxSet('imp_rock', .12, 1.2, 1.5)) return;
  if (!AC) return; const t = AC.currentTime, o = AC.createOscillator(), gn = AC.createGain();
  o.type = 'square'; o.frequency.setValueAtTime(rand(180, 260), t);
  gn.gain.setValueAtTime(.05, t); gn.gain.exponentialRampToValueAtTime(.001, t + .06);
  o.connect(gn).connect(OUT()); o.start(t); o.stop(t + .07);
}
function sfxClink() { if (sfxSet('ping', .3, 1.1, 1.3)) return;
  if (!AC) return; const t = AC.currentTime, o = AC.createOscillator(), gn = AC.createGain();
  o.type = 'triangle'; o.frequency.setValueAtTime(rand(1400, 1900), t);
  gn.gain.setValueAtTime(.12, t); gn.gain.exponentialRampToValueAtTime(.001, t + .12);
  o.connect(gn).connect(OUT()); o.start(t); o.stop(t + .13);
}
function sfxLaunch() {
  if (!AC) return; const t = AC.currentTime;
  const src = AC.createBufferSource(); src.buffer = noiseBuf(.5);
  const bp = AC.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.setValueAtTime(600, t); bp.frequency.exponentialRampToValueAtTime(2400, t + .35); bp.Q.value = .8;
  const gn = AC.createGain(); gn.gain.setValueAtTime(.45, t); gn.gain.exponentialRampToValueAtTime(.001, t + .45);
  src.connect(bp).connect(gn).connect(OUT()); src.start(t);
}

// ---------------------------------------------------------------- input: two floating pads (left = body, right = verb) + keyboard/mouse
const input = { move: new THREE.Vector2(), aim: new THREE.Vector2(), aiming: false, firing: false, jump: false, roll: false, rollQ: 0, rollDir: new THREE.Vector2(), swing: false, swingQ: 0, swingDir: new THREE.Vector2() };
// weapons: the RPG (hold the right stick past half = auto-fire) and the GRENADE (hold to aim the arc, release to throw)
const WEAPONS = ['pistol', 'rifle', 'rifle_auto', 'rpg', 'grenade']; // the PISTOL is the starting gun (his, build 50); the select stage still shows the shouldered RPG
let wpn = 3; // the select stage shows the RPG
const weapon = () => WEAPONS[wpn];
const isGun = () => weapon() === 'rpg' || weapon() in GUNS;
const isLong = () => weapon() === 'rifle' || weapon() === 'rifle_auto';
const throwReq = new THREE.Vector3(); // x, y = stick, z = 1 pad / 2 mouse / 0 none
const wbtn = document.getElementById('wswap');
function setWeapon(i) {
  wpn = ((i % WEAPONS.length) + WEAPONS.length) % WEAPONS.length;
  for (const el of wbtn.querySelectorAll('[data-w]')) el.classList.toggle('on', el.dataset.w === weapon());
}
// THE WEAPON SLIDER (his, build 77: "press on it and slide it up and down... a highlighted weapon... the satisfying click from Korajin's title
// menu as it passes each weapon... slide-throw to the top or bottom"): press anywhere on the pill and drag -- the highlight follows the
// thumb slot by slot with Korajin's tick; let go = that weapon; a quick FLING up / down throws it to the top (pistol) / bottom (grenade);
// a plain tap on a slot picks it.
const WSL = { fling: .9, flingMin: 18 }; let wsl = null;
function wslot(y) { const sl = [...wbtn.querySelectorAll('[data-w]')], r = wbtn.getBoundingClientRect(); const i = Math.floor((y - r.top - 4) / ((r.height - 8) / sl.length)); return clamp(i, 0, sl.length - 1); }
function wshow(i) { [...wbtn.querySelectorAll('[data-w]')].forEach((el, k) => el.classList.toggle('hover', k === i)); }
wbtn.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); audio(); wbtn.setPointerCapture(e.pointerId);
  const i = wslot(e.clientY); wsl = { id: e.pointerId, i, y0: e.clientY, hist: [[performance.now(), e.clientY]] }; wbtn.classList.add('drag'); wshow(i); sfxSet('ui', .55, 1.05, 1.15); });
wbtn.addEventListener('pointermove', e => { if (!wsl || e.pointerId !== wsl.id) return; e.preventDefault(); e.stopPropagation();
  wsl.hist.push([performance.now(), e.clientY]); while (wsl.hist.length > 2 && performance.now() - wsl.hist[0][0] > 90) wsl.hist.shift();
  const i = wslot(e.clientY); if (i !== wsl.i) { sfxSet('ui', .6, i > wsl.i ? .95 : 1.15, i > wsl.i ? 1.0 : 1.2); wsl.i = i; wshow(i); } });
function wslEnd(e) { if (!wsl || e.pointerId !== wsl.id) return; e.preventDefault(); e.stopPropagation();
  const h = wsl.hist, now = performance.now(), a = h[0], v = (e.clientY - a[1]) / Math.max(1, now - a[0]); let i = wsl.i;
  if (Math.abs(v) > WSL.fling && Math.abs(e.clientY - wsl.y0) > WSL.flingMin) i = v < 0 ? 0 : WEAPONS.length - 1; // the slide-throw
  if (i !== wsl.i) { sfxSet('ui', .6, 1.2, 1.3); wshow(i); }
  wsl = null; wbtn.classList.remove('drag'); setTimeout(() => wshow(-1), 160);
  if (i !== wpn) swapTo(i); }
wbtn.addEventListener('pointerup', wslEnd); wbtn.addEventListener('pointercancel', wslEnd);
// THE SWAP: he reaches back over his shoulder (Mixamo "Grabbing Rifle From Behind The Shoulder", .38 -> 1.0 s: the hand behind the
// shoulder, measured with tools/throwscan.py), the weapon changes at the top of the reach, and the arm plays back -- ~.6 s, upper body
const SWAP = { from: .38, peak: 1.0, speed: 2.0 }; SWAP.half = (SWAP.peak - SWAP.from) / SWAP.speed;
// THE BOMB BUTTON (build 147, his: "a designated button to arm your bombs... pop them out real fast, throw, put them away"): left of the rack's
// foot. Tap = bombs OUT (she remembers the gun she had); tap again = that gun back. With bombs out: SWIPE the right stick = quick toss, HOLD = aim.
const bombBtn = document.createElement('div'); bombBtn.id = 'bombbtn';
bombBtn.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26"><circle cx="11" cy="14" r="7" fill="#ffd0ee"/><path d="M15 8l3-3M17 3l1 2M20 4l-2 1M20 7l-2-1" stroke="#ffd0ee" stroke-width="1.8" stroke-linecap="round" fill="none"/></svg>';
bombBtn.style.cssText = 'position:fixed;right:calc(env(safe-area-inset-right) + 74px);bottom:calc(env(safe-area-inset-bottom) + 34%);width:50px;height:50px;border-radius:25px;display:flex;align-items:center;justify-content:center;background:rgba(10,14,10,.3);border:1px solid rgba(255,255,255,.3);z-index:6;touch-action:none';
document.body.appendChild(bombBtn); let bombPrev = 0;
bombBtn.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); audio(); const gi = WEAPONS.indexOf('grenade');
  if (weapon() === 'grenade') swapTo(bombPrev); else { bombPrev = ((wpn % WEAPONS.length) + WEAPONS.length) % WEAPONS.length; swapTo(gi); } });
const wswapEl = document.getElementById('wswap'); let bombPlaced = '';
function bombBtnTick() { { const r = wswapEl.getBoundingClientRect(), k = innerWidth + 'x' + innerHeight + ':' + Math.round(r.bottom); // sits beside the rack's FOOT, wherever the rack is
    if (k !== bombPlaced && r.height > 0) { bombPlaced = k; bombBtn.style.bottom = 'auto'; bombBtn.style.top = Math.round(r.bottom - 52) + 'px'; } } const on = weapon() === 'grenade', want = selecting ? 'none' : 'flex'; if (bombBtn.style.display !== want) bombBtn.style.display = want;
  const bg = on ? 'rgba(255,60,170,.55)' : 'rgba(10,14,10,.3)'; if (bombBtn.style.background !== bg) bombBtn.style.background = bg; }
function swapTo(i) {
  if (selecting || !model || player.swapT < SWAP.half * 2) { setWeapon(i); return; }
  player.swapT = 0; player.swapTo = i;
  // the PISTOL lives on her thigh: a swap to or from it reaches DOWN to the holster (procedural, pistolDraw), not over the shoulder
  player.swapPis = WEAPONS[((i % WEAPONS.length) + WEAPONS.length) % WEAPONS.length] === 'pistol' || weapon() === 'pistol';
}
// the JET button: held = thrust. Only shown while the pack has fuel.
// THE JETPACK IS ON THE STICKS (his): jump, then press and HOLD either stick -- a touch that BEGINS IN THE AIR and stays down past
// JETHOLD is thrust (the left one still steers). A touch that began on the ground never thrusts, so running and jumping stay as they were.
const JETHOLD = 130; // ms -- a tap shorter than this is still the double jump
// AND ONLY THE STICK THAT STARTED THE JUMP (his, build 16): jumped with the right -> only a right hold flies; jumped with the left ->
// only a left hold, so steering with the left after a right-stick jump never lights it by accident.
const jetHeldNow = () => { const p = pads[player.jumpSide]; return !!p && p.id !== null && p.air && p.t0 > player.jumpAt && performance.now() - p.t0 > JETHOLD; };
const PAD_R = 65;
// the flick is Korajin's: the DELTA over a moving 160 ms window (so it fires out of a held run, not only from rest), armed when
// that delta passes .95 of the pad radius, fired when the thumb comes off within 140 ms of arming
const FLICK = { at: .8, within: .16, let: .14 };
// SWIPE vs HOLD on the right stick: a swipe crosses the pad and is gone inside ~150 ms; a hold stays out. So the RPG only fires once
// the stick has been past FIRE.at for FIRE.wait ms in one go -- a swipe never gets there, so a swipe is only ever the pickaxe.
const FIRE = { at: .6, wait: 170 };
const pads = {
  L: { el: document.getElementById('padL'), id: null, ox: 0, oy: 0, x: 0, y: 0, t0: 0, max: 0, trav: 0, hist: [], pend: null },
  R: { el: document.getElementById('padR'), id: null, ox: 0, oy: 0, x: 0, y: 0, t0: 0, max: 0, trav: 0, hist: [], pend: null },
};
function padShow(p) { p.el.style.display = 'block'; p.el.style.left = p.ox + 'px'; p.el.style.top = p.oy + 'px'; }
function padKnob(p) { const k = p.el.firstChild; k.style.left = (65 + p.x * PAD_R) + 'px'; k.style.top = (65 + p.y * PAD_R) + 'px'; }
const cv = renderer.domElement;
function onDown(e) {
  audio();
  if (selecting) return;
  if (e.pointerType === 'mouse') return;
  const side = e.clientX < innerWidth / 2 ? 'L' : 'R', p = pads[side];
  if (p.id !== null) return;
  p.id = e.pointerId; p.ox = e.clientX; p.oy = e.clientY; p.x = p.y = 0; p.t0 = performance.now(); p.max = 0; p.trav = 0; p.pend = null; p.hist = [{ x: 0, y: 0, t: p.t0 }]; p.outT = 0; p.air = !player.grounded;
  padShow(p); padKnob(p);
  cv.setPointerCapture?.(e.pointerId);
}
function onMove(e) {
  for (const p of Object.values(pads)) {
    if (p.id !== e.pointerId) continue;
    let dx = (e.clientX - p.ox) / PAD_R, dy = (e.clientY - p.oy) / PAD_R;
    const l = Math.hypot(dx, dy);
    if (l > 1) { // the base trails the thumb so the pad never runs out
      p.ox += (dx / l) * (l - 1) * PAD_R; p.oy += (dy / l) * (l - 1) * PAD_R; dx /= l; dy /= l; padShow(p);
    }
    p.x = dx; p.y = dy; p.max = Math.max(p.max, Math.hypot(dx, dy)); p.trav = Math.max(p.trav, Math.hypot(dx, dy));
    const now = performance.now();
    p.hist.push({ x: dx, y: dy, t: now });
    while (p.hist.length > 1 && now - p.hist[0].t > FLICK.within * 1000) p.hist.shift();
    const h0 = p.hist[0], ddx = dx - h0.x, ddy = dy - h0.y;
    if (Math.hypot(ddx, ddy) > FLICK.at) { p.pend = { x: ddx, y: ddy, t: now }; p.hist = [{ x: dx, y: dy, t: now }]; }
    padKnob(p);
  }
}
function onUp(e) {
  for (const [side, p] of Object.entries(pads)) {
    if (p.id !== e.pointerId) continue;
    const dt = performance.now() - p.t0;
    const now = performance.now();
    if (side === 'L' && p.pend && now - p.pend.t < FLICK.let * 1000) { input.roll = true; input.rollQ = .15; input.rollDir.set(p.pend.x, -p.pend.y).normalize(); }
    else if (side === 'R' && p.pend && now - p.pend.t < FLICK.let * 1000 && p.pend.y > Math.abs(p.pend.x) && player.grounded && Math.hypot(player.vel.x, player.vel.z) > RUN * SLIDE.minSpeed) input.slide = true; // running + swipe DOWN = the SLIDE TACKLE
    else if (side === 'R' && p.pend && now - p.pend.t < FLICK.let * 1000 && p.pend.y > Math.abs(p.pend.x) && !player.grounded) input.slam = true; // in the air a swipe DOWN = the SLAM (his, build 64: Korajin's)
    else if (side === 'R' && weapon() === 'grenade' && nadeShown && p.max > .3 && dt > 120) throwReq.set(p.x, -p.y, 1);   // grenade: release throws where the arc showed
    else if (side === 'R' && weapon() === 'grenade' && p.pend && now - p.pend.t < FLICK.let * 1000) throwReq.set(p.pend.x, -p.pend.y, 2); // (build 147) bombs out: a SWIPE = the QUICK TOSS
    else if (side === 'R' && p.pend && now - p.pend.t < FLICK.let * 1000) { input.swing = true; input.swingQ = .25; input.swingDir.set(p.pend.x, -p.pend.y).normalize(); } // right flick = the pickaxe
    else if (dt < (p.air && JET.fuel > 0 ? JETHOLD : 220) && p.trav < .35) { input.jump = true; input.jumpSide = side; } // in the air with a jetpack, a longer press was thrust, not a jump            // tap = jump (either pad): a thumb that landed and did not move
    p.id = null; p.x = p.y = 0; p.el.style.display = 'none';
  }
}
cv.addEventListener('pointerdown', onDown); addEventListener('pointermove', onMove); addEventListener('pointerup', onUp); addEventListener('pointercancel', onUp);
// keyboard + mouse (laptop testing)
const keys = {};
let mouse = { x: 0, y: 0, active: false, down: false };
addEventListener('keydown', e => { audio(); keys[e.code] = true; if (e.code === 'Space') { input.jump = true; input.jumpSide = 'K'; } if (e.code === 'ShiftLeft' || e.code === 'KeyQ') { input.roll = true; input.rollDir.set(0, 0); } if (e.code === 'KeyR') buildLevel(); if (e.code === 'Digit1') swapTo(0); if (e.code === 'Digit2') swapTo(1); if (e.code === 'KeyE') swapTo(wpn + 1); if (e.code === 'KeyC') input.slide = true; if (e.code === 'KeyV' && !player.grounded) input.slam = true; if (e.code === 'KeyF') { input.swing = true; input.swingQ = .25; input.swingDir.set(0, 0); } });
addEventListener('wheel', e => { if (!e.ctrlKey) swapTo(wpn + (e.deltaY > 0 ? 1 : -1)); });
addEventListener('keyup', e => { keys[e.code] = false; });
// MOUSE ONLY, never the compatibility mouse events a phone fires after a touch: those left `mouse.active` on at the spot the
// thumb last lifted, and with both pads up he turned to face it -- "he always reverts to the same direction". Any touch turns it off.
cv.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; mouse.x = e.clientX; mouse.y = e.clientY; mouse.active = true; });
cv.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') { mouse.active = false; mouse.down = false; } }, true);
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; audio(); if (e.button === 2) { input.swing = true; input.swingQ = .25; input.swingDir.set(0, 0); } if (e.button === 0) { mouse.down = true; if (weapon() === 'grenade') { if (TPS.lock) throwReq.set(0, .3 + .7 * clamp((TPS.pitch + .2) / 1.1, 0, 1), 1); else throwReq.set(0, 0, 2); } } mouse.active = true; });
addEventListener('pointerup', e => { if (e.pointerType === 'mouse' && e.button === 0) mouse.down = false; });
document.getElementById('reset').addEventListener('click', () => buildLevel());
// DESKTOP + GAMEPAD (build 97, his: "on the computer the camera needs to follow the mouse... a typical third person shooter... with game pad
// the cursor would stay center; map it like KORAJIN"). TPS mode = the mouse is LOCKED (click the game) or a gamepad is in use: an over-the-
// shoulder camera turned by the mouse / right stick (yaw + pitch), a crosshair in the middle, she faces where the camera looks while
// aiming or shooting. A touch on the screen hands control back to the phone layout. Esc frees the mouse.
//   MOUSE / KEYS: move WASD, look mouse, fire LMB, aim RMB, jump Space, dodge Shift / Q, slide C, slam V (air), melee F, down shot X (air),
//                 weapons 1-5 / wheel / E, grenade = its slot + LMB (thrown at the crosshair, further the higher you look)
//   GAMEPAD (standard): move L stick, look R stick, fire RT, aim LT, jump A, dodge B, melee X (in the air: the slam), next weapon Y / RB,
//                 previous LB, slide R3 (running), down shot LT+RT in the air... d-pad left / right = weapons too
const TPS = { on: false, pad: false, lock: false, pitch: .18, sensX: .0026, sensY: .0022, padX: 2.6, padY: 1.8, dist: 4.6, side: .62, hgt: 1.55, aimD: 30 };
const xhair = document.createElement('div'); xhair.id = 'xhair'; document.body.appendChild(xhair);
const GP = { prev: [], idx: -1 };
cv.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && !document.pointerLockElement && !selecting) { try { const r = cv.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (er) {} } });
document.addEventListener('pointerlockchange', () => { TPS.lock = document.pointerLockElement === cv; if (!TPS.lock) mouse.down = mouse.aim = false; });
addEventListener('mousemove', e => { if (!TPS.lock) return; camYaw -= e.movementX * TPS.sensX; TPS.pitch = clamp(TPS.pitch + e.movementY * TPS.sensY, -.55, 1.15); });
addEventListener('pointerdown', e => { if (TPS.lock && e.pointerType === 'mouse' && e.button === 2) mouse.aim = true; });
addEventListener('pointerup', e => { if (e.pointerType === 'mouse' && e.button === 2) mouse.aim = false; });
cv.addEventListener('touchstart', () => { TPS.pad = false; }, { passive: true });
function readPad() {
  const pads0 = navigator.getGamepads ? navigator.getGamepads() : []; let g = null; for (const p of pads0) if (p && p.connected) { g = p; break; }
  if (!g) return null;
  const ax = i => { const v = g.axes[i] || 0; return Math.abs(v) < .14 ? 0 : (v - Math.sign(v) * .14) / .86; };
  const bt = i => !!(g.buttons[i] && (g.buttons[i].pressed || g.buttons[i].value > .5)), btv = i => g.buttons[i] ? g.buttons[i].value : 0;
  const was = GP.prev, now = []; for (let i = 0; i < g.buttons.length; i++) now[i] = bt(i); GP.prev = now; const hit = i => now[i] && !was[i];
  const any = now.some(Boolean) || g.axes.some(v => Math.abs(v) > .3); if (any && !TPS.pad) { TPS.pad = true; }
  return { lx: ax(0), ly: ax(1), rx: ax(2), ry: ax(3), lt: btv(6), rt: btv(7), hit, held: i => now[i] };
}

function readInput() {
  input.downShot = false;
  input.move.set(pads.L.x, -pads.L.y);
  const kx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
  const ky = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
  if (kx || ky) input.move.set(kx, ky).normalize();
  if (input.move.length() > 1) input.move.normalize();
  const rl = Math.hypot(pads.R.x, pads.R.y);
  const now = performance.now();
  if (rl > FIRE.at) { if (!pads.R.outT) pads.R.outT = now; } else if (rl < FIRE.at - .1) pads.R.outT = 0;
  input.aiming = rl > .25; input.firing = rl > FIRE.at && pads.R.outT && now - pads.R.outT > FIRE.wait && isGun();
  if (input.aiming) input.aim.set(pads.R.x, -pads.R.y).normalize();
  input.turn = 0;
  if (CTRL.mode === 'orbit') {
    // KORAJIN'S RIGHT STICK: sideways TURNS THE CAMERA (rate, curved, dead zone), held UP aims straight down the camera and fires;
    // up + sideways = aim while turning. Flick = pickaxe and tap = jump are unchanged.
    const rx = pads.R.x, up = -pads.R.y, ax = Math.abs(rx);
    input.turn = ax > CTRL.dead ? Math.sign(rx) * Math.pow((ax - CTRL.dead) / (1 - CTRL.dead), CTRL.curve) : 0;
    // (build 173, his: "pulling the grenade and tilting left / right she turns but the camera doesn't follow"): bombs aim LIKE THE GUNS --
    // sideways turns the camera (she turns with it), the throw goes down the camera line, the push up sets the distance
    input.aiming = up > CTRL.upAt; input.aim.set(0, 1);
    if (nadeShown && Math.hypot(rx, up) > .3) { input.aiming = true; input.aim.set(0, 1); } // (build 173) straight down the camera; the camera turn steers it
    if (up > FIRE.at) { if (!pads.R.outT2) pads.R.outT2 = now; } else if (up < FIRE.at - .1) pads.R.outT2 = 0;
    input.firing = up > FIRE.at && pads.R.outT2 && now - pads.R.outT2 > FIRE.wait && isGun();
    // DOWN SHOT: in the air, the stick HELD down (past FIRE.at for DOWN.wait ms -- a flick is over sooner and stays the pickaxe)
    if (-up > FIRE.at) { if (!pads.R.dnT) pads.R.dnT = now; } else if (-up < FIRE.at - .1) pads.R.dnT = 0;
    input.downShot = !player.grounded && pads.R.dnT && now - pads.R.dnT > DOWN.wait && isGun(); // (build 60: every gun shoots down; only the RPG lifts him)
  }
  if (keys.KeyX && !player.grounded && isGun()) input.downShot = true;
  if (keys.KeyJ) input.turn = -1; if (keys.KeyL) input.turn = 1;
  if (mouse.active && pads.R.id === null && isGun()) input.firing = input.firing || mouse.down;
  // TPS: the mouse (locked) / the gamepad
  input.tpsAim = false;
  if (TPS.lock) { input.tpsAim = mouse.aim || mouse.down; if (isGun()) input.firing = mouse.down; }
  const g = readPad();
  if (g && TPS.pad) {
    const dt = player.dtLast || .016;
    if (Math.hypot(g.lx, g.ly) > .05) input.move.set(g.lx, -g.ly); if (input.move.length() > 1) input.move.normalize();
    camYaw -= g.rx * Math.abs(g.rx) * TPS.padX * dt; TPS.pitch = clamp(TPS.pitch + g.ry * Math.abs(g.ry) * TPS.padY * dt, -.55, 1.15);
    input.tpsAim = g.lt > .3 || g.rt > .3; if (isGun()) input.firing = g.rt > .4;
    if (!player.grounded && g.lt > .3 && g.rt > .4 && isGun()) { input.downShot = true; input.firing = false; }
    if (g.hit(0)) { input.jump = true; input.jumpSide = 'K'; }
    if (g.hit(1)) { input.roll = true; input.rollDir.set(input.move.x, input.move.y); input.rollQ = .15; }
    if (g.hit(2)) { if (!player.grounded) input.slam = true; else { input.swing = true; input.swingQ = .25; input.swingDir.set(0, 0); } }
    if (g.hit(11) && player.grounded) input.slide = true;
    if (g.hit(3) || g.hit(5) || g.hit(15)) swapTo(wpn + 1); if (g.hit(4) || g.hit(14)) swapTo(wpn - 1);
    if (weapon() === 'grenade' && g.hit(7)) throwReq.set(0, .3 + .7 * clamp((TPS.pitch + .2) / 1.1, 0, 1), 1);
  }
  TPS.on = TPS.lock || TPS.pad; xhair.classList.toggle('on', TPS.on && !selecting);
}

// ---------------------------------------------------------------- player
const player = {
  pos: new THREE.Vector3(...SLICE.spawn), vel: new THREE.Vector3(), yaw: 0, grounded: true, air: 0, jumps: 0,
  rollT: 0, dashes: 0, slideT: 0, slideDir: new THREE.Vector3(), frollT: 0, hitT: 0, hitN: 0, stillT: 0, kd: null, swapT: 9, swapTo: 0, combatT: 0, combatYaw: 0, throwT: 9, cockT: 0, nadePend: null, pushT: 0, jumpBuf: 0, jumpSide: null, jumpAt: 0, restUp: 1, swingT: 9, swingN: 0, swingHit: true, swingDir: new THREE.Vector3(), rollDir: new THREE.Vector3(), fireCd: 0, recoil: 0, blastT: 0, flipT: 9, jumpT: 9, landT: 9,
};
const HALF = .32, HEIGHT = 1.7, STEP = .55;
// back to the snappy jump (his, build 16: "I don't like the floats unless you have the jet pack") -- only the jetpack floats
const RUN = 6.8, GRAV = 28, JUMPV = 11.6, FLIPV = 11.6, ROLLT = .5; // (build 171, his: "jump a little higher; the second jump the same height again, added on"): 1.86 m -> 2.4 m, the double jump adds the same
const DODGE = { v: 18, floor: .45 };
// GROUND / AIR FEEL, after Korajin's MOVE table: speed is ACCELERATED to (not lerped), with a short GATHER from a standing start; on
// the ground the part of the velocity that is not where the stick asks dies fast (GRIP: no ice-skating round corners); a stop is a
// hard DRAG; in the air the push is weaker and the body keeps its momentum. Falling is heavier than rising (snappy arcs, no float);
// a jump pressed just before landing is kept (BUFFER), and a jump just after running off an edge still counts (COYOTE).
const MV = { acc: 46, drag: 52, push0: .45, pushT: .18, grip: 18, airAcc: 16, airDrag: 1.2, fallK: 1.35, buffer: .13, coyote: .12, face: 18, faceRun: 13 };
const root = new THREE.Group(); scene.add(root);

// solids overlapping an AABB: static boxes + voxel cells
function overlaps(minx, miny, minz, maxx, maxy, maxz, out) {
  out.length = 0;
  for (const b of STATIC) if (maxx > b.min.x && minx < b.max.x && maxy > b.min.y && miny < b.max.y && maxz > b.min.z && minz < b.max.z) out.push(b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z);
  const i0 = Math.floor(minx / CELL), i1 = Math.floor((maxx - 1e-6) / CELL), j0 = Math.max(0, Math.floor(miny / CELL)), j1 = Math.floor((maxy - 1e-6) / CELL);
  const k0 = Math.floor(minz / CELL), k1 = Math.floor((maxz - 1e-6) / CELL);
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (let k = k0; k <= k1; k++)
    if (cells.has(key(i, j, k))) out.push(i * CELL, j * CELL, k * CELL, (i + 1) * CELL, (j + 1) * CELL, (k + 1) * CELL);
  for (const b of barrels) if (b.alive) {
    const x0 = b.pos.x - .4, x1 = b.pos.x + .4, z0 = b.pos.z - .4, z1 = b.pos.z + .4, y1 = b.pos.y + .55;
    if (maxx > x0 && minx < x1 && maxz > z0 && minz < z1 && miny < y1 && maxy > 0) out.push(x0, 0, z0, x1, y1, z1);
  }
  return out;
}
const OV = [];
const box = p => [p.x - HALF, p.y, p.z - HALF, p.x + HALF, p.y + HEIGHT, p.z + HALF];
function moveAxis(ax, d) {
  const p = player.pos;
  p[ax] += d;
  const b = box(p); overlaps(...b, OV);
  if (!OV.length) return false;
  if (ax !== 'y') {
    // step up onto anything low enough
    let top = 0; for (let o = 0; o < OV.length; o += 6) top = Math.max(top, OV[o + 4]);
    if (top - p.y <= STEP && top - p.y > 0) {
      const y0 = p.y; p.y = top + 1e-3;
      overlaps(...box(p), OV);
      if (!OV.length) { player.grounded = true; return false; }
      p.y = y0; overlaps(...box(p), OV);
    }
    for (let o = 0; o < OV.length; o += 6) {
      const lo = ax === 'x' ? OV[o] : OV[o + 2], hi = ax === 'x' ? OV[o + 3] : OV[o + 5];
      if (d > 0) p[ax] = Math.min(p[ax], lo - HALF - 1e-4); else p[ax] = Math.max(p[ax], hi + HALF + 1e-4);
    }
    return true;
  }
  for (let o = 0; o < OV.length; o += 6) {
    if (d < 0) p.y = Math.max(p.y, OV[o + 4]); else p.y = Math.min(p.y, OV[o + 1] - HEIGHT - 1e-4);
  }
  return true;
}

// ---------------------------------------------------------------- the character
const MELCLIPS = ['katana_spin', 'katana_slash_1', 'katana_combo3', 'katana_360h', 'katana_slash_3', 'katana_down', 'katana_jump_attack', 'melee_01', 'melee_02', 'melee_03', 'melee_05', 'flying_kick', 'hurricane_kick', 'slide_kick'];
const CLIPS = [...MELCLIPS, 'idle', 'run_f', 'run_fl', 'run_l', 'run_bl', 'run_b', 'run_br', 'run_r', 'run_fr', 'jump', 'fall', 'flip', 'roll', 'land', 'chop', 'sweep', 'legs_f', 'legs_b', 'legs_l', 'legs_r', 'float', 'throw', 'calm', 'swap', 'up_back', 'up_belly',
  // his own Mixamo set (the cyber girl; other characters fall back where a clip is missing)
  'walk', 'jog', 'float_back', 'float_belly', 'slide', 'hitback', 'hithead1', 'hithead2', 'fallroll', 'idle2',
  // her PISTOL pack (upper body only): idle, run, run backward, strafe left / right
  'p_idle', 'p_run', 'p_runb', 'p_strl', 'p_strr',
  // Korajin's held poses for the code-driven air flips (from his heroine): the tuck, and the opening before a landing
  'tuck', 'flip_open', 'slam'];
// TWO LAYERS (his: "torso up and then legs down"): every clip is split into a LOWER action (hips + legs) and an UPPER one (spine and up).
// The rifle clips only ever drive the UPPER body -- their legs waddle -- and plain runs (legs_*) drive the legs. In the air the legs
// FLOAT (Mixamo "Floating"); the upper body floats too unless he is aiming / shooting, when it holds the RPG.
const LOWER = /(Hips|UpLeg|Leg|Foot|ToeBase)\.(position|quaternion|scale)$/;
// each of the 8 run sectors as a mix of the four plain leg runs
const LEGMIX = { run_f: { legs_f: 1 }, run_fl: { legs_f: .5, legs_l: .5 }, run_l: { legs_l: 1 }, run_bl: { legs_b: .5, legs_l: .5 },
  run_b: { legs_b: 1 }, run_br: { legs_b: .5, legs_r: .5 }, run_r: { legs_r: 1 }, run_fr: { legs_f: .5, legs_r: .5 } };
// the PISTOL's upper body for each run sector (her pack has no diagonals: they take the nearer straight run)
const PISMAP = { idle: 'p_idle', jump: 'p_idle', land: 'p_idle', run_f: 'p_run', run_fl: 'p_run', run_fr: 'p_run', run_l: 'p_strl', run_r: 'p_strr', run_b: 'p_runb', run_bl: 'p_runb', run_br: 'p_runb' };
const PRUNS = ['p_run', 'p_runb', 'p_strl', 'p_strr'];
const RUNS = ['run_f', 'run_fl', 'run_l', 'run_bl', 'run_b', 'run_br', 'run_r', 'run_fr']; // every 45 deg, counter-clockwise from forward (+X is his LEFT)
let mixer = null; const act = {}; const W = {};
let model = null, shoulderR = null, spine2 = null;
const B = {}; // arm bones for the RPG hold
const launcher = new THREE.Group();
const gunLight = new THREE.PointLight(0xdfe8ff, 0, 11, 1.6);
{
  const olive = new THREE.MeshStandardMaterial({ color: 0x4d5536, roughness: .7, metalness: .2 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x2b2b28, roughness: .5, metalness: .5 });
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(.065, .065, 1.05, 12), olive); tube.rotation.x = Math.PI / 2; tube.position.z = .05;
  const head = new THREE.Mesh(new THREE.ConeGeometry(.12, .34, 12), noseMat); head.rotation.x = Math.PI / 2; head.position.z = .78;
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(.12, 12, 8), rocketMat); bulb.scale.z = 1.4; bulb.position.z = .6;
  const grip = new THREE.Mesh(new THREE.BoxGeometry(.05, .16, .07), dark); grip.position.set(0, -.12, .15); grip.rotation.x = .3;
  const sight = new THREE.Mesh(new THREE.BoxGeometry(.04, .07, .12), dark); sight.position.set(-.08, .08, .25);
  const bell = new THREE.Mesh(new THREE.CylinderGeometry(.075, .1, .16, 12, 1, true), dark); bell.rotation.x = Math.PI / 2; bell.position.z = -.5;
  launcher.add(tube, head, bulb, grip, sight, bell);
  // a light on the gun (night): exists from boot at intensity 0 so nothing recompiles when it comes on (Korajin's torch rule)
  gunLight.position.set(0, .12, .7); scene.add(gunLight); // (build 80: NOT a child of the launcher -- showing / hiding the launcher changed the
  // scene's light count, which recompiles EVERY shader: his "big hitch every time I take out the rocket launcher". It stays in the scene and
  // follows the launcher's muzzle each frame)
  launcher.traverse(o => { if (o.isMesh) o.castShadow = true; });
}
scene.add(launcher);

// Root motion: the game moves the body, so the hips' horizontal travel (X / Z) comes out of every clip -- the Y always stays (the hop of a
// run, the bob of an idle, the dip of a roll / get-up). A clip that only DRIFTS (loops, idles, small hits) loses just its straight-line drift
// and keeps its sway; one that really travels (slide 6.9 m, fall roll 3.1 m, hit-back 1.7 m) is pinned to its first frame. allAxes pins Y too.
const ROOTM = { sway: .25 };
function stripRootXZ(clip, allAxes = false) {
  for (const t of clip.tracks) {
    if (!/Hips\.position$/.test(t.name)) continue;
    const v = t.values, n = v.length / 3;
    for (const ax of allAxes ? [0, 1, 2] : [0, 2]) {
      const a = v[ax], b = v[(n - 1) * 3 + ax];
      let lo = Infinity, hi = -Infinity;
      for (let i = 0; i < n; i++) { const r = v[i * 3 + ax] - (a + (b - a) * i / Math.max(1, n - 1)); lo = Math.min(lo, r); hi = Math.max(hi, r); }
      const keep = !allAxes && hi - lo < ROOTM.sway;
      for (let i = 0; i < n; i++) v[i * 3 + ax] = keep ? v[i * 3 + ax] - (b - a) * i / Math.max(1, n - 1) : a;
    }
  }
  return clip;
}

// SEAMLESS LOOPS (his, build 54: the title idle "breathes, then glitches... a hitch at the end"): a Mixamo loop's last frame rarely equals
// its first, so the wrap popped. The last `w` seconds of every looping clip ease into its first frame (slerp / lerp, smoothstep).
const LOOPS = { idle: ['idle', 'calm', 'idle2', 'p_idle'], loop: ['float', 'float_back', 'float_belly', 'fall', 'walk', 'jog'] };
// (build 59: the first version eased the last frames back to the first POSE in w s -- position-continuous, but the forearm then swept
// ~10 cm in half a second at every wrap: still a hitch, measured 11 mm/frame on the title idle vs a .7 mm median.) Now a true LOOP
// CROSSFADE: the clip is shortened by w, and its first w seconds blend from the TAIL (time + D) into the head, so the motion runs straight
// through the wrap with its own velocity.
function seamBlend(clip, w) {
  const d = clip.duration; if (d < w * 3) w = d / 3; const D = d - w;
  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
  for (const t of clip.tracks) {
    const n = t.getValueSize(), I = t.createInterpolant(), T = [], V = [];
    const at = u => Array.from(I.evaluate(Math.min(u, d)));
    const times = [0, ...t.times.filter(x => x > 1e-4 && x < D - 1e-4), D]; // (build 60: the baked keys start at 1/24 s -- [0, 1/24) held the first key: the run 'repeated a frame')
    for (const u of times) {
      let v = at(u);
      if (u < w) { const s = u / w, k = s * s * (3 - 2 * s), tail = at(u + D);
        if (n === 4) { qa.fromArray(tail); qb.fromArray(v); if (qa.dot(qb) < 0) qb.set(-qb.x, -qb.y, -qb.z, -qb.w); v = qa.slerp(qb, k).toArray(); }
        else v = tail.map((x, i) => x + (v[i] - x) * k); }
      T.push(u); V.push(...v);
    }
    t.times = new Float32Array(T); t.values = new Float32Array(V);
  }
  clip.duration = D; return clip;
}
// ---------------------------------------------------------------- the cast: every character carries the same 16 baked clips
// (Mixamo names), Draco + WebP compressed (tools/rig_*.sh). Each loads into its own record; useChar swaps the live one.
const CHARS = [
  { id: 'jax', name: 'JAX', file: './models/jax.glb?v=' + BUILD },
  { id: 'gillie', name: 'GILLIE', file: './models/gillie.glb?v=' + BUILD },
  { id: 'cyber', name: 'CYBER', file: './models/cybergirl.glb?v=' + BUILD, poses: './models/cybergirl_poses.glb?v=' + BUILD, ownIdle: true, kd: { backFrom: .2, backTo: 1.15, bellyFrom: .65, bellyTo: 1.95, speed: 1.2 } },
  // (build 143) HER SUIT (his cyber_girl_outfit_02, rigged with AUTO-RIG PRO -- tools/rig_cyber3.sh; the same clips as CYBER). No hand-posed
  // weapon stances yet (his C4D takes are on the first rig's bones), so she holds guns with the Mixamo gun clips.
  { id: 'cyber2', name: 'CYBER SUIT', file: './models/cybergirl2.glb?v=' + BUILD, poses: './models/cybergirl2_poses.glb?v=' + BUILD, wRoll: Math.PI, ownIdle: true, /* (build 149) her hand-posed stances retargeted onto the suit rig (bake.py) */ kd: { backFrom: .2, backTo: 1.15, bellyFrom: .65, bellyTo: 1.95, speed: 1.2 } },
];
const RECS = {};
// MIRRORED MELEE (build 169, his: "invert all the melee animations so she swings with her LEFT arm -- guns in the right, melee in the left"):
// the katana clips are retargeted from a right-handed swordswoman; each is MIRRORED once at load. Per frame (30 fps) the clip is played on a
// throw-away clone; every bone's WORLD rotation is taken relative to its rest (D = W * Wrest^-1), reflected across her centre plane (model x),
// and given to its mirror bone (Left <-> Right) on that bone's own rest: W'(p) = M(D) * Wrest(p); locals follow from the mirrored parents.
// The hips' path is reflected too. Rig-independent (works on any rest pose, whatever the bone axes). MIRROR.on = the switch.
const MIRROR = { on: true, fps: 30, test: n => n.startsWith('katana') };
function mirrorClip(srcScene, clip) {
  const sc = skClone(srcScene), bones = []; sc.traverse(o => { if (o.isBone) bones.push(o); }); sc.position.set(0, 0, 0); sc.rotation.set(0, 0, 0); sc.scale.set(1, 1, 1);
  const byName = Object.fromEntries(bones.map(b => [b.name, b])), partner = b => byName[b.name.replace(/Left|Right/g, m => m === 'Left' ? 'Right' : 'Left')] || b;
  sc.updateMatrixWorld(true); const restW = new Map(bones.map(b => [b, b.getWorldQuaternion(new THREE.Quaternion())]));
  const mx = new THREE.AnimationMixer(sc), a = mx.clipAction(clip); a.play(); a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true;
  const n = Math.max(2, Math.round(clip.duration * MIRROR.fps) + 1), times = new Float32Array(n), Q = new Map(bones.map(b => [b, new Float32Array(n * 4)]));
  const hips = bones.find(b => /Hips$/.test(b.name)), HP = new Float32Array(n * 3), M = q => q.set(q.x, -q.y, -q.z, q.w);
  const W = new Map(), _q = new THREE.Quaternion(), _d = new THREE.Quaternion(), _p = new THREE.Vector3(), inv = new THREE.Matrix4();
  for (let f = 0; f < n; f++) { const t = Math.min(clip.duration, f / MIRROR.fps); times[f] = t; mx.setTime(t); sc.updateMatrixWorld(true);
    for (const b of bones) W.set(b, b.getWorldQuaternion(new THREE.Quaternion()));
    // the mirrored world rotation of every bone
    const W2 = new Map(); for (const b of bones) { const src = partner(b); _d.copy(W.get(src)).multiply(_q.copy(restW.get(src)).invert()); M(_d); W2.set(b, _d.clone().multiply(restW.get(b))); }
    for (const b of bones) { const pw = b.parent && b.parent.isBone ? W2.get(b.parent) : b.parent.getWorldQuaternion(new THREE.Quaternion()); _q.copy(pw).invert().multiply(W2.get(b)); _q.toArray(Q.get(b), f * 4); }
    if (hips) { hips.getWorldPosition(_p); _p.x = -_p.x; inv.copy(hips.parent.matrixWorld).invert(); _p.applyMatrix4(inv); _p.toArray(HP, f * 3); } }
  mx.stopAllAction(); mx.uncacheRoot(sc);
  const had = new Set(clip.tracks.map(t => t.name.split('.')[0])), tracks = [];
  for (const b of bones) if (had.has(b.name) || had.has(partner(b).name)) tracks.push(new THREE.QuaternionKeyframeTrack(b.name + '.quaternion', times, Q.get(b)));
  if (hips && clip.tracks.some(t => t.name === hips.name + '.position')) tracks.push(new THREE.VectorKeyframeTrack(hips.name + '.position', times, HP));
  return new THREE.AnimationClip(clip.name, clip.duration, tracks);
}
// (build 145) the loading screen's bar follows every file the game loads (THREE's default manager carries the GLTF / texture loads)
THREE.DefaultLoadingManager.onProgress = (url, n, total) => { window.LOADP = Math.max(window.LOADP || 0, .28 + .72 * n / Math.max(1, total)); };
const draco = new DRACOLoader().setDecoderPath('./vendor/draco/');
const gltfLoader = new GLTFLoader().setDRACOLoader(draco);
// THE X-RAY (build 127, his: "when something obstructs the camera's view, see through it -- semi transparent, or an x-ray / illuminated version of her
// through the wall"): every one of her meshes WRITES 1 to the stencil; a twin of each (same geometry + skeleton) is drawn after the world in a glowing
// see-through colour ONLY where it is BEHIND something (depth GREATER) and NOT over her own body (stencil != 1) -- her silhouette through any wall
const XRAY = { col: new THREE.Color(.35, 1.4, 2.2), op: .55 };
function xrayChar(rec) {
  const mat = new THREE.MeshBasicMaterial({ color: XRAY.col, transparent: true, opacity: XRAY.op, depthWrite: false, depthFunc: THREE.GreaterDepth, toneMapped: false,
    stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilFail: THREE.KeepStencilOp, stencilZFail: THREE.KeepStencilOp, stencilZPass: THREE.KeepStencilOp });
  const twins = [];
  rec.scene.traverse(o => { if (!o.isMesh || o.userData.xray) return;
    for (const m of [].concat(o.material)) { m.stencilWrite = true; m.stencilRef = 1; m.stencilFunc = THREE.AlwaysStencilFunc; m.stencilZPass = THREE.ReplaceStencilOp; }
    const t = o.isSkinnedMesh ? new THREE.SkinnedMesh(o.geometry, mat) : new THREE.Mesh(o.geometry, mat);
    if (o.isSkinnedMesh) t.bind(o.skeleton, o.bindMatrix); t.userData.xray = 1; t.renderOrder = 20; t.frustumCulled = false; t.castShadow = false; twins.push([o, t]); });
  for (const [o, t] of twins) { o.parent.add(t); t.position.copy(o.position); t.quaternion.copy(o.quaternion); t.scale.copy(o.scale); }
  rec.xray = mat;
}
// what she CARRIES counts as her too (the gun in her hand / holster, the launcher, the sword): it writes the same stencil, so it never shows her x-ray
function xraySweep() { for (const root of [model, launcher, longGun, pick]) if (root) root.traverse(o => { if (!o.isMesh || o.userData.xray || o.userData.stw) return; o.userData.stw = 1;
  for (const m of [].concat(o.material)) { if (!m) continue; m.stencilWrite = true; m.stencilRef = 1; m.stencilFunc = THREE.AlwaysStencilFunc; m.stencilZPass = THREE.ReplaceStencilOp; } }); }
function loadChar(def) {
  return new Promise((ok, fail) => gltfLoader.load(def.file, gltf => {
    const rec = { def, scene: gltf.scene, act: {}, W: {}, B: {}, shoulderR: null, spine2: null };
    rec.scene.traverse(o => {
      if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; o.userData.shKeep = 1; }
      if (o.isBone && /RightShoulder$/.test(o.name)) rec.shoulderR = o;
      if (o.isBone && /Spine2$/.test(o.name)) rec.spine2 = o;
      if (o.isBone && /Spine$/.test(o.name)) rec.spine = o;
      if (o.isBone && /Spine1$/.test(o.name)) rec.spine1 = o;
      if (o.isBone && /(Left|Right)UpLeg$/.test(o.name)) rec[o.name.includes('Left') ? 'upL' : 'upR'] = o;
      if (o.isBone && /weapon_root_right$/.test(o.name)) rec.wR = o;
      if (o.isBone && /weapon_root_left$/.test(o.name)) rec.wL = o;
      if (o.isBone && /Head$/.test(o.name)) rec.head = o;
      { const m = o.isBone && o.name.match(/ribbon_([a-z])_(\d)$/); if (m) { rec.rib = rec.rib || {}; (rec.rib[m[1]] = rec.rib[m[1]] || [])[+m[2]] = o; } }
      if (o.isBone) { const m = o.name.match(/(Left|Right)(Arm|ForeArm|Hand)$/); if (m) rec.B[m[1] + m[2]] = o; }
    });
    // (build 93, his: "on Jax the guns point backwards or are not in his hands") JAX'S weapon_root_right came out of his rig turned the
    // other way round the hand (+90 deg about the hand's Z where hers is -90 -- measured, work/rigmeasure.mjs). Every gun is authored in
    // HER joint's frame, so his joint is held at her hand-relative transform, every frame after the mixer (WFIX).
    // (build 150, his: "she's shooting herself in the head, her upper body is turned round") the SUIT's weapon bone came out of the ARP rig ROLLED
    // 180 deg about its length vs CYBER's (measured: -X up instead of down) -- the gun sat flipped at her head and aimChest twisted the chest to
    // 'fix' it. Every frame, after the clips, the bone is turned back by `wRoll`.
    if (rec.wR && def.wRoll) rec.wRoll = { q: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), def.wRoll), pre: rec.wR.quaternion.clone() };
    if (rec.wR && def.id === 'jax') rec.wFix = { q: new THREE.Quaternion(0, 0, -.7071068, .7071068), p: new THREE.Vector3(.0081, .0527, .0009) };
    // the pickaxe mount, measured in the bind (T) pose before any clip touches it: the handle runs FORWARD through the fist
    if (rec.wR) { // a rig with WEAPON BONES: the pickaxe sits on weapon_root_right as authored (handle along the bone, out of the fist)
      rec.scene.updateMatrixWorld(true);
      const ws = rec.wR.getWorldScale(new THREE.Vector3());
      rec.pick = { bone: rec.wR, q: new THREE.Quaternion(), s: new THREE.Vector3(1 / ws.x, 1 / ws.y, 1 / ws.z), p: new THREE.Vector3() };
    } else if (rec.B.RightHand) {
      rec.scene.updateMatrixWorld(true);
      const hq = rec.B.RightHand.getWorldQuaternion(new THREE.Quaternion());
      const want = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1));
      const ws = rec.B.RightHand.getWorldScale(new THREE.Vector3());
      rec.pick = { q: hq.invert().multiply(want), s: new THREE.Vector3(1 / ws.x, 1 / ws.y, 1 / ws.z), p: new THREE.Vector3(0, .09 / ws.y, 0) };
    }
    // THE KATANA LINE (build 151, his: "the katana needs to be rigged to the weapon bone so it swings the right way"): the katana clips are
    // Korajin's heroine's, and her sword runs along -X of HER weapon_root_right -- in her bind pose that is straight out along the arm
    // (measured: world (-.97, .14, -.18), the flat facing (-.18, .01, .98)). bake.py hands our rigs the same world motion, so a blade that
    // points that way in OUR bind pose follows her sword through every swing. (It used to stick forward out of the fist: 90 deg off.)
    if (rec.pick) { rec.scene.updateMatrixWorld(true); const bone = rec.pick.bone || rec.B.RightHand;
      const wq = bone.getWorldQuaternion(new THREE.Quaternion()); if (rec.wRoll) wq.multiply(rec.wRoll.q);
      const pw = wq.multiply(rec.pick.q), d = new THREE.Vector3(-.97, .14, -.18).normalize(), e = new THREE.Vector3(-.18, .01, .98);
      e.addScaledVector(d, -e.dot(d)).normalize(); const z = new THREE.Vector3().crossVectors(e, d);
      const want = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(e, d, z));
      rec.swordQ = pw.invert().multiply(want); }
    // THE HOLSTER (his: "a little pistol mount on her leg"): on the OUTSIDE of her right thigh at the strap, ~30% down it, barrel down, grip back --
    // measured in the bind pose and parented to RightUpLeg so it rides the leg
    if (rec.upR) {
      rec.scene.updateMatrixWorld(true);
      const kn = rec.upR.children.find(c => c.isBone && /RightLeg$/.test(c.name));
      const hip = rec.upR.getWorldPosition(new THREE.Vector3()), knee = kn ? kn.getWorldPosition(new THREE.Vector3()) : hip.clone().setY(hip.y - .42);
      const at = hip.clone().lerp(knee, HOLSTER.down).add(new THREE.Vector3(-HOLSTER.out, 0, HOLSTER.fwd)); // her right is -X in the bind pose
      const wq = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, .26, .97).normalize(), new THREE.Vector3(0, -.97, .26).normalize()));
      const ws = rec.upR.getWorldScale(new THREE.Vector3());
      const anchor = new THREE.Object3D(); rec.upR.add(anchor);
      anchor.position.copy(rec.upR.worldToLocal(at.clone()));
      anchor.quaternion.copy(rec.upR.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(wq));
      anchor.scale.set(1 / ws.x, 1 / ws.y, 1 / ws.z);
      rec.holster = anchor;
    }
    // the spine bones the code twists after the clips (chest-to-aim, aim fix, down-shot bend, breath): their REST, put back every frame
    // before the mixer runs (his, build 66: "my torso started spinning 360 over and over" -- a twist added onto last frame's twist whenever
    // the clips left a spine bone unwritten for a moment; now nothing can accumulate)
    // THE REAL CAUSE (build 79, measured on the title screen): three.js's mixer only WRITES a bone when its mixed value CHANGED since the
    // last frame. A still pose (his RPG stance) is written once and then never again -- so build 69's reset-to-REST each frame dropped her
    // arms into the T-pose (and before that, with no reset, the code's chest twists piled onto an unwritten spine: the spin). Now each
    // frame starts from the pose the CLIPS produced last frame (saved right after the mixer): if the mixer writes, its values win; if it
    // skips, the right pose is already there. Procedural twists can never accumulate, nothing can fall to rest.
    rec.spineRest = []; rec.scene.traverse(o => { if (o.isBone) rec.spineRest.push([o, o.quaternion.clone(), o.position.clone()]); });
    if (def.id === 'cyber') rec.scene.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) glowPatch(m, { kC: 3.6, vC: .66, kM: 1.25, vM: .58, kP: .95 }); }); // (build 77: + every pink / magenta / violet surface -- the armour and robotic parts -- as a softer neon) // her mint gem lights glow + (build 73, his: 'about 40% of her should glow') her pink / magenta cyber parts as neon
    if (def.id === 'cyber2') rec.scene.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) glowPatch(m, { kC: 3.2, vC: .62, kM: .35, vM: .7, kP: .15 }); }); // (build 143) the SUIT is pink all over: only its cyan lights + the brightest accents glow
    rec.scene.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) hitPatch(m); }); // (build 175) the hit flash
    rec.mixer = new THREE.AnimationMixer(rec.scene);
    for (const name of CLIPS) {
      const c = gltf.animations.find(a => a.name === name);
      if (!c) { console.warn(def.id, 'missing clip', name); continue; }
      const full = stripRootXZ(MIRROR.on && MIRROR.test(name) ? mirrorClip(gltf.scene, c) : c, name === 'flip' || name === 'float'); // (build 169) katana clips mirrored: the left arm leads
      if (LOOPS.idle.includes(name)) seamBlend(full, BLEND.seamIdle); else if (LOOPS.loop.includes(name) || name.startsWith('run_') || name.startsWith('legs_') || name.startsWith('p_')) seamBlend(full, BLEND.seamLoop);
      const half = (keep, tag) => { const h = full.clone(); h.name = name + tag; h.tracks = h.tracks.filter(t => keep(LOWER.test(t.name))); return h; };
      const pair = { lo: rec.mixer.clipAction(half(lo => lo, '|lo')), up: rec.mixer.clipAction(half(lo => !lo, '|up')) };
      for (const a of [pair.lo, pair.up]) {
        a.play(); a.setEffectiveWeight(0); a.timeScale = 0;
        if (['jump', 'flip', 'roll', 'land', 'chop', 'sweep', ...MELCLIPS].includes(name)) { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; }
      }
      rec.act[name] = pair; rec.W[name] = { lo: 0, up: 0 }; (rec.full || (rec.full = {}))[name] = full;
    }
    rec.W.idle = { lo: 1, up: 1 };
    // HIS POSES (build 57: posed in Cinema 4D on this skeleton, tools/poses_glb.mjs -> *_poses.glb): pose_pistol / pose_rpg, one frame each,
    // whole-body stances. And the Mixamo gun clips as ADDITIVE motion (each clip's change from its own first frame), laid on top of his
    // pose at POSE.add so it sways / breathes / runs without losing his silhouette.
    const done = () => { xrayChar(rec); RECS[def.id] = rec; ok(rec); };
    if (!def.poses) { done(); return; }
    gltfLoader.load(def.poses, pg => {
      for (const c of pg.animations) {
        c.tracks = c.tracks.filter(t => !/Hips\.position$/.test(t.name));
        const half = (keep, tag) => { const h = c.clone(); h.name = c.name + tag; h.tracks = h.tracks.filter(t => keep(LOWER.test(t.name))); return h; };
        const pair = { lo: rec.mixer.clipAction(half(lo => lo, '|lo')), up: rec.mixer.clipAction(half(lo => !lo, '|up')) };
        for (const a of [pair.lo, pair.up]) { a.play(); a.setEffectiveWeight(0); a.timeScale = 0; }
        rec.act[c.name] = pair; rec.W[c.name] = { lo: 0, up: 0 };
      }
      rec.poses = { pistol: !!rec.act.pose_pistol, rpg: !!rec.act.pose_rpg, rifle: !!rec.act.pose_rifle }; rec.add = {}; rec.addW = {};
      for (const n of [...POSE.addPistol, ...POSE.addRpg]) { const A = rec.act[n]; if (!A) continue;
        const ac = THREE.AnimationUtils.makeClipAdditive(A.up.getClip().clone(), 0); ac.name = n + '|add';
        const a = rec.mixer.clipAction(ac); a.blendMode = THREE.AdditiveAnimationBlendMode; a.play(); a.setEffectiveWeight(0); a.timeScale = 0; rec.add[n] = a; rec.addW[n] = 0; }
      done();
    }, undefined, () => done());
  }, undefined, fail));
}
let charId = null;
function useChar(id) {
  const rec = RECS[id]; if (!rec) return;
  if (model) model.removeFromParent(); // from the world OR the select stage (it used to stay on the stage: two characters at once)
  model = rec.scene; mixer = rec.mixer; shoulderR = rec.shoulderR; spine2 = rec.spine2;
  for (const o of [act, W, B]) for (const k in o) delete o[k];
  Object.assign(act, rec.act); Object.assign(W, rec.W); Object.assign(B, rec.B);
  (selecting ? selRoot : root).add(model);
  if (rec.pick && B.RightHand) { (rec.pick.bone || B.RightHand).add(pick); pick.quaternion.copy(rec.pick.q); pick.scale.copy(rec.pick.s); pick.position.copy(rec.pick.p); }
  swordPivot.quaternion.copy(rec.swordQ || _ID); // (build 151) the blade on the heroine's katana line
  charId = id; try { localStorage.setItem('jax.char', id); } catch (e) {}
  selName.textContent = rec.def.name;
}

// ---------------------------------------------------------------- THE SELECT STAGE: its own little sky world (the icon's world)
// He stands on a floating voxel island with a glow ring; more grass-topped islands hang at three depths (one with a waterfall), a
// striped balloon drifts behind, big soft clouds cross a warm golden sky, a few cubes orbit him. Own lights; rendered instead of
// the game scene while `selecting`.
const stage = new THREE.Scene();
var stageSky = null;
stage.environment = scene.environment; stage.environmentIntensity = .35;
stage.fog = new THREE.Fog(0x241032, 40, 160); // (build 169) NIGHT, like the loading art
const selRoot = new THREE.Group(); stage.add(selRoot);
const stageAnim = [];
// POWER JACKED (his title, build 75): the stage is the game's own NIGHT-CYBER world -- an indigo sky with a magenta horizon, drifting cyan /
// magenta aurora and stars; floating islands of the kit's purple stone with glowing cells and orange caps; a glowing cyan waterfall; a
// huge neon ring turning behind her; cyan / magenta motes. Lit like a poster: a cool key, a hard cyan rim, a magenta fill.
{
  const skyU = { uT: { value: 0 } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(120, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `uniform float uT; varying vec3 vP;
      float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
      void main(){ float y = vP.y, az = atan(vP.x, vP.z);
        vec3 top = vec3(.01, .008, .04), mid = vec3(.07, .02, .12), hor = vec3(.5, .08, .36); // (build 169: deep NIGHT, a magenta horizon -- the loading art)
        vec3 c = mix(hor, mid, smoothstep(-.22, -.02, y)); c = mix(c, top, smoothstep(-.02, .45, y)); // (build 169) the horizon glow sits LOW: her camera looks almost level
        c += vec3(1., .3, .75) * .3 * pow(max(0., dot(vP, normalize(vec3(-.4, .12, -.9)))), 8.); // a magenta moon-glow, back-left
        c += vec3(.25, .9, 1.) * .12 * exp(-abs(y + .02) * 18.);                                   // a thin cyan horizon line
        for (int i = 0; i < 3; i++) { float fi = float(i);                                         // the aurora: drifting curtains
          float band = y - (.1 + .1 * fi) - .06 * sin(az * (2. + fi) + uT * (.12 + fi * .05) + fi * 2.);
          float a = exp(-band * band * 260.) * (.55 + .45 * sin(az * 9. - uT * .7 + fi * 4.)) * smoothstep(-.05, .2, y);
          c += (i == 1 ? vec3(1., .3, .8) : vec3(.3, 1., .9)) * a * .22; }
        vec2 g = vec2(az * 40., y * 40.); float st = step(.985, h(floor(g))) * smoothstep(-.02, .3, y) * .9 * (.6 + .4 * sin(uT * 3. + h(floor(g)) * 40.));
        c += vec3(st);
        gl_FragColor = vec4(c, 1.); }` }));
  stage.add(sky); stageSky = sky; stageAnim.push(t => { skyU.uT.value = t; sky.position.copy(camera.position); }); // (build 169) centred on the camera, so its horizon IS the horizon
  stage.add(new THREE.HemisphereLight(0x8a6cff, 0x1a0820, .45));
  const key = new THREE.DirectionalLight(0xffd0f0, 1.9); key.position.set(-3, 6, 5); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: .5, far: 20 }); key.shadow.bias = -.0005;
  const rim = new THREE.DirectionalLight(0x6ff4ff, 2.6); rim.position.set(3, 4, -5);
  const fill = new THREE.DirectionalLight(0xff3ad2, .8); fill.position.set(4, 1, 3);
  stage.add(key, rim, fill);
  // islands: the kit's stone (purple-grey caps, darker below), some cells glowing, orange corner caps
  const cube = new THREE.BoxGeometry(1, 1, 1);
  const vox = new THREE.InstancedMesh(bevTag(cube.clone()), new THREE.MeshStandardMaterial({ roughness: .85 }), 6000);
  vox.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(6000 * 3), 3);
  const glow = new THREE.InstancedMesh(cube, new THREE.MeshBasicMaterial({ toneMapped: false }), 800);
  glow.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(800 * 3), 3);
  vox.castShadow = vox.receiveShadow = true; let nv = 0, ng = 0;
  const M = new THREE.Matrix4(), C = new THREE.Color(), GC = [new THREE.Color(.15, 1.25, 1.5), new THREE.Color(1.5, .3, 1.15), new THREE.Color(1.5, .85, .18)];
  const put = (x, y, z, sz, hex, amt = .06, glowP = 0) => {
    if (glowP && Math.random() < glowP && ng < 800) { M.makeScale(sz * .96, sz * .96, sz * .96).setPosition(x, y, z); glow.setMatrixAt(ng, M); glow.setColorAt(ng, GC[Math.floor(Math.random() * 3)]); ng++; return; }
    if (nv >= 6000) return; M.makeScale(sz * .985, sz * .985, sz * .985).setPosition(x, y, z); vox.setMatrixAt(nv, M); C.setHex(hex).offsetHSL(0, 0, (Math.random() - .5) * amt * 2); vox.setColorAt(nv, C); nv++; };
  function island(cx, cy, cz, r, sz, depth, bumps = true) {
    for (let x = -r; x <= r; x += sz) for (let z = -r; z <= r; z += sz) {
      const d = Math.hypot(x, z); if (d > r) continue;
      const edge = 1 - d / r, h = Math.max(1, Math.round((edge * depth + Math.random() * depth * .35) / sz));
      put(cx + x, cy, cz + z, sz, d > r - sz * 1.2 && Math.random() < .3 ? 0xe0961c : 0x7a6a82, .07, bumps ? .03 : 0);
      if (bumps && Math.random() < .1 && edge > .25) put(cx + x, cy + sz, cz + z, sz, Math.random() < .3 ? 0xe0961c : 0x6f6175);
      for (let k = 1; k <= h; k++) put(cx + x, cy - k * sz, cz + z, sz, k < 2 ? 0x5f5368 : k < h * .6 ? 0x4a4052 : 0x2e2836, .06, .025);
    }
  }
  island(0, -1.75, 0, 2.3, .5, 3.5, false);                 // the rock her pedestal stands on
  // THE HERO PEDESTAL (his concept, build 82): a ten-sided platform of the kit's stone -- a painted tile top with a cyan glow trim, an orange
  // band, a hazard-striped skirt with glowing side lights, a front step with the bunny glowing in it
  { const M = kitMats(), ped = new THREE.Group(); stage.add(ped);
    const cyl = (r0, r1, h, y, m) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, 10), m); o.position.y = y; o.castShadow = o.receiveShadow = true; ped.add(o); return o; };
    cyl(1.55, 1.6, .16, -.08, M.tile); cyl(1.74, 1.86, .66, -.49, M.stone); cyl(1.78, 1.78, .1, -.26, M.orange); cyl(2.05, 2.25, .45, -1.02, M.stone);
    const glow = (c, k) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), toneMapped: false });
    const trim = new THREE.Mesh(new THREE.TorusGeometry(1.6, .022, 6, 60), glow(0x36f4ff, 1.8)); trim.rotation.x = Math.PI / 2; trim.position.y = -.005; ped.add(trim);
    const trim2 = new THREE.Mesh(new THREE.TorusGeometry(2.08, .02, 6, 60), glow(0xff3ad2, 1.6)); trim2.rotation.x = Math.PI / 2; trim2.position.y = -.79; ped.add(trim2);
    const haz = canvasTex(128, 32, (g, w, h) => { g.fillStyle = '#1c1820'; g.fillRect(0, 0, w, h); g.fillStyle = '#f2a11c'; for (let x = -32; x < w; x += 24) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 12, h); g.lineTo(x + 24, 0); g.lineTo(x + 12, 0); g.fill(); } });
    for (let i = 0; i < 10; i++) { const a = (i + .5) / 10 * 6.283, s = new THREE.Mesh(new THREE.PlaneGeometry(.62, .16), new THREE.MeshStandardMaterial({ map: haz, roughness: .7 }));
      s.position.set(Math.sin(a) * 1.81, -.52, Math.cos(a) * 1.81); s.rotation.y = a; s.rotation.x = -.08; ped.add(s);
      const l = new THREE.Mesh(new THREE.BoxGeometry(.14, .1, .04), glow(i % 2 ? 0xffa030 : 0x36f4ff, 2)); l.position.set(Math.sin(a + .31) * 1.84, -.68, Math.cos(a + .31) * 1.84); l.rotation.y = a + .31; ped.add(l); }
    const step = new THREE.Mesh(cbox(1.3, .32, .62, .05), M.stone); step.position.set(0, -.62, 2.05); step.castShadow = step.receiveShadow = true; ped.add(step);
    const bun = new THREE.Mesh(new THREE.PlaneGeometry(.26, .26), new THREE.MeshBasicMaterial({ map: M.cloth.map, color: new THREE.Color(1.6, 1.4, 1.6), toneMapped: false }));
    bun.position.set(0, -.62, 2.365); ped.add(bun);
    const plate = new THREE.Mesh(new THREE.BoxGeometry(1.1, .04, .5), M.orange); plate.position.set(0, -.44, 2.05); ped.add(plate); }
  // FRAMING (his concept): stone arches and pillars with bunny banners either side, blossom trees, a second waterfall
  { const fr = new THREE.Group(); stage.add(fr); const place = (id, x, y, z, ry, sc = 1) => { const g = kitBuild(id); g.position.set(x, y, z); g.rotation.y = ry; g.scale.setScalar(sc); fr.add(g); return g; };
    place('arch', -3.3, -1.6, -3.8, .7, 1.25); place('arch', 3.5, -1.6, -4.6, -.7, 1.25); // edging the portrait view
    place('bridge', -7.2, .4, -7.5, .55, 1.3); place('bridge', 7.6, .4, -8.5, -.55, 1.3);
    for (const [x, z, r] of [[-1.95, -.9, .3], [2.15, -1.4, -.3]]) { place('pillar', x, -1.6, z, r, 1.5); place('banner', x, -1.25, z + .42, r, 1.1); }
    place('lantern', -1.95, 1.6, -.7, .3); place('lantern', 2.15, 1.6, -1.2, -.3);
    stageAnim.push((t) => kitTick(fr, t, 1 / 60));
    // blossom trees: a painted trunk and a canopy of soft pink balls
    const pinkM = new THREE.MeshStandardMaterial({ color: 0xff7cc4, roughness: 1, emissive: 0x5a1038, emissiveIntensity: .6 }), pinkM2 = new THREE.MeshStandardMaterial({ color: 0xffa2d6, roughness: 1, emissive: 0x5a1038, emissiveIntensity: .5 });
    const ballG = new THREE.IcosahedronGeometry(1, 1);
    const tree = (x, y, z, s) => { const t = new THREE.Group(); t.position.set(x, y, z); t.scale.setScalar(s); fr.add(t);
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(.12, .22, 2.4, 7), kitMats().wood); tr.position.y = 1.2; tr.rotation.z = .12; t.add(tr);
      for (let i = 0; i < 11; i++) { const b = new THREE.Mesh(ballG, i % 3 ? pinkM : pinkM2); b.position.set(rand(-1.1, 1.1), 2.6 + rand(-.3, .7), rand(-.8, .8)); b.scale.setScalar(rand(.45, .85)); b.castShadow = true; t.add(b); }
      stageAnim.push(tt => { t.rotation.z = Math.sin(tt * .7 + x) * .015; }); return t; };
    tree(-3.6, -1.4, -2.2, 1.05); tree(3.9, -1.2, -3.2, 1.15); tree(-9, 1.5, -12, 1.4); tree(10.5, 2.5, -15, 1.3); tree(-15, 7, -25, 1.5);
  }
  const far = [[-7, 1.5, -9, 2.5, .5, 4], [8.5, 3.5, -14, 3, .5, 5], [-15, 6, -26, 4.5, 1, 7], [17, -1, -22, 3.5, 1, 6],
    [-16, 12, -40, 6, 1, 9], [24, 10, -44, 5, 1, 8], [-28, 2, -40, 5, 1, 8], [4, -6, -18, 2.5, .5, 4]];
  for (const f of far) island(...f);
  // a ruined tower with glowing windows on one far island
  for (let y = 0; y < 9; y++) for (const [dx, dz] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (!(y > 6 && Math.random() < .5)) put(-15 + dx, 7 + y, -26 + dz, 1, y % 3 === 0 ? 0xe0961c : 0x6f6175, .06, .14);
  vox.count = nv; glow.count = ng; selRoot.parent.add(vox, glow);
  // the waterfall: glowing cyan, scrolling
  const ft = canvasTex(32, 128, (g, w, hh) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, hh); for (let i = 0; i < 60; i++) { g.globalAlpha = .3 + Math.random() * .6; g.fillStyle = Math.random() < .3 ? '#e8ffff' : '#36f4ff'; g.fillRect(Math.random() * w, Math.random() * hh, 1 + Math.random() * 3, 10 + Math.random() * 40); } });
  ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(1, 3);
  const fallMat = new THREE.MeshBasicMaterial({ map: ft, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, color: new THREE.Color(1.4, 1.6, 1.8) });
  const fall = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 14), fallMat); fall.position.set(8.5 - 3, 3.5 - 7, -14 + .2); stage.add(fall);
  stageAnim.push(t => { ft.offset.y = t * 1.4; });
  // the glow ring at her feet: cyan with a magenta pulse
  const ringM = new THREE.MeshBasicMaterial({ color: new THREE.Color(.3, 2.2, 2.6), transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const r = new THREE.Mesh(new THREE.RingGeometry(.66, .72, 64), ringM); r.rotation.x = -Math.PI / 2; r.position.y = .02; stage.add(r);
  const ring2M = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, .4, 1.9), transparent: true, opacity: .6, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const r2 = new THREE.Mesh(new THREE.RingGeometry(.95, .98, 64), ring2M); r2.rotation.x = -Math.PI / 2; r2.position.y = .02; stage.add(r2);
  stageAnim.push(t => { ringM.opacity = .6 + Math.sin(t * 2.2) * .2; const u = (t * .5) % 1; r2.scale.setScalar(.7 + u * .6); ring2M.opacity = (1 - u) * .7; });
  // the big neon ring in the sky behind her, slowly turning
  const halo = new THREE.Group();
  for (const [rad, tube, col] of [[11, .22, new THREE.Color(1.6, .3, 1.3)], [12.2, .1, new THREE.Color(.2, 1.4, 1.7)]]) halo.add(new THREE.Mesh(new THREE.TorusGeometry(rad, tube, 8, 96), new THREE.MeshBasicMaterial({ color: col, toneMapped: false, fog: false })));
  for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(.9, .9, .9), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, .9, .2), toneMapped: false, fog: false })); const a = i / 12 * 6.283; m.position.set(Math.cos(a) * 11.6, Math.sin(a) * 11.6, 0); halo.add(m); }
  halo.position.set(2, 9, -55); stage.add(halo);
  stageAnim.push(t => { halo.rotation.z = t * .06; halo.rotation.y = Math.sin(t * .1) * .15; });
  // dim violet clouds drifting
  for (let i = 0; i < 7; i++) {
    const c = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, color: 0x4a2470, transparent: true, opacity: .35, depthWrite: false, fog: false })); // (build 169) night clouds
    const x0 = rand(-50, 50), y = rand(-6, 10), z = rand(-60, -25), sc = rand(10, 22);
    c.scale.set(sc * 1.8, sc, 1); c.position.set(x0, y, z); stage.add(c);
    stageAnim.push(t => { c.position.x = ((x0 + t * 1.2 + 60) % 120) - 60; });
  }
  // a few glowing cubes orbiting behind her
  for (let i = 0; i < 7; i++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(.16, .16, .16), new THREE.MeshBasicMaterial({ color: GC[i % 3].clone().multiplyScalar(.55), toneMapped: false })); // under the bloom threshold: crisp, not blobs
    stage.add(m);
    const a0 = i / 7 * Math.PI * 2, rad = rand(1.3, 2.1), y0 = rand(.3, 2.2), sp = rand(.25, .45);
    stageAnim.push(t => { const a = a0 + t * sp; m.position.set(Math.cos(a) * rad, y0 + Math.sin(t * 1.3 + i) * .15, Math.sin(a) * rad * .55 - 1.1); m.rotation.set(t * .7 + i, t * .9, 0); });
  }
  // motes: cyan and magenta
  const mc = new Float32Array(160 * 3); for (let k = 0; k < 160; k++) { const c = k % 2 ? [.2, 1.6, 1.8] : [1.8, .4, 1.4]; mc.set(c, k * 3); }
  const mg = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 160 * 3 }, (_, k) => k % 3 === 1 ? rand(0, 4.5) : rand(-5, 5)), 3));
  mg.setAttribute('color', new THREE.BufferAttribute(mc, 3));
  const motes = new THREE.Points(mg, new THREE.PointsMaterial({ vertexColors: true, size: .04, transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  stage.add(motes);
  stageAnim.push(t => { motes.rotation.y = t * .05; motes.position.y = Math.sin(t * .3) * .2; });
}
let stageT = 0;
function updateStage(dt) { stageT += dt; for (const f of stageAnim) f(stageT); }
stage.add(launcher); // the launcher starts on the stage with him

// ---------------------------------------------------------------- CHARACTER SELECT (the first screen)
let selecting = true;
const SEL = { yaw: -.5 }; // (build 83: the OTHER way -- the launcher off to her far side, her face toward the camera) // (build 79: 50 deg -- his RPG pose aimed it 24 deg off the camera, "pointed at the camera, can't really see her") // radians: turned toward his left, so his right shoulder (the launcher) comes round to the camera and the tube runs across the frame
const selEl = document.getElementById('select'), selName = document.getElementById('selname');
let selIdx = 0;
try { const saved = localStorage.getItem('jax.char'); const i = CHARS.findIndex(c => c.id === saved); if (i >= 0) selIdx = i; } catch (e) {}
function selShow(i) {
  selIdx = (i + CHARS.length) % CHARS.length; const def = CHARS[selIdx];
  if (RECS[def.id]) useChar(def.id);
  else { selName.textContent = def.name + '…'; loadChar(def).then(() => { if (CHARS[selIdx] === def) useChar(def.id); }); }
}
for (const [id, d] of [['selprev', -1], ['selnext', 1]]) document.getElementById(id).addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); audio(); selShow(selIdx + d); });
document.getElementById('selplay').addEventListener('pointerdown', e => {
  e.preventDefault(); e.stopPropagation(); audio();
  if (!model) return;
  selecting = false; setWeapon(0); document.body.classList.remove('selecting'); // into the world with the PISTOL drawn player.yaw = 0;
  root.add(model); scene.add(launcher); // off the stage, into the world
});
document.body.classList.add('selecting');
loadChar(CHARS[selIdx]).then(() => {
  selShow(selIdx); warmAll(); { const L = document.getElementById('load'); window.LOADDONE = true; setTimeout(() => { L.classList.add('out'); setTimeout(() => L.remove(), 500); }, 350); }
  for (const c of CHARS) if (!RECS[c.id]) loadChar(c); // the rest load behind the screen
}, err => { document.getElementById('lmsg').textContent = 'could not load ' + CHARS[selIdx].name + ': ' + (err.message || err); });

// THE AIR FLIP starts IN THE AIR: Mixamo's "Running Forward Flip" spends .33 s on the ground winding up; measured (tools/flipscan.py)
// the feet leave at .36 s and he is upright again by .90 s. Played from takeoff at 1.4x the whole spin is ~.39 s. Its hips are also
// flattened (stripRoot(clip, true)): the clip lifts them .85 m, which on top of the real jump read as floating.
const FLIP = { from: .36, to: .9, speed: 1.4 }; FLIP.dur = (FLIP.to - FLIP.from) / FLIP.speed;
// IN THE AIR (his, build 29: "he's just doing a pose"): a jump is under a second of air, and .45 s of it was the take-off clip, so
// the 3.6 s Floating loop never got going. Now the take-off clip is a flash and the loop plays fast enough to read as motion.
const AIR = { jumpFor: .12, floatSpeed: 1.0 }; // her Floating clips at their own pace (it was 1.8 -- once they ran at all)
// lean: radians per (m/s^2) of acceleration along his facing, a constant forward lean at full run, bank per (rad/s x speed) of turning
const LEAN = { acc: .006, run: .06, bank: .07, max: .2, rate: 8, dip: .012, dipMax: .16 };
// THE THROW (Mixamo "Throw", measured with tools/throwscan.py): the hand winds back and up to .70 s, is fastest (the release) at
// ~.86 s, and is through by 1.15 s. Cocked = played up to `cock` and held; the throw plays from there at `speed`; the grenade leaves
// the hand at `rel`.
const THROW = { cock: .70, rel: .86, done: 1.15, speed: 1.35, windup: 1.6 };
THROW.end = (THROW.done - THROW.cock) / THROW.speed; THROW.relT = (THROW.rel - THROW.cock) / THROW.speed;
const LOCO = { on0: .015, on1: .06, minMove: .2 }; // moveW ramps fully on between on0..on1 of top speed; the slowest move is minMove x RUN (~1.4 m/s, a walk)
const BLEND = { base: 9, move: 13, land: 11, froll: 16, getup: 13, tuck: 16, seamIdle: .6, seamLoop: .1 };
const COMBAT = { hold: 1.4 };
// (build 59: no idle layer under his poses -- the rifle-pack aiming idle has a quick ~11 cm shift in it, the title-screen "hitch"; standing in
// his pose she BREATHES instead: a slow chest rise, POSE.breath rad at POSE.breathT s, fading out as she speeds up)
const POSTURE = { back: .14, head: .5 }; const _ID = new THREE.Quaternion();
const POSE = { add: .55, breath: .012, breathT: 3.6, addPistol: ['p_run', 'p_runb', 'p_strl', 'p_strr'], addRpg: ['run_f', 'run_fl', 'run_l', 'run_bl', 'run_b', 'run_br', 'run_r', 'run_fr'] }; // seconds he keeps his aim facing after letting go of the aim
// the air DOWN SHOT: stick held down for `wait` ms; its own small kick up, then the blast below does the rest
const SLING = { at: .35, keep: .2, wait: 130, min: 3, max: 18, mode: 'sling' }; // mode (MENU > BOMB AIM, build 109): 'sling' = opposite the pull, 'direct' = where the thumb points
try { const v = localStorage.getItem('jax.sling'); if (v === 'direct') SLING.mode = v; } catch (e) {}
const DOWN = { wait: 110, cd: .5, kick: 1.2, pose: .35, launch: 1.1 }; // toned down (his, build 47: 'way too high')
// KNOCKDOWN: Mixamo "Getting Up From Back" lies still until 2.9 s and stands by 6.0 s; "Getting Up From Stomach" lies until 1.9 s and
// stands by 6.0 s (tools/lyscan.py); the back clip's head points behind him, the stomach clip's ahead (tools/headdir.py) -- which is
// exactly how a head-first flight lands. Played from the lying frame at `speed`.
const KD = { flatT: .3, tiltMax: 1.9, lift: 7, hip: .95, backFrom: 2.9, bellyFrom: 1.9, to: 6.0, speed: 1.7 };
KD.backDur = (KD.to - KD.backFrom) / KD.speed; KD.bellyDur = (KD.to - KD.bellyFrom) / KD.speed;
function kdW() { const d = RECS[charId] && RECS[charId].def.kd; return d || { backFrom: KD.backFrom, backTo: KD.to, bellyFrom: KD.bellyFrom, bellyTo: KD.to, speed: KD.speed }; }
// SPEED TIERS (her Mixamo set: walk -> jog -> run): the forward leg weight is shared out by speed; stride lengths are metres per cycle
const TIER = { walkTo: [.22, .42], runFrom: [.62, .85], len: { walk: 1.45, jog: 2.5, run: 3.4 } };
const SLIDE = { from: .3, speed: 1.15, dur: 1.05, v: 9, minSpeed: .55 }; // Running Slide: the run-in trimmed, the slide + recovery kept
const FROLL = { from: 0, speed: 1.3, dur: 1.04, at: -13, hurry: .7 }; // (his, build 58: it cut in mid-roll -- the clip's roll begins AT touchdown: hips pitched 65 deg by .3 s, 130 by .45 s, where it used to start)            // Falling To Roll: from touchdown; a landing faster than `at` m/s
const IDLE2 = { after: 10 };                                            // standing still this long -> her second idle
let runPhase = 0;
const STRIDE = { len: 3.1 }; // metres per full run cycle (two steps) at his size
function animate(dt, moveLocal, speed01) {
  if (!mixer) return;
  const lo = {}, up = {};
  const P = player;
  let over = null, overT = -1; // -1 = the state runs on its own clock (build 70: it was 0, which FROZE the air float + the knockdown flights on frame 0)
  const kw = kdW();
  if (P.kd) { if (P.kd.ph === 'fly') over = act.float_back ? (P.kd.back ? 'float_back' : 'float_belly') : 'float'; else { over = P.kd.back ? 'up_back' : 'up_belly'; overT = (P.kd.back ? kw.backFrom : kw.bellyFrom) + P.kd.t * kw.speed; } }
  else if (P.slideT > 0) { over = act.slide ? 'slide' : 'roll'; overT = act.slide ? SLIDE.from + (SLIDE.dur - P.slideT) * SLIDE.speed : (SLIDE.dur - P.slideT) * 1.6; }
  else if (P.slam && !P.grounded && act.slam) { over = 'slam'; overT = SLAM.imp * Math.min(1, P.slam.t / P.slam.T); } // wind-up + drive, the blow at touchdown
  else if (P.slamAfter > 0 && act.slam) { over = 'slam'; overT = SLAM.imp + (SLAM.after - P.slamAfter) * SLAM.afterRate; } // the follow-through
  else if (P.slam && !P.grounded && act.chop) { over = 'chop'; overT = SWING.from; } // (no slam clip: the pickaxe raised overhead)
  else if (P.mel && act[P.mel.clip]) { over = P.mel.clip; overT = (P.mel.span0 || 0) * P.mel.len + P.mel.u * P.mel.len * (P.mel.span || 1); }
  else if (P.aflip && act.tuck && !P.aflip.fast) { over = P.aflip.settle && act.flip_open ? 'flip_open' : 'tuck'; overT = 0; }
  else if (P.frollT > 0 && P.grounded && act.fallroll) { over = 'fallroll'; overT = FROLL.from + (FROLL.dur - P.frollT) * FROLL.speed; }
  else if (P.hitT > 0 && act.hithead1 && P.grounded) { over = P.hitN % 2 ? 'hithead2' : 'hithead1'; overT = .1 + (.55 - P.hitT) * 1.3; }
  else if (P.swingT < SWING.dur) { over = P.swingN % 2 ? 'sweep' : 'chop'; overT = SWING.from + P.swingT * SWING.speed; }
  else if (P.rollT > 0) { over = 'roll'; overT = (ROLLT - P.rollT) * 2.4; }
  else if (!P.grounded && P.flipT < FLIP.dur) { over = 'flip'; overT = FLIP.from + P.flipT * FLIP.speed; }
  else if (!P.grounded && P.jumpT < AIR.jumpFor) { over = 'jump'; overT = P.jumpT + .05; }
  else if (!P.grounded && P.air > .12) over = 'float';
  else if (P.landT < .22 && speed01 < .3) { over = 'land'; overT = P.landT + .25; }
  // the RPG / grenade hold owns the upper body unless a whole-body move (swing, roll, flip) is playing; in the air it only does while
  // he is aiming or has just shot
  const shooting = P.aimNow || input.firing || P.fireCd > -.4;
  const nade = weapon() === 'grenade';
  const swapping = P.swapT < SWAP.half * 2 && !P.kd;
  const pis = n => weapon() === 'pistol' && act.p_idle && PISMAP[n] || n; // the pistol's own upper body where she has it
  const idle2 = !over && act.idle2 && P.stillT > IDLE2.after && weapon() === 'grenade'; // (his: with a gun out the second idle swung the RPG / pistol about -- it waits for empty hands)
  // the PISTOL is only raised while shooting (his: "if you're not shooting she should just be running with my run animations"), then for
  // COMBAT.hold after the last shot; the RPG rides the shoulder all the time
  const pisDown = weapon() === 'pistol' && !(P.aimNow || input.firing || P.downT > 0); // (his, build 58: the moment the thumb leaves the right stick she runs free)
  const holdUp = !P.kd && !swapping && !nade && !idle2 && !pisDown && !(MELCLIPS.includes(over) || over === 'slam' || over === 'tuck' || over === 'flip_open' || over === 'chop' || over === 'sweep' || over === 'roll' || over === 'flip' || over === 'slide' || over === 'fallroll' || over === 'hithead1' || over === 'hithead2') && (P.grounded || shooting || over === 'jump' || over === 'land');
  if (over) lo[over] = 1;
  else {
    // 8-way around the facing: the plain leg runs carry the legs
    // (his, build 59: "the walk is crooked at low speed... the feet aren't really moving and the body just floats") -- the legs used to be
    // weighted by speed (an idle + walk half-blend = a shuffle); now they are FULLY on the moment she moves (moveW) and the stride is
    // paced by distance. Not aiming she faces where she goes, so the legs are pure forward (the turn lag used to blend in a strafe).
    const strafing = P.aimNow || input.firing || P.combatT > 0;
    const ang = strafing ? Math.atan2(moveLocal.x, moveLocal.y) : 0; // 0 = forward, +90 = his left
    const moveW = THREE.MathUtils.smoothstep(speed01, LOCO.on0, LOCO.on1);
    let f = ((ang / (Math.PI / 4)) % 8 + 8) % 8; const a0 = Math.floor(f) % 8, a1 = (a0 + 1) % 8; f -= Math.floor(f);
    for (const [sec, w] of [[RUNS[a0], (1 - f) * moveW], [RUNS[a1], f * moveW]]) for (const [k, m] of Object.entries(LEGMIX[sec])) lo[k] = (lo[k] || 0) + w * m;
    lo[nade || pisDown || (RECS[charId] && RECS[charId].def.ownIdle) ? 'calm' : 'idle'] = 1 - moveW; // GRENADE out (or her own idle): a plain stand, not the rifle stance
    if (act.walk && act.jog && lo.legs_f) { // forward legs: walk -> jog -> run by speed
      const wf = lo.legs_f, a = THREE.MathUtils.smoothstep(speed01, TIER.walkTo[0], TIER.walkTo[1]), b = THREE.MathUtils.smoothstep(speed01, TIER.runFrom[0], TIER.runFrom[1]);
      lo.walk = wf * (1 - a); lo.jog = wf * a * (1 - b); lo.legs_f = wf * b; }
    if (idle2) { for (const k in lo) lo[k] = 0; lo.idle2 = 1; }
    if (holdUp) { up[pis(RUNS[a0])] = (1 - f) * moveW; up[pis(RUNS[a1])] = (up[pis(RUNS[a1])] || 0) + f * moveW; up[pis('idle')] = (up[pis('idle')] || 0) + 1 - moveW; }
  }
  if (over && holdUp) { // the legs do the move, the arms keep the launcher
    if (over === 'jump' || over === 'land') up[pis(over)] = 1; else up[pis('idle')] = 1;
  }
  if (!holdUp) Object.assign(up, lo); // whole body together
  // GRENADE: holding the stick up = the arm comes up and back and HOLDS (Throw's wind-up); letting go = the throw plays through
  const throwing = P.throwT < THROW.end, cocked = nade && (nadeShown || throwing) && over !== 'roll' && over !== 'flip';
  P.cockT = cocked ? Math.min(THROW.cock, (P.cockT || 0) + dt * THROW.windup) : 0;
  if (cocked) { for (const k in up) up[k] = 0; up.throw = 1; }
  if (swapping && !P.swapPis && over !== 'roll' && over !== 'flip') { for (const k in up) up[k] = 0; up.swap = 1; }
  // HIS POSE owns the gun hold: standing, the whole stance (legs too); moving, the upper body only, the clip's motion laid on as ADDITIVE
  const rc = RECS[charId], pk = holdUp && rc && rc.poses && (weapon() === 'pistol' ? rc.poses.pistol && 'pose_pistol' : weapon() === 'rpg' ? rc.poses.rpg && 'pose_rpg' : isLong() ? rc.poses.rifle && 'pose_rifle' : null);
  const addT = {};
  if (pk && !cocked && !(swapping && !P.swapPis)) {
    for (const k in up) if (up[k] > 0) { if (rc.add[k]) addT[k] = (addT[k] || 0) + up[k] * POSE.add; up[k] = 0; }
    up[pk] = 1;
    if (!over) { const st = (lo.calm || 0) + (lo.idle || 0); lo.calm = lo.idle = 0; lo[pk] = (lo[pk] || 0) + st; }
  }
  P.posed = !!pk; P.posedRpg = pk === 'pose_rpg';
  P.holdUp = holdUp;
  // smooth each layer's weights, then normalise each to one (a zero sum would show the bind pose)
  // BLENDS (his, build 54: "none of the animations are blending... every animation should blend the end of its sequence into the next"):
  // the rates were 24-45 (a ~.05-.1 s near-cut); now every change is a crossfade of ~.2-.3 s (damp rate k: ~95% at 3/k s). Entering a
  // fast move (roll, swing, flip, hit) is a touch quicker so it still answers the thumb; the get-ups stay quick (the body is already lying)
  const rate = over === 'tuck' || over === 'flip_open' ? BLEND.tuck : over === 'up_back' || over === 'up_belly' ? BLEND.getup : over === 'roll' || over === 'chop' || over === 'sweep' || over === 'flip' || over === 'slide' || MELCLIPS.includes(over) ? BLEND.move
    : over === 'fallroll' ? BLEND.froll : over === 'land' || over && over.startsWith('hithead') ? BLEND.land : BLEND.base;
  let sl = 0, su = 0;
  for (const n in act) { W[n].lo = damp(W[n].lo, lo[n] || 0, rate, dt); W[n].up = damp(W[n].up, up[n] || 0, rate, dt); sl += W[n].lo; su += W[n].up; }
  // ONE STRIDE CYCLE PER STRIDE.LEN METRES travelled (build 25: it was ~4 cycles/s whatever the speed, so Standard Run's .73 s cycle
  // played at ~3x: tiny frantic steps -- "walking is stubby"). At a standstill the phase still drifts slowly so a start is not frozen.
  { const a = THREE.MathUtils.smoothstep(speed01, TIER.walkTo[0], TIER.walkTo[1]), b = THREE.MathUtils.smoothstep(speed01, TIER.runFrom[0], TIER.runFrom[1]);
    const len = act.walk ? TIER.len.walk * (1 - a) + (TIER.len.jog * (1 - b) + TIER.len.run * b) * a : STRIDE.len;
    runPhase = (runPhase + dt * (speed01 > LOCO.on0 ? speed01 * RUN / len : .6)) % 1; }
  for (const n in act) {
    const A = act[n], d = A.lo.getClip().duration;
    A.lo.setEffectiveWeight(sl > 1e-4 ? W[n].lo / sl : (n === 'idle' ? 1 : 0));
    A.up.setEffectiveWeight(su > 1e-4 ? W[n].up / su : (n === 'idle' ? 1 : 0));
    let t = A.lo.time;
    if (RUNS.includes(n) || PRUNS.includes(n) || n.startsWith('legs_') || n === 'walk' || n === 'jog') t = runPhase * d;
    else if (n === over && overT >= 0) t = Math.min(d - 1e-3, overT);
    // the gun idles (the breathing layer under his poses, and the title screen) PING-PONG with eased turns -- no wrap, so no wrap hitch
    // (his, build 58: "still a hitch on the title screen"; measured 11 mm/frame jumps on each wrap even after the loop crossfade)
    else if (n === 'idle' || n === 'p_idle') t = d * (.5 - .5 * Math.cos(Math.PI * clock / d));
    else if (n === 'calm' || n === 'idle2') t = (t + dt) % d;
    else if (n === 'swap') t = P.swapT < SWAP.half ? SWAP.from + P.swapT * SWAP.speed : Math.max(SWAP.from, SWAP.peak - (P.swapT - SWAP.half) * SWAP.speed);
    else if (n === 'throw') t = P.throwT < THROW.end ? THROW.cock + P.throwT * THROW.speed : Math.min(P.cockT || 0, THROW.cock);
    else if (n === 'float' || n === 'float_back' || n === 'float_belly') t = (t + dt * AIR.floatSpeed) % d;
    A.lo.time = A.up.time = t;
  }
  if (rc && rc.spineRest) for (const [b, q, p] of rc.spineRest) { b.quaternion.copy(q); b.position.copy(p); } // last frame's CLIP pose (see loadChar)
  if (rc && rc.add) for (const n in rc.add) { rc.addW[n] = damp(rc.addW[n], addT[n] || 0, rate, dt); const a = rc.add[n]; a.setEffectiveWeight(rc.addW[n]); if (act[n]) a.time = act[n].up.time; }
  if (rc && rc.wRoll) rc.wR.quaternion.copy(rc.wRoll.pre); // the clip value, un-rolled (a bone with no track would otherwise spin)
  mixer.update(0);
  if (rc && rc.wRoll) { rc.wRoll.pre.copy(rc.wR.quaternion); rc.wR.quaternion.multiply(rc.wRoll.q); }
  if (rc && rc.spineRest) for (const e of rc.spineRest) { e[1].copy(e[0].quaternion); e[2].copy(e[0].position); } // remember the clip pose, before any procedural edit
  if (rc && rc.wFix) { rc.wR.quaternion.copy(rc.wFix.q); rc.wR.position.copy(rc.wFix.p); }
  if (P.posed && rc && rc.spine && spine2) { const br = Math.sin(clock * 2 * Math.PI / POSE.breathT) * POSE.breath * (1 - speed01);
    rc.spine.rotateX(br * .4); spine2.rotateX(br * .6); rc.spine.updateMatrixWorld(true); }
  // POSTURE (build 93, his: "when she runs she bends over a little... the torso and head just bob instead of staying up"): with a gun pose
  // over the run, the run's additive layer tips her chest forward. Lean the spine BACK by POSTURE.back x speed (split over Spine / Spine1,
  // about her right axis), then take POSTURE.head of the head's remaining tilt off vertical out (pitch + roll only, so it still nods a little).
  if (rc && rc.spine && rc.spine1 && P.posed) {
    P.postK = damp(P.postK || 0, speed01, 6, dt); const ax = _a.set(-Math.cos(P.yaw), 0, Math.sin(P.yaw));
    if (P.postK > .01) for (const b of [rc.spine, rc.spine1]) { _dq.setFromAxisAngle(ax, POSTURE.back * P.postK / 2); b.getWorldQuaternion(_wq); b.parent.getWorldQuaternion(_pq);
      b.quaternion.copy(_pq.invert().multiply(_dq.multiply(_wq))); b.updateMatrixWorld(true); }
    if (rc.head && P.postK > .01) { rc.head.getWorldQuaternion(_wq); const up = _b.set(0, 1, 0).applyQuaternion(_wq);
      _dq.setFromUnitVectors(up, _up); _dq.slerp(_ID, 1 - POSTURE.head * P.postK); rc.head.parent.getWorldQuaternion(_pq);
      rc.head.quaternion.copy(_pq.invert().multiply(_dq.multiply(_wq))); rc.head.updateMatrixWorld(true); }
  }
  // CHEST TO THE AIM (build 33): Mixamo's "running strafe" clips turn the HIPS ~77 deg into the run, and the rifle torso only takes part
  // of that back -- so strafing left his chest faced left. Measure the hips' turn off his facing (smoothed, so the run's own sway
  // stays) and twist the spine back by it while the launcher is held up.
  const rec = RECS[charId];
  if (rec && rec.spine && rec.upL && rec.upR) {
    model.updateMatrixWorld(true);
    rec.upL.getWorldPosition(_a); rec.upR.getWorldPosition(_b); _a.sub(_b);
    const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw); // his left is (fz, -fx)
    const th = Math.atan2(-(_a.x * fx + _a.z * fz), _a.x * fz - _a.z * fx);
    P.hipYaw = damp(P.hipYaw || 0, holdUp ? clamp(th, -1.4, 1.4) : 0, 10, dt); if (!isFinite(P.hipYaw)) P.hipYaw = 0;
    if (Math.abs(P.hipYaw) > .01) {
      _dq.setFromAxisAngle(_up, -P.hipYaw);
      rec.spine.getWorldQuaternion(_wq); rec.spine.parent.getWorldQuaternion(_pq);
      rec.spine.quaternion.copy(_pq.invert().multiply(_dq.multiply(_wq)));
      rec.spine.updateMatrixWorld(true);
    }
  }
  if (rec && rec.rib) ribbonSim(rec, dt);
}
const _up = new THREE.Vector3(0, 1, 0);
// ---------------------------------------------------------------- RIBBONS (his: "dynamically rig the little ribbons so they actually move"): each
// cloth chain (ribbon_f_*, ribbon_b_* -- tools/cg_convert.py) is a damped spring per bone, in WORLD space: it swings opposite to the body's
// acceleration, trails behind its speed (the run blows it back), and each bone down the chain lags more. Laid on top of the clip's pose.
const RIB = { k: 60, d: 7, acc: .01, drag: .028, max: .7, grow: .35 };
const _rw = new THREE.Vector3(), _ra = new THREE.Vector3(), _rq = new THREE.Quaternion();
function ribbonSim(rec, dt) {
  const P = player; dt = Math.min(dt, .05);
  const ax = (P.vel.x - (P.rvx ?? P.vel.x)) / Math.max(dt, 1e-3), az = (P.vel.z - (P.rvz ?? P.vel.z)) / Math.max(dt, 1e-3), ay = (P.vel.y - (P.rvy ?? P.vel.y)) / Math.max(dt, 1e-3);
  P.rvx = P.vel.x; P.rvz = P.vel.z; P.rvy = P.vel.y;
  model.updateMatrixWorld(true);
  for (const key in rec.rib) {
    const chain = rec.rib[key]; if (!chain) continue;
    const S = rec.ribS = rec.ribS || {}, st = S[key] = S[key] || chain.map(() => ({ x: 0, z: 0, vx: 0, vz: 0 }));
    chain.forEach((b, k) => { if (!b) return; const sp = st[k], g = 1 + k * RIB.grow;
      // the target swing (a horizontal vector, radians): away from acceleration, back from velocity; a jump's rise lifts it all
      let tx = clamp(-ax * RIB.acc * g - P.vel.x * RIB.drag * g, -RIB.max, RIB.max), tz = clamp(-az * RIB.acc * g - P.vel.z * RIB.drag * g, -RIB.max, RIB.max);
      const lift = clamp(-ay * .004 - P.vel.y * .03, -.6, .6) * g; const fl = Math.hypot(tx, tz) || 1; tx += tx / fl * Math.max(0, lift); tz += tz / fl * Math.max(0, lift);
      sp.vx += ((tx - sp.x) * RIB.k - sp.vx * RIB.d) * dt; sp.vz += ((tz - sp.z) * RIB.k - sp.vz * RIB.d) * dt;
      sp.x += sp.vx * dt; sp.z += sp.vz * dt;
      const ang = Math.hypot(sp.x, sp.z); if (ang < 1e-4) return;
      // swing the hanging bone's tip toward (x, z): rotate about down x dir
      _ra.set(-sp.z, 0, sp.x).normalize(); // = cross(down, dir) for a bone hanging down
      _rq.setFromAxisAngle(_ra, ang / (k + 1) * (k ? 1 : .8));
      b.getWorldQuaternion(_wq); b.parent.getWorldQuaternion(_pq);
      b.quaternion.copy(_pq.invert().multiply(_rq.multiply(_wq))); b.updateMatrixWorld(true);
    });
  }
}

// ---------------------------------------------------------------- the pickaxe (melee + mining)
// Clips: Mixamo's axe "Downward Attack" (chop) and "Right To Left Attack" (sweep), played from their wind-up to just past the
// impact. Impact times measured as the right hand's peak speed (tools/swingspeed.py): chop .88 s, sweep 1.0 s.
const SWING = { from: .45, speed: 1.6, chain: .2, reach: 1.25, radius: .8 };
const swinging = () => player.swingT < SWING.dur || !!player.mel;
SWING.dur = (1.3 - SWING.from) / SWING.speed;
SWING.hitChop = (.88 - SWING.from) / SWING.speed; SWING.hitSweep = (1.0 - SWING.from) / SWING.speed;
const pick = new THREE.Group(), pickParts = new THREE.Group(), swordParts = new THREE.Group(), swordPivot = new THREE.Group(); swordPivot.add(swordParts);
{
  const woodM = new THREE.MeshStandardMaterial({ color: 0x7a4f2a, roughness: .8 });
  const steel = new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: .35, metalness: .8 });
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(.025, .03, .8, 8), woodM); handle.position.y = .25;   // the fist holds it .15 from the butt
  const headM = new THREE.Mesh(new THREE.CylinderGeometry(.03, .045, .5, 8), steel); headM.rotation.z = Math.PI / 2; headM.position.y = .62;
  const tipA = new THREE.Mesh(new THREE.ConeGeometry(.032, .16, 8), steel); tipA.rotation.z = -Math.PI / 2; tipA.position.set(.32, .62, 0);
  const tipB = new THREE.Mesh(new THREE.BoxGeometry(.12, .06, .05), steel); tipB.position.set(-.3, .62, 0);
  pickParts.add(handle, headM, tipA, tipB); pick.add(pickParts, swordPivot);
  pick.traverse(o => { if (o.isMesh) o.castShadow = true; });
  pick.visible = false;
}
// ---------------------------------------------------------------- THE AIR FLIPS (his, build 65: Korajin's -- "when you double jump he just
// keeps flipping until he hits the ground... move the left stick and he does crazy front flips, side flips... and while aiming, flick the
// left stick: side flip left / right, front flip, backflip, always pointing forward"). Ported from Korajin's AFLIP: the body holds his
// TUCK pose while CODE turns her about her middle (any axis); the turn keeps going while she is airborne and, AFLIP.settle s before she
// lands, finishes on the nearest whole turn so she touches down upright. The stick picks the axis; another flick that way adds a turn;
// circling the left stick spins her faster.
const EVADE = { h: 14, v: 8, t: .62 }; // the evade flip's carry speed, its hop, how long the carry holds
const AFLIP = { rate: 9.5, more: 5, pop: 5.5, spinStick: 1.4, settle: .3, hip: .9, strafeV: 8.5, strafeH: 6 };
function flipStart(d, P = player) { // d: a world direction on the ground (null = a front flip)
  const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw); let ax = 'x', sg = 1;
  if (d && d.lengthSq() > .01) { const fw = d.x * fx + d.z * fz, lf = d.x * fz - d.z * fx; // +lf = toward her LEFT (+X)
    if (Math.abs(fw) >= Math.abs(lf)) { ax = 'x'; sg = fw >= 0 ? 1 : -1; } else { ax = 'z'; sg = lf > 0 ? -1 : 1; } }
  if (P.aflip && P.aflip.ax === ax && Math.sign(P.aflip.w) === sg && !P.aflip.settle) { P.aflip.w += sg * AFLIP.more; return; } // another flick the same way: more turn
  if (P.aflip && !P.aflip.settle) P.aflip.th = Math.round(P.aflip.th / 6.283) * 6.283; // a new axis starts from upright-ish
  P.aflip = { ax, th: 0, w: sg * AFLIP.rate, settle: 0, tgt: 0, la: null, t0: clock };
  P.flipT = 9; if (!sfxSet('whoosh', .5, 1.05, 1.25)) sfxWhoosh();
}
function floorBelow(x, z, y) { // the solid top under (x, z): static boxes, ground AND blocks
  let top = groundUnder(x, z, y);
  for (let j = Math.floor(y / CELL); j >= 0 && (j + 1) * CELL > top; j--) if (cellAt(x, (j + .5) * CELL, z)) { top = Math.max(top, (j + 1) * CELL); break; }
  return top;
}
function flipStep(dt) {
  const P = player, F = P.aflip; if (!F) return;
  if (P.grounded || P.kd || P.slam || P.downT > 0) { P.aflip = null; P.evadeT = 0; return; }
  // (build 167, his: "in the air, if I start shooting she should go into her shooting pose, not keep flipping"): shooting / aiming breaks the
  // flip -- she snaps upright in ~.12 s (an EVADE flip plays out its first .45 s first, so the dodge still reads)
  if ((input.firing || input.aiming || P.holdUp) && !F.fast && clock - F.t0 > .45) { F.fast = 1; F.settle = 1; F.tgt = Math.round(F.th / 6.283) * 6.283; }
  if (F.fast) { const dd = F.tgt - F.th; F.th += Math.sign(dd) * Math.min(Math.abs(dd), 26 * dt); if (Math.abs(dd) < .01) P.aflip = null; return; }
  const drop = Math.max(0, P.pos.y - floorBelow(P.pos.x, P.pos.z, P.pos.y + .1));
  const tl = (P.vel.y + Math.sqrt(Math.max(0, P.vel.y * P.vel.y + 2 * GRAV * drop))) / GRAV; // seconds until she lands
  const mv = input.move, mag = Math.hypot(mv.x, mv.y), la = Math.atan2(mv.x, mv.y);
  if (mag > .5 && F.la != null) { const da = Math.abs(Math.atan2(Math.sin(la - F.la), Math.cos(la - F.la))); if (da < 1.2) F.w += Math.sign(F.w || 1) * da * AFLIP.spinStick; }
  F.la = mag > .5 ? la : null;
  if (tl > AFLIP.settle && !F.settle) F.th += F.w * dt;
  else { if (!F.settle) { F.settle = 1; const k = F.w >= 0 ? Math.ceil(F.th / 6.283 - .02) : Math.floor(F.th / 6.283 + .02); F.tgt = k * 6.283; }
    const dd = F.tgt - F.th; F.th += Math.sign(dd) * Math.min(Math.abs(dd), Math.abs(dd) / Math.max(tl, dt) * dt); }
}
const HARD = { at: -11, big: -24 }; // a landing faster than `at` m/s is HARD (dust + shake + thud), full at `big`
const SLAM = { lowH: 2.5, highH: 16, v: 24, R: 2.6, crater: 1.25, dmg: 2, hang: .16, imp: .73, after: .36, afterRate: 1.2 }; // imp = the blow in his overhead: hand top .33 s, lowest .75 s (measured, build 69)
// THE HEIGHT SLAM (his, build 131: "the higher you slam from the more powerful... earth shattering... a hefty plasma ripple, not a 2-D
// ring, particles like the bombs, linked to the height"): `k` = 0 at SLAM.lowH m of drop, 1 at SLAM.highH (a jetpack / bazooka-jump height).
// It scales the reach, the crater, the damage, the shake, the sound, and the PLASMA: a low ground ripple of glowing plasma running out in
// two waves, a burst column, sparks, rock chunks and a flash -- the 2-D ring is gone. `SLAMFX` holds the colours (a future custom-slam slot).
const SLAMFX = { core: 0xe0fbff, edge: 0x30d8ff, hot: 0xff5ad8, dust: [0xcfc4b0, 0x8a8174] };
function slamImpact(p, h = 1) {
  const k = clamp((h - SLAM.lowH) / (SLAM.highH - SLAM.lowH), 0, 1), RR = SLAM.R * (1 + k * 1.6);
  for (const PR of PROPS) if (PR.alive && Math.hypot(PR.c.x - p.x, PR.c.z - p.z) < RR + .5 && Math.abs(PR.c.y - p.y) < 2) smashProp(PR, PR.c.clone().sub(p));
  for (const G of golems) if (G.alive && G.drop <= 0) { const d = Math.hypot(G.pos.x - p.x, G.pos.z - p.z); if (d < RR && Math.abs(G.pos.y - p.y) < 1.6 + k) { hurtGolem(G, SLAM.dmg + Math.round(k * 3), G.pos.clone().sub(p)); G.vel.y = Math.max(G.vel.y, (7 + k * 6) * (1 - d / RR) + 3); } }
  for (const b of barrels) if (b.alive && b.fuse < 0 && Math.hypot(b.pos.x - p.x, b.pos.z - p.z) < RR) b.fuse = rand(.15, .35);
  // the crater: the blocks under and around her feet
  const touched = new Set(), R = SLAM.crater * (1 + k * .9);
  for (let i = Math.floor((p.x - R) / CELL); i <= Math.floor((p.x + R) / CELL); i++) for (let k = Math.floor((p.z - R) / CELL); k <= Math.floor((p.z + R) / CELL); k++)
    for (let j = Math.max(0, Math.floor((p.y - .9) / CELL)); j <= Math.floor((p.y + .3) / CELL); j++) {
      const cl = cells.get(key(i, j, k)); if (!cl) continue; const x = (i + .5) * CELL, y = (j + .5) * CELL, z = (k + .5) * CELL;
      if (Math.hypot(x - p.x, (y - p.y) * 1.4, z - p.z) > R) continue;
      touched.add(cl.sid); spawnDebris(x, y, z, (x - p.x) * rand(3, 6), rand(4, 9), (z - p.z) * rand(3, 6), cl.color, CELL * rand(.4, .7), rand(2, 4), 10, cl.fam); removeCell(cl);
    }
  if (touched.size) { collapse(touched); markHit(touched); cellsDirty(); }
  const F = SLAMFX, g = p.clone().setY(p.y + .12);
  // the dust skirt (as before, wider with height)
  const nd = 14 + Math.round(k * 10); for (let q = 0; q < nd; q++) { const a = q / nd * 6.283 + rand(-.1, .1), sp = rand(5, 8) * (1 + k * .8); puff(g, new THREE.Vector3(Math.sin(a) * sp, rand(.3, 1.2), Math.cos(a) * sp), rand(.5, .9) * (1 + k * .5), .25, .9 + k, F.dust[0], F.dust[1], false, .6, 3); }
  // the PLASMA RIPPLE: two waves of glowing blobs skimming out along the ground (the second slower + hotter), sized with height
  for (const [n, sp0, life, hot] of [[16 + Math.round(k * 16), 7 + k * 9, .45 + k * .3, false], [k > .15 ? 12 + Math.round(k * 12) : 0, 4 + k * 5, .6 + k * .4, true]])
    for (let q = 0; q < n; q++) { const a = q / n * 6.283 + rand(-.08, .08), sp = sp0 * rand(.85, 1.15);
      puff(g, new THREE.Vector3(Math.sin(a) * sp, rand(0, .5 + k), Math.cos(a) * sp), life * rand(.8, 1.2), .35 + k * .3, .9 + k * 1.4, F.core, hot ? F.hot : F.edge, true, .9, 2.2); }
  // the burst column + the core flash-ball of plasma (big slams only)
  const nc = Math.round(k * 14); for (let q = 0; q < nc; q++) puff(g, new THREE.Vector3(rand(-1.2, 1.2), rand(5, 12) * (.5 + k * .7), rand(-1.2, 1.2)), rand(.35, .7), .6, 1.6 + k * 1.4, F.core, F.hot, true, .85, 2.5);
  // sparks
  const ns = 10 + Math.round(k * 22); for (let q = 0; q < ns; q++) puff(g, new THREE.Vector3(rand(-1, 1), rand(.4, 1.6), rand(-1, 1)).multiplyScalar(rand(7, 15) * (.7 + k * .6)), rand(.25, .55), .15, .04, 0xffffff, F.edge, true, 1, 1.5, -14);
  // rock chunks
  const nr = 10 + Math.round(k * 14); for (let q = 0; q < nr; q++) spawnDebris(p.x + rand(-.6, .6), p.y + .1, p.z + rand(-.6, .6), rand(-5, 5) * (1 + k), rand(5, 9) * (1 + k * .6), rand(-5, 5) * (1 + k), jitter(0x5f4a30, .08), rand(.1, .25) * (1 + k * .6), rand(1.5, 3), 12);
  flash.color.setHex(F.edge); flash.position.copy(p).y += .8; flash.intensity = 25 + k * 90;
  shake = Math.max(shake, .45 + k * .7);
  sfxSet('slam', .75 + k * .25, .85 - k * .25, .95 - k * .25); sfxSet('land', .8, .7, .8); sfxSet('stone', .6 + k * .4, .6 - k * .15, .8 - k * .2); // (his: "a much more dramatic noise")
  if (k > .35) sfxSet('boom', .45 + k * .45, .75, .9); // a big drop adds a deep blast under it
}
function pickHit(sweep) {
  const P = player;
  const c = P.pos.clone().addScaledVector(P.swingDir, SWING.reach); c.y += sweep ? 1.05 : .6;
  let n = 0; const touched = new Set();
  const R = SWING.radius, i0 = Math.floor((c.x - R) / CELL), i1 = Math.floor((c.x + R) / CELL), j0 = Math.max(0, Math.floor((c.y - R) / CELL)), j1 = Math.floor((c.y + R) / CELL), k0 = Math.floor((c.z - R) / CELL), k1 = Math.floor((c.z + R) / CELL);
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (let k = k0; k <= k1; k++) {
    const cl = cells.get(key(i, j, k)); if (!cl) continue;
    const x = (i + .5) * CELL, y = (j + .5) * CELL, z = (k + .5) * CELL;
    if (Math.hypot(x - c.x, y - c.y, z - c.z) > R) continue;
    touched.add(cl.sid); const col = cl.color;
    for (let q = 0; q < 2; q++) spawnDebris(x + rand(-.1, .1), y, z + rand(-.1, .1), P.swingDir.x * rand(1, 4) + rand(-1.5, 1.5), rand(2, 5), P.swingDir.z * rand(1, 4) + rand(-1.5, 1.5), col, CELL * rand(.25, .5), rand(2, 4), 10, cl.fam);
    removeCell(cl); n++;
  }
  if (touched.size) { collapse(touched); markHit(touched); cellsDirty(); }
  for (const b of barrels) if (b.alive && b.fuse < 0 && Math.hypot(b.pos.x - c.x, b.pos.z - c.z) < .9) b.fuse = .5; // whack a barrel: run!
  for (const G of golems) if (G.alive && Math.hypot(G.pos.x - c.x, G.pos.z - c.z) < 1.2 && Math.abs(G.pos.y + .6 - c.y) < 1.2) { hurtGolem(G, 1, P.swingDir.clone()); n++; }
  let hard = false; for (const b of STATIC) if (c.x > b.min.x - .3 && c.x < b.max.x + .3 && c.y > b.min.y && c.y < b.max.y + .3 && c.z > b.min.z - .3 && c.z < b.max.z + .3) hard = true;
  if (n || hard) {
    for (let q = 0; q < 8; q++) puff(c, new THREE.Vector3(rand(-3, 3), rand(1, 4), rand(-3, 3)), rand(.15, .3), .1, .03, 0xffffd0, 0xffa040, true, 1, 1, -10);
    puff(c, new THREE.Vector3(0, .5, 0), .8, .3, 1, 0xbdb3a3, 0x8a8174, false, .6, 2);
    shake = Math.max(shake, n ? .18 : .1); if (!sfxSet('mhit', .55, .9, 1.1)) sfxClink(); if (n) sfxSet('stone', .45, .9, 1.1);
    P.swingT = Math.max(P.swingT - .04, 0); // a tiny hit-stop: the swing hangs on the impact
  }
}

// ---------------------------------------------------------------- MELEE (build 101, ported from KORAJIN -- his: "bring over the melee system...
// the clips are two or three hits per animation and the translation is driven forward per beat... flicking UP on the right stick doing the melee";
// Korajin index.html MELEE / KATANA / STRIKE / SWSEG, SWORD.md "Feel"). A right-stick flick = a strike; the flick's direction picks the chain
// (UP = spin, slash, combo; LEFT / RIGHT = the 360; DOWN standing = slash, overhead, jump attack). Per strike:
//  - the clip is TIME-SCALED to its beat (MEL.clip[..].beat s) and plays in place -- all travel is code;
//  - MAGNETISM: the nearest golem / barrel inside MEL.lock (3.5 m, +-60 deg) is locked; she closes to MEL.arrive short of it, spending the whole
//    travel in the first MEL.lock.front (30%) of the swing at full speed for MEL.carry then easing to 0; no target = a MEL.free (1.25 m) step;
//  - BEATS are MEASURED, not typed: the right hand's speed off the hips, sampled at 30 fps (melPeaks) -- each peak is a beat. Before every
//    later beat (MEL.seg.lead s early) she re-aims at the nearest target and LURCHES toward it (MEL.seg: .2 s, up to 2.6 m, 1.1 m free);
//  - the HIT window opens at at x MEL.from and stays open to the end; the blade (or her hands / feet unarmed) sweeps as segments frame to
//    frame -- golems, barrels and the BLOCKS it passes through; a target re-hits after MEL.rehit (a 2-3 cut clip lands each cut);
//  - HIT-STOP (the whole game at 5% for MEL.hitStop s, MEL.finStop on a finisher), sparks, a crack, a shake;
//  - CHAINS: a flick during a strike queues (MEL.queue); it cuts in once the strike is past at + MEL.cancel; after a strike MEL.window s
//    to continue the chain (3 links, power ramping to the finisher). FISTS = his unarmed pool (flying punch, hop kick, flip kick, handspring)
//    in order; in the air a flick = the FLYING KICK. Style switch: MELEE on the perf panel (SWORD / FISTS / PICK = the old pickaxe).
const MEL = { style: 'FISTS', links: 3, window: 1.05, queue: 2, cancel: .14, carry: .45, arrive: 1.05, lock: { cone: 1.05, reach: 3.5, front: .3 }, maxV: 28, free: 1.25,
  hitStop: .06, finStop: .09, rehit: .22, from: .55, rate: 1.75, beatMin: .55, beatMax: 1.3, at: [.34, .40, .32], power: [.45, .52, 1],
  clip: { katana_slash_1: { beat: 1.35, at: .50, max: 2.2 }, katana_slash_3: { beat: .80, at: .47, max: 2.2 }, katana_down: { beat: 1.0, at: .32, max: 2.2 },
    katana_360h: { beat: 1.4, at: .33, max: 2.8 }, katana_combo3: { beat: 1.9, at: .38, max: 2.8 }, katana_jump_attack: { beat: 1.15, at: .60, max: 3.6 }, katana_spin: { beat: 1.10, at: .60, max: 1.6 } },
  chains: { up: ['katana_spin', 'katana_slash_1', 'katana_combo3'], side: ['katana_360h'], down: ['katana_slash_3', 'katana_down', 'katana_jump_attack'] },
  fist: ['melee_01', 'melee_02', 'melee_03', 'melee_05'], fistWin: { melee_01: [.26, .76, 1], melee_02: [.12, .52, 0], melee_03: [.36, .8, 1], melee_05: [.12, .86, 1] },
  seg: { lead: .16, dur: .2, max: 2.6, free: 1.1, reach: 3.6, cone: .9 }, flow: { floor: 1.5, carryMax: 4.8, bleed: .55, beat: 1.1, tail: .25 }, /* flow (build 111): the unarmed set keeps her moving -- floor m/s always, her entry speed up to carryMax, a beat step of `beat` m */ air: { clip: 'flying_kick', dur: .5, v: 11, drop: 2.5, end: .55, max: 8.5, spin: 'hurricane_kick', spinFrom: .12, spinTo: .78, spinDur: .65 }, dmg: { SWORD: 2.2, FISTS: 1 } /* (build 151) the light sword one-cuts a mech */ };
MEL.style = 'SWORD'; try { const v = localStorage.getItem('jax.melee3'); if (v) MEL.style = v; } catch (e) {} // (build 151, his: back to the sword -- a new key, SWORD the default)
const HST = { t: 0 }; // the hit-stop clock (real seconds left)
// THE LIGHT SWORD (build 151, his: "a cooler light sword, powerful and effective, good particles + sounds + a haptic hit reaction"):
//  * hilt: dark grip with gold rings, an emitter guard with two glowing vents; held mid-grip on the katana line (rec.swordQ)
//  * blade: a white-hot tapered core + a PLASMA SHELL (its own shader: fresnel edge, energy bands flowing up it, flicker) + a soft halo
//  * SWING TRAIL: a ribbon between the blade's base and tip over the last frames, fading by age (only while it moves fast)
//  * the HUM: a two-saw drone that swells + bends with the tip's speed; a "VWOOM" on every fast swing
//  * HIT: a spark-sheet burst + a crossed slash flash, longer hit-stop, shake, a crackle -- and a HAPTIC tap (vibrate / the iOS switch trick)
const SABER = { len: 1.05, col: new THREE.Color(1.0, .25, .75), edge: new THREE.Color(.35, .9, 1.6), trailN: 16, trailMin: 7, hum: .045 };
const SWORDM = { k: 1, U: { uT: { value: 0 }, uK: { value: 1 }, uCol: { value: SABER.col }, uEdge: { value: SABER.edge } } };
const swordTip = new THREE.Object3D(), swordMid = new THREE.Object3D(), swordBase = new THREE.Object3D();
{ const hilt = new THREE.MeshStandardMaterial({ color: 0x1d1b24, roughness: .4, metalness: .7 }), gold = new THREE.MeshStandardMaterial({ color: 0xd49a2a, roughness: .35, metalness: .85 });
  const vent = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, .6, 1.8), toneMapped: false });
  const g = []; const add = (m, y) => { m.position.y = y; g.push(m); return m; };
  add(new THREE.Mesh(new THREE.CylinderGeometry(.022, .026, .24, 12), hilt), 0);
  for (const y of [-.08, 0, .08]) add(new THREE.Mesh(new THREE.TorusGeometry(.025, .005, 6, 14), gold), y).rotation.x = Math.PI / 2;
  add(new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .035, 12), gold), -.135);
  add(new THREE.Mesh(new THREE.CylinderGeometry(.034, .026, .06, 12), hilt), .15);
  for (const sx of [-1, 1]) { const v = add(new THREE.Mesh(new THREE.BoxGeometry(.012, .04, .012), vent), .15); v.position.x = sx * .034; }
  const L = SABER.len, y0 = .18;
  const core = add(new THREE.Mesh(new THREE.CylinderGeometry(.006, .011, L, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.6, 3.2), toneMapped: false })), y0 + L / 2);
  const shellM = new THREE.ShaderMaterial({ uniforms: SWORDM.U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: `varying vec3 vN; varying vec3 vV; varying vec2 vU; void main() { vU = uv; vec4 w = modelMatrix * vec4(position, 1.); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uT; uniform float uK; uniform vec3 uCol; uniform vec3 uEdge; varying vec3 vN; varying vec3 vV; varying vec2 vU;
      void main() { float f = abs(dot(normalize(vN), vV)); float body = pow(f, 1.6); float rim = pow(1. - f, 2.);
        float y = vU.y; float bands = .7 + .3 * sin(y * 46. - uT * 18.) * sin(y * 13. + uT * 5.);
        float tipFade = smoothstep(1., .9, y) * smoothstep(0., .04, y);
        vec3 c = uCol * body * bands * 1.6 + uEdge * rim * .9; gl_FragColor = vec4(c * tipFade * uK, 1.); }` });
  add(new THREE.Mesh(new THREE.CylinderGeometry(.022, .03, L, 16, 1, true), shellM), y0 + L / 2);
  const haloM = shellM.clone(); haloM.uniforms = { ...SWORDM.U, uK: { value: .35 } }; SWORDM.haloU = haloM.uniforms;
  add(new THREE.Mesh(new THREE.CylinderGeometry(.05, .065, L * 1.02, 16, 1, true), haloM), y0 + L / 2);
  swordBase.position.y = y0; swordMid.position.y = y0 + L * .55; swordTip.position.y = y0 + L;
  swordParts.add(...g, swordTip, swordMid, swordBase); swordParts.position.y = -.02; swordParts.visible = false; }
// HIS SABER (build 168, models/weapons/saber.glb: "aligned to the weapon joint, it goes on her LEFT arm... only comes out when you swing"):
// the file is built round its own weapon_root_left, so it is mounted the jetpack way -- a root inside HER weapon_root_left bone at the
// inverse of the file joint's rest transform (scale kept), so the two joints coincide. It shows only while a SWORD melee plays; the light
// sword's hit sweep, trail, hum and hit fx follow it (swordTip / swordMid / swordBase move onto its blade: base at the guard, tip at the far end).
const SABERM = { gltf: null, mount: null, root: null };
gltfLoader.load('./models/weapons/saber.glb?v=' + BUILD, g => { SABERM.gltf = g; }, undefined, e => console.warn('saber', e));
function saberMount(rec) {
  if (!SABERM.gltf || !rec || SABERM.mount === rec) return !!SABERM.root;
  let bone = null; rec.scene.traverse(o => { if (o.isBone && /weapon_root_left$/.test(o.name)) bone = o; }); if (!bone) return false;
  if (SABERM.root && SABERM.root.parent) SABERM.root.parent.remove(SABERM.root);
  const sc = skClone(SABERM.gltf.scene); sc.updateMatrixWorld(true); const J = sc.getObjectByName('weapon_root_left'); if (!J) return false;
  sc.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = true; for (const m of [].concat(o.material)) glowPatch(m, { kC: 3, vC: .5, kM: 1.6, vM: .55 }); } });
  rec.scene.updateMatrixWorld(true); const root = new THREE.Group(); root.add(sc);
  const sJ = new THREE.Vector3().setFromMatrixScale(J.matrixWorld), sH = new THREE.Vector3().setFromMatrixScale(bone.matrixWorld);
  root.matrix.makeScale(sJ.x / sH.x, sJ.y / sH.y, sJ.z / sH.z).multiply(J.matrixWorld.clone().invert()); root.matrix.decompose(root.position, root.quaternion, root.scale); bone.add(root);
  // the blade line, measured in the file joint's space: the farthest vertex = the tip, the nearest = the base
  const inv = J.matrixWorld.clone().invert(), tip = new THREE.Vector3(), base = new THREE.Vector3(); let far = -1, near = 1e9; const v = new THREE.Vector3();
  sc.traverse(o => { if (!o.isMesh) return; const pa = o.geometry.attributes.position;
    for (let i = 0; i < pa.count; i += 3) { (o.isSkinnedMesh ? o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld) : v.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld)).applyMatrix4(inv); const d = v.length(); if (d > far) { far = d; tip.copy(v); } if (d < near) { near = d; base.copy(v); } } });
  const along = tip.clone().normalize(); base.copy(along).multiplyScalar(Math.max(near, far * .22)); // the blade starts past the grip
  const T = new THREE.Object3D(); T.position.copy(tip); const M = new THREE.Object3D(); M.position.copy(base).lerp(tip, .55); const Bs = new THREE.Object3D(); Bs.position.copy(base);
  J.add(T, M, Bs); SABERM.pts = { T, M, B: Bs }; SABERM.root = root; SABERM.mount = rec; SABERM.len = far; root.visible = false;
  // (the file's .01 armature lands it 100x small through the joint math): scale the mount so the blade measures SABERM.worldLen m in the world,
  // about her joint (the root's own origin moves with the scale, so it is re-placed to keep the two joints together)
  { root.updateMatrixWorld(true); const jw = J.getWorldPosition(new THREE.Vector3()), tw = T.getWorldPosition(new THREE.Vector3()), d = jw.distanceTo(tw);
    if (d > 1e-5) { const k = (SABERM.worldLen || 1) / d; root.scale.multiplyScalar(k); root.position.multiplyScalar(k); } }
  console.log('[saber] mounted, blade', far.toFixed(2), 'from the joint');
  return true; }
// the swing trail: a ribbon of base/tip samples in WORLD space
// (build 172, his: "the trails are linear point to point, jagged -- curve them"): the ribbon is drawn through a CATMULL-ROM curve of the samples,
// TRAIL.sub rows between each pair, so a swing reads as one smooth arc
const TRAIL = { n: SABER.trailN, sub: 5, pts: [], geo: new THREE.BufferGeometry() };
{ const n = (TRAIL.n - 1) * TRAIL.sub + 1; TRAIL.rows = n; TRAIL.geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 2 * 3), 3).setUsage(THREE.DynamicDrawUsage));
  TRAIL.geo.setAttribute('aA', new THREE.BufferAttribute(new Float32Array(n * 2), 1).setUsage(THREE.DynamicDrawUsage));
  TRAIL.geo.setAttribute('aU', new THREE.BufferAttribute(new Float32Array(n * 2), 1));
  const idx = []; for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } TRAIL.geo.setIndex(idx);
  for (let i = 0; i < n; i++) { TRAIL.geo.attributes.aU.array[i * 2] = 0; TRAIL.geo.attributes.aU.array[i * 2 + 1] = 1; }
  TRAIL.mesh = new THREE.Mesh(TRAIL.geo, new THREE.ShaderMaterial({ uniforms: { uCol: { value: SABER.col }, uEdge: { value: SABER.edge } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide,
    vertexShader: `attribute float aA; attribute float aU; varying float vA; varying float vU; void main() { vA = aA; vU = aU; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform vec3 uCol; uniform vec3 uEdge; varying float vA; varying float vU; void main() { float e = smoothstep(.55, 1., vU); vec3 c = mix(uCol * .9, uEdge * 1.2 + vec3(.6), e * e); gl_FragColor = vec4(c * vA * (.25 + .75 * vU), 1.); }` }));
  TRAIL.mesh.frustumCulled = false; scene.add(TRAIL.mesh); }
// HAPTICS: navigator.vibrate where it exists (Android); on iOS Safari (no vibrate) a hidden SWITCH checkbox toggled through its label gives a tap
const hapLabel = (() => { const l = document.createElement('label'), i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); l.appendChild(i);
  l.style.cssText = 'position:fixed;left:-99px;top:-99px;width:1px;height:1px;opacity:0;pointer-events:none'; document.body.appendChild(l); return l; })();
function haptic(ms = 20) { try { if (navigator.vibrate) navigator.vibrate(ms); else hapLabel.click(); } catch (e) {} }
let saberHum = null; const _sbT = new THREE.Vector3(), _sbB = new THREE.Vector3(), _sbPrev = new THREE.Vector3();
function swordGlow(dt) { const on = pick.visible && swordParts.visible && !selecting;
  SWORDM.k = damp(SWORDM.k, player.mel ? 1.35 : 1, 10, dt); const f = SWORDM.k * (.92 + .08 * Math.sin(clock * 37) * Math.sin(clock * 9.3));
  SWORDM.U.uT.value = clock; SWORDM.U.uK.value = f; if (SWORDM.haloU) SWORDM.haloU.uK.value = .35 * f;
  // tip speed
  const SV = SABERM.root && SABERM.root.visible; const onS = on || SV; // (build 168) his saber drives the trail / hum when it is out
  let sp = 0; if (onS) { (SV ? SABERM.pts.T : swordTip).getWorldPosition(_sbT); (SV ? SABERM.pts.B : swordBase).getWorldPosition(_sbB); sp = SWORDM.had ? _sbT.distanceTo(_sbPrev) / Math.max(dt, 1e-3) : 0; _sbPrev.copy(_sbT); SWORDM.had = true; } else SWORDM.had = false;
  SWORDM.sp = damp(SWORDM.sp || 0, sp, 18, dt);
  // the trail
  const T = TRAIL; if (onS && sp > SABER.trailMin) T.pts.unshift({ t: _sbT.clone(), b: _sbB.clone().lerp(_sbT, .25), age: 0 });
  for (const q of T.pts) q.age += dt; while (T.pts.length > T.n || (T.pts.length && T.pts[T.pts.length - 1].age > .16)) T.pts.pop();
  const P = T.geo.attributes.position.array, A = T.geo.attributes.aA.array;
  { const m = T.pts.length, cr = (a, b, c, d, u, out) => { const u2 = u * u, u3 = u2 * u; // Catmull-Rom (uniform)
      return out.set(.5 * (2 * b.x + (-a.x + c.x) * u + (2 * a.x - 5 * b.x + 4 * c.x - d.x) * u2 + (-a.x + 3 * b.x - 3 * c.x + d.x) * u3),
        .5 * (2 * b.y + (-a.y + c.y) * u + (2 * a.y - 5 * b.y + 4 * c.y - d.y) * u2 + (-a.y + 3 * b.y - 3 * c.y + d.y) * u3),
        .5 * (2 * b.z + (-a.z + c.z) * u + (2 * a.z - 5 * b.z + 4 * c.z - d.z) * u2 + (-a.z + 3 * b.z - 3 * c.z + d.z) * u3)); };
    const pick = i => T.pts[Math.max(0, Math.min(m - 1, i))], _ta = TRAIL._a || (TRAIL._a = new THREE.Vector3()), _tb = TRAIL._b || (TRAIL._b = new THREE.Vector3());
    for (let r = 0; r < T.rows; r++) { const f = r / T.sub, i = Math.floor(f), u = f - i;
      if (m < 2 || i >= m - 1) { A[r * 2] = A[r * 2 + 1] = 0; const q = m ? T.pts[m - 1] : null; // (build 176) unused rows COLLAPSE onto the trail's last point -- parked at the
        if (q) P.set([q.b.x, q.b.y, q.b.z, q.t.x, q.t.y, q.t.z], r * 6); else P.set([_sbB.x, _sbB.y, _sbB.z, _sbT.x, _sbT.y, _sbT.z], r * 6); continue; } // world origin they drew a streak to (0,0,0)
      const p0 = pick(i - 1), p1 = pick(i), p2 = pick(i + 1), p3 = pick(i + 2);
      cr(p0.b, p1.b, p2.b, p3.b, u, _ta); cr(p0.t, p1.t, p2.t, p3.t, u, _tb); P.set([_ta.x, _ta.y, _ta.z, _tb.x, _tb.y, _tb.z], r * 6);
      const age = p1.age + (p2.age - p1.age) * u, a = Math.max(0, 1 - age / .16) * (1 - f / (T.n - 1)); A[r * 2] = A[r * 2 + 1] = a * .9; } }
  T.geo.attributes.position.needsUpdate = T.geo.attributes.aA.needsUpdate = true;
  // sparks shed off a fast blade
  if (onS && sp > 10 && Math.random() < .6) { const u = rand(.3, 1); spark(_sbB.clone().lerp(_sbT, u), new THREE.Vector3(rand(-1, 1), rand(-.5, 1.5), rand(-1, 1)), rand(.2, .35), rand(.12, .22), Math.floor(rand(0, 4)), [1.8, .6, 1.5], { drag: 3 }); }
  // the hum + the swing VWOOM
  if (AC) { if (!saberHum) { const o1 = AC.createOscillator(), o2 = AC.createOscillator(), lp = AC.createBiquadFilter(), g = AC.createGain(); o1.type = 'sawtooth'; o2.type = 'sawtooth'; o1.frequency.value = 88; o2.frequency.value = 90.5;
      lp.type = 'lowpass'; lp.frequency.value = 420; g.gain.value = 0; o1.connect(lp); o2.connect(lp); lp.connect(g); g.connect(OUT()); o1.start(); o2.start(); saberHum = { o1, o2, lp, g }; }
    const t = AC.currentTime, k = clamp(SWORDM.sp / 22, 0, 1);
    saberHum.g.gain.setTargetAtTime(onS ? SABER.hum * (1 + k * 2.2) : 0, t, .05); saberHum.lp.frequency.setTargetAtTime(420 + k * 1400, t, .04);
    saberHum.o1.frequency.setTargetAtTime(88 + k * 34, t, .05); saberHum.o2.frequency.setTargetAtTime(90.5 + k * 36, t, .05);
    if (onS && sp > 16 && !(SWORDM.vw > 0)) { SWORDM.vw = .28; sfxVwoom(k); } }
  SWORDM.vw = (SWORDM.vw || 0) - dt;
}
function sfxVwoom(k) { const t = AC.currentTime, o = AC.createOscillator(), f = AC.createBiquadFilter(), g = AC.createGain(); o.type = 'sawtooth';
  o.frequency.setValueAtTime(140 + k * 60, t); o.frequency.exponentialRampToValueAtTime(70, t + .25); f.type = 'bandpass'; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(300, t + .25); f.Q.value = 2;
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.16, t + .03); g.gain.exponentialRampToValueAtTime(.0001, t + .28); o.connect(f); f.connect(g); g.connect(OUT()); o.start(t); o.stop(t + .3); sfxSet('whoosh', .25, 1.1, 1.3); }
function sfxSaberHit(fin) { if (!AC) return; const t = AC.currentTime, n = AC.createBufferSource(), b = AC.createBuffer(1, AC.sampleRate * .25 | 0, AC.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2.5) * (Math.random() < .08 ? 1 : .45); n.buffer = b;
  const f = AC.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 1200; const g = AC.createGain(); g.gain.value = fin ? .32 : .22; n.connect(f); f.connect(g); g.connect(OUT()); n.start(t);
  const o = AC.createOscillator(), og = AC.createGain(); o.type = 'square'; o.frequency.setValueAtTime(fin ? 220 : 320, t); o.frequency.exponentialRampToValueAtTime(60, t + .18); og.gain.setValueAtTime(.12, t); og.gain.exponentialRampToValueAtTime(.0001, t + .2); o.connect(og); og.connect(OUT()); o.start(t); o.stop(t + .22); }
function saberHitFx(at, dir, fin) { const n = fin ? 30 : 18;
  for (let q = 0; q < n; q++) spark(at, new THREE.Vector3(rand(-1, 1), rand(-.3, 1.2), rand(-1, 1)).normalize().multiplyScalar(rand(4, 11)), rand(.25, .45), rand(.15, .3), q % 3 ? Math.floor(rand(0, 4)) : 8 + Math.floor(rand(0, 4)), q % 2 ? [1.9, .55, 1.5] : [.6, 1.6, 2.2], { drag: 3, rise: -8 });
  for (const s of [1.6, 2.6]) spark(at, new THREE.Vector3(), .16, s * (fin ? 1.4 : 1), 0, [2.4, 1.4, 2.4], { spin: 0, drag: 0 }); // the white-pink slash flash
  for (let q = 0; q < 3; q++) spark(at, dir.clone().multiplyScalar(rand(2, 4)).add(new THREE.Vector3(0, rand(0, 1), 0)), .35, rand(.6, 1), 12 + q, [1.6, .5, 1.4], { drag: 2 }); }
// BEATS: the right hand's speed off the hips through the clip (Korajin strikeSplit / handSpeed): peaks (> .45 of the top, >= .38 s apart) = beats
function melPeaks(rec, name) {
  rec.melPk = rec.melPk || {}; if (rec.melPk[name]) return rec.melPk[name];
  const clip = rec.full && rec.full[name]; if (!clip) return (rec.melPk[name] = [.5]);
  if (!rec.melClone) { rec.melClone = skClone(rec.scene); rec.melMx = new THREE.AnimationMixer(rec.melClone); rec.melLimbs = []; rec.melClone.traverse(o => { if (o.isBone && /RightHand$/.test(o.name)) rec.melHand = o; if (o.isBone && /Hips$/.test(o.name)) rec.melHips = o; if (o.isBone && /(RightHand|LeftHand|RightFoot|LeftFoot)$/.test(o.name)) rec.melLimbs.push(o); }); }
  if (!rec.melHandL) rec.melClone.traverse(o => { if (o.isBone && /LeftHand$/.test(o.name)) rec.melHandL = o; });
  const limbs = !name.startsWith('katana') ? rec.melLimbs : [MIRROR.on ? rec.melHandL : rec.melHand]; // (build 169) the mirrored swings lead with the LEFT hand // (build 111) unarmed: hands AND feet -- a kick's beat is in the foot
  const mx = rec.melMx, a = mx.clipAction(clip); mx.stopAllAction(); a.reset().play(); a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true;
  const dt = 1 / 30, n = Math.max(3, Math.floor(clip.duration / dt)), v = [], hp = new THREE.Vector3(), hh = new THREE.Vector3(); let prev = null;
  for (let i = 0; i <= n; i++) { mx.setTime(i * dt); rec.melClone.updateMatrixWorld(true); rec.melHips.getWorldPosition(hh); const cur = limbs.map(b => b.getWorldPosition(new THREE.Vector3()).sub(hh));
    v.push(prev ? Math.max(...cur.map((c, k) => c.distanceTo(prev[k]) / dt)) : 0); prev = cur; }
  const mxv = Math.max(...v), pk = [];
  for (let i = 1; i < v.length - 1; i++) if (v[i] >= v[i - 1] && v[i] > v[i + 1] && v[i] > mxv * .45) { if (pk.length && (i - pk[pk.length - 1]) * dt < .38) { if (v[i] > v[pk[pk.length - 1]]) pk[pk.length - 1] = i; } else pk.push(i); }
  a.stop(); return (rec.melPk[name] = pk.length ? pk.map(i => i * dt / clip.duration) : [.5]);
}
function melTargets() { const T = []; for (const G of golems) if (G.alive && !(G.drop > 0)) T.push({ p: G.pos, y: G.cy || .8, G }); for (const b of barrels) if (b.alive) T.push({ p: b.pos, y: 0, b }); return T; }
function melLock(h, reach, cone) { const P = player; let best = null, bs = Infinity;
  for (const T of melTargets()) { const dx = T.p.x - P.pos.x, dz = T.p.z - P.pos.z, d = Math.hypot(dx, dz); if (d > reach || d < .05 || Math.abs(T.p.y + T.y - P.pos.y - 1) > 2.5) continue;
    const off = Math.abs(Math.atan2(Math.sin(Math.atan2(dx, dz) - h), Math.cos(Math.atan2(dx, dz) - h))); if (off > cone) continue;
    const sc = d * Math.sin(off) + .55 * d; if (sc < bs) { bs = sc; best = { d, h: Math.atan2(dx, dz) }; } }
  return best; }
function meleeGo(flick, aimNow) {
  const P = player, rec = RECS[charId]; if (!model || !rec || P.kd || P.rollT > 0 || P.slideT > 0) return;
  const fx = flick ? flick.x : 0, fy = flick ? flick.y : 0, key = Math.abs(fx) > Math.abs(fy) ? 'side' : fy < -.2 ? 'down' : 'up';
  if (P.mel) { P.melQ = key; P.melQn = Math.min(MEL.queue, (P.melQn || 0) + 1); return true; }
  const fists = MEL.style === 'FISTS', air = !P.grounded && P.pos.y > .4;
  const cont = (P.melChain || 0) > 0 && (fists || P.melKey === key), ix = cont ? (P.melIx + 1) % (fists ? MEL.fist.length : MEL.links) : 0;
  let clip = air ? (key === 'side' ? MEL.air.spin : MEL.air.clip) : fists ? MEL.fist[ix] : MEL.chains[key][ix % MEL.chains[key].length]; if (!rec.full || !rec.full[clip]) return false;
  const len = rec.full[clip].duration, C = MEL.clip[clip] || {}, pk = melPeaks(rec, clip);
  const dur = air ? (key === 'side' ? MEL.air.spinDur : MEL.air.dur) : C.beat || clamp(len / MEL.rate, MEL.beatMin, MEL.beatMax), at = C.at || (fists ? pk[0] : MEL.at[Math.min(ix, 2)]);
  // heading: where she is aiming / running / facing -- then the magnet
  let h = aimNow && player.aimNow ? P.yaw : wish.lengthSq() > .04 ? Math.atan2(wish.x, wish.z) : P.yaw;
  let tgtP = null; const maxD = C.max || 2.2, L = air ? melLock(h, MEL.air.max + MEL.arrive, .9) : melLock(h, Math.max(maxD, MEL.lock.reach) + MEL.arrive, MEL.lock.cone); if (L) h = L.h;
  const win = fists ? MEL.fistWin[clip] : null, spend = win ? (win[1] - win[0]) * dur : dur * .725 * (L ? MEL.lock.front : 1);
  const want = L ? clamp(L.d - MEL.arrive, 0, Math.max(maxD, MEL.lock.reach)) : win && win[2] ? 3.2 : MEL.free;
  const span0 = air && key === 'side' ? MEL.air.spinFrom : 0, span = air ? (key === 'side' ? MEL.air.spinTo - MEL.air.spinFrom : MEL.air.end) : 1;
  const vAir = Math.max(L ? clamp((L.d - MEL.arrive) / (dur * .725), 0, MEL.maxV) : 0, MEL.air.v);
  P.mel = { clip, len, dur, span0, span, t: 0, u: 0, h, ix, key, at: air ? .35 : at, v: air ? vAir : Math.min(MEL.maxV, want / Math.max(.05, spend)), lock: !!L, win: air ? null : win, pk: air ? [] : pk, segI: 1, segT: 0, segV: 0, hitT: new Map(), last: null, air,
    fin: ix === (fists ? MEL.fist.length : MEL.links) - 1, pow: MEL.power[Math.min(ix, 2)] };
  if (L) { let bd = 1e9; for (const T of melTargets()) { const dd = Math.hypot(T.p.x - P.pos.x, T.p.z - P.pos.z); if (Math.abs(dd - L.d) < bd) { bd = Math.abs(dd - L.d); tgtP = T.p; } } P.mel.tgt = tgtP; }
  P.mel.v0 = Math.max(0, P.vel.x * Math.sin(h) + P.vel.z * Math.cos(h)); if (fists && !air) P.mel.segI = 0; // (build 111) FLOW: her speed in, along the strike
  P.melIx = ix; P.melKey = key; P.melQ = null; P.melQn = 0; P.yaw = h; P.swingT = 9;
  if (!sfxSet('whoosh', .55, .9, 1.1)) sfxWhoosh(); return true;
}
function meleeTick(dt) {
  const P = player; P.melChain = Math.max(0, (P.melChain || 0) - dt); const m = P.mel; if (!m) return;
  m.t += dt; m.u = m.t / m.dur;
  // a LURCH before every later beat: re-aim at the nearest target and close on it
  if (m.segI < m.pk.length && m.u >= m.pk[m.segI] - MEL.seg.lead / m.dur) { const L = melLock(m.h, MEL.seg.reach, MEL.seg.cone); if (L) m.h = L.h;
    const d = L ? clamp(L.d - MEL.arrive, 0, MEL.seg.max) : m.win ? MEL.flow.beat : MEL.seg.free; m.segT = MEL.seg.dur; sfxSet('whoosh', .5, .95, 1.2); m.segV = d / (MEL.seg.dur * (1 - MEL.carry / 2)); m.segI++; }
  if (m.u >= m.at * MEL.from) melSweep(m);
  const cut = P.melQn > 0 && m.u >= Math.min(.95, m.at + MEL.cancel);
  if (m.u >= 1 || cut || P.kd) { P.mel = null; P.melChain = MEL.window; const q = P.melQ; if (q && !P.kd) { P.melQn--; meleeGo(q === 'side' ? { x: 1, y: 0 } : q === 'down' ? { x: 0, y: -1 } : { x: 0, y: 1 }, false); } }
}
function meleeVel(dt) {
  const P = player, m = P.mel; let v = 0;
  if (m.air) { v = m.v; P.vel.y = -MEL.air.drop; }
  else if (m.win) { // (build 111, his: "they stop her momentum... it needs to carry forward and end on forward momentum")
    const [a, b] = m.win, e = .12; if (m.u > a && m.u < b) v = m.v * Math.min(1, (m.u - a) / e, (b - m.u) / e);
    v = Math.max(v, Math.max(MEL.flow.floor, Math.min(m.v0 || 0, MEL.flow.carryMax)) * (1 - MEL.flow.bleed * m.u)); // the momentum she came in with, bleeding a little, never to a stop
    if (m.lock && m.tgt) { const d = Math.hypot(m.tgt.x - P.pos.x, m.tgt.z - P.pos.z); if (d < MEL.arrive) v = Math.min(v, MEL.flow.floor * .4); }
    // (build 112, his: "it shouldn't carry forward at the end unless you're holding forward") the last `tail` of a strike eases to a stop -- unless the stick asks forward
    const fwd = wish.lengthSq() > .04 && (wish.x * Math.sin(m.h) + wish.z * Math.cos(m.h)) / Math.sqrt(wish.lengthSq()) > .5;
    if (!fwd && m.u > 1 - MEL.flow.tail) v *= clamp((1 - m.u) / MEL.flow.tail, 0, 1); } // ...but she never runs THROUGH the one she is hitting
  else { const arr = m.lock ? MEL.lock.front : 1, uu = clamp(m.u / arr, 0, 1); v = uu >= 1 ? 0 : (uu < MEL.carry ? 1 : 1 - (uu - MEL.carry) / (1 - MEL.carry)) * m.v; }
  if (m.segT > 0) { const f = 1 - m.segT / MEL.seg.dur; v = Math.max(v, m.segV * (f < MEL.carry ? 1 : 1 - (f - MEL.carry) / (1 - MEL.carry))); m.segT -= dt; }
  P.vel.x = Math.sin(m.h) * v; P.vel.z = Math.cos(m.h) * v; P.yaw = m.h;
}
// THE HIT: the blade (tip + middle) or her hands / feet sweep as segments since last frame
const _mp = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
function melPoints() { const rec = RECS[charId], out = [];
  if (MEL.style === 'SWORD' && !player.mel.air) { const S = SABERM.root && SABERM.root.visible ? SABERM.pts : null; (S ? S.T : swordTip).getWorldPosition(_mp[0]); (S ? S.M : swordMid).getWorldPosition(_mp[1]); out.push(_mp[0].clone(), _mp[1].clone()); return out; }
  if (!rec.limbs) { rec.limbs = []; rec.scene.traverse(o => { if (o.isBone && /(RightHand|LeftHand|RightFoot|LeftFoot)$/.test(o.name)) rec.limbs.push(o); }); }
  for (const b of rec.limbs) out.push(b.getWorldPosition(new THREE.Vector3())); return out; }
function segDist(p, a, b) { const ab = _t.copy(b).sub(a), l2 = ab.lengthSq(), t = l2 > 1e-8 ? clamp(_k.copy(p).sub(a).dot(ab) / l2, 0, 1) : 0; return _cc.copy(a).addScaledVector(ab, t).distanceTo(p); }
function melSweep(m) {
  const P = player; model.updateMatrixWorld(true); const pts = melPoints(), last = m.last || pts; m.last = pts.map(v => v.clone());
  const sword = MEL.style === 'SWORD', push = new THREE.Vector3(Math.sin(m.h), 0, Math.cos(m.h));
  let hit = 0, cut = 0; const touched = new Set(), at = new THREE.Vector3();
  for (let i = 0; i < pts.length; i++) { const a = last[i], b = pts[i];
    for (const T of melTargets()) { const c = new THREE.Vector3(T.p.x, T.p.y + (T.G ? .8 : .55), T.p.z), id = T.G || T.b;
      if (segDist(c, a, b) > (T.G ? (T.G.r || .6) + .25 : .65)) continue; const lt = m.hitT.get(id); if (lt !== undefined && m.t - lt < MEL.rehit) continue; m.hitT.set(id, m.t);
      if (T.G) hurtGolem(T.G, (MEL.dmg[MEL.style] || 1) * (m.fin ? 1.5 : 1), push.clone().multiplyScalar(m.fin ? 2 : 1), b.clone()); else if (T.b.fuse < 0) T.b.fuse = .35;
      at.copy(c); hit++; }
    { const PR = propAt(b, .15); if (PR && !m.hitT.has(PR)) { m.hitT.set(PR, m.t); hurtProp(PR, 3, push); at.copy(b); hit++; } }
    // the blocks it passes through (the sword cuts; fists knock out a few)
    for (let s = 0; s <= 2; s++) { const q = _k.copy(a).lerp(b, s / 2), R = sword ? .32 : .24;
      for (let ii = Math.floor((q.x - R) / CELL); ii <= Math.floor((q.x + R) / CELL); ii++) for (let jj = Math.max(0, Math.floor((q.y - R) / CELL)); jj <= Math.floor((q.y + R) / CELL); jj++) for (let kk = Math.floor((q.z - R) / CELL); kk <= Math.floor((q.z + R) / CELL); kk++) {
        if (cut >= (sword ? 6 : 2)) break; const cl = cells.get(key(ii, jj, kk)); if (!cl) continue;
        const x = (ii + .5) * CELL, y = (jj + .5) * CELL, z = (kk + .5) * CELL; if (Math.hypot(x - q.x, y - q.y, z - q.z) > R + CELL * .5) continue;
        touched.add(cl.sid); spawnDebris(x, y, z, push.x * rand(2, 5) + rand(-1.5, 1.5), rand(2, 5), push.z * rand(2, 5) + rand(-1.5, 1.5), cl.color, CELL * rand(.3, .55), rand(2, 4), 6, cl.fam); removeCell(cl); cut++; at.set(x, y, z); } } }
  if (touched.size) { collapse(touched); markHit(touched); cellsDirty(); }
  if (hit || cut) {
    const hot = sword ? [0xd8ffff, 0x40e8ff] : [0xffffd0, 0xffa040];
    for (let q = 0; q < (hit ? 12 : 5); q++) puff(at, new THREE.Vector3(rand(-4, 4), rand(1, 5), rand(-4, 4)), rand(.12, .28), .09, .02, hot[0], hot[1], true, 1, 1, -10);
    if (hit && sword) { saberHitFx(at, push, m.fin); sfxSaberHit(m.fin); haptic(m.fin ? 35 : 18); HST.t = Math.max(HST.t, m.fin ? .14 : .09); shake = Math.max(shake, m.fin ? .38 : .22); }
    if (hit) { HST.t = Math.max(HST.t, m.fin ? MEL.finStop : MEL.hitStop); shake = Math.max(shake, m.fin ? .28 : .16); if (!sfxSet('mhit', .6, m.fin ? .75 : .95, m.fin ? .9 : 1.15)) sfxClink();
      sfxSet(sword ? 'clang' : 'ping', sword ? .5 : .25, sword ? .95 : 1.2, sword ? 1.15 : 1.4); }
    else { shake = Math.max(shake, .08); sfxSet('stone', .4, 1, 1.2); if (sword) sfxSet('ping', .22, 1.3, 1.6); }
  }
}

function propAt(p, pad = 0) { for (const R of PROPS) if (R.alive && p.x > R.st.min.x - pad && p.x < R.st.max.x + pad && p.y > R.st.min.y - pad && p.y < R.st.max.y + pad && p.z > R.st.min.z - pad && p.z < R.st.max.z + pad) return R; return null; }
function hurtProp(R, dmg, push) { if (!R.alive) return; R.hp -= dmg; sfxSet('imp_wood', .55, .85, 1.1);
  for (let q = 0; q < 4; q++) puff(R.c.clone(), new THREE.Vector3(rand(-2, 2), rand(1, 3), rand(-2, 2)), rand(.3, .5), .1, .25, 0xd8b98a, 0x8a6a40, false, .6, 2);
  R.g.rotation.z = rand(-.06, .06); setTimeout(() => { if (R.alive) R.g.rotation.z = 0; }, 90);
  if (R.hp <= 0) smashProp(R, push); }
function smashProp(R, push) {
  if (!R.alive) return; R.alive = false; R.g.visible = false; const i = STATIC.indexOf(R.st); if (i >= 0) STATIC.splice(i, 1);
  const s = R.st.max.clone().sub(R.st.min), pv = push ? push.clone().setY(0) : new THREE.Vector3();
  for (let q = 0; q < (R.id === 'crates' ? 22 : 14); q++) spawnDebris(R.st.min.x + Math.random() * s.x, R.st.min.y + Math.random() * s.y, R.st.min.z + Math.random() * s.z,
    pv.x * 2 + rand(-4, 4), rand(3, 8), pv.z * 2 + rand(-4, 4), pickOf(Math.random, R.id === 'tank' ? [0xa0204c, 0x7a1438, 0xd08a2a, 0x3a3a44] : [0x9a6a38, 0xb07c44, 0x7a5228, 0xc49056]), rand(.08, .22), rand(2.5, 4.5), 12);
  if (R.id === 'tank') { explode(R.c.clone(), 2.8, 1.2, 1, false, 'plasma'); sfxSet('clang', .7, .7, .85); } // (build 155) a tank goes up in a plasma blast
  for (let q = 0; q < 6; q++) puff(R.c.clone(), new THREE.Vector3(rand(-3, 3), rand(.5, 3), rand(-3, 3)), rand(.6, 1), .3, 1.1, 0xd8c4a0, 0x8a7a5a, false, .5, 2);
  sfxSet('imp_wood', .8, .7, .85); sfxSet('stone', .4, .8, 1); shake = Math.max(shake, .1);
  // THE LOOT: a power orb pops out and hovers -- walk into it
  const kind = pickOf(Math.random, ['plasma', 'cluster', 'vortex', 'plasma', 'cluster']), g = makeOrb(kind); g.position.copy(R.c).setY(R.st.min.y + .9); scene.add(g);
  ORBS.push({ g, kind, t: -1, drop: 1 }); sfxSet('pop', .5, 1, 1.2);
  setTimeout(() => { if (!selecting) { R.alive = true; R.hp = R.id === 'crates' ? 3 : 2; R.g.visible = true; STATIC.push(R.st); } }, 45000); // it comes back in a while
}

// ---------------------------------------------------------------- the jetpack power-up
const JET = { fuel: 0, max: 5, thrust: 40, cap: 8.5, on: false };
const fuelEl = document.getElementById('fuel'), fuelIn = fuelEl.firstElementChild;
function jetModel() {
  const g = new THREE.Group();
  const shell = new THREE.MeshStandardMaterial({ color: 0x5c6340, roughness: .6, metalness: .4 });
  const steel = new THREE.MeshStandardMaterial({ color: 0x8c9196, roughness: .35, metalness: .8 });
  for (const x of [-.11, .11]) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(.085, .085, .46, 12), shell); t.position.set(x, 0, 0);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(.085, 12, 6, 0, 6.3, 0, 1.6), shell); cap.position.set(x, .23, 0);
    const noz = new THREE.Mesh(new THREE.CylinderGeometry(.05, .075, .12, 10, 1, true), steel); noz.position.set(x, -.29, 0);
    g.add(t, cap, noz);
  }
  const strap = new THREE.Mesh(new THREE.BoxGeometry(.34, .06, .05), steel); strap.position.set(0, .08, .07); g.add(strap);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
const backJet = jetModel(); backJet.visible = false; scene.add(backJet);
// HIS JETPACK (build 128, models/jetpack.glb: rigged on its own mixamorig_Spine2 -> attach -> main -> main_jet_l/r -> wing_l/r, a Disc on `main`; "align
// its Spine2 to her Spine2 and it fits"): mounted INSIDE her Spine2 bone at the inverse of its own Spine2's rest transform, so the two Spine2s coincide and it
// rides her torso. It FLEXES, subtly (hard surface): the wings fold at rest and spread + flutter while the jet fires; both main jets tilt up moving forward and
// split opposite in a turn; the Disc spins; the green glows + pulses (harder on thrust); the flame comes out of the main jets' tips.
// build 131 (his: "take the animation off the jetpack, it animates weird"): the bones stay at rest -- no wing / jet / disc motion. It keeps
// its GLOW (the green band), breathing gently and brighter while it fires. The level PICKUPS now use his model too (chunk pickups were still
// built from the old procedural one) with a stronger glow of their own (`pickK`) so they read from across the level.
const JETPK = { gltf: null, root: null, glowK: 3.6, pickK: 6, pulse: { value: 1 }, pickPulse: { value: 1 }, k: 0, mount: null, pickMats: new Map() };
gltfLoader.load('./models/jetpack.glb?v=' + BUILD, g => { JETPK.gltf = g;
  for (const J of jetPickups) jetPickupModel(J.m); }, undefined, e => console.warn('jetpack', e));
const _jetPatched = new WeakSet();
function jetGlow(root) { root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; for (const m of [].concat(o.material)) if (!_jetPatched.has(m)) { _jetPatched.add(m); glowPatch(m, { kC: JETPK.glowK, vC: .5, pulse: JETPK.pulse }); } } }); }
function jetPickupModel(m) { // swap a pickup's stand-in for his model, on its own brighter-glowing material copies
  const c = skClone(JETPK.gltf.scene);
  c.traverse(o => { if (!o.isMesh) return; o.frustumCulled = false; o.material = [].concat(o.material).map(mt => { let q = JETPK.pickMats.get(mt);
    if (!q) { q = mt.clone(); glowPatch(q, { kC: JETPK.pickK, vC: .5, pulse: JETPK.pickPulse }); JETPK.pickMats.set(mt, q); } return q; }); if (o.material.length === 1) o.material = o.material[0]; });
  c.scale.setScalar(1.25); m.clear(); m.add(c); }
function jetMount(rec) { // (re)mount on the current character's Spine2
  if (!JETPK.gltf || !rec || !rec.spine2 || JETPK.mount === rec) return; if (JETPK.root) JETPK.root.parent && JETPK.root.parent.remove(JETPK.root);
  const sc = skClone(JETPK.gltf.scene); jetGlow(sc); sc.updateMatrixWorld(true); const sp = sc.getObjectByName('mixamorig_Spine2');
  const root = new THREE.Group(); root.add(sc); rec.spine2.updateWorldMatrix(true, false);
  /* the jet's Spine2 lands on hers, keeping the jet file's own scale (its Armature is .01, bones in cm): local = S(sJet / sHer) * inverse(jetSpine2) */
  const sJ = new THREE.Vector3().setFromMatrixScale(sp.matrixWorld), sH = new THREE.Vector3().setFromMatrixScale(rec.spine2.matrixWorld);
  root.matrix.makeScale(sJ.x / sH.x, sJ.y / sH.y, sJ.z / sH.z).multiply(sp.matrixWorld.clone().invert()); root.matrix.decompose(root.position, root.quaternion, root.scale); rec.spine2.add(root);
  const b = n => sc.getObjectByName(n), B = { wing_l: b('wing_l'), wing_r: b('wing_r'), main_jet_l: b('main_jet_l'), main_jet_r: b('main_jet_r'), main: b('main'), tipL: b('Joint_3'), tipR: b('Joint_3_1'), disc: b('Disc') };
  B.rest = {}; for (const k of ['wing_l', 'wing_r', 'main_jet_l', 'main_jet_r']) if (B[k]) B.rest[k] = B[k].quaternion.clone();
  if (B.disc) { B.disc.geometry ? 0 : 0; let ax = new THREE.Vector3(0, 0, 1); const m = B.disc.isMesh ? B.disc : B.disc.children.find(c => c.isMesh); if (m) { m.geometry.computeBoundingBox(); const s3 = m.geometry.boundingBox.getSize(new THREE.Vector3()); ax = s3.x < s3.y && s3.x < s3.z ? new THREE.Vector3(1, 0, 0) : s3.y < s3.z ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(0, 0, 1); } B.discAx = ax; B.discQ = B.disc.quaternion.clone(); }
  JETPK.root = root; JETPK.B = B; JETPK.mount = rec; root.visible = false;
}
const _jq = new THREE.Quaternion(), _jx = new THREE.Vector3(1, 0, 0);
function jetFlex(dt, has) {
  const P = player, rec = RECS[charId]; jetMount(rec); if (!JETPK.root) return false;
  JETPK.root.visible = has && !selecting; if (!JETPK.root.visible) return true;
  const on = JET.on ? 1 : 0; JETPK.k = damp(JETPK.k, on, 6, dt); const k = JETPK.k;
  JETPK.pulse.value = .8 + .2 * Math.sin(clock * 2.2) + k * .9;
  return true;
}
const jetPickups = [];
const padMat = new THREE.MeshBasicMaterial({ color: 0x66e0ff, transparent: true, opacity: .55, side: THREE.DoubleSide, depthWrite: false });
function addJetPickup(x, z) {
  const y = groundUnder(x, z, 50);
  const m = jetModel(); if (JETPK.gltf) jetPickupModel(m); m.position.set(x, y + 1.1, z); m.scale.setScalar(1.4); scene.add(m);
  const ring = new THREE.Mesh(new THREE.RingGeometry(.55, .7, 32), padMat); ring.rotation.x = -Math.PI / 2; ring.position.set(x, y + .04, z); scene.add(ring);
  const J = { m, ring, y, t: 0, taken: -1 }; jetPickups.push(J); if (CUR) CUR.pickups.push(J);
}
for (const [x, z] of [[3, -2], [-14, 27], [20, 0], [24, 26]]) addJetPickup(x, z);
function updateJet(dt) {
  const P = player; JETPK.pickPulse.value = .85 + .3 * Math.sin(clock * 2.6);
  for (const J of jetPickups) {
    J.t += dt;
    if (J.taken >= 0) { J.taken -= dt; if (J.taken < 0) { J.m.visible = J.ring.visible = true; } continue; }
    J.m.rotation.y += dt * 1.6; J.m.position.y = J.y + 1.1 + Math.sin(J.t * 2.4) * .12;
    if (Math.hypot(P.pos.x - J.m.position.x, P.pos.z - J.m.position.z) < 1.1 && Math.abs(P.pos.y + .9 - J.m.position.y) < 1.4) {
      JET.fuel = JET.max; J.taken = 20; J.m.visible = J.ring.visible = false; sfxPickup();
      for (let i = 0; i < 14; i++) puff(J.m.position, new THREE.Vector3(rand(-3, 3), rand(0, 4), rand(-3, 3)), .5, .25, .05, 0xc8f4ff, 0x40a0ff, true, 1, 2);
    }
  }
  const has = JET.fuel > 0;
  fuelEl.style.display = has ? '' : 'none';
  fuelIn.style.width = (100 * JET.fuel / JET.max).toFixed(1) + '%';
  fuelEl.classList.toggle('low', JET.fuel < 1.2);
  fuelEl.classList.toggle('on', JET.on);
  // the pack rides on his back (the back RPG is gone, so it is free)
  const newPack = jetFlex(dt, has);
  backJet.visible = has && !!spine2 && !newPack;
  if (backJet.visible) {
    spine2.getWorldPosition(_v); const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw);
    backJet.position.set(_v.x - fx * .2, _v.y - .05, _v.z - fz * .2); backJet.rotation.set(0, P.yaw, 0);
  }
}
const _noz = new THREE.Vector3();
// THE JETPACK (build 174, his: "a flipbook for the jetpack + a noise, it's hard like"): each nozzle shoots the FIRE FLIPBOOK (textures/
// fire_sheet.webp, the barrels' flame -- flameAdd) in green-cyan, a white-hot core + sparks; and a ROAR: filtered noise + a low saw growl,
// swelling while it fires, with a whoosh on ignition.
let jetSnd = null;
function jetSound(on, dt) { if (!AC) return;
  if (!jetSnd) { const n = AC.createBufferSource(), b = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate), d = b.getChannelData(0); let br = 0;
    for (let i = 0; i < d.length; i++) { br = br * .97 + (Math.random() * 2 - 1) * .3; d[i] = br; } n.buffer = b; n.loop = true;
    const bp = AC.createBiquadFilter(); bp.type = 'lowpass'; bp.frequency.value = 700; const o = AC.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 52; const og = AC.createGain(); og.gain.value = .12;
    const g = AC.createGain(); g.gain.value = 0; n.connect(bp); bp.connect(g); o.connect(og); og.connect(g); g.connect(OUT()); n.start(); o.start(); jetSnd = { g, bp, o }; }
  const t = AC.currentTime; jetSnd.g.gain.setTargetAtTime(on ? .55 : 0, t, on ? .04 : .12); jetSnd.bp.frequency.setTargetAtTime(on ? 1100 + Math.random() * 300 : 500, t, .05); jetSnd.o.frequency.setTargetAtTime(on ? 58 + Math.random() * 6 : 40, t, .05);
  if (on && !jetSnd.was) sfxSet('whoosh', .5, .7, .8); jetSnd.was = on; }
function jetFlame(dt) {
  if (JETPK.root && JETPK.root.visible && JETPK.B.tipL) { for (const [j, t] of [[JETPK.B.main_jet_l, JETPK.B.tipL], [JETPK.B.main_jet_r, JETPK.B.tipR]]) { if (!t) continue;
      t.getWorldPosition(_noz); const d = _noz.clone().sub(j.getWorldPosition(new THREE.Vector3())).normalize();
      puff(_noz, d.clone().multiplyScalar(rand(5, 8)).add(new THREE.Vector3(rand(-.4, .4), 0, rand(-.4, .4))), rand(.1, .16), .14, .03, 0xffffff, 0x80ffd0, true, 1, 3); // the white-hot core
      { const q = _noz.clone().addScaledVector(d, .12); fireEmit(q.x, q.y, q.z, .45, d.clone().multiplyScalar(rand(4, 7))); } // the flipbook flame
      if (Math.random() < .4) spark(_noz, d.clone().multiplyScalar(rand(4, 8)).add(new THREE.Vector3(rand(-1, 1), 0, rand(-1, 1))), rand(.2, .35), rand(.1, .18), Math.floor(rand(0, 4)), [.6, 1.9, 1.2], { drag: 2 });
      if (Math.random() < .35) puff(_noz, d.clone().multiplyScalar(rand(2, 4)), rand(.6, 1), .2, .8, 0xcfc8be, 0x8a857e, false, .45, 2, .8); } return; }
  if (!backJet.visible) return;
  for (const x of [-.11, .11]) {
    _noz.set(x, -.36, 0); backJet.localToWorld(_noz);
    puff(_noz, new THREE.Vector3(rand(-.4, .4), -rand(5, 8), rand(-.4, .4)), rand(.12, .22), .2, .05, 0xfff2b0, 0xff5a10, true, 1, 3);
    if (Math.random() < .35) puff(_noz, new THREE.Vector3(rand(-.6, .6), -rand(2, 4), rand(-.6, .6)), rand(.6, 1), .2, .8, 0xcfc8be, 0x8a857e, false, .45, 2, .8);
  }
}

// the launcher in the hand: its +Z (the tube) along weapon_root_right's +Y (forward out of the fist)
const HANDK = { rate: 14, q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0)) };
const handBone = () => (charId && RECS[charId] && RECS[charId].wR) || B.RightHand || null;

// ---------------------------------------------------------------- the RPG hold: two-bone IK on top of the rifle clips
// The rifle clips hold a rifle across the chest; an RPG sits ON the right shoulder: the right hand on the rear pistol grip,
// elbow tucked down under the tube; the left arm reaching forward to cradle the front. Grips are in launcher space (z = along the tube).
// the grips sit close enough that both elbows BEND (~90 deg): upper arm out ~45 deg, forearm back in, hand straight ahead of the shoulder
const RPG = { out: .17, up: .13, fwd: .05, gripR: new THREE.Vector3(0, -.14, .02), gripL: new THREE.Vector3(.02, -.1, .3),
  restPitch: 35 * Math.PI / 180, restSlide: .12, restSplay: .5 }; // splay: at rest the nose also swings OUT to his right (his photo) // AT REST (his reference: the RPG shouldered, nose ~35 deg up, right hand on the grip
// in front of the shoulder, left arm hanging free at his side)
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _cc = new THREE.Vector3(), _t = new THREE.Vector3(), _k = new THREE.Vector3(), _pq = new THREE.Quaternion(), _wq = new THREE.Quaternion();
function swingBone(bone, from, to) { // rotate `bone` in WORLD space by the swing that takes direction `from` onto `to`
  _dq.setFromUnitVectors(from.clone().normalize(), to.clone().normalize());
  bone.getWorldQuaternion(_wq); bone.parent.getWorldQuaternion(_pq);
  bone.quaternion.copy(_pq.invert().multiply(_dq.multiply(_wq)));
  bone.updateMatrixWorld(true);
}
function ik2(upper, lower, hand, target, pole) {
  upper.getWorldPosition(_a); lower.getWorldPosition(_b); hand.getWorldPosition(_cc);
  const la = _a.distanceTo(_b), lb = _b.distanceTo(_cc);
  _t.copy(target).sub(_a); const d = clamp(_t.length(), .05, (la + lb) * .999); const n = _t.normalize();
  const x = (la * la - lb * lb + d * d) / (2 * d), h = Math.sqrt(Math.max(0, la * la - x * x));
  const pl = pole.clone().addScaledVector(n, -pole.dot(n)).normalize();
  _k.copy(_a).addScaledVector(n, x).addScaledVector(pl, h);
  swingBone(upper, _b.clone().sub(_a), _k.clone().sub(_a));
  lower.getWorldPosition(_b); hand.getWorldPosition(_cc);
  swingBone(lower, _cc.clone().sub(_b), _a.clone().addScaledVector(n, d).sub(_b));
}
function rpgHold(right, fwd) {
  if (!B.RightArm || !B.LeftArm) return;
  launcher.updateMatrixWorld(true);
  const down = new THREE.Vector3(0, -1, 0);
  // right elbow: down and a little out and back -- the arm wraps under the tube to the grip
  // elbow poles point OUT to the side (a little down, a little back), never forward or straight down
  ik2(B.RightArm, B.RightForeArm, B.RightHand, RPG.gripR.clone().applyMatrix4(launcher.matrixWorld), right.clone().addScaledVector(down, .4).addScaledVector(fwd, -.2));
  // left elbow: down and out to his left -- the hand reaches across to the front of the tube
  // left hand: on the front of the tube when aiming, hanging relaxed at his left side at rest
  const onTube = RPG.gripL.clone().applyMatrix4(launcher.matrixWorld);
  B.LeftArm.getWorldPosition(_a);
  const atSide = _a.clone().addScaledVector(down, .56).addScaledVector(right, -.07).addScaledVector(fwd, .04);
  ik2(B.LeftArm, B.LeftForeArm, B.LeftHand, onTube.lerp(atSide, player.restUp), right.clone().multiplyScalar(-(1 - player.restUp)).addScaledVector(down, .45 + .55 * player.restUp).addScaledVector(fwd, -.2 - .3 * player.restUp));
}

// ---------------------------------------------------------------- THE PISTOL (his, build 50: the starting gun; it sits in a mount on her thigh and she
// pulls it off her leg). Her pistol pack drives the upper body (PISMAP); a swap to or from it is a REACH DOWN to the holster -- two-bone IK
// on the right arm, out and back to the thigh and up again over the swap's ~.6 s, the gun changing hands at the bottom.
const HOLSTER = { down: .3, out: .045, fwd: -.01 }; // at her thigh strap
const PISTOL = { fwd: new THREE.Vector3(0, 0, 1), glb: false, cd: .15, speed: 70, life: .6, dmg: 1, assist: 6 * Math.PI / 180, range: 30, assistR: 60, // (build 93, his: far away the shots and rockets went over the barrels -- the vertical assist stopped at 30 m)
  muzzle: new THREE.Vector3(0, .055, .2),
  grip: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-1, 0, 0))) };
const pistol = new THREE.Group(); // local: barrel along +Z, the grip down -Y, centred on the fist
{
  const body = new THREE.MeshStandardMaterial({ color: 0x2a2833, roughness: .45, metalness: .5 });
  const trim = new THREE.MeshStandardMaterial({ color: 0x8a5a9a, roughness: .5, metalness: .4 });
  const neon = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0x6effd2, emissiveIntensity: 2.2 });
  const box = (w, h, d, m, x, y, z, rx = 0) => { const o = new THREE.Mesh(bevTag(new THREE.BoxGeometry(w, h, d)), m); o.position.set(x, y, z); o.rotation.x = rx; pistol.add(o); return o; };
  box(.034, .042, .21, body, 0, .055, .075);           // the slide
  box(.028, .02, .07, trim, 0, .03, .12);              // under-rail
  box(.03, .095, .042, body, 0, -.005, -.005, .26);    // the grip, raked back
  box(.006, .03, .05, neon, .018, .058, .08);          // neon strips down both sides of the slide
  box(.006, .03, .05, neon, -.018, .058, .08);
  box(.02, .02, .012, neon, 0, .055, .182);            // the muzzle glow
  box(.004, .03, .034, trim, 0, .015, .045);           // trigger guard
  pistol.traverse(o => { if (o.isMesh) o.castShadow = true; });
}
// HIS GUNS (build 56, from his Cinema 4D file: tools/split_guns.mjs -> models/guns/*.glb): each sits in weapon_root_right's frame, barrel
// along the joint's -X, grip at its origin. They arrive untextured: one shared gun-metal material until he paints them.
// his texture (textures/weapons_sete_01_2k.png -> weapons_01.webp at 1K): ONE map for all four guns; glTF UVs, so no flip
const gunTex = new THREE.TextureLoader().load('./textures/weapons_01.webp?v=' + BUILD); gunTex.flipY = false; gunTex.colorSpace = THREE.SRGBColorSpace; gunTex.anisotropy = 4;
const gunMat = new THREE.MeshStandardMaterial({ map: gunTex, roughness: .55, metalness: .25 });
glowPatch(gunMat, { kC: 2.4, vC: .62, kM: 2.0, vM: .86 }); // the painted light strips / lenses glow
function gunModel(name, ok) { gltfLoader.load('./models/guns/' + name + '.glb?v=' + BUILD, g => { g.scene.traverse(o => { if (o.isMesh) { o.material = gunMat; o.castShadow = true; } }); ok(g.scene); }); }
gunModel('pistol', sc => {
  for (const c of [...pistol.children]) if (c !== muzzleFlash) pistol.remove(c);
  pistol.add(sc); PISTOL.glb = true; PISTOL.fwd.set(-1, 0, 0); PISTOL.muzzle.set(-.245, .09, 0);
  muzzleFlash.position.set(-.3, .09, 0); muzzleFlash.rotation.set(0, -Math.PI / 2, 0); pisHome = null; // re-seat it in hand / holster
});
gunModel('rpg', sc => { // into the launcher's frame (tube +Z, the grip at RPG.gripR): a quarter turn about Y takes the joint's -X onto +Z
  for (const c of [...launcher.children]) if (c !== gunLight) launcher.remove(c);
  const w = new THREE.Group(); w.add(sc); w.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2); w.position.copy(RPG.gripR); launcher.add(w);
  HANDK.q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2); // in his hand it sits exactly as he placed it on the joint
});
// THE MUZZLE POINTS WHERE THE SHOTS GO (his, build 51: running, she aimed 45 deg left while the shots went straight): after the pose, measure
// the held gun's barrel (his guns: weapon_root_right's -X) and turn the chest (spine2) back by the heading error, smoothed. Pistol in hand,
// or his RPG pose; runs before the launcher is placed so the tube follows the hand.
function aimChest() {
  const P = player, wr = handBone(), dt = P.dtLast || .016;
  const on = (P.holdUp || P.downT > 0) && spine2 && wr && !(P.swapT < SWAP.half * 2) && ((weapon() === 'pistol' && PISTOL.glb && !pick.visible) || P.posedRpg || (isLong() && P.posed && !pick.visible));
  if (!on) { P.aimFix = damp(P.aimFix || 0, 0, 8, dt); P.downK = 0; return; }
  model.updateMatrixWorld(true); wr.getWorldQuaternion(_wq); _a.set(-1, 0, 0).applyQuaternion(_wq);
  const h = Math.atan2(_a.x, _a.z), err = Math.atan2(Math.sin(h - P.yaw), Math.cos(h - P.yaw));
  P.aimFix = damp(P.aimFix || 0, clamp(err, -1.4, 1.4), 14, dt); if (!isFinite(P.aimFix)) P.aimFix = 0;
  _dq.setFromAxisAngle(_up, -P.aimFix); spine2.getWorldQuaternion(_wq); spine2.parent.getWorldQuaternion(_pq);
  spine2.quaternion.copy(_pq.invert().multiply(_dq.multiply(_wq))); spine2.updateMatrixWorld(true);
  aimDown(wr, dt);
}
// THE DOWN SHOT BENDS HER OVER (his, build 59: "bend her down at the three spine joints so she aims the RPG straight down"): measure the
// held gun's barrel after the pose and pitch Spine / Spine1 / Spine2 a third each about her right axis until it points straight down
function aimDown(wr, dt) {
  const P = player, rec = RECS[charId];
  P.downK = damp(P.downK || 0, P.downT > 0 && !P.grounded ? 1 : 0, P.downT > 0 ? 22 : 9, dt);
  if (P.downK < .01 || !rec || !rec.spine || !rec.spine1) return;
  wr.getWorldQuaternion(_wq); _a.set(-1, 0, 0).applyQuaternion(_wq);
  const el = Math.asin(clamp(_a.y, -1, 1)), dlt = (-Math.PI / 2 - el) * P.downK;
  const ax = new THREE.Vector3(-Math.cos(P.yaw), 0, Math.sin(P.yaw)); // her right
  for (const b of [rec.spine, rec.spine1, spine2]) { _dq.setFromAxisAngle(ax, dlt / 3); b.getWorldQuaternion(_wq); b.parent.getWorldQuaternion(_pq);
    b.quaternion.copy(_pq.invert().multiply(_dq.multiply(_wq))); b.updateMatrixWorld(true); }
}
// THE BULLET GUNS (his, build 58): per gun the rate, damage, speed, spread and sound. The rifles are his models in his rifle stance
// (pose_rifle, the same for both), drawn over the shoulder like the RPG, held as he aligned them on weapon_root_right.
const GUNS = {
  pistol: { cd: .15, dmg: 1, speed: 70, spread: 0, snd: 'shot', vol: .55, kick: .35 },
  rifle: { cd: .34, dmg: 2, speed: 95, spread: 0, snd: 'rifle', vol: .6, kick: .6 },
  rifle_auto: { cd: .085, dmg: .5, speed: 85, spread: .035, snd: 'auto', vol: .42, kick: .25 },
};
const longGun = new THREE.Group(); longGun.visible = false; const LONG = {};
// the auto rifle came out of his file a quarter turn off the joint (barrel along +Z where the others run along -X): turned back here
const LONGFIX = { rifle: 0, rifle_auto: -Math.PI / 2 };
for (const n of ['rifle', 'rifle_auto']) gunModel(n, sc => {
  const w = new THREE.Group(); w.add(sc); w.rotation.y = LONGFIX[n]; w.updateMatrixWorld(true);
  const bx = new THREE.Box3().setFromObject(w); w.visible = false; longGun.add(w);
  LONG[n] = { obj: w, muzzle: new THREE.Vector3(bx.min.x, THREE.MathUtils.lerp(bx.min.y, bx.max.y, .55), (bx.min.z + bx.max.z) / 2) };
});
// THE GUN LIGHT (his, build 70: "spotlights on the guns that shine forward, like police lights"): one spot light made at boot (never added
// later -- a new light recompiles every shader), carried on whichever gun is out, plus a faint additive BEAM cone so the light reads in
// the air. THE LASER (rifle): a glowing core + halo from the muzzle to the first thing it touches, a hot pulsing dot where it lands.
const GLIGHT = { I: 14, dist: 16, angle: .32, cone: 7, laser: 40, laserCol: 0xff2a55 };
const gunSpot = new THREE.SpotLight(0xdff4ff, 0, GLIGHT.dist, GLIGHT.angle, .55, 1.4); gunSpot.castShadow = false; scene.add(gunSpot, gunSpot.target);
const beamMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide,
  uniforms: { uC: { value: new THREE.Color(0xbfe8ff) }, uA: { value: .13 } },
  vertexShader: 'varying float vL; varying vec3 vN, vV; void main(){ vL = position.z; vec4 mv = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
  fragmentShader: 'uniform vec3 uC; uniform float uA; varying float vL; varying vec3 vN, vV; void main(){ float l = clamp(vL, 0., 1.); float edge = pow(abs(dot(vN, vV)), 1.5); gl_FragColor = vec4(uC, uA * (1. - l) * (1. - l) * edge * smoothstep(0., .06, l)); }' });
const beamGeo = new THREE.ConeGeometry(Math.tan(GLIGHT.angle), 1, 24, 1, true); beamGeo.rotateX(-Math.PI / 2); beamGeo.translate(0, 0, .5); // apex at 0, along +Z, length 1 (z 0..1)
const beam = new THREE.Mesh(beamGeo, beamMat); beam.frustumCulled = false; beam.visible = false; beam.renderOrder = 7; scene.add(beam);
const laserCore = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 6, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(GLIGHT.laserCol).multiplyScalar(3), transparent: true, opacity: .95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
const laserHalo = new THREE.Mesh(laserCore.geometry, new THREE.MeshBasicMaterial({ color: new THREE.Color(GLIGHT.laserCol), transparent: true, opacity: .22, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
const dotTex = canvasTex(64, 64, (g, w, h) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.2, 'rgba(255,120,150,.9)'); gr.addColorStop(1, 'rgba(255,40,80,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
const laserDot = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex, color: new THREE.Color(2.2, 1.4, 1.6), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
for (const m of [laserCore, laserHalo, laserDot]) { m.visible = false; m.frustumCulled = false; scene.add(m); }
const _gp = new THREE.Vector3(), _gd = new THREE.Vector3(), _lp = new THREE.Vector3();
function laserTouch(p) { // the first thing a laser point is inside: blocks, solid boxes, golems, barrels, the ground (no side effects)
  if (p.y <= 0 || cellAt(p.x, p.y, p.z)) return true;
  for (const b of STATIC) if (p.x > b.min.x && p.x < b.max.x && p.y > b.min.y && p.y < b.max.y && p.z > b.min.z && p.z < b.max.z) return true;
  for (const G of golems) if (G.alive && Math.hypot(p.x - G.pos.x, p.z - G.pos.z) < (G.r || .5) && p.y > G.pos.y && p.y < G.pos.y + (G.h || 1.5)) return true;
  for (const b of barrels) if (b.alive && Math.hypot(p.x - b.pos.x, p.z - b.pos.z) < .45 && Math.abs(p.y - b.pos.y) < .6) return true;
  return false;
}
// HER HEADLAMPS (his, build 73: "two tiny lights on either side of her head, like a submarine... the light flashing around with the gun is
// annoying"): two small glowing lenses beside her head with faint beams, and the ONE spot light between them, aimed where she faces and
// a little down -- its heading smoothed so it sweeps, never snaps. The gun no longer carries a light; the rifle keeps its laser.
const HLAMP = { side: .105, up: .035, fwd: .06, pitch: .26, turn: 7, I: 16, cone: 5.5 };
const lampLensMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xe6f6ff).multiplyScalar(3), toneMapped: false });
const lampHouseMat = new THREE.MeshStandardMaterial({ color: 0x2a2833, roughness: .45, metalness: .6 });
const HLAMPS = [-1, 1].map(() => { const g = new THREE.Group();
  const house = new THREE.Mesh(new THREE.CylinderGeometry(.022, .026, .035, 12), lampHouseMat); house.rotation.x = Math.PI / 2;
  const lens = new THREE.Mesh(new THREE.CircleGeometry(.018, 12), lampLensMat); lens.position.z = .018;
  const cone = new THREE.Mesh(beamGeo, beamMat); cone.scale.set(.5, .5, HLAMP.cone); cone.renderOrder = 7; cone.frustumCulled = false;
  g.add(house, lens, cone); g.visible = false; scene.add(g); return g; });
let headBone = null, headModel = null, lampYaw = null;
function headLamps(dt) {
  const P = player; if (!model || selecting) { for (const g of HLAMPS) g.visible = false; gunSpot.intensity = 0; return; }
  if (!headBone || headModel !== model) { headBone = null; headModel = model; model.traverse(o => { if (o.isBone && /Head$/.test(o.name)) headBone = o; }); if (!headBone) return; }
  model.updateMatrixWorld(true); headBone.getWorldPosition(_gp);
  lampYaw = lampYaw == null ? P.yaw : lampYaw + Math.atan2(Math.sin(P.yaw - lampYaw), Math.cos(P.yaw - lampYaw)) * (1 - Math.exp(-HLAMP.turn * dt));
  const fx = Math.sin(lampYaw), fz = Math.cos(lampYaw), rx = -fz, rz = fx, cp = Math.cos(HLAMP.pitch), sp = Math.sin(HLAMP.pitch);
  _gd.set(fx * cp, -sp, fz * cp);
  HLAMPS.forEach((g, i) => { const s = i ? 1 : -1; g.visible = true;
    g.position.set(_gp.x + rx * HLAMP.side * s + fx * HLAMP.fwd, _gp.y + HLAMP.up, _gp.z + rz * HLAMP.side * s + fz * HLAMP.fwd); g.lookAt(_lp.copy(g.position).add(_gd)); });
  gunSpot.intensity = HLAMP.I; gunSpot.position.set(_gp.x + fx * HLAMP.fwd, _gp.y + HLAMP.up, _gp.z + fz * HLAMP.fwd); gunSpot.target.position.copy(gunSpot.position).addScaledVector(_gd, 6);
}
function gunLights(dt) {
  const P = player, w = weapon(), wr = handBone(); let on = false;
  if (model && wr && !selecting) {
    if (w === 'rpg' && launcher.visible) { launcher.updateMatrixWorld(true); _gp.set(0, .05, .55).applyMatrix4(launcher.matrixWorld); _gd.set(0, 0, 1).transformDirection(launcher.matrixWorld); on = true; }
    else if (w === 'pistol' && pisHome === wr && pistol.visible) { pistol.updateMatrixWorld(true); _gp.copy(PISTOL.muzzle).applyMatrix4(pistol.matrixWorld); wr.getWorldQuaternion(_wq); _gd.set(-1, 0, 0).applyQuaternion(_wq); on = true; }
    else if (isLong() && longGun.visible && LONG[w]) { longGun.updateMatrixWorld(true); _gp.copy(LONG[w].muzzle).applyMatrix4(longGun.matrixWorld); wr.getWorldQuaternion(_wq); _gd.set(-1, 0, 0).applyQuaternion(_wq); on = true; }
  }
  beam.visible = false; // (build 74: the light moved to her headlamps)
  const las = false; // (build 80, his: "remove the laser... I don't really like it") -- kept for a gun that might want it
  laserCore.visible = laserHalo.visible = laserDot.visible = las;
  if (las) {
    let L = GLIGHT.laser; for (let d = .3; d < GLIGHT.laser; d += .2) { _lp.copy(_gp).addScaledVector(_gd, d); if (laserTouch(_lp)) { L = d; break; } }
    const mid = _lp.copy(_gp).addScaledVector(_gd, L / 2);
    for (const [m, r] of [[laserCore, .006], [laserHalo, .028]]) { m.position.copy(mid); m.quaternion.setFromUnitVectors(_up, _gd); m.scale.set(r, L, r); }
    laserHalo.material.opacity = .18 + .08 * Math.sin(clock * 23) * Math.sin(clock * 7.3);
    laserDot.position.copy(_gp).addScaledVector(_gd, L - .03); laserDot.scale.setScalar(.22 + .06 * Math.sin(clock * 14));
  }
}
function longGunUpdate() { // in the right hand (as he aligned it) while a rifle is the weapon and the hand is free, else away
  const P = player, wr = handBone(), w = weapon(), on = isLong() && wr && !pick.visible && !(P.throwT < THROW.end) && !(P.swapT < SWAP.half);
  if (on && longGun.parent !== wr) wr.add(longGun);
  longGun.visible = !!on; for (const n in LONG) LONG[n].obj.visible = on && n === w;
}
// UP / DOWN ONLY (his, build 58: "I don't want any auto aim" -- it turned shots left / right; build 59: the rockets still went over their
// heads): a golem straight ahead (inside PISTOL.assist) tilts the shot to its chest; the heading is always exactly where she faces
function aimY(from, dir) {
  const P = player; let best = null, bd = Infinity;
  for (const G of golems) { if (!G.alive || G.drop > 0) continue; const dx = G.pos.x - P.pos.x, dz = G.pos.z - P.pos.z, d = Math.hypot(dx, dz);
    if (d < .5 || d > PISTOL.assistR) continue; const off = Math.abs(Math.atan2(Math.sin(Math.atan2(dx, dz) - P.yaw), Math.cos(Math.atan2(dx, dz) - P.yaw)));
    if (off < PISTOL.assist && d + off * 8 < bd) { bd = d + off * 8; best = G; } }
  // (his, build 64: "my bullets still go over the exploding barrels") barrels count too, aimed at their middle
  let ty = best ? best.pos.y + (best.robot ? ROBOT.S * .66 : .75) : 0; // (build 110) the robot: its chest + arms, where things break
  for (const b of barrels) { if (!b.alive) continue; const dx = b.pos.x - P.pos.x, dz = b.pos.z - P.pos.z, d = Math.hypot(dx, dz);
    if (d < .5 || d > PISTOL.assistR) continue; const off = Math.abs(Math.atan2(Math.sin(Math.atan2(dx, dz) - P.yaw), Math.cos(Math.atan2(dx, dz) - P.yaw)));
    if (off < PISTOL.assist && d + off * 8 < bd) { bd = d + off * 8; best = b; ty = b.pos.y; } }
  if (best) { const dd = Math.hypot(best.pos.x - from.x, best.pos.z - from.z), h = Math.hypot(dir.x, dir.z) || 1; dir.x /= h; dir.z /= h; dir.y = (ty - from.y) / Math.max(1, dd); dir.normalize(); }
}
let pisHome = null;
function pistolDraw(right, fwd) {
  const P = player, rec = RECS[charId], wr = handBone();
  if (!rec) return;
  // in the hand while it is the weapon (and the pickaxe / a throw is not using that hand); otherwise back in the thigh mount
  const inHand = weapon() === 'pistol' && wr && !pick.visible && !(P.throwT < THROW.end);
  const home = inHand ? wr : rec.holster;
  if (home && pisHome !== home) {
    home.add(pistol); pisHome = home;
    // HIS pistol (models/guns/pistol.glb) is authored IN weapon_root_right's frame: zeroed on the joint, as placed in Cinema 4D. In the thigh
    // mount it is turned back into the mount's gun frame (barrel +Z, grip -Y) by the inverse of PISTOL.grip.
    if (inHand) { if (PISTOL.glb) { pistol.scale.set(1, 1, 1); pistol.quaternion.identity(); } else { const ws = wr.getWorldScale(_a); pistol.scale.set(1 / ws.x, 1 / ws.y, 1 / ws.z); pistol.quaternion.copy(PISTOL.grip); } }
    else { pistol.scale.set(1, 1, 1); if (PISTOL.glb) pistol.quaternion.copy(PISTOL.grip).invert(); else pistol.quaternion.identity(); }
    pistol.position.set(0, 0, 0);
  }
  pistol.visible = !!home;
  // THE DRAW: the right hand out to the holster and back, peaking when the weapon changes (SWAP.half)
  if (P.swapPis && P.swapT < SWAP.half * 2 && !P.kd && rec.holster && B.RightHand) {
    const u = P.swapT / (SWAP.half * 2), k = Math.sin(Math.PI * Math.min(1, u * 1.15)); // a touch early so it lingers at the leg
    rec.holster.getWorldPosition(_t).addScaledVector(right, .02);
    B.RightHand.getWorldPosition(_cc); const target = _cc.clone().lerp(_t, k);
    ik2(B.RightArm, B.RightForeArm, B.RightHand, target, right.clone().addScaledVector(fwd, -.6).add(new THREE.Vector3(0, .2, 0)));
  }
}
// bullets: a short neon streak, swept a step at a time; a block chips out, a golem takes a hit, a barrel lights
const bullets = [];
const bulGeo = new THREE.BoxGeometry(.025, .025, .55); bulGeo.translate(0, 0, -.27);
const bulMat = new THREE.MeshBasicMaterial({ color: 0x9effe0, transparent: true, opacity: .95, blending: THREE.AdditiveBlending, depthWrite: false });
{ const w = new THREE.Mesh(bulGeo, bulMat); w.visible = false; scene.add(w); } // warmAll compiles its shader at boot (no hitch on the first shot)
// THE MUZZLE FLASH (his, build 54): a shaped four-point star at the muzzle (two crossed planes, a new roll and size each shot) for ~50 ms,
// and a warm light that kicks the surroundings for the same instant (made at boot, never added later -- that would recompile shaders)
const flashTex = (() => { const N = 128, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d');
  const gr = g.createRadialGradient(N / 2, N / 2, 0, N / 2, N / 2, N / 2); gr.addColorStop(0, 'rgba(255,255,240,1)'); gr.addColorStop(.25, 'rgba(255,220,120,.9)'); gr.addColorStop(1, 'rgba(255,120,40,0)');
  g.fillStyle = gr; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? N * .13 : N * .5; g.lineTo(N / 2 + Math.cos(a) * r, N / 2 + Math.sin(a) * r); } g.closePath(); g.fill();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const flashMat = new THREE.MeshBasicMaterial({ map: flashTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, color: 0xffffff });
const muzzleFlash = new THREE.Group();
// (build 83, his: "a stylized muzzle flash... like the orb explosions... 3-D triangles, glowing"): a forward SPIKE (two crossed golden
// blades), six angled BLADES fanned round it (magenta / cyan), a white-hot DIAMOND core; it pops (grows then shrinks) over FLASH.t
{ const add = (c, k) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  const tri = (w, L, z0 = 0) => new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-w, 0, z0), new THREE.Vector3(w, 0, z0), new THREE.Vector3(0, 0, z0 + L)]);
  const gold = add(0xffc23a, 2.4), mag = add(0xff3ad2, 2.2), cy = add(0x36f4ff, 2.2), core = add(0xffffff, 3);
  const spike = tri(.045, .62); for (const r of [0, Math.PI / 2]) { const m = new THREE.Mesh(spike, gold); m.rotation.z = r; muzzleFlash.add(m); }
  const blade = tri(.035, .3, .02);
  for (let k = 0; k < 6; k++) { const piv = new THREE.Group(); piv.rotation.z = k * Math.PI / 3; const m = new THREE.Mesh(blade, k % 2 ? mag : cy); m.rotation.x = -.62; m.rotation.z = Math.PI / 2; piv.add(m); muzzleFlash.add(piv); }
  const d = new THREE.Mesh(new THREE.OctahedronGeometry(.07, 0), core); d.scale.set(1, 1, 1.6); muzzleFlash.add(d); }
muzzleFlash.visible = false; pistol.add(muzzleFlash); muzzleFlash.position.copy(PISTOL.muzzle).add(new THREE.Vector3(0, 0, .06));
const flashLight = new THREE.PointLight(0xffc070, 0, 7, 1.8); scene.add(flashLight);
let flashT = 0, flashS = 1;
const FLASH = { t: .065 };
function updateFlash(dt) { flashT -= dt; const on = flashT > 0; muzzleFlash.visible = on; flashLight.intensity = on ? 10 * (flashT / FLASH.t) : 0;
  if (on) { const u = 1 - flashT / FLASH.t, k = flashS * (.55 + .9 * Math.sin(Math.min(1, u * 1.25) * Math.PI)); muzzleFlash.scale.setScalar(Math.max(.05, k)); } }
// IMPACTS: by what was hit -- stone sparks + grit + a chip sound, a golem a dull thud; loudness falls off with distance
function impactFx(p, dir, what) {
  const d = p.distanceTo(player.pos), v = Math.max(.12, 1 - d / 30);
  if (what === 'robot') { // METAL: hot sparks, a bang + a tin ring
    for (let q = 0; q < 9; q++) puff(p.clone(), new THREE.Vector3(rand(-4, 4), rand(1, 5), rand(-4, 4)).addScaledVector(dir, -3), rand(.12, .25), .05, .01, 0xffffd0, 0xffa030, true, 1, 1, -12);
    sfxSet('imp_metal', .6 * v, .9, 1.15); if (Math.random() < .5) sfxSet('ping', .25 * v, 1.1, 1.5); return; }
  if (what === 'golem') { sfxSet('imp_knock', .5 * v, .85, 1.05); for (let q = 0; q < 6; q++) puff(p.clone(), new THREE.Vector3(rand(-2, 2), rand(1, 3), rand(-2, 2)).addScaledVector(dir, -2), rand(.25, .45), .12, .04, 0xd8d0c0, 0x8a8174, false, .7, 2);
    sfxSet('body', .45 * v, .85, 1.1); sfxSet('stone', .25 * v, 1.1, 1.3); return; }
  for (let q = 0; q < 5; q++) puff(p.clone(), new THREE.Vector3(rand(-3, 3), rand(.5, 4), rand(-3, 3)).addScaledVector(dir, -3), rand(.1, .2), .04, .01, 0xffffe0, 0xffa040, true, 1, 1, -10);
  puff(p.clone(), dir.clone().multiplyScalar(-1.2).add(new THREE.Vector3(0, .6, 0)), rand(.5, .8), .12, .45, 0xbdb3a3, 0x8a8174, false, .55, 2.2);
  const mat = what === 'barrel' ? 'metal' : what === 'stone' ? 'rock' : String(what).startsWith('block_') ? what.slice(6) : 'ground';
  if (mat === 'metal') { sfxSet('imp_metal', .5 * v, .9, 1.2); if (Math.random() < .35) sfxSet('ping', .2 * v, 1.2, 1.6); }
  else if (mat === 'wood') sfxSet('imp_wood', .5 * v, .9, 1.15);
  else if (mat === 'glass') sfxSet('imp_glass', .45 * v, .95, 1.2);
  else if (mat === 'rock') sfxSet('imp_rock', .5 * v, .9, 1.2);
  else sfxSet('stone', .25 * v, .95, 1.25);
}
function fireBullet(from, dir, GN = GUNS.pistol) {
  const m = new THREE.Mesh(bulGeo, bulMat); m.position.copy(from); m.lookAt(from.clone().add(dir)); scene.add(m);
  bullets.push({ m, v: dir.clone().multiplyScalar(GN.speed), age: 0, dmg: GN.dmg });
  // (build 57 fix: a comment had swallowed the scale + light lines -- the light never moved to the muzzle)
  flashT = FLASH.t; muzzleFlash.rotation.z = rand(0, 6.28); flashS = rand(.85, 1.15) * (GN === GUNS.pistol ? 1 : GN === GUNS.rifle ? 1.45 : 1.2); flashLight.position.copy(from);
  puff(from, dir.clone().multiplyScalar(2.5).add(new THREE.Vector3(0, .4, 0)), .35, .05, .22, 0xd8d4cc, 0x9a958c, false, .35, 2.5); // a wisp of smoke
  if (GN === GUNS.pistol) sfxPistol(); else sfxSet(GN.snd, GN.vol, .96, 1.05);
}
const _mc = new THREE.Color(), _hsl = {};
function cellSurf(cl) { // the surface a block sounds like: neon / crate / gold kit = metal, kit stone = rock, flat bricks by their colour
  if (/^(pj|crate|orange)/.test(cl.fam)) return 'metal'; if (cl.fam !== 'base') return 'rock';
  _mc.setHex(cl.color).getHSL(_hsl); const hd = _hsl.h * 360;
  if (_hsl.s > .25 && hd > 15 && hd < 45 && _hsl.l < .55) return 'wood'; if (hd > 170 && hd < 230 && _hsl.l > .5) return 'glass'; if (_hsl.s < .12 && _hsl.l < .45) return 'metal'; return 'rock'; }
function bulletHit(p, dir, dmg = PISTOL.dmg) {
  if (kasaShot(p)) return 'barrel';
  { const SP = padAt(p); if (SP) { padHurt(SP, dmg); return 'block_metal'; } } // (build 171) the sky pads take shots
  for (const K of kasas) if (K.alive) for (const R of K.rocks) if (R.alive && R.m.getWorldPosition(_t).distanceTo(p) < .42) { kasaHurt(K, dmg, dir.clone(), p.clone()); return 'stone'; }
  for (const G of golems) if (G.alive && G.drop <= 0 && Math.hypot(p.x - G.pos.x, p.z - G.pos.z) < (G.r || .6) && p.y > G.pos.y && p.y < G.pos.y + (G.h || 1.6)) { hurtGolem(G, dmg, dir.clone(), p.clone()); return G.robot ? 'robot' : 'golem'; }
  { const R = propAt(p); if (R) { hurtProp(R, dmg, dir); return 'block_wood'; } }
  if (p.y <= 0) return 'ground';
  const cl = cells.get(key(Math.floor(p.x / CELL), Math.floor(p.y / CELL), Math.floor(p.z / CELL)));
  if (cl) {
    const col = cl.color;
    for (let q = 0; q < 3; q++) spawnDebris(p.x, p.y, p.z, -dir.x * rand(1, 3) + rand(-1.5, 1.5), rand(1.5, 4), -dir.z * rand(1, 3) + rand(-1.5, 1.5), col, CELL * rand(.2, .4), rand(1.5, 3), 10, cl.fam);
    const sid = cl.sid, mat = cellSurf(cl); removeCell(cl); collapse(new Set([sid])); markHit([sid]);
    cellsDirty(); return 'block_' + mat;
  }
  for (const b of STATIC) if (p.x > b.min.x && p.x < b.max.x && p.y > b.min.y && p.y < b.max.y && p.z > b.min.z && p.z < b.max.z) return 'stone';
  for (const b of barrels) if (b.alive && Math.hypot(p.x - b.pos.x, p.z - b.pos.z) < .6 && Math.abs(p.y - b.pos.y) < .75) { b.fuse = .001; return 'barrel'; }
  return false;
}
function updateBullets(dt) {
  for (let i = bullets.length - 1; i >= 0; i--) {
    const U = bullets[i]; U.age += dt;
    const n = Math.ceil(U.v.length() * dt / .2); _step.copy(U.v).multiplyScalar(dt / n);
    let hit = false; const dir = _step.clone().normalize();
    for (let s = 0; s < n && !hit; s++) { U.m.position.add(_step); hit = bulletHit(U.m.position, dir, U.dmg); }
    if (hit) { U.m.position.sub(_step); impactFx(U.m.position, dir, hit); }
    if (hit || U.age > PISTOL.life) { scene.remove(U.m); bullets.splice(i, 1); }
  }
}

// ---------------------------------------------------------------- update
let camYaw = 0; // the camera's heading (+Z at 0); turned by the right stick in ORBIT controls
// CONTROLS: 'orbit' = Korajin's right stick (sideways turns the camera, up aims + fires down it); 'twin' = the right stick aims anywhere
const CTRL = { mode: 'orbit', dead: .22, curve: 1.6, rate: 2.8, upAt: .35, inv: false };
try { CTRL.inv = localStorage.getItem('jax.inv') === '1'; } catch (e) {}
try { const m = localStorage.getItem('jax.ctrl'); if (m === 'twin' || m === 'orbit') CTRL.mode = m; } catch (e) {}
const ctrlBtn = document.getElementById('ctrl');
const invBtn = document.getElementById('inv');
function setInv(v) { CTRL.inv = v; invBtn.classList.toggle('on', v); try { localStorage.setItem('jax.inv', v ? '1' : '0'); } catch (e) {} }
invBtn.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); audio(); setInv(!CTRL.inv); });
function setCtrl(m) { CTRL.mode = m; ctrlBtn.classList.toggle('on', m === 'orbit'); invBtn.style.display = m === 'orbit' ? '' : 'none'; try { localStorage.setItem('jax.ctrl', m); } catch (e) {} if (m === 'twin') camYaw = 0; }
setCtrl(CTRL.mode); setInv(CTRL.inv);
ctrlBtn.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); audio(); setCtrl(CTRL.mode === 'orbit' ? 'twin' : 'orbit'); });
const CAM = { fov: 50, landFov: 40, dist: 19, hgt: 15, lead: 2.2, look: 1, ahead: 0 };
// the CAMERA button (bottom left) swaps the far overhead view for a close, low, personal one (Korajin-like distance); same fixed
// yaw, so the sticks still mean the same directions on screen
// close (his, build 23): LOW behind him and looking AHEAD of him (`ahead` m up the screen), so he sits low in the frame and the view
// runs out toward the horizon
// fogNear/Far: the low camera looks out to the horizon, so its haze closes in sooner (new chunks build themselves in inside it)
const CAMS = { top: { fov: 50, landFov: 40, dist: 19, hgt: 15, lead: 2.2, look: 1, ahead: 0, fogNear: 45, fogFar: 110 },
  close: { fov: 58, landFov: 48, dist: 10, hgt: 3.1, lead: 1.1, look: 1.2, ahead: 4.5, fogNear: 22, fogFar: 72 } };
let camMode = 'top';
try { const v = localStorage.getItem('jax.cam'); if (v === 'close' || v === 'auto') camMode = v; } catch (e) {}
// AUTO (his, build 129: "toggle FAR / CLOSE and the third one is AUTO... when you jump it eases out to the farther view and stays out there
// until you hit the ground"): CLOSE on the ground, FAR in the air -- jumping, double jumping, jetpacking, firing the bazooka down on guys from
// above. A tiny hop does not pump it (out only after `outAfter` s airborne), and it waits `inAfter` s on the ground before easing back in.
// `easeOut` / `easeIn` are the glide rates (the button's own swap uses 3.2).
// build 130 (his: "it falsely triggers when people hit me... I'm not even in the air... it should be really really smooth"): only an
// INTENTIONAL lift-off counts -- her own jump / double jump or the jetpack firing (`jumped`); a hit, a knock-back or a ledge drop never
// does. And the move is no longer an exponential glide (fast at the start): `k` walks 0 -> 1 over `outT` s and back over `inT` s, shaped
// by a smootherstep, so it starts and ends at rest.
const CAMAUTO = { outAfter: .25, inAfter: .45, outT: 2.4, inT: 2.0, airT: 0, gndT: 9, out: false, jumped: false, k: 0, blend: {} };
const camBadge = document.createElement('span');
const cbtn = document.getElementById('cam');
camBadge.style.cssText = 'position:absolute;right:3px;bottom:1px;font:700 10px/1 system-ui,sans-serif;color:#9ff;pointer-events:none'; cbtn.appendChild(camBadge);
function setCam(m, snap = false) { camMode = m; CAMAUTO.out = false; const v = m === 'auto' ? 'close' : m; camTo = CAMS[v]; if (snap) Object.assign(CAM, CAMS[v]); cbtn.classList.toggle('on', m !== 'top'); camBadge.textContent = m === 'auto' ? 'A' : ''; try { localStorage.setItem('jax.cam', m); } catch (e) {} }
let camTo = CAMS[camMode]; setCam(camMode, true);
cbtn.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); audio(); setCam(camMode === 'top' ? 'close' : camMode === 'close' ? 'auto' : 'top'); });
const camF = new THREE.Vector3(0, 0, 1), camR = new THREE.Vector3(-1, 0, 0);
const raycaster = new THREE.Raycaster(), plane = new THREE.Plane();
const wish = new THREE.Vector3(), aimW = new THREE.Vector3(0, 0, 1), moveLocal = new THREE.Vector2();
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();

function update(dt) {
  readInput();
  if (selecting || player.kd) { input.move.set(0, 0); input.aiming = input.firing = input.jump = input.roll = input.swing = false; throwReq.set(0, 0, 0); }
  const P = player; P.dtLast = dt;
  camYaw -= (input.turn || 0) * CTRL.rate * dt * (CTRL.inv ? -1 : 1); // default: stick right swings the view right; the ⇄ button flips it
  camF.set(Math.sin(camYaw), 0, Math.cos(camYaw)); camR.set(-camF.z, 0, camF.x);
  // world-space wishes from the sticks
  wish.copy(camR).multiplyScalar(input.move.x).addScaledVector(camF, input.move.y);
  { const L = wish.length(); if (L > .02 && L < LOCO.minMove) wish.multiplyScalar(LOCO.minMove / L); } // never slower than a real walk
  let aimNow = false; player.aimNow = false;
  if (input.aiming) { aimW.copy(camR).multiplyScalar(input.aim.x).addScaledVector(camF, input.aim.y).normalize(); aimNow = true; }
  else if (TPS.on && input.tpsAim) { // aim at the point the crosshair covers TPS.aimD m out
    camera.getWorldDirection(_v); _v.multiplyScalar(TPS.aimD).add(camera.position); aimW.set(_v.x - P.pos.x, 0, _v.z - P.pos.z);
    if (aimW.lengthSq() > .01) { aimW.normalize(); aimNow = true; } }
  else if (mouse.active && !TPS.lock && pads.R.id === null && pads.L.id === null) {
    raycaster.setFromCamera(new THREE.Vector2(mouse.x / innerWidth * 2 - 1, -(mouse.y / innerHeight) * 2 + 1), camera);
    plane.set(new THREE.Vector3(0, 1, 0), -(P.pos.y + 1.3));
    const hit = raycaster.ray.intersectPlane(plane, _v);
    if (hit) { aimW.set(hit.x - P.pos.x, 0, hit.z - P.pos.z); if (aimW.lengthSq() > .01) { aimW.normalize(); aimNow = true; } }
  }
  P.aimNow = aimNow;
  // facing: the aim when aiming, else where he runs
  let faceYaw = P.yaw;
  // COMBAT FACING: after aiming / shooting he keeps facing that way for COMBAT.hold s, so running between shots stays a STRAFE /
  // backpedal (side + back runs) instead of turning to run where he is going
  if (aimNow) { faceYaw = Math.atan2(aimW.x, aimW.z); P.combatYaw = faceYaw; P.combatT = weapon() in GUNS ? 0 : COMBAT.hold; } // bullet guns: no lingering strafe
  else if (P.combatT > 0 && isGun()) { P.combatT -= dt; faceYaw = P.combatYaw; }
  else if (wish.lengthSq() > .01) faceYaw = Math.atan2(wish.x, wish.z);
  if (P.rollT > 0) faceYaw = Math.atan2(P.rollDir.x, P.rollDir.z);
  if (P.slideT > 0) faceYaw = Math.atan2(P.slideDir.x, P.slideDir.z);
  if (P.swingT < SWING.dur) faceYaw = Math.atan2(P.swingDir.x, P.swingDir.z);
  if (P.mel) faceYaw = P.mel.h;
  let dy = faceYaw - P.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
  P.yaw += dy * (1 - Math.exp(-(P.rollT > 0 ? 30 : aimNow ? MV.face : MV.faceRun) * dt));

  // jump / double jump (a flip) / roll
  if (input.jump) P.jumpBuf = MV.buffer;
  if (P.jumpBuf > 0) {
    P.jumpBuf -= dt;
    if (P.grounded || (P.air < MV.coyote && P.jumps === 0)) { P.jumpBuf = 0; P.vel.y = JUMPV; P.grounded = false; P.jumps = 1; P.jumpT = 0; P.air = .1; P.jumpSide = input.jumpSide; P.jumpAt = performance.now(); CAMAUTO.jumped = true; P.bootKick = .22; sfxSet('whoosh', .32, 1.15, 1.35); } // (build 103: the first jump swooshes too, lighter + higher than the flip's)
    else if (P.jumps < 2 && input.jump) { P.jumpBuf = 0; P.vel.y = FLIPV; P.jumps = 2; CAMAUTO.jumped = true; P.bootKick = .28; if (act.tuck) flipStart(wish.lengthSq() > .01 ? wish.clone() : null); else P.flipT = 0; }
  }
  // THE SLIDE TACKLE: keeps his run's direction, fast then easing; golems in its path are knocked down
  if (input.slide && P.grounded && P.slideT <= 0 && P.rollT <= 0 && !P.kd) {
    const hs = Math.hypot(P.vel.x, P.vel.z); if (hs > 1) { P.slideDir.set(P.vel.x / hs, 0, P.vel.z / hs); P.slideT = SLIDE.dur; P.slideHit = new Set(); if (!sfxSet("whoosh", .5, .8, .9)) sfxWhoosh(); }
  }
  input.slide = false;
  if (P.slideT > 0) { P.slideT -= dt;
    for (const G of golems) if (G.alive && !P.slideHit.has(G) && Math.hypot(G.pos.x - P.pos.x, G.pos.z - P.pos.z) < 1.1) { P.slideHit.add(G); hurtGolem(G, 1, P.slideDir.clone()); G.vel.y = 6; } }
  P.frollT = Math.max(0, P.frollT - dt * (1 + Math.min(1, wish.length()) * FROLL.hurry)); P.hitT = Math.max(0, P.hitT - dt); // pushing on: the roll plays faster
  if (!P.grounded || input.slide) P.frollT = 0; // (his, build 68: "I jump before the roll is over and it still looks like I'm on the ground in the air")
  P.stillT = (P.grounded && wish.lengthSq() < .01 && !aimNow && !input.firing && !swinging()) ? P.stillT + dt : 0;
  if (input.roll && act.tuck && !P.kd && (!P.grounded || P.aimNow || input.firing)) { // the flips take the left flick in the air, and on the ground while aiming
    const d = new THREE.Vector3();
    if (input.rollDir.lengthSq() > 0) d.copy(camR).multiplyScalar(input.rollDir.x).addScaledVector(camF, input.rollDir.y); else if (wish.lengthSq() > .01) d.copy(wish);
    // (build 167, his: "the big robot is faster than you -- the flip IS her dodge... the backflip doesn't get any distance"): the EVADE. Any left
    // flick while aiming / shooting launches a flip that CARRIES: EVADE.h m/s along the flick for its flight (~6.5 m on the ground), and the
    // stick's air control cannot drag it back; in the air it is a burst too (once per airtime). With no direction it is a backflip away.
    if (d.lengthSq() < .01) d.set(-Math.sin(P.yaw), 0, -Math.cos(P.yaw)); d.setY(0).normalize();
    if (P.grounded) { P.vel.y = EVADE.v; P.grounded = false; P.jumps = 1; P.air = .1; P.jumpT = 9; P.evadeT = EVADE.t; }
    else if (!P.flipPop) { P.vel.y = Math.max(P.vel.y, AFLIP.pop); P.flipPop = true; P.evadeT = EVADE.t * .7; }
    if (P.evadeT > 0) { P.evadeDir = (P.evadeDir || new THREE.Vector3()).copy(d); P.vel.x = d.x * EVADE.h; P.vel.z = d.z * EVADE.h; sfxSet('whoosh', .5, .9, 1.05); }
    flipStart(d.lengthSq() > .01 ? d : null); input.roll = false;
  }
  if (input.roll && P.rollT <= 0 && P.dashes < (P.grounded ? 9 : 1)) {
    if (!P.grounded) { P.dashes++; P.vel.y = Math.max(P.vel.y, 3); }
    let d = new THREE.Vector3();
    if (input.rollDir.lengthSq() > 0) d.copy(camR).multiplyScalar(input.rollDir.x).addScaledVector(camF, input.rollDir.y);
    else if (wish.lengthSq() > .01) d.copy(wish); else d.set(Math.sin(P.yaw), 0, Math.cos(P.yaw));
    P.rollDir.copy(d.normalize()); P.rollT = ROLLT; input.roll = false; sfxSet('whoosh', .45, .95, 1.1);
  }
  // THE SLAM (his, build 64: "the slam from Korajin on the right stick when you swipe down in the air"): she drives straight down, the
  // pickaxe raised over her head; on touchdown a shockwave -- golems in SLAM.R take 2 and are thrown, barrels light, a crater opens in
  // the blocks under her -- and the pickaxe comes down through it
  // KORAJIN'S SHAPE (his SLAM): a dead stop for SLAM.hang s (the wind-up), then DRIVEN at the ground; his overhead (weapon_melee_finish ->
  // 'slam') is compressed so its blow lands on the predicted touchdown, then plays its follow-through on the ground
  if (input.slam) { input.slam = false; if (!P.grounded && !P.kd && !P.slam && model) {
    const h = Math.max(.3, P.pos.y - floorBelow(P.pos.x, P.pos.z, P.pos.y + .1)), tf = (-SLAM.v + Math.sqrt(SLAM.v * SLAM.v + 2 * GRAV * h)) / GRAV;
    P.slam = { t: 0, T: SLAM.hang + tf, h }; P.aflip = null; P.vel.set(P.vel.x * .3, 0, P.vel.z * .3); P.flipT = 9; P.jumpT = 9; sfxWhoosh(); } }
  if (P.slam && !P.grounded) { P.slam.t += dt; if (P.slam.t < SLAM.hang) P.vel.set(0, 0, 0); else P.vel.y = Math.min(P.vel.y, -SLAM.v); }
  P.slamAfter = Math.max(0, (P.slamAfter || 0) - dt);
  // the pickaxe: a right-stick flick swings it that way; a second flick near the end of a swing chains the other swing
  if (input.swing && MEL.style !== 'PICK' && P.rollT <= 0 && meleeGo(input.swingDir, aimNow)) input.swing = false; // (a character without the clips keeps the pickaxe)
  meleeTick(dt);
  if (input.swing && P.rollT <= 0 && P.swingT > SWING.dur - SWING.chain) {
    const d = new THREE.Vector3();
    if (input.swingDir.lengthSq() > 0) d.copy(camR).multiplyScalar(input.swingDir.x).addScaledVector(camF, input.swingDir.y);
    else if (aimNow) d.copy(aimW); else d.set(Math.sin(P.yaw), 0, Math.cos(P.yaw));
    P.swingDir.copy(d.normalize()); P.swingN = P.swingT < SWING.dur + .35 ? P.swingN + 1 : 0; P.swingT = 0; P.swingHit = false;
    input.swing = false; sfxWhoosh();
  }
  input.swingQ -= dt; if (input.swingQ <= 0) input.swing = false;
  P.swingT += dt;
  if (!P.swingHit && P.swingT >= (P.swingN % 2 ? SWING.hitSweep : SWING.hitChop)) { P.swingHit = true; pickHit(P.swingN % 2 === 1); }
  input.jump = false; input.rollQ -= dt; if (input.rollQ <= 0) input.roll = false; // a flick during a dash waits a moment instead of vanishing

  // horizontal velocity
  const target = wish.clone().multiplyScalar(P.swingT < SWING.dur ? RUN * .3 : RUN);
  if (P.swingT < SWING.dur && P.grounded) target.addScaledVector(P.swingDir, P.swingT < .3 ? 3.5 : 0); // a step into the swing
  // the left-flick DODGE (his, build 133: "it's kind of short, hard to really get out of the way"): ~3.5 m -> ~5.4 m. Same .5 s roll, so the
  // clip timing holds: a harder push (`v`) that also keeps more of its speed at the end (`floor`).
  if (P.rollT > 0) { P.rollT -= dt; target.copy(P.rollDir).multiplyScalar(DODGE.v * Math.max(DODGE.floor, P.rollT / ROLLT)); }
  if (P.slideT > 0) { const k = Math.max(.15, P.slideT / SLIDE.dur); P.vel.x = damp(P.vel.x, P.slideDir.x * SLIDE.v * k, 20, dt); P.vel.z = damp(P.vel.z, P.slideDir.z * SLIDE.v * k, 20, dt); }
  else if (P.rollT > 0) { P.vel.x = damp(P.vel.x, target.x, 30, dt); P.vel.z = damp(P.vel.z, target.z, 30, dt); }
  else if (P.evadeT > 0 && !P.grounded) { P.evadeT -= dt; const k = Math.max(.75, P.evadeT / EVADE.t); P.vel.x = damp(P.vel.x, P.evadeDir.x * EVADE.h * k, 25, dt); P.vel.z = damp(P.vel.z, P.evadeDir.z * EVADE.h * k, 25, dt); } // (build 167) the evade carries
  else {
    const asking = target.lengthSq() > .01;
    P.pushT = asking ? P.pushT + dt : 0;
    const gather = MV.push0 + (1 - MV.push0) * clamp(P.pushT / MV.pushT, 0, 1);
    const air = !P.grounded, blast = P.blastT > 0;
    const acc = air ? (blast ? MV.airAcc * .25 : JET.on ? MV.airAcc * 1.4 : MV.airAcc) : (asking ? MV.acc * gather : MV.drag);
    if (air && !asking) { const f = Math.exp(-MV.airDrag * dt); P.vel.x *= f; P.vel.z *= f; }
    else { // step the velocity toward the target by at most acc * dt
      const dx = target.x - P.vel.x, dz = target.z - P.vel.z, dl = Math.hypot(dx, dz), st = acc * dt;
      if (dl <= st) { P.vel.x = target.x; P.vel.z = target.z; } else { P.vel.x += dx / dl * st; P.vel.z += dz / dl * st; }
    }
    if (!air && asking) { // GRIP: kill the sideways part
      const tl = Math.hypot(target.x, target.z), ux = target.x / tl, uz = target.z / tl, along = P.vel.x * ux + P.vel.z * uz;
      const sx = P.vel.x - ux * along, sz = P.vel.z - uz * along, f = Math.exp(-MV.grip * dt);
      P.vel.x = ux * along + sx * f; P.vel.z = uz * along + sz * f;
    }
  }
  if (P.mel) meleeVel(dt);
  P.blastT -= dt;
  P.vel.y -= GRAV * dt * (P.vel.y < 0 && !JET.on ? MV.fallK : 1);
  // THE AIR HANG (build 156, his: "in Korajin, charging an attack or shooting the bow in the air he floats -- still falling, just much slower...
  // little boosters on the bottom of her shoes"): in the air, while she AIMS / SHOOTS or is mid-swing, her fall is capped at HOVER.fall m/s
  // (eased in, a rise is never cut) for HOVER.budget s per airtime -- a hang, not flight. Her BOOT JETS fire under her feet while it holds,
  // and kick on every jump / double jump (bootFx).
  { const want = !P.grounded && !P.kd && !JET.on && (input.aiming || input.firing || P.holdUp || !!P.mel) && (P.hoverB ?? HOVER.budget) > 0;
    if (P.grounded) P.hoverB = HOVER.budget; else if (want) P.hoverB = (P.hoverB ?? HOVER.budget) - dt;
    P.hoverK = damp(P.hoverK || 0, want ? 1 : 0, 9, dt);
    if (want && !P.hoverOn && P.vel.y < -1) { P.vel.y = Math.max(P.vel.y, -.5); P.bootKick = .25; } // the boots CATCH her: the fall stops, then the slow sink
    P.hoverOn = want;
    if (P.hoverK > .02 && P.vel.y < -HOVER.fall) P.vel.y = want ? -HOVER.fall : P.vel.y + (-HOVER.fall - P.vel.y) * P.hoverK * (1 - Math.exp(-HOVER.grip * dt)); }
  // JETPACK: hold the JET button (or Space in the air) -- thrust while there is fuel
  // never while KNOCKED DOWN: a thumb held through the blast read as a jet hold and burnt the whole tank mid-flight (build 45)
  const jetOn = (jetHeldNow() || (keys.Space && P.air > .3)) && !P.grounded && !P.kd && JET.fuel > 0 && P.rollT <= 0;
  if (jetOn) {
    P.vel.y = Math.min(JET.cap, P.vel.y + JET.thrust * dt); P.grounded = false; P.air = Math.max(P.air, .2);
    JET.fuel = Math.max(0, JET.fuel - dt); jetFlame(dt);
  }
  JET.on = jetOn; if (jetOn) CAMAUTO.jumped = true; jetSound(jetOn, dt); // (build 174) the jet roar
  // move, one axis at a time
  const wasGrounded = P.grounded;
  P.grounded = false;
  if (moveAxis('x', P.vel.x * dt)) P.vel.x = 0;
  if (moveAxis('z', P.vel.z * dt)) P.vel.z = 0;
  if (P.pos.y + P.vel.y * dt <= 0) { P.pos.y = 0; if (P.vel.y < 0) { P.vel.y = 0; P.grounded = true; } }
  else if (moveAxis('y', P.vel.y * dt)) { if (P.vel.y < 0) P.grounded = true; P.vel.y = 0; }
  // stick to the floor when walking off small drops
  if (!P.grounded && wasGrounded && P.vel.y <= 0) { overlaps(P.pos.x - HALF, P.pos.y - .12, P.pos.z - HALF, P.pos.x + HALF, P.pos.y, P.pos.z + HALF, OV); if (OV.length || P.pos.y < .12) { P.grounded = true; } }
  if (P.grounded && P.slam) { const sh = P.slam.h; P.slam = false; slamImpact(P.pos.clone(), sh);
    if (act.slam) P.slamAfter = SLAM.after; // her own overhead: its follow-through plays on the ground
    else { P.swingDir.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)); P.swingT = Math.max(0, SWING.hitChop - .06); P.swingHit = false; P.swingN = 0; } }
  else if (P.grounded && !wasGrounded && (P.lastVy || 0) < FROLL.at && !P.kd && act.fallroll) P.frollT = FROLL.dur;
  if (P.grounded && !wasGrounded && P.air > .15) P.dip = Math.min(LEAN.dipMax, Math.abs(P.lastVy || 0) * LEAN.dip);
  if (P.grounded && !wasGrounded && !P.kd && (P.lastVy || 0) < HARD.at) { // a HARD LANDING: dust thrown out, a shake, a ground thud, scaled by the drop
    const k = clamp(((P.lastVy || 0) - HARD.at) / (HARD.big - HARD.at), 0, 1);
    for (let q = 0; q < 8 + k * 10; q++) { const a = q / (8 + k * 10) * 6.283; puff(P.pos.clone().setY(P.pos.y + .1), new THREE.Vector3(Math.sin(a) * rand(2.5, 5) * (.6 + k), rand(.2, .8), Math.cos(a) * rand(2.5, 5) * (.6 + k)), rand(.45, .75), .2, .7 + k * .5, 0xcfc4b0, 0x8a8174, false, .55, 3); }
    shake = Math.max(shake, .12 + k * .3); sfxSet('land', .45 + k * .45, 1 - k * .2, 1.1 - k * .2); if (k > .5) groundFx(P.pos, 'land', k);
  }
  if (!P.grounded) P.lastVy = P.vel.y;
  if (P.grounded) { if (!wasGrounded && P.air > .25) P.landT = 0; P.air = 0; P.jumps = 0; P.dashes = 0; P.jumpSide = null; P.flipPop = false; } else P.air += dt;
  flipStep(dt);
  P.jumpT += dt; P.flipT += dt; P.landT += dt;
  if (P.pos.y < -20) { P.pos.set(SLICE.spawn[0], 4, SLICE.spawn[2]); P.vel.set(0, 0, 0); }
  // the slice's JUMP PAD: standing on it throws him up beside the tower (onto the 8 m lookout)
  for (const pd of SL.pads) if (P.grounded && !P.kd && P.pos.x > pd.x0 && P.pos.x < pd.x1 && P.pos.z > pd.z0 && P.pos.z < pd.z1 && Math.abs(P.pos.y - pd.top) < .2) {
    P.vel.y = SLICE.padV; P.grounded = false; P.jumps = 1; P.air = .1; P.jumpT = 0; P.flipT = 0; sfxLaunch();
    for (let q = 0; q < 10; q++) puff(new THREE.Vector3(P.pos.x + rand(-.4, .4), pd.top + .05, P.pos.z + rand(-.4, .4)), new THREE.Vector3(rand(-1, 1), rand(3, 7), rand(-1, 1)), rand(.2, .4), .08, .02, 0xeafff6, 0x50ffc0, true, 1, 1.5);
  }
  SL.tick(clock, dt);

  // fire
  P.fireCd -= dt;
  const muzzle = new THREE.Vector3();
  const GD = GUNS[weapon()], gdo = weapon() === 'pistol' ? pistol : LONG[weapon()] && longGun;
  if (input.downShot && GD && gdo && P.fireCd <= 0 && P.rollT <= 0 && !P.kd && model) { // a bullet gun straight DOWN: no lift, the body bends over it
    P.fireCd = GD.cd; P.recoil = GD.kick; P.downT = DOWN.pose; gdo.updateMatrixWorld(true);
    muzzle.copy(weapon() === 'pistol' ? PISTOL.muzzle : LONG[weapon()].muzzle).applyMatrix4(gdo.matrixWorld);
    if (muzzleFlash.parent !== gdo) gdo.add(muzzleFlash);
    fireBullet(muzzle, new THREE.Vector3(rand(-1, 1) * GD.spread, -1, rand(-1, 1) * GD.spread).normalize(), GD); pads.R.pend = null;
  } else if (input.downShot && weapon() === 'rpg' && P.fireCd <= 0 && P.rollT <= 0 && !P.kd && model) { // straight DOWN under him: the blast throws him up
    P.fireCd = DOWN.cd; P.recoil = 1; P.downT = DOWN.pose;
    muzzle.set(P.pos.x + Math.sin(P.yaw) * .2, P.pos.y + .5, P.pos.z + Math.cos(P.yaw) * .2);
    fireRocket(muzzle, new THREE.Vector3(0, -1, 0), DOWN.launch); pads.R.pend = null; // the held-down shot is not also a pickaxe flick
    P.vel.y = Math.max(P.vel.y, 0) + DOWN.kick;
  }
  P.downT = Math.max(0, (P.downT || 0) - dt);
  const GN = GUNS[weapon()], gobj = weapon() === 'pistol' ? pistol : LONG[weapon()] && longGun; // (build 61: the auto rifle's muzzle was turned twice -- shots came from beside it)
  if (input.firing && GN && gobj && P.fireCd <= 0 && P.rollT <= 0 && !swinging() && model && P.swapT >= SWAP.half * 2) {
    P.fireCd = GN.cd; P.recoil = GN.kick;
    const dir = new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw));
    gobj.updateMatrixWorld(true); muzzle.copy(weapon() === 'pistol' ? PISTOL.muzzle : LONG[weapon()].muzzle).applyMatrix4(gobj.matrixWorld);
    // the flash rides the gun that fired (its barrel runs along -X in the joint frame, like the pistol's)
    if (muzzleFlash.parent !== gobj) gobj.add(muzzleFlash);
    if (weapon() === 'pistol') muzzleFlash.position.set(-.3, .09, 0); else muzzleFlash.position.copy(LONG[weapon()].muzzle).add(new THREE.Vector3(-.06, 0, 0));
    // AIM ASSIST (his, build 52: "my bullets were going over their heads" -- her muzzle is ~1.45 m up, a golem 1.4 m tall): the shot bends
    // to the chest of the nearest golem inside a narrow cone ahead (PISTOL.assist), else it flies level
    aimY(muzzle, dir);
    if (GN.spread) dir.add(new THREE.Vector3(rand(-1, 1), rand(-.5, .5), rand(-1, 1)).multiplyScalar(GN.spread)).normalize();
    fireBullet(muzzle, dir, GN);
  } else if (input.firing && weapon() === 'rpg' && P.fireCd <= 0 && P.rollT <= 0 && !swinging() && model) {
    P.fireCd = .42; P.recoil = 1;
    const dir = new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw));
    launcher.updateMatrixWorld(); muzzle.set(0, 0, 1).applyMatrix4(launcher.matrixWorld);
    aimY(muzzle, dir); // (his, build 59: the rockets still flew over the golems' heads)
    fireRocket(muzzle, dir);
    P.vel.addScaledVector(dir, -1.5);
  }
  P.recoil = damp(P.recoil, 0, 10, dt);
  grenadeAim(dt, aimNow);

  // drive the model
  root.position.copy(P.pos);
  if (P.kd) {
    const K = P.kd; K.t += dt;
    const hs = Math.hypot(P.vel.x, P.vel.z);
    if (K.ph === 'fly') {
      if (hs > .8) P.yaw = Math.atan2(P.vel.x, P.vel.z) + (K.back ? Math.PI : 0); // HEAD FIRST along the arc
      K.tilt = Math.atan2(hs, P.vel.y);                                          // 0 = upright, PI/2 = flat, past = head-down
      // (build 106, his: "you land tilted head down... a hitch into the get-up") the last KD.flatT s of the fall eases her FLAT, so she always lands
      // lying the way the get-up clip starts
      if (P.vel.y < 0) { const gap = P.pos.y - groundUnder(P.pos.x, P.pos.z, P.pos.y + .5), nr = clamp(1 - gap / Math.max(1e-3, -P.vel.y) / KD.flatT, 0, 1); /* the last KD.flatT s before she hits */ K.tilt += (Math.PI / 2 - K.tilt) * nr * nr * (3 - 2 * nr); }
      // (his, build 134: "I fly through the air and hit something -- it should make a noise when I hit the ground") a body-hits-ground THUD from
      // the recorded set (Korajin's ground hits + a stone knock), louder with the impact speed, a dust skirt; and a SMACK when the flight slams
      // her into a wall (her sideways speed collapses mid-air)
      if (K.hsPrev !== undefined && K.hsPrev - hs > 4.5 && !P.grounded) { const w = clamp((K.hsPrev - hs) / 12, .35, 1); sfxSet('land', .7 * w, .75, .9); sfxSet('imp_knock', .6 * w, .8, 1); shake = Math.max(shake, .2 * w); }
      K.hsPrev = hs;
      if (P.grounded && K.t > .12) { K.ph = 'up'; K.t = 0; K.res = Math.min(K.tilt, KD.tiltMax) - Math.PI / 2; const w = clamp((-(K.vyPrev || 0) + (K.hsPrev || 0) * .4) / 14, .4, 1);
        P.vel.x *= .2; P.vel.z *= .2; shake = Math.max(shake, .25 + .2 * w); sfxThud(); sfxSet('land', .75 + .25 * w, .7, .85); sfxSet('imp_knock', .45 * w, .7, .9); sfxSet('mhit', .3 * w, .6, .75); groundFx(P.pos, 'land', w); }
      K.vyPrev = P.vel.y;
    } else { const kw = kdW(); if (K.t >= (K.back ? (kw.backTo - kw.backFrom) : (kw.bellyTo - kw.bellyFrom)) / kw.speed) P.kd = null; }
  }
  root.rotation.y = P.yaw;
  // WEIGHT: he leans into speeding up / slowing down and banks into turns, and dips on a landing (all damped, all small)
  if (model && !selecting) {
    const fxl = Math.sin(P.yaw), fzl = Math.cos(P.yaw);
    const ax = (P.vel.x - (P.pvx ?? P.vel.x)) / dt, az = (P.vel.z - (P.pvz ?? P.vel.z)) / dt; P.pvx = P.vel.x; P.pvz = P.vel.z;
    const yr = Math.atan2(Math.sin(P.yaw - (P.pyaw ?? P.yaw)), Math.cos(P.yaw - (P.pyaw ?? P.yaw))) / dt; P.pyaw = P.yaw;
    const spd = Math.hypot(P.vel.x, P.vel.z) / RUN, on = P.grounded && !P.kd && P.rollT <= 0 && !swinging() ? 1 : 0;
    P.leanF = damp(P.leanF || 0, on * clamp((ax * fxl + az * fzl) * LEAN.acc + spd * LEAN.run, -LEAN.max, LEAN.max), LEAN.rate, dt);
    P.bank = damp(P.bank || 0, on * clamp(-yr * spd * LEAN.bank, -LEAN.max, LEAN.max), LEAN.rate, dt);
    P.dip = damp(P.dip || 0, 0, 9, dt);
    model.rotation.set(P.leanF, 0, P.bank); model.position.set(0, -P.dip, 0);
    if (P.kd && P.kd.ph === 'fly') { // tipped about his HIPS so the arc is traced head-first (forward on his stomach, backward on his back)
      const th = (P.kd.back ? -1 : 1) * Math.min(P.kd.tilt, KD.tiltMax), h = KD.hip;
      model.rotation.set(th, 0, 0); model.position.set(0, h - h * Math.cos(th), -h * Math.sin(th));
    } else if (P.aflip) { // the flip: turned about her middle (AFLIP.hip up), local X = head over forward, local Z = a side flip
      const th = P.aflip.th, h = AFLIP.hip, c = Math.cos(th), sn = Math.sin(th);
      if (P.aflip.ax === 'x') { model.rotation.set(th, 0, 0); model.position.set(0, h - h * c, -h * sn); }
      else { model.rotation.set(0, 0, th); model.position.set(h * sn, h - h * c, 0); }
    } else if (P.kd && P.kd.ph === 'up') {
      // (build 106) THE HAND-OFF: the flight is the FLOAT clip TIPPED flat by code; the get-up clip is already lying, untipped. While the two
      // cross-fade, the tip goes out exactly as the get-up's weight comes in (w), so the body stays flat through the whole blend -- no jerk, no spin
      const rc = RECS[charId], nm = P.kd.back ? 'up_back' : 'up_belly', w = rc && rc.W[nm] ? clamp(rc.W[nm].lo, 0, 1) : 1;
      const th = (P.kd.back ? -1 : 1) * ((P.kd.res || 0) + (1 - w) * Math.PI / 2), h = KD.hip * (1 - .5 * w);
      if (Math.abs(th) > .002) { model.rotation.set(th, 0, 0); model.position.set(0, h - h * Math.cos(th), -h * Math.sin(th)); }
      // (his, build 64: "the get-up doesn't line up with the flight") she landed tipped past flat; that extra tip eases out over ~.25 s
      // while the get-up blends in, instead of vanishing in one frame
      P.kd.res = damp(P.kd.res, 0, 11, dt);
    }
  }
  const hv = new THREE.Vector3(P.vel.x, 0, P.vel.z);
  const sp = clamp(hv.length() / RUN, 0, 1);
  // velocity in his own frame: x = his left, y = his forward
  const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw);
  moveLocal.set(hv.x * fz - hv.z * fx, hv.x * fx + hv.z * fz);
  animate(dt, moveLocal, sp);

  // the launcher rides his right shoulder, pointing where he faces
  if (model && shoulderR) {
    model.updateMatrixWorld(true);
    shoulderR.getWorldPosition(_v);
    const right = new THREE.Vector3(-fz, 0, fx);
    // ON TOP of the shoulder and out past it, so the tube clears his head and chest
    // aiming or just fired: level; otherwise it rests upright on the shoulder
    P.restUp = damp(P.restUp, (aimNow || input.firing || P.fireCd > -.9) && !selecting ? 0 : 1, aimNow || input.firing ? 16 : 3, dt);
    const th = RPG.restPitch * P.restUp, ct = Math.cos(th), st = Math.sin(th), ly = P.yaw - RPG.restSplay * P.restUp;
    const lx = Math.sin(ly), lz = Math.cos(ly);
    launcher.position.copy(_v).addScaledVector(right, RPG.out).add(new THREE.Vector3(0, RPG.up, 0)).addScaledVector(new THREE.Vector3(fx, 0, fz), (RPG.fwd - P.recoil * .12) * (1 - P.restUp))
      .addScaledVector(new THREE.Vector3(lx * ct, st, lz * ct), RPG.restSlide * P.restUp);
    launcher.rotation.set(-th - P.recoil * .25, ly, 0, 'YXZ');
    if (P.downT > 0) { // pointed straight down past his hip for the down shot
      launcher.rotation.set(Math.PI / 2 - P.recoil * .2, P.yaw, 0, 'YXZ');
      launcher.position.copy(_v).addScaledVector(right, RPG.out).add(new THREE.Vector3(0, -.25, 0)).addScaledVector(new THREE.Vector3(fx, 0, fz), .15);
    }
    launcher.visible = P.rollT <= 0 && weapon() === 'rpg' && !swinging();
    pick.visible = P.swingT < SWING.dur + .05 || !!P.slam || P.slamAfter > 0 || (!!P.mel && MEL.style === 'SWORD');
    { const has = saberMount(RECS[charId]); if (SABERM.root) SABERM.root.visible = has && MEL.style === 'SWORD' && !!P.mel && !selecting; // (build 168) his saber, left hand, only while swinging
      pickParts.visible = MEL.style !== 'SWORD'; swordParts.visible = MEL.style === 'SWORD' && !has; }
    swordGlow(dt);
    // ARMS ANIMATING (flip, float, a swing's wind-down): the launcher goes INTO HIS RIGHT HAND (weapon_root_right) and turns with it,
    // blended over HANDK.rate so it never pops; holding / aiming it rides the shoulder as above
    aimChest();
    P.handK = damp(P.handK || 0, P.holdUp && !P.posedRpg ? 0 : 1, HANDK.rate, dt); // his RPG pose holds it IN HAND, exactly as he placed it
    const wr = handBone();
    if (P.handK > .001 && wr) {
      wr.getWorldQuaternion(_wq); _wq.multiply(HANDK.q);
      const gp = RPG.gripR.clone().applyQuaternion(_wq);
      wr.getWorldPosition(_a).sub(gp);
      launcher.position.lerp(_a, P.handK); launcher.quaternion.slerp(_wq, P.handK);
    }
    if (launcher.visible && P.holdUp && !P.posedRpg) rpgHold(right, new THREE.Vector3(fx, 0, fz));
    pistolDraw(right, new THREE.Vector3(fx, 0, fz)); longGunUpdate(); gunLights(dt); headLamps(dt);
  } else { launcher.visible = false; pick.visible = false; swordGlow(dt); }

  // the CAMERA button EASES between its two views (every number glides toward the target view)
  let camRate = 3.2;
  if (camMode === 'auto') { const A = CAMAUTO, air = !P.grounded;
    A.airT = air ? A.airT + dt : 0; A.gndT = air ? 0 : A.gndT + dt;
    if (A.gndT > .05 && !JET.on) A.jumped = A.out ? A.jumped : false;
    if (!A.out && A.jumped && A.airT > A.outAfter) A.out = true; else if (A.out && A.gndT > A.inAfter) { A.out = false; A.jumped = false; }
    A.k = clamp(A.k + (A.out ? dt / A.outT : -dt / A.inT), 0, 1); const e = A.k * A.k * A.k * (A.k * (A.k * 6 - 15) + 10);
    const c = CAMS.close, t = CAMS.top; for (const k in c) A.blend[k] = c[k] + (t[k] - c[k]) * e;
    camTo = A.blend; camRate = 8; }
  for (const k in camTo) CAM[k] = damp(CAM[k], camTo[k], camRate, dt);
  // camera: high three-quarter view, leading a little toward the aim
  // (his, build 76: "her origin is well behind her... spin the left stick in the air"): the look point used to lead along the STICK, so
  // spinning it swung the camera's aim in a circle round her and she seemed to orbit a point behind. Now it leads along where she is
  // actually GOING (her smoothed velocity), not at all mid-flip, and eases in slowly
  P.camLead = P.camLead || new THREE.Vector3(); _v.set(P.vel.x, 0, P.vel.z).multiplyScalar(P.aflip ? 0 : CAM.lead * .55 / RUN);
  P.camLead.x = damp(P.camLead.x, _v.x, 2.5, dt); P.camLead.z = damp(P.camLead.z, _v.z, 2.5, dt);
  const lead = aimNow ? aimW.clone().multiplyScalar(CAM.lead) : P.camLead.clone();
  camLook.set(damp(camLook.x, P.pos.x + lead.x, 6, dt), damp(camLook.y, P.pos.y + CAM.look, 5, dt), damp(camLook.z, P.pos.z + lead.z, 6, dt));
  // SAME SIZE ON SCREEN IN BOTH ORIENTATIONS. Portrait is the reference (fov 50, 19 back / 15 up). A landscape screen is short, so the
  // same vertical fov shrank him by the aspect ratio; there the lens narrows a little (CAM.landFov) and the camera comes in so the
  // pixels per metre match portrait's, and the extra width is simply more world to the left and right.
  const short = Math.min(innerWidth, innerHeight), tall = Math.max(innerWidth, innerHeight);
  const portrait = innerHeight >= innerWidth;
  const fov = portrait ? CAM.fov : CAM.landFov;
  if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
  const z = portrait ? 1 : (Math.tan(CAM.fov * Math.PI / 360) / Math.tan(fov * Math.PI / 360)) * (short / tall);
  const dist = CAM.dist * z, hgt = CAM.hgt * z;
  camPos.copy(camLook).addScaledVector(camF, -dist * .72).add(new THREE.Vector3(0, hgt, 0));
  TPS.k = damp(TPS.k || 0, TPS.on && !selecting ? 1 : 0, 6, dt);
  if (TPS.k > .001) { // over the shoulder: pivot at her head height off her right shoulder, the camera back along the yaw + pitch
    const cp = Math.cos(TPS.pitch), sp = Math.sin(TPS.pitch);
    _t.set(P.pos.x, P.pos.y + TPS.hgt, P.pos.z).addScaledVector(camR, TPS.side);
    _k.copy(_t).addScaledVector(camF, -TPS.dist * cp).add(_cc.set(0, TPS.dist * sp, 0));
    camPos.lerp(_k, TPS.k); TPS.look = (TPS.look || new THREE.Vector3()).copy(_t).addScaledVector(camF, 10 * cp).add(_cc.set(0, -10 * sp + .4, 0));
  }
  camera.position.copy(camPos);
  if (shake > .001) { camera.position.add(new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(shake * .45)); shake = damp(shake, 0, 7, dt); }
  _v.copy(camLook).addScaledVector(camF, CAM.ahead * z); if (TPS.k > .001) _v.lerp(TPS.look, TPS.k); camera.lookAt(_v);
  selLights(selecting, dt);
  if (selecting) { // the select stage: a close, slightly low view; he stands turned 3/4 (SEL.yaw) so the shouldered RPG reads side-on
    P.yaw = SEL.yaw; selRoot.rotation.y = SEL.yaw;
    const portraitS = innerHeight >= innerWidth, back = portraitS ? 4.6 : 3.5, t = clock * .15;
    const sy = selRoot.position.y;
    camera.position.set(.35 + Math.sin(t) * .25, sy + 1.25, back); camera.lookAt(portraitS ? 0 : 1.15, sy + (portraitS ? .85 : 1.0), 0); // landscape: look to his left so he stands left of the UI
    camLook.set(P.pos.x, P.pos.y + 1, P.pos.z);
  }
  timeTick(dt);
  sun.position.copy(P.pos).add(TIME.sunOff); sun.target.position.copy(P.pos);
  fill.position.copy(P.pos).sub(TIME.sunOff).setY(P.pos.y + 20); fill.target.position.copy(P.pos);

  updateRockets(dt);
  updateBullets(dt); updateFlash(dt); updateOrbs(dt); GLOWU.uGT.value = clock; if (ROOFP.tip) ROOFP.tip.material.color.setRGB(...(clock % 1.6 < .5 ? [3, .5, 2.2] : [.25, .05, .2]));
  { const P = player, b4 = P.swapT; P.swapT += dt; if (b4 < SWAP.half && P.swapT >= SWAP.half) { setWeapon(P.swapTo); sfxClink(); } }
  updateThrow(dt);
  updateGrenades(dt);
  updateJet(dt);
  updateRebuild(dt);
  updateGolems(dt); updateRobots(dt); updateKasas(dt); updateWasps(dt); updateGreens(dt); updateSky(dt); updateMechShots(dt); updateSparks(dt); hpTick(dt); powerTick(dt); bootFx(dt); landTick(); bombBtnTick(); updateSteps(dt); updateFire(dt); { const k = .8 + .35 * Math.sin(clock * 2.6); golemGlow.color.setRGB(.25 * k, 1.9 * k, 2.2 * k); }
  updateNightLights(dt);
  updateSaucers(dt);
  updateChunks();
  updateAppear(dt);
  ground.position.set(Math.round(P.pos.x / 8) * 8, 0, Math.round(P.pos.z / 8) * 8);
  updateDebris(dt);
  updateParts(dt);
  flash.intensity = damp(flash.intensity, 0, 9, dt);
}

buildLevel();
camLook.set(player.pos.x, 1, player.pos.z);
// ---------------------------------------------------------------- SHADER PRE-WARM (his: in Korajin "compiling shaders was the biggest hiccup").
// Behind the loading card, every piece that only appears mid-play is shown for ONE frame and drawn through BOTH paths (the look's post target
// and the plain canvas: different program variants), so its shader compiles now, not the first time a rocket flies or night falls.
// Lights never get added later (the night pool + the gun light exist from boot), so nothing recompiles on a light count change either.
// ---------------------------------------------------------------- GI: GROUND RADIANCE CASCADES (build 99, gi.js; Korajin's light cascade)
// The map is rebuilt every GIM.every s round her: OCCLUDERS = every block / static box in the lowest GIM.occH m; EMITTERS = the neon blocks
// (pillar strips, trim bands, glass, door frames -- weaker the higher they sit), lamps, crystals, orbs, the reactor, the waterfall pool.
const GI = makeGI(renderer, { N: 256, W: 48, farN: 128, farW: 144, K: 1.5, K2: .85, xf: .22, H: 1.8, Hb: .55 });
const GIM = { every: .3, t: 0, farEvery: 1.2, ft: 0, occH: 1.6, emitH: 7 };
const GICOL = { pj1: [.2, .95, 1, 1.2], pj2: [1, .18, .75, 1.3], pj4: [.25, .9, 1, .7], pj9: [1, .18, .75, 1.3], pj8: [.3, .9, 1, .35] }; // r, g, b, strength
const _gc = new THREE.Color();
// one pass over the level fills a field (near: every GIM.every s; far: every GIM.farEvery s, ~3x the area at ~1 m texels)
function giFill(F) {
  const P = player; F.begin(P.pos.x, P.pos.z);
  for (const c of cells.values()) { const x = c.i * CELL, z = c.k * CELL, y = c.j * CELL; if (!F.inside(x, z)) continue;
    const e = GICOL[c.fam]; if (e && y < GIM.emitH) { _gc.setRGB(e[0], e[1], e[2]); F.emit(x + CELL / 2, z + CELL / 2, CELL * .6, _gc, e[3] * Math.exp(-y / 3)); continue; }
    if (y < GIM.occH) F.occ(x, z, x + CELL, z + CELL); }
  for (const b of STATIC) if (b.min.y < GIM.occH && b.max.y - Math.max(b.min.y, 0) > .5 && F.inside(b.min.x, b.min.z, 400)) F.occ(b.min.x, b.min.z, b.max.x, b.max.z);
  for (const L of LAMPS) F.emit(L.pos.x, L.pos.z, .7, _gc.setHex(L.col), 2.2);
  for (const b of barrels) if (b.alive) F.emit(b.pos.x, b.pos.z, .6, _gc.setRGB(1, .45, .12), 2.4); // (build 126) the barrel fires
  for (const C of CRYSTALS) F.emit(C.pos.x, C.pos.z, .7, _gc.setHex(C.col), 1.5);
  for (const O of ORBS) if (O.g.visible) F.emit(O.g.position.x, O.g.position.z, .5, _gc.setHex(ORB_KINDS[O.kind].a), 1.6);
  F.emit(2.45, -21.75, .45, _gc.setRGB(1, .2, .8), 2.5);   // the reactor canister
  F.emit(0, -24.7, 1, _gc.setRGB(.2, .95, 1), 1.4);        // the waterfall pool
  F.end();
}
function giMap(dt) {
  if (!GI.on) return; GIM.t -= dt; GIM.ft -= dt;
  if (GIM.t <= 0) { GIM.t = GIM.every; giFill(GI.near); }
  if (GIM.ft <= 0) { GIM.ft = GIM.farEvery; giFill(GI.far); }
}
function giSweep(root) { root.traverse(o => { if (!o.isMesh || !o.material) return; for (const m of [].concat(o.material)) if (m.isMeshStandardMaterial || m.isMeshPhysicalMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial) GI.patch(m, o.isSkinnedMesh); }); }
function warmAll() {
  giSweep(scene);
  const t0 = performance.now(), shown = [], tmp = new THREE.Group();
  tmp.position.copy(camera.position).addScaledVector(camera.getWorldDirection(new THREE.Vector3()), 6);
  const r = new THREE.Group(); r.add(new THREE.Mesh(rocketGeo, rocketMat), new THREE.Mesh(noseGeo, noseMat)); tmp.add(r);
  const nd = new THREE.Mesh(nadeGeo, nadeMat); nd.position.x = 1; tmp.add(nd, new THREE.Mesh(new THREE.SphereGeometry(.035, 6, 4), nadeLed));
  scene.add(tmp);
  const showAll = root => root.traverse(o => { if (!o.visible) { o.visible = true; shown.push(o); } });
  showAll(scene); showAll(stage);
  const dc = debMesh.count, rc = rainMesh.count; debMesh.count = Math.max(1, dc); rainMesh.count = Math.max(1, rc);
  kSweep(scene); kSweep(stage);
  try { postDraw(renderer, scene, camera); renderer.render(scene, camera); postDraw(renderer, stage, camera); renderer.render(stage, camera); } catch (e) { console.warn('warm', e); }
  for (const o of shown) o.visible = false;
  debMesh.count = dc; rainMesh.count = rc; scene.remove(tmp);
  console.log('[warm] programs', renderer.info.programs.length, Math.round(performance.now() - t0) + ' ms');
}
setTimeout(() => spawnRobot(...ROBOT.spawn), 1500); // (build 104) the robot
setTimeout(() => { for (const h of KASA.homes) spawnKasa(...h); }, 2200);
setTimeout(warmPickups, 1200); // (build 141) compile the pickups' shaders at boot, not mid-fight
// // (build 135) his KASA enemies
setTimeout(() => { for (const [x, z, n] of WASP.swarms) for (let q = 0; q < n; q++) spawnWasp(x + rand(-3, 3), z + rand(-3, 3), [x, z]); }, 2600); // (build 137) his wasps
// PERF (build 91, his: "we don't have a frame rate counter... behind a little button"): tap the BUILD badge -> FPS, the worst frame, draw
// calls, triangles, shader programs, and A/B switches to find what costs (SHADOWS, RESOLUTION, GLOW LOOK). Remembered on the phone.
const SHMODE = { chars: true };
const PERF = { on: false, n: 0, t: 0, worst: 0, fps: 0, el: null, cpu: 0, hold: 0 };
const BENCH = { on: false }; let benchStart = () => {};
// DYNAMIC RESOLUTION: every DRES.every s, the average frame decides -- slower than DRES.slow ms steps the ratio down, faster than DRES.fast
// steps it up (each step resizes the render targets once, so it moves rarely and only by DRES.step)
const DRES = { auto: true, r: 1.25, min: .9, max: 1.6, step: .125, every: 1.5, slow: 21, fast: 14.5, t: 0, n: 0, ms: 0 };
function dresTick(ms) {
  if (!DRES.auto || BENCH.on || selecting) { DRES.t = DRES.n = DRES.ms = 0; return; }
  DRES.t += ms; DRES.n++; DRES.ms += ms; if (DRES.t < DRES.every * 1000) return;
  const avg = DRES.ms / DRES.n; DRES.t = DRES.n = DRES.ms = 0;
  const to = avg > DRES.slow ? Math.max(DRES.min, DRES.r - DRES.step) : avg < DRES.fast ? Math.min(DRES.max, DRES.r + DRES.step) : DRES.r;
  if (to !== DRES.r && Math.min(devicePixelRatio, to) !== renderer.getPixelRatio()) { DRES.r = to; renderer.setPixelRatio(Math.min(devicePixelRatio, to)); renderer.setSize(innerWidth, innerHeight); } else DRES.r = to;
}
renderer.info.autoReset = false;
{ const st = (() => { try { return JSON.parse(localStorage.getItem('jax.perf') || '{}'); } catch (e) { return {}; } })();
  const save = () => { try { localStorage.setItem('jax.perf', JSON.stringify(st)); } catch (e) {} };
  const badge = document.getElementById('build'); badge.style.pointerEvents = 'auto'; badge.style.cursor = 'pointer';
  const box = document.createElement('div'); box.id = 'perf'; document.body.appendChild(box);
  // SHADOWS (build 94, his phone: shadows ON 18 fps / 441 draws, OFF 42 fps / 252 draws -- the shadow pass redrew all ~10k blocks):
  // CHARACTERS (default) = only the characters, golems and barrels cast; ALL = everything as before; OFF. Swept every .5 s (shadowSweep).
  if (st.shadow === undefined || st.shadow === 1) st.shadow = 2;
  box.innerHTML = '<div id="perfnums"></div><div class="prow"><button data-p="shadow">SHADOWS</button><button data-p="res">RES</button><button data-p="look">GLOW LOOK</button><button data-p="gi">GI</button><button data-p="melee">MELEE</button><button data-p="tune">LOOK TUNING &#9656;</button><div id="tune"></div><button data-p="bench">TEST (stand still 25 s)</button></div>';
  PERF.el = box.querySelector('#perfnums');
  const apply = () => {
    GI.setOn(st.gi !== 0); if (GI.on) GIM.t = GIM.ft = 0;
    const was = renderer.shadowMap.enabled; renderer.shadowMap.enabled = st.shadow !== 0; SHMODE.chars = st.shadow === 2; shadowSweep();
    if (was !== renderer.shadowMap.enabled) scene.traverse(o => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true; });
    // RES (build 98, his phone's TEST: RES 1.75 19 fps / RES 1 56 fps, cpu 3-11 ms -- the GPU is filling pixels): AUTO (default) holds
    // the frame near 60 by moving the pixel ratio between DRES.min and DRES.max; or a fixed 1.75 / 1.25 / 1
    if (st.res === undefined) st.res = 3;
    DRES.auto = st.res === 3; const r = DRES.auto ? DRES.r : [1.75, 1.25, 1][st.res]; renderer.setPixelRatio(Math.min(devicePixelRatio, r)); renderer.setSize(innerWidth, innerHeight);
    if (st.look === 0 && LOOK.mode === 'korajin') lookSet('plain'); if (st.look === 1 && LOOK.mode !== 'korajin') lookSet('korajin');
    for (const b of box.querySelectorAll('[data-p]')) { const k = b.dataset.p; if (k === 'bench') continue; b.textContent = k === 'shadow' ? 'SHADOWS ' + ['OFF', 'ALL', 'CHARACTERS'][st.shadow] : k === 'res' ? 'RES ' + (DRES.auto ? 'AUTO' : r) : k === 'gi' ? 'GI (light cascade) ' + (GI.on ? 'ON' : 'OFF') : k === 'tune' ? b.innerHTML : k === 'melee' ? 'MELEE: ' + MEL.style : 'GLOW LOOK ' + (LOOK.mode === 'korajin' ? 'ON' : 'OFF'); } };
  for (const b of box.querySelectorAll('[data-p]')) b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const k = b.dataset.p;
    if (k === 'shadow') st.shadow = [1, 2, 0][st.shadow]; // OFF -> ALL -> CHARACTERS -> OFF
    if (k === 'res') st.res = (st.res + 1) % 4; // 1.75 -> 1.25 -> 1 -> AUTO
    if (k === 'look') st.look = LOOK.mode === 'korajin' ? 0 : 1;
    if (k === 'gi') st.gi = st.gi === 0 ? 1 : 0;
    if (k === 'melee') { MEL.style = { SWORD: 'FISTS', FISTS: 'PICK', PICK: 'SWORD' }[MEL.style]; try { localStorage.setItem('jax.melee3', MEL.style); } catch (e) {} }
    if (k === 'tune') { box.querySelector('#tune').classList.toggle('on'); return; }
    if (k === 'bench') { benchStart(); return; }
    save(); apply(); sfxSet('ui', .5, 1.1, 1.2); });
  badge.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); PERF.on = !PERF.on; box.classList.toggle('on', PERF.on); st.open = PERF.on ? 1 : 0; save(); });
  if (st.open) { PERF.on = true; box.classList.add('on'); }
  setTimeout(apply, 0);
  // LOOK TUNING (build 100, his: "I want to mess with the look... all the stuff we did in KORAJIN"): every post / GI knob as a row with - and +,
  // remembered on the phone (jax.look2). AA cycles OFF / FXAA / MSAA (4x, WebGL2) / MSAA+FXAA.
  setTimeout(() => { // (GI is declared further down the file)
  const TUNE = [
    ['AA', 'aa', ['OFF', 'FXAA', 'MSAA', 'MSAA+FXAA']],
    ['SHARPEN', 'sharpen', 0, 1, .05], ['BLOOM', 'bloomK', 0, 1.6, .05], ['BLOOM THRESH', 'bloomT', .3, 2.5, .05],
    ['SATURATION', 'sat', .5, 1.7, .02], ['EXPOSURE', 'exposure', .5, 1.8, .02], ['VIGNETTE', 'vig', 0, 1, .05],
    ['GI STRENGTH', 'giK', 0, 5, .1], ['GI HEIGHT', 'giH', .4, 5, .1], ['RES AUTO MAX', 'dmax', 1, 2, .125]];
  const LDEF = { aa: KL.aa, sharpen: KL.sharpen, bloomK: KL.bloomK, bloomT: KL.bloomT, sat: KL.sat, exposure: KL.exposure, vig: KL.vig, giK: GI.K, giH: GI.U.uGiH.value, dmax: DRES.max };
  const LT = Object.assign({}, LDEF, (() => { try { return JSON.parse(localStorage.getItem('jax.look2') || '{}'); } catch (e) { return {}; } })());
  const lApply = () => { KL.aa = LT.aa; KL.sharpen = LT.sharpen; KL.bloomK = LT.bloomK; KL.bloomT = LT.bloomT; KL.sat = LT.sat; KL.exposure = LT.exposure; KL.vig = LT.vig;
    GI.K = LT.giK; if (GI.on) GI.U.uGiK.value = GI.K; GI.U.uGiH.value = LT.giH; DRES.max = LT.dmax;
    try { localStorage.setItem('jax.look2', JSON.stringify(LT)); } catch (e) {} lDraw(); };
  const tune = box.querySelector('#tune');
  const lDraw = () => { tune.innerHTML = TUNE.map(([n, k]) => `<div class="trow"><span>${n}</span><button data-t="${k}" data-d="-1">&minus;</button><b>${typeof LT[k] === 'number' ? +LT[k].toFixed(3) : LT[k]}</b><button data-t="${k}" data-d="1">+</button></div>`).join('') + '<button data-t="reset">RESET LOOK</button>'; };
  tune.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); e.stopPropagation(); sfxSet('ui', .4, 1.1, 1.2);
    const k = b.dataset.t; if (k === 'reset') { Object.assign(LT, LDEF); lApply(); return; }
    const row = TUNE.find(r => r[1] === k), d = +b.dataset.d;
    if (Array.isArray(row[2])) { const L = row[2]; LT[k] = L[(L.indexOf(LT[k]) + d + L.length) % L.length]; }
    else LT[k] = clamp(Math.round((LT[k] + d * row[4]) / row[4]) * row[4], row[2], row[3]);
    lApply(); });
  lApply();
  }, 0);
  // THE TEST (build 96, his: "I don't really know honestly"): one tap runs five set-ups for 4 s each (1 s to settle, 3 s measured) with the
  // camera where it is, then lists the average frame time of each, and the CPU part of it (game code + issuing draws). Frame >> CPU =
  // the GPU is the limit (pixels: resolution, glow, shaders); frame ~ CPU = the code is the limit.
  const CFG = [['AS SET', {}], ['SHADOWS OFF', { shadow: 0 }], ['GLOW OFF', { look: 0 }], ['RES 1', { res: 2 }], ['RES 1.25', { res: 1 }], ['GI OFF', { gi: 0 }], ['ALL OFF', { shadow: 0, look: 0, res: 2, gi: 0 }]];
  benchStart = () => { if (BENCH.on) return; BENCH.on = true; BENCH.i = -1; BENCH.rows = []; BENCH.saved = { ...st, look: LOOK.mode === 'korajin' ? 1 : 0 }; next(); };
  const next = () => { BENCH.i++; for (const k of Object.keys(st)) delete st[k]; Object.assign(st, BENCH.saved);
    if (BENCH.i >= CFG.length) { BENCH.on = false; apply(); PERF.el.innerHTML = '<b>TEST</b> (avg frame / cpu)<br>' + BENCH.rows.join('<br>'); PERF.hold = 8000; return; }
    Object.assign(st, CFG[BENCH.i][1]); apply(); BENCH.t = 0; BENCH.n = 0; BENCH.ms = 0; BENCH.cpu = 0; };
  BENCH.step = (ms, cpu) => { BENCH.t += ms; if (BENCH.t < 1500) return; BENCH.n++; BENCH.ms += ms; BENCH.cpu += cpu;
    PERF.el.innerHTML = '<b>TESTING</b> ' + (BENCH.i + 1) + '/' + CFG.length + ' ' + CFG[BENCH.i][0];
    if (BENCH.t >= 4500) { BENCH.rows.push(`${CFG[BENCH.i][0]}: ${Math.round(1000 * BENCH.n / BENCH.ms)} fps (${(BENCH.ms / BENCH.n).toFixed(0)} / ${(BENCH.cpu / BENCH.n).toFixed(0)} ms)`); next(); } }; }
function shadowSweep() { scene.traverse(o => { if (!o.isMesh) return; const u = o.userData; if (u.cs0 === undefined) u.cs0 = o.castShadow; o.castShadow = SHMODE.chars ? !!(u.shKeep && u.cs0) : u.cs0; }); }
function perfTick(ms, cpu) {
  dresTick(ms);
  if (BENCH.on) { BENCH.step(ms, cpu); return; }
  if (PERF.hold > 0) { PERF.hold -= ms; return; }
  PERF.n++; PERF.t += ms; PERF.cpu += cpu; PERF.worst = Math.max(PERF.worst, ms);
  if (PERF.t >= 500) { if (PERF.on) { const i = renderer.info;
      PERF.el.innerHTML = `<b>${Math.round(PERF.n * 1000 / PERF.t)}</b> FPS &nbsp; worst ${Math.round(PERF.worst)} ms<br>${i.render.calls} draws &nbsp; ${(i.render.triangles / 1000).toFixed(0)}k tris<br>${i.programs ? i.programs.length : 0} shaders &nbsp; ${renderer.getPixelRatio().toFixed(2)}x &nbsp; cpu ${(PERF.cpu / PERF.n).toFixed(0)} ms`; }
    PERF.n = 0; PERF.t = 0; PERF.cpu = 0; PERF.worst = 0; }
}
let last = performance.now();
renderer.setAnimationLoop(() => {
  const now = performance.now(); const dt = Math.min(.05, (now - last) / 1000); if (now - last < 250) perfTick(now - last, PERF.lastCpu || 0); last = now; renderer.info.reset();
  const hs = HST.t > 0; HST.t -= dt; update(DBG.dt || (hs ? dt * .05 : dt));
  if (DBG.camHook) DBG.camHook(camera, player);
  if (selecting) { updateStage(dt); lookRender(stage, dt); } else lookRender(scene, dt);
  PERF.lastCpu = performance.now() - now;
});
// a handle for the headless pose checks (tools/posecheck_game.mjs): orbit the camera, drive the sticks, read state
// ---------------------------------------------------------------- THE LOOK: KORAJIN's render as the base (look.js). The star button is the
// A/B: KORAJIN (default) or PLAIN (the raw render, the material patches faded out).
const LOOK = { mode: 'korajin' };
try { if (localStorage.getItem('jax.look3') === 'plain') LOOK.mode = 'plain'; } catch (e) {}
const ACCENTS = [[barrelBand, 0xffa020, 1.2]];
const lookBtn = document.getElementById('look');
function lookSet(m) {
  LOOK.mode = m; try { localStorage.setItem('jax.look3', m); } catch (e) {}
  // the SOFT patch (bands / shade tint / bevel) stays OFF, as Korajin's own default: on top of PAINTED it lit every box edge and silhouette
  // as a white fringe (isolated build 40: PAINTED alone and SOFT alone are clean, together they fringe)
  const on = m === 'korajin'; KL.on = on; LSU.uLsOn.value = 0; LOOKU.uLkLook.value = 0; // SELF-LIGHT off, as his Korajin presets (his, build 41)
  for (const [mat, col, k] of ACCENTS) { mat.emissive.setHex(on ? col : 0); mat.emissiveIntensity = k; }
  lookBtn.classList.toggle('on', on);
}
lookBtn.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); audio(); lookSet(LOOK.mode === 'korajin' ? 'plain' : 'korajin'); });
let lookSweep = 0;
function lookRender(sc, dt) {
  lookSweep -= dt; if (lookSweep <= 0) { lookSweep = .5; kSweep(sc); xraySweep(); if (SHMODE.chars) shadowSweep(); if (sc === scene) giSweep(sc); }
  if (sc === scene && GI.on) { giMap(dt); GI.run(); } // everything made since (chunks, rockets, characters) gets the patch
  if (!KL.on) { renderer.render(sc, camera); return; }
  postDraw(renderer, sc, camera);
}
lookSet(LOOK.mode);

// THE TITLE MENU ROW (his concept, build 82): LOAD (nothing to load yet -- says so), SETTINGS (one card for the toggles that used to sit
// round the HUD: camera, right stick, invert, time, glow look, volume), EXTRAS (the building-kit gallery)
{ const toast = document.getElementById('toast'); let tT = 0;
  const say = t => { toast.textContent = t; toast.classList.add('on'); clearTimeout(tT); tT = setTimeout(() => toast.classList.remove('on'), 1600); };
  const card = document.getElementById('settings'), vol = document.getElementById('setvol');
  const sync = () => { const cur = { rstep: ROBOT.stepped ? '1' : '0', sling: SLING.mode, cam: camMode, ctrl: CTRL.mode, inv: CTRL.inv ? '1' : '0', time: TIME.mode, look: LOOK.mode === 'korajin' ? 'korajin' : 'raw' };
    for (const b of card.querySelectorAll('[data-s]')) b.classList.toggle('on', cur[b.dataset.s] === b.dataset.v); vol.value = VOL; };
  for (const b of document.querySelectorAll('#selmenu [data-m]')) b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); audio(); sfxSet('ui', .5, 1.1, 1.2);
    const m = b.dataset.m; if (m === 'load') say('NO SAVES YET'); else if (m === 'settings') { sync(); card.classList.add('on'); } else if (m === 'extras') location.href = './kit.html'; });
  for (const b of card.querySelectorAll('[data-s]')) b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); audio(); sfxSet('ui', .5, 1.05, 1.15);
    const v = b.dataset.v; ({ rstep: () => { ROBOT.stepped = v === '1'; try { localStorage.setItem('jax.rstep', v); } catch (e) {} }, sling: () => { SLING.mode = v; try { localStorage.setItem('jax.sling', v); } catch (e) {} }, cam: () => setCam(v), ctrl: () => setCtrl(v), inv: () => setInv(v === '1'), time: () => setTime(v), look: () => lookSet(v === 'korajin' ? 'korajin' : 'plain') })[b.dataset.s](); sync(); });
  vol.addEventListener('input', () => setVol(+vol.value));
  document.getElementById('setclose').addEventListener('pointerdown', e => { e.preventDefault(); card.classList.remove('on'); });
  // (build 109) THE IN-GAME MENU: the same card, opened from the top bar while playing -- where the game's options collect from now on
  document.getElementById('menu').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); audio(); sfxSet('ui', .5, 1.1, 1.2); sync(); card.classList.add('on'); });
  card.addEventListener('pointerdown', e => { if (e.target === card) card.classList.remove('on'); }); }
const DBG = window.JAX = { camYawGet: () => camYaw, SABERM, STATIC, cellAt: (x, y, z) => cells.has(key(Math.floor(x / CELL), Math.floor(y / CELL), Math.floor(z / CELL))), hwKind, skyPads: () => skyPads, CHS: () => [...chunks.values()].map(c => [c.cx, c.cz, c.streets]), chunks, robotBits, get nadeTarget() { return nadeTarget; }, POWER, MECH2, hurtGolem, dropGreen, GREENS, SPARKS, wasps, WASP, waspHurt, dropCore, CAMAUTO, kasas, kbolts, KASA, spawnKasa, kasaHurt, robotFall, get CORES() { return CORES; }, JET, JETPK, ROBOANIM, STEPS, RECS, grenades, robotHurt, robots, MEL, golems, TPS, scene, renderer, player, camera, input, keys, pads, mouse, get model() { return model; }, get selecting() { return selecting; },
  swapTo: i => swapTo(i), get weapon() { return weapon(); }, pistol, FAM, cells, nade(k, x, z) { const g = groundUnder(x, z, 40); throwGrenade(new THREE.Vector3(x, g + .3, z), new THREE.Vector3(0, 0, 0), k); grenades.at(-1).fuse = .05; }, get act() { return act; }, get W() { return W; },
  LSU, LOOKU, KL, boom(x, y, z) { explode(new THREE.Vector3(x, y, z), 3.2, 1.35, 1, true); },
  play() { document.getElementById('selplay').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); }, camHook: null, dt: 0, THREE };
