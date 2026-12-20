// ---------------------------------------------------------------- THE THREE-HIT RULE (2274, his: "the game built around the grenade" -- "a grenade next to a generator
// doesn't blow it up"). ONE TABLE: what an ordinary thing takes, in HITS (a hit = one pistol round's damage, PISTOL.dmg): the walkers / golems, spiders,
// flyers, wasps, the floater (kasa / octo body), the hive GENERATORS (05d hubs: were 24 hp, and a blast only reached an AWAKE base's hubs -- a grenade
// beside a sleeping base's generator did nothing) and the turret clam. And the GRENADE: anything ordinary inside TRH.close x the blast radius (+ its own
// body radius) dies OUTRIGHT; the rest of the radius deals TRH.ring hits (the falloff). BOSSES and ARMOUR are the exception and SHOW it: a round on the
// boss robot sparks and goes TINK (an armoured thing's own code does the same: 04g's plated flyer). Perf DEBUG: THREE-HIT RULE ON / OFF (jax.trh).
const TRH = { on: (() => { try { return localStorage.getItem('jax.trh') !== 'OFF'; } catch (e) { return true; } })(), close: .65, ring: 2,
  hits: { golem: 3, spider: 3, flyer: 3, wasp: 2, kasa: 3, gen: 3, clam: 3 }, was: null, n: { kill: 0, ring: 0, gen: 0 } };
function trhApply() { const H = TRH.hits, u = (typeof PISTOL !== 'undefined' && PISTOL.dmg) || 1;
  if (!TRH.was) TRH.was = { golem: GOLEM.hp, spider: SPIDER.ball.hp, flyer: FLYER.hp, wasp: WASP.hp, kasa: KASA.hp, gen: HIVE.hubHp, clam: typeof CLAM !== 'undefined' ? CLAM.hits : 3 };
  const v = TRH.on ? H : TRH.was; GOLEM.hp = v.golem * (TRH.on ? u : 1); SPIDER.ball.hp = v.spider * (TRH.on ? u : 1); FLYER.hp = v.flyer * (TRH.on ? u : 1); WASP.hp = v.wasp * (TRH.on ? u : 1); KASA.hp = v.kasa * (TRH.on ? u : 1);
  HIVE.hubHp = v.gen * (TRH.on ? u : 1);   /* (the clam keeps its own CLAM HITS TO CLOSE, 3 by default; a close grenade folds it) */
  try { for (const S of HIVE.live) for (const h of S.hubs) if (h.alive && !h.beacon && !h.thr) h.hp = Math.min(h.hp, HIVE.hubHp); } catch (e) {}
  try { if (TRH.on) for (const G of golems) if (G.alive && !trhBoss(G) && !G.kasa && !G.flyer && !G.wasp && !G.spider && !G.centi && G.hp < GOLEM.hp) G.hp = GOLEM.hp; } catch (e) {} }   /* the boot's golems (spawned before this ran) */
const trhBoss = G => !!(G.robot || G.boss || G.armour);   /* the exceptions: the boss robot, anything plated (the walkers wear the mech skin: ordinary) */
explode = (ex => function (p, R = 2.3, power = 1) { try { if (TRH.on && power > 0) { const rc = R * TRH.close;
      for (const G of [...golems]) { if (!G.alive || !G.pos || trhBoss(G) || G.centi) continue; const d = Math.hypot(G.pos.x - p.x, G.pos.y + (G.cy || .6) - p.y, G.pos.z - p.z);
        if (d < rc + (G.r || .9)) { BLASTHIT.on = true; try { hurtGolem(G, 999, G.pos.clone().sub(p), p.clone()); TRH.n.kill++; } finally { BLASTHIT.on = false; } } }   /* CLOSE: dead */
      for (const S of HIVE.live) for (const H of S.hubs) { if (!H.alive || H.beacon || H.thr) continue; const d = H.c.distanceTo(p);
        if (d < rc + 1.4) { hiveHurt(H, 999, H.c.clone().lerp(p, .3)); TRH.n.gen++; } else if (d < R + 1.4 && !S.awake) hiveHurt(H, TRH.ring, H.c.clone().lerp(p, .3)); }   /* the generators, awake or not */
      try { if (typeof CLAM !== 'undefined') for (const C of CLAM.list) if ((C.st === 'open' || C.st === 'opening') && p.distanceTo(C.root.position) < rc + 1.3) clamHurt(C, CLAM.hits, C.lastEye.clone(), 'blast'); } catch (e) {} } } catch (e) { if (!TRH.err) { TRH.err = 1; console.warn('trh', e); } }
  return ex.apply(this, arguments); })(explode);
/* the falloff ring: an ordinary thing in reach but not close takes TRH.ring hits (03 explode's own hit is 3 x blast: kept for the bosses) */
hurtGolem = (hg => function (G, dmg, push, at) { if (TRH.on && BLASTHIT.on && dmg === 3 && G && !trhBoss(G) && !G.kasa) { TRH.n.ring++; return hg.call(this, G, TRH.ring * ((typeof PISTOL !== 'undefined' && PISTOL.dmg) || 1), push, at); } return hg.apply(this, arguments); })(hurtGolem);
/* the boss SHOWS its armour: a round sparks + TINKs */
robotHurt = (rh => function (R, dmg, push, at) { try { if (TRH.on && !BLASTHIT.on && R && R.alive && !R.dying) { const p = at || R.root.position.clone().setY(R.root.position.y + 2.6); sfxSet('ping', .3, 1.7, 2.1);
      for (let q = 0; q < 5; q++) spark(p, new THREE.Vector3(rand(-4, 4), rand(1, 4), rand(-4, 4)), rand(.15, .3), rand(.2, .3), q % 4, [2.6, 2.2, 1.6], { drag: 3 }); } } catch (e) {} return rh.apply(this, arguments); })(robotHurt);
/* (never at module scope: SPIDER / HIVE / CLAM are later parts' consts) */
setTimeout(() => { trhApply(); if (window.JAX) window.JAX.trh = TRH; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'THREE-HIT RULE: ' + (TRH.on ? 'ON (3 hits / a close grenade kills; bosses + armour excepted)' : 'OFF (the old hp)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); TRH.on = !TRH.on; trhApply(); try { localStorage.setItem('jax.trh', TRH.on ? 'ON' : 'OFF'); } catch (er) {} l(); }); perfRow('DEBUG', b); }, 0);
