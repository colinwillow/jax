# Supabase (CYANIDE accounts) -- Colin's project "cyanide"

These two values are PUBLIC by design (they ship inside the game client). Safe to commit.
- URL: https://tarsgyqrwssqkiwobapb.supabase.co
- Publishable key: sb_publishable_YSEeqQhRV7cL95KC6BiwNA_lXARCbf5

NEVER commit or ask for the SECRET key (sb_secret_...), the service_role key, or the database password. Server-only work
(crate rolls, granting items) runs in Supabase Edge Functions, where the secret is provided by Supabase itself.
Row-level security must be ON for every table before the client touches it (docs/COSMETICS.md section 1).
Used from build-order step 5 of docs/COSMETICS.md. Still to do in the dashboard at that step: Authentication > Sign In / Providers > allow anonymous sign-ins.

## Step 5: run the schema once (Colin)
1. Open the "cyanide" project at supabase.com.
2. Left sidebar: **SQL Editor** (the `>_` icon). Click **+ New query** (or "New SQL snippet").
3. Open `supabase/schema.sql` from the repo (on GitHub: the file, then the **Raw** button), select all, copy, and paste it into the editor.
4. Click **Run** (bottom right, or Ctrl / Cmd + Enter). If it asks to confirm a "destructive operation", that's the `drop policy if exists` lines; click **Run this query**.
5. Success: the results panel shows one row, `CYANIDE schema ready: 24 items`. Left sidebar **Table Editor** now lists items, profiles, inventory, loadout, crates_owned, drops_log, each with RLS enabled.
6. Safe to run again later (it refreshes the item list). Nothing in it is secret.

What the game does with it (build 967, src/03f_account.js): a few seconds after launch it signs in as an anonymous guest in the background
(Authentication > Users shows them, marked anonymous), reads the profile / inventory / loadout, and keeps the loadout synced. Offline it just
plays on the local copy. Perf panel ONLINE: ACCOUNT shows GUEST-XXXX · synced, or OFFLINE (why).

## Step 7: run the schema AGAIN (Colin) -- blueprints
`supabase/schema.sql` now also holds the blueprint economy (build 981). Run the whole file again, the same way as step 5
(SQL Editor > + New query > paste all of supabase/schema.sql > Run). It keeps everything already there and adds:
crate_series, rarity_values, the crate_odds view, blueprints, earn_log, and three server functions: cos_earn (grants an earned crate,
with cooldowns + daily caps), cos_open (rolls a blueprint by the published odds, duplicates turn into SCRAP), cos_build (spends SCRAP).
Success: one row, `CYANIDE schema ready: 24 items, 2 crate series`. No Edge Function to deploy: the rolls run inside the database,
one transaction each, as the signed-in player. Nothing secret in the file.

## Step 8: run the schema AGAIN (Colin) -- the item shop
Same as before: SQL Editor > + New query > paste the whole of `supabase/schema.sql` > Run. It keeps everything and adds the shop
(a `shop_log` table, a `shop_credits` price column, and two server functions: `cos_shop` = today's rotation, `cos_buy` = buy an item on sale
with SCRAP). The rotation is worked out from the date on the server (4 daily, new at 00:00 UTC; 2 featured, new Monday 00:00 UTC), so there's
no scheduler to set up. Success: one row, `CYANIDE schema ready: 24 items, 2 crate series, shop: 4 daily + 2 featured`.

## Build 988: run the schema AGAIN (Colin) -- player tags, gift codes, gifts, not-for-sale items
Same as before: SQL Editor > + New query > paste the whole of `supabase/schema.sql` > Run.
Success: one row, `CYANIDE schema ready: 25 items (1 not for sale), 2 crate series, shop: 4 daily + 2 featured, gifts ready`.
Every existing player gets a tag the moment it runs.

## Giving items to yourself and friends
Everything below is done in Supabase's **Table Editor** (left sidebar, the grid icon). Players can never read or write these tables.

### Make a GIFT CODE (anyone who types it gets the items)
1. Table Editor > **codes** > **Insert** > **Insert row**.
2. Fill in:
   - **code**: the word people type, e.g. `FOUNDERS2026`. Case doesn't matter, it's stored in capitals.
   - **item_ids**: the item ids in curly brackets, comma-separated, e.g. `{cape_founder}` or `{cape_founder,hat_top}`.
     The ids are in `src/03e_cosmetic.js` (COS.items), also in the **items** table.
   - **scrap**: optional SCRAP to give as well (0 = none).
   - **max_uses**: how many people can use it in total. Leave empty for unlimited, or 1 for a one-person code.
   - **expires_at**: optional end date; leave empty for never.
   - **active**: leave ticked. Untick it to switch the code off.
   - **note**: optional, shown on the GIFT card (e.g. `thanks for testing!`).
3. **Save**. Players type it in the game: LOCKER > SHOP > "GOT A CODE?" > REDEEM.
Rules (the server checks them): one use per player per code, the max_uses and expires_at limits, and 10 wrong tries an hour per player.

### GIFT straight to one player (by their tag)
1. The player opens LOCKER: their tag is at the top (e.g. `CYN-4K7Q`), with a COPY button so they can send it to you.
2. Table Editor > **gifts** > **Insert row**:
   - **tag**: their tag, e.g. `CYN-4K7Q` (case doesn't matter).
   - **item_ids**: e.g. `{cape_founder}`.
   - **scrap**: optional.
   - **note**: what their toast says, e.g. `GIFT FROM COLIN`. Leave it empty and it says GIFT FROM COLIN anyway.
3. **Save**. It lands on their next sync (opening the game, or within a few seconds while playing). Each gift lands once (claimed_at fills in).

### Make an item NOT FOR SALE (exclusive: codes and gifts only)
Table Editor > **items** > find the row > tick **not_for_sale** > Save. It drops out of the shop rotation and out of every crate's pool
(and out of the odds shown to players). Untick it to put it back. The test item is **cape_founder** (FOUNDER CAPE, a gold-lined cape).
New items have to be added in the game's code too (COS.items) so the game knows how to draw them; ask for one and it'll come with its row.

## If the game says ACCOUNT: 422 ... in the locker (or the perf panel's ACCOUNT line)
The game now shows the server's reason in plain words, with where to fix it:
- `guest sign-in is OFF`: Authentication > Sign In / Providers > **Allow anonymous sign-ins** ON, then **Save** at the bottom of that section.
- `new sign-ups are OFF`: same page, **Allow new users to sign up** ON, then Save.
- `captcha is ON`: Authentication > Attack Protection > turn the captcha off (the game doesn't do captcha yet).
- `429 too many sign-ins`: wait a few minutes (Supabase limits new guests per network per hour).

## Step 6: account linking (build 998) -- what must be ON for it to work
The game asks Supabase which sign-ins are on (Email / Google / Apple) and only shows those buttons, so APPLE appears by itself the moment it's
enabled (perf panel ONLINE: APPLE SIGN-IN BUTTON ALWAYS forces it, for testing). Check these once:
1. **Authentication > Sign In / Providers > Allow manual linking: ON.** Without it, CONTINUE WITH GOOGLE / APPLE on a guest fails
   (the game then says "linking is OFF ...").
2. **Authentication > URL Configuration**: Site URL `https://cyanide-game.pages.dev`; Redirect URLs include `https://cyanide-game.pages.dev/**`.
   This is where email links and Google / Apple send players back. If a link opens the wrong page, this is why.
3. **Email**: provider ON, "Confirm email" ON. Supabase's built-in mailer is slow and capped (a few an hour); custom SMTP before launch.
4. **Google Cloud > OAuth consent screen**: while it says "Testing", only the test users listed there can use Google. Add yourself + testers,
   or press PUBLISH APP for everyone.
5. Apple, when ready: the provider ON with the Services ID + secret (see the earlier Apple steps). No game change needed.
How it works for players: LOCKER > SAVE (next to the tag) > CONTINUE WITH GOOGLE, or type an email > SAVE > tap the link in the email.
The guest keeps everything (same player). ALREADY SAVED ON ANOTHER DEVICE? SIGN IN brings an existing account onto a new phone (that phone's
guest is left behind, the panel warns first). Saved players see ✓ SAVED, and the panel has SIGN OUT.

## Apple sign-in: ON (Dec 5 2026) -- the secret EXPIRES around JUNE 2027
- Supabase Apple provider: Client ID = the Services ID `com.cyanidegame.web` (the app's App ID is `com.cyanidegame.game`); return URL = the
  Supabase callback. The game needs no change: its Apple button appears by itself because Supabase now reports Apple as on.
- The **Secret Key** in Supabase is a signed token Apple only accepts for at most 6 months. Colin made it offline on Dec 5 2026, so it
  **stops working around early June 2027**. Then Sign in with Apple fails ("invalid_client") until it's regenerated.
- **To regenerate** (put a reminder in the calendar for late May 2027): make a new token from the same four things: the **Team ID**,
  the Sign in with Apple **Key ID**, that key's **.p8 file**, and the **Services ID** (`com.cyanidegame.web`). Supabase's "Login with Apple"
  guide has a generator. Then Authentication > Sign In / Providers > Apple > paste it into Secret Key > Save. Nothing else changes.
- Keep the .p8 file somewhere safe and private (a password manager). Apple lets you download it only once; losing it means making a new
  key in the Apple Developer site (Keys > +) and using its new Key ID. Never put the .p8 or the token in this repo.
- Apple may hand the game a private relay address ("Hide My Email", ending in privaterelay.appleid.com) instead of the real email; that's normal.

## Build 1003: run the schema AGAIN (Colin) -- VARIANTS (finishes + modifiers)
Same as before: SQL Editor > + New query > paste the whole of `supabase/schema.sql` > Run.
Success: one row, `CYANIDE schema ready: 106 items (81 finishes, 1 not for sale), 2 crate series, shop: 4 daily + 2 featured, gifts ready`.
(If you skipped the 988 run, this one covers it too: that's what the phone's "column profiles.tag does not exist" meant.)
- A finish is its own item id: `base:finish`, e.g. `hat_top:chrome`, `cape_neon:holo`, `slide_stock:gold`. Finishes: crimson, cobalt, lime, gold,
  chrome, neon, holo, toxic, void. Give them by codes / gifts exactly like other items: item_ids `{hat_top:holo}`.
- MODIFIERS: codes and gifts now have a **mods** column, applied to every item they give: `{anim}` (animated), `{glow1}` / `{glow2}` / `{glow3}`
  (brighter glow tiers), `{stat}` (a tag counting KOs while it's worn). Combine them: `{anim,glow2,stat}`. Never balance.

## Build 1013: run the schema AGAIN (Colin) -- EARNING (points -> XP -> levels -> drops)
Same as before: SQL Editor > + New query > paste the whole of `supabase/schema.sql` > Run.
Success: one row ending `... gifts ready, earning ready (levels: 0 players)`.
Until it is run, the game still works; after a run the score screen just says the server didn't answer, and crates open the old way.
What it adds (docs/COSMETICS.md 3.6 + 3.10):
- `player_xp` (XP, level, banked drops) and `runs` (each run's server-stamped start, what the phone claimed, what was granted, its event tally).
  Both read-only to players, row-level security on.
- `cos_run_start` / `cos_run_end`: the server BOUNDS the phone's points: at most `xp_per_min` x the run's minutes, `run_max` per run, and a
  daily cap (`day_solo` / `day_online`). Each level-up pays a crate, at most `drops_day` a day; the rest are BANKED and pay out on later days.
  Every 5th level's crate is VERY RARE or better, every 10th IMPORT or better. A premium BLUEPRINT (exotic / black market / holo / void) can
  drop after a 2+ minute run (`bp_chance`, max 1 a day).
- Crates now give the ITEM directly (any rarity, by the published odds, nudged up 1 % a level on Very Rare+, max +50 %). Blueprints players
  already hold that are NOT premium become owned items (safe to re-run). Premium blueprints build for 4 x the rarity's SCRAP cost.
- The 10-minute crate is gone (levels replace it); the daily first-play crate stays.
- **Tuning without code:** Table Editor > `earn_rules` (one row): `xp_per_min`, `run_max`, `day_solo`, `day_online`, `win_bonus`,
  `floor_per_min`, `floor_max`, `drops_day`, `runs_hour`, `bp_chance`, and the level curve `lvl_base` + `lvl_step` x (level - 1), up to `lvl_max`.
  (The game's score screen draws the XP bar with the default curve; if you change the curve, tell us and we update the display.)
