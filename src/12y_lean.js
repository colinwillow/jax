// ================================================================ LNB (Colin, Dec 21: "strip everything except the structure and logic of the game, then only introduce one thing at a
// time to keep the frame rate as close to 60 as possible"). A SWITCH ON THE REAL GAME, not a copy: perf PERFORMANCE > LNB: ON / OFF (jax.leanbase, default OFF, reload).
// ON = the story city's structure + logic (streets, blocks, buildings, her, the controls, enemies, the core loop); every FRILL below OFF. Each frill is one row
// (LNB > ADD: <frill> ON / OFF, jax.leanbase.add), live, so he switches them back one at a time and reads the BUDGET chip (12t: fps / ms / draws / tris) for
// what each one costs. Nothing a frill's own system keeps is changed: its objects are only SKIPPED BY THE RENDER (their own .visible is saved before each
// lookRender and put back after it), and the frills that have a runtime switch already (KL.on, shadows, sky life, weather, cloth, fog) are flipped while
// LEAN holds them -- AT LOAD, before the loader's warm-up, so it compiles the lean variants -- and given back their own value when added. Their ticks mostly still run (draws / GPU are what LNB cuts first; JS is listed per row).
// Measured headless: node tools/leanshot.mjs (LNB alone, then LNB + each frill on its own, ranked). The rows' table: docs/BUDGET.md LNB.
var LNB = { on: (() => { try { return localStorage.getItem('jax.leanbase') === '1'; } catch (e) { return false; } })(), add: {}, keep: {}, list: [], t: 0, err: null, applied: false, hid: 0 };
const leanTop = re => { const L = []; for (const o of scene.children) { const k = o.name || (o.userData && o.userData._by) || ''; if (re.test(k)) L.push(o); } return L; };
const leanRefs = (...f) => { const L = []; for (const g of f) { try { const v = g(); if (!v) continue; for (const o of [].concat(v)) if (o && o.isObject3D) L.push(o); } catch (e) {} } return L; };
/* a flag frill: held at `off` while LNB holds it, its own value given back when added */
const leanFlag = (id, get, set, off) => ({ hold() { if (!(id in LNB.keep)) LNB.keep[id] = get(); set(off); }, give() { if (id in LNB.keep) { set(LNB.keep[id]); delete LNB.keep[id]; } } });
/* a GATED property (shadows, post): from load, any write by anyone (the perf panel's apply, HOT SHADOWS...) is stored as the WANTED value; while LEAN holds
   the frill the property reads `off`, when added it reads the wanted value. So nothing compiles a variant LEAN doesn't draw with, and his setting survives. */
const leanGate = (id, obj, prop, off, onFlip, startHeld = true) => { let want = obj[prop]; const G = { held: startHeld };
  try { Object.defineProperty(obj, prop, { configurable: true, enumerable: true, get: () => G.held ? off : want, set: v => { const a = G.held ? off : want; want = v; if (!G.held && a !== v && onFlip) onFlip(); } }); } catch (e) { LNB.err = 'gate ' + id + ': ' + e.message; }
  return { gate: G, want: () => want, hold() { if (G.held) return; G.held = true; if (want !== off && onFlip) onFlip(); }, give() { if (!G.held) return; G.held = false; if (want !== off && onFlip) onFlip(); } }; };
const leanMatsDirty = () => { try { scene.traverse(o => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true; }); } catch (e) {} };
const LEANF = [
  /* POST: the look's render target stays (KL.on: one program set -- KL.on false drew straight to the screen and compiled a second, tone-mapped set: 414 vs 305
     programs), its extra passes go: the ink mask pass (KL.inkfx.on), FXAA (KL.aa). NOT the hero hi-res pass: its 'off' (10 HIRES) also moves her back to
     layer 0 -- gating KL.hiK alone drew her nowhere (b2460 headless) */
  { id: 'post', name: 'POST EXTRAS (ink mask pass, FXAA)', ...((() => { const G = [leanGate('post.ink', KL.inkfx, 'on', false, null, LNB.on), leanGate('post.aa', KL, 'aa', 'OFF', null, LNB.on)];   /* always gated (inert until held): the BLOCKOUT VIEW's FX OFF holds them live (12y_blockout) */
    return { hold() { for (const g of G) g.hold(); }, give() { for (const g of G) g.give(); } }; })()) },
  { id: 'shadows', name: 'SHADOWS', ...(LNB.on ? leanGate('shadows', renderer.shadowMap, 'enabled', false, leanMatsDirty) : {}) },
  { id: 'shafts', name: 'SUN SHAFTS', hide: () => [...leanRefs(() => rays), ...leanTop(/^sun shafts/)] },   /* the perf worker's merged mesh (2462+) by its name, the old cards by ref */
  { id: 'clouds', name: 'CLOUDS, SKY LIFE, SKY TRAFFIC, SKY SHIPS, FREIGHTER', hide: () => [...leanRefs(() => cldMesh, () => SKT.mesh, () => SKYLIFE.g), ...leanTop(/^(sky freighter|skylife|sky ship|arena sky ship)/)], ...leanFlag('clouds', () => SKYLIFE.on, v => { SKYLIFE.on = v; }, false) },
  { id: 'backdrop', name: 'FAR BACKDROP (mountains, horizon, backdrop layers, bluffs, skyline)', hide: () => [...leanRefs(() => mtnL, () => farG, () => cybL, () => TBD.g, () => blfMesh, () => Object.values(HZN.g)), ...leanTop(/^(tripo_backdrop|hzn\.)/)] },
  { id: 'night', name: 'NIGHT SKY (stars, moon, aurora)', hide: () => leanRefs(() => nightG) },
  { id: 'weather', name: 'WEATHER + PUDDLES', hide: () => leanTop(/^wet puddles/), ...leanFlag('weather', () => WXC.mode, v => { WXC.mode = v; }, 'CLEAR') },
  { id: 'kit', name: 'CITY KIT + COURTYARD DRESSING (slm / cko kit, courtyard pads + signs, hub sump)', hide: () => [...leanTop(/^(slm |cko |crt|hubSump|court pad)/), ...leanRefs(() => (CKO.runs || []).map(r => r.m))] },
  { id: 'landing', name: 'LANDING / BEAT 1 SET DRESSING', hide: () => [...leanTop(/^(b1Sky|b1Add)/), ...leanRefs(() => B1.meshes)] },
  { id: 'fxx', name: 'FX EXTRAS (skate streaks + dust, saber trail, sword ribbon)', hide: () => [...leanTop(/^skdMesh/), ...leanRefs(() => SKS.mesh, () => Object.values(SKX.sheets).map(s => s.m), () => TRAIL.mesh, () => SWRIB.mesh)] },
  { id: 'scatter', name: 'GRASS / GROUND SCATTER (pebbles, scrap, tufts, crystals)', hide: () => leanTop(/^gscat_|grass|ngrass/) },
  { id: 'cloth', name: 'LIVE CLOTH + HAIR (her)', ...leanFlag('cloth', () => [CLOTH.mode, HAIR.mode], v => { CLOTH.mode = v[0]; HAIR.mode = v[1]; }, ['OFF', 'OFF']) },
  { id: 'fog', name: 'FOG EXTRAS (atmos fog)', ...leanFlag('fog', () => AFOG.mode, v => { AFOG.mode = v; }, 'OFF') },
];
try { const s = JSON.parse(localStorage.getItem('jax.leanbase.add') || '{}'); for (const F of LEANF) LNB.add[F.id] = !!s[F.id]; } catch (e) {}
const leanHeld = F => (LNB.on && !LNB.add[F.id]) || (typeof BLK !== 'undefined' && !!BLK && BLK.holds(F.id));   /* (12y_blockout) the BLOCKOUT VIEW holds rows too */
const leanAct = () => LNB.on || (typeof BLK !== 'undefined' && !!BLK && BLK.on);
function leanSave() { try { localStorage.setItem('jax.leanbase.add', JSON.stringify(LNB.add)); } catch (e) {} }
/* the flags: held / given each sweep (cheap), the hide lists rebuilt every 1 s (new objects join) */
function leanSweep() { const act = leanAct(); if (!act && !LNB.applied) return; LNB.applied = act;
  for (const F of LEANF) { if (!F.hold) continue; try { if (leanHeld(F)) F.hold(); else F.give(); } catch (e) { if (!LNB.err) LNB.err = F.id + ': ' + e.message; } }
  LNB.list = []; if (act) for (const F of LEANF) if (F.hide && leanHeld(F)) try { for (const o of F.hide()) LNB.list.push(o); } catch (e) { if (!LNB.err) LNB.err = F.id + ': ' + e.message; } }
/* AT RENDER: the held frills' objects skipped (their own visibility put back after), the post passes off */
lookRender = (lr => function (sc, dt) { if (!LNB.applied || sc !== scene) return lr.apply(this, arguments); const L = LNB.list, V = []; for (let i = 0; i < L.length; i++) { V.push(L[i].visible); L[i].visible = false; } LNB.hid = L.length;
  try { return lr.apply(this, arguments); } finally { for (let i = 0; i < L.length; i++) L[i].visible = V[i]; } })(lookRender);
update = (up => function (dt) { const r = up.apply(this, arguments); try { LNB.t -= dt; if (LNB.t <= 0) { LNB.t = 1; leanSweep(); } } catch (e) { if (!LNB.err) { LNB.err = String(e && e.message || e); console.warn('lean', e); } } return r; })(update);
/* AT LOAD, before the loader's warm-up: the held flags (post, shadows, ...) are set now, so the warm compiles the LEAN variants -- set after it, every material
   recompiled in play (b2459 headless: 97 compiles in play, 416 programs). Adding a frill back in play compiles its variants then: a measuring tool's price. */
try { if (LNB.on) leanSweep(); } catch (e) { LNB.err = 'load: ' + e.message; }
function leanSet(id, on) { LNB.add[id] = !!on; leanSave(); LNB.t = 0; leanSweep(); }
setTimeout(() => { if (window.JAX) window.JAX.lean = { LNB, LEANF, set: leanSet, sweep: leanSweep, ids: () => LEANF.map(F => F.id), all: on => { for (const F of LEANF) LNB.add[F.id] = !!on; leanSave(); leanSweep(); } };
  if (typeof perfRow !== 'function') return;
  const btn = (lab, fn) => { const b = document.createElement('button'), l = () => b.textContent = lab(); l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); fn(); l(); }); perfRow('PERFORMANCE', b); return l; };
  btn(() => 'LEAN: ' + (LNB.on ? 'ON (structure + logic only; frills below)' : 'OFF (the full game)') + (((() => { try { return localStorage.getItem('jax.leanbase') === '1'; } catch (e) { return false; } })()) !== LNB.on ? ' -- RELOAD to apply' : ''),
    () => { try { localStorage.setItem('jax.leanbase', localStorage.getItem('jax.leanbase') === '1' ? '0' : '1'); } catch (e) {} });
  for (const F of LEANF) btn(() => 'LEAN > ADD: ' + F.name + ': ' + (LNB.add[F.id] ? 'ON' : 'OFF') + (LNB.on ? '' : ' (LEAN is off)'), () => leanSet(F.id, !LNB.add[F.id]));
  btn(() => 'LEAN > ADD ALL / NONE', () => { const any = LEANF.some(F => !LNB.add[F.id]); for (const F of LEANF) LNB.add[F.id] = any; leanSave(); LNB.t = 0; leanSweep(); }); }, 0);
