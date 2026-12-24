/* LONGWAVE FROM THE DRIVER'S SEAT (docs/LONGWAVE.md): in a running live.mjs (SB='sb=longwave&empty=1'): ev(this file), then
   lwEye('loop', 300, 1) = the driver's eye on that road at that sample, looking along it (1) or back (-1) · lwEyeAt(x, y, z, X, Y, Z) = free, metres of the map. She stands there too: the fog wall and all "how far" rules count from her */
{ const O = () => RD.O, set = (p, l, fov = 62) => { const V = (v => new THREE.Vector3(O().x + v[0], O().y + v[1], O().z + v[2])), a = V(p), b = V(l); JAX.camHook = (c, P) => { P.hp = 999; P.pos.set(a.x, a.y + 500, a.z); P.vel.set(0, 0, 0); c.position.copy(a); c.lookAt(b); c.fov = fov; c.aspect = innerWidth / innerHeight; c.updateProjectionMatrix(); }; };
window.lwEyeAt = (x, y, z, X, Y, Z, f) => { set([x, y, z], [X, Y, Z], f); return 0; };
window.lwEye = (n, i, d = 1, o = {}) => { const r = RD.roads.filter(r => r.lw === n)[o.part || 0], q = k => r.closed ? (k % r.n + r.n) % r.n : Math.max(0, Math.min(r.n - 1, k)), a = q(i), b = q(i + d * 8), u = o.u || 0, X = r.X[a] - O().x - r.TZ[a] * u, Z = r.Z[a] - O().z + r.TX[a] * u, y = r.Y[a] - O().y + (o.h || 2.9); set([X, y, Z], [r.X[b] - O().x - r.TZ[b] * u, r.Y[b] - O().y + (o.h || 2.9) + (o.up || 0) , r.Z[b] - O().z + r.TX[b] * u], o.fov); return [X, y, Z].map(Math.round).join(); }; }
0
/* the ten long views: name -> how to get there */
window.LWEYES = { northE1: ['loop', 30, 1], northE2: ['loop', 118, 1], northW: ['loop', 118, -1], westN: ['loop', 835, 1], westN2: ['loop', 885, 1], westS: ['loop', 905, -1], southW: ['loop', 402, 1], eastS: ['loop', 318, 1], frontB: ['frontB', 20, 1], spokeD: ['spokeD', 40, -1], ringE: ['ring', 10, 1], cutN: ['jumpW', 6, 1], passN: ['pass', 100, -1], gateC: ['gateC', 3, 1], southE: ['loop', 494, -1], lakeS: ['loop', 236, 1], lakeN: ['loop', 312, -1], eastN: ['loop', 352, -1], jumpE: ['jumpE', 4, 1], bottom: ['loop', 600, 1], down: ['downA', 6, 1] };
window.lwLook = n => lwEye(...window.LWEYES[n]);
0
/* from every home's yard: out over the gate its enemies come by, and along its walls (what a siege looks at) */
{ const H = { A: [-228, 13, -228], B: [228, 4, -228], C: [228, 3.5, 228], D: [-228, 8.5, 228] }, W = { A: [[-100, 12, -228], [-228, 12, -100], [0, 6, 0]], B: [[120, 6, -228], [185, 4, -140], [0, 6, 0]], C: [[120, 6, 228], [228, 3, 100], [0, 6, 0]], D: [[-120, 8, 228], [-185, 5, 120], [0, 6, 0]] }; for (const k in H) W[k].forEach((q, i) => { const [x, y, z] = H[k], l = Math.hypot(q[0] - x, q[2] - z); window.LWEYES['home' + k + i] = { at: [x - (q[0] - x) / l * 9, y + 1.5, z - (q[2] - z) / l * 9, q[0], q[1], q[2]] }; }); }
window.lwLook = n => { const q = window.LWEYES[n]; return Array.isArray(q) ? lwEye(...q) : lwEyeAt(...q.at); };
/* every view's draws and triangles */
window.lwCosts = async () => { const o = {}; for (const n in window.LWEYES) { lwLook(n); await new Promise(r => setTimeout(r, 450)); const q = await lwCost(0); o[n] = [q[0], Math.round(q[1] / 1000)]; } return o; };
0
/* THE EIGHT CAMERAS of b3_before_after.jpg (found again by eye), then the eight long roads */
Object.assign(window.LWEYES, { a1: ['downA', 0, 1, { h: 9, up: -2.5 }], a2: ['loop', 82, 1], a3: { at: [-20, 5, -206, -6, 7, -246] }, a4: ['jumpN', 28, 1], a5: ['jumpS', 28, 1], a6: ['jumpE', 32, 1], a7: ['jumpW', 26, 1], a8: ['spokeD', 40, -1], c1: ['loop', 112, 1], c2: ['loop', 118, -1], c3: ['loop', 835, 1], c4: ['loop', 905, -1], c5: ['loop', 494, -1], c6: ['loop', 236, 1], c7: ['loop', 312, -1], c8: ['loop', 352, -1] });
0
/* THE TURNING BRIDGE: from its four roads, from the ring, from the isle */
Object.assign(window.LWEYES, { b1: { at: [64, 6.5, 3, 140, 9, 3] }, b2: { at: [226, 14, 14, 160, 8, 3] }, b3: { at: [140, 8, -70, 140, 9, 0] }, b4: { at: [140, 8, 76, 140, 9, 0] }, b5: { at: [50, 5.5, -30, 150, 8, 5] }, b6: { at: [205, 4, 18, 140, 8, 0] } });
0
