// (Colin, Dec 8) THE NEW MOTORCYCLE: models/vehicles/motorcycle_01.glb (one Tripo mesh, 5.2k tris, 2K texture) -> models/vehicles/motorcycle_01_split.glb
//   node tools/moto_split.mjs   (needs @gltf-transform/core + /functions + /extensions: GT=<dir with node_modules> or the default below; python3 + PIL for the texture)
// 1. WELD (the house rule for Tripo soup: gltf-transform weld). 2. ISLANDS by welded position (union-find over the triangles): the model arrives as 57 clean
// islands. 3. DROP the floating ones near the bars (his "brake levers": the two islands > 30 mm from everything else, above the tank). 4. CLASSIFY, from the
// geometry (model frame: front = -X, up = +Y, width = Z, 1 m long):
//   wheelF / wheelR = islands concentric with a hub (bbox centre within 12 mm of it in x/y, centred in z) -- hubs = the two tyre islands' bbox centres;
//   steer = ahead of the STEERING AXIS (the line through the two fork tubes' bottom-front and top-back ends) or up in the bar cluster or inside the front
//   wheel's radius (fork legs, calipers, fender, bars, grips, levers); body = the rest (the frame, the tank + cowl, the engine, the swingarm).
// 5. ANCHORS (model frame, in the node extras): hubs, the axis (two points), the grips, the pegs, the seat top, the tail tip, the headlight face, the
// under-tail. 6. The texture to 1024 jpeg (PIL). One material shared by the four meshes.
import { createRequire } from 'module'; import fs from 'fs'; import { execFileSync } from 'child_process';
const req = createRequire((process.env.GT || '/tmp/claude-0/s/748128623634/scratchpad/gt') + '/node_modules/');
const { NodeIO } = req('@gltf-transform/core'), { weld, prune, dedup } = req('@gltf-transform/functions'), { ALL_EXTENSIONS } = req('@gltf-transform/extensions');
const SRC = 'models/vehicles/motorcycle_01.glb', DST = 'models/vehicles/motorcycle_01_split.glb';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), doc = await io.read(SRC), root = doc.getRoot();
await doc.transform(weld({ tolerance: 1e-4 }));
const prim = root.listMeshes()[0].listPrimitives()[0], mat = prim.getMaterial();
const A = { P: prim.getAttribute('POSITION').getArray(), N: prim.getAttribute('NORMAL').getArray(), U: prim.getAttribute('TEXCOORD_0').getArray() }, I = prim.getIndices().getArray();
const P = A.P, nV = P.length / 3, nT = I.length / 3;
const km = new Map(), wid = new Int32Array(nV); for (let i = 0; i < nV; i++) { const k = [0, 1, 2].map(j => Math.round(P[i * 3 + j] * 1e4)).join(); if (!km.has(k)) km.set(k, km.size); wid[i] = km.get(k); }
const par = new Int32Array(km.size).map((_, i) => i), f = x => { while (par[x] !== x) x = par[x] = par[par[x]]; return x; };
for (let t = 0; t < nT; t++) { const a = wid[I[t * 3]], b = wid[I[t * 3 + 1]], c = wid[I[t * 3 + 2]]; par[f(a)] = f(b); par[f(b)] = f(c); }
const cm = new Map(); for (let t = 0; t < nT; t++) { const r = f(wid[I[t * 3]]); if (!cm.has(r)) cm.set(r, { tris: [], vs: new Set() }); const C = cm.get(r); C.tris.push(t); for (let k = 0; k < 3; k++) C.vs.add(I[t * 3 + k]); }
const isl = [...cm.values()].sort((a, b) => b.tris.length - a.tris.length);
for (const C of isl) { C.mn = [1e9, 1e9, 1e9]; C.mx = [-1e9, -1e9, -1e9]; for (const v of C.vs) for (let k = 0; k < 3; k++) { C.mn[k] = Math.min(C.mn[k], P[v * 3 + k]); C.mx[k] = Math.max(C.mx[k], P[v * 3 + k]); } C.c = C.mn.map((v, k) => (v + C.mx[k]) / 2); C.vl = [...C.vs]; }
// the tyres: the two big islands touching the ground; the fork tubes: the two tall slim islands between the front hub and the bars
const tyres = isl.filter(C => C.mn[1] < .005 && C.mx[1] - C.mn[1] > .25).sort((a, b) => a.c[0] - b.c[0]); const hubF = tyres[0].c, hubR = tyres[1].c, R = (tyres[0].mx[1] - tyres[0].mn[1]) / 2;
const tubes = isl.filter(C => C.mx[1] - C.mn[1] > .25 && C.mx[0] - C.mn[0] < .25 && C.mn[1] > .1 && C.c[0] < 0 && Math.abs(C.c[2]) > .03);
const ax0 = [tubes.reduce((s, C) => s + C.mn[0], 0) / tubes.length, tubes.reduce((s, C) => s + C.mn[1], 0) / tubes.length], ax1 = [tubes.reduce((s, C) => s + C.mx[0], 0) / tubes.length, tubes.reduce((s, C) => s + C.mx[1], 0) / tubes.length];
const axX = y => ax0[0] + (y - ax0[1]) * (ax1[0] - ax0[0]) / (ax1[1] - ax0[1]);
// the floating islands: small, above the tank, > 30 mm from every other island
const gap = (C) => { let best = 1e9; for (const D of isl) { if (D === C) continue; if (D.mn[0] - C.mx[0] > best || C.mn[0] - D.mx[0] > best) continue; for (const a of C.vl) for (const b of D.vl) { const d = Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]); if (d < best) best = d; } } return best; };
for (const C of isl) C.cls = (C.tris.length < 80 && C.c[1] > .38 && C.c[0] < 0 && gap(C) > .03) ? 'drop' : null;
const conc = (C, h) => Math.abs(C.c[0] - h[0]) < .012 && Math.abs(C.c[1] - h[1]) < .012 && Math.abs(C.c[2]) < .03;
for (const C of isl) { if (C.cls) continue; C.cls = conc(C, hubF) ? 'wheelF' : conc(C, hubR) ? 'wheelR' : C !== isl[0] && C.c[0] < -.02 && (C.c[0] < axX(C.c[1]) + .03 || (C.c[1] > .44 && C.c[0] < -.02) || Math.hypot(C.c[0] - hubF[0], C.c[1] - hubF[1]) < R * 1.22) ? 'steer' : 'body'; }
const by = {}; for (const C of isl) (by[C.cls] = by[C.cls] || []).push(C); for (const k in by) console.log(k, by[k].length, 'islands', by[k].reduce((s, C) => s + C.tris.length, 0), 'tris');
// anchors
const vsOf = cls => by[cls].flatMap(C => C.vl), avg = vs => vs.reduce((a, v) => [a[0] + P[v * 3], a[1] + P[v * 3 + 1], a[2] + P[v * 3 + 2]], [0, 0, 0]).map(x => +(x / Math.max(1, vs.length)).toFixed(4));
const steerVs = vsOf('steer'), bodyVs = vsOf('body'), zmax = Math.max(...steerVs.map(v => Math.abs(P[v * 3 + 2])));
const gripL = avg(steerVs.filter(v => P[v * 3 + 2] > zmax - .045 && P[v * 3 + 1] > .44)), gripR = avg(steerVs.filter(v => P[v * 3 + 2] < -(zmax - .045) && P[v * 3 + 1] > .44));
const pegI = isl.filter(C => C.cls === 'body' && C.c[1] > .13 && C.c[1] < .22 && Math.abs(C.c[2]) > .06 && C.c[0] > -.1 && C.c[0] < .16 && C.mx[2] - C.mn[2] > .04);
const pegOut = s => { const vs = pegI.flatMap(C => C.vl).filter(v => P[v * 3 + 2] * s > .07); return vs.length ? avg(vs.filter(v => Math.abs(P[v * 3 + 2]) > Math.max(...vs.map(w => Math.abs(P[w * 3 + 2]))) - .03)) : null; };
const seatVs = bodyVs.filter(v => Math.abs(P[v * 3 + 2]) < .03 && P[v * 3] > .02 && P[v * 3] < .2), seatY = Math.max(...seatVs.map(v => P[v * 3 + 1])), seat = avg(seatVs.filter(v => P[v * 3 + 1] > seatY - .006));
const xmax = Math.max(...bodyVs.map(v => P[v * 3])), tail = avg(bodyVs.filter(v => P[v * 3] > xmax - .02)); const xmin = Math.min(...bodyVs.filter(v => P[v * 3 + 1] > .3).map(v => P[v * 3])), head = avg(bodyVs.filter(v => P[v * 3 + 1] > .3 && P[v * 3] < xmin + .015));
const under = avg(bodyVs.filter(v => P[v * 3] > .3 && P[v * 3] < .4 && Math.abs(P[v * 3 + 2]) < .03 && P[v * 3 + 1] > .2).sort((a, b) => P[a * 3 + 1] - P[b * 3 + 1]).slice(0, 6));
const anchors = { hubF: hubF.map(v => +v.toFixed(4)), hubR: hubR.map(v => +v.toFixed(4)), R: +R.toFixed(4), ax0, ax1, gripL, gripR, pegL: pegOut(1), pegR: pegOut(-1), seat, tail, head, under, tris: Object.fromEntries(Object.entries(by).map(([k, v]) => [k, v.reduce((s, C) => s + C.tris.length, 0)])) };
console.log(JSON.stringify(anchors));
// rebuild: one primitive per class, original attributes, re-indexed
const scene = root.listScenes()[0]; for (const n of root.listNodes()) n.dispose();
for (const cls of ['body', 'steer', 'wheelF', 'wheelR']) { const tris = by[cls].flatMap(C => C.tris), map = new Map(), idx = []; for (const t of tris) for (let k = 0; k < 3; k++) { const v = I[t * 3 + k]; if (!map.has(v)) map.set(v, map.size); idx.push(map.get(v)); }
  const n = map.size, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2); for (const [v, j] of map) { pos.set(A.P.subarray(v * 3, v * 3 + 3), j * 3); nor.set(A.N.subarray(v * 3, v * 3 + 3), j * 3); uv.set(A.U.subarray(v * 2, v * 2 + 2), j * 2); }
  const buf = root.listBuffers()[0]; const acc = (arr, type) => doc.createAccessor().setArray(arr).setType(type).setBuffer(buf);
  const pr = doc.createPrimitive().setAttribute('POSITION', acc(pos, 'VEC3')).setAttribute('NORMAL', acc(nor, 'VEC3')).setAttribute('TEXCOORD_0', acc(uv, 'VEC2')).setIndices(acc(n > 65535 ? new Uint32Array(idx) : new Uint16Array(idx), 'SCALAR')).setMaterial(mat);
  const node = doc.createNode('moto_' + cls).setMesh(doc.createMesh('moto_' + cls).addPrimitive(pr)); if (cls === 'body') node.setExtras({ anchors }); scene.addChild(node); }
// texture: 2048 jpeg -> 1024 jpeg
const tex = mat.getBaseColorTexture(); if (tex) { const tmp = '/tmp/claude-0/s/748128623634/scratchpad/moto_tex'; fs.writeFileSync(tmp + '.jpg', Buffer.from(tex.getImage()));
  execFileSync('python3', ['-c', `from PIL import Image; im = Image.open('${tmp}.jpg').convert('RGB'); im.resize((1024, 1024), Image.LANCZOS).save('${tmp}_1k.jpg', quality=88)`]);
  tex.setImage(new Uint8Array(fs.readFileSync(tmp + '_1k.jpg'))).setMimeType('image/jpeg'); }
await doc.transform(prune(), dedup()); await io.write(DST, doc); console.log(DST, fs.statSync(DST).size, 'bytes');
