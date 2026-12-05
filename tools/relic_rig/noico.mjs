import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { prune } from '@gltf-transform/functions';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS); const doc = await io.read(process.argv[2]);
for (const n of doc.getRoot().listNodes()) if (n.getMesh() && !n.getSkin() && /Icosphere/i.test(n.getName())) { console.log('drop', n.getName()); n.dispose(); }
await doc.transform(prune()); await io.write(process.argv[3], doc);
