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

## 3. Crates, the shop, the season pass (RL-STYLE MIX, Colin Dec 6 2026: "more or less like Rocket League for now")

**History:** first B, blueprints for everything (build 981); then a direct-drop plan with a paid crate at the centre (approved Dec 6:
pity 30, $50 cap, 9 finishes). Colin's latest call is the Rocket League mix below. Builds 981-1003 (crates, shop, gifts, accounts,
variants) all stay; only the rules for what a crate gives change. The 9 finishes, the pity of 30 and the $50 cap carry over.

Four ways to get things, each with one job:

| Way | What you get | Paid with |
|---|---|---|
| **Free drops** (3.1) | the ITEM, straight away | nothing: earned by playing |
| **Blueprints** (3.2) | premium items only, built when you choose | CREDITS, or a lot of SCRAP |
| **The shop** (3.4) | the EXACT item you pick | SCRAP now, CREDITS later |
| **The season pass** (3.5) | a track of items over 10 weeks | free track + paid track |

### 3.1 Free drops: the item, straight away
- A free drop (a crate) comes **every few matches or chunks of play** (3.6), the way Rocket League hands out drops after matches.
- Opening one gives the **ITEM DIRECTLY**: no build step, no cost. Commons up to Import, and most finishes, land in your inventory at once.
- The opening is the show: build-up, rarity reveal, she wears it on the title stage (the cinematic, step 12).
- Exact odds on every series, the real ones (one table drives both the roll and the screen).
- Duplicates turn into SCRAP, so bad luck always moves you toward something you pick in the shop.

### 3.2 Blueprints: the premium tier only
- Only **premium rolls** come out as a blueprint: **Exotic and Black Market** items, the **special finishes** (HOLO, VOID, and any
  animated / glow-3 modifier), and later **full heroes or outfits**.
- A blueprint shows exactly what it builds, on her, before you build it. Build it with **CREDITS** or with **a lot of SCRAP** (the SCRAP price
  is high on purpose: weeks of play, never impossible). Blueprints never expire and can be built any time.
- So the "open it, then pay" step only ever happens for the jackpot items, and even then it can be paid with play.

### 3.3 Currency
- **SCRAP** (earned, server-only): from duplicates, play rewards and the free pass track. Spent in the shop and on blueprints.
- **CREDITS** (real money, Apple / Google in-app purchase only, lands with the iOS app): blueprints, shop items, the paid pass.
  Always shown with the real-money price beside it.
- **VOLTS** stay the in-run coins; later they convert to SCRAP at a capped daily rate on the server.

### 3.4 The item shop (built, build 983)
- Exact items, shown on the hero before you buy. 2 FEATURED (new each Monday) + 4 DAILY (new each day), the same for everyone.
- Prices in SCRAP now, CREDITS later. Owned items show OWNED.

### 3.5 The season pass (as designed)
- 10-week seasons, 50 tiers, a free track and a paid track (about 950 CREDITS), PASS XP from play, weekly challenges and co-op challenges.
  Each season brings a new drop series.

### 3.6 Earning drops (built; the cadence moves to "every few matches")
- Built now: first play of the day; every 10 minutes actually playing (max 4 a day). Next: one every few matches / runs, boss kills,
  co-op milestones (docs/COOP.md section 3). The server checks cooldowns and daily caps.

### 3.7 The PAID crate: kept in the plan, LATER / OPTIONAL, behind a server switch
Rocket League dropped paid crates in 2019 (they went to blueprints); **we may never turn this on.** It stays designed so the rules are
ready if Colin ever wants it. It is OFF by a server-side switch, and the client shows nothing of it while the switch is off. If it ever goes on,
these rules are hard, not settings:
- **Cosmetic only, account-bound.** No trading, no selling, no cash-out, ever. Nothing from a crate has money value outside the game.
- **Exact odds shown before you buy,** on the crate itself, not behind a link.
- **Duplicate protection:** never something you already own until you own every item of that rarity in the series.
- **Pity counter:** an Exotic or better is guaranteed by the 30th paid crate. The counter is on screen ("Exotic in 12 or fewer") and resets when you get one.
- **No dark patterns:** no fake near-misses, no per-player odds tuning, no countdown timers or "last chance" pressure, and the real-money price
  is shown next to every CREDITS price.
- **Minors:** OFF for under-18s, or behind parental consent; a monthly spend cap for everyone ($50 a month by default, lower if they choose),
  checked on the server.
- **Regions:** OFF in Belgium (paid loot boxes are banned there); a server-side list can switch it off in any other region.
- **No chargeback account locks.** A disputed payment removes what it bought; it never locks the player out of the game or their other items.

### 3.8 Content multipliers (so Colin isn't modelling every day) -- BUILT, build 1003
- **VARIANTS:** every base item comes in 9 finishes (crimson, cobalt, lime, gold, chrome, neon, holo, toxic, void). Each finish is its own
  collectible (e.g. TOP HAT · CHROME). FX skins are made from numbers, so a new palette is a new item without new art. Rarer finishes sit higher.
- **Rare MODIFIERS** on a drop, never changing balance: a stat tag ("SLIDER · 214 slide kills"), a GLOW tier, an ANIMATED version.
- **SEASONAL SERIES:** each season has its own series. It retires when the season ends and comes back later.
- **Target:** about 6-10 new base items a season. Variants and modifiers fill the pools around them.

### 3.9 The legal background (short)
- Free drops have no purchase, so they are not gambling anywhere. Blueprints show exactly what you get before you pay, so they are a purchase,
  not a chance. That is why Rocket League moved to them, and why this mix is the safe default.
- **FTC v. Epic** (the Fortnite case) was about dark patterns and children's privacy. Hence the no-dark-patterns and no-chargeback-lock rules.
- **Belgium bans paid loot boxes;** **Apple and Google require the odds** for paid random items. Both only matter if 3.7 is ever switched on.
- Gambling laws usually need **pay + chance + a prize of value** ("value" = it can be cashed out or traded). Account-bound, no trading,
  no cash-out is the line we stay behind.
- **Check with a games lawyer before real money goes live.**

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

THE RL-STYLE MIX (Colin, Dec 6 2026, section 3), one build each:
10. VARIANTS: 9 finishes per base item (crimson, cobalt, lime, gold, chrome, neon, holo, toxic, void), parametric FX palettes, modifiers
    (stat tag / glow tier / animated), the locker's finish row. (BUILT, build 1003.)
11. DIRECT-DROP CRATES: a free drop gives the item; only PREMIUM rolls (Exotic, Black Market, HOLO / VOID, animated / glow-3) come out as
    blueprints, built with CREDITS or a lot of SCRAP; non-premium blueprints players already hold become owned items. Drops every few matches.
12. THE CRATE CINEMATIC + EQUIP MOMENT: build-up, rarity reveal, title-stage camera, her pose with the new item, sound.
13. SHOP + SEASON PASS for CREDITS: tiers, free + paid track, PASS XP, weekly challenges incl. co-op ones. CREDITS land with the iOS app.
14. (LATER / OPTIONAL, server switch OFF) THE PAID CRATE with all of 3.7's rules. We may never turn it on.
