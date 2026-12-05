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
const COS_GLSL = `uniform vec3 uCosT; uniform float uCosK;
vec3 cosTint(vec3 c) { if (uCosK < .5) return c; float h = max(c.r, max(c.g, c.b)); if (h <= 0.) return c;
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
  U: {}, eq: {}, hooks: [] };
for (const s of COS.slots) { COS.U[s] = { uCosT: { value: new THREE.Color(1, 1, 1) }, uCosK: { value: 0 } }; COS.eq[s] = s + '_stock'; }
for (const s of COS.accSlots) COS.eq[s] = s + '_none';
function cosItem(id) { return COS.items.find(i => i.id === id) || null; }
function cosStyles(slot) { return COS.items.filter(i => i.slot === slot); }
function cosStyle(slot) { return cosItem(COS.eq[slot]) || cosItem(slot + '_stock') || cosItem(slot + '_none'); }
// a material joins a slot: its uniforms take the slot's shared pair, its fragment shader gets cosTint() (call it yourself on the final colour)
function cosUniforms(slot, uniforms = {}) { return Object.assign(uniforms, COS.U[slot]); }
// a CPU colour through the slot's style: a hex number or an [r, g, b] (HDR fine), the same type back; STOCK = the same value, untouched
function cosC(slot, x) { const S = cosStyle(slot); if (!S || !S.tint) return x; const T = S.tint;
  const f = (r, g, b) => { const h = Math.max(r, g, b); if (h <= 0) return [r, g, b]; const w = clamp((Math.min(r, g, b) / h - .72) / .23, 0, 1), ws = w * w * (3 - 2 * w);
    return [T[0] * h * (1 - ws) + h * ws, T[1] * h * (1 - ws) + h * ws, T[2] * h * (1 - ws) + h * ws]; };
  if (Array.isArray(x)) return f(x[0], x[1], x[2]);
  const c = f(((x >> 16) & 255) / 255, ((x >> 8) & 255) / 255, (x & 255) / 255);
  return (Math.round(clamp(c[0], 0, 1) * 255) << 16) | (Math.round(clamp(c[1], 0, 1) * 255) << 8) | Math.round(clamp(c[2], 0, 1) * 255); }
function cosApply(slot) { const S = cosStyle(slot), U = COS.U[slot]; if (!U) return; U.uCosK.value = S && S.tint ? 1 : 0; if (S && S.tint) U.uCosT.value.setRGB(S.tint[0], S.tint[1], S.tint[2]);
  for (const h of COS.hooks) if (h.slot === slot) { try { h.fn(S); } catch (e) { console.warn('[cos]', e); } } }
// a system that bakes colours at load (vertex colours, uniform copies) re-bakes on a swap: cosHook(slot, fn(style)) -- fn runs now and on every equip
function cosHook(slot, fn) { COS.hooks.push({ slot, fn }); try { fn(cosStyle(slot)); } catch (e) { console.warn('[cos]', e); } }
function cosEquip(slot, id) { const it = cosItem(id); if (!it || it.slot !== slot) return false; COS.eq[slot] = id; cosApply(slot);
  try { localStorage.setItem(COS.key, JSON.stringify(COS.eq)); } catch (e) {} return true; }
try { const s = JSON.parse(localStorage.getItem(COS.key) || '{}'); for (const k in s) { const it = cosItem(s[k]); if (it && it.slot === k) COS.eq[k] = s[k]; } } catch (e) {}
for (const s of COS.slots) cosApply(s);
setTimeout(() => { if (typeof perfRow !== 'function') return;
  for (const s of [...COS.slots, ...COS.accSlots]) { const b = document.createElement('button'), lbl = () => { const S = cosStyle(s); b.textContent = COS.names[s] + ': ' + (S ? S.name : '?') + (s === 'grind' ? ' (hook: no sparks yet)' : ''); }; lbl();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const L = cosStyles(s), i = L.findIndex(x => x.id === COS.eq[s]); cosEquip(s, L[(i + 1) % L.length].id); lbl();
      if (typeof sfxSet === 'function') sfxSet('ui', .4, 1.1, 1.2); });
    perfRow('COSMETICS', b); } }, 0);
setTimeout(() => { if (window.JAX) window.JAX.cos = { COS, equip: cosEquip, styles: cosStyles, style: cosStyle }; }, 0);
