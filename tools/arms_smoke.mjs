// THE ARMS / IRIS / LOOT BOX smoke test (05r), no browser: node tools/arms_smoke.mjs
// Builds every arm kind, an iris and the three loot boxes with stubbed game globals, runs a choreography, a full iris drop of each box kind and the
// boxes' opening, and fails on any exception or NaN pose. (The look is checked in frames: tools/armshot.mjs.)
import * as THREE from '../vendor/three.module.min.js';
import { readFileSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
const bgu = join(tmpdir(), 'jax_bgu_arms_' + process.pid + '.mjs');
writeFileSync(bgu, readFileSync(new URL('../vendor/BufferGeometryUtils.js', import.meta.url), 'utf8').replace(/from 'three'/g, "from '" + new URL('../vendor/three.module.min.js', import.meta.url).href + "'"));
const { mergeGeometries } = await import(bgu);
const deep = () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : deep(), apply: () => deep(), set: () => true });
const cv = () => ({ width: 0, height: 0, getContext: () => deep(), style: {} });
const env = { THREE, mergeGeometries, document: { createElement: t => t === 'canvas' ? cv() : { style: {}, addEventListener() {}, appendChild() {} } }, localStorage: { getItem: () => null, setItem() {} },
  location: { search: '?sb=armlab' }, setTimeout: () => 0, setInterval: () => 0, console, window: {},
  clamp: (x, a, b) => Math.max(a, Math.min(b, x)), rand: (a, b) => a + Math.random() * (b - a) };
const pre = `const scene = new THREE.Scene(), STATIC = [], PROPS = [], barrels = []; let LOG = { roll: 0 };
function lootRoll() { LOG.roll++; } function lootCrate(x, y, z) { const g = new THREE.Group(); g.position.set(x, y + .45, z); scene.add(g); return g; }
function addBarrel(x, z, y) { const m = new THREE.Group(); m.position.set(x, y + .55, z); barrels.push({ m, pos: m.position, alive: true }); }
const player = { pos: new THREE.Vector3(0, 0, 50) };`;
const src = readFileSync(new URL('../src/05r_arms.js', import.meta.url), 'utf8');
const test = `
const bad = []; const chk = (n, o) => o.traverse(x => { if (x.isBone || x.isMesh) { const e = x.matrixWorld.elements; if (e.some(v => !Number.isFinite(v))) bad.push(n + ':' + x.name); } });
for (const k of RARM.KINDS) { const A = RARM.make(k, { at: new THREE.Vector3(0, 5, 0) }); A.play([{ go: 'reach', p: new THREE.Vector3(.8, 2, -.6) }, { go: 'grip', v: 1 }, { go: 'weld', t: .5 }, { go: 'retract' }]); }
const I = IRIS.make({ at: new THREE.Vector3(3, 0, 0), r: .7, depth: 2.6 }); I.autoOpen = .2;
const kinds = ['drum', 'capsule', 'rail', 'crate', 'barrel'], seen = [];
for (const kd of kinds) { let done = false; I.drop(kd, (I2, L) => { done = true; seen.push(kd); }); for (let f = 0; f < 600 && !done; f++) RARM.tick(1 / 30); if (!done) throw new Error('drop ' + kd + ' never landed (st ' + I.st + ')'); for (let f = 0; f < 200; f++) RARM.tick(1 / 30); }
for (let f = 0; f < 300; f++) RARM.tick(1 / 30);
scene.updateMatrixWorld(true); chk('scene', scene);
const opened = LBOX.list.filter(X => X.st === 'done').length;
return { arms: RARM.list.length, kinds: RARM.list.map(a => a.kind + ':' + Math.round(a.tris)), iris: IRIS.list.length, drops: seen, boxes: LBOX.list.length, opened, rolls: LOG.roll, badPoses: bad.slice(0, 5), irisSt: I.st };`;
const f = new Function(...Object.keys(env), pre + '\n' + src + '\n' + test);
let r; try { r = f(...Object.values(env)); } catch (e) { console.error('SMOKE FAIL:', e.stack.split('\n').slice(0, 4).join('\n')); process.exit(1); }
console.log(JSON.stringify(r));
if (r.badPoses.length || r.opened < 3 || r.drops.length < 5) { console.error('SMOKE FAIL: ' + (r.badPoses.length ? 'NaN poses ' + r.badPoses : '') + (r.opened < 3 ? ' boxes opened ' + r.opened + '/3' : '') + (r.drops.length < 5 ? ' drops ' + r.drops : '')); process.exit(1); }
console.log('arms smoke ok');
