// THE BOXES NEAR A POINT (docs/SPEED.md 9): `for (const b of stNear(x, z, r))` in place of `for (const b of STATIC)` -- same boxes, same order, a few instead of ~480.
// The caller keeps its own test on the live box, so a list may hold too much, never too little:
//  - a cell (8 m) lists every box within STX.m (2.5 m) of it, in STATIC's order. It is made the first time someone asks in it.
//  - once a frame every box is compared with where it stood: one that moved is a MOVER from then on and sits in every list (so it is always tested where it is now).
//  - a box added or taken out (push / splice / length) drops the lists at once. Outside `update` (building, the net, taps) callers get STATIC itself, as before.
// What is left: a box that never moved before and jumps more than 1 m INTO the way is seen one frame late.
// `jax.boxgrid` = 'test' compares every answer with the plain walk (JAX.boxgrid.miss must stay 0). Perf PERFORMANCE: NEAR BOXES ONLY (live).
var STX = { on: true, test: false, live: false, m: 2.5, c: 8, len: -1, dirty: true, cells: new Map(), ref: [], at: new Float64Array(0), mov: new WeakSet(), n: 0, asks: 0, plain: 0, made: 0, drops: 0, movers: 0, miss: 0, missAt: '' };
try { const v = localStorage.getItem('jax.boxgrid'); if (v === '0') STX.on = false; if (v === 'test') STX.test = true; } catch (e) {}
for (const k of ['push', 'splice', 'unshift', 'pop', 'shift']) { const f = Array.prototype[k]; Object.defineProperty(STATIC, k, { value: function () { STX.dirty = true; return f.apply(this, arguments); }, enumerable: false, configurable: true, writable: true }); }
function stxDrop() { STX.cells.clear(); STX.len = STATIC.length; STX.dirty = false; STX.drops++; }
/* once a frame: who moved? */
function stxTick() { const n = STATIC.length, R = STX.ref; if (STX.at.length < n * 6) { STX.at = new Float64Array((n + 256) * 6); R.length = 0; } const A = STX.at; let drop = R.length !== n; R.length = n;
  for (let i = 0, o = 0; i < n; i++, o += 6) { const b = STATIC[i], p = b.min, q = b.max, same = R[i] === b; if (same && A[o] === p.x && A[o + 1] === p.y && A[o + 2] === p.z && A[o + 3] === q.x && A[o + 4] === q.y && A[o + 5] === q.z) continue;
    if (same) { if (!STX.mov.has(b)) { STX.mov.add(b); STX.movers++; drop = true; } } else { R[i] = b; drop = true; } A[o] = p.x; A[o + 1] = p.y; A[o + 2] = p.z; A[o + 3] = q.x; A[o + 4] = q.y; A[o + 5] = q.z; }
  if (drop || STX.dirty) stxDrop(); }
function stxMake(i, k) { const c = STX.c, m = STX.m, x0 = i * c - m, x1 = (i + 1) * c + m, z0 = k * c - m, z1 = (k + 1) * c + m, L = []; STX.made++;
  for (const b of STATIC) if (STX.mov.has(b) || !(b.max.x < x0 || b.min.x > x1 || b.max.z < z0 || b.min.z > z1)) L.push(b); return L; }
/* where every box stood at the start of this frame, six numbers each in STATIC's order (a caller adds 1.5 m), or null = look at the boxes themselves */
function stxWhere() { return STX && STX.live && !STX.dirty && STX.ref.length === STATIC.length ? STX.at : null; }
/* (docs/SPEED.md 29) is there any block at all in the 2 m-ish square column over (x, z)? The rain asked ~60 cells down 64 columns a frame, nearly all empty. Counted as blocks come and go. */
const STXC = new Map(), stxCol = (i, k) => ((i >> 2) + 8192) * 16384 + (k >> 2) + 8192, stxColK = K => { const a = Math.floor(K / 65536); return stxCol(Math.floor(a / 4096) - 32768, K - a * 65536 - 32768); };
{ const st = cells.set, de = cells.delete, cl = cells.clear, def = (n, f) => Object.defineProperty(cells, n, { value: f, enumerable: false, configurable: true, writable: true }); for (const K of cells.keys()) { const c = stxColK(K); STXC.set(c, (STXC.get(c) || 0) + 1); }
  def('set', function (K, v) { if (!cells.has(K)) { const c = stxColK(K); STXC.set(c, (STXC.get(c) || 0) + 1); } return st.call(cells, K, v); });
  def('delete', function (K) { const r = de.call(cells, K); if (r) { const c = stxColK(K), n = STXC.get(c) - 1; if (n > 0) STXC.set(c, n); else STXC.delete(c); } return r; }); def('clear', function () { STXC.clear(); return cl.call(cells); }); }
function stxBare(x, z) { if (!STX.on || GF.local || (VOX && VOX.on)) return false; const bare = !STXC.has(stxCol(Math.floor(x / CELL), Math.floor(z / CELL))); if (bare && STX.test) { const i = Math.floor(x / CELL), k = Math.floor(z / CELL); for (let j = 0; j < 200; j++) if (cells.has(key(i, j, k))) { STX.miss++; STX.missAt = 'column ' + i + ' ' + j + ' ' + k; } } return bare; }
/* r: how far from (x, z) the caller looks, up to 1.5 m; more = the plain walk */
function stNear(x, z, r) { if (!STX || !STX.live || !(r <= 1.5) || GF.local) { if (STX) STX.plain++; return STATIC; } if (STX.dirty || STATIC.length !== STX.len) stxDrop(); STX.asks++;
  const i = Math.floor(x / STX.c), k = Math.floor(z / STX.c); if (!(Math.abs(i) < 32000 && Math.abs(k) < 32000)) return STATIC; const key = (i + 32768) * 65536 + k + 32768; let L = STX.cells.get(key); if (!L) { L = stxMake(i, k); STX.cells.set(key, L); }
  if (STX.test) { let j = 0; for (const b of STATIC) { if (L[j] === b) { j++; continue; } if (b.max.x >= x - r && b.min.x <= x + r && b.max.z >= z - r && b.min.z <= z + r) { STX.miss++; STX.missAt = [x, z, b.min.x, b.max.x, b.min.z, b.max.z, b.max.y, STATIC.indexOf(b)].map(v => +v.toFixed(2)).join(' '); } } if (j !== L.length) { STX.miss++; STX.missAt = 'order'; } }
  return L; }
update = (up => function (dt) { if (!STX.on) return up.apply(this, arguments); stxTick(); STX.live = true; try { return up.apply(this, arguments); } finally { STX.live = false; } })(update);
setTimeout(() => { if (window.JAX) window.JAX.boxgrid = STX; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'NEAR BOXES ONLY: ' + (STX.on ? 'ON (' + STX.cells.size + ' cells, ' + STX.movers + ' movers)' : 'OFF (every box, every time)'); l(); setInterval(() => { if (b.isConnected && b.offsetParent) l(); }, 2000);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); STX.on = !STX.on; try { localStorage.setItem('jax.boxgrid', STX.on ? '1' : '0'); } catch (er) {} l(); }); perfRow('PERFORMANCE', b); }, 0);
