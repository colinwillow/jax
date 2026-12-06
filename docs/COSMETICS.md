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

## 3. Crates, the shop, the season pass (NEW PLAN, Dec 5 2026, waiting for Colin's OK: nothing is built until he approves)

**Previous decision (replaced):** B, blueprints (a crate showed an item, then you paid SCRAP to build it) + the shop + the pass.
Colin dropped it: the "open it, see it, then pay to build it" step is lame; shop-only buying is boring; daily free drops would mean
making new content every day, forever. Builds 981-998 (crates, shop, gifts, accounts) stay; only the crate rules change.

### 3.1 Free crates: you get the item, straight away
- Crates are still EARNED FREE by playing (3.5). Opening one gives the ITEM DIRECTLY. No blueprint, no build step, no SCRAP cost.
- The opening stays: it shakes, glows its rarity colour, bursts, and the item card pops up over the hero, worn if you tap SEE IT ON HER.
- Odds are shown for every series, exactly, and they are the real odds (one table drives both the roll and the screen).
- Duplicates turn into SCRAP, so bad luck always moves you toward something you pick in the shop.

### 3.2 The paid crate: honest rules
A PAID crate is bought with CREDITS (real money, through Apple / Google in-app purchase only). These rules are hard, not settings:
- **Cosmetic only, account-bound.** No trading, no selling, no cash-out, ever. Nothing from a crate has money value outside the game.
- **Exact odds shown before you buy,** on the crate itself, not behind a link.
- **Duplicate protection:** a paid crate never gives something you already own until you own every item of that rarity in the series.
- **Pity counter:** an Exotic or better is guaranteed by the 30th paid crate. The counter is on screen ("Exotic in 12 or fewer") and resets when you get one.
- **No dark patterns:** no fake near-misses (the reel never "almost" stops on a better item), no per-player odds tuning (everyone has the
  same odds, always), no countdown timers or "last chance" pressure on crates, and the real-money price is shown next to every CREDITS price.
- **Minors:** paid crates are OFF for under-18s, or behind parental consent; a monthly spend cap on paid crates for everyone (e.g. $50 a month,
  lower if they choose). The cap is checked on the server.
- **Regions:** paid crates are OFF in Belgium (paid loot boxes are banned there). A server-side list can switch them off in any other region later.
- **No chargeback account locks.** A disputed payment removes what it bought; it never locks the player out of the game or their other items.

### 3.3 Currency
- **SCRAP** (earned, server-only): from duplicates and play rewards. Spent in the shop on exact items.
- **CREDITS** (real money, in-app purchase only, later): paid crates, shop items, the paid pass. Always shown with the real-money price beside it.
- **VOLTS** stay the in-run coins; later they convert to SCRAP at a capped daily rate on the server.

### 3.4 The item shop (as designed)
- Exact items, shown on the hero before you buy. 2 FEATURED (new each Monday) + 4 DAILY (new each day), the same for everyone.
- Prices in SCRAP now (built: build 983), CREDITS later. Owned items show OWNED.

### 3.5 Earning crates (as built)
- First play of the day; every 10 minutes actually playing (max 4 a day); boss kills (later); co-op milestones (docs/COOP.md section 3).
  The server checks cooldowns and daily caps.

### 3.6 The season pass (as designed)
- 10-week seasons, 50 tiers, a free track and a paid track (about 950 CREDITS), PASS XP from play, weekly challenges and co-op challenges.
  Each season brings a new crate series.

### 3.7 Content multipliers (so Colin isn't modelling every day) -- BUILD THIS FIRST
- **VARIANTS:** every base item comes in about 10 finishes: painted colours (crimson, cobalt, lime, gold), CHROME, NEON, HOLO, TOXIC, VOID.
  Each finish is its own collectible (e.g. TOP HAT · CHROME). The FX skins are made from numbers (palette, shape, speed), so a new palette or
  shape is a new item without new art. Rarer finishes sit at higher rarities.
- **Rare MODIFIERS** on a drop, never changing balance: a stat tag that counts something ("SLIDER · 214 slide kills"), a GLOW tier, an ANIMATED version.
- **SEASONAL SERIES:** each season has its own crate series. It retires when the season ends and comes back later.
- **Target:** about 6-10 new base items a season. Variants and modifiers fill the drop pools around them.

### 3.8 The legal background (short)
- **FTC v. Epic** (the Fortnite case) was about dark patterns and children's privacy, not about loot boxes as such. Hence the no-dark-patterns
  and no-chargeback-lock rules above.
- **Belgium bans paid loot boxes.** Hence the region switch.
- **Apple and Google require the odds** to be shown for paid random items.
- Gambling laws usually need three things: **pay + chance + a prize of value**. "Value" means it can be cashed out or traded. Account-bound,
  no trading, no cash-out is the line we stay behind.
- **Check with a games lawyer before real money goes live.**

### 3.9 Build order once Colin approves
1. **VARIANTS system** (finishes + parametric FX skins + modifiers in the cosmetics table and the locker).
2. **DIRECT-DROP crates:** drop the build step; any unbuilt blueprints a player holds become owned items.
3. **The PAID crate** with duplicate protection, pity counter, spend caps, the age gate and the region switch (in-app purchase lands with the iOS app).
4. **Shop and pass tweaks** for CREDITS.

## 4. Build order (one small build each)
Starting OFFLINE, no accounts, so the game side is proven first.
1. COSMETICS TABLE + FX SLOTS: the item table, and the slide / melee trail / jetpack / jet feet / grind effects read from a slot.
   Two styles per slot to prove it. Loadout saved in local storage.
2. ACCESSORIES ON ATTACH POINTS: one hat, one cape, one pair of boots on the attach points. Shown online too.
3. MELEE SKINS + HIT STYLES: one skin, one alternate swing, same damage (checked).
4. THE LOCKER: the screen, the preview, the demo loops, portrait + landscape. Still local storage.
5. ACCOUNTS: Supabase guest sign-in, profile, inventory and loadout tables with row-level security; local loadout syncs up. (Needs Colin's project.)
6. LINKING: email, Apple, Google.
7. CRATES (built as blueprints, build 981; being replaced by direct drops, step 11). 8. THE ITEM SHOP (built, build 983). GIFTS (built, build 988).

THE NEW PLAN (Colin approved Dec 6 2026, section 3), one build each:
10. VARIANTS: 9 finishes per base item (crimson, cobalt, lime, gold, chrome, neon, holo, toxic, void), parametric FX palettes, modifiers
    (stat tag / glow tier / animated), the locker's finish row. (BUILT, build 1003.)
11. DIRECT-DROP CRATES: a crate gives the item; the build step goes; unbuilt blueprints become owned items.
12. THE PAID CRATE: CREDITS via Apple / Google in-app purchase (lands with the iOS app), duplicate protection, the pity counter (Exotic+ by 30),
    the monthly spend cap ($50 default), the age gate, the region switch (Belgium off), no chargeback locks.
13. SHOP + SEASON PASS for CREDITS: tiers, free + paid track, PASS XP, weekly challenges incl. co-op ones.
