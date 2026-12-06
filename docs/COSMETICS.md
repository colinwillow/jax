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
- A free drop comes with every **LEVEL-UP** (3.6: points -> XP -> levels), the way Rocket League gives a drop per level.
- Opening one gives the **ITEM DIRECTLY**: no build step, no cost. It can roll **every rarity, Black Market included**, at small published
  odds (3.10): a rare free win is real and lands in your inventory at once.
- The opening is the show: build-up, rarity reveal, she wears it on the title stage (the cinematic, step 12).
- Exact odds on every series, the real ones (one table drives both the roll and the screen).
- Duplicates turn into SCRAP, so bad luck always moves you toward something you pick in the shop.

### 3.2 Blueprints: the premium tier only
- Blueprints cover the **premium tier**: **Exotic and Black Market** items, the **special finishes** (HOLO, VOID, and any animated /
  glow-3 modifier), and later **full heroes or outfits**. They drop FREE, separately from the level-up drop: a small chance after a
  match / run (3.6), plus events. (Reconciling Colin's two notes: the level-up drop gives the item at any rarity, 3.10 point 1; the
  blueprint is the extra premium route, 3.10 point 4.)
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

### 3.6 Earning drops: POINTS -> XP -> LEVELS -> DROPS (Colin, Dec 6 2026, Rocket League-style; replaces "a crate every 10 minutes")
**1. POINTS in play.** Doing something cool scores points, each event with its own value, and a floating callout like Rocket League's
"SAVE +50" (big, short, stacked if several land at once). All values live in ONE table, `SCORE_EVENTS` (id, name, value, cap per run),
so tuning is one place. **One event bus:** every score event is a window `cy:score` CustomEvent, detail `{ id, mode, t, ... }`
(ROBUGS already fires robugs_start / robugs_round_reached / robugs_kill / robugs_wave_cleared / robugs_run_over / robugs_card / coop_revive, builds 1007-1009,
table in docs/COOP.md); the scorer listens there and looks the id up in SCORE_EVENTS. First set (values to tune):

| id | callout | value |
|---|---|---|
| `wallrun_slam` | WALL RUN SLAM (a wall run off into a mega slam) | +150 |
| `slam_multi3` | TRIPLE SLAM (3+ enemies with one slam) | +200 (+50 per extra) |
| `combo10` / `combo20` | COMBO x10 / COMBO x20 (the existing COMBO counter) | +100 / +250 |
| `grind` | GRIND (per 2 s on a rail) | +10 |
| `grind_kill` | RAIL GUNNER (shooting an enemy while grinding) | +75 |
| `trick` | the existing trick / combo moments (flip, fall roll, air chop...) | +25-75 |
| `hive_kill` / `core_kill` | HIVE DOWN / CORE DOWN | +300 / +500 |
| `beacon_arm` | BEACON ARMED | +150 |
| `revive` | REVIVE (co-op) | +100 |
| `flag_cap` | FLAG CAPTURED (online modes) | +300 |
| `match_win` | VICTORY | +500 |

**2. XP** = the run's or match's points, + a WIN bonus, + a small time-played floor (so a rough match still moves the bar).
XP fills a LEVEL bar; each level needs a little more XP than the last, flattening out (no wall).

**3. Each LEVEL-UP grants a DROP:** an item with a rarity roll that shifts up slightly with level (published odds, see 3.10).
After a match there is also a small chance of a premium BLUEPRINT (3.2). MILESTONE levels (every 5 / every 10) give a guaranteed
better drop (Very Rare+ / Import+).

**4. How Rocket League does it, and where we differ.** RL (since its 2018 progression update): XP comes only from ONLINE matches,
based on match completion, match time and win/loss (fan-wiki numbers: about 180 XP a minute played, +100 a win, +50 MVP, a big
bonus for the first wins each day/week); every LEVEL-UP gives a random item of Uncommon or better (replacing the old random
after-match drops); blueprints drop separately after matches; challenges and the pass give more. RL does NOT turn in-match actions
(its "SAVE +50" points) into XP directly: the points decide the MVP / score, the XP is mostly time and result. Where we differ:
- our XP IS the points (Colin wants stylish play to pay), with a time floor so it can't be all-or-nothing;
- solo / story counts too (RL is online-only), under a daily cap;
- the drops are capped per day on the server (3.10), and the points are sanity-checked there (below), because ours are counted on the phone.
RL publishes no exact level-up odds that I could find; we will publish ours.

**5. Story / solo** counts, with a DAILY XP CAP on solo play so it can't be farmed. Online / co-op have their own, higher cap.

**6. CHEATING, honestly.** The points are counted on the phone, so a modified client could claim anything. The server
therefore never trusts the number, only bounds it:
- a per-run MAXIMUM (by mode and run length: no run can claim more than a heavy honest player's best);
- RATE LIMITS (XP per minute of run time, runs per hour; the run's start is stamped by the server, so the length is known);
- a DAILY CAP on XP and, more importantly, on DROPS (3.10), so even a perfect fake buys only an honest heavy player's drops;
- plausibility logging (event mix, values) for spotting outliers later.
This stops farming, not every lie: within the caps a cheater could still level a bit faster. Online / co-op matches can later
cross-check each claim against the host's / relay's view. Leaderboards need more (3.10 point 6).

**7. The SCORE SCREEN** after a run / match: the events tally up line by line with their callouts, the XP bar fills, LEVEL UP
flares, then the drop opens with the crate cinematic (step 12), straight into the equip moment on her.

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

### 3.10 TRUST AND MONEY (Colin approved, Dec 6 2026)
**The principle:** free play keeps the real "ooh, I got something rare" moment (as in Rocket League, whose free level-up drops can
roll up to Black Market), but faked points can't buy extra luck, and money buys certainty, speed and the newest / limited things.
1. **Free level-up drops can roll EVERY rarity,** Black Market included, at small published odds. Rare free wins stay real.
2. **The SERVER rolls every drop.** The phone only reports XP / level progress; it never chooses or rolls an item.
3. **DROPS ARE CAPPED PER DAY** on the server, whatever XP is claimed. A cheater gets at most a heavy honest player's number of
   rolls, at the same odds, so faking points can't buy extra rare chances. XP claims also get 3.6's per-run maximum, rate limits
   and plausibility checks.
4. **MONEY BUYS** (server-verified purchases only, Apple / Google in-app purchase): certainty (exact shop items now), the newest /
   limited featured items, BLUEPRINT builds (premium blueprints can drop free; building them costs CREDITS or a lot of SCRAP), and
   the paid pass track. A SMALL money-only set: the season's headline items, new heroes / outfits, and the pass's paid rewards.
5. **Status / show-off items come only through server-verifiable routes:** competitive rewards (later), events, gift codes,
   limited bundles. Never from a phone-counted score.
6. **LATER: COMPETITIVE LEADERBOARDS** (Colin definitely wants them). The planned path:
   - online matches: the relay cross-checks both clients' reports;
   - solo boards: input + seed REPLAY verification (the server re-runs the run from the player's inputs);
   - an authoritative server sim only if needed;
   - always: plausibility stats, player reports, bans;
   - ranked may start app-only (harder to tamper with than the web).
   Not built now. **What the code should keep in mind:** gameplay logic on a FIXED STEP (not frame-rate dependent), gameplay
   randomness from a SEEDED RNG (not Math.random), inputs recordable, and cosmetics kept out of gameplay state. New gameplay code
   should follow this; the old code gets converted when leaderboards are built.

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
11. DIRECT-DROP CRATES + EARNING (3.6, 3.10): SCORE_EVENTS + callouts, XP, levels, a server-rolled drop per level-up (daily drop cap,
    per-run XP max, rate limits), the score screen. A level-up drop gives the item (any rarity); premium BLUEPRINTS (Exotic, Black Market, HOLO / VOID, animated / glow-3,
    later heroes) drop separately at a small chance, built with CREDITS or a lot of SCRAP; non-premium blueprints players already hold become owned items. (BUILT, build 1013:
    08d_score.js + supabase/schema.sql STEP 11; tunables in the `earn_rules` table, docs/SUPABASE.md.)
12. THE CRATE CINEMATIC + EQUIP MOMENT: build-up, rarity reveal, title-stage camera, her pose with the new item, sound. (BUILT, build 1012, 08c_cine.js;
    her reaction poses still to come.)
13. SHOP + SEASON PASS for CREDITS: tiers, free + paid track, PASS XP, weekly challenges incl. co-op ones. CREDITS land with the iOS app.
14. (LATER / OPTIONAL, server switch OFF) THE PAID CRATE with all of 3.7's rules. We may never turn it on.
