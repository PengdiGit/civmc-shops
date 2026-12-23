-- Discord basket and the bot secret used by the CivShops Discord bot.
-- The website basket stays in the browser. These tables are service-role only.

create table if not exists public.discord_bot_settings (
  id integer primary key check (id = 1),
  bot_secret text not null,
  updated_at timestamptz not null default now()
);

insert into public.discord_bot_settings (id, bot_secret)
values (1, encode(gen_random_bytes(32), 'hex'))
on conflict (id) do nothing;

create table if not exists public.discord_basket_items (
  user_id uuid not null references public.profiles (id) on delete cascade,
  listing_id bigint not null references public.listings (id) on delete cascade,
  quantity integer not null check (quantity >= 1 and quantity <= 100000),
  updated_at timestamptz not null default now(),
  primary key (user_id, listing_id)
);

create index if not exists discord_basket_items_listing_id_idx
  on public.discord_basket_items (listing_id);

alter table public.discord_bot_settings enable row level security;
alter table public.discord_basket_items enable row level security;

revoke all on table public.discord_bot_settings from anon, authenticated, public;
revoke all on table public.discord_basket_items from anon, authenticated, public;

grant select on table public.discord_bot_settings to service_role;
grant select, insert, update, delete on table public.discord_basket_items to service_role;
