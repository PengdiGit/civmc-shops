-- market_now(include_unknown boolean default false) was added as a new overload next to the old
-- zero-arg market_now(), so every call with no args ("market_now() is not unique") failed. That
-- silently broke take_market_snapshot(): market_history and shop_honesty_history stopped updating
-- on 2026-10-13. The boolean version covers zero-arg calls through its default, so drop the old one.
drop function if exists public.market_now();
