// ================================================================ TERRITORY: the DOMINATION test (docs/TERRITORY_WORLD.md), STEP (a) -- the map, the tile
// board, the teams, the timer. His: "a board of tiles laid over the terrain, like black and white tiles, mahjong / Go style ... 4 teams on a medium plus-sign
// map, one arm each, a contested middle". Its own page: ?sb=territory (the Construct's TERRITORY pad opens it with &hub=1, so the pause's BACK TO HUB returns).
//   THE MAP: a PLUS of real city chunks (the generator, untouched) -- a 7 x 7-chunk box (224 m) with a 3-chunk-wide centre and four 3-chunk-wide arms,
//   33 chunks, centred far out at chunk TER.C. Every chunk outside the plus is never generated (01 updateChunks asks terSkip). A FORCE WALL stands on the
//   plus's outline: one mesh, one shader (a soft scan grid that brightens as she nears it); she and the bots are held inside it (terHold).
//   THE BOARD: 28 x 28 tiles of 8 m -- the city's own SLOT grid (02 genChunk: every 32 m chunk is a 4 x 4 grid of 8 m slots), so a tile edge falls on a chunk
//   or slot edge. Who owns each tile lives in ONE 28 x 28 data texture (TER.own: 0 = nobody, k + 1 = team k); ONE ground mesh with ONE shader draws the whole
//   board from it: faint grid lines, each owned tile tinted in its team's colour, a bright edge where a patch meets other ground. A tile change = one byte +
//   needsUpdate. No mesh per tile, nothing per frame but a uniform.
//   THE TEAMS: 4 colours (Cyan is hers, so none is cyan), one per arm, a 2 x 2-tile base at the arm's tip. You are MAGENTA (south arm). BOTS (12 botMatch) fill
//   every empty seat: TEAM SIZE 1 / 2 / 3 = 3 / 7 / 11 bots, each respawning at its team's base (spawnFn), you at yours (04 hpTick asks terRespawn).
//   THE MATCH: a card before the start (MATCH 5 / 10 / 15 MIN, TEAM SIZE), a pill at the top (the clock + each team's tiles), the end card (most tiles wins,
//   ties by team kills; PLAY AGAIN / BACK TO HUB). Hooks for later modes: TER.mode ('tiles' now; 'hold' / 'elim' / 'lives' later) + terScore().
//   CALM: the city's own enemies (hive sectors, golems, flyer homes) stay out of the plus (04 quietAt asks TER.calm) -- the teams' own hives come in step (c).
// Step (b) builds on TER.own (terSet) + the board; nothing here allocates per frame. Perf MISC: TERRITORY rows. Debug: JAX.ter (TER, stat(), start(), end(), set(i, j, team)).
var TER = { on: /[?&]sb=territory\b/.test(location.search), C: [20, 20], cs: 32, half: 112, armH: 48, tile: 8, N: 28, wallH: 34,
  calm: true, grid: true, mode: 'tiles', st: 'idle', t: 0, left: 0, lens: [5, 10, 15], len: 10, sizes: [1, 2, 3], size: 2,
  teams: [{ name: 'MAGENTA', col: 0xff3fb4, dir: [0, 1] }, { name: 'GOLD', col: 0xffc21a, dir: [0, -1] }, { name: 'LIME', col: 0x62ff4a, dir: [-1, 0] }, { name: 'VIOLET', col: 0x8a64ff, dir: [1, 0] }],
  own: null, tex: null, board: null, wall: null, hud: null, card: null, built: false, err: '', kills: [0, 0, 0, 0], placed: false };
try { const o = JSON.parse(localStorage.getItem('jax.ter') || 'null'); if (o) { if (TER.lens.includes(o.len)) TER.len = o.len; if (TER.sizes.includes(o.size)) TER.size = o.size; if (o.calm === false) TER.calm = false; if (o.grid === false) TER.grid = false; } } catch (e) {}
function terSave() { try { localStorage.setItem('jax.ter', JSON.stringify({ len: TER.len, size: TER.size, calm: TER.calm, grid: TER.grid })); } catch (e) {} }
const terCX = () => TER.C[0] * TER.cs, terCZ = () => TER.C[1] * TER.cs;
// the plus in world metres: the union of two rectangles round the centre (A: the north-south bar, B: the east-west bar)
function terIn(x, z, m = 0) { const X = Math.abs(x - terCX()), Z = Math.abs(z - terCZ()), H = TER.half - m, A = TER.armH - m; return (X <= A && Z <= H) || (X <= H && Z <= A); }
// a chunk the map doesn't have (01 updateChunks + its landmark pick skip it)
function terSkip(cx, cz) { if (!TER.on) return false; const dx = Math.abs(cx - TER.C[0]), dz = Math.abs(cz - TER.C[1]); return !(dx <= 3 && dz <= 3 && (dx <= 1 || dz <= 1)); }
// tiles: (i, j) from the box's north-west corner, 8 m each; a tile is ON the board when its centre is inside the plus
const terTileX = i => terCX() - TER.half + (i + .5) * TER.tile, terTileZ = j => terCZ() - TER.half + (j + .5) * TER.tile;
function terTileAt(x, z) { const i = Math.floor((x - terCX() + TER.half) / TER.tile), j = Math.floor((z - terCZ() + TER.half) / TER.tile); return i >= 0 && j >= 0 && i < TER.N && j < TER.N ? [i, j] : null; }
function terOnBoard(i, j) { return terIn(terTileX(i), terTileZ(j)); }
// a team's base: the 2 x 2 tiles at the centre of its arm's tip chunk
function terBase(k) { const d = TER.teams[k].dir, r = 3 * TER.cs; return [terCX() + d[0] * r, terCZ() + d[1] * r]; }
function terSet(i, j, team) { const O = TER.own; if (!O || i < 0 || j < 0 || i >= TER.N || j >= TER.N || !terOnBoard(i, j)) return false; const v = team == null || team < 0 ? 0 : team + 1, q = j * TER.N + i;
  if (O[q * 4] === v) return false; O[q * 4] = v; if (TER.tex) TER.tex.needsUpdate = true; return true; }
function terOwner(i, j) { const O = TER.own; return O ? O[(j * TER.N + i) * 4] - 1 : -1; }
function terCounts() { const n = [0, 0, 0, 0], O = TER.own; if (!O) return n; for (let q = 0; q < TER.N * TER.N; q++) { const v = O[q * 4]; if (v) n[v - 1]++; } return n; }
function terReset() { const O = TER.own; O.fill(0); for (let k = 0; k < 4; k++) { const [bx, bz] = terBase(k), t = terTileAt(bx, bz); if (!t) continue; for (const [a, b] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) terSet(t[0] + a, t[1] + b, k); } TER.tex.needsUpdate = true; }
// a clear standing spot near a team's base (ground level, nothing in the body's box), else the base centre
function terSpot(k) { const [bx, bz] = terBase(k);
  for (let t = 0; t < 40; t++) { const a = Math.random() * 6.283, r = 2 + Math.random() * (6 + t * .3), x = bx + Math.sin(a) * r, z = bz + Math.cos(a) * r; if (!terIn(x, z, 2)) continue;
    const y = Math.max(0, groundUnder(x, z, 1.2)); overlaps(x - HALF, y + .02, z - HALF, x + HALF, y + HEIGHT, z + HALF, OV); if (OV.length) continue; return [x, y, z]; }
  return [bx, 0, bz]; }
function terFaceIn(k) { const d = TER.teams[k].dir; return Math.atan2(-d[0], -d[1]); }   /* (yaw = atan2(dx, dz)) looking down the arm to the centre */
// 04 hpTick's respawn: hers at her base while a match is on
function terRespawn() { if (!TER.on || TER.st === 'idle') return null; const s = terSpot(0); camYaw = player.yaw = terFaceIn(0); return new THREE.Vector3(s[0], s[1] + .05, s[2]); }

// ---- THE BOARD: one ground mesh over the plus's box, one shader, the 28 x 28 ownership texture
function terBoardBuild() { const N = TER.N, D = new Uint8Array(N * N * 4); TER.own = D;
  const tex = TER.tex = new THREE.DataTexture(D, N, N, THREE.RGBAFormat, THREE.UnsignedByteType); tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.flipY = false; tex.needsUpdate = true;
  const cols = TER.teams.map(T => new THREE.Color(T.col)), S = TER.half * 2, g = new THREE.PlaneGeometry(S, S, 1, 1); g.rotateX(-Math.PI / 2);
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    uniforms: { uT: { value: tex }, uC: { value: cols }, uO: { value: new THREE.Vector2(terCX() - TER.half, terCZ() - TER.half) }, uH: { value: TER.half }, uA: { value: TER.armH }, uTime: { value: 0 }, uGrid: { value: TER.grid ? 1 : 0 } },
    vertexShader: `varying vec2 vW; varying float vD; void main() { vec4 w = modelMatrix * vec4(position, 1.); vW = w.xz; vec4 mv = viewMatrix * w; vD = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D uT; uniform vec3 uC[4]; uniform vec2 uO; uniform float uH, uA, uTime, uGrid; varying vec2 vW; varying float vD;
      float own(vec2 id) { if (id.x < 0. || id.y < 0. || id.x > 27. || id.y > 27.) return 0.; return floor(texture2D(uT, (id + .5) / 28.).r * 255. + .5); }
      vec3 tcol(float o) { return o < 1.5 ? uC[0] : o < 2.5 ? uC[1] : o < 3.5 ? uC[2] : uC[3]; }
      void main() { vec2 X = vW - uO, c = abs(X - uH); if (!((c.x <= uA && c.y <= uH) || (c.x <= uH && c.y <= uA))) discard;
        vec2 g = X / 8., id = floor(g), f = fract(g) * 8.; float o = own(id);
        float fade = 1. - smoothstep(55., 150., vD); if (fade <= 0.) discard;
        vec2 e2 = min(f, 8. - f); float e = min(e2.x, e2.y), aa = max(fwidth(e), .02);
        float line = (1. - smoothstep(.03, .03 + aa * 1.5, e)) * uGrid;   /* the faint board lines */
        vec3 col = vec3(.78, .82, .95); float a = line * .16;
        if (o > .5) { vec3 tc = tcol(o);
          /* a bright EDGE where this patch meets other ground: each side whose neighbour is someone else */
          float L = own(id + vec2(-1., 0.)) != o ? f.x : 9., R = own(id + vec2(1., 0.)) != o ? 8. - f.x : 9., U = own(id + vec2(0., -1.)) != o ? f.y : 9., Dn = own(id + vec2(0., 1.)) != o ? 8. - f.y : 9.;
          float ed = min(min(L, R), min(U, Dn)), edge = 1. - smoothstep(.12, .12 + aa * 2. + .35, ed);
          float pulse = .85 + .15 * sin(uTime * 2.2 + (id.x + id.y) * .35);
          col = tc * (1.3 + 1.2 * edge); a = max(a, .1 * pulse + .58 * edge); }
        gl_FragColor = vec4(col, a * fade); }` });
  const m = TER.board = new THREE.Mesh(g, mat); m.position.set(terCX(), SW.h + .02, terCZ()); m.renderOrder = 2; m.frustumCulled = false; m.name = 'ter_board'; m.userData.noLook = true; scene.add(m); }

// ---- THE FORCE WALL: the plus's 12-cornered outline, one mesh, one shader
function terWallBuild() { const cx = terCX(), cz = terCZ(), H = TER.half, A = TER.armH, P = [[-A, -H], [A, -H], [A, -A], [H, -A], [H, A], [A, A], [A, H], [-A, H], [-A, A], [-H, A], [-H, -A], [-A, -A]];
  const pos = [], uv = [], idx = []; let s = 0;
  for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = pos.length / 3;
    pos.push(cx + a[0], 0, cz + a[1], cx + b[0], 0, cz + b[1], cx + b[0], TER.wallH, cz + b[1], cx + a[0], TER.wallH, cz + a[1]); uv.push(s, 0, s + L, 0, s + L, 1, s, 1); s += L; idx.push(n, n + 1, n + 2, n, n + 2, n + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uMe: { value: new THREE.Vector3() }, uHit: { value: new THREE.Vector4(0, 0, 0, -9) }, uCol: { value: new THREE.Color(0xc9b8ff) } },
    vertexShader: `varying vec2 vU; varying vec3 vW; void main() { vU = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uTime; uniform vec3 uMe, uCol; uniform vec4 uHit; varying vec2 vU; varying vec3 vW;
      void main() { float h = vU.y * ${TER.wallH.toFixed(1)}, d = distance(vW.xz, uMe.xz);
        vec2 q = vec2(vU.x, h) / 2.; vec2 f = abs(fract(q) - .5); float cell = 1. - smoothstep(.44, .5, max(f.x, f.y));
        float scan = .5 + .5 * sin(h * .9 - uTime * 2.4), near = 1. - smoothstep(3., 26., d), top = 1. - smoothstep(.0, 1., vU.y);
        float hit = uHit.w > 0. ? (1. - smoothstep(0., 1., abs(distance(vW, uHit.xyz) - uHit.w * 9.) * .5)) * (1. - uHit.w) : 0.;
        float a = (.035 + .05 * scan + .5 * near * (.35 + .65 * (1. - cell))) * top + hit * .8;
        gl_FragColor = vec4(uCol * a * 1.4, 1.); }` });
  const m = TER.wall = new THREE.Mesh(g, mat); m.renderOrder = 3; m.frustumCulled = false; m.name = 'ter_wall'; m.userData.noLook = true; scene.add(m); }

// ---- HOLD them inside: a body past the wall is put back on the nearest point inside, its outward speed killed (a ripple on the wall where she hit it)
const _thV = new THREE.Vector3();
function terHold(pos, vel, me) { if (terIn(pos.x, pos.z, .4)) return; const cx = terCX(), cz = terCZ(), H = TER.half - .45, A = TER.armH - .45, X = pos.x - cx, Z = pos.z - cz;
  const cl = (v, l) => Math.max(-l, Math.min(l, v)), ax = cl(X, A), az = cl(Z, H), bx = cl(X, H), bz = cl(Z, A), dA = (ax - X) ** 2 + (az - Z) ** 2, dB = (bx - X) ** 2 + (bz - Z) ** 2;
  const nx = dA < dB ? ax : bx, nz = dA < dB ? az : bz; if (vel) { if (Math.sign(X - nx) === Math.sign(vel.x) && Math.abs(X - nx) > 1e-4) vel.x = 0; if (Math.sign(Z - nz) === Math.sign(vel.z) && Math.abs(Z - nz) > 1e-4) vel.z = 0; }
  if (me && TER.wall) { const U = TER.wall.material.uniforms.uHit.value; if (U.w <= 0 || U.w > .6) U.set(pos.x, pos.y + 1, pos.z, .001); }
  pos.x = cx + nx; pos.z = cz + nz; }

// ---- THE HUD: the top pill (clock + tiles per team) and the cards (start / end). DOM, built once.
function terHudBuild() { const st = document.createElement('style'); st.textContent = `
  #terpill { position: fixed; left: 50%; top: calc(env(safe-area-inset-top) + 96px); transform: translateX(-50%); z-index: 8; display: none; gap: 6px; align-items: center; padding: 4px 10px; border-radius: 14px;
    background: rgba(10,8,24,.72); border: 1px solid rgba(200,184,255,.35); color: #fff; font: 800 12px/1 system-ui, sans-serif; letter-spacing: .06em; pointer-events: none; user-select: none; -webkit-user-select: none; }
  #terpill b { font-size: 14px; min-width: 42px; text-align: center; } #terpill i { font-style: normal; display: inline-flex; align-items: center; gap: 3px; padding: 2px 5px; border-radius: 8px; }
  #terpill i s { display: inline-block; width: 9px; height: 9px; border-radius: 2px; text-decoration: none; } #terpill i.me { outline: 1px solid rgba(255,255,255,.7); }
  #tercard { position: fixed; inset: 0; z-index: 45; display: none; align-items: center; justify-content: center; background: rgba(6,4,16,.45); touch-action: none; }
  #tercard .c { min-width: 260px; max-width: 92vw; padding: 16px 18px; border-radius: 16px; background: rgba(14,10,32,.94); border: 1px solid rgba(200,184,255,.4); color: #fff; font: 700 12px/1.3 system-ui, sans-serif; text-align: center; }
  #tercard h2 { margin: 0 0 2px; font: 900 20px/1.1 system-ui, sans-serif; letter-spacing: .12em; } #tercard h3 { margin: 0 0 12px; font: 700 10px/1.2 system-ui, sans-serif; letter-spacing: .2em; opacity: .7; }
  #tercard .r { display: flex; gap: 6px; justify-content: center; align-items: center; margin: 8px 0; } #tercard .r span { min-width: 84px; text-align: right; font-size: 10px; letter-spacing: .14em; opacity: .8; }
  #tercard button { font: 800 12px/1 system-ui, sans-serif; letter-spacing: .08em; color: #fff; background: rgba(255,255,255,.08); border: 1px solid rgba(255,255,255,.25); border-radius: 10px; padding: 9px 12px; min-width: 48px; }
  #tercard button.on { background: #ff3fb4; border-color: #ff9ad8; } #tercard button.go { margin-top: 10px; min-width: 180px; padding: 12px; font-size: 14px; background: #ff3fb4; border-color: #ff9ad8; }
  #tercard .tm { display: flex; gap: 6px; justify-content: center; margin: 8px 0 4px; } #tercard .tm div { padding: 6px 8px; border-radius: 8px; font-size: 11px; background: rgba(255,255,255,.06); }`;
  document.head.appendChild(st);
  const p = document.createElement('div'); p.id = 'terpill'; document.body.appendChild(p); const c = document.createElement('div'); c.id = 'tercard'; c.innerHTML = '<div class="c"></div>'; document.body.appendChild(c);
  for (const ev of ['pointerdown', 'pointerup', 'touchstart', 'touchend']) c.addEventListener(ev, e => e.stopPropagation(), { passive: true });
  TER.hud = { p, c, inner: c.firstChild, last: '' }; }
const terHex = k => '#' + new THREE.Color(TER.teams[k].col).getHexString();
function terBtn(lbl, on, f, cls = '') { const b = document.createElement('button'); b.textContent = lbl; if (on) b.classList.add('on'); if (cls) b.classList.add(cls); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { sfxSet('ui', .5, 1.1, 1.2); } catch (er) {} f(); }); return b; }
function terCardStart() { const H = TER.hud, C = H.inner; C.innerHTML = '<h2>TERRITORY</h2><h3>DOMINATION · TEST</h3>';
  const row = (lbl, list, cur, set, fmt) => { const r = document.createElement('div'); r.className = 'r'; const s = document.createElement('span'); s.textContent = lbl; r.appendChild(s); for (const v of list) r.appendChild(terBtn(fmt(v), v === cur, () => { set(v); terSave(); terCardStart(); })); C.appendChild(r); };
  row('MATCH', TER.lens, TER.len, v => TER.len = v, v => v + ' MIN'); row('TEAM SIZE', TER.sizes, TER.size, v => TER.size = v, v => v + (v === 1 ? ' (SOLO)' : ''));
  const t = document.createElement('div'); t.className = 'tm'; t.innerHTML = TER.teams.map((T, k) => `<div style="border:1px solid ${terHex(k)}"><b style="color:${terHex(k)}">${T.name}</b><br>${k ? 'BOTS ' + TER.size : 'YOU' + (TER.size > 1 ? ' + ' + (TER.size - 1) : '')}</div>`).join(''); C.appendChild(t);
  const n = document.createElement('div'); n.style.cssText = 'margin-top:8px;font-size:10px;opacity:.75'; n.textContent = 'Most tiles when the clock runs out wins. Building comes next build.'; C.appendChild(n);
  C.appendChild(terBtn('START', false, terStart, 'go')); H.c.style.display = 'flex'; }
function terCardEnd(n, w) { const H = TER.hud, C = H.inner, K = TER.kills; C.innerHTML = w < 0 ? '<h2>DRAW</h2>' : `<h2 style="color:${terHex(w)}">${TER.teams[w].name} WINS</h2>`; C.insertAdjacentHTML('beforeend', `<h3>${w === 0 ? 'YOUR TEAM HOLDS THE CITY' : 'TILES WHEN THE CLOCK RAN OUT'}</h3>`);
  const t = document.createElement('div'); t.className = 'tm'; t.innerHTML = TER.teams.map((T, k) => `<div style="border:1px solid ${terHex(k)}"><b style="color:${terHex(k)}">${T.name}</b><br>${n[k]} TILES<br>${K[k]} KO</div>`).join(''); C.appendChild(t);
  C.appendChild(terBtn('PLAY AGAIN', false, () => { H.c.style.display = 'none'; terCardStart(); }, 'go'));
  const hub = typeof hubBackUrl === 'function' ? hubBackUrl() : null; if (hub) { const b = terBtn('BACK TO HUB', false, () => navGo(hub)); b.style.marginTop = '8px'; b.style.display = 'block'; b.style.margin = '8px auto 0'; C.appendChild(b); }
  H.c.style.display = 'flex'; }
function terPill() { const H = TER.hud; if (!H) return; const show = TER.st === 'play' && !selecting; H.p.style.display = show ? 'flex' : 'none'; if (!show) return;
  const n = terCounts(), s = Math.max(0, Math.ceil(TER.left)), clock = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'), key = clock + n.join();
  if (key === H.last) return; H.last = key; H.p.innerHTML = `<b>${clock}</b>` + n.map((v, k) => `<i class="${k === 0 ? 'me' : ''}"><s style="background:${terHex(k)}"></s>${v}</i>`).join(''); }

// ---- THE MATCH
function terTeamsOf(S) { const L = []; for (let q = 0; q < S - 1; q++) L.push(0); for (let k = 1; k < 4; k++) for (let q = 0; q < S; q++) L.push(k); return L; }
function terStart() { const H = TER.hud; H.c.style.display = 'none'; terReset(); TER.kills = [0, 0, 0, 0]; TER.k0 = null; TER.left = TER.len * 60; TER.t = 0; TER.st = 'play';
  const teams = terTeamsOf(TER.size); try { botMatch(teams.length, { teams, youTeam: 0, spawn: B => terSpot(B.team >= 0 && B.team < 4 ? B.team : 1) }); } catch (e) { TER.err = 'bots: ' + e.message; }
  for (const B of BOT.list || []) try { botSpawn(B); } catch (e) {}   /* PLAY AGAIN: every bot back to its base */
  const P = player, s = terSpot(0); P.pos.set(s[0], s[1] + .05, s[2]); P.vel.set(0, 0, 0); P.safe = P.pos.clone(); camYaw = P.yaw = terFaceIn(0); P.hp = HP.max; try { hpDraw(); } catch (e) {}
  try { if (typeof toastSay === 'function') toastSay('HOLD THE MOST TILES'); } catch (e) {} }
function terScore() { return terCounts(); }   /* (later modes: 'hold' = points per second per held zone, 'elim' / 'lives' = bodies left) */
function terEnd() { if (TER.st !== 'play') return; TER.st = 'end'; terKills(); const n = terScore(), K = TER.kills; let w = -1, best = -1, tie = false;
  for (let k = 0; k < 4; k++) { const v = n[k] * 1000 + K[k]; if (v > best) { best = v; w = k; tie = false; } else if (v === best) tie = true; }
  if (tie) w = -1; try { botMatch(0, { teams: [], youTeam: 0 }); } catch (e) {} terCardEnd(n, w); }
// team kills: hers + her team's bots + each team's bots (from the bots' own tallies, counted since the start)
function terKills() { const K = [0, 0, 0, 0], k0 = TER.k0 || (TER.k0 = { you: BOT.youK || 0 }); K[0] += (BOT.youK || 0) - k0.you; for (const B of BOT.list || []) { const t = B.team; if (t >= 0 && t < 4) K[t] += B.k || 0; } TER.kills = K; }

// ---- THE FRAME (10 update, after the bots)
function terTick(dt) { if (!TER.on) return; if (!TER.built) { TER.built = true; try { terBoardBuild(); terWallBuild(); terHudBuild(); terReset(); terWarm(); } catch (e) { TER.err = String(e && e.stack || e).slice(0, 300); console.warn('territory', e); TER.on = false; return; } }
  if (selecting) { terPill(); return; }
  if (!TER.placed) { if (document.getElementById('load')) return; /* the loading screen still up: wait (the card would sit on it) */ TER.placed = true; const P = player, s = terSpot(0); P.pos.set(s[0], s[1] + .05, s[2]); P.vel.set(0, 0, 0); P.safe = P.pos.clone(); camYaw = P.yaw = terFaceIn(0); try { botMatch(0, { teams: [], youTeam: 0 }); } catch (e) {} terCardStart(); }
  const t = (TER.board.material.uniforms.uTime.value += dt); TER.wall.material.uniforms.uTime.value = t; TER.wall.material.uniforms.uMe.value.copy(player.pos);
  { const U = TER.wall.material.uniforms.uHit.value; if (U.w > 0) { U.w += dt * 1.4; if (U.w >= 1) U.w = -9; } }
  terHold(player.pos, player.vel, true); for (const B of BOT.list || []) if (B.pos) terHold(B.pos, B.vel, false);
  if (TER.st === 'play') { TER.t += dt; TER.left -= dt; if ((TER.kt = (TER.kt || 0) + dt) > .5) { TER.kt = 0; terKills(); } if (TER.left <= 0) terEnd(); }
  terPill(); }
// every new material compiled now, at build, through the look's own path (no compile in play)
function terWarm() { const L = [TER.board, TER.wall];
  { const cv = document.createElement('canvas'); cv.width = cv.height = 4; const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, toneMapped: false, depthWrite: false })); sp.position.copy(player.pos); scene.add(sp); L.push(sp); TER.warmSp = sp; }   /* the bots' name tags (12 botTag): the same settings, so the first bot doesn't compile in play */
  for (const m of L) try { if (typeof wuPathCompile === 'function') wuPathCompile(m, scene); else renderer.compile(m, camera, scene); } catch (e) {} if (TER.warmSp) { scene.remove(TER.warmSp); TER.warmSp.material.map.dispose(); TER.warmSp.material.dispose(); TER.warmSp = null; } }
function terStat() { return { on: TER.on, st: TER.st, left: Math.round(TER.left), len: TER.len, size: TER.size, tiles: terCounts(), kills: TER.kills, bots: (BOT.list || []).length, chunks: [...chunks.keys()].length, calm: TER.calm, err: TER.err }; }
// at load: on this page the world starts at her base (the boot builds round SLICE.spawn; quietAt / the fall rescue read it too)
if (TER.on) { const s = terBase(0); SLICE.spawn[0] = s[0]; SLICE.spawn[2] = s[1] + 4; try { player.pos.set(SLICE.spawn[0], 0, SLICE.spawn[2]); } catch (e) {} }
// perf MISC: the page + the switches
setTimeout(() => { if (window.JAX) window.JAX.ter = { TER, stat: terStat, start: terStart, end: terEnd, set: terSet, counts: terCounts, tileAt: terTileAt };
  if (typeof perfRow !== 'function') return;
  const nav = document.createElement('button'); nav.textContent = 'TERRITORY (?sb=territory)'; nav.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); navGo('./index.html?sb=territory&go=1'); }); perfRow('MISC', nav);
  const sw = (lbl, get, flip) => { const b = document.createElement('button'), l = () => b.textContent = lbl + ': ' + get(); l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); flip(); terSave(); l(); }); perfRow('MISC', b); };
  sw('TERRITORY CITY ENEMIES', () => TER.calm ? 'OFF (the plus is calm)' : 'ON -- next load', () => TER.calm = !TER.calm);
  sw('TERRITORY GRID LINES', () => TER.grid ? 'ON' : 'OFF', () => { TER.grid = !TER.grid; if (TER.board) TER.board.material.uniforms.uGrid.value = TER.grid ? 1 : 0; }); }, 0);
