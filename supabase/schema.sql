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

insert into public.items (id, slot, name, rarity, series) values
  ('slide_stock', 'slide', 'PLASMA', 'stock', null),
  ('slide_ember', 'slide', 'EMBER', 'rare', 'neon'),
  ('slide_toxic', 'slide', 'TOXIC', 'rare', 'toxic'),
  ('melee_stock', 'melee', 'PLASMA', 'stock', null),
  ('melee_gold', 'melee', 'GOLD', 'rare', 'neon'),
  ('melee_toxic', 'melee', 'TOXIC', 'rare', 'toxic'),
  ('jetpack_stock', 'jetpack', 'PLASMA', 'stock', null),
  ('jetpack_ember', 'jetpack', 'EMBER', 'rare', 'neon'),
  ('jetpack_toxic', 'jetpack', 'TOXIC', 'rare', 'toxic'),
  ('jetfeet_stock', 'jetfeet', 'PLASMA', 'stock', null),
  ('jetfeet_ember', 'jetfeet', 'EMBER', 'rare', 'neon'),
  ('jetfeet_violet', 'jetfeet', 'VIOLET', 'rare', 'toxic'),
  ('grind_stock', 'grind', 'PLASMA', 'stock', null),
  ('grind_ember', 'grind', 'EMBER', 'rare', 'neon'),
  ('head_none', 'head', 'NONE', 'stock', null),
  ('hat_top', 'head', 'TOP HAT', 'very rare', 'neon'),
  ('back_none', 'back', 'NONE', 'stock', null),
  ('cape_neon', 'back', 'NEON CAPE', 'import', 'neon'),
  ('feet_none', 'feet', 'NONE', 'stock', null),
  ('boots_mag', 'feet', 'MAG BOOTS', 'very rare', 'neon'),
  ('weapon_none', 'weapon', 'FISTS / BLADE', 'stock', null),
  ('weapon_sledge', 'weapon', 'SLEDGEHAMMER', 'exotic', 'neon'),
  ('hitstyle_none', 'hitstyle', 'ARCADE', 'stock', null),
  ('hitstyle_brawler', 'hitstyle', 'BRAWLER', 'rare', 'neon')
on conflict (id) do update set slot = excluded.slot, name = excluded.name, rarity = excluded.rarity, series = excluded.series;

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

select 'CYANIDE schema ready: ' || (select count(*) from public.items) || ' items' as result;
