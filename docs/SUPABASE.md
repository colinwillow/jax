# Supabase (CYANIDE accounts) -- Colin's project "cyanide"

These two values are PUBLIC by design (they ship inside the game client). Safe to commit.
- URL: https://tarsgyqrwssqkiwobapb.supabase.co
- Publishable key: sb_publishable_YSEeqQhRV7cL95KC6BiwNA_lXARCbf5

NEVER commit or ask for the SECRET key (sb_secret_...), the service_role key, or the database password. Server-only work
(crate rolls, granting items) runs in Supabase Edge Functions, where the secret is provided by Supabase itself.
Row-level security must be ON for every table before the client touches it (docs/COSMETICS.md section 1).
Used from build-order step 5 of docs/COSMETICS.md. Still to do in the dashboard at that step: Authentication > Sign In / Providers > allow anonymous sign-ins.
