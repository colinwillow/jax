// ================================================================ THE FLAMETHROWER (Colin, Dec 18: "a FLAMETHROWER and a WATER JET as a matched pair of real guns" -- machine
// is destructive, nature restorative: these are the two sides' tools). Weapon 'flame' (06 WEAPONS, the pistol's hold, 09 GUNS.flame, a rack slot, the loot +
// gun-beacon tables): HOLD fire = a continuous CONE of flame (~8 m) out of the muzzle.
//   THE STREAM: 05 fireEmit's flipbook flames (the one pooled Points draw the barrels use), thrown along the aim with a spread, cut short at a wall
//   (09 rayHitD), a little smoke at the tail. No bullets, no lights, no glow balls.
//   WHAT IT DOES (25 x a second, to whatever is in the cone + in sight): ENEMIES (golems / flyers / wasps / robots / mechs / bots of the other team) take
//   a little damage and CATCH FIRE -- 3 s of burning (damage every 0.35 s, flames on the body; more flame keeps it lit); BARRELS light (their fuse + the
//   roar: then they blow); GROWTH burns -- 12m's plants in the cone char and come down (a live spot is removed, a baked one drops its growth), the green
//   mask under the flame is burned back (so the grass + moss go), leaving SCORCH (charred ground, embers that die down) + ASH.
//   FUEL: a bar under the crosshair (drains ~7 s of flame; refills slowly when she stops, full from a pickup); empty = a sputter. ROAR: a noise loop
//   (two filtered noise beds + a crackle), ramped with the trigger. Debug: JAX.flame (FLM, fire(on), golem(), plant(), stat()).
const FLM = { fuel: 1, drain: .14, regen: .06, regenWait: 1.2, range: 8, cone: .3, burnT: 3, burnDmg: .45, hitDmg: .22, last: -9, shots: 0, hits: 0, lit: 0, burned: 0, scorch: [], si: 0, snd: null, hud: null };
// the painted sheet (05 FLAME frames 16..31): a tongue (one of 3 variants, 4 life frames), a smoke wisp, an ember cluster -- in the same pooled draw as the barrels
const flmTongue = () => 16 + (Math.random() * 3 | 0) * 4, flmSmoke = () => 28 + (Math.random() * 2 | 0), flmEmber = () => 30 + (Math.random() * 2 | 0);
const _flV = new THREE.Vector3(), _flW = new THREE.Vector3(), _flD = new THREE.Vector3(), _flZ = new THREE.Vector3();
// is a point inside the flame's reach (a cone that widens a little, cut at the wall distance)? returns the distance or -1
function flmIn(from, dir, p, reach, pad = .5) { _flV.copy(p).sub(from); const d = _flV.dot(dir); if (d < 0 || d > reach + pad) return -1; const perp = Math.sqrt(Math.max(0, _flV.lengthSq() - d * d)); return perp <= pad + d * FLM.cone ? d : -1; }
/* (12qb) WHERE THE STREAM IS SEEN TO START: the shot itself leaves from safeMuzzle's point (often her shoulder, not the gun); the picture leaves from the real nozzle and meets the shot's own
   line at its end, so nothing about reach or hits changes. null = the nozzle is hidden, far off, or behind something */
const _nzl = new THREE.Vector3(), _nzE = new THREE.Vector3(), _nzD = new THREE.Vector3();
function nozzleAt(from, dir) { const L = LONG[weapon()]; if (!L || !L.muzzle || !longGun.visible) return null; longGun.updateWorldMatrix(true, false); _nzl.copy(L.muzzle).applyMatrix4(longGun.matrixWorld); const d = _nzl.distanceTo(from); if (d > 1.5 || _nzD.subVectors(_nzl, player.pos).dot(dir) < 0) return null; try { if (d > .1 && !losClear(from, _nzl)) return null; } catch (e) {} return _nzl; }
function flameShot(from, dir) { const now = clock; if (FLM.aimAt) { dir = dir.clone(); const h = Math.hypot(dir.x, dir.z) || 1, a = Math.atan2(FLM.aimAt[0] - from.x, FLM.aimAt[1] - from.z); dir.x = Math.sin(a) * h; dir.z = Math.cos(a) * h; }   /* (test hook: the aim held on a point) */ if (FLM.fuel <= 0) { if (now - (FLM.sput || 0) > .25) { FLM.sput = now; try { puff(from.clone(), dir.clone().multiplyScalar(2), .4, .2, .5, 0x666666, 0x333333, false, .5); sfxSet('ui', .2, .5, .55); } catch (e) {} } return; }
  FLM.last = now; FLM.shots++; FLM.fuel = Math.max(0, FLM.fuel - FLM.drain * GUNS.flame.cd); let reach = FLM.range; try { const h = rayHitD(from, dir, FLM.range); if (h < reach) reach = Math.max(.6, h); } catch (e) {}
  // the stream: flames thrown down the aim (spread), sized up along it; a wisp of smoke at the tail now and then
  //   (born ALONG the line, not only at the nozzle: the stream reads as one long tongue at any frame rate; small + fast at the nozzle, fat + slow at the tip)
  const nz = nozzleAt(from, dir), F0 = nz || from, D0 = nz ? _nzD.copy(from).addScaledVector(dir, reach).sub(nz) : dir, R0 = nz ? D0.length() : reach; if (nz) D0.normalize(); FLM.nzV = (FLM.nzV || new THREE.Vector3()).copy(D0); FLM.nzD = (FLM.nzD || new THREE.Vector3()).copy(dir); FLM.nzF = (FLM.nzF || new THREE.Vector3()).copy(from);
  for (let k = 0; k < 8; k++) { const u = k === 0 ? rand(0, .05) : k === 7 ? rand(.03, .14) : Math.pow(Math.random(), .8) * .85, d0 = u * R0;
    _flD.copy(D0).add(_flW.set(rand(-1, 1), rand(-.6, 1), rand(-1, 1)).multiplyScalar(FLM.cone * (.25 + .5 * u))).normalize(); const sp = (4 + 9 * (1 - u)) * rand(.8, 1.1); /* (slow: the line itself is the reach -- they don't have to fly it) */
    _flV.copy(F0).addScaledVector(_flD, d0); try { const tg = flmTongue(), late = u > .25 ? 1 : 0; fireEmit(_flV.x, _flV.y, _flV.z, (nz ? .45 + 1.15 * Math.min(1, u * 1.6) : .8 + .8 * u) * rand(.85, 1.15), _flD.multiplyScalar(sp), tg + late, 4 - late); /* (past the nozzle a tongue skips its small ignition frame) */ } catch (e) {} }
  // the sheet's SMOKE wisps off the tip (rising, lit from below) + EMBER clusters thrown down the stream
  if (FLM.shots % 3 === 0) try { const t = from.clone().addScaledVector(dir, reach * rand(.75, 1)); fireEmit(t.x, t.y + rand(.1, .5), t.z, rand(1.3, 1.9), null, flmSmoke(), 1); } catch (e) {}
  if (FLM.shots % 2 === 0) try { const u = rand(.3, .95), t = from.clone().addScaledVector(dir, reach * u); fireEmit(t.x, t.y, t.z, rand(.45, .7), _flW.copy(dir).multiplyScalar(rand(3, 6)).add(_flZ.set(rand(-1, 1), rand(.5, 2), rand(-1, 1))), flmEmber(), 1); } catch (e) {}
  if (Math.random() < .12) try { const e = from.clone().addScaledVector(dir, reach * .9); puff(e, new THREE.Vector3(rand(-.5, .5), rand(.8, 1.6), rand(-.5, .5)), rand(.8, 1.3), .4, 1.3, 0x3a3030, 0x1a1616, false, .35, 1.5, .6); } catch (e) {}
  // ENEMIES in the cone + in sight: a bit of damage, set on fire
  for (const G of golems) { if (!G.alive || G.drop > 0 || !G.pos) continue; _flZ.copy(G.pos); _flZ.y += (G.cy || .8); const d = flmIn(from, dir, _flZ, reach, (G.r || .6) + .3); if (d < 0) continue;
    try { if (!losClear(from, _flZ)) continue; } catch (e) {} if (!(G.burnT > 0)) FLM.lit++; G.burnT = FLM.burnT; FLM.hits++; try { hurtGolem(G, FLM.hitDmg, dir.clone(), _flZ.clone()); } catch (e) {} }
  if (typeof BOT !== 'undefined') for (const B of BOT.list || []) { if (B.down || !B.root || !B.root.visible || !botHostile(BOT.you || { team: 0 }, B)) continue; _flZ.copy(B.pos); _flZ.y += 1; const d = flmIn(from, dir, _flZ, reach, .7); if (d < 0) continue;
    if (!(B.burnT > 0)) FLM.lit++; B.burnT = FLM.burnT; FLM.hits++; try { botHurt(B, FLM.hitDmg * 2, dir.clone(), 'you', 'fire', _flZ.clone()); } catch (e) {} }
  // BARRELS light (their own fuse + roar, then they blow)
  for (const b of barrels) { if (!b.alive || b.fuse >= 0) continue; if (flmIn(from, dir, b.pos, reach, .6) < 0) continue; b.fuse = 1.6; FLM.barrels = (FLM.barrels || 0) + 1; }
  // GROWTH burns: 12m's spots in the cone char + come down; the green mask under the flame's end burns back (scorch + ash)
  if (typeof NAT !== 'undefined' && NAT.trees && NAT.trees.length) for (let i = NAT.trees.length - 1; i >= 0; i--) { const T = NAT.trees[i]; if (!T || T.warm || T.y < -30) continue; _flZ.set(T.x, (T.y || 0) + .6, T.z);
    if (flmIn(from, dir, _flZ, reach, (T.R || 4) * .6) < 0) continue; T.burnT = (T.burnT || 0) + GUNS.flame.cd; if (Math.random() < .5) try { fireEmit(T.x + rand(-1, 1) * T.R * .4, (T.y || 0) + rand(.2, 1.4), T.z + rand(-1, 1) * T.R * .4, rand(.8, 1.3), null, flmTongue(), 4); } catch (e) {}
    if (T.burnT > 1.1) { flmBurnSpot(T, i); } }
  const end = _flW.copy(from).addScaledVector(dir, reach * .9); flmScorchAt(end, 1.6, .2); }
function flmBurnSpot(T, i) { const p = new THREE.Vector3(T.x, T.y || 0, T.z), R = T.R || 4; FLM.burned++;
  for (let k = 0; k < 18; k++) try { fireEmit(T.x + rand(-1, 1) * R * .5, p.y + rand(0, 2), T.z + rand(-1, 1) * R * .5, rand(1, 1.6), null, flmTongue(), 4); } catch (e) {}
  for (let k = 0; k < 10; k++) try { puff(p.clone().add(new THREE.Vector3(rand(-1, 1) * R * .5, rand(.3, 1.5), rand(-1, 1) * R * .5)), new THREE.Vector3(rand(-.6, .6), rand(1, 2.4), rand(-.6, .6)), rand(1.6, 2.6), .5, 2, 0x4a4440, 0x26221f, false, .5, 1.2, .5); } catch (e) {}   /* ash */
  try { if (T.baked) { if (typeof natDropGrowth === 'function') natDropGrowth(p, R); } else { natDrop(T); NAT.trees.splice(i, 1); } } catch (e) {}
  flmScorchAt(p, R * 1.1, 1); try { sfxSet('clang', .35, .45, .5, p); } catch (e) {} }
// SCORCH: the green mask (12m) burned back + a charred decal with embers (one instanced draw, a ring of 48)
let flmScM = null; const FLSC = 48;
function flmScorchMesh() { if (flmScM) return flmScM; const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), A = new THREE.InstancedBufferAttribute(new Float32Array(FLSC * 2).fill(-999), 2); A.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aA', A);
  const m = flmScM = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 } }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, toneMapped: false,
    vertexShader: `attribute vec2 aA; varying vec2 vL, vW; varying float vAge, vSeed; uniform float uT; void main() { vL = position.xz * 2.; vAge = uT - aA.x; vSeed = aA.y; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vW = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: GLN + `varying vec2 vL, vW; varying float vAge, vSeed; void main() { if (vAge < 0. || vAge > 90.) discard; float r = length(vL), e = .78 + .22 * nn(vW * 1.3 + vSeed * 9.); if (r > e) discard;
      float k = 1. - smoothstep(e - .35, e, r), fade = 1. - smoothstep(60., 90., vAge), ash = nn(vW * 5.), emb = step(.8, nn(vW * 3.1 + vSeed)) * exp(-vAge * .25) * (.6 + .4 * sin(vAge * 9. + vSeed * 20.));
      vec3 c = mix(vec3(.035, .03, .028), vec3(.16, .15, .14), ash * .6) + vec3(1., .35, .08) * emb * 2.2; gl_FragColor = vec4(c, k * .9 * fade); }` }), FLSC);
  m.count = FLSC; m.frustumCulled = false; m.renderOrder = 3; m.name = 'flame_scorch'; const M = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < FLSC; i++) m.setMatrixAt(i, M); scene.add(m); return m; }
function flmScorchAt(p, r, strong) { const now = clock; let y = 0; try { y = typeof natTop === 'function' ? natTop(p.x, p.z) : Math.max(0, groundUnder(p.x, p.z, p.y + 1)); } catch (e) {} if (Math.abs(p.y - y) > 2.2) return;
  // the green mask: burned back (a share each touch; a whole spot at once)
  try { if (typeof NATK !== 'undefined' && NATK.mask) { const M = NATK.mask, px = M.N / M.S, cx = (p.x - M.x0) * px, cz = (p.z - M.z0) * px, rr = r * px * 1.2; let any = false;
      for (let j = Math.max(0, Math.floor(cz - rr)); j < Math.min(M.N, Math.ceil(cz + rr)); j++) for (let i = Math.max(0, Math.floor(cx - rr)); i < Math.min(M.N, Math.ceil(cx + rr)); i++) { const d = Math.hypot(i - cx, j - cz) / rr; if (d > 1) continue; const o = (j * M.N + i) * 4; if (!M.d[o]) continue; M.d[o] = Math.max(0, M.d[o] - 255 * strong * (1 - d * d)); any = true; }
      if (any) { M.dirty = true; if (M.tex) M.tex.needsUpdate = true; } } } catch (e) {}
  // a decal: merged with a near one, else a new one (at most every 0.2 s)
  const L = FLM.scorch; for (const s of L) if (Math.hypot(s.x - p.x, s.z - p.z) < s.r * .6) { if (r > s.r) s.r = Math.min(r, s.r + .3); s.t = now; flmScorchPut(s); return; }
  if (strong < 1 && now - (FLM.scT || 0) < .2) return; FLM.scT = now; const s = { x: p.x, y: y + .02, z: p.z, r: r * rand(.85, 1.1), t: now, i: FLM.si, seed: Math.random() }; FLM.si = (FLM.si + 1) % FLSC; const old = L.findIndex(o => o.i === s.i); if (old >= 0) L.splice(old, 1); L.push(s); flmScorchPut(s); }
function flmScorchPut(s) { const m = flmScorchMesh(), M = new THREE.Matrix4().compose(new THREE.Vector3(s.x, s.y, s.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), s.seed * 6.28), new THREE.Vector3(s.r * 2, 1, s.r * 2));
  m.setMatrixAt(s.i, M); m.instanceMatrix.needsUpdate = true; const A = m.geometry.attributes.aA; A.setXY(s.i, s.t, s.seed); A.needsUpdate = true; }
// ---- each frame: the burning bodies, fuel, the roar, the bar
function flmTick(dt) { const now = clock, firing = now - FLM.last < .12 && weapon() === 'flame';
  /* the ROOT of the fire: three small tongues on the nozzle every frame (as the water jet's) */
  if (firing && now - FLM.last < .09 && FLM.nzD) { const n = nozzleAt(FLM.nzF, FLM.nzD); if (n) for (let k = 0; k < 3; k++) { const d = .06 + k * .2; fireEmit(n.x + FLM.nzV.x * d, n.y + FLM.nzV.y * d - .05, n.z + FLM.nzV.z * d, .42 + k * .12, _flW.copy(FLM.nzV).multiplyScalar(.5), flmTongue() + 1, 3); const i = (FLAME.i + FLAME.max - 1) % FLAME.max; FLAME.pos[i * 3] = n.x + FLM.nzV.x * d; FLAME.pos[i * 3 + 2] = n.z + FLM.nzV.z * d; FLAME.lf[i] = dt * 3; FLAME.age[i] = dt * .9; } }
  if (flmScM) flmScM.material.uniforms.uT.value = now;
  if (!firing && now - FLM.last > FLM.regenWait) FLM.fuel = Math.min(1, FLM.fuel + FLM.regen * dt);
  for (const G of golems) { if (!(G.burnT > 0)) continue; if (!G.alive) { G.burnT = 0; continue; } G.burnT -= dt; G.burnAcc = (G.burnAcc || 0) + dt; const y = G.pos.y + (G.cy || .8);
    if (Math.random() < dt * 22) try { fireEmit(G.pos.x + rand(-.35, .35), y + rand(-.4, .5), G.pos.z + rand(-.35, .35), rand(.6, 1), null, flmTongue(), 4); } catch (e) {}
    if (G.burnAcc >= .35) { G.burnAcc = 0; try { hurtGolem(G, FLM.burnDmg, new THREE.Vector3(), new THREE.Vector3(G.pos.x, y, G.pos.z)); } catch (e) {} } }
  if (typeof BOT !== 'undefined') for (const B of BOT.list || []) { if (!(B.burnT > 0)) continue; if (B.down) { B.burnT = 0; continue; } B.burnT -= dt; B.burnAcc = (B.burnAcc || 0) + dt;
    if (Math.random() < dt * 22) try { fireEmit(B.pos.x + rand(-.3, .3), B.pos.y + rand(.4, 1.6), B.pos.z + rand(-.3, .3), rand(.6, 1), null, flmTongue(), 4); } catch (e) {}
    if (B.burnAcc >= .35) { B.burnAcc = 0; try { botHurt(B, FLM.burnDmg * 2, new THREE.Vector3(), 'you', 'fire', B.pos.clone()); } catch (e) {} } }
  flmSnd(firing, dt); flmHud(weapon() === 'flame' && !selecting); }
// THE ROAR: two filtered noise beds (the body + a hiss) + a crackle, ramped with the trigger (no sample needed)
function flmSnd(on, dt) { if (!AC) return; let S = FLM.snd; if (!S) { if (!on) return; try { const n = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const src = () => { const s = AC.createBufferSource(); s.buffer = n; s.loop = true; s.loopStart = Math.random(); return s; }, lp = AC.createBiquadFilter(), bp = AC.createBiquadFilter(), gA = AC.createGain(), gB = AC.createGain(), gM = AC.createGain(), a = src(), b = src();
      lp.type = 'lowpass'; lp.frequency.value = 520; lp.Q.value = .8; bp.type = 'bandpass'; bp.frequency.value = 2400; bp.Q.value = 1.4; gA.gain.value = 1; gB.gain.value = .25; gM.gain.value = 0;
      a.connect(lp); lp.connect(gA); gA.connect(gM); b.connect(bp); bp.connect(gB); gB.connect(gM); gM.connect(typeof OUT === 'function' ? OUT() : AC.destination); a.start(); b.start(); S = FLM.snd = { gM, gB, lp, on: false }; } catch (e) { FLM.snd = { dead: 1 }; return; } }
  if (S.dead) return; const t = AC.currentTime; if (on && !S.on) { S.lp.frequency.cancelScheduledValues(t); S.lp.frequency.setValueAtTime(1600, t); S.lp.frequency.setTargetAtTime(520, t, .12); }   /* the WHOOMP of the light */
  S.on = on; S.gM.gain.setTargetAtTime(on ? .55 : 0, t, on ? .04 : .14); if (on) S.gB.gain.setTargetAtTime(.12 + Math.random() * .35, t, .02); }
function flmHud(show) { if (!FLM.hud) { const d = document.createElement('div'); d.id = 'flamefuel'; d.style.cssText = 'position:fixed;left:50%;top:calc(50% + 46px);transform:translateX(-50%);width:96px;height:7px;border-radius:4px;background:rgba(10,8,18,.75);border:1px solid rgba(255,255,255,.25);z-index:19;pointer-events:none;display:none;overflow:hidden';
    d.innerHTML = '<div style="height:100%;width:100%;background:linear-gradient(90deg,#ff2a10,#ff7a20,#ffd040)"></div>'; document.body.appendChild(d); FLM.hud = d; FLM.hudIn = d.firstChild; }
  if ((FLM.hud.style.display !== 'none') !== show) FLM.hud.style.display = show ? '' : 'none'; if (!show) return;
  FLM.hudIn.style.width = (FLM.fuel * 100).toFixed(0) + '%'; FLM.hud.style.borderColor = FLM.fuel < .15 ? (clock % .3 < .15 ? '#ff3a20' : 'rgba(255,255,255,.25)') : 'rgba(255,255,255,.25)'; }
// hooks: the shot (no bullet), the frame, a pickup fills the tank
fireBullet = (fb => function (from, dir, GN) { if (GN && GN.flame) { flameShot(from, dir); return; } return fb.apply(this, arguments); })(fireBullet);
update = (up => function (dt) { if (FLM.aimAt) try { const v = new THREE.Vector3(FLM.aimAt[0], player.pos.y + (FLM.aimAt[2] !== undefined ? FLM.aimAt[2] : 1.3), FLM.aimAt[1]).project(camera); mouse.x = (v.x + 1) / 2 * innerWidth; mouse.y = (1 - v.y) / 2 * innerHeight; const P = player, y = Math.atan2(FLM.aimAt[0] - P.pos.x, FLM.aimAt[1] - P.pos.z); P.yaw = y; if (P.combatYaw !== undefined) P.combatYaw = y; } catch (e) {} /* (test hook: JAX.flame.fire(on, x, z) holds the mouse aim on a ground point) */ const r = up.apply(this, arguments); try { flmTick(Math.min(.1, dt || 0)); } catch (e) { if (!FLM.err) { FLM.err = e.message; console.warn('flame', e); } } return r; })(update);
lootTake = (f => function (D) { if (D && D.type === 'weapon' && D.sub === 'flame') FLM.fuel = 1; return f.apply(this, arguments); })(lootTake);
setTimeout(() => { if (!window.JAX) return; window.JAX.flame = { FLM, stat: () => ({ fuel: +FLM.fuel.toFixed(2), shots: FLM.shots, hits: FLM.hits, lit: FLM.lit, barrels: FLM.barrels || 0, burned: FLM.burned, scorch: FLM.scorch.length, burning: golems.filter(G => G.alive && G.burnT > 0).length, golems: golems.filter(G => G.alive && G.pos.distanceTo(player.pos) < 20).map(G => [+G.pos.x.toFixed(1), +G.pos.z.toFixed(1), +(G.hp || 0).toFixed(2)]), me: [+player.pos.x.toFixed(1), +player.pos.z.toFixed(1)], err: FLM.err || '' }),
  fire: (on, x, z) => { try { setWeapon(WEAPONS.indexOf('flame')); } catch (e) {} FLM.aimAt = on && x !== undefined ? [x, z] : null; mouse.active = true; mouse.down = !!on; input.firing = !!on; },
  golem: (x, z) => addGolem(x, z), barrel: (x, z) => { try { return !!addBarrel(x, z); } catch (e) { return e.message; } }, plant: (x, z, kind) => { try { natWake(); } catch (e) {} const T = natSpot(x, z, undefined, false, false, kind || null); try { natSettle(T); } catch (e) {} return T ? [T.x, T.z, T.R] : null; } }; }, 0);
// THE HOLD (Colin, Dec 18: "she holds a PISTOL and points it off to the left"): both guns take the rifle's two-hand hold (06 isLong: pose_rifle, the long-gun
// seat on the weapon bone, its measured barrel) and the RIFLE MODEL as a stand-in (a tinted clone, its muzzle + barrel copied) until he makes custom models
(function flmLong() { if (typeof LONG === 'undefined' || !LONG.rifle || !LONG.rifle.obj.children.length) { setTimeout(flmLong, 400); return; }
  for (const [n, tint] of [['flame', 0xff5a10], ['water', 0x2aa8ff]]) { if (LONG[n]) continue; const R = LONG.rifle.old || LONG.rifle /* (12qb) HIS rifle, not the new one */, o = R.obj.clone(true); const col = new THREE.Color(tint);
    o.traverse(m => { if (m.isMesh && m.material) { const src = m.material; m.material = src.clone(); if (typeof FPO !== 'undefined' && FPO.on && !FPO.err) { Object.defineProperty(m.material, 'onBeforeCompile', { configurable: true, get: () => src.onBeforeCompile, set() {} }); Object.defineProperty(m.material, 'customProgramCacheKey', { configurable: true, get: () => src.customProgramCacheKey, set() {} }); } else { m.material.onBeforeCompile = src.onBeforeCompile; m.material.customProgramCacheKey = src.customProgramCacheKey; } /* (2295) FIXED PATCH ORDER on: the clone's patches ARE the rifle's, live (its later patches too; a sweep's own patch on the clone is dropped) = the rifle's program, always */ /* (2292) clone() copies userData (the sweeps' 'patched' flags) but NOT the patches: the tinted clone drew unpatched at load and compiled its real variant on the first flame shot in play. Sharing the rifle's patch chain = the rifle's program, compiled at load */ if (m.material.emissive) m.material.emissive = col.clone().multiplyScalar(.25); } }); o.visible = false; longGun.add(o);
    LONG[n] = { obj: o, muzzle: R.muzzle.clone(), bar: R.bar ? R.bar.clone() : undefined, stand: 'rifle' }; } })();
/* (2292) ...and the clone can be made while the rifle is still mid-patch (look + facade done, spot / GI / hit not yet): those three then landed on the clone
   in another order, on the first flame shot = a compile in play. Once every rifle material carries its full chain (userData gi + hitP), the clones take the
   rifle's chain + flags again (same key = the rifle's program, nothing new). Polled 400 ms, up to 90 s. */
const FLMSYNC = { at: 0 };
(function flmSync(k = 0) { if (typeof FPO !== 'undefined' && FPO.on && !FPO.err) { if (typeof LONG !== 'undefined' && LONG.flame && LONG.water) FLMSYNC.at = Math.round(performance.now() / 100) / 10; else setTimeout(() => flmSync(k), 400); return; }   /* (2295) the live share above: nothing to sync */
  const R = typeof LONG !== 'undefined' && LONG.rifle && (LONG.rifle.old || LONG.rifle); const ms = []; let ok = !!(R && LONG.flame && LONG.water);
  if (ok) R.obj.traverse(m => { if (m.isMesh && m.material) { ms.push(m.material); if (!(m.material.userData.gi && m.material.userData.hitP)) ok = false; } });
  if (!ok) { if (k < 225) setTimeout(() => flmSync(k + 1), 400); return; }
  for (const n of ['flame', 'water']) { let i = 0; LONG[n].obj.traverse(m => { if (!m.isMesh || !m.material) return; const src = ms[i++], c = m.material; if (!src || c.customProgramCacheKey() === src.customProgramCacheKey()) return;
    const e = c.emissive && c.emissive.clone(); c.onBeforeCompile = src.onBeforeCompile; c.customProgramCacheKey = src.customProgramCacheKey; c.userData = Object.assign({}, src.userData); if (e) c.emissive.copy(e); c.needsUpdate = true; }); }
  FLMSYNC.at = Math.round(performance.now() / 100) / 10; })();
// (hold check) the held gun's barrel (world) vs her aim line: degrees off in yaw + pitch, the muzzle's offset from the aim ray
function flmHoldStat() { const w = weapon(), L = LONG[w], P = player; if (!L || !longGun.visible) return { w, held: false, pis: isPis(), long: isLong() }; longGun.updateMatrixWorld(true);
  const q = new THREE.Quaternion(); longGun.getWorldQuaternion(q); const b = (L.bar ? L.bar.clone() : new THREE.Vector3(-1, 0, 0)).applyQuaternion(q).normalize(), a = new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw));
  const yawOff = Math.atan2(b.x * a.z - b.z * a.x, b.x * a.x + b.z * a.z) * 180 / Math.PI, pitch = Math.asin(Math.max(-1, Math.min(1, b.y))) * 180 / Math.PI, m = L.muzzle.clone().applyMatrix4(longGun.matrixWorld);
  return { w, held: true, char: typeof charId !== 'undefined' ? charId : '?', yawOff: +yawOff.toFixed(1), pitch: +pitch.toFixed(1), muzzle: [+(m.x - P.pos.x).toFixed(2), +(m.y - P.pos.y).toFixed(2), +(m.z - P.pos.z).toFixed(2)] }; }
setTimeout(() => { if (window.JAX && JAX.flame) { JAX.flame.hold = flmHoldStat; JAX.flame.time = m => { try { setTime(m); } catch (e) { TIME.mode = m; } }; } }, 50);
