// ================================================================ THE SHIELD: A REGENERATING SECOND BAR (code: EN -- the names SHIELD / SHL / shieldHit were already taken by
// the hit flash and the power-up shell; everything the player sees says SHIELD) (Colin, Dec 6, Halo-style: "you have two bars, health and below it the
// [energy]. Get shot, the energy goes down first; with it down, shots take health. Get away from the action and the energy regenerates when nobody's hitting you,
// but health does NOT regenerate -- you have to get health pickups for that"). Named SHIELD (Colin, Dec 6). The invincibility pickup is the OVERSHIELD: this bar SUPERCHARGED -- overfilled, hot gold-white with a moving shimmer,
// draining with its timer, her body shell on, no damage through (the respawn shield wears the same look while it lasts).
//  * HER: a hit's damage (04 hpTick) goes to ENERGY first, the overflow to health. EN.delay s after her last hit it refills over EN.regen s (a soft rising tone;
//    a ping when full). Health never regenerates (pickups: crates / tanks / barrels 9-11 %, the robots' POWER OF GREEN, and a hero's death drops one, below).
//  * EVERY HERO in versus: bots (botHurt) carry the same bar (on their name tag, under the HP); a player's phone runs its own (the victim applies the damage).
//  * MELEE BREAKS ENERGY (EN.melee, the Halo rule): a melee blow drains all the energy AND lands its full damage on health -- so the 1096 goal holds exactly:
//    two melee hits kill a 10 HP hero from full, energy or not, while every gun has to chew through the energy first.
//  * ROBOTS in PvE carry no energy (fodder stays fodder); she has her bar in PvE too.
//  * THE HUD: a cyan-white segmented bar directly under the health window, the same width, on its own dark backing (no CSS filter): it CRACKS + flashes white
//    when it breaks to 0, and a glass-zap plays; a hit that only takes energy sounds different (a bright plasma tick) from one that takes health.
// Perf PLAYER & MOVES: ENERGY BAR on/off, ENERGY AMOUNT, ENERGY REGEN DELAY, ENERGY REGEN TIME, MELEE BREAKS ENERGY.
const EN = { on: true, cap: true, max: 5, delay: 3.5, regen: 2.5, melee: true, hpDrop: .5, me: 5, hitT: -99, regenOn: false, shown: -1 };
try { const o = JSON.parse(localStorage.getItem('jax.energy') || 'null'); if (o) { if (o.on != null) EN.on = !!o.on; if (o.max >= 1 && o.max <= 15) EN.max = +o.max; if (o.delay >= .5 && o.delay <= 10) EN.delay = +o.delay; if (o.regen >= .5 && o.regen <= 8) EN.regen = +o.regen; if (o.melee != null) EN.melee = !!o.melee; if (o.cap != null) EN.cap = !!o.cap; } } catch (e) {}
EN.me = EN.max;
// the shared rule: what of `dmg` gets through to health, given an energy pool (mutated via get / set)
function enSplit(en, dmg, kind) { if (!EN.on || en <= 0) return { en: Math.max(0, en), hp: dmg }; if (kind === 'melee' && EN.melee) return { en: 0, hp: dmg, broke: en > 0 };
  const take = Math.min(en, dmg); return { en: en - take, hp: dmg - take, broke: take > 0 && en - take <= 1e-6 }; }
// HER: called from 04 hpTick with the hit's damage; returns what reaches health
function enAbsorbMe(dmg, kind) { if (!EN.on) return dmg; const P = player, R = enSplit(EN.me, dmg, kind); EN.me = R.en; EN.hitT = clock; EN.regenOn = false;
  if (R.broke) enBreakFx(); else if (R.hp <= 0) { try { if (!sfxSet('plasmaHit', .35, 1.5, 1.7)) sfxSet('ping', .3, 1.5, 1.7); } catch (e) {} }
  enDraw(); return R.hp; }
// A BOT (12 botHurt)
function enAbsorbBot(B, dmg, kind) { if (!EN.on) return dmg; if (B.en == null) B.en = EN.max; const R = enSplit(B.en, dmg, kind); B.en = R.en; B.enT = BOT.t; B.tagDirty = 1;
  if (R.broke && B.root.visible) { for (let q = 0; q < 10; q++) spark(new THREE.Vector3(B.pos.x, B.pos.y + 1.1, B.pos.z), new THREE.Vector3(rand(-3, 3), rand(0, 3), rand(-3, 3)), rand(.2, .35), rand(.08, .14), 8 + (q % 4), [1.4, 2.4, 2.8], { drag: 3 });
    if (B.pos.distanceTo(player.pos) < 30) try { sfxSet('imp_glass', .35, 1.2, 1.4); } catch (e) {} } return R.hp; }
// every frame: her regen + the bots'
function enTick(dt) { if (!EN.on) { if (enEl.style.display !== 'none') enEl.style.display = 'none'; return; } const P = player;
  { const want = selecting || (typeof hpEl !== 'undefined' && hpEl.style.display === 'none') ? 'none' : 'block'; if (enEl.style.display !== want) enEl.style.display = want; }
  if (P.down) { EN.me = EN.max; EN.hitT = -99; } /* she comes back full */
  else if (EN.me < EN.max && clock - EN.hitT > EN.delay) { if (!EN.regenOn) { EN.regenOn = true; try { sfxSet('ui', .22, 1.3, 1.45); } catch (e) {} }
    EN.me = Math.min(EN.max, EN.me + EN.max / EN.regen * dt); if (EN.me >= EN.max) { EN.regenOn = false; try { sfxSet('ping', .25, 1.7, 1.9); } catch (e) {} } }
  for (const B of BOT.list) { if (B.en == null || B.down) { B.en = EN.max; continue; } if (B.en < EN.max && BOT.t - (B.enT || -99) > EN.delay) { const was = Math.floor(B.en * 4); B.en = Math.min(EN.max, B.en + EN.max / EN.regen * dt); if (Math.floor(B.en * 4) !== was) B.tagDirty = 1; } }
  enDraw(); }
// ---- THE HUD (1176, his Halo note: "remove the word SHIELD and the thin bars under the health bar; the shield is a light bluish-white bar drawn OVER the
// health bar, on the same track; it drains first, flashing red / white; it refills only up to the current health level, with a shimmer when it's full"):
// an overlay ON the health window, segment for segment with the chunks (the same flex layout as 04 hpWin). Its length, in chunks, is
// (EN.me / EN.max) x the health mark (EN.cap: SHIELD CAP TO HEALTH, default ON) or x HP.max (OFF). The pool itself (EN.max) is unchanged: only how it is
// drawn. The OVERSHIELD fills the whole track hot gold-white with a moving shimmer. No CSS filter / drop-shadow (iOS).
const enEl = document.createElement('div'); enEl.id = 'shieldbar'; enEl.style.cssText = 'position:absolute;pointer-events:none;display:none;box-sizing:border-box;z-index:2;overflow:visible';
const enWin = document.createElement('div'); enWin.style.cssText = 'position:absolute;inset:0;display:flex;gap:2.5%;padding:0 2.5% 0 2%;box-sizing:border-box;align-items:center'; enEl.appendChild(enWin);
const EN_COOL = 'linear-gradient(180deg,rgba(255,255,255,.97) 0%,rgba(214,240,255,.93) 45%,rgba(140,205,255,.9) 100%)', EN_HOT = 'linear-gradient(100deg,#fff6c8 0%,#ffd040 30%,#ffffff 50%,#ffc020 70%,#fff6c8 100%)';
const EN_CLIP = 'polygon(16% 0,100% 0,84% 100%,0 100%)';
const enSegs = []; for (let i = 0; i < (typeof HP !== 'undefined' ? HP.max : 10); i++) { const d = document.createElement('div'); d.style.cssText = `position:relative;flex:1;height:70%;clip-path:${EN_CLIP}`;
  const f = document.createElement('div'); f.style.cssText = `position:absolute;left:0;top:0;bottom:0;width:0;background:${EN_COOL}`; const g = document.createElement('div'); g.style.cssText = 'position:absolute;top:0;bottom:0;left:0;width:0;opacity:0;background:#ff3a4a';
  d.append(f, g); enWin.appendChild(d); enSegs.push({ d, f, g, k: 0 }); }
const enShine = document.createElement('div'); enShine.style.cssText = 'position:absolute;top:8%;bottom:8%;left:0;width:22%;opacity:0;pointer-events:none;background:linear-gradient(100deg,rgba(255,255,255,0) 0%,rgba(255,255,255,.95) 50%,rgba(255,255,255,0) 100%)'; enEl.appendChild(enShine);
const enFlash = document.createElement('div'); enFlash.style.cssText = 'position:absolute;inset:-6% 0;background:#fff;opacity:0;pointer-events:none'; enEl.appendChild(enFlash);
function enPlace() { if (typeof HUDWIN2 === 'undefined' || !HUDWIN2.health || typeof hudStack === 'undefined') return; const w = HUDWIN2.health;
  Object.assign(enEl.style, { left: w[0] * 100 + '%', top: w[1] * 100 + '%', width: (w[2] - w[0]) * 100 + '%', height: (w[3] - w[1]) * 100 + '%' }); if (enEl.parentNode !== hudStack) hudStack.appendChild(enEl); }
function enSuper() { const P = player; if (typeof PW !== 'undefined' && PW.on && PW.on.shield) return clamp(PW.on.shield.t / (PWD.shield.dur || 8), 0, 1); if (P.spp && P.grace > 0) return clamp(P.grace / ((typeof HURTSND !== 'undefined' ? HURTSND.goAt : 1) + SPP.t), 0, 1); return 0; }
/* the shield's length in chunks (0 .. HP.max) */
function enLen() { const HM = typeof HP !== 'undefined' ? HP.max : 10, hp = clamp(player.hp ?? HM, 0, HM); return clamp(EN.me / EN.max, 0, 1) * (EN.cap ? hp : HM); }
function enDraw() { const sup = enSuper(), L = sup > 0 ? enSegs.length : Math.round(enLen() * 40) / 40, key = (sup > 0 ? 'S' + Math.ceil(sup * 20) : 'N') + L; if (key === EN.shown) return; const wasSup = String(EN.shown).startsWith('S'), was = EN.lastL ?? L; EN.shown = key; EN.lastL = L;
  if (sup > 0 && !wasSup) { EN.shim = { a: enSegs.map((S, i) => S.f.animate([{ backgroundPosition: '0% 0' }, { backgroundPosition: '200% 0' }], { duration: 700, delay: -i * 60, iterations: Infinity })), cancel() { for (const x of this.a) x.cancel(); } }; enFlash.animate([{ opacity: .8 }, { opacity: 0 }], { duration: 300 }); }
  if (sup <= 0 && EN.shim) { EN.shim.cancel(); EN.shim = null; }
  enSegs.forEach((S, i) => { const k = clamp(L - i, 0, 1), k0 = clamp(was - i, 0, 1); S.f.style.width = k * 100 + '%'; S.f.style.background = sup > 0 ? EN_HOT : EN_COOL; S.f.style.backgroundSize = sup > 0 ? '200% 100%' : '';
    if (sup <= 0 && k < k0 - .01) { /* the drained part flashes red / white and fades */ Object.assign(S.g.style, { left: k * 100 + '%', width: (k0 - k) * 100 + '%' });
      S.g.animate([{ opacity: 1, background: '#ffffff' }, { opacity: 1, background: '#ff3a4a', offset: .3 }, { opacity: .9, background: '#ffffff', offset: .55 }, { opacity: 0, background: '#ff3a4a' }], { duration: 380, easing: 'ease-out' }); } });
  /* refilled to the cap: a white shine sweeps across what is lit */
  if (sup <= 0 && L > was && EN.me >= EN.max - 1e-6) { const wPct = Math.max(.1, L / enSegs.length); enShine.animate([{ opacity: 0, left: '-20%' }, { opacity: 1, offset: .2 }, { opacity: 1, offset: .8 }, { opacity: 0, left: (wPct * 100 - 4) + '%' }], { duration: 520, easing: 'ease-in-out' }); } }
// the break: a white flash, the bar shakes, glass shards fly off it, the glass-zap
function enBreakFx() { try { sfxSet('imp_glass', .55, 1.1, 1.3); if (!sfxSet('plasmaHit', .4, .7, .8)) sfxSet('ping', .3, .7, .8); } catch (e) {} haptic(35);
  enFlash.animate([{ opacity: .95 }, { opacity: 0 }], { duration: 260, easing: 'ease-out' }); enEl.animate([{ translate: '0 0' }, { translate: '-5px 2px' }, { translate: '4px -2px' }, { translate: '-2px 1px' }, { translate: '0 0' }], { duration: 240 });
  const r = enEl.getBoundingClientRect(); if (!r.width) return; for (let k = 0; k < 9; k++) { const s = document.createElement('div'), sz = 3 + Math.random() * 6, x = r.left + Math.random() * r.width, a = (Math.random() - .5) * Math.PI;
    s.style.cssText = `position:fixed;left:${x}px;top:${r.top + r.height / 2}px;width:${sz}px;height:${sz}px;z-index:21;pointer-events:none;background:${k % 2 ? '#fff' : '#7ff0ff'};clip-path:polygon(50% 0,100% 100%,0 70%)`;
    document.body.appendChild(s); s.animate([{ transform: 'translate(-50%,-50%)', opacity: 1 }, { transform: `translate(${Math.sin(a) * 50}px,${-Math.cos(a) * 20 + 50}px) rotate(${Math.random() * 400}deg)`, opacity: 0 }], { duration: 560, easing: 'cubic-bezier(.2,.6,.6,1)', fill: 'forwards' }).onfinish = () => s.remove(); } }
setTimeout(() => { enPlace(); enDraw(); }, 0);
if (typeof hudArtApply === 'function') hudArtApply = (ha => function () { const r = ha.apply(this, arguments); try { enPlace(); } catch (e) {} return r; })(hudArtApply);
update = (up => function (dt) { const r = up.apply(this, arguments); try { enTick(dt); } catch (e) {} return r; })(update);
// a hero's death drops a HEALTH pickup (versus has few crates): on every phone, from the shatter
netBodyBurst = (nb => function (root, mine) { const r = nb.apply(this, arguments); try { if (EN.on && (NET.vs || BOT.list.length) && Math.random() < EN.hpDrop && root) { const p = root.getWorldPosition(new THREE.Vector3()); lootDrop('health', p); } } catch (e) {} return r; })(netBodyBurst);
setTimeout(() => { if (typeof perfRow !== 'function') return; const save = () => { try { localStorage.setItem('jax.energy', JSON.stringify({ on: EN.on, max: EN.max, delay: EN.delay, regen: EN.regen, melee: EN.melee, cap: EN.cap })); } catch (e) {} };
  const b = document.createElement('button'), lb = () => b.textContent = 'SHIELD BAR: ' + (EN.on ? 'ON (regenerating, over the health bar)' : 'OFF'); lb(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); EN.on = !EN.on; EN.me = EN.max; EN.shown = -1; lb(); save(); }); perfRow('PLAYER & MOVES', b);
  if (typeof smNumRow === 'function') { smNumRow('SHIELD AMOUNT', () => EN.max, v => { EN.max = v; EN.me = Math.min(EN.me, v); EN.shown = -1; save(); }, 1, 15, 1, v => v + ' (health 10)', 'jax.enMax');
    smNumRow('SHIELD REGEN DELAY', () => EN.delay, v => { EN.delay = +v.toFixed(1); save(); }, .5, 10, .5, v => v.toFixed(1) + ' s', 'jax.enDelay');
    smNumRow('SHIELD REGEN TIME', () => EN.regen, v => { EN.regen = +v.toFixed(1); save(); }, .5, 8, .5, v => v.toFixed(1) + ' s to full', 'jax.enRegen'); }
  const cp = document.createElement('button'), lcp = () => cp.textContent = 'SHIELD CAP TO HEALTH: ' + (EN.cap ? 'ON (the shield bar refills to the health mark)' : 'OFF (it spans the whole track)'); lcp(); cp.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); EN.cap = !EN.cap; EN.shown = -1; lcp(); save(); }); perfRow('PLAYER & MOVES', cp);
  const m = document.createElement('button'), lm = () => m.textContent = 'MELEE BREAKS SHIELD: ' + (EN.melee ? 'ON (a blow drains it + lands in full)' : 'OFF (the shield takes melee too)'); lm(); m.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); EN.melee = !EN.melee; lm(); save(); }); perfRow('PLAYER & MOVES', m);
  if (window.JAX) window.JAX.energy = window.JAX.shield = { EN, hit: (d, k = 'bullet') => { const P = player; P.hitKind = k; P.hitN = (P.hitN || 0) + 1; P.hitDmg = d; P.netHit = 1; P.grace = 0; }, me: () => ({ en: +EN.me.toFixed(2), hp: player.hp, grace: +(player.grace || 0).toFixed(2) }), over: () => pwOn('shield') }; }, 0);
