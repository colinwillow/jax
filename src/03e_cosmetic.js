// ---------------------------------------------------------------- COSMETICS step 1 (build 957, docs/COSMETICS.md; his: "swapping the EFFECT STYLE for the slide tackle,
// melee, jetpack trail, jet feet and the rail-grind sparks"). Cosmetics NEVER change balance: only the look.
//  * COS.items = THE COSMETICS TABLE: one row per item (id, name, slot, rarity, series, and what to draw). The free STOCK item in every slot = the look the
//    game had before (an exact pass-through: nothing changes until another style is equipped).
//  * FX STYLE SLOTS: slide / melee / jetpack / jetfeet / grind. Each slot owns ONE shared pair of uniforms (COS.U[slot]: uCosT = the tint, uCosK = on);
//    the existing FX materials take them in and run cosTint() on their final colour (COS_GLSL), so a swap is a uniform write, no new FX system, no recompile.
//    CPU-side colours (sparks, puffs, the grid wake, the crystal vertex colours) go through cosC(slot, colour) (a hex or an [r, g, b], like facH).
//    A TINT style keeps the art's brightness + shape: the colour's peak channel sets the brightness, near-white stays white-hot, the rest takes the tint.
//  * Wired: jetfeet = the boot flipbooks (05g JFB boot / boot2) + the boot puffs / sparks (04 bootFx); jetpack = the pack flipbooks + ignition burst (05g)
//    + the nozzle embers (05g jetNozFlame); slide = the plasma crystals, the gouge, sparks, chips, the grid wake (09); melee = the swing trail + its sparks
//    (09 TRAIL) and the smash swipe / hit / ring sheets + the smear ribbon (09b); grind = a HOOK (07c sparks don't exist yet: they read cosC('grind', ...)).
//  * The LOADOUT is one for every hero, saved in localStorage 'jax.cos' ({ slot: item id }). Perf panel > COSMETICS: one button per slot cycles its styles.
//    Debug: window.JAX.cos (COS, equip(slot, id), styles(slot)).
const COS_GLSL = `uniform vec3 uCosT, uCosT2; uniform float uCosK;
vec3 cosTint(vec3 c) { if (uCosK < .5) return c; float h = max(c.r, max(c.g, c.b)); if (h <= 0.) return c;
  if (uCosK > 1.5) { float m = min(c.r, min(c.g, c.b)); vec3 q = c - m; float cy = min(q.g, q.b), mg = min(q.r, q.b), b = max(0., q.b - max(q.r, q.g)); /* HERO COLOURS: the sheet's cyan -> her first colour, its magenta / red -> her second, its blue -> the first, darker; white stays white */
    return vec3(m) + uCosT * (cy + max(0., q.g - q.b) * .8 + b * .55) + uCosT2 * (mg + max(0., q.r - q.b) * .8); }
  float w = smoothstep(.72, .95, min(c.r, min(c.g, c.b)) / h); return mix(uCosT * h, vec3(h), w); }`;
const COS = { key: 'jax.cos', slots: ['slide', 'melee', 'jetpack', 'jetfeet', 'grind'],
  accSlots: ['head', 'back', 'feet', 'weapon', 'hitstyle'], /* (963) accessory slots: no uniforms, drawn by 07d */
  names: { slide: 'SLIDE TACKLE', melee: 'MELEE TRAIL', jetpack: 'JETPACK TRAIL', jetfeet: 'JET FEET', grind: 'GRIND SPARKS', head: 'HEAD', back: 'BACK', feet: 'FEET', weapon: 'MELEE WEAPON', hitstyle: 'HIT STYLE' },
  items: [ /* THE COSMETICS TABLE. rarity: stock / common / rare / very rare / import / exotic / black market. series = the crate it drops from (later). */
    { id: 'slide_stock', name: 'PLASMA', slot: 'slide', rarity: 'stock', series: null },
    { id: 'slide_ember', name: 'EMBER', slot: 'slide', rarity: 'rare', series: 'neon', tint: [1, .36, .05] },
    { id: 'slide_toxic', name: 'TOXIC', slot: 'slide', rarity: 'rare', series: 'toxic', tint: [.38, 1, .1] },
    { id: 'melee_stock', name: 'PLASMA', slot: 'melee', rarity: 'stock', series: null },
    { id: 'melee_gold', name: 'GOLD', slot: 'melee', rarity: 'rare', series: 'neon', tint: [1, .72, .18] },
    { id: 'melee_toxic', name: 'TOXIC', slot: 'melee', rarity: 'rare', series: 'toxic', tint: [.38, 1, .1] },
    { id: 'jetpack_stock', name: 'PLASMA', slot: 'jetpack', rarity: 'stock', series: null },
    { id: 'jetpack_ember', name: 'EMBER', slot: 'jetpack', rarity: 'rare', series: 'neon', tint: [1, .36, .05] },
    { id: 'jetpack_toxic', name: 'TOXIC', slot: 'jetpack', rarity: 'rare', series: 'toxic', tint: [.38, 1, .1] },
    { id: 'jetfeet_stock', name: 'PLASMA', slot: 'jetfeet', rarity: 'stock', series: null },
    { id: 'jetfeet_ember', name: 'EMBER', slot: 'jetfeet', rarity: 'rare', series: 'neon', tint: [1, .36, .05] },
    { id: 'jetfeet_violet', name: 'VIOLET', slot: 'jetfeet', rarity: 'rare', series: 'toxic', tint: [.55, .2, 1] },
    { id: 'grind_stock', name: 'PLASMA', slot: 'grind', rarity: 'stock', series: null },
    { id: 'grind_ember', name: 'EMBER', slot: 'grind', rarity: 'rare', series: 'neon', tint: [1, .36, .05] },
    /* (963) ACCESSORIES on the attach sockets (07d): acc = which mesh / rig draws it */
    { id: 'head_none', name: 'NONE', slot: 'head', rarity: 'stock', series: null },
    { id: 'hat_top', name: 'TOP HAT', slot: 'head', rarity: 'very rare', series: 'neon', acc: 'tophat' },
    { id: 'back_none', name: 'NONE', slot: 'back', rarity: 'stock', series: null },
    { id: 'cape_neon', name: 'NEON CAPE', slot: 'back', rarity: 'import', series: 'neon', acc: 'cape' },
    /* (988) NOT FOR SALE (nfs): never in the shop or a crate -- only from a gift code or a direct gift (supabase/schema.sql items.not_for_sale) */
    { id: 'cape_founder', name: 'FOUNDER CAPE', slot: 'back', rarity: 'black market', series: null, acc: 'cape', lining: 0xffb020, nfs: true },
    { id: 'feet_none', name: 'NONE', slot: 'feet', rarity: 'stock', series: null },
    { id: 'boots_mag', name: 'MAG BOOTS', slot: 'feet', rarity: 'very rare', series: 'neon', acc: 'boots' },
    /* (964) MELEE WEAPON SKINS + HIT STYLES (07d): the look / the motion only -- the hit's power is the stock one */
    { id: 'weapon_none', name: 'FISTS / BLADE', slot: 'weapon', rarity: 'stock', series: null },
    { id: 'weapon_sledge', name: 'SLEDGEHAMMER', slot: 'weapon', rarity: 'exotic', series: 'neon', acc: 'sledge' },
    { id: 'hitstyle_none', name: 'ARCADE', slot: 'hitstyle', rarity: 'stock', series: null },
    { id: 'hitstyle_brawler', name: 'BRAWLER', slot: 'hitstyle', rarity: 'rare', series: 'neon', smash: 'brawler' } ],
  U: {}, eq: {}, hooks: [],
  fxSlots: ['dash', 'blast', 'boost', 'drift', 'muzzle', 'land'], /* (docs/FX_STYLES.md) the slots with no items of their own yet: they always wear the hero's own set. Not in COS.slots: the shop, the finishes and the server don't know them */
  names2: { dash: 'DASH + DODGE', blast: 'GRENADE', boost: 'CAR BOOST', drift: 'DRIFT SMOKE', muzzle: 'MUZZLE FLASH', land: 'LANDING' } };
// HERO COLOURS (docs/FX_STYLES.md): a STOCK slot wears the hero's own two colours: [first, second, the drawn style (12zzz_fxstyle)]. No cyan as a first colour: cyan = the enemies.
const HEROFX = { on: (() => { try { return localStorage.getItem('jax.herofx') !== '0'; } catch (e) { return true; } })(), id: null, was: '', c: null,
  as: { cyanrobe: 'cyanb', cyberx: 'cyanb', cyanmin: 'cyanb', cyan3: 'cyanb', cyanbase: 'cyanb', cyan: 'cyanb', cyber: 'cyanb', cyber2: 'cyanb', cyber3: 'cyanb', pink2: 'pink', bunnybase: 'bunny', bunnymix: 'bunny' },
  set: { cyanb: ['ff2aa8', 'b8ff20', 'spray'], roach: ['7dff2a', 'ff3ad0', 'spray'], kuro: ['ff2038', 'fff0f4', 'ink'], moussa: ['ffb62a', '2a5cff', 'ink'], robot: ['ff5a1a', 'ffd21e', 'paper'], relic: ['e8b04a', 'ff5a8a', 'paper'],
    peaches: ['ff2a6a', '8a4bff', 'glitch'], bug: ['ffd23a', '9a5aff', 'glitch'], havoc: ['ff4a12', 'ffc21e', 'ember'], mammoth: ['ff8a2a', 'ffe08a', 'ember'], hero_new: ['a05aff', 'ff6a3a', 'ember'], stretch: ['c0903a', 'ff7ad0', 'chrome'], bunny: ['c8a8d8', 'ff5ac0', 'chrome'],
    pink: ['ff6aa8', '8affb0', 'junk'], cyber4: ['ffb01e', 'ff6a5a', 'junk'], r0h4: ['ff7a1a', 'fff06a', 'saw'], kilo: ['ffb800', 'ff5a2a', 'saw'], rodeo: ['ff4a6a', 'ffd890', 'saw'] } };
function heroFxSet(id) { return HEROFX.set[HEROFX.as[id] || id] || HEROFX.set.cyanb; }
/* her two colours as light, the strongest channel at 1 (they multiply a sheet's own brightness) */
function heroFxCol(id) { return heroFxSet(id).slice(0, 2).map(h => { const c = new THREE.Color('#' + h), m = Math.max(c.r, c.g, c.b); return [c.r / m, c.g / m, c.b / m]; }); }
for (const s of [...COS.slots, ...COS.fxSlots]) { COS.U[s] = { uCosT: { value: new THREE.Color(1, 1, 1) }, uCosT2: { value: new THREE.Color(1, 1, 1) }, uCosK: { value: 0 } }; if (!COS.slots.includes(s)) continue; COS.eq[s] = s + '_stock'; }
for (const s of COS.accSlots) COS.eq[s] = s + '_none';
// ---------------------------------------------------------------- (1003) VARIANTS (docs/COSMETICS.md 3.7, step 1 of the new plan): every eligible BASE item comes
// in 9 FINISHES, each its own collectible item (id 'base:finish', e.g. 'hat_top:chrome', name 'TOP HAT · CHROME'). Accessories / the melee skin take a
// finish's MATERIAL SET (07d cosMats: paint colour, metal, roughness, glow; holo = iridescent; all procedural, so every hero looks the same);
// FX slots are PARAMETRIC: a finish is a palette (tint) + a speed (holo cycles its hue), applied through the slot's shared uniforms (cosTint).
// Eligible: accessory + melee-weapon items (not NONE, not NOT-FOR-SALE) and the STOCK item of each FX slot (PLASMA x 9 palettes; the already-tinted
// EMBER / TOXIC styles don't double up). A finish lifts the rarity (bump): paints +0, gold / chrome / neon / toxic +1, holo / void +2 (stock counts as rare).
// MODIFIERS live on an OWNED copy (server inventory.mods, ACCT.mods[id]): 'stat' (a counter of KOs while it's worn, shown as a tag), 'glow1-3'
// (brighter glow / FX), 'anim' (an animated version: the glow pulses, an FX palette drifts). Never balance.
COS.finishes = [
  { id: 'crimson', name: 'CRIMSON', bump: 0, tint: [1, .12, .15], paint: { dark: 0x5a0a12, trim: 0x2a0608, glow: 0xff2a3a } },
  { id: 'cobalt', name: 'COBALT', bump: 0, tint: [.15, .45, 1], paint: { dark: 0x0c1e5a, trim: 0x08122e, glow: 0x2a7bff } },
  { id: 'lime', name: 'LIME', bump: 0, tint: [.6, 1, .15], paint: { dark: 0x2a4a08, trim: 0x16260a, glow: 0x9dff2a } },
  { id: 'gold', name: 'GOLD', bump: 1, tint: [1, .78, .2], paint: { dark: 0x9a7414, trim: 0x6a4e0c, glow: 0xffd23a, metal: .95, rough: .22 } },
  { id: 'chrome', name: 'CHROME', bump: 1, tint: [.85, .9, 1], paint: { dark: 0xd0d4dc, trim: 0x9aa0aa, glow: 0xe8f4ff, metal: 1, rough: .06 } },
  { id: 'neon', name: 'NEON', bump: 1, tint: [1, .15, .75], paint: { dark: 0x140018, trim: 0x0a000c, glow: 0xff2aa8, glowK: 4.5 } },
  { id: 'holo', name: 'HOLO', bump: 2, tint: [.6, .4, 1], holo: true, speed: .35, paint: { dark: 0xb8c4ff, trim: 0x8890c0, glow: 0x9a7bff, metal: .55, rough: .14, iri: true } },
  { id: 'toxic', name: 'TOXIC', bump: 1, tint: [.38, 1, .1], paint: { dark: 0x1a2a08, trim: 0x0e1604, glow: 0x6aff1a, darkGlow: .12 } },
  { id: 'void', name: 'VOID', bump: 2, tint: [.5, .15, 1], paint: { dark: 0x040008, trim: 0x020004, glow: 0x7a2aff, rough: .95, glowK: 3 } } ];
COS.rarOrder = ['stock', 'common', 'rare', 'very rare', 'import', 'exotic', 'black market'];
function cosVariantOk(b) { if (b.base || b.nfs || /_none$/.test(b.id)) return false; if (COS.accSlots.includes(b.slot)) return b.slot !== 'hitstyle'; return COS.slots.includes(b.slot) && b.rarity === 'stock'; }
for (const b of COS.items.slice()) if (cosVariantOk(b)) for (const f of COS.finishes) { const r0 = Math.max(2, COS.rarOrder.indexOf(b.rarity));
  COS.items.push({ id: b.id + ':' + f.id, base: b.id, finish: f.id, slot: b.slot, name: b.name + ' · ' + f.name, rarity: COS.rarOrder[Math.min(COS.rarOrder.length - 1, r0 + f.bump)],
    series: b.series || 'neon', acc: b.acc, lining: b.lining, tint: COS.slots.includes(b.slot) ? f.tint : undefined }); }
function cosFinish(id) { const it = typeof id === 'string' ? COS.items.find(i => i.id === id) : id; return it && it.finish ? COS.finishes.find(f => f.id === it.finish) || null : null; }
function cosBases(slot) { return COS.items.filter(i => i.slot === slot && !i.base); }
function cosVariants(baseId) { return COS.items.filter(i => i.base === baseId); }
// MODIFIERS of an owned copy: ACCT.mods[id] (03f, from the server inventory) -> { stat, glow 0-3, anim }
function cosMods(id) { const L = (typeof ACCT !== 'undefined' && ACCT.mods && ACCT.mods[id]) || []; let glow = 0; for (const m of L) { const g = /^glow([1-3])$/.exec(m); if (g) glow = Math.max(glow, +g[1]); }
  return { stat: L.includes('stat'), glow, anim: L.includes('anim'), list: L }; }
COS.stats = {}; try { COS.stats = JSON.parse(localStorage.getItem('jax.cosstat') || '{}'); } catch (e) {}
function cosStatKO() { let ch = false; for (const s of [...COS.slots, ...COS.accSlots]) { const id = COS.eq[s]; if (id && cosMods(id).stat) { COS.stats[id] = (COS.stats[id] || 0) + 1; ch = true; } }
  if (ch) try { localStorage.setItem('jax.cosstat', JSON.stringify(COS.stats)); } catch (e) {} } /* (09 enemyHitFx, on a kill) */
COS.statName = { slide: 'SLIDER', melee: 'BRAWLER', jetpack: 'AVIATOR', jetfeet: 'HOVERER', grind: 'GRINDER', head: 'HEADLINER', back: 'CAPED', feet: 'STOMPER', weapon: 'SMASHER' };
function cosModText(id) { const M = cosMods(id), it = cosItem(id), L = []; if (M.stat) L.push((COS.statName[it && it.slot] || 'TALLY') + ' · ' + (COS.stats[id] || 0) + ' KOs');
  if (M.glow) L.push('GLOW ' + ['', 'I', 'II', 'III'][M.glow]); if (M.anim) L.push('ANIMATED'); return L.join(' · '); }
// the FX palette each frame: HOLO + ANIMATED drift their hue, GLOW tiers brighten (07d accTick calls it)
const _cosHC = new THREE.Color();
function cosFxTick() { const t = performance.now() / 1000; for (const s of COS.slots) { const S = cosStyle(s), U = COS.U[s]; if (!U || !S || !S.tint) continue; const f = cosFinish(S), M = cosMods(S.id);
    if (!(f && f.holo) && !M.anim && !M.glow) continue; _cosHC.setRGB(S.tint[0], S.tint[1], S.tint[2]);
    if ((f && f.holo) || M.anim) { const hsl = {}; _cosHC.getHSL(hsl); _cosHC.setHSL((hsl.h + t * ((f && f.speed) || .12)) % 1, Math.max(.6, hsl.s), Math.max(.5, hsl.l)); }
    U.uCosT.value.copy(_cosHC).multiplyScalar(1 + .3 * M.glow); } }
function cosItem(id) { return COS.items.find(i => i.id === id) || null; }
function cosStyles(slot) { return COS.items.filter(i => i.slot === slot); }
function cosStyle(slot) { return cosItem(COS.eq[slot]) || cosItem(slot + '_stock') || cosItem(slot + '_none'); }
// a material joins a slot: its uniforms take the slot's shared pair, its fragment shader gets cosTint() (call it yourself on the final colour)
function cosUniforms(slot, uniforms = {}) { return Object.assign(uniforms, COS.U[slot]); }
// a CPU colour through the slot's style: a hex number or an [r, g, b] (HDR fine), the same type back; STOCK = the same value, untouched
function cosC(slot, x) { const S = COS.slots.includes(slot) ? cosStyle(slot) : null, H = HEROFX.on && HEROFX.c; if (!(S && S.tint) && !H) return x; const T = S && S.tint;
  const f = (r, g, b) => { const h = Math.max(r, g, b); if (h <= 0) return [r, g, b];
    if (!T) { const m = Math.min(r, g, b); r -= m; g -= m; b -= m; const p = Math.min(g, b) + Math.max(0, g - b) * .8 + Math.max(0, b - Math.max(r, g)) * .55, q = Math.min(r, b) + Math.max(0, r - b) * .8; return [0, 1, 2].map(i => m + H[0][i] * p + H[1][i] * q); } /* (cosTint's HERO COLOURS, on the CPU) */ const w = clamp((Math.min(r, g, b) / h - .72) / .23, 0, 1), ws = w * w * (3 - 2 * w);
    return [T[0] * h * (1 - ws) + h * ws, T[1] * h * (1 - ws) + h * ws, T[2] * h * (1 - ws) + h * ws]; };
  if (Array.isArray(x)) return f(x[0], x[1], x[2]);
  const c = f(((x >> 16) & 255) / 255, ((x >> 8) & 255) / 255, (x & 255) / 255);
  return (Math.round(clamp(c[0], 0, 1) * 255) << 16) | (Math.round(clamp(c[1], 0, 1) * 255) << 8) | Math.round(clamp(c[2], 0, 1) * 255); }
function cosApply(slot) { const S = COS.slots.includes(slot) ? cosStyle(slot) : null, U = COS.U[slot], H = HEROFX.on && HEROFX.c; if (!U) return; U.uCosK.value = S && S.tint ? 1 : H ? 2 : 0; if (S && S.tint) U.uCosT.value.setRGB(S.tint[0], S.tint[1], S.tint[2]);
  else if (H) { U.uCosT.value.setRGB(...H[0]); U.uCosT2.value.setRGB(...H[1]); }
  for (const h of COS.hooks) if (h.slot === slot) { try { h.fn(S); } catch (e) { console.warn('[cos]', e); } } }
// a system that bakes colours at load (vertex colours, uniform copies) re-bakes on a swap: cosHook(slot, fn(style)) -- fn runs now and on every equip
function cosHook(slot, fn) { COS.hooks.push({ slot, fn }); try { fn(cosStyle(slot)); } catch (e) { console.warn('[cos]', e); } }
function cosEquip(slot, id) { const it = cosItem(id); if (!it || it.slot !== slot) return false; COS.eq[slot] = id; cosApply(slot);
  try { localStorage.setItem(COS.key, JSON.stringify(COS.eq)); } catch (e) {} return true; }
try { const s = JSON.parse(localStorage.getItem(COS.key) || '{}'); for (const k in s) { const it = cosItem(s[k]); if (it && it.slot === k) COS.eq[k] = s[k]; } } catch (e) {}
/* another hero, or the switch: every slot again (12zzz_fxstyle calls it each frame; it only works when something changed) */
function heroFxTick(id) { const w = id + HEROFX.on; if (w === HEROFX.was) return; HEROFX.was = w; HEROFX.id = id; HEROFX.c = heroFxCol(id); for (const s of [...COS.slots, ...COS.fxSlots]) cosApply(s); }
for (const s of COS.slots) cosApply(s);
setTimeout(() => { if (typeof perfRow !== 'function') return;
  for (const s of [...COS.slots, ...COS.accSlots]) { const b = document.createElement('button'), lbl = () => { const S = cosStyle(s); b.textContent = COS.names[s] + ': ' + (S ? S.name : '?') + (s === 'grind' ? ' (hook: no sparks yet)' : ''); }; lbl();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const L = cosStyles(s), i = L.findIndex(x => x.id === COS.eq[s]); cosEquip(s, L[(i + 1) % L.length].id); lbl();
      if (typeof sfxSet === 'function') sfxSet('ui', .4, 1.1, 1.2); });
    perfRow('COSMETICS', b); } }, 0);
setTimeout(() => { if (window.JAX) window.JAX.cos = { COS, equip: cosEquip, styles: cosStyles, style: cosStyle }; }, 0);
