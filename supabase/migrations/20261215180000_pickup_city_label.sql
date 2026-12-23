-- Optional pickup city/label for custom (non–P.O.) pickup points, mirroring drop-off.
alter table deliveries
  add column if not exists pickup_city text,
  add column if not exists pickup_label text;
