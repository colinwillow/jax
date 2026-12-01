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
    crate: [['none', 10], ['volts', 32], ['ammo', 20], ['health', 11], ['power', 13], ['orb', 8], ['weapon', 6]],
    tank: [['volts', 26], ['ammo', 26], ['health', 10], ['power', 18], ['orb', 10], ['weapon', 10]],
    barrel: [['none', 36], ['volts', 28], ['ammo', 14], ['health', 9], ['power', 9], ['weapon', 4]],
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
const LMAT = { volts: lootAdd(LOOT.col.volts, 1.5), voltsIn: lootAdd(0xffffff, 1.8), health: lootAdd(LOOT.col.health, 1.05), healthIn: lootAdd(0xffffff, 1.4),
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
  else if (type === 'power') { const D = PWD[sub]; c = D.c; for (const [geo, x, y, z, rx, ry, rz] of D.parts) { const me = new THREE.Mesh(PWGEO[geo], PWMAT[sub]); me.position.set(x, y, z); me.rotation.set(rx, ry, rz); body.add(me); }
    const ring = new THREE.Mesh(PWGEO.ring, PWMAT[sub]); ring.rotation.x = Math.PI / 2; g.add(ring); g.userData.ring = ring; body.scale.setScalar(1.3); }
  const h = lootHalo(c); h.scale.setScalar(type === 'weapon' ? 1.6 : type === 'power' ? 1.5 : type === 'volts' ? .7 : 1.05); g.add(h); g.userData.halo = h;
  return g; }
// ---------------------------------------------------------------- BULLET POWER-UPS (build 247, his: "you might just be using a pistol, but you run
// through a blue power-up and now your bullets are extra strong, or explosive, or fast, maybe rapid fire as a pickup, maybe a shield"). Timed modifiers on
// WHATEVER gun she holds, picked up by running through a glowing TOKEN (one shape + colour per type, so it reads at a glance). A HUD chip per active type with
// a draining bar; the same type again EXTENDS it (to 2x its time); two different types STACK (PW.max; a third pushes out the one with least time left).
//  POWER bigger + heavier hits | EXPLOSIVE a small blast at each hit (it carves blocks) | FAST high-velocity | RAPID fire rate up | SPREAD 3-way (rockets too)
//  PIERCE passes through enemies / blocks | SHIELD a short bubble on her (no damage while it is up)
const PWD = {
  power: { name: 'POWER', c: 0xff3048, dur: 12, glyph: '■', parts: [['cube', 0, 0, 0, .6, .6, 0]] },
  explosive: { name: 'EXPLOSIVE', c: 0xff8a1a, dur: 10, glyph: '✸', parts: [['ico', 0, 0, 0, 0, 0, 0]] },
  fast: { name: 'FAST', c: 0x3af4ff, dur: 12, glyph: '➤', parts: [['arrow', 0, 0, 0, 0, 0, -Math.PI / 2], ['arrow', -.12, 0, 0, 0, 0, -Math.PI / 2]] },
  rapid: { name: 'RAPID', c: 0xffe23a, dur: 10, glyph: '≋', parts: [['bar', 0, .1, 0, 0, 0, 0], ['bar', 0, 0, 0, 0, 0, 0], ['bar', 0, -.1, 0, 0, 0, 0]] },
  spread: { name: 'SPREAD', c: 0xff3ad2, dur: 10, glyph: '⋔', parts: [['fan', 0, 0, 0, 0, 0, -Math.PI / 2], ['fan', 0, 0, 0, 0, 0, -Math.PI / 2 + .55], ['fan', 0, 0, 0, 0, 0, -Math.PI / 2 - .55]] },
  pierce: { name: 'PIERCE', c: 0xb48cff, dur: 12, glyph: '⟶', parts: [['needle', 0, 0, 0, 0, 0, Math.PI / 2]] },
  shield: { name: 'SHIELD', c: 0x4aa8ff, dur: 8, glyph: '◎', parts: [['shell', 0, 0, 0, 0, 0, 0], ['core', 0, 0, 0, 0, 0, 0]] } };
const PW = { on: {}, max: 2, rapidK: .5, dmgK: 2.5, fastK: 1.9, pierceN: 3, spreadA: .13, boomR: .9 };
const PWGEO = { cube: new THREE.BoxGeometry(.24, .24, .24), ico: new THREE.IcosahedronGeometry(.17, 0), arrow: new THREE.ConeGeometry(.11, .26, 4), bar: new THREE.BoxGeometry(.34, .05, .1),
  fan: new THREE.ConeGeometry(.05, .3, 3).translate(0, .15, 0), needle: new THREE.OctahedronGeometry(.1, 0).scale(1, 3.2, 1), shell: new THREE.IcosahedronGeometry(.2, 1), core: new THREE.IcosahedronGeometry(.08, 0),
  ring: new THREE.TorusGeometry(.32, .018, 6, 32) };
const PWMAT = {}; for (const k in PWD) PWMAT[k] = lootAdd(PWD[k].c, 1.8);
PWMAT.shield = new THREE.MeshBasicMaterial({ color: new THREE.Color(PWD.shield.c).multiplyScalar(1.8), toneMapped: false, wireframe: true });
// the shield's BUBBLE on her: a wire icosphere + a faint additive fill (made at boot, hidden; warmAll compiles it)
const pwBubble = new THREE.Group();
{ const wm = new THREE.MeshBasicMaterial({ color: new THREE.Color(PWD.shield.c).multiplyScalar(1.4), wireframe: true, transparent: true, opacity: .45, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const fm = new THREE.MeshBasicMaterial({ color: new THREE.Color(PWD.shield.c).multiplyScalar(.6), transparent: true, opacity: .16, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  const gq = new THREE.IcosahedronGeometry(1.05, 2); pwBubble.add(new THREE.Mesh(gq, wm), new THREE.Mesh(gq, fm)); pwBubble.userData.wm = wm; pwBubble.userData.fm = fm; }
pwBubble.visible = false; scene.add(pwBubble);
// the HUD chips (left, under the time buttons)
const pwHud = document.createElement('div');
pwHud.style.cssText = 'position:fixed;left:calc(env(safe-area-inset-left) + 12px);top:calc(env(safe-area-inset-top) + 52px);z-index:20;pointer-events:none;display:flex;flex-direction:column;gap:5px';
document.body.appendChild(pwHud);
const pwChips = {};
function pwChip(k) { let C = pwChips[k]; if (C) return C; const D = PWD[k], col = '#' + new THREE.Color(D.c).getHexString(), el = document.createElement('div');
  el.style.cssText = `display:none;position:relative;min-width:104px;padding:4px 8px 6px;border-radius:7px;border:1.5px solid ${col};background:rgba(8,10,18,.55);box-shadow:0 0 10px ${col}66;font:900 11px/1 system-ui,sans-serif;letter-spacing:.12em;color:${col};text-shadow:0 0 6px ${col}`;
  el.innerHTML = `<span style="font-size:13px;margin-right:6px">${D.glyph}</span>${D.name}<div style="position:absolute;left:6px;right:6px;bottom:2px;height:2px;border-radius:1px;background:rgba(255,255,255,.12)"><div style="height:100%;width:100%;background:${col};box-shadow:0 0 5px ${col}"></div></div>`;
  pwHud.appendChild(el); return pwChips[k] = { el, bar: el.lastElementChild.firstElementChild }; }
function pwOn(k) { const D = PWD[k], A = PW.on[k];
  if (A) A.t = Math.min(D.dur * 2, A.t + D.dur);
  else { const ks = Object.keys(PW.on); if (ks.length >= PW.max) { let lo = ks[0]; for (const q of ks) if (PW.on[q].t < PW.on[lo].t) lo = q; pwOff(lo); } PW.on[k] = { t: D.dur }; }
  const C = pwChip(k); C.el.style.display = ''; pwHud.appendChild(C.el); C.el.animate([{ transform: 'scale(1.25)' }, { transform: 'scale(1)' }], { duration: 220 }); }
function pwOff(k) { delete PW.on[k]; const C = pwChips[k]; if (C) C.el.style.display = 'none'; }
let pwHitSeen = 0;
function pwTick(dt) { const P = player;
  for (const k in PW.on) { const A = PW.on[k]; A.t -= dt; const C = pwChip(k), u = clamp(A.t / PWD[k].dur, 0, 1);
    C.bar.style.width = (100 * u).toFixed(1) + '%'; C.el.style.opacity = A.t < 2 && Math.sin(A.t * 18) < 0 ? .45 : 1;
    if (A.t <= 0) { pwOff(k); sfxSet('ui', .25, .7, .8); } }
  { const want = selecting ? 'none' : 'flex'; if (pwHud.style.display !== want) pwHud.style.display = want; }
  // SHIELD: she takes no damage (the health's own grace window held open) and the bubble rides her; a blocked hit flashes it
  const sh = !!PW.on.shield && !selecting; pwBubble.visible = sh;
  if (sh) { P.grace = Math.max(P.grace || 0, .15); pwBubble.position.copy(gravPt(_lootA.set(P.pos.x, P.pos.y + .95, P.pos.z)));
    pwBubble.rotation.y += dt * .8; pwBubble.rotation.x += dt * .3; const ending = PW.on.shield.t < 2 && Math.sin(PW.on.shield.t * 18) < 0;
    if ((P.hitN || 0) !== pwHitSeen) { pwBubble.userData.k = 1; sfxSet('ping', .3, .8, .9); }
    pwBubble.userData.k = Math.max(0, (pwBubble.userData.k || 0) - dt * 4); const k = pwBubble.userData.k;
    pwBubble.userData.wm.opacity = ending ? .12 : .45 + .5 * k; pwBubble.userData.fm.opacity = .16 + .3 * k; pwBubble.scale.setScalar(1 + .12 * k + .03 * Math.sin(clock * 6)); }
  pwHitSeen = P.hitN || 0; }
const _lootUp = new THREE.Vector3(0, 1, 0);
function _lootRot(v, a) { return v.applyAxisAngle(Math.abs(v.y) > .9 ? _lootA.set(1, 0, 0) : _lootUp, a); }
function pwBullet(U, GN) { const on = PW.on; if (!Object.keys(on).length) return;
  U.pw = 1; if (on.power) { U.dmg *= PW.dmgK; U.m.scale.set(2.4, 2.4, 1.3); } if (on.fast) { U.v.multiplyScalar(PW.fastK); U.m.scale.z *= 1.9; }
  if (on.pierce) U.pierce = PW.pierceN; if (on.explosive) U.boom = 1;
  if (on.spread && !U.extra) for (const s of [-1, 1]) { const m = new THREE.Mesh(U.m.geometry, U.m.material); m.scale.copy(U.m.scale); const v = _lootRot(U.v.clone(), s * PW.spreadA);
    m.position.copy(U.m.position); m.lookAt(_lootA.copy(m.position).add(v)); scene.add(m); bullets.push({ m, v, age: 0, dmg: U.dmg, pw: 1, pierce: U.pierce, boom: U.boom, extra: 1 }); } }
function lootHit(U, dir, hit) { // a powered bullet hit something: true = it flies on
  const p = U.m.position;
  if (U.boom) { if (p.distanceTo(player.pos) > 2.2) explode(p.clone(), PW.boomR, .35, .2, false, 'pop', 'pop'); else for (let q = 0; q < 8; q++) puff(p, new THREE.Vector3(rand(-3, 3), rand(0, 3), rand(-3, 3)), .3, .2, .5, 0xffe9a0, 0xff6010, true, 1, 2); }
  if (U.pierce > 0 && hit !== 'ground' && hit !== 'stone') { U.pierce--; p.addScaledVector(dir, hit === 'golem' || hit === 'robot' ? 1.2 : .35); return true; }
  return false; }
// LOOTWARM: one of each drop, hidden in the scene from boot, so warmAll compiles every loot program behind the loading card
const LOOTWARM = new THREE.Group(); LOOTWARM.position.set(0, -50, 0);
for (const [t, s] of [['volts'], ['health'], ['ammo', 'rifle'], ['weapon', 'rpg'], ...Object.keys(PWD).map(k => ['power', k])]) { const m = lootMesh(t, s); m.visible = false; LOOTWARM.add(m); }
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
  else if (k === 'power') lootDrop('power', at, pickOf(Math.random, Object.keys(PWD)));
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
  else if (D.type === 'power') { pwOn(D.sub); txt = PWD[D.sub].name + '!'; if (!sfxSet('powerup', .65, 1.1, 1.25)) sfxPickup(); sfxSet('plasmaHit', .25, 1.5, 1.7); }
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
function lootShot(w, U = null, GN = null, from = null, dir = null, launch = 1) {
  if (PW.on.rapid) player.fireCd *= PW.rapidK;
  if (U) pwBullet(U, GN); else if (from && PW.on.spread) for (const s of [-1, 1]) fireRocket(from, _lootRot(dir.clone(), s * PW.spreadA), launch, true);
  if (!(w in AMMO)) return; AMMO[w] = Math.max(0, AMMO[w] - 1); ammoHud(); if (AMMO[w] <= 0) { player.fireCd = Math.max(player.fireCd, 1); lootToast(AMMO_NAME[w] + ' EMPTY', 0xff6060); } }
// ---- every frame (from the update)
const _lootP = new THREE.Vector3(), _lootA = new THREE.Vector3();
function lootTick(dt) {
  ammoHud(); pwTick(dt); { const want = selecting ? 'none' : ''; if (voltsEl.style.display !== want) voltsEl.style.display = want; }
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
    if (m.userData.ring) { m.userData.ring.rotation.z += dt * 2.2; m.userData.ring.rotation.x = Math.PI / 2 + Math.sin(D.t * 1.7) * .5; }
    const B = m.userData.body; B.rotation.y += D.spin * dt; if (!D.rest && !D.pull) B.rotation.x += D.spin * .6 * dt; else B.rotation.x = damp(B.rotation.x, 0, 6, dt);
    m.userData.halo.material.opacity = .65 + .25 * Math.sin(clock * 5 + i);
    if (D.t > LOOT.life) { const s = 1 - (D.t - LOOT.life) / 1.5; if (s <= 0) { scene.remove(m); drops.splice(i, 1); continue; } m.scale.setScalar(s); }
  } }
// ---- debug (after every part has run)
setTimeout(() => { if (window.JAX) window.JAX.loot = { LOOT, AMMO, drops,
  drop(type = 'volts', sub = null) { const P = player, f = new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw)); return lootDrop(type, gravPt(P.pos.clone().addScaledVector(f, 2.5)), sub || (type === 'ammo' || type === 'weapon' ? 'rifle' : null)); },
  roll(src = 'crate', n = 1) { const P = player, f = new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw)); for (let i = 0; i < n; i++) lootRoll(P.pos.clone().addScaledVector(f, 3), src); },
  smash(i = 0) { const R = PROPS[i]; if (R) smashProp(R, null); return !!R; },
  give(k = 'power') { if (PWD[k]) pwOn(k); return Object.keys(PW.on); }, PW, PWD,
  props: () => PROPS.map(R => ({ id: R.id, alive: R.alive, c: R.c.toArray().map(v => +v.toFixed(1)) })) }; }, 0);
