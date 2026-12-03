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
const el = () => { const e = { style: {}, dataset: {}, children: [], appendChild() {}, addEventListener() {}, setAttribute() {}, querySelector: () => el(), getContext: () => new Proxy({}, { get: () => () => {} }) }; Object.defineProperty(e, 'innerHTML', { set() {}, get: () => '' }); return e; };
const env = {
  THREE, mergeGeometries, document: { createElement: el, body: { appendChild() {} } }, localStorage: { getItem: () => null, setItem() {} }, location: { search: '?sb=bike' },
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
const LOG = { debris: 0, hurt: 0, sfx: [] };
function spawnDebris() { LOG.debris++; } function puff() {} function facE(x) { return x; }
function sfxSet(n) { LOG.sfx.push(n); return true; } function sfxImpact(n) { LOG.sfx.push('imp:' + n); return true; } function sfxThud() {}
function addGolem(x, z) { const G = { pos: new THREE.Vector3(x, 0, z), vel: new THREE.Vector3(), alive: true, drop: 0, hp: 2, m: new THREE.Group() }; golems.push(G); return G; }
function hurtGolem(G, dmg) { LOG.hurt++; G.hp -= dmg; if (G.hp <= 0) { G.alive = false; golems.splice(golems.indexOf(G), 1); } }
function enemyHitFx() {}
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
out.sfx = [...new Set(LOG.sfx)];
return out;`;
const names = Object.keys(env);
const r = new Function(...names, pre + src + post)(...names.map(k => env[k]));
console.log(JSON.stringify(r, null, 1));
