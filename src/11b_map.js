// ---------------------------------------------------------------- THE MINIMAP (his, after his first phone + desktop session: "a small map, top-right
// under the FPS pill: your position and facing, and your partner / the other players in team colour; when someone FIRES they ping on the map briefly
// and fade; the world is procedural, so fill the map in as chunks appear -- it reveals as you explore; a toggle in the perf panel; enemies on the map
// optional, behind a switch, off by default"). A round map, HEADING-UP (the camera's forward is up), ~70 m across.
// REVEAL: each chunk that appears is drawn ONCE into its own small tile canvas (2 px / m) from the level as BUILT (ORIG: every brick's slot, so a
// blasted wall still shows) + its unbreakable boxes, shaded by height; the streets are kept as strips per chunk. Tiles outlive the chunk (the map
// remembers where you have been), the farthest dropped past MAP.keep.
// Perf panel ONLINE: MINIMAP ON / OFF (jax.minimap), MINIMAP ENEMIES OFF / ON (jax.minimapen).
const MAP = { on: (() => { try { return localStorage.getItem('jax.minimap') !== '0'; } catch (e) { return true; } })(),
  en: (() => { try { return localStorage.getItem('jax.minimapen') === '1'; } catch (e) { return false; } })(),
  size: 128, R: 36, ppm: 2, keep: 700, hz: 20, t: 0, posT: 0, tiles: new Map(), pings: [], el: null, cx: null, dpr: 1, busy: 0,
  col: { bg: 'rgba(6,14,20,.62)', rim: 'rgba(90,255,224,.45)', road: 'rgba(120,140,155,.55)', walk: 'rgba(80,96,108,.4)', me: '#ffffff', foe: '#ff6a5a', ffa: '#ffb347', en: '#ff3b3b', ping: '#ffd27a' } };
function mapEl() { if (MAP.el) return MAP.el; const c = MAP.el = document.createElement('canvas'); c.id = 'minimap';
  c.style.cssText = 'position:fixed;right:calc(env(safe-area-inset-right) + 10px);top:80px;z-index:6;pointer-events:none;display:none;border-radius:50%;';
  document.body.appendChild(c); MAP.cx = c.getContext('2d'); mapSize(); return c; }
function mapSize() { const c = MAP.el, d = MAP.dpr = Math.min(2, window.devicePixelRatio || 1), s = MAP.size; c.width = c.height = Math.round(s * d); c.style.width = c.style.height = s + 'px'; }
/* where it sits: under the top-right MENU row, and under the FPS pill when that is showing */
function mapPlace() { const h = document.getElementById('hud'), f = document.getElementById('fpschip'); let top = 60;
  const r = h && h.getBoundingClientRect(); if (r && r.height) top = r.bottom + 6;
  if (f && f.style.display !== 'none' && f.offsetHeight) { const q = f.getBoundingClientRect(); top = Math.max(top, q.bottom + 6); }
  MAP.el.style.top = Math.round(top) + 'px'; }
// one chunk -> its tile (buildings + boxes, shaded by height) and its street strips
function mapTile(ch) { const cs = CH.size, x0 = ch.cx * cs - cs / 2, z0 = ch.cz * cs - cs / 2, P = MAP.ppm, W = cs * P, top = new Uint8Array(W * W);
  const cpm = P * CELL; let any = 0;
  for (const K of ch.keys) { const o = ORIG.get(K); if (!o) continue; const u = Math.floor((o.i * CELL - x0) * P), v = Math.floor((o.k * CELL - z0) * P);
    for (let a = 0; a < cpm; a++) for (let b = 0; b < cpm; b++) { const uu = u + a, vv = v + b; if (uu < 0 || vv < 0 || uu >= W || vv >= W) continue; const q = vv * W + uu, h = Math.min(250, o.j + 1); if (h > top[q]) { top[q] = h; any = 1; } } }
  for (const b of ch.statics) { if (!b.max || b.max.y < .4) continue; const h = Math.min(250, Math.round(b.max.y / CELL));
    const u0 = Math.max(0, Math.floor((b.min.x - x0) * P)), u1 = Math.min(W, Math.ceil((b.max.x - x0) * P)), v0 = Math.max(0, Math.floor((b.min.z - z0) * P)), v1 = Math.min(W, Math.ceil((b.max.z - z0) * P));
    for (let vv = v0; vv < v1; vv++) for (let uu = u0; uu < u1; uu++) { const q = vv * W + uu; if (h > top[q]) { top[q] = h; any = 1; } } }
  let cv = null;
  if (any) { cv = document.createElement('canvas'); cv.width = cv.height = W; const g = cv.getContext('2d'), img = g.createImageData(W, W), d = img.data;
    for (let q = 0; q < W * W; q++) { const h = top[q]; if (!h) continue; const k = Math.min(1, h / 40), e = q * 4; /* low = slate, tall = pale */
      d[e] = 70 + 120 * k; d[e + 1] = 86 + 122 * k; d[e + 2] = 100 + 120 * k; d[e + 3] = 200; }
    g.putImageData(img, 0, 0); }
  let w = 0, s = 0; try { w = cityAt(ch.cx, ch.cz) || cityAt(ch.cx - 1, ch.cz); s = segE(ch.cx, ch.cz); } catch (e) {}
  return { cx: ch.cx, cz: ch.cz, x0, z0, cv, w, s }; }
function mapReveal() { let n = 0; for (const [k, ch] of chunks) { if (MAP.tiles.has(k)) continue; MAP.tiles.set(k, mapTile(ch)); if (++n >= 2) break; } /* 2 a frame at most */
  if (MAP.tiles.size > MAP.keep) { const p = player.pos, cs = CH.size, far = [...MAP.tiles.entries()].sort((a, b) => Math.hypot(b[1].x0 - p.x, b[1].z0 - p.z) - Math.hypot(a[1].x0 - p.x, a[1].z0 - p.z));
    for (let i = 0; i < MAP.tiles.size - MAP.keep + 50 && i < far.length; i++) MAP.tiles.delete(far[i][0]); void cs; } }
/* a shot fired: a ring on the map that grows and fades */
function mapPing(p, col) { if (!p || !MAP.on) return; if (MAP.pings.length > 40) MAP.pings.shift(); MAP.pings.push({ x: p.x, z: p.z, t: performance.now(), col: col || MAP.col.ping }); }
function mapPeerCol(id) { if (NET.match && NET.match.teams) return netTeamCol(id); return MAP.col.ffa; }
function mapStep(dt) { const show = MAP.on && model && !selecting; const c = MAP.el || (show ? mapEl() : null); if (!c) return;
  if (!show) { if (c.style.display !== 'none') c.style.display = 'none'; return; }
  if (c.style.display === 'none') c.style.display = 'block';
  mapReveal(); const now = performance.now();
  if (now - MAP.posT > 500) { MAP.posT = now; mapPlace(); if (Math.min(2, window.devicePixelRatio || 1) !== MAP.dpr) mapSize(); }
  MAP.t += dt; if (MAP.t < 1 / MAP.hz) return; MAP.t = 0; mapDraw(now); }
function mapDraw(now) { const g = MAP.cx, d = MAP.dpr, S = MAP.size, Rp = S / 2, k = (Rp - 3) / MAP.R, P = player.pos, cY = Math.cos(camYaw), sY = Math.sin(camYaw);
  // world (x, z) -> screen: forward (camF) up, camR right
  const a = -cY * k, b = -sY * k, cc = sY * k, dd = -cY * k, e = Rp - (a * P.x + cc * P.z), f = Rp - (b * P.x + dd * P.z);
  const sx = (x, z) => a * x + cc * z + e, sy = (x, z) => b * x + dd * z + f;
  g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, S, S);
  g.save(); g.beginPath(); g.arc(Rp, Rp, Rp - 1, 0, 6.2832); g.fillStyle = MAP.col.bg; g.fill(); g.clip();
  // the revealed world, in world units
  g.setTransform(a * d, b * d, cc * d, dd * d, e * d, f * d); const cs = CH.size, reach = MAP.R * 1.5 + cs, rd = GRID.road, wk = GRID.road + GRID.side * 2;
  for (const T of MAP.tiles.values()) { const mx = T.x0 + cs / 2, mz = T.z0 + cs / 2; if (Math.abs(mx - P.x) > reach || Math.abs(mz - P.z) > reach) continue;
    if (T.w) { g.fillStyle = MAP.col.walk; g.fillRect(T.x0 - wk / 2, T.z0, wk, cs); g.fillStyle = MAP.col.road; g.fillRect(T.x0 - rd / 2, T.z0, rd, cs); }
    if (T.s) { g.fillStyle = MAP.col.walk; g.fillRect(T.x0, T.z0 - wk / 2, cs, wk); g.fillStyle = MAP.col.road; g.fillRect(T.x0, T.z0 - rd / 2, cs, rd); } }
  for (const T of MAP.tiles.values()) { if (!T.cv) continue; const mx = T.x0 + cs / 2, mz = T.z0 + cs / 2; if (Math.abs(mx - P.x) > reach || Math.abs(mz - P.z) > reach) continue; g.drawImage(T.cv, T.x0, T.z0, cs, cs); }
  g.setTransform(d, 0, 0, d, 0, 0);
  // fire pings: a ring growing out of the shooter for 1.2 s
  for (let i = MAP.pings.length - 1; i >= 0; i--) { const q = MAP.pings[i], u = (now - q.t) / 1200; if (u >= 1) { MAP.pings.splice(i, 1); continue; }
    const X = sx(q.x, q.z), Y = sy(q.x, q.z); g.globalAlpha = (1 - u) * .9; g.strokeStyle = q.col; g.lineWidth = 1.5; g.beginPath(); g.arc(X, Y, 2.5 + u * 9, 0, 6.2832); g.stroke(); }
  g.globalAlpha = 1;
  const dot = (x, z, col, r, rim) => { let X = sx(x, z) - Rp, Y = sy(x, z) - Rp; const L = Math.hypot(X, Y), M = Rp - r - 2; let out = 0; if (L > M) { X *= M / L; Y *= M / L; out = 1; }
    g.beginPath(); g.arc(X + Rp, Y + Rp, out ? r * .8 : r, 0, 6.2832); g.fillStyle = col; g.globalAlpha = out ? .6 : 1; g.fill(); if (rim) { g.lineWidth = 1; g.strokeStyle = 'rgba(0,0,0,.7)'; g.stroke(); } g.globalAlpha = 1; };
  if (MAP.en) for (const G of golems) { if (!G.alive || !G.pos) continue; if (Math.abs(G.pos.x - P.x) > MAP.R * 1.2 || Math.abs(G.pos.z - P.z) > MAP.R * 1.2) continue; dot(G.pos.x, G.pos.z, MAP.col.en, 1.8, 0); }
  try { for (const B of BOT.list) { if (B.down || !B.pos || (B.root && !B.root.visible)) continue; dot(B.pos.x, B.pos.z, botHostile(BOT.you, B) ? MAP.col.foe : '#5affe0', 3, 1); } } catch (er) {}
  if (NET.on) for (const id in NET.peers) { const Q = NET.peers[id]; if (!Q.model || !Q.model.visible || Q.down || Q.dn) continue; const M = Q.model.position; dot(M.x, M.z, mapPeerCol(id), 3.4, 1); }
  // you: an arrow along your body's facing
  { const fx = Math.sin(player.yaw), fz = Math.cos(player.yaw), ux = a * fx + cc * fz, uy = b * fx + dd * fz, L = Math.hypot(ux, uy) || 1, X = ux / L, Y = uy / L;
    g.beginPath(); g.moveTo(Rp + X * 6, Rp + Y * 6); g.lineTo(Rp - X * 4 - Y * 4, Rp - Y * 4 + X * 4); g.lineTo(Rp - X * 2, Rp - Y * 2); g.lineTo(Rp - X * 4 + Y * 4, Rp - Y * 4 - X * 4); g.closePath();
    g.fillStyle = NET.on && NET.match && NET.match.teams ? netTeamCol(NET.myId) : MAP.col.me; g.fill(); g.lineWidth = 1; g.strokeStyle = 'rgba(0,0,0,.8)'; g.stroke(); }
  g.restore(); g.beginPath(); g.arc(Rp, Rp, Rp - 1, 0, 6.2832); g.lineWidth = 1.2; g.strokeStyle = MAP.col.rim; g.stroke(); }
// perf panel ONLINE: the two switches
{ const b = document.createElement('button'), lb = () => b.textContent = 'ONLINE MINIMAP ' + (MAP.on ? 'ON' : 'OFF'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); MAP.on = !MAP.on; try { localStorage.setItem('jax.minimap', MAP.on ? '1' : '0'); } catch (er) {} lb(); if (!MAP.on && MAP.el) MAP.el.style.display = 'none'; });
  const b2 = document.createElement('button'), lb2 = () => b2.textContent = 'ONLINE MINIMAP ENEMIES ' + (MAP.en ? 'ON' : 'OFF'); lb2();
  b2.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); MAP.en = !MAP.en; try { localStorage.setItem('jax.minimapen', MAP.en ? '1' : '0'); } catch (er) {} lb2(); });
  perfRow('ONLINE', b); perfRow('ONLINE', b2); }
if (window.JAX) Object.assign(window.JAX, { MAP, mapPing, mapDraw });
