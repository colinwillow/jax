// ---------------------------------------------------------------- 03d THE GRAFFITI LAYER, one shared piece (Colin: "graffiti all over, loose, smeared, layered"): the cars now (12zzf), buildings later
// textures/graffiti_atlas.webp: 2048 x 2048, 4 x 4 cells of 512, WHITE PAINT ON BLACK (now a drawn placeholder, tools/graffiti_placeholder.py; Colin's sheet replaces the file at the same layout). Loaded as ONE channel (R8: 5.6 MB with
// mips, not 22). Any material's fragment shader: paste GRAF.glsl before main, add GRAF.uniforms(sh), then
//     vec2 p = grafUV(position, normal);                       metres on the face, upright + never mirrored (object or world space)
//     vec4 g = grafMarks(uGraf, p / SIZE, baseColour, SEED, COVER);   rgb = the paint, a = how much; SIZE ~1 for a car, 4-8 for a wall; COVER 0..1
//     colour = mix(colour, g.rgb, g.a);
// Three loose layers of marks (big, middle, small), each its own cell, tilt, size + tint by the seed; a tint too close to the wall under it turns white or charcoal. No arrays, one texture, 3 reads.
const GRAF = { tex: { value: null }, state: 0,
  load() { if (GRAF.tex.value) return GRAF.tex; const t = new THREE.TextureLoader().load('./textures/graffiti_atlas' + CARVED.old + '.webp?v=' + BUILD, () => { GRAF.state = 2; }, undefined, e => { GRAF.state = 3; console.warn('graffiti sheet', e); }); t.format = THREE.RedFormat; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; GRAF.tex.value = t; GRAF.state = 1; return GRAF.tex; },
  uniforms(sh) { GRAF.load(); sh.uniforms.uGraf = GRAF.tex; },
  glsl: `uniform sampler2D uGraf;
float grafH(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 grafUV(vec3 p, vec3 n) { vec3 a = abs(n); return a.x > max(a.y, a.z) ? vec2(n.x > 0. ? -p.z : p.z, p.y) : a.y > a.z ? vec2(-p.x, p.z) : vec2(n.z > 0. ? p.x : -p.x, p.y); }
vec4 grafOne(sampler2D t, vec2 p, vec2 dx, vec2 dy, float s, float seed, float cover) { vec2 q = p / s; float r = floor(q.y); q.x += grafH(vec2(r + 7., seed)) * 5.; vec2 c = floor(q), f = q - c - .5; vec2 k = c + vec2(seed * 1.7, seed * 3.1);
  if (grafH(k) > cover) return vec4(0.); float h = grafH(k + 11.3), w = (grafH(k + 23.9) - .5) * .8, m = floor(grafH(k + 41.7) * 15.99); f = mat2(cos(w), -sin(w), sin(w), cos(w)) * f * (1.02 + h * .5); if (max(abs(f.x), abs(f.y)) > .49) return vec4(0.);
  float a = textureGrad(t, (vec2(mod(m, 4.), 3. - floor(m / 4.)) + f + .5) * .25, dx * .3 / s, dy * .3 / s).r, z = grafH(k + 57.1); vec3 tint = z < .24 ? vec3(.84, .8, .82) : z < .42 ? vec3(.95, .035, .33) : z < .6 ? vec3(.02, .66, .8) : z < .75 ? vec3(.95, .42, .03) : z < .88 ? vec3(.3, .05, .62) : vec3(.022, .018, .03);
  return vec4(tint, smoothstep(.12, .62, a) * (.72 + .28 * h)); }
vec3 grafOver(vec3 c, vec4 g, vec3 base) { vec3 d = g.rgb - base; float n = dot(d, d); vec3 t = n < .16 ? (dot(base, vec3(.3, .6, .1)) > .3 ? vec3(.022, .018, .03) : vec3(.84, .8, .82)) : g.rgb; return mix(c, t, g.a); }
vec4 grafMarks(sampler2D t, vec2 p, vec3 base, float seed, float cover) { vec2 dx = dFdx(p), dy = dFdy(p); vec4 a = grafOne(t, p + .31, dx, dy, 1.25, seed + 1., cover), b = grafOne(t, p + 4.7, dx, dy, .78, seed + 5., cover * .9), c = grafOne(t, p + 9.2, dx, dy, .46, seed + 9., cover * .75);
  vec3 o = grafOver(base, a, base); o = grafOver(o, b, base); o = grafOver(o, c, base); return vec4(o, max(a.a, max(b.a, c.a))); }
` };
setTimeout(() => { if (window.JAX) window.JAX.graffiti = GRAF; }, 0);
