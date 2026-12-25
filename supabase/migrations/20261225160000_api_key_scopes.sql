-- Keys can be limited to specific API areas. Older read and wallet scopes still work.

alter table public.api_keys drop constraint if exists api_keys_scopes_ok;

alter table public.api_keys
  add constraint api_keys_scopes_ok check (
    scopes <@ array[
      'read',
      'wallet',
      'market',
      'shops',
      'listings',
      'accounts',
      'deliveries',
      'wallet_read',
      'wallet_deposit',
      'wallet_withdraw',
      'wallet_transfer',
      'wallet_requests',
      'wallet_request_actions'
    ]::text[]
    and cardinality(scopes) >= 1
  );
