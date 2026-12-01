// node tools/mixamo/graft.mjs poses <rig.glb> <poses.glb> out.glb     his C4D stance poses (an armature-less file) -> onto a rig, as a bake donor
// node tools/mixamo/graft.mjs slim <in.glb> out.glb                   a baked poses file -> animations + nodes only (the game reads nothing else)
// node tools/mixamo/graft.mjs pick <in.glb> out.glb clip,clip         keep only these animations (a donor of just the clips the bake needs)
// (plain GLBs: decompress first with gltf-transform copy)
import { createRequire } from 'module';
const req = createRequire('/home/user/arp/gt/node_modules/');
const { NodeIO } = req('@gltf-transform/core'); const { prune } = req('@gltf-transform/functions');
const { ALL_EXTENSIONS } = req('@gltf-transform/extensions');
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const [mode, ...a] = process.argv.slice(2);
if (mode === 'poses') {
  const [rigF, posesF, out] = a; const doc = await io.read(rigF), src = await io.read(posesF);
  const root = doc.getRoot(), byName = new Map(root.listNodes().map(n => [n.getName(), n])), buf = root.listBuffers()[0];
  for (const an of root.listAnimations()) an.dispose();
  for (const sa of src.getRoot().listAnimations()) {
    const an = doc.createAnimation(sa.getName()); let n = 0;
    for (const ch of sa.listChannels()) { const t = byName.get(ch.getTargetNode().getName()); if (!t) continue; const s = ch.getSampler();
      const acc = x => doc.createAccessor().setType(x.getType()).setArray(x.getArray().slice()).setBuffer(buf);
      const smp = doc.createAnimationSampler().setInput(acc(s.getInput())).setOutput(acc(s.getOutput())).setInterpolation(s.getInterpolation());
      an.addSampler(smp).addChannel(doc.createAnimationChannel().setTargetNode(t).setTargetPath(ch.getTargetPath()).setSampler(smp)); n++; }
    console.log('graft', sa.getName(), n, 'channels');
  }
  await io.write(out, doc);
} else if (mode === 'slim') {
  const [inF, out] = a; const doc = await io.read(inF), root = doc.getRoot();
  for (const n of root.listNodes()) { n.setMesh(null); n.setSkin(null); }
  for (const x of [...root.listMeshes(), ...root.listSkins(), ...root.listMaterials(), ...root.listTextures()]) x.dispose();
  await doc.transform(prune()); await io.write(out, doc); console.log('slim', root.listAnimations().map(x => x.getName()).join(' '));
} else if (mode === 'pick') {
  const [inF, out, keep] = a; const doc = await io.read(inF), K = new Set(keep.split(','));
  for (const an of doc.getRoot().listAnimations()) if (!K.has(an.getName())) an.dispose();
  await doc.transform(prune({ keepLeaves: true })); await io.write(out, doc); console.log('pick', doc.getRoot().listAnimations().length, 'clips');
}
