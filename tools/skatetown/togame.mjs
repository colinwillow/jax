// the picked street as numbers for the game: node tools/skatetown/togame.mjs > src/12zzz_skatetownline.js
import { CANAL } from './plans.mjs'; import { street } from './lib.mjs';
const r = street(CANAL), n = Math.round(r.len / 6), P = []; for (let q = 0; q < n; q++) { const i = Math.round(q * r.n / n) % r.n; P.push([+r.X[i].toFixed(1), +r.Y[i].toFixed(1), +r.H[i].toFixed(2)]); }
console.log(`// ---- THE SKATE DISTRICT's street, out of tools/skatetown (CANAL STREET): points [x, z, height], metre 0 = the start line. Made by tools/skatetown/togame.mjs
const SKTLINE = { hw: ${CANAL.hw}, len: ${Math.round(r.len)}, P: ${JSON.stringify(P)} };`);
