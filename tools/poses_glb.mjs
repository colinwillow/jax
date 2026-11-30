// His posed takes (Cinema 4D GLB on her skeleton) -> a tiny animation-only GLB for the game: no meshes / skins / guns; only her BONE
// tracks (mixamorig_*, weapon_*, ribbon_*), no Hips translation; each take renamed.   node tools/poses_glb.mjs in.glb out.glb take:name ...
import { createRequire } from 'module';
const req = createRequire('/home/user/arp/gt/node_modules/');
const { NodeIO } = req('@gltf-transform/core');
const { prune } = req('@gltf-transform/functions');
const [src, out, ...maps] = process.argv.slice(2);
const want = Object.fromEntries(maps.map(m => m.split(':')));
const io = new NodeIO(), doc = await io.read(src), root = doc.getRoot();
for (const a of root.listAnimations()) {
  if (!want[a.getName()]) { a.dispose(); continue; }
  a.setName(want[a.getName()]);
  for (const ch of a.listChannels()) { const n = ch.getTargetNode()?.getName() || '', p = ch.getTargetPath();
    if (!/^(mixamorig_|weapon_|ribbon_)/.test(n) || (n === 'mixamorig_Hips' && p === 'translation') || p === 'scale') { ch.getSampler()?.dispose(); ch.dispose(); } }
  console.log(a.getName(), a.listChannels().length, 'channels');
}
for (const n of root.listNodes()) { n.setMesh(null); n.setSkin(null); }
for (const m of root.listMeshes()) m.dispose(); for (const s of root.listSkins()) s.dispose();
await doc.transform(prune({ keepLeaves: true }));
await io.write(out, doc);
