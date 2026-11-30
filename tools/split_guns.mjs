// Split his guns out of a posed / bind GLB (Cinema 4D export with the guns parented under weapon_root_right): each gun becomes its own GLB
// whose ROOT node keeps the gun's transform RELATIVE TO weapon_root_right -- the game parents it to that joint at identity ("zero it out").
//   node tools/split_guns.mjs in.glb outdir
import { createRequire } from 'module';
const req = createRequire('/home/user/arp/gt/node_modules/');
const { NodeIO } = req('@gltf-transform/core');
const { prune, dedup } = req('@gltf-transform/functions');
import fs from 'fs';
const [src, outDir] = process.argv.slice(2);
const io = new NodeIO();
const names = (await io.read(src)).getRoot().listNodes().filter(n => n.getMesh() && n.getParentNode && n.getParentNode()?.getName() === 'weapon_root_right').map(n => n.getName());
fs.mkdirSync(outDir, { recursive: true });
for (const name of names) {
  const doc = await io.read(src), root = doc.getRoot(), keep = root.listNodes().find(n => n.getName() === name);
  const scene = root.listScenes()[0];
  for (const c of scene.listChildren()) scene.removeChild(c);
  keep.getParentNode().removeChild(keep); scene.addChild(keep);
  for (const s of root.listSkins()) s.dispose();
  for (const a of root.listAnimations()) a.dispose();
  for (const n of root.listNodes()) if (n !== keep && !isUnder(n, keep)) n.dispose();
  await doc.transform(prune(), dedup());
  const out = `${outDir}/${name.toLowerCase()}.glb`; await io.write(out, doc);
  const m = keep.getMesh(); let tri = 0; for (const p of m.listPrimitives()) tri += (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3;
  console.log(out, 'tris', tri, 'mats', root.listMaterials().length, 'tex', root.listTextures().map(t => t.getImage()?.byteLength));
}
function isUnder(n, p) { for (let q = n.getParentNode && n.getParentNode(); q; q = q.getParentNode()) if (q === p) return true; return false; }
