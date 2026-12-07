-- Reserving safely: reserve, confirm, cancel and expire holds.
--
-- Stock rule: a lot's free_bags only changes inside these functions, while
-- holding a lock on the lot row. Two roasters reserving the same lot at once
-- are served one after the other, so stock can never be oversold.
--
-- Lock order is always lot row, then reservation row, so these functions
-- cannot deadlock each other.
--
-- Errors use custom SQLSTATE codes so apps can show the right message:
--   HT001  not enough free bags
--   HT002  lot not found or not published
--   HT003  roaster not found
--   HT004  reservation not found
--   HT005  reservation is no longer held (confirmed, cancelled or expired)
--   HT006  lot has no price for the chosen pricing type
--   22023  invalid bag count (standard "invalid parameter value")

-- ---------------------------------------------------------------------------
-- Price is chosen and locked when the hold is made ("Locked today" in the
-- lot screen), then copied to the contract on confirmation.
-- ---------------------------------------------------------------------------

alter table public.reservations
  add column pricing_type public.pricing_type not null default 'fixed',
  add column price_aud_per_kg numeric(10, 2) check (price_aud_per_kg > 0),
  add column differential_usc_per_lb numeric(10, 2);

-- Backfill rows that existed before this migration from their lot's price.
update public.reservations r
set price_aud_per_kg = l.price_aud_per_kg,
    differential_usc_per_lb = l.differential_usc_per_lb
from public.lots l
where l.id = r.lot_id;

alter table public.reservations
  add constraint reservations_fixed_has_price
    check (pricing_type <> 'fixed' or price_aud_per_kg is not null),
  add constraint reservations_differential_has_differential
    check (pricing_type <> 'differential' or differential_usc_per_lb is not null);

-- ---------------------------------------------------------------------------
-- reserve_bags: hold bags on a lot for a roaster.
-- ---------------------------------------------------------------------------

create function public.reserve_bags(
  p_lot_id uuid,
  p_roaster_id uuid,
  p_bags integer,
  p_pricing_type public.pricing_type default 'fixed'
) returns public.reservations
language plpgsql
set search_path = ''
as $$
declare
  v_lot public.lots;
  v_reservation public.reservations;
begin
  if p_bags is null or p_bags < 1 then
    raise exception 'Bags must be 1 or more'
      using errcode = '22023';
  end if;

  if not exists (select 1 from public.roasters where id = p_roaster_id) then
    raise exception 'Roaster % not found', p_roaster_id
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
    p_lot_id, p_roaster_id, p_bags, 'held',
    now() + make_interval(hours => public.hold_hours_for(p_roaster_id)),
    p_pricing_type, v_lot.price_aud_per_kg, v_lot.differential_usc_per_lb
  )
  returning * into v_reservation;

  return v_reservation;
end;
$$;

-- ---------------------------------------------------------------------------
-- cancel_reservation: release a live hold and return its bags.
-- ---------------------------------------------------------------------------

create function public.cancel_reservation(p_reservation_id uuid)
returns public.reservations
language plpgsql
set search_path = ''
as $$
declare
  v_lot_id uuid;
  v_reservation public.reservations;
begin
  select lot_id into v_lot_id
  from public.reservations
  where id = p_reservation_id;

  if not found then
    raise exception 'Reservation % not found', p_reservation_id
      using errcode = 'HT004';
  end if;

  -- Lot first, then reservation (see lock order note at the top).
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

-- ---------------------------------------------------------------------------
-- confirm_reservation: turn a live hold into a contract. The bags were
-- already taken off free_bags when the hold was made.
-- ---------------------------------------------------------------------------

create function public.confirm_reservation(p_reservation_id uuid)
returns public.contracts
language plpgsql
set search_path = ''
as $$
declare
  v_reservation public.reservations;
  v_contract public.contracts;
begin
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

  -- Past its deadline but not yet swept by expire_holds: treat as expired.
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
    -- A differential contract has no A$ price until the roaster fixes it.
    case when v_reservation.pricing_type = 'fixed' then v_reservation.price_aud_per_kg end,
    v_reservation.differential_usc_per_lb,
    case when v_reservation.pricing_type = 'fixed' then v_reservation.created_at end
  )
  returning * into v_contract;

  return v_contract;
end;
$$;

-- ---------------------------------------------------------------------------
-- expire_holds: mark overdue holds expired and return their bags.
-- Run every minute by pg_cron (below). Returns how many holds expired.
-- ---------------------------------------------------------------------------

create function public.expire_holds() returns integer
language plpgsql
set search_path = ''
as $$
declare
  v_count integer;
begin
  -- Lock affected lots first, in a fixed order (see lock order note).
  perform 1
  from public.lots
  where id in (
    select lot_id from public.reservations
    where status = 'held' and expires_at <= now()
  )
  order by id
  for update;

  with expired as (
    update public.reservations
    set status = 'expired'
    where status = 'held' and expires_at <= now()
    returning lot_id, bags
  ),
  per_lot as (
    select lot_id, sum(bags)::integer as bags
    from expired
    group by lot_id
  ),
  returned as (
    update public.lots l
    set free_bags = l.free_bags + per_lot.bags
    from per_lot
    where l.id = per_lot.lot_id
    returning 1
  )
  select count(*) into v_count from expired;

  return v_count;
end;
$$;

-- ---------------------------------------------------------------------------
-- Access: nobody calls these through the API yet. Day 4 decides who may
-- (roasters for their own holds, admins for confirm). Server code using the
-- service role can call them now.
-- ---------------------------------------------------------------------------

revoke execute on function
  public.reserve_bags(uuid, uuid, integer, public.pricing_type),
  public.cancel_reservation(uuid),
  public.confirm_reservation(uuid),
  public.expire_holds(),
  public.hold_hours_for(uuid)
from public, anon, authenticated;

grant execute on function
  public.reserve_bags(uuid, uuid, integer, public.pricing_type),
  public.cancel_reservation(uuid),
  public.confirm_reservation(uuid),
  public.expire_holds(),
  public.hold_hours_for(uuid)
to service_role;

-- ---------------------------------------------------------------------------
-- Schedule: release expired holds every minute.
-- ---------------------------------------------------------------------------

create extension if not exists pg_cron with schema pg_catalog;

select cron.schedule('expire-holds', '* * * * *', $$select public.expire_holds()$$);
