// ================================================================ THE PAINTED WALLS: Colin's carved pictures put up in the city with the decal kit (docs/PAINTED_STYLE.md)
//   Each spot is chosen: one big one on a blank wall or a closed shutter, two small ones tucked round it, one mark on the ground that leads to the pump plate. NONE in the night alley and no footprints anywhere: Colin, Dec 24, "they look horrible... so cheap".
//   One place = one draw, shut off past its own distance. No picture twice in one view. Perf CITY/LOOK: DECALS + STREET ART. Debug: JAX.walls (put again after a change of WALLS.spots: JAX.walls.redo())
const WALLS = { done: false, P: {}, err: null, t: 0, n: 0 };
{ const W = WALLS, HP = Math.PI / 2;
  /* a big one with its small ones: ids, middle, the way the wall looks (a turn), width */
  const at = (pl, ids, p, f, w, o = {}) => ids.length > 1 ? DECAL.cluster(ids, p, f, w, { place: pl, ...o }) : DECAL.put(ids[0], p, f, w, o.turn || 0, null, { place: pl, ...o });
  /* the shop row: every closed shutter is somebody's canvas (12zb_front, STF.plan) */
  W.row = () => { const O = RD.O, SETS = [['hornskull', 'zee', 'bolt'], ['twosnake'], ['patchcat', 'zag'], ['lasheye', 'tooth'], ['crow', 'bulb'], ['wave', 'fishbone'], ['cactus'], ['dizzy', 'moon']]; let n = 0; W.at.row = [O.x - 125, O.z + 120, 95];
    STF.plan.forEach((B, i) => { const x = B.x + B.w / 2, z = B.s > 0 ? STF.zN + (naaH(i, 3) - .5) * .5 : STF.zS - (naaH(i, 5) - .5) * .5; if (B.g === undefined) return; for (const [sx, sw, k] of B.shops) if (k === -1) { const S = SETS[n++ % SETS.length], lx = sx + sw / 2; at('row', S, [O.x + x + B.s * lx, B.g + 1.5, O.z + z - B.s * .16], B.s > 0 ? 0 : Math.PI, Math.min(sw * .62, 2.3), { torn: .12, seed: n }); } }); return n; };
  W.city = () => { const O = RD.O, g = (x, z, y = 0) => [O.x + x, stHW(O.x + x, O.z + z) + y, O.z + z]; W.at.pit = [O.x - 40, O.z + 88, 62];
    if (typeof MK !== 'undefined' && MK.on && MK.F) { /* the pit: the way down to the plate, a skull with a flower on the south wall */ at('pit', ['arrow'], mkW([-35.5, .02, 97.3]), 'floor', 2.6, { turn: Math.PI, long: 1.5, torn: .15 }); at('pit', ['flowerskull', 'spider', 'kite'], mkW([-38, 2.5, 103.66]), Math.PI, 2.7, { torn: .12 }); } };
  W.at = {}; W.go = () => { const c = typeof STF !== 'undefined' && STF.on && RD.city && RD.O; if (c && !NA.sb) { W.city(); W.row(); } };
  W.redo = () => { for (const k in W.at) DECAL.clear(k); W.go(); };
  update = (f => function (dt) { const r = f.apply(this, arguments); if (!CARVED.on || W.err) return r; try { W.t += dt;
    /* once she walks about (never at the door of a load), then twice a second: which places are near */ if (!W.done) { if (W.t > 3 && !(typeof WARMUP !== 'undefined' && WARMUP.hold) && (NA.sb ? NA.built : typeof STF !== 'undefined' && STF.on && RD.city && RD.O && STF.plan[0].g !== undefined)) { W.done = true; W.go(); } }
    else if (performance.now() > W.n) { W.n = performance.now() + 400; if (DECAL.D) for (const k in W.at) { const p = DECAL.D.places[k], [x, z, R] = W.at[k]; if (p) { p.on = Math.hypot(camera.position.x - x, camera.position.z - z) < R; if (p.mesh && !p.on) p.mesh.visible = false; } } } } catch (e) { W.err = String(e && e.stack || e); console.warn('WALLS', e); } return r; })(update);
  setTimeout(() => { if (window.JAX) window.JAX.walls = W; }, 60); }
