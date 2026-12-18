// ================================================================ NGRASS: the shared grass (Colin's recipe, Dec 17) -- for 12n NATURE vs MACHINE, and 12m's sandbox can use it too.
//   1  REAL BLADES only in a ~20 m RING round the camera (fading by density + height toward its edge); none beyond -- far grass is PAINTED into the ground by
//      its owner's shader (brush strokes + colour variation + a slow "wind over the field" tint: ngPaint below, for any ground shader to call).
//   2  ONE tapered TRIANGLE per blade, every blade one instanced draw; GRASS DENSITY LOW / MED / HIGH = 6k / 10k / 14k blades (perf MISC, jax.ngrass).
//   3  CLUMPS, not carpet: tufts where a clump noise is high, thick along the owner's RIM (a fresh moss front, a patch edge), sparse painted ground between.
//   4  All motion in the vertex shader: one sine wind wave over the field + a slight per-blade phase; a root-to-tip colour ramp, no per-blade lighting (toon).
//   5  No alpha-tested cards. The ring is a fixed set of offsets wrapped round the camera (each blade the copy nearest it), so blades stay put in the world.
// USE: const m = ngrassMake({ cover: 'float ngCover(vec2 w) { ... }' (0..1: where grass may stand), rim: 'float ngRim(vec2 w) { ... }' (0..1: thick tufts here),
//   y: 'float ngY(vec2 w) { return 0.; }', head: '<extra GLSL: uniforms / helpers the snippets need>', uniforms: {...}, light: { value } }); ngrassTick() each frame.
var NGR = { dens: (() => { try { const v = localStorage.getItem('jax.ngrass'); return ['LOW', 'MED', 'HIGH'].includes(v) ? v : 'MED'; } catch (e) { return 'MED'; } })(), N: { LOW: 6000, MED: 10000, HIGH: 14000 }, NC: { LOW: 5000, MED: 8000, HIGH: 11000 }, blade: (() => { try { return localStorage.getItem('jax.ngblade') === 'FLAT' ? 'FLAT' : 'CURVED'; } catch (e) { return 'CURVED'; } })(), R: 20, list: [], u: { uC: { value: new THREE.Vector3() }, uT: { value: 0 }, uR: { value: 20 } } };
// the far grass, painted (call from a ground shader with its own colour c; needs GLN's nn): long brush strokes + patchy colour + the wind's bright band rolling over
const NGPAINT = `vec3 ngPaint(vec3 c, vec2 w, float t) { vec2 r = mat2(.8, -.6, .6, .8) * w; float st = nn(r * vec2(.55, 3.2)), st2 = nn(r * vec2(1.4, 7.5) + 5.);
  c *= .82 + .32 * st + .14 * st2; c = mix(c, c * vec3(1.12, 1.18, .82), smoothstep(.55, .8, nn(w * .11 + 2.)) * .45); c = mix(c, c * vec3(.75, .95, 1.15), smoothstep(.6, .85, nn(w * .07 + 9.)) * .35);
  float wave = smoothstep(.55, 1., sin(dot(w, vec2(.62, .48)) * .16 - t * .75) * .5 + .5); return c * (1. + .16 * wave) + vec3(.05, .08, .02) * wave * st; }`;
// (Colin on the blades: "basically just triangles ... so straight, it feels odd") CURVED: 3 segments (5 tris) -- a lean + curve per blade, tapering to the tip,
// the wind bending it from the root; ~20 % fewer blades so the tris stay near budget. FLAT: the old one triangle. Perf MISC GRASS BLADE (jax.ngblade).
function ngrassMake(o) { const cv = NGR.blade === 'CURVED', n = (cv ? NGR.NC : NGR.N)[NGR.dens], R = NGR.R, rng = natRng(4242);
  const g = new THREE.InstancedBufferGeometry();
  if (cv) { g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, .4, 0, 1, .4, 0, -1, .75, 0, 1, .75, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 3, 0, 3, 2, 2, 3, 5, 2, 5, 4, 4, 5, 6]); }
  else { g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2]); }
  const aO = new Float32Array(n * 4); for (let i = 0; i < n; i++) aO.set([(rng() * 2 - 1) * R, (rng() * 2 - 1) * R, rng(), rng()], i * 4); g.setAttribute('aO', new THREE.InstancedBufferAttribute(aO, 4)); g.instanceCount = n;
  const U = Object.assign({}, NGR.u, o.uniforms || {}, { uLight: o.light || { value: 1 }, uCurve: { value: cv ? 1 : 0 } });
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide,
    vertexShader: GLN + (o.head || '') + (o.cover || 'float ngCover(vec2 w) { return 1.; }') + (o.rim || 'float ngRim(vec2 w) { return 0.; }') + (o.y || 'float ngY(vec2 w) { return 0.; }') + `
      uniform vec3 uC; uniform float uT, uR, uCurve; attribute vec4 aO; varying float vY, vS;
      void main() { float S = 2. * uR; vec2 w = aO.xy + S * floor((uC.xz - aO.xy + uR) / S); float d = distance(w, uC.xz); vec2 dead = vec2(0.);
        if (d > uR) { gl_Position = vec4(0., 0., 2., 1.); return; }
        float cov = ngCover(w); if (cov < .02) { gl_Position = vec4(0., 0., 2., 1.); return; }
        float clump = smoothstep(.5, .78, nn(w * .42 + 1.7)) * .85 + .1, rim = ngRim(w), ring = 1. - smoothstep(uR * .55, uR, d), k = cov * max(clump, rim) * ring;
        if (aO.z > k) { gl_Position = vec4(0., 0., 2., 1.); return; }   /* density: tufts + the rim, thinning to the ring's edge */
        float h = (.32 + aO.w * .55) * (.45 + .55 * cov) * (.55 + .45 * ring) * (1. + .35 * rim), wd = .055 + .035 * fract(aO.w * 7.3), yaw = fract(aO.z * 13.1 + aO.w * 3.7) * 6.283;
        float t = position.y, cb = (.18 + .36 * fract(aO.w * 19.3)) * uCurve;   /* this blade's bend */
        vec3 p = vec3(position.x * wd * mix(1. - t, pow(1. - t, .8), uCurve), t * h * (1. - .22 * cb * t), cb * h * t * t); p.xz = mat2(cos(yaw), -sin(yaw), sin(yaw), cos(yaw)) * p.xz;   /* lean + curve out of the blade's plane, tapering */
        float wave = sin(dot(w, vec2(.62, .48)) * .35 - uT * 1.8 + aO.w * .6) * .5 + .5; p.xz += vec2(.62, .48) * (wave * .28 + .04) * t * t * h * (1. + .35 * uCurve * t);   /* the wind: one wave over the field, a little phase each */
        vY = position.y; vS = fract(aO.w * 51.); gl_Position = projectionMatrix * viewMatrix * vec4(vec3(w.x, ngY(w), w.y) + p, 1.); }`,
    fragmentShader: `uniform float uLight; varying float vY, vS; void main() { vec3 base = vec3(.03, .16, .05), tip = mix(vec3(.24, .74, .2), vec3(.52, .95, .32), vS); tip = mix(tip, vec3(.25, .7, .85), step(.88, vS) * .7);
      gl_FragColor = vec4(mix(base, tip, vY * vY) * uLight, 1.); }` }));
  m.frustumCulled = false; m.name = o.name || 'ngrass'; m.userData.noLook = 1; scene.add(m); NGR.list.push(m); return m; }
function ngrassTick(dt) { NGR.u.uT.value += dt || 0; try { NGR.u.uC.value.copy(camera.position); } catch (e) {} }
setTimeout(() => { if (window.JAX) window.JAX.ngrass = { NGR, make: ngrassMake };
  if ((typeof NVM !== 'undefined' && NVM.on) || (typeof NAT !== 'undefined' && NAT.on) || (typeof BRD !== 'undefined' && BRD.on)) if (typeof perfRow === 'function') { const b = document.createElement('button'), l = () => b.textContent = 'GRASS DENSITY: ' + NGR.dens + ' (' + NGR.N[NGR.dens] / 1000 + 'k blades) -- next load'; l();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); NGR.dens = { LOW: 'MED', MED: 'HIGH', HIGH: 'LOW' }[NGR.dens]; try { localStorage.setItem('jax.ngrass', NGR.dens); } catch (er) {} l(); }); perfRow('MISC', b);
    const c = document.createElement('button'), lc = () => c.textContent = 'GRASS BLADE: ' + NGR.blade + (NGR.blade === 'CURVED' ? ' (3 segments, a bend each)' : ' (one triangle)') + ' -- next load'; lc();
    c.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); NGR.blade = NGR.blade === 'CURVED' ? 'FLAT' : 'CURVED'; try { localStorage.setItem('jax.ngblade', NGR.blade); } catch (er) {} lc(); }); perfRow('MISC', c); } }, 0);
