-- Week 2 day 4: My coffee. Price fix requests, bag releases from the
-- warehouse, and views for the roaster's contracts and totals.
--
-- How it works (decided 2026-12-12):
--   * Fix price: the roaster asks (request_price_fix); an admin enters the
--     A$/kg (fix_contract_price). Who carries the exchange-rate risk until
--     then is still to be decided.
--   * Release bags: the roaster asks for N bags (request_release), which
--     come off the contract's bags left straight away; an admin marks the
--     release dispatched (dispatch_release) and the bags count as delivered.
--   * A C + differential contract must have its price fixed before release.
--
-- New error codes (others: reservation_functions, admin_operations,
-- lot_page_and_samples):
--   HT011  contract not found, or not yours
--   HT012  the price is already fixed, or the contract has a fixed price
--   HT013  a price fix has already been asked for
--   HT014  the coffee isn't in the warehouse yet
--   HT015  fix the price before releasing bags
--   HT016  not enough bags left on the contract
--   HT017  release not found, or not waiting to be dispatched

-- ---------------------------------------------------------------------------
-- Price fix requests
-- ---------------------------------------------------------------------------

create type public.price_fix_request_status as enum ('open', 'done', 'cancelled');

create table public.price_fix_requests (
  id uuid primary key default gen_random_uuid(),
  contract_id uuid not null references public.contracts (id),
  roaster_id uuid not null references public.roasters (id),
  requested_by uuid references auth.users (id) on delete set null,
  note text check (char_length(note) <= 500),
  status public.price_fix_request_status not null default 'open',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index price_fix_requests_contract_id_idx on public.price_fix_requests (contract_id);
create index price_fix_requests_roaster_id_idx on public.price_fix_requests (roaster_id);
create index price_fix_requests_requested_by_idx on public.price_fix_requests (requested_by);
create unique index price_fix_requests_one_open_idx
  on public.price_fix_requests (contract_id) where status = 'open';

create trigger set_updated_at before update on public.price_fix_requests
  for each row execute function public.set_updated_at();

alter table public.price_fix_requests enable row level security;

create policy "roasters read own fix requests, admins read all" on public.price_fix_requests
  for select to authenticated
  using (roaster_id = (select public.current_roaster_id()) or (select public.is_admin()));

revoke insert, update, delete, truncate on public.price_fix_requests from anon, authenticated;

-- ---------------------------------------------------------------------------
-- Releases: bags sent out of the warehouse to the roaster
-- ---------------------------------------------------------------------------

create type public.release_method as enum ('pickup', 'delivery');
create type public.release_status as enum ('requested', 'dispatched', 'cancelled');

create table public.releases (
  id uuid primary key default gen_random_uuid(),
  contract_id uuid not null references public.contracts (id),
  roaster_id uuid not null references public.roasters (id),
  requested_by uuid references auth.users (id) on delete set null,
  bags integer not null check (bags > 0),
  method public.release_method not null,
  preferred_on date not null,
  note text check (char_length(note) <= 500),
  status public.release_status not null default 'requested',
  dispatched_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint releases_dispatched_has_date
    check (status <> 'dispatched' or dispatched_on is not null)
);

create index releases_contract_id_idx on public.releases (contract_id);
create index releases_roaster_id_idx on public.releases (roaster_id);
create index releases_requested_by_idx on public.releases (requested_by);

create trigger set_updated_at before update on public.releases
  for each row execute function public.set_updated_at();

alter table public.releases enable row level security;

create policy "roasters read own releases, admins read all" on public.releases
  for select to authenticated
  using (roaster_id = (select public.current_roaster_id()) or (select public.is_admin()));

revoke insert, update, delete, truncate on public.releases from anon, authenticated;

-- ---------------------------------------------------------------------------
-- Functions. Lock order: contract row, then release row.
-- ---------------------------------------------------------------------------

-- The caller's own contract, locked; raises HT011 if it isn't theirs.
create function public.lock_own_contract(p_contract_id uuid)
returns public.contracts
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_roaster_id uuid := public.current_roaster_id();
  v_contract public.contracts;
begin
  if v_roaster_id is null then
    raise exception 'Your login is not linked to a roaster business'
      using errcode = '42501';
  end if;

  select * into v_contract
  from public.contracts
  where id = p_contract_id and roaster_id = v_roaster_id
  for update;

  if not found then
    raise exception 'Contract % not found', p_contract_id
      using errcode = 'HT011';
  end if;
  return v_contract;
end;
$$;

revoke execute on function public.lock_own_contract(uuid) from public, anon, authenticated;

create function public.request_price_fix(p_contract_id uuid, p_note text default null)
returns public.price_fix_requests
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_contract public.contracts := public.lock_own_contract(p_contract_id);
  v_request public.price_fix_requests;
begin
  if v_contract.pricing_type <> 'differential' or v_contract.price_aud_per_kg is not null then
    raise exception 'This contract''s price is already fixed'
      using errcode = 'HT012';
  end if;
  if v_contract.status <> 'active' then
    raise exception 'Contract % is not active', p_contract_id
      using errcode = 'HT011';
  end if;

  insert into public.price_fix_requests (contract_id, roaster_id, requested_by, note)
  values (p_contract_id, v_contract.roaster_id, auth.uid(), nullif(btrim(p_note), ''))
  returning * into v_request;
  return v_request;
exception
  when unique_violation then
    raise exception 'You''ve already asked to fix this price'
      using errcode = 'HT013';
end;
$$;

-- Admin only: set the A$/kg on a C + differential contract and close its
-- fix request.
create function public.fix_contract_price(p_contract_id uuid, p_price_aud_per_kg numeric)
returns public.contracts
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_contract public.contracts;
begin
  if auth.uid() is not null and not public.is_admin() then
    raise exception 'Only admins can fix prices'
      using errcode = '42501';
  end if;
  if p_price_aud_per_kg is null or p_price_aud_per_kg <= 0 then
    raise exception 'Price must be more than 0'
      using errcode = '22023';
  end if;

  select * into v_contract from public.contracts where id = p_contract_id for update;
  if not found then
    raise exception 'Contract % not found', p_contract_id
      using errcode = 'HT011';
  end if;
  if v_contract.pricing_type <> 'differential' or v_contract.price_aud_per_kg is not null then
    raise exception 'This contract''s price is already fixed'
      using errcode = 'HT012';
  end if;

  update public.contracts
  set price_aud_per_kg = p_price_aud_per_kg, price_fixed_at = now()
  where id = p_contract_id
  returning * into v_contract;

  update public.price_fix_requests
  set status = 'done'
  where contract_id = p_contract_id and status = 'open';

  return v_contract;
end;
$$;

create function public.request_release(
  p_contract_id uuid,
  p_bags integer,
  p_method public.release_method,
  p_preferred_on date,
  p_note text default null
) returns public.releases
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_contract public.contracts := public.lock_own_contract(p_contract_id);
  v_stage public.lot_stage;
  v_left integer;
  v_release public.releases;
begin
  if v_contract.status <> 'active' then
    raise exception 'Contract % is not active', p_contract_id
      using errcode = 'HT011';
  end if;
  if p_bags is null or p_bags < 1 then
    raise exception 'Bags must be 1 or more'
      using errcode = '22023';
  end if;
  if p_method is null or p_preferred_on is null or p_preferred_on < current_date then
    raise exception 'Choose pickup or delivery and a date from today on'
      using errcode = '22023';
  end if;

  select stage into v_stage from public.lots_with_stage where id = v_contract.lot_id;
  if v_stage is distinct from 'in_store' then
    raise exception 'This coffee isn''t in the warehouse yet'
      using errcode = 'HT014';
  end if;

  if v_contract.price_aud_per_kg is null then
    raise exception 'Fix the price before releasing bags'
      using errcode = 'HT015';
  end if;

  -- The contract row is locked, so two releases can't both take the last bags.
  select v_contract.bags - coalesce(sum(bags), 0) into v_left
  from public.releases
  where contract_id = p_contract_id and status <> 'cancelled';

  if p_bags > v_left then
    raise exception 'Only % bags left on this contract', v_left
      using errcode = 'HT016';
  end if;

  insert into public.releases (
    contract_id, roaster_id, requested_by, bags, method, preferred_on, note
  ) values (
    p_contract_id, v_contract.roaster_id, auth.uid(), p_bags, p_method, p_preferred_on,
    nullif(btrim(p_note), '')
  )
  returning * into v_release;
  return v_release;
end;
$$;

-- Admin only: the bags have left the warehouse. Completes the contract once
-- every bag has been dispatched.
create function public.dispatch_release(p_release_id uuid, p_on date default current_date)
returns public.releases
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_contract_id uuid;
  v_release public.releases;
  v_dispatched integer;
begin
  if auth.uid() is not null and not public.is_admin() then
    raise exception 'Only admins can dispatch releases'
      using errcode = '42501';
  end if;

  select contract_id into v_contract_id from public.releases where id = p_release_id;
  -- Lock order: contract, then release.
  perform 1 from public.contracts where id = v_contract_id for update;
  select * into v_release from public.releases where id = p_release_id for update;

  if not found or v_release.status <> 'requested' then
    raise exception 'Release % is not waiting to be dispatched', p_release_id
      using errcode = 'HT017';
  end if;

  update public.releases
  set status = 'dispatched', dispatched_on = coalesce(p_on, current_date)
  where id = p_release_id
  returning * into v_release;

  select coalesce(sum(bags), 0) into v_dispatched
  from public.releases
  where contract_id = v_contract_id and status = 'dispatched';

  update public.contracts
  set status = 'completed'
  where id = v_contract_id and status = 'active' and bags = v_dispatched;

  return v_release;
end;
$$;

-- The roaster (their own, while requested) or an admin cancels a release;
-- the bags go back to the contract.
create function public.cancel_release(p_release_id uuid)
returns public.releases
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_contract_id uuid;
  v_release public.releases;
begin
  select contract_id into v_contract_id from public.releases where id = p_release_id;
  perform 1 from public.contracts where id = v_contract_id for update;
  select * into v_release from public.releases where id = p_release_id for update;

  if not found
     or (auth.uid() is not null
         and not public.is_admin()
         and v_release.roaster_id is distinct from public.current_roaster_id())
     or v_release.status <> 'requested' then
    raise exception 'Release % is not waiting to be dispatched', p_release_id
      using errcode = 'HT017';
  end if;

  update public.releases set status = 'cancelled' where id = p_release_id
  returning * into v_release;
  return v_release;
end;
$$;

revoke execute on function
  public.request_price_fix(uuid, text),
  public.fix_contract_price(uuid, numeric),
  public.request_release(uuid, integer, public.release_method, date, text),
  public.dispatch_release(uuid, date),
  public.cancel_release(uuid)
from public, anon;

grant execute on function
  public.request_price_fix(uuid, text),
  public.fix_contract_price(uuid, numeric),
  public.request_release(uuid, integer, public.release_method, date, text),
  public.dispatch_release(uuid, date),
  public.cancel_release(uuid)
to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Views for My coffee. security_invoker: roasters see their own rows only.
-- ---------------------------------------------------------------------------

-- One row per contract, with lot details and bag counts.
create view public.my_contracts
with (security_invoker = true) as
select
  c.id,
  c.roaster_id,
  c.lot_id,
  l.code as lot_code,
  l.region,
  l.variety,
  l.process,
  l.stage,
  s.export_month,
  l.eta_on,
  l.arrived_on,
  c.bags,
  c.pricing_type,
  c.price_aud_per_kg,
  c.differential_usc_per_lb,
  c.price_fixed_at,
  c.status,
  c.signed_on,
  coalesce(r.dispatched, 0)::integer as delivered_bags,
  coalesce(r.requested, 0)::integer as releasing_bags,
  (c.bags - coalesce(r.dispatched, 0) - coalesce(r.requested, 0))::integer as bags_left,
  exists (
    select 1 from public.price_fix_requests f
    where f.contract_id = c.id and f.status = 'open'
  ) as fix_requested
from public.contracts c
join public.lots_with_stage l on l.id = c.lot_id
left join public.shipments s on s.id = l.shipment_id
left join lateral (
  select
    sum(bags) filter (where status = 'dispatched') as dispatched,
    sum(bags) filter (where status = 'requested') as requested
  from public.releases
  where contract_id = c.id
) r on true
where c.status <> 'cancelled';

-- The four tiles at the top of My coffee, one row per business.
--   on hold:    bags in live holds
--   in transit: contracted bags not yet in the warehouse (in Colombia or on the water)
--   in store:   contracted bags in the warehouse not yet dispatched
--   delivered:  bags dispatched from the warehouse
create view public.my_coffee_totals
with (security_invoker = true) as
with holds as (
  select roaster_id, sum(bags) as bags
  from public.reservations
  where status = 'held' and expires_at > now()
  group by roaster_id
),
contracted as (
  select
    roaster_id,
    sum(bags) filter (where stage is distinct from 'in_store') as in_transit,
    sum(bags - delivered_bags) filter (where stage = 'in_store') as in_store,
    sum(delivered_bags) as delivered
  from public.my_contracts
  group by roaster_id
)
select
  r.id as roaster_id,
  coalesce(h.bags, 0)::integer as on_hold,
  coalesce(c.in_transit, 0)::integer as in_transit,
  coalesce(c.in_store, 0)::integer as in_store,
  coalesce(c.delivered, 0)::integer as delivered
from public.roasters r
left join holds h on h.roaster_id = r.id
left join contracted c on c.roaster_id = r.id;

revoke insert, update, delete, truncate on public.my_contracts, public.my_coffee_totals
  from anon, authenticated;
