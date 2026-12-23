// ================================================================ THE SHOWROOM'S FIRST ROWS: what the game already had, each as a piece for 12zzzzz_showroom (?sb=showroom). docs/SHOWROOM.md
// Only rows are made here; a piece is built when its make() is called. A new piece pushes its own row from its own file (docs/BIG_PUSH.md), not here.
const SRMP = (...r) => (window.SHOWPIECES = window.SHOWPIECES || []).push(...r);
/* things of the game that write their own place in WORLD numbers: root rides the lift, in = a child whose own zero is the world's */
function srmWorld() { const root = new THREE.Group(), inn = new THREE.Group(), p = new THREE.Vector3(); root.add(inn); return { root, inn, p, sync() { root.updateWorldMatrix(true, false); p.setFromMatrixPosition(root.matrixWorld); inn.position.copy(p).negate(); inn.updateMatrixWorld(); return p; } }; }

// ---- HER THROWN MACHINES (12zzx_hiveball): the real ones, on the real clock, without the throw
function srmHive(kind) { return async () => { const K = HBKIND[kind], W = srmWorld(); let B = null, fold = 0, walk = 0, ang = 0; const out = B => { const i = HBL.list.indexOf(B); if (i >= 0) HBL.list.splice(i, 1); };
  const born = () => { const p = W.sync(); B = hvbSpawn(new THREE.Vector3(p.x, p.y + HVU.S, p.z), new THREE.Vector3(), 0, { net: 'showroom', id: 1, kind, sty: null }); B.sand = 1; B.st = 'hold'; B.T = 0; W.inn.add(B.R.root); B.q.identity(); sit(); dpPose(B.R, 0); };
  const sit = () => { const p = W.sync(); B.c.set(p.x, p.y + HVU.S, p.z); hvbSet(B); };
  const gone = () => { if (!B) return; if (B.st === 'broke') { let n = 0; while (HBL.list.includes(B) && n++ < 50) hvbTick(B, .2); if (B.R.root.parent) B.R.root.removeFromParent(); } else { hvbSolid(B, false); out(B); B.R.root.removeFromParent(); hvTexFree(B.R.E); B.R.birds.forEach(b => { b.p = null; }); B.R.far = null; B.K.pool.push(B.R); } B = null; };
  born(); await B.R.E.ready; const roam = !!K.walk;
  return { root: W.root, moves: ['UNFOLD', 'FOLD', ...(roam ? ['WALK'] : []), 'BREAK'],
    play(m) { if (m === 'UNFOLD') { if (!B || B.st !== 'hold') { gone(); born(); } fold = 0; walk = 0; sit(); B.site = W.p.clone(); B.yaw = 0; hvbFeet(B); B.st = 'build'; B.t = B.T = 0; B.ev = 0; B.q.copy(B.lean); hvbSet(B); hvbDust(B.site, 5, .8, B, 0); }
      else if (!B || B.st === 'broke') return; else if (m === 'FOLD') { if (B.st === 'hold' && B.T <= 0) return; walk = 0; if (B.st === 'build') hvbSolid(B, false); if (B.w) { B.w.jet = null; B.w.v = 0; } if (roam && B.st === 'live') { B.netP = null; const p = W.sync(); B.site.copy(p); B.yaw = 0; hvbFeet(B); B.q.copy(B.lean); B.c.set(p.x, p.y + HVU.S, p.z); hvbSet(B); } hvbSolid(B, false); for (const b of B.R.birds) { b.st = 'bay'; b.kick = 0; b.wait = 9; b.g.scale.setScalar(1); } if (B.R.lidC) B.R.lidC.fill(0); if (B.K.reset) B.K.reset(B.R); B.st = 'hold'; B.T = Math.min(B.T, B.R.T); fold = 1; hvbServo(B, .7); }
      else if (m === 'WALK') { if (B.st === 'live') walk = walk ? 0 : 1; if (!walk) B.netP = null; } else if (m === 'BREAK') { walk = 0; fold = 0; if (!B.site) B.site = W.sync().clone(); hvbBreak(B, null); } },
    tick(dt) { W.sync(); if (!B) return; if (!HBL.list.includes(B)) { B = null; return; } if (B.st === 'hold') { sit(); if (fold) { B.T = Math.max(0, B.T - dt * 1.45); if (B.T <= 0) { fold = 0; hvbSnd('land', .3, .7, .8, B); hvbDust(W.p, 4, .7, B, 0); } } dpPose(B.R, B.T); }
      if (walk && B.st === 'live') { ang += dt * .9; B.netP = (B.netP || new THREE.Vector3()).set(W.p.x + Math.sin(ang) * .62, W.p.y, W.p.z + Math.cos(ang) * .62); } },
    far(on) { SRMPFAR = on; }, dispose() { gone(); } }; }; }
let SRMPFAR = false;
SRMP({ id: 'hiveball', name: 'HIVE BALL', kind: 'HIVES', size: 1.05, r: .85, make: srmHive('ball') }, { id: 'wasptower', name: 'WASP TOWER', kind: 'HIVES', size: 1.2, r: .85, make: srmHive('tower') },
  { id: 'littlewalker', name: 'LITTLE WALKER', kind: 'ROBOTS', size: .9, r: .85, make: srmHive('walker') }, { id: 'builderbot', name: 'BUILDER', kind: 'ROBOTS', size: .8, r: .85, make: srmHive('builder') });
