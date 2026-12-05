# COSMETICS -- accounts, the locker, crates (Colin, Dec 5 2026)

Status: step 1 BUILT (build 959, src/03e_cosmetic.js: the table + the five FX slots, local storage, perf panel > COSMETICS). Step 2 BUILT (build 963, src/07d_cosacc.js: TOP HAT, NEON CAPE (live verlet cloth), MAG BOOTS on the attach sockets; the loadout goes online). Step 3 BUILT (build 964: the SLEDGEHAMMER melee skin + the BRAWLER hit style, same power, checked). Step 4 BUILT (build 965, src/08b_locker.js: PLAY > LOCKER, the title hero as the turntable preview, slot tabs, item tiles, live preview + FX demo loops, EQUIP, portrait + landscape). Step 5 BUILT (build 967: guest sign-in + profile / inventory / loadout sync, src/03f_account.js; tables + RLS in supabase/schema.sql, run steps in docs/SUPABASE.md). Step 6 BUILT (build 998: SAVE YOUR STUFF -- link the guest to Email / Google (Apple appears when enabled), SIGN IN on another device, sign out; Colin's checklist in docs/SUPABASE.md). Step 7 BUILT (build 981: blueprints -- earned crates, server rolls in Postgres functions, the CRATES tab + opening scene, building with SCRAP, owned-only items). Step 8 BUILT (build 983: the ITEM SHOP -- server rotation cos_shop, 2 featured + 4 daily, buy with SCRAP via cos_buy, the SHOP tab; CREDITS / in-app purchase later). GIFTS BUILT (build 988: player tags CYN-XXXX, gift codes (cos_redeem, rate-limited), direct gifts by tag (cos_claim_gifts), NOT FOR SALE items; Colin's steps in docs/SUPABASE.md). The crate model is still Colin's call.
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

## 3. Crates, blueprints, the shop, the season pass (DECIDED: Colin, Dec 5 2026)
Colin chose **B: BLUEPRINTS**, plus a rotating **ITEM SHOP**, plus a **SEASON PASS**.
The rule: **real money never buys a random roll.** Crates are free, earned by playing. Money buys exact things you can see.

### 3.1 Crates and blueprints
- CRATES are earned free from play (3.4). Each crate belongs to a SERIES (Neon, Toxic, ...); a series has its own item pool. New series = new content.
- Opening a crate gives a **BLUEPRINT**: it shows exactly which item it is. Building it costs SCRAP (3.2). Nothing is spent to open.
- RARITIES and their colours: Rare (blue), Very Rare (purple), Import (pink), Exotic (gold), Black Market (red). Stock items are free for everyone.
- ODDS ARE SHOWN for every series, exactly, and they are the real odds: base weights Rare 55, Very Rare 28, Import 12, Exotic 4, Black Market 1,
  normalised over the rarities that series actually holds (a series with only Rares shows Rare 100%). The odds screen and the roll read the same table.
- THE OPEN: the crate shakes, glows the rarity's colour, bursts, and the blueprint card pops up over the hero. Short.
- DUPLICATES: a blueprint for something you already own (or already hold a blueprint for) turns straight into SCRAP.
- ROLLS ARE SERVER-SIDE: the phone asks "open crate 42"; the server locks that crate, rolls, writes the blueprint and the log in one transaction,
  and answers what it was. Built as Postgres functions inside Supabase (one transaction each, odds in a table), so a hacked phone can't pick its drop.

### 3.2 Currency
- **SCRAP** is the account currency (profiles.scrap). Only the server changes it: duplicates, earned rewards, the season pass, shop purchases.
- **VOLTS** stay the in-run coins (the HUD). They're counted on the phone, so they can't be trusted directly: at the end of a session VOLTS can
  convert to SCRAP through the server at a capped daily rate (later build).
- **Build cost** (SCRAP) by rarity: Rare 50, Very Rare 120, Import 300, Exotic 700, Black Market 1500. **Duplicate value**: 15 / 40 / 100 / 250 / 500.
- **CREDITS** (later, with real money): the premium currency, bought in fixed packs through Apple / Google in-app purchase only. It buys shop items and
  the paid pass. It never buys a crate, a roll, or SCRAP.

### 3.3 The item shop
- A rotating set of EXACT items, each shown on the hero before you buy. No random anything.
- **Rotation:** a DAILY row of 4 items (changes at 00:00 UTC) and a WEEKLY featured row of 2 (changes Monday 00:00 UTC). Every player sees the same shop
  (a server table written by a scheduled function, so phones can't fake it).
- **Prices (CREDITS):** Rare 300, Very Rare 600, Import 1000, Exotic 1500, Black Market 2000. Some items also offered for SCRAP at 2x their build cost.
- Owned items show as OWNED. Buying is a server function (checks the price and the rotation, then writes inventory).
- Real money only through Apple / Google in-app purchase in the app; a web payment option later. Apple requires in-app purchase for digital items on iOS.

### 3.4 Earning crates and SCRAP from play (server-checked)
- The phone reports a milestone; a server function checks cooldowns and daily caps before granting. Caps keep a hacked phone from farming.
- First play of the day: 1 crate + 50 SCRAP (once a day).
- Every 10 minutes actually playing: 1 crate + 30 SCRAP (cooldown 30 min, max 4 a day).
- Boss kill: 1 crate + 20 SCRAP (cooldown 10 min, max 3 a day) (later build: the hook in the boss code).
- CO-OP (docs/COOP.md section 3): first co-op win of the day, wave 10 reached, 3 sectors secured with a friend: each 1 crate, checked for plausibility
  (run length, room code) by the server. Everyone in the room earns their own.

### 3.5 The season pass
- A SEASON lasts **10 weeks**. Each season brings one new crate series and pass items.
- **50 tiers.** One tier = 1,000 PASS XP. A FREE track and a PAID track run side by side; everyone climbs both, only paid-track owners collect its rewards.
- **Free track** (every 5th tier, 10 rewards): crates, SCRAP, one free item at tier 25 and tier 50.
- **Paid track** (every tier): items exclusive to the season (they return later only in the shop), SCRAP, crates, a title or banner; the season's
  marquee item (an Exotic-grade cape or melee skin) at tier 50. Price: about 950 CREDITS, bought once, through in-app purchase. Buying late
  still unlocks every reward for tiers already reached. Pass items never change balance.
- **How PASS XP is earned (server-checked, capped per day):** playing time (100 XP per 10 minutes), WEEKLY CHALLENGES (e.g. "20 slide-tackle kills",
  "grind 500 m", "secure 2 sectors"; 2,000-5,000 XP each, 7 a week), daily first win 500 XP.
- **Co-op bonus:** +10% PASS XP while playing with friends in a room (co-op or versus), and co-op challenges each week
  ("secure 3 sectors with a friend", "survive wave 10 together", "revive a teammate 5 times"). Guests earn on their own account (COOP.md section 3).
- The pass needs accounts (step 5) and the shop's CREDITS (step 8). It's a later build (step 9).

## 4. Build order (one small build each)
Starting OFFLINE, no accounts, so the game side is proven first.
1. COSMETICS TABLE + FX SLOTS: the item table, and the slide / melee trail / jetpack / jet feet / grind effects read from a slot.
   Two styles per slot to prove it. Loadout saved in local storage.
2. ACCESSORIES ON ATTACH POINTS: one hat, one cape, one pair of boots on the attach points. Shown online too.
3. MELEE SKINS + HIT STYLES: one skin, one alternate swing, same damage (checked).
4. THE LOCKER: the screen, the preview, the demo loops, portrait + landscape. Still local storage.
5. ACCOUNTS: Supabase guest sign-in, profile, inventory and loadout tables with row-level security; local loadout syncs up. (Needs Colin's project.)
6. LINKING: email, Apple, Google.
7. CRATES AS BLUEPRINTS: the server roll (Postgres functions), earned crates from play, the opening scene, the odds screen, duplicates to SCRAP, building with SCRAP.
8. THE ITEM SHOP: the daily / weekly rotation (server table + scheduled function), CREDITS, Apple / Google in-app purchase (real money last).
9. THE SEASON PASS: tiers, free + paid track, PASS XP, weekly challenges incl. co-op ones.
