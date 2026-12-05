// the cloak's spread round the body: angle bins (0 = back centre, +-180 = front centre; + = her left), per bin vert count, top / bottom y, radius.
import fs from 'fs'; import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import draco3d from 'draco3dgltf';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'draco3d.decoder': await draco3d.createDecoderModule() });
const doc = await io.read(process.argv[2]), root = doc.getRoot(), skin = root.listSkins()[0], J = skin.listJoints(), prim = root.listMeshes()[0].listPrimitives()[0], P = prim.getAttribute('POSITION');
const L = JSON.parse(fs.readFileSync('layer.json')); const big = new Set(L.comps[0]); const n = L.outer.length;
const wt = nm => { const m = J.find(x => x.getName() === 'mixamorig_' + nm).getWorldMatrix(); return [m[12], m[13], m[14]]; };
for (const b of ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'LeftShoulder', 'LeftArm', 'LeftUpLeg', 'LeftLeg', 'LeftFoot']) console.log(b, wt(b).map(x => x.toFixed(3)).join(' '));
const hz = wt('Spine1')[2], hx = 0;
const cloak = []; for (let i = 0; i < n; i++) if (L.outer[i] && big.has(L.weld[i]) && !/^(Neck|Head)$/.test(L.seg[i])) cloak.push(i);
console.log('cloak verts', cloak.length, '(hood excluded)');
const bins = new Map(); for (const i of cloak) { const [x, y, z] = P.getElement(i, []); const a = Math.atan2(x - hx, -(z - hz)) * 57.3, b = Math.round(a / 15) * 15; if (!bins.has(b)) bins.set(b, []); bins.get(b).push([x, y, z, Math.hypot(x - hx, z - hz)]); }
for (const b of [...bins.keys()].sort((p, q) => p - q)) { const v = bins.get(b), ys = v.map(p => p[1]).sort((p, q) => p - q); console.log(String(b).padStart(5), String(v.length).padStart(5), 'y', ys[0].toFixed(2), ys[Math.floor(ys.length * .5)].toFixed(2), ys[ys.length - 1].toFixed(2), 'r', (v.reduce((s, p) => s + p[3], 0) / v.length).toFixed(3)); }
fs.writeFileSync('cloak.json', JSON.stringify(cloak));
