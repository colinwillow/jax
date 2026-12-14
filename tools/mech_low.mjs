// tools/mech_low.mjs -- his models/enemies/mech_biped_pink_01.glb (2.2k tris, ONE mesh, no skin) -> mech_biped_pink_01_1k.glb: the 2048 jpeg capped at 1024 (q88).
// The game splits it into the mech's 6 rig parts at load (04 MECH2 LOW): nothing else changes here. Then: node tools/ktx2conv.mjs models/enemies/mech_biped_pink_01_1k.glb
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import sharp from 'sharp'; import { join, dirname } from 'path'; import { fileURLToPath } from 'url';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), src = join(ROOT, 'models/enemies/mech_biped_pink_01.glb'), out = src.replace(/\.glb$/, '_1k.glb');
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), doc = await io.read(src);
for (const t of doc.getRoot().listTextures()) { const im = sharp(Buffer.from(t.getImage())), m = await im.metadata(); if (Math.max(m.width, m.height) > 1024) { t.setImage(new Uint8Array(await im.resize({ width: 1024, height: 1024 }).jpeg({ quality: 88 }).toBuffer())); t.setMimeType('image/jpeg'); } }
await io.write(out, doc); console.log('mech_low:', out);
