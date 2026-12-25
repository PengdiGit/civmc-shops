-- API keys for the private CivShops API. Only the head admin creates them.
-- The raw key is shown once. The table stores a hash.

create table if not exists public.api_keys (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  key_prefix text not null,
  key_hash text not null unique,
  scopes text[] not null default array['read']::text[],
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  last_used_at timestamptz,
  revoked_at timestamptz,
  constraint api_keys_name_len check (char_length(name) between 1 and 60),
  constraint api_keys_scopes_ok check (scopes <@ array['read', 'wallet']::text[] and cardinality(scopes) >= 1)
);

create table if not exists public.api_audit (
  id uuid primary key default gen_random_uuid(),
  key_id uuid references public.api_keys(id) on delete set null,
  action text not null,
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.api_idempotency (
  key_id uuid not null references public.api_keys(id) on delete cascade,
  idempotency_key text not null,
  response jsonb not null,
  created_at timestamptz not null default now(),
  primary key (key_id, idempotency_key),
  constraint api_idempotency_key_len check (char_length(idempotency_key) between 8 and 120)
);

create index if not exists api_audit_created_idx on public.api_audit (created_at desc);

alter table public.api_keys enable row level security;
alter table public.api_audit enable row level security;
alter table public.api_idempotency enable row level security;

revoke all on public.api_keys from anon, authenticated, public;
revoke all on public.api_audit from anon, authenticated, public;
revoke all on public.api_idempotency from anon, authenticated, public;
