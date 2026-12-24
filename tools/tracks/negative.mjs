// the check must FAIL these (node tools/tracks/negative.mjs)
import { build, check } from './lib.mjs'; import { PEAK, TRINITY, JOUST } from './layouts.mjs';
const c = o => structuredClone(o), T = (name, L) => { let b; try { const r = build(L); b = r.P.length ? check(r).bad : r.bad; } catch (e) { b = ['threw ' + e.message]; } console.log((b.length ? 'fails as it should  ' : 'NOT CAUGHT          ') + name + ': ' + (b[0] || '')); };
{ const L = c(TRINITY); (L.HM || L.H).forEach(k => { k[1] = 0; k.length = 2; }); T('Trinity with no hills (roads cross flat)', L); }
{ const L = c(PEAK); const i = L.V.reduce((m, v, k) => v[2] < L.V[m][2] ? k : m, 0); L.V[i][2] = 9; T('Peak, one hairpin of 9 m on the 26 m road', L); }
// (not something it can catch: a road too NARROW TO RACE on. It drives one car alone; 10 m passes)
{ const L = c(JOUST); (L.HM || L.H).forEach(k => { k[1] *= 3; }); T('Joust, three times as high', L); }
