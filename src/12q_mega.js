// ================================================================ THE SUPER CANNON (weapon 'mega'; Colin, Dec 15 / 18: "a SUPER WEAPON ... a GIANT BLASTER: it CHARGES UP ... then FIRES CONTINUOUSLY:
// a giant pulsing, swirling, massive stream that wipes out building bases ... rare and dominant"; on 2218: "a GIANT HELD GUN, not a backpack ... a normal weapon in the
// slot ... fire like any other gun: hold, it spins up with a charging whine, then it blasts as long as you hold ... the beam looks cheesy: a swirling, pulsing torrent").
// WEAPON 'mega' (06 WEAPONS). (Colin, Dec 22: "you don't pick it up like a normal gun, it automatically gives it to you ... once you have it you can't drop it or put it away until you
// use it ... it's just like a weapon") IT IS A NORMAL GUN: on the street it is a world gun (05g worldGun: the same prompt, hold / slide pick-up, gold rim), it has its own slot in the
// weapon rack, she swaps away, holsters it, or drops it for another gun, and its CHARGE (MGC.ammo, s of beam) stays with it: in her slot or on the one on the ground (D.ammo).
// One is left near her every MGC.every s of play, one at a time (MEGA: DROP ONE HERE). FIRE = the same input as every gun: HOLD -> CHARGE (MGC.chT s; let go early = nothing spent) ->
// the BEAM while held, until the charge runs out (then the slot empties, as a dry rocket launcher's). The aim is every gun's (the pad crosshair, else her facing + the touch pitch).
// THE BEAM -- a torrent, one shader over 3 open tubes (no light, no disc, no ball): the hot CORE (kept), torn WISPS + thin ARCS dragged along it (noise, no winding term anywhere), a faint boil of
// HEAT outside; it leaves the gun's rail gap thin and swells over ~1.7 m. Where it ends: hot streaks, molten drops, torn smoke, a scorch with a molten edge. THE GUN itself: 12qa.
//   CARVE   every block cell in its tube (lootCell + removeCell, debris capped), MGC.capCells a frame; what loses support FALLS (02 collapse) -- a big mass TOPPLES
//           as one rigid chunk (MTOP, below); net-synced (netTunnel)
//   HOUSES  fractured houses along it (12n frxImpact);  KILL  enemies in the tube (04 hurtGolem 999);  BLAST  a real blast where it ends every MGC.boomT s
//   REACH   bots, drones, hives, cube-paint bots, hub NPCs, the arena ball, props, towers, PAINT along the ground track
// Perf PLAYER & MOVES: MEGA CANNON ON / OFF, MEGA BEAM TIME, MEGA: DROP ONE HERE, MEGA: FILL (debug). Debug: JAX.mega.give() / .fire(s) / .drop(). Cost: MGC.ms / msMax.
const MGC = { nw: (() => { try { return localStorage.getItem('jax.mcnew') !== 'OLD'; } catch (e) { return true; } })(),   /* SUPER CANNON: NEW (12qa) / OLD (the first body, the launcher's hold) */
  on: (() => { try { return localStorage.getItem('jax.mega') !== 'OFF'; } catch (e) { return true; } })(),
  cap: (() => { try { const v = +localStorage.getItem('jax.mcnCap'); return v >= 5 && v <= 30 ? v : 12; } catch (e) { return 12; } })(),
  own: false /* only for this visit, never saved (Colin, Dec 24: "she probably shouldn't start out with" it) */, gave: false, low: false, fillT: 12,
  every: 240, R: 1.5 /* (Colin: a ~5 ft radius death beam) */, range: 46, chT: 1.6, capCells: 60, colT: .25, tick: .2, boomT: .3, pitchUp: 30, pitchDn: 45,
  ammo: 0, st: 'idle', t: 0, held: null, meshes: [], btn: null, sids: new Set(), edge: [], colAt: 0, tickAt: 0, boomAt: 0, splAt: 0, scorchAt: 0, len: 0, forceT: 0, whineT: 0, hapT: 0, playT: 0, drop: null, hid: new Set(),
  n: { cells: 0, kills: 0, deb: 0, fires: 0, picks: 0, drops: 0, booms: 0, frx: 0 },
  dir: new THREE.Vector3(0, 0, 1), mz: new THREE.Vector3(), U: { uT: { value: 0 }, uA: { value: 0 }, uP: { value: 0 }, uLen: { value: 46 } } };
const _mcnQ = new THREE.Quaternion(), _mcnV = new THREE.Vector3(), _mcnW = new THREE.Vector3(), _mcnUp = new THREE.Vector3(0, 1, 0), _mcnS = new THREE.Vector3();
const _mcnOld = new THREE.Object3D(), _mcnOldC = [_mcnOld, _mcnOld, _mcnOld];   /* (NEW: the old body's moves go nowhere) */
const mcnOut = () => MGC.on && weapon() === 'mega' && !selecting && !!model;
const mcnFiring = () => MGC.forceT > 0 || (typeof input !== 'undefined' && !!input.firing);
// ---- the HELD cannon: in the launcher's frame (tube +Z, the grip at the origin): a long fat barrel, a rear drum, three coils, side rails -- ~1.6 m, gunmetal + glow
function mcnBuild() { if (MGC.held) return; const g = new THREE.Group(); g.name = 'mcnHeld'; g.visible = false;
  const metal = new THREE.MeshStandardMaterial({ color: 0x3a3546, roughness: .36, metalness: .8 }), dark = new THREE.MeshStandardMaterial({ color: 0x1c1926, roughness: .5, metalness: .6 });
  const cyan = new THREE.MeshBasicMaterial({ color: new THREE.Color(.5, 2.4, 2.8), toneMapped: false }), pink = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, .35, 1.9), toneMapped: false });
  const cyl = (r0, r1, len, z, m, seg = 16) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, len, seg).rotateX(Math.PI / 2).translate(0, 0, z + len / 2), m); g.add(o); return o; };
  cyl(.19, .19, .5, -.42, dark); cyl(.21, .21, .08, -.44, metal); cyl(.15, .17, .3, .06, metal); cyl(.12, .13, 1.05, .34, metal); cyl(.16, .14, .14, 1.32, dark);   /* drum, ring, neck, barrel, muzzle */
  const coils = []; for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.TorusGeometry(.17, .022, 6, 22), i === 1 ? pink : cyan); c.position.z = .55 + i * .28; g.add(c); coils.push(c); }
  for (const sx of [-.17, .17]) { const r = new THREE.Mesh(new THREE.BoxGeometry(.035, .05, 1.1), cyan); r.position.set(sx, .06, .55); g.add(r); }
  const lip = new THREE.Mesh(new THREE.TorusGeometry(.13, .02, 6, 22), cyan); lip.position.z = 1.46; g.add(lip);
  g.position.set(0, .06, -.05); launcher.add(g); MGC.held = g; MGC.coils = coils; MGC.coilM = [cyan, pink]; MGC.muzL = new THREE.Vector3(0, .06, 1.5);
  if (!MGC.meshes.length) mcnBeamBuild(); }
// ---- THE BEAM: one shader, 3 tubes (0 sheath, 1 core, 3 haze); geometry = a unit open tube y 0..1, scaled (1, len, 1): the radius is a uniform
function mcnBeamBuild() { const geo = new THREE.CylinderGeometry(1, 1, 1, 30, 56, true).translate(0, .5, 0), haze = geo; { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, Math.pow(p.getY(i), 2.1)); geo.setAttribute('aO', MGC.aO = new THREE.BufferAttribute(new Float32Array(p.count * 2), 2).setUsage(THREE.DynamicDrawUsage)); }   /* the rows packed near the gun, where it swells */
  const mk = (K, R, S, H = 0) => new THREE.ShaderMaterial({ uniforms: { uT: MGC.U.uT, uA: MGC.U.uA, uP: MGC.U.uP, uLen: MGC.U.uLen, uK: { value: K }, uR: { value: R }, uS: { value: S }, uH: { value: H } },
    transparent: true, depthWrite: false, blending: K === 1 ? THREE.NormalBlending : THREE.AdditiveBlending, side: K === 1 ? THREE.FrontSide : THREE.DoubleSide, /* the middle covers what is behind it: its streaks stay readable against a bright sky */ toneMapped: false, fog: false,
    /* (Colin, Dec 22: "the spiral ... looks horrible; the middle section is fine") NOTHING HERE TIES THE ANGLE TO THE LENGTH, so nothing can wind: the wisps are 3-D noise pulled long
       and dragged down the beam, warped by a slower noise and torn open where it runs low; the arcs are the thin ridges of the same noise. All pink / white = our side. */
    vertexShader: `attribute vec2 aO; uniform float uT, uLen, uK, uR, uS; varying vec3 vP; varying float vF, vL, vD;
      float h1(vec3 p) { p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float n3(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(h1(i), h1(i + vec3(1,0,0)), f.x), mix(h1(i + vec3(0,1,0)), h1(i + vec3(1,1,0)), f.x), f.y), mix(mix(h1(i + vec3(0,0,1)), h1(i + vec3(1,0,1)), f.x), mix(h1(i + vec3(0,1,1)), h1(i + vec3(1,1,1)), f.x), f.y), f.z); }
      void main() { vec3 p = position; float y = p.y, L = y * uLen; vL = L; vP = p; float n = n3(vec3(p.x * 1.6 + uS * 7., L * .55 - uT * 15., p.z * 1.6)) * 2. - 1., n2 = n3(vec3(p.x * 3. + uS, L * 1.7 - uT * 31., p.z * 3.)) * 2. - 1.;
        float r = uR * mix(.09, 1., smoothstep(0., uK == 3. ? 2.4 : 1.7, L));   /* it leaves the gap between the rails thin and swells */
        r *= uK == 1. ? 1. + .2 * n + .1 * n2 : uK == 0. ? 1. + .42 * n + .2 * n2 : 1. + .5 * n;
        vec2 off = vec2(sin(L * .21 - uT * 3.1 + uS), sin(L * .27 - uT * 3.9 + uS * 1.3)) * .13 * smoothstep(1., 6., L);   /* the whole torrent sways (one plane at a time: no corkscrew) */
        p.x = p.x * r + off.x; p.z = p.z * r + off.y * .5; vec4 w = modelMatrix * vec4(p, 1.); w.y += aO.x; /* the path's curve: height, slope (mcnAt) */ vec3 nn = normalize(mat3(modelMatrix) * vec3(normal.x, 0., normal.z));
        vD = distance(cameraPosition, w.xyz); vec3 ax = normalize(normalize(mat3(modelMatrix) * vec3(0., 1., 0.)) + vec3(0., aO.y, 0.)), vw = cameraPosition - w.xyz; vw -= ax * dot(ax, vw); vF = abs(dot(nn, normalize(vw + 1e-4)));   /* measured ACROSS the beam: looking down its length it stays solid */ gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uT, uLen, uK, uA, uS, uP; varying vec3 vP; varying float vF, vL, vD;
      float h1(vec3 p) { p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float n3(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(h1(i), h1(i + vec3(1,0,0)), f.x), mix(h1(i + vec3(0,1,0)), h1(i + vec3(1,1,0)), f.x), f.y), mix(mix(h1(i + vec3(0,0,1)), h1(i + vec3(1,0,1)), f.x), mix(h1(i + vec3(0,1,1)), h1(i + vec3(1,1,1)), f.x), f.y), f.z); }
      void main() { float L = vL, e = clamp(vF, 0., 1.), tip = (1. - smoothstep(uLen - 1.2, uLen, L)) * smoothstep(0., .25, L); vec2 q = vP.xz; vec3 c; float al;
        if (uK == 1.) { float w = n3(vec3(q * 1.7 + 2., L * .5 - uT * 13.)), s = n3(vec3(q * 3.4 + w, L * .75 - uT * 24. + w * 1.5)), s2 = n3(vec3(q * 7. - w, L * 1.9 - uT * 41.)); float f = s * .62 + s2 * .38, hot = smoothstep(.55, .86, f + e * .12), dk = smoothstep(.56, .3, f + e * .08);
          c = mix(mix(vec3(1.02, .1, .5), vec3(.42, .02, .3), dk), vec3(1.35, 1.02, 1.22), hot); al = smoothstep(.04, .42, e + s * .34 - .14); gl_FragColor = vec4(c * (.94 + .1 * uP), al * tip * uA); return; }   /* the middle: solid and hot, white tongues racing down it over deep magenta, its edge licked open by the flow */
        else if (uK == 0.) { float w = n3(vec3(q * 1.3 + 5., L * .32 - uT * 8.)); vec3 u = vec3(q * 3.7 + w * 1.8, L * 1.05 - uT * 19. + w * 3.); float a = n3(u), b = n3(u * vec3(2.3, 2.3, 2.1) + 9.);
          float torn = smoothstep(.56, .8, a * .64 + b * .4), rg = 1. - abs(b * 2. - 1.), rg2 = 1. - abs(n3(vec3(q * 2.7 - 4. + w, L * 1.5 - uT * 15. + w * 2.6)) * 2. - 1.), arc = smoothstep(-1.6 * min(fwidth(rg2), .08) + mix(.86, .955, smoothstep(0., 4., L)) - .003 * min(vD, 24.), .997 - .0015 * min(vD, 24.), rg2 * .985 + .015 * rg) * step(.46, n3(vec3(uS, L * .22, floor(uT * 13.)))) * (1. - .85 * smoothstep(9., 26., vD));
          c = mix(vec3(1.25, .1, .62), vec3(1.7, .55, 1.25), torn * a) + vec3(1.5, 1.2, 1.5) * arc; al = torn * .3 * smoothstep(.12, .8, e) + arc * .8 * smoothstep(0., .4, e); }
        else { float w = n3(vec3(q * 2. , L * .7 - uT * 6.)), s = n3(vec3(q * 4. + w * 2., L * 3.2 - uT * 13.)); c = vec3(1.1, .5, .75); al = smoothstep(.5, .85, s) * smoothstep(.35, .6, w) * .1 * e * e * e * (1. - smoothstep(uLen * .3, uLen, L)); }   /* the heat round it: a faint boil, no ring */
        al *= tip * uA * (.9 + .25 * uP) * smoothstep(1.2, 3.6, vD);   /* nothing thin hangs right in front of the camera */
        gl_FragColor = vec4(c * al, al); }` });
  const add = (g, M) => { const m = new THREE.Mesh(g, M); m.visible = mcnCover() && !MGC.whip; m.frustumCulled = false; m.renderOrder = 7; scene.add(m); MGC.meshes.push(m); return m; };
  MGC.sheath = add(geo, mk(0, 1, .3)); MGC.core = add(geo, mk(1, .4, 1.7)); MGC.haze = add(haze, mk(3, 1, .9)); }
function mcnMuzzle(out) { if (MGC.nw && LONG.mega) { longGun.updateWorldMatrix(true, false); return out.copy(LONG.mega.muzzle).applyMatrix4(longGun.matrixWorld); } MGC.held.updateWorldMatrix(true, false); return out.copy(MGC.muzL).applyMatrix4(launcher.matrixWorld); }
// the aim: the RPG's -- the pad / mouse crosshair, else her facing + the touch assist's pitch (10 aimY); pitch clamped; her body bends onto it (09 tpsPitch)
function mcnAim() { const P = player; if (MGC.aimFix) { MGC.dir.fromArray(MGC.aimFix).normalize(); return; } const a = MGC.mz;
  const d = MGC.dir.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)); if (TPS.on && TPS.tgt) d.subVectors(TPS.tgt, a); else { try { aimY(a, d); } catch (e) {} } d.normalize();
  let p = Math.asin(clamp(d.y, -1, 1)); p = clamp(p, -MGC.pitchDn * Math.PI / 180, MGC.pitchUp * Math.PI / 180); const h = Math.hypot(d.x, d.z) || 1; d.set(d.x / h * Math.cos(p), Math.sin(p), d.z / h * Math.cos(p));
  if (!TPS.on) { P.shotPitch = p; P.shotT = clock; } }
// ---- THE PATH (Colin: "maybe should curve along the terrain a little bit instead of just going straight"): the aim's straight line + a soft height curve. EVERYTHING that asks where the beam is (its drawing, its length,
// the carving, the hits, the blasts, the splash) asks mcnAt. The curve = how far the ground ahead rises / falls from the ground at her feet, less what her own pitch already follows: flat ground = no curve at all,
// a wall, a ledge, a roof edge is not ground (straight on), aimed up at the sky it does not dip, aimed down it does not lift, and it runs straight as far as an enemy she points at. Capped slope, blurred, eased in time
const MBN = { k: (() => { const v = parseFloat(localStorage.getItem('jax.mcnbend')); return v >= 0 && v <= 1.25 ? v : .75; })(), N: 24, st: 2, slope: .34, near: 4, off: new Float32Array(24), to: new Float32Array(24), tmp: new Float32Array(24), last: -1e9 };
const mcnSm = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
function mcnOff(t) { const O = MBN.off, f = clamp(t / MBN.st, 0, MBN.N - 1.001), i = f | 0, u = f - i, p1 = O[i], p2 = O[i + 1], p0 = O[Math.max(0, i - 1)], p3 = O[Math.min(MBN.N - 1, i + 2)]; return p1 + .5 * u * (p2 - p0 + u * (2 * p0 - 5 * p1 + 4 * p2 - p3 + u * (3 * (p1 - p2) + p3 - p0))); }
const mcnAt = (a, d, t, out) => { if (whOn()) return whAt(MGC.W, t, out); /* 12qh: the bent beam */ out.copy(a).addScaledVector(d, t); out.y += mcnOff(t); return out; };
const mcnDirAt = (d, t, out) => { if (whOn()) return whDir(MGC.W, t, out); out.copy(d); out.y += (mcnOff(t + .5) - mcnOff(t - .5)); return out.normalize(); };
/* how far along the beam the place nearest to c is: ask this, never a dot product */
const mcnNear = (a, d, len, c) => { if (whOn()) return whNear(MGC.W, len, c); let t = 0; for (let i = 0; i < 3; i++) t = clamp((c.x - a.x) * d.x + (c.y - a.y - mcnOff(t)) * d.y + (c.z - a.z) * d.z, 0, len); return t; };
function mcnBend(a, d, dt) { if (MGC.whip) return whStep(whMine(), a, d, dt); const B = MBN, { N, st, to, tmp, off } = B, now = performance.now(), snap = now - B.last > 300; B.last = now; to.fill(0);
  if (B.k > 0 && GF.kind === 'flat' && !GF.local) { const h = Math.hypot(d.x, d.z) || 1, tp = d.y / h, pd = Math.asin(clamp(d.y, -1, 1)) * 57.3, sky = 1 - mcnSm((pd - 5) / 10), dn = 1 - mcnSm((-pd - 4) / 9); let g0 = groundUnder(a.x, a.z, a.y + .3), near = B.near;
    if (a.y - g0 < 6) { for (const G of golems) { if (!G.alive || G.drop > 0) continue; const x = G.pos.x - a.x, y = G.pos.y + (G.h || 1.4) * .55 - a.y, z = G.pos.z - a.z, t = x * d.x + y * d.y + z * d.z; if (t > 2 && t < MGC.range && Math.hypot(x - d.x * t, y - d.y * t, z - d.z * t) < (G.r || .6) + .8) near = Math.max(near, t + 1); }
      let g = g0; for (let i = 1; i < N; i++) { const t = i * st, n = groundUnder(a.x + d.x * t, a.z + d.z * t, g + 2.5); if (Math.abs(n - g) < 1.5) g = n; const D = g - g0, run = h * t, e = D > 0 ? Math.max(0, D - Math.max(0, tp) * run) * dn : Math.min(0, D - Math.min(0, tp) * run) * sky; to[i] = e * B.k * mcnSm((t - near) / 9); }
      for (let q = 0; q < 3; q++) { for (let i = 0; i < N; i++) tmp[i] = (to[Math.max(0, i - 1)] + 2 * to[i] + to[Math.min(N - 1, i + 1)]) / 4; to.set(tmp); } to[0] = 0; for (let i = 1; i < N; i++) to[i] = to[i - 1] + clamp(to[i] - to[i - 1], -B.slope * st, B.slope * st); } }
  const e = snap ? 1 : 1 - Math.exp(-9 * dt); for (let i = 0; i < N; i++) off[i] += (to[i] - off[i]) * e; }
// ---- the beam's work, every frame while it fires
function mcnCarve(a, d, len, dt) { const R = MGC.R, R2 = R * R, gone = [], hit = new Set(); let n = 0, deb = 0;
  // a basis across the beam
  const ux = Math.abs(d.y) < .95 ? _mcnUp : _mcnW.set(1, 0, 0), s1 = _mcnS.crossVectors(d, ux).normalize(), s2 = new THREE.Vector3().crossVectors(d, s1);
  const C = new THREE.Vector3(); outer: for (let t = .6; t <= len; t += CELL * .9) for (let u = (mcnAt(a, d, t, C), -R); u <= R; u += CELL * .8) for (let v = -R; v <= R; v += CELL * .8) { if (u * u + v * v > R2) continue;
    const x = C.x + s1.x * u + s2.x * v, y = C.y + s1.y * u + s2.y * v, z = C.z + s1.z * u + s2.z * v; const ci = Math.floor(x / CELL), cj = Math.floor(y / CELL), ck = Math.floor(z / CELL); if (cj < 0) continue;
    const cl = cells.get(key(ci, cj, ck)); if (!cl) continue; const cx = (ci + .5) * CELL, cy = (cj + .5) * CELL, cz = (ck + .5) * CELL;
    if (deb < 6 && Math.random() < .35) { spawnDebris(cx, cy, cz, d.x * rand(6, 12) + rand(-3, 3), rand(2, 7), d.z * rand(6, 12) + rand(-3, 3), cl.color, CELL * rand(.35, .6), rand(1.2, 2.4), 10, cl.fam); deb++; }
    if (MGC.edge.length < 6 && (u * u + v * v > R2 * .45 || Math.random() < .12)) MGC.edge.push(new THREE.Vector3(cx, cy, cz)); /* where it bites: 12q mcnMolten */ lootCell(cl, cx, cy, cz); hit.add(cl.sid); MGC.sids.add(cl.sid); gone.push(ci, cj, ck); removeCell(cl); n++; if (n >= MGC.capCells) break outer; }
  if (n) { markHit(hit); cellsDirty(); if (typeof netTunnel === 'function') netTunnel(gone); MGC.n.cells += n; MGC.n.deb += deb; } return n; }
function mcnHurt(a, d, len) { if (whOn()) return whHurt(MGC.W, len); const R = MGC.R; for (const G of golems.slice()) { if (!G.alive || G.drop > 0 || MGC.kill.has(G)) continue; const c = _mcnV.set(G.pos.x, G.pos.y + (G.cy || (G.h || 1.4) * .55), G.pos.z);
    let t = 0; for (let i = 0; i < 3; i++) t = clamp((c.x - a.x) * d.x + (c.y - a.y - mcnOff(t)) * d.y + (c.z - a.z) * d.z, 0, len); const q = mcnAt(a, d, t, _mcnW), dd = q.distanceTo(c); if (dd > R + (G.r || .6)) continue;
    MGC.kill.add(G); const push = d.clone().multiplyScalar(6).add(new THREE.Vector3(0, 3, 0)); BLASTHIT.on = true; try { hurtGolem(G, 999, push, q.clone()); } finally { BLASTHIT.on = false; }
    try { enemyHitFx(G, 999, d.clone(), q.clone(), !G.alive, { blast: 1 }); } catch (e) {} MGC.n.kills++; } }
function mcnReach(a, d, len) { const R = MGC.R; for (let t = 1.5; t <= len; t += 3) { const p = mcnAt(a, d, t, new THREE.Vector3());
    try { if (typeof botBlast === 'function') botBlast(p, R + .4, 2); } catch (e) {} try { if (typeof drnBlast === 'function') drnBlast(p, R + .3); } catch (e) {} try { if (typeof hiveBlast === 'function') hiveBlast(p, R + .5); } catch (e) {}
    try { if (typeof cpBlast === 'function') cpBlast(p, R + .3); } catch (e) {} try { if (typeof hublBoom === 'function') hublBoom(p, R + .5, .6); } catch (e) {} try { if (typeof arnBlast === 'function') arnBlast(p, R + .4, 1.3, true); } catch (e) {}
    try { if (typeof towerBlast === 'function') towerBlast(p, R + .4); } catch (e) {} try { const P = propAt(p, R * .6); if (P && P.alive) smashProp(P, d.clone().multiplyScalar(4)); } catch (e) {}
    try { const gy = groundUnder(p.x, p.z, p.y + .1); if (p.y - gy < R + 1.6 && typeof paintExplode === 'function') paintExplode(_mcnS.set(p.x, gy + .05, p.z), R + .6); } catch (e) {} } }   /* paint: only where the beam runs near the ground */
/* (Colin: no camera shake) the cannon's own blasts leave the camera still */
/* WHIP: no fireball, no shock ring, no lens either; its end = sparks, debris and molten streaks */ function mcnBoom(...a) { const k = shk, w = warpBlast, q = STY.quiet; shk = () => {}; const b = sfxBoom, x = sfxSet; if (MGC.whip) { warpBlast = () => {}; STY.quiet = true; sfxBoom = () => {}; sfxSet = (n, v, ...r) => n === 'boom' || n === 'xboom' ? !!x(n, v * .3, .5, .62, ...r.slice(2)) || true : x(n, v, ...r); } try { explode(...a); } finally { shk = k; sfxBoom = b; sfxSet = x; warpBlast = w; STY.quiet = q; if (MGC.whip) flash.intensity = Math.min(flash.intensity, 8); } }
// how far the beam runs: the range, the ground, or a wide box (not blocks: those it carves)
function mcnLen(a, d) { let len = MGC.range; const p = new THREE.Vector3(); for (let t = .5; t < len; t += .5) { mcnAt(a, d, t, p); const x = p.x, y = p.y, z = p.z; if (y < groundUnder(x, z, y + .05) - .05 || y < -.5) { len = t; break; }
    if ((t * 2 | 0) % 4 === 0) for (const b of stNear(x, z, 0)) { const mn = b.min, mx = b.max; if (!mn || b.jk || (mx.x - mn.x < 1.2 && mx.z - mn.z < 1.2)) continue; if (x > mn.x && x < mx.x && y > mn.y && y < mx.y && z > mn.z && z < mx.z) { len = t; break; } } }
  return len; }
function mcnTick(dt) { const t0 = performance.now(); try { mcnTick0(dt); } finally { if (MGC.st === 'fire') { const ms = performance.now() - t0; MGC.ms = (MGC.ms || ms) * .9 + ms * .1; MGC.msMax = Math.max(MGC.msMax || 0, ms); } } }   /* the measured cost while it fires */
function mcnShowHeld(on) { if (MGC.nw) { on = false; if (!MGC.meshes.length) mcnBeamBuild(); } /* NEW: the gun is a long gun (09 longGunUpdate shows it) */ if (!MGC.held && on) mcnBuild(); if (!MGC.held) return; MGC.held.visible = on;
  for (const c of launcher.children) { if (c === MGC.held || c.isLight) continue; if (on) { if (c.visible) { MGC.hid.add(c); c.visible = false; } } else if (MGC.hid.has(c)) { c.visible = true; MGC.hid.delete(c); } } }
function mcnTick0(dt) { const P = player; whTick(dt); if (MGC.forceT > 0) MGC.forceT -= dt; mcnUI(); if (MTOP.list.length) mtopTick(dt); if (MGC.cov !== false && MGC.st === 'idle' && !mcnCover()) mcnBeamOff(); if (!MGC.on) { mcnShowHeld(false); mcnBeamOff(); return; } mcnOwn(dt); mcnDropTick(dt);
  const out = mcnOut(); mcnShowHeld(out && launcher.visible); if (!out) { if (MGC.st !== 'idle') { MGC.st = 'idle'; mcnBeamOff(); } return; }
  P.fireCd = Math.max(P.fireCd || 0, .12);   /* the cannon owns the fire input */
  if (MGC.st === 'idle' && (MGC.ammo <= 0 || MGC.low)) { if (!mcnOwnOn()) { MGC.low = false; if (MGC.ammo <= 0) mcnSpent(); return; } MGC.low = true; if (MGC.ammo < MGC.cap * .25) return; MGC.low = false; }
  const fire = mcnFiring() && P.swapT >= SWAP.half * 2 && P.rollT <= 0 && !P.kd; mcnMuzzle(MGC.mz); const H = MGC.nw ? _mcnOld : MGC.held, CO = MGC.nw ? _mcnOldC : MGC.coils; H.position.set(0, .06, -.05);
  if (MGC.st === 'idle') { if (!MGC.nw) MGC.coilM[0].color.setRGB(.5, 2.4, 2.8); if (!MGC.nw) MGC.coilM[1].color.setRGB(2.6, .35, 1.9);
    if (fire) { MGC.st = 'charge'; MGC.t = 0; MGC.whineT = 0; MGC.hapT = 0; MGC.n.fires++; MGC.kill = new Set(); try { if (!MGC.whip) sfxSet('imp_metal', .45, .55, .65); if (typeof sfxGun === 'function') sfxGun('rail', 'charge', { dur: MGC.chT }); } catch (e) {} }
    return; }
  MGC.t += dt;
  if (MGC.st === 'charge') { mcnAim(); const u = Math.min(1, MGC.t / MGC.chT);
    for (let i = 0; i < 3; i++) CO[i].rotation.z += dt * (4 + 40 * u * u) * (i % 2 ? -1 : 1);   /* the coils spin up */
    const fl = .55 + .45 * Math.sin(MGC.t * (10 + 50 * u * u)); if (!MGC.nw) MGC.coilM[0].color.setRGB(.5 + 1.4 * u * fl, 2.4 + .5 * u * fl, 2.8 + .2 * u); if (!MGC.nw) MGC.coilM[1].color.setRGB(2.6 + .4 * u * fl, .35 + .7 * u, 1.9 + .7 * u * fl);
    const sh = .004 + .018 * u * u; H.position.set((Math.random() - .5) * sh, .06 + (Math.random() - .5) * sh, -.05 + (Math.random() - .5) * sh);   /* the gun VIBRATES harder as it charges */
    if ((MGC.whineT -= dt) <= 0) { MGC.whineT = .15 - .1 * u; try { if (!MGC.whip) sfxSet('ui', .1 + .18 * u, .55 + 1.4 * u, .6 + 1.45 * u); } catch (e) {} }   /* the rising whine (over the rail charge) */
    if ((MGC.hapT -= dt) <= 0) { MGC.hapT = .2 - .14 * u; try { haptic(6 + 14 * u); } catch (e) {} }
    if (u > .85) { const k = (u - .85) / .15; MBN.off.fill(0); mcnBeamSet(MGC.mz, MGC.dir, .7 + 1.6 * k, .25 + .2 * Math.random(), .5); }   /* the sputter out of the muzzle */
    if (!fire) { MGC.st = 'idle'; MGC.t = 0; mcnBeamOff(); try { if (MGC.whip) sfxGun('rail', 'cancel'); else sfxSet('imp_metal', .3, .8, .9); } catch (e) {} return; }   /* let go early: cancelled, nothing spent */
    if (u >= 1) { MGC.st = 'fire'; MGC.t = 0; MGC.colAt = MGC.tickAt = MGC.boomAt = 0; try { sfxSet('boom', 1, .4, .5); sfxSet('xboom', .7, .5, .6); haptic(70); } catch (e) {} HST.t = Math.max(HST.t, .06); P.recoil = 1; if (!MGC.whip) { P.vel.x -= MGC.dir.x * 2.4; P.vel.z -= MGC.dir.z * 2.4; } /* WHIP: 12qi */ }   /* no camera shake: a short hold, then she takes the kick */
    return; }
  if (MGC.st === 'fire') { MGC.lastFireAt = performance.now(); mcnAim(); MGC.ammo = Math.max(0, MGC.ammo - dt);
    const a = MGC.mz, d = MGC.dir; mcnBend(a, d, dt); const len = mcnLen(a, d); MGC.len = len; const rr = MGC.R * (.9 + .12 * Math.sin(MGC.t * 9) + .05 * Math.sin(MGC.t * 37)) * (.6 + .4 * Math.min(1, MGC.t / .2));
    MGC.U.uP.value = .5 + .5 * Math.sin(MGC.t * 9); mcnBeamSet(a, d, len, Math.min(1, MGC.t / .12), rr);
    for (let i = 0; i < 3; i++) CO[i].rotation.z += dt * 44 * (i % 2 ? -1 : 1); H.position.set((Math.random() - .5) * .012, .06 + (Math.random() - .5) * .012, -.05 - .02 * Math.random());   /* it bucks while it pours */
    mcnCarve(a, d, len, dt); mcnMolten(d, dt); mcnHurt(a, d, len);
    if ((MGC.tickAt -= dt) <= 0) { MGC.tickAt = MGC.tick; mcnReach(a, d, len); mcnHouses(a, d, len); try { if (!MGC.whip) sfxSet('rumble', .45, .5, .6); } catch (e) {} }
    if (len < MGC.range - .5) mcnSplash(mcnAt(a, d, len - .2, new THREE.Vector3()), mcnDirAt(d, len, new THREE.Vector3()), dt);
    if ((MGC.boomAt -= dt) <= 0 && len < MGC.range - .5) { MGC.boomAt = MGC.whip ? .75 : MGC.boomT; const e = mcnAt(a, d, len - .3, new THREE.Vector3()); try { mcnBoom(e, MGC.whip ? 2 : 2.6, MGC.whip ? 1 : 1.4, .8, false, MGC.n.booms % 2 ? 'boom' : 'xboom'); MGC.n.booms++; } catch (er) {} }
    if ((MGC.colAt -= dt) <= 0 && MGC.sids.size) { MGC.colAt = MGC.colT; const S = new Set(MGC.sids); MGC.sids.clear(); try { collapse(S); markHit(S); cellsDirty(); } catch (e) { console.warn('[mega] collapse', e); } }
    if (P.recoil < .3) P.recoil = .3 + .14 * Math.sin(MGC.t * 23) * Math.sin(MGC.t * 7.3); if (!MGC.whip) { P.vel.x -= d.x * 2.2 * dt; P.vel.z -= d.z * 2.2 * dt; }   /* a steady recoil push */
    if (!fire || MGC.ammo <= 0) { MGC.st = 'idle'; MGC.t = 0; mcnBeamOff(); if (MGC.sids.size) { const S = new Set(MGC.sids); MGC.sids.clear(); try { collapse(S); markHit(S); cellsDirty(); } catch (e) {} } try { if (!MGC.whip) sfxSet('imp_metal', .4, .7, .8); } catch (e) {}
      if (MGC.ammo <= 0) mcnSpent(); } return; } }
// the beam's meshes onto the muzzle -> end line; k = its opacity, r = the sheath's radius
function mcnBeamSet(a, d, len, k, r) { if (MGC.whip) { whShow(a, d, len, k); return; } MGC.U.uT.value += 1 / 60; MGC.U.uA.value = k; MGC.U.uLen.value = len; _mcnQ.setFromUnitVectors(_mcnUp, d);
  { const A = MGC.aO, o = A.array, p = MGC.meshes[0].geometry.attributes.position, W = 31; for (let i = 0; i < p.count; i += W) { const t = p.getY(i) * len, y = mcnOff(t), s = mcnOff(t + .5) - mcnOff(t - .5); for (let q = 0; q < W; q++) { o[(i + q) * 2] = y; o[(i + q) * 2 + 1] = s; } } A.needsUpdate = true; }   /* a row of the tube at a time */
  for (const m of MGC.meshes) { m.visible = true; m.position.copy(a); m.quaternion.copy(_mcnQ); m.scale.set(1, len, 1); }
  MGC.sheath.material.uniforms.uR.value = r; MGC.core.material.uniforms.uR.value = r * .4; MGC.haze.material.uniforms.uR.value = r * 1.15; }
// the impact: a churning splash -- hot additive puffs + smoke out of the hit, sparks, scorch (all pooled)
function mcnSplash(p, d, dt) { if ((MGC.splAt -= dt) > 0) return; MGC.splAt = .045; const back = d.clone().negate(), R3 = (a, b) => new THREE.Vector3(rand(-a, a), rand(b * .3, b), rand(-a, a));
  // white-hot streaks thrown back off the hit, slower molten drops that arc over and cool (pink -> orange), torn smoke rising: no glow balls
  try { for (let i = 0; i < 5; i++) spark(p.clone().addScaledVector(R3(.5, .5), .8), back.clone().multiplyScalar(rand(5, 13)).add(R3(6, 7)), rand(.18, .42), rand(.05, .1), 0, i % 2 ? [2.4, 1.5, 2.1] : [2.3, .5, 1.3]); } catch (e) {}
  try { for (let i = 0; i < 3; i++) spark(p.clone().addScaledVector(R3(1, .4), .9), back.clone().multiplyScalar(rand(1, 4)).add(R3(3.5, 6)), rand(.7, 1.3), rand(.07, .15), 0, [2.4, rand(.55, .95), .3], { rise: -11, drag: .4 }); } catch (e) {}
  try { const v = back.clone().multiplyScalar(rand(1, 3)).add(R3(2.4, 3)); puffS(p.clone().addScaledVector(R3(.7, .4), 1), v, rand(.5, 1), .4, rand(1.3, 2.3), 0xd86aa6, 0x2c2032, false, .5, 1.6, 1.4); if (Math.random() < .5) puffS(p.clone(), v.clone().multiplyScalar(.5), rand(1.1, 1.7), .6, 2.7, 0x3a2f42, 0x15121a, false, .5, 1.2, 1.2); } catch (e) {}
  if ((MGC.scorchAt -= .045) <= 0) { MGC.scorchAt = .2; try { if (typeof flmScorchAt === 'function') flmScorchAt(p, 1.4, true); } catch (e) {} } }   /* the molten edge it leaves where it bites */
// the hole's rim: molten beads left on the blocks round the cut, sagging and cooling, with hot streaks thrown back out of it
function mcnMolten(d, dt) { const E = MGC.edge; if (!E.length) return; for (const p of E) try { for (let i = 0; i < 2; i++) spark(p.clone().add(new THREE.Vector3(rand(-.3, .3), rand(-.3, .3), rand(-.3, .3))).addScaledVector(d, -.3), new THREE.Vector3(rand(-.15, .15), rand(-.2, .05), rand(-.15, .15)), rand(.7, 1.5), rand(.06, .13), 0, [2.3, rand(.45, .9), .22], { rise: -1.4, drag: .6 });
      spark(p.clone(), d.clone().multiplyScalar(-rand(4, 11)).add(new THREE.Vector3(rand(-5, 5), rand(0, 6), rand(-5, 5))), rand(.18, .4), rand(.05, .09), 0, [2.4, 1.2, 1.9]); } catch (e) {}
  if (Math.random() < .5) try { puffS(E[0].clone(), new THREE.Vector3(rand(-1, 1), rand(1, 2.4), rand(-1, 1)).addScaledVector(d, -1.5), rand(.6, 1.1), .4, rand(1.2, 2), 0xc8609a, 0x261d2c, false, .42, 1.5, 1.2); } catch (e) {} E.length = 0; }
// out of beam time: the slot empties, she goes back to her other gun
/* what older builds saved is cleared once: the test switch, and the super cannon as the gun she carries (15g) */
try { if (localStorage.getItem('jax.mcnclr') !== '1') { localStorage.setItem('jax.mcnclr', '1'); localStorage.removeItem('jax.mcnown'); if (localStorage.getItem('jax.carry') === 'mega') localStorage.removeItem('jax.carry'); } } catch (e) {}
/* to try it: GIVE HER THE SUPER CANNON (the debug panel, every test room's menu): in her hand, full, fills itself again, gone with the next start */
function mcnTry(on) { MGC.on = true; MGC.own = on; MGC.gave = on; MGC.low = false; if (on) { mcnGive(); return; } mcnStop(); mcnSpentOff(); }
function mcnSpentOff() { MGC.ammo = 0; const k = LOAD.slots.indexOf('mega'), held = weapon() === 'mega'; if (k >= 0) { LOAD.slots[k] = LOAD.slots.includes('pistol') ? null : 'pistol'; rackSync(); } if (held) setWeapon(WEAPONS.indexOf(LOAD.slots.find(w => w && w !== 'mega') || 'pistol')); }
// ---- SHE CARRIED IT FROM THE START, Dec 23 to 24 (now only after mcnTry) (Colin, Dec 23: "it should just be like another weapon at least until we find places to put it in the game ... I wanna be able to test it out"): it starts in her
// free slot, full, and fills itself again in MGC.fillT s while it is not firing (empty = it stays, and fires again from a quarter). Not in a shootout or online.
const mcnOwnOn = () => MGC.own && MGC.on && !/[?&]fight=/.test(location.search) && !(typeof NET !== 'undefined' && NET.on);
function mcnOwn(dt) { if (selecting || !model || !mcnOwnOn()) return;
  if (!MGC.gave) { MGC.gave = true; if (LOAD.mode === 'two' && !LOAD.slots.includes('mega')) { const k = LOAD.slots.indexOf(null); if (k >= 0) { LOAD.slots[k] = 'mega'; MGC.ammo = MGC.cap; rackSync(); } } else MGC.ammo = MGC.cap; }
  if (MGC.st === 'idle' && MGC.ammo < MGC.cap && loadHas('mega')) MGC.ammo = Math.min(MGC.cap, MGC.ammo + dt * MGC.cap / MGC.fillT); }
function mcnSpent() { if (mcnOwnOn()) { MGC.ammo = 0; MGC.low = true; MGC.st = 'idle'; mcnBeamOff(); try { lootToast(MGC.whip ? 'SUPER CANNON: TOO HOT' : 'SUPER CANNON: RECHARGING', 0xff5fd2); } catch (e) {} return; }
  MGC.ammo = 0; MGC.st = 'idle'; mcnBeamOff(); try { lootToast('SUPER CANNON EMPTY', 0xff5fd2); } catch (e) {} try { if (typeof loadDry === 'function') loadDry('mega'); } catch (e) {}
  try { const S = (typeof LOAD !== 'undefined' && LOAD.slots) || []; const g = S.find(w => w && w !== 'mega') || 'pistol'; swapTo(WEAPONS.indexOf(g)); } catch (e) {} }
// the fractured houses along the beam: their pieces break and fly with it
function mcnHouses(a, d, len) { if (typeof frxImpact !== 'function') return; for (let t = 1.5; t <= len; t += 2.5) { try { MGC.n.frx += frxImpact(mcnAt(a, d, t, new THREE.Vector3()), MGC.R + .6, 2.2, d) || 0; } catch (e) {} } }
/* under the loading cover the beam is DRAWN at zero strength: its programs are ready before the first shot */
const mcnCover = () => typeof PLOAD !== 'undefined' && !!PLOAD.on;
function mcnBeamOff() { const v = mcnCover(); MGC.cov = v; for (const m of MGC.meshes) m.visible = v && !MGC.whip; if (MGC.whip) { if (v) whCover(true); else whOff(); } MGC.U.uA.value = 0; }
function mcnStop() { mcnBeamOff(); MGC.st = 'idle'; }
// ---- ON THE STREET: a world gun like any other (05g), its charge on it
const mcnModel = () => { if (MGC.nw && LONG.mega) return LONG.mega.obj; mcnBuild(); return MGC.held; };
function mcnStow(D) { D.ammo = MGC.ammo; MGC.ammo = 0; mcnStop(); }   /* dropped (05g loadDrop): the charge leaves with it */
function mcnRefill(D) { const n = Math.min(MGC.cap, MGC.ammo + (D && D.ammo > 0 ? D.ammo : MGC.cap)) - MGC.ammo; MGC.ammo += n; return Math.round(n); }   /* she has one already: the other one's charge */
function mcnDrop(at, ammo) { mcnDropGone(); const D = worldGun('mega', new THREE.Vector3(at.x, groundUnder(at.x, at.z, at.y + 3) + .35, at.z)); D.v.set(0, 1, 0); D.ammo = ammo > 0 ? ammo : MGC.cap; MGC.drop = D; MGC.n.drops++; return D; }
function mcnDropGone() { const D = MGC.drop, i = D ? drops.indexOf(D) : -1; if (i >= 0) { drops.splice(i, 1); scene.remove(D.m); } MGC.drop = null; }
function mcnDropTick(dt) { const P = player; if (MGC.drop && !drops.includes(MGC.drop)) MGC.drop = null; if (MGC.drop || selecting || !model || GF.kind !== 'flat' || loadHas('mega') || havMode() !== 'city') return;   /* the street find: in the city modes, not in a race, a match or a test room */
  MGC.playT += dt; if (MGC.playT < MGC.every) return; MGC.playT = 0; const a = P.yaw + (Math.random() - .5) * 1.2, r = 10 + Math.random() * 8, at = new THREE.Vector3(P.pos.x + Math.sin(a) * r, P.pos.y, P.pos.z + Math.cos(a) * r);
  if (!solidAt(at.clone().setY(at.y + 1))) { mcnDrop(at); try { lootToast('A SUPER CANNON NEARBY', 0xff5fd2); } catch (e) {} } }
lootTake = (f => function (D) { const m = D && D.type === 'weapon' && D.sub === 'mega'; if (m) { MGC.ammo = D.ammo > 0 ? D.ammo : MGC.cap; MGC.n.picks++; if (MGC.drop === D) MGC.drop = null; } const r = f.apply(this, arguments); if (m) try { lootToast('SUPER CANNON: HOLD FIRE TO CHARGE', 0xff5fd2); } catch (e) {} return r; })(lootTake);
function mcnGive(am) { MGC.ammo = am > 0 ? am : MGC.cap; try { if (LOAD.mode === 'two') loadEquip('mega', null, true); else { HOL.on = false; setWeapon(WEAPONS.indexOf('mega')); } } catch (e) { try { setWeapon(WEAPONS.indexOf('mega')); } catch (e2) {} } }   /* (debug / tests) */
// ---- its readout: the charge left, in its rack slot like every gun's ammo
function mcnUI() { const b = MGC.btn || (MGC.btn = document.querySelector('#wswap [data-w="mega"] .ammo')); if (!b) return; const tx = Math.ceil(MGC.ammo / MGC.cap * 100) + '%'; if (b.textContent !== tx) b.textContent = tx; }
// ---- THE TOPPLE (orchestrator / Colin: "when the beam cuts a block building's base, the part above falls as a big dramatic chunk: tilt and crash, not a trickle").
// 02 collapse hands a loose mass (>= MTOP.min blocks, while the cannon fires or just after) to mcnTopple: it is drawn as ONE instanced rigid chunk on a pivot at
// the cut's far edge (away from her, along the beam) and falls like a toppling rod -- the base gone, the pivot drops to the ground while the chunk tips over
// (theta'' = 1.5 g / H sin theta) -- until it lies past MTOP.crashA or a corner meets the ground: then it BREAKS -- the blocks binned (02 COLL.cap) into debris
// that leave with the chunk's own velocity at that point, a crash + a blast at the impact, a shake. MTOP.max chunks at once; each block costs one instance.
const MTOP = { on: true, min: 30, max: 3, crashA: 1.25, list: [], n: { topples: 0, crash: 0, blocks: 0 } };
const _mtA = new THREE.Vector3(), _mtB = new THREE.Vector3(), _mtQ = new THREE.Quaternion(), _mtM = new THREE.Matrix4(), _mtC = new THREE.Color(), _mtS = new THREE.Vector3(1, 1, 1), _mtI = new THREE.Quaternion();
function mcnTopple(loose) { const LG = MTOP.log || (MTOP.log = []); if (LG.length < 40) LG.push(loose.length); /* (debug: the hand-offs) */ if (!MTOP.on || loose.length < MTOP.min || MTOP.list.length >= MTOP.max) return false;
  const live = MGC.st === 'fire' || MGC.st === 'fold' || (performance.now() - (MGC.lastFireAt || -1e9)) < 2500; if (!live) return false;
  let x0 = 1e9, x1 = -1e9, j0 = 1e9, j1 = -1e9, z0 = 1e9, z1 = -1e9, cx = 0, cz = 0; for (const c of loose) { const x = (c.i + .5) * CELL, z = (c.k + .5) * CELL; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); j0 = Math.min(j0, c.j); j1 = Math.max(j1, c.j); cx += x; cz += z; }
  cx /= loose.length; cz /= loose.length; const H = (j1 - j0 + 1) * CELL; if (LG.length < 40) LG.push('H' + H.toFixed(1)); if (H < 2.5) return false;   /* a low slab: the old rain */
  const d = _mtA.set(MGC.dir.x, 0, MGC.dir.z); if (d.lengthSq() < 1e-4) d.set(Math.sin(player.yaw), 0, Math.cos(player.yaw)); d.normalize();
  const half = Math.abs(d.x) * (x1 - x0) / 2 + Math.abs(d.z) * (z1 - z0) / 2 + CELL * .5, by = j0 * CELL;
  const piv = new THREE.Vector3(cx + d.x * half, by, cz + d.z * half), axis = new THREE.Vector3(0, 1, 0).cross(d).normalize();   /* it tips AWAY from her: about the far bottom edge */
  const g = new THREE.Group(); g.position.copy(piv); scene.add(g);
  const m = new THREE.InstancedMesh(cellGeo, cellMat, loose.length); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(loose.length * 3), 3); m.castShadow = true; m.frustumCulled = false;
  const L = []; loose.forEach((c, i) => { const p = new THREE.Vector3((c.i + .5) * CELL - piv.x, (c.j + .5) * CELL - piv.y, (c.k + .5) * CELL - piv.z); _mtM.makeTranslation(p.x, p.y, p.z); m.setMatrixAt(i, _mtM); _mtC.setHex(c.color); m.setColorAt(i, _mtC); L.push({ p, color: c.color, fam: c.fam }); });
  g.add(m); const ground = groundUnder(piv.x, piv.z, by + .5);
  MTOP.list.push({ g, m, L, piv, axis, d: d.clone(), H, th: .05, w: .25, vy: 0, ground, t: 0, by }); MTOP.n.topples++; MTOP.n.blocks += loose.length;
  try { sfxSet('crash', .8, .55, .65); sfxSet('imp_rock', .6, .5, .6); } catch (e) {} return true; }
function mtopTick(dt) { for (let i = MTOP.list.length - 1; i >= 0; i--) { const T = MTOP.list[i]; T.t += dt;
    T.w += 1.5 * 24 / Math.max(2, T.H) * Math.sin(T.th) * dt * .55; T.th += T.w * dt;   /* the rod: tips faster as it goes (game gravity, eased a touch so it reads) */
    if (T.g.position.y > T.ground) { T.vy -= 24 * dt; T.g.position.y = Math.max(T.ground, T.g.position.y + T.vy * dt); }   /* the cut base: the pivot drops to the street */
    T.g.quaternion.setFromAxisAngle(T.axis, T.th);
    let low = 1e9; if ((T.t * 30 | 0) % 2 === 0 || T.th > .8) { T.g.updateMatrixWorld(true); for (let k = 0; k < T.L.length; k += 7) { _mtB.copy(T.L[k].p).applyQuaternion(T.g.quaternion).add(T.g.position); low = Math.min(low, _mtB.y - groundUnder(_mtB.x, _mtB.z, _mtB.y + 1)); } }
    if (T.th >= MTOP.crashA || (T.th > .45 && low < -.2) || T.t > 6) mtopCrash(T, i); } }
function mtopCrash(T, i) { MTOP.list.splice(i, 1); MTOP.n.crash++; T.g.updateMatrixWorld(true);
  const n = T.L.length, cap = COLL.cap || 260; let bs = 1; while (bs < 5 && Math.ceil(n / (bs * bs * bs)) > cap) bs++;
  const step = bs * bs * bs, tw = T.w, R = new THREE.Vector3(); let hit = null;
  for (let k = 0; k < n; k += step) { const B = T.L[k]; R.copy(B.p).applyQuaternion(T.g.quaternion); const w = _mtB.copy(R).add(T.g.position);
    const v = new THREE.Vector3().crossVectors(T.axis.clone().multiplyScalar(tw), R); v.y = Math.min(v.y, 0) + T.vy * .3 + rand(.5, 3); v.x += rand(-1.2, 1.2); v.z += rand(-1.2, 1.2);   /* each piece leaves with the chunk's own swing */
    spawnDebris(w.x, w.y, w.z, v.x, v.y, v.z, B.color, CELL * .98 * Math.max(1, Math.cbrt(step) * .9), rand(4, 7), .6, B.fam); if (!hit || w.y < hit.y) hit = w.clone(); }
  scene.remove(T.g); T.m.dispose();
  try { const at = T.piv.clone().addScaledVector(T.d, T.H * .6); at.y = T.ground + .3; mcnBoom(at, 3.2, 1.2, .6, false, 'xboom'); sfxSet('crash', 1, .45, .55); sfxSet('rumble', .7, .45, .5); haptic(60); } catch (e) {} }
setTimeout(() => { try { COLL.topple = mcnTopple; } catch (e) {} }, 0);
(function mcnLoop() { requestAnimationFrame(mcnLoop); const now = performance.now(), dt = DBG && DBG.dt ? DBG.dt : Math.min(.05, (now - (MGC.lt || now)) / 1000); MGC.lt = now; if (typeof PAUSE !== 'undefined' && PAUSE.on) return; const X = STX && STX.on && STX.len >= 0 ? STX : null; if (X) X.live = true; /* the beam asks for the ground a few hundred times a frame: only the boxes near it (12zzzz_boxgrid), 10 ms -> 1 */ try { mcnTick(dt); if (MGC.scOn) scTick(dt); } catch (e) { if (!MGC.err) { MGC.err = String(e && e.message); console.warn('[mega]', e); } } finally { if (X) X.live = false; } })();
setTimeout(() => { if (window.JAX) window.JAX.mega = { M: MGC, MBN, golem: (x, y, z) => { addGolem(x, z); const G = golems[golems.length - 1]; G.pos.set(x, y, z); G.drop = 0; return G; }, bend: (a, d) => { MBN.last = -1e9; mcnBend(a, d, .02); }, hurt: (a, d, l) => { MGC.kill = new Set(); mcnHurt(a, d, l); }, at: (t, o) => mcnAt(MGC.mz, MGC.dir, t, o || new THREE.Vector3()), floor: (x, z, y) => groundUnder(x, z, y), MTOP, give: mcnGive, try: mcnTry, fire: (s = 6) => { if (MGC.ammo <= 0) mcnGive(); else if (weapon() !== 'mega') setWeapon(WEAPONS.indexOf('mega')); MGC.forceT = s; return true; }, stop: () => { MGC.forceT = 0; }, drop: (x, z) => mcnDrop(new THREE.Vector3(x != null ? x : player.pos.x + Math.sin(player.yaw) * 4, player.pos.y, z != null ? z : player.pos.z + Math.cos(player.yaw) * 4)),
  /* (debug) the nearest block building at least h m tall within R m of (x, z): its column + the block count of its structure */
  tall: (x, z, R = 30, h = 8) => { let best = null; for (const c of cells.values()) { const cx = (c.i + .5) * CELL, cz = (c.k + .5) * CELL, d = Math.hypot(cx - x, cz - z); if (d > R || d < 6) continue; const top = (c.j + 1) * CELL; if (top >= h && (!best || d < best.d)) best = { x: cx, z: cz, d, sid: c.sid, top }; }
    if (best) best.n = (structs.get(best.sid) || { size: 0 }).size; return best; } };
  if (typeof perfRow !== 'function') return; const row = (lbl, fn, tap) => { const b = document.createElement('button'), l = () => b.textContent = lbl + ': ' + fn(); l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); tap(); l(); }); perfRow('PLAYER & MOVES', b); };
  row('SUPER CANNON', () => MGC.on ? 'ON (a normal gun: pick it up, hold fire to charge, then the beam)' : 'OFF', () => { MGC.on = !MGC.on; if (!MGC.on) { mcnStop(); mcnDropGone(); } try { localStorage.setItem('jax.mega', MGC.on ? 'ON' : 'OFF'); } catch (e) {} });
  if (typeof perfStep === 'function') perfStep('SUPER CANNON: BEAM FOLLOWS THE GROUND (0 = straight)', () => MBN.k, v => { MBN.k = v; try { localStorage.setItem('jax.mcnbend', v); } catch (e) {} }, .25, 0, 1.25, v => (+v).toFixed(2), 'PLAYER & MOVES');
  row('SUPER CANNON: THE GUN', () => MGC.nw ? 'NEW (a two-rail heavy rifle, ~1.2 m)' : 'OLD (the big tube)', () => { mcnStop(); MGC.nw = !MGC.nw; if (MGC.nw && MGC.held) mcnShowHeld(false); try { localStorage.setItem('jax.mcnew', MGC.nw ? 'NEW' : 'OLD'); } catch (e) {} try { if (MGC.drop) { const D = MGC.drop, a = D.ammo; mcnDrop(D.m.position.clone(), a); } } catch (e) {} });
  { const b = document.createElement('button'), l = () => { b.textContent = 'GIVE HER THE SUPER CANNON: ' + (MGC.own ? 'SHE HAS IT (this visit only)' : 'OFF'); }; l(); setInterval(() => { if (b.offsetParent) l(); }, 700); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); mcnTry(!MGC.own); l(); }); perfRow('COMBAT/WEAPONS', b); }
  /* ... and in the test menu (15d) of every room she walks in */ if (SBISO.sb && !CYG.shop && !/^(fight|ball)$/.test(havMode())) { const d = document.createElement('div'); d.dataset.testbar = 'mega'; d.style.display = 'flex'; const b = document.createElement('button'), l = () => { b.textContent = 'SUPER CANNON'; b.classList.toggle('on', MGC.own); }; l(); setInterval(l, 700); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); mcnTry(!MGC.own); l(); }); d.appendChild(b); document.body.appendChild(d); }
  row('MEGA BEAM TIME', () => MGC.cap + ' s a pickup', () => { MGC.cap = MGC.cap >= 30 ? 6 : MGC.cap + 6; try { localStorage.setItem('jax.mcnCap', MGC.cap); } catch (e) {} });
  row('MEGA: DROP ONE HERE', () => (MGC.drop ? 'on the street' : 'none'), () => { MGC.on = true; window.JAX.mega.drop(); });
  row('MEGA: FILL (debug)', () => MGC.ammo.toFixed(1) + ' s', () => { MGC.on = true; mcnGive(); }); }, 0);
