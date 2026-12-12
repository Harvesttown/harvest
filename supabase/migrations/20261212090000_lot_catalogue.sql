-- The roaster app's lots catalogue: one row per published lot, with
-- everything a lot card shows, so the app doesn't join or count.
--
-- security_invoker: the caller's own access rules apply, so roasters see
-- published lots only and logged-out visitors see nothing.
-- Stage and shipment dates come from lots_with_stage (see CLAUDE.md).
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
  l.arrived_on
from public.lots_with_stage l
join public.farms f on f.id = l.farm_id
left join public.shipments s on s.id = l.shipment_id
where l.is_published;

comment on view public.lot_catalogue is
  'Published lots with farm, stage and bag counts, for the roaster app catalogue.';

-- Read-only: nobody writes through it.
revoke insert, update, delete, truncate on public.lot_catalogue from anon, authenticated;
