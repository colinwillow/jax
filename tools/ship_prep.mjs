// tools/ship_prep.mjs -- (2026-12-20, Colin: "5 low-poly ships ... so we don't have to use the images any more") the SPACESHIPS' offline prep, run once per upload:
// models/vehicles/spaceship_0N.glb (Tripo: one mesh ~2k tris, one 2048 PNG base colour, an empty KHR_materials_volume) -> the same file, in place:
//   the volume extension dropped (opaque, no transmission: it only cost a material variant), the base colour 1024 JPEG q86 (vehicles' texfit rule),
//   welded + Draco (KHR_draco_mesh_compression); then `node tools/ktx2conv.mjs <files>` makes the .k2.glb (ETC1S) copies the game swaps to.
//   cd tools && npm i ;  node tools/ship_prep.mjs [files...]
import { NodeIO, VertexLayout } from '@gltf-transform/core'; import { ALL_EXTENSIONS, KHRDracoMeshCompression } from '@gltf-transform/extensions'; import { weld, dedup, prune } from '@gltf-transform/functions';
import draco3d from 'draco3dgltf'; import sharp from 'sharp'; import { statSync } from 'fs'; import { join, dirname } from 'path'; import { fileURLToPath } from 'url';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'draco3d.decoder': await draco3d.createDecoderModule(), 'draco3d.encoder': await draco3d.createEncoderModule() }); io.setVertexLayout(VertexLayout.SEPARATE);
const files = process.argv.slice(2).length ? process.argv.slice(2) : [1, 2, 3, 4, 5].map(i => `models/vehicles/spaceship_0${i}.glb`);
for (const f of files) { const p = join(ROOT, f), b0 = statSync(p).size, doc = await io.read(p), R = doc.getRoot();
  for (const e of R.listExtensionsUsed()) if (e.extensionName === 'KHR_materials_volume') e.dispose();
  for (const t of R.listTextures()) { const im = sharp(Buffer.from(t.getImage())), m = await im.metadata(); const out = await im.resize({ width: Math.min(1024, m.width), kernel: 'lanczos3' }).jpeg({ quality: 86, mozjpeg: true }).toBuffer(); t.setImage(new Uint8Array(out)).setMimeType('image/jpeg'); if (t.getURI()) t.setURI(t.getURI().replace(/\.png$/i, '.jpg')); }
  let v0 = 0, v1 = 0; for (const m of R.listMeshes()) for (const q of m.listPrimitives()) v0 += q.getAttribute('POSITION').getCount();
  await doc.transform(weld(), dedup(), prune()); for (const m of R.listMeshes()) for (const q of m.listPrimitives()) v1 += q.getAttribute('POSITION').getCount();
  doc.createExtension(KHRDracoMeshCompression).setRequired(true).setEncoderOptions({ method: KHRDracoMeshCompression.EncoderMethod.EDGEBREAKER, encodeSpeed: 5, decodeSpeed: 5 });
  await io.write(p, doc); console.log('ship:', f, (b0 / 1024 | 0) + 'k ->', (statSync(p).size / 1024 | 0) + 'k', 'verts', v0, '->', v1); }
