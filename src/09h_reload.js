// ---------------------------------------------------------------- ACTIVE RELOAD (his ask, Dec 7: "Gears of War style, built for phones").
// The guns had no magazines (one ammo count each; 06 sfxReload was waiting to be hooked up). Now each gun has a MAG (AR.cap): a shot takes one from it (05g
// lootShot -> arShot; her own on-foot shots only -- the bike / jet guns and the debug shooters never touch it; one per frame, so a shotgun's pellets or both
// dual pistols are one pull). The mag is part of the gun's ammo (AMMO, where the gun has a count; the pistol family is endless): a reload fills it from that.
//   EMPTY = the reload STARTS ON ITS OWN. RELOAD button (above the weapon HUD) / R = top up early. While it reloads she cannot fire.
//   THE BAR (left of the weapon HUD, re-placed each time so portrait + landscape both fit; transforms only, no CSS filter): a marker sweeps it over the reload;
//   a wide GOOD zone with a small PERFECT zone at its early edge (placed per gun; tighter on the strong guns).
//   THE TAP = a NEW trigger pull during the sweep (the right thumb pushed out past FIRE.at, a click, F) or the RELOAD button / R. A plain tap of the right pad is
//   still JUMP: it never counts. ONE try per reload: PERFECT = done at once + a DAMAGE BOOST (x AR.mult, default 1.25) on the next mag (at most AR.boostT s):
//   tinted rounds, a ping, a flash at the gun; GOOD = done at once; MISS = a JAM (the reload runs to AR.jam x its length, a clunk); NO TAP = the normal time.
// Online: local (her bullets carry their damage; nothing else needs the boost). Perf PLAYER & MOVES: MAGAZINES, ACTIVE RELOAD, PERFECT DAMAGE x. Debug: JAX.ar.
const AR = { mags: 1, on: 1, mult: 1.25, boostT: 6, jam: 1.6, mag: {}, st: null, boost: 0, boostLeft: 0, frame: -1, trig0: false, r0: null, n: { perfect: 0, good: 0, jam: 0, plain: 0 },
  cap: { pistol: 12, dual: 24, uzi: 32, arc: 16, rifle: 6, rifle_auto: 30, mg: 50, shotgun: 5, rpg: 2, homing: 2 },
  len: { pistol: 1.1, dual: 1.4, uzi: 1.3, arc: 1.3, rifle: 1.6, rifle_auto: 1.7, mg: 2.2, shotgun: 1.8, rpg: 1.9, homing: 1.9 },
  /* [the GOOD zone's start, its width, the PERFECT zone's width] as fractions of the sweep: the strong guns get a tighter perfect */
  zone: { pistol: [.5, .22, .07], dual: [.52, .2, .06], uzi: [.55, .2, .06], arc: [.48, .2, .06], rifle: [.58, .17, .04], rifle_auto: [.54, .18, .05], mg: [.6, .17, .045],
    shotgun: [.5, .18, .045], rpg: [.62, .15, .035], homing: [.6, .15, .035] } };
try { const o = JSON.parse(localStorage.getItem('jax.ar') || 'null'); if (o) for (const k of ['mags', 'on', 'mult']) if (typeof o[k] === 'number') AR[k] = o[k]; } catch (e) {}
const arSave = () => { try { localStorage.setItem('jax.ar', JSON.stringify({ mags: AR.mags, on: AR.on, mult: AR.mult })); } catch (e) {} };
const arUses = w => AR.mags && w in AR.cap;
const arReserve = w => typeof AMMO !== 'undefined' && w in AMMO && !GOD.on ? AMMO[w] : Infinity;   /* the mag is part of this */
function arMag(w) { if (AR.mag[w] == null) AR.mag[w] = Math.min(AR.cap[w], arReserve(w)); return AR.mag[w]; }
const arRiding = () => (typeof BIKE !== 'undefined' && BIKE.ride) || (typeof JETV !== 'undefined' && JETV.ride);
const arFrame = () => typeof renderer !== 'undefined' && renderer.info ? renderer.info.render.frame : performance.now();
// ---- a shot (05g lootShot)
function arShot(w, U) { if (!arUses(w) || arRiding() || selecting) return; const f = arFrame();
  if (U && AR.boost > 0) { U.dmg *= AR.mult; if (U.m) { U.m.material = arBoostMat(); } }
  if (AR.frame === f) return; AR.frame = f;   /* one pull a frame (a shotgun's pellets, both dual pistols) */
  AR.mag[w] = Math.max(0, arMag(w) - 1); if (AR.boost > 0 && (AR.boostLeft -= 1) <= 0) AR.boost = 0;
  if (AR.mag[w] <= 0) { player.fireCd = Math.max(player.fireCd, .1); if (arReserve(w) > 0) arStart(w); } }
let _arBM = null; function arBoostMat() { if (!_arBM) { _arBM = (typeof bulMat !== 'undefined' ? bulMat : new THREE.MeshBasicMaterial()).clone(); _arBM.color = new THREE.Color(2.4, .9, 1.6); _arBM.toneMapped = false; } return _arBM; }
// ---- the reload
function arStart(w, manual) { if (!arUses(w) || AR.st || arRiding()) return false; const m = arMag(w), res = arReserve(w); if (m >= AR.cap[w] || res <= m) return false;
  const L = AR.len[w], z = AR.zone[w]; AR.st = { w, t: 0, L, end: L, good: [z[0], z[0] + z[1]], perf: [z[0], z[0] + z[2]], tried: false, res: '', manual: !!manual, t0: performance.now() };
  AR.trig0 = true; AR.r0 = pads.R.id !== null ? pads.R.t0 : null;   /* a trigger already held, or the touch already down, is not the tap */
  try { sfxReload(w); } catch (e) {} arBar(true); return true; }
function arTap(src) { const S = AR.st; if (!S || S.tried || !AR.on) return; S.tried = true; S.src = src; const u = S.t / S.L;
  if (u >= S.perf[0] && u <= S.perf[1]) { S.res = 'PERFECT'; AR.n.perfect++; arDone(true); }
  else if (u >= S.good[0] && u <= S.good[1]) { S.res = 'GOOD'; AR.n.good++; arDone(false); }
  else { S.res = 'JAM'; AR.n.jam++; S.end = S.L * AR.jam; arSfx('jam'); arFlash('JAM', '#ff6a5a'); } }
function arDone(perfect) { const S = AR.st; if (!S) return; AR.st = null; arBar(false); const w = S.w, res = arReserve(w); AR.mag[w] = Math.min(AR.cap[w], res); AR.last = { w, res: S.res || 'plain', t: +S.t.toFixed(2), L: S.L, u: +(S.t / S.L).toFixed(3) };
  if (!S.res) AR.n.plain++;
  if (perfect) { AR.boost = AR.boostT; AR.boostLeft = AR.mag[w]; arSfx('perfect'); arFlash('PERFECT', '#ffd0f4'); try { pistol.updateMatrixWorld(true); const p = pistol.getWorldPosition(new THREE.Vector3()); for (let i = 0; i < 8; i++) puff(p, new THREE.Vector3(rand(-1, 1), rand(-.2, 1), rand(-1, 1)).multiplyScalar(2.5), .18, .05, .25, 0xffffff, 0xff3aa0, true, 1, 3); } catch (e) {} }
  else if (S.res === 'GOOD') { arSfx('good'); arFlash('GOOD', '#9ff6ff'); } else arSfx('done'); }   /* (the bar was hidden first: the PERFECT / GOOD label then holds it up for its moment) */
function arCancel() { if (!AR.st) return; AR.st = null; arBar(false); }
// the stingers: placeholders on the game's own one-shots until the sound lane's land (arSfx is the one hook: 'perfect' / 'good' / 'jam' / 'done')
function arSfx(k) { try { if (typeof sfxAR === 'function' && sfxAR(k)) return; } catch (e) {} /* (sound) 06 sfxAR: the synth stingers; the clang placeholders below stay as the no-audio fallback */
  try { if (k === 'perfect') { sfxSet('clang', .4, 2.3, 2.5); setTimeout(() => sfxSet('clang', .3, 3.1, 3.3), 70); } else if (k === 'good') sfxSet('clang', .3, 1.7, 1.8); else if (k === 'jam') sfxSet('clang', .5, .45, .5); else sfxSet('clang', .2, 1.2, 1.3); } catch (e) {} }
// ---- every frame (05g lootTick)
function arTick(dt) { const P = player, w = weapon(); if (AR.boost > 0) AR.boost = Math.max(0, AR.boost - dt);
  const S = AR.st; if (!S) { if (arUses(w) && !arRiding() && !selecting && arMag(w) <= 0 && arReserve(w) > 0) arStart(w); arBtn(w); return; }
  if (S.w !== w || arRiding() || selecting || P.kd) { arCancel(); arBtn(w); return; }   /* a swap / getting on a ride / knocked down: the reload is dropped (the mag stays empty: it starts again) */
  P.fireCd = Math.max(P.fireCd, .1); S.t += dt;
  const R = pads.R, trig = !!(input.firing || keys.KeyF || (mouse.active && mouse.down)), padOut = R.id !== null && R.t0 !== AR.r0 && R.max > FIRE.at;
  if (AR.on && !S.tried && ((trig && !AR.trig0) || padOut)) arTap(padOut ? 'pad' : 'trigger'); AR.trig0 = trig; if (R.id === null) AR.r0 = null;
  if (S.t >= S.end) arDone(false); else arBarDraw(); arBtn(w); }
// ---- the HUD: the bar + the RELOAD button (anchored to the weapon HUD, #wswap)
function arEls() { if (AR.el) return AR.el; const bar = document.createElement('div'); bar.id = 'arBar';
  bar.style.cssText = 'position:fixed;width:132px;height:12px;border-radius:6px;background:rgba(10,12,28,.62);border:1px solid rgba(255,255,255,.35);z-index:8;pointer-events:none;display:none;overflow:visible';
  const good = document.createElement('div'), perf = document.createElement('div'), mk = document.createElement('div'), lab = document.createElement('div');
  good.style.cssText = 'position:absolute;top:1px;bottom:1px;background:rgba(54,244,255,.55);border-radius:3px';
  perf.style.cssText = 'position:absolute;top:-2px;bottom:-2px;background:#ffd0f4;border-radius:2px;box-shadow:0 0 5px #ff3aa0';
  mk.style.cssText = 'position:absolute;left:0;top:-5px;width:3px;height:22px;margin-left:-1px;background:#fff;border-radius:2px;box-shadow:0 0 4px #fff;will-change:transform';
  lab.style.cssText = 'position:absolute;left:0;right:0;top:-19px;text-align:center;font:900 11px/1 system-ui,sans-serif;letter-spacing:.14em;color:#fff;text-shadow:0 1px 2px #000;opacity:0;transition:opacity .25s';
  lab.textContent = 'RELOAD'; bar.append(good, perf, mk, lab); document.body.appendChild(bar);
  const btn = document.createElement('div'); btn.id = 'arBtn'; btn.textContent = 'R';
  btn.style.cssText = 'position:fixed;width:34px;height:34px;border-radius:17px;display:none;align-items:center;justify-content:center;background:rgba(10,14,30,.4);border:1px solid rgba(255,255,255,.45);color:#fff;font:900 13px/1 system-ui,sans-serif;z-index:7;touch-action:none;user-select:none;-webkit-user-select:none';
  const go = e => { e.preventDefault(); e.stopPropagation(); if (AR.st) arTap('button'); else arStart(weapon(), true); };
  btn.addEventListener('pointerdown', go); btn.addEventListener('touchstart', e => e.stopPropagation(), { passive: true }); document.body.appendChild(btn);
  AR.el = { bar, good, perf, mk, lab, btn }; return AR.el; }
function arPlace() { const E = arEls(), ws = document.getElementById('wswap'); const r = ws && ws.getBoundingClientRect(); if (!r || !r.width) { E.bar.style.right = '84px'; E.bar.style.top = '55%'; return; }
  E.bar.style.left = Math.max(8, r.left - 142) + 'px'; E.bar.style.top = Math.round(r.top + r.height / 2 - 6) + 'px'; E.bar.style.right = '';
  E.btn.style.left = Math.round(r.left - 46) + 'px'; E.btn.style.top = Math.round(r.top - 40) + 'px'; }   /* above the bar's right end (the slot right above the weapon HUD is taken) */
function arBar(on) { const E = arEls(); if (!on) { E.bar.style.display = 'none'; return; } arPlace(); const S = AR.st, W = 132;
  E.good.style.left = (S.good[0] * W) + 'px'; E.good.style.width = ((S.good[1] - S.good[0]) * W) + 'px'; E.perf.style.left = (S.perf[0] * W) + 'px'; E.perf.style.width = Math.max(3, (S.perf[1] - S.perf[0]) * W) + 'px';
  E.good.style.display = E.perf.style.display = AR.on ? '' : 'none'; E.bar.style.display = 'block'; arBarDraw(); }
function arBarDraw() { const E = AR.el, S = AR.st; if (!E || !S) return; const u = clamp(S.t / S.end, 0, 1); E.mk.style.transform = 'translateX(' + (u * 132).toFixed(1) + 'px)';
  E.mk.style.background = S.res === 'JAM' ? '#ff6a5a' : '#fff'; }
function arFlash(txt, col) { const E = arEls(); E.lab.textContent = txt; E.lab.style.color = col; E.lab.style.opacity = '1'; E.bar.style.display = 'block'; clearTimeout(AR.labT);
  AR.labT = setTimeout(() => { E.lab.style.opacity = '0'; if (!AR.st) E.bar.style.display = 'none'; }, txt === 'JAM' ? 900 : 650); }
function arBtn(w) { const E = arEls(), show = !selecting && !arRiding() && arUses(w) && (AR.st || (arMag(w) < AR.cap[w] && arReserve(w) > arMag(w))); const d = show ? 'flex' : 'none';
  if (E.btn.style.display !== d) { E.btn.style.display = d; if (show) arPlace(); } }
addEventListener('keydown', e => { if (e.code !== 'KeyR' || e.repeat || selecting) return; if (AR.st) arTap('key'); else arStart(weapon(), true); });
addEventListener('resize', () => { if (AR.el) arPlace(); });
// ---- perf + debug
setTimeout(() => { if (typeof perfRow !== 'function') return; const tog = (lbl, k) => { const b = document.createElement('button'), lb = () => b.textContent = lbl + ': ' + (AR[k] ? 'ON' : 'OFF'); lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); AR[k] = AR[k] ? 0 : 1; if (!AR.mags) { arCancel(); AR.mag = {}; } lb(); arSave(); }); perfRow('PLAYER & MOVES', b); };
  tog('MAGAZINES (off = the old endless mag, no reloads)', 'mags'); tog('ACTIVE RELOAD (the timing bar: off = a plain timed reload)', 'on');
  if (typeof perfStep === 'function') perfStep('PERFECT RELOAD DAMAGE x', () => AR.mult, v => { AR.mult = v; arSave(); }, .05, 1, 2, v => 'x' + (+v).toFixed(2)); }, 0);
setTimeout(() => { if (window.JAX) window.JAX.ar = { AR, start: (w = weapon()) => arStart(w, true), tap: () => arTap('debug'), mag: (w = weapon()) => arMag(w), state: () => ({ w: weapon(), mag: arMag(weapon()), cap: AR.cap[weapon()], st: AR.st && { t: +AR.st.t.toFixed(2), L: AR.st.L, end: +AR.st.end.toFixed(2), res: AR.st.res }, boost: +AR.boost.toFixed(2), boostLeft: AR.boostLeft, n: AR.n, last: AR.last, fireCd: +player.fireCd.toFixed(2) }) }; }, 0);
