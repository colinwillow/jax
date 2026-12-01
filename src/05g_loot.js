// ---------------------------------------------------------------- LOOT (build 246, new part 05g, his: "a big part of this game is LOOT boxes, loot drops:
// breaking barrels and boxes is gonna be really satisfying, and what falls out isn't always just gone -- sometimes it's ammo, health... but also BULLET TYPES").
//  * every breakable container ROLLS A WEIGHTED TABLE when it breaks (LOOT.tables: the slice's loot crates / crate stacks, the tanks, the red barrels, a glow
//    crate cell in a kit structure): nothing / VOLTS (coins, the currency) / AMMO for the gun she holds / HEALTH / a POWER ORB (grenade charges) / a rare GUN.
//  * the drops POP out on an arc, bounce, spin, glow by type (one soft additive halo sprite each), MAGNET to her when she is near, and land with a pickup
//    sound + a toast on the HUD. The break itself: a hit-stop beat, a burst of debris in the container's colours, a crack + thud.
//  * AMMO: the pistol (and dual pistols, grenades) are infinite; the rifle, auto rifle and RPG count down (AMMO), the rack shows each count, and a gun that
//    runs dry drops her back to the PISTOL by itself (an empty gun picked on the rack bounces back too).
//  Hooks (one line each): 09 smashProp -> lootBreak, 09 fireBullet + 05 fireRocket -> lootShot, 05 barrel blow -> lootRoll, 09 bulletHit cell -> lootCell,
//  10 the update -> lootTick. Debug: window.JAX.loot (drop(type, sub), roll(src), AMMO, LOOT).
const LOOT = { on: true, life: 30, magnet: 3.4, take: .75, grav: 20, volts: 0,
  tables: { // [what, weight]
    crate: [['none', 12], ['volts', 34], ['ammo', 22], ['health', 12], ['orb', 12], ['weapon', 8]],
    tank: [['volts', 30], ['ammo', 30], ['health', 10], ['orb', 15], ['weapon', 15]],
    barrel: [['none', 40], ['volts', 30], ['ammo', 15], ['health', 10], ['weapon', 5]],
    cell: [['none', 88], ['volts', 9], ['ammo', 2], ['health', 1]] },
  col: { volts: 0xffd84a, health: 0x5dff9a, rifle: 0xffa030, rifle_auto: 0x7dff3a, rpg: 0xff4a5a } };
const AMMO = { rifle: 20, rifle_auto: 80, rpg: 4 }; // what she starts with (his guns stay testable; they run out now)
const AMMO_MAX = { rifle: 60, rifle_auto: 300, rpg: 16 }, AMMO_GIVE = { rifle: 8, rifle_auto: 40, rpg: 2 };
const AMMO_NAME = { rifle: 'RIFLE', rifle_auto: 'AUTO', rpg: 'RPG' };
const drops = [];
// ---- the looks: shared geometry + materials, all made at boot (and drawn once by warmAll: see LOOTWARM)
const lootGlowTex = (() => { const N = 64, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d');
  const gr = g.createRadialGradient(N / 2, N / 2, 0, N / 2, N / 2, N / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.3, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, N, N); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const lootAdd = (c, k = 1.6) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), toneMapped: false });
const LGEO = { coin: new THREE.CylinderGeometry(.13, .13, .035, 14).rotateX(Math.PI / 2), coinIn: new THREE.CylinderGeometry(.075, .075, .045, 10).rotateX(Math.PI / 2),
  crossA: new THREE.BoxGeometry(.34, .11, .11), crossB: new THREE.BoxGeometry(.11, .34, .11), box: new THREE.BoxGeometry(.34, .2, .22), band: new THREE.BoxGeometry(.36, .06, .24),
  gun: new THREE.BoxGeometry(.62, .12, .1), grip: new THREE.BoxGeometry(.08, .16, .08), barrel: new THREE.CylinderGeometry(.03, .03, .32, 8).rotateZ(Math.PI / 2) };
const LMAT = { volts: lootAdd(LOOT.col.volts, 1.5), voltsIn: lootAdd(0xffffff, 1.8), health: lootAdd(LOOT.col.health, 1.6), healthIn: lootAdd(0xffffff, 1.4),
  shell: new THREE.MeshStandardMaterial({ color: 0x2a2c36, roughness: .45, metalness: .6 }), band: {} };
for (const g of ['rifle', 'rifle_auto', 'rpg']) LMAT.band[g] = lootAdd(LOOT.col[g], 1.7);
const lootHaloMat = {}; // one sprite material per colour (additive, never depth-written)
function lootHalo(c) { let m = lootHaloMat[c]; if (!m) m = lootHaloMat[c] = new THREE.SpriteMaterial({ map: lootGlowTex, color: new THREE.Color(c).multiplyScalar(1.3), transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const s = new THREE.Sprite(m); s.scale.setScalar(.9); return s; }
function lootMesh(type, sub) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); g.userData.body = body; let c = 0xffffff;
  if (type === 'volts') { c = LOOT.col.volts; body.add(new THREE.Mesh(LGEO.coin, LMAT.volts), new THREE.Mesh(LGEO.coinIn, LMAT.voltsIn)); }
  else if (type === 'health') { c = LOOT.col.health; body.add(new THREE.Mesh(LGEO.crossA, LMAT.health), new THREE.Mesh(LGEO.crossB, LMAT.health)); body.scale.setScalar(1.15); }
  else if (type === 'ammo') { c = LOOT.col[sub]; const b = new THREE.Mesh(LGEO.box, LMAT.shell); b.castShadow = true; body.add(b, new THREE.Mesh(LGEO.band, LMAT.band[sub])); }
  else if (type === 'weapon') { c = LOOT.col[sub]; const b = new THREE.Mesh(LGEO.gun, LMAT.shell), gr = new THREE.Mesh(LGEO.grip, LMAT.shell), br = new THREE.Mesh(LGEO.barrel, LMAT.band[sub]), bd = new THREE.Mesh(LGEO.band, LMAT.band[sub]);
    gr.position.set(-.12, -.12, 0); br.position.x = .42; bd.scale.set(1.75, .7, .5); b.castShadow = true; body.add(b, gr, br, bd); body.scale.setScalar(1.25); }
  const h = lootHalo(c); h.scale.setScalar(type === 'weapon' ? 1.6 : type === 'volts' ? .7 : 1.05); g.add(h); g.userData.halo = h;
  return g; }
// LOOTWARM: one of each drop, hidden in the scene from boot, so warmAll compiles every loot program behind the loading card
const LOOTWARM = new THREE.Group(); LOOTWARM.position.set(0, -50, 0);
for (const [t, s] of [['volts'], ['health'], ['ammo', 'rifle'], ['weapon', 'rpg']]) { const m = lootMesh(t, s); m.visible = false; LOOTWARM.add(m); }
scene.add(LOOTWARM);
// ---- the HUD: VOLTS counter (under the power count), a pickup TOAST, and the AMMO count on each gun of the rack
const voltsEl = document.createElement('div');
voltsEl.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top) + 52px);transform:translateX(-50%);z-index:20;pointer-events:none;display:none;font:800 12px/1 system-ui,sans-serif;letter-spacing:.12em;color:#ffe066;text-shadow:0 0 6px #ffb000,0 1px 2px #000;transition:transform .12s';
document.body.appendChild(voltsEl);
const toastEl = document.createElement('div');
toastEl.style.cssText = 'position:fixed;left:50%;top:58%;transform:translate(-50%,0);z-index:21;pointer-events:none;opacity:0;font:900 15px/1 system-ui,sans-serif;letter-spacing:.14em;color:#fff;text-shadow:0 0 8px currentColor,0 1px 2px #000;transition:opacity .25s,transform .25s;white-space:nowrap';
document.body.appendChild(toastEl);
let toastT = 0;
function lootToast(txt, c) { toastEl.textContent = txt; toastEl.style.color = '#' + new THREE.Color(c).getHexString(); toastEl.style.transition = 'none'; toastEl.style.opacity = 1; toastEl.style.transform = 'translate(-50%,0) scale(1.25)';
  void toastEl.offsetWidth; toastEl.style.transition = 'opacity .35s, transform .2s'; toastEl.style.transform = 'translate(-50%,0) scale(1)'; toastT = 1.1; }
function voltsDraw(kick) { voltsEl.textContent = '◆ ' + LOOT.volts + ' VOLTS'; if (kick) { voltsEl.style.transform = 'translateX(-50%) scale(1.3)'; setTimeout(() => { voltsEl.style.transform = 'translateX(-50%)'; }, 110); } }
voltsDraw();
let ammoShown = '';
function ammoHud() { const k = AMMO.rifle + ',' + AMMO.rifle_auto + ',' + AMMO.rpg; if (k === ammoShown) return; ammoShown = k;
  for (const el of document.querySelectorAll('#wswap [data-w]')) { const w = el.dataset.w; if (!(w in AMMO)) continue;
    let b = el.querySelector('.ammo'); if (!b) { b = document.createElement('span'); b.className = 'ammo'; b.style.cssText = 'position:absolute;right:2px;bottom:0;font:800 9px/1 system-ui;color:#fff;text-shadow:0 1px 2px #000;pointer-events:none'; el.style.position = 'relative'; el.appendChild(b); }
    b.textContent = AMMO[w]; el.style.opacity = AMMO[w] > 0 ? '' : '.35'; } }
// ---- rolling + dropping
function lootPick(src) { const T = LOOT.tables[src] || LOOT.tables.crate; let s = 0; for (const [, w] of T) s += w; let r = Math.random() * s; for (const [k, w] of T) { r -= w; if (r <= 0) return k; } return 'none'; }
function lootRoll(p, src = 'crate') { if (!LOOT.on) return; const k = lootPick(src); if (k === 'none') return;
  const at = p.clone ? p.clone() : new THREE.Vector3(p.x, p.y, p.z);
  if (k === 'volts') { const n = src === 'cell' ? 1 + Math.floor(Math.random() * 2) : 3 + Math.floor(Math.random() * 5); for (let i = 0; i < n; i++) lootDrop('volts', at, null, i / n); }
  else if (k === 'ammo') lootDrop('ammo', at, lootAmmoGun());
  else if (k === 'weapon') lootDrop('weapon', at, pickOf(Math.random, ['rifle', 'rifle_auto', 'rpg']));
  else if (k === 'orb') { const kind = pickOf(Math.random, ['plasma', 'cluster', 'vortex', 'plasma', 'cluster']), g = makeOrb(kind); g.position.copy(at).setY(at.y + .4); scene.add(g); ORBS.push({ g, kind, t: -1, drop: 1 }); }
  else lootDrop(k, at);
  if (k !== 'none') sfxSet('pop', .45, 1, 1.25); }
function lootAmmoGun() { const w = weapon(); if (w in AMMO) return w; // the gun she holds -- or, on the pistol, the one she is lowest on
  let best = 'rifle', lo = 9; for (const g in AMMO) { const f = AMMO[g] / AMMO_MAX[g]; if (f < lo) { lo = f; best = g; } } return best; }
function lootDrop(type, p, sub = null, u = Math.random()) {
  const m = lootMesh(type, sub); m.position.copy(p); m.position.y += .3; scene.add(m);
  const a = u * 6.283 + rand(-.4, .4), sp = rand(1.2, 3.2);
  drops.push({ m, type, sub, v: new THREE.Vector3(Math.sin(a) * sp, rand(5, 7.5), Math.cos(a) * sp), t: 0, rest: false, spin: rand(3, 6) * (Math.random() < .5 ? -1 : 1), floor: 0, pull: false });
  return drops[drops.length - 1]; }
function lootFloor(x, y, z) { let f = groundUnder(x, z, y + .2);
  const i = Math.floor(x / CELL), k = Math.floor(z / CELL); for (let j = Math.floor((y + .1) / CELL); j >= Math.max(0, Math.floor(f / CELL)); j--) if (cells.has(key(i, j, k))) { f = Math.max(f, (j + 1) * CELL); break; }
  return f; }
// ---- taking one
function lootTake(D) { const P = player; let txt = '', c = LOOT.col[D.sub || D.type] || 0xffffff;
  if (D.type === 'volts') { LOOT.volts += 1; voltsDraw(true); sfxSet('ping', .18, 1.6, 2.1); if (toastT <= 0 || toastEl.textContent.indexOf('VOLT') >= 0) { D.chain = (lootTake.vn = (toastT > 0 ? (lootTake.vn || 0) : 0) + 1); txt = '+' + D.chain + ' VOLTS'; } }
  else if (D.type === 'health') { hpHeal(3); txt = '+ HEALTH'; sfxPickup(); }
  else if (D.type === 'ammo') { const g = D.sub, n = Math.min(AMMO_MAX[g] - AMMO[g], AMMO_GIVE[g]); AMMO[g] += n; txt = '+' + n + ' ' + AMMO_NAME[g] + ' AMMO'; sfxSet('clang', .3, 1.3, 1.5); sfxPickup(); }
  else if (D.type === 'weapon') { const g = D.sub; AMMO[g] = Math.min(AMMO_MAX[g], AMMO[g] + AMMO_GIVE[g] * 2); txt = AMMO_NAME[g] + '!'; if (!sfxSet('powerup', .6, .9, 1)) sfxPickup(); sfxSet('clang', .35, .9, 1);
    const i = WEAPONS.indexOf(g); if (i >= 0 && weapon() !== g && !selecting) swapTo(i); }
  if (txt) lootToast(txt, c);
  for (let q = 0; q < (D.type === 'volts' ? 4 : 12); q++) puff(D.m.position.clone(), new THREE.Vector3(rand(-2.5, 2.5), rand(.5, 3.5), rand(-2.5, 2.5)), rand(.2, .45), .08, .01, 0xffffff, c, true, 1, 2.5);
  haptic(D.type === 'volts' ? 4 : 14); ammoShown = ''; }
// ---- the break: a hit-stop beat, more debris in its colours, a crack + thud, then the roll (called from smashProp for every loot crate / stack / tank)
const LBRK = { crate: [0xff9a2a, 0xffc060, 0x3a2a1a, 0x24222a], tank: [0xa0204c, 0xff3ab0, 0x3a3a44, 0xd08a2a] };
function lootBreak(R) { const big = R.id === 'crates' || R.id === 'tank', cols = R.id === 'tank' ? LBRK.tank : LBRK.crate;
  HST.t = Math.max(HST.t, big ? .085 : .065); shake = Math.max(shake, big ? .26 : .2); haptic(24);
  for (let q = 0; q < 14; q++) spawnDebris(R.c.x + rand(-.3, .3), R.c.y + rand(-.2, .3), R.c.z + rand(-.3, .3), rand(-5, 5), rand(4, 9), rand(-5, 5), pickOf(Math.random, cols), rand(.06, .16), rand(2, 3.5), 14);
  for (let q = 0; q < 10; q++) puff(R.c.clone(), new THREE.Vector3(rand(-5, 5), rand(1, 5), rand(-5, 5)), rand(.15, .3), .1, .02, 0xffffff, cols[q % 2], true, 1, 2, -6);
  sfxSet('crash', .45, 1.05, 1.25); sfxSet('body', .5, .7, .85);
  lootRoll(R.c.clone().setY(R.st.min.y + .5), R.id === 'tank' ? 'tank' : 'crate'); }
function lootCell(cl, x, y, z) { if (cl && cl.fam && cl.fam.startsWith('crate')) lootRoll(new THREE.Vector3(x, y, z), 'cell'); }
// ---- a shot spends ammo (pistol / dual: free); the last one locks the trigger until the swap back to the pistol
function lootShot(w) { if (!(w in AMMO)) return; AMMO[w] = Math.max(0, AMMO[w] - 1); ammoHud(); if (AMMO[w] <= 0) { player.fireCd = Math.max(player.fireCd, 1); lootToast(AMMO_NAME[w] + ' EMPTY', 0xff6060); } }
// ---- every frame (from the update)
const _lootP = new THREE.Vector3(), _lootA = new THREE.Vector3();
function lootTick(dt) {
  ammoHud(); { const want = selecting ? 'none' : ''; if (voltsEl.style.display !== want) voltsEl.style.display = want; }
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) toastEl.style.opacity = 0; }
  { const w = weapon(); if (w in AMMO && AMMO[w] <= 0 && !selecting && player.swapT >= SWAP.half * 2 && player.swapTo !== 0) { swapTo(0); sfxClink(); } } // dry: back to the pistol
  const P = player; _lootP.copy(gravPt(_lootA.set(P.pos.x, P.pos.y + .8, P.pos.z)));
  for (let i = drops.length - 1; i >= 0; i--) { const D = drops[i], m = D.m; D.t += dt;
    const d = m.position.distanceTo(_lootP);
    if (D.t > .45 && d < LOOT.magnet) D.pull = true;
    if (D.pull) { const k = 10 + 30 * D.t; _lootA.subVectors(_lootP, m.position).normalize(); D.v.lerp(_lootA.multiplyScalar(Math.max(6, 14 - d * 2)), Math.min(1, k * dt * .3)); m.position.addScaledVector(D.v, dt);
      if (d < LOOT.take) { lootTake(D); scene.remove(m); drops.splice(i, 1); continue; } }
    else if (!D.rest) { D.v.y -= LOOT.grav * dt; m.position.addScaledVector(D.v, dt); const f = lootFloor(m.position.x, m.position.y, m.position.z) + .25;
      if (m.position.y < f) { m.position.y = f; if (D.v.y < -2) { D.v.y *= -.42; D.v.x *= .65; D.v.z *= .65; if (D.type !== 'volts') sfxSet('stone', .12, 1.3, 1.6); } else { D.rest = true; D.floor = f; D.v.set(0, 0, 0); } } }
    else m.position.y = D.floor + .08 + Math.sin(D.t * 3 + i) * .07;
    const B = m.userData.body; B.rotation.y += D.spin * dt; if (!D.rest && !D.pull) B.rotation.x += D.spin * .6 * dt; else B.rotation.x = damp(B.rotation.x, 0, 6, dt);
    m.userData.halo.material.opacity = .65 + .25 * Math.sin(clock * 5 + i);
    if (D.t > LOOT.life) { const s = 1 - (D.t - LOOT.life) / 1.5; if (s <= 0) { scene.remove(m); drops.splice(i, 1); continue; } m.scale.setScalar(s); }
  } }
// ---- debug (after every part has run)
setTimeout(() => { if (window.JAX) window.JAX.loot = { LOOT, AMMO, drops,
  drop(type = 'volts', sub = null) { const P = player, f = new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw)); return lootDrop(type, gravPt(P.pos.clone().addScaledVector(f, 2.5)), sub || (type === 'ammo' || type === 'weapon' ? 'rifle' : null)); },
  roll(src = 'crate', n = 1) { const P = player, f = new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw)); for (let i = 0; i < n; i++) lootRoll(P.pos.clone().addScaledVector(f, 3), src); },
  smash(i = 0) { const R = PROPS[i]; if (R) smashProp(R, null); return !!R; },
  props: () => PROPS.map(R => ({ id: R.id, alive: R.alive, c: R.c.toArray().map(v => +v.toFixed(1)) })) }; }, 0);
