// ---------------------------------------------------------------- ENCOUNTERS (2273, his go: "the game is one steady beat... enemies feel infinite"). The base of
// every hand-built world: a FIGHT beat is FINITE with a clear end (docs/WORLD1_BEATS.md). Data first: an encounter is a ROW --
//   { id, c: [x, z], r (its area), trig (the trigger radius, or 0 = armed by a call: encArm(id)), waves: [{ spawn: [{ kind, n, at?: [[dx, dz, dy], ...] }],
//     next: N (the next wave starts when this one is down to N left), after: s (or after s, whichever first) }], hive?: (a hive record: its death ends
//     its swarm), reward: { crate: [dx, dz] | event: 'name' | door: fn } }
// States: IDLE -> ARMED (she is in the trigger) -> WAVES -> CLEARED. NO RESPAWNS inside it: the waves are all it has; when the last enemy of the last wave is
// down: CLEARED -- the music drops for a few seconds, a soft chime, the reward (a crate pops open), and encCleared(id) (a hook the world can wrap). A SOFT
// BOUNDARY: if she leaves the area mid-fight the enemies follow on their own AI; past ENC.leash for ENC.giveUp s it gives up -- back to IDLE, its progress
// and its live enemies kept (never more spawns because she ran). QUIET: inside any encounter's area the AMBIENT spawners stay off -- before, during
// and after (a cleared space STAYS quiet) -- through one gate, encQuiet(x, z): 04 quietAt asks it (the chunk golems, the hive bases, the flyer / golem
// homes, the octo drift) and the hives' live spawns (05d HIVE_KINDS[k].spawn) are wrapped here. Its own enemies are tagged as they join `golems` (by spot:
// the flyer / octo models load async) and counted live. Perf DEBUG: ENCOUNTERS ON / OFF, SHOW ENCOUNTER AREAS, TEST ENCOUNTER HERE (3 waves: 6 spiders;
// 3 flyers + 2 spiders; 1 octo; a crate). The chip: "ENC test W2/3 · 3 left". Debug: JAX.enc.
const ENC = { on: (() => { try { return localStorage.getItem('jax.enc') !== 'OFF'; } catch (e) { return true; } })(), show: false, list: [], pend: [], leash: 14, giveUp: 8, spawnLog: [], n: 0, log: [] };
function encQuiet(x, z) { try { if (!ENC.on) return false; for (const E of ENC.list) if (Math.hypot(x - E.c[0], z - E.c[1]) < E.r) return true; } catch (e) {} return false; }   /* (try: 04 quietAt can ask before this part has run) */
function encCleared(id) { try { window.dispatchEvent(new CustomEvent('encCleared', { detail: { id } })); } catch (e) {} }   /* the world's hook (wrap it, or listen) */
function encAdd(row) { const E = Object.assign({ trig: 8, waves: [], reward: null }, row, { st: 'IDLE', wi: -1, wt: 0, out: 0, mine: [], waveOf: new Map(), ring: null }); ENC.list.push(E); encRing(E); return E; }
function encGet(id) { return ENC.list.find(E => E.id === id); }
function encArm(id) { const E = typeof id === 'string' ? encGet(id) : id; if (E && E.st === 'IDLE') { E.st = 'ARMED'; E.wt = 0; } return E; }
const encAlive = (E, w) => E.mine.filter(G => G.alive && golems.indexOf(G) >= 0 && (w === undefined || E.waveOf.get(G) === w)).length;
function encSpawn(E, w) { const W = E.waves[w], P = player; let k = 0;
  for (const S of W.spawn) for (let i = 0; i < S.n; i++, k++) { const off = S.at && S.at[i] ? S.at[i] : null, a = off ? 0 : (k / 7) * 6.283 + rand(-.3, .3), rr = off ? 0 : rand(E.r * .45, E.r * .7);
    const x = E.c[0] + (off ? off[0] : Math.sin(a) * rr), z = E.c[1] + (off ? off[1] : Math.cos(a) * rr); ENC.pend.push({ E, w, x, z, t: clock, kind: S.kind, dy: off ? off[2] || 0 : 0 });
    try { if (S.kind === 'spider') { const G = addGolem(x, z, 0); if (G) { spiderSkin(G); G.hiveHome = null; } }
      else if (S.kind === 'golem') addGolem(x, z, 0);
      else if (S.kind === 'flyer') spawnFlyer(x, z, [x, z]);
      else if (S.kind === 'octo') spawnOcto(x, z);
      else if (S.kind === 'wasp') spawnWasp(x, z, [x, z]);
      else if (S.kind === 'robot') spawnRobot(x, z);
      else if (S.kind === 'aflyer') afSpawn(x, z, player.pos.y); } catch (e) { console.warn('enc spawn', S.kind, e); } }
  E.wi = w; E.wt = 0; ENC.log && ENC.log.push(['wave', E.id, w, clock]); }
/* her own enemies, as they join golems: the nearest pending spot (4 m; the async models land late) */
function encTag(G) { if (!G || !G.pos) return; let best = -1, bd = 4.5; for (let i = 0; i < ENC.pend.length; i++) { const p = ENC.pend[i], d = Math.hypot(G.pos.x - p.x, G.pos.z - p.z); if (d < bd) { bd = d; best = i; } }
  if (best >= 0) { const p = ENC.pend.splice(best, 1)[0]; p.E.mine.push(G); p.E.waveOf.set(G, p.w); G.enc = p.E.id; return true; } return false; }
function encClear(E) { E.st = 'CLEARED'; E.ct = clock; ENC.log && ENC.log.push(['cleared', E.id, clock]);
  try { sfxSet('pu_chime', .55, 1, 1.05); setTimeout(() => { try { sfxSet('pu_chime', .4, 1.33, 1.38); } catch (e) {} }, 220); } catch (e) {}
  try { const g = MUSIC.g && MUSIC.g.gain; if (g && typeof AC !== 'undefined' && AC) { const v = g.value, t = AC.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(v, t); g.linearRampToValueAtTime(v * .25, t + .8); g.setValueAtTime(v * .25, t + 4.5); g.linearRampToValueAtTime(v, t + 7); } } catch (e) {}   /* the beat of QUIET */
  const R = E.reward || {}; if (R.crate) { const x = E.c[0] + R.crate[0], z = E.c[1] + R.crate[1]; const pop = () => { try { const C = lcrAt(x, z, R.item, player.pos.y + 20); if (C) { setTimeout(() => { C.state = 'opening'; C.t = 0; C.alive = false; sfxSet('ui', .35, .7, .8); }, 600); E.crate = C; } } catch (e) { console.warn('enc crate', e); } }; if (typeof LCR !== 'undefined' && !LCR.tpl) { try { lcrLoad(); } catch (e) {} setTimeout(pop, 1500); } else pop(); }
  if (R.door) try { R.door(E); } catch (e) {}
  encCleared(E.id); if (R.event) encCleared(R.event); }
function encTick(dt) { if (!ENC.on || selecting) return; const P = player;
  for (let i = ENC.pend.length - 1; i >= 0; i--) if (clock - ENC.pend[i].t > 20) ENC.pend.splice(i, 1);
  for (const E of ENC.list) { const d = Math.hypot(P.pos.x - E.c[0], P.pos.z - E.c[1]);
    if (E.st === 'IDLE') { if (E.trig > 0 && d < E.trig) E.st = 'ARMED', E.wt = 0; continue; }
    if (E.st === 'CLEARED') continue;
    E.wt += dt;
    if (E.st === 'ARMED') { if (E.wt > .4) { E.st = 'WAVES'; if (E.wi < 0) encSpawn(E, 0); else E.wt = 0; } continue; }   /* back after giving up: it RESUMES (nothing new) */
    /* WAVES: the soft boundary, the next wave, the end */
    if (d > E.r + ENC.leash) { E.out += dt; if (E.out > ENC.giveUp) { E.st = 'IDLE'; E.out = 0; ENC.log && ENC.log.push(['gave up', E.id, clock]); continue; } } else E.out = 0;
    const W = E.waves[E.wi], left = encAlive(E, E.wi), pending = ENC.pend.some(p => p.E === E && p.w === E.wi);
    if (E.wi < E.waves.length - 1) { if (!pending && (left <= (W.next ?? 0) || E.wt > (W.after ?? 30))) encSpawn(E, E.wi + 1); }
    else if (!pending && E.wt > 1 && encAlive(E) === 0 && !(E.hive && E.hive.alive)) encClear(E); } }
/* SHOW ENCOUNTER AREAS: a ring on the ground per area (cyan = waiting, magenta = fighting, white = cleared) + the trigger ring */
function encRing(E) { const mk = (r, col) => { const pts = []; for (let i = 0; i <= 64; i++) { const a = i / 64 * 6.283; pts.push(new THREE.Vector3(Math.sin(a) * r, 0, Math.cos(a) * r)); }
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: col, toneMapped: false, transparent: true, opacity: .9, depthTest: false })); l.renderOrder = 9; return l; };
  const g = new THREE.Group(); g.add(mk(E.r, 0x40e0ff)); if (E.trig > 0) g.add(mk(E.trig, 0xffffff)); g.position.set(E.c[0], groundUnder(E.c[0], E.c[1], player.pos.y + 20) + .08, E.c[1]); g.visible = ENC.show; scene.add(g); E.ring = g; }
function encRingTick() { for (const E of ENC.list) if (E.ring) { E.ring.visible = ENC.show && ENC.on; if (E.ring.visible) E.ring.children[0].material.color.setHex(E.st === 'WAVES' ? 0xff40c0 : E.st === 'CLEARED' ? 0xffffff : 0x40e0ff); } }
/* the TEST: a 3-wave sample round her, a crate */
function encTestHere() { const P = player, f = [Math.sin(P.yaw), Math.cos(P.yaw)], id = 'test' + (++ENC.n);
  const E = encAdd({ id, c: [P.pos.x + f[0] * 4, P.pos.z + f[1] * 4], r: 22, trig: 12, reward: { crate: [-f[0] * 2, -f[1] * 2] },
    waves: [{ spawn: [{ kind: 'spider', n: 6 }], next: 2, after: 30 }, { spawn: [{ kind: 'flyer', n: 3 }, { kind: 'spider', n: 2 }], next: 1, after: 30 }, { spawn: [{ kind: 'octo', n: 1 }] }] });
  try { if (typeof octoLoad === 'function') octoLoad(() => {}); if (typeof lcrLoad === 'function') lcrLoad(); } catch (e) {}   /* warm the async models */
  try { lootToast('ENCOUNTER', 0x40e0ff); } catch (e) {} return E; }
update = (up => function (dt) { const r = up.apply(this, arguments); try { encTick(dt); encRingTick(); } catch (e) { if (!ENC.err) { ENC.err = 1; console.warn('enc', e); } } return r; })(update);
setTimeout(() => {
  /* the tag: every enemy joining golems (after the faction / hit patches' own push hook) */
  try { if (typeof golems !== 'undefined' && !golems._encP) { const gp = golems.push.bind(golems); golems.push = (...a) => { const r = gp(...a); try { for (const G of a) { const mine = encTag(G); if (G && G.pos) ENC.spawnLog.push({ t: clock, x: G.pos.x, z: G.pos.z, mine, q: encQuiet(G.pos.x, G.pos.z) }); } if (ENC.spawnLog.length > 400) ENC.spawnLog.splice(0, 100); } catch (e) {} return r; }; golems._encP = 1; } } catch (e) {}
  /* the hives' live spawns: none inside an encounter's area */
  try { if (typeof HIVE_KINDS !== 'undefined') for (const k in HIVE_KINDS) { const K = HIVE_KINDS[k]; if (!K || typeof K.spawn !== 'function' || K.spawn._enc) continue; const s0 = K.spawn; K.spawn = function (x, y, z) { if (encQuiet(x, z)) return null; return s0.apply(this, arguments); }; K.spawn._enc = 1; } } catch (e) {}
  if (window.JAX) window.JAX.enc = { ENC, add: encAdd, arm: encArm, get: encGet, test: encTestHere, alive: (E, w) => encAlive(E, w), quiet: encQuiet };
  if (typeof fpsChip === 'function') fpsChip = (fc => function (fps, worst, more) { let t = ''; try { const E = ENC.list.filter(E => E.st === 'WAVES' || E.st === 'ARMED').slice(-1)[0] || ENC.list.filter(E => E.st === 'CLEARED' && clock - E.ct < 6).slice(-1)[0];
      if (E) t = 'ENC ' + E.id + (E.st === 'CLEARED' ? ' CLEARED' : ' W' + (E.wi + 1) + '/' + E.waves.length + ' · ' + encAlive(E) + ' left'); } catch (e) {} return fc.call(this, fps, worst, t ? (more ? more + ' · ' + t : t) : more); })(fpsChip);
  if (typeof perfRow !== 'function') return;
  const a = document.createElement('button'), al = () => a.textContent = 'ENCOUNTERS: ' + (ENC.on ? 'ON (finite fights; their areas stay quiet)' : 'OFF'); al(); a.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); ENC.on = !ENC.on; try { localStorage.setItem('jax.enc', ENC.on ? 'ON' : 'OFF'); } catch (er) {} al(); }); perfRow('DEBUG', a);
  const b = document.createElement('button'), bl = () => b.textContent = 'SHOW ENCOUNTER AREAS: ' + (ENC.show ? 'ON' : 'OFF'); bl(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); ENC.show = !ENC.show; bl(); }); perfRow('DEBUG', b);
  const c = document.createElement('button'); c.textContent = 'TEST ENCOUNTER HERE (6 spiders / 3 flyers + 2 spiders / 1 octo, a crate)'; c.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { encTestHere(); } catch (er) { console.warn('enc test', er); } }); perfRow('DEBUG', c); }, 0);
