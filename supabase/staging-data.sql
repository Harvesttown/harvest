-- Starting data for the STAGING project: warehouse, farms, containers and
-- lots, so the catalogue isn't empty. Taken from seed.sql, with every bag
-- free (staging has no holds or contracts yet).
--
-- Deliberately NOT here: logins, roasters, reservations, contracts. Staging
-- people are invited through the admin site, never given known passwords.
-- Never load seed.sql into staging: its test logins all share one password.
--
-- Load once, after the migrations:  pnpm staging:data
-- Safe to run again: rows that already exist are skipped.

begin;

-- Warehouses -----------------------------------------------------------------

insert into public.warehouses (id, name, city, country_code) values
  ('a0000000-0000-4000-8000-000000000001', 'Adelaide warehouse', 'Adelaide', 'AU')
on conflict (id) do nothing;

-- Farms ----------------------------------------------------------------------

insert into public.farms (id, name, producer_type, region, municipality) values
  ('b0000000-0000-4000-8000-000000000001', 'Finca El Mirador', 'farm', 'Huila', 'Pitalito'),
  ('b0000000-0000-4000-8000-000000000002', 'Asociación Cafés del Galeras', 'cooperative', 'Nariño', 'La Florida'),
  ('b0000000-0000-4000-8000-000000000003', 'Finca La Esperanza', 'farm', 'Cauca', 'Inzá'),
  ('b0000000-0000-4000-8000-000000000004', 'Cooperativa del Tolima', 'cooperative', 'Tolima', 'Planadas'),
  ('b0000000-0000-4000-8000-000000000005', 'Finca Santa Rita', 'farm', 'Antioquia', 'Jardín')
on conflict (id) do nothing;

-- Shipments (one container each) ----------------------------------------------

insert into public.shipments
  (id, reference, export_month, dry_mill, container_size_ft, capacity_bags,
   destination_warehouse_id, status, departed_on, eta_on, arrived_on) values
  -- Arrived and in store.
  ('c0000000-0000-4000-8000-000000000001', 'HT-2609', '2026-09-01', 'Trilladora Ibagué', 20, 275,
   'a0000000-0000-4000-8000-000000000001', 'arrived', '2026-09-18', '2026-10-30', '2026-10-28'),
  -- On the water
  ('c0000000-0000-4000-8000-000000000002', 'HT-2611', '2026-11-01', 'Trilladora Pitalito', 20, 275,
   'a0000000-0000-4000-8000-000000000001', 'on_the_water', '2026-11-20', '2027-01-08', null),
  -- Next export, still filling: 195 of 275 bags (washed 95, honey 80, natural 20).
  ('c0000000-0000-4000-8000-000000000003', 'HT-2701', '2027-01-01', 'Trilladora Pasto', 20, 275,
   'a0000000-0000-4000-8000-000000000001', 'filling', null, null, null)
on conflict (id) do nothing;

-- Lots -----------------------------------------------------------------------

insert into public.lots
  (id, code, farm_id, shipment_id, region, variety, process, altitude_masl, sca_score,
   tasting_notes, total_bags, free_bags, price_aud_per_kg, differential_usc_per_lb,
   purchased_on, milled_on, is_published) values
  -- On the water
  ('d0000000-0000-4000-8000-000000000001', 'HUI-2611-01', 'b0000000-0000-4000-8000-000000000001',
   'c0000000-0000-4000-8000-000000000002', 'Huila', 'Caturra', 'washed', 1750, 86.00,
   'Panela, red apple, milk chocolate', 120, 120, 21.50, 85.00, '2026-09-02', '2026-10-15', true),
  -- In Colombia
  ('d0000000-0000-4000-8000-000000000002', 'NAR-2701-01', 'b0000000-0000-4000-8000-000000000002',
   'c0000000-0000-4000-8000-000000000003', 'Nariño', 'Castillo', 'honey', 1900, 85.50,
   'Brown sugar, mandarin, cacao nib', 80, 80, 20.80, 78.00, '2026-10-20', null, true),
  -- In Colombia
  ('d0000000-0000-4000-8000-000000000003', 'CAU-2701-01', 'b0000000-0000-4000-8000-000000000003',
   'c0000000-0000-4000-8000-000000000003', 'Cauca', 'Pink Bourbon', 'natural', 1820, 88.00,
   'Strawberry, hibiscus, dark chocolate', 20, 20, 32.00, 140.00, '2026-10-28', null, true),
  -- In store
  ('d0000000-0000-4000-8000-000000000004', 'TOL-2609-01', 'b0000000-0000-4000-8000-000000000004',
   'c0000000-0000-4000-8000-000000000001', 'Tolima', 'Excelso blend', 'washed', 1600, 83.00,
   'Caramel, walnut, orange', 275, 275, 15.90, 45.00, '2026-07-10', '2026-08-25', true),
  -- In Colombia
  ('d0000000-0000-4000-8000-000000000005', 'ANT-2701-01', 'b0000000-0000-4000-8000-000000000005',
   'c0000000-0000-4000-8000-000000000003', 'Antioquia', 'Castillo', 'washed', 1700, 84.50,
   'Red grape, toffee, cocoa', 95, 95, 18.40, 60.00, '2026-11-05', null, true)
on conflict (id) do nothing;

commit;
