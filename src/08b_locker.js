// ---------------------------------------------------------------- THE LOCKER (COSMETICS step 4, build 965, docs/COSMETICS.md): the customization screen.
// PLAY menu > LOCKER (title only). Her 3-D self stays on the title stage as the PREVIEW (drag anywhere above the panel = spin her on the turntable);
// the panel: a row of SLOT tabs (every slot in the cosmetics table, 03e COS.slots + COS.accSlots), the slot's ITEMS as tiles (rarity colour, a check on
// the equipped one, a dot on one never looked at), and an info bar (name, rarity, EQUIP). Tap a tile = PREVIEW it live (worn / tinted at once, not saved);
// EQUIP keeps it; leaving the slot or DONE puts back what is equipped. An FX slot plays a short DEMO LOOP on her while it is open (the real effect,
// through its slot: jet flames at her soles / back, slide crystals in a V at her feet, a melee spark arc, grind sparks), so the style reads.
// PHONE: portrait = the panel along the bottom (tiles scroll sideways); landscape = the panel down the right (tiles in a grid). Turning the phone keeps
// the slot, the previewed item and each slot's scroll (the panel is re-laid by CSS only; nothing is rebuilt). Everything is owned until crates exist
// (step 7); the loadout is local (jax.cos), the seen set too (jax.cosseen).
const LOCK = { open: false, slot: 'slide', spin: 0, saved: null, scroll: {}, seen: new Set(), el: null, drag: null, t: 0, acc: 0 };
try { for (const id of JSON.parse(localStorage.getItem('jax.cosseen') || '[]')) LOCK.seen.add(id); } catch (e) {}
const LKRAR = { stock: ['STOCK', '#9aa3ad'], common: ['COMMON', '#d8dde3'], rare: ['RARE', '#36a8ff'], 'very rare': ['VERY RARE', '#7b5cff'], import: ['IMPORT', '#ff3ad2'], exotic: ['EXOTIC', '#ffd23a'], 'black market': ['BLACK MARKET', '#ff3a3a'] };
const LKDESC = { slide: 'the slide tackle\'s plasma', melee: 'the swing trail + smash sheets', jetpack: 'the jetpack\'s flame', jetfeet: 'the jet flames at her feet', grind: 'rail grind sparks (rails soon)',
  head: 'on her head', back: 'on her back (it sways)', feet: 'on her feet', weapon: 'in her melee hand', hitstyle: 'the smash chain\'s moves (same power)' };
{ const st = document.createElement('style'); st.textContent = `
#locker { position: fixed; inset: 0; display: none; z-index: 40; pointer-events: none; font-family: system-ui, sans-serif; color: #fff; }
body.locker #locker { display: block; }
body.locker #select > *, body.locker #mm { display: none !important; }
#locker .lkdrag { position: absolute; inset: 0; pointer-events: auto; touch-action: none; }
#locker .lkhd { position: absolute; left: 0; right: 0; top: 0; display: flex; align-items: center; gap: 10px; padding: max(10px, env(safe-area-inset-top)) 14px 8px; pointer-events: auto; }
#locker .lktt { flex: 1; font: 900 italic 22px/1 system-ui, sans-serif; letter-spacing: .2em; text-shadow: 0 0 10px rgba(54,244,255,.9), 2px 2px 0 #ff3ad2; }
#locker button { font: 800 12px/1 system-ui, sans-serif; letter-spacing: .12em; color: #36f4ff; background: rgba(8,10,20,.72); border: 1px solid rgba(54,244,255,.6); border-radius: 3px; padding: 9px 13px; }
#locker .lkpanel { position: absolute; left: 0; right: 0; bottom: 0; height: min(28vh, 236px); display: flex; flex-direction: column; gap: 6px; padding: 8px 10px max(10px, env(safe-area-inset-bottom));
  background: linear-gradient(rgba(6,7,16,0), rgba(6,7,16,.86) 14%, rgba(6,7,16,.94)); pointer-events: auto; box-sizing: border-box; }
#locker .lktabs { display: flex; gap: 6px; overflow-x: auto; overflow-y: hidden; flex: 0 0 auto; scrollbar-width: none; padding-top: 10px; }
#locker .lktabs::-webkit-scrollbar, #locker .lkgrid::-webkit-scrollbar { display: none; }
#locker .lktabs button { flex: 0 0 auto; padding: 7px 10px; font-size: 10px; color: #c9d4e0; border-color: rgba(255,255,255,.18); }
#locker .lktabs button.on { color: #000; background: #36f4ff; border-color: #36f4ff; }
#locker .lkgrid { flex: 1 1 auto; display: grid; grid-auto-flow: column; grid-auto-columns: 96px; gap: 8px; overflow-x: auto; overflow-y: hidden; scrollbar-width: none; min-height: 0; }
#locker .lktile { position: relative; display: flex; flex-direction: column; justify-content: flex-end; align-items: flex-start; gap: 3px; padding: 8px; text-align: left; min-height: 0;
  color: #fff; background: rgba(255,255,255,.05); border: 1px solid rgba(255,255,255,.14); border-bottom: 3px solid var(--rc); border-radius: 4px; }
#locker .lktile .sw { position: absolute; left: 8px; right: 8px; top: 8px; bottom: 34px; border-radius: 3px; background: var(--sw); opacity: .9; }
#locker .lktile b { font: 900 italic 11px/1.1 system-ui, sans-serif; letter-spacing: .06em; position: relative; }
#locker .lktile i { font: 700 8px/1 system-ui, sans-serif; letter-spacing: .1em; color: var(--rc); font-style: normal; position: relative; }
#locker .lktile.cur { border-color: #36f4ff; box-shadow: 0 0 0 1px #36f4ff inset, 0 0 14px rgba(54,244,255,.35); }
#locker .lktile.eq::after { content: '\\2713'; position: absolute; right: 6px; top: 5px; font: 900 13px/1 system-ui; color: #36f4ff; text-shadow: 0 0 6px #000; }
#locker .lktile.new::before { content: ''; position: absolute; left: 6px; top: 6px; width: 8px; height: 8px; border-radius: 50%; background: #ff3ad2; box-shadow: 0 0 6px #ff3ad2; z-index: 1; }
#locker .lkinfo { display: flex; align-items: center; gap: 10px; flex: 0 0 auto; min-height: 34px; }
#locker .lkinfo div { flex: 1; min-width: 0; }
#locker .lkinfo b { display: block; font: 900 italic 15px/1.1 system-ui, sans-serif; letter-spacing: .06em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
#locker .lkinfo i { display: block; font: 700 9px/1.3 system-ui, sans-serif; letter-spacing: .08em; color: #ffb0ec; font-style: normal; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
#locker .lkinfo button.go { color: #000; background: #36f4ff; border-color: #36f4ff; }
#locker .lkinfo button.done { opacity: .55; }
@media (orientation: landscape) {
  #locker .lkpanel { left: auto; top: 0; height: auto; width: min(44vw, 430px); padding: max(10px, env(safe-area-inset-top)) max(12px, env(safe-area-inset-right)) 10px 12px;
    background: linear-gradient(90deg, rgba(6,7,16,0), rgba(6,7,16,.86) 10%, rgba(6,7,16,.94)); }
  #locker .lktabs { flex-wrap: wrap; overflow: visible; padding-top: 44px; }
  #locker .lkgrid { grid-auto-flow: row; grid-template-columns: repeat(3, minmax(0, 1fr)); grid-auto-columns: auto; grid-auto-rows: 92px; overflow-x: hidden; overflow-y: auto; }
  #locker .lkhd { right: min(44vw, 430px); } }`; document.head.appendChild(st); }
function lkSlots() { return [...COS.slots, ...COS.accSlots]; }
function lkSwatch(it) { if (it.tint) { const c = it.tint.map(v => Math.round(v * 255)).join(','); return 'linear-gradient(135deg, rgba(' + c + ',.95), rgba(' + c + ',.25) 70%, #fff 140%)'; }
  if (it.rarity === 'stock') return it.slot === 'slide' || it.slot === 'melee' || it.slot === 'jetpack' || it.slot === 'jetfeet' || it.slot === 'grind' ? 'linear-gradient(135deg, #36e8ff, #ff3ad2)' : 'repeating-linear-gradient(45deg, rgba(255,255,255,.06) 0 6px, transparent 6px 12px)';
  return 'linear-gradient(135deg, ' + (LKRAR[it.rarity] || LKRAR.common)[1] + ', #15121c 80%)'; }
function lkBuild() { if (LOCK.el) return LOCK.el; const L = document.createElement('div'); L.id = 'locker';
  L.innerHTML = '<div class="lkdrag"></div><div class="lkhd"><button class="lkback">&#9664; BACK</button><div class="lktt">LOCKER</div></div>'
    + '<div class="lkpanel"><div class="lktabs"></div><div class="lkgrid"></div><div class="lkinfo"><div><b></b><i></i></div><button class="lkeq">EQUIP</button></div></div>';
  document.body.appendChild(L); LOCK.el = L; LOCK.tabs = L.querySelector('.lktabs'); LOCK.grid = L.querySelector('.lkgrid'); LOCK.info = L.querySelector('.lkinfo'); LOCK.eqB = L.querySelector('.lkeq');
  const tap = (el, f) => el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { audio(); } catch (er) {} f(e); });
  tap(L.querySelector('.lkback'), () => lockerClose());
  tap(LOCK.eqB, () => lkEquip());
  LOCK.tabs.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); lkSlot(b.dataset.s); });
  LOCK.grid.addEventListener('pointerdown', e => { e.stopPropagation(); const b = e.target.closest('.lktile'); LOCK.press = b ? { id: b.dataset.id, x: e.clientX, y: e.clientY } : null; });
  LOCK.grid.addEventListener('pointerup', e => { e.stopPropagation(); const p = LOCK.press; LOCK.press = null; if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 12) lkPreview(p.id); }); /* a tap, not a scroll */
  LOCK.grid.addEventListener('scroll', () => { LOCK.scroll[LOCK.slot] = [LOCK.grid.scrollLeft, LOCK.grid.scrollTop]; }, { passive: true });
  const D = L.querySelector('.lkdrag'); /* THE TURNTABLE: drag sideways to spin her */
  D.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); LOCK.drag = { x: e.clientX, s: LOCK.spin, id: e.pointerId }; try { D.setPointerCapture(e.pointerId); } catch (er) {} });
  D.addEventListener('pointermove', e => { e.stopPropagation(); if (LOCK.drag && LOCK.drag.id === e.pointerId) LOCK.spin = LOCK.drag.s + (e.clientX - LOCK.drag.x) * .012; });
  for (const ev of ['pointerup', 'pointercancel']) D.addEventListener(ev, () => { LOCK.drag = null; });
  addEventListener('resize', () => { if (LOCK.open) lkRestoreScroll(); }); /* a turn of the phone: CSS re-lays the panel; keep the scroll */
  return L; }
function lockerOpen() { if (!selecting) return; lkBuild(); try { mmClose(true); } catch (e) {} LOCK.open = true; LOCK.saved = Object.assign({}, COS.eq); LOCK.spin = 0; LOCK.t = 0;
  document.body.classList.add('locker'); lkFxStage(true); lkDraw(); try { sfxSet('ui', .5, 1.1, 1.2); } catch (e) {} }
function lockerClose() { if (!LOCK.open) return; lkRevert(LOCK.slot); LOCK.open = false; document.body.classList.remove('locker'); lkFxStage(false); lkSaveSeen();
  try { sfxSet('ui', .4, .9, 1); } catch (e) {} try { mmOpen('main'); } catch (e) {} }
function lkRevert(slot) { if (!LOCK.saved) return; const id = LOCK.saved[slot]; if (COS.eq[slot] !== id) { COS.eq[slot] = id; cosApply(slot); } }
function lkSlot(s) { if (s === LOCK.slot) return; lkRevert(LOCK.slot); LOCK.slot = s; LOCK.t = 0; try { sfxSet('ui', .35, 1.2, 1.3); } catch (e) {} lkDraw(); }
function lkPreview(id) { const it = cosItem(id); if (!it) return; COS.eq[it.slot] = id; cosApply(it.slot); LOCK.t = 0; if (!LOCK.seen.has(id)) { LOCK.seen.add(id); lkSaveSeen(); }
  try { sfxSet('ui', .4, 1.3, 1.4); } catch (e) {} lkDraw(true); }
function lkEquip() { const s = LOCK.slot, id = COS.eq[s]; if (!LOCK.saved || LOCK.saved[s] === id) return; LOCK.saved[s] = id;
  try { localStorage.setItem(COS.key, JSON.stringify(LOCK.saved)); } catch (e) {} try { sfxSet('clang', .25, 1.5, 1.6); } catch (e) {} if (typeof haptic === 'function') haptic(15); lkDraw(true); }
function lkSaveSeen() { try { localStorage.setItem('jax.cosseen', JSON.stringify([...LOCK.seen])); } catch (e) {} }
function lkRestoreScroll() { const sc = LOCK.scroll[LOCK.slot]; if (!sc) return; requestAnimationFrame(() => { LOCK.grid.scrollLeft = sc[0]; LOCK.grid.scrollTop = sc[1]; }); }
function lkDraw(keepScroll) { const s = LOCK.slot, items = cosStyles(s), cur = COS.eq[s], eq = LOCK.saved ? LOCK.saved[s] : cur;
  LOCK.tabs.innerHTML = lkSlots().map(k => '<button data-s="' + k + '" class="' + (k === s ? 'on' : '') + '">' + (COS.names[k] || k.toUpperCase()) + (cosStyles(k).some(i => !LOCK.seen.has(i.id) && i.rarity !== 'stock') ? ' &#8226;' : '') + '</button>').join('');
  LOCK.grid.innerHTML = items.map(it => { const R = LKRAR[it.rarity] || LKRAR.common;
    return '<button class="lktile' + (it.id === cur ? ' cur' : '') + (it.id === eq ? ' eq' : '') + (!LOCK.seen.has(it.id) && it.rarity !== 'stock' ? ' new' : '') + '" data-id="' + it.id + '" style="--rc:' + R[1] + ';--sw:' + lkSwatch(it) + '"><span class="sw"></span><b>' + it.name + '</b><i>' + R[0] + '</i></button>'; }).join('');
  const it = cosItem(cur), R = it ? LKRAR[it.rarity] || LKRAR.common : null;
  LOCK.info.querySelector('b').textContent = it ? it.name : ''; LOCK.info.querySelector('b').style.color = R ? R[1] : '#fff';
  LOCK.info.querySelector('i').textContent = (R ? R[0] + ' · ' : '') + (COS.names[s] || s) + ' · ' + (LKDESC[s] || '');
  const done = cur === eq; LOCK.eqB.textContent = done ? 'EQUIPPED' : 'EQUIP'; LOCK.eqB.className = 'lkeq ' + (done ? 'done' : 'go');
  { const el = LOCK.tabs.querySelector('.on'); if (el && el.scrollIntoView) try { el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) {} }
  if (keepScroll || LOCK.scroll[s]) lkRestoreScroll(); }
// ---- the FX DEMO: the effect meshes live in the game scene; the title draws its own STAGE scene, so they visit the stage while the locker is open
function lkFxObjs() { const L = []; try { for (const k of ['boot', 'boot2', 'pack', 'pack2', 'burst']) if (JFB[k] && JFB[k].m) L.push(JFB[k].m); } catch (e) {}
  try { if (SLT.mesh) L.push(SLT.mesh); if (SLT.trail) L.push(SLT.trail); } catch (e) {} try { if (SPARKS.obj) L.push(SPARKS.obj); } catch (e) {} return L; }
function lkFxStage(on) { if (typeof stage === 'undefined') return; for (const o of lkFxObjs()) (on ? stage : scene).add(o); }
const _lkA = new THREE.Vector3(), _lkB = new THREE.Vector3(), _lkU = new THREE.Vector3(0, 1, 0), _lkT = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
function lkJet(S, art, p, d, len, wid, k, t) { jfbPut(S, p, d, len, wid, k, art ? jfbFrame(S, S.i, t) : undefined); S.m.count = Math.max(S.m.count, S.i); S.m.instanceMatrix.needsUpdate = true; S.fr.needsUpdate = true; S.kk.needsUpdate = true; }
function lockerTick(dt) { if (!LOCK.open) return; if (!selecting) { lockerClose(); return; } LOCK.t += dt; const s = LOCK.slot, t = LOCK.t, rec = RECS[charId]; if (!rec || !model) return;
  const pulse = .5 + .5 * Math.sin(t * 3.2);
  if (s === 'jetfeet' || s === 'jetpack') { const art = JFB.art;
    if (s === 'jetfeet') { const S = art ? JFB.boot2 : JFB.boot; for (const n of ['soleL', 'soleR']) { const T = attachGet(n, _lkT); if (!T) continue; const d = _lkA.set(0, 1, 0).applyQuaternion(T.q).normalize();
        lkJet(S, art, _lkB.copy(T.p).addScaledVector(d, JFB.soleGap), d, (art ? JFB.la.boot : JFB.l.boot) * (.85 + .3 * pulse), art ? JFB.wa.boot : JFB.w.boot, .9, .35 + .5 * pulse); } }
    else { const S = art ? JFB.pack2 : JFB.pack, T = attachGet('back', _lkT); if (T) { const out = _lkA.set(0, 1, 0).applyQuaternion(T.q), x = _lkB.set(1, 0, 0).applyQuaternion(T.q), d = new THREE.Vector3(0, -1, 0);
        for (const sx of [-.09, .09]) lkJet(S, art, T.p.clone().addScaledVector(out, .12).addScaledVector(x, sx).addScaledVector(_lkU, -.12), d, (art ? JFB.la.pack : JFB.l.pack) * (.75 + .35 * pulse), art ? JFB.wa.pack : .34, .95, .4 + .55 * pulse); } } }
  else if (s === 'slide') { LOCK.acc += dt; const f = _lkA.set(Math.sin(selRoot.rotation.y), 0, Math.cos(selRoot.rotation.y)), r = _lkB.set(f.z, 0, -f.x); selRoot.getWorldPosition(_lkT.p);
    while (LOCK.acc > .05) { LOCK.acc -= .05; const ph = (t % 1.1) / 1.1, at = _lkT.p.clone().addScaledVector(f, .9 - ph * 1.6); for (const sg of [-1, 1]) slideSpike(at.clone().addScaledVector(r, sg * (.25 + ph * .35)), _lkU, r.clone().multiplyScalar(sg), f, .55 + .3 * (1 - ph)); }
    if (Math.random() < dt * 40) spark(_lkT.p.clone().addScaledVector(f, .4), f.clone().multiplyScalar(-rand(1, 3)).add(new THREE.Vector3(rand(-1, 1), rand(1.5, 3), rand(-1, 1))), rand(.25, .4), rand(.12, .22), 12 + Math.floor(rand(0, 4)), Math.random() < .5 ? SLT.col : SLT.col2, { drag: 3 }); }
  else if (s === 'melee' || s === 'grind') { const T = attachGet(s === 'melee' ? 'handL' : 'soleR', _lkT); if (!T) return; const c = s === 'melee' ? cosC('melee', [1.8, .6, 1.5]) : cosC('grind', [.6, 1.9, 2.4]);
    if (s === 'melee') { const a = t * 7, R = .55, o = selRoot.getWorldPosition(_lkA).addScaledVector(_lkU, 1.1); for (let q = 0; q < 3; q++) { const aa = a + q * .12; spark(o.clone().add(new THREE.Vector3(Math.cos(aa) * R, Math.sin(aa * .5) * .3, Math.sin(aa) * R)), new THREE.Vector3(-Math.sin(aa), 0, Math.cos(aa)).multiplyScalar(2), .3, .2, Math.floor(rand(0, 4)), c, { drag: 4 }); } }
    else if (Math.random() < dt * 60) spark(T.p, new THREE.Vector3(rand(-2, 2), rand(1, 3), rand(-2, 2)), rand(.3, .5), rand(.1, .18), Math.floor(rand(0, 4)), c, { drag: 2 }); } }
// the PLAY menu gets the LOCKER tile (08 MMS; the icon is a star)
try { MMIC.star = 'M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z'; MMS.main.tiles.splice(4, 0, { l: 'LOCKER', s: 'effects · hats · capes', ic: 'star', f: () => lockerOpen() }); } catch (e) { console.warn('[locker]', e); }
setTimeout(() => { if (window.JAX) window.JAX.locker = { LOCK, open: lockerOpen, close: lockerClose }; }, 0);
