// ================================================================ LONGWAVE, THE WAVES (docs/LONGWAVE.md): on a map this long robots that set out three at a time arrive one by one. Here a machine side gathers its robots in front of its Mother and sends them together.
//   lwwGo(s, n, t) = the one place that decides when a wave leaves; everything it needs lies in MGM.S[s].wave = { t: s since the last one, n: how many went, k: how many waves }. Her own robots keep doing what she tells them.
const LWW = { on: LWV.on, n: 6 /* robots: this many go at once */, every: [60, 90] /* s: never sooner; from then on whoever is there */, few: 5 /* fewer than that wait on */, march: 1.45 /* x its pace on the open road, for all four sides (a surge's own pace) */, cap: [4, 7] /* a Mother's own robots here, without and with places built (elsewhere 2, 4) */, at: [0, 27] /* where they gather: across, in front of the Mother */, home: 26 /* m: who comes this near is fought at once */, slow: .6, gap: [5, 25] /* on the way: the first go at least this fast, slower from 5 m before the middle one on */, pass: 7, near: 62 /* m: under way a wave fights only what stands this close; within `near` of the Mother it goes for, everything */, step: 1 /* m a robot steps down */, lead: 150 /* s a wave keeps its target */, log: [] };
const lwwS = s => LWW.on && mtgPlay() && (s > 0 || MGM.auto);
function lwwGo(s, n, t) { return n >= LWW.n ? t >= LWW.every[0] : n >= LWW.few ? t >= LWW.every[1] : n > 0 && t >= LWW.every[1] * 1.6; }
if (LWW.on && typeof BGM !== 'undefined' && BGM.on) {
  MTGR.cap = LWW.cap;
  swmRally = (f => function (u) { if (!u.foe && !MGM.auto || !lwwS(u.sd)) return f(u); return (u.lwR || (u.lwR = new THREE.Vector3())).copy(bgmIn(u.sd, LWW.at[0] + (u.id % 4 - 1.5) * 3.4, LWW.at[1] + (u.id % 3 - 1) * 3.4)); })(swmRally);
  swmWaves = (f => function (dt) { if (!mtgPlay() || !SWM.BY) return f(dt); const all = SWM.BY; SWM.BY = all.map((L, s) => lwwS(s) ? [] : L); try { f(dt); } finally { SWM.BY = all; }
    all.forEach((L, s) => { if (!lwwS(s)) return; const w = MGM.S[s], q = w.wave || (w.wave = { t: 0, n: 0, k: 0 }), M = MOM.L[s], R = [], W = {}; q.t += dt;
      for (const u of L) { if (u.ord !== 'attack' || u.ret || !u.T) continue; const near = u.T.p.distanceTo(M.p) < LWW.home + 14 && u.dT < LWW.home;
        /* at home: it fights whoever comes, and is back in the crowd after that */ if (u.lwD && !near) { u.lwD = u.wv = u.in = 0; } if (!u.wv && near) { u.lwD = 1; u.wv = ++SWM.wave; u.lane = 0; }
        if (!u.wv) R.push(u); else if (!u.in && !u.lwD) { (W[u.wv] || (W[u.wv] = [])).push(u.dT); } }
      if (M.st === 'live' && lwwGo(s, R.length, q.t)) { w.vsT = 0; bgmVs(s); w.vsT = MGM.clk + LWW.lead; const id = ++SWM.wave; R.forEach((u, i) => { u.wv = id; u.ms = null; u.lane = i % 3 - 1; u.T = null; u.th = 0; }); q.t = 0; q.n = R.length; q.k++; LWW.log.push([s, Math.round(MGM.t), R.length, w.vs]); if (LWW.log.length > 200) LWW.log.shift();
        /* and their hero goes with them */ if (w.B && !w.B.down) { w.push = true; w.with = 1; w.dry = 0; w.want = null; w.pT = (MTGLV[w.lvl] || MTGLV.easy).push[1] * MGM.pushK; } }
      /* the first wait a little for the rest, never for one who is left far behind (the whole wave stood still for a straggler) */ for (const k in W) W[k].sort((a, b) => a - b);
      for (const u of L) { const g = u.wv && !u.in && !u.lwD && W[u.wv]; u.pace = g && g.length > 1 ? clamp(1 - (g[g.length >> 1] - u.dT - LWW.gap[0]) / LWW.gap[1], LWW.slow, 1) : 1; } }); })(swmWaves);
  /* (else every wave ended in one brawl round the Old Mother) */ MOM.pickK = (f => function (u, T, d) { if (u.wv && !u.lwD && !T.core && d > LWW.pass && lwwS(u.sd)) { const E = MOM.L[mtgVs(u.sd)]; if (E && E.p.distanceTo(T.p) > LWW.near) return 90; } return f ? f(u, T, d) : 0; })(MOM.pickK);
  MOM.haste = (f => function (u) { const h = f(u), k = u.wv && !u.fly && !u.lwD && u.dT > LWW.near && mtgPlay(); return k && !(MGM.S[u.sd].surge > 0) ? h * LWW.march : h; })(MOM.haste);
  /* A ROAD'S EDGE: the land lies half a metre under the roads here, and with the kerb that was one step too deep for a robot: at three homes whole waves stood at x +-234 for a minute. Who stands still before a step of up to 1 m, takes it */
  navWay = (f => function (o, p, goal, dt) { const r = f.apply(this, arguments), V = o.nv, W = o.B && o.B.w; if (r && V && W && !V.drop && (V.st === 'line' || V.st === 'path') && W.mv && W.mv.lengthSq() < .6) { const x = r.x - p.x, z = r.z - p.z, l = Math.hypot(x, z); if (l > .6) { const d = p.y - hvbFloor(p.x + x / l * 1.1, p.z + z / l * 1.1, p.y + .4); if (d > .4 && d < LWW.step) V.drop = true; } } return r; })(navWay);
  /* no way down from the Old Mother's back on foot: it jumps, to where its side's thrower comes down */
  MOM.laneFn = (f => function (u) { const W = u.B.w, J = BGM.pads[u.sd]; if (J && W && !W.jet && u.p.y > RD.O.y + 18 && Math.hypot(u.p.x - RD.O.x, u.p.z - RD.O.z) < 24) bgmFling(u, W, { p: u.p, to: J.to }); return f(u); })(MOM.laneFn);
  /* between two waves a machine hero builds, takes chips and holds its home: it does not go alone (a K.O. still sends it at once: mtgKO) */
  mtgBrain = (f => function (B, w) { if (lwwS(w.s) && !w.push) w.pT = Math.max(w.pT || 0, 5); return f(B, w); })(mtgBrain);
  mtgStart = (f => function () { LWW.log.length = 0; return f.apply(this, arguments); })(mtgStart);
}
setTimeout(() => { if (LWW.on && window.JAX) window.JAX.longwaveWaves = LWW; }, 0);
