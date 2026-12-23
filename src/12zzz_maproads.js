// ================================================================ THE MAP ON A FLOATING TRACK (Colin's race picture, Dec 23: the map was an empty grey box with only his arrow). docs/UI_KIT.md
// The map paints city blocks (11b mapTile), and a sandbox that floats alone has none. So it paints the sandbox's roads instead: a dark edge, the road, the finish line, and a dot for each racer.
const MRD = { P: null, n: -1 };
const mrdOn = () => typeof RD !== 'undefined' && RD.on && RD.roads.length > 0 && MAP.tiles.size === 0;
function mrdMake() { MRD.n = RD.roads.length; MRD.P = RD.roads.map((r, k) => { const p = new Path2D(), st = Math.max(1, Math.round(r.n / 700)); for (let i = 0; i < r.n; i += st) p[i ? 'lineTo' : 'moveTo'](r.X[i], r.Z[i]); if (r.closed === false) p.lineTo(r.X[r.n - 1], r.Z[r.n - 1]); else p.closePath(); let w = 0; for (let i = 0; i < r.n; i += st) w += r.W[i] || 6; return { p, w: 2 * w / Math.ceil(r.n / st), main: k === 0 }; }); }
/* g is in world metres */
function mrdRoads(g) { if (MRD.n !== RD.roads.length) mrdMake(); g.lineJoin = g.lineCap = 'round';
  for (const R of MRD.P) { g.lineWidth = R.w + 9; g.strokeStyle = 'rgba(8,3,16,.9)'; g.stroke(R.p); } for (const R of [...MRD.P].reverse()) { g.lineWidth = R.w; g.strokeStyle = R.main ? '#b79ae6' : '#7b57a8'; g.stroke(R.p); }
  if (typeof frcLive === 'function' && frcLive()) { const r = RD.roads[0], i = FRC.n0, w = r.W[i] + 3; g.lineCap = 'butt'; g.lineWidth = 5; g.strokeStyle = '#ff2fd0'; g.beginPath(); g.moveTo(r.X[i] - r.TZ[i] * w, r.Z[i] + r.TX[i] * w); g.lineTo(r.X[i] + r.TZ[i] * w, r.Z[i] - r.TX[i] * w); g.stroke(); } }
if (typeof secMapFill === 'function') secMapFill = (f => function (g) { const q = f.apply(this, arguments); try { if (mrdOn()) { mrdRoads(g); } } catch (e) {} return q; })(secMapFill);
mapMarks = (f => function (g, sx, sy, Cx, Cy, Rp, sc) { /* the big map (no rim: Rp 0) has no ground pass of its own */ if (!Rp) try { if (mrdOn()) { const x = sx(0, 0), y = sy(0, 0); g.save(); g.transform(sx(1, 0) - x, sy(1, 0) - y, sx(0, 1) - x, sy(0, 1) - y, x, y); mrdRoads(g); g.restore(); } } catch (e) {}
  const q = f.apply(this, arguments); try { if (mrdOn() && typeof FRC !== 'undefined' && FRC.st !== 'idle') for (const C of FRC.L) { if (!C.rc || C.gone) continue; let X = sx(C.V.pos.x, C.V.pos.z), Y = sy(C.V.pos.x, C.V.pos.z); if (Rp) { const dx = X - Cx, dy = Y - Cy, L = Math.hypot(dx, dy), M = Rp - 6; if (L > M) { X = Cx + dx * M / L; Y = Cy + dy * M / L; } }
  g.beginPath(); g.arc(X, Y, 3.2, 0, 6.2832); g.fillStyle = FRCG[C.V.id].c; g.fill(); g.lineWidth = 1.4; g.strokeStyle = '#12081e'; g.stroke(); } } catch (e) {} return q; })(mapMarks);
/* 36 m round her is right for a street; a race wants the next bends */
mapDraw = (f => function () { if (!mrdOn()) return f.apply(this, arguments); const R = MAP.R; MAP.R = 125; try { return f.apply(this, arguments); } finally { MAP.R = R; } })(mapDraw);
bigOpen = (f => function () { const r = f.apply(this, arguments); if (BIG.open && mrdOn()) { BIG.k *= .4; bigDraw(); } return r; })(bigOpen);
