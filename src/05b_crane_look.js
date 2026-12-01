// ---------------------------------------------------------------- CRANE: THE LOOK (build 201 scaffold)
// (his, Dec 1: "make sure when you have something designed we spend some time making it look good before you just put it in the world")
// The LOOK worker owns this file: craneBuild(o) returns a THREE.Group with NAMED parts the play file drives:
//   mast, slew (turns on the mast top), jib, counter (counterweight), cab, trolley (slides along the jib, local +Z), cable, hook
// o = { h: mast height m, jib: jib length m, style: block style key, lod: 0 near / 1 far }. Same random draws for both lods.
// Every breakable chunk lists itself in g.userData.chunks = [{ m, hp }] so the play file can shoot pieces off.
function craneBuild(o = {}) {
  const h = o.h ?? 40, jl = o.jib ?? 26, g = new THREE.Group(), M = new THREE.MeshStandardMaterial({ color: 0xd49a2a, roughness: .6 });
  const part = (name, geo, x, y, z, parent = g) => { const m = new THREE.Mesh(geo, M); m.name = name; m.position.set(x, y, z); parent.add(m); return m; };
  const mast = part('mast', new THREE.BoxGeometry(1.6, h, 1.6), 0, h / 2, 0);
  const slew = new THREE.Group(); slew.name = 'slew'; slew.position.y = h; g.add(slew);
  const jib = part('jib', new THREE.BoxGeometry(1, 1, jl), 0, .5, jl / 2 - 3, slew);
  const counter = part('counter', new THREE.BoxGeometry(2.4, 1.6, 2.4), 0, .3, -5, slew);
  const cab = part('cab', new THREE.BoxGeometry(1.6, 1.6, 1.6), 1.3, -.8, 0, slew);
  const trolley = part('trolley', new THREE.BoxGeometry(1.1, .5, 1.4), 0, -.2, jl * .6, slew);
  const cable = part('cable', new THREE.CylinderGeometry(.04, .04, 1, 5), 0, -.5, 0, trolley); cable.userData.unit = 1;
  const hook = part('hook', new THREE.BoxGeometry(.8, .8, .8), 0, -8, 0, trolley);
  g.userData.chunks = [mast, jib, counter, cab, trolley, hook].map(m => ({ m, hp: 6 }));
  return g; }
