// ---------------------------------------------------------------- THE GAWKERS (2404, his concept images/reference/gawkers/gawker_drool_colin.webp: "overweight, sloppy,
// drooling citizens staring up at a screen, mouth open"). NOT enemies: they gather in HUDDLES round floating SCREENS, heads tilted up, mouths open,
// swaying, drooling. SHOOT A SCREEN: it shatters, sparks, its light goes out -- its huddle looks round, confused, then shuffles to the next screen and
// re-forms there (no screen left: heads down at their phones). HIT ONE: it can't die -- it staggers away from the hit with a low dopey moan; big,
// barely movable bodies: she can shove them a little and they block.
// CHEAP: ONE InstancedMesh per body type (a man, a woman) = 2 draws for the whole crowd, no shadows; the RIG + CLIPS live in the VERTEX SHADER -- every
// vertex carries its part (torso / head / jaw / arms / legs / drool), the joints pivot there, and the clips (idle sway + look up, look-around, shuffle
// walk, the hit stagger, phone) blend from 2 per-instance vec4s. The CPU only moves the walkers, writes the instance data, and thinks at GWK.hz (10 Hz);
// a huddle past GWK.far or off-screen sleeps. The body is a STAND-IN from primitives (vertex colours: skin, stained tank top, shorts, sneakers);
// his Tripo model drops in through gwkUseModel(url) (its vertices get their part by height / side, the same shader rig). Sandbox ?sb=gawkers (one
// (docs/GAWKERS.md: how they behave -- MOTHS TO A FLAME -- and his maybe-later idea)
// corner at night: 4 screens, a huddle of 4-8 each). Perf DEBUG: GAWKERS: ADD A HUDDLE, SCREENS: REPAIR ALL, the chip shows count + ms. Debug: JAX.gwk.
const GWK = { model: (() => { try { return localStorage.getItem('jax.gwkModel') === 'REAL' ? 'REAL' : 'BOX'; } catch (e) { return 'BOX'; } })(), path: [null, null], lookHer: (() => { try { return localStorage.getItem('jax.gwkLook') === 'HER'; } catch (e) { return false; } })(),
  sb: /[?&]sb=gawkers\b/.test(location.search), na: /[?&]sb=nightalley\b/.test(location.search), log: [], cap: 160, glR: 5, far: 70, push: true, R: .5, herR: .3, big: 7.6, slow: [.36, .66], neck: 1.15, splay: .2, her: { x: 0, z: 0, sl: 0, sp: 0, on: 0 }, list: [], screens: [], mesh: [], built: false, ms: 0, moanT: 0, err: 0, uT: { value: 0 }, glowC: { value: new THREE.Color(.35, 1.4, 2.0) } };
if (GWK.sb) try { TIME.mode = 'NIGHT'; } catch (e) {}   /* (the corner is a night scene; not saved) */
/* ---- (2566) THE RIG. Real clips on an INSTANCED crowd: Colin's Mixamo set (walk, steps, two head hits, the fall, the get-ups; tools/gwkbake.py ->
   models/anims/gawker_clips.json) is posed onto the body's own skeleton at load and written to ONE small ANIMATION TEXTURE per body type (a row a frame, 3 texels
   a bone, 20 bones); each instance picks its rows, the vertex shader skins it (2 bones a vertex). Still ONE draw per body type, no mixers, no skeletons.
   Why not promote the nearest bodies to skinned meshes: docs/GAWKERS.md has the numbers. On top, in the shader: the spring LEAN, the shoulder TWIST, the dip,
   the HEAD (yaw + pitch about the neck), the jaw. */
const GWKB = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'RightUpLeg', 'RightLeg', 'RightFoot'];
const GWKPAR = [-1, 0, 1, 2, 3, 4, 3, 6, 7, 8, 3, 10, 11, 12, 0, 14, 15, 0, 17, 18], GWKNEXT = { 7: 8, 8: 9, 11: 12, 12: 13, 14: 15, 15: 16, 17: 18, 18: 19 }, GWKROWS = 512;
const GWKC = { ok: false, clips: { idle: { at: 0, n: 101, fps: 10 } }, pAt: 381 };   /* (the baked set; the PHONE idle is made at load, at row pAt) */
function gwkJoints(W = 1) { const J = [[0, .86, 0], [0, .98, 0], [0, 1.12, 0], [0, 1.28, 0], [0, 1.58, 0], [0, 1.66, .02]]; for (const s of [1, -1]) J.push([.2 * s, 1.45, 0], [.5 * W * s, 1.42, 0], [.54 * W * s, 1.07, 0], [.57 * W * s, .73, .02]); for (const s of [1, -1]) J.push([.2 * W * s, .78, 0], [.2 * W * s, .44, 0], [.2 * W * s, .1, 0]); return J; }
function gwkTex() { const d = new Float32Array(60 * GWKROWS * 4); for (let r = 0; r < GWKROWS; r++) for (let b = 0; b < 20; b++) for (let c = 0; c < 3; c++) d[(r * 60 + b * 3 + c) * 4 + c] = 1;
  const t = new THREE.DataTexture(d, 60, GWKROWS, THREE.RGBAFormat, THREE.FloatType); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; }   /* identity = the rest pose until the clips land: same size, no recompile */
/* the clips are WORLD turns off a T-pose: on another skeleton each limb is first swung from ITS rest direction onto the T-pose's (arms that hang at rest are fine) */
function gwkBakeRig(J, tex) { if (!GWKC.ok) return; const V = a => new THREE.Vector3(a[0], a[1], a[2]), Q = () => new THREE.Quaternion(), j = J.map(V), r = GWKC.rest.map(V), A = GWKB.map(() => Q());
  for (const k in GWKNEXT) { const n = GWKNEXT[k]; A[k].setFromUnitVectors(j[n].clone().sub(j[k]).normalize(), r[n].clone().sub(r[k]).normalize()); } A[9].copy(A[8]); A[13].copy(A[12]);
  const hk = (j[14].y - j[16].y) / (r[14].y - r[16].y), off = j.map((p, b) => b ? p.clone().sub(j[GWKPAR[b]]) : p), D = GWKB.map(() => Q()), P = j.map(() => new THREE.Vector3()), z = Q(), c = Q(), u = new THREE.Vector3(), w = new THREE.Vector3(), m = new THREE.Matrix4(), d = tex.image.data, q = GWKC.q, h = GWKC.h;
  const fk = b => { if (!b) return; const p = GWKPAR[b]; P[b].copy(off[b]).applyQuaternion(D[p]).add(P[p]); };
  const row = (src, dst, phone) => { for (let b = 0; b < 20; b++) { const o = (src * 20 + b) * 4; D[b].set(q[o] / 32767, q[o + 1] / 32767, q[o + 2] / 32767, q[o + 3] / 32767).normalize().multiply(A[b]); }
    for (const [b0, s] of [[7, 1], [11, -1]]) { c.copy(D[3]).invert(); z.setFromAxisAngle(u.set(0, 0, 1), s * GWK.splay).premultiply(D[3]).multiply(c); for (let b = b0; b < b0 + 3; b++) D[b].premultiply(z); }   /* the arms clear the BELLY */
    P[0].copy(j[0]).add(u.set(h[src * 3], h[src * 3 + 1], h[src * 3 + 2]).multiplyScalar(hk / 8000)); for (let b = 1; b < 20; b++) fk(b);
    if (phone) { /* the PHONE arm: two bones to a point in front of the chest, the elbow down and out */ const H = j[5].y / 1.66, S = P[11], T = u.set(P[3].x - .13 * H, j[11].y - .17 * H, P[3].z + .5 * H), a = off[12].length(), b = off[13].length(), dir = T.clone().sub(S), L = Math.min(dir.length(), (a + b) * .985); dir.normalize();
      const ca = (a * a + L * L - b * b) / (2 * a * L), pole = w.set(-.7, -1, .1).addScaledVector(dir, -w.dot(dir)).normalize(), E = S.clone().addScaledVector(dir, a * ca).addScaledVector(pole, a * Math.sqrt(Math.max(0, 1 - ca * ca))), hd = S.clone().addScaledVector(dir, L);
      D[11].setFromUnitVectors(off[12].clone().normalize(), E.clone().sub(S).normalize()); D[12].setFromUnitVectors(off[13].clone().normalize(), hd.sub(E).normalize()); D[13].copy(D[12]); fk(12); fk(13); }
    for (let b = 0; b < 20; b++) { m.makeRotationFromQuaternion(D[b]); const e = m.elements, o = (dst * 60 + b * 3) * 4, x = j[b].x, y = j[b].y, zz = j[b].z, p = P[b]; for (let k = 0; k < 3; k++) { d[o + k * 4] = e[k]; d[o + k * 4 + 1] = e[k + 4]; d[o + k * 4 + 2] = e[k + 8]; d[o + k * 4 + 3] = (k ? k === 1 ? p.y : p.z : p.x) - (e[k] * x + e[k + 4] * y + e[k + 8] * zz); } } };
  for (let i = 0; i < GWKC.rows; i++) row(i, i, false); const I = GWKC.clips.idle; for (let i = 0; i < I.n; i++) row(I.at + i, GWKC.pAt + i, true); tex.needsUpdate = true; }
/* loaded once: the STEP clips are her run legs -- calmed to a shuffle, the upper body and hips from the idle */
function gwkClips() { return GWKC.p || (GWKC.p = fetch('./models/anims/gawker_clips.json?v=' + BUILD).then(r => r.json()).then(o => { const dec = s => new Int16Array(Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer), q = dec(o.q), h = dec(o.h), I = o.clips.idle, a = new THREE.Quaternion(), b = new THREE.Quaternion();
    for (const [n, k] of [['walk', .8], ['stepb', .5], ['stepl', .55], ['stepr', .55]]) { const C = o.clips[n]; for (let i = 0; i < C.n; i++) for (let bn = 0; bn < 20; bn++) { const p = ((C.at + i) * 20 + bn) * 4, s = (I.at * 20 + bn) * 4, kk = n === 'walk' ? k : bn >= 14 ? k : 0; a.set(q[s], q[s + 1], q[s + 2], q[s + 3]).normalize(); b.set(q[p], q[p + 1], q[p + 2], q[p + 3]).normalize(); a.slerp(b, kk); q[p] = a.x * 32767; q[p + 1] = a.y * 32767; q[p + 2] = a.z * 32767; q[p + 3] = a.w * 32767;
        if (!bn) for (let e = 0; e < 3; e++) { const p2 = (C.at + i) * 3 + e, s2 = I.at * 3 + e; h[p2] = h[s2] + (h[p2] - h[s2]) * k; } } }
    Object.assign(GWKC, { ok: true, q, h, rest: o.rest, rows: o.rows, clips: o.clips, pAt: o.rows }); for (const M of GWK.mesh) if (M) gwkBakeRig(M.userData.J, M.userData.tex); GWKC.q = q; GWK.log.push(['clips', o.rows]); return true; }).catch(e => { console.warn('gawker clips', e); return false; })); }
/* ---- the stand-in body: primitives merged, every vertex skinned to the 20 bones (aS: bone, bone, weight, weight) + a vertex colour + its kind (aK: 1 shirt, 2 skin,
   3 shoe, 4 cap, 5 phone, 6 jaw, 7 drool, 8 mouth) */
function gwkPhoneGeo(J, k = 1) { const g = new THREE.BoxGeometry(.12 * k, .016 * k, .21 * k).rotateX(-.65).translate(J[13][0] + .02 * k, J[13][1] + .07 * k, J[13][2] + .05 * k).toNonIndexed(), n = g.attributes.position.count; g.computeVertexNormals();
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(.03), 3)); g.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(n).fill(5), 1)); const s = new Float32Array(n * 4); for (let i = 0; i < n; i++) s.set([13, 13, 1, 0], i * 4); g.setAttribute('aS', new THREE.BufferAttribute(s, 4)); return g; }   /* the PHONE: it follows the hand but keeps its own tilt, its face at the eyes */
function gwkBody(woman) { const parts = [], C = (h) => new THREE.Color(h), W = woman ? .92 : 1, J = gwkJoints(W);
  const skin = C(woman ? 0xd9a07c : 0xb98560), top = C(woman ? 0xf0b8cc : 0xeeeae2), stainC = C(0x8a6a48), shorts = C(woman ? 0x4f6a8a : 0x6a5a7c), shoe = C(0xf2f2f2), dark = C(0x241c1c), mouth = C(0x5a1a22);
  const lerp2 = (a, b, u) => { u = Math.max(0, Math.min(1, u)); return [a, b, 1 - u, u]; };
  const TORSO = (x, y) => y < .98 ? lerp2(0, 1, (y - .84) / .14) : y < 1.14 ? lerp2(1, 2, (y - .98) / .16) : lerp2(2, 3, (y - 1.14) / .18), ARM = b => (x, y) => lerp2(b + 1, b, (y - 1.0) / .14), LEG = b => (x, y) => lerp2(b + 1, b, (y - .37) / .14), ON = b => () => [b, b, 1, 0];
  const put = (geo, sk, col, stain, kind = 0) => { geo = geo.toNonIndexed(); const n = geo.attributes.position.count, P = geo.attributes.position, cols = new Float32Array(n * 3), as = new Float32Array(n * 4), ak = new Float32Array(n).fill(kind || (col === skin ? 2 : col === top ? 1 : col === shoe ? 3 : 0));
    for (let i = 0; i < n; i++) { let c = col; const x = P.getX(i), y = P.getY(i), z = P.getZ(i); if (stain) { const s = Math.sin(x * 13.1 + y * 7.3) * Math.sin(z * 11.7 - y * 5.1) + Math.sin(x * 4.2 + z * 6.3); if (s > 1.15) c = stain; }
      cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b; as.set(sk(x, y, z), i * 4); }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3)); geo.setAttribute('aK', new THREE.BufferAttribute(ak, 1)); geo.setAttribute('aS', new THREE.BufferAttribute(as, 4)); parts.push(geo); };
  const T = (g, x, y, z, sx = 1, sy = 1, sz = 1) => g.scale(sx, sy, sz).translate(x, y, z);
  /* legs + sneakers */ for (const [s, b] of [[1, 14], [-1, 17]]) { put(T(new THREE.CylinderGeometry(.16, .12, .68, 7, 5), s * .2 * W, .46, 0), LEG(b), skin); put(T(new THREE.BoxGeometry(.24, .14, .38), s * .2 * W, .07, .05), ON(b + 2), shoe); }
  put(T(new THREE.CylinderGeometry(.5 * W, .46 * W, .3, 9), 0, .82, 0), TORSO, shorts);                                                  /* shorts */
  put(T(new THREE.SphereGeometry(.5, 10, 7), 0, 1.06, .04, 1.08 * W, .95, 1.02), TORSO, skin);                                             /* the BELLY (skin under the shirt) */
  put(T(new THREE.SphereGeometry(.5, 10, 6, 0, Math.PI * 2, 0, Math.PI * .62), 0, 1.11, .02, 1.12 * W, 1.0, 1.05), TORSO, top, stainC);    /* the stained TANK TOP over it */
  put(T(new THREE.SphereGeometry(.4, 9, 6), 0, 1.4, 0, 1.15 * W, .8, .9), TORSO, top, stainC);                                            /* chest + shoulders */
  if (!woman) put(T(new THREE.BoxGeometry(.06, .5, .02), .16, 1.3, -.36), TORSO, dark); put(T(new THREE.BoxGeometry(.06, .5, .02), -.16, 1.3, -.36), TORSO, dark);   /* a backpack strap or two */
  /* arms: upper + fore + hand */ for (const [s, b] of [[1, 7], [-1, 11]]) { put(T(new THREE.CylinderGeometry(.125, .085, .7, 7, 6).rotateZ(s * .1), s * .535 * W, 1.09, 0), ARM(b), skin); put(T(new THREE.SphereGeometry(.13, 7, 5), s * .5 * W, 1.42, 0), ON(b), skin); put(T(new THREE.SphereGeometry(.1, 6, 5), s * .57 * W, .72, .02), ON(b + 2), skin); }
  put(T(new THREE.CylinderGeometry(.13, .16, .18, 7), 0, 1.6, .02), ON(4), skin);                                                       /* neck */
  put(T(new THREE.SphereGeometry(.23, 9, 7), 0, 1.78, .02, 1, 1.02, 1), ON(5), skin);                                                  /* head */
  put(T(new THREE.SphereGeometry(.245, 9, 4, 0, Math.PI * 2, 0, Math.PI * .45), 0, 1.81, -.01), ON(5), dark);                          /* hair */
  if (woman) put(T(new THREE.SphereGeometry(.12, 6, 4), 0, 2.0, -.12), ON(5), dark);                                                    /* her bun */
  put(T(new THREE.SphereGeometry(.255, 9, 4, 0, Math.PI * 2, 0, Math.PI * .42), 0, 1.83, 0), ON(5), C(0xc03848), null, 4); put(T(new THREE.BoxGeometry(.3, .03, .24), 0, 1.89, .24), ON(5), C(0xc03848), null, 4);   /* a CAP (per instance) */
  put(T(new THREE.SphereGeometry(.12, 8, 4, 0, Math.PI * 2, Math.PI * .5, Math.PI * .5), 0, 1.7, .14, 1, .9, .7), ON(5), skin, null, 6);   /* the JAW (chin, hinged) */
  put(T(new THREE.SphereGeometry(.075, 6, 4), 0, 1.69, .2, 1, .8, .5), ON(5), mouth, null, 8);                                             /* the open MOUTH */
  put(T(new THREE.CylinderGeometry(.012, .02, .22, 5), .02, 1.56, .22), ON(5), C(0xd8e8f0), null, 7);                                      /* the DROOL */
  parts.push(gwkPhoneGeo(J)); const g = mergeGeometries(parts, false); g.computeVertexNormals(); g.userData.J = J; return g; }
/* per instance -- aI0: phase, step row, step weight, react row; aI1: lean x, lean z, dip, react weight; aI2: cap + 2 sandals, head yaw, shirt hue, skin tone; aI3: look (up / down), twist, phone, the screen's glow */
function gwkMat(tex, J, opt = {}) { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, metalness: 0, map: opt.map || null }), H = J[5][1] / 1.66;
  const U = { uBT: { value: tex }, uPJ: { value: new THREE.Vector3(...J[13]) }, uNK: { value: new THREE.Vector3(...J[4]) }, uHk: { value: H } }; m.userData.gwkU = U;
  const naL = GWK.na && typeof NAGLC !== 'undefined' && typeof NAU !== 'undefined';   /* (2527) in the night alley: the ALLEY's light (the look worker's naCrowdLight + its fog), decided at creation */
  m.onBeforeCompile = sh => { sh.uniforms.uGT = GWK.uT; sh.uniforms.uGlowC = GWK.glowC; Object.assign(sh.uniforms, U); if (naL) Object.assign(sh.uniforms, NAU);   /* NAU: the same objects, written only by the alley */
    sh.vertexShader = `attribute float aK; attribute vec4 aS; attribute vec4 aI0; attribute vec4 aI1; attribute vec4 aI2; attribute vec4 aI3; uniform float uGT; uniform highp sampler2D uBT; uniform vec3 uPJ; uniform vec3 uNK; uniform float uHk; varying float vGlow; varying vec2 vPh;
      vec3 gPos; vec3 gNor;
      vec3 gPal(float h) { return .55 + .45 * cos(6.2832 * (h + vec3(0., .33, .67))); }
      vec3 gRX(vec3 p, vec3 o, float a) { p -= o; float c = cos(a), s = sin(a); return vec3(p.x, p.y * c - p.z * s, p.y * s + p.z * c) + o; }
      vec3 gRZ(vec3 p, vec3 o, float a) { p -= o; float c = cos(a), s = sin(a); return vec3(p.x * c - p.y * s, p.x * s + p.y * c, p.z) + o; }
      vec3 gRY(vec3 p, vec3 o, float a) { p -= o; float c = cos(a), s = sin(a); return vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c) + o; }
      mat3x4 gB(int r, float b) { int c = int(b + .5) * 3; return mat3x4(texelFetch(uBT, ivec2(c, r), 0), texelFetch(uBT, ivec2(c + 1, r), 0), texelFetch(uBT, ivec2(c + 2, r), 0)); }
      mat3x4 gS(int r) { mat3x4 m = gB(r, aS.x) * aS.z; if (aS.w > .01) m += gB(r, aS.y) * aS.w; return m; }
      mat3x4 gF(float row) { float i = floor(row), f = row - i; mat3x4 a = gS(int(i)); return f < .02 ? a : a * (1. - f) + gS(int(i) + 1) * f; }
      void gPose() { float t = uGT + aI0.x * 17.; vec3 p = position, n = normal; bool leg = aS.x > 13.5;
        if (abs(aK - 4.) < .5 && mod(aI2.x, 2.) < .5) p = vec3(0., 1.72, 0.); if (abs(aK - 3.) < .5 && aI2.x > 1.5) p.y *= .3;   /* the CAP or not, SANDALS (the sneaker sole only) */
        if (aK > 5.5) { p = gRX(p, vec3(0., 1.71, .1), .32 + .1 * sin(t * .8)); if (abs(aK - 7.) < .5) p.y = 1.67 - (1.67 - p.y) * (1. + .45 * (.5 + .5 * sin(t * .9))); }   /* the jaw hangs open, the drool stretches */
        if (aS.x < 2.5) p.xz *= 1. + .018 * sin(t * 1.6);   /* the BREATHING belly */
        float ir = mod(t * GWK_IFPS, GWK_IN); mat3x4 M;
        if (aI3.z < .99) { M = gF(ir); if (aI3.z > .01) M = M * (1. - aI3.z) + gF(ir + GWK_PAT) * aI3.z; } else M = gF(ir + GWK_PAT);
        if (aI0.z > .01) M = M * (1. - aI0.z) + gF(aI0.y) * aI0.z;
        float rw = aI1.w * (leg ? 1. - aI0.z * .85 : 1.); if (rw > .01) M = M * (1. - rw) + gF(aI0.w) * rw;   /* a reaction over it (while it steps, the legs keep stepping) */
        if (abs(aK - 5.) < .5) p = vec4(uPJ, 1.) * M + (p - uPJ) * smoothstep(.1, .6, aI3.z); else { p = vec4(p, 1.) * M; n = vec4(n, 0.) * M; }
        float hw = (aS.x > 3.5 && aS.x < 5.5) ? (aS.x > 4.5 ? aS.z : aS.z * .45) + (aS.y > 4.5 && aS.y < 5.5 ? aS.w : 0.) : 0.;
        if (hw > .01) { vec3 k = vec4(uNK, 1.) * M; float a = -aI3.x * (aI3.x < 0. ? .42 : .62) * hw, y = aI2.y * hw; p = gRY(gRX(p, k, a), k, y); n = gRY(gRX(n, vec3(0.), a), vec3(0.), y); }   /* the HEAD */
        float tw = leg ? 0. : aS.x > 3.5 ? 1. : (aS.x * aS.z + aS.y * aS.w) / 3.; tw *= aI3.y; p = gRY(p, vec3(0.), tw); n = gRY(n, vec3(0.), tw);   /* the shoulders TURN */
        p.y *= 1. + aI1.z; float sx = aI1.x + sin(t * .8 + 1.3) * .02, sz = aI1.y + sin(t * 1.05) * .035; p = gRZ(gRX(p, vec3(0.), sx), vec3(0.), sz); n = gRZ(gRX(n, vec3(0.), sx), vec3(0.), sz);   /* the dip, the LEAN, the dopey sway */
        gPos = p; gNor = n; }
`.replace(/GWK_IFPS/g, '10.').replace(/GWK_IN\b/g, '100.').replace(/GWK_PAT/g, '381.') + sh.vertexShader.replace('#include <beginnormal_vertex>', 'gPose(); vec3 objectNormal = gNor;')
      .replace('#include <color_vertex>', '#include <color_vertex>\n if (abs(aK - 1.) < .5 && aI2.z > .02) vColor.rgb = mix(vColor.rgb, gPal(aI2.z) * (.6 + .4 * vColor.g), .7); if (abs(aK - 2.) < .5 || abs(aK - 6.) < .5) vColor.rgb *= aI2.w;')
      .replace('void main() {', (naL ? 'varying vec3 vNaW; varying vec3 vNaN;\n' : '') + 'void main() {')
      .replace('#include <begin_vertex>', `vec3 transformed = gPos;
        { float t = uGT + aI0.x * 17., fl = .72 + .16 * sin(t * 5.3) + .08 * sin(t * 23.7) + .3 * step(.9, fract(t * .37 + aI0.x)), y = position.y / uHk, on = aI3.z * smoothstep(-.05, -.5, aI3.x);   /* the phone FLICKER: the scroll, the cuts */
          bool hd = aS.x > 4.5 && aS.x < 5.5; vPh = vec2((hd ? on * max(0., normal.z * .75 - normal.y * .35 + .12) * (1. - smoothstep(1.7, 1.98, y) * .6) : aS.x < 3.5 ? on * .4 * max(0., normal.z) * smoothstep(1.05, 1.4, y) : 0.) * fl, abs(aK - 5.) < .5 && dot(normal, vec3(0., .796, -.605)) > .9 ? fl : 0.);   /* x: the phone light on the FACE + a little on the chest (from below, the front), y: the screen itself */
          vGlow = aI3.w * smoothstep(.85, 1.7, y) * max(0., normal.z * .6 - normal.y * .45 + .2); }   /* lit from the screen, from below */` + (naL ? '\n vNaW = (modelMatrix * instanceMatrix * vec4(transformed, 1.)).xyz; vNaN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * objectNormal);' : ''));
    sh.fragmentShader = 'uniform vec3 uGlowC; varying float vGlow; varying vec2 vPh;\n' + (naL ? NAGLC + '\nvarying vec3 vNaW; varying vec3 vNaN;\n' : '') + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(.5, .78, 1.2) * (vPh.x * 2.4 * (diffuseColor.rgb * .85 + .06) + vPh.y * 1.6);   /* (2550) the PHONE light: a cold flickering glow on the face, the screen lit */\n' + (naL ? '' : ' totalEmissiveRadiance += uGlowC * vGlow * .55 * diffuseColor.rgb;   /* the screen light on their faces */'));
    if (naL) sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `outgoingLight = diffuseColor.rgb * naCrowdLight(vNaW, normalize(vNaN)) + totalEmissiveRadiance;   /* the alley's lamps + neon spills (the billboard's cyan) */
      outgoingLight = mix(outgoingLight, uFogC, 1. - exp(-length(vNaW - cameraPosition) * uFogD));   /* its air */
      #include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'gwk5' + (opt.map ? 'm' : '') + (naL ? 'na' : ''); return m; }
function gwkMesh(type) { if (GWK.mesh[type]) return GWK.mesh[type]; const g = GWK.geo && GWK.geo[type] || gwkBody(type === 1), N = GWK.cap, J = g.userData.J, tex = gwkTex(); gwkBakeRig(J, tex);
  for (const a of ['aI0', 'aI1', 'aI2', 'aI3']) { const at = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); at.setUsage(THREE.DynamicDrawUsage); g.setAttribute(a, at); }
  const m = new THREE.InstancedMesh(g, gwkMat(tex, J, GWK.opt && GWK.opt[type] || {}), N); m.count = 0; m.frustumCulled = false; m.castShadow = false; m.receiveShadow = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  m.name = 'gawkers ' + (type ? 'W' : 'M'); m.userData = { n: 0, J, tex }; scene.add(m); return GWK.mesh[type] = m; }
/* ---- the SCREENS: a floating holo billboard (a frame + an animated canvas face) */
function gwkScreenTex(k) { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 160; const x = cv.getContext('2d'), hue = [190, 320, 45, 150][k % 4];
  const g = x.createLinearGradient(0, 0, 256, 160); g.addColorStop(0, `hsl(${hue},90%,45%)`); g.addColorStop(1, `hsl(${(hue + 60) % 360},90%,25%)`); x.fillStyle = g; x.fillRect(0, 0, 256, 160);
  for (let i = 0; i < 160; i += 4) { x.fillStyle = 'rgba(0,0,0,.12)'; x.fillRect(0, i, 256, 2); }
  x.fillStyle = '#fff4c8'; x.beginPath(); x.arc(92, 82, 44, 0, 6.283); x.fill(); x.fillStyle = '#e04050'; x.beginPath(); x.arc(92, 82, 36, .2, 6.1); x.fill();   /* a pizza-ish thing */
  x.fillStyle = '#fff4c8'; for (const [a, b] of [[80, 70], [104, 92], [90, 100], [110, 66]]) { x.beginPath(); x.arc(a, b, 6, 0, 6.283); x.fill(); }
  x.fillStyle = 'rgba(255,255,255,.85)'; x.fillRect(160, 40, 70, 14); x.fillRect(160, 64, 54, 14); x.fillRect(160, 88, 62, 14);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; }
function gwkScreen(x, z, yaw, k) { const gy = groundUnder(x, z, player.pos.y + 30), g = new THREE.Group(), w = 2.8, h = 1.75, y = gy + 3.3;
  const fm = new THREE.MeshStandardMaterial({ color: 0x1a1c24, roughness: .4, metalness: .7 }), frame = new THREE.Mesh(new THREE.BoxGeometry(w + .16, h + .16, .12), fm);
  const sm = new THREE.MeshBasicMaterial({ map: gwkScreenTex(k), toneMapped: false, color: new THREE.Color(1.6, 1.6, 1.6) }), scr = new THREE.Mesh(new THREE.PlaneGeometry(w, h), sm); scr.position.z = .065;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(.18, .32, .25, 10), fm); base.position.y = -h / 2 - .45; const beam = new THREE.Mesh(new THREE.CylinderGeometry(.04, .14, .5, 8, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(.3, 1.5, 2.2), toneMapped: false, transparent: true, opacity: .45, depthWrite: false })); beam.position.y = -h / 2 - .2;
  g.add(frame, scr, base, beam); g.position.set(x, y, z); g.rotation.y = yaw; scene.add(g);
  const S = { g, scr, sm, frame, base, beam, x, z, y, yaw, w, h, alive: true, k, col: [[.35, 1.4, 2], [2, .5, 1.4], [2, 1.5, .4], [.5, 2, 1]][k % 4] }; GWK.screens.push(S); return S; }
function gwkScreenIn(S, p) { const dx = p.x - S.x, dz = p.z - S.z, c = Math.cos(-S.yaw), s = Math.sin(-S.yaw), lx = dx * c + dz * s, lz = -dx * s + dz * c; return Math.abs(lx) < S.w / 2 + .1 && Math.abs(p.y - S.y) < S.h / 2 + .1 && Math.abs(lz) < .3; }
function gwkBreak(S, at) { if (!S.alive) return; if (S.ext) return gwkBreakExt(S, at); S.alive = false; S.brokeT = clock; const p = at || new THREE.Vector3(S.x, S.y, S.z);
  S.sm.map = null; S.sm.color.setRGB(.03, .03, .05); S.sm.needsUpdate = true; S.beam.visible = false; S.scr.scale.set(1, 1, 1);
  for (let q = 0; q < 26; q++) spawnDebris(p.x + rand(-1, 1), p.y + rand(-.6, .6), p.z + rand(-1, 1), rand(-4, 4), rand(1, 5), rand(-4, 4), q % 3 ? 0x9fe8ff : 0x20242c, rand(.05, .14), rand(1, 2), 10);
  for (let q = 0; q < 22; q++) spark(p, new THREE.Vector3(rand(-6, 6), rand(-2, 6), rand(-6, 6)), rand(.3, .6), rand(.2, .4), q % 12, S.col, { drag: 2 });
  sfxSet('imp_glass', .8, .8, 1); sfxSet('crash', .4, 1.3, 1.5); setTimeout(() => { try { sfxSet('imp_glass', .4, 1.2, 1.4); } catch (e) {} }, 140);
  for (const G of GWK.list) if (G.S === S) { G.st = 'confused'; G.t = rand(1.8, 3.4); G.S = null; } GWK.log && GWK.log.push(['break', S.k]); }
function gwkRepair(S) { if (S.alive) return; if (S.ext) { try { naScreenFix(S.slot); } catch (e) {} S.alive = true; return; } S.alive = true; S.sm.map = gwkScreenTex(S.k); S.sm.color.setRGB(1.6, 1.6, 1.6); S.sm.needsUpdate = true; S.beam.visible = true; }
/* ---- (2499) THE NIGHT ALLEY (the look worker's ?sb=nightalley, his neurobliss ref): its screens (JAX.alley.screens: slot, pos, w, h, facing) are the
   huddles' screens -- the NEURO BLISS billboard (slot 4) gets a crowd of ~30 packed in front of it, facing it; shot, it is repainted dark + cracked through
   the alley's own naScreenDraw and its light (the slot's neon) goes off; its crowd looks round and shuffles off to the alley's other screens */
function gwkBreakExt(S, at) { const p = at || new THREE.Vector3(S.x, S.y, S.z); let ok = true;
  try { ok = naScreenBreak(S.slot, p) !== false; } catch (e) { console.warn('gawker billboard', e); }   /* (2502) the look worker's hook: black + cracks, its light off, glass + sparks + sound */
  S.alive = false; S.brokeT = clock; if (ok) shk('misc', .12);
  for (const G of GWK.list) if (G.S === S) { G.st = 'confused'; G.t = rand(1.8, 3.6); G.S = null; } GWK.log && GWK.log.push(['break', 'slot' + S.slot]); }
/* relit (naScreenFix: the alley's RELIGHT button too) -> the screen is a screen again; the phone-starers drift back to it */
if (typeof naScreenFix === 'function') naScreenFix = (nf => function (slot) { const r = nf.apply(this, arguments); try { for (const S of GWK.screens) if (S.ext && S.slot === slot) S.alive = true; } catch (e) {} return r; })(naScreenFix);
function gwkAlley() { GWK.alleyDone = true; const L = NA.screens || []; GWK.fixY = NA.y; let big = null;
  L.forEach((s, k) => { const S = { ext: true, slot: s.slot, x: s.pos[0], y: s.pos[1], z: s.pos[2], w: s.w, h: s.h, yaw: Math.atan2(s.facing[0], s.facing[2]), alive: true, k, col: [.35, 1.4, 2] };
    if (s.slot === 4) { Object.assign(S, { r0: 3, r1: 12.5, ang: .5 }); big = S; } else Object.assign(S, { r0: 1.2, r1: 2.8, ang: .7 }); GWK.screens.push(S); });
  if (big) { gwkHuddle(big, 30);
    /* (2557) three PHONE-STARERS stand at the crowd's near edge, side-on to the alley: their lit faces show from its mouth (inside the pack the bodies hide them) */
    const L3 = GWK.list.filter(G => G.S === big).sort((a, b) => (b.phone ? 1 : 0) - (a.phone ? 1 : 0)).slice(0, 3);
    L3.forEach((G, i) => { G.pw = 1; const a = big.yaw + [-.24, .04, .27][i], r = 12.2; G.phone = true; G.x = big.x + Math.sin(a) * r; G.z = big.z + Math.cos(a) * r; G.slot = [G.x, G.z]; G.yaw = big.yaw + [.95, -1.05, -.8][i]; G.glow = 0; G.look = -.75; G.dirty = true; }); gwkRelax(GWK.list.filter(G => G.S === big)); } GWK.log.push(['alley', L.length]); }
/* ---- a gawker */
function gwkAdd(x, z, S, type) { const M = gwkMesh(type), i = M.userData.n; if (i >= GWK.cap) return null; M.userData.n++; M.count = M.userData.n; const pr = Math.random();
  const G = { type, i, x, z, y: groundUnder(x, z, player.pos.y + 20), yaw: 0, st: 'idle', t: 0, S, slot: [x, z], ph: Math.random(), phone: Math.random() < .25, glow: S ? 1 : 0, moanT: -9, vx: 0, vz: 0, dirty: true,
    look: 1, hy: 0, hv: 0, pw: 0, lk: 0, lkT: rand(0, 2), lkD: 0, pers: pr < .3 ? .75 : pr < .8 ? .42 : .1,   /* the HEAD: some are curious, most now and then, a few never bother */
    lx: 0, lz: 0, vlx: 0, vlz: 0, dp: 0, dv: 0, tw: 0, tv: 0, sq: 0, sa: 0, sf: 0, sw: 0, sc: 'walk', ct: 9, ck: 0, rt: 1, rc: null, box: null, boxT: -9 };
  if (GWK.fixY !== undefined) G.y = GWK.fixY;
  { const a2 = M.geometry.attributes.aI2; a2.setXYZW(i, (Math.random() < .3 ? 1 : 0) + (Math.random() < .35 ? 2 : 0), 0, Math.random() < .4 ? 0 : Math.random(), rand(.72, 1.18)); a2.needsUpdate = true; }   /* a cap + 2 sandals, the head's yaw (live), the shirt's colour, the skin tone */
  if (G.phone) { G.yaw = rand(0, 6.283); G.look = -.75; G.pw = 1; G.glow = 0; }   /* the PHONE-STARERS: their own heading, not the screen's */
  if (S) G.slot = gwkSlot(S); GWK.list.push(G); return G; }
function gwkSlot(S) { const n = GWK.list.filter(G => G.S === S).length, a = S.yaw + rand(-(S.ang || .75), S.ang || .75) * (1 + n * .04 * (S.ang ? 0 : 1)), r = S.r0 ? rand(S.r0, S.r0 + (S.r1 - S.r0) * Math.min(1, .25 + n / 30)) : rand(1.3, 2.3) + n * .05;   /* (his mood ref) packed shoulder to shoulder under it */ return [S.x + Math.sin(a) * r, S.z + Math.cos(a) * r]; }
function gwkHuddle(S, n) { const N = []; for (let q = 0; q < n; q++) { const sl = gwkSlot(S), G = gwkAdd(sl[0], sl[1], S, Math.random() < .4 ? 1 : 0); if (G) { G.slot = sl; G.x = sl[0]; G.z = sl[1]; if (!G.phone) G.yaw = Math.atan2(S.x - G.x, S.z - G.z); N.push(G); } } gwkRelax(GWK.list.length > 60 ? N : GWK.list.filter(G => G.st === 'idle')); }
/* the spots settle shoulder to shoulder before anyone stands on them: nobody starts inside a neighbour or a wall */
function gwkRelax(N) { const R = GWK.R * 2; for (let it = 0; it < 60; it++) { let mv = 0; for (let a = 0; a < N.length; a++) { const A = N[a]; for (let b = a + 1; b < N.length; b++) { const B = N[b]; let dx = B.x - A.x, dz = B.z - A.z, d = Math.hypot(dx, dz); if (d >= R) continue; if (d < 1e-3) { dx = .01; dz = .013; d = .0164; } const k = (R - d) / d * .5; A.x -= dx * k; A.z -= dz * k; B.x += dx * k; B.z += dz * k; mv = 1; } gwkWalls(A); } if (!mv) break; }
  for (const G of N) { G.slot = [G.x, G.z]; G.dirty = true; } }
function gwkWalls(G) { if (clock - G.boxT > 2) { G.boxT = clock; G.box = STATIC.filter(b => b.max.y > G.y + .35 && b.min.y < G.y + 1.5 && b.max.x > G.x - 4 && b.min.x < G.x + 4 && b.max.z > G.z - 4 && b.min.z < G.z + 4); }
  const r = GWK.R - .06; for (const b of G.box) { const cx = Math.max(b.min.x, Math.min(b.max.x, G.x)), cz = Math.max(b.min.z, Math.min(b.max.z, G.z)); let dx = G.x - cx, dz = G.z - cz, d = Math.hypot(dx, dz); if (d >= r) continue;
    if (d > 1e-4) { const k = (r - d) / d; G.x += dx * k; G.z += dz * k; } else { const l = G.x - b.min.x, rr = b.max.x - G.x, n = G.z - b.min.z, f = b.max.z - G.z, m = Math.min(l, rr, n, f); if (m === l) G.x = b.min.x - r; else if (m === rr) G.x = b.max.x + r; else if (m === n) G.z = b.min.z - r; else G.z = b.max.z + r; } } }
function gwkNextScreen(G) { let best = null, bd = 1e9; for (const S of GWK.screens) { if (!S.alive) continue; const n = GWK.list.filter(o => o.S === S).length; const d = Math.hypot(S.x - G.x, S.z - G.z) + n * 1.5; if (d < bd) { bd = d; best = S; } } return best; }
/* ---- (2566) BUMPED (the hub NPCs' reaction, 12g hublHit: a spring lean away from the hit, the two Mixamo head-hit clips, a dip on a big one). nx, nz = which way it is
   pushed, k = how hard: under .3 a BRUSH (the shoulder gives), to .75 a STUMBLE (a flinch, a step or two), above a big STAGGER. By side: in the face = the head snaps,
   from behind = pitched forward, from the side = a sideways step, the shoulders carried round. fx, fz: her own way (it turns the shoulder she catches) */
function gwkReact(G, nx, nz, k, fx = nx, fz = nz) { const s = Math.sin(G.yaw), c = Math.cos(G.yaw), lf = nx * s + nz * c, lr = nx * c - nz * s, v = rand(.85, 1.15); k = Math.min(1.3, k);
  G.vlx += lf * k * 11 * v * (lf > 0 ? 1.25 : 1); G.vlz -= lr * k * 11 * v; G.tv += (nx * fz - nz * fx) * (2.2 + 5 * k) * v; if (k > .75) G.dv -= 1.7 * k;
  G.ck = k; G.rt = rand(.4, 1.1) + k * rand(.5, 1.3); G.dirty = true; if (k < .3) return; G.vx += nx * k * 1.5; G.vz += nz * k * 1.5;
  const C = GWKC.clips[k > .62 && lf < .3 ? 'hit2' : 'hit1']; if (C && (!G.rc || G.rc.t > G.rc.T * .45 || k > G.rc.k + .25)) { const f = C.fps * rand(.85, 1.2); G.rc = { C, t: 0, f, k, T: (C.n - 1) / f, w: (lf < -.3 ? 1 : lf > .3 ? .4 : .6) * Math.min(1, .5 + k * .7), w0: G.rc ? G.rw : 0 }; }
  if (k > .5 && clock - G.moanT > 1.6 && clock - GWK.moanT > .3 && Math.random() < .3 + k * .5) { G.moanT = GWK.moanT = clock; gwkMoan(G); } }
function gwkHit(G, dir, k = 1) { const L = Math.hypot(dir.x, dir.z) || 1; G.ct = 0; gwkReact(G, dir.x / L, dir.z / L, .55 + .3 * k); G.vx += dir.x / L * .8 * k; G.vz += dir.z / L * .8 * k;
  if (clock - G.moanT > .8 && clock - GWK.moanT > .14) { G.moanT = GWK.moanT = clock; gwkMoan(G); } }
function gwkMoan(G) { try { if (sfxSet(GWK.moanKey || 'gwk_moan', .75, .85, 1.05, new THREE.Vector3(G.x, G.y + 1.6, G.z)) !== false) return;   /* (2477) the sound worker's moan (2471: 4 variants, its own falloff + voice cap) */ sfxSet('body', .5, .32 + Math.random() * .08, .4); setTimeout(() => { try { sfxSet('rumble', .25, .55, .7); } catch (e) {} }, 60); } catch (e) {} }   /* (a stand-in: the sound worker's moan replaces it -- GWK.moanKey) */
/* ---- (2566) THE PUSH: she walks INTO the crowd and through it. Position-based: each body she overlaps is moved clear of her, off to the side of her line (so the pack
   opens), passes the overlap on to its neighbours (3 rounds: the pack mushes), stays out of the walls; what it moved becomes its speed, so it carries on a step and
   rebalances. She is only ever SLOWED (GWK.slow, more in a thick clump), never moved back or stopped. */
const _gkA = [];
function gwkPush(dt) { const P = player, H = GWK.her, R2 = GWK.R * 2, RH = GWK.R + GWK.herR, inY = G => Math.abs(P.pos.y - G.y) < 1.5; let dx = P.pos.x - H.x, dz = P.pos.z - H.z, st = Math.hypot(dx, dz); if (st > 1.6 || !H.on) { dx = dz = st = 0; H.sl = 0; } H.on = 1;
  if (H.sl > .01 && st > 1e-4 && P.grounded !== false) { P.pos.x -= dx * H.sl; P.pos.z -= dz * H.sl; }   /* the crowd's RESISTANCE */
  const sp = st / Math.max(dt, 1e-3), ux = st > 1e-4 ? dx / st : 0, uz = st > 1e-4 ? dz / st : 0, px = P.pos.x, pz = P.pos.z; H.x = px; H.z = pz; H.sp = sp; let hit = 0;
  const A = _gkA; A.length = 0; for (const G of GWK.list) { G.ct += dt; const near = inY(G) && Math.abs(G.x - px) < 2.6 && Math.abs(G.z - pz) < 2.6; G.aw = near || G.st === 'walk' || G.vx * G.vx + G.vz * G.vz > 4e-4 || Math.abs(G.x - G.slot[0]) + Math.abs(G.z - G.slot[1]) > .06; if (G.aw) A.push(G); }
  if (!A.length) { H.sl *= Math.exp(-8 * dt); return; }
  for (const G of A) { G.x0 = G.x; G.z0 = G.z; const hx = G.slot[0] - G.x, hz = G.slot[1] - G.z, d = Math.hypot(hx, hz), damp = Math.exp(-5 * dt); G.vx *= damp; G.vz *= damp;
    const go = G.st === 'walk' || (G.st === 'idle' || G.st === 'phone') && G.ct > G.rt && d > .05; if (go && d > .1 && G.ct > 5 && G.st !== 'walk') { const k = Math.min(1, .6 * dt); G.slot[0] -= hx * k; G.slot[1] -= hz * k; }   /* its spot is taken: it settles for the one beside */ if (go && d > 1e-3) { const v = Math.min(G.st === 'walk' ? .85 : .6, d * 1.6), k = 1 - Math.exp(-7 * dt); G.vx += (hx / d * v - G.vx) * k; G.vz += (hz / d * v - G.vz) * k; } G.x += G.vx * dt; G.z += G.vz * dt; }
  for (let it = 0; it < 3; it++) { for (const G of A) { if (!inY(G)) continue; let ex = G.x - px, ez = G.z - pz, d = Math.hypot(ex, ez); if (d >= RH) continue; if (d < 1e-3) { ex = uz || 1; ez = -ux; d = 1; } ex /= d; ez /= d; const o = RH - Math.min(d, RH);
        const f = ex * ux + ez * uz, sd = (ez * ux - ex * uz) >= 0 ? 1 : -1; let qx = ex, qz = ez; if (f > .2 && sp > .3) { qx += -uz * sd * f * 1.1; qz += ux * sd * f * 1.1; const l = Math.hypot(qx, qz); qx /= l; qz /= l; }   /* ahead of her: off to its own side of her line */
        const m = o / Math.max(.6, qx * ex + qz * ez); G.x += qx * m; G.z += qz * m;
        if (!it) { hit += .5 + o * 2; const s = Math.max(0, f) * sp; if (G.ct > .45) { gwkReact(G, qx, qz, s < 2.2 ? .1 + s * .08 : s < GWK.big ? .34 + (s - 2.2) * .07 : .85 + Math.min(.4, (s - GWK.big) * .06), ux, uz); G.lk = 1; G.lkT = rand(1, 2.2); G.lkD = rand(.05, .3); } else { const y = G.yaw, sn = Math.sin(y), cs = Math.cos(y); G.vlx += (qx * sn + qz * cs) * dt * 5; G.vlz -= (qx * cs - qz * sn) * dt * 5; } G.sa = Math.atan2(ex, ez); G.sq = Math.min(.14, G.sq + dt * 1.2); G.ct = 0; } }
    for (let a = 0; a < A.length; a++) { const G = A[a]; for (const B of GWK.list) { if (B === G || B.aw && B.i + B.type * 1e4 < G.i + G.type * 1e4) continue; const bx = B.x - G.x, bz = B.z - G.z; if (Math.abs(bx) > R2 || Math.abs(bz) > R2) continue; const d = Math.hypot(bx, bz); if (d >= R2 || d < 1e-4 || Math.abs(B.y - G.y) > 1.5) continue; const o = R2 - d; if (o < .004) continue;
        if (!B.aw) { B.aw = true; B.x0 = B.x; B.z0 = B.z; A.push(B); } let kb = G.ct < .1 && B.ct > .1 ? .85 : B.ct < .1 && G.ct > .1 ? .15 : .5; const ox = bx / d * o * .8, oz = bz / d * o * .8; G.x -= ox * (1 - kb); G.z -= oz * (1 - kb); B.x += ox * kb; B.z += oz * kb;
        if (G.ct > 2 && B.ct > 2 && G.st === 'idle' && B.st === 'idle') { G.slot[0] -= ox * .5; G.slot[1] -= oz * .5; B.slot[0] += ox * .5; B.slot[1] += oz * .5; }   /* two spots too close (a newcomer): they shuffle over for good */
        for (const [Q, W, s] of [[B, G, 1], [G, B, -1]]) if (W.ct < .25 && W.ck > .2 && Q.ct > .7) { const k = Math.min(.6, W.ck * .6); if (k > .12 && o > .012) { Q.ct = .3; gwkReact(Q, s * bx / d, s * bz / d, k); } } } }   /* the shove PASSES ON, weaker each time */
    for (const G of A) gwkWalls(G); }
  for (const G of A) { const vx = (G.x - G.x0) / dt, vz = (G.z - G.z0) / dt, v = Math.hypot(vx, vz), c = v > 4 ? 4 / v : 1; if (dt > 1e-4) { G.vx = vx * c; G.vz = vz * c; } G.dirty = true; }
  const want = hit > 0 ? Math.min(GWK.slow[1], GWK.slow[0] + hit * .13) * (sp > GWK.big ? .75 : 1) : 0; H.sl += (want - H.sl) * (1 - Math.exp(-(want > H.sl ? 14 : 2.2) * dt)); }
/* ---- (2566) THE HEADS NOTICE HER (his Korajin villagers, NPCLOOK.md there): she comes near, in front of or beside it -> by its nature it may look, after its own beat: the
   head FOLLOWS her on a loose spring, the shoulders help past the neck, then it lets go and drifts back to the screen, and leaves her be for a while */
function gwkLook(G, dt) { const P = player, dx = P.pos.x - G.x, dz = P.pos.z - G.z, d = Math.hypot(dx, dz); let r = Math.atan2(dx, dz) - G.yaw; r = Math.atan2(Math.sin(r), Math.cos(r)); G.lkT -= dt; let ty = 0, tt = 0, on = false;
  if (G.lk === 0 && G.lkT <= 0) { if (d < GWK.glR && Math.abs(r) < 1.9 && G.st !== 'walk') { if (Math.random() < G.pers) { G.lk = 1; G.lkD = rand(.05, .9); G.lkT = rand(1, 2.8); } else G.lkT = rand(3, 7); } else G.lkT = .25; }
  if (G.lk === 1) { G.lkD -= dt; if (G.lkD <= 0) { on = true; if (Math.abs(r) > 2.1 || d > GWK.glR + 2 || G.lkT <= 0) { G.lk = 0; G.lkT = rand(5, 11); on = false; } } else G.lkT += dt; }
  if (on) { ty = Math.max(-GWK.neck, Math.min(GWK.neck, r)); tt = Math.max(-.4, Math.min(.4, r - ty)) + ty * .12; }
  if (G.st === 'confused') ty = Math.sin(GWK.uT.value * 1.7 + G.ph * 17) * .9;
  const w = on ? 6.5 : 4, s = Math.min(dt, .04); G.hv += (w * w * (ty - G.hy) - 1.25 * w * G.hv) * s; G.hy += G.hv * s; G.hy = Math.max(-1.3, Math.min(1.3, G.hy));
  const tl = on ? (G.pw > .5 ? .05 : .15) : G.st === 'idle' ? (G.phone ? -.75 : 1) : G.st === 'confused' ? .15 : G.st === 'phone' ? -.75 : .1; G.look += (tl - G.look) * (1 - Math.exp(-(on ? 6 : 3) * dt));
  const tp = G.st === 'phone' || G.st === 'idle' && G.phone ? 1 : 0; G.pw += (tp - G.pw) * (1 - Math.exp(-5 * dt)); if (Math.abs(tp - G.pw) < .005) G.pw = tp;
  if (Math.abs(G.hy) + Math.abs(G.hv) > .002 || Math.abs(tl - G.look) > .004 || G.pw !== tp || G.st === 'confused') G.dirty = true; return tt; }
/* the springs (the hub's: critically damped), the reaction clip, the steps under it */
function gwkBodyStep(G, dt, tt) { const s = Math.min(dt, .04), w = 8.5; G.vlx -= (w * w * G.lx + 1.7 * w * G.vlx) * s; G.vlz -= (w * w * G.lz + 1.7 * w * G.vlz) * s; G.dv -= (121 * G.dp + 22 * G.dv) * s; G.tv -= (49 * (G.tw - tt) + 10 * G.tv) * s;
  G.lx = Math.max(-.5, Math.min(.5, G.lx + G.vlx * s)); G.lz = Math.max(-.45, Math.min(.45, G.lz + G.vlz * s)); G.dp = Math.max(-.2, Math.min(.04, G.dp + G.dv * s)); G.tw = Math.max(-.9, Math.min(.9, G.tw + G.tv * s)); if (G.ct > .1) G.sq *= Math.exp(-7 * dt);
  G.rw = 0; if (G.rc) { const r = G.rc; r.t += dt; if (r.t >= r.T) G.rc = null; else { G.rw = r.w * Math.min(1, r.w0 + r.t / .09) * Math.min(1, (r.T - r.t) / .4); G.rr = r.C.at + Math.min(r.C.n - 1.01, r.t * r.f); } G.dirty = true; }
  const v = Math.hypot(G.vx, G.vz); if (v > .08) { const sn = Math.sin(G.yaw), cs = Math.cos(G.yaw), lf = (G.vx * sn + G.vz * cs) / v, lr = (G.vx * cs - G.vz * sn) / v, c = lf > .6 ? 'walk' : lf < -.6 ? 'stepb' : lr > 0 ? 'stepl' : 'stepr'; if (c !== G.sc && G.sw < .25) G.sc = c; else if (c !== G.sc) G.swap = 1; }
  if (G.sc && G.swap && G.sw < .25) G.swap = 0; const tw = G.swap ? 0 : Math.min(1, Math.max(0, v - .08) / .4); G.sw += (tw - G.sw) * (1 - Math.exp(-(G.swap ? 18 : 9) * dt)); if (G.sw < .01) G.sw = 0; const C = GWKC.clips[G.sc]; if (C) G.sf = (G.sf + dt * C.fps / (C.n - 1) * (G.sc === 'walk' ? Math.max(.55, Math.min(1.8, v / .95)) : Math.max(.6, Math.min(1.5, v / 1.6)))) % 1;
  if (G.sw > 0 || G.sq > .002 || Math.abs(G.lx) + Math.abs(G.lz) + Math.abs(G.dp) + Math.abs(G.tw - tt) + Math.abs(G.vlx) + Math.abs(G.vlz) + Math.abs(G.tv) > .004) G.dirty = true; else G.sq = 0; }
/* ---- the tick: bodies near her or moving run every frame; the rest stand in the shader and cost nothing */
const _gkM = new THREE.Matrix4(), _gkU = {};
function gwkTick(dt) { const t0 = performance.now(), cp = camera.position; GWK.uT.value += dt; if (GWK.push) try { gwkPush(Math.max(dt, 1e-3)); } catch (e) { if (!GWK.err) { GWK.err = 1; console.warn('gawker push', e); } }
  for (const G of GWK.list) { const far = Math.hypot(G.x - cp.x, G.z - cp.z) > GWK.far; if (far && G.st !== 'walk' && !G.aw) continue;   /* asleep */
    G.t -= dt; if (G.st === 'confused' && G.t <= 0 || G.st === 'phone' && Math.random() < .5 * dt) { const S = gwkNextScreen(G); if (S) { G.S = S; G.slot = gwkSlot(S); G.st = 'walk'; } else G.st = 'phone'; }
    if (G.st === 'walk' && Math.hypot(G.slot[0] - G.x, G.slot[1] - G.z) < .25) { G.st = 'idle'; if (G.phone) G.yaw += .01; }
    const tg = G.S && G.S.alive && G.st === 'idle' && !G.phone ? 1 : 0; if (G.glow !== tg) { G.glow += (tg - G.glow) * (1 - Math.exp(-4 * dt)); if (Math.abs(tg - G.glow) < .01) G.glow = tg; G.dirty = true; }
    /* MOTHS TO A FLAME: only a screen turns the body (a walk to another one turns it along the way) */
    let ty = null; if (G.st === 'walk') { if (Math.hypot(G.vx, G.vz) > .15) ty = Math.atan2(G.vx, G.vz); } else if (G.S && G.st === 'idle' && !G.phone && G.ct > .5) ty = GWK.lookHer ? Math.atan2(player.pos.x - G.x, player.pos.z - G.z) : Math.atan2(G.S.x - G.x, G.S.z - G.z);
    if (ty !== null) { let d = ty - G.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) > .02) { G.yaw += d * Math.min(1, (G.st === 'walk' ? 3 : 2) * dt); G.dirty = true; } }
    const tt = gwkLook(G, dt); gwkBodyStep(G, dt, tt);
    if (G.dirty) { G.dirty = false; if (G.aw && GWK.fixY === undefined) G.y = groundUnder(G.x, G.z, G.y + .6); const M = GWK.mesh[G.type], at = M.geometry.attributes, c = Math.cos(G.yaw), s = Math.sin(G.yaw), a = Math.sin(G.sa), b = Math.cos(G.sa), q = G.sq, xx = 1 - q * a * a + q * .55 * b * b, zz = 1 - q * b * b + q * .55 * a * a, xz = -q * a * b * 1.55;   /* she SQUASHES into it: flatter along the push, fuller across */
      _gkM.set(xx * c - xz * s, 0, xx * s + xz * c, G.x, 0, 1, 0, G.y, xz * c - zz * s, 0, xz * s + zz * c, G.z, 0, 0, 0, 1); M.setMatrixAt(G.i, _gkM); const C = GWKC.clips[G.sc];
      at.aI0.setXYZW(G.i, G.ph, C ? C.at + G.sf * (C.n - 1) : 0, C ? G.sw : 0, G.rr || 0); at.aI1.setXYZW(G.i, G.lx, G.lz, G.dp, G.rw); at.aI2.setY(G.i, G.hy); at.aI3.setXYZW(G.i, G.look, G.tw, GWKC.ok ? G.pw : 0, G.glow); _gkU[G.type] = 1; } }
  for (const t in _gkU) if (_gkU[t]) { _gkU[t] = 0; const M = GWK.mesh[t]; M.instanceMatrix.needsUpdate = true; for (const a of ['aI0', 'aI1', 'aI2', 'aI3']) M.geometry.attributes[a].needsUpdate = true; }
  if (GWK.list.length) { const S = GWK.screens.find(S => S.alive); if (S) GWK.glowC.value.setRGB(S.col[0] * .8, S.col[1] * .8, S.col[2] * .8); for (const S of GWK.screens) if (S.alive && !S.ext) { S.sm.map.offset.x = Math.sin(GWK.uT.value * .7 + S.k) * .02; S.scr.position.z = .065 + Math.sin(GWK.uT.value * 9 + S.k) * .002; } }
  GWK.ms = GWK.ms * .9 + (performance.now() - t0) * .1; }
/* ---- hits: rounds, melee, blasts stagger them (never hurt); a round into a screen breaks it */
bulletHit = (bh => function (p, dir, dmg) { try { if (GWK.list.length || GWK.screens.length) { for (const S of GWK.screens) if (S.alive && gwkScreenIn(S, p)) { if (dmg !== 0) gwkBreak(S, p.clone()); return 'glass'; }
      for (const G of GWK.list) if (Math.hypot(p.x - G.x, p.z - G.z) < .62 && p.y > G.y && p.y < G.y + 1.95) { if (dmg !== 0) gwkHit(G, dir || new THREE.Vector3(p.x - player.pos.x, 0, p.z - player.pos.z)); return 'stone'; } } } catch (e) {} return bh.apply(this, arguments); })(bulletHit);
explode = (ex => function (p, R = 2.3) { try { for (const G of GWK.list) { const d = Math.hypot(G.x - p.x, G.z - p.z); if (d < R + 1.2) gwkHit(G, new THREE.Vector3(G.x - p.x, 0, G.z - p.z), 1.5); } for (const S of GWK.screens) if (S.alive && Math.hypot(S.x - p.x, S.z - p.z) < R + .8 && Math.abs(S.y - p.y) < R + 1) gwkBreak(S, p.clone()); } catch (e) {} return ex.apply(this, arguments); })(explode);
if (typeof conMelee === 'function') conMelee = (cm => function (a, b, m, push) { let at = null; try { for (const G of GWK.list) { if (m.hitT.has(G)) continue; if (Math.hypot(b.x - G.x, b.z - G.z) < .9 && b.y > G.y && b.y < G.y + 2) { m.hitT.set(G, m.t); gwkHit(G, push || new THREE.Vector3(G.x - player.pos.x, 0, G.z - player.pos.z), 1.3); at = b.clone(); } } } catch (e) {} const r = cm.apply(this, arguments); return r || at; })(conMelee);
/* ---- his model, when it lands: its vertices get their part by height / side (the same shader rig) */
/* HIS MODEL (2511: "a real rigged gawker -- breathing idle, hit reactions, crowd movement, getting knocked around"): ONE GLB, MIXAMO bone names. Each vertex
   joins the part of its strongest bone (Head / Neck -> head, a Jaw bone -> jaw, Left* / Right* arm + hand -> the arms, Left* / Right* leg + foot -> the
   legs, Hips / Spine -> the body), the pivots are read off the bones' rest positions, his texture is kept -- and the SAME instanced shader rig drives it:
   still ONE draw per body type for the whole crowd (no per-gawker skeleton). Normalised to 1.95 m, feet at 0, facing +Z (Mixamo's front). Perf DEBUG:
   GAWKER MODEL BOX / REAL (jax.gwkModel; REAL needs GWK.path[type], set when his file lands); JAX.gwk.useModel(url, type) to try any Mixamo GLB. */
function gwkBoneOf(o) { for (; o; o = o.parent) { const n = String(o.name || '').replace(/^mixamorig\d*[:_]?/i, '').replace(/^.*:/, ''), i = GWKB.findIndex(b => b.toLowerCase() === n.toLowerCase()); if (i >= 0) return i; } return 0; }   /* a finger, a toe, an eye: its nearest bone of the 20 */
function gwkUseModel(url, type = 0) { return new Promise(res => gltfLoader.load(url, gl => { try { gl.scene.updateMatrixWorld(true); const gs = [], J = new Array(20); let map = null, nb = 0; const V = new THREE.Vector3();
    gl.scene.traverse(o => { if (!o.isSkinnedMesh) return; const g = o.geometry.clone(), B = o.skeleton.bones, to = B.map(gwkBoneOf), n = g.attributes.position.count, as = new Float32Array(n * 4), SI = g.attributes.skinIndex, SW = g.attributes.skinWeight; nb = Math.max(nb, B.length);
      for (let i = 0; i < n; i++) { const w = {}; for (let k = 0; k < 4; k++) { const b = to[SI.getComponent(i, k)]; w[b] = (w[b] || 0) + SW.getComponent(i, k); } const s = Object.entries(w).sort((a, b) => b[1] - a[1]), a = s[0], b = s[1] || [a[0], 0], t = a[1] + b[1] || 1; as.set([+a[0], +b[0], a[1] / t, b[1] / t], i * 4); }
      g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(B[0].matrixWorld, o.skeleton.boneInverses[0]));   /* out of the bind space, into the rest pose the bones stand in */
      B.forEach((b, i) => { const k = to[i], nm = String(b.name).replace(/^mixamorig\d*[:_]?/i, '').replace(/^.*:/, ''); if (nm.toLowerCase() === GWKB[k].toLowerCase()) J[k] = b.getWorldPosition(V).toArray(); });
      for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); if (!g.attributes.normal) g.computeVertexNormals(); g.setAttribute('aS', new THREE.BufferAttribute(as, 4)); g.morphAttributes = {};
      if (!map && o.material && o.material.map) map = o.material.map; gs.push(g.index ? g.toNonIndexed() : g); });
    const miss = GWKB.filter((b, i) => !J[i]); if (!gs.length || miss.length) throw new Error(gs.length ? 'bones missing: ' + miss.join() : 'no skinned mesh'); let g = mergeGeometries(gs, false); g.computeBoundingBox(); const bb = g.boundingBox, k = 1.95 / (bb.max.y - bb.min.y), cx = (bb.min.x + bb.max.x) / 2, cz = J[0][2];
    g.translate(-cx, -bb.min.y, -cz); g.scale(k, k, k); for (const p of J) { p[0] = (p[0] - cx) * k; p[1] = (p[1] - bb.min.y) * k; p[2] = (p[2] - cz) * k; } const n = g.attributes.position.count; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); g.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(n), 1));
    { const ph = gwkPhoneGeo(J); g = mergeGeometries([g, ph], false); } g.userData.J = J;
    GWK.geo = GWK.geo || []; GWK.opt = GWK.opt || []; GWK.geo[type] = g; GWK.opt[type] = { map }; gwkSwap(type); GWK.modelIn = GWK.modelIn || []; GWK.modelIn[type] = { url, verts: n, tris: n / 3, bones: nb, map: !!map };
    console.log('[gawkers] model in', url, JSON.stringify(GWK.modelIn[type])); res(GWK.modelIn[type]); } catch (e) { console.warn('gawker model', e); res(null); } }, undefined, e => { console.warn('gawker model', e); res(null); })); }
/* the live crowd keeps every instance: a new InstancedMesh on the new body, the instance data copied over */
function gwkSwap(type) { const old = GWK.mesh[type]; if (!old) return; const keep = ['aI0', 'aI1', 'aI2', 'aI3'].map(a => old.geometry.attributes[a].array); delete GWK.mesh[type]; const M = gwkMesh(type); M.userData.n = old.userData.n; M.count = old.count;
  M.instanceMatrix.array.set(old.instanceMatrix.array); M.instanceMatrix.needsUpdate = true; ['aI0', 'aI1', 'aI2', 'aI3'].forEach((a, i) => { M.geometry.attributes[a].array.set(keep[i]); M.geometry.attributes[a].needsUpdate = true; });
  scene.remove(old); old.material.dispose(); old.userData.tex.dispose(); for (const G of GWK.list) G.dirty = true; }
/* ---- the sandbox: one corner, 4 screens, a huddle each; the ambient spawners kept off round it (an encounter area that never arms) */
function gwkBuild() { GWK.built = true; const P = player, f = [Math.sin(P.yaw), Math.cos(P.yaw)], r = [f[1], -f[0]], at = (d, s) => [P.pos.x + f[0] * d + r[0] * s, P.pos.z + f[1] * d + r[1] * s];
  const spots = [[12, -7, .5], [16, 5, -.4], [24, -2, 0], [9, 9, -1.2]]; spots.forEach(([d, s, yo], k) => { const [x, z] = at(d, s), S = gwkScreen(x, z, P.yaw + Math.PI + yo, k); gwkHuddle(S, 4 + Math.floor(Math.random() * 5)); });
  try { if (typeof encAdd === 'function') encAdd({ id: 'gawkers', c: at(14, 0), r: 34, trig: 0, waves: [] }); } catch (e) {}
  try { lootToast('GAWKERS: SHOOT A SCREEN', 0x60e0ff); } catch (e) {} }
function gwkMore() { gwkClips(); const P = player, a = rand(0, 6.28), d = rand(10, 26), x = P.pos.x + Math.sin(a) * d, z = P.pos.z + Math.cos(a) * d; const S = gwkScreen(x, z, Math.atan2(P.pos.x - x, P.pos.z - z), GWK.screens.length); gwkHuddle(S, 8); }
update = (up => function (dt) { const r = up.apply(this, arguments); try { if (GWK.sb && !GWK.built && model && !selecting) gwkBuild(); if (GWK.na && !GWK.alleyDone && typeof NA !== 'undefined' && NA.built && !selecting) gwkAlley(); if (!selecting && (GWK.list.length || GWK.screens.length)) gwkTick(dt); } catch (e) { if (!GWK.err) { GWK.err = 1; console.warn('gawkers', e); } } return r; })(update);
/* (2503, the look worker: the alley's REAL look draws a planar mirror into a HalfFloat target -- a material drawn into a target is its own program variant)
   in the alley the crowd's two materials are drawn once into a tiny HalfFloat target at load too, so the first switch to REAL compiles nothing in play */
if (GWK.na) setTimeout(() => { try { const rt = new THREE.WebGLRenderTarget(64, 64, { type: THREE.HalfFloatType }), was = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(scene, camera); renderer.setRenderTarget(was); rt.dispose(); GWK.rtWarm = 1; } catch (e) { console.warn('gawker rt warm', e); } }, 60);
if ((GWK.sb || GWK.na) && GWK.model === 'REAL') setTimeout(() => { for (const ty of [0, 1]) if (GWK.path[ty]) gwkUseModel(GWK.path[ty], ty); }, 0);   /* his model, when its path is set */
if (GWK.sb || GWK.na) gwkClips(); /* the clips, fetched at load */
if (GWK.sb || GWK.na) setTimeout(() => { try { for (const ty of [0, 1]) { const M = gwkMesh(ty); M.setMatrixAt(0, new THREE.Matrix4().makeTranslation(0, -400, 0)); M.count = 1; M.userData.n = 0; M.instanceMatrix.needsUpdate = true; } } catch (e) { console.warn('gawker warm', e); } }, 0);   /* (2483) warmed at load: no compile in play */
setTimeout(() => { if (window.JAX) window.JAX.gwk = { GWK, GWKC, tick: gwkTick, react: gwkReact, more: gwkMore, build: gwkBuild, breakScreen: i => GWK.screens[i] && gwkBreak(GWK.screens[i]), repair: () => GWK.screens.forEach(gwkRepair), useModel: gwkUseModel, hit: (i, x = 1, z = 0) => GWK.list[i] && gwkHit(GWK.list[i], new THREE.Vector3(x, 0, z)) };
  if (typeof fpsChip === 'function') fpsChip = (fc => function (fps, worst, more) { let t = ''; try { if (GWK.list.length) t = 'GWK ' + GWK.list.length + ' · ' + GWK.ms.toFixed(2) + ' ms'; } catch (e) {} return fc.call(this, fps, worst, t ? (more ? more + ' · ' + t : t) : more); })(fpsChip);
  if (typeof perfRow !== 'function') return;
  const a = document.createElement('button'); a.textContent = 'GAWKERS: ADD A HUDDLE (a screen + 8)'; a.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { gwkMore(); } catch (er) { console.warn(er); } }); perfRow('DEBUG', a);
  const mb = document.createElement('button'), ml = () => mb.textContent = 'GAWKER MODEL: ' + GWK.model + (GWK.model === 'REAL' && !GWK.path[0] ? ' (no file yet: the box)' : ''); ml(); mb.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); GWK.model = GWK.model === 'REAL' ? 'BOX' : 'REAL'; try { localStorage.setItem('jax.gwkModel', GWK.model); } catch (er) {} ml(); }); perfRow('DEBUG', mb);
  const lb = document.createElement('button'), ll = () => lb.textContent = 'GAWKERS LOOK: ' + (GWK.lookHer ? 'AT HER' : 'AT THEIR SCREEN'); ll(); lb.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); GWK.lookHer = !GWK.lookHer; try { localStorage.setItem('jax.gwkLook', GWK.lookHer ? 'HER' : 'SCREEN'); } catch (er) {} ll(); }); perfRow('DEBUG', lb);
  const b = document.createElement('button'); b.textContent = 'SCREENS: REPAIR ALL'; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); GWK.screens.forEach(gwkRepair); }); perfRow('DEBUG', b); }, 0);
