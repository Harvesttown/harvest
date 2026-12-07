-- Core schema: warehouses, farms, shipments (containers), lots, roasters,
-- reservations and contracts.
--
-- Row level security is enabled on every table with no policies yet, so the
-- API exposes nothing until Day 4 adds policies. The service role and
-- migrations/seed (postgres) bypass RLS.

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

create function public.set_updated_at() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------

create type public.coffee_process as enum ('washed', 'honey', 'natural', 'anaerobic', 'other');
create type public.producer_type as enum ('farm', 'cooperative');
-- A shipment is one container: filling at origin, on the water, then in store.
create type public.shipment_status as enum ('filling', 'on_the_water', 'arrived');
create type public.lot_stage as enum ('at_origin', 'on_the_water', 'in_store');
create type public.reservation_status as enum ('held', 'confirmed', 'cancelled', 'expired');
create type public.pricing_type as enum ('fixed', 'differential');
create type public.contract_status as enum ('active', 'completed', 'cancelled');

-- ---------------------------------------------------------------------------
-- Settings (single row)
-- ---------------------------------------------------------------------------

create table public.app_settings (
  id boolean primary key default true check (id),
  default_hold_hours integer not null default 48 check (default_hold_hours > 0),
  updated_at timestamptz not null default now()
);

insert into public.app_settings default values;

-- ---------------------------------------------------------------------------
-- Warehouses: Adelaide for now; more cities and countries later.
-- ---------------------------------------------------------------------------

create table public.warehouses (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  city text not null,
  country_code char(2) not null default 'AU',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (name)
);

-- ---------------------------------------------------------------------------
-- Farms and cooperatives
-- ---------------------------------------------------------------------------

create table public.farms (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  producer_type public.producer_type not null default 'farm',
  region text not null,
  municipality text,
  country_code char(2) not null default 'CO',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Shipments (one container each)
-- ---------------------------------------------------------------------------

create table public.shipments (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  export_month date not null check (export_month = date_trunc('month', export_month)::date),
  dry_mill text,
  container_size_ft integer not null default 20 check (container_size_ft in (20, 40)),
  capacity_bags integer not null check (capacity_bags > 0),
  origin_port text not null default 'Buenaventura',
  destination_warehouse_id uuid not null references public.warehouses (id),
  status public.shipment_status not null default 'filling',
  departed_on date,
  eta_on date,
  arrived_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint shipments_departed_has_date
    check (status = 'filling' or departed_on is not null),
  constraint shipments_arrived_has_date
    check (status <> 'arrived' or arrived_on is not null)
);

create index shipments_destination_warehouse_id_idx on public.shipments (destination_warehouse_id);

-- ---------------------------------------------------------------------------
-- Lots
-- ---------------------------------------------------------------------------

create table public.lots (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  farm_id uuid not null references public.farms (id),
  shipment_id uuid references public.shipments (id),
  region text not null,
  variety text not null,
  process public.coffee_process not null,
  altitude_masl integer check (altitude_masl between 0 and 3000),
  sca_score numeric(4, 2) check (sca_score between 0 and 100),
  tasting_notes text,
  bag_weight_kg numeric(5, 2) not null default 70 check (bag_weight_kg > 0),
  total_bags integer not null check (total_bags > 0),
  -- Bags not held or sold. Kept as a column so reservations can lock the row
  -- and check stock in one transaction (Day 3: reserve_bags).
  free_bags integer not null,
  -- Offered prices; a contract copies the price at the time it is made.
  price_aud_per_kg numeric(10, 2) check (price_aud_per_kg > 0),
  differential_usc_per_lb numeric(10, 2),
  purchased_on date,
  milled_on date,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint lots_free_bags_not_negative check (free_bags >= 0),
  constraint lots_free_bags_within_total check (free_bags <= total_bags)
);

create index lots_farm_id_idx on public.lots (farm_id);
create index lots_shipment_id_idx on public.lots (shipment_id);

-- ---------------------------------------------------------------------------
-- Roasters
-- ---------------------------------------------------------------------------

create table public.roasters (
  id uuid primary key default gen_random_uuid(),
  business_name text not null,
  abn text,
  contact_name text,
  contact_email text not null,
  city text,
  -- Per-roaster hold length; null means app_settings.default_hold_hours.
  hold_hours integer check (hold_hours > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Reservations (holds) and contracts
-- ---------------------------------------------------------------------------

create table public.reservations (
  id uuid primary key default gen_random_uuid(),
  lot_id uuid not null references public.lots (id),
  roaster_id uuid not null references public.roasters (id),
  bags integer not null check (bags > 0),
  status public.reservation_status not null default 'held',
  -- Fixed when the hold is created, so changing a roaster's hold length
  -- only affects new holds.
  expires_at timestamptz not null,
  confirmed_at timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint reservations_confirmed_has_time
    check (status <> 'confirmed' or confirmed_at is not null)
);

create index reservations_lot_id_idx on public.reservations (lot_id);
create index reservations_roaster_id_idx on public.reservations (roaster_id);
create index reservations_held_expires_at_idx on public.reservations (expires_at)
  where status = 'held';

create table public.contracts (
  id uuid primary key default gen_random_uuid(),
  reservation_id uuid unique references public.reservations (id),
  lot_id uuid not null references public.lots (id),
  roaster_id uuid not null references public.roasters (id),
  bags integer not null check (bags > 0),
  pricing_type public.pricing_type not null,
  -- Fixed contracts have a price from the start; differential contracts get
  -- one when the roaster fixes it (must happen before release).
  price_aud_per_kg numeric(10, 2) check (price_aud_per_kg > 0),
  differential_usc_per_lb numeric(10, 2),
  price_fixed_at timestamptz,
  status public.contract_status not null default 'active',
  signed_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint contracts_fixed_has_price
    check (pricing_type <> 'fixed' or price_aud_per_kg is not null),
  constraint contracts_differential_has_differential
    check (pricing_type <> 'differential' or differential_usc_per_lb is not null),
  constraint contracts_price_and_fixed_at_together
    check ((price_aud_per_kg is null) = (price_fixed_at is null))
);

create index contracts_lot_id_idx on public.contracts (lot_id);
create index contracts_roaster_id_idx on public.contracts (roaster_id);

-- ---------------------------------------------------------------------------
-- Derived values
-- ---------------------------------------------------------------------------

-- Hold length for a roaster: their override, else the app default.
create function public.hold_hours_for(p_roaster_id uuid) returns integer
language sql stable
set search_path = ''
as $$
  select coalesce(
    (select r.hold_hours from public.roasters r where r.id = p_roaster_id),
    (select s.default_hold_hours from public.app_settings s)
  );
$$;

-- A lot's stage comes from its shipment so the two can never disagree.
create view public.lots_with_stage
with (security_invoker = true) as
select
  l.*,
  case s.status
    when 'on_the_water' then 'on_the_water'::public.lot_stage
    when 'arrived' then 'in_store'::public.lot_stage
    else 'at_origin'::public.lot_stage
  end as stage,
  s.departed_on,
  s.eta_on,
  s.arrived_on,
  s.destination_warehouse_id
from public.lots l
left join public.shipments s on s.id = l.shipment_id;

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------

create trigger set_updated_at before update on public.app_settings
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.warehouses
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.farms
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.shipments
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.lots
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.roasters
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.reservations
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.contracts
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row level security: on everywhere, policies come on Day 4.
-- ---------------------------------------------------------------------------

alter table public.app_settings enable row level security;
alter table public.warehouses enable row level security;
alter table public.farms enable row level security;
alter table public.shipments enable row level security;
alter table public.lots enable row level security;
alter table public.roasters enable row level security;
alter table public.reservations enable row level security;
alter table public.contracts enable row level security;
