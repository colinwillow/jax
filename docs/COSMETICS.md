# COSMETICS -- accounts, the locker, crates (Colin, Dec 5 2026)

Status: step 1 BUILT (build 959, src/03e_cosmetic.js: the table + the five FX slots, local storage, perf panel > COSMETICS). Step 2 BUILT (build 963, src/07d_cosacc.js: TOP HAT, NEON CAPE (live verlet cloth), MAG BOOTS on the attach sockets; the loadout goes online). Step 3 BUILT (build 964: the SLEDGEHAMMER melee skin + the BRAWLER hit style, same power, checked). Step 4 BUILT (build 965, src/08b_locker.js: PLAY > LOCKER, the title hero as the turntable preview, slot tabs, item tiles, live preview + FX demo loops, EQUIP, portrait + landscape). Step 5 BUILT (build 967: guest sign-in + profile / inventory / loadout sync, src/03f_account.js; tables + RLS in supabase/schema.sql, run steps in docs/SUPABASE.md). Step 6 (linking email / Apple / Google) waits. The crate model is still Colin's call.
The rule: cosmetics NEVER change balance. Same damage, same speed, same hitboxes. Only the look and the sound change.

## 0. What a cosmetic is
- FX STYLES: the effect for the slide tackle, the melee swing trail, the jetpack trail, the jet feet, and the rail-grind sparks (docs/GRINDS.md).
  Each one is a SLOT. The game asks the slot "what do I draw?" instead of drawing one fixed effect.
- MELEE HIT STYLES: same power, same reach, same timing window, a different motion (an uppercut swing, a spin, an overhead slam).
- MELEE WEAPON SKINS: sledgehammer, extendo sword, mace, nunchucks. Skins only; the hit stays the same (docs/WEAPON_JOINTS.md for how a held thing sits in the hand).
- ACCESSORIES: hats, gas masks, capes, suits, face pieces, big gloves, boots. Each snaps to a standard ATTACH POINT (head, face, back, hands, feet;
  the list lives in docs/ATTACH_POINTS.md, being written by the guns worker).
- Every item is one row in a COSMETICS table: an id, a name, a slot, a rarity, a series (which crate it drops from), and what to draw.
  The DEFAULT look the game has today is just the free "stock" item in every slot.
- Online: the loadout rides along with her pose (src/11_net), so the other phone draws her hat and her jet trail too.

## 1. Accounts (Supabase)
Supabase gives us login, a database, and small server functions in one place, with a free tier.

- GUEST FIRST. The game never waits on a login. On first launch she is signed in silently as an anonymous guest (Supabase anonymous sign-in).
  Everything she earns is saved to that guest account straight away.
- LINK LATER. A "save your stuff" button links the guest to email, Apple, or Google. Same account, nothing lost.
  Note: if the iOS app offers Google sign-in, Apple requires Sign in with Apple too.
- TABLES:
  - `profiles`: one row per player. Name, created date, the soft currency balance.
  - `inventory`: one row per item a player owns (player, item id, when, how they got it).
  - `loadout`: one row per player: which item is in each slot.
  - `crates_owned`: unopened crates.
  - `drops_log`: every crate opened and what came out (for support and for checking the odds are honest).
- ROW-LEVEL SECURITY on every table: a player can READ only their own rows, and can change only their loadout (and only to items they own).
  The client can NEVER write to inventory, currency, or crates. Only server functions do that.
- WHAT COLIN DOES HIMSELF:
  1. Make the Supabase project at supabase.com (free tier is fine to start).
  2. Turn on Anonymous sign-ins, Email, and later Apple and Google, in the Auth settings.
  3. Send us the project URL and the public ANON key. Those two are meant to be public; they go in the client code.
  4. The SERVICE ROLE key is secret. It never goes in the client and never in the repo. It lives only inside Supabase's own function settings.
- Offline still works: the game keeps a local copy of the loadout and plays with it. It syncs when it's back online.

## 2. The locker (customization screen)
- A 3-D preview of the hero in the middle, on a turntable. Drag to spin her. Pinch to zoom on a hat or a boot.
- SLOTS down the side by category: Slide, Melee trail, Jetpack, Jet feet, Grind, Hit style, Weapon skin, Head, Face, Back, Hands, Feet, Suit.
- Tap a slot: a grid of the items for it. Owned items are bright, locked ones are dim with where they drop from.
- PREVIEW LIVE: tapping an FX item plays a short demo loop on the preview (she slides, she jets, the jet feet fire, she grinds a short rail,
  she swings). Tap EQUIP to keep it. Preview works on locked items too, so you see what you're chasing.
- A rarity colour on every tile, and a "new" dot on anything not looked at yet.
- PHONE: portrait = preview on top, slots and grid below. Landscape = preview on the left, grid on the right.
  Turning the phone mid-pick keeps the slot, the item, and the scroll where they were.
- It reuses the character select stage (src/08_select) for the preview, so it's one stage, not two.

## 3. Crates and drops
- SERIES: crates come in series (e.g. "Neon Series", "Toxic Series"). Each series has its own item pool. New series later = new content.
- RARITIES: Common, Rare, Very Rare, Import, Exotic, Black Market (or our own names). Each has a colour.
- ODDS ARE SHOWN: every crate has an "odds" button listing each rarity's chance, exactly. Example: Rare 55%, Very Rare 28%, Import 12%, Exotic 4%, Black Market 1%.
- THE OPEN: the crate spins, glows the colour of the rarity before it opens, then the item pops out on the hero preview. Big moment, short.
- DUPLICATES turn into currency (call it SCRAP, or reuse VOLTS). Currency buys specific items in a shop, so bad luck has an end.
- EARNED CRATES from play: a crate for a level-up, for a boss kill, a weekly challenge, a daily first win. Earned is the main way in.
- ROLLS HAPPEN ON THE SERVER, in a Supabase edge function, never on the phone. The phone asks "open crate 42", the server rolls,
  writes the item, writes the log, and tells the phone what it got. A hacked phone can't pick its own drop.

### Paid crates: Colin's call
Plainly: paying real money for a RANDOM item is a loot box. It is restricted or banned in some places (Belgium bans them; the Netherlands has
gone after them; more countries are looking). Apple and Google require the odds be shown, and on iOS digital items must be bought through Apple's own in-app purchase.
Rocket League itself dropped paid crates in 2019 and moved to blueprints plus an item shop.
Options, pick one:
- A. EARNED-ONLY CRATES + A SHOP. Crates only come from play. Real money buys specific items you can see, or currency. Simplest and safest. (Recommended.)
- B. BLUEPRINTS. Crates drop a blueprint: you see exactly what it is, then pay currency to build it. No money on a random roll.
- C. PAID CRATES with shown odds, switched off by country where they're banned. Most money, most risk, most legal upkeep.

## 4. Build order (one small build each)
Starting OFFLINE, no accounts, so the game side is proven first.
1. COSMETICS TABLE + FX SLOTS: the item table, and the slide / melee trail / jetpack / jet feet / grind effects read from a slot.
   Two styles per slot to prove it. Loadout saved in local storage.
2. ACCESSORIES ON ATTACH POINTS: one hat, one cape, one pair of boots on the attach points. Shown online too.
3. MELEE SKINS + HIT STYLES: one skin, one alternate swing, same damage (checked).
4. THE LOCKER: the screen, the preview, the demo loops, portrait + landscape. Still local storage.
5. ACCOUNTS: Supabase guest sign-in, profile, inventory and loadout tables with row-level security; local loadout syncs up. (Needs Colin's project.)
6. LINKING: email, Apple, Google.
7. CRATES: the edge function that rolls, earned crates from play, the opening scene, the odds screen, duplicates to currency.
8. THE SHOP / STORE: whatever Colin picked in section 3 (real money last, through Apple / Google purchase on the app).
