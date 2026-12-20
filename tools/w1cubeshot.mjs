// tools/w1cubeshot.mjs -- `node tools/w1cubeshot.mjs [--frames] [--only=a,b]`: World 1 PIECE 2 (the gravity cube, src/05zo_w1cube.js) proved headless in its
// sandbox (?sb=w1cube): the stand-in pad's flight -> CAPTURE -> landing on the near face (her up's turn per frame: no snap / flip), a jump + double jump on
// every face (she stays owned), the node by touch and by shot (nodeLit fires once), and the ESCAPE + 95 m fall to the slab (landing speed, hp before / after).
// The piece's own draws / tris (its meshes) + the whole frame's renderer.info. --frames: day + night frames to images/feedback/w1cube_*.jpg (dsf 2).
import { createRequire } from 'module'; import { spawn, execFileSync } from 'child_process'; import { writeFileSync } from 'fs'; import { join, dirname } from 'path'; import { fileURLToPath } from 'url';
const require = createRequire(import.meta.url); const pw = require('playwright');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), PORT = 7700 + Math.floor(Math.random() * 90), W = ms => new Promise(r => setTimeout(r, ms));
const SH = { parts: [], shots: {}, prefix: 'w1cube_structure' }, FR = process.argv.includes('--frames'), only = ((process.argv.find(a => a.startsWith('--only=')) || '').split('=')[1] || '').split(',').filter(Boolean);
const LIB = `(() => { JAX.dt = 1 / 30; const fr = () => new Promise(r => requestAnimationFrame(() => r()));
window.__w1 = { fr, I: () => W1C.inst,
  async run(n, fn) { const out = []; for (let i = 0; i < n; i++) { if (fn && fn(i, player) === false) break; await fr(); out.push(this.snap()); } return out; },
  snap() { const P = player, I = W1C.inst; return { own: GF.orb ? GF.orb.own : null, kind: GF.kind, g: P.grounded ? 1 : 0, skin: +orbDist(I.body, P.pos).toFixed(2), up: GF.up.toArray().map(v => +v.toFixed(3)), y: +P.pos.y.toFixed(2), vy: +P.vel.y.toFixed(2), v: +P.vel.length().toFixed(2) }; },
  clear() { for (const k in keys) keys[k] = false; input.jump = false; },
  // drop her 'off' m out from a face's point (u, v), the world owning her (a fresh capture), and wait until she stands on it
  async dropOn(face, u, v, off = 5) { const I = W1C.inst, F = W1CFACE[face], N = new THREE.Vector3(...F[0]).applyQuaternion(I.g.quaternion).round(), T1 = new THREE.Vector3(...F[1]).applyQuaternion(I.g.quaternion), T2 = new THREE.Vector3(...F[2]).applyQuaternion(I.g.quaternion);
    this.clear(); if (GF.kind !== 'flat') orbFlat(true); GF.orb.own = 'world'; const P = player; P.pos.copy(I.c).addScaledVector(N, I.h + off).addScaledVector(T1, u).addScaledVector(T2, v); P.vel.set(0, 0, 0); P.grounded = false; camLook.copy(P.pos); camPos.copy(P.pos).addScaledVector(N, 3);
    const tr = await this.run(150, (i, P) => !(i > 5 && P.grounded && GF.orb.own !== 'world' && GF.up.dot(N) > .999)); return { tr, n: N }; },
};
return 'ok'; })()`;
const EXP = [
  ['budget', `(async () => { const I = W1C.inst; return { draws: I.draws, tris: I.tris, statics: I.statics.length, nodePos: I.nodePos.toArray().map(v => +v.toFixed(1)), socket: { pos: I.socket.pos.toArray().map(v => +v.toFixed(1)), up: I.socket.up.toArray() }, c: I.c.toArray() }; })()`],
  ['launch', `(async () => { const M = __w1, P = player; JAX.w1c.home(); await M.run(5); P.pos.copy(W1C.padP).add(new THREE.Vector3(0, .05, 0)); P.grounded = true;
    let prev = GF.up.clone(), maxStep = 0, capAt = null, landAt = null, upAtLand = null; const tr = await M.run(240, (i, P) => { const s = GF.up.angleTo(prev); prev.copy(GF.up); maxStep = Math.max(maxStep, s);
      if (capAt === null && GF.orb.own !== 'world') capAt = { i, skin: +orbDist(W1C.inst.body, P.pos).toFixed(2), v: +P.vel.length().toFixed(1) };
      if (capAt && landAt === null && P.grounded) { landAt = { i, skin: +orbDist(W1C.inst.body, P.pos).toFixed(2) }; upAtLand = GF.up.toArray().map(v => +v.toFixed(3)); }
      if (landAt && i > landAt.i + 20) return false; });
    return { capAt, landAt, upAtLand, maxUpTurnPerFrameDeg: +(maxStep * 180 / Math.PI).toFixed(2), maxUpTurnRate: +(maxStep * 30).toFixed(2), log: W1C.log.slice(-3), end: M.snap() }; })()`],
  ['faces', `(async () => { const M = __w1, R = {};
    for (const f of ['+x', '+z', '-x', '-z', '+y', '-y']) { const { tr, n } = await M.dropOn(f, 6, -4); const s0 = M.snap(); if (!s0.g || s0.own === 'world') { R[f] = { fail: 'no landing', s0 }; continue; }
      let lost = false, pk = 0, j = 0; const t2 = await M.run(70, (i, P) => { if (i === 2) { input.jump = true; input.jumpSide = 'K'; } if (i === 14) { input.jump = true; input.jumpSide = 'K'; }
        if (GF.orb.own === 'world') lost = true; pk = Math.max(pk, orbDist(W1C.inst.body, P.pos)); });
      const e = M.snap(); R[f] = { land: { skin: s0.skin, up: s0.up }, jumpPeakSkin: +pk.toFixed(2), lostOwner: lost, back: e.g === 1 && e.own !== 'world', end: e }; }
    return R; })()`],
  ['node', `(async () => { const M = __w1, I = W1C.inst; let ev = []; const L = e => ev.push(e.detail); window.addEventListener('sec:nodeLit', L);
    I.lit = false; await M.dropOn('-x', 2.6, 0); await M.run(10); const touch = { lit: I.lit, how: I.litHow, ev: ev.slice() };
    I.lit = false; ev = []; await M.dropOn('-x', 12, 4); const far = I.lit; const sh = bulletHit(I.nodePos.clone().add(new THREE.Vector3(.3, .2, 0)), new THREE.Vector3(1, 0, 0), 1); await M.run(2);
    const shot = { lit: I.lit, how: I.litHow, ev: ev.slice(), surf: sh }; bulletHit(I.nodePos.clone(), new THREE.Vector3(1, 0, 0), 1); const twice = ev.length; const beats = secOf('sb').done.has('cube') ? 1 : 0; const spot = typeof secSpotGet === 'function' ? secSpotGet('sb', 'cube') : null;
    window.removeEventListener('sec:nodeLit', L); return { touch, untouchedFar: far, shot, eventsAfterSecondShot: twice, secBeats: beats, spot: typeof spot === 'function' ? spot() : spot }; })()`],
  ['edges', `(async () => { const M = __w1, I = W1C.inst, R = {}, P = player;
    for (const [f, du, dv, to] of [['+y', 1, 0, '+x'], ['+x', 0, -1, '-y'], ['-x', 0, -1, '-y'], ['+z', 1, 0, '+x'], ['-z', -1, 0, '-x'], ['-x', 0, 1, '+y']]) { const F = W1CFACE[f];
      await M.dropOn(f, du * 13, dv * 13); const s0 = M.snap(); const w = new THREE.Vector3(...F[1]).multiplyScalar(du).addScaledVector(new THREE.Vector3(...F[2]), dv).applyQuaternion(I.g.quaternion);
      const l = w.clone().applyQuaternion(GF.Qd.clone().invert()); P.yaw = camYaw = Math.atan2(l.x, l.z); const N1 = new THREE.Vector3(...W1CFACE[to][0]).applyQuaternion(I.g.quaternion).round();
      let prev = GF.up.clone(), mx = 0, air = 0, lost = false, stall = 0, slow = 0, p0 = P.pos.clone(), dist = 0, last = P.pos.clone();
      await M.run(150, (i, P) => { keys.KeyW = true; const a = GF.up.angleTo(prev); prev.copy(GF.up); mx = Math.max(mx, a); if (!P.grounded) air++; if (GF.orb.own === 'world') lost = true; dist += P.pos.distanceTo(last); last.copy(P.pos); if (i > 15) { if (P.vel.length() < 1) slow++; else slow = 0; stall = Math.max(stall, slow); } });
      keys.KeyW = false; const e = M.snap(); R[f + '->' + to] = { start: s0.g && s0.own !== 'world', walked: +dist.toFixed(1), airFrames: air, lostOwner: lost, maxUpTurnDeg: +(mx * 180 / Math.PI).toFixed(2), longestStallFrames: stall, endUp: e.up, onNextFace: GF.up.dot(N1) > .99, grounded: e.g === 1 }; }
    return R; })()`],
  ['edgedbg', `(async () => { const M = __w1, I = W1C.inst, P = player, out = {};
    for (const [f, du, dv] of [['-y', -1, 0], ['+y', 1, 0]]) { const F = W1CFACE[f]; await M.dropOn(f, du * 13, dv * 13); const w = new THREE.Vector3(...F[1]).multiplyScalar(du).addScaledVector(new THREE.Vector3(...F[2]), dv).applyQuaternion(I.g.quaternion);
      const l = w.clone().applyQuaternion(GF.Qd.clone().invert()); P.yaw = camYaw = Math.atan2(l.x, l.z); const tr = [];
      await M.run(60, (i, P) => { keys.KeyW = true; if (i % 4 === 0) { const d = P.pos.clone().sub(I.c); tr.push([i, +d.dot(w).toFixed(1), +d.dot(new THREE.Vector3(...F[0])).toFixed(1), +P.vel.length().toFixed(1), P.grounded ? 1 : 0, +P.yaw.toFixed(2)]); } });
      keys.KeyW = false; out[f] = { w: w.toArray(), l: l.toArray().map(v => +v.toFixed(2)), tr }; } return out; })()`],
  ['hits', `(async () => { const M = __w1, I = W1C.inst; w1CubeUnlight(I); await M.run(3); const R = {};
    const pm = new THREE.Vector3(...W1CFACE['+y'][0]).multiplyScalar(I.h + 1).add(new THREE.Vector3(12, 0, 12)).applyQuaternion(I.g.quaternion).add(I.c);   /* a mass top on the top face */
    I.flash = 0; const surf = bulletHit(pm, new THREE.Vector3(0, -1, 0), 1); R.shotOnMass = { flash: +I.flash.toFixed(2), lit: I.lit, surf };
    await M.run(12); R.flashAfter12f = +(I.flash || 0).toFixed(2);
    let ev = 0; const L = () => ev++; window.addEventListener('sec:nodeLit', L); explode(I.nodePos.clone().addScaledVector(I.nodeUp, 2.5), 2.3, 1); await M.run(3); window.removeEventListener('sec:nodeLit', L);
    R.blastAtNode = { lit: I.lit, how: I.litHow, events: ev, flash: +I.flash.toFixed(2) }; w1CubeUnlight(I);
    explode(I.c.clone().add(new THREE.Vector3(0, 200, 0)), 2.3, 1); R.blastFarAway = { lit: I.lit }; return R; })()`],
  ['cprog', `(async () => { const M = __w1, I = W1C.inst, C = JAX.CPROG, R = { atStart: { n: C.n, log: C.log.slice(-12).map(x => typeof x === 'string' ? x.slice(0, 90) : JSON.stringify(x).slice(0, 90)) } }; const n0 = C.n;
    W1C.noPrep = true; const U = I.units.find(U => !U.broken && U.RI.kind === 'mass'); bulletHit(U.box.getCenter(new THREE.Vector3()), new THREE.Vector3(0, -1, 0), 1);
    explode(I.c.clone().add(new THREE.Vector3(0, I.h + 3, 10)), 4, 1); await M.run(40); W1C.noPrep = false;
    R.afterBreaks = { newInPlay: C.n - n0, log: C.log.slice(-(C.n - n0 || 1)).map(x => typeof x === 'string' ? x.slice(0, 120) : JSON.stringify(x).slice(0, 120)) }; return R; })()`],
  ['prep', `(async () => { const M = __w1, I = W1C.inst, R = {}, pg = () => (renderer.info.programs || []).length, p0 = pg(), fw = (f, u, v, up) => { const F = W1CFACE[f]; return new THREE.Vector3(...F[0]).multiplyScalar(I.h + up).addScaledVector(new THREE.Vector3(...F[1]), u).addScaledVector(new THREE.Vector3(...F[2]), v).applyQuaternion(I.g.quaternion).add(I.c); };
    // 1 she stands in the +y face's channel: the blocks near her turn to cells in slices
    await M.dropOn('+y', 3, 9); W1C.prepMsMax = 0; const own = () => I.units.reduce((t, U) => t + (U.sid ? (structs.get(U.sid) || { size: 0 }).size : 0), 0); await M.run(150); R.prep = { prepped: I.units.filter(U => U.broken && U.prep).length, cubeCells: own(), worstPrepSliceMs: +W1C.prepMsMax.toFixed(1), stillOnCube: GF.orb.own !== 'world', grounded: player.grounded };
    // 2 a shot into a PREPPED block near her: only the game's carve
    const U = I.units.find(U => U.broken && U.prep && U.sid); if (U) { const cl = cells.get([...structs.get(U.sid)].pop()), p = new THREE.Vector3((cl.i + .5) * CELL, (cl.j + .5) * CELL, (cl.k + .5) * CELL), n0 = structs.get(U.sid).size;
      const t0 = performance.now(), sf = bulletHit(p, new THREE.Vector3(0, -1, 0), 1); R.shotPrepped = { ms: +(performance.now() - t0).toFixed(2), surf: sf, cellsCarved: n0 - structs.get(U.sid).size, kind: U.RI.kind }; }
    // 3 a shot into an UNPREPPED block far from her (the +x face): it turns to cells on the spot
    { W1C.noPrep = true; const q = I.units.find(U => !U.broken && U.box.distanceToPoint(fw('+x', 0, 0, 0)) < 30 && U.RI.kind === 'mass'); const p = q.box.getCenter(new THREE.Vector3()); const t0 = performance.now(); bulletHit(p, new THREE.Vector3(-1, 0, 0), 1); R.shotUnprepped = { ms: +(performance.now() - t0).toFixed(1), cells: W1C.lastBreak && W1C.lastBreak.cells }; W1C.noPrep = false; }
    // 4 she leaves (the -y face): the undamaged prepped blocks go back to the kit, in slices
    const before = I.units.filter(U => U.broken && U.prep).length; await M.dropOn('-y', 3, 9); W1C.prepMsMax = 0; await M.run(240);
    R.revert = { preppedBefore: before, preppedOnPlusY: I.units.filter(U => U.broken && U.prep && U.box.getCenter(new THREE.Vector3()).y > I.c.y + 20).length, preppedNow: I.units.filter(U => U.broken && U.prep).length, worstSliceMs: +W1C.prepMsMax.toFixed(1), cubeCells: own() };
    // 5 the far LOD: a broken block's box is gone from it
    { const ci = I.units.find(U => U.broken && !U.prep && U.RI.kind === 'mass').cols[0], lb = I.asm.lodBox.get(ci), P = I.lodG.children[0].geometry.attributes.position; let z = true; for (let k = lb * 3; k < (lb + 36) * 3; k++) if (P.array[k] !== 0) z = false; R.lodShowsBreak = z; }
    R.newPrograms = pg() - p0; return R; })()`],
  ['melee', `(async () => { const M = __w1, I = W1C.inst, R = {}, P = player; W1C.noPrep = true;
    // MELEE: she stands in a +y channel beside an intact block, facing it, and swings (unarmed smash + the armed melee)
    await M.dropOn('+y', 3, 9); const U = I.units.filter(U => !U.broken && U.RI.kind === 'mass').sort((a, b) => a.box.distanceToPoint(P.pos) - b.box.distanceToPoint(P.pos))[0];
    const d0 = U.box.distanceToPoint(P.pos), tgt = U.box.clampPoint(P.pos, new THREE.Vector3()), w = tgt.clone().sub(P.pos), l = w.clone().applyQuaternion(GF.Qd.clone().invert()); P.yaw = camYaw = Math.atan2(l.x, l.z);
    await M.run(60, (i, P) => { keys.KeyW = true; if (U.box.distanceToPoint(P.pos) < .9) return false; }); keys.KeyW = false; const d1 = U.box.distanceToPoint(P.pos);
    if (!window.__msw) { window.__msw = 1; const f = melSweep; melSweep = function () { window.__mswN = (window.__mswN || 0) + 1; return f.apply(this, arguments); }; } window.__mswN = 0;
    let used = 'weapon ' + weapon(); try { meleeGo(null, true); used += ' meleeGo mel=' + !!P.mel; } catch (e) { used += ' err ' + e.message.slice(0, 80); }
    await M.run(40); used += ' sweeps=' + window.__mswN; if (!U.broken) { try { input.fist = true; await M.run(2); input.fist = false; await M.run(40); used += ' fist sweeps=' + window.__mswN; } catch (e) {} } R.melee = { used, distToBlock: +d0.toFixed(2), walkedTo: +d1.toFixed(2), broken: U.broken, cellsLaid: U.n0 || 0, carved: U.sid ? (U.n0 - (structs.get(U.sid) || { size: 0 }).size) : 0, lastBreak: W1C.lastBreak };
    W1C.noPrep = false;
    // REVERT: cap 1 undamaged prepped block; she preps on +y, moves to -y; the +y ones go back to the kit
    W1C.prepMax = 1; await M.dropOn('+z', 3, 9); await M.run(120); const pre = I.units.filter(U => U.broken && U.prep && w1cUndamaged(U)), S0 = STATIC.length;
    await M.dropOn('-z', 3, 9); await M.run(240); const back = pre.filter(U => !U.broken);
    R.revert = { preppedOnPlusZ: pre.length, backToKit: back.length, kitShown: back.every(U => !U.RI.hidden), collidersBack: back.every(U => U.cols.every(ci => STATIC.includes(I.colStat[ci]))), cellsLeft: back.reduce((t, U) => t + (U.rev ? -1 : 0), 0), worstSliceMs: +(W1C.prepMsMax || 0).toFixed(1) };
    W1C.prepMax = 4; return R; })()`],
  ['breaks', `(async () => { const M = __w1, I = W1C.inst, R = {}, fw = (f, u, v, up) => { const F = W1CFACE[f]; return new THREE.Vector3(...F[0]).multiplyScalar(I.h + up).addScaledVector(new THREE.Vector3(...F[1]), u).addScaledVector(new THREE.Vector3(...F[2]), v).applyQuaternion(I.g.quaternion).add(I.c); };
    const unitAt = p => I.units.find(U => U.box.containsPoint(p)), nC = () => cells.size, nS = () => STATIC.length;
    // 1 a SHOT into a whole block (the +y face): it turns to cells, the shot carves one
    { let U = null, p = null; for (const [u, v] of [[12, 12], [-12, 12], [12, -12], [-12, -12], [10, 14], [14, 10]]) { const q = fw('+y', u, v, .9); U = unitAt(q); if (U) { p = q; break; } }
      const c0 = nC(), s0 = nS(); const surf = bulletHit(p.clone(), new THREE.Vector3(0, -1, 0).applyQuaternion(I.g.quaternion), 1); await M.run(2);
      R.shot = { broken: U.broken, cellsAdded: nC() - c0, staticsGone: s0 - nS(), surf, lastBreak: W1C.lastBreak }; }
    // 2 a GRENADE-size blast (R 2.3) and a ROCKET-size one (R 4) on the +x face's quadrants
    for (const [lbl, u, v, Rr] of [['grenade', 12, 12, 2.3], ['rocket', -12, -12, 4]]) { W1C.lastBlast = null; const c0 = nC(), t0 = performance.now(); explode(fw('+x', u, v, 2.6), Rr, 1); const ms = performance.now() - t0; await M.run(3);
      R[lbl] = { R: Rr, totalMs: +ms.toFixed(1), ...(W1C.lastBlast || {}), cellsNow: nC() - c0 }; }
    // 3 she STANDS on the cells (a cell top) and in the blast hole (the skin under it)
    { const top = await M.dropOn('+x', -12, -12, 9); R.inTheHole = { standsAt: M.snap().skin, onCube: GF.orb.own !== 'world' }; }
    // 4 the whole +x face blasted: 9 rockets over its quadrants -> cells, draws, tris
    const c0 = nC(); for (const u of [-13, 0, 13]) for (const v of [-13, 0, 13]) explode(fw('+x', u, v, 3), 4, 1); await M.run(4);
    let sh = 0; for (const Mx of SHARDS.values()) if (Mx.visible && Mx.count && Mx.userData.sk && Mx.userData.sk.startsWith('stone')) sh++;
    R.faceBlasted = { cellsAdded: nC() - c0, w1cubeCellsTotal: W1C.cellsN, blocksBroken: I.brokenN + '/' + I.units.length, stoneShardsDrawn: sh, worstCellifyMs: +W1C.cellMs.toFixed(1) };
    return R; })()`],
  ['nodewalk', `(async () => { const M = __w1, I = W1C.inst, P = player, R = {}; w1CubeUnlight(I); const F = W1CFACE['-x'];
    // the node by WALKING: down the -x face's channel arm, up the centre frame's two steps (.5 m, then +.45), into the node
    await M.dropOn('-x', 0, 16); const w = new THREE.Vector3(...F[2]).multiplyScalar(-1).applyQuaternion(I.g.quaternion), l = w.clone().applyQuaternion(GF.Qd.clone().invert()); P.yaw = camYaw = Math.atan2(l.x, l.z);
    let air = 0, t = -1; await M.run(150, (i, P) => { keys.KeyW = true; if (!P.grounded) air++; if (I.lit && t < 0) t = i; if (I.lit && i > t + 5) return false; }); keys.KeyW = false;
    R.walkToNode = { lit: I.lit, how: I.litHow, seconds: t >= 0 ? +(t / 30).toFixed(1) : null, airFrames: air };
    // the face neon API: dark, then lit again
    w1CubeFace(I, '+x', false); const pk = I.asm.byList.pink.geometry.attributes.position.array; let z = 0; for (let k = 0; k < pk.length; k++) if (pk[k] === 0) z++; w1CubeFace(I, '+x', true); let z2 = 0; for (let k = 0; k < pk.length; k++) if (pk[k] === 0) z2++;
    R.faceApi = { zeroedWhenDark: z, zeroedWhenLit: z2 }; return R; })()`],
  ['fall', `(async () => { const M = __w1, P = player; const D0 = await M.dropOn('-y', 4, 4); const s0 = M.snap(); const dtr = D0.tr.filter((f, i) => i < 8 || i % 10 === 0); P.hp = HP.max; const hp0 = P.hp; W1C.lastFall = null; JET.fuel = JET.max;
    let esc = null, t = 0; const tr = await M.run(30 * 14, (i, P) => { if (i === 1) { input.jump = true; input.jumpSide = 'K'; } keys.Space = i > 2 && i < 90; if (!esc && GF.orb.own === 'world') esc = { i, skin: +orbDist(W1C.inst.body, P.pos).toFixed(2), hAboveSlab: +(P.pos.y - W1C.origin[1]).toFixed(1) }; if (W1C.lastFall) return false; });
    keys.Space = false; const slab = M.snap(); await M.run(20); return { dtr, onBottom: s0, escape: esc, fall: W1C.lastFall, hp0, hpEnd: P.hp, down: !!P.down, end: M.snap(), upEnd: GF.up.toArray(), kind: GF.kind }; })()`],
];
const SHOTS = [ // [name, setup js] -- camHook views (fixed cameras) + her own camera
  ['wide', `(() => { const I = W1C.inst, c = I.c; DBG.camHook = cam => { cam.position.set(c.x + 120, c.y - 30, c.z - 90); cam.lookAt(c.x - 10, c.y - 8, c.z); }; })()`],
  ['tower', `(() => { JAX.w1c.home(); const P = player, c = W1C.inst.c; DBG.camHook = cam => { const d = new THREE.Vector3(c.x - P.pos.x, 0, c.z - P.pos.z).normalize(); cam.position.copy(P.pos).addScaledVector(d, -5).add(new THREE.Vector3(1.5, 1.6, 0)); cam.lookAt(c.x + 10, c.y - 14, c.z); }; })()`],
  ['nodeface', `(() => { const I = W1C.inst, p = I.nodePos, n = I.nodeUp; DBG.camHook = cam => { cam.position.copy(p).addScaledVector(n, 26).add(new THREE.Vector3(0, 9, -14)); cam.lookAt(p); }; })()`],
  ['under', `(() => { const I = W1C.inst, c = I.c; DBG.camHook = cam => { cam.position.set(c.x + 40, c.y - 75, c.z + 50); cam.lookAt(c.x, c.y - 10, c.z); }; })()`],
  ['onface', `(async () => { DBG.camHook = null; await __w1.dropOn('+y', 2, -15); player.yaw = camYaw = Math.PI; for (let i = 0; i < 40; i++) await __w1.fr(); })()`],
  ['edge', `(() => { const I = W1C.inst, c = I.c; DBG.camHook = cam => { cam.position.set(c.x + 34, c.y + 30, c.z - 14); cam.lookAt(c.x + 18, c.y + 22, c.z - 2); }; })()`],
  ['nodelit', `(() => { const I = W1C.inst; JAX.w1c.light(I, 'frame'); const p = I.nodePos, n = I.nodeUp; DBG.camHook = cam => { cam.position.copy(p).addScaledVector(n, 9).add(new THREE.Vector3(0, 4, -6)); cam.lookAt(p); }; })()`],
  ['intact', `(() => { const I = W1C.inst, c = I.c; DBG.camHook = cam => { cam.position.set(c.x + 62, c.y + 14, c.z - 30); cam.lookAt(c.x + 20, c.y, c.z); }; })()`],
  ['blasted', `(() => { const I = W1C.inst, c = I.c, F = W1CFACE['+x']; for (const u of [-13, 0, 13]) for (const v of [-13, 13]) explode(new THREE.Vector3(...F[0]).multiplyScalar(I.h + 3).addScaledVector(new THREE.Vector3(...F[1]), u).addScaledVector(new THREE.Vector3(...F[2]), v).applyQuaternion(I.g.quaternion).add(c), 4, 1);
    DBG.camHook = cam => { cam.position.set(c.x + 62, c.y + 14, c.z - 30); cam.lookAt(c.x + 20, c.y, c.z); }; })()`],
  ['cellsclose', `(() => { const I = W1C.inst, U = I.units.find(U => U.broken && !U.prep && U.RI.kind === 'mass'); const c = U.box.getCenter(new THREE.Vector3()), n = c.clone().sub(I.c), ax = ['x', 'y', 'z'].reduce((m, k) => Math.abs(n[k]) > Math.abs(n[m]) ? k : m, 'x'), o = new THREE.Vector3(); o[ax] = Math.sign(n[ax]) * 7;
    DBG.camHook = cam => { cam.position.copy(c).add(o).add(new THREE.Vector3(0, ax === 'y' ? 0 : 2.5, 3)); cam.lookAt(c); }; })()`],
  ['far', `(() => { const I = W1C.inst, c = I.c; DBG.camHook = cam => { cam.position.set(c.x + 190, c.y + 40, c.z - 150); cam.lookAt(c.x, c.y, c.z); }; })()`],
];
const srv = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: ROOT, stdio: 'ignore' });
(async () => { await W(800); const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try { const c = await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: FR ? 2 : 1, isMobile: true, hasTouch: true }), p = await c.newPage();
    p.on('pageerror', e => console.error('pageerror', e.message.slice(0, 200))); p.on('console', m => { if (/w1cube|TPDBG/.test(m.text())) console.error('console', m.text().slice(0, 300)); });
    await p.route(/src\/12r_court\.js/, async r => { const res = await r.fetch(), t = await res.text(); await r.fulfill({ response: res, body: t + '\n;window.__ev = s => eval(s);\n' }); });
    await p.goto(`http://localhost:${PORT}/index.html?sb=w1cube&go=1&noacct`); const t0 = Date.now();
    for (let i = 0; i < 600; i++) { if (await p.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && window.__ev && window.__ev('W1C.inst'))).catch(() => false)) break; await W(1000); }
    console.error('w1cube: in play after', Math.round((Date.now() - t0) / 1000), 's'); console.log(JSON.stringify({ build: await p.evaluate(() => window.__ev('BUILD')) }));
    await p.evaluate(s => window.__ev(s), LIB);
    if (FR) { for (const night of [false, true]) { await p.evaluate(n => window.__ev(`W1C.night = ${n}; TIME.mode = ${n} ? 'NIGHT' : 'DAY'; 0`), night); await W(4000);
        for (const [name, js] of SHOTS) { if (only.length && !only.includes(name)) continue; await p.evaluate(s => window.__ev(s), js); await W(3500);
          const info = await p.evaluate(() => window.__ev(`(() => { const I = W1C.inst; const a = [renderer.info.render.calls, renderer.info.render.triangles]; I.g.visible = false; return a; })()`)); await W(1200);
          const off = await p.evaluate(() => window.__ev(`(() => { const a = [renderer.info.render.calls, renderer.info.render.triangles]; W1C.inst.g.visible = true; return a; })()`)); await W(1200);
          await p.evaluate(() => { const cv = document.querySelector('canvas.maincv') || document.querySelector('canvas'); for (const e of document.querySelectorAll('body *')) if (e !== cv && !e.contains(cv)) e.style.setProperty('visibility', 'hidden', 'important'); });
          const f = `images/feedback/w1cube_${name}_${night ? 'night' : 'day'}.jpg`; await p.screenshot({ path: join(ROOT, f), type: 'jpeg', quality: 82 });
          console.log(JSON.stringify({ shot: f, frame: { draws: info[0], tris: info[1] }, pieceOff: { draws: off[0], tris: off[1] }, piece: { draws: info[0] - off[0], tris: info[1] - off[1] } }));
          const k = SHOTS.findIndex(x => x[0] === name); SH.parts[k] = { label: name.toUpperCase() + (name === 'far' ? ' (the far LOD)' : ''), draws: info[0] - off[0], tris: info[1] - off[1] }; (SH.shots[k] = SH.shots[k] || {})[night ? 'n' : 'd'] = join(ROOT, f); }
        await p.evaluate(() => window.__ev(`(() => { DBG.camHook = null; JAX.w1c.rebuild(); return 0; })()`)); await W(3000); }
      writeFileSync(process.env.W1CK_TMP ? process.env.W1CK_TMP + '/w1cube_sheet.json' : '/tmp/w1cube_sheet.json', JSON.stringify(SH)); execFileSync('python3', [join(ROOT, 'tools/w1ck_sheet.py'), process.env.W1CK_TMP ? process.env.W1CK_TMP + '/w1cube_sheet.json' : '/tmp/w1cube_sheet.json', ROOT], { stdio: 'inherit' });
      await p.evaluate(() => window.__ev('DBG.camHook = null; W1C.night = false; TIME.mode = "DAY"; 0')); }
    for (const [name, src] of EXP) { if (FR && !only.includes(name)) continue; if (!FR && only.length && !only.includes(name)) continue; const t = Date.now();
      const r = await p.evaluate(s => window.__ev(s).then(v => JSON.stringify(v)), src).catch(e => JSON.stringify({ error: e.message.slice(0, 300) }));
      console.log(JSON.stringify({ [name]: JSON.parse(r) })); console.error('w1cube:', name, Math.round((Date.now() - t) / 1000), 's');
      if (name === 'launch' && FR) { await p.screenshot({ path: join(ROOT, 'images/feedback/w1cube_landed_day.jpg'), type: 'jpeg', quality: 82 }); } } }
  finally { await b.close(); srv.kill(); } })().catch(e => { console.error('w1cube:', e.message); srv.kill(); process.exit(1); });
