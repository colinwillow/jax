// ---------------------------------------------------------------- ARENA BOTS (Colin: "AI players so he can actually play a match: 1v1 and 2v2 (bots fill the empty
// slots). Bots chase and hit the ball toward the enemy goal, defend their own goal (one hangs back when behind the ball), take turns instead of all swarming the
// ball, and use boost and jumps. Difficulty on a switch (EASY / NORMAL / HARD), as does the team size. Kickoff, score and reset all work with bots.")
// The 12 BOT bodies (a player with a brain: its own physics / collision / clips) with a SOCCER brain (B.think = abotThink): never a gun.
//   TEAMS: you are CYAN (team 0: your goal x-, you attack the x+ mouth). 1v1 = one PINK bot; 2v2 = a CYAN bot with you vs two PINK bots.
//   ROLES each re-think (the reaction time): per team, the one with the shortest TIME TO THE BALL (its distance / its speed, + a penalty when it is goal-side of
//   it and must go round) is the STRIKER; the rest DEFEND (between the ball and their own goal, ~30 % out). Your team counts YOU: when you are nearest, your bot
//   hangs back. A defender whose goal is threatened (the ball within ABOT.panic m of it) and nearer than its striker takes the ball.
//   STRIKER: runs to the spot BEHIND the ball on the line ball -> a point in the enemy mouth (round it when it is on the wrong side), then charges through and
//   KICKS it (abotBall: an arnKick at ABOT skill power along that line + the aim error); a high ball = a jump, still above = the jetpack; far from the ball =
//   the SPRINT (B.spdK, 12 botStep) -- the bots' boost.
//   CONTACT: every bot body pushes the ball like her own (05y's body rule), softly when it is not kicking.
//   KICKOFF: 05yg gsReset (the 3-2-1 after a goal / the match start) places each team on its own half; the bots hold until GO.
// Perf ARENA: ARENA BOTS OFF / 1v1 / 2v2 (jax.abots), ARENA BOT SKILL EASY / NORMAL / HARD (jax.abotskill). Debug: JAX.abots.
var ABOT = { mode: (() => { try { const m = localStorage.getItem('jax.abots'); return m === 'OFF' || m === '2v2' ? m : '1v1'; } catch (e) { return '1v1'; } })(),
  skill: (() => { try { const m = localStorage.getItem('jax.abotskill'); return m === 'EASY' || m === 'HARD' ? m : 'NORMAL'; } catch (e) { return 'NORMAL'; } })(),
  S: { EASY: { think: .45, spd: .82, sprint: 1.12, kick: 19, err: 22, jump: .5 }, NORMAL: { think: .22, spd: .95, sprint: 1.3, kick: 25, err: 10, jump: .8 }, HARD: { think: .08, spd: 1.05, sprint: 1.45, kick: 31, err: 3.5, jump: 1 } },
  panic: 24, kickCd: .55, on: false, kicks: 0, shots: 0, dbg: {} };
const _abA = new THREE.Vector3(), _abB = new THREE.Vector3(), _abC = new THREE.Vector3();
function abotN() { return ABOT.mode === '2v2' ? 3 : ABOT.mode === '1v1' ? 1 : 0; }
function abotTeams() { return ABOT.mode === '2v2' ? [0, 1, 1] : [1]; }
function abotDir(team) { return team === 0 ? 1 : -1; }   /* the x sign of the goal a team ATTACKS */
function abotLive() { return typeof ARN !== 'undefined' && ARN && ARN.on && ARN.built && typeof BOT !== 'undefined'; }
/* the match: on in the arena with a team size, the bots made through 12's match hook */
function abotTick(dt) { if (!abotLive()) return; const want = abotN() > 0;
  if (want && !ABOT.on) { ABOT.on = true; try { botMatch(abotN(), { teams: abotTeams(), youTeam: 0 }); } catch (e) {} ABOT.placed = false; }
  else if (!want && ABOT.on) { ABOT.on = false; try { botMatch(0, { teams: [], youTeam: 0 }); } catch (e) {} }
  if (!ABOT.on) return;
  for (const B of BOT.list) if (B.think !== abotThink) { B.think = abotThink; B.ab = { t: 0, role: 'def', kickT: 0, tgt: new THREE.Vector3() }; ABOT.placed = false; }
  if (!ABOT.placed && BOT.list.length >= abotN()) { ABOT.placed = true; abotKickoff(); } }
function abotKickoff() { if (!abotLive()) return; const c = ARN.c, x0 = Math.min(16, ARN.ax * .45), sp = { 0: [[-Math.max(30, ARN.ax * .38), 9]], 1: [[x0, 0], [Math.max(30, ARN.ax * .38), -9]] }, k = { 0: 0, 1: 0 };
  for (const B of BOT.list) { const t = B.team === 0 ? 0 : 1, L = sp[t], s = L[Math.min(k[t]++, L.length - 1)]; B.pos.set(c.x + s[0], .02, c.z + s[1]); B.vel.set(0, 0, 0); B.yaw = t === 0 ? Math.PI / 2 : -Math.PI / 2; if (B.ab) { B.ab.kickT = 0; B.ab.t = 0; } } }
/* time to the ball for a body at p (its run speed sp), + a penalty when it stands goal-side of the ball for that team */
function abotTTB(p, sp, team) { const b = ARN.pos, d = Math.hypot(b.x - p.x, b.z - p.z), wrong = (p.x - b.x) * abotDir(team) > 0 ? 1.6 : 0; return d / Math.max(1, sp) + wrong; }
function abotThink(B, dt) { const I = B.I, br = B.ab || (B.ab = { t: 0, role: 'def', kickT: 0, tgt: new THREE.Vector3() }), sk = ABOT.S[ABOT.skill], b = ARN.pos, v = ARN.vel, team = B.team === 0 ? 0 : 1, dir = abotDir(team);
  I.fire = false; I.aim = false; I.melee = false; I.jet = false; B.spdK = 1;
  if (B.down || ARN.goalT > 0 || (typeof GS !== 'undefined' && GS.ph === 'count')) { I.move.set(0, 0); return; }
  br.kickT = Math.max(0, br.kickT - dt); br.t -= dt;
  const run = (typeof RUN !== 'undefined' ? RUN : 8) * sk.spd * sk.sprint;
  if (br.t <= 0) { br.t = sk.think * rand(.8, 1.2);
    /* ROLES: the team's best time to the ball strikes (you count for cyan) */
    const mates = BOT.list.filter(Q => (Q.team === 0 ? 0 : 1) === team && !Q.down); let best = null, bt = 1e9;
    for (const Q of mates) { const t = abotTTB(Q.pos, run, team); if (t < bt) { bt = t; best = Q; } }
    if (team === 0 && !player.down) { const pv = Math.max(run, Math.hypot(player.vel.x, player.vel.z)); if (abotTTB(player.pos, pv, 0) < bt) best = null; }
    const ownX = ARN.c.x - dir * ARN.ax, threat = Math.abs(b.x - ownX) < ABOT.panic && Math.abs(b.z - ARN.c.z) < ARN.gw + 12;
    br.role = best === B || (threat && mates.length > 1 && mates.every(Q => Q === B || Q.pos.distanceTo(b) >= B.pos.distanceTo(b))) ? 'str' : 'def';
    /* the shot's aim: a point in the enemy mouth + the skill's error */
    const gx = ARN.c.x + dir * (ARN.ax + 1), gz = ARN.c.z + rand(-.55, .55) * ARN.gw; br.aim = Math.atan2(gx - b.x, gz - b.z) + rand(-1, 1) * sk.err * Math.PI / 180; br.aimY = rand(.12, .32); }
  let wx = 0, wz = 0, mag = 1;
  const lead = Math.min(1.2, Math.hypot(b.x - B.pos.x, b.z - B.pos.z) / Math.max(4, run)), px = b.x + v.x * lead, pz = b.z + v.z * lead;   /* where the ball will be */
  if (br.role === 'str') { const ux = Math.sin(br.aim), uz = Math.cos(br.aim), R = ARN.R;
    const rx = B.pos.x - px, rz = B.pos.z - pz, ahead = rx * ux + rz * uz;   /* > 0: it stands on the far side of the ball (between it and the goal) */
    let tx, tz; if (ahead > -.5) { const side = (rx * -uz + rz * ux) >= 0 ? 1 : -1; tx = px - ux * (R + 2.6) + -uz * side * (R + 2.6); tz = pz - uz * (R + 2.6) + ux * side * (R + 2.6); }
    else { const bx = px - ux * (R + 1.1), bz = pz - uz * (R + 1.1), al = (-rx * ux + -rz * uz) / (Math.hypot(rx, rz) || 1); if (al > Math.cos(32 * Math.PI / 180) || Math.hypot(B.pos.x - bx, B.pos.z - bz) < 1.4) { tx = px + ux * 2; tz = pz + uz * 2; br.charge = true; } else { tx = bx; tz = bz; br.charge = false; } }
    wx = tx - B.pos.x; wz = tz - B.pos.z; const d = Math.hypot(b.x - B.pos.x, b.z - B.pos.z);
    if (d > 8 || br.charge) B.spdK = sk.sprint;   /* the BOOST */
    if (b.y > 2.4 && d < 5 && B.grounded && Math.random() < sk.jump) I.jump = true; else if (b.y > 4.2 && d < 4 && !B.grounded && B.fuel > 0) I.jet = true;
    br.kickNow = br.charge && d < ARN.R + 1.7 && Math.abs(b.y - (B.pos.y + 1)) < ARN.R + 1.4; }
  else { const ownX = ARN.c.x - dir * ARN.ax, tx = ownX + (px - ownX) * .3, tz = ARN.c.z + (pz - ARN.c.z) * .55; wx = tx - B.pos.x; wz = tz - B.pos.z; const dd = Math.hypot(wx, wz); mag = dd < 1.2 ? 0 : Math.min(1, dd / 4); if (dd > 12) B.spdK = sk.sprint; br.kickNow = false; }
  const wl = Math.hypot(wx, wz); if (wl < .05) { I.move.set(0, 0); return; } I.camYaw = Math.atan2(wx, wz); I.move.set(0, Math.min(1, mag) * sk.spd);
  ABOT.dbg[B.name || 'b'] = { role: br.role, charge: !!br.charge, team }; }
/* CONTACT (05y arnTick calls it): every bot pushes the ball like her body; a striker charging = the KICK along its aim */
function abotBall(dt) { if (!ABOT.on || !abotLive() || ARN.goalT > 0) return; const b = ARN.pos, v = ARN.vel, R = ARN.R, sk = ABOT.S[ABOT.skill];
  for (const B of BOT.list) { if (B.down || !B.pos) continue; const bc = _abA.set(B.pos.x, B.pos.y + .95, B.pos.z), dd = b.distanceTo(bc), PR = .6; const br = B.ab || {};
    if (br.kickNow && br.kickT <= 0 && dd < R + 1.7) { br.kickT = ABOT.kickCd; ABOT.kicks++; const ux = Math.sin(br.aim), uz = Math.cos(br.aim), f = sk.kick * (ARN.pow || 1);
      v.multiplyScalar(.25); arnKick(_abB.set(ux * f, f * (br.aimY || .2) + 2, uz * f), true, b, 'melee'); B.ab.lastKick = { t: BOT.t, f: +f.toFixed(1) }; ABOT.lastKick = { x: B.pos.x, z: B.pos.z, name: B.name };
      if (Math.abs(ARN.c.x + abotDir(B.team === 0 ? 0 : 1) * ARN.ax - b.x) < 60) ABOT.shots++; try { B.melT = .4; botOnce(B, Math.random() < .5 ? 'melee_01' : 'flying_kick', .6); } catch (e) {} continue; }
    if (dd < R + PR) { const n = _abC.copy(b).sub(bc).divideScalar(dd || 1); b.addScaledVector(n, Math.min(.3, R + PR - dd)); const vin = -v.dot(n); if (vin > 0) v.addScaledVector(n, (1 + .72) * vin);
      if ((B.abHitCd = (B.abHitCd || 0) - dt) <= 0) { const along = Math.max(0, B.vel.dot(n)); arnKick(_abB.set(n.x, Math.max(n.y, .25), n.z).multiplyScalar((3 + along * 1.6) * .35 * (ARN.pow || 1)).addScaledVector(B.vel, .25), false, b); B.abHitCd = .4; } } } }
setTimeout(() => { if (window.JAX) window.JAX.abots = ABOT; if (typeof arnLater !== 'function') return;
  arnLater(() => { if (typeof ARN === 'undefined' || !ARN.on || typeof perfRow !== 'function') return;
    const b = document.createElement('button'), l = () => b.textContent = 'ARENA BOTS: ' + ({ OFF: 'OFF', '1v1': '1v1 (you vs a bot)', '2v2': '2v2 (you + a bot vs two)' })[ABOT.mode]; l();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); ABOT.mode = ({ OFF: '1v1', '1v1': '2v2', '2v2': 'OFF' })[ABOT.mode]; try { localStorage.setItem('jax.abots', ABOT.mode); } catch (er) {} if (ABOT.on) { ABOT.on = false; try { botMatch(0, { teams: [], youTeam: 0 }); } catch (er) {} } l(); }); perfRow('ARENA', b);
    const c = document.createElement('button'), lc = () => c.textContent = 'ARENA BOT SKILL: ' + ABOT.skill; lc();
    c.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); ABOT.skill = ({ EASY: 'NORMAL', NORMAL: 'HARD', HARD: 'EASY' })[ABOT.skill]; try { localStorage.setItem('jax.abotskill', ABOT.skill); } catch (er) {} lc(); }); perfRow('ARENA', c); }, 0); }, 0);
/* the kickoff: after 05yg's own reset (her spot, the ball, the 3-2-1), each team on its own half */
if (typeof gsReset === 'function') { const _gsr = gsReset; gsReset = function () { const r = _gsr.apply(this, arguments); try { if (ABOT.on) abotKickoff(); } catch (e) {} return r; }; }
