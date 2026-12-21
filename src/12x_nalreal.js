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
const NAR = { look: (() => { try { return localStorage.getItem('jax.nalook') === 'REAL' ? 'REAL' : 'TOON'; } catch (e) { return 'TOON'; } })(), mat: null, toon: null, mesh: null, exp: .5, warm: false, err: null,
  cdPole: 420, cdWall: 260, cdNeon: 60, cdBill: 520 };
const NARU = { uLv: { value: Array.from({ length: NAL }, () => new THREE.Vector4()) }, uLcd: { value: Array.from({ length: NAL }, () => new THREE.Vector3()) }, uLdv: { value: new THREE.Vector3(0, -1, 0) },
  uNv: { value: Array.from({ length: NAN }, () => new THREE.Vector4()) }, uNcd: { value: Array.from({ length: NAN }, () => new THREE.Vector3()) }, uExp: { value: .5 } };
const NARGL = `uniform vec4 uLv[${NAL}], uNv[${NAN}]; uniform vec3 uLcd[${NAL}], uNcd[${NAN}], uLdv; uniform float uExp; varying vec3 vWp; varying float vKr;
  vec3 narBump(vec3 sp, vec3 sn, float h, float k) { vec3 sx = dFdx(sp), sy = dFdy(sp), r1 = cross(sy, sn), r2 = cross(sn, sx); float det = dot(sx, r1); vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2); return normalize(abs(det) * sn - g * k); }
  vec3 narACES(vec3 x) { x *= .6; return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }   /* ACES filmic (Narkowicz fit) */
  float narBrick(vec3 w, vec3 n) { float u = (abs(n.x) > .5 ? w.z : w.x), r = floor(w.y / .32), bx = fract((u + r * .5 * .9) / .9), by = fract(w.y / .32);
    return smoothstep(0., .06, bx) * smoothstep(1., .94, bx) * smoothstep(0., .1, by) * smoothstep(1., .9, by); }   /* 1 = brick face, 0 = the mortar groove */`;
function naRealMat() { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, metalness: 0 }); m.toneMapped = false; m.fog = false; m.name = 'night alley REAL';
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, NAU, NARU);
    sh.vertexShader = 'attribute float aK; varying vec3 vWp; varying float vKr;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vWp = (modelMatrix * vec4(transformed, 1.)).xyz; vKr = aK;');
    sh.fragmentShader = NAGL + NARGL + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 Nw = normalize(cross(dFdx(vWp), dFdy(vWp))); bool wetF = vKr > .5; float pud = wetF ? smoothstep(.56, .6, naNoise(vWp.xz * .28) * .65 + naNoise(vWp.xz * .9 + 7.) * .35) : 0.;
        float grime = naNoise(vec2(vWp.x * 2.1 + vWp.z * 2.1, vWp.y * .25)) * .6 + naNoise(vWp.xz * 1.3 + vWp.y) * .4;   /* streaks of grime running DOWN the walls */
        diffuseColor.rgb *= wetF ? mix(1.6, .7, pud) : mix(1.15, .55, grime * smoothstep(3., 0., vWp.y - uGY) + grime * .35);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        float film = smoothstep(.35, .7, naNoise(vWp.xz * vec2(.7, 1.9)) * .7 + naNoise(vWp.xz * 4.) * .3);   /* (Typhoon ground.js) base -> a patchy water film -> puddles */
        roughnessFactor = wetF ? mix(mix(.6, .14, film), .035, pud) : mix(.92, .4, smoothstep(.55, .9, naNoise(vec2(vWp.x * 3. + vWp.z * 3., vWp.y * .6 - uT * .05))) * .7);   /* walls: wet drip lines gloss */`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { float h = wetF ? (naNoise(vWp.xz * 9.) * .7 + naNoise(vWp.xz * 17.) * .3) * (1. - pud) : abs(Nw.y) < .5 ? narBrick(vWp, Nw) * .8 + naNoise(vWp.xz * 7. + vWp.y * 7.) * .2 : naNoise(vWp.xz * 6.);
          normal = narBump(-vViewPosition, normal, h, (wetF ? .012 : .028) * smoothstep(26., 7., length(vViewPosition))); }   /* the bump fades out far away: no glitter / moire */   /* procedural BRICK / CONCRETE / ASPHALT bump: no textures */`)
      .replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>
        for (int i = 0; i < ${NAL}; i++) { vec4 L = uLv[i]; if (L.w < .01) continue; vec3 lv = L.xyz - geometryPosition; float d2 = max(dot(lv, lv), .3); IncidentLight dl; dl.direction = lv * inversesqrt(d2);
          float sp = smoothstep(.42, .8, dot(-dl.direction, uLdv)); vec3 wd = normalize(vWp - uLp[i].xyz); sp *= .78 + .22 * sin(atan(wd.z, wd.x) * 7. + float(i)) * smoothstep(.95, .7, -wd.y);   /* a soft cone + a COOKIE (the lamp's cage) */
          dl.color = uLcd[i] * L.w * sp / d2; dl.visible = true; RE_Direct(dl, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight); }   /* candela / d^2 through three's own BRDF */
        for (int j = 0; j < ${NAN}; j++) { if (float(j) >= uNcap) break; vec4 S = uNv[j]; if (S.w < .01) continue; vec3 lv = S.xyz - geometryPosition; float d2 = max(dot(lv, lv), .3), rr = uNr[j] * 1.6, f = clamp(1. - d2 * d2 / (rr * rr * rr * rr), 0., 1.);
          IncidentLight dl; dl.direction = lv * inversesqrt(d2); dl.color = uNcd[j] * S.w * f * f / d2; dl.visible = true; RE_Direct(dl, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight); }`)
      .replace('#include <opaque_fragment>', `
        if (wetF) { vec3 V = normalize(cameraPosition - vWp), R = reflect(-V, vec3(0., 1., 0.)), up = normalize(cross(uCR, R)), refl = vec3(0.); float kh = mix(1800., 9000., pud), kv = mix(14., 90., pud), fr = .02 + .98 * pow(1. - max(V.y, 0.), 5.);
          for (int i = 0; i < ${NAL}; i++) { vec4 L = uLp[i]; if (L.w < .01) continue; vec3 d = normalize(vec3(L.x, 2. * uGY - L.y, L.z) - vWp), df = R - d; float eh = dot(df, uCR), ev = dot(df, up);
            refl += uLcd[i] * L.w * .0042 * exp(-eh * eh * kh) * exp(-ev * ev * kv) * smoothstep(.55, .9, dot(R, d)) * (.4 + 1.2 * smoothstep(.3, .75, naNoise(vWp.xz * vec2(1.6, 7.) + vec2(0., uT * 1.7)))); }
          outgoingLight += refl * mix(.25, 1., max(pud, film)) * (.35 + fr); }   /* the analytic wet streaks (the fallback until R3's mirror) */
        { float fd = length(cameraPosition - vWp); outgoingLight = mix(outgoingLight, uFogC * .6 / max(uExp, .05), 1. - exp(-fd * uFogD * .8)); }
        outgoingLight = narACES(outgoingLight * uExp);
        #include <opaque_fragment>`); };
  return m; }
// the TICK (after the alley's): lamps + neon into view space, candela, the adapting exposure
function narTick(dt) { if (!NA.built || !NAR.mesh) return; const want = NAR.look === 'REAL'; if (want !== (NAR.mesh.material === NAR.mat)) NAR.mesh.material = want ? NAR.mat : NAR.toon; if (!want) return;
  const V = camera.matrixWorldInverse, v = new THREE.Vector3(), cp = camera.position; NARU.uLdv.value.set(0, -1, 0).transformDirection(V);
  let lum = .02; for (const L of NA.lamps) { const U = NARU.uLv.value[L.i]; v.set(L.x, L.y, L.z).applyMatrix4(V); U.set(v.x, v.y, v.z, L.k); const cd = L.y - NA.y < 4.5 ? NAR.cdWall : NAR.cdPole;
    NARU.uLcd.value[L.i].set(L.col[0] * cd, L.col[1] * cd, L.col[2] * cd); const d2 = Math.max(2, (cp.x - L.x) ** 2 + (cp.y - (NA.y + 1)) ** 2 + (cp.z - L.z) ** 2); lum += L.k * cd / d2 * .07; }
  for (const S of NA.neons) { const U = NARU.uNv.value[S.i], P = NAU.uNp.value[S.i]; v.set(P.x, P.y, P.z).applyMatrix4(V); U.set(v.x, v.y, v.z, P.w); const cd = S.slot === 4 ? NAR.cdBill : NAR.cdNeon;
    NARU.uNcd.value[S.i].set(S.rgb[0] * cd, S.rgb[1] * cd, S.rgb[2] * cd); const d2 = Math.max(3, (cp.x - P.x) ** 2 + (cp.z - P.z) ** 2); lum += P.w * cd / d2 * .06; }
  const target = Math.min(1.6, Math.max(.12, .9 / lum)), up = target < NAR.exp; NAR.exp += (target - NAR.exp) * (1 - Math.exp(-dt * (up ? 2.2 : .7)));   /* the EYE: quick into light, slow into the dark */
  NARU.uExp.value = NAR.exp; }
// wire it in: build the REAL material with the alley, compile it once at load (no compile in play), the switch, the tick
if (typeof naBuild === 'function') naBuild = (nb => function () { const r = nb.apply(this, arguments); try { NAR.mesh = NA.meshes.find(m => m.name === 'night alley'); NAR.toon = NAR.mesh.material; NAR.mat = naRealMat();
    NAR.mesh.material = NAR.mat; renderer.compile(NAR.mesh, camera, scene);   /* just the alley's REAL program, with the scene's lights */ NAR.mesh.material = NAR.look === 'REAL' ? NAR.mat : NAR.toon; NAR.warm = true; } catch (e) { NAR.err = 'real: ' + e.message; } return r; })(naBuild);
update = (up => function (dt) { const r = up.apply(this, arguments); try { if (!selecting) narTick(Math.min(dt, .1)); } catch (e) { NAR.err = String(e && e.message || e); } return r; })(update);
setTimeout(() => { if (!NA.sb) return; try { const b = document.createElement('button'), l = () => b.textContent = 'NIGHT ALLEY: LOOK ' + NAR.look; l();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); NAR.look = NAR.look === 'REAL' ? 'TOON' : 'REAL'; try { localStorage.setItem('jax.nalook', NAR.look); } catch (er) {} l(); }); perfRow('MISC', b); } catch (e) {}
  if (window.JAX && window.JAX.alley) Object.assign(window.JAX.alley, { NAR, look: v => { NAR.look = v; } }); }, 50);
