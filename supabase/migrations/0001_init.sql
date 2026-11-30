-- $wap schema for Supabase Postgres (also runs on any Postgres 15+ with pgvector).
--
-- Each collection is a table of JSON documents. This keeps the flexible
-- document shape the app already uses while giving us SQL, indexes and joins.
-- Lookups use `doc @> '{"field": value}'`, which the GIN index on each table serves.

create extension if not exists vector;

do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles', 'conversations', 'messages', 'swap_requests', 'blocks',
    'reports', 'points_transactions', 'skills', 'reviews', 'notifications'
  ] loop
    execute format(
      'create table if not exists %I (id text primary key, doc jsonb not null)', t
    );
    execute format(
      'create index if not exists %I on %I using gin (doc jsonb_path_ops)',
      t || '_doc_idx', t
    );
    execute format(
      'create index if not exists %I on %I ((doc->>''created_at''))',
      t || '_created_idx', t
    );
    -- The API talks to the database with the service connection string.
    -- Turning on RLS with no policies blocks direct access through the public Supabase API.
    execute format('alter table %I enable row level security', t);
  end loop;
end $$;

create index if not exists messages_sent_idx
  on messages ((doc->>'conversation_id'), (doc->>'sent_at'));

-- ── Vector search ────────────────────────────────────────────────────────────
-- 384 dimensions matches sentence-transformers/all-MiniLM-L6-v2 (see app/embeddings.py).

create table if not exists profile_vectors (
  id text primary key,
  payload jsonb not null,
  offer_vec vector(384),
  need_vec vector(384)
);
create index if not exists profile_vectors_offer_idx
  on profile_vectors using hnsw (offer_vec vector_cosine_ops);
create index if not exists profile_vectors_need_idx
  on profile_vectors using hnsw (need_vec vector_cosine_ops);
alter table profile_vectors enable row level security;

create table if not exists skill_vectors (
  id text primary key,
  posted_by text not null,
  category text,
  payload jsonb not null,
  skill_vec vector(384)
);
create index if not exists skill_vectors_posted_by_idx on skill_vectors (posted_by);
create index if not exists skill_vectors_vec_idx
  on skill_vectors using hnsw (skill_vec vector_cosine_ops);
alter table skill_vectors enable row level security;
