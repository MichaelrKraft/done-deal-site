-- Reme knowledge layer: table, FTS index, search RPC, seed rows.
-- Run by hand in the Supabase SQL editor (project zjuoxaqdqqdtihmekrcz). Safe to re-run.
-- Until this runs, /api/remy-chat behaves exactly as before (no knowledge block).

create table if not exists remy_knowledge (
  id uuid primary key default gen_random_uuid(),
  topic text not null,           -- e.g. 'Pricing', 'CTM Integration', 'Deadlines'
  question text not null,        -- canonical phrasing of the question this row answers
  answer text not null,          -- 1-3 sentence response in Reme's voice
  keywords text[] default '{}',  -- optional manual hints for retrieval ranking
  active boolean default true,
  priority integer default 0,    -- higher = preferred when rows tie on relevance
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- One row per question, so the seed inserts below can be re-run without duplicating.
create unique index if not exists remy_knowledge_question_key on remy_knowledge (question);

-- Index expressions must be IMMUTABLE; array_to_string is only STABLE, so wrap the
-- document builder once and use it in both the index and the RPC.
create or replace function remy_knowledge_document(topic text, question text, answer text, keywords text[])
returns tsvector
language sql immutable as $$
  select to_tsvector('english',
    coalesce(topic, '') || ' ' || coalesce(question, '') || ' ' || coalesce(answer, '') || ' ' ||
    array_to_string(coalesce(keywords, '{}'), ' ')
  );
$$;

create index if not exists remy_knowledge_fts_idx on remy_knowledge
  using gin (remy_knowledge_document(topic, question, answer, keywords));

-- RLS on with no policies: only the service role (used by /api/remy-chat) can read or write.
-- Disabling RLS would let anyone holding the public anon key edit what Reme says.
alter table remy_knowledge enable row level security;

-- OR semantics: a row matches if it shares ANY meaningful word with the question
-- (plainto_tsquery ANDs every word, so "How long does setup take?" would match nothing).
-- Lexemes come from to_tsvector (stemmed, stop words removed); only plain word lexemes
-- are kept so the to_tsquery input is always valid. Best match first, then priority.
create or replace function search_remy_knowledge(q text, n int default 4)
returns table (topic text, question text, answer text)
language sql stable as $$
  with terms as (
    select string_agg(lexeme, ' | ') as expr
    from unnest(tsvector_to_array(to_tsvector('english', coalesce(q, '')))) as lexeme
    where lexeme ~ '^[[:alnum:]_]+$'
  ),
  query as (
    select to_tsquery('simple', expr) as tsq from terms where expr is not null
  )
  select k.topic, k.question, k.answer
  from remy_knowledge k, query
  where k.active = true
    and remy_knowledge_document(k.topic, k.question, k.answer, k.keywords) @@ query.tsq
  order by ts_rank(remy_knowledge_document(k.topic, k.question, k.answer, k.keywords), query.tsq) desc,
           k.priority desc
  limit least(greatest(coalesce(n, 4), 1), 10);
$$;

revoke all on function search_remy_knowledge(text, int) from public, anon, authenticated;
grant execute on function search_remy_knowledge(text, int) to service_role;

-- Seed: the 10 FAQ entries, verbatim from src/components/sections/FAQ.tsx (2026-12-02).
insert into remy_knowledge (topic, question, answer) values
  ('Product Overview', 'What is Done Deal?', 'Done Deal is an AI-powered transaction coordination platform for real estate professionals. It automates task tracking, deadline management, document collection, and vendor communication so you can close more deals with less stress.'),
  ('AI Capabilities', 'How does the AI transaction coordinator work?', 'Our AI TC monitors your active transactions 24/7, automatically tracks deadlines, sends follow-up emails, schedules appointments, and flags compliance issues — all while keeping you in control with an approval-based workflow.'),
  ('Transaction Support', 'What types of transactions does Done Deal support?', 'Done Deal supports buyer-side, seller-side, and dual-agency transactions. Whether it''s a residential listing, a purchase, or a commercial deal, our system adapts to your workflow.'),
  ('Onboarding', 'How long does it take to set up?', 'Most agents are up and running within 24 hours. We provide a live onboarding session where we configure your transaction templates, vendor contacts, and notification preferences.'),
  ('Scale', 'Can I manage multiple transactions at once?', 'Absolutely. Done Deal is built for scale — manage dozens of concurrent transactions from a single dashboard with real-time status updates and priority-based task sorting.'),
  ('Security', 'Is my data secure?', 'Yes. We use bank-level encryption, secure cloud infrastructure, and strict access controls. Your client data and transaction documents are never shared or used for training.'),
  ('Integrations', 'What integrations are available?', 'Done Deal integrates with popular real estate tools including DocuSign, Google Calendar, and email providers. We''re continuously adding new integrations based on user feedback.'),
  ('Trial', 'Is there a free trial?', 'Yes! We offer a 14-day free trial with full access to all features. No credit card required to get started.'),
  ('vs Human TC', 'How is Done Deal different from hiring a human transaction coordinator?', 'A human TC costs $300–$500 per transaction, works business hours only, and can only juggle so many files at once. Done Deal''s AI works 24/7, never misses a deadline, scales to any volume, and costs a fraction of the price — while still putting you in control of every email and decision that goes out.'),
  ('Deadline Safety', 'What happens if something goes wrong or a deadline is missed?', 'Done Deal sends escalating alerts before any deadline becomes critical — you''ll know days in advance, not hours. If a deadline is breached, the system flags it as high-risk and surfaces it at the top of your dashboard immediately. You''re never left in the dark.')
on conflict (question) do nothing;

-- CTM placeholders stay INACTIVE until Mike writes real answers. Never activate placeholder text.
insert into remy_knowledge (topic, question, answer, active) values
  ('CTM Integration', 'How does Done Deal work with CTM?', 'PLACEHOLDER — needs Mike to fill in real capabilities before activating.', false),
  ('CTM Integration', 'Can Done Deal import my CTM transactions?', 'PLACEHOLDER — needs Mike to fill in real capabilities before activating.', false)
on conflict (question) do nothing;
