// ---------------------------------------------------------------- THE GRAVITY FIELD, GF (his, build 224: "this entire game is gonna jump between flat
// worlds, cube worlds, maybe spherical worlds, maybe worlds where the gravity inverts from one plane to another -- it needs to be on a switch and be
// geometrically versatile"). ONE place says which way is UP anywhere in the current world: gravUp(pos) -> a unit vector (+ GF.g, its strength).
// The kinds, on a switch (gravSet, or ?grav=flat|cube|sphere|planes|invert):
//   FLAT   +Y everywhere -- today's game, and the default. In FLAT nothing below runs: gravTick returns at once, so the game is exactly as before.
//   CUBE   a cube planet (centre c, half size h): up = the normal of the face she is over = the axis where (pos - c) sticks out most. Running off an
//          edge the dominant axis flips and up turns 90 deg onto the next face -- "Mario Galaxy, but cubic" (the cube.html prototype's rule).
//   SPHERE up = away from the centre.
//   PLANES two parallel floors (axis, at a and b): up = away from the NEARER one -- walk to the middle and fall to the other side.
//   INVERT one axis, flipped by a switch (GF.inv) -- a trigger or a zone volume flips it.
// UP IS SMOOTHED: GF.up turns toward the field's up at GF.rate, and everything tangent that should keep going -- her velocity, her heading,
// the camera's forward (registered with gravCarry) -- is CARRIED by the same rotation each frame (parallel transport), so a run continues round
// an edge and the camera rolls with her instead of snapping. GF.q = that frame's rotation, GF.frame = a basis with Y = the smoothed up.
// (Step 1 of the plan: the module + the FLAT no-op. Next the player / camera work in this local up frame, then the CUBE ZONE.)
const GF = { kind: 'flat', g: 1, rate: 9, inv: false,
  cube: { c: new THREE.Vector3(0, 0, 0), h: 20 }, sphere: { c: new THREE.Vector3(0, 0, 0) }, planes: { axis: 1, a: 0, b: 40 },
  up: new THREE.Vector3(0, 1, 0), want: new THREE.Vector3(0, 1, 0), q: new THREE.Quaternion(), frame: new THREE.Quaternion(), carry: [] };
const GRAVKINDS = ['flat', 'cube', 'sphere', 'planes', 'invert'];
const _gv = new THREE.Vector3(), _gq = new THREE.Quaternion(), _gm = new THREE.Matrix4(), _gx = new THREE.Vector3(), _gz = new THREE.Vector3();
// the field's own up at pos (unsmoothed)
function gravUp(pos, out = new THREE.Vector3()) {
  switch (GF.kind) {
    case 'cube': { const d = _gv.subVectors(pos, GF.cube.c), ax = Math.abs(d.x), ay = Math.abs(d.y), az = Math.abs(d.z);
      if (ax >= ay && ax >= az) return out.set(Math.sign(d.x) || 1, 0, 0); if (ay >= az) return out.set(0, Math.sign(d.y) || 1, 0); return out.set(0, 0, Math.sign(d.z) || 1); }
    case 'sphere': { out.subVectors(pos, GF.sphere.c); return out.lengthSq() > 1e-8 ? out.normalize() : out.set(0, 1, 0); }
    case 'planes': { const P = GF.planes, v = pos.getComponent(P.axis), s = v - P.a < P.b - v ? 1 : -1; return out.set(0, 0, 0).setComponent(P.axis, s); }
    case 'invert': return out.set(0, GF.inv ? -1 : 1, 0);
    default: return out.set(0, 1, 0);
  }
}
// which CUBE face pos is over: 0 +x, 1 -x, 2 +y, 3 -y, 4 +z, 5 -z (the BoxGeometry material order)
function gravFace(pos) { const u = gravUp(pos, _gv); return u.x > .5 ? 0 : u.x < -.5 ? 1 : u.y > .5 ? 2 : u.y < -.5 ? 3 : u.z > .5 ? 4 : 5; }
// a frame (quaternion) whose Y is `up`: for an axis up it is an exact signed permutation of the world axes, so a cell grid stays a cell grid in it
function gravFrame(up, out = new THREE.Quaternion()) {
  _gx.set(1, 0, 0); if (Math.abs(up.x) > .9) _gx.set(0, 0, 1); // a reference axis not along up
  _gz.crossVectors(_gx, up).normalize(); _gx.crossVectors(up, _gz).normalize();
  return out.setFromRotationMatrix(_gm.makeBasis(_gx, up, _gz)); }
// tangent vectors to carry round with the up (her velocity / heading, the camera's forward): gravCarry(v, keepTangent)
function gravCarry(v, tangent = false) { GF.carry.push({ v, tangent }); return v; }
// the switch: gravSet('cube', { c, h }) etc. Snaps the smoothed up to the field at `at` (her position) so a level starts upright.
function gravSet(kind, o = {}, at = null) {
  GF.kind = GRAVKINDS.includes(kind) ? kind : 'flat';
  if (o.c) (GF.kind === 'sphere' ? GF.sphere : GF.cube).c.copy(o.c); if (o.h) GF.cube.h = o.h; if (o.planes) Object.assign(GF.planes, o.planes);
  if (o.inv !== undefined) GF.inv = !!o.inv; if (o.g) GF.g = o.g;
  if (at) gravUp(at, GF.up); else GF.up.set(0, 1, 0);
  GF.want.copy(GF.up); GF.q.identity(); gravFrame(GF.up, GF.frame); }
// once a frame, before the player moves: turn the smoothed up toward the field's, carry the registered tangents by the same rotation.
// FLAT: returns at once -- nothing in the game changes.
function gravTick(dt, P) {
  if (GF.kind === 'flat') return;
  gravUp(P.pos, GF.want);
  const old = _gv.copy(GF.up);
  GF.up.lerp(GF.want, 1 - Math.exp(-GF.rate * dt));
  if (GF.up.lengthSq() < 1e-6) GF.up.copy(GF.want); // (exactly opposite: no halfway -- take the new up)
  GF.up.normalize();
  GF.q.setFromUnitVectors(old, GF.up);
  P.vel.applyQuaternion(GF.q);
  for (const c of GF.carry) { c.v.applyQuaternion(GF.q); if (c.tangent) { c.v.addScaledVector(GF.up, -c.v.dot(GF.up)); if (c.v.lengthSq() > 1e-8) c.v.normalize(); } }
  gravFrame(GF.up, GF.frame);
}
// (the ?grav= test switch arrives with step 2, once the player and camera read GF.up -- before that a turned field would only spin her velocity)
