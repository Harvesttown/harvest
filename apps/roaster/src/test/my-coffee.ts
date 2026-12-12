import type { Contract, HeldLot } from "@/lib/my-coffee";

/** My coffee rows like Little Gull's and Stonefruit's seed data, for tests. */
function contract(overrides: Partial<Contract> & Pick<Contract, "id">): Contract {
  return {
    roaster_id: "little-gull",
    lot_id: "tolima",
    lot_code: "TOL-2609-01",
    region: "Tolima",
    variety: "Excelso blend",
    process: "washed",
    stage: "in_store",
    export_month: "2026-09-01",
    eta_on: "2026-10-30",
    arrived_on: "2026-10-28",
    bags: 100,
    pricing_type: "fixed",
    price_aud_per_kg: 15.9,
    differential_usc_per_lb: null,
    price_fixed_at: "2026-08-13T01:30:00Z",
    status: "active",
    signed_on: "2026-08-13",
    delivered_bags: 60,
    releasing_bags: 10,
    bags_left: 30,
    fix_requested: false,
    ...overrides,
  };
}

export const TOLIMA_CONTRACT = contract({ id: "c-tolima" });
export const ANTIOQUIA_CONTRACT = contract({
  id: "c-antioquia",
  lot_id: "antioquia",
  lot_code: "ANT-2701-01",
  region: "Antioquia",
  variety: "Castillo",
  stage: "at_origin",
  export_month: "2027-01-01",
  eta_on: null,
  arrived_on: null,
  bags: 30,
  price_aud_per_kg: 18.4,
  delivered_bags: 0,
  releasing_bags: 0,
  bags_left: 30,
  signed_on: "2026-11-21",
});
export const CAUCA_UNFIXED = contract({
  id: "c-cauca",
  lot_id: "cauca",
  lot_code: "CAU-2701-01",
  region: "Cauca",
  variety: "Pink Bourbon",
  process: "natural",
  stage: "on_the_water",
  eta_on: "2027-01-08",
  arrived_on: null,
  bags: 40,
  pricing_type: "differential",
  price_aud_per_kg: null,
  differential_usc_per_lb: 140,
  price_fixed_at: null,
  delivered_bags: 0,
  releasing_bags: 0,
  bags_left: 40,
});
export const STORE_UNFIXED = contract({
  id: "c-store-unfixed",
  pricing_type: "differential",
  price_aud_per_kg: null,
  differential_usc_per_lb: 45,
  price_fixed_at: null,
  delivered_bags: 0,
  releasing_bags: 0,
  bags_left: 100,
});
export const DONE = contract({
  id: "c-done",
  status: "completed",
  delivered_bags: 100,
  releasing_bags: 0,
  bags_left: 0,
});

export const HUILA_HOLD: HeldLot = {
  id: "hold-1",
  bags: 10,
  expires_at: new Date(Date.now() + 47.5 * 3600_000).toISOString(),
  pricing_type: "fixed",
  price_aud_per_kg: 21.5,
  differential_usc_per_lb: 85,
  lot: { id: "huila", region: "Huila", variety: "Caturra", process: "washed" },
};
