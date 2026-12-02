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

// ---------------------------------------------------------------- WAYPOINT BEACONS (his, after the map: "a partner marker in the world: a tall thin
// light beam over the partner, plus an edge-of-screen arrow when they're off-screen, with the distance. Tasteful: no glow balls"). For every
// partner -- co-op: every other player; team modes: your team-mates; FFA / 1v1: nobody: a hair-thin beam rising from them in their colour, brightest
// at the body and fading out ~30 m up, fading away entirely when they are close (< BEACON.near m) so it never sits in a fight. Off-screen (or
// behind you): a small chevron on the screen's edge pointing at them, with the distance. Perf panel ONLINE: BEACONS ON / OFF (jax.beacons).
const BEACON = { on: (() => { try { return localStorage.getItem('jax.beacons') !== '0'; } catch (e) { return true; } })(),
  h: 32, r: .07, near: 7, far: 16, edge: 26, L: new Map(), geo: null, v: new THREE.Vector3() };
function beaconMake(col) { if (!BEACON.geo) { BEACON.geo = new THREE.CylinderGeometry(BEACON.r, BEACON.r * .4, BEACON.h, 6, 1, true); BEACON.geo.translate(0, BEACON.h / 2, 0); }
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { col: { value: new THREE.Color(col) }, a: { value: 0 } },
    vertexShader: 'varying float vy; void main(){ vy = position.y / ' + BEACON.h.toFixed(1) + '; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 col; uniform float a; varying float vy; void main(){ float f = (1.0 - smoothstep(0.0, 1.0, vy)) * smoothstep(0.0, 0.04, vy); gl_FragColor = vec4(col * f * a, 1.0); }' });
  const m = new THREE.Mesh(BEACON.geo, mat); m.frustumCulled = false; m.renderOrder = 5; scene.add(m);
  const el = document.createElement('div'); el.style.cssText = 'position:fixed;left:0;top:0;z-index:6;pointer-events:none;display:none;font:800 10px/1 ui-monospace,monospace;text-align:center;text-shadow:0 0 3px #000,0 0 2px #000;';
  el.innerHTML = '<div style="width:0;height:0;margin:0 auto 2px;border-left:7px solid transparent;border-right:7px solid transparent;border-bottom:11px solid currentColor;filter:drop-shadow(0 0 2px rgba(0,0,0,.9))"></div><span></span>';
  document.body.appendChild(el); return { m, el, ar: el.firstChild, tx: el.lastChild, col }; }
function beaconDrop(id) { const B = BEACON.L.get(id); if (!B) return; scene.remove(B.m); B.m.material.dispose(); B.el.remove(); BEACON.L.delete(id); }
function beaconWho(id) { if (String(id).includes(':b')) return false; return NET.vs ? netMate(id) : true; }
function beaconStep() { const live = new Set();
  if (BEACON.on && NET.on && model && !selecting) for (const id in NET.peers) { const Q = NET.peers[id]; if (!Q.model || Q.down || Q.dn || !beaconWho(id)) continue;
    const col = netTeamCol(id); let B = BEACON.L.get(id); if (B && B.col !== col) { beaconDrop(id); B = null; } if (!B) { B = beaconMake(col); BEACON.L.set(id, B); }
    live.add(id); const M = Q.model.position, d = Math.hypot(M.x - player.pos.x, M.y - player.pos.y, M.z - player.pos.z);
    B.m.position.set(M.x, M.y + 1.9, M.z); B.m.visible = Q.model.visible; B.m.material.uniforms.a.value = clamp((d - BEACON.near) / (BEACON.far - BEACON.near), 0, 1) * .85;
    // the edge arrow: only when off-screen
    const v = BEACON.v.set(M.x, M.y + 1.1, M.z).project(camera), behind = v.z > 1, W = innerWidth, H = innerHeight;
    if (!behind && Math.abs(v.x) < .96 && Math.abs(v.y) < .92) { B.el.style.display = 'none'; continue; }
    let x = v.x, y = v.y; if (behind) { x = -x; y = -y; } const L = Math.hypot(x, y) || 1; x /= L; y /= L;
    const ex = W / 2 - BEACON.edge, ey = H / 2 - BEACON.edge - 10, k = Math.min(Math.abs(x) > 1e-4 ? ex / Math.abs(x) : 1e9, Math.abs(y) > 1e-4 ? ey / Math.abs(y) : 1e9);
    const px = W / 2 + x * k, py = H / 2 - y * k, ang = Math.atan2(x, y);
    B.el.style.display = 'block'; B.el.style.color = col; B.el.style.transform = 'translate(' + Math.round(px - 14) + 'px,' + Math.round(py - 12) + 'px)'; B.el.style.width = '28px';
    B.ar.style.transform = 'rotate(' + ang.toFixed(3) + 'rad)'; B.tx.textContent = Math.round(d) + 'm'; }
  for (const id of [...BEACON.L.keys()]) if (!live.has(id)) beaconDrop(id); }
// perf panel ONLINE: the two switches
{ const b = document.createElement('button'), lb = () => b.textContent = 'ONLINE MINIMAP ' + (MAP.on ? 'ON' : 'OFF'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); MAP.on = !MAP.on; try { localStorage.setItem('jax.minimap', MAP.on ? '1' : '0'); } catch (er) {} lb(); if (!MAP.on && MAP.el) MAP.el.style.display = 'none'; });
  const b2 = document.createElement('button'), lb2 = () => b2.textContent = 'ONLINE MINIMAP ENEMIES ' + (MAP.en ? 'ON' : 'OFF'); lb2();
  b2.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); MAP.en = !MAP.en; try { localStorage.setItem('jax.minimapen', MAP.en ? '1' : '0'); } catch (er) {} lb2(); });
  const b3 = document.createElement('button'), lb3 = () => b3.textContent = 'ONLINE BEACONS ' + (BEACON.on ? 'ON' : 'OFF'); lb3();
  b3.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); BEACON.on = !BEACON.on; try { localStorage.setItem('jax.beacons', BEACON.on ? '1' : '0'); } catch (er) {} lb3(); });
  perfRow('ONLINE', b); perfRow('ONLINE', b2); perfRow('ONLINE', b3); }
if (window.JAX) Object.assign(window.JAX, { MAP, mapPing, mapDraw, BEACON });
