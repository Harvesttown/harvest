-- Week 2 day 3: the lot page, a minimum order per lot, and sample requests.
--
-- New error codes (the full list is in the reservation_functions migration):
--   HT009  fewer bags than the lot's minimum order
--   HT010  this business already has an open sample request for the lot

-- ---------------------------------------------------------------------------
-- Minimum order per lot. When fewer bags are left than the minimum, the
-- roaster takes all that's left, so the last bags always sell and lots don't
-- end in odd leftovers.
-- ---------------------------------------------------------------------------

alter table public.lots
  add column min_bags integer not null default 1 check (min_bags >= 1);

comment on column public.lots.min_bags is
  'Smallest reservation, in bags. If fewer bags are left, a reservation must take them all.';

grant insert (min_bags), update (min_bags) on public.lots to authenticated;

-- Same as before, plus the minimum-order check (marked below).
create or replace function public.reserve_bags(
  p_lot_id uuid,
  p_bags integer,
  p_pricing_type public.pricing_type default 'fixed',
  p_roaster_id uuid default null
) returns public.reservations
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_roaster_id uuid;
  v_lot public.lots;
  v_reservation public.reservations;
begin
  -- Work out which roaster this hold is for.
  if auth.uid() is null or public.is_admin() then
    v_roaster_id := p_roaster_id;
  else
    v_roaster_id := public.current_roaster_id();
    if v_roaster_id is null then
      raise exception 'Your login is not linked to a roaster business'
        using errcode = '42501';
    end if;
    if p_roaster_id is not null and p_roaster_id <> v_roaster_id then
      raise exception 'You can only reserve for your own business'
        using errcode = '42501';
    end if;
  end if;

  if p_bags is null or p_bags < 1 then
    raise exception 'Bags must be 1 or more'
      using errcode = '22023';
  end if;

  if v_roaster_id is null
     or not exists (select 1 from public.roasters where id = v_roaster_id) then
    raise exception 'Roaster % not found', v_roaster_id
      using errcode = 'HT003';
  end if;

  -- Lock the lot. Anyone else reserving this lot waits here until we commit.
  select * into v_lot
  from public.lots
  where id = p_lot_id
  for update;

  if not found or not v_lot.is_published then
    raise exception 'Lot % is not available', p_lot_id
      using errcode = 'HT002';
  end if;

  if v_lot.free_bags < p_bags then
    raise exception 'Only % bags left', v_lot.free_bags
      using errcode = 'HT001',
            detail = format('requested=%s free=%s', p_bags, v_lot.free_bags);
  end if;

  -- New: minimum order, or everything that's left when that's less.
  if p_bags < least(v_lot.min_bags, v_lot.free_bags) then
    raise exception 'The smallest reservation for this lot is % bags',
      least(v_lot.min_bags, v_lot.free_bags)
      using errcode = 'HT009',
            detail = format('requested=%s minimum=%s free=%s',
                            p_bags, v_lot.min_bags, v_lot.free_bags);
  end if;

  if p_pricing_type = 'fixed' and v_lot.price_aud_per_kg is null then
    raise exception 'Lot % has no fixed price', v_lot.code
      using errcode = 'HT006';
  end if;
  if p_pricing_type = 'differential' and v_lot.differential_usc_per_lb is null then
    raise exception 'Lot % has no differential', v_lot.code
      using errcode = 'HT006';
  end if;

  update public.lots
  set free_bags = free_bags - p_bags
  where id = p_lot_id;

  insert into public.reservations (
    lot_id, roaster_id, bags, status, expires_at,
    pricing_type, price_aud_per_kg, differential_usc_per_lb
  ) values (
    p_lot_id, v_roaster_id, p_bags, 'held',
    now() + make_interval(hours => public.hold_hours_for(v_roaster_id)),
    p_pricing_type, v_lot.price_aud_per_kg, v_lot.differential_usc_per_lb
  )
  returning * into v_reservation;

  return v_reservation;
end;
$$;

-- ---------------------------------------------------------------------------
-- Views: rebuilt so they include min_bags, and the catalogue gains what the
-- lot page shows (notes, prices, journey dates, warehouse).
-- ---------------------------------------------------------------------------

drop view public.lot_catalogue;
drop view public.lots_with_stage;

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

create view public.lot_catalogue
with (security_invoker = true) as
select
  l.id,
  l.code,
  l.region,
  l.variety,
  l.process,
  l.altitude_masl,
  l.sca_score,
  l.total_bags,
  l.free_bags,
  l.total_bags - l.free_bags as reserved_bags,
  l.stage,
  f.name as farm_name,
  f.producer_type,
  f.country_code,
  s.export_month,
  l.departed_on,
  l.eta_on,
  l.arrived_on,
  l.min_bags,
  l.bag_weight_kg,
  l.tasting_notes,
  l.price_aud_per_kg,
  l.differential_usc_per_lb,
  l.purchased_on,
  l.milled_on,
  s.origin_port,
  w.name as warehouse_name,
  w.city as warehouse_city
from public.lots_with_stage l
join public.farms f on f.id = l.farm_id
left join public.shipments s on s.id = l.shipment_id
left join public.warehouses w on w.id = l.destination_warehouse_id
where l.is_published;

comment on view public.lot_catalogue is
  'Published lots with farm, stage, bag counts, prices and journey dates, for the roaster app.';

revoke insert, update, delete, truncate on public.lots_with_stage from anon, authenticated;
revoke insert, update, delete, truncate on public.lot_catalogue from anon, authenticated;

-- ---------------------------------------------------------------------------
-- Sample requests: a roaster asks for a sample of a lot; admins send it.
-- ---------------------------------------------------------------------------

create type public.sample_request_status as enum ('open', 'sent', 'cancelled');

create table public.sample_requests (
  id uuid primary key default gen_random_uuid(),
  lot_id uuid not null references public.lots (id),
  roaster_id uuid not null references public.roasters (id),
  requested_by uuid references auth.users (id) on delete set null,
  note text check (char_length(note) <= 500),
  status public.sample_request_status not null default 'open',
  sent_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index sample_requests_lot_id_idx on public.sample_requests (lot_id);
create index sample_requests_roaster_id_idx on public.sample_requests (roaster_id);
create index sample_requests_requested_by_idx on public.sample_requests (requested_by);
-- One open request per business per lot.
create unique index sample_requests_one_open_idx
  on public.sample_requests (lot_id, roaster_id) where status = 'open';

create trigger set_updated_at before update on public.sample_requests
  for each row execute function public.set_updated_at();

alter table public.sample_requests enable row level security;

create policy "roasters read own sample requests, admins read all" on public.sample_requests
  for select to authenticated
  using (roaster_id = (select public.current_roaster_id()) or (select public.is_admin()));
create policy "admins update sample requests" on public.sample_requests
  for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- Roasters create requests only through request_sample; admins only change
-- the status and sent date.
revoke insert, update, delete, truncate on public.sample_requests from anon, authenticated;
grant update (status, sent_on) on public.sample_requests to authenticated;

create function public.request_sample(p_lot_id uuid, p_note text default null)
returns public.sample_requests
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_roaster_id uuid := public.current_roaster_id();
  v_request public.sample_requests;
begin
  if v_roaster_id is null then
    raise exception 'Your login is not linked to a roaster business'
      using errcode = '42501';
  end if;

  if not exists (select 1 from public.lots where id = p_lot_id and is_published) then
    raise exception 'Lot % is not available', p_lot_id
      using errcode = 'HT002';
  end if;

  insert into public.sample_requests (lot_id, roaster_id, requested_by, note)
  values (p_lot_id, v_roaster_id, auth.uid(), nullif(btrim(p_note), ''))
  returning * into v_request;

  return v_request;
exception
  when unique_violation then
    raise exception 'A sample of this lot is already on its way to you'
      using errcode = 'HT010';
end;
$$;

revoke execute on function public.request_sample(uuid, text) from public, anon;
grant execute on function public.request_sample(uuid, text) to authenticated, service_role;
