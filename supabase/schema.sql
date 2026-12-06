-- CYANIDE accounts + cosmetics (docs/COSMETICS.md, build-order step 5). Colin runs this ONCE in the Supabase SQL Editor.
-- Safe to run again (it creates what is missing and refreshes the item catalog). No secrets in here.
--
-- The rules (row-level security is ON for every table):
--   * a player can READ only their own rows (profile, inventory, loadout, crates, drops); everyone can read the item catalog
--   * a player can WRITE only: their profile's name, and their loadout -- and a loadout slot only takes a STOCK item or one they OWN
--   * nobody's client can write inventory, currency (profiles.scrap), crates or drops: only server code (Edge Functions, step 7) does that
-- Guests: the game signs in anonymously (Authentication > Sign In / Providers > Allow anonymous sign-ins = ON); a profile row is made
-- for every new user by the trigger at the bottom.

-- ---------------------------------------------------------------- the ITEM CATALOG (mirrors COS.items in src/03e_cosmetic.js)
create table if not exists public.items (
  id text primary key,
  slot text not null,
  name text not null,
  rarity text not null,          -- stock / common / rare / very rare / import / exotic / black market
  series text,                   -- the crate series it drops from (null = stock)
  created_at timestamptz not null default now()
);
alter table public.items enable row level security;
drop policy if exists "items: anyone reads" on public.items;
create policy "items: anyone reads" on public.items for select to anon, authenticated using (true);
revoke all on table public.items from anon, authenticated;
grant select on table public.items to anon, authenticated;

-- (build 988) NOT FOR SALE: never in the shop rotation or a crate pool; only a gift code or a direct gift gives it
alter table public.items add column if not exists not_for_sale boolean not null default false;
-- (build 1003) VARIANTS: a finish of a base item is its own row ('hat_top:chrome'): base_id + finish
alter table public.items add column if not exists base_id text;
alter table public.items add column if not exists finish text;
insert into public.items (id, slot, name, rarity, series, not_for_sale, base_id, finish) values
  ('slide_stock', 'slide', 'PLASMA', 'stock', null, false, null, null),
  ('slide_ember', 'slide', 'EMBER', 'rare', 'neon', false, null, null),
  ('slide_toxic', 'slide', 'TOXIC', 'rare', 'toxic', false, null, null),
  ('melee_stock', 'melee', 'PLASMA', 'stock', null, false, null, null),
  ('melee_gold', 'melee', 'GOLD', 'rare', 'neon', false, null, null),
  ('melee_toxic', 'melee', 'TOXIC', 'rare', 'toxic', false, null, null),
  ('jetpack_stock', 'jetpack', 'PLASMA', 'stock', null, false, null, null),
  ('jetpack_ember', 'jetpack', 'EMBER', 'rare', 'neon', false, null, null),
  ('jetpack_toxic', 'jetpack', 'TOXIC', 'rare', 'toxic', false, null, null),
  ('jetfeet_stock', 'jetfeet', 'PLASMA', 'stock', null, false, null, null),
  ('jetfeet_ember', 'jetfeet', 'EMBER', 'rare', 'neon', false, null, null),
  ('jetfeet_violet', 'jetfeet', 'VIOLET', 'rare', 'toxic', false, null, null),
  ('grind_stock', 'grind', 'PLASMA', 'stock', null, false, null, null),
  ('grind_ember', 'grind', 'EMBER', 'rare', 'neon', false, null, null),
  ('head_none', 'head', 'NONE', 'stock', null, false, null, null),
  ('hat_top', 'head', 'TOP HAT', 'very rare', 'neon', false, null, null),
  ('back_none', 'back', 'NONE', 'stock', null, false, null, null),
  ('cape_neon', 'back', 'NEON CAPE', 'import', 'neon', false, null, null),
  ('cape_founder', 'back', 'FOUNDER CAPE', 'black market', null, true, null, null),
  ('feet_none', 'feet', 'NONE', 'stock', null, false, null, null),
  ('boots_mag', 'feet', 'MAG BOOTS', 'very rare', 'neon', false, null, null),
  ('weapon_none', 'weapon', 'FISTS / BLADE', 'stock', null, false, null, null),
  ('weapon_sledge', 'weapon', 'SLEDGEHAMMER', 'exotic', 'neon', false, null, null),
  ('hitstyle_none', 'hitstyle', 'ARCADE', 'stock', null, false, null, null),
  ('hitstyle_brawler', 'hitstyle', 'BRAWLER', 'rare', 'neon', false, null, null),
  ('slide_stock:crimson', 'slide', 'PLASMA · CRIMSON', 'rare', 'neon', false, 'slide_stock', 'crimson'),
  ('slide_stock:cobalt', 'slide', 'PLASMA · COBALT', 'rare', 'neon', false, 'slide_stock', 'cobalt'),
  ('slide_stock:lime', 'slide', 'PLASMA · LIME', 'rare', 'neon', false, 'slide_stock', 'lime'),
  ('slide_stock:gold', 'slide', 'PLASMA · GOLD', 'very rare', 'neon', false, 'slide_stock', 'gold'),
  ('slide_stock:chrome', 'slide', 'PLASMA · CHROME', 'very rare', 'neon', false, 'slide_stock', 'chrome'),
  ('slide_stock:neon', 'slide', 'PLASMA · NEON', 'very rare', 'neon', false, 'slide_stock', 'neon'),
  ('slide_stock:holo', 'slide', 'PLASMA · HOLO', 'import', 'neon', false, 'slide_stock', 'holo'),
  ('slide_stock:toxic', 'slide', 'PLASMA · TOXIC', 'very rare', 'neon', false, 'slide_stock', 'toxic'),
  ('slide_stock:void', 'slide', 'PLASMA · VOID', 'import', 'neon', false, 'slide_stock', 'void'),
  ('melee_stock:crimson', 'melee', 'PLASMA · CRIMSON', 'rare', 'neon', false, 'melee_stock', 'crimson'),
  ('melee_stock:cobalt', 'melee', 'PLASMA · COBALT', 'rare', 'neon', false, 'melee_stock', 'cobalt'),
  ('melee_stock:lime', 'melee', 'PLASMA · LIME', 'rare', 'neon', false, 'melee_stock', 'lime'),
  ('melee_stock:gold', 'melee', 'PLASMA · GOLD', 'very rare', 'neon', false, 'melee_stock', 'gold'),
  ('melee_stock:chrome', 'melee', 'PLASMA · CHROME', 'very rare', 'neon', false, 'melee_stock', 'chrome'),
  ('melee_stock:neon', 'melee', 'PLASMA · NEON', 'very rare', 'neon', false, 'melee_stock', 'neon'),
  ('melee_stock:holo', 'melee', 'PLASMA · HOLO', 'import', 'neon', false, 'melee_stock', 'holo'),
  ('melee_stock:toxic', 'melee', 'PLASMA · TOXIC', 'very rare', 'neon', false, 'melee_stock', 'toxic'),
  ('melee_stock:void', 'melee', 'PLASMA · VOID', 'import', 'neon', false, 'melee_stock', 'void'),
  ('jetpack_stock:crimson', 'jetpack', 'PLASMA · CRIMSON', 'rare', 'neon', false, 'jetpack_stock', 'crimson'),
  ('jetpack_stock:cobalt', 'jetpack', 'PLASMA · COBALT', 'rare', 'neon', false, 'jetpack_stock', 'cobalt'),
  ('jetpack_stock:lime', 'jetpack', 'PLASMA · LIME', 'rare', 'neon', false, 'jetpack_stock', 'lime'),
  ('jetpack_stock:gold', 'jetpack', 'PLASMA · GOLD', 'very rare', 'neon', false, 'jetpack_stock', 'gold'),
  ('jetpack_stock:chrome', 'jetpack', 'PLASMA · CHROME', 'very rare', 'neon', false, 'jetpack_stock', 'chrome'),
  ('jetpack_stock:neon', 'jetpack', 'PLASMA · NEON', 'very rare', 'neon', false, 'jetpack_stock', 'neon'),
  ('jetpack_stock:holo', 'jetpack', 'PLASMA · HOLO', 'import', 'neon', false, 'jetpack_stock', 'holo'),
  ('jetpack_stock:toxic', 'jetpack', 'PLASMA · TOXIC', 'very rare', 'neon', false, 'jetpack_stock', 'toxic'),
  ('jetpack_stock:void', 'jetpack', 'PLASMA · VOID', 'import', 'neon', false, 'jetpack_stock', 'void'),
  ('jetfeet_stock:crimson', 'jetfeet', 'PLASMA · CRIMSON', 'rare', 'neon', false, 'jetfeet_stock', 'crimson'),
  ('jetfeet_stock:cobalt', 'jetfeet', 'PLASMA · COBALT', 'rare', 'neon', false, 'jetfeet_stock', 'cobalt'),
  ('jetfeet_stock:lime', 'jetfeet', 'PLASMA · LIME', 'rare', 'neon', false, 'jetfeet_stock', 'lime'),
  ('jetfeet_stock:gold', 'jetfeet', 'PLASMA · GOLD', 'very rare', 'neon', false, 'jetfeet_stock', 'gold'),
  ('jetfeet_stock:chrome', 'jetfeet', 'PLASMA · CHROME', 'very rare', 'neon', false, 'jetfeet_stock', 'chrome'),
  ('jetfeet_stock:neon', 'jetfeet', 'PLASMA · NEON', 'very rare', 'neon', false, 'jetfeet_stock', 'neon'),
  ('jetfeet_stock:holo', 'jetfeet', 'PLASMA · HOLO', 'import', 'neon', false, 'jetfeet_stock', 'holo'),
  ('jetfeet_stock:toxic', 'jetfeet', 'PLASMA · TOXIC', 'very rare', 'neon', false, 'jetfeet_stock', 'toxic'),
  ('jetfeet_stock:void', 'jetfeet', 'PLASMA · VOID', 'import', 'neon', false, 'jetfeet_stock', 'void'),
  ('grind_stock:crimson', 'grind', 'PLASMA · CRIMSON', 'rare', 'neon', false, 'grind_stock', 'crimson'),
  ('grind_stock:cobalt', 'grind', 'PLASMA · COBALT', 'rare', 'neon', false, 'grind_stock', 'cobalt'),
  ('grind_stock:lime', 'grind', 'PLASMA · LIME', 'rare', 'neon', false, 'grind_stock', 'lime'),
  ('grind_stock:gold', 'grind', 'PLASMA · GOLD', 'very rare', 'neon', false, 'grind_stock', 'gold'),
  ('grind_stock:chrome', 'grind', 'PLASMA · CHROME', 'very rare', 'neon', false, 'grind_stock', 'chrome'),
  ('grind_stock:neon', 'grind', 'PLASMA · NEON', 'very rare', 'neon', false, 'grind_stock', 'neon'),
  ('grind_stock:holo', 'grind', 'PLASMA · HOLO', 'import', 'neon', false, 'grind_stock', 'holo'),
  ('grind_stock:toxic', 'grind', 'PLASMA · TOXIC', 'very rare', 'neon', false, 'grind_stock', 'toxic'),
  ('grind_stock:void', 'grind', 'PLASMA · VOID', 'import', 'neon', false, 'grind_stock', 'void'),
  ('hat_top:crimson', 'head', 'TOP HAT · CRIMSON', 'very rare', 'neon', false, 'hat_top', 'crimson'),
  ('hat_top:cobalt', 'head', 'TOP HAT · COBALT', 'very rare', 'neon', false, 'hat_top', 'cobalt'),
  ('hat_top:lime', 'head', 'TOP HAT · LIME', 'very rare', 'neon', false, 'hat_top', 'lime'),
  ('hat_top:gold', 'head', 'TOP HAT · GOLD', 'import', 'neon', false, 'hat_top', 'gold'),
  ('hat_top:chrome', 'head', 'TOP HAT · CHROME', 'import', 'neon', false, 'hat_top', 'chrome'),
  ('hat_top:neon', 'head', 'TOP HAT · NEON', 'import', 'neon', false, 'hat_top', 'neon'),
  ('hat_top:holo', 'head', 'TOP HAT · HOLO', 'exotic', 'neon', false, 'hat_top', 'holo'),
  ('hat_top:toxic', 'head', 'TOP HAT · TOXIC', 'import', 'neon', false, 'hat_top', 'toxic'),
  ('hat_top:void', 'head', 'TOP HAT · VOID', 'exotic', 'neon', false, 'hat_top', 'void'),
  ('cape_neon:crimson', 'back', 'NEON CAPE · CRIMSON', 'import', 'neon', false, 'cape_neon', 'crimson'),
  ('cape_neon:cobalt', 'back', 'NEON CAPE · COBALT', 'import', 'neon', false, 'cape_neon', 'cobalt'),
  ('cape_neon:lime', 'back', 'NEON CAPE · LIME', 'import', 'neon', false, 'cape_neon', 'lime'),
  ('cape_neon:gold', 'back', 'NEON CAPE · GOLD', 'exotic', 'neon', false, 'cape_neon', 'gold'),
  ('cape_neon:chrome', 'back', 'NEON CAPE · CHROME', 'exotic', 'neon', false, 'cape_neon', 'chrome'),
  ('cape_neon:neon', 'back', 'NEON CAPE · NEON', 'exotic', 'neon', false, 'cape_neon', 'neon'),
  ('cape_neon:holo', 'back', 'NEON CAPE · HOLO', 'black market', 'neon', false, 'cape_neon', 'holo'),
  ('cape_neon:toxic', 'back', 'NEON CAPE · TOXIC', 'exotic', 'neon', false, 'cape_neon', 'toxic'),
  ('cape_neon:void', 'back', 'NEON CAPE · VOID', 'black market', 'neon', false, 'cape_neon', 'void'),
  ('boots_mag:crimson', 'feet', 'MAG BOOTS · CRIMSON', 'very rare', 'neon', false, 'boots_mag', 'crimson'),
  ('boots_mag:cobalt', 'feet', 'MAG BOOTS · COBALT', 'very rare', 'neon', false, 'boots_mag', 'cobalt'),
  ('boots_mag:lime', 'feet', 'MAG BOOTS · LIME', 'very rare', 'neon', false, 'boots_mag', 'lime'),
  ('boots_mag:gold', 'feet', 'MAG BOOTS · GOLD', 'import', 'neon', false, 'boots_mag', 'gold'),
  ('boots_mag:chrome', 'feet', 'MAG BOOTS · CHROME', 'import', 'neon', false, 'boots_mag', 'chrome'),
  ('boots_mag:neon', 'feet', 'MAG BOOTS · NEON', 'import', 'neon', false, 'boots_mag', 'neon'),
  ('boots_mag:holo', 'feet', 'MAG BOOTS · HOLO', 'exotic', 'neon', false, 'boots_mag', 'holo'),
  ('boots_mag:toxic', 'feet', 'MAG BOOTS · TOXIC', 'import', 'neon', false, 'boots_mag', 'toxic'),
  ('boots_mag:void', 'feet', 'MAG BOOTS · VOID', 'exotic', 'neon', false, 'boots_mag', 'void'),
  ('weapon_sledge:crimson', 'weapon', 'SLEDGEHAMMER · CRIMSON', 'exotic', 'neon', false, 'weapon_sledge', 'crimson'),
  ('weapon_sledge:cobalt', 'weapon', 'SLEDGEHAMMER · COBALT', 'exotic', 'neon', false, 'weapon_sledge', 'cobalt'),
  ('weapon_sledge:lime', 'weapon', 'SLEDGEHAMMER · LIME', 'exotic', 'neon', false, 'weapon_sledge', 'lime'),
  ('weapon_sledge:gold', 'weapon', 'SLEDGEHAMMER · GOLD', 'black market', 'neon', false, 'weapon_sledge', 'gold'),
  ('weapon_sledge:chrome', 'weapon', 'SLEDGEHAMMER · CHROME', 'black market', 'neon', false, 'weapon_sledge', 'chrome'),
  ('weapon_sledge:neon', 'weapon', 'SLEDGEHAMMER · NEON', 'black market', 'neon', false, 'weapon_sledge', 'neon'),
  ('weapon_sledge:holo', 'weapon', 'SLEDGEHAMMER · HOLO', 'black market', 'neon', false, 'weapon_sledge', 'holo'),
  ('weapon_sledge:toxic', 'weapon', 'SLEDGEHAMMER · TOXIC', 'black market', 'neon', false, 'weapon_sledge', 'toxic'),
  ('weapon_sledge:void', 'weapon', 'SLEDGEHAMMER · VOID', 'black market', 'neon', false, 'weapon_sledge', 'void')
on conflict (id) do update set slot = excluded.slot, name = excluded.name, rarity = excluded.rarity, series = excluded.series, not_for_sale = excluded.not_for_sale, base_id = excluded.base_id, finish = excluded.finish;

-- ---------------------------------------------------------------- shared: updated_at
create or replace function public.touch_updated_at() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end; $$;

-- ---------------------------------------------------------------- PROFILES: one per player
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '' check (char_length(name) <= 24),
  scrap integer not null default 0 check (scrap >= 0),   -- the soft currency (duplicates turn into it, step 7): server-only
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
drop policy if exists "profiles: read own" on public.profiles;
create policy "profiles: read own" on public.profiles for select to authenticated using (id = (select auth.uid()));
drop policy if exists "profiles: rename own" on public.profiles;
create policy "profiles: rename own" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
revoke all on table public.profiles from anon, authenticated;
grant select on table public.profiles to authenticated;
grant update (name) on table public.profiles to authenticated;     -- the NAME only: scrap stays server-side
drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------- INVENTORY: what a player owns (stock items are never listed: everyone has them)
create table if not exists public.inventory (
  user_id uuid not null references auth.users (id) on delete cascade,
  item_id text not null references public.items (id),
  source text not null default 'grant',    -- crate / earned / shop / grant
  acquired_at timestamptz not null default now(),
  primary key (user_id, item_id)
);
alter table public.inventory enable row level security;
-- (build 1003) MODIFIERS on an owned copy: 'stat' (counts KOs while worn), 'glow1' / 'glow2' / 'glow3', 'anim' (animated). Never balance.
alter table public.inventory add column if not exists mods text[] not null default '{}';
drop policy if exists "inventory: read own" on public.inventory;
create policy "inventory: read own" on public.inventory for select to authenticated using (user_id = (select auth.uid()));
revoke all on table public.inventory from anon, authenticated;
grant select on table public.inventory to authenticated;

-- ---------------------------------------------------------------- LOADOUT: one row per slot; only a stock item or an owned one
create table if not exists public.loadout (
  user_id uuid not null references auth.users (id) on delete cascade,
  slot text not null,
  item_id text not null references public.items (id),
  updated_at timestamptz not null default now(),
  primary key (user_id, slot)
);
alter table public.loadout enable row level security;
drop policy if exists "loadout: read own" on public.loadout;
create policy "loadout: read own" on public.loadout for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "loadout: equip own" on public.loadout;
create policy "loadout: equip own" on public.loadout for insert to authenticated with check (
  user_id = (select auth.uid()) and exists (
    select 1 from public.items i where i.id = loadout.item_id and i.slot = loadout.slot
      and (i.rarity = 'stock' or exists (select 1 from public.inventory v where v.user_id = (select auth.uid()) and v.item_id = i.id))));
drop policy if exists "loadout: change own" on public.loadout;
create policy "loadout: change own" on public.loadout for update to authenticated using (user_id = (select auth.uid())) with check (
  user_id = (select auth.uid()) and exists (
    select 1 from public.items i where i.id = loadout.item_id and i.slot = loadout.slot
      and (i.rarity = 'stock' or exists (select 1 from public.inventory v where v.user_id = (select auth.uid()) and v.item_id = i.id))));
drop policy if exists "loadout: clear own" on public.loadout;
create policy "loadout: clear own" on public.loadout for delete to authenticated using (user_id = (select auth.uid()));
revoke all on table public.loadout from anon, authenticated;
grant select, insert, update, delete on table public.loadout to authenticated;
drop trigger if exists loadout_touch on public.loadout;
create trigger loadout_touch before update on public.loadout for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------- CRATES + DROPS (filled by server code in step 7; read-only to players)
create table if not exists public.crates_owned (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  series text not null,
  source text not null default 'earned',
  earned_at timestamptz not null default now(),
  opened_at timestamptz
);
alter table public.crates_owned enable row level security;
drop policy if exists "crates: read own" on public.crates_owned;
create policy "crates: read own" on public.crates_owned for select to authenticated using (user_id = (select auth.uid()));
revoke all on table public.crates_owned from anon, authenticated;
grant select on table public.crates_owned to authenticated;

create table if not exists public.drops_log (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  crate_id bigint references public.crates_owned (id) on delete set null,
  item_id text not null references public.items (id),
  duplicate boolean not null default false,
  scrap_gained integer not null default 0,
  created_at timestamptz not null default now()
);
alter table public.drops_log enable row level security;
drop policy if exists "drops: read own" on public.drops_log;
create policy "drops: read own" on public.drops_log for select to authenticated using (user_id = (select auth.uid()));
revoke all on table public.drops_log from anon, authenticated;
grant select on table public.drops_log to authenticated;

-- ---------------------------------------------------------------- a PROFILE for every new user (guests included)
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, name) values (new.id, 'GUEST-' || upper(substr(replace(new.id::text, '-', ''), 1, 4))) on conflict (id) do nothing;
  return new;
end; $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();
-- users made before this script ran (if any) get their profile now
insert into public.profiles (id, name) select u.id, 'GUEST-' || upper(substr(replace(u.id::text, '-', ''), 1, 4)) from auth.users u on conflict (id) do nothing;

-- ================================================================ STEP 7: BLUEPRINTS (docs/COSMETICS.md section 3)
-- Crates are earned free from play; opening one gives a BLUEPRINT (the exact item); building it costs SCRAP. Real money never buys a roll.
-- Every roll / grant / build is a Postgres function below: one transaction each, run on the server as the signed-in player (auth.uid()).

-- the crate series (a series = an item pool: items.series)
create table if not exists public.crate_series (
  id text primary key,
  name text not null,
  active boolean not null default true,       -- earned crates come from the active series
  created_at timestamptz not null default now()
);
alter table public.crate_series enable row level security;
drop policy if exists "series: anyone reads" on public.crate_series;
create policy "series: anyone reads" on public.crate_series for select to anon, authenticated using (true);
revoke all on table public.crate_series from anon, authenticated;
grant select on table public.crate_series to anon, authenticated;
insert into public.crate_series (id, name) values ('neon', 'NEON SERIES'), ('toxic', 'TOXIC SERIES') on conflict (id) do update set name = excluded.name;

-- per rarity: the odds weight, the build cost and the duplicate value (SCRAP)
create table if not exists public.rarity_values (
  rarity text primary key,
  weight integer not null check (weight > 0),
  build_cost integer not null check (build_cost >= 0),
  dup_scrap integer not null check (dup_scrap >= 0),
  sort integer not null
);
alter table public.rarity_values enable row level security;
drop policy if exists "rarity: anyone reads" on public.rarity_values;
create policy "rarity: anyone reads" on public.rarity_values for select to anon, authenticated using (true);
revoke all on table public.rarity_values from anon, authenticated;
grant select on table public.rarity_values to anon, authenticated;
insert into public.rarity_values (rarity, weight, build_cost, dup_scrap, sort) values
  ('rare', 55, 50, 15, 1), ('very rare', 28, 120, 40, 2), ('import', 12, 300, 100, 3), ('exotic', 4, 700, 250, 4), ('black market', 1, 1500, 500, 5)
on conflict (rarity) do update set weight = excluded.weight, build_cost = excluded.build_cost, dup_scrap = excluded.dup_scrap, sort = excluded.sort;

-- THE ODDS, exactly as the roll uses them: each series' weights normalised over the rarities it actually holds
create or replace view public.crate_odds with (security_invoker = true) as
  select s.id as series, r.rarity, r.sort, round(r.weight::numeric / sum(r.weight) over (partition by s.id), 4) as chance
  from public.crate_series s join public.rarity_values r on exists (select 1 from public.items i where i.series = s.id and i.rarity = r.rarity and not i.not_for_sale);
grant select on public.crate_odds to anon, authenticated;

-- blueprints a player holds (built_at set once built); read-only to players
create table if not exists public.blueprints (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  item_id text not null references public.items (id),
  crate_id bigint references public.crates_owned (id) on delete set null,
  created_at timestamptz not null default now(),
  built_at timestamptz
);
alter table public.blueprints enable row level security;
drop policy if exists "blueprints: read own" on public.blueprints;
create policy "blueprints: read own" on public.blueprints for select to authenticated using (user_id = (select auth.uid()));
revoke all on table public.blueprints from anon, authenticated;
grant select on table public.blueprints to authenticated;

-- every earned reward (the cooldowns + daily caps are counted from here); read-only to players
create table if not exists public.earn_log (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  reason text not null,
  crate_id bigint references public.crates_owned (id) on delete set null,
  scrap integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists earn_log_user_reason on public.earn_log (user_id, reason, created_at);
alter table public.earn_log enable row level security;
drop policy if exists "earn: read own" on public.earn_log;
create policy "earn: read own" on public.earn_log for select to authenticated using (user_id = (select auth.uid()));
revoke all on table public.earn_log from anon, authenticated;
grant select on table public.earn_log to authenticated;

-- EARN: the phone reports a milestone; the server checks the cooldown + daily cap, then grants 1 crate (a random active series) + SCRAP
create or replace function public.cos_earn(p_reason text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); cd interval; cap int; scr int; n int; last timestamptz; ser text; cid bigint;
begin
  if uid is null then raise exception 'not signed in'; end if;
  if p_reason = 'daily' then cd := interval '20 hours'; cap := 1; scr := 50;
  elsif p_reason = 'session' then cd := interval '30 minutes'; cap := 4; scr := 30;
  elsif p_reason = 'boss' then cd := interval '10 minutes'; cap := 3; scr := 20;
  else raise exception 'unknown reason'; end if;
  perform pg_advisory_xact_lock(hashtext(uid::text || ':' || p_reason));
  select count(*), max(created_at) into n, last from public.earn_log where user_id = uid and reason = p_reason and created_at > now() - interval '1 day';
  if n >= cap or (last is not null and last > now() - cd) then return jsonb_build_object('granted', false, 'reason', p_reason); end if;
  select id into ser from public.crate_series where active order by random() limit 1;
  if ser is null then return jsonb_build_object('granted', false, 'reason', p_reason); end if;
  insert into public.crates_owned (user_id, series, source) values (uid, ser, p_reason) returning id into cid;
  update public.profiles set scrap = scrap + scr where id = uid;
  insert into public.earn_log (user_id, reason, crate_id, scrap) values (uid, p_reason, cid, scr);
  return jsonb_build_object('granted', true, 'reason', p_reason, 'crate_id', cid, 'series', ser, 'scrap', scr);
end; $$;

-- OPEN: roll the rarity by the series' odds (crate_odds), then an item of that rarity in the series; a duplicate turns into SCRAP
create or replace function public.cos_open(p_crate bigint) returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); c record; r record; tot numeric; x numeric; rr text; it text; dup boolean; val int := 0; bid bigint;
begin
  if uid is null then raise exception 'not signed in'; end if;
  select * into c from public.crates_owned where id = p_crate and user_id = uid and opened_at is null for update;
  if not found then raise exception 'no such crate'; end if;
  select sum(v.weight) into tot from public.rarity_values v where exists (select 1 from public.items i where i.series = c.series and i.rarity = v.rarity and not i.not_for_sale);
  if tot is null then raise exception 'empty series'; end if;
  x := random() * tot;
  for r in select v.rarity, v.weight from public.rarity_values v where exists (select 1 from public.items i where i.series = c.series and i.rarity = v.rarity and not i.not_for_sale) order by v.sort loop
    rr := r.rarity; x := x - r.weight; exit when x < 0;
  end loop;
  select i.id into it from public.items i where i.series = c.series and i.rarity = rr and not i.not_for_sale order by random() limit 1;
  dup := exists (select 1 from public.inventory v where v.user_id = uid and v.item_id = it)
      or exists (select 1 from public.blueprints b where b.user_id = uid and b.item_id = it and b.built_at is null);
  update public.crates_owned set opened_at = now() where id = c.id;
  if dup then select dup_scrap into val from public.rarity_values where rarity = rr; update public.profiles set scrap = scrap + val where id = uid;
  else insert into public.blueprints (user_id, item_id, crate_id) values (uid, it, c.id) returning id into bid; end if;
  insert into public.drops_log (user_id, crate_id, item_id, duplicate, scrap_gained) values (uid, c.id, it, dup, val);
  return jsonb_build_object('item_id', it, 'rarity', rr, 'series', c.series, 'duplicate', dup, 'scrap', val, 'blueprint_id', bid);
end; $$;

-- BUILD: spend the rarity's build cost in SCRAP; the item goes into the inventory
create or replace function public.cos_build(p_blueprint bigint) returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); b record; cost int; have int;
begin
  if uid is null then raise exception 'not signed in'; end if;
  select bp.id, bp.item_id, i.rarity into b from public.blueprints bp join public.items i on i.id = bp.item_id
    where bp.id = p_blueprint and bp.user_id = uid and bp.built_at is null for update of bp;
  if not found then raise exception 'no such blueprint'; end if;
  select build_cost into cost from public.rarity_values where rarity = b.rarity;
  select scrap into have from public.profiles where id = uid for update;
  if have is null or have < cost then raise exception 'not enough scrap'; end if;
  update public.profiles set scrap = scrap - cost where id = uid;
  insert into public.inventory (user_id, item_id, source) values (uid, b.item_id, 'blueprint') on conflict (user_id, item_id) do nothing;
  update public.blueprints set built_at = now() where id = b.id;
  return jsonb_build_object('item_id', b.item_id, 'cost', cost, 'scrap', have - cost);
end; $$;

revoke execute on function public.cos_earn(text) from public, anon;
revoke execute on function public.cos_open(bigint) from public, anon;
revoke execute on function public.cos_build(bigint) from public, anon;
grant execute on function public.cos_earn(text) to authenticated;
grant execute on function public.cos_open(bigint) to authenticated;
grant execute on function public.cos_build(bigint) to authenticated;

-- ================================================================ STEP 8: THE ITEM SHOP (docs/COSMETICS.md section 3.3)
-- EXACT items, no random anything. The rotation is worked out by the server from the date (UTC): a DAILY row of 4 (new at 00:00 UTC) and a
-- WEEKLY featured row of 2 (new Monday 00:00 UTC), the same for everyone (a stable hash of the item id + the day / week). No scheduler needed;
-- cos_buy checks the item is in TODAY's rotation, so a phone can't buy what isn't on sale. Price today: SCRAP (2 x the build cost).
-- CREDITS (real money, Apple / Google in-app purchase) come later: their prices are already in rarity_values.shop_credits.
alter table public.rarity_values add column if not exists shop_credits integer;
update public.rarity_values set shop_credits = case rarity when 'rare' then 300 when 'very rare' then 600 when 'import' then 1000 when 'exotic' then 1500 when 'black market' then 2000 end;

create table if not exists public.shop_log (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  item_id text not null references public.items (id),
  price integer not null,
  currency text not null default 'scrap',
  created_at timestamptz not null default now()
);
alter table public.shop_log enable row level security;
drop policy if exists "shop: read own" on public.shop_log;
create policy "shop: read own" on public.shop_log for select to authenticated using (user_id = (select auth.uid()));
revoke all on table public.shop_log from anon, authenticated;
grant select on table public.shop_log to authenticated;

-- THE ROTATION NOW: { day, resets_daily, resets_weekly, daily: [...4], featured: [...2] } -- every item with its rarity and prices
create or replace function public.cos_shop() returns jsonb language sql stable security definer set search_path = '' as $$
  with now_utc as (select (now() at time zone 'utc')::date as d, date_trunc('week', now() at time zone 'utc')::date as w),
  pool as (select i.id, i.rarity, v.build_cost * 2 as price_scrap, v.shop_credits as price_credits from public.items i join public.rarity_values v on v.rarity = i.rarity where i.rarity <> 'stock' and not i.not_for_sale),
  featured as (select p.*, 'featured' as row from pool p, now_utc n order by md5(p.id || ':w:' || n.w) limit 2),
  daily as (select p.*, 'daily' as row from pool p, now_utc n where p.id not in (select id from featured) order by md5(p.id || ':d:' || n.d) limit 4)
  select jsonb_build_object(
    'day', (select d from now_utc),
    'resets_daily', ((select d from now_utc) + 1)::timestamp at time zone 'utc',
    'resets_weekly', ((select w from now_utc) + 7)::timestamp at time zone 'utc',
    'featured', coalesce((select jsonb_agg(jsonb_build_object('item_id', id, 'rarity', rarity, 'price_scrap', price_scrap, 'price_credits', price_credits)) from featured), '[]'::jsonb),
    'daily', coalesce((select jsonb_agg(jsonb_build_object('item_id', id, 'rarity', rarity, 'price_scrap', price_scrap, 'price_credits', price_credits)) from daily), '[]'::jsonb));
$$;

-- BUY an item on sale today with SCRAP: it must be in the rotation and not owned yet; one transaction
create or replace function public.cos_buy(p_item text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); shop jsonb; price int; have int;
begin
  if uid is null then raise exception 'not signed in'; end if;
  shop := public.cos_shop();
  select (e->>'price_scrap')::int into price from jsonb_array_elements((shop->'daily') || (shop->'featured')) e where e->>'item_id' = p_item;
  if price is null then raise exception 'not in the shop today'; end if;
  if exists (select 1 from public.inventory v where v.user_id = uid and v.item_id = p_item) then raise exception 'already owned'; end if;
  select scrap into have from public.profiles where id = uid for update;
  if have is null or have < price then raise exception 'not enough scrap'; end if;
  update public.profiles set scrap = scrap - price where id = uid;
  insert into public.inventory (user_id, item_id, source) values (uid, p_item, 'shop');
  insert into public.shop_log (user_id, item_id, price, currency) values (uid, p_item, price, 'scrap');
  return jsonb_build_object('item_id', p_item, 'price', price, 'scrap', have - price);
end; $$;

revoke execute on function public.cos_shop() from public;
grant execute on function public.cos_shop() to anon, authenticated;
revoke execute on function public.cos_buy(text) from public, anon;
grant execute on function public.cos_buy(text) to authenticated;

-- ================================================================ GIFTS (build 988, docs/SUPABASE.md "Giving items"): PLAYER TAGS, GIFT CODES, DIRECT GIFTS
-- PLAYER TAG: every profile gets a short readable tag (CYN-4K7Q; no 0 / O / 1 / I), made here, unique. Shown in the locker with COPY.
alter table public.profiles add column if not exists tag text;
create unique index if not exists profiles_tag_key on public.profiles (tag);
create or replace function public.cos_new_tag() returns text language plpgsql volatile set search_path = '' as $$
declare a text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; t text;
begin
  loop
    t := 'CYN-' || substr(a, 1 + floor(random() * 32)::int, 1) || substr(a, 1 + floor(random() * 32)::int, 1) || substr(a, 1 + floor(random() * 32)::int, 1) || substr(a, 1 + floor(random() * 32)::int, 1);
    exit when not exists (select 1 from public.profiles p where p.tag = t);
  end loop;
  return t;
end; $$;
revoke execute on function public.cos_new_tag() from public, anon, authenticated;
create or replace function public.profiles_tag_fill() returns trigger language plpgsql security definer set search_path = '' as $$
begin if new.tag is null then new.tag := public.cos_new_tag(); end if; return new; end; $$;
drop trigger if exists profiles_tag on public.profiles;
create trigger profiles_tag before insert on public.profiles for each row execute function public.profiles_tag_fill();
do $$ declare r record; begin for r in select id from public.profiles where tag is null loop update public.profiles set tag = public.cos_new_tag() where id = r.id; end loop; end $$;
grant select (tag) on table public.profiles to authenticated;

-- GIFT CODES: Colin adds a row in the Table Editor. Players can't read this table at all (no policy = no rows, no listing, no guessing).
create table if not exists public.codes (
  code text primary key,                      -- stored UPPER CASE (the trigger below); redeeming ignores case
  item_ids text[] not null default '{}',      -- e.g. {cape_founder,hat_top}
  scrap integer not null default 0,
  max_uses integer,                           -- empty = unlimited
  uses integer not null default 0,
  expires_at timestamptz,                     -- empty = never
  active boolean not null default true,
  note text,
  created_at timestamptz not null default now()
);
alter table public.codes enable row level security;
alter table public.codes add column if not exists mods text[] not null default '{}';   -- (1003) modifiers for every item it gives, e.g. {anim,glow2}
revoke all on table public.codes from anon, authenticated;
create or replace function public.codes_upper() returns trigger language plpgsql set search_path = '' as $$
begin new.code := upper(btrim(new.code)); return new; end; $$;
drop trigger if exists codes_upper on public.codes;
create trigger codes_upper before insert or update on public.codes for each row execute function public.codes_upper();

create table if not exists public.redemptions (
  user_id uuid not null references auth.users (id) on delete cascade,
  code text not null,
  item_ids text[] not null default '{}',
  scrap integer not null default 0,
  created_at timestamptz not null default now(),
  primary key (user_id, code)
);
alter table public.redemptions enable row level security;
drop policy if exists "redemptions: read own" on public.redemptions;
create policy "redemptions: read own" on public.redemptions for select to authenticated using (user_id = (select auth.uid()));
revoke all on table public.redemptions from anon, authenticated;
grant select on table public.redemptions to authenticated;

create table if not exists public.redeem_attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  ok boolean not null,
  created_at timestamptz not null default now()
);
create index if not exists redeem_attempts_user on public.redeem_attempts (user_id, created_at);
alter table public.redeem_attempts enable row level security;
revoke all on table public.redeem_attempts from anon, authenticated;

-- REDEEM: case-insensitive; 10 wrong tries an hour per player; one transaction. Answers { ok, reason } (a refusal is an answer, not an error,
-- so the wrong guess is still counted).
create or replace function public.cos_redeem(p_code text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); c record; k text := upper(btrim(coalesce(p_code, ''))); bad int; why text; got text[];
begin
  if uid is null then raise exception 'not signed in'; end if;
  perform pg_advisory_xact_lock(hashtext(uid::text || ':redeem'));
  select count(*) into bad from public.redeem_attempts where user_id = uid and not ok and created_at > now() - interval '1 hour';
  if bad >= 10 then return jsonb_build_object('ok', false, 'reason', 'too many wrong codes, try again in an hour'); end if;
  select * into c from public.codes where code = k for update;
  if not found or not c.active then why := 'unknown code';
  elsif c.expires_at is not null and c.expires_at < now() then why := 'that code has expired';
  elsif c.max_uses is not null and c.uses >= c.max_uses then why := 'that code is all used up';
  elsif exists (select 1 from public.redemptions r where r.user_id = uid and r.code = k) then why := 'you already redeemed that code';
  end if;
  if why is not null then insert into public.redeem_attempts (user_id, ok) values (uid, false); return jsonb_build_object('ok', false, 'reason', why); end if;
  select coalesce(array_agg(i.id), '{}') into got from public.items i where i.id = any (c.item_ids) and i.rarity <> 'stock';
  insert into public.inventory (user_id, item_id, source, mods) select uid, x, 'code', c.mods from unnest(got) x on conflict (user_id, item_id) do update set mods = (select array(select distinct unnest(public.inventory.mods || excluded.mods)));
  if c.scrap > 0 then update public.profiles set scrap = scrap + c.scrap where id = uid; end if;
  update public.codes set uses = uses + 1 where code = k;
  insert into public.redemptions (user_id, code, item_ids, scrap) values (uid, k, got, c.scrap);
  insert into public.redeem_attempts (user_id, ok) values (uid, true);
  return jsonb_build_object('ok', true, 'items', to_jsonb(got), 'scrap', c.scrap, 'note', c.note);
end; $$;

-- DIRECT GIFTS: Colin adds a row with a player's TAG; it lands on that player's next sync (cos_claim_gifts). Players can't read or write it.
create table if not exists public.gifts (
  id bigint generated always as identity primary key,
  tag text not null,                          -- the player's tag, e.g. CYN-4K7Q (case doesn't matter)
  item_ids text[] not null default '{}',
  scrap integer not null default 0,
  note text,                                  -- shown to the player, e.g. 'from Colin, thanks for testing!'
  created_at timestamptz not null default now(),
  claimed_at timestamptz,
  claimed_by uuid references auth.users (id) on delete set null
);
alter table public.gifts enable row level security;
alter table public.gifts add column if not exists mods text[] not null default '{}';   -- (1003) modifiers for every item it gives
revoke all on table public.gifts from anon, authenticated;
create or replace function public.gifts_upper() returns trigger language plpgsql set search_path = '' as $$
begin new.tag := upper(btrim(new.tag)); return new; end; $$;
drop trigger if exists gifts_upper on public.gifts;
create trigger gifts_upper before insert or update on public.gifts for each row execute function public.gifts_upper();

create or replace function public.cos_claim_gifts() returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); t text; g record; got text[]; out jsonb := '[]'::jsonb;
begin
  if uid is null then raise exception 'not signed in'; end if;
  select tag into t from public.profiles where id = uid; if t is null then return out; end if;
  for g in select * from public.gifts where tag = t and claimed_at is null order by id for update loop
    select coalesce(array_agg(i.id), '{}') into got from public.items i where i.id = any (g.item_ids) and i.rarity <> 'stock';
    insert into public.inventory (user_id, item_id, source, mods) select uid, x, 'gift', g.mods from unnest(got) x on conflict (user_id, item_id) do update set mods = (select array(select distinct unnest(public.inventory.mods || excluded.mods)));
    if g.scrap > 0 then update public.profiles set scrap = scrap + g.scrap where id = uid; end if;
    update public.gifts set claimed_at = now(), claimed_by = uid where id = g.id;
    out := out || jsonb_build_array(jsonb_build_object('items', to_jsonb(got), 'scrap', g.scrap, 'note', g.note));
  end loop;
  return out;
end; $$;

revoke execute on function public.cos_redeem(text) from public, anon;
revoke execute on function public.cos_claim_gifts() from public, anon;
grant execute on function public.cos_redeem(text) to authenticated;
grant execute on function public.cos_claim_gifts() to authenticated;

-- ================================================================ STEP 11: EARNING (build 1013, docs/COSMETICS.md 3.6 + 3.10)
-- POINTS (counted on the phone) -> XP -> LEVELS -> a DROP per level-up. The phone only REPORTS a run's points; the server BOUNDS them
-- (it never trusts the number): the run's start is stamped HERE, so its length is known; XP <= a per-minute rate x the run's minutes,
-- <= a per-run maximum, <= a DAILY cap (solo lower than online / co-op). DROPS ARE CAPPED PER DAY whatever XP is claimed: level-ups past
-- the cap are BANKED (pending) and paid out on later days, so a faked score buys no extra rolls, only an honest heavy player's number.
-- The SERVER rolls every drop (cos_open). Level-up crates give the ITEM directly, any rarity (published odds); every 5th level's crate is
-- VERY RARE or better, every 10th IMPORT or better. Premium BLUEPRINTS (exotic / black market / holo / void) are a separate small-chance
-- drop after a run of 2+ minutes, max 1 a day, built with a lot of SCRAP (4 x the build cost; CREDITS later).
create table if not exists public.player_xp (
  user_id uuid primary key references auth.users (id) on delete cascade,
  xp bigint not null default 0 check (xp >= 0),         -- total, ever
  level integer not null default 1 check (level >= 1),
  pending integer not null default 0 check (pending >= 0),  -- level-up drops banked past the daily cap
  updated_at timestamptz not null default now()
);
alter table public.player_xp enable row level security;
drop policy if exists "xp: read own" on public.player_xp;
create policy "xp: read own" on public.player_xp for select to authenticated using (user_id = (select auth.uid()));
revoke all on table public.player_xp from anon, authenticated;
grant select on table public.player_xp to authenticated;

create table if not exists public.runs (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  mode text not null default 'solo',
  started_at timestamptz not null default now(),          -- stamped by the server
  ended_at timestamptz,
  claimed integer,                                        -- what the phone said
  granted integer,                                        -- what the server allowed
  won boolean not null default false,
  events jsonb not null default '{}'                      -- the event tally (plausibility log)
);
create index if not exists runs_user_time on public.runs (user_id, started_at);
alter table public.runs enable row level security;
drop policy if exists "runs: read own" on public.runs;
create policy "runs: read own" on public.runs for select to authenticated using (user_id = (select auth.uid()));
revoke all on table public.runs from anon, authenticated;
grant select on table public.runs to authenticated;

-- a crate can carry a minimum rarity (the milestone levels) and say where it came from
alter table public.crates_owned add column if not exists min_sort integer not null default 0;

-- the tunables, one row (readable, so the client can show the honest numbers)
create table if not exists public.earn_rules (
  id boolean primary key default true check (id),
  xp_per_min integer not null default 900,       -- the most XP a minute of play can earn
  run_max integer not null default 20000,        -- the most XP one run can earn
  day_solo integer not null default 15000,       -- the daily XP cap, solo / story
  day_online integer not null default 30000,     -- the daily XP cap, online / co-op
  win_bonus integer not null default 300,
  floor_per_min integer not null default 25,     -- the time-played floor (a rough run still moves the bar) ...
  floor_max integer not null default 300,        -- ... up to this
  drops_day integer not null default 8,          -- level-up drops paid per day (the rest are banked)
  runs_hour integer not null default 30,
  bp_chance numeric not null default 0.04,       -- a premium blueprint after a 2+ minute run, max 1 a day
  lvl_base integer not null default 1000, lvl_step integer not null default 150, lvl_max integer not null default 4000
);
alter table public.earn_rules enable row level security;
drop policy if exists "rules: anyone reads" on public.earn_rules;
create policy "rules: anyone reads" on public.earn_rules for select to anon, authenticated using (true);
revoke all on table public.earn_rules from anon, authenticated;
grant select on table public.earn_rules to anon, authenticated;
insert into public.earn_rules (id) values (true) on conflict (id) do nothing;

-- premium = the blueprint tier
create or replace function public.cos_premium(p_item text) returns boolean language sql stable set search_path = '' as $$
  select exists (select 1 from public.items i where i.id = p_item and (i.rarity in ('exotic', 'black market') or i.finish in ('holo', 'void')));
$$;
create or replace function public.cos_level_need(p_level int) returns int language sql stable set search_path = '' as $$
  select least(r.lvl_max, r.lvl_base + r.lvl_step * (greatest(p_level, 1) - 1)) from public.earn_rules r;
$$;

-- RUN START: the server stamps the start (rate-limited)
create or replace function public.cos_run_start(p_mode text default 'solo') returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); n int; rid bigint; m text := case when p_mode in ('solo', 'story', 'robugs', 'coop', 'online') then p_mode else 'solo' end; R record;
begin
  if uid is null then raise exception 'not signed in'; end if;
  select * into R from public.earn_rules;
  select count(*) into n from public.runs where user_id = uid and started_at > now() - interval '1 hour';
  if n >= R.runs_hour then return jsonb_build_object('ok', false, 'why', 'too many runs this hour'); end if;
  insert into public.runs (user_id, mode) values (uid, m) returning id into rid;
  insert into public.player_xp (user_id) values (uid) on conflict (user_id) do nothing;
  return jsonb_build_object('ok', true, 'run', rid, 'mode', m);
end; $$;

-- RUN END: bound the claim, add the XP, level up, pay drops (capped per day, the rest banked), maybe a premium blueprint
create or replace function public.cos_run_end(p_run bigint, p_points int, p_won boolean default false, p_events jsonb default '{}') returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); R record; ru record; secs numeric; mins numeric; xp int; capd int; day_used bigint; fl int; px record; lvl int; tot bigint; need int; ups int := 0;
  paid int := 0; today int; crates jsonb := '[]'::jsonb; cid bigint; ser text; ms int; bp jsonb := null; it text; bid bigint; xp0 bigint; lv0 int; capped boolean := false; online boolean;
begin
  if uid is null then raise exception 'not signed in'; end if;
  select * into R from public.earn_rules;
  select * into ru from public.runs where id = p_run and user_id = uid and ended_at is null for update;
  if not found then raise exception 'no such run'; end if;
  secs := extract(epoch from now() - ru.started_at); mins := secs / 60.0; online := ru.mode in ('coop', 'online');
  -- the bounds: rate x minutes, per-run max, daily cap
  xp := greatest(0, least(coalesce(p_points, 0), floor(R.xp_per_min * mins)::int, R.run_max));
  if xp < coalesce(p_points, 0) then capped := true; end if;
  fl := least(R.floor_max, floor(R.floor_per_min * mins)::int); if secs < 20 then xp := 0; fl := 0; end if;
  xp := xp + fl + case when p_won and secs >= 60 then R.win_bonus else 0 end;
  select coalesce(sum(granted), 0) into day_used from public.runs where user_id = uid and ended_at > now() - interval '1 day' and (mode in ('coop', 'online')) = online;
  capd := greatest(0, least(xp, (case when online then R.day_online else R.day_solo end) - day_used::int)); if capd < xp then capped := true; end if; xp := capd;
  update public.runs set ended_at = now(), claimed = p_points, granted = xp, won = coalesce(p_won, false), events = case when length(coalesce(p_events, '{}')::text) <= 4000 then coalesce(p_events, '{}') else '{}' end where id = ru.id;
  -- XP + levels
  insert into public.player_xp (user_id) values (uid) on conflict (user_id) do nothing;
  select * into px from public.player_xp where user_id = uid for update; xp0 := px.xp; lv0 := px.level;
  tot := px.xp + xp; lvl := 1; need := public.cos_level_need(1);
  -- the level from the total (each level needs a little more, flattening out)
  declare acc bigint := 0; begin loop need := public.cos_level_need(lvl); exit when acc + need > tot; acc := acc + need; lvl := lvl + 1; end loop; end;
  ups := lvl - px.level;
  -- drops: today's paid level drops, then pay up to the cap; the rest are banked
  select count(*) into today from public.crates_owned where user_id = uid and source like 'level%' and earned_at > now() - interval '1 day';
  for i in 1 .. (ups + px.pending) loop
    exit when today + paid >= R.drops_day;
    select id into ser from public.crate_series where active order by random() limit 1; exit when ser is null;
    -- the milestone floor belongs to the level that earned it (banked ones pay as normal crates)
    ms := 0; if i <= ups then if (px.level + i) % 10 = 0 then ms := 3; elsif (px.level + i) % 5 = 0 then ms := 2; end if; end if;
    insert into public.crates_owned (user_id, series, source, min_sort) values (uid, ser, 'level:' || (px.level + least(i, ups)), ms) returning id into cid;
    crates := crates || jsonb_build_array(jsonb_build_object('id', cid, 'series', ser, 'min_sort', ms)); paid := paid + 1;
  end loop;
  update public.player_xp set xp = tot, level = lvl, pending = greatest(0, px.pending + ups - paid), updated_at = now() where user_id = uid;
  -- a premium BLUEPRINT: a 2+ minute run, max 1 a day, a small chance; the server rolls it
  if secs >= 120 and xp > 0 and not exists (select 1 from public.blueprints b where b.user_id = uid and b.created_at > now() - interval '1 day' and public.cos_premium(b.item_id)) and random() < R.bp_chance then
    select i.id into it from public.items i where not i.not_for_sale and public.cos_premium(i.id) and not exists (select 1 from public.inventory v where v.user_id = uid and v.item_id = i.id) order by random() limit 1;
    if it is not null then insert into public.blueprints (user_id, item_id) values (uid, it) returning id into bid;
      bp := jsonb_build_object('id', bid, 'item_id', it, 'rarity', (select rarity from public.items where id = it)); end if;
  end if;
  return jsonb_build_object('xp_gained', xp, 'xp', tot, 'xp_before', xp0, 'level', lvl, 'level_before', lv0, 'level_ups', ups, 'crates', crates,
    'pending', greatest(0, px.pending + ups - paid), 'capped', capped, 'blueprint', bp, 'need', public.cos_level_need(lvl),
    'into', tot - (select coalesce(sum(public.cos_level_need(g)), 0) from generate_series(1, lvl - 1) g));
end; $$;

-- OPEN, now DIRECT: the crate gives the ITEM (any rarity, by the published odds; a milestone crate's floor); a duplicate turns into SCRAP.
-- The odds shift up a little with level (+1 % per level on Very Rare and up, at most +50 %), the same for everyone at that level.
create or replace function public.cos_open(p_crate bigint) returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); c record; r record; tot numeric; x numeric; rr text; it text; dup boolean; val int := 0; lv int; boost numeric;
begin
  if uid is null then raise exception 'not signed in'; end if;
  select * into c from public.crates_owned where id = p_crate and user_id = uid and opened_at is null for update;
  if not found then raise exception 'no such crate'; end if;
  select coalesce((select level from public.player_xp where user_id = uid), 1) into lv; boost := 1 + least(.5, (lv - 1) * .01);
  select sum(v.weight * case when v.sort >= 2 then boost else 1 end) into tot from public.rarity_values v where v.sort >= c.min_sort and exists (select 1 from public.items i where i.series = c.series and i.rarity = v.rarity and not i.not_for_sale);
  if tot is null then raise exception 'empty series'; end if;
  x := random() * tot;
  for r in select v.rarity, v.weight * case when v.sort >= 2 then boost else 1 end as w from public.rarity_values v where v.sort >= c.min_sort and exists (select 1 from public.items i where i.series = c.series and i.rarity = v.rarity and not i.not_for_sale) order by v.sort loop
    rr := r.rarity; x := x - r.w; exit when x < 0;
  end loop;
  select i.id into it from public.items i where i.series = c.series and i.rarity = rr and not i.not_for_sale order by random() limit 1;
  dup := exists (select 1 from public.inventory v where v.user_id = uid and v.item_id = it);
  update public.crates_owned set opened_at = now() where id = c.id;
  if dup then select dup_scrap into val from public.rarity_values where rarity = rr; update public.profiles set scrap = scrap + val where id = uid;
  else insert into public.inventory (user_id, item_id, source) values (uid, it, 'crate') on conflict (user_id, item_id) do nothing; end if;
  insert into public.drops_log (user_id, crate_id, item_id, duplicate, scrap_gained) values (uid, c.id, it, dup, val);
  return jsonb_build_object('item_id', it, 'rarity', rr, 'series', c.series, 'duplicate', dup, 'scrap', val, 'direct', true);
end; $$;

-- BUILD: premium blueprints cost a LOT of SCRAP (4 x the rarity's build cost); CREDITS come with in-app purchase
create or replace function public.cos_build(p_blueprint bigint) returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); b record; cost int; have int;
begin
  if uid is null then raise exception 'not signed in'; end if;
  select bp.id, bp.item_id, i.rarity into b from public.blueprints bp join public.items i on i.id = bp.item_id
    where bp.id = p_blueprint and bp.user_id = uid and bp.built_at is null for update of bp;
  if not found then raise exception 'no such blueprint'; end if;
  select build_cost * case when public.cos_premium(b.item_id) then 4 else 1 end into cost from public.rarity_values where rarity = b.rarity;
  select scrap into have from public.profiles where id = uid for update;
  if have is null or have < cost then raise exception 'not enough scrap'; end if;
  update public.profiles set scrap = scrap - cost where id = uid;
  insert into public.inventory (user_id, item_id, source) values (uid, b.item_id, 'blueprint') on conflict (user_id, item_id) do nothing;
  update public.blueprints set built_at = now() where id = b.id;
  return jsonb_build_object('item_id', b.item_id, 'cost', cost, 'scrap', have - cost);
end; $$;

-- the 10-minute crate is replaced by levels (the daily first-play crate stays)
create or replace function public.cos_earn(p_reason text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); n int; last timestamptz; ser text; cid bigint;
begin
  if uid is null then raise exception 'not signed in'; end if;
  if p_reason <> 'daily' then return jsonb_build_object('granted', false, 'reason', p_reason, 'why', 'drops come from level-ups now'); end if;
  perform pg_advisory_xact_lock(hashtext(uid::text || ':daily'));
  select count(*), max(created_at) into n, last from public.earn_log where user_id = uid and reason = 'daily' and created_at > now() - interval '1 day';
  if n >= 1 or (last is not null and last > now() - interval '20 hours') then return jsonb_build_object('granted', false, 'reason', p_reason); end if;
  select id into ser from public.crate_series where active order by random() limit 1;
  if ser is null then return jsonb_build_object('granted', false, 'reason', p_reason); end if;
  insert into public.crates_owned (user_id, series, source) values (uid, ser, 'daily') returning id into cid;
  update public.profiles set scrap = scrap + 50 where id = uid;
  insert into public.earn_log (user_id, reason, crate_id, scrap) values (uid, 'daily', cid, 50);
  return jsonb_build_object('granted', true, 'reason', p_reason, 'crate_id', cid, 'series', ser, 'scrap', 50);
end; $$;

-- MIGRATION (safe to re-run): blueprints players already hold that are NOT premium become owned items
insert into public.inventory (user_id, item_id, source) select b.user_id, b.item_id, 'migrated' from public.blueprints b where b.built_at is null and not public.cos_premium(b.item_id) on conflict (user_id, item_id) do nothing;
update public.blueprints set built_at = now() where built_at is null and not public.cos_premium(item_id);

revoke execute on function public.cos_premium(text) from public, anon;
revoke execute on function public.cos_level_need(int) from public, anon;
revoke execute on function public.cos_run_start(text) from public, anon;
revoke execute on function public.cos_run_end(bigint, int, boolean, jsonb) from public, anon;
revoke execute on function public.cos_open(bigint) from public, anon;
revoke execute on function public.cos_build(bigint) from public, anon;
revoke execute on function public.cos_earn(text) from public, anon;
grant execute on function public.cos_premium(text) to authenticated;
grant execute on function public.cos_level_need(int) to authenticated;
grant execute on function public.cos_run_start(text) to authenticated;
grant execute on function public.cos_run_end(bigint, int, boolean, jsonb) to authenticated;
grant execute on function public.cos_open(bigint) to authenticated;
grant execute on function public.cos_build(bigint) to authenticated;
grant execute on function public.cos_earn(text) to authenticated;

select 'CYANIDE schema ready: ' || (select count(*) from public.items) || ' items (' || (select count(*) from public.items where finish is not null) || ' finishes, ' || (select count(*) from public.items where not_for_sale) || ' not for sale), ' || (select count(*) from public.crate_series) || ' crate series, shop: ' || jsonb_array_length((public.cos_shop())->'daily') || ' daily + ' || jsonb_array_length((public.cos_shop())->'featured') || ' featured, gifts ready, earning ready (levels: ' || (select count(*) from public.player_xp) || ' players)' as result;
