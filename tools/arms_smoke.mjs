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
// the IRIS geometry check: shut, every blade's inner tip meets at the centre; open, the hole is clear to ~r
{ const g = new Function(...Object.keys(env), pre + '\n' + src + `
  const I = IRIS.make({ at: new THREE.Vector3(), r: .7, depth: 2.6 }); const out = {};
  for (const ap of [0, .5, 1]) { I.ap = ap; irisPose(I); const M = new THREE.Matrix4(), pos = I.blades.geometry.attributes.position, v = new THREE.Vector3(); let minR = 9, cov = 0;
    /* how much of the centre disc is covered: sample points on radii, test inside any blade (2D, via the blade's triangles) */
    const tris = []; for (let i = 0; i < I.n; i++) { I.blades.getMatrixAt(i, M); const idx = I.blades.geometry.index; const P = k => v.fromBufferAttribute(pos, k).applyMatrix4(M).clone();
      const N = idx ? idx.count : pos.count; for (let t = 0; t < N; t += 3) { const a = P(idx ? idx.getX(t) : t), b = P(idx ? idx.getX(t + 1) : t + 1), c = P(idx ? idx.getX(t + 2) : t + 2); tris.push([a, b, c]); } }
    const inside = (x, z) => tris.some(([a, b, c]) => { const d = (p, q, r2) => (p.x - r2.x) * (q.z - r2.z) - (q.x - r2.x) * (p.z - r2.z); const s1 = d({ x, z }, a, b), s2 = d({ x, z }, b, c), s3 = d({ x, z }, c, a); return !((s1 < 0 || s2 < 0 || s3 < 0) && (s1 > 0 || s2 > 0 || s3 > 0)); });
    let n = 0; for (let k = 0; k < 400; k++) { const rr = .7 * Math.sqrt(Math.random()) * .95, a = Math.random() * 6.283; n++; if (inside(Math.cos(a) * rr, Math.sin(a) * rr)) cov++; } out[ap] = +(cov / n).toFixed(2); }
  return out;`); const cv = g(...Object.values(env)); console.log('iris centre covered (ap 0 / .5 / 1):', JSON.stringify(cv));
  if (!(cv[0] > .97 && cv['1'] < .05 && cv['0.5'] > .1 && cv['0.5'] < .8)) { console.error('SMOKE FAIL: the iris must cover the hole shut (>97%), leave it clear open (<5%) and part-way at half', JSON.stringify(cv)); process.exit(1); } }
