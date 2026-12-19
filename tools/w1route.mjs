// tools/w1route.mjs -- `node tools/w1route.mjs [outdir]`: WORLD 1, SECTOR 01 -- THE WHOLE LOOP, headless (?sb=world1, swiftshader, a 390 x 844 phone at 2x).
// Drives her through every beat and times each one; watches for FALLS (below the slab when nothing should drop her), STUCK (the stick held, < .5 m/s on
// the ground for > 1.5 s), TELEPORTS (> 6 m in one frame outside a launcher flight); samples the scene pass's draws / tris + the live programs at each beat;
// takes the frames. What is REALLY played vs SCRIPTED (each leg says which in its row):
//   played: the drop-in, pad -> bridge gap (a running jump) -> the 9 m wall (a wall run) -> the crossroads, every launcher flight (fired by standing on its
//           deck, except where noted), the walk from the tower door to the slab's edge, the jetpack hop onto the exit pad, the exit lift.
//   scripted: the KILLS (the test kills each wave: no aiming), her health held full, the walks ON the cube and the sphere (their nodes lit by the pieces'
//           own light calls; the time is estimated from the surface path at her run speed), the cube / sphere launchers fired by lchFire from where she
//           stands, the drop from the tower roof (she is put at the door; the 60 m drop is timed separately by walking off the roof).
// Writes <outdir>/w1route.json + PNG frames (default images/world1/route/).
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { join, dirname } from 'path'; import { fileURLToPath } from 'url'; import { mkdirSync, writeFileSync } from 'fs';
const require = createRequire(import.meta.url); const pw = require('playwright');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), OUT = process.argv[2] || join(ROOT, 'images/world1/route'), PORT = 7400 + Math.floor(Math.random() * 90), W = ms => new Promise(r => setTimeout(r, ms));
mkdirSync(OUT, { recursive: true });
const srv = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: ROOT, stdio: 'ignore' });
const LIB = `(() => { JAX.dt = 1 / 30; const S = W1.inst, O = S.O, P = player;
  const r0 = renderer.render.bind(renderer); window.__dr = { calls: 0, tris: 0 }; renderer.render = function (sc, cam) { const o = r0(sc, cam); if (sc === scene) { __dr.calls = renderer.info.render.calls; __dr.tris = renderer.info.render.triangles; } return o; };
  const fr = () => new Promise(res => requestAnimationFrame(() => res())); window.__fr = async n => { for (let i = 0; i < n; i++) await fr(); };
  const wp = (x, z) => secTf(S, x, z), loc = () => [+(P.pos.x - O[0]).toFixed(1), +(P.pos.y - O[1]).toFixed(1), +(P.pos.z - O[2]).toFixed(1)];
  const R = window.__R = { legs: [], events: [], perf: {}, fall: [], stuck: [], tele: [], hpMin: 10, t0: clock };
  for (const n of ['coreOpen', 'padLive', 'nodeLit']) secListen(S, n, d => R.events.push([n, d.id || '', +(clock - R.t0).toFixed(1)]));
  secOn(S, null, d => R.events.push(['beat', d.id, +(clock - R.t0).toFixed(1)]));
  let last = P.pos.clone(), stuckT = 0;
  window.__watch = (want) => { const flying = typeof LCH !== 'undefined' && LCH.F && LCH.F.ph === 'fly', w = lchWorldPos(P, new THREE.Vector3());
    if (!flying && w.distanceTo(last) > 6 && !window.__tpOK) R.tele.push([loc(), +(clock - R.t0).toFixed(1)]); last.copy(w); window.__tpOK = false;
    if (GF.kind === 'flat' && !flying && w.y < O[1] - 2) R.fall.push([loc(), +(clock - R.t0).toFixed(1)]);
    const v = Math.hypot(P.vel.x, P.vel.z); if (want && P.grounded && v < .5 && !flying) { stuckT += 1 / 30; if (stuckT > 1.5) { R.stuck.push([loc(), +(clock - R.t0).toFixed(1)]); stuckT = -3; } } else if (stuckT > 0) stuckT = 0;
    P.hp = HP.max; };
  window.__put = (x, z, yaw, y) => { const [X, Z] = wp(x, z); P.pos.set(X, O[1] + (y ?? 0) + .05, Z); P.vel.set(0, 0, 0); P.yaw = camYaw = yaw || 0; P.grounded = true; window.__tpOK = true; };
  /* drive along sector waypoints, the stick full forward, facing the next point; jumps(f, loc) -> true = jump this frame */
  window.__drive = async (pts, o = {}) => { let k = 0, f = 0; const max = o.max || 30 * 60; window.__spr = !!o.sprint;
    for (; f < max && k < pts.length; f++) { const [X, Z] = wp(pts[k][0], pts[k][1]), dx = X - P.pos.x, dz = Z - P.pos.z; if (Math.hypot(dx, dz) < (o.reach || 1.6)) { k++; continue; }
      P.yaw = camYaw = Math.atan2(dx, dz); keys.KeyW = true; if (o.jump && o.jump(f, loc())) { input.jump = true; input.jumpSide = 'K'; }
      await fr(); __watch(true); if (o.until && o.until()) break; }
    keys.KeyW = false; window.__spr = false; return { f, done: k >= pts.length, end: loc() }; };
  window.__flight = async (max = 30 * 14) => { let f = 0; while (f < max && !(LCH.F && LCH.F.ph === 'fly')) { await fr(); __watch(false); f++; } const t0 = f; while (f < max && LCH.F && LCH.F.ph === 'fly') { await fr(); __watch(false); f++; }
    let g = 0; while (g < 90 && !P.grounded) { await fr(); __watch(false); g++; } return { fired: f > t0 || !!LCH.last, flightS: +((f - t0) / 30).toFixed(1), landS: +(g / 30).toFixed(1), last: LCH.last, own: GF.orb ? GF.orb.own : null, end: loc(), kind: GF.kind }; };
  window.__perf = k => { R.perf[k] = { draws: __dr.calls, tris: __dr.tris, programs: renderer.info.programs ? renderer.info.programs.length : null, at: loc() }; };
  window.__leg = (name, o) => { R.legs.push(Object.assign({ name, t: +(clock - R.t0).toFixed(1) }, o)); };
  if (!window.__sprP) { const _sh = sprintHeld; sprintHeld = (Q, w) => window.__spr ? (Q.grounded && w.length() > .3) : _sh(Q, w); window.__sprP = 1; }
  return { pieces: S.P.log, segErr: S.P.segErr, orb: GF.orb ? GF.orb.bodies.length : 0, cost: { core: W1K.stat(), pads: S.P.pads ? w1pCost(S.P.pads) : null, cube: S.P.cube ? { draws: S.P.cube.draws, tris: S.P.cube.tris } : null, sphere: S.P.sphere ? S.P.sphere.stat : null, sectorMeshes: S.cells.length } }; })()`;
(async () => { await W(800); const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const OUTJ = { errors: [] };
  try { const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }), p = await c.newPage();
    p.on('pageerror', e => OUTJ.errors.push(e.message.slice(0, 160))); p.on('console', m => { if (m.type() === 'warning' && /world1|w1|piece/i.test(m.text())) OUTJ.errors.push('warn: ' + m.text().slice(0, 160)); });
    await c.addInitScript(() => { try { localStorage.setItem('jax.fpschip', '0'); localStorage.setItem('jax.spkc', '0'); } catch (e) {} });
    await p.route(/src\/12r_court\.js/, async r => { const res = await r.fetch(), t = await res.text(); await r.fulfill({ response: res, body: t + '\n;window.__ev = s => eval(s);\n' }); });
    await p.goto(`http://localhost:${PORT}/index.html?sb=world1&go=1&noacct`); const t0 = Date.now();
    for (let i = 0; i < 600; i++) { if (await p.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && window.__ev && JAX.w1 && JAX.w1.inst && JAX.w1.inst.P)).catch(() => false)) break; await W(1000); }
    OUTJ.boot = Math.round((Date.now() - t0) / 1000);
    const ev = s => p.evaluate(s => Promise.resolve(window.__ev(s)).then(v => JSON.stringify(v ?? null)), s).then(JSON.parse);
    const shot = async n => { await p.screenshot({ path: join(OUT, n + '.png') }); (OUTJ.frames = OUTJ.frames || []).push(n); try { OUTJ.R = await ev('__R'); writeFileSync(join(OUT, 'w1route.json'), JSON.stringify(OUTJ, null, 1)); } catch (e) {} };
    OUTJ.setup = await ev(LIB);
    /* BEAT 0: the drop-in */
    OUTJ.b0 = await ev(`(async () => { let i = 0; for (; i < 30 * 30; i++) { await __fr(1); __watch(false); if (player.grounded && !CONSD.ph && i > 10) break; } __perf('pad'); __leg('0 drop-in (played)', { s: +(i / 30).toFixed(1), end: [+(player.pos.x - W1.inst.O[0]).toFixed(1), +(player.pos.y - W1.inst.O[1]).toFixed(1), +(player.pos.z - W1.inst.O[2]).toFixed(1)] }); return i; })()`);
    await ev('__fr(20)'); await shot('b0_pad');
    /* AERIAL like his concept: from the south-west, high, the slab with the cube (left), the sphere (top), the tower (centre), the exit (right) */
    await ev(`(async () => { const O = W1.inst.O; W1.cullOn = false; W1.fogFar = 2600; W1.fogNear = 1100; camera.far = 2600; camera.updateProjectionMatrix();
      const keep = new Set([W1.inst.group, W1.inst.P.pads && W1.inst.P.pads.root, W1.inst.P.cube && W1.inst.P.cube.g, W1.inst.P.sphere && W1.inst.P.sphere.g, W1.inst.P.core && W1.inst.P.core.root, model].filter(Boolean)); window.__hid = [];
      for (const c of scene.children) if (c.visible && !c.isLight && !keep.has(c) && !(c.name || '').startsWith('w1')) { c.visible = false; __hid.push(c); }   /* the AERIAL only: the sector + its pieces against the sky (the game's sky dressing / ships / squids follow the camera and fill a debug view) */
      SKYLIFE.on = false; JAX.camHook = cam => { cam.position.set(O[0] + 60, O[1] + 300, O[2] - 640); cam.lookAt(O[0] + 15, O[1] + 45, O[2] + 40); }; await __fr(20); return 1; })()`); await shot('aerial_concept'); OUTJ.perf_aerial = await ev('({ draws: __dr.calls, tris: __dr.tris })');
    await ev(`(async () => { JAX.camHook = null; for (const c of (window.__hid || [])) c.visible = true; SKYLIFE.on = true; W1.cullOn = true; W1.fogFar = 560; W1.fogNear = 140; camera.far = 700; camera.updateProjectionMatrix(); await __fr(5); return 1; })()`);
    /* BEAT 1: the calm street -- the bridge gap (a running jump), the 9 m wall (a wall run), to the crossroads' trigger */
    OUTJ.b1 = await ev(`(async () => { const r = await __drive([[-114, -262], [-114, -184], [-114, -123]], { jump: (f, l) => (l[2] > -253.6 && l[2] < -253 && l[1] < .3) || (l[2] > -182.9 && l[2] < -182.3 && l[1] < .3), max: 30 * 45 });
      __leg('1 calm street (played)', r); return r; })()`); await shot('b1_street_end');
    /* BEAT 2: the first fight (spawn on the trigger; the kills SCRIPTED) */
    OUTJ.b2 = await ev(`(async () => { const E = W1.inst.enc.find(E => E.id.endsWith('fight1')); let i = 0; for (; i < 30 * 8 && E.mine.length < 6; i++) { await __fr(1); __watch(false); }
      await __fr(30); __perf('fight1'); const sp = +(i / 30).toFixed(1); return { spawned: E.mine.length, sp }; })()`); await shot('b2_fight');
    OUTJ.b2k = await ev(`(async () => { const E = W1.inst.enc.find(E => E.id.endsWith('fight1')); let i = 0; for (; i < 30 * 20 && E.st !== 'CLEARED'; i++) { for (const G of E.mine) if (G.alive) try { hurtGolem(G, 999, new THREE.Vector3(0, 0, 1), G.pos.clone()); } catch (e) {} await __fr(1); __watch(false); }
      __leg('2 fight1 (spawn played, kills scripted)', { st: E.st, s: +(i / 30).toFixed(1) }); await __fr(45); return E.st; })()`); await shot('b2_cleared');
    /* BEAT 3 (placeholder): the street to the base launcher west of the tower -> the roof; then onto the tower-top launcher -> INTO the cube */
    OUTJ.b3 = await ev(`(async () => { const r = await __drive([[-114, -60], [-114, 0], [-30, 0]], { max: 30 * 40, until: () => LCH.F && LCH.F.ph === 'fly' }); const f = await __flight(); __leg('3a street -> base launcher -> roof (played; the launcher is beat 3s PLACEHOLDER for the ledge climb)', { walk: r, flight: f }); __perf('tower_top'); return { r, f }; })()`);
    await shot('b3_tower_top');
    OUTJ.b3b = await ev(`(async () => { const L = W1.inst.P.pads.launchers.find(L => L.id.endsWith(':tower')), S = W1.inst; if (!L) return 'no tower launcher'; const tgt = L.p.clone().sub(new THREE.Vector3(...S.O));
      const r = await __drive([[tgt.x, tgt.z]], { max: 30 * 15, reach: .6, until: () => LCH.F && LCH.F.ph === 'fly' }); await __fr(8); const shotF = !!(LCH.F && LCH.F.ph === 'fly'); return { r, flying: shotF }; })()`);
    await ev('__fr(25)'); await shot('b3_flight_to_cube');
    OUTJ.b3c = await ev(`(async () => { const f = await __flight(); __leg('3b tower top -> INTO the cube (played)', { flight: f }); __perf('cube'); return f; })()`); await ev('__fr(20)'); await shot('b4_on_cube');
    /* BEAT 4a: the CUBE's node (the walk SCRIPTED: est. from the surface path) -> its top launcher -> INTO the sphere */
    OUTJ.b4 = await ev(`(async () => { const S = W1.inst, cu = S.P.cube; const est = +((cu.h * 2 * 1.5) / 6.8).toFixed(1); w1CubeLight(cu, 'touch'); await __fr(20);
      const L = S.P.pads.launchers.find(L => L.id.endsWith(':cube')); if (L) lchFire(L, player); const f = await __flight(30 * 18); __leg('4a cube node (walk SCRIPTED, est ' + est + ' s) -> cube launcher (fired by the test) -> INTO the sphere', { estWalkS: est, flight: f }); const onS = GF.orb && GF.orb.own === S.P.sphere.orbI && GF.kind !== 'flat'; if (!onS) { __R.legs.push({ name: 'FAIL: cube -> sphere -- not held by the sphere after the flight (own ' + (GF.orb && GF.orb.own) + '); the test puts her on the sphere to go on (a flagged teleport)' });
        try { if (GF.kind !== 'flat') orbFlat(true); const sp = S.P.sphere, p = sp.landP.clone().addScaledVector(sp.land, 1.5); player.pos.copy(p); player.vel.set(0, 0, 0); window.__tpOK = true; await __fr(45); } catch (e) {} }
      f.onSphere = onS; f.onSphereAfterPut = GF.orb && GF.orb.own === S.P.sphere.orbI; __perf('sphere'); return f; })()`);
    await ev('__fr(20)'); await shot('b4_on_sphere');
    /* BEAT 4b: the SPHERE's node (SCRIPTED: half way round) -> the return launcher -> the tower roof; the core opens (2/2) */
    OUTJ.b4b = await ev(`(async () => { const S = W1.inst, sp = S.P.sphere; const est = +((Math.PI * sp.R) / 6.8).toFixed(1); w1sLight(sp); await __fr(20);
      const L = S.P.pads.launchers.find(L => L.id.endsWith(':sphere')); if (L) lchFire(L, player); const f = await __flight(30 * 18); let i = 0; while (i < 30 * 8 && !S.done.has('core')) { await __fr(1); __watch(false); i++; }
      const roof = Math.abs(player.pos.y - S.O[1] - 60) < 2; __leg('4b sphere node (walk SCRIPTED, est ' + est + ' s) -> return launcher (fired by the test) -> the tower roof; the core opens', { estWalkS: est, flight: f, onRoof: roof, coreAfterS: +(i / 30).toFixed(1), core: S.done.has('core') });
      if (!roof) { __R.legs.push({ name: 'FAIL: sphere -> tower roof -- she is not on the roof after the return flight (' + f.last.why + '); the test puts her on the roof to go on (a flagged teleport)' }); try { if (GF.kind !== 'flat') orbFlat(true); } catch (e) {} { const Lb = S.P.pads.launchers.find(L => L.id.endsWith(':base')), t = Lb.to.p; player.pos.set(t.x, t.y + .3, t.z); player.vel.set(0, 0, 0); player.grounded = false; window.__tpOK = true; } await __fr(30); } return f; })()`);
    await ev('__fr(30)'); await shot('b4_core_open');
    /* the 60 m DROP off the tower roof (played: walk off its south edge), then into the base room: the HIVE fight (kills SCRIPTED) */
    OUTJ.drop = await ev(`(async () => { const hp0 = player.hp, y0 = player.pos.y - W1.inst.O[1], t0 = clock; const r = await __drive([[0, -40]], { max: 30 * 12, until: () => player.grounded && player.pos.y - W1.inst.O[1] < 1 && Math.abs(player.pos.z - W1.inst.O[2]) > 16 }); await __fr(20); __leg('the 60 m drop off the tower roof (played: walk off the south edge)', { fromY: +y0.toFixed(1), s: +(clock - t0).toFixed(1), landedY: +(player.pos.y - W1.inst.O[1]).toFixed(1), fall: __R.fall.length }); return { r, end: [+(player.pos.x - W1.inst.O[0]).toFixed(1), +(player.pos.y - W1.inst.O[1]).toFixed(1), +(player.pos.z - W1.inst.O[2]).toFixed(1)] }; })()`);
    OUTJ.b5 = await ev(`(async () => { const S = W1.inst, C = S.P.core, E = S.enc.find(E => E.id.endsWith(':hive')), d = C.doorAt.clone().sub(new THREE.Vector3(...S.O)), h = C.hiveAt.clone().sub(new THREE.Vector3(...S.O));
      const r = await __drive([[d.x, d.z - 6], [d.x, d.z], [h.x, h.z]], { max: 30 * 25 }); let i = 0; while (i < 30 * 6 && E.mine.length < 1) { await __fr(1); i++; } await __fr(40); __perf('hive'); return { walk: r, st: E.st, mine: E.mine.length }; })()`);
    await shot('b5_hive');
    OUTJ.b5k = await ev(`(async () => { const E = W1.inst.enc.find(E => E.id.endsWith(':hive')); let i = 0; for (; i < 30 * 40 && E.st !== 'CLEARED'; i++) { for (const G of E.mine) if (G.alive) try { hurtGolem(G, 999, new THREE.Vector3(0, 0, 1), G.pos.clone()); } catch (e) {} await __fr(1); __watch(false); }
      __leg('5 hive fight in the base room (walk in played, kills scripted)', { st: E.st, s: +(i / 30).toFixed(1), waves: E.waves.length }); await __fr(30); return E.st; })()`);
    /* the walk to the EXIT: out of the door, across the blocks to the north-east edge, the jetpack hop over the 30 m gap, onto the live pad's lift */
    OUTJ.b6 = await ev(`(async () => { const S = W1.inst, C = S.P.core, d = C.doorAt.clone().sub(new THREE.Vector3(...S.O)); const r = await __drive([[d.x, d.z - 8], [150, -20], [215, 236]], { max: 30 * 90, sprint: true });
      /* the jetpack hop: a jump + the tank, the stick on, north */
      player.yaw = camYaw = 0; input.jump = true; input.jumpSide = 'K'; await __fr(3); JET.fuel = JET.max; let f = 0; for (; f < 30 * 12; f++) { keys.KeyW = true; keys.Space = player.pos.z - S.O[2] < 277; await __fr(1); __watch(true); if (f > 20 && player.grounded) break; } keys.Space = false; keys.KeyW = false;
      const onPad = Math.hypot(player.pos.x - S.O[0] - 215, player.pos.z - S.O[2] - 285) < 15 && Math.abs(player.pos.y - S.O[1]) < 2;
      __leg('6 walk tower -> NE edge (played, sprint) + the jetpack hop onto the exit pad (played)', { walk: r, hopS: +(f / 30).toFixed(1), onPad, end: [+(player.pos.x - S.O[0]).toFixed(1), +(player.pos.y - S.O[1]).toFixed(1), +(player.pos.z - S.O[2]).toFixed(1)] }); __perf('exit_pad'); return onPad; })()`);
    await shot('b6_exit_pad');
    OUTJ.b7 = await ev(`(async () => { const S = W1.inst, live = S.P.pads.exit.live; const r = await __drive([[215, 285]], { max: 30 * 10, reach: .5, until: () => LCH.F && LCH.F.ph === 'fly' }); await __fr(60); return { live, r }; })()`); await shot('b7_exit_lift');
    OUTJ.b7b = await ev(`(async () => { const f = await __flight(30 * 16); __leg('7 the exit lift -> Sector 02 stand-in deck (played)', { flight: f }); await __fr(20); return f; })()`); await shot('b7_sector02');
    OUTJ.R = await ev('__R'); OUTJ.err = await ev('W1.err');
  } finally { await b.close(); srv.kill(); writeFileSync(join(OUT, 'w1route.json'), JSON.stringify(OUTJ, null, 1)); console.log(JSON.stringify({ legs: OUTJ.R && OUTJ.R.legs, events: OUTJ.R && OUTJ.R.events, perf: OUTJ.R && OUTJ.R.perf, errors: OUTJ.errors, setup: OUTJ.setup }, null, 0)); } })().catch(e => { console.error('w1route:', e.message); srv.kill(); process.exit(1); });
