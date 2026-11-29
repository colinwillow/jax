// Animation-only library GLB (bare node hierarchy) -> same GLB plus a tiny skinned triangle over every joint,
// so Blender's glTF importer builds an ARMATURE the bake can read as a donor.
//   node skinify.mjs in.glb out.glb   (needs @gltf-transform/core: run a copy beside /home/user/arp/gt/node_modules)
import { NodeIO } from '@gltf-transform/core';
function inv(m) { // column-major 4x4 inverse
  const a = m, o = new Array(16);
  const [a00,a01,a02,a03,a10,a11,a12,a13,a20,a21,a22,a23,a30,a31,a32,a33] = a;
  const b00=a00*a11-a01*a10,b01=a00*a12-a02*a10,b02=a00*a13-a03*a10,b03=a01*a12-a02*a11,b04=a01*a13-a03*a11,b05=a02*a13-a03*a12,
        b06=a20*a31-a21*a30,b07=a20*a32-a22*a30,b08=a20*a33-a23*a30,b09=a21*a32-a22*a31,b10=a21*a33-a23*a31,b11=a22*a33-a23*a32;
  const d = 1 / (b00*b11-b01*b10+b02*b09+b03*b08-b04*b07+b05*b06);
  o[0]=(a11*b11-a12*b10+a13*b09)*d; o[1]=(a02*b10-a01*b11-a03*b09)*d; o[2]=(a31*b05-a32*b04+a33*b03)*d; o[3]=(a22*b04-a21*b05-a23*b03)*d;
  o[4]=(a12*b08-a10*b11-a13*b07)*d; o[5]=(a00*b11-a02*b08+a03*b07)*d; o[6]=(a32*b02-a30*b05-a33*b01)*d; o[7]=(a20*b05-a22*b02+a23*b01)*d;
  o[8]=(a10*b10-a11*b08+a13*b06)*d; o[9]=(a01*b08-a00*b10-a03*b06)*d; o[10]=(a30*b04-a31*b02+a33*b00)*d; o[11]=(a21*b02-a20*b04-a23*b00)*d;
  o[12]=(a11*b07-a10*b09-a12*b06)*d; o[13]=(a00*b09-a01*b07+a02*b06)*d; o[14]=(a31*b01-a30*b03-a32*b00)*d; o[15]=(a20*b03-a21*b01+a22*b00)*d;
  return o;
}
const [inp, out] = process.argv.slice(2);
const io = new NodeIO(); const doc = await io.read(inp); const root = doc.getRoot();
const scene = root.listScenes()[0]; const buf = root.listBuffers()[0] || doc.createBuffer();
const joints = []; const walk = n => { if (n.getName().startsWith('mixamorig')) joints.push(n); n.listChildren().forEach(walk); };
scene.listChildren().forEach(walk);
const ibm = new Float32Array(joints.length * 16);
joints.forEach((j, i) => { const m = inv(j.getWorldMatrix()); ibm.set(m, i * 16); });
const acc = (t, a, type) => doc.createAccessor().setType(type).setArray(a).setBuffer(buf);
const skin = doc.createSkin().setInverseBindMatrices(acc('ibm', ibm, 'MAT4'));
joints.forEach(j => skin.addJoint(j));
const hipsIdx = 0;
const prim = doc.createPrimitive()
  .setAttribute('POSITION', acc('p', new Float32Array([0, 0, 0, .01, 0, 0, 0, .01, 0]), 'VEC3'))
  .setAttribute('JOINTS_0', acc('j', new Uint16Array([hipsIdx, 0, 0, 0, hipsIdx, 0, 0, 0, hipsIdx, 0, 0, 0]), 'VEC4'))
  .setAttribute('WEIGHTS_0', acc('w', new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]), 'VEC4'));
const mesh = doc.createMesh('stub').addPrimitive(prim);
scene.addChild(doc.createNode('stub').setMesh(mesh).setSkin(skin));
await io.write(out, doc);
console.log('skinify', joints.length, 'joints ->', out);
