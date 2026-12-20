// tools/w1proproute.mjs -- `node tools/w1proproute.mjs [outdir]`: WORLD 1 PROPELLER, the FULL ROUTE driven by INPUT (?sb=world1&w1layout=PROP, 390 x 844 at 2x).
// Every leg is played with the game's own inputs: W held + her heading (P.yaw / camYaw) steered toward the next waypoint IN HER OWN GRAVITY FRAME (the target
// and her position both taken into the frame of the body that owns her, so the same steering works on a top, a wall, an underside, the hub cube); jumps / the
// double jump / the SLAM are input.jump / input.slam; the grenade is the G key. SCRIPTED (flagged in every leg): the KILLS (hurtGolem on the spawned enemies --
// aiming is not driven), and anything a leg could not do by input (then the test PUTS her at the next leg's start: a flagged teleport, the leg reads FAIL).
// Writes <outdir>/w1proproute.json + frames (default images/world1/prop/route/).
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { join, dirname } from 'path'; import { fileURLToPath } from 'url'; import { mkdirSync, writeFileSync } from 'fs';
const require = createRequire(import.meta.url); const pw = require('playwright');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), OUT = process.argv[2] || join(ROOT, 'images/world1/prop/route'), PORT = 7500 + Math.floor(Math.random() * 90), W = ms => new Promise(r => setTimeout(r, ms));
mkdirSync(OUT, { recursive: true });
const srv = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: ROOT, stdio: 'ignore' });
const LIB = `(() => { JAX.dt = 1 / 30; const S = W1.inst, P = player, O = S.O, V = S.T.prop;
  const r0 = renderer.render.bind(renderer); window.__dr = {}; renderer.render = function (sc, cam) { const o = r0(sc, cam); if (sc === scene) { __dr.calls = renderer.info.render.calls; __dr.tris = renderer.info.render.triangles; } return o; };
  const fr = () => new Promise(r => requestAnimationFrame(() => r())); window.__fr = async n => { for (let i = 0; i < n; i++) await fr(); };
  const wv = a => new THREE.Vector3(O[0] + a[0], O[1] + a[1], O[2] + a[2]);
  window.__loc = () => [+(P.pos.x - O[0]).toFixed(1), +(P.pos.y - O[1]).toFixed(1), +(P.pos.z - O[2]).toFixed(1)];
  window.__up = () => { const u = new THREE.Vector3(0, 1, 0).applyQuaternion(GF.Qd); return [+u.x.toFixed(2), +u.y.toFixed(2), +u.z.toFixed(2)]; };
  window.__own = () => { const o = GF.orb && GF.orb.own; if (o === 'world' || o == null) return 'world'; const B = GF.orb.bodies[o]; return B.arm || (S.P.cube && B === S.P.cube.body ? 'HUB' : S.P.sphere && B === S.P.sphere.body ? 'SPHERE' : 'body' + o); };
  const R = window.__R = { legs: [], tele: [], hpMin: 99, t0: clock };
  window.__leg = (name, o) => { const r = Object.assign({ name, t: +(clock - R.t0).toFixed(1), at: __loc(), own: __own() }, o); R.legs.push(r); return r; };
  window.__putS = (a, yaw) => { try { if (GF.orb && GF.kind !== 'flat') { if (GF.orb.own !== 'world') orbTake('world', P); orbFlat(true); } } catch (e) {} P.pos.copy(wv(a)); P.pos.y += .05; P.vel.set(0, 0, 0); P.yaw = camYaw = yaw || 0; P.grounded = true; R.tele.push([a, +(clock - R.t0).toFixed(1)]); };
  window.__putB = (a, arm, yaw) => { __putS(a, yaw); const v = arm && S.vox.byArm[arm]; if (v) orbTake(v.k, P); };
  const _a = new THREE.Vector3(), _b = new THREE.Vector3();
  const heading = T => { if (GF.kind === 'flat') return Math.atan2(T.x - P.pos.x, T.z - P.pos.z); gfL(T, _a); gfL(P.pos, _b); return Math.atan2(_a.x - _b.x, _a.z - _b.z); };
  /* DRIVE through waypoints [x, y, z] (sector frame); o.r arrival radius, o.max frames, per point { jump: 'jump' | 'double' | 'slam', jr } in pt[3] */
  window.__drive = async (pts, o = {}) => { let k = 0, f = 0, jf = -99, jk = 0, best = 1e9, bestF = 0; const max = o.max || 30 * 40, tr = [];
    while (k < pts.length && f < max) { const p = pts[k], T = wv(p), opt = p[3] || {}, d = P.pos.distanceTo(T);
      if (d < (opt.r || o.r || 2.5)) { k++; best = 1e9; bestF = f; jk = 0; continue; }
      if (d < best - .5) { best = d; bestF = f; } if (f - bestF > 30 * (o.stuck || 6)) break;
      const y = heading(T); P.yaw = camYaw = y; keys.KeyW = !opt.stand;
      if (opt.jump && jk === 0 && d < (opt.jr || 6) && P.grounded) { input.jump = true; input.jumpSide = 'K'; jk = 1; jf = f; }
      if (jk === 1 && (opt.jump === 'double' || opt.jump === 'slam') && f === jf + 10) { input.jump = true; input.jumpSide = 'K'; jk = 2; }
      if (jk === 2 && opt.jump === 'slam' && f === jf + 18) { input.slam = true; jk = 3; }
      if (f % 20 === 0) tr.push([f, __own(), __loc(), __up()]); window.__spr = !!o.sprint; await fr(); f++; if (LCH.F) { keys.KeyW = false; return { done: false, launched: true, k, f, end: __loc(), own: __own() }; } R.hpMin = Math.min(R.hpMin, P.hp ?? 99);
      if (W1.die) { keys.KeyW = false; return { done: false, died: true, k, f, tr: tr.slice(-10), dieAt: __loc() }; } }
    keys.KeyW = false; window.__spr = false; return { done: k >= pts.length, k, n: pts.length, f, s: +(f / 30).toFixed(1), end: __loc(), own: __own(), tr: tr.slice(-12) }; };
  if (!window.__sprP) { const _sh = sprintHeld; sprintHeld = (Q, w) => window.__spr ? (Q.grounded && w.length() > .3) : _sh(Q, w); window.__sprP = 1; }
  window.__flight = async (max = 30 * 16) => { let f = 0; keys.KeyW = false; while (f < max && !LCH.F) { await fr(); f++; } const t0 = f; while (f < max && LCH.F) { await fr(); f++; } let g = 0; while (g < 90 && !P.grounded) { await fr(); g++; }
    return { fired: f > t0, flightS: +((f - t0) / 30).toFixed(1), at: __loc(), own: __own(), grounded: P.grounded }; };
  window.__kill = async (id, max = 30 * 25) => { const E = S.enc.find(E => E.id.endsWith(id)); if (!E) return { none: 1 }; let f = 0, spawned = 0; for (; f < max && E.st !== 'CLEARED'; f++) { for (const G of E.mine) if (G.alive) { spawned = Math.max(spawned, E.mine.length); try { hurtGolem(G, 9999, new THREE.Vector3(0, 1, 0), G.pos ? G.pos.clone() : P.pos.clone()); } catch (e) {} } await fr(); }
    return { st: E.st, armedBy: E.trig, s: +(f / 30).toFixed(1), spawned }; };
  window.__perf = () => ({ draws: __dr.calls, tris: __dr.tris });
  return { err: W1.err, pieces: S.P.log, layout: W1.layout }; })()`;
(async () => { await W(800); const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const OUTJ = { errors: [] };
  try { const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }), p = await c.newPage();
    p.on('pageerror', e => OUTJ.errors.push(e.message.slice(0, 200)));
    await c.addInitScript(() => { try { localStorage.setItem('jax.fpschip', '0'); localStorage.setItem('jax.spkc', '0'); localStorage.setItem('jax.w1story', 'OFF'); } catch (e) {} });
    await p.route(/src\/12r_court\.js/, async r => { const res = await r.fetch(), t = await res.text(); await r.fulfill({ response: res, body: t + '\n;window.__ev = s => eval(s);\n' }); });
    await p.goto(`http://localhost:${PORT}/index.html?sb=world1&w1layout=PROP&go=1&noacct`);
    for (let i = 0; i < 600; i++) { if (await p.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && window.__ev && JAX.w1 && JAX.w1.inst && JAX.w1.inst.prop)).catch(() => false)) break; await W(1000); }
    const ev = s => p.evaluate(s => Promise.resolve(window.__ev(s)).then(v => JSON.stringify(v ?? null)), s).then(JSON.parse);
    const hud = on => p.evaluate(on => { for (const e of document.querySelectorAll('body > div, body > button, body > img, body > svg, body > span')) e.style.visibility = on ? '' : 'hidden'; }, on);
    const shot = async n => { await hud(false); await p.screenshot({ path: join(OUT, n + '.png') }); await hud(true); (OUTJ.frames = OUTJ.frames || []).push(n); };
    const ONLY = process.argv[3] ? new Set(process.argv[3].split(',').map(Number)) : null, STARTS = {
      1: '(__putS([18, 60, -110], 0), 1)', 3: '(secBeat(W1.inst, "fight1"), __putS([18, 60, -70], 0), 1)', 4: '(secBeat(W1.inst, "fight1"), W1.inst.prop.seal && explode(W1.inst.prop.sealC.clone(), 3), __putS([18, 60, -66], 0), 1)',
      5: '(__putS([18, 60, -40], 0), 1)', 6: '(__putB([0, 84, 0], null, 0), orbTake(W1.inst.P.cube.orbI, player), 1)', 7: '(__putS([-24.6, 60, -10], -Math.PI / 2), orbTake(W1.inst.P.cube.orbI, player), 1)',
      8: '(__putB([-70, 60, -21.05], "green", 0), 1)', 9: '(__putB([-80, 60, -14.95], "green", 0), 1)', 10: '(__putB([-86, 46, -14.95], "green", 0), 1)', 11: '(__putB([-50, 60, -21.05], "green", 0), 1)',
      12: '(__putB([-21.05, 60, 50], "orange", 0), 1)', 15: '(__putB([-14.95, 60, 42], "orange", 0), 1)', 16: '(__putB([40, 60, 18], "yellow", 0), 1)', 17: '(secBeat(W1.inst, "yellow"), __putB([60, 60, 0], "yellow", 0), 1)',
      19: '(__putB([40, 60, 18], "yellow", 0), 1)', 20: '(__putS([0, 200, -36], Math.PI), 1)', 21: '(__putS([0, 200, -80], Math.PI), 1)' };
    let legN = 0;
    const leg = async (name, js, put) => { legN++; if (ONLY && !ONLY.has(legN)) return null; if (ONLY && STARTS[legN]) { await ev(STARTS[legN]); await ev('__fr(20)'); }
      let r; try { r = await ev(js); } catch (e) { r = { error: String(e.message).slice(0, 200) }; } const ok = !!(r && (r.ok ?? r.done));
      OUTJ.legs = OUTJ.legs || []; OUTJ.legs.push(Object.assign({ leg: name, ok }, r)); if (!ok && put) await ev(put); return r; };
    OUTJ.setup = await ev(LIB);
    await ev('(async () => { W1.inst && w1Place(player, false); await __fr(20); return 1; })()');
    /* PURPLE */
    await leg('1 pad -> fight1 (run)', `(async () => { const d = await __drive([[18, 60, -80]], { r: 3 }); return Object.assign(d, { ok: d.done }); })()`, `(__putS([18, 60, -80], 0), 1)`);
    await leg('2 fight1 (spawn by walking in; KILLS SCRIPTED)', `(async () => { const k = await __kill('fight1'); return Object.assign(k, { ok: k.st === 'CLEARED' }); })()`);
    await shot('r1_purple');
    await leg('3 a grenade at the brick shell (the THROW SCRIPTED: throwGrenade at its south wall, low; the shell breaks for real)', `(async () => { const d = await __drive([[18, 60, -66]], { r: 2 }); player.yaw = camYaw = 0; await __fr(6); const st = W1.inst.prop; let f = 0;
      const p0 = player.pos.clone().add(new THREE.Vector3(0, 1.4, 0)); throwGrenade(p0, new THREE.Vector3(0, 2.5, 9)); for (; f < 30 * 6 && st.seal; f++) await __fr(1);
      let tries = 1; while (st.seal && tries < 3) { throwGrenade(player.pos.clone().add(new THREE.Vector3(0, 1.4, 0)), new THREE.Vector3(0, 3, 7)); tries++; for (let g = 0; g < 30 * 5 && st.seal; g++, f++) await __fr(1); }
      const sh = typeof W1BP !== 'undefined' && W1BP.shell; return { ok: !st.seal, tries, s: +(f / 30).toFixed(1), shellOpen: sh ? sh.open : 'no shell', shellLeft: sh && structs.get(sh.sid) ? structs.get(sh.sid).size + ' / ' + sh.n0 : null }; })()`);
    await leg('4 GEN 1 (in through the hole)', `(async () => { const d = await __drive([[18, 60, -60], [18, 60, -53]], { r: 2, stuck: 5 }); await __fr(10); return Object.assign(d, { ok: W1.inst.prop.gens.purple.on }); })()`, `(async () => { const st = W1.inst.prop; if (st.seal) w1PropBoom(st.sealC.clone(), 99); for (const G of Object.values(st.gens)) if (G.G.id === 'purple' && !G.on) { const v = player.pos; player.pos.copy(G.sw); await __fr(4); } return 1; })()`);
    /* HUB: the purple channel, up the cube's -z face, over its top, down its -x face to its POWER NODE (the cube's own puzzle: touch it) */
    await leg('5 channel -> hub -z face -> its top (the border lane)', `(async () => { const d = await __drive([[18, 60, -61], [7, 60, -61], [7, 60, -38], [18, 60, -31], [18, 60, -28], [22.8, 61, -24.3], [22.8, 80, -24.3], [22.8, 84.3, -22.8], [0, 84.3, -22.8], [-22.8, 84.3, -22.8]], { r: 3, stuck: 7, max: 30 * 50 }); return Object.assign(d, { ok: d.done }); })()`, `(async () => { __putS([-22.8, 84, -22.8], 0); orbTake(W1.inst.P.cube.orbI, player); return 1; })()`);
    await leg('6 down the hub -x face (its vertical arm) -> JUMP the centre frame -> the node', `(async () => { const d = await __drive([[-22.8, 84.3, 0], [-24.3, 78, 0], [-24.3, 68, 0, { jump: 'jump', jr: 2.5, r: 2.5 }], [-24.3, 61.5, 0, { r: 2 }]], { r: 3, stuck: 7, max: 30 * 40 }); await __fr(20); const n = W1.inst.done.has('cube'); return Object.assign(d, { ok: n, nodeLit: n }); })()`, `(async () => { const C = W1.inst.P.cube; try { w1CubeLight(C, 'test'); } catch (e) {} __putS([-24.6, 60, -10], -Math.PI / 2); orbTake(C.orbI, player); return 1; })()`);
    /* GREEN: onto the green channel (-x face, z -18) -> the blade's end -> its FRONT face; the door; the far face's cell; back; GEN 2 */
    await leg('7 the node -> up its vertical arm -> the edge ring -> INTO the green channel\'s FRONT side -> green front face', `(async () => { const d = await __drive([[-24.3, 70, 0, { r: 2 }], [-24.3, 82.8, 0], [-24.3, 82.8, -22.8], [-24.3, 60, -22.8], [-24.3, 60, -19.2, { r: .6 }], [-30, 60, -21.3], [-40, 60, -21.3]], { r: 2.5, stuck: 8, max: 30 * 45 }); return Object.assign(d, { ok: d.done && __own() === 'green' && __up()[2] < -.9 }); })()`, `(__putB([-40, 60, -21.05], 'green', 0), 1)`);
    await leg('8 the FLIP DOOR (slam) -> the far face', `(async () => { const d = await __drive([[-79, 60, -21.2, { jump: 'slam', jr: 3.5, r: 1 }]], { r: 1, max: 30 * 14 }); let f = 0; while (f < 90 && W1.inst.prop.flips < 1) { await __fr(1); f++; } await __fr(30);
      return { ok: W1.inst.prop.flips >= 1 && __up()[2] > .9, flips: W1.inst.prop.flips, up: __up(), at: __loc(), d }; })()`, `(__putB([-80, 60, -14.95], 'green', 0), 1)`);
    await shot('r2_green_far');
    await leg('9 the cell (far-face room, in from its open top)', `(async () => { const c = W1.inst.T.prop.cell; const d = await __drive([[c[0], 52, c[2] + .2, { r: 2 }], [c[0], c[1], c[2] + .2, { r: 2.5 }]], { r: 2.5 }); await __fr(5); return Object.assign(d, { ok: W1.inst.prop.cell }); })()`, `(W1.inst.prop.cell = true, 1)`);
    await leg('10 back through the door -> GEN 2', `(async () => { const f0 = W1.inst.prop.flips; const d = await __drive([[-86, 52, -14.8], [-79, 60, -14.8, { jump: 'slam', jr: 3.5, r: 1 }]], { r: 1, max: 30 * 14 }); let f = 0; while (f < 90 && W1.inst.prop.flips <= f0) { await __fr(1); f++; } await __fr(30);
      const g = await __drive([[-62, 60, -21.3]], { r: 2.5 }); await __fr(8); return { ok: W1.inst.prop.gens.green.on, flips: W1.inst.prop.flips, d, g }; })()`, `(__putB([-62, 60, -21.05], 'green', 0), 1)`);
    /* back to the HUB: green's end -> its channel -> the hub's -x face -> round to its +z face -> the orange channel -> orange's FRONT face */
    await leg('11 green -> hub -> orange front face', `(async () => { const d = await __drive([[-38, 60, -21.3], [-30, 60, -21.3], [-25, 60, -21.3], [-24.3, 60, -22.8], [-24.3, 82.8, -22.8], [-24.3, 82.8, 22.8], [-24.3, 60, 22.8], [-22.8, 60, 24.3], [-21.6, 60, 24.3, { r: .8 }], [-21.3, 60, 28], [-21.3, 60, 36], [-21.3, 60, 44]], { r: 3, stuck: 8, max: 30 * 60 }); return Object.assign(d, { ok: d.done && __own() === 'orange' }); })()`, `(__putB([-21.05, 60, 44], 'orange', 0), 1)`);
    /* ORANGE: round its edge to the BACK face -> the launcher -> the SPHERE (its core: touch = its beat) -> its return launcher -> orange back -> GEN 3 */
    await leg('12 orange front -> round to the back face -> the launcher', `(async () => { const L = W1.inst.T.prop.orangeLaunch.at; const d = await __drive([[-21.3, 60, 70], [L[0] - .3, L[1], L[2], { r: 1.2 }]], { r: 3, stuck: 8, max: 30 * 40 }); const f = await __flight(); return Object.assign({ d, f }, { ok: (d.launched || f.fired) && __own() === 'SPHERE' }); })()`, `(async () => { const sp = W1.inst.P.sphere; __putS(sp.landP.clone().addScaledVector(sp.land, 1.5).sub(new THREE.Vector3(...W1.inst.O)).toArray(), 0); if (sp.orbI >= 0) orbTake(sp.orbI, player); return 1; })()`);
    await shot('r3_sphere');
    await leg('13 the sphere: its core (TOUCH SCRIPTED if no way in by walking)', `(async () => { await __fr(30); const S = W1.inst, sp = S.P.sphere; const had = S.done.has('sphere'); if (!had) { try { w1sLight(sp); } catch (e) {} } await __fr(10); return { ok: had, scripted: !had, beat: S.done.has('sphere') }; })()`);
    await leg('14 the sphere return launcher -> orange back -> GEN 3', `(async () => { const S = W1.inst, sp = S.P.sphere, L = LCH.list.find(L => L.id.endsWith(':sphere')); let fired = null; if (L) { const r = sp.sockets.ret.pos.clone().sub(new THREE.Vector3(...S.O)); const d = await __drive([[r.x, r.y, r.z, { r: 1.2 }]], { r: 1.2, max: 30 * 30 }); fired = await __flight(); }
      const g = await __drive([[-21.3, 92.3, 50], [-15, 92.3, 46], [-14.7, 62, 42, { r: 2.5 }]], { r: 3, stuck: 8, max: 30 * 40 }); await __fr(8); return { ok: S.prop.gens.orange.on, fired, g }; })()`, `(__putB([-14.95, 60, 42], 'orange', 0), 1)`);
    /* YELLOW: orange -> its channel -> hub +z face -> round to +x face -> the yellow channel -> yellow top: the fight, the plates (one under), GEN 4 */
    await leg('15 orange -> hub -> yellow top', `(async () => { const d = await __drive([[-15, 92.3, 42], [-21.3, 92.3, 42], [-21.3, 60, 36], [-21.3, 60, 28], [-21.3, 60, 25], [-22.8, 60, 24.3], [-22.8, 82.8, 24.3], [22.8, 82.8, 24.3], [22.8, 60, 24.3], [24.3, 57.5, 22.8], [24.3, 57.5, 21.6, { r: 1.5 }], [28, 57.5, 22.3], [33.6, 57.5, 22.3], [34.3, 59, 20], [36, 60.3, 18]], { r: 3, stuck: 8, max: 30 * 60 }); return Object.assign(d, { ok: d.done && __own() === 'yellow' }); })()`, `(__putB([40, 60, 18], 'yellow', Math.PI / 2), 1)`);
    await leg('16 the yellow fight (KILLS SCRIPTED)', `(async () => { const d = await __drive([[62, 60, 10]], { r: 3 }); const k = await __kill('yellow'); return Object.assign(k, { ok: k.st === 'CLEARED' }); })()`);
    await leg('17 the plates: two on top, one UNDER (round the south edge)', `(async () => { const Q = W1.inst.T.prop.plates; const d = await __drive([[Q[0][0], Q[0][1], Q[0][2]], [Q[1][0], Q[1][1], Q[1][2]], [60, 60, 42], [60, 60, -8], [82, 60, -10], [82, 57, -14.4], [Q[2][0], Q[2][1] - .3, Q[2][2]]], { r: 2.5, stuck: 8, max: 30 * 60 });
      return Object.assign(d, { ok: W1.inst.prop.plates.every(Boolean), plates: W1.inst.prop.plates }); })()`, `(W1.inst.prop.plates = W1.inst.prop.plates.map(() => true), 1)`);
    await shot('r4_yellow_under');
    await leg('18 back round to the top -> GEN 4 (4/4)', `(async () => { const d = await __drive([[82, 53.7, -10], [82, 57, -14.4], [70, 60, -8], [52, 60, 18, { r: 2 }]], { r: 3, stuck: 8, max: 30 * 50 }); await __fr(8); return Object.assign(d, { ok: W1.inst.prop.lit === 4, lit: W1.inst.prop.lit }); })()`, `(async () => { __putS([52, 60, 18], 0); await __fr(10); return 1; })()`);
    await ev(`(async () => { const O = W1.inst.O; JAX.camHook = cam => { cam.up.set(0, 1, 0); cam.position.set(O[0] - 330, O[1] + 260, O[2] - 360); cam.lookAt(O[0] + 5, O[1] + 70, O[2] + 5); }; W1.cullOn = false; W1.fogFar = 1600; camera.far = 2400; camera.updateProjectionMatrix(); await __fr(20); return 1; })()`);
    await shot('r5_4of4'); await ev(`(async () => { JAX.camHook = null; W1.cullOn = true; W1.fogFar = 560; camera.far = 700; camera.updateProjectionMatrix(); await __fr(3); return 1; })()`);
    /* the HUB LAUNCH: yellow -> its channel -> the hub +x face -> up onto its top -> the socket launcher -> the final deck */
    await leg('19 yellow -> hub top -> the launcher -> FINAL', `(async () => { const L = W1.inst.prop.hubL, s = L.p.clone().sub(new THREE.Vector3(...W1.inst.O)); const d = await __drive([[36, 60.3, 18], [28, 60.3, 18], [24.3, 60, 18], [24.3, 60, 22.8], [24.3, 80, 22.8], [22.8, 84.3, 22.8], [0, 84.3, 22.8], [0, 84.3, 9, { jump: 'jump', jr: 3, r: 2.5 }], [s.x, s.y, s.z, { r: 1.2 }]], { r: 3, stuck: 8, max: 30 * 50 }); const f = await __flight(30 * 20);
      return Object.assign({ d, f }, { ok: (d.launched || f.fired) && f.at[1] > 195 }); })()`, `(__putS([0, 200, -36], Math.PI), 1)`);
    await shot('r6_final');
    /* FINAL: the core opens on its 2 nodes (cube + sphere) -> the BOSS (the hive in its base; KILLS SCRIPTED) -> the exit pad's lift */
    await leg('20 the core open? -> the BOSS (KILLS SCRIPTED)', `(async () => { const S = W1.inst, C = S.P.core, at = C && C.hiveAt ? C.hiveAt.clone().sub(new THREE.Vector3(...S.O)) : null; const open = S.done.has('core');
      const d = at ? await __drive([[at.x + 20, at.y + .2, at.z + 18], [at.x + 20, at.y + .2, at.z - 26], [at.x, at.y + .2, at.z - 24], [at.x, at.y + .2, at.z - 10], [at.x, at.y + .2, at.z, { r: 4 }]], { r: 3, stuck: 8, max: 30 * 40 }) : null; const k = await __kill('hive', 30 * 40); return Object.assign({ open, d, k }, { ok: open && k.st === 'CLEARED' }); })()`);
    await leg('21 the exit pad (5 / 5) -> its lift', `(async () => { const S = W1.inst, X = S.T.vox.pieces.exit.at; const segs = ['gen1', 'gen2', 'gen3', 'gen4', 'boss'].map(k => S.done.has(k)); const d = await __drive([[0, 200, -88, { r: 1.5 }], [0, 200, -91.4, { jump: 'jump', jr: .9, r: .5 }], [0, 200, -98.5, { r: 1.2 }], [0, 200, -100, { jump: 'jump', jr: .9, r: .5 }], [0, 200, -107.5, { r: 1.2 }], [0, 200, -109, { jump: 'jump', jr: .9, r: .5 }], [0, 200, -116.5, { r: 1.2 }], [0, 200, -118, { jump: 'jump', jr: .9, r: .5 }], [X[0], X[1], X[2], { r: 2 }]], { r: 2, stuck: 8, max: 30 * 40 }); let f = 0, y0 = player.pos.y; for (; f < 30 * 12; f++) { await __fr(1); if (player.pos.y - y0 > 10) break; }
      return { ok: !d.died && segs.every(Boolean) && player.pos.y - y0 > 10, segs, lifted: +(player.pos.y - y0).toFixed(1), d }; })()`);
    await shot('r7_exit');
    OUTJ.R = await ev('({ tele: __R.tele, hpMin: __R.hpMin, beats: [...W1.inst.done], ck: W1.ckptLog, prop: W1.inst.prop.log, vox: W1.inst.vox.log, err: W1.err, perf: __perf() })');
  } finally { await b.close(); srv.kill(); writeFileSync(join(OUT, 'w1proproute.json'), JSON.stringify(OUTJ, null, 1)); } })().catch(e => { console.error('w1proproute:', e.message); srv.kill(); process.exit(1); });
