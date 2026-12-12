import { randomUUID } from "node:crypto";
import pg from "pg";

// Local Supabase database (see `pnpm supabase status`). Tests connect as
// postgres, which acts like trusted server code and bypasses row level
// security. Use asUser() to run queries as a logged-in user instead.
const DB_URL =
  process.env.SUPABASE_DB_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres";

// Rows from supabase/seed.sql.
export const SEED = {
  farmId: "b0000000-0000-4000-8000-000000000001",
  littleGullId: "e0000000-0000-4000-8000-000000000001", // default 48h hold
  stonefruitId: "e0000000-0000-4000-8000-000000000002", // 72h hold override
};

// Logins from supabase/seed.sql.
export const USERS = {
  admin: "90000000-0000-4000-8000-000000000001",
  sam: "90000000-0000-4000-8000-000000000002", // Little Gull
  jo: "90000000-0000-4000-8000-000000000003", // Little Gull
  alex: "90000000-0000-4000-8000-000000000004", // Stonefruit
  nobody: "90000000-0000-4000-8000-000000000005", // not linked to a business
};

/**
 * Runs `fn` as a logged-in user (by user id) or as a logged-out visitor
 * ("anon"), the way requests from the apps arrive through the Supabase API.
 * Changes made inside are committed; an error rolls them back.
 */
export async function asUser<T>(client: pg.Client, user: string, fn: () => Promise<T>): Promise<T> {
  await client.query("begin");
  try {
    if (user === "anon") {
      await client.query("set local role anon");
    } else {
      await client.query("select set_config('request.jwt.claims', $1, true)", [
        JSON.stringify({ sub: user, role: "authenticated" }),
      ]);
      await client.query("set local role authenticated");
    }
    const result = await fn();
    await client.query("commit");
    return result;
  } catch (error) {
    await client.query("rollback");
    throw error;
  }
}

export async function connect(): Promise<pg.Client> {
  const client = new pg.Client({ connectionString: DB_URL });
  await client.connect();
  return client;
}

interface TestLotOptions {
  totalBags: number;
  published?: boolean;
  differential?: number | null;
  minBags?: number;
}

/** Creates a fresh lot so each test starts from known stock. */
export async function createTestLot(
  client: pg.Client,
  { totalBags, published = true, differential = 85, minBags = 1 }: TestLotOptions,
): Promise<string> {
  const { rows } = await client.query<{ id: string }>(
    `insert into lots (code, farm_id, region, variety, process, total_bags, free_bags,
                       price_aud_per_kg, differential_usc_per_lb, is_published, min_bags)
     values ($1, $2, 'Test', 'Test', 'washed', $3, $3, 20.00, $4, $5, $6)
     returning id`,
    [`TEST-${randomUUID().slice(0, 8)}`, SEED.farmId, totalBags, differential, published, minBags],
  );
  return rows[0]!.id;
}

/** Removes test lots and everything that points at them. */
export async function deleteTestLots(client: pg.Client, lotIds: string[]): Promise<void> {
  if (lotIds.length === 0) return;
  await client.query("delete from sample_requests where lot_id = any($1)", [lotIds]);
  const contracts = "select id from contracts where lot_id = any($1)";
  await client.query(`delete from releases where contract_id in (${contracts})`, [lotIds]);
  await client.query(`delete from price_fix_requests where contract_id in (${contracts})`, [
    lotIds,
  ]);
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

/**
 * Calls reserve_bags. As postgres (server code) pass the roaster; inside
 * asUser() as a roaster, pass null to reserve for your own business.
 */
export async function reserve(
  client: pg.Client,
  lotId: string,
  roasterId: string | null,
  bags: number,
  pricingType: "fixed" | "differential" = "fixed",
): Promise<Reservation> {
  const { rows } = await client.query<Reservation>(
    "select * from reserve_bags(p_lot_id => $1, p_bags => $2, p_pricing_type => $3, p_roaster_id => $4)",
    [lotId, bags, pricingType, roasterId],
  );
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
