// the hand's children in MIXAMO order (Pinky, Ring, Middle, Index, Thumb), as every other hero's rig: the game's retarget measures a hand's rest
// correction toward its FIRST child bone, and ARP's export lists the thumb first
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS); const doc = await io.read(process.argv[2]); const ORD = ['Pinky', 'Ring', 'Middle', 'Index', 'Thumb'];
for (const n of doc.getRoot().listNodes()) { if (!/Hand$/.test(n.getName())) continue; const ch = n.listChildren(), rank = c => { const k = ORD.findIndex(o => c.getName().includes('Hand' + o)); return k < 0 ? 99 : k; };
  const s = ch.slice().sort((a, b) => rank(a) - rank(b)); for (const c of ch) n.removeChild(c); for (const c of s) n.addChild(c); console.log(n.getName(), ch.map(c => c.getName().replace(/mixamorig_(Left|Right)Hand/, '')).join(' '), '->', s.map(c => c.getName().replace(/mixamorig_(Left|Right)Hand/, '')).join(' ')); }
await io.write(process.argv[3], doc);
