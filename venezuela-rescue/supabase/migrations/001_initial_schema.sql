-- ============================================================
-- ReencuentroVE — Initial Schema
-- Paste this entire file into the Supabase SQL Editor and run.
-- ============================================================

-- ─── SURVIVORS ────────────────────────────────────────────────
create table if not exists survivors (
  id             uuid primary key default gen_random_uuid(),
  full_name      text not null,
  age            int,
  gender         text,
  cedula         text,
  location_found text,
  shelter_id     text,
  status         text not null default 'rescued',
  photo_url      text,
  registered_by  uuid references auth.users(id),
  notes          text,
  created_at     timestamptz default now(),
  updated_at     timestamptz default now()
);

create index if not exists survivors_full_name_idx
  on survivors using gin(to_tsvector('spanish', full_name));

create index if not exists survivors_cedula_idx on survivors(cedula);

-- Auto-update updated_at on row change
create or replace function update_updated_at_column()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger survivors_updated_at
  before update on survivors
  for each row execute function update_updated_at_column();

-- ─── EXTERNAL PERSONS (synced from external sources) ──────────
create table if not exists external_persons (
  id                  uuid primary key default gen_random_uuid(),
  source              text not null,
  source_id           text not null,
  full_name           text not null,
  age                 int,
  gender              text,
  cedula              text,
  last_seen_location  text,
  current_location    text,
  photo_url           text,
  status              text not null default 'missing',
  is_minor            boolean default false,
  reported_by_contact text,
  source_url          text,
  raw_json            jsonb,
  dedup_cluster_id    text,
  synced_at           timestamptz default now(),
  unique(source, source_id)
);

create index if not exists external_persons_name_idx
  on external_persons using gin(to_tsvector('spanish', full_name));

create index if not exists external_persons_cedula_idx   on external_persons(cedula);
create index if not exists external_persons_source_idx   on external_persons(source);
create index if not exists external_persons_is_minor_idx on external_persons(is_minor);

-- ─── MAP PINS ─────────────────────────────────────────────────
create table if not exists map_pins (
  id           uuid primary key default gen_random_uuid(),
  lat          double precision not null,
  lng          double precision not null,
  category     text not null,
  urgency      text not null default 'medium',
  description  text,
  verified     boolean default false,
  submitted_by uuid references auth.users(id),
  resolved_at  timestamptz,
  created_at   timestamptz default now()
);

create index if not exists map_pins_category_idx on map_pins(category);
create index if not exists map_pins_urgency_idx  on map_pins(urgency);

-- ─── MATCH ALERTS ─────────────────────────────────────────────
create table if not exists match_alerts (
  id                 uuid primary key default gen_random_uuid(),
  survivor_id        uuid references survivors(id),
  external_person_id uuid references external_persons(id),
  match_score        float not null,
  notified_at        timestamptz,
  status             text default 'pending',
  confirmed_by       uuid references auth.users(id),
  created_at         timestamptz default now()
);

-- ─── ROW LEVEL SECURITY ───────────────────────────────────────

-- survivors
alter table survivors enable row level security;

create policy "Public can read survivors"
  on survivors for select using (true);

create policy "Authenticated users can insert survivors"
  on survivors for insert
  with check (auth.role() = 'authenticated');

create policy "Registered by user can update"
  on survivors for update
  using (auth.uid() = registered_by);

-- external_persons
alter table external_persons enable row level security;

create policy "Public can read external persons"
  on external_persons for select using (true);

-- Service-role inserts/updates are allowed without a policy because
-- the admin client bypasses RLS entirely.

-- map_pins
alter table map_pins enable row level security;

create policy "Public can read pins"
  on map_pins for select using (true);

create policy "Authenticated users can insert pins"
  on map_pins for insert
  with check (auth.role() = 'authenticated');

-- match_alerts
alter table match_alerts enable row level security;

create policy "Authenticated users can read alerts"
  on match_alerts for select
  using (auth.role() = 'authenticated');
