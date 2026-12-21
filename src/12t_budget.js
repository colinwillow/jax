// ================================================================ THE BUDGET SANDBOX (docs/BUDGET.md; Colin, Dec 19 2026: "the game keeps getting slow and hot because
// we add things and then chase the cost -- flip it: find the phone's limit first, then only ever build inside it"). ?sb=budget (DEV PLACES: BUDGET).
// THE BARE BASE: the city ground plane + its texture, the sky / HDR, a handful of block buildings (one shared material, metre UVs). NOTHING ELSE: the city's
// chunks are skipped (a runtime swap of the genChunkG binding, like 12q city2 -- 01 / 02 are not touched), ambient spawns off (QUIET.r covers the world),
// no hives, no rain, no sky life -- each comes back only from a STRESS switch.
// THE BUDGET CHIP (top left, always on here): fps, frame ms, cpu ms, draw calls, triangles, live shader PROGRAMS + COMPILES IN PLAY (12f CPROG, the perf
// worker's counter, read only: count + the last link's gl ms / its frame ms + its name; the step rows name who compiled from 10 CUPL), texture MB (12f GMEM), textures, geometries. Each green under
// BUD.cap, red over; a compile after the load screen is always red. Tap the chip = the STEP TABLE (each stress step's measured cost, deltas vs the row before).
// STRESS (perf PERFORMANCE: BUDGET rows): buildings +10 (MESH = a draw each / INSTANCED = one draw), enemies per type in steps 5 / 10 / 20 / 40 (spiders,
// flyers, walkers = the cube golems, octo, boss = the robot), FIRE each weapon (2 s), BLASTS x5 (+ debris), RAIN / STORM, SKY LIFE, CLEAR, RUN ALL.
// A step: do it, settle BUD.settle s, sample BUD.sample s (avg fps / ms / cpu / draws / tris, peak draws), then the row: + new programs, compiles, tex MB,
// geometries. Debug: JAX.budget (BUD, run(name), runAll(), rows(), snap()). Headless: node tools/budgetshot.mjs (swiftshader: draws / tris / programs are
// real, fps is NOT the phone's).
var BUD = { on: /[?&]sb=budget\b/.test(location.search), built: false, err: null, bld: [], inst: null, mode: 'MESH', rows: [], busy: false, settle: 1.5, sample: 2,
  cap: { ms: 33.4, draws: 150, ktris: 300, progs: 120, inPlay: 0, texMB: 120, geos: 600 },   /* the PROPOSED safe budget (docs/BUDGET.md) -- set from his phone numbers */
  f: { n: 0, ms: 0, cpu: 0, calls: 0, tris: 0, pk: 0 }, last: { calls: 0, tris: 0, ms: 0, t: 0 }, play0: null, cLast: null, en: {}, wi: 0, chip: null, tab: false, shots: 0, chipOnly: (() => { try { return !/[?&]sb=budget\b/.test(location.search) && localStorage.getItem('jax.leanbase') === '1'; } catch (e) { return false; } })(),   /* (12y LEAN) the chip, alone, in the real game */
  site: [4000, 4000] };
const BUDW = ['pistol', 'dual', 'uzi', 'arc', 'ink', 'flame', 'water', 'rifle', 'rifle_auto', 'mg', 'shotgun', 'rpg', 'homing', 'mega'];   /* (grenade: a throw, not a trigger) */
const BUDE = { spider: 'SPIDERS', flyer: 'FLYERS', walker: 'WALKERS (golems)', octo: 'OCTO', boss: 'BOSS (robot)' }, BUDN = [5, 10, 20, 40];
if (BUD.on) {
  try { QUIET.r = 1e9; } catch (e) {}                                     /* ambient spawners: quiet everywhere (04 quietAt) */
  try { HIVE.built = 1; } catch (e) {}                                    /* no sector hives (05d) */
  try { SKYLIFE.on = false; } catch (e) {}                                /* not saved: his own SKY LIFE setting stays for the other modes */
  try { WXC.mode = 'CLEAR'; } catch (e) {}
  genChunkG = function* (cx, cz) { const ch = { cx, cz, keys: [], sids: [], statics: [], barrels: [], pickups: [], decor: [], golems: [], lamps: [], crystals: [] }; chunks.set(cx + ',' + cz, ch); ch.skip = 1; return ch; };   /* no city: an empty chunk */
}
if (BUD.on) lootShot = (f => function (w) { BUD.shots++; return f.apply(this, arguments); })(lootShot);   /* every gun shot (05g) is counted: a FIRE row with 0 shots = the gun did not fire */
// ---- the frame meter: three resets renderer.info at the START of each loop frame (10, autoReset off), so the totals of the frame just drawn are read here
{ const inf = renderer.info, r0 = inf.reset.bind(inf); inf.reset = function () { if (BUD.on || BUD.chipOnly) try { budFrame(); } catch (e) {} return r0(); }; }
function budFrame() { const n = performance.now(), L = BUD.last, ms = L.t ? n - L.t : 0; L.t = n; L.calls = renderer.info.render.calls; L.tris = renderer.info.render.triangles; L.ms = ms;
  if (ms > 0 && ms < 500) { const F = BUD.f; F.n++; F.ms += ms; F.cpu += (typeof PERF !== 'undefined' && PERF.lastCpu) || 0; F.calls += L.calls; F.tris += L.tris; F.pk = Math.max(F.pk, L.calls); }
  if (BUD.play0 && CUPL.c > BUD.cSeen) { BUD.cLast = { ms: Math.round(ms), what: CUPL.last.slice(0, 40), n: CUPL.c - BUD.cSeen }; } BUD.cSeen = CUPL.c; }
const budTexMB = () => { let b = 0; try { for (const v of GMEM.m.values()) b += v.b; } catch (e) {} return b / 1048576; };
function budSnap() { const M = renderer.info.memory, F = BUD.f, n = Math.max(1, F.n); if (!F.n && BUD.lastSnap) return Object.assign({}, BUD.lastSnap, { progs: renderer.info.programs.length, texMB: +budTexMB().toFixed(1), tex: M.textures, geos: M.geometries });
  return BUD.lastSnap = { fps: F.n ? +(1000 / (F.ms / n)).toFixed(1) : 0, ms: +(F.ms / n).toFixed(1), cpu: +(F.cpu / n).toFixed(1), draws: Math.round(F.calls / n), drawsPk: F.pk, ktris: +(F.tris / n / 1000).toFixed(1),
    progs: renderer.info.programs.length, inPlay: typeof CPROG !== 'undefined' ? CPROG.n : (BUD.play0 ? CUPL.c - BUD.play0.c : 0), texMB: +budTexMB().toFixed(1), tex: M.textures, geos: M.geometries }; }
const budReset = () => { const F = BUD.f; F.n = F.ms = F.cpu = F.calls = F.tris = F.pk = 0; };
// ---- THE BASE: a handful of block buildings round her start (seeded), colliders in STATIC. One material (the city's painted concrete), metre UVs per face
let _budSd = 7; const budRn = () => (_budSd = (_budSd * 16807) % 2147483647) / 2147483647;
const BUDMAT = (() => { let t = null; try { t = GTEX.cem; } catch (e) {} const m = new THREE.MeshStandardMaterial({ color: 0xb8b0c4, map: t, roughness: .85, metalness: .05 }); m.name = 'budBlock'; return m; })();
function budBoxGeo(w, h, d) { const g = new THREE.BoxGeometry(w, h, d), uv = g.getAttribute('uv'), p = g.getAttribute('position'), nm = g.getAttribute('normal');
  for (let i = 0; i < uv.count; i++) { const nx = Math.abs(nm.getX(i)), ny = Math.abs(nm.getY(i)), x = p.getX(i), y = p.getY(i), z = p.getZ(i);   /* metres / 4 per face: no stretch */
    if (ny > .5) uv.setXY(i, x / 4, z / 4); else if (nx > .5) uv.setXY(i, z / 4, y / 4); else uv.setXY(i, x / 4, y / 4); } g.translate(0, h / 2, 0); return g; }
function budSpot(k) { const P = player, ring = 26 + Math.floor(k / 8) * 22, a = (k % 8) / 8 * 6.283 + Math.floor(k / 8) * .39 + .2;   /* rings of 8, 22 m apart, off her start */
  return [P0().x + Math.sin(a) * ring, P0().z + Math.cos(a) * ring]; }
const P0 = () => BUD.home || player.pos;
function budAddBuildings(n) { for (let i = 0; i < n; i++) { const k = BUD.bld.length, [x, z] = budSpot(k), w = 8 + budRn() * 8, d = 8 + budRn() * 8, h = 10 + budRn() * 30, y = groundUnder(x, z, 60);
    const B = { x, y, z, w, d, h, col: { min: new THREE.Vector3(x - w / 2, y, z - d / 2), max: new THREE.Vector3(x + w / 2, y + h, z + d / 2), surf: 'stone' } };
    if (BUD.mode === 'MESH') { B.m = new THREE.Mesh(budBoxGeo(w, h, d), BUDMAT); B.m.position.set(x, y, z); B.m.castShadow = B.m.receiveShadow = true; B.m.name = 'budBld'; scene.add(B.m); B.col.m = B.m; }
    STATIC.push(B.col); BUD.bld.push(B); } if (BUD.mode === 'INSTANCED') budInst(); }
function budInst() { if (BUD.inst) { scene.remove(BUD.inst); BUD.inst.geometry.dispose(); BUD.inst.dispose(); BUD.inst = null; } const L = BUD.bld.filter(B => !B.m); if (!L.length) return;
  const im = new THREE.InstancedMesh(budBoxGeo(1, 1, 1), BUDMAT, L.length), M = new THREE.Matrix4(); L.forEach((B, i) => { im.setMatrixAt(i, M.makeScale(B.w, B.h, B.d).setPosition(B.x, B.y, B.z)); });
  im.castShadow = im.receiveShadow = true; im.name = 'budBldI'; im.computeBoundingSphere(); scene.add(im); BUD.inst = im; }   /* (one draw; the unit box's UVs stretch -- a stress stand-in, not the look) */
function budClearBuildings(keep = 0) { while (BUD.bld.length > keep) { const B = BUD.bld.pop(); const i = STATIC.indexOf(B.col); if (i >= 0) STATIC.splice(i, 1); if (B.m) { scene.remove(B.m); B.m.geometry.dispose(); } } budInst(); }
function budMode(m) { const n = BUD.bld.length; budClearBuildings(0); BUD.mode = m; _budSd = 7; budAddBuildings(n); }
// ---- ENEMIES, per type, in steps (5 / 10 / 20 / 40): spawned on a ring 14-30 m out; counted from the game's own lists
function budCount(t) { try { if (t === 'spider') return golems.filter(G => G.alive && G.spider).length; if (t === 'flyer') return flyers.filter(F => F.alive).length; if (t === 'octo') return kasas.filter(K => K.alive !== false).length;
  if (t === 'boss') return robots.filter(R => R.alive).length; if (t === 'walker') return golems.filter(G => G.alive !== false && !G.spider && !G.flyer && !G.kasa && !G.robot && !G.wasp).length; } catch (e) {} return 0; }
function budSpawn(t, n) { for (let i = 0; i < n; i++) { const a = budRn() * 6.283, r = 14 + budRn() * 16, x = P0().x + Math.sin(a) * r, z = P0().z + Math.cos(a) * r;
  try { if (t === 'spider') { const G = addGolem(x, z, 0); if (G) { spiderSkin(G); G.hiveHome = null; } } else if (t === 'walker') addGolem(x, z, 0); else if (t === 'flyer') spawnFlyer(x, z, [x, z]); else if (t === 'octo') spawnOcto(x, z); else if (t === 'boss') spawnRobot(x, z); } catch (e) { console.warn('budget spawn', t, e); } } }
function budSetEnemies(t, n) { BUD.enOK = true; BUD.en[t] = n; budSpawn(t, Math.max(0, n - budCount(t))); }
function budKillAll() { const up = new THREE.Vector3(0, 1, 0); for (const G of golems.slice()) try { if (G.alive !== false) hurtGolem(G, 999, up, G.pos.clone()); } catch (e) {} for (const R of robots.slice()) try { if (R.alive) robotDie(R, up); } catch (e) {} BUD.en = {}; BUD.enOK = false; }
// ---- WEAPONS: hold the trigger with weapon w for s seconds, aimed down her facing (infinite ammo is not forced: a dry gun shows as 0 shots in the row)
function budFire(w, s = 2) { return new Promise(res => { const i = WEAPONS.indexOf(w); if (i < 0) return res(); BUD.fireW = { i, until: performance.now() + s * 1000, res }; }); }
function budFirePre() { const F = BUD.fireW; if (!F) return; if (performance.now() > F.until) { BUD.fireW = null; input.firing = input.aiming = false; mouse.down = false; if (F.ma !== undefined) mouse.active = F.ma; F.res(); return; }   /* held BEFORE the frame's update: the input poll can't drop it */
  HOL.on = false; try { if (typeof AMMO !== 'undefined' && WEAPONS[F.i] in AMMO) AMMO[WEAPONS[F.i]] = 999; } catch (e) {} if (wpn !== F.i) { setWeapon(F.i); player.swapTo = F.i; player.swapT = 99; } input.firing = true; input.aiming = true; if (F.ma === undefined) F.ma = mouse.active; mouse.active = true; mouse.down = true;   /* the input poll (06) rebuilds input.firing from the mouse: hold its button */
}
function budBlasts(n = 5) { return new Promise(res => { let k = 0; const f = () => { const P = player, a = P.yaw + (k - 2) * .35; try { explode(new THREE.Vector3(P.pos.x + Math.sin(a) * 12, groundUnder(P.pos.x + Math.sin(a) * 12, P.pos.z + Math.cos(a) * 12, P.pos.y + 4) + .5, P.pos.z + Math.cos(a) * 12), 2.3, 1, 0, false); } catch (e) { console.warn('budget blast', e); }
  if (++k < n) setTimeout(f, 200); else res(); }; f(); }); }
// ---- A STEP: act, settle, sample, log one row (+ the deltas vs the row before; newP = programs this step made)
const budWait = s => new Promise(r => setTimeout(r, s * 1000));
async function budStep(name, act, during, after) { if (BUD.busy) return null; BUD.busy = true; try { const p0 = renderer.info.programs.length, c0 = CUPL.c, k0 = typeof CPROG !== 'undefined' ? CPROG.n : 0, s0 = BUD.shots, t0 = Math.round(performance.now()) - 1;
    if (act) await act(); await budWait(BUD.settle); budReset(); if (during) await Promise.all([during(), budWait(BUD.sample)]); else await budWait(BUD.sample);
    const S = Object.assign(budSnap(), after ? after() : {}), prev = BUD.rows[BUD.rows.length - 1], R = Object.assign({ step: name, shots: BUD.shots - s0, newP: renderer.info.programs.length - p0, comp: (typeof CPROG !== 'undefined' ? CPROG.n : 0) - k0, compMs: typeof CPROG !== 'undefined' && CPROG.n > k0 ? +CPROG.fr.toFixed(0) : 0,
      newWho: [...new Set(CUPL.log.filter(e => e[2] === 'prog' && e[0] >= t0).map(e => e[3]).filter(Boolean))].slice(0, 6) }, S);
    if (prev) { R.dDraws = S.draws - prev.draws; R.dKtris = +(S.ktris - prev.ktris).toFixed(1); R.dTex = +(S.texMB - prev.texMB).toFixed(1); R.dGeos = S.geos - prev.geos; R.dMs = +(S.ms - prev.ms).toFixed(1); }
    BUD.rows.push(R); console.log('[budget]', JSON.stringify(R)); budChip(true); return R; } finally { BUD.busy = false; } }
const BUDSTEPS = {
  base: () => budStep('BASE (' + BUD.bld.length + ' blocks)'),
  bld10: () => budStep('BUILDINGS +10 ' + BUD.mode, () => budAddBuildings(10)),
  bldMode: () => budStep('BUILDINGS ' + (BUD.mode === 'MESH' ? 'INSTANCED' : 'MESH') + ' x' + BUD.bld.length, () => budMode(BUD.mode === 'MESH' ? 'INSTANCED' : 'MESH')),
  bldReset: () => budStep('BUILDINGS back to 6', () => { budClearBuildings(6); }),
  blasts: () => budStep('BLASTS x5 + debris', null, () => budBlasts(5)),
  rain: () => budStep('WEATHER ' + ({ CLEAR: 'RAIN', RAIN: 'STORM', STORM: 'CLEAR' })[WXC.mode], () => { const M = ['CLEAR', 'RAIN', 'STORM']; WXC.mode = M[(M.indexOf(WXC.mode) + 1) % 3]; if (WXC.mode === 'STORM') WXC.next = 1; }),
  sky: () => budStep('SKY LIFE ' + (SKYLIFE.on ? 'OFF' : 'ON'), () => { SKYLIFE.on = !SKYLIFE.on; }),
  clear: () => budStep('CLEAR (enemies dead, weather clear, sky life off)', async () => { budKillAll(); WXC.mode = 'CLEAR'; SKYLIFE.on = false; await budWait(4); budKillAll(); }),
};
for (const t in BUDE) BUDSTEPS['en_' + t] = () => { const cur = BUD.en[t] || 0, nx = BUDN.find(v => v > cur); if (!nx) return budStep(BUDE[t] + ' CLEAR', () => budKillAll()); return budStep(BUDE[t] + ' ' + nx, () => budSetEnemies(t, nx), null, () => ({ live: budCount(t) })); };
for (const w of BUDW) BUDSTEPS['fire_' + w] = () => budStep('FIRE ' + w.toUpperCase(), null, () => budFire(w, BUD.sample));
async function budRunAll() { const out = []; const go = async k => { const r = await BUDSTEPS[k](); if (r) out.push(r); };
  await go('base'); for (let i = 0; i < 3; i++) await go('bld10'); await go('bldMode'); await go('bldMode'); await go('bldReset');
  for (const t in BUDE) { for (let i = 0; i < BUDN.length; i++) await go('en_' + t); await go('clear'); }
  for (const w of BUDW) await go('fire_' + w); await go('blasts'); await go('rain'); await go('rain'); await go('rain'); await go('sky'); await go('sky'); return out; }
// ---- THE CHIP
function budChip(force) { if (!(BUD.on || BUD.chipOnly) || selecting) { if (BUD.chip) BUD.chip.style.display = 'none'; return; } let el = BUD.chip;
  if (!el) { el = BUD.chip = document.createElement('div'); el.id = 'budchip'; el.style.cssText = 'position:fixed;left:8px;top:calc(env(safe-area-inset-top,0px) + 56px);z-index:60;font:10px/1.35 ui-monospace,Menlo,monospace;color:#e8f0ff;background:rgba(8,10,20,.72);border:1px solid rgba(255,255,255,.18);border-radius:6px;padding:4px 6px;max-width:94vw;pointer-events:auto;white-space:pre';
    el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); BUD.tab = !BUD.tab; budChip(true); }); document.body.appendChild(el); }
  el.style.display = ''; const S = budSnap(), C = BUD.cap, g = (v, cap, s) => '<b style="color:' + (v <= cap ? '#7dff9a' : '#ff5a5a') + '">' + s + '</b>';
  let h = 'BUDGET ' + g(S.ms, C.ms, S.fps + ' fps ' + S.ms + ' ms') + ' cpu ' + S.cpu + '\n' + 'draws ' + g(S.draws, C.draws, S.draws + '/' + C.draws) + ' (pk ' + S.drawsPk + ') tris ' + g(S.ktris, C.ktris, S.ktris + 'k/' + C.ktris + 'k') + '\n'
    + 'programs ' + g(S.progs, C.progs, S.progs + '/' + C.progs) + ' in play ' + g(S.inPlay, C.inPlay, S.inPlay + (typeof CPROG !== 'undefined' && CPROG.n ? ' (last ' + CPROG.ms.toFixed(0) + ' ms gl / ' + CPROG.fr.toFixed(0) + ' ms frame, ' + String(CPROG.nm).slice(0, 24) + ')' : '')) + '\n'
    + 'tex ' + g(S.texMB, C.texMB, S.texMB + '/' + C.texMB + ' MB') + ' (' + S.tex + ') geos ' + g(S.geos, C.geos, S.geos + '/' + C.geos) + ' blocks ' + BUD.bld.length + (BUD.busy ? ' · MEASURING' : '') + '  [tap: table]';
  if (BUD.tab) { h += '\n<span style="color:#9ab">step                           fps     ms   draws  ktris prog +new tex MB geos</span>';
    for (const R of BUD.rows.slice(-14)) h += '\n' + (R.step.slice(0, 28).padEnd(29)) + String(R.fps).padStart(5) + String(R.ms).padStart(7) + (String(R.draws) + (R.dDraws ? (R.dDraws > 0 ? '+' : '') + R.dDraws : '')).padStart(8)
      + String(R.ktris).padStart(7) + String(R.progs).padStart(5) + (R.newP ? '<b style="color:#ff5a5a">' + ('+' + R.newP).padStart(5) + '</b>' : '    0') + String(R.texMB).padStart(7) + String(R.geos).padStart(5); }
  el.innerHTML = h; if (!force) budReset(); }
// ---- THE DRAW CENSUS: one rendered frame, every draw by its owner (the top-level object's name, else the function that added it: 00 scene.add's _by) + pass
function budCensus() { return new Promise(res => { const R = renderer, o0 = R.renderBufferDirect, r0 = R.render, by = {}, passes = []; let on = false, n = 0, nAt = 0;
  R.render = function (sc, cam) { if (on) { passes.push([(sc && (sc.name || sc.type)) + '/' + (cam && (cam.name || cam.type)) + (R.getRenderTarget() ? ' ->RT ' + (R.getRenderTarget().width + 'x' + R.getRenderTarget().height) : ' ->screen'), 0]); nAt = n; } const r = r0.apply(this, arguments); if (on && passes.length) passes[passes.length - 1][1] = n - nAt; return r; };
  R.renderBufferDirect = function (cam, sc, geo, mat, obj) { if (on) { let top = obj; for (let q = obj; q && q.parent; q = q.parent) top = q; const sh = mat && (mat.isMeshDepthMaterial || mat.isMeshDistanceMaterial) ? ' [shadow]' : '';
      const k = (top.name || (top.userData && top.userData._by) || top.type) + sh, t = geo ? (geo.index ? geo.index.count : geo.attributes.position ? geo.attributes.position.count : 0) / 3 * (obj && obj.isInstancedMesh ? obj.count : 1) : 0;
      const e = by[k] || (by[k] = { draws: 0, ktris: 0, mats: new Set() }); e.draws++; e.ktris += t / 1000; e.mats.add(mat && (mat.name || mat.type)); n++; } return o0.apply(this, arguments); };
  requestAnimationFrame(() => { on = true; requestAnimationFrame(() => { on = false; R.renderBufferDirect = o0; R.render = r0; res({ draws: n, passes, by: Object.entries(by).sort((a, b) => b[1].draws - a[1].draws).map(([k, v]) => [k, v.draws, +v.ktris.toFixed(1), [...v.mats].slice(0, 3).join(',')]) }); }); }); }); }
// ---- build + tick
function budBuild() { BUD.built = true; const P = player, [sx, sz] = BUD.site, y = groundUnder(sx, sz, 40);   /* THE VOID SITE: 4 km out, past the 700 m far plane -- the hub (built at load, not by chunks) can't draw */
  P.pos.set(sx, y + .1, sz); P.vel.set(0, 0, 0); P.safe = P.pos.clone(); P.grounded = true; BUD.home = P.pos.clone(); _budSd = 7; budAddBuildings(6);
  try { for (const S of WSH.list) S.group.visible = false; } catch (e) {} }
update = (up => function (dt) { if (BUD.on) try { budFirePre(); } catch (e) {} const r = up.apply(this, arguments); try { if (BUD.on && !BUD.built && model && !selecting) budBuild();
    if (BUD.on && !BUD.play0 && BUD.built && !(typeof WARMUP !== 'undefined' && WARMUP.hold) && !selecting) { BUD.play0 = { c: CUPL.c, t: performance.now() }; BUD.cSeen = CUPL.c; }
    if (BUD.on && BUD.built && BUD.home && Math.hypot(player.pos.x - BUD.home.x, player.pos.z - BUD.home.z) > 900) { player.pos.copy(BUD.home); player.vel.set(0, 0, 0); player.safe = BUD.home.clone(); }   /* a rescue to the city spawn: back to the site */
    if (BUD.on && BUD.built && !BUD.enOK) { BUD.kt = (BUD.kt || 0) + dt; if (BUD.kt > 1) { BUD.kt = 0; if (golems.some(G => G.alive !== false) || robots.some(R => R.alive)) budKillAll(); } }   /* no enemies unless a stress step asked (the octo's fixed homes, the far boss) */
    if (BUD.chipOnly && !BUD.play0 && !(typeof WARMUP !== 'undefined' && WARMUP.hold) && !selecting) { BUD.play0 = { c: CUPL.c, t: performance.now() }; BUD.cSeen = CUPL.c; }
    if ((BUD.on && BUD.built) || BUD.chipOnly) { BUD.ct = (BUD.ct || 0) + dt; if (BUD.ct > .5) { BUD.ct = 0; budChip(BUD.busy); } } } catch (e) { if (!BUD.err) { BUD.err = String(e && e.message || e); console.warn('budget', e); } } return r; })(update);
setTimeout(() => { if (window.JAX) window.JAX.budget = { BUD, steps: BUDSTEPS, run: k => BUDSTEPS[k](), runAll: budRunAll, rows: () => BUD.rows, snap: budSnap, census: budCensus, chip: () => budChip(true) };
  if (!BUD.on || typeof perfRow !== 'function') return;
  const btn = (lab, fn) => { const b = document.createElement('button'), l = () => b.textContent = typeof lab === 'function' ? lab() : lab; l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); Promise.resolve(fn()).then(l, l); l(); }); perfRow('PERFORMANCE', b); return l; };
  btn('BUDGET: MEASURE THE BASE (a row)', BUDSTEPS.base); btn(() => 'BUDGET: BUILDINGS +10 (' + BUD.bld.length + ' now, ' + BUD.mode + ')', BUDSTEPS.bld10);
  btn(() => 'BUDGET: BUILDINGS ' + BUD.mode + ' (tap = ' + (BUD.mode === 'MESH' ? 'INSTANCED: one draw' : 'MESH: a draw each') + ')', BUDSTEPS.bldMode); btn('BUDGET: BUILDINGS BACK TO 6', BUDSTEPS.bldReset);
  for (const t in BUDE) btn(() => { const cur = BUD.en[t] || 0, nx = BUDN.find(v => v > cur); return 'BUDGET: ' + BUDE[t] + ' ' + cur + ' -> ' + (nx || 'CLEAR'); }, BUDSTEPS['en_' + t]);
  btn(() => 'BUDGET: FIRE ' + BUDW[BUD.wi].toUpperCase() + ' 2 s (then next weapon)', () => { const w = BUDW[BUD.wi]; BUD.wi = (BUD.wi + 1) % BUDW.length; return BUDSTEPS['fire_' + w](); });
  btn('BUDGET: BLASTS x5 + DEBRIS', BUDSTEPS.blasts); btn(() => 'BUDGET: WEATHER ' + WXC.mode + ' (tap = next)', BUDSTEPS.rain); btn(() => 'BUDGET: SKY LIFE ' + (SKYLIFE.on ? 'ON' : 'OFF'), BUDSTEPS.sky);
  btn('BUDGET: CLEAR (enemies, weather, sky life)', BUDSTEPS.clear); btn(() => 'BUDGET: RUN ALL STEPS (~' + Math.round((14 + 4 * 5 + 5 + 14 + 6) * (BUD.settle + BUD.sample + .3) / 60) + ' min)' + (BUD.busy ? ' · RUNNING' : ''), budRunAll); }, 0);
