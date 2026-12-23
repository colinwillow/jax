// ================================================================ THE PAD ON FOOT (Colin, Dec 22: desktop + an Xbox-style pad). docs/GAMEPAD.md has the whole table.
//   Y  INTERACT, one tap: a gun, a shelf item, a door, a crate, something to lift, someone to talk to, a beacon to arm, anything to get into. Nothing in reach = nothing.
//   X  MELEE: always her UNARMED moves, whatever she holds (Colin: "the coolest ones are the ones she does unarmed"): the forward launch, then the combo (09b), the gun staying in her hand. In the air = the
//      air attack, left stick DOWN + X = the slam. Carrying something (junk, a gawker) it is the throw. A missile near (09e, its sandbox): the EMP takes X. Perf PAD MELEE: BLADE = the saber slash with a gun out.
//   B  TAP = the next weapon (on release), HELD GPFOOT.bHold s = put the gun away / draw.   RB  RELOAD + the active-reload tap.
// 06 readInput calls gpFoot once a frame while a pad is in use, never while a menu is up. Riding anything = all of it off (the vehicles own the pad); in the mech a Y tap gets out.
// Every interaction in the game is a HOLD (touch: a still thumb) that fills its own clock. gpIxFind names the one in reach and fills its clock, LOAD.padHold is then the "thumb": it
// goes off the next time that owner looks. The press ends the moment that thing is done or out of reach, so one tap never takes two things. Perf GAMEPAD: PAD ON-FOOT BUTTONS (jax.padfoot).
/* what a Y tap would do now: [what, fill its clock] or null. In the order the owners give way to each other */
function gpIxFind() { const P = player; if (!model || selecting || P.kd) return null;
  if (LOAD.near) return [LOAD.near, () => { LOAD.hold = LOAD.holdT; }];
  if (GKC.G) return ['gawker', () => { GKC.hold = GKC.holdT; }]; if (JNK.B) return ['junk', () => { JNK.u = JNK.holdT; }];   /* carrying: put it down */
  if (RCH.near && !P.rch) return [RCH.near, () => { RCH.hold = RCH.holdT; }]; if (drNear()) return [DOOR, () => { DOOR.hold = DOOR.holdT; }];
  { const M = mcNear(); if (M) return [M, () => { XMECH.hold = XMECH.holdT; }]; }
  if (LCR.near) return [LCR.near, () => { LCR.hold = LCR.holdT; }]; if (GKC.near) return [GKC.near, () => { GKC.hold = GKC.holdT; }];
  if (JNK.near) return [JNK.near, () => { JNK.u = JNK.holdT; }]; if (NAO.cue) return [NAO.cue, () => { NAO.u = NAO.holdT; }]; if (LKD.cue) return [LKD.cue, () => { LKD.u = LKD.holdT; }];
  if (BIKE.near && !BIKE.ride) return [BIKE, () => { BIKE.hold = BK.holdT; }]; if (JETV.near && !JETV.ride) return [JETV, () => { JETV.hold = JV.holdT; }];
  if (TRK.near && !TRK.ride) return [TRK, () => { TRK.hold = .4; }]; { const V = VEH.list.find(v => v.near && !v.ride); if (V) return [V, () => { V.hold = .4; }]; }
  if (hubTalkP.style.display !== 'none') return ['talk', () => { HUBTALK.hold = HUBTALK.holdT; }];
  return null; }
function gpIxGo() { const T = gpIxFind(); if (T) { GP.ix = { o: T[0], t: performance.now() }; GP.ixN = (GP.ixN || 0) + 1; return true; }
  if (SECA.el && SECA.el.style.display !== 'none' && SECA.cur) { SECA.down = GP.ixSec = true; secPress(); return true; } return false; }   /* ARM BEACON / its locks (05o); its HOLD style really is a hold */
function gpIxTick(g) { if (GP.ixSec && !g.held(3)) SECA.down = GP.ixSec = false; let on = false;
  if (GP.ix) { const T = gpIxFind(); if (T && T[0] === GP.ix.o && performance.now() - GP.ix.t < 700) { T[1](); on = true; } else GP.ix = null; } LOAD.padHold = on; }
function gpFootReset() { GP.ix = null; GP.bFT = 0; if (GP.ixSec) SECA.down = GP.ixSec = false; }
/* the EMP owns X while a missile is near (09e's own rule) */
function gpEmpX() { return EMP.sb && (EMP.pad === 'X ALWAYS' || (EMP.pad === 'X NEAR' && (!!EMP.ph || missiles.some(M => !M.lost && !M.held && M.d < EMP.padNear)))); }
function gpMelee(g) { const P = player; if (!P.grounded && g.ly > .6 && Math.abs(g.ly) > Math.abs(g.lx)) { input.slam = true; GP.mel = 'slam'; return; }
  const blade = GPFOOT.blade && MWPN.on && P.grounded && !P.wr && !JNK.B && !GKC.G && (weapon() !== 'none' || !!WMEL.kat || !!P.mwp);   /* mid-slash the guns are put away: the chain goes on */
  if (blade && mwpGo(Math.abs(g.rx) > .4 ? Math.sign(g.rx) : (GP.xSide = -(GP.xSide || -1)))) { GP.mel = 'blade'; return; }
  input.swing = true; input.swingQ = .25; input.swingDir.set(0, 0); input.swingAim.set(g.rx, -g.ry); GP.mel = P.grounded ? 'strike' : 'air'; }
function gpFoot(g, ride, yTap) {
  if (ride) { gpFootReset(); LOAD.padHold = false; if (yTap && ride.name === 'mech') ride.exit(); if (typeof lgPad === 'function') lgPad(g); /* (12zzx_lug) X = the walker's claw */ return; }
  if (g.hit(3)) gpIxGo(); gpIxTick(g);
  if (g.hit(2) && !gpEmpX()) gpMelee(g);
  if (g.hit(5)) { if (AR.st) arTap('pad'); else arStart(weapon(), true); }
  const now = performance.now(); if (g.hit(1)) GP.bFT = now;
  if (GP.bFT && g.held(1) && now - GP.bFT > GPFOOT.bHold * 1000) { GP.bFT = 0; HOL.on = !HOL.on; sfxClink(); }
  else if (GP.bFT && !g.held(1)) { GP.bFT = 0; HOL.on = false; swapTo(wpn + 1); } }
// ---- what the screen says
const gpIxKey = () => GPFOOT.on ? 'Y' : GPF.bswap ? 'B' : 'X', gpIxHint = () => (GPFOOT.on ? 'TAP ' : 'HOLD ') + gpIxKey();
/* the ring prompts (RIDE / DRIVE / TRY / GRAB / TALK) carry the same key badge as the gun's (05g) while a pad is in use */
function gpHints() { for (const p of [bkP, VEH.pr, hubTalkP]) { if (!p) continue; let b = p._gpb; if (!b) { if (!TPS.pad) continue; b = p._gpb = document.createElement('span'); b.className = 'gpb'; b.style.cssText = 'position:absolute;bottom:-8px;right:-6px;font:900 12px/19px system-ui,sans-serif;letter-spacing:0;text-shadow:none;color:#04121e;background:#7ff4ff;border-radius:10px;padding:0 6px'; p.appendChild(b); }
    const d = TPS.pad ? '' : 'none', k = gpIxKey(); if (b.style.display !== d) b.style.display = d; if (b.textContent !== k) b.textContent = k; } }
setTimeout(() => setInterval(() => { try { gpHints(); } catch (e) {} }, 250), 1000);
/* the pause menu's CONTROLS card: always the layout that is on */
function gpCardText() { const row = a => a.map(([k, v]) => '<b>' + k + '</b> ' + v).join(' · ');
  if (!GPFOOT.on) return '<br><b>GAMEPAD (old layout)</b> &nbsp;' + row(Object.entries(gpMapNow()).filter(([k]) => /^(A|B|X|Y|LB|RB|LT|RT|L3|R3)$/.test(k)));
  return '<br><b>GAMEPAD, ON FOOT</b> &nbsp;left stick: move · right stick: look · ' + row([['RT', 'shoot'], ['LT', 'aim'], ['A', 'jump (hold: jet)'], ['X', 'melee (air + stick down: slam)'], ['Y', 'interact'], ['B', 'next weapon (hold: put it away)'], ['RB', 'reload (again: the timed tap)'], ['LB', 'grenade (hold: aim)'],
      ['L3', 'dodge (hold: sprint)'], ['R3', 'slide (hold: rocket jump)'], qbCard(), ['SELECT', 'map'], ['START', 'this menu']])
    + '<br><b>ON THE BLADES</b> &nbsp;the same, and ' + row([['L3', 'hold: boost']]); }
setTimeout(() => { if (window.JAX) window.JAX.padfoot = { GPFOOT, GP, find: () => { const T = gpIxFind(); return T ? T[0] : null; }, card: gpCardText,
  test: { gun: g => { const D = lootDrop('weapon', player.pos.clone().add(new THREE.Vector3(Math.sin(player.yaw) * .8, .3, Math.cos(player.yaw) * .8)), g); D.v.set(0, 0, 0); return !!D; }, slots: () => LOAD.slots.slice(), mag: n => { AR.mag[weapon()] = n; }, ar: () => AR.st && { w: AR.st.w, tried: AR.st.tried } } }; }, 50);
