import type pg from "pg";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import {
  SEED,
  USERS,
  asUser,
  connect,
  createTestLot,
  deleteTestLots,
  errorCode,
  reserve,
} from "./helpers";

let db: pg.Client;
let lotIds: string[] = [];
let shipmentId: string;

/** Seed contracts (supabase/seed.sql). */
const CONTRACTS = {
  littleGullTolima: "00000000-0000-4000-8000-000000000003", // 100 bags, in store, 60 delivered, 10 asked for
  littleGullAntioquia: "00000000-0000-4000-8000-000000000005", // 30 bags, in Colombia
  stonefruitCauca: "00000000-0000-4000-8000-000000000002", // differential, not fixed
};

type Totals = { on_hold: number; in_transit: number; in_store: number; delivered: number };

/**
 * A contract on a fresh lot in an arrived container. Made by server code
 * (reserve, then confirm), so it starts like any real contract.
 */
async function newContract(
  bags: number,
  pricing: "fixed" | "differential" = "fixed",
  roasterId = SEED.littleGullId,
) {
  const lot = await createTestLot(db, { totalBags: bags });
  lotIds.push(lot);
  await db.query("update lots set shipment_id = $1 where id = $2", [shipmentId, lot]);
  const hold = await reserve(db, lot, roasterId, bags, pricing);
  const { rows } = await db.query<{ id: string }>(
    "select id from confirm_reservation(p_reservation_id => $1)",
    [hold.id],
  );
  return rows[0]!.id;
}

function call<T extends pg.QueryResultRow = Record<string, unknown>>(
  user: string,
  sql: string,
  params: unknown[] = [],
) {
  return asUser(db, user, async () => (await db.query<T>(sql, params)).rows);
}

const askRelease = (user: string, contractId: string, bags: number, method = "delivery") =>
  call<{ id: string; status: string }>(
    user,
    "select * from request_release($1, $2, $3::release_method, current_date + 1, 'Back door')",
    [contractId, bags, method],
  );

const totalsFor = async (user: string) =>
  (
    await call<Totals>(
      user,
      "select on_hold, in_transit, in_store, delivered from my_coffee_totals",
    )
  )[0];

beforeAll(async () => {
  db = await connect();
  const { rows } = await db.query<{ id: string }>(
    `insert into shipments (reference, export_month, capacity_bags, destination_warehouse_id,
                            status, departed_on, eta_on, arrived_on)
     select 'TEST-ARRIVED', '2026-08-01', 1000, id, 'arrived', '2026-09-01', '2026-10-20', '2026-10-18'
     from warehouses limit 1
     returning id`,
  );
  shipmentId = rows[0]!.id;
});

afterEach(async () => {
  await deleteTestLots(db, lotIds);
  lotIds = [];
});

afterAll(async () => {
  await db.query("delete from shipments where id = $1", [shipmentId]);
  await db.end();
});

describe("totals", () => {
  it("match the seed data for Little Gull", async () => {
    expect(await totalsFor(USERS.sam)).toEqual({
      on_hold: 10,
      in_transit: 30,
      in_store: 40,
      delivered: 60,
    });
  });

  it("match the underlying holds, contracts and releases for every business", async () => {
    const { rows: expected } = await db.query<Totals & { roaster_id: string }>(`
      select r.id as roaster_id,
        (select coalesce(sum(bags), 0) from reservations
          where roaster_id = r.id and status = 'held' and expires_at > now())::int as on_hold,
        (select coalesce(sum(c.bags), 0) from contracts c join lots_with_stage l on l.id = c.lot_id
          where c.roaster_id = r.id and c.status <> 'cancelled' and l.stage <> 'in_store')::int as in_transit,
        (select coalesce(sum(c.bags), 0) from contracts c join lots_with_stage l on l.id = c.lot_id
          where c.roaster_id = r.id and c.status <> 'cancelled' and l.stage = 'in_store')::int
        - (select coalesce(sum(x.bags), 0) from releases x join contracts c on c.id = x.contract_id
             join lots_with_stage l on l.id = c.lot_id
           where x.roaster_id = r.id and x.status = 'dispatched' and l.stage = 'in_store')::int
          as in_store,
        (select coalesce(sum(bags), 0) from releases
          where roaster_id = r.id and status = 'dispatched')::int as delivered
      from roasters r order by r.id`);
    const { rows: actual } = await db.query(
      "select roaster_id, on_hold, in_transit, in_store, delivered from my_coffee_totals order by roaster_id",
    );
    expect(actual).toEqual(expected);
  });

  it("follow a hold, a release and its dispatch", async () => {
    const before = (await totalsFor(USERS.sam))!;
    const contract = await newContract(12);
    expect(await totalsFor(USERS.sam)).toEqual({ ...before, in_store: before.in_store + 12 });

    const [release] = await askRelease(USERS.sam, contract, 5);
    // Asked for, not yet sent: still in store.
    expect((await totalsFor(USERS.sam))!.in_store).toBe(before.in_store + 12);

    await call(USERS.admin, "select dispatch_release($1)", [release!.id]);
    expect(await totalsFor(USERS.sam)).toEqual({
      ...before,
      in_store: before.in_store + 7,
      delivered: before.delivered + 5,
    });
  });

  it("are private to each business", async () => {
    expect(await call(USERS.alex, "select roaster_id from my_coffee_totals")).toEqual([
      { roaster_id: SEED.stonefruitId },
    ]);
    const contracts = await call<{ roaster_id: string }>(
      USERS.sam,
      "select roaster_id from my_contracts",
    );
    expect(new Set(contracts.map((c) => c.roaster_id))).toEqual(new Set([SEED.littleGullId]));
    for (const view of ["my_coffee_totals", "my_contracts", "releases", "price_fix_requests"]) {
      expect(await call("anon", `select * from ${view}`), view).toEqual([]);
      expect(await call(USERS.nobody, `select * from ${view}`), view).toEqual([]);
    }
  });
});

describe("fixing the price", () => {
  it("is asked for once, and only by the contract's business", async () => {
    const contract = await newContract(6, "differential", SEED.stonefruitId);
    const [request] = await call(
      USERS.alex,
      "select * from request_price_fix($1, 'Fix today please')",
      [contract],
    );
    expect(request).toMatchObject({ status: "open", note: "Fix today please" });

    const shown = await call(USERS.alex, "select fix_requested from my_contracts where id = $1", [
      contract,
    ]);
    expect(shown).toEqual([{ fix_requested: true }]);

    expect(await errorCode(call(USERS.alex, "select request_price_fix($1)", [contract]))).toBe(
      "HT013",
    );
    expect(await errorCode(call(USERS.sam, "select request_price_fix($1)", [contract]))).toBe(
      "HT011",
    );
    expect(
      await errorCode(
        call(USERS.sam, "select request_price_fix($1)", [CONTRACTS.littleGullTolima]),
      ),
    ).toBe("HT012");
  });

  it("shows the seed request on Stonefruit's Cauca contract", async () => {
    const rows = await call(USERS.alex, "select fix_requested from my_contracts where id = $1", [
      CONTRACTS.stonefruitCauca,
    ]);
    expect(rows).toEqual([{ fix_requested: true }]);
  });

  it("is set by an admin, which closes the request and allows releases", async () => {
    const contract = await newContract(6, "differential");
    await call(USERS.sam, "select request_price_fix($1)", [contract]);
    expect(await errorCode(askRelease(USERS.sam, contract, 1))).toBe("HT015");

    expect(await errorCode(call(USERS.sam, "select fix_contract_price($1, 25)", [contract]))).toBe(
      "42501",
    );
    await call(USERS.admin, "select fix_contract_price($1, 24.75)", [contract]);

    const [row] = await call(
      USERS.sam,
      "select price_aud_per_kg, fix_requested from my_contracts where id = $1",
      [contract],
    );
    expect(row).toEqual({ price_aud_per_kg: "24.75", fix_requested: false });
    expect(
      await errorCode(call(USERS.admin, "select fix_contract_price($1, 30)", [contract])),
    ).toBe("HT012");
    await askRelease(USERS.sam, contract, 1);
  });
});

describe("releasing bags", () => {
  it("takes bags off what's left, never more than the contract holds", async () => {
    const contract = await newContract(10);
    await askRelease(USERS.sam, contract, 6);
    expect(await errorCode(askRelease(USERS.jo, contract, 5))).toBe("HT016");
    await askRelease(USERS.jo, contract, 4, "pickup");

    const [row] = await call(
      USERS.sam,
      "select bags_left, releasing_bags from my_contracts where id = $1",
      [contract],
    );
    expect(row).toEqual({ bags_left: 0, releasing_bags: 10 });
  });

  it("can't release coffee that isn't in the warehouse yet", async () => {
    expect(await errorCode(askRelease(USERS.sam, CONTRACTS.littleGullAntioquia, 1))).toBe("HT014");
  });

  it("only releases your own contracts, with a date from today on", async () => {
    const contract = await newContract(10);
    expect(await errorCode(askRelease(USERS.alex, contract, 1))).toBe("HT011");
    expect(await errorCode(askRelease("anon", contract, 1))).toBe("42501");
    expect(
      await errorCode(
        call(USERS.sam, "select request_release($1, 1, 'pickup', current_date - 1)", [contract]),
      ),
    ).toBe("22023");
  });

  it("can be cancelled while waiting, giving the bags back", async () => {
    const contract = await newContract(10);
    const [release] = await askRelease(USERS.sam, contract, 10);

    expect(await errorCode(call(USERS.alex, "select cancel_release($1)", [release!.id]))).toBe(
      "HT017",
    );
    await call(USERS.jo, "select cancel_release($1)", [release!.id]);
    expect(await errorCode(call(USERS.sam, "select cancel_release($1)", [release!.id]))).toBe(
      "HT017",
    );

    const [row] = await call(USERS.sam, "select bags_left from my_contracts where id = $1", [
      contract,
    ]);
    expect(row).toEqual({ bags_left: 10 });
  });

  it("is dispatched by admins only, and completes the contract when every bag has gone", async () => {
    const contract = await newContract(8);
    const [first] = await askRelease(USERS.sam, contract, 5);
    const [second] = await askRelease(USERS.sam, contract, 3);

    expect(await errorCode(call(USERS.sam, "select dispatch_release($1)", [first!.id]))).toBe(
      "42501",
    );
    await call(USERS.admin, "select dispatch_release($1)", [first!.id]);
    expect(await errorCode(call(USERS.admin, "select dispatch_release($1)", [first!.id]))).toBe(
      "HT017",
    );
    const status = async () =>
      (await db.query("select status from contracts where id = $1", [contract])).rows[0]!.status;
    expect(await status()).toBe("active");

    await call(USERS.admin, "select dispatch_release($1)", [second!.id]);
    expect(await status()).toBe("completed");
  });

  it("can't be written directly", async () => {
    const contract = await newContract(5);
    for (const sql of [
      `insert into releases (contract_id, roaster_id, bags, method, preferred_on)
       values ('${contract}', '${SEED.littleGullId}', 1, 'pickup', current_date)`,
      `insert into price_fix_requests (contract_id, roaster_id) values ('${contract}', '${SEED.littleGullId}')`,
    ]) {
      expect(await errorCode(call(USERS.sam, sql)), sql).toBe("42501");
      expect(await errorCode(call(USERS.admin, sql)), sql).toBe("42501");
    }
  });
});
