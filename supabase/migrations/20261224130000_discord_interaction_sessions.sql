-- Short-lived Discord button state. The interactions endpoint is stateless,
-- so paging and confirm buttons cannot live in the bot process memory.

create table if not exists public.discord_interaction_sessions (
  id text primary key,
  discord_id text not null,
  payload jsonb not null,
  used boolean not null default false,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists discord_interaction_sessions_expires_at_idx
  on public.discord_interaction_sessions (expires_at);

alter table public.discord_interaction_sessions enable row level security;

revoke all on table public.discord_interaction_sessions from anon, authenticated, public;
grant select, insert, update, delete on table public.discord_interaction_sessions to service_role;
