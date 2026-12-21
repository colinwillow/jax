// ================================================================ NIGHT ALLEY: LOOK TOON / REAL (Colin, Dec 21: "I'd like to see how we could push the realism
// in three.js"). An EXPERIMENT on the night alley sandbox, not a change to the game's look: perf MISC: NIGHT ALLEY: LOOK TOON (default) / REAL (jax.nalook).
// Same alley, same lamps, same layout -- only the look. Built one piece per build:
//   R1 (this)  PHYSICAL LIGHT: the alley in a MeshStandardMaterial patched with onBeforeCompile -- every lamp a physical SPOT in candela (inverse-square,
//              a soft cone + a cookie), every neon a physical point light (a windowed inverse-square), all through three's OWN BRDF (RE_Direct) in fixed
//              slots (no three.js lights added: nothing recompiles); WET materials (a water film with patchy gloss on the floor, puddles near mirror,
//              drips + grime on the walls), procedural BRICK / CONCRETE / ASPHALT bump normals (no textures: 0 extra samplers); ACES filmic tone
//              mapping in the shader with an EXPOSURE that lags + adapts to the light round the camera (an eye: slow into the dark, quicker into light).
//   R2..R5     shadows (baked per lamp + live maps on the nearest), the planar mirror floor, volumetric air light, the camera (TAA, bloom, lens, grain).
// THIRD-PARTY: techniques adapted from "Typhoon Container Port" (github.com/s045pd/typhoon-container-terminal), MIT License, Copyright (c) 2026 SkillBay
//   (https://skillbay.dev): the lamp-in-candela spot term + cookie through the material's own BRDF (its lights.js tt_lightAt), the wet ground's roughness
//   recipe (base -> a patchy water film -> near-mirror puddles, its ground.js), the adaptive exposure idea (its post.js). Re-written, not copied wholesale.
const NAR = { look: (() => { try { const v = localStorage.getItem('jax.nalook'); return v === 'REAL' || v === 'MIX' ? v : 'TOON'; } catch (e) { return 'TOON'; } })(), mat: null, toon: null, mesh: null, exp: .5, warm: false, err: null,
  cam: (() => { try { return localStorage.getItem('jax.nalcam') !== 'OFF'; } catch (e) { return true; } })(), air: (() => { try { return localStorage.getItem('jax.nalair') !== 'OFF'; } catch (e) { return true; } })(), mirror: (() => { try { return localStorage.getItem('jax.nalmirror') !== 'OFF'; } catch (e) { return true; } })(), shadows: (() => { try { return localStorage.getItem('jax.nalshadow') !== 'OFF'; } catch (e) { return true; } })(), cdPole: 420, cdWall: 260, cdNeon: 60, cdBill: 520 };
const NARU = { uLv: { value: Array.from({ length: NAL }, () => new THREE.Vector4()) }, uLcd: { value: Array.from({ length: NAL }, () => new THREE.Vector3()) }, uLdv: { value: new THREE.Vector3(0, -1, 0) },
  uNv: { value: Array.from({ length: NAN }, () => new THREE.Vector4()) }, uNcd: { value: Array.from({ length: NAN }, () => new THREE.Vector3()) }, uExp: { value: .5 },
  uHM: { value: null }, uHMo: { value: new THREE.Vector4() }, uShM0: { value: null }, uShM1: { value: null }, uShVP: { value: [new THREE.Matrix4(), new THREE.Matrix4()] }, uShI: { value: new THREE.Vector2(-1, -1) }, uShOn: { value: 1 }, uMir: { value: null }, uMirTM: { value: new THREE.Matrix4() }, uMirOn: { value: 0 }, uMixK: { value: 0 } };
const NARSM = `  float narSM(int s, vec3 p) { vec4 c = uShVP[s] * vec4(p, 1.); c.xyz /= c.w; vec2 uv = c.xy * .5 + .5; if (uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1. || c.z > 1.) return 1.; float z = c.z * .5 + .5, sh = 0.;
    vec2 tx = vec2(1. / 512.); for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) { vec4 pk = s == 0 ? texture2D(uShM0, uv + vec2(float(a), float(b)) * tx * 1.5) : texture2D(uShM1, uv + vec2(float(a), float(b)) * tx * 1.5); sh += step(z - .0015, unpackRGBAToDepth(pk)); }
    return sh / 9.; }   /* a live SHADOW MAP of her, 3x3 PCF */`;   /* after three's <packing> (it needs unpackRGBAToDepth) */
const NARGL = `uniform vec4 uLv[${NAL}], uNv[${NAN}]; uniform vec3 uLcd[${NAL}], uNcd[${NAN}], uLdv; uniform float uExp, uShOn; uniform sampler2D uHM, uShM0, uShM1, uMir; uniform mat4 uMirTM; uniform float uMirOn, uMixK; varying vec2 vUa, vSa; uniform vec4 uHMo; uniform mat4 uShVP[2]; uniform vec2 uShI; varying vec3 vWp; varying float vKr;
  float narHM(vec3 p, vec3 L) { vec3 d = L - p; float vis = 1.; for (int k = 1; k <= 14; k++) { float t = float(k) / 15.; vec3 q = p + d * t * t; vec2 uv = (q.xz - uHMo.xy) * uHMo.zw;   /* (Typhoon hmshadow idea) march the baked height map toward the lamp */
      float h = texture2D(uHM, uv).r * 25. + uGY; vis *= 1. - smoothstep(-.05, .25, h - q.y) * (1. - t * .5); } return clamp(vis, 0., 1.); }

  vec3 narBump(vec3 sp, vec3 sn, float h, float k) { vec3 sx = dFdx(sp), sy = dFdy(sp), r1 = cross(sy, sn), r2 = cross(sn, sx); float det = dot(sx, r1); vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2); return normalize(abs(det) * sn - g * k); }
  vec3 narACES(vec3 x) { x *= .6; return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }   /* ACES filmic (Narkowicz fit) */
  float narBrick(vec3 w, vec3 n) { float u = (abs(n.x) > .5 ? w.z : w.x), r = floor(w.y / .32), bx = fract((u + r * .5 * .9) / .9), by = fract(w.y / .32);
    return smoothstep(0., .06, bx) * smoothstep(1., .94, bx) * smoothstep(0., .1, by) * smoothstep(1., .9, by); }   /* 1 = brick face, 0 = the mortar groove */`;
function naRealMat() { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, metalness: 0 }); m.toneMapped = false; m.fog = false; m.name = 'night alley REAL';
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, NAU, NARU);
    sh.vertexShader = 'attribute float aK; attribute vec2 aU, aS; varying vec3 vWp; varying float vKr; varying vec2 vUa, vSa;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vWp = (modelMatrix * vec4(transformed, 1.)).xyz; vKr = aK; vUa = aU; vSa = aS;');
    sh.fragmentShader = NAGL + NARGL + '\n' + sh.fragmentShader.replace('#include <packing>', '#include <packing>\n' + NARSM)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 Nw = normalize(cross(dFdx(vWp), dFdy(vWp))); bool wetF = vKr > .5 && (vKr < 1.5 || vKr > 2.5); float pud = wetF ? smoothstep(.56, .6, naNoise(vWp.xz * .28) * .65 + naNoise(vWp.xz * .9 + 7.) * .35) : 0.;
        float grime = naNoise(vec2(vWp.x * 2.1 + vWp.z * 2.1, vWp.y * .25)) * .6 + naNoise(vWp.xz * 1.3 + vWp.y) * .4;   /* streaks of grime running DOWN the walls */
        bool skyF = vKr > 1.5 && vKr < 2.5;
        if (!wetF && !skyF && abs(Nw.y) < .5) { float hz0 = (abs(Nw.x) > .5 ? vWp.z : vWp.x) / 2.4 + floor(vWp.y / 1.6) * .5; vec2 bid = vec2(floor(hz0), floor(vWp.y / 1.6)); float bh = naHash(bid);
          diffuseColor.rgb *= (.82 + .36 * bh) * mix(vec3(1.), vec3(1.08, .95, 1.05), step(.7, naHash(bid + 9.))); diffuseColor.rgb *= 1. - .35 * smoothstep(.6, .9, naNoise(vWp.xz * .9 + vWp.y * .35 + bid * 1.7)); }   /* BLOCK breakup: each stone its own tone, stains */
        if (skyF) diffuseColor.rgb *= .5; else diffuseColor.rgb *= wetF ? mix(1.6, .7, pud) : mix(1.15, .55, grime * smoothstep(3., 0., vWp.y - uGY) + grime * .35);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        float film = smoothstep(.35, .7, naNoise(vWp.xz * vec2(.7, 1.9)) * .7 + naNoise(vWp.xz * 4.) * .3);   /* (Typhoon ground.js) base -> a patchy water film -> puddles */
        roughnessFactor = wetF ? mix(mix(.6, .14, film), .035, pud) : mix(.92, .4, smoothstep(.55, .9, naNoise(vec2(vWp.x * 3. + vWp.z * 3., vWp.y * .6 - uT * .05))) * .7);   /* walls: wet drip lines gloss */`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec2 tf = abs(fract(vWp.xz / .6) - .5); float tg = smoothstep(.5, .46, max(tf.x, tf.y));   /* WET TILES: a groove every 0.6 m */
          float h = wetF ? ((naNoise(vWp.xz * 9.) * .7 + naNoise(vWp.xz * 17.) * .3) * .5 + tg * .6) * (1. - pud) : abs(Nw.y) < .5 ? narBrick(vWp, Nw) * .8 + naNoise(vWp.xz * 7. + vWp.y * 7.) * .2 : naNoise(vWp.xz * 6.);
          normal = narBump(-vViewPosition, normal, h, (wetF ? .012 : .028) * smoothstep(26., 7., length(vViewPosition))); }   /* the bump fades out far away: no glitter / moire */   /* procedural BRICK / CONCRETE / ASPHALT bump: no textures */`)
      .replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>
        for (int i = 0; i < ${NAL}; i++) { vec4 L = uLv[i]; if (L.w < .01) continue; vec3 lv = L.xyz - geometryPosition; float d2 = max(dot(lv, lv), .3); IncidentLight dl; dl.direction = lv * inversesqrt(d2);
          float sp = smoothstep(.42, .8, dot(-dl.direction, uLdv)); vec3 wd = normalize(vWp - uLp[i].xyz); sp *= .78 + .22 * sin(atan(wd.z, wd.x) * 7. + float(i)) * smoothstep(.95, .7, -wd.y);   /* a soft cone + a COOKIE (the lamp's cage) */
          float shv = 1.; if (uShOn > .5 && sp > .001) { shv = narHM(vWp + Nw * sign(dot(Nw, uLp[i].xyz - vWp)) * .22, uLp[i].xyz); if (float(i) == uShI.x) shv *= narSM(0, vWp); else if (float(i) == uShI.y) shv *= narSM(1, vWp); }
          dl.color = uLcd[i] * L.w * sp * shv / d2; dl.visible = true; RE_Direct(dl, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight); }   /* candela / d^2 through three's own BRDF */
        for (int j = 0; j < ${NAN}; j++) { if (float(j) >= uNcap) break; vec4 S = uNv[j]; if (S.w < .01) continue; vec3 lv = S.xyz - geometryPosition; float d2 = max(dot(lv, lv), .3), rr = uNr[j] * 1.6, f = clamp(1. - d2 * d2 / (rr * rr * rr * rr), 0., 1.);
          IncidentLight dl; dl.direction = lv * inversesqrt(d2); dl.color = uNcd[j] * S.w * f * f / d2 * (wetF && uMixK > .5 && j == 4 ? .55 : 1.) * (wetF && uMixK > .5 ? mix(.22, 1., smoothstep(.35, .7, naNoise(vWp.xz * .35 + float(j) * 3.1))) : 1.);   /* (M6) the spill pooled in PATCHES on the wet floor */ dl.visible = true; RE_Direct(dl, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight); }`)
      .replace('#include <opaque_fragment>', `
        if (wetF) { vec3 V = normalize(cameraPosition - vWp), R = reflect(-V, vec3(0., 1., 0.)), up = normalize(cross(uCR, R)), refl = vec3(0.); float kh = mix(1800., 9000., pud), kv = mix(14., 90., pud), fr = .02 + .98 * pow(1. - max(V.y, 0.), 5.);
          for (int i = 0; i < ${NAL}; i++) { vec4 L = uLp[i]; if (L.w < .01) continue; vec3 d = normalize(vec3(L.x, 2. * uGY - L.y, L.z) - vWp), df = R - d; float eh = dot(df, uCR), ev = dot(df, up);
            refl += uLcd[i] * L.w * .0042 * exp(-eh * eh * kh) * exp(-ev * ev * kv) * smoothstep(.55, .9, dot(R, d)) * (.4 + 1.2 * smoothstep(.3, .75, naNoise(vWp.xz * vec2(1.6, 7.) + vec2(0., uT * 1.7)))); }
          if (uMirOn > .5) {   /* R3: the PLANAR MIRROR, smeared down + broken (Typhoon ground.js idea): 8 taps along the mirror's v, dashes, ripples */
            vec4 mc = uMirTM * vec4(vWp, 1.); vec2 uv = mc.xy / mc.w; vec2 rq = vWp.xz * 3.; vec2 ci = floor(rq); vec2 ro = vec2(0.);
            for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) { vec2 c2 = ci + vec2(float(a), float(b)), h = vec2(naHash(c2), naHash(c2 + 3.1)); float ph = fract(uT * 1.1 + h.x * 7.); vec2 dd = rq - c2 - h; float r = length(dd), ring = ph * 1.1;
              ro += dd / max(r, 1e-3) * exp(-pow((r - ring) * 9., 2.)) * (1. - ph) * (1. - ph) * sin((r - ring) * 40.); }
            uv += ro * .006 * pud + vec2(naNoise(vWp.xz * 6.) - .5, naNoise(vWp.xz * 6. + 9.) - .5) * .004 * (1. - pud);
            float st = mix(.12, .015, pud) * (.6 + .8 * naNoise(vWp.xz * vec2(3., .8))); vec3 mm = vec3(0.); for (int k = 0; k < 8; k++) { float o = (float(k) / 7. - .35) * st; mm += texture2D(uMir, uv + vec2(0., o)).rgb; } mm /= 8.;
            mm *= mix(.35 + 1.3 * smoothstep(.3, .75, naNoise(vWp.xz * vec2(1.6, 7.) + vec2(0., uT * 1.7))), 1., pud);
            if (uMixK > .5) mm *= vec3(1.35, .7, .95);   /* (M10) less cyan in the reflection, more pink */ outgoingLight += mm / max(uExp, .05) * (uMixK > .5 ? mix(.1, 1., max(pud, film * film)) : mix(.35, 1., max(pud, film))) * (.25 + fr) * (uMixK > .5 ? 2.6 : .8); }   /* (M6) MIX: the reflection lives in the puddles + film, dark gaps between; a pink bias */
          if (uMirOn < .5 || uMixK > .5) outgoingLight += refl * mix(.25, 1., max(pud, film)) * (.35 + fr) * (uMixK > .5 ? 1.8 : 1.); }   /* MIX: the neon streaks over the (reduced) mirror */   /* the analytic wet streaks (the fallback until R3's mirror) */
        { float fd = length(cameraPosition - vWp); outgoingLight = mix(outgoingLight, uFogC * .6 / max(uExp, .05), 1. - exp(-fd * uFogD * .8)); }
        if (uMixK > .5) outgoingLight += diffuseColor.rgb * vec3(.05, .035, .1) / max(uExp, .05) * (wetF ? .2 : .5);   /* MIX: a purple-navy NIGHT FILL -- the darks go deep navy, never black (Colin's refs) */
        outgoingLight = narACES(outgoingLight * uExp * (uMixK > .5 ? 1.35 : 1.));
        if (uMixK > .5) { float l0 = dot(outgoingLight, vec3(.3, .59, .11)); outgoingLight = max(mix(vec3(l0), outgoingLight, 1.3), 0.); }   /* + saturation */
        if (vKr > 2.5) outgoingLight *= .25 + .35 * step(.5, fract(vWp.x * 6.));   /* the DRAIN grate */
        if (skyF) { vec2 wq = vec2((abs(Nw.x) > .5 ? vWp.z : vWp.x) / 1.7, (vWp.y - uGY) / 2.4), wc = floor(wq), wf = fract(wq); float lit = step(.66, naHash(wc + floor(vWp.x * .1) * 7.)), win = step(.25, wf.x) * step(wf.x, .75) * step(.3, wf.y) * step(wf.y, .78);
          outgoingLight += mix(vec3(1., .32, .72), vec3(1., .62, .3), step(.8, naHash(wc + 3.1))) * lit * win * .85; }   /* the SKYLINE windows */
        if (uMixK > .5) {   /* MIX: the realism kept, the TOON read put back -- the light in 3 soft bands, our INK lines */
          float l = dot(outgoingLight, vec3(.3, .59, .11)), lb = l < .1 ? l * .8 : l < .32 ? .08 + (l - .1) * .5 : .19 + (l - .32) * 1.15; outgoingLight = mix(outgoingLight, outgoingLight * lb / max(l, 1e-4), .75);
          vec2 fw = fwidth(vUa) + 1e-4, eb = smoothstep(fw * 1.2, fw * 2.4, min(vUa, vSa - vUa)); float ink = 1. - min(eb.x, eb.y);
          if (!wetF && abs(Nw.y) < .5) { float py = abs(fract(vWp.y / 1.6) - .5), fy = fwidth(vWp.y / 1.6); ink = max(ink, (1. - smoothstep(fy * .6, fy * 1.6, .5 - py)) * .55); float hz = (abs(Nw.x) > .5 ? vWp.z : vWp.x) / 2.4 + floor(vWp.y / 1.6) * .5, px = abs(fract(hz) - .5), fx = fwidth(hz); ink = max(ink, (1. - smoothstep(fx * .6, fx * 1.6, .5 - px)) * .45); }
          if (wetF) { vec2 tq = vWp.xz / .6, tf2 = abs(fract(tq) - .5), tw = fwidth(tq); ink = max(ink, max(1. - smoothstep(tw.x * .5, tw.x * 1.5, .5 - tf2.x), 1. - smoothstep(tw.y * .5, tw.y * 1.5, .5 - tf2.y)) * .3 * (1. - pud) * smoothstep(30., 8., length(vViewPosition))); }
          outgoingLight = mix(outgoingLight, outgoingLight * vec3(.25, .18, .4), ink * .8); }
        #include <opaque_fragment>`); };
  return m; }
// R2 SHADOWS. BAKED: one height map of the alley's boxes (top-down, 0.2 m, 25 m range, R8), marched from each lit point toward its lamp -- the walls + the kit
//   cast soft shadows for every lamp from ONE texture, baked once at load. LIVE: real shadow maps of HER on the 2 lamps nearest her (a 512^2 RGBA depth render
//   of her model only, through layer 7, from each lamp looking down), 3x3 PCF; the 2 slots follow her from lamp to lamp. 3 textures in the shader in all.
function narBake() { const B = naBoxes(), x0 = -18, z0 = -44, x1 = 26, z1 = 44, cs = .2, W = Math.ceil((x1 - x0) / cs), D = Math.ceil((z1 - z0) / cs), a = new Uint8Array(W * D * 4);
  for (const b of B) { if (b.k === 1 || b.k === 3) continue; const i0 = Math.max(0, Math.floor((b.lo[0] - x0) / cs)), i1 = Math.min(W - 1, Math.ceil((b.hi[0] - x0) / cs) - 1), j0 = Math.max(0, Math.floor((b.lo[2] - z0) / cs)), j1 = Math.min(D - 1, Math.ceil((b.hi[2] - z0) / cs) - 1), h = Math.min(255, Math.round((b.hi[1] - NA.y) / 25 * 255));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = (j * W + i) * 4; if (h > a[k]) a[k] = h; } }
  const t = new THREE.DataTexture(a, W, D, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; NARU.uHM.value = t; NARU.uHMo.value.set(x0, z0, 1 / (x1 - x0), 1 / (z1 - z0)); NAR.hmWH = [W, D]; }
function narShadowInit() { NAR.sh = [0, 1].map(() => { const rt = new THREE.WebGLRenderTarget(512, 512), cam = new THREE.PerspectiveCamera(110, 1, .3, 14); cam.layers.set(7); return { rt, cam, L: null }; });
  NARU.uShM0.value = NAR.sh[0].rt.texture; NARU.uShM1.value = NAR.sh[1].rt.texture; NAR.depthMat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); }
function narShadowTick() { if (!NAR.sh || !model) return; if (!NAR.layered) { model.traverse(o => { if (o.isMesh) o.layers.enable(7); }); NAR.layered = true; }
  const P = player.pos, live = NA.lamps.filter(L => L.k > .2).sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z)).slice(0, 2);
  const prevT = renderer.getRenderTarget(), prevO = scene.overrideMaterial, prevBg = scene.background, cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha(); scene.overrideMaterial = NAR.depthMat; scene.background = null; renderer.setClearColor(0xffffff, 1);
  NAR.sh.forEach((S, k) => { const L = NAR.smOff ? null : live[k]; NARU.uShI.value.setComponent(k, L ? L.i : -1); if (!L) return; S.cam.position.set(L.x, L.y - .1, L.z); S.cam.lookAt(L.x, NA.y, L.z + .001); S.cam.updateMatrixWorld(); S.cam.updateProjectionMatrix();
    NARU.uShVP.value[k].multiplyMatrices(S.cam.projectionMatrix, S.cam.matrixWorldInverse); renderer.setRenderTarget(S.rt); renderer.clear(); renderer.render(scene, S.cam); });
  renderer.setRenderTarget(prevT); scene.overrideMaterial = prevO; scene.background = prevBg; renderer.setClearColor(cc, ca); }
// R3 THE MIRROR (after three.js' Reflector, MIT: the reflected virtual camera + the oblique near plane): the scene rendered once more from below the wet floor,
//   half resolution, HalfFloat (the HDR comes back as light), the floor sampling it projectively. While the mirror renders, the floor samples a 1x1 dummy
//   (no feedback loop). An OBLIQUE near plane clips at the floor -- no clipping planes (they would recompile every material). Warmed once at load.
function narMirInit() { const sz = renderer.getDrawingBufferSize(new THREE.Vector2()); NAR.mir = { rt: new THREE.WebGLRenderTarget(Math.max(64, sz.x >> 1), Math.max(64, sz.y >> 1), { type: THREE.HalfFloatType }), cam: new THREE.PerspectiveCamera(),
    dummy: new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1, THREE.RGBAFormat) }; NAR.mir.dummy.needsUpdate = true; NARU.uMir.value = NAR.mir.dummy; }
function narReflLayer() { NAR.reflLayered = true; const add = o => o && o.traverse(q => { if (q.isMesh || q.isPoints) q.layers.enable(8); });
  for (const m of NA.meshes) if (/lamps|signs|cones|rain/.test(m.name)) add(m); add(model); try { for (const K of Object.values(CKO.K)) if (/cubeLight|cubeLamp/.test(K.id)) for (const m of Object.values(K.meshes)) add(m); } catch (e) {}
  try { scene.traverse(q => { if (q.isMesh && /sky|backdrop|star/i.test(q.name || '')) q.layers.enable(8); }); } catch (e) {} }
function narMirTick() { const M = NAR.mir; if (!M) return; const cam = camera, n = new THREE.Vector3(0, 1, 0), rp = new THREE.Vector3(0, NA.y + .01, 0), cw = new THREE.Vector3().setFromMatrixPosition(cam.matrixWorld);
  const sz = renderer.getDrawingBufferSize(new THREE.Vector2()), dv = M.div || 2; if (M.rt.width !== Math.max(64, Math.floor(sz.x / dv)) || M.rt.height !== Math.max(64, Math.floor(sz.y / dv))) M.rt.setSize(Math.max(64, Math.floor(sz.x / dv)), Math.max(64, Math.floor(sz.y / dv)));
  const view = rp.clone().sub(cw); if (view.dot(n) > 0) { NARU.uMirOn.value = 0; return; } view.reflect(n).negate().add(rp);
  const rot = new THREE.Matrix4().extractRotation(cam.matrixWorld), look = new THREE.Vector3(0, 0, -1).applyMatrix4(rot).add(cw), tgt = rp.clone().sub(look); tgt.reflect(n).negate().add(rp);
  const v = M.cam; v.position.copy(view); v.up.set(0, 1, 0).applyMatrix4(rot).reflect(n); v.lookAt(tgt); v.far = cam.far; v.updateMatrixWorld(); v.projectionMatrix.copy(cam.projectionMatrix);
  NARU.uMirTM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);
  const pl = new THREE.Plane().setFromNormalAndCoplanarPoint(n, rp).applyMatrix4(v.matrixWorldInverse), cp = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), e = v.projectionMatrix.elements, q = new THREE.Vector4();
  q.x = (Math.sign(cp.x) + e[8]) / e[0]; q.y = (Math.sign(cp.y) + e[9]) / e[5]; q.z = -1; q.w = (1 + e[10]) / e[14]; cp.multiplyScalar(2 / cp.dot(q)); e[2] = cp.x; e[6] = cp.y; e[10] = cp.z + 1; e[14] = cp.w; v.projectionMatrixInverse.copy(v.projectionMatrix).invert();
  const red = NAR.look === 'MIX', want2 = red ? 4 : 2; if (M.div !== want2) { M.div = want2; M.rt.setSize(Math.max(64, Math.floor(sz.x / want2)), Math.max(64, Math.floor(sz.y / want2))); }
  if (red) { if (!NAR.reflLayered) narReflLayer(); v.layers.set(8); } else v.layers.set(0);   /* MIX: a REDUCED mirror -- quarter res, only the lamps, signs, lanterns, her */
  const prevT = renderer.getRenderTarget(); NARU.uMir.value = M.dummy; NARU.uMirOn.value = 0; renderer.setRenderTarget(M.rt); renderer.clear(); renderer.render(scene, v); renderer.setRenderTarget(prevT);
  NARU.uMir.value = M.rt.texture; NARU.uMirOn.value = 1; }
// R4 THE AIR (Typhoon's volumetric air light, re-done without a depth texture): the alley's interior as two back-faced boxes (the alley + the branch, inset
//   from the walls); each pixel marches 12 jittered steps from the eye to the box's far face, summing every lamp's cone (candela, inverse-square) with a
//   forward-scattering phase (HG g .55) through a drifting density (noise sheets + a ground mist). Layer 6: never drawn into the mirror. Replaces the
//   toon mist cones + ground mist while REAL is on.
function narAirBuild() { const Y = NA.y, gs = []; for (const [x0, z0, x1, z1] of [[-4.95, -39.9, 4.95, 21.95], [-13.95, 21.95, 13.95, 39.9], [4.95, -.95, 23.9, 2.95]]) { const g = new THREE.BoxGeometry(x1 - x0, 16, z1 - z0); g.translate((x0 + x1) / 2, Y + 8.02, (z0 + z1) / 2); gs.push(g); }
  const g = mergeGeometries(gs); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: Object.assign({}, NAU, NARU), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide, fog: false, toneMapped: false,
    vertexShader: 'varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: NAGL + `uniform vec3 uLcd[${NAL}]; uniform float uExp; varying vec3 vW;
      float dens(vec3 p) { float h = p.y - uGY; return .005 + .045 * smoothstep(.35, .8, naNoise(vec2(p.x * .35 + p.z * .2 + uT * .12, p.y * .5 - uT * .05)) * naNoise(p.xz * .27 - uT * .03)) + .09 * exp(-h / .8) * naNoise(p.xz * .4 + uT * .05); }
      void main() { vec3 ro = cameraPosition, rd = vW - ro; float tM = length(rd); rd /= tM; tM = min(tM, 46.); float j = fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584))) + uT * 7.31), dt = tM / 12.;
        vec3 sum = vec3(0.); float tr = 1.;
        for (int s = 0; s < 12; s++) { float t = (float(s) + j) * dt; vec3 p = ro + rd * t; float d = dens(p); vec3 inS = vec3(0.);
          for (int i = 0; i < ${NAL}; i++) { vec4 L = uLp[i]; if (L.w < .01) continue; vec3 lv = L.xyz - p; float d2 = max(dot(lv, lv), .25); vec3 tl = lv * inversesqrt(d2); float cone = smoothstep(.56, .86, -tl.y);
            inS += uLcd[i] * L.w * cone / d2 * naHG(dot(rd, tl), .55); }
          sum += tr * inS * d * dt; tr *= exp(-d * dt); }
        gl_FragColor = vec4(sum * uExp * 1.25, 1.); }` }));
  m.name = 'alley REAL air'; m.frustumCulled = false; m.renderOrder = 6; m.layers.set(6); camera.layers.enable(6); m.visible = false; scene.add(m); NAR.airM = m; }
// R5 THE CAMERA: the FILTER CAM pass (look.js fltCam: TAA + lens + chromatic aberration + glare + grain; the composite's bloom) switched on while REAL
//   is on, the previous filter put back when it goes; the camera JITTERED by a Halton(2,3) subpixel offset every frame (the TAA resolves it).
const NARH = Array.from({ length: 8 }, (_, i) => { const h = (b, n) => { let f = 1, r = 0; n++; while (n > 0) { f /= b; r += f * (n % b); n = Math.floor(n / b); } return r; }; return [h(2, i) - .5, h(3, i) - .5]; });
function narCamTick(on) { try { if (typeof KL === 'undefined' || !KL.flt) return; if (NAR.camWarm > 0) { NAR.camWarm--; on = true; }   /* (M6) the CAM filter's programs compile in the first frames after the build, not on the first look switch */
    if (on) { if (KL.flt.mode !== 'CAM') { NAR.prevFlt = KL.flt.mode; KL.flt.mode = 'CAM'; }
      const sz = renderer.getDrawingBufferSize(new THREE.Vector2()), j = NARH[(NAR.jf = ((NAR.jf || 0) + 1) % 8)]; camera.setViewOffset(sz.x, sz.y, j[0], j[1], sz.x, sz.y); NAR.jit = true; }
    else { if (KL.flt.mode === 'CAM') KL.flt.mode = NAR.prevFlt && NAR.prevFlt !== 'CAM' ? NAR.prevFlt : 'OFF'; if (NAR.jit) { camera.clearViewOffset(); NAR.jit = false; } } } catch (e) { NAR.err = 'cam: ' + e.message; } }
// the TICK (after the alley's): lamps + neon into view space, candela, the adapting exposure
function narTick(dt) { if (!NA.built || !NAR.mesh) return; const want = NAR.look !== 'TOON', mix = NAR.look === 'MIX'; NARU.uMixK.value = mix ? 1 : 0; try { if (typeof KL !== 'undefined' && KL.flt) KL.flt.camK = mix ? .55 : 1; } catch (e) {} if (want !== (NAR.mesh.material === NAR.mat)) NAR.mesh.material = want ? NAR.mat : NAR.toon; if (!want) { narCamTick(false); if (NAR.airM && NAR.airM.visible) { NAR.airM.visible = false; for (const m of NA.meshes) if (m.name === 'alley mist cones') m.visible = true; } return; }
  const V = camera.matrixWorldInverse, v = new THREE.Vector3(), cp = camera.position; NARU.uLdv.value.set(0, -1, 0).transformDirection(V);
  let lum = .02; for (const L of NA.lamps) { const U = NARU.uLv.value[L.i]; v.set(L.x, L.y, L.z).applyMatrix4(V); U.set(v.x, v.y, v.z, L.k); const cd = (L.y - NA.y < 4.5 ? NAR.cdWall : NAR.cdPole) * (L.gain || 1);
    NARU.uLcd.value[L.i].set(L.col[0] * cd, L.col[1] * cd, L.col[2] * cd); const d2 = Math.max(2, (cp.x - L.x) ** 2 + (cp.y - (NA.y + 1)) ** 2 + (cp.z - L.z) ** 2); lum += L.k * cd / d2 * .07; }
  for (const S of NA.neons) { if (S.i < 0 || S.i >= NAN) continue; const U = NARU.uNv.value[S.i], P = NAU.uNp.value[S.i]; v.set(P.x, P.y, P.z).applyMatrix4(V); U.set(v.x, v.y, v.z, P.w); const cd = S.slot === 4 ? NAR.cdBill : NAR.cdNeon;
    NARU.uNcd.value[S.i].set(S.rgb[0] * cd, S.rgb[1] * cd, S.rgb[2] * cd); const d2 = Math.max(3, (cp.x - P.x) ** 2 + (cp.z - P.z) ** 2); lum += P.w * cd / d2 * .06; }
  const target = Math.min(1.6, Math.max(.12, .9 / lum)), up = target < NAR.exp; NAR.exp += (target - NAR.exp) * (1 - Math.exp(-dt * (up ? 2.2 : .7)));   /* the EYE: quick into light, slow into the dark */
  NARU.uExp.value = NAR.exp; NARU.uShOn.value = NAR.shadows ? 1 : 0; if (NAR.shadows) try { narShadowTick(); } catch (e) { NAR.err = 'shadow: ' + e.message; }
  { const ao = want && NAR.air && !mix; if (NAR.airM) NAR.airM.visible = ao; for (const m of NA.meshes) if (m.name === 'alley mist cones' || m.name === 'alley ground mist') m.visible = !ao && !(m.name === 'alley ground mist' && NA.low); }   /* the AIR replaces the toon mist */
  narCamTick(!!NAR.cam);
  if (!NAR.crowdWarm && NA.t > 2.5 && !NAR.inWarm) { NAR.crowdWarm = true; try { const lk = NAR.look; for (const L of ['REAL', 'MIX']) { NAR.look = L; narMirTick(); } NAR.look = lk; if (NAR.mir) NAR.mir.div = 0; } catch (e) {} }   /* once the crowd is in: their mirror variants compile now, not on first sight */
  if (NAR.mirror) try { narMirTick(); } catch (e) { NAR.err = 'mirror: ' + e.message; } else NARU.uMirOn.value = 0; }
function narWarmPost() { if (NAR.inWarm) return; NAR.inWarm = true; try { const lk = NAR.look; NAR.camWarm = 0; for (const L of ['REAL', 'MIX']) { NAR.look = L; for (let k = 0; k < 2; k++) { narTick(.016); postDraw(renderer, scene, camera); } } NAR.look = lk; narTick(.016); } catch (e) { NAR.err = 'warm post: ' + e.message; } NAR.inWarm = false; }   /* a REAL + a MIX frame through the whole post (CAM filter, composite, mirrors, the hero + crowd in them); the caller's frame draws the real look after */
// wire it in: build the REAL material with the alley, compile it once at load (no compile in play), the switch, the tick
if (typeof naBuild === 'function') naBuild = (nb => function () { const r = nb.apply(this, arguments); try { NAR.mesh = NA.meshes.find(m => m.name === 'night alley'); NAR.toon = NAR.mesh.material; NAR.camWarm = 3; NAR.mat = naRealMat(); narBake(); narShadowInit(); narMirInit(); narAirBuild(); NAR.airM.visible = true; renderer.compile(NAR.airM, camera, scene); NAR.airM.visible = false;
    NAR.mesh.material = NAR.mat; try { narShadowTick(); } catch (e) {} try { const hid = []; try { for (const K of Object.values(CKO.K)) for (const m of Object.values(K.meshes)) if (!m.visible) { m.visible = true; hid.push(m); } } catch (e) {}   /* CKO culls far pieces: show them all for the warm */
      narMirTick(); const lk = NAR.look; NAR.look = 'MIX'; narMirTick(); NAR.look = lk; if (NAR.mir) NAR.mir.div = 0; for (const m of hid) m.visible = false; } catch (e) {}   /* WARM (both mirrors: REAL's full one + MIX's reduced reflect-layer one): the mirror pass's (no-tone-mapping) program variants compile here, at load */ renderer.compile(NAR.mesh, camera, scene); NAR.mesh.material = NAR.toon; renderer.compile(NAR.mesh, camera, scene);   /* both alley programs (REAL / MIX + TOON), with the scene's lights */ NAR.mesh.material = NAR.look !== 'TOON' ? NAR.mat : NAR.toon; NAR.warm = true; 
    narWarmPost();   /* (M11) a REAL + a MIX FRAME through the whole post under the cover: the CAM filter, its composite, the shadowed REAL alley + the mirrors compile HERE (the camWarm frames ran before anything drew: 6 compiles on the first switch, the gawker worker's CPROG note) */ } catch (e) { NAR.err = 'real: ' + e.message; } return r; })(naBuild);
update = (up => function (dt) { const r = up.apply(this, arguments); try { if (!selecting) narTick(Math.min(dt, .1)); } catch (e) { NAR.err = String(e && e.message || e); } return r; })(update);
setTimeout(() => { if (!NA.sb) return; try { const b = document.createElement('button'), l = () => b.textContent = 'NIGHT ALLEY: LOOK ' + NAR.look; l();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); NAR.look = { TOON: 'REAL', REAL: 'MIX', MIX: 'TOON' }[NAR.look]; try { localStorage.setItem('jax.nalook', NAR.look); } catch (er) {} l(); }); perfRow('MISC', b);
    const s2 = document.createElement('button'), l2 = () => s2.textContent = 'NIGHT ALLEY: REAL SHADOWS ' + (NAR.shadows ? 'ON' : 'OFF'); l2(); s2.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); NAR.shadows = !NAR.shadows; try { localStorage.setItem('jax.nalshadow', NAR.shadows ? 'ON' : 'OFF'); } catch (er) {} l2(); }); perfRow('MISC', s2);
    const s3 = document.createElement('button'), l3 = () => s3.textContent = 'NIGHT ALLEY: REAL MIRROR FLOOR ' + (NAR.mirror ? 'ON' : 'OFF (analytic streaks)'); l3(); s3.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); NAR.mirror = !NAR.mirror; try { localStorage.setItem('jax.nalmirror', NAR.mirror ? 'ON' : 'OFF'); } catch (er) {} l3(); }); perfRow('MISC', s3);
    const s4 = document.createElement('button'), l4 = () => s4.textContent = 'NIGHT ALLEY: REAL AIR (volumetric) ' + (NAR.air ? 'ON' : 'OFF'); l4(); s4.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); NAR.air = !NAR.air; try { localStorage.setItem('jax.nalair', NAR.air ? 'ON' : 'OFF'); } catch (er) {} l4(); }); perfRow('MISC', s4);
    const s5 = document.createElement('button'), l5 = () => s5.textContent = 'NIGHT ALLEY: REAL CAMERA (TAA, glare, lens, grain) ' + (NAR.cam ? 'ON' : 'OFF'); l5(); s5.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); NAR.cam = !NAR.cam; try { localStorage.setItem('jax.nalcam', NAR.cam ? 'ON' : 'OFF'); } catch (er) {} l5(); }); perfRow('MISC', s5); } catch (e) {}
  if (window.JAX && window.JAX.alley) Object.assign(window.JAX.alley, { NAR, look: v => { NAR.look = v; }, shadows: v => { NAR.shadows = !!v; }, mirror: v => { NAR.mirror = !!v; }, air: v => { NAR.air = !!v; }, cam: v => { NAR.cam = !!v; } }); }, 50);
