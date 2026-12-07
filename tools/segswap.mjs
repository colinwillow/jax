// SEGMENT SWAP prototype: cut one region (by dominant skin bone) out of a BASE mesh and put a DONOR's same region in its place, re-seated bone by bone
// into the base's bind space (each donor vertex: donor bind -> the bone's local frame -> scaled by the bone-length ratio -> base bind, blended by its weights),
// skinned to the base's skeleton (joints by name), its own material (the donor's map). node segswap.mjs base.glb donor.glb out.glb RightForeArm
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import * as THREE from '/home/user/jax/vendor/three.module.min.js';
const BASE_CUT = +(process.env.BASE_CUT || 1), DONOR_KEEP = +(process.env.DONOR_KEEP || 3); // the base loses a triangle touching the region (its hole a little wider), the donor keeps only triangles wholly inside it (no spikes into the hand / upper arm)
const [bp, dp, op, region] = process.argv.slice(2), io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const B = await io.read(bp), D = await io.read(dp), bR = B.getRoot(), dR = D.getRoot();
const bSk = bR.listSkins()[0], dSk = dR.listSkins()[0], bJ = bSk.listJoints(), dJ = dSk.listJoints(), bIB = bSk.getInverseBindMatrices(), dIB = dSk.getInverseBindMatrices();
const bPrim = bR.listMeshes()[0].listPrimitives()[0], dPrim = dR.listMeshes()[0].listPrimitives()[0];
const nm = j => j.getName(), ri = (J, s) => J.findIndex(j => nm(j) === 'mixamorig_' + s);
const dom = P => { const J = P.getAttribute('JOINTS_0'), W = P.getAttribute('WEIGHTS_0'), n = J.getCount(), o = new Int32Array(n); for (let i = 0; i < n; i++) { const j = J.getElement(i, []), w = W.getElement(i, []); let b = 0; for (let k = 1; k < 4; k++) if (w[k] > w[b]) b = k; o[i] = j[b]; } return o; };
const bDom = dom(bPrim), dDom = dom(dPrim), bReg = ri(bJ, region), dReg = ri(dJ, region);
// 1) the base: drop the region's triangles (2 of 3 verts in it)
const bIdx = bPrim.getIndices().getArray(), keep = []; let cut = 0;
for (let t = 0; t < bIdx.length; t += 3) { const c = (bDom[bIdx[t]] === bReg) + (bDom[bIdx[t + 1]] === bReg) + (bDom[bIdx[t + 2]] === bReg); if (c >= BASE_CUT) { cut++; continue; } keep.push(bIdx[t], bIdx[t + 1], bIdx[t + 2]); }
bPrim.setIndices(B.createAccessor().setType('SCALAR').setArray(new Uint32Array(keep)).setBuffer(bR.listBuffers()[0]));
// 2) the donor's region triangles -> new vertex arrays
const dIdx = dPrim.getIndices().getArray(), map = new Map(), tri = [];
for (let t = 0; t < dIdx.length; t += 3) { const c = (dDom[dIdx[t]] === dReg) + (dDom[dIdx[t + 1]] === dReg) + (dDom[dIdx[t + 2]] === dReg); if (c < DONOR_KEEP) continue; for (let k = 0; k < 3; k++) { const v = dIdx[t + k]; if (!map.has(v)) map.set(v, map.size); tri.push(map.get(v)); } }
const n = map.size, P = new Float32Array(n * 3), N = new Float32Array(n * 3), UV = new Float32Array(n * 2), JN = new Uint16Array(n * 4), WT = new Float32Array(n * 4);
const dP = dPrim.getAttribute('POSITION'), dN = dPrim.getAttribute('NORMAL'), dU = dPrim.getAttribute('TEXCOORD_0'), dJa = dPrim.getAttribute('JOINTS_0'), dWa = dPrim.getAttribute('WEIGHTS_0');
// per donor joint: M = baseBind(j') * scale(s_j) * donorIBM(j)   (s_j: the bone's length ratio, base / donor, to its first child)
const len = (J, IB, i) => { const ch = J[i].listChildren().find(c => J.includes(c)); if (!ch) return null; const a = new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().fromArray(IB.getElement(i, [])).invert()), b = new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().fromArray(IB.getElement(J.indexOf(ch), [])).invert()); return a.distanceTo(b); };
const Mc = new Map(), jmap = new Map(); let miss = new Set();
const Mfor = j => { if (Mc.has(j)) return Mc.get(j); const b = bJ.findIndex(x => nm(x) === nm(dJ[j])); if (b < 0) { miss.add(nm(dJ[j])); Mc.set(j, null); return null; } jmap.set(j, b);
  const lb = len(bJ, bIB, b), ld = len(dJ, dIB, j), s = lb && ld ? lb / ld : 1, M = new THREE.Matrix4().fromArray(bIB.getElement(b, [])).invert().multiply(new THREE.Matrix4().makeScale(s, s, s)).multiply(new THREE.Matrix4().fromArray(dIB.getElement(j, [])));
  Mc.set(j, M); return M; };
const v = new THREE.Vector3(), nv = new THREE.Vector3(), acc = new THREE.Vector3(), accN = new THREE.Vector3(), nmx = new THREE.Matrix3();
// OVERLAP (prototype seams): the donor piece stretched STRETCH x along its bone's axis (about the bone's middle) and RAD x out from it, in the donor's bind space --
// two different meshes' region borders never meet exactly; a slightly longer, slightly fatter hard-surface piece tucks into the hand + the elbow instead of a gap
const STRETCH = +(process.env.STRETCH || 1.12), RAD = +(process.env.RAD || 1.03), dIBr = new THREE.Matrix4().fromArray(dIB.getElement(dReg, [])), dBr = dIBr.clone().invert();
const dCh = dJ[dReg].listChildren().find(c => dJ.includes(c)), dTip = new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().fromArray(dIB.getElement(dJ.indexOf(dCh), [])).invert()).applyMatrix4(dIBr), dL = dTip.length(), dAx = dTip.clone().normalize();
const dPos = new Map(); for (const [src] of map) { const q = new THREE.Vector3().fromArray(dP.getElement(src, [])).applyMatrix4(dIBr), t = q.dot(dAx), rad = q.clone().addScaledVector(dAx, -t);
  q.copy(dAx).multiplyScalar(dL / 2 + (t - dL / 2) * STRETCH).add(rad.multiplyScalar(RAD)); dPos.set(src, q.applyMatrix4(dBr).toArray()); }
for (const [src, i] of map) { const j = dJa.getElement(src, []), w = dWa.getElement(src, []); acc.set(0, 0, 0); accN.set(0, 0, 0); let ws = 0;
  for (let k = 0; k < 4; k++) { if (w[k] <= 0) continue; const M = Mfor(j[k]); if (!M) continue; v.fromArray(dPos.get(src)).applyMatrix4(M); acc.addScaledVector(v, w[k]); nv.fromArray(dN.getElement(src, [])).applyMatrix3(nmx.getNormalMatrix(M)); accN.addScaledVector(nv, w[k]); ws += w[k]; }
  acc.multiplyScalar(1 / ws); P.set(acc.toArray(), i * 3); N.set(accN.normalize().toArray(), i * 3); UV.set(dU.getElement(src, []), i * 2);
  const jj = [0, 0, 0, 0], wq = [0, 0, 0, 0]; let s2 = 0; for (let k = 0; k < 4; k++) if (w[k] > 0 && jmap.has(j[k])) { jj[k] = jmap.get(j[k]); wq[k] = w[k]; s2 += w[k]; } for (let k = 0; k < 4; k++) wq[k] /= s2 || 1; JN.set(jj, i * 4); WT.set(wq, i * 4); }
// 3) a second primitive: the donor's material + map
const buf = bR.listBuffers()[0], acc2 = (t, a) => B.createAccessor().setType(t).setArray(a).setBuffer(buf);
const dMat = dPrim.getMaterial(), dTex = dMat.getBaseColorTexture(), tex = B.createTexture('donor_' + region).setImage(dTex.getImage()).setMimeType(dTex.getMimeType());
const mat = B.createMaterial('donor_' + region).setBaseColorTexture(tex).setRoughnessFactor(dMat.getRoughnessFactor()).setMetallicFactor(dMat.getMetallicFactor()).setDoubleSided(true);
const prim = B.createPrimitive().setAttribute('POSITION', acc2('VEC3', P)).setAttribute('NORMAL', acc2('VEC3', N)).setAttribute('TEXCOORD_0', acc2('VEC2', UV)).setAttribute('JOINTS_0', acc2('VEC4', JN)).setAttribute('WEIGHTS_0', acc2('VEC4', WT)).setIndices(acc2('SCALAR', new Uint32Array(tri))).setMaterial(mat);
bR.listMeshes()[0].addPrimitive(prim);
await io.write(op, B); console.log('SEGSWAP', region, ': base cut', cut, 'tris; donor', tri.length / 3, 'tris,', n, 'verts; unmapped donor joints', [...miss].join(' ') || 'none');
