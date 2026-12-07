-- Login and access rules.
--
-- Who is who:
--   * admins: people who run Harvesttown (several allowed).
--   * roaster_members: logins that belong to a roaster business (several per
--     business; one business per login).
--   * Anyone else, logged in or not, sees nothing.
--
-- Roasters are invited by an admin (self sign-up is off in config.jsonc).
-- After inviting, the admin site adds a roaster_members row for the new user.
--
-- Writes to reservations and contracts only happen through the reservation
-- functions, which check who is calling. Nobody writes those tables directly.

-- ---------------------------------------------------------------------------
-- Admins and roaster members
-- ---------------------------------------------------------------------------

create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.roaster_members (
  user_id uuid primary key references auth.users (id) on delete cascade,
  roaster_id uuid not null references public.roasters (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index roaster_members_roaster_id_idx on public.roaster_members (roaster_id);

alter table public.admins enable row level security;
alter table public.roaster_members enable row level security;

-- ---------------------------------------------------------------------------
-- Who is calling? Used by the policies and functions below.
-- security definer so they can read admins/roaster_members regardless of the
-- caller's own access to those tables.
-- ---------------------------------------------------------------------------

create function public.is_admin() returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

create function public.current_roaster_id() returns uuid
language sql stable security definer
set search_path = ''
as $$
  select roaster_id from public.roaster_members where user_id = auth.uid();
$$;

revoke execute on function public.is_admin(), public.current_roaster_id() from public, anon;
grant execute on function public.is_admin(), public.current_roaster_id() to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Lots: free_bags is managed by the database, never set by hand.
--   * New lot: free_bags starts equal to total_bags.
--   * Changing total_bags moves free_bags by the same amount (and fails if
--     that would take free_bags below zero, i.e. below what is already held).
-- ---------------------------------------------------------------------------

create function public.lots_manage_free_bags() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.free_bags := coalesce(new.free_bags, new.total_bags);
  elsif new.total_bags <> old.total_bags then
    new.free_bags := new.free_bags + (new.total_bags - old.total_bags);
  end if;
  return new;
end;
$$;

create trigger lots_manage_free_bags before insert or update on public.lots
  for each row execute function public.lots_manage_free_bags();

-- App users may write every lot column except free_bags (and the
-- automatic id and timestamps).
revoke insert, update on public.lots from anon, authenticated;
grant insert (code, farm_id, shipment_id, region, variety, process, altitude_masl, sca_score,
              tasting_notes, bag_weight_kg, total_bags, price_aud_per_kg,
              differential_usc_per_lb, purchased_on, milled_on, is_published)
  on public.lots to authenticated;
grant update (code, farm_id, shipment_id, region, variety, process, altitude_masl, sca_score,
              tasting_notes, bag_weight_kg, total_bags, price_aud_per_kg,
              differential_usc_per_lb, purchased_on, milled_on, is_published)
  on public.lots to authenticated;

-- Reservations and contracts: read-only for app users; changes go through
-- the functions.
revoke insert, update, delete on public.reservations, public.contracts from anon, authenticated;
revoke insert, update, delete on public.admins, public.roaster_members from anon;

-- ---------------------------------------------------------------------------
-- Policies (row level security). Everything is for logged-in users only:
-- anon has no policies, so it sees nothing.
-- ---------------------------------------------------------------------------

-- Settings: readable by roasters and admins, changed by admins.
create policy "roasters and admins read settings" on public.app_settings
  for select to authenticated
  using ((select public.current_roaster_id()) is not null or (select public.is_admin()));
create policy "admins update settings" on public.app_settings
  for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- Catalogue tables: readable by roasters and admins, managed by admins.
create policy "roasters and admins read warehouses" on public.warehouses
  for select to authenticated
  using ((select public.current_roaster_id()) is not null or (select public.is_admin()));
create policy "admins manage warehouses" on public.warehouses
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "roasters and admins read farms" on public.farms
  for select to authenticated
  using ((select public.current_roaster_id()) is not null or (select public.is_admin()));
create policy "admins manage farms" on public.farms
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "roasters and admins read shipments" on public.shipments
  for select to authenticated
  using ((select public.current_roaster_id()) is not null or (select public.is_admin()));
create policy "admins manage shipments" on public.shipments
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- Lots: roasters see published lots only; admins see and manage all.
create policy "roasters read published lots" on public.lots
  for select to authenticated
  using (is_published and (select public.current_roaster_id()) is not null);
create policy "admins manage lots" on public.lots
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- Roasters: a roaster sees only their own business; admins manage all.
create policy "roasters read their own business" on public.roasters
  for select to authenticated
  using (id = (select public.current_roaster_id()));
create policy "admins manage roasters" on public.roasters
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- Members: a roaster sees who else is in their business; admins manage all.
create policy "roasters read their own team" on public.roaster_members
  for select to authenticated
  using (roaster_id = (select public.current_roaster_id()));
create policy "admins manage roaster members" on public.roaster_members
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- Admins: only admins can see the admin list. Adding an admin is done in
-- SQL or by server code, not from the apps.
create policy "admins read admins" on public.admins
  for select to authenticated
  using ((select public.is_admin()));

-- Reservations and contracts: a roaster sees their own; admins see all.
create policy "roasters read own reservations, admins read all" on public.reservations
  for select to authenticated
  using (roaster_id = (select public.current_roaster_id()) or (select public.is_admin()));

create policy "roasters read own contracts, admins read all" on public.contracts
  for select to authenticated
  using (roaster_id = (select public.current_roaster_id()) or (select public.is_admin()));

-- ---------------------------------------------------------------------------
-- Reservation functions, now aware of who is calling.
--
-- Callers:
--   * a roaster: acts for their own business only.
--   * an admin: may act for any roaster (e.g. a phone order).
--   * trusted server code (service role or postgres, no logged-in user):
--     may act for any roaster. Anonymous API users cannot call these.
--
-- security definer: the functions write reservations and lots on the
-- caller's behalf, after checking the caller is allowed to.
-- Error codes as in the reservation_functions migration, plus:
--   42501  not allowed (standard "insufficient privilege")
-- ---------------------------------------------------------------------------

drop function public.reserve_bags(uuid, uuid, integer, public.pricing_type);

create function public.reserve_bags(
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

-- Roasters may cancel their own live holds; admins and server code any.
-- Someone else's hold is reported as "not found" so its existence isn't revealed.
create or replace function public.cancel_reservation(p_reservation_id uuid)
returns public.reservations
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_lot_id uuid;
  v_roaster_id uuid;
  v_reservation public.reservations;
begin
  select lot_id, roaster_id into v_lot_id, v_roaster_id
  from public.reservations
  where id = p_reservation_id;

  if not found
     or (auth.uid() is not null
         and not public.is_admin()
         and v_roaster_id is distinct from public.current_roaster_id()) then
    raise exception 'Reservation % not found', p_reservation_id
      using errcode = 'HT004';
  end if;

  -- Lot first, then reservation (lock order).
  perform 1 from public.lots where id = v_lot_id for update;

  select * into v_reservation
  from public.reservations
  where id = p_reservation_id
  for update;

  if v_reservation.status <> 'held' then
    raise exception 'Reservation is %, not held', v_reservation.status
      using errcode = 'HT005';
  end if;

  update public.reservations
  set status = 'cancelled', cancelled_at = now()
  where id = p_reservation_id
  returning * into v_reservation;

  update public.lots
  set free_bags = free_bags + v_reservation.bags
  where id = v_lot_id;

  return v_reservation;
end;
$$;

-- Only admins (and server code) confirm holds into contracts.
create or replace function public.confirm_reservation(p_reservation_id uuid)
returns public.contracts
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_reservation public.reservations;
  v_contract public.contracts;
begin
  if auth.uid() is not null and not public.is_admin() then
    raise exception 'Only an admin can confirm a reservation'
      using errcode = '42501';
  end if;

  select * into v_reservation
  from public.reservations
  where id = p_reservation_id
  for update;

  if not found then
    raise exception 'Reservation % not found', p_reservation_id
      using errcode = 'HT004';
  end if;

  if v_reservation.status <> 'held' then
    raise exception 'Reservation is %, not held', v_reservation.status
      using errcode = 'HT005';
  end if;

  if v_reservation.expires_at <= now() then
    raise exception 'Hold expired at %', v_reservation.expires_at
      using errcode = 'HT005';
  end if;

  update public.reservations
  set status = 'confirmed', confirmed_at = now()
  where id = p_reservation_id;

  insert into public.contracts (
    reservation_id, lot_id, roaster_id, bags, pricing_type,
    price_aud_per_kg, differential_usc_per_lb, price_fixed_at
  ) values (
    v_reservation.id, v_reservation.lot_id, v_reservation.roaster_id, v_reservation.bags,
    v_reservation.pricing_type,
    case when v_reservation.pricing_type = 'fixed' then v_reservation.price_aud_per_kg end,
    v_reservation.differential_usc_per_lb,
    case when v_reservation.pricing_type = 'fixed' then v_reservation.created_at end
  )
  returning * into v_contract;

  return v_contract;
end;
$$;

-- Logged-in users may call reserve/cancel/confirm (each checks the caller).
-- expire_holds and hold_hours_for stay server-only.
revoke execute on function
  public.reserve_bags(uuid, integer, public.pricing_type, uuid),
  public.cancel_reservation(uuid),
  public.confirm_reservation(uuid)
from public, anon;

grant execute on function
  public.reserve_bags(uuid, integer, public.pricing_type, uuid),
  public.cancel_reservation(uuid),
  public.confirm_reservation(uuid)
to authenticated, service_role;
