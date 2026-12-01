// ---------------------------------------------------------------- CRANE: HOW IT PLAYS (build 201 scaffold)
// The PLAY worker owns this file: movement (slew, trolley, hook), riding it, the path up, collision, damage -> break -> fall,
// regeneration, its purpose, and the SANDBOX spot (?sb=crane) where he tries it alone before it is placed in the world.
// It builds cranes only through craneBuild() (05b_crane_look.js) and drives the parts by name, so look and play never edit the same file.
const cranes = [];
function craneTick(dt) { for (const C of cranes) { const s = C.g.getObjectByName('slew'); if (s) s.rotation.y += dt * .15; } }
