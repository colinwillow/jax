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
