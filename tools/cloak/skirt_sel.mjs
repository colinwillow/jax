// tools/cloak/skirt_sel.mjs -- a panel WELDED into the body shell (no island at any cut: RELIC's back skirt): island-0 vertices in y0..y1 behind z < zmax, dominant bone an UpLeg / Hips, farther than R from the nearest thigh axis, on PINK texels (SAT env; NOPINK=1 skips) -> a 0/1 per-vertex JSON for panel_rig.mjs SEL mode.
//   node skirt_sel.mjs in.glb out.json y0 y1 zmax R      (RELIC: .5 1.06 -.04 .11)
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import draco3d from 'draco3dgltf'; import fs from 'fs'; import sharp from 'sharp';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'draco3d.decoder': await draco3d.createDecoderModule() });
const [inp, out, y0, y1, zmax, R] = process.argv.slice(2); const doc = await io.read(inp), root = doc.getRoot(), skin = root.listSkins()[0], J = skin.listJoints(), prim = root.listMeshes()[0].listPrimitives()[0];
const P = prim.getAttribute('POSITION'), JA = prim.getAttribute('JOINTS_0'), WA = prim.getAttribute('WEIGHTS_0'), n = P.getCount(), I = prim.getIndices().getArray();
const wp = nm => J.find(x => x.getName() === 'mixamorig_' + nm).getWorldTranslation();
const segs = [['LeftUpLeg', 'LeftLeg'], ['RightUpLeg', 'RightLeg']].map(([a, b]) => [wp(a), wp(b)]);
const dseg = (p, [a, b]) => { const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ap = [p[0] - a[0], p[1] - a[1], p[2] - a[2]], t = Math.max(0, Math.min(1, (ap[0] * ab[0] + ap[1] * ab[1] + ap[2] * ab[2]) / (ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2))); return Math.hypot(ap[0] - ab[0] * t, ap[1] - ab[1] * t, ap[2] - ab[2] * t); };
// island 0 (position-welded components, the biggest)
const par = new Int32Array(n), rep = new Map(); for (let i = 0; i < n; i++) { const k = P.getElement(i, []).map(x => Math.round(x * 1e4)).join(','); if (!rep.has(k)) rep.set(k, i); par[i] = rep.get(k); }
const f = x => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; }; for (let t = 0; t < I.length; t += 3) { const a = f(I[t]), b = f(I[t + 1]), c = f(I[t + 2]); par[a] = c; par[b] = c; }
const cnt = new Map(); for (let i = 0; i < n; i++) cnt.set(f(i), (cnt.get(f(i)) || 0) + 1); const big = [...cnt.entries()].sort((a, b) => b[1] - a[1])[0][0];
const UV = prim.getAttribute('TEXCOORD_0'), tex = prim.getMaterial().getBaseColorTexture(); const { data: TD, info: TI } = await sharp(Buffer.from(tex.getImage())).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const pink = i => { const uv = UV.getElement(i, []), x = Math.min(TI.width - 1, Math.max(0, Math.floor(uv[0] * TI.width))), y = Math.min(TI.height - 1, Math.max(0, Math.floor(uv[1] * TI.height))), o = (y * TI.width + x) * 3, r = TD[o] / 255, g = TD[o + 1] / 255, b = TD[o + 2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, sat = d / Math.max(mx, 1e-3);
  let h = d < 1e-4 ? 0 : mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; return sat > +(process.env.SAT || .3) && (h > 290 || h < 15); };
const cat = new Array(n).fill(0); let ns = 0; const ds = [];
for (let i = 0; i < n; i++) { if (f(i) !== big) continue; const p = P.getElement(i, []); if (p[1] < +y0 || p[1] > +y1 || p[2] > +zmax) continue; const j = JA.getElement(i, []), w = WA.getElement(i, []); let b = 0; for (let q = 1; q < 4; q++) if (w[q] > w[b]) b = q;
  const nm = J[j[b]].getName(); if (!/(UpLeg|Hips)$/.test(nm)) continue; const d = Math.min(...segs.map(s => dseg(p, s))); ds.push(d); if (d > +R && (process.env.NOPINK || pink(i))) { cat[i] = 1; ns++; } }
ds.sort((a, b) => a - b); console.log('candidates', ds.length, 'dist pct 10/50/90', [.1, .5, .9].map(q => ds[Math.floor(ds.length * q)].toFixed(3)).join(' '), 'selected', ns);
fs.writeFileSync(out, JSON.stringify(cat));
