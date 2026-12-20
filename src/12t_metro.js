// ================================================================ CITY: METRO (docs/CITY_METRO.md; Colin, Dec 20 2026: "there's a whole earth down here ... keep
// developing the city: urban areas, an underground area, a race track or highway system, a city centre" + a floating SECTION in the sky you climb a building
// and LAUNCH up to). ?sb=metro. A DUPLICATE city mode: CITY 2's copied chunk generator (12q c2GenChunkG) takes the genChunkG binding only here, and its lot
// hook (c2Pick) is this mode's DISTRICT picker -- the story city (01_world / 02_mega) is untouched.
// STEP 2 (this build):
//   CITY CENTRE   the chunks within 176 m of the hub take the SKYLINE recipe (cityBlock towers, 4-7 tiers, no empty slots) + one lot in four a CITY 2
//                 tile from its pool (OUTPOST, TOWER); the hub itself (r 3.5 chunks) stays the authored plaza.
//   LAUNCH TOWER  the lot at chunk (1, 4) = world (32, 128), the centre's south edge: a 40 m block tower with a stair wrapped round it twice (8 flights of
//                 5 m, landings at the corners) to a roof with World 1's own LAUNCHER (12s_w1launch lchMake) and a pink beam up at the section.
//   THE SECTION   World 1's PROPELLER sector, in SKY MODE (12s_world1 W1.sky): built over the city with its START pad at (32, 130, 228); the city stays
//                 on under it, a fall lands her in the city. It draws WITHOUT the city's fog (its own materials, cloned off any the city shares), so it
//                 reads from the streets.
//   every other district: today's city (the districts come one a build: docs/CITY_METRO.md "Later builds").
// Perf MISC: METRO rows. Debug: JAX.metro (M, the launcher, the route numbers).
const METRO = { on: /[?&]sb=metro\b/.test(location.search), centreR: 5, hubR: 3.5, tower: { cx: 1, cz: 4, H: 40 }, lch: null, fogDone: false, before: null, err: null,
  pool: ['OUTPOST', 'TOWER'], n: { centre: 0, tiles: 0, tower: 0 }, sectionFog: (() => { try { return localStorage.getItem('jax.metroFog') !== 'ON'; } catch (e) { return true; } })() };
function mtCentre(cx, cz) { return Math.abs(cx) <= METRO.centreR && Math.abs(cz) <= METRO.centreR; }
// the LAUNCH TOWER (a lot builder in CITY 2's tile frame: P(u, v) -> world, u / v 0..32 across the chunk)
function* mtTower(ch, t, P, cs) { const H = METRO.tower.H, c = cs / 2, h0 = 5, b0 = [], b2 = [], b5 = [], b3 = [], b6 = [], GL = [], a0 = c - 5, a1 = c + 5;   /* the core: 10 x 10 m */
  b0.push(c2W(P, a0, 0, a0, a1, H, a1)); c2Solid(ch, c2W(P, a0, 0, a0, a1, H + GRID.y, a1));
  for (let y = h0; y < H; y += h0) b2.push(c2W(P, a0 - .05, y - .3, a0 - .05, a1 + .05, y, a1 + .05));   /* a magenta trim band every 5 m */
  /* the stair: round the core twice, 8 flights of 5 m (10 m long, 2 m wide), corner landings */
  const fl = [[a0, a0 - 1, 1, 0], [a1 + 1, a0, 0, 1], [a1, a1 + 1, -1, 0], [a0 - 1, a1, 0, -1]], land = [[a1, a0 - 2, a1 + 2, a0], [a1, a1, a1 + 2, a1 + 2], [a0 - 2, a1, a0, a1 + 2], [a0 - 2, a0 - 2, a0, a0]];
  for (let k = 0; k < 8; k++) { const [u0, v0, du, dv] = fl[k % 4], y0 = k * h0; c2Ramp(ch, t, P, u0, v0, y0, du, dv, 10, h0, 2, null, .2);
    const n = Math.round(h0 / .3), su = 10 / n; for (let i = 0; i < n; i++) { const a = i * su, y = y0 + (i + 1) * h0 / n, uc = u0 + du * (a + su / 2), vc = v0 + dv * (a + su / 2), hu = du ? su / 2 + .02 : 1, hv = dv ? su / 2 + .02 : 1; b5.push(c2W(P, uc - hu, y - .14, vc - hv, uc + hu, y, vc + hv)); }
    for (let i = 0; i <= n; i += 3) { const a = i * su, y = y0 + i * h0 / n, uo = u0 + du * a + (dv ? dv * 0 + (u0 > c ? 1 : -1) : 0), vo = v0 + dv * a + (du ? (v0 > c ? 1 : -1) : 0); b3.push(c2W(P, uo - .04, y, vo - .04, uo + .04, y + 1, vo + .04)); }   /* the outer handrail posts */
    const [l0, m0, l1, m1] = land[k % 4], ly = y0 + h0; b6.push(c2W(P, l0, ly - .3, m0, l1, ly, m1)); c2Solid(ch, c2W(P, l0, GRID.y + ly - .3, m0, l1, GRID.y + ly, m1), 'metal'); yield 1; }
  b6.push(c2W(P, a0 - 2, H - .3, a0 - 2, a0 + 1, H, a0 + 1)); c2Solid(ch, c2W(P, a0 - 2, GRID.y + H - .3, a0 - 2, a0 + 1, GRID.y + H, a0 + 1), 'metal');   /* the top landing onto the roof */
  for (const [u, v, w, d] of [[a0, a0, a1, a0 + .1], [a0, a1 - .1, a1, a1], [a1 - .1, a0, a1, a1]]) b3.push(c2W(P, u, H, v, w, H + 1.05, d));   /* the roof's parapet (open on the stair side) */
  /* the BEAM: a tall thin pink column up at the section, the cue from the streets (a flat light shaft, no glow ball) */
  { const [x, z] = P(c, c), g = new THREE.CylinderGeometry(.35, .35, 120, 10, 1, true); g.translate(x, H + 60 + GRID.y, z); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, .4, 1.8), toneMapped: false, transparent: true, opacity: .55, depthWrite: false, fog: false, side: THREE.DoubleSide })); m.renderOrder = 3; scene.add(m); ch.decor.push(m); }
  c2Fm(ch, b0, 0, [.9, .88, 1]); c2Fm(ch, b2, 2, [1, 1, 1]); c2Fm(ch, b5, 5, [1, 1, 1]); c2Fm(ch, b3, 3, [1.3, 1.15, .7]); c2Fm(ch, b6, 6, [.9, .88, 1]);
  const [rx, rz] = P(c, c); t.roof = [rx, H + GRID.y, rz]; METRO.towerCh = ch; METRO.roof = t.roof; METRO.n.tower++; }
const MTT = { TOWER: { id: 'LAUNCHTOWER', name: 'LAUNCH TOWER', faces: { W: { open: true, path: 'walk', h: 0 }, E: { open: true, path: 'walk', h: 0 }, N: { open: true, path: 'walk', h: 0 }, S: { open: true, path: 'walk', h: 0 } }, weight: 0, build: mtTower } };
// the lot picker (12q c2Pick's binding, metro only): the tower's lot, then the centre's tiles, else the generator (its district recipe below)
function mtPick(cx, cz) { if (cx === METRO.tower.cx && cz === METRO.tower.cz) return { cx, cz, T: MTT.TOWER, rot: 0 };
  if (!mtCentre(cx, cz) || Math.hypot(cx, cz) < METRO.hubR) return null;
  if (c2Hash(cx, cz, 41) > .25) return null; const id = METRO.pool[Math.floor(c2Hash(cx, cz, 42) * METRO.pool.length)], T = CT2T[id]; if (!T) return null; METRO.n.tiles++; return { cx, cz, T, rot: c2Hash(cx, cz, 43) < .5 ? 0 : 1 }; }
// the sector's look from the city: none of the city's fog on it (its own materials: a material the city also uses is cloned first)
function mtSectionFog() { if (METRO.fogDone || !W1.inst || !METRO.before) return; METRO.fogDone = true; if (!METRO.sectionFog) return;
  const city = new Set(); for (const o of scene.children) if (METRO.before.has(o)) o.traverse(q => { if (q.material) for (const m of [].concat(q.material)) city.add(m); });
  let n = 0; for (const o of scene.children) { if (METRO.before.has(o)) continue; o.traverse(q => { if (!q.isMesh && !q.isLine && !q.isPoints) return; const mats = [].concat(q.material).map(m => { if (!m || m.fog === false) return m; const mm = city.has(m) ? m.clone() : m; mm.fog = false; mm.needsUpdate = true; n++; return mm; }); q.material = Array.isArray(q.material) ? mats : mats[0]; }); }
  METRO.fogMats = n; }
// the tower's launcher: World 1's own, from the roof to the section's START pad (read off the live sector)
function mtLaunch() { const ch = METRO.towerCh, live = ch && chunks.get(ch.cx + ',' + ch.cz) === ch;
  if (METRO.lch && !live) { try { lchDispose(METRO.lch); } catch (e) {} METRO.lch = null; }
  if (METRO.lch || !live || !W1.inst || typeof lchMake !== 'function') return;
  const S = W1.inst, st = W1T.home || (W1T.vox && W1T.vox.pieces.start.at) || [18, 63, -110], [X, Z] = secTf(S, st[0], st[2]), to = new THREE.Vector3(X, S.O[1] + st[1] + .1, Z);
  METRO.to = to.toArray().map(v => +v.toFixed(1)); METRO.lch = lchMake({ id: 'metro:tower', p: new THREE.Vector3(...METRO.roof).add(new THREE.Vector3(0, .02, 0)), up: new THREE.Vector3(0, 1, 0), to: { p: to, orb: null }, apex: 18, vLand: 18 }); }
function mtTick(dt) { if (!METRO.on) return; try { if (!W1.inst) METRO.before = new Set(scene.children); else mtSectionFog(); mtLaunch(); if (typeof c2Tick === 'function') c2Tick(dt); }
  catch (e) { if (!METRO.err) { METRO.err = String(e && e.message || e); console.warn('metro', e); } } }
if (METRO.on) { genChunkG = c2GenChunkG; c2Pick = mtPick;
  distOf = (d0 => function (cx, cz) { return mtCentre(cx, cz) ? 'SKYLINE' : d0(cx, cz); })(distOf);   /* the CITY CENTRE: the tall recipe (01 DISTRICTS.SKYLINE) */
  update = (up => function (dt) { const r = up.apply(this, arguments); mtTick(dt); return r; })(update); }
setTimeout(() => { if (window.JAX) window.JAX.metro = { M: METRO, get lch() { return METRO.lch; }, fire: () => { if (METRO.lch && player) { player.pos.set(...METRO.roof); player.pos.y += .05; player.vel.set(0, 0, 0); player.grounded = true; } return METRO.to; } };
  if (!METRO.on || typeof perfRow !== 'function') return; const d = document.createElement('div'), l = () => { d.textContent = 'METRO: centre ' + (METRO.n.tiles) + ' tile lots, tower ' + (METRO.n.tower ? 'built' : 'not yet') + ', launcher ' + (METRO.lch ? 'live -> ' + (METRO.to || []).join(', ') : 'off') + ', section ' + (W1.inst ? 'up (' + (METRO.fogMats || 0) + ' unfogged mats)' : 'not yet') + (METRO.err ? ' -- ' + METRO.err : ''); }; l(); setInterval(l, 1000); perfRow('MISC', d);
  const b = document.createElement('button'), bl = () => b.textContent = 'METRO SECTION LOOK: ' + (METRO.sectionFog ? 'NO CITY FOG (reads from the streets)' : 'CITY FOG (hidden past ~110 m)') + ' -- reload'; bl();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); METRO.sectionFog = !METRO.sectionFog; try { localStorage.setItem('jax.metroFog', METRO.sectionFog ? 'OFF' : 'ON'); } catch (er) {} bl(); }); perfRow('MISC', b); }, 0);
