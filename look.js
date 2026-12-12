// THE KORAJIN LOOK, ported as JAX's base render (his, Nov 29: "I want this look to be the base starting place for rendering").
// Lifted from colinwillow/korajin index.html (r180, the same three.js):
//  - postQuad / postDraw (LOOK.md "THE STANDARD"): the scene into a half-float target, FXAA + a light sharpen, half-res BLOOM (bright pass, two blur
//    passes, capped at 4 HDR), the warm + saturation grade, a vignette, then the renderer's own ACES tonemap + output colour space.
//  - lsPatch (LIGHT STYLE: PAINTED): the painted albedo feeds the emissive (self-light), the sun's diffuse is WRAPPED, a warm FILL on every surface,
//    a roughness floor (no plastic sheen).
//  - lookPatch (THE SOFT LOOK + THE SHADER BEVEL): soft light BANDS, the shade RECOLOURED toward blue-purple (brightness kept), a rim light on the
//    edges facing away (never on floors seen edge-on), and box edges rounded in the shader (geometry tagged with aBoxC / aBoxH).
//  - CREAMY's numbers for the grade and the lights (hemi sky / ground, the warm sun, the cool fill, the aerial blue).
import * as THREE from 'three';

export const KL = { msaaLow: true, bloomDiv: 2, /* (heat pass) the bloom chain's resolution: 2 = half (as before), 4 = quarter (1/16 the pixels; the blur step scales so the glow keeps its size) */
  // CREAMY (korajin): bloomK .32 / bloomT 1.05, vig .5, sat 1.18, warm (1.035, 1, .965), ACES at exposure 1, sharpen .28
  bloomK: .42, bloomT: 1.0, vig: .5, sat: 1.18, warm: new THREE.Vector3(1.035, 1.0, .965), sharpen: .28, exposure: 1.0,
  shade: { sky: 0xb4cbff, gnd: 0x7d8aa0, sun: 0xffdcae, fill: 0x9fc0ff }, fogCol: 0xbcd4ec,
  on: true, aa: 'FXAA', // (build 100) AA: OFF / FXAA / MSAA (4x multisampled scene target, WebGL2) / MSAA+FXAA
};

// ---------------------------------------------------------------- the material patches (one chained onBeforeCompile)
export const LSU = { uLsOn: { value: 1 }, uLsK: { value: .42 }, uLsWrap: { value: .6 }, uLsRough: { value: .85 }, uLsRimK: { value: 0 },
  uLsRimC: { value: new THREE.Color(1, .82, .62) }, uLsFill: { value: new THREE.Color(.16, .1, .07) }, uLsBand: { value: 0 },
  uSpec: { value: 0 } }; // JAX: the specular that survives (grazing-angle fresnel read as a WHITE FRINGE on every silhouette -- his 'white sheen')
export const LOOKU = { uLkLook: { value: 1 }, uLkBands: { value: 4 }, uLkBandK: { value: .3 }, uLkEdge: { value: .16 }, uLkTint: { value: new THREE.Color(.36, .26, .7) },
  uLkTintK: { value: .85 }, uLkBev: { value: .16 }, uLkBevOn: { value: 1 }, uLkRimK: { value: 0 }, uLkRimP: { value: 2.6 }, uLkRimC: { value: new THREE.Color(1, .9, .78) } };
const LOOKFS = `
  { float L0 = dot(outgoingLight, vec3(.299, .587, .114)); float bb = L0 * uLkBands, fb = fract(bb), sb = smoothstep(.5 - uLkEdge, .5 + uLkEdge, fb), Lb = (floor(bb) + sb) / uLkBands;
    float Lf = mix(L0, Lb, uLkBandK); vec3 lk = outgoingLight * (Lf / max(L0, 1e-3));
    float shd = 1.0 - smoothstep(.05, .75, Lf); vec3 tc = uLkTint / max(dot(uLkTint, vec3(.299, .587, .114)), 1e-3); lk = mix(lk, lk * tc, clamp(shd * uLkTintK, 0.0, 1.0));
    vec3 upV = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz); float rim = pow(1.0 - clamp(dot(geometryNormal, geometryViewDir), 0.0, 1.0), uLkRimP) * uLkRimK * (1.0 - smoothstep(.35, .85, dot(geometryNormal, upV)));
    lk += rim * mix(vec3(1.0), diffuseColor.rgb, .5) * uLkRimC * (.35 + .65 * Lf);
    outgoingLight = mix(outgoingLight, lk, uLkLook); }
`;
// every lit standard material: PAINTED + SOFT (+ BEVEL when its geometry is tagged). `m.userData.noLook` opts out.
export function kPatch(m) {
  if (!m || !m.isMeshStandardMaterial || m.userData.kP || m.userData.noLook) return;
  m.userData.kP = 1; const prev = m.onBeforeCompile, pk = m.customProgramCacheKey;
  m.onBeforeCompile = function (sh, r) {
    if (prev) prev.call(this, sh, r);
    let F = sh.fragmentShader;
    if (F.indexOf('#include <lights_physical_pars_fragment>') < 0 || F.indexOf('#include <opaque_fragment>') < 0) return;
    Object.assign(sh.uniforms, LSU, LOOKU);
    // PAINTED (lsPatch)
    F = F.replace('#include <lights_physical_pars_fragment>', THREE.ShaderChunk.lights_physical_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;',
        'float dotNLw = mix( dotNL, saturate( ( dot( geometryNormal, directLight.direction ) + uLsWrap ) / ( 1.0 + uLsWrap ) ), uLsOn ); float lsQ = dotNLw * 3.0; dotNLw = mix( dotNLw, ( floor( lsQ ) + smoothstep( .35, .65, fract( lsQ ) ) ) / 3.0, uLsBand ); vec3 irradiance = dotNLw * directLight.color;'))
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = mix( roughnessFactor, max( roughnessFactor, uLsRough ), uLsOn );')
      .replace('#include <aomap_fragment>', 'reflectedLight.directSpecular *= mix(1.0, uSpec, uLsOn); reflectedLight.indirectSpecular *= mix(1.0, uSpec, uLsOn);\n#include <aomap_fragment>')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * uLsK * uLsOn;')
      .replace('#include <opaque_fragment>', `{ float lsRim = pow( 1.0 - saturate( dot( normal, normalize( vViewPosition ) ) ), 3.0 );
    outgoingLight += uLsOn * ( uLsFill * diffuseColor.rgb + uLsRimK * lsRim * uLsRimC * ( .4 + .6 * diffuseColor.rgb ) ); }
` + LOOKFS + '#include <opaque_fragment>');
    // THE SHADER BEVEL (lookPatch m1978): only geometry carrying aBoxC / aBoxH (bevTag) rounds; everything else reads zeros = no bevel
    if (sh.vertexShader.indexOf('#include <begin_vertex>') >= 0 && F.indexOf('#include <normal_fragment_maps>') >= 0) {
      sh.vertexShader = 'attribute vec3 aBoxC; attribute vec3 aBoxH; varying vec3 vBevQ; varying vec3 vBevH; varying mat3 vBevNM;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vBevQ = position - aBoxC; vBevH = aBoxH; vBevNM = normalMatrix;');
      F = 'varying vec3 vBevQ; varying vec3 vBevH; varying mat3 vBevNM;\n' + F.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n if (vBevH.x > 0.0 && uLkBevOn * uLkLook > 0.001 && all(lessThan(abs(vBevQ), vBevH + 0.03))) { float br = min(uLkBev, min(vBevH.x, min(vBevH.y, vBevH.z)) * .9); vec3 inr = clamp(vBevQ, -(vBevH - br), vBevH - br); vec3 nr = vBevQ - inr; float nl = length(nr); if (nl > 1e-5) { vec3 nv = normalize(vBevNM * (nr / nl)); if (dot(nv, normal) > -0.2) normal = normalize(mix(normal, nv, uLkBevOn * uLkLook)); } }');
    }
    sh.fragmentShader = 'uniform float uSpec, uLsOn, uLsK, uLsWrap, uLsRough, uLsRimK, uLsBand; uniform vec3 uLsRimC, uLsFill;\nuniform float uLkLook, uLkBands, uLkBandK, uLkEdge, uLkTintK, uLkRimK, uLkRimP, uLkBev, uLkBevOn; uniform vec3 uLkTint, uLkRimC;\n' + F;
  };
  m.customProgramCacheKey = function () { return (pk ? pk.call(this) : '') + '|klook2'; };
  m.needsUpdate = true;
}
export function kSweep(root) { root.traverse(o => { const ms = o.material; if (!ms) return; (Array.isArray(ms) ? ms : [ms]).forEach(kPatch); }); }
// (the RIM, uLkRimK, is OFF as in Korajin's own default: on silhouettes it sparkled as a white dotted line -- his white_rim note)
// the bevel tag: a box geometry's centre + half-size on every vertex (from its CURRENT bounds)
const _a = new THREE.Vector3(), _b = new THREE.Vector3();
export function bevTag(g) {
  const n = g.attributes.position.count, C = new Float32Array(n * 3), H = new Float32Array(n * 3);
  g.computeBoundingBox(); const c = g.boundingBox.getCenter(_a), h = g.boundingBox.getSize(_b).multiplyScalar(.5);
  for (let i = 0; i < n; i++) { C[i * 3] = c.x; C[i * 3 + 1] = c.y; C[i * 3 + 2] = c.z; H[i * 3] = h.x; H[i * 3 + 1] = h.y; H[i * 3 + 2] = h.z; }
  g.setAttribute('aBoxC', new THREE.BufferAttribute(C, 3)); g.setAttribute('aBoxH', new THREE.BufferAttribute(H, 3)); return g;
}

// ---------------------------------------------------------------- the post pass (korajin postQuad / postDraw, the STANDARD subset)
let Q = null;
function postQuad(R) {
  if (Q) return Q;
  const VS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const m = new THREE.ShaderMaterial({
    uniforms: { tD: { value: null }, tB: { value: null }, uPx: { value: new THREE.Vector2() }, uFx: { value: 1 }, uSh: { value: 0 }, uBk: { value: 0 }, uVig: { value: 0 },
      uAsp: { value: 1 }, uWarm: { value: new THREE.Vector3(1, 1, 1) }, uSat: { value: 1 }, uExp: { value: 1 }, uWp: { value: new THREE.Vector4(.5, .5, 0, 0) },
      uWn: { value: 0 }, uWc: { value: new THREE.Vector3() }, uWa: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }, uWb: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) } }, /* GRID WARP LOCAL (src/03b_warp.js, KL.wsrc) */
    depthTest: false, depthWrite: false, vertexShader: VS,
    fragmentShader: `uniform sampler2D tD, tB; uniform vec2 uPx; uniform float uFx, uSh, uBk, uVig, uAsp, uSat, uExp; uniform vec3 uWarm; uniform vec4 uWp; uniform float uWn; uniform vec3 uWc; uniform vec4 uWa[8], uWb[8]; varying vec2 vUv;
      float L(vec3 c) { float l = dot(c, vec3(0.299, 0.587, 0.114)); return sqrt(l / (1.0 + l)); }
      vec3 nzC(vec3 c) { return clamp((any(isnan(c)) || any(isinf(c))) ? vec3(0.0) : c, vec3(0.0), vec3(64.0)); }   /* (build 512) the clamp too: iOS fast-math can compile isnan() away, and max / min still drop a NaN */
      vec3 T(vec2 u) { return nzC(texture2D(tD, u).rgb); }   /* every scene tap guarded: one NaN pixel (FXAA / sharpen neighbours) smeared a 3 px BLACK blot, a row of them a black line */
      void main() { vec3 cM = T(vUv); vec3 c = cM;
        if (uFx > 0.5) { vec3 cNW = T(vUv + vec2(-1., -1.) * uPx), cNE = T(vUv + vec2(1., -1.) * uPx), cSW = T(vUv + vec2(-1., 1.) * uPx), cSE = T(vUv + vec2(1., 1.) * uPx);
          float lNW = L(cNW), lNE = L(cNE), lSW = L(cSW), lSE = L(cSE), lM = L(cM), lMin = min(lM, min(min(lNW, lNE), min(lSW, lSE))), lMax = max(lM, max(max(lNW, lNE), max(lSW, lSE)));
          vec2 dir = vec2(-((lNW + lNE) - (lSW + lSE)), (lNW + lSW) - (lNE + lSE)); float red = max((lNW + lNE + lSW + lSE) * 0.03125, 1.0 / 128.0), rcp = 1.0 / (min(abs(dir.x), abs(dir.y)) + red);
          dir = clamp(dir * rcp, vec2(-8.0), vec2(8.0)) * uPx;
          vec3 cA = 0.5 * (T(vUv + dir * (1.0 / 3.0 - 0.5)) + T(vUv + dir * (2.0 / 3.0 - 0.5))), cB = cA * 0.5 + 0.25 * (T(vUv - dir * 0.5) + T(vUv + dir * 0.5));
          float lB = L(cB); c = (lB < lMin || lB > lMax) ? cA : cB;
          if (uSh > 0.0) { float edge = clamp((lMax - lMin) * 4.0, 0.0, 1.0); c = max(c + clamp(cM - 0.25 * (cNW + cNE + cSW + cSE), -0.12, 0.12) * uSh * (1.0 - edge), c * 0.75); } }
        else if (uSh > 0.0) { vec3 s4 = T(vUv + vec2(-1., -1.) * uPx) + T(vUv + vec2(1., -1.) * uPx) + T(vUv + vec2(-1., 1.) * uPx) + T(vUv + vec2(1., 1.) * uPx);
          c = max(c + clamp(cM - 0.25 * s4, -0.12, 0.12) * uSh, c * 0.75); }   /* (build 233, his: "rings... somehow there's an outline being drawn"): a thin HDR-bright line (the sky's neon rings, x2.2) made cM - its neighbours hugely NEGATIVE beside it, so the sharpen crushed those pixels to BLACK -- dashed black rings. The difference is clamped and a pixel can never drop below 75% of itself */   // (build 100) the sharpen without FXAA (AA OFF / MSAA)
        if (uWp.z > 0.002) { vec2 dq = (vUv - uWp.xy) * vec2(uAsp, 1.0); float d = length(dq), x = (d - uWp.w) * 14.0, w = exp(-x * x) * uWp.z;   /* (build 248) the COMBO ripple (05g, KL.warp): a ring pushing outward, split red / blue */
          if (w > 0.002) { vec2 o = dq / max(d, 1e-4) / vec2(uAsp, 1.0) * w * 0.012; c = vec3(T(vUv + o * 1.7).r, T(vUv + o).g, T(vUv + o * 0.3).b) * (1.0 + w * 0.18); } }
        if (uWn > 0.5) { vec2 ap = vec2(uAsp, 1.0), p = vUv * ap, off = vec2(0.0), offC = vec2(0.0);   /* GRID WARP LOCAL (03b, KL.wsrc): tracers part the air round their path, impacts / blasts throw a ring */
          for (int i = 0; i < 8; i++) { if (float(i) >= uWn) break; vec4 A = uWa[i], B = uWb[i]; vec2 a = A.xy * ap;
            if (B.z < 0.5) { vec2 ab = A.zw * ap - a; float t = clamp(dot(p - a, ab) / max(dot(ab, ab), 1e-7), 0.0, 1.0); vec2 q = p - a - ab * t; float d = length(q), x = d / B.x; vec2 o1 = q / max(d, 1e-5) * x * exp(-x * x) * B.y * (0.25 + 0.75 * t); off += o1; offC += o1; }
            else { vec2 q = p - a; float d = length(q), x = (d - B.w) / B.x; float pr = exp(-x * x); off += q / max(d, 1e-5) * pr * B.y; offC += q / max(d, 1e-5) * pr * A.z; } }   /* A.z: the ring's colour split, its own strength (03b, build 597) */
          offC *= mix(1.0, smoothstep(0.08, 0.34, length((vUv - uWc.xy) * ap)), uWc.z);   /* (build 511) during a slide the colour split clears round her */
          float m = length(off); if (m > 1e-4 || length(offC) > 1e-4) { off /= ap; offC /= ap; c = vec3(T(vUv - off - offC * 0.3).r, T(vUv - off).g, T(vUv - off + offC * 0.3).b) * (1.0 + min(m * 25.0, 0.3)); } }
        if (uBk > 0.0) c += texture2D(tB, vUv).rgb * uBk;
        c *= uWarm; if (uSat != 1.0) { float sl = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = max(mix(vec3(sl), c, uSat), 0.0); }
        if (uVig > 0.0) { vec2 q = (vUv - 0.5) * vec2(uAsp, 1.0); q *= 1.1 / length(vec2(uAsp, 1.0)); /* (his, 497: 'in widescreen it is so dark on the sides') the falloff is scaled by the screen DIAGONAL, so landscape matches portrait (unchanged at a phone's portrait aspect) */ c *= mix(1.0, smoothstep(1.05, 0.25, length(q) * 1.15), uVig); }
        c *= uExp;
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  // (heat pass) uOff > 0 (the quarter-res bloom): four bilinear taps, each thresholded, averaged -- every full-res pixel of the 4 x 4 block counts, so a
  // 1-pixel neon line still blooms evenly (one tap made it dotted)
  const bp = new THREE.ShaderMaterial({ uniforms: { tD: { value: null }, uT: { value: 1 }, uOff: { value: new THREE.Vector2() } }, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: VS,
    fragmentShader: 'uniform sampler2D tD; uniform float uT; uniform vec2 uOff; varying vec2 vUv; vec3 br(vec2 u) { vec3 c = texture2D(tD, u).rgb; if (any(isnan(c)) || any(isinf(c))) c = vec3(0.0); c = clamp(c, vec3(0.0), vec3(6e4)); float l = max(c.r, max(c.g, c.b)); float k = clamp((l - uT * 0.6) / (uT * 0.8), 0.0, 1.0); return min(c * k * k, vec3(4.0)); } void main() { vec3 c; if (uOff.x > 0.0) c = (br(vUv + uOff) + br(vUv - uOff) + br(vUv + vec2(uOff.x, -uOff.y)) + br(vUv + vec2(-uOff.x, uOff.y))) * 0.25; else c = br(vUv); gl_FragColor = vec4(c, 1.0); }' });
  const bl = new THREE.ShaderMaterial({ uniforms: { tD: { value: null }, uDir: { value: new THREE.Vector2() } }, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: VS,
    fragmentShader: 'uniform sampler2D tD; uniform vec2 uDir; varying vec2 vUv; void main() { vec3 c = texture2D(tD, vUv).rgb * 0.2270; c += (texture2D(tD, vUv + uDir * 1.3846).rgb + texture2D(tD, vUv - uDir * 1.3846).rgb) * 0.3162; c += (texture2D(tD, vUv + uDir * 3.2308).rgb + texture2D(tD, vUv - uDir * 3.2308).rgb) * 0.0703; gl_FragColor = vec4(c, 1.0); }' });
  const s = new THREE.Scene(), me = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); me.frustumCulled = false; s.add(me);
  Q = { s, me, m, bp, bl, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), rt: null, B: [], sz: new THREE.Vector2() };
  return Q;
}
/* (1636, his phone at the lowest auto resolution: everything soft, the HTML HUD sharp) PLAYER HI-RES: KL.hiK < 1 (set by 10 PLAYER HI-RES) = the canvas stays at
   its native size and only the WORLD renders at hiK of it; HER layer (KL.heroLayer: her root, every gun / arm / fx on her) is drawn at full size into her
   own target over the world's depth (upsampled, so walls in front still hide her), merged, and the bloom + grade + warps run on the merged image (so the
   post applies to her exactly as to the world). */
function hiPass(R, S, cam, q, W, H, hf, ms) { const k = KL.hiK, Wl = Math.max(1, Math.round(W * k)), Hl = Math.max(1, Math.round(H * k)), L = KL.heroLayer;
  const mk = (w, h, depth, dt) => { const t = new THREE.WebGLRenderTarget(w, h, { type: hf ? THREE.HalfFloatType : THREE.UnsignedByteType, depthBuffer: depth, stencilBuffer: depth }); if (dt) { t.depthTexture = new THREE.DepthTexture(w, h); t.depthTexture.format = THREE.DepthStencilFormat; t.depthTexture.type = THREE.UnsignedInt248Type; } return t; };
  if (!q.wr || q.wr.width !== Wl || q.wr.height !== Hl) { if (q.wr) { q.wr.depthTexture && q.wr.depthTexture.dispose(); q.wr.dispose(); } q.wr = mk(Wl, Hl, true, true); }
  if (!q.hr || q.hr.width !== W || q.hr.height !== H) { if (q.hr) { q.hr.depthTexture && q.hr.depthTexture.dispose(); q.hr.dispose(); } q.hr = mk(W, H, true, true); }
  const fx = !!KL.fxLayer; if (fx && (!q.tr || q.tr.width !== Wl || q.tr.height !== Hl)) { if (q.tr) q.tr.dispose(); q.tr = mk(Wl, Hl, true, false); }
  if (!q.rt || !q.rtHi || q.rt.width !== W || q.rt.height !== H) { if (q.rt) q.rt.dispose(); q.rt = mk(W, H, false, false); q.rtHi = 1; }   /* the MERGED image the post reads */
  if (!q.dz) { q.dz = new THREE.ShaderMaterial({ uniforms: { tZ: { value: null } }, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: 'uniform sampler2D tZ; varying vec2 vUv; void main() { gl_FragDepth = texture2D(tZ, vUv).r; gl_FragColor = vec4(0.0); }', depthTest: true, depthFunc: THREE.AlwaysDepth, depthWrite: true, colorWrite: false, toneMapped: false });
    q.zm = new THREE.ShaderMaterial({ uniforms: { tZ: { value: null }, tZh: { value: null } }, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: 'uniform sampler2D tZ; uniform sampler2D tZh; varying vec2 vUv; void main() { gl_FragDepth = min(texture2D(tZ, vUv).r, texture2D(tZh, vUv).r); gl_FragColor = vec4(0.0); }', depthTest: true, depthFunc: THREE.AlwaysDepth, depthWrite: true, colorWrite: false, toneMapped: false });
    /* (1645) the world's TRANSPARENT fx in front of her (KL.fxLayer: smoke, flashes, rain, sparks): drawn again, low res, against min(world, her) depth --
       only what is in front of her survives -- and laid over HER pixels only (everywhere else the world image already has them) */
    q.mg = new THREE.ShaderMaterial({ uniforms: { tW: { value: null }, tH: { value: null }, tT: { value: null }, uT: { value: 0 } }, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: 'uniform sampler2D tW; uniform sampler2D tH; uniform sampler2D tT; uniform float uT; varying vec2 vUv; void main() { vec4 h = texture2D(tH, vUv); float a = clamp(h.a, 0.0, 1.0); vec3 o = texture2D(tW, vUv).rgb * (1.0 - a) + h.rgb; if (uT > 0.5 && a > 0.0) { vec4 t = texture2D(tT, vUv); o = mix(o, o * (1.0 - clamp(t.a, 0.0, 1.0)) + t.rgb, a); } gl_FragColor = vec4(o, 1.0); }', depthTest: false, depthWrite: false, toneMapped: false }); }
  const mask = cam.layers.mask, ac = R.autoClear, bg = S.background, sau = R.shadowMap.autoUpdate, cc = R.getClearColor(new THREE.Color()), ca = R.getClearAlpha();
  try { cam.layers.disable(L); R.setRenderTarget(q.wr); R.render(S, cam);                       /* 1. the world, low res, without her */
    R.setRenderTarget(q.hr); R.setClearColor(0x000000, 0); R.clear(true, true, true);            /* 2. her target: clear, then the world's depth upsampled in */
    q.dz.uniforms.tZ.value = q.wr.depthTexture; q.me.material = q.dz; R.render(q.s, q.cam);
    cam.layers.set(L); R.autoClear = false; S.background = null; R.shadowMap.autoUpdate = false; R.render(S, cam);   /* 3. her, full res, depth-tested against it */
    if (fx) { R.setRenderTarget(q.tr); R.autoClear = ac; R.setClearColor(0x000000, 0); R.clear(true, true, true); q.zm.uniforms.tZ.value = q.wr.depthTexture; q.zm.uniforms.tZh.value = q.hr.depthTexture; q.me.material = q.zm; R.render(q.s, q.cam);
      cam.layers.set(KL.fxLayer); R.autoClear = false; if (KL.fxPre) KL.fxPre(); try { R.render(S, cam); } finally { if (KL.fxPost) KL.fxPost(); } }   /* (1758) fxPre: additive fx add colour but no ALPHA here (alpha = cover: it dimmed her behind a glow) */   /* 3b. the transparent fx in front of her, low res */
  } finally { cam.layers.mask = mask; R.autoClear = ac; S.background = bg; R.shadowMap.autoUpdate = sau; R.setClearColor(cc, ca); }
  q.mg.uniforms.tW.value = q.wr.texture; q.mg.uniforms.tH.value = q.hr.texture; q.mg.uniforms.uT.value = fx ? 1 : 0; q.mg.uniforms.tT.value = fx ? q.tr.texture : q.wr.texture; q.me.material = q.mg; R.setRenderTarget(q.rt); R.render(q.s, q.cam); }   /* 4. merged */
export function postDraw(R, S, cam) {
  const q = postQuad(R); R.getDrawingBufferSize(q.sz); const W = q.sz.x, H = q.sz.y, ex = R.extensions, hf = ex.has('EXT_color_buffer_half_float') || ex.has('EXT_color_buffer_float');
  /* (optimization pass) MSAA AT LOW RES: below a 1.0 pixel ratio (RES AUTO sinking toward its floor = the GPU can't keep up) the scene target takes 2
     samples, not 4 (KL.msaaLow, default on; perf panel MSAA AT LOW RES 2x / 4x) */
  const ms = (KL.aa === 'MSAA' || KL.aa === 'MSAA+FXAA') && R.capabilities.isWebGL2 ? (KL.msaaLow && R.getPixelRatio() < .999 ? 2 : 4) : 0;
  const mk = (w, h, depth, smp = 0) => new THREE.WebGLRenderTarget(w, h, { type: hf ? THREE.HalfFloatType : THREE.UnsignedByteType, depthBuffer: depth, stencilBuffer: depth, samples: smp }); // (stencil: the x-ray, build 127)
  const hi = KL.hiK > 0 && KL.hiK < .999 && KL.heroLayer && R.capabilities.isWebGL2;
  if (!hi && (!q.rt || q.rtHi || q.rt.width !== W || q.rt.height !== H || q.rt.samples !== ms)) { if (q.rt) q.rt.dispose(); q.rt = mk(W, H, true, ms); q.rtHi = 0; }
  const bd = KL.bloomDiv === 4 ? 2 : 1, bw = W >> bd, bh = H >> bd; /* bloom target size */
  if (!q.B.length || q.B[0].width !== bw || q.B[0].height !== bh) { for (const b of q.B) b.dispose(); q.B = [mk(bw, bh, false), mk(bw, bh, false)]; }
  const prevT = R.getRenderTarget();
  if (hi) hiPass(R, S, cam, q, W, H, hf, ms); else { R.setRenderTarget(q.rt); R.render(S, cam); }
  /* (frame-rate pass, his AA A/B: MSAA 56 fps, OFF 40, FXAA 39-52) the MSAA path ends with three's resolve, which INVALIDATES the multisample depth +
     stencil -- on a tile GPU they are never written out. The plain (OFF / FXAA) target kept its depth + stencil, so every frame the GPU stored a full-
     screen depth-stencil buffer nobody reads again. Nothing after this samples it (bloom + composite read the colour only): drop it the same way. */
  if (!hi && !ms && R.capabilities.isWebGL2) { const gl = R.getContext(); R.setRenderTarget(q.rt); try { gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.DEPTH_STENCIL_ATTACHMENT]); } catch (e) {} }
  // BLOOM: half-res bright pass, then a horizontal and a vertical blur
  q.me.material = q.bp; q.bp.uniforms.tD.value = q.rt.texture; q.bp.uniforms.uT.value = KL.bloomT; q.bp.uniforms.uOff.value.set(bd === 2 ? 1 / W : 0, bd === 2 ? 1 / H : 0); R.setRenderTarget(q.B[0]); R.render(q.s, q.cam);
  q.me.material = q.bl; q.bl.uniforms.tD.value = q.B[0].texture; q.bl.uniforms.uDir.value.set(1 / (W >> 1), 0); /* the same step in screen space at either size */ R.setRenderTarget(q.B[1]); R.render(q.s, q.cam);
  q.bl.uniforms.tD.value = q.B[1].texture; q.bl.uniforms.uDir.value.set(0, 1 / (H >> 1)); R.setRenderTarget(q.B[0]); R.render(q.s, q.cam);
  // the composite, to the screen (the renderer's ACES + sRGB apply here)
  const U = q.m.uniforms; q.me.material = q.m;
  U.tD.value = q.rt.texture; U.tB.value = q.B[0].texture; U.uPx.value.set(1 / W, 1 / H); U.uFx.value = KL.aa === 'FXAA' || KL.aa === 'MSAA+FXAA' ? 1 : 0; U.uSh.value = KL.sharpen; U.uBk.value = KL.bloomK;
  U.uVig.value = KL.vig; U.uAsp.value = W / Math.max(1, H); U.uWarm.value.copy(KL.warm); U.uSat.value = KL.sat; U.uExp.value = KL.exposure; if (KL.warp) { U.uWp.value.copy(KL.warp); U.uWp.value.z *= KL.wscr != null ? KL.wscr : 1; } else U.uWp.value.z = 0;   /* the combo ripple follows SCREEN WARP (03b) */
  { const S = KL.wsrc; U.uWn.value = S ? S.n : 0; if (S && S.c) U.uWc.value.copy(S.c); else U.uWc.value.z = 0; if (S) for (let i = 0; i < S.n; i++) { U.uWa.value[i].copy(S.a[i]); U.uWb.value[i].copy(S.b[i]); } } /* GRID WARP LOCAL (03b) */
  R.setRenderTarget(prevT); R.render(q.s, q.cam);
}
