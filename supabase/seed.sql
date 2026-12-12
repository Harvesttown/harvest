-- Local test data. Loaded by `pnpm supabase db reset`.
--
-- Fixed UUIDs so tests and docs can refer to rows. Prefix by table:
--   a… warehouses   b… farms   c… shipments   d… lots
--   e… roasters     f… reservations   0… contracts
--
-- Stock adds up: free_bags = total_bags − bags held − bags confirmed.

-- Warehouses -----------------------------------------------------------------

insert into public.warehouses (id, name, city, country_code) values
  ('a0000000-0000-4000-8000-000000000001', 'Adelaide warehouse', 'Adelaide', 'AU');

-- Farms ----------------------------------------------------------------------

insert into public.farms (id, name, producer_type, region, municipality) values
  ('b0000000-0000-4000-8000-000000000001', 'Finca El Mirador', 'farm', 'Huila', 'Pitalito'),
  ('b0000000-0000-4000-8000-000000000002', 'Asociación Cafés del Galeras', 'cooperative', 'Nariño', 'La Florida'),
  ('b0000000-0000-4000-8000-000000000003', 'Finca La Esperanza', 'farm', 'Cauca', 'Inzá'),
  ('b0000000-0000-4000-8000-000000000004', 'Cooperativa del Tolima', 'cooperative', 'Tolima', 'Planadas'),
  ('b0000000-0000-4000-8000-000000000005', 'Finca Santa Rita', 'farm', 'Antioquia', 'Jardín');

-- Shipments (one container each) ----------------------------------------------

insert into public.shipments
  (id, reference, export_month, dry_mill, container_size_ft, capacity_bags,
   destination_warehouse_id, status, departed_on, eta_on, arrived_on) values
  -- Arrived and in store.
  ('c0000000-0000-4000-8000-000000000001', 'HT-2609', '2026-09-01', 'Trilladora Ibagué', 20, 275,
   'a0000000-0000-4000-8000-000000000001', 'arrived', '2026-09-18', '2026-10-30', '2026-10-28'),
  -- On the water.
  ('c0000000-0000-4000-8000-000000000002', 'HT-2611', '2026-11-01', 'Trilladora Pitalito', 20, 275,
   'a0000000-0000-4000-8000-000000000001', 'on_the_water', '2026-11-20', '2027-01-08', null),
  -- Next export, still filling: 195 of 275 bags (washed 95, honey 80, natural 20).
  ('c0000000-0000-4000-8000-000000000003', 'HT-2701', '2027-01-01', 'Trilladora Pasto', 20, 275,
   'a0000000-0000-4000-8000-000000000001', 'filling', null, null, null);

-- Lots -----------------------------------------------------------------------

insert into public.lots
  (id, code, farm_id, shipment_id, region, variety, process, altitude_masl, sca_score,
   tasting_notes, total_bags, free_bags, price_aud_per_kg, differential_usc_per_lb,
   purchased_on, milled_on, is_published) values
  -- On the water: 120 bags, 10 held + 64 contracted → 46 free.
  ('d0000000-0000-4000-8000-000000000001', 'HUI-2611-01', 'b0000000-0000-4000-8000-000000000001',
   'c0000000-0000-4000-8000-000000000002', 'Huila', 'Caturra', 'washed', 1750, 86.00,
   'Panela, red apple, milk chocolate', 120, 46, 21.50, 85.00, '2026-09-02', '2026-10-15', true),
  -- In Colombia (filling container): 80 bags, all free.
  ('d0000000-0000-4000-8000-000000000002', 'NAR-2701-01', 'b0000000-0000-4000-8000-000000000002',
   'c0000000-0000-4000-8000-000000000003', 'Nariño', 'Castillo', 'honey', 1900, 85.50,
   'Brown sugar, mandarin, cacao nib', 80, 80, 20.80, 78.00, '2026-10-20', null, true),
  -- In Colombia (filling container): 20 bags, 14 contracted → 6 free.
  ('d0000000-0000-4000-8000-000000000003', 'CAU-2701-01', 'b0000000-0000-4000-8000-000000000003',
   'c0000000-0000-4000-8000-000000000003', 'Cauca', 'Pink Bourbon', 'natural', 1820, 88.00,
   'Strawberry, hibiscus, dark chocolate', 20, 6, 32.00, 140.00, '2026-10-28', null, true),
  -- In store: 275 bags, 100 + 35 contracted → 140 free.
  ('d0000000-0000-4000-8000-000000000004', 'TOL-2609-01', 'b0000000-0000-4000-8000-000000000004',
   'c0000000-0000-4000-8000-000000000001', 'Tolima', 'Excelso blend', 'washed', 1600, 83.00,
   'Caramel, walnut, orange', 275, 140, 15.90, 45.00, '2026-07-10', '2026-08-25', true),
  -- In Colombia (filling container): 95 bags, 30 contracted → 65 free.
  ('d0000000-0000-4000-8000-000000000005', 'ANT-2701-01', 'b0000000-0000-4000-8000-000000000005',
   'c0000000-0000-4000-8000-000000000003', 'Antioquia', 'Castillo', 'washed', 1700, 84.50,
   'Red grape, toffee, cocoa', 95, 65, 18.40, 60.00, '2026-11-05', null, true);

-- Roasters -------------------------------------------------------------------

insert into public.roasters (id, business_name, contact_name, contact_email, city, hold_hours) values
  -- Uses the default hold (48h).
  ('e0000000-0000-4000-8000-000000000001', 'Little Gull Roasters', 'Sam Taylor',
   'sam@littlegull.test', 'Adelaide', null),
  -- Has a longer hold agreed (72h).
  ('e0000000-0000-4000-8000-000000000002', 'Stonefruit Coffee Co', 'Alex Nguyen',
   'alex@stonefruit.test', 'Melbourne', 72);

-- Reservations ---------------------------------------------------------------

insert into public.reservations
  (id, lot_id, roaster_id, bags, status, expires_at, confirmed_at, cancelled_at, created_at,
   pricing_type, price_aud_per_kg, differential_usc_per_lb) values
  -- Live hold: 10 bags of Huila for Little Gull.
  ('f0000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000001',
   'e0000000-0000-4000-8000-000000000001', 10, 'held',
   now() + make_interval(hours => public.hold_hours_for('e0000000-0000-4000-8000-000000000001')),
   null, null, now(), 'fixed', 21.50, 85.00),
  -- Confirmed holds that became contracts.
  ('f0000000-0000-4000-8000-000000000002', 'd0000000-0000-4000-8000-000000000001',
   'e0000000-0000-4000-8000-000000000002', 64, 'confirmed',
   '2026-11-03 09:00+10:30', '2026-11-02 14:00+10:30', null, '2026-11-01 09:00+10:30', 'fixed', 21.50, 85.00),
  ('f0000000-0000-4000-8000-000000000003', 'd0000000-0000-4000-8000-000000000003',
   'e0000000-0000-4000-8000-000000000002', 14, 'confirmed',
   '2026-11-12 10:00+10:30', '2026-11-11 16:00+10:30', null, '2026-11-09 10:00+10:30', 'differential', 32.00, 140.00),
  ('f0000000-0000-4000-8000-000000000004', 'd0000000-0000-4000-8000-000000000004',
   'e0000000-0000-4000-8000-000000000001', 100, 'confirmed',
   '2026-08-14 09:00+09:30', '2026-08-13 11:00+09:30', null, '2026-08-12 09:00+09:30', 'fixed', 15.90, 45.00),
  ('f0000000-0000-4000-8000-000000000005', 'd0000000-0000-4000-8000-000000000004',
   'e0000000-0000-4000-8000-000000000002', 35, 'confirmed',
   '2026-08-21 12:00+09:30', '2026-08-20 15:00+09:30', null, '2026-08-18 12:00+09:30', 'differential', 15.90, 45.00),
  ('f0000000-0000-4000-8000-000000000006', 'd0000000-0000-4000-8000-000000000005',
   'e0000000-0000-4000-8000-000000000001', 30, 'confirmed',
   '2026-11-22 09:00+10:30', '2026-11-21 10:00+10:30', null, '2026-11-20 09:00+10:30', 'fixed', 18.40, 60.00),
  -- Past holds that did not go ahead (no effect on stock).
  ('f0000000-0000-4000-8000-000000000007', 'd0000000-0000-4000-8000-000000000002',
   'e0000000-0000-4000-8000-000000000001', 5, 'expired',
   '2026-11-30 09:00+10:30', null, null, '2026-11-28 09:00+10:30', 'fixed', 20.80, 78.00),
  ('f0000000-0000-4000-8000-000000000008', 'd0000000-0000-4000-8000-000000000002',
   'e0000000-0000-4000-8000-000000000002', 20, 'cancelled',
   '2026-12-04 09:00+10:30', null, '2026-12-02 13:00+10:30', '2026-12-01 09:00+10:30', 'fixed', 20.80, 78.00);

-- Contracts ------------------------------------------------------------------

insert into public.contracts
  (id, reservation_id, lot_id, roaster_id, bags, pricing_type, price_aud_per_kg,
   differential_usc_per_lb, price_fixed_at, signed_on) values
  -- Fixed price from the start.
  ('00000000-0000-4000-8000-000000000001', 'f0000000-0000-4000-8000-000000000002',
   'd0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000002', 64,
   'fixed', 21.50, null, '2026-11-02 14:00+10:30', '2026-11-02'),
  -- C + differential, price not fixed yet ("fix your price before release").
  ('00000000-0000-4000-8000-000000000002', 'f0000000-0000-4000-8000-000000000003',
   'd0000000-0000-4000-8000-000000000003', 'e0000000-0000-4000-8000-000000000002', 14,
   'differential', null, 140.00, null, '2026-11-11'),
  ('00000000-0000-4000-8000-000000000003', 'f0000000-0000-4000-8000-000000000004',
   'd0000000-0000-4000-8000-000000000004', 'e0000000-0000-4000-8000-000000000001', 100,
   'fixed', 15.90, null, '2026-08-13 11:00+09:30', '2026-08-13'),
  -- C + differential, price since fixed.
  ('00000000-0000-4000-8000-000000000004', 'f0000000-0000-4000-8000-000000000005',
   'd0000000-0000-4000-8000-000000000004', 'e0000000-0000-4000-8000-000000000002', 35,
   'differential', 16.40, 45.00, '2026-10-29 10:00+10:30', '2026-08-20'),
  ('00000000-0000-4000-8000-000000000005', 'f0000000-0000-4000-8000-000000000006',
   'd0000000-0000-4000-8000-000000000005', 'e0000000-0000-4000-8000-000000000001', 30,
   'fixed', 18.40, null, '2026-11-21 10:00+10:30', '2026-11-21');

-- Releases from the Adelaide warehouse ---------------------------------------
--
-- Little Gull: 60 of their 100 Tolima bags delivered, 10 more asked for.
-- Stonefruit: 20 of their 35 Tolima bags delivered.

insert into public.releases
  (id, contract_id, roaster_id, bags, method, preferred_on, note, status, dispatched_on,
   created_at) values
  ('11000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000003',
   'e0000000-0000-4000-8000-000000000001', 60, 'delivery', '2026-11-04', null,
   'dispatched', '2026-11-05', '2026-11-02 09:00+10:30'),
  ('11000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000003',
   'e0000000-0000-4000-8000-000000000001', 10, 'pickup', current_date + 2,
   'We''ll collect with our own van', 'requested', null, now()),
  ('11000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000004',
   'e0000000-0000-4000-8000-000000000002', 20, 'delivery', '2026-11-10', null,
   'dispatched', '2026-11-11', '2026-11-08 09:00+10:30');

-- Requests from the app ------------------------------------------------------
--
-- Stonefruit asked to fix the price of their C + differential Cauca contract;
-- Little Gull asked for a sample of the Nariño lot.

insert into public.price_fix_requests (contract_id, roaster_id, note, created_at) values
  ('00000000-0000-4000-8000-000000000002', 'e0000000-0000-4000-8000-000000000002',
   'Please fix this week if C stays under 300', now() - interval '1 day');

insert into public.sample_requests (lot_id, roaster_id, note, created_at) values
  ('d0000000-0000-4000-8000-000000000002', 'e0000000-0000-4000-8000-000000000001',
   'For our espresso blend trial', now() - interval '3 hours');

-- Logins (local only) ----------------------------------------------------------
--
-- Every test login uses the password: password123
--   admin@harvesttown.test    admin
--   sam@littlegull.test       Little Gull Roasters
--   jo@littlegull.test        Little Gull Roasters (second person, same business)
--   alex@stonefruit.test      Stonefruit Coffee Co
--   nobody@harvesttown.test   logged in but not linked to any business (sees nothing)

insert into auth.users
  (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
   raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
   confirmation_token, recovery_token, email_change_token_new, email_change)
select
  '00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated', u.email,
  extensions.crypt('password123', extensions.gen_salt('bf')), now(),
  '{"provider": "email", "providers": ["email"]}', '{}', now(), now(),
  '', '', '', ''
from (values
  ('90000000-0000-4000-8000-000000000001'::uuid, 'admin@harvesttown.test'),
  ('90000000-0000-4000-8000-000000000002'::uuid, 'sam@littlegull.test'),
  ('90000000-0000-4000-8000-000000000003'::uuid, 'jo@littlegull.test'),
  ('90000000-0000-4000-8000-000000000004'::uuid, 'alex@stonefruit.test'),
  ('90000000-0000-4000-8000-000000000005'::uuid, 'nobody@harvesttown.test')
) as u (id, email);

insert into auth.identities
  (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), id, id::text, 'email',
  jsonb_build_object('sub', id::text, 'email', email, 'email_verified', true),
  now(), now(), now()
from auth.users
where id::text like '90000000-%';

insert into public.admins (user_id) values
  ('90000000-0000-4000-8000-000000000001');

insert into public.roaster_members (user_id, roaster_id) values
  ('90000000-0000-4000-8000-000000000002', 'e0000000-0000-4000-8000-000000000001'),
  ('90000000-0000-4000-8000-000000000003', 'e0000000-0000-4000-8000-000000000001'),
  ('90000000-0000-4000-8000-000000000004', 'e0000000-0000-4000-8000-000000000002');
