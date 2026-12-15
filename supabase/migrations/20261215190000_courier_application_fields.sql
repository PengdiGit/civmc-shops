alter table courier_applications
  add column if not exists reason text,
  add column if not exists residence text,
  add column if not exists other_info text;
