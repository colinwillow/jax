// gi.js -- GROUND RADIANCE CASCADES for POWER JACKED (build 99, his: "in KORAJIN we put in the cascade thing... fake global illumination, it made it
// look really nice -- we should do that here"). A lean port of Korajin's zones/lightrc.js (Sannikov's 2.5D Radiance Cascades, as in Path of Exile 2):
//   1. SCENE MAP (CPU, a few times a second): an N x N top-down texture over W m round her, snapped to 16 texels so it never swims.
//      rgb = EMISSION (neon block strips, lamps, crystals, orbs, the reactor...), a = OCCLUDER (blocks and boxes in the lowest 1.6 m).
//      Built on the CPU from the cell grid + an emitter list -- no scene pass at all.
//   2. CASCADES (GPU, top down), 3. IRRADIANCE, 4. a blur -- run ONLY when the map changed (the level is mostly still), so it costs ~nothing a frame.
//   5. SAMPLE: giPatch(material) adds albedo x irradiance(world XZ) x K x exp(-height / H) to the emissive term: the ground and the feet / lower
//      walls / characters take the coloured light, fading up their height. A soft clip keeps it from ever blowing out to white.
import * as THREE from 'three';

const VS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const CASC = `varying vec2 vUv; uniform sampler2D uScene; uniform sampler2D uUp; uniform float uHasUp; uniform float uN; uniform float uI; uniform float uR0; uniform float uEK;
const float PI2 = 6.2831853;
void main() { vec2 px = floor(vUv * uN); float s = pow(2., uI + 1.), b = s, D = b * b; vec2 pr = floor(px / b), dd = px - pr * b; float d = dd.y * b + dd.x;
  vec2 c = (pr + .5) * s; float a = (d + .5) / D * PI2; vec2 dir = vec2(cos(a), sin(a));
  float t0 = uR0 * (pow(4., uI) - 1.) / 3., t1 = uR0 * (pow(4., uI + 1.) - 1.) / 3., L = t1 - t0, st = max(1., L / 10.); vec3 rad = vec3(0.); float T = 1.;
  for (int k = 0; k < 12; k++) { float t = t0 + (float(k) + .5) * st; if (t > t1) break; vec2 p = c + dir * t; if (p.x < 0. || p.y < 0. || p.x >= uN || p.y >= uN) break;
    vec4 sc = texture2D(uScene, (p + .5) / uN); if (max(sc.r, max(sc.g, sc.b)) > .004) { rad += sc.rgb * uEK; T = 0.; break; } if (sc.a > .5) { T = 0.; break; } }
  if (T > 0. && uHasUp > .5) { float s2 = s * 2., b2 = s2, G2 = uN / s2; vec2 q = c / s2 - .5, q0 = floor(q), f = q - q0; vec3 acc = vec3(0.);
    for (int j = 0; j < 4; j++) { vec2 o = vec2(float(j - (j / 2) * 2), float(j / 2)), qq = clamp(q0 + o, vec2(0.), vec2(G2 - 1.)); float w = (o.x > .5 ? f.x : 1. - f.x) * (o.y > .5 ? f.y : 1. - f.y); vec3 sum = vec3(0.);
      for (int m = 0; m < 4; m++) { float cd = d * 4. + float(m); vec2 cxy = vec2(mod(cd, b2), floor(cd / b2)); sum += texture2D(uUp, (qq * b2 + cxy + .5) / uN).rgb; }
      acc += sum * .25 * w; }
    rad += acc * T; }
  gl_FragColor = vec4(rad, T); }`;
const IRR = `varying vec2 vUv; uniform sampler2D uC0; uniform float uN;
void main() { vec2 pr = floor(vUv * uN * .5); vec3 s = vec3(0.); for (int j = 0; j < 4; j++) { vec2 o = vec2(float(j - (j / 2) * 2), float(j / 2)); s += texture2D(uC0, (pr * 2. + o + .5) / uN).rgb; }
  gl_FragColor = vec4(s * .25, 1.); }`;
const BLUR = `varying vec2 vUv; uniform sampler2D uT; uniform sampler2D uScene; uniform vec2 uD;
void main() { vec3 s = vec3(0.); float ws = 0.; for (int i = -4; i <= 4; i++) { vec2 u = vUv + uD * float(i); float w = exp(-float(i * i) / 8.) * (1. - texture2D(uScene, u).a * .9); s += texture2D(uT, u).rgb * w; ws += w; }
  gl_FragColor = vec4(clamp(s / max(ws, 1e-4), 0., 16.), 1.); }`;

export function makeGI(renderer, o = {}) {
  const G = { on: true, N: o.N || 256, W: o.W || 48, r0: 1, K: o.K ?? 1.4, H: o.H ?? 1.6, Hb: o.Hb ?? .55, soft: o.soft ?? 1.6, EK: 6, blurW: 1, mats: 0, runs: 0, dirty: true };
  const N = G.N, nc = Math.max(3, Math.min(6, Math.round(Math.log2(N)) - 3));
  const half = renderer.capabilities.isWebGL2 && (renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float'));
  const rt = (n, lin) => { const t = new THREE.WebGLRenderTarget(n, n, { type: half ? THREE.HalfFloatType : THREE.UnsignedByteType, format: THREE.RGBAFormat, minFilter: lin ? THREE.LinearFilter : THREE.NearestFilter, magFilter: lin ? THREE.LinearFilter : THREE.NearestFilter, depthBuffer: false, generateMipmaps: false }); return t; };
  const data = new Uint8Array(N * N * 4), sceneTex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat); sceneTex.magFilter = sceneTex.minFilter = THREE.NearestFilter; sceneTex.needsUpdate = true;
  const casc = []; for (let i = 0; i < nc; i++) casc.push(rt(N)); const irr = rt(N / 2, 1), tmp = rt(N / 2, 1), soft = rt(N / 2, 1);
  const mat = (fs, U) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: U, depthTest: false, depthWrite: false });
  const mC = mat(CASC, { uScene: { value: sceneTex }, uUp: { value: null }, uHasUp: { value: 0 }, uN: { value: N }, uI: { value: 0 }, uR0: { value: G.r0 }, uEK: { value: G.EK } });
  const mI = mat(IRR, { uC0: { value: casc[0].texture }, uN: { value: N } });
  const mB = mat(BLUR, { uT: { value: irr.texture }, uScene: { value: sceneTex }, uD: { value: new THREE.Vector2() } });
  const qs = new THREE.Scene(), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; qs.add(quad);
  // the uniforms every patched material reads (one writer: run)
  G.U = { uGiT: { value: soft.texture }, uGiO: { value: new THREE.Vector2() }, uGiS: { value: G.W }, uGiK: { value: G.K }, uGiH: { value: G.H }, uGiHb: { value: G.Hb }, uGiSoft: { value: G.soft }, uGiY: { value: 0 } };
  G.origin = [1e9, 1e9];
  // MAP: begin(cx, cz) -> clears + snaps the origin; occ(x0, z0, x1, z1) marks a box; emit(x, z, r, rgb, k) paints a disc; end() uploads
  const tx = G.W / N, snap = tx * 16;
  G.begin = (cx, cz) => { G.origin[0] = Math.floor((cx - G.W / 2) / snap) * snap; G.origin[1] = Math.floor((cz - G.W / 2) / snap) * snap; data.fill(0); };
  G.occ = (x0, z0, x1, z1) => { const a = Math.max(0, Math.floor((x0 - G.origin[0]) / tx)), b = Math.min(N - 1, Math.ceil((x1 - G.origin[0]) / tx) - 1);
    const c = Math.max(0, Math.floor((z0 - G.origin[1]) / tx)), d = Math.min(N - 1, Math.ceil((z1 - G.origin[1]) / tx) - 1);
    for (let z = c; z <= d; z++) for (let x = a; x <= b; x++) data[(z * N + x) * 4 + 3] = 255; };
  G.emit = (x, z, r, col, k) => { const px = (x - G.origin[0]) / tx, pz = (z - G.origin[1]) / tx, R = Math.max(1, r / tx); if (px < -R || pz < -R || px > N + R || pz > N + R) return;
    const v = Math.min(255, k * 255 / G.EK);
    for (let zz = Math.max(0, Math.floor(pz - R)); zz <= Math.min(N - 1, Math.ceil(pz + R)); zz++) for (let xx = Math.max(0, Math.floor(px - R)); xx <= Math.min(N - 1, Math.ceil(px + R)); xx++) {
      if ((xx - px) ** 2 + (zz - pz) ** 2 > R * R) continue; const i = (zz * N + xx) * 4;
      data[i] = Math.min(255, data[i] + col.r * v); data[i + 1] = Math.min(255, data[i + 1] + col.g * v); data[i + 2] = Math.min(255, data[i + 2] + col.b * v); } };
  G.end = () => { sceneTex.needsUpdate = true; G.U.uGiO.value.set(G.origin[0], G.origin[1]); G.dirty = true; };
  // THE PASS: cascades top down -> irradiance -> blur H + V. Only when the map changed.
  G.run = () => { if (!G.dirty) return; G.dirty = false; G.runs++;
    const prevRT = renderer.getRenderTarget(), prevAC = renderer.autoClear; renderer.autoClear = false;
    for (let i = nc - 1; i >= 0; i--) { const C = mC.uniforms; C.uI.value = i; C.uHasUp.value = i < nc - 1 ? 1 : 0; C.uUp.value = i < nc - 1 ? casc[i + 1].texture : sceneTex; quad.material = mC; renderer.setRenderTarget(casc[i]); renderer.render(qs, qc); }
    quad.material = mI; renderer.setRenderTarget(irr); renderer.render(qs, qc);
    const BU = mB.uniforms; quad.material = mB; BU.uT.value = irr.texture; BU.uD.value.set(G.blurW / (N / 2), 0); renderer.setRenderTarget(tmp); renderer.render(qs, qc);
    BU.uT.value = tmp.texture; BU.uD.value.set(0, G.blurW / (N / 2)); renderer.setRenderTarget(soft); renderer.render(qs, qc);
    renderer.setRenderTarget(prevRT); renderer.autoClear = prevAC; };
  G.setOn = on => { G.on = on; G.U.uGiK.value = on ? G.K : 0; };
  // THE SAMPLE: any lit material (instanced cells, skinned characters too). body = a character: the bounce reaches only its feet / shins.
  G.patch = (m, body) => { if (!m || m.userData.gi || m.isShaderMaterial || !('emissive' in m)) return 0; m.userData.gi = 1; G.mats++;
    const prev = m.onBeforeCompile, pk = m.customProgramCacheKey ? m.customProgramCacheKey.bind(m) : () => '';
    m.customProgramCacheKey = () => pk() + (body ? '|gib' : '|gi');
    m.onBeforeCompile = function (sh, r) { if (prev) prev.call(this, sh, r); Object.assign(sh.uniforms, G.U);
      if (sh.fragmentShader.indexOf('varying vec3 vGiW;') >= 0) return;
      sh.vertexShader = 'varying vec3 vGiW;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 gw = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          gw = instanceMatrix * gw;
        #endif
        vGiW = (modelMatrix * gw).xyz; }`);
      sh.fragmentShader = 'varying vec3 vGiW; uniform sampler2D uGiT; uniform vec2 uGiO; uniform float uGiS, uGiK, uGiH, uGiHb, uGiSoft, uGiY;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        if (uGiK > 0.) { vec2 lu = (vGiW.xz - uGiO) / uGiS; vec2 ed = min(lu, 1. - lu); float fe = clamp(min(ed.x, ed.y) * 8., 0., 1.);
          vec3 gl = texture2D(uGiT, lu).rgb * fe * exp(-max(vGiW.y - uGiY, 0.) / ${body ? 'uGiHb' : 'uGiH'});
          vec3 ge = max(gl * uGiK, 0.); totalEmissiveRadiance += diffuseColor.rgb * ge / (1. + ge / uGiSoft); }`); };
    m.needsUpdate = true; return 1; };
  return G;
}
