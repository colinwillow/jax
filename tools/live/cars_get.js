// puts one ride out, whole, and gives it back (shared by cars_bench.js + cars_lap.js)
const home = { p: rdSpot(8, 5), yaw: 0 };
async function carGet(id) { const k = cyrKind(id); if (id === 'truck') { TRK.on = TRK.built = true; tkPlace(home.p.clone(), 0); up(5); return TRK; } if (k === 'crate') { const V = vehSpawn(id, home.p.clone(), 0); up(5); return V; }
  if (k === 'set') { HC.body = id === '_' ? 'PLAIN' : id.toUpperCase(); if (!HC.V) hcSpawn(home.p.clone(), 0); hcUse(id); HC.V.root.visible = true; HC.rest = 'car'; HC.sec = 99; up(30); if (HC.id !== id) throw new Error('is ' + HC.id); try { brkReset(); } catch (e) {} up(5); return HC.V; }
  const F = FLEET.L.find(q => q.id === id) || fleetAdd(id, home); try { fryWhole(F.C); } catch (e) {} for (let i = 0; i < 30 && !(F.C.sec >= F.C.S.end && !(F.C.drop > 0)); i++) up(20); return F.V; }
