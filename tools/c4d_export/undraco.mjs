import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, KHRDracoMeshCompression } from '@gltf-transform/extensions';
import draco3d from 'draco3dgltf';
const [inp, outp] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'draco3d.decoder': await draco3d.createDecoderModule() });
const doc = await io.read(inp); for (const e of doc.getRoot().listExtensionsUsed()) if (e instanceof KHRDracoMeshCompression) e.dispose();
await io.write(outp, doc); console.log('ok', outp);
