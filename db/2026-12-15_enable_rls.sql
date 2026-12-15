-- NOT APPLIED. Written by NightAgent 2026-12-15; Mike runs this in the Supabase SQL editor
-- (project zjuoxaqdqqdtihmekrcz). Safe to re-run.
--
-- Why: these marketing tables had RLS disabled, so anyone holding the public anon key (it ships
-- in the browser bundle of any Supabase app on this project) could read or write them through
-- PostgREST. That exposes contact-form messages, phone numbers and signup emails.
--
-- Why it breaks nothing here: this site only touches them through the service-role client
-- (src/lib/supabase.ts `supabaseAdmin`), and the service role bypasses RLS. The anon client
-- exported from that file is not imported anywhere. With RLS on and no policies, the anon and
-- authenticated roles get no access, which is the intent.
--
-- CHECK BEFORE APPLYING (not verifiable from this repo): the main Done Deal app shares this
-- Supabase project. Confirm it does not read these four tables with an anon/authenticated key.

alter table if exists contact_submissions enable row level security;
alter table if exists beta_signups        enable row level security;
alter table if exists beta_brokerages     enable row level security;
alter table if exists yourcastle_signups  enable row level security; -- legacy table behind /api/yourcastle/*

-- The beta_migration.sql in this repo says signups are unique per (brokerage_slug, email). Add the
-- constraint only if the live table is missing it. It is what turns two simultaneous signups with
-- the same email into a clean 409 (the route handles Postgres error 23505).
do $$
begin
  if to_regclass('public.beta_signups') is not null
     and not exists (
       select 1 from pg_constraint
       where conrelid = 'public.beta_signups'::regclass and contype = 'u'
         and conkey = (
           select array_agg(attnum order by attnum) from pg_attribute
           where attrelid = 'public.beta_signups'::regclass and attname in ('brokerage_slug', 'email')
         )
     ) then
    alter table beta_signups add constraint beta_signups_brokerage_slug_email_key unique (brokerage_slug, email);
  end if;
end $$;

-- Verify (run in a terminal, anon key from the Supabase dashboard). Expect `[]` or a 401/permission
-- error for each table, NOT rows. Before this migration, rows come back.
--   curl -s "https://zjuoxaqdqqdtihmekrcz.supabase.co/rest/v1/contact_submissions?select=id&limit=1" \
--     -H "apikey: $ANON_KEY" -H "Authorization: Bearer $ANON_KEY"
--   (repeat for beta_signups, beta_brokerages, yourcastle_signups)
--
-- Rollback (only if something unexpected breaks):
--   alter table contact_submissions disable row level security;  -- and the other three
--
-- Not fixed here: the free-deal limit is count-then-insert, so two simultaneous signups can both
-- take the last free spot. Closing that needs an atomic insert (a Postgres function). Follow-up.
