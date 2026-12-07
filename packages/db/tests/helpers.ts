import { randomUUID } from "node:crypto";
import pg from "pg";

// Local Supabase database (see `pnpm supabase status`). Tests connect as
// postgres, which bypasses row level security: they test the stock rules,
// not who is allowed to call them (that is Day 4).
const DB_URL =
  process.env.SUPABASE_DB_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres";

// Rows from supabase/seed.sql.
export const SEED = {
  farmId: "b0000000-0000-4000-8000-000000000001",
  littleGullId: "e0000000-0000-4000-8000-000000000001", // default 48h hold
  stonefruitId: "e0000000-0000-4000-8000-000000000002", // 72h hold override
};

export async function connect(): Promise<pg.Client> {
  const client = new pg.Client({ connectionString: DB_URL });
  await client.connect();
  return client;
}

interface TestLotOptions {
  totalBags: number;
  published?: boolean;
  differential?: number | null;
}

/** Creates a fresh lot so each test starts from known stock. */
export async function createTestLot(
  client: pg.Client,
  { totalBags, published = true, differential = 85 }: TestLotOptions,
): Promise<string> {
  const { rows } = await client.query<{ id: string }>(
    `insert into lots (code, farm_id, region, variety, process, total_bags, free_bags,
                       price_aud_per_kg, differential_usc_per_lb, is_published)
     values ($1, $2, 'Test', 'Test', 'washed', $3, $3, 20.00, $4, $5)
     returning id`,
    [`TEST-${randomUUID().slice(0, 8)}`, SEED.farmId, totalBags, differential, published],
  );
  return rows[0]!.id;
}

/** Removes test lots and everything that points at them. */
export async function deleteTestLots(client: pg.Client, lotIds: string[]): Promise<void> {
  if (lotIds.length === 0) return;
  await client.query("delete from contracts where lot_id = any($1)", [lotIds]);
  await client.query("delete from reservations where lot_id = any($1)", [lotIds]);
  await client.query("delete from lots where id = any($1)", [lotIds]);
}

export async function freeBags(client: pg.Client, lotId: string): Promise<number> {
  const { rows } = await client.query<{ free_bags: number }>(
    "select free_bags from lots where id = $1",
    [lotId],
  );
  return rows[0]!.free_bags;
}

export interface Reservation {
  id: string;
  lot_id: string;
  roaster_id: string;
  bags: number;
  status: "held" | "confirmed" | "cancelled" | "expired";
  pricing_type: "fixed" | "differential";
  price_aud_per_kg: string | null;
  differential_usc_per_lb: string | null;
}

export async function reserve(
  client: pg.Client,
  lotId: string,
  roasterId: string,
  bags: number,
  pricingType: "fixed" | "differential" = "fixed",
): Promise<Reservation> {
  const { rows } = await client.query<Reservation>("select * from reserve_bags($1, $2, $3, $4)", [
    lotId,
    roasterId,
    bags,
    pricingType,
  ]);
  return rows[0]!;
}

/** Postgres error code (SQLSTATE) of a failed call, e.g. "HT001". */
export async function errorCode(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
  } catch (error) {
    return (error as { code?: string }).code ?? "unknown";
  }
  throw new Error("Expected the call to fail, but it succeeded");
}
