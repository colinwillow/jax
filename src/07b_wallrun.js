// ---------------------------------------------------------------- THE WALL RUN (his, build 256: "grab the wall run from KORAJIN... it's not in our
// game yet and it could be cool"). Built to Korajin's MOVE TABLE (the KORAJIN repo could not be attached to this worker, so the numbers, not its code):
//   * UP A FACE: jump at a wall with the stick pushed into it and she runs UP it. MOMENTUM-BASED: the lift comes from the speed she hits the face
//     with -- from a full run ~9.75 m up, off a double jump ~13.8 m, a walk-in barely lifts. The run ends when the push runs out (she drops off) or
//     the face ends (she carries on up over the lip).
//   * KICK-OFF: JUMP while on the face -- thrown out along its normal and up, the stick bends it; the double jump is still hers afterwards.
//   * CHAINS: kicking off one face into another <= WR.chainD m away starts a fresh run on it with full momentum -- unbounded between two close
//     faces (a chimney), while a single face can not be re-run until she lands. A wider gap arrives too late (WR.chainT) and gets no lift.
// It all runs in her LOCAL frame (P.pos / P.vel with +Y = local up, the same frame the controller and overlaps() use under the gravity field),
// so it works on the cube's faces exactly as on the flat world. Faces = block walls + STATIC boxes, found by probes beside her body.
// Inputs: nothing new -- the jump every device already has (touch tap / Space / pad A) + pushing into the wall. One switch: SETTINGS > WALL RUN.
const WR = { on: true,
  minIn: 2.6,      // m/s into the face needed to start (a walk-in at ~2 m/s does not)
  // THE HEIGHT: where her jump would have peaked (above the floor she left), stretched by kN, plus hRun -- both scaled by m = hit speed / RUN:
  // a full-speed single jump (natural peak 2.4 m) -> 2.4 * 1.69 + 5.7 = 9.75 m; a double jump (4.8 m) -> 13.8 m; a jog at 2.6 m/s -> ~3.8 m
  kN: 1.69, hRun: 5.9, cap: 16, /* (a node sim of this code: sprint 9.6-9.8 m, double jump 13.3-13.7 m, jog 3.8 m) */
  g: 11,           // gravity while running up (her legs carry her; ~.4 of the world's)
  endV: -1.5,      // falling faster than this the feet lose the face
  press: 1.2,      // m/s held into the face while on it (keeps contact)
  kick: 8.2, kickUp: 9.6, kickSteer: 3, // the kick-off: out along the normal, up, + the stick's sideways
  chainT: .5, chainD: 4.6, // a face reached within chainT s of a kick gets full momentum: the kick's carry is held for it, so 8.2 m/s * .5 s + her width = ~4.7 m
  gndT: .22,       // a run into the wall on the ground, then a jump within this, keeps the run's speed (the jump would otherwise start from 0)
  probe: .16, time: 0 };
try { if (localStorage.getItem('jax.wallrun') === '0') WR.on = false; } catch (e) {}
function wrSetOn(v) { WR.on = !!v; if (!v) player.wr = null; try { localStorage.setItem('jax.wallrun', v ? '1' : '0'); } catch (e) {} }
const _wrN = new THREE.Vector3(), WROV = [];
// is there a face on side -n of her (a solid in a thin slab beside her body, chest to head)? local frame
function wrFace(P, nx, nz, y0 = .55, y1 = HEIGHT - .1) {
  const p = P.pos, d = HALF + WR.probe, cx = p.x - nx * d, cz = p.z - nz * d, w = HALF * .7;
  const minx = nx ? Math.min(cx, p.x - nx * HALF) : cx - w, maxx = nx ? Math.max(cx, p.x - nx * HALF) : cx + w;
  const minz = nz ? Math.min(cz, p.z - nz * HALF) : cz - w, maxz = nz ? Math.max(cz, p.z - nz * HALF) : cz + w;
  overlaps(minx, p.y + y0, minz, maxx, p.y + y1, maxz, WROV); return WROV.length > 0; }
// which face she ran into: a stable id (axis, side, plane) so "the face she just left" can be told from another
const wrKey = (P, nx, nz) => nx ? 'x' + nx + ':' + Math.round((P.pos.x - nx * HALF) * 4) : 'z' + nz + ':' + Math.round((P.pos.z - nz * HALF) * 4);
// moveAxis hit a solid on `ax` while moving with velocity v (before it is zeroed) -- called from update's move step
function wrHit(ax, v, gnd) {
  const P = player; if (!WR.on || P.kd || P.slam || Math.abs(v) < .05) return;
  const nx = ax === 'x' ? -Math.sign(v) : 0, nz = ax === 'z' ? -Math.sign(v) : 0, s = Math.abs(v), now = WR.time;
  if (!wrFace(P, nx, nz)) return; // a low lip / a barrel, not a face
  if (gnd) { const G = P.wrGnd, same = G && now - G.t < .1 && G.nx === nx && G.nz === nz; /* still pushing into the same wall: keep the FIRST impact's speed + time */
    P.wrGnd = same ? (G.t = now, G) : { nx, nz, s, t: now, t0: now }; return; }
  if (P.wr) return;
  const key = wrKey(P, nx, nz), chained = P.wrKick && now - P.wrKick.t < WR.chainT && P.wrKick.key !== key;
  if (key === P.wrUsed && !chained) return; // that face is spent until she lands
  if (P.wrKick && !chained) return; // kicked off and arrived too late (a gap wider than chainD): no lift until she lands
  // the stick must push into the face (or she is mid-chain, thrown at it)
  const into = -(wish.x * nx + wish.z * nz); if (into < .3 && !chained) return;
  let sIn = s; if (P.wrGnd && now - P.wrGnd.t0 < WR.gndT + P.air && P.wrGnd.nx === nx && P.wrGnd.nz === nz) sIn = Math.max(sIn, P.wrGnd.s);
  if (chained) sIn = Math.max(sIn, RUN);
  if (sIn < WR.minIn) return;
  const m = Math.min(sIn / RUN, 1.1), ref = chained ? P.wrKick.y : (P.gndY ?? P.pos.y), above = Math.max(0, P.pos.y - ref);
  const peak = above + Math.max(0, P.vel.y) ** 2 / (2 * GRAV * gravMul(1)), want = Math.min(WR.cap, peak * (1 + (WR.kN - 1) * m) + WR.hRun * m * m);
  const vy = Math.max(P.vel.y, Math.sqrt(2 * WR.g * gravMul(1) * Math.max(.15, want - above)));
  P.wr = { kind: 'up', nx, nz, key, t: 0, h0: P.pos.y, want: ref + want }; P.wrUsed = key; P.wrGnd = null; P.wrKick = null;
  P.vel.y = vy; P.flipT = 9; P.jumpT = 9; P.aflip = null; P.evadeT = 0;
  sfxSet('whoosh', .3, 1.25, 1.4); }
// the kick-off: a jump pressed while on a face. Returns true when it took the jump.
function wrKick() {
  const P = player, W = P.wr; if (!W) return false;
  const nx = W.nx, nz = W.nz, side = wish.x * nz - wish.z * nx; /* the stick along the face (+ = the face's left as she looks out) */
  P.vel.set(nx * WR.kick + nz * side * WR.kickSteer, WR.kickUp, nz * WR.kick - nx * side * WR.kickSteer);
  P.yaw = Math.atan2(P.vel.x, P.vel.z); P.wrKick = { t: WR.time, key: W.key, y: P.pos.y, vx: P.vel.x, vz: P.vel.z }; P.wr = null;
  P.jumps = 1; P.jumpT = 0; P.air = Math.max(P.air, .1); P.jumpBuf = 0; CAMAUTO.jumped = true; P.bootKick = .25;
  sfxSet('whoosh', .4, 1.1, 1.25); return true; }
// each frame, in place of gravity while she is on a face (update calls it where gravity applies): true = it did the vertical
function wrTick(dt) {
  const P = player, W = P.wr; WR.time += dt;
  if (P.grounded) { P.wrUsed = null; P.wrKick = null; P.gndY = P.pos.y; if (W) P.wr = null; return false; }
  const K = P.wrKick; if (K && !W) { if (WR.time - K.t < WR.chainT && !P.kd) { P.vel.x = K.vx; P.vel.z = K.vz; } } /* the kick CARRIES its chainT (no air drag / stick) */
  if (!W) return false;
  if (!WR.on || P.kd || P.slam) { P.wr = null; return false; }
  W.t += dt;
  const away = wish.x * W.nx + wish.z * W.nz; // the stick pulled off the face drops her
  if (away > .6 || P.vel.y < WR.endV) { P.wr = null; return false; }
  if (!wrFace(P, W.nx, W.nz, .3, HEIGHT - .1)) { // the face ENDED: over the lip -- a little hop and a push forward onto the top
    P.wr = null; P.vel.y = Math.max(P.vel.y, 4.5); P.vel.x = -W.nx * 3.2; P.vel.z = -W.nz * 3.2; return false; }
  P.vel.y -= WR.g * dt * gravMul(1);
  P.vel.x = -W.nx * WR.press; P.vel.z = -W.nz * WR.press; // pinned to the face
  P.yaw = Math.atan2(-W.nx, -W.nz); // facing it
  return true; }
// the body on the face (after update's weight pass): a stand-in for a wall-run clip -- the plain run cycle (animate is told she is running)
// with the body leaned back off the face a little
function wrPose() { const P = player; if (!P.wr || !model) return; model.rotation.set(-.18, 0, 0); }
