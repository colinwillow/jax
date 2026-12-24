// ================================================================ DEBUG PANEL: CATEGORIES (his: "it's getting so long, I don't even know what I'm looking for. Can we have
// categories and sub categories?"). The perf panel (behind the build badge) is now a TWO-LEVEL MENU: the top level is big CATEGORY tiles (PLACES, MENUS, LOOK,
// HUD, PERF, HERO, COMBAT, ENEMIES, VEHICLES, WORLD 1, ONLINE, AUDIO, SYSTEM, OTHER), each opens its SUB-CATEGORY tiles, each opens its rows. A sticky bar under
// the search: a back arrow + the breadcrumb (DEBUG > WORLD 1 > CUBE; each crumb tappable). The open place is kept across reloads (jax.dnav).
// ONLY RE-FILING: every row is the same element, same storage key, same handler -- it is only moved into its sub-category's box. A row's path is:
//   1. its declared path: perfRow('WORLD 1/CUBE', el) (sets el.dataset.dpath; always wins); a bare category perfRow('AUDIO', el) = the rules below, else 'AUDIO/OTHER';
//   2. else the first DNAV.rules regex that matches its label (one central table: the old ~1300 rows re-filed without touching each module);
//   3. else its old section's default (DNAV.fb), else OTHER/MISC -- nothing disappears. An empty status chip follows the row before it.
// SEARCH (05s psrch) now filters across every sub-category; each match carries its breadcrumb. PINNED / RECENT on the top level: the last 6 rows tapped
// (jax.dnrecent) and the rows pinned with a LONG-PRESS (jax.dnpins; a long-press on a pinned row or tile unpins). A pinned / recent tile shows the row's live
// text; a plain switch is tapped in place, a row with its own +/- or sub-menu jumps to it (and flashes it). PLACES: every sandbox (SANDBOXES) as a jump
// button, grouped WORLD 1 / CITY / ARENAS / NATURE / WORKSHOP / OTHER. Glass style, phone-first (tiles >= 52 px), no CSS filter / backdrop-filter.
const DNAV = {
  tree: [['PLACES', 'sandboxes + dev places', ['WORLD 1', 'CITY', 'MODES', 'ENEMIES', 'VEHICLES', 'NATURE & LOOK', 'MECHANICS', 'ARCHIVE', 'OTHER']],
    ['MENUS', 'title, select, loader, splash', ['TITLE', 'SELECT', 'LOADER', 'SPLASH', 'CHAMBER', 'PORTALS & SIGIL']],
    ['LOOK', 'filters, colour, sky, weather, grid', ['FILTER', 'COLOUR', 'LIGHT & GLOW', 'SKY & HORIZON', 'WEATHER', 'GROUND & GRID', 'CLOTH & HAIR', 'FX', 'OTHER']],
    ['HUD', 'buttons, layout, top bars, combo', ['BUTTONS & LAYOUT', 'TOP HUD', 'COMBO & SCORE']],
    ['PERF', 'res, shadows, culling, warm-up, memory', ['RES & FRAME', 'SHADOWS', 'CULL & BUDGET', 'WARM & COMPILE', 'MEMORY & TEXTURES', 'OTHER']],
    ['HERO', 'moves, skates, pose, camera, controls', ['MOVES & SPRINT', 'JUMP & HOVER', 'SKATES', 'GRIND & WALLS', 'POSE & ANIM', 'CAMERA', 'CONTROLS & GAMEPAD', 'COSMETICS', 'OTHER']],
    ['COMBAT', 'aim, guns, melee, throws, shield', ['WEAPONS', 'AIM', 'AIR AIM', 'GUNS & POWER-UPS', 'RELOAD', 'SCOPE & ROCKETS', 'THROW & GRENADES', 'MELEE', 'DRONES & HELPER', 'SHIELD, SPAWN & VS', 'EMP']],
    ['ENEMIES', 'bots, hives, octo, clam, bosses', ['GENERAL', 'BOTS', 'HIVES & WASPS', 'OCTO', 'CLAM', 'BOSS & MECHS']],
    ['VEHICLES', 'bike, jet, truck, mounting', ['MOUNT & RIDE', 'BIKE', 'JET', 'TRUCK']],
    ['WORLD 1', 'cube, beacons, territory, city, props', ['CUBE', 'BEACONS', 'TERRITORY', 'ARENA', 'CITY & STREETS', 'PROPS & LOOT', 'HUB']],
    ['ONLINE', 'matchmaking, co-op, account', ['MATCH', 'CO-OP', 'ACCOUNT']],
    ['AUDIO', 'mix, music, voice, sfx', ['MIX & ENGINE', 'MUSIC & VOICE', 'GUNS & WEAPONS', 'VEHICLES & MOVES', 'SFX']],
    ['SYSTEM', 'black box, logs, settings, boot', ['SETTINGS & BOOT', 'LOGS & BLACK BOX']],
    ['OTHER', 'everything not filed yet', ['MISC', 'DEBUG']]],
  fb: { TITLE: 'MENUS/TITLE', LOOK: 'LOOK/OTHER', COLOUR: 'LOOK/COLOUR', COSMETICS: 'HERO/COSMETICS', GRID: 'LOOK/GROUND & GRID', PERFORMANCE: 'PERF/OTHER', 'PLAYER & MOVES': 'HERO/OTHER',
    COMBO: 'HUD/COMBO & SCORE', EMP: 'COMBAT/EMP', CAMERA: 'HERO/CAMERA', BIKE: 'VEHICLES/MOUNT & RIDE', 'ENEMIES & BOTS': 'ENEMIES/GENERAL', ONLINE: 'ONLINE/MATCH', AUDIO: 'AUDIO/SFX',
    HUB: 'WORLD 1/HUB', DEBUG: 'OTHER/DEBUG', MISC: 'OTHER/MISC' },
  rules: [
['HERO/COSMETICS', /^(SLIDE TACKLE: |MELEE TRAIL|JETPACK TRAIL|JET FEET: |GRIND SPARKS|HEAD: |BACK: |FEET: |MELEE WEAPON: |CAPE |HAT SIZE|BOOT SIZE|CINE)/],
['LOOK/GROUND & GRID', /^COMBO WARP/], ['WORLD 1/CITY & STREETS', /^SKY FREIGHTER(?! CULL)/],
['PERF/WARM & COMPILE', /^(LOADER FX DRAWS|LOADER WARMS|LOADER COMPILE|CITY BIKES BUILT|HUB NPC WARM)/],
['PERF/MEMORY & TEXTURES', /^(SKY HALF|BOT TEXTURES)/],
['PERF/CULL & BUDGET', /^(BLAST FX CAP|ARRIVAL PIECE SLEEP|GLOW FOLD|LIGHTS LEAN|LAMP LIGHTS|BOT ANIM SLEEP|WASP CULL|WASP CAP:|HIVE MERGE|MECH BATCH|XO MERGE|JET MERGE|CUBE GRID CULL|BARREL LOD|SKY FREIGHTER CULL)/],
['HERO/POSE & ANIM', /^(ARM FOREARM|ARMS AUTO|ARM SPREAD|STANCE HAND|MELEE BODY|DANCE|PICKUP [XY] )/],
['HERO/SKATES', /^BLADE STEP/], ['HERO/GRIND & WALLS', /^WALL TOP VAULT/], ['HERO/JUMP & HOVER', /^(AIR LAND|AIR DODGE|BLAST RECOVER)/],
['HERO/MOVES & SPRINT', /^STEP GLIDE/], ['HERO/CONTROLS & GAMEPAD', /^(PAD |GAMEPAD|FACE BUTTONS|SWIPE KEEPS|GRAVITY HANDOFF)/],
['COMBAT/SHIELD, SPAWN & VS', /^DODGE BREAK/], ['COMBAT/AIR AIM', /^AIR AIM CAM CAP/], ['COMBAT/MELEE', /^CARRY AMOUNT/], ['COMBAT/GUNS & POWER-UPS', /^LOADOUT/],
['ENEMIES/OCTO', /^SPAWN OCTO/], ['COMBAT/DRONES & HELPER', /^DRONE SPAWN/], ['VEHICLES/JET', /^JET: BACK/],
['AUDIO/MUSIC & VOICE', /^(VO:|ENEMY CHATTER)/], ['AUDIO/SFX', /^ENEMY BEEPS/], ['AUDIO/VEHICLES & MOVES', /^ENEMY STEP/],
['SYSTEM/LOGS & BLACK BOX', /^(BLACK BOX|CRASH LOG|LOADER LOG|AUDIO DEBUG|AUDIO CTX|WHAT IS THIS|NOW TAP|CAM NAN|LIP POP|LAST SHOT|SELECT OVERLAP|LEFT OVERLAP|CANVAS \d)/],
['SYSTEM/SETTINGS & BOOT', /^(EXPORT SETTINGS|AUTO-UPDATE|SAFE BOOT|HOLD TO START|LOAD SCREEN START|DESKTOP SCALE|CANVAS FILL|BUILD IN PLAY|RECORD MODE|WORLD: |FIXED PATCH ORDER|FLAT MAT FIX|TEXTURES: )/],
['PLACES/WORLD 1', /\?SB=W1/], ['PLACES/MODES', /\?SB=(CUBE|BOARD|TERRITORY|ARENA)/],
['PLACES/NATURE & LOOK', /\?SB=(NAT|GRASS)/], ['PLACES/MECHANICS', /\?SB=(ARMLAB|BOOMBOX|LAB|WORK)/], ['PLACES/OTHER', /\?SB=/],
['MENUS/SPLASH', /^SPLASH/], ['MENUS/LOADER', /^(LOADER|LOADING|LOAD (ART|FOCUS|CARD|RING|TRI|STAGED|SCREEN)|START ART|WARM-UP: |HERO PRELOAD|HEROES LOADED)/],
['MENUS/CHAMBER', /^(CHAMBER|CHB |TW HOLO|NAME CARD 3D)/], ['MENUS/PORTALS & SIGIL', /^(PORTAL|SIGIL|PLACE CARD|PLACES LOADED)/],
['MENUS/SELECT', /^(SELECT|SKIN |HERO STAGE|HERO VARIANTS|QUICK PLAY|NAME CARDS|ARROW FX|BACK ART|BACK BUTTON|MENU|RING |ANNOUNCER DELAY|PLATE COLOUR|BUTTON SHATTER|CLOAK ON SELECT)/],
['MENUS/TITLE', /^(TITLE|ANNOUNCER: |SELECT TITLE)/],
['HUD/TOP HUD', /^(TOP HUD|BARS: |MAP FRAME|HUD PULSES|HUD TINT|HUD ART|HUD OPACITY|BASE BAR FADE)/],
['HUD/COMBO & SCORE', /^(COUNTER |COMBO |COMBO:|RANK SPEED|SCORE \(|KILL CALLOUTS)/],
['HUD/BUTTONS & LAYOUT', /^(HUD|SIDE BUTTONS|GOGGLES|POWER-UP LAYOUT|POWER RAIL|POWER ICONS|RELOAD BUTTON|RELOAD BTN|RELOAD BAR|ARENA CAM BUTTON|VEHICLE BUTTON|INTERACT SPOT|INTERACT BUTTON|BOTTOM |LEFT |WEAPON FOLD|CAMERA BUTTON|THROW SELECT|THROW MODE|SHOT BUTTON|CROSSHAIR|RETICLE|FPS ON HUD|SPIKE CATCHER|HIT MARKER|DMG NUMBERS|BANNER SIZE|EXIT BUTTON)/],
['LOOK/FILTER', /^(FILTER|CRT |SCANLINE|GHOST:|PIXEL SIZE|PALETTE|DITHER|OUTLINES|STABLE \(|TOON|OUTLINE WIDTH)/],
['LOOK/COLOUR', /^(EXPOSURE|CONTRAST|SATURATION|TEMPERATURE|TINT \(|LIFT \(|GAMMA|GAIN \(|VIGNETTE|COLOUR: )/],
['LOOK/SKY & HORIZON', /^(DAY SKY|CLOUDS|SKYLINE|TRIPO|SKY |HORIZON|SQUIDS|BACKDROP|ATMOS)/],
['LOOK/WEATHER', /^(WEATHER|RAIN|WET SHEEN|PUDDLES|THUNDER)/],
['LOOK/GROUND & GRID', /^(GROUND|ACCENT|GRID|NEON BOARD|REVEAL RADIUS|SCREEN WARP|SLIDE FX|COMBO WARP|DECALS|VERT TEXTURE|GRASS)/],
['LOOK/LIGHT & GLOW', /^(GLOW|LOOK TUNING|AA|SHOOTABLE LIGHTS|ENEMY SELF-LIT|VEHICLE SELF-LIT|GEAR LIT|HERO LUMINOSITY|HERO RIM|HERO GROUND GLOW|LAMP LIGHTS|LIGHTS LEAN|HAIR GLOW|ROACH GLOW|HERO HUE|HERO PAINT|ARRIVAL)/],
['LOOK/CLOTH & HAIR', /^(CLOTH|HAIR|SASH|RIBBON|HAVOC CLOTH|RELIC CLOTH|FEELERS|HEFT|ROACH TUBES|GRIM CIGAR|CIGAR)/],
['LOOK/FX', /^(SKATE STREAKS|SKATE SPEED LINES|SKATE JET SIZE|SKATE SPARK|SKATE STREAK|SKATE MARKS|SKATE HAND|SKATE SKID|JET ART|JET BURST|DODGE FX|DODGE SWIRL|GRENADE FX|ROCKET FX|COLLAPSE DEBRIS|PLAYER HI-RES|FX BEHIND)/],
['WORLD 1/HUB', /^(HUB|IRH HATCH|JUMP GATE|NPC COUNT|GATE LIGHTS|W1 )/],
['WORLD 1/CUBE', /^(CUBE|VEHICLE CUBE)/], ['WORLD 1/BEACONS', /^(BEACON|DOME KEEPS|SUPPLY DROP|GUN BEACONS|PLINTH|GUN DROPS)/],
['WORLD 1/TERRITORY', /^(TERRITORY|TEAM PAINT|WHAT PAINTS|PAINT BOMBS|VEHICLES PAINT|TURRET TOWERS|VERTICAL MAP|MAP SHAPE)/],
['WORLD 1/ARENA', /^(ARENA|BOOST PADS|COURTYARD|START MEGA)/],
['WORLD 1/CITY & STREETS', /^(DISTRICTS|STREETS|BLOCK|LANDMARK|BUILDINGS HELD|JUMP KIT|RAMP LINES|VERT WALLS|TUNNEL DENSITY|CLIFF|SKY FREIGHTER|SKY PADS|PAD UNDER RING|RING PLATFORM|SURFACE LIFT|CRASH INTO|SLAM BREAKS|MELEE SMASHES|REBUILD THE LEVEL)/],
['WORLD 1/PROPS & LOOT', /^(CRATES|LOOT|PICKUP|BARREL|BOOMBOX|ARMS ON|ARM (STRIPS|CABLES|IDLE|SOUND|SPARKS|SHADOWS|WORK)|RUN-THROUGH|POWER DROPS|MEGA|GUNS: DROP|LAUNCHER: )/],
['ENEMIES/OCTO', /^OCTO/], ['ENEMIES/CLAM', /^CLAM/], ['ENEMIES/BOSS & MECHS', /^(BOSS|MECH MODEL|MECH BATCH|XMECH|XO |WALKER)/],
['ENEMIES/HIVES & WASPS', /^(HIVE|WASP|HORNET|BASE: |SPIDER|BUILDER SPEED|DEPLOY|BALL BUILD|ROBUGS)/],
['ENEMIES/BOTS', /^(BOTS:|BOT |CALM BOTS|AIR LEAD)/],
['ENEMIES/GENERAL', /^(ENEMIES|ENEMY|ENCOUNTER|SHOW ENCOUNTER|TEST ENCOUNTER|CENTIPEDE|GOD MODE|MAX KINDS|MAX ATTACKERS|AWARE 3D|RESPAWN DELAY|LEFT-BEHIND|NO ROBOTS|FACTION)/],
['VEHICLES/JET', /^JET (SPEED|REVERSE|STRAFE|TURN|ACCEL|LIFT|SINK|JOINT|CAM|AIM|GUN|RETICLE|BOMB|B |FEEL|CONTROLS|IDLE|GUNS|DROP|:|\(|FLY|PICKUP|SEEK|DOCK|MERGE)|^JET$|^JET CATCH/],
['VEHICLES/TRUCK', /^TRUCK/], ['VEHICLES/BIKE', /^(BIKE|CITY BIKES)/],
['VEHICLES/MOUNT & RIDE', /^(MOUNT|DISMOUNT|SLIDE INTO RIDE|JUMP-ON|DOUBLE TAP WINDOW|VEHICLE|WORLD VEHICLES|GOD MODE: ALL VEHICLES)/],
['AUDIO/MUSIC & VOICE', /^(MUSIC|NEXT SONG|VO |VOICE|MELEE VOICE|ANNOUNCER|HERO KILL LINES|CALLOUT VOLUME|HURT SOUNDS|ENEMY CHATTER|HUB GREETING|CARD SOUND)/],
['AUDIO/GUNS & WEAPONS', /^(GUN SOUND|MG SOUND|SYNTH PREVIEW|RATTLE|SWORD SOUND|RELOAD SOUND|LOCK CLICK|ROCKET FULL CLICK|FULL-CHARGE|CHARGE CLICK|TOSS SOUNDS|LASER AUDIT)/],
['AUDIO/VEHICLES & MOVES', /^(JET ENGINE|JET TAKE-OFF|JET STEER|JET GUNS VOL|JET BOMB VOL|FOOT JET|SKATE ROLL|SLIDE SOUND|SLIDE SURFACE|SURFACE|STEP VOLUME|ENEMY STEP|MECH (LIFT|CONVEYOR|LEVER|SERVO))/],
['AUDIO/MIX & ENGINE', /^(AUDIO|SFX|FIRST TAP|LOCKED SOUNDS|BUILD-IN SOUND|REAL SFX)/],
['AUDIO/SFX', /SOUND|^(BOMBER PING|ENEMY BEEPS|RUBBLE IMPACTS|REBUILD SOUND|ROBOT SOUND|ROBOT PREVIEW|VOLT SOUND|PAD SOUND|GOAL SOUND|BALL SOUND)/],
['ONLINE/CO-OP', /^(CO-OP|DEATH GUN DROP)/], ['ONLINE/ACCOUNT', /^(ACCOUNT|APPLE SIGN)/],
['ONLINE/MATCH', /^(ONLINE|MATCH BY|MAP ENEMIES|DEATH CAM|RESPAWN SHIELD)/],
['PERF/RES & FRAME', /^(RES |RES$|FRAME|BLOOM RES|MSAA|SAFE MSAA|HEAT SAVER|TITLE RES|GI |FPS|TEST \(|RESIZE SETTLE)/],
['PERF/SHADOWS', /^(SHADOW|PHONE SUN SHADOW)/],
['PERF/WARM & COMPILE', /WARM|COMPILE|REHEARSAL|PROGRAM|^(STALE PROGRAM|RESTORE)/],
['PERF/MEMORY & TEXTURES', /TEXTURE|^(MEMORY|FX SHEET|SKY HALF|PHONE |RELEASE|FX IDLE|HARD BUDGET|RELOAD TEXTURES|BOT TEXTURES|HERO CLIPS|HERO FREE|SAFE FX)/],
['PERF/CULL & BUDGET', /CULL|BUDGET|CAP|SLEEP|DORMANT|LOD|MERGE|^(SHARD|CHUNK|BODY CULL|DRAW REPORT|PHYSICS|FIGHT FX|GLOW FOLD|FRAME GOVERNOR|BULLET NEAR|GRIP ECO|MELEE CLONE|SET MERGE|DEBRIS CAP|BLAST|WARP IDLE|STREET LAY|ARRIVAL PIECE|FAR CULL|FOG CULL|LOW DRAW|MEMORY TRICKS|ZONE)/],
['COMBAT/EMP', /^(EMP|CALM START|MISSILES|FIRE GAP|RAMP TIME|MISSILE|PERFECT WINDOW|GATHER TIME)/],
['COMBAT/AIR AIM', /^(AIR |AIM IN FLIPS|AIM THROUGH FLIPS|DOWN-SHOT|DOWN ASSIST|TRIPLE LAUNCHER)/],
['COMBAT/THROW & GRENADES', /THROW|GRENADE|NADE|^(GREN|SLING|FUSE|COOK|BALL NGRIP|GUIDE|FOOTBALL|STICK THROW|JET DROP AIM|BOMB:|PAD GRENADE|TIMED)/],
['COMBAT/RELOAD', /^(RELOAD|MAGAZINES|ACTIVE RELOAD|PERFECT RELOAD)/],
['COMBAT/SCOPE & ROCKETS', /^(SCOPE|ROCKET|RISING ROCKET|CURVE |HOMING|LAUNCHER IN|RPG)/],
['COMBAT/MELEE', /MELEE|SMASH|SABER|SWING|^(SWIPE|SWORD|HIT STOP|WEAPON LOCK|KILL HITSTOP|WALL LAUNCH|ARM SABER)/],
['COMBAT/DRONES & HELPER', /^(DRONE|RADAR|HELPER|ROBOT |SUMMON PUCK)/],
['COMBAT/SHIELD, SPAWN & VS', /SHIELD|^(SPAWN|HERO ARMOR|ARMOR|HIT CHUNKS|BOT DEATH|HERO DEATH|KILL CELEBRATION|HERO HIT SIZE|VS )/],
['COMBAT/AIM', /AIM|ASSIST|^(SPREAD|FALLOFF|RANGE RULES|BULLET|H ASSIST|NUDGE LOCK|SEMI FIRE|PISTOL|DUAL|LONG GUN|SHOT CAM|LOCK-IN|FLICK SPEED|PUSH-UP|FREE )/],
['COMBAT/GUNS & POWER-UPS', /^(GUN|LOADOUT|MG |BOOST LOUD|BOOST ROUND|PRX|WEAPON|POWER|GRID POWER|XO GUNS|LAMP MOUNT|SWAP FLOURISH|PICKUP FLOURISH|GRIP|FINGER GRIP|ATTACH)/],
['HERO/CAMERA', /CAM\b|CAMERA|^(PORTRAIT|LANDSCAPE|LOCK FRAMING|LOOK-UP|FLYER FRAMING|OCCLUDER|WALL BEHIND|X-RAY|SCREEN SHAKE|AIM ZOOM|SMART CAM)/],
['HERO/CONTROLS & GAMEPAD', /^(PAD |GAMEPAD|FACE BUTTONS|SWIPE KEEPS|GRAVITY HANDOFF)/],
['HERO/SKATES', /^(SKATE|BLADE|BLADES|CITY SKATES|LIP EASE|RAMP OLLIE|BOOST TOP|FLIP LOOP|SLIDE OFF|SLIDE FROM STILL|AIR LAND|LAND ROLL)/],
['HERO/GRIND & WALLS', /^(GRIND|FLIP WALL|FLIP CATCH|WALL|LEDGE)/],
['HERO/JUMP & HOVER', /HOVER|JET FEET|^(DOUBLE JUMP|HOLD JUMP|HOLD AGAIN|HOLD AFTER|BOOT JETS|JETPACK|AIR DODGE|DODGE|FORWARD FLICK|FLIP FINISH|SLAM|LAUNCH)/],
['HERO/MOVES & SPRINT', /^(SPRINT|SLIDE|VERT SLIDE|STEP|RAMP TILT|CUBE FLOAT|AUTO COVER|COVER|MAGNET)/],
['HERO/POSE & ANIM', /^(HERO LANDING|LANDING|HAND PLANT|IDLE|DANCE|STANCE|ARM SPREAD|THROW POSE|HOLSTER|DOOR|REACH|TALKING MOUTH|-MOUTH|MOUTH|VICTORY JIG|GUN TOSS|AIM TURN|GUN HOLD|GUN MOUNT|DUAL READY|SELECT FREE ARM|ARMS AUTO|XMECH)/],
['HERO/COSMETICS', /TRAIL|^(SLIDE TACKLE: |JET FEET: |GRIND SPARKS|HEAD:|BACK:|FEET:|MELEE WEAPON|HIT STYLE|COSMETICS|SHOW BUNNY|HAT SIZE|BOOT SIZE|CAPE|CINE)/]
],
  places: [['WORLD 1', /^(w1|world1|orbit|beacon|cube|rubik|puzzles|board|territory)/], ['CITY', /^(neon|city|skatepark|fracture|sewer|tunnel|shaft|crane|grind|mixstyles)/],
    ['ARENAS', /^(arena|construct|emp)/], ['NATURE', /^(nature|hive)/], ['WORKSHOP', /^(workshop|armlab|boombox|door|holster|reach|voxel|chamber|jet|bike|clam)/]],
  box: {}, cat: {}, path: (() => { try { const v = JSON.parse(localStorage.getItem('jax.dnav') || '[]'); return Array.isArray(v) ? v.slice(0, 2) : []; } catch (e) { return []; } })(),
  recent: (() => { try { return JSON.parse(localStorage.getItem('jax.dnrecent') || '[]'); } catch (e) { return []; } })(),
  pins: (() => { try { return JSON.parse(localStorage.getItem('jax.dnpins') || '[]'); } catch (e) { return []; } })(),
  nRecent: 6, holdMs: 550, root: null, placesBuilt: false };
function dnavSaveLS(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
function dnavStem(el) { if (el.dataset.p) return 'p:' + el.dataset.p; if (el.id) return '#' + el.id;
  let t = (el.textContent || '').replace(/\s+/g, ' ').trim().toUpperCase(); t = t.split(/[:(\[−]| -- /)[0].trim();
  for (let i = 0; i < 3; i++) t = t.replace(/\s+(ON|OFF|AUTO|NEW|OLD|[-+]?[\d.]+\s*\S*|X[\d.]+)$/, '').trim(); return t.slice(0, 48); }
function dnavKey(el) { return el.dataset.dkey || (el.dataset.dkey = (el.dataset.dpath || '') + '|' + dnavStem(el)); }
function dnavClassify(el, sec) { if (el.dataset.dpath) return el.dataset.dpath; const t = (el.textContent || '').replace(/\s+/g, ' ').trim().toUpperCase(); if (!t) return null;
  for (const [p, re] of DNAV.rules) if (re.test(t)) return p; const dc = el.dataset.dcat; return dc ? dc + '/OTHER' : DNAV.fb[sec] || 'OTHER/MISC'; }   /* a bare category is only the fallback: the rules know the sub */
function dnavSub(path) { let b = DNAV.box[path]; if (b) return b; const [c, s] = path.split('/'); dnavCat(c);
  b = document.createElement('div'); b.className = 'dnb psb'; b.dataset.path = path; b.dataset.crumb = c + ' › ' + (s || 'OTHER'); DNAV.root.appendChild(b); DNAV.box[path] = b;
  const C = DNAV.cat[c]; if (!C.subs.includes(s)) C.subs.push(s); return b; }
function dnavCat(c) { if (!DNAV.cat[c]) DNAV.cat[c] = { name: c, hint: '', subs: [] }; return DNAV.cat[c]; }
function dnavPut(el, path) { if (!path.includes('/')) path += '/OTHER'; const b = dnavSub(path); if (el.parentElement !== b) b.appendChild(el); el.dataset.dpath = path; dnavKey(el); if (DNAV.pins.includes(el.dataset.dkey)) el.classList.add('dnpin'); }
function dnavInit() { if (DNAV.root) return true; if (typeof PSEC === 'undefined' || !PSEC.box) return false; const box = PSEC.box;
  const st = document.createElement('style'); st.textContent = `
    #perf.dnon #psecs { display: none !important; } #perf.dnin > .psh, #perf.dnin #perfnums { display: none !important; }
    #dnhd { position: sticky; z-index: 2; display: flex; align-items: center; gap: 6px; margin: 0 -2px 6px; padding: 4px 2px 6px; background: rgba(6,10,20,.96); border-bottom: 1px solid rgba(120,240,255,.18); min-height: 34px; }
    #dnhd .dnbk { flex: none; width: 44px; height: 38px; padding: 0 !important; font: 900 20px/1 system-ui !important; text-align: center !important; color: #2ff !important; border-color: rgba(40,255,255,.5) !important; background: rgba(40,255,255,.1) !important; border-radius: 10px !important; }
    #dnhd .dncr { flex: 1; min-width: 0; display: flex; flex-wrap: wrap; align-items: center; gap: 2px 4px; font: 800 11px/1.3 system-ui, sans-serif; letter-spacing: .1em; color: #8fb6c0; }
    #dnhd .dncr span { color: #5f7f88; } #dnhd .dncr button { padding: 4px 6px !important; border: 0 !important; background: none !important; color: #bfeaf2 !important; font: 800 11px/1.2 system-ui, sans-serif !important; letter-spacing: .1em; }
    #dnhd .dncr button:last-child { color: #2ff !important; }
    #dnav { width: min(86vw, 400px); } #dnav .dnv { display: none; flex-direction: column; gap: 7px; } #dnav .dnv.on { display: flex; }
    #dnav .dnb { display: none !important; margin: 0; } #dnav .dnb.on { display: flex !important; }
    #dnav .dnt { display: flex; align-items: center; gap: 10px; width: 100%; min-height: 54px; padding: 8px 12px !important; border-radius: 12px !important; text-align: left;
      background: linear-gradient(180deg, rgba(60,220,255,.13), rgba(60,220,255,.05)) !important; border: 1px solid rgba(110,235,255,.38) !important; box-shadow: inset 0 1px 0 rgba(255,255,255,.12); }
    #dnav .dnt b { flex: 1; min-width: 0; display: block; font: 900 14px/1.15 system-ui, sans-serif !important; letter-spacing: .1em; color: #e9fdff !important; }
    #dnav .dnt b small { display: block; margin-top: 3px; font: 600 10px/1.25 system-ui, sans-serif; letter-spacing: .02em; color: #8fb6c0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    #dnav .dnt i { flex: none; font: 800 11px/1 ui-monospace, monospace; font-style: normal; color: #2ff; background: rgba(40,255,255,.1); border: 1px solid rgba(40,255,255,.3); border-radius: 9px; padding: 3px 7px; }
    #dnav .dnt u { flex: none; text-decoration: none; font: 900 18px/1 system-ui; color: #5fd8ea; }
    #dnav .dnt.sm { min-height: 46px; } #dnav .dnt.sm b { font-size: 12px !important; }
    #dnav .dnh { margin: 6px 2px -2px; font: 900 10px/1 system-ui, sans-serif; letter-spacing: .22em; color: #ff6ad5; }
    #dnav .dnq { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
    #dnav .dnq .dnt { min-height: 48px; padding: 6px 9px !important; background: rgba(255,90,210,.07) !important; border-color: rgba(255,120,220,.35) !important; }
    #dnav .dnq .dnt b { font: 800 10.5px/1.2 system-ui, sans-serif !important; letter-spacing: .03em; } #dnav .dnq .dnt .dnc { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    #dnav .dnq .dnt b small { font-size: 9px; letter-spacing: .08em; color: #c58bb5; }
    #dnav .dnb > * { min-height: 40px; } #dnav .dnb > button, #dnav .dnb > [data-p] { padding: 10px 10px !important; font-size: 11.5px !important; }
    #dnav .dnb > .dnpin { box-shadow: inset 3px 0 0 #ff5ad2; } #dnav .dnflash { outline: 2px solid #2ff; outline-offset: 1px; }
    #dnav .dnem { padding: 14px 6px; font: 600 11px system-ui; color: #7d9aa3; text-align: center; }
    #dntoast { position: fixed; left: 50%; top: calc(env(safe-area-inset-top) + 64px); transform: translateX(-50%); z-index: 2147483000; pointer-events: none; padding: 8px 14px; border-radius: 10px;
      font: 900 11px/1 system-ui, sans-serif; letter-spacing: .16em; color: #001b1f; background: #2ff; opacity: 0; transition: opacity .2s; } #dntoast.on { opacity: 1; }
    #perf.pss #dnhd, #perf.pss #dnav .dnv { display: none !important; } #perf.pss #dnav .dnb { display: block !important; }
    #perf.pss #dnav .dnb *:not(.psm):not(.psa):not(.psm *) { display: none !important; } #perf.pss #dnav .dnb .psa { display: block !important; }`;
  document.head.appendChild(st);
  const hd = document.createElement('div'); hd.id = 'dnhd'; hd.innerHTML = '<button class="dnbk" aria-label="back">‹</button><div class="dncr"></div>';
  const root = document.createElement('div'); root.id = 'dnav'; const top = document.createElement('div'); top.className = 'dnv dnl0'; const cv = document.createElement('div'); cv.className = 'dnv dnl1';
  root.append(top, cv); DNAV.root = root; DNAV.top = top; DNAV.cv = cv; DNAV.hd = hd;
  const ps = document.getElementById('psecs'), nh = box.querySelector('#perfnums') ? box.querySelector('#perfnums').previousSibling : ps; box.insertBefore(hd, nh); box.insertBefore(root, nh);   /* pinned / recent / categories first, the NUMBERS block under them */
  box.classList.add('dnon'); for (const [c, h, subs] of DNAV.tree) { const C = dnavCat(c); C.hint = h; for (const s of subs) C.subs.push(s); }
  hd.querySelector('.dnbk').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); dnavGo(DNAV.path.slice(0, -1)); });
  box.addEventListener('pointerdown', e => { if (!e.psTap) return; const row = e.target.closest && e.target.closest('#dnav .dnb > *'); if (row && !e.dnFwd) dnavTouched(row); }, true);
  dnavHold(box); return true; }
function dnavTouched(row) { const k = dnavKey(row); DNAV.recent = [k, ...DNAV.recent.filter(x => x !== k)].slice(0, DNAV.nRecent); dnavSaveLS('jax.dnrecent', DNAV.recent); }
function dnavRowByKey(k) { for (const b of Object.values(DNAV.box)) for (const el of b.children) if (dnavKey(el) === k) return el;
  const [p, stem] = k.split('|'); const b = DNAV.box[p]; if (b) for (const el of b.children) if (stem && dnavStem(el).startsWith(stem)) return el; return null; }
function dnavSweep() { if (!dnavInit()) return; let n = 0;
  for (const name of PSEC.names) { const b = PSEC.el[name]; if (!b || !b.children.length) continue; let prev = null;
    for (const el of [...b.children]) { const p = dnavClassify(el, name) || prev || DNAV.fb[name] || 'OTHER/MISC'; prev = p; dnavPut(el, p); n++; } }
  if (n && PSEC.box.classList.contains('on') && !PSEC.box.classList.contains('pss')) dnavShow(); }
function dnavPlaces() { if (DNAV.placesBuilt) return; try { if (!SANDBOXES.length) return; } catch (e) { return; } DNAV.placesBuilt = true;
  const have = new Set(); for (const p of Object.keys(DNAV.box)) if (p.startsWith('PLACES/')) for (const el of DNAV.box[p].children) { const m = (el.textContent || '').match(/\?sb=([\w-]+)/i); if (m) have.add(m[1].toLowerCase()); }
  for (const S of SANDBOXES) { const id = S.q.replace(/^\w+=/, ''); if (have.has(id)) continue; const g = (typeof SBF !== 'undefined' && SBF[S.q] || DNAV.places.find(([, re]) => re.test(id)) || ['OTHER'])[0];   /* (2389) the DEV list's own folders (10 SBF) */
    const b = document.createElement('button'); b.textContent = S.name + '  ›  ' + S.q; b.title = S.d || '';
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { sfxSet('ui', .5, 1.1, 1.2); } catch (er) {} navGo('./index.html?' + S.q + (S.title ? '' : '&go=1')); });
    b.dataset.dpath = 'PLACES/' + g; dnavPut(b, 'PLACES/' + g); }
  const k = document.createElement('button'); k.textContent = 'BUILDING KIT  ›  kit.html'; k.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); navGo('./kit.html'); }); k.dataset.dpath = 'PLACES/ARCHIVE'; dnavPut(k, 'PLACES/ARCHIVE'); }
const DN_CTL = 'button, select, input, textarea, [data-p]';
function dnavCount(path) { const b = DNAV.box[path]; if (!b) return 0; let n = 0; for (const el of b.children) if (el.matches(DN_CTL) || el.querySelector(DN_CTL)) n++; return n; }
function dnavTile(label, hint, count, f, cls) { const t = document.createElement('button'); t.className = 'dnt' + (cls ? ' ' + cls : ''); t.innerHTML = '<b></b><i></i><u>›</u>'; t.querySelector('b').textContent = label;
  if (hint) { const s = document.createElement('small'); s.textContent = hint; t.querySelector('b').appendChild(s); } t.querySelector('i').textContent = count; if (count === '') t.querySelector('i').remove();
  t.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (!e.psTap && e.isTrusted) return; try { sfxSet('ui', .4, 1.1, 1.2); } catch (er) {} f(); }); return t; }
function dnavQuick(k, kind) { const row = dnavRowByKey(k); if (!row) return null; const plain = row.matches(DN_CTL) && !row.querySelector(DN_CTL);
  const t = dnavTile('', row.dataset.crumb || (row.dataset.dpath || '').replace('/', ' › '), '', () => { if (plain) { for (const type of ['pointerdown', 'pointerup']) { const ev = new PointerEvent(type, { bubbles: true, cancelable: true }); ev.psTap = true; ev.dnFwd = true; row.dispatchEvent(ev); } dnavTouched(row); setTimeout(() => dnavLive(t, row), 60); } else dnavJump(row); });
  t.querySelector('u').textContent = plain ? '' : '›'; t.dataset.dkey = k; t._row = row; t.dataset.kind = kind; dnavLive(t, row); return t; }
function dnavLive(t, row) { const b = t.querySelector('b'); let c = b.querySelector('.dnc'); if (!c) { c = document.createElement('span'); c.className = 'dnc'; b.insertBefore(c, b.firstChild); } const v = (row.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 70); if (c.textContent !== v) c.textContent = v; }
function dnavJump(row) { const [c, s] = (row.dataset.dpath || 'OTHER/MISC').split('/'); dnavGo([c, s]); requestAnimationFrame(() => { row.scrollIntoView({ block: 'center' }); row.classList.add('dnflash'); setTimeout(() => row.classList.remove('dnflash'), 1400); }); }
function dnavGo(path) { DNAV.path = (path || []).slice(0, 2); dnavSaveLS('jax.dnav', DNAV.path); dnavShow(); if (PSEC.box) PSEC.box.scrollTop = 0; }
function dnavShow() { if (!dnavInit()) return; const P = DNAV.path, box = PSEC.box; if (P[0] && !DNAV.cat[P[0]]) P.length = 0; if (P[1] && !DNAV.box[P[0] + '/' + P[1]]) P.length = 1;
  if (P[0] === 'PLACES' || !P.length) dnavPlaces(); box.classList.toggle('dnin', P.length > 0);
  const cr = DNAV.hd.querySelector('.dncr'); cr.textContent = ''; const crumbs = [['DEBUG', []]].concat(P.map((p, i) => [p, P.slice(0, i + 1)]));
  crumbs.forEach(([n, to], i) => { if (i) { const s = document.createElement('span'); s.textContent = '›'; cr.appendChild(s); } const b = document.createElement('button'); b.textContent = n; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); dnavGo(to); }); cr.appendChild(b); });
  DNAV.hd.querySelector('.dnbk').style.visibility = P.length ? 'visible' : 'hidden'; DNAV.hd.style.top = (typeof PSRCH !== 'undefined' && PSRCH.el ? PSRCH.el.offsetHeight - 2 : 0) + 'px';
  for (const b of Object.values(DNAV.box)) b.classList.toggle('on', P.length === 2 && b.dataset.path === P[0] + '/' + P[1]);
  DNAV.top.classList.toggle('on', !P.length); DNAV.cv.classList.toggle('on', P.length === 1);
  if (!P.length) { const T = DNAV.top; T.textContent = '';
    for (const [kind, list] of [['PINNED', DNAV.pins], ['RECENT', DNAV.recent.filter(k => !DNAV.pins.includes(k))]]) { const ts = list.map(k => dnavQuick(k, kind)).filter(Boolean); if (!ts.length) continue;
      const h = document.createElement('div'); h.className = 'dnh'; h.textContent = kind + (kind === 'PINNED' ? '' : '  ·  hold a row to pin it'); T.appendChild(h); const q = document.createElement('div'); q.className = 'dnq'; q.append(...ts); T.appendChild(q); }
    const h = document.createElement('div'); h.className = 'dnh'; h.textContent = 'CATEGORIES'; T.appendChild(h);
    for (const C of Object.values(DNAV.cat)) { const n = C.subs.reduce((a, s) => a + dnavCount(C.name + '/' + s), 0); if (!n) continue; T.appendChild(dnavTile(C.name, C.hint, n, () => dnavGo([C.name]))); } }
  else if (P.length === 1) { const V = DNAV.cv, C = DNAV.cat[P[0]]; V.textContent = ''; for (const s of C.subs) { const n = dnavCount(C.name + '/' + s); if (!n) continue;
      const ex = [...DNAV.box[C.name + '/' + s].children].map(el => dnavStem(el)).filter(x => x && !/^[p#]:?/.test(x.slice(0, 2))).slice(0, 4).join(' · ');
      V.appendChild(dnavTile(s, ex.toLowerCase(), n, () => dnavGo([C.name, s]), 'sm')); }
    if (!V.children.length) { const e = document.createElement('div'); e.className = 'dnem'; e.textContent = 'nothing here yet'; V.appendChild(e); } } }
function dnavToast(t) { let el = document.getElementById('dntoast'); if (!el) { el = document.createElement('div'); el.id = 'dntoast'; document.body.appendChild(el); } el.textContent = t; el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 900); }
function dnavPin(k) { const on = !DNAV.pins.includes(k); DNAV.pins = on ? [k, ...DNAV.pins].slice(0, 12) : DNAV.pins.filter(x => x !== k); dnavSaveLS('jax.dnpins', DNAV.pins);
  const row = dnavRowByKey(k); if (row) row.classList.toggle('dnpin', on); dnavToast(on ? 'PINNED' : 'UNPINNED'); try { navigator.vibrate && navigator.vibrate(18); } catch (e) {} if (!DNAV.path.length) dnavShow(); }
function dnavHold(box) { let H = null; const end = () => { if (H) clearTimeout(H.t); };
  document.addEventListener('pointerdown', e => { end(); H = null; if (!box.contains(e.target)) return; const row = e.target.closest && (e.target.closest('#dnav .dnb > *') || e.target.closest('#dnav .dnq .dnt')); if (!row) return;
    const fire = () => { if (!H || H.fired) return; H.fired = true; dnavPin(row.dataset.dkey || dnavKey(row)); for (const x of box.querySelectorAll('.pspress')) x.classList.remove('pspress'); };
    H = { x: e.clientX, y: e.clientY, id: e.pointerId, fired: false, row, t0: performance.now(), fire }; H.t = setTimeout(fire, DNAV.holdMs); }, true);   /* the timer = feedback while held; the release checks the time too (a busy frame can hold the timer back) */
  document.addEventListener('pointermove', e => { if (H && e.pointerId === H.id && Math.hypot(e.clientX - H.x, e.clientY - H.y) > 10) { end(); H = null; } }, true);
  document.addEventListener('pointerup', e => { if (!H || e.pointerId !== H.id) return; end(); if (!H.fired && performance.now() - H.t0 >= DNAV.holdMs) H.fire(); if (H.fired) { e.stopImmediatePropagation(); e.preventDefault(); for (const x of box.querySelectorAll('.pspress')) x.classList.remove('pspress'); } H = null; }, true);
  box.addEventListener('scroll', () => { end(); H = null; }, { capture: true, passive: true }); document.addEventListener('pointercancel', () => { end(); H = null; }, true); }
setInterval(() => { dnavSweep(); if (!DNAV.root) return; const on = PSEC.box.classList.contains('on'); if (on && !DNAV.wasOn) dnavShow(); DNAV.wasOn = on;
  if (on && !DNAV.path.length) for (const t of DNAV.top.querySelectorAll('.dnq .dnt')) if (t._row) dnavLive(t, t._row); }, 400);
setTimeout(() => { if (window.JAX) window.JAX.dnav = { go: dnavGo, state: () => ({ path: DNAV.path.slice(), pins: DNAV.pins.slice(), recent: DNAV.recent.slice(), cats: Object.values(DNAV.cat).map(C => [C.name, C.subs.map(s => [s, dnavCount(C.name + '/' + s)])]) }) }; }, 0);
