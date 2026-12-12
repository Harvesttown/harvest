-- Admin operations: moving containers through their stages, and keeping a
-- container's lots within its capacity.
--
-- New error codes (others are in the reservation_functions migration):
--   HT007  container can't move to the next stage (already arrived, or a date is wrong)
--   HT008  container is over capacity

-- A container can't arrive before it left.
alter table public.shipments
  add constraint shipments_arrived_after_departed
    check (arrived_on is null or departed_on is null or arrived_on >= departed_on);

-- ---------------------------------------------------------------------------
-- advance_shipment: filling → on the water → arrived. Never backwards.
--   * filling → on_the_water needs the departure date (and optionally an ETA).
--   * on_the_water → arrived needs the arrival date.
-- Admins (and trusted server code) only.
-- ---------------------------------------------------------------------------

create function public.advance_shipment(
  p_shipment_id uuid,
  p_on date,
  p_eta date default null
) returns public.shipments
language plpgsql
set search_path = ''
as $$
declare
  v_shipment public.shipments;
begin
  if auth.uid() is not null and not public.is_admin() then
    raise exception 'Only an admin can move a container'
      using errcode = '42501';
  end if;

  select * into v_shipment
  from public.shipments
  where id = p_shipment_id
  for update;

  if not found then
    raise exception 'Container % not found', p_shipment_id
      using errcode = 'HT007';
  end if;

  if p_on is null then
    raise exception 'A date is required'
      using errcode = 'HT007';
  end if;

  if v_shipment.status = 'filling' then
    if p_eta is not null and p_eta < p_on then
      raise exception 'ETA can''t be before the departure date'
        using errcode = 'HT007';
    end if;
    update public.shipments
    set status = 'on_the_water',
        departed_on = p_on,
        eta_on = coalesce(p_eta, eta_on)
    where id = p_shipment_id
    returning * into v_shipment;

  elsif v_shipment.status = 'on_the_water' then
    if p_on < v_shipment.departed_on then
      raise exception 'Arrival can''t be before departure (%)', v_shipment.departed_on
        using errcode = 'HT007';
    end if;
    update public.shipments
    set status = 'arrived',
        arrived_on = p_on
    where id = p_shipment_id
    returning * into v_shipment;

  else
    raise exception 'Container % has already arrived', v_shipment.reference
      using errcode = 'HT007';
  end if;

  return v_shipment;
end;
$$;

revoke execute on function public.advance_shipment(uuid, date, date) from public, anon;
grant execute on function public.advance_shipment(uuid, date, date) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Capacity: the lots in a container can't add up to more bags than it holds.
-- Checked when a lot is added to a container or its total changes, and when
-- a container's capacity is lowered.
-- ---------------------------------------------------------------------------

-- security definer so the count always includes every lot in the container.
create function public.check_shipment_capacity(p_shipment_id uuid) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_capacity integer;
  v_bags integer;
  v_reference text;
begin
  if p_shipment_id is null then
    return;
  end if;

  select capacity_bags, reference into v_capacity, v_reference
  from public.shipments
  where id = p_shipment_id;

  select coalesce(sum(total_bags), 0) into v_bags
  from public.lots
  where shipment_id = p_shipment_id;

  if v_bags > v_capacity then
    raise exception 'Container % holds % bags; its lots would need %', v_reference, v_capacity, v_bags
      using errcode = 'HT008';
  end if;
end;
$$;

create function public.lots_check_capacity() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.check_shipment_capacity(new.shipment_id);
  return null;
end;
$$;

-- Constraint triggers run after the row is written, so the sum includes it.
create constraint trigger lots_check_capacity
  after insert or update of shipment_id, total_bags on public.lots
  for each row execute function public.lots_check_capacity();

create function public.shipments_check_capacity() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.check_shipment_capacity(new.id);
  return null;
end;
$$;

create constraint trigger shipments_check_capacity
  after update of capacity_bags on public.shipments
  for each row execute function public.shipments_check_capacity();

-- Two admins adding lots to the same container at the same moment could each
-- see room for their lot. Lock the container row whenever a lot joins it.
create function public.lots_lock_shipment() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.shipment_id is not null then
    perform 1 from public.shipments where id = new.shipment_id for update;
  end if;
  return new;
end;
$$;

create trigger lots_lock_shipment
  before insert or update of shipment_id, total_bags on public.lots
  for each row execute function public.lots_lock_shipment();

revoke execute on function public.check_shipment_capacity(uuid) from public, anon, authenticated;
