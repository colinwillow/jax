// tools/texfit.mjs -- TEXTURE FIT (1470, Colin: "I always upload 2K, you downsize them"). An OFFLINE asset pass (the repo's files themselves, not a runtime trick):
// every git-tracked GLB (its embedded images) and loose texture (images/fx, textures/) larger than its rule in tools/texfit.json is resized to that max side
// (aspect kept) and re-encoded in its OWN format (jpeg q86 / webp q88 / png), the GLB's other extensions (Draco, ...) kept. Done files are remembered by blob sha
// in tools/texfit.done.json, so a run only looks at new / changed uploads. bump.sh runs it when its tools are installed:
//   cd tools && npm i     (once: @gltf-transform/*, sharp, draco3dgltf -- tools/package.json)
//   node tools/texfit.mjs [--dry] [--all]
import { NodeIO, VertexLayout } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import draco3d from 'draco3dgltf'; import sharp from 'sharp';
import { execSync } from 'child_process'; import { readFileSync, writeFileSync, existsSync } from 'fs'; import { join, dirname } from 'path'; import { fileURLToPath } from 'url';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), DRY = process.argv.includes('--dry'), ALL = process.argv.includes('--all');
const R = JSON.parse(readFileSync(join(ROOT, 'tools/texfit.json'), 'utf8')).rules.map(([re, max]) => [new RegExp(re), max]);
const DONEF = join(ROOT, 'tools/texfit.done.json'), done = existsSync(DONEF) ? JSON.parse(readFileSync(DONEF, 'utf8')) : {};
const maxFor = p => { for (const [re, m] of R) if (re.test(p)) return m; return 0; };
const sh = c => execSync(c, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 }).trim();
const blob = p => sh(`git hash-object '${p}'`);
async function fit(buf, mime, max) { const im = sharp(buf), m = await im.metadata(); if (!m.width || Math.max(m.width, m.height) <= max) return null;
  const r = im.resize({ width: m.width >= m.height ? max : null, height: m.height > m.width ? max : null, kernel: 'lanczos3' });
  const out = mime === 'image/png' ? await r.png({ compressionLevel: 9 }).toBuffer() : mime === 'image/webp' ? await r.webp({ quality: 88, alphaQuality: 95 }).toBuffer() : await r.jpeg({ quality: 86, mozjpeg: true }).toBuffer();
  return { out, from: m.width + 'x' + m.height }; }
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'draco3d.decoder': await draco3d.createDecoderModule(), 'draco3d.encoder': await draco3d.createEncoderModule() });
/* (1482) SEPARATE vertex buffers, as the exporters write them: gltf-transform's default INTERLEAVED layout loads as InterleavedBufferAttributes, which three's
   mergeGeometries refuses to mix with plain ones -- the wasp's wing merge fell back to the body alone (no wings) */
io.setVertexLayout(VertexLayout.SEPARATE);
const files = sh(`git ls-files '*.glb' '*.webp' '*.png' '*.jpg' '*.jpeg'`).split('\n').filter(Boolean).filter(p => !p.endsWith('.k2.glb')); /* the KTX2 copies (ktx2conv) are made from the fitted originals */
let n = 0, b0 = 0, b1 = 0;
for (const p of files) { const max = maxFor(p); if (!max) continue; const sha = blob(p); if (!ALL && done[p] === sha) continue; const before = readFileSync(join(ROOT, p)).length; let changed = [];
  try {
    if (p.endsWith('.glb')) { const doc = await io.read(join(ROOT, p));
      for (const t of doc.getRoot().listTextures()) { const r = await fit(Buffer.from(t.getImage()), t.getMimeType(), max); if (r) { t.setImage(new Uint8Array(r.out)); changed.push(r.from + '->' + max); } }
      if (changed.length && !DRY) await io.write(join(ROOT, p), doc); }
    else { const mime = p.endsWith('.png') ? 'image/png' : p.endsWith('.webp') ? 'image/webp' : 'image/jpeg', r = await fit(readFileSync(join(ROOT, p)), mime, max); if (r) { changed.push(r.from + '->' + max); if (!DRY) writeFileSync(join(ROOT, p), r.out); } }
  } catch (e) { console.warn('texfit: SKIP', p, e.message.slice(0, 80)); continue; }
  const after = DRY ? before : readFileSync(join(ROOT, p)).length;
  if (changed.length) { n++; b0 += before; b1 += after; console.log('texfit:', p, changed.join(' '), (before / 1024 | 0) + 'k ->', (after / 1024 | 0) + 'k'); }
  if (!DRY) done[p] = blob(p); }
if (!DRY) writeFileSync(DONEF, JSON.stringify(done, null, 0) + '\n');
console.log(`texfit: ${n} file(s) resized${DRY ? ' (dry run)' : ''}${n ? ', ' + (b0 / 1048576).toFixed(1) + ' MB -> ' + (b1 / 1048576).toFixed(1) + ' MB' : ''}`);
