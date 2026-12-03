// Headless-free smoke test of THE BIKE (src/05m_bike.js) with stubbed game globals: build the arena + bike, mount, ride straight down the lane over
// the main ramp (airtime), through the crate wall, into the far wall; ram a golem; a hard left turn (bank sign + drift); dismount.
//   node tools/bike_smoke.mjs        (no browser: the physics, the rams, the crates, the bank -- not the look)
import * as THREE from '../vendor/three.module.min.js';
import { readFileSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
const bgu = join(tmpdir(), 'jax_bgu_' + process.pid + '.mjs');
writeFileSync(bgu, readFileSync(new URL('../vendor/BufferGeometryUtils.js', import.meta.url), 'utf8').replace(/from 'three'/g, "from '" + new URL('../vendor/three.module.min.js', import.meta.url).href + "'"));
const { mergeGeometries } = await import(bgu);
const src = readFileSync(new URL('../src/05m_bike.js', import.meta.url), 'utf8');
const el = () => { const e = { style: {}, dataset: {}, children: [], classList: { toggle() {} }, appendChild() {}, addEventListener() {}, setAttribute() {}, querySelector: () => el(), getContext: () => new Proxy({}, { get: () => () => {} }) }; Object.defineProperty(e, 'innerHTML', { set() {}, get: () => '' }); return e; };
const env = {
  THREE, mergeGeometries, document: { createElement: el, body: { appendChild() {} }, head: { appendChild() {} } }, addEventListener() {}, localStorage: { getItem: () => null, setItem() {} }, location: { search: '?sb=bike' },
  setTimeout: () => 0, setInterval: () => 0, performance, innerWidth: 400, innerHeight: 700, console,
  clamp: (x, a, b) => Math.max(a, Math.min(b, x)), damp: (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), rand: (a, b) => a + Math.random() * (b - a),
};
const pre = `
let camYaw = 0, shake = 0, nextSid = 1, selecting = false, model = null, AC = null;
const scene = new THREE.Scene(), cells = new Map(), STATIC = [], CELL = .5, golems = [], barrels = [], root = new THREE.Object3D();
const key = (i, j, k) => ((i + 32768) * 4096 + j) * 65536 + (k + 32768);
function addStatic(cx, cy, cz, sx, sy, sz) { const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz)); STATIC.push({ min: new THREE.Vector3(cx - sx / 2, cy - sy / 2, cz - sz / 2), max: new THREE.Vector3(cx + sx / 2, cy + sy / 2, cz + sz / 2), m }); }
function addCell(i, j, k, color, sid, fam) { cells.set(key(i, j, k), { i, j, k, K: key(i, j, k), color, sid, fam }); }
function removeCell(c) { cells.delete(c.K); } function cellsDirty() {}
const LOG = { debris: 0, hurt: 0, sfx: [], toast: [], shots: [] };
function spawnDebris() { LOG.debris++; } function puff() {} function facE(x) { return x; }
function sfxSet(n) { LOG.sfx.push(n); return true; } function sfxImpact(n) { LOG.sfx.push('imp:' + n); return true; } function sfxThud() {}
function addGolem(x, z) { const G = { pos: new THREE.Vector3(x, 0, z), vel: new THREE.Vector3(), alive: true, drop: 0, hp: 2, m: new THREE.Group() }; golems.push(G); return G; }
function hurtGolem(G, dmg) { LOG.hurt++; G.hp -= dmg; if (G.hp <= 0) { G.alive = false; golems.splice(golems.indexOf(G), 1); } }
function enemyHitFx() {}
let wpn = 3; const WEAPONS = ['pistol', 'dual', 'rifle', 'rifle_auto'], PISTOL = { cd: .15 }, GUNS = { pistol: {} }, muzzleFlash = new THREE.Object3D(), pistol = new THREE.Object3D();
function swapTo(i) { wpn = i; } function aimGone(C) { return C.ref && C.ref.alive === false; } function losClearR() { return true; }
function aimCands() { return golems.filter(G => G.alive).map(G => ({ pt: () => G.pos.clone().setY(G.pos.y + .75), r: .6, ref: G, tier: 1 })); }
function fireBullet(from, dir) { LOG.shots.push(dir.clone()); }
function spark() { LOG.sparks = (LOG.sparks || 0) + 1; } function hiveToast(a, b) { LOG.toast.push(a); }
function floorBelow() { return 0; } function solidAt() { return false; }
const HOL = { on: false }, LOAD = { near: null }, GF = { local: false }, pads = { R: { id: null } }, keys = {}, DBG = {};
const input = { move: new THREE.Vector2(), jump: false }, throwReq = new THREE.Vector3(), player = { pos: new THREE.Vector3(), vel: new THREE.Vector3(), yaw: 0, grounded: true };
function perfRow() {} function OUT() {}
`;
const post = `
bikeBuild(); const B = BIKE, [cx, cz] = B.C, out = { cleared: B.cleared, crates: cells.size, golems: golems.length };
bikeOnRide(player); if (!B.ride) throw new Error('no ride');
const step = (mx, my, n, boost) => { let maxY = 0, air = 0; for (let i = 0; i < n; i++) { bikePhys(1 / 30, mx, my, boost && i === 0); bikePost(new THREE.PerspectiveCamera(), player, 1 / 30);
  if (!isFinite(B.pos.x + B.pos.y + B.pos.z)) throw new Error('NaN at ' + i); maxY = Math.max(maxY, B.pos.y); if (B.air) air++; } return { maxY: +maxY.toFixed(2), airFrames: air }; };
B.pos.set(cx + 24, 0, cz); B.yaw = B.camYaw = -Math.PI / 2; B.v.set(0, 0, 0); B.speed = 0;   /* the infield lane: main ramp, crate wall, the wall */
out.start = B.pos.toArray().map(v => +v.toFixed(2));
out.ramp = step(0, 1, 90, false);             // straight down the lane (-x): boost, up the main ramp, off its lip
out.afterRamp = { x: +(B.pos.x - cx).toFixed(1), z: +(B.pos.z - cz).toFixed(1), speed: +B.speed.toFixed(1), crates: B.crates, rams: B.rams, hits: B.hits };
out.wall = step(0, 1, 120, false);           // keep going: the crates at x -14, then the wall at -29
out.afterWall = { x: +(B.pos.x - cx).toFixed(2), speed: +B.speed.toFixed(1), hits: B.hits, crates: B.crates, debris: LOG.debris };
// a golem straight ahead: put it in the path, drive at it
B.pos.set(cx + 10, 0, cz + 15); B.yaw = B.camYaw = Math.PI / 2; B.v.set(0, 0, 0); B.speed = 0; const G = addGolem(cx + 20, cz + 15);
step(0, 1, 60, false); out.ram = { rams: B.rams, hurt: LOG.hurt, golemAlive: G.alive };
// steer left at speed: bank sign + drift
B.pos.set(cx, 0, cz); B.yaw = B.camYaw = 0; B.v.set(0, 0, 18); B.speed = 18; B.air = false;
let dmax = 0, dr = false; for (let i = 0; i < 40; i++) { bikePhys(1 / 30, -1, .3, false); bikePost(new THREE.PerspectiveCamera(), player, 1 / 30); dmax = Math.max(dmax, B.dot); dr = dr || B.drift; }
out.turnLeft = { yawRate: +B.yawRate.toFixed(2), bank: +B.bank.toFixed(2), upDotLeft: +dmax.toFixed(2), drifted: dr };
bikeOff(true); out.off = { ride: B.ride, hol: HOL.on, p: player.pos.toArray().map(v => +v.toFixed(1)) };
// ---- (pass 2) TRICKS
const reset = (lx, lz, yaw, sp) => { if (!B.ride) { player.kd = null; bikeOnRide(player); } B.crash = null; B.pos.set(cx + lx, 0, cz + lz); B.yaw = B.camYaw = yaw; B.v.set(Math.sin(yaw) * sp, 0, Math.cos(yaw) * sp); B.speed = sp; B.air = false; B.fx = B.rl = B.fwx = B.rwz = B.wh = B.whv = 0; B.boostCd = 0; B.boostT = 0; };
const N = { fl: null, hx: 0, hy: 0 }, fr = (n, mx, my, T = N, boost = false) => { let first = true; for (let i = 0; i < n; i++) { bikePhys(1 / 30, mx, my, boost && first, i === 0 ? T : { ...T, fl: null }); first = false; if (!isFinite(B.pos.x + B.pos.y + B.fx + B.rl)) throw new Error('NaN trick'); } };
// WHEELIE: gas + the right stick held down halfway: it should sit up near the balance angle and not loop out
reset(28, -6, -Math.PI / 2, 6); let whMax = 0; for (let i = 0; i < 60; i++) { fr(1, 0, 1, { fl: null, hx: 0, hy: .7 }); whMax = Math.max(whMax, B.wh); }
out.wheelie = { held: +B.wh.toFixed(2), max: +whMax.toFixed(2), ride: B.ride, wipes: B.wipes };
fr(30, 0, 1); out.wheelie.afterLetGo = +B.wh.toFixed(2);
// LOOP-OUT: held all the way down + a boost while up
reset(28, -6, -Math.PI / 2, 6); for (let i = 0; i < 25; i++) fr(1, 0, 1, { fl: null, hx: 0, hy: 1 }); fr(1, 0, 1, { fl: null, hx: 0, hy: 1 }, true); for (let i = 0; i < 40 && B.ride; i++) fr(1, 0, 1, { fl: null, hx: 0, hy: 1 });
out.loopOut = { ride: B.ride, crash: !!B.crash, kd: !!player.kd, toast: LOG.toast.slice(-1)[0] };
// BIG KICKER + a BACKFLIP flick at the lip, the stick held down a moment, then let go to land
reset(30, 15, -Math.PI / 2, 24); let t0 = -1, air = 0, flicked = false;
for (let i = 0; i < 150; i++) { const T = B.air && !flicked ? (flicked = true, { fl: 'D', hx: 0, hy: 0 }) : B.air && air < 10 ? { fl: null, hx: 0, hy: 1 } : N; bikePhys(1 / 30, 0, 1, false, T); if (B.air) air++; if (flicked && !B.air && B.lastLand) break; }
out.backflip = { airFrames: air, land: B.lastLand, ride: B.ride, tricks: B.tricks, toast: LOG.toast.slice(-1)[0] };
// a HALF flip (too little spin): must crash
reset(30, 15, -Math.PI / 2, 24); flicked = false; B.lastLand = null; const w0 = B.wipes;
for (let i = 0; i < 150; i++) { const T = B.air && !flicked ? (flicked = true, { fl: 'U', hx: 0, hy: 0 }) : N; bikePhys(1 / 30, 0, 1, false, T); if (flicked && B.lastLand) break; }
out.halfFlip = { land: B.lastLand, crashed: B.wipes > w0, kd: !!player.kd };
for (let i = 0; i < 70; i++) bikePhys(1 / 30, 0, 0, false); out.halfFlip.rightedAfter = !B.crash;
// a BARREL ROLL left
reset(30, 15, -Math.PI / 2, 24); flicked = false; B.lastLand = null; let rl = 0;
for (let i = 0; i < 150; i++) { const T = B.air && !flicked ? (flicked = true, { fl: 'L', hx: 0, hy: 0 }) : B.air && rl++ < 6 ? { fl: null, hx: -1, hy: 0 } : N; bikePhys(1 / 30, 0, 1, false, T); if (flicked && B.lastLand) break; }
out.roll = { land: B.lastLand, ride: B.ride, toast: LOG.toast.slice(-1)[0] };
out.sparks = LOG.sparks;
// ---- (track pass) THE LOOP, fast: from the start line, boost -> all the way round; slow: no gas, 15 m/s in -> rolls back / falls
const loopRun = (v0, gas, boost) => { reset(-6, BKL.z, Math.PI / 2, v0); const L0 = B.loops, w0 = B.wipes; let maxY = 0, inLoop = 0, maxPhi = 0;
  for (let i = 0; i < 150; i++) { bikePhys(1 / 30, 0, gas, boost && i === 0); if (B.loop) { inLoop++; maxPhi = Math.max(maxPhi, B.loop.phi); } maxY = Math.max(maxY, B.pos.y); if (!B.ride) break; if (!B.loop && inLoop && !B.air && i > 5 && B.loops > L0) break; }
  return { looped: B.loops > L0, entered: inLoop > 0, maxPhiDeg: Math.round(maxPhi * 57.3), maxY: +maxY.toFixed(1), wiped: B.wipes > w0, endX: +(B.pos.x - cx).toFixed(1), endZ: +(B.pos.z - cz).toFixed(1), toast: LOG.toast.slice(-1)[0] }; };
out.loopFast = loopRun(26, 1, true); out.loopSlow = loopRun(15, 0, false); out.loopMid = loopRun(21, 0, false);
// ---- the PIPE: on the north straight, heading straight out (+z) at 14 m/s -> up the quarter-pipe, a lip air, turns round, rides back down onto the track
reset(0, 26, 0, 14); const lip0 = B.lips; let pmax = 0, pair = 0; for (let i = 0; i < 120; i++) { bikePhys(1 / 30, 0, i < 10 ? 1 : 0, false); pmax = Math.max(pmax, B.pos.y); if (B.air) pair++; }
out.pipe = { lips: B.lips - lip0, maxY: +pmax.toFixed(1), airFrames: pair, endZ: +(B.pos.z - cz).toFixed(1), headingBackIn: Math.cos(B.yaw) < 0, ride: B.ride };
// ---- a BANKED TURN: full gas round the east turn holding left: stays on the track, banked up
const bankRun = st => { reset(40, -30, Math.PI / 2, 20); let bmax = 0, U = {}, umax = -99; for (let i = 0; i < 150; i++) { bikePhys(1 / 30, st, 1, false); bmax = Math.max(bmax, B.pos.y); const q = bkTrackU(B.pos.x, B.pos.z, U); if (q) umax = Math.max(umax, q.u); } return { maxY: +bmax.toFixed(2), maxU: +umax.toFixed(1), railU: +BKRAIL.u.toFixed(1), end: [+(B.pos.x - cx).toFixed(0), +(B.pos.z - cz).toFixed(0)], ride: B.ride }; };
out.bank = { half: bankRun(-.55), full: bankRun(-1) };

out.groundHook = { onBankOuter: +bkGroundAt(cx + 55 + 36.9, cz, 10).toFixed(2), infield: bkGroundAt(cx, cz, 10), deck: +bkGroundAt(cx, cz + 30 + 7 + 3.5, 10).toFixed(2) };
// ---- (pass 3) DRIVE-BY: a golem ahead-left, one behind: fire for 1 s -> the shots go at the one ahead (inside the cone), the pistol comes out, off on dismount
reset(0, 0, -Math.PI / 2, 0); golems.length = 0; const Ga = addGolem(cx - 15, cz + 6), Gb = addGolem(cx + 12, cz); scene.add(muzzleFlash); muzzleFlash.position.set(cx, 1.2, cz);
bkDriveSet(true); out.driveBy = { on: B.db, pistolOut: WEAPONS[wpn] === 'pistol', hol: HOL.on };
for (let i = 0; i < 30; i++) { bikePhys(1 / 30, 0, 0, false); muzzleFlash.position.set(B.pos.x, 1.2, B.pos.z); muzzleFlash.updateMatrixWorld(); bkDriveBy(B, 1 / 30, true, null); }
const tA = Ga.pos.clone().setY(.75).sub(muzzleFlash.position).normalize(); out.driveBy.shots = LOG.shots.length; out.driveBy.atAheadTarget = LOG.shots.every(d => d.dot(tA) > .95); out.driveBy.target = B.dbTgt ? (B.dbTgt.x < cx ? 'the one AHEAD' : 'the one BEHIND') : null;
out.driveBy.dbg = { bike: [B.pos.x - cx, B.pos.z - cz, B.yaw].map(v => +v.toFixed(2)), ga: [Ga.pos.x - cx, Ga.pos.z - cz, Ga.alive], cands: aimCands().length, pick: !!bkPick(B, null) };
bikeOff(true); out.driveBy.offAfterDismount = !B.db; out.driveBy.weaponRestored = WEAPONS[wpn];
out.sfx = [...new Set(LOG.sfx)];
return out;`;
const names = Object.keys(env);
const r = new Function(...names, pre + src + post)(...names.map(k => env[k]));
console.log(JSON.stringify(r, null, 1));
