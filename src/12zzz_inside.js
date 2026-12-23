// ================================================================ BUILDINGS YOU CAN GO INSIDE (the hook; docs/INSIDE.md). The kit and the rooms live in src/inside/*.js and are fetched only when one is asked for:
//   ?sb=<id> = that building on its own plot. JAX.inside.open(id, { x, y, z, q }) = stood anywhere in the world (the sill of its front door, quarter turns; she walks in along +z at q 0). The showroom's rows load the same way.
const INS = { rooms: { arcade: ['LAST LIFE', 'THE ARCADE'] }, sb: '', live: [], kit: null, err: null, booted: false, own: /[?&]sb=([\w-]+)/.exec(location.search) };
INS.sb = INS.own && INS.rooms[INS.own[1]] ? INS.own[1] : '';
INS.G = { THREE, scene, renderer, STATIC, BUILD, input, keys, get player() { return player; }, get camera() { return camera; }, get camYaw() { return camYaw; }, set camYaw(v) { camYaw = v; }, get root() { return root; }, get clock() { return clock; }, get AC() { return AC; }, get selecting() { return selecting; }, OUT: () => OUT(),
  day: () => { try { martHour(); } catch (e) {} return [ST.U, STT.U]; }, sfx: (...a) => { try { return sfxSet(...a); } catch (e) {} }, debris: (...a) => { try { spawnDebris(...a); } catch (e) {} }, loot: (...a) => { try { lootDrop(...a); } catch (e) {} }, hemi, sun, fill, tap: () => cueTap(), pads, hl: HLGROUND };
INS.v = '';   /* (tools/inside.mjs: a new copy of the files without a new page) */
INS.load = id => (INS.kitP || (INS.kitP = import(new URL('./src/inside/kit.js?v=' + BUILD + INS.v, document.baseURI).href).then(m => INS.kit = m.default(INS.G)))).then(K => K.defs[id] ? K : import(new URL('./src/inside/' + id + '.js?v=' + BUILD + INS.v, document.baseURI).href).then(m => { K.defs[id] = m.default(K); return K; }));
INS.open = async (id, at = {}) => { const K = await INS.load(id), R = await K.make(id, at); INS.live.push(R); return R; };
/* the hooks, only from the first building on (nothing runs in the game without one) */
INS.again = async () => { for (const R of INS.live.splice(0)) INS.kit.drop(R); INS.kitP = null; INS.err = null; INS.v = '.' + Date.now(); const R = await INS.open(INS.sb, { x: 0, y: 600, z: 0, q: INS.q || 0, stage: true }); INS.kit.home(R); return true; };
INS.wire = () => { if (INS.wired) return; INS.wired = true; const K = () => INS.kit, L = INS.live, bad = e => { INS.err = String(e && e.stack || e).slice(0, 400); };
  bulletHit = (f => function (p, dir) { try { if (p) for (const R of L) if (K().hit(R, p, 1, dir)) return 'block_metal'; } catch (e) { bad(e); } return f.apply(this, arguments); })(bulletHit);
  melSweep = (f => function (m) { const r = f.apply(this, arguments); if (m && m.last) try { for (const b of m.last) if (!m.hitT.has(INS)) for (const R of L) if (K().hit(R, b, 3)) { m.hitT.set(INS, m.t); break; } } catch (e) { bad(e); } return r; })(melSweep);
  slamImpact = (f => function (p) { try { for (const R of L) K().blast(R, p, 2.4); } catch (e) { bad(e); } return f.apply(this, arguments); })(slamImpact);
  explode = (f => function (p, r = 2.3) { try { for (const R of L) K().blast(R, p, r); } catch (e) { bad(e); } return f.apply(this, arguments); })(explode);
  ugFloor = (f => function (x, z, y) { for (const R of L) { const g = K().floor(R, x, z, y); if (g !== null) return g; } return f.apply(this, arguments); })(ugFloor);
  readInput = (f => function () { const r = f.apply(this, arguments); try { K().input(); } catch (e) { bad(e); } return r; })(readInput);
  scopeCam = (f => function (c) { const r = f.apply(this, arguments); try { K().cam(c); } catch (e) { bad(e); } return r; })(scopeCam);
  ridePromptWant = (f => function () { return f.apply(this, arguments) || (selecting ? null : K().prompt()); })(ridePromptWant);
  cvFlowCut = (f => function () { return !!K().busy() || f.apply(this, arguments); })(cvFlowCut);
  update = (f => function (dt) { const r = f.apply(this, arguments); if (!selecting) try { K().tick(Math.min(dt, .1)); } catch (e) { bad(e); } return r; })(update); };
if (INS.sb) { INS.ready = INS.load(INS.sb).catch(e => { INS.err = 'load: ' + e.message; console.error('[inside]', e); });
  INS.boot = async () => { if (INS.booted) return; INS.booted = true; try { ENEMY.on = false; enemyHide(); } catch (e) {} await INS.ready; if (!INS.kit) return; INS.wire(); try { const R = await INS.open(INS.sb, { x: 0, y: 600, z: 0, q: 0, stage: true }); INS.kit.home(R); } catch (e) { INS.err = String(e.stack || e).slice(0, 500); console.error('[inside]', e); } };
  wuTextures = (f => async function () { try { await INS.boot(); } catch (e) {} return f.apply(this, arguments); })(wuTextures);   /* stood under the loading cover, before the scene compiles */
  update = (f => function () { if (!INS.booted && model && !selecting && !WARMUP.hold) INS.boot(); return f.apply(this, arguments); })(update); updateChunks = (f => function () { return; })(updateChunks); }
for (const id in INS.rooms) (window.SHOWPIECES = window.SHOWPIECES || []).push({ id: 'inside-' + id, name: INS.rooms[id][0], kind: 'CITY PIECES', size: 18, make: async () => { const K = await INS.load(id), R = await K.make(id, { show: true }); return { root: R.root, moves: R.def.moves ? Object.keys(R.def.moves) : [], play: m => R.def.moves[m](R), tick: dt => K.show(R, dt), dispose: () => K.drop(R) }; } });
setTimeout(() => { if (window.JAX) window.JAX.inside = INS; }, 80);
