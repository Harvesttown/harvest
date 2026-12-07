import type pg from "pg";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import {
  SEED,
  connect,
  createTestLot,
  deleteTestLots,
  errorCode,
  freeBags,
  reserve,
} from "./helpers";

let db: pg.Client;
let lotIds: string[] = [];

async function newLot(
  totalBags: number,
  options: { published?: boolean; differential?: number | null } = {},
) {
  const id = await createTestLot(db, { totalBags, ...options });
  lotIds.push(id);
  return id;
}

beforeAll(async () => {
  db = await connect();
});

afterEach(async () => {
  await deleteTestLots(db, lotIds);
  lotIds = [];
});

afterAll(async () => {
  await db.end();
});

describe("reserve_bags", () => {
  it("takes bags off free stock and creates a hold with the default 48h expiry", async () => {
    const lot = await newLot(20);

    const hold = await reserve(db, lot, SEED.littleGullId, 8);

    expect(hold.status).toBe("held");
    expect(hold.bags).toBe(8);
    expect(hold.price_aud_per_kg).toBe("20.00");
    expect(await freeBags(db, lot)).toBe(12);

    const { rows } = await db.query<{ hours: string }>(
      "select extract(epoch from expires_at - created_at) / 3600 as hours from reservations where id = $1",
      [hold.id],
    );
    expect(Number(rows[0]!.hours)).toBe(48);
  });

  it("uses the roaster's own hold length when they have one", async () => {
    const lot = await newLot(20);

    const hold = await reserve(db, lot, SEED.stonefruitId, 1);

    const { rows } = await db.query<{ hours: string }>(
      "select extract(epoch from expires_at - created_at) / 3600 as hours from reservations where id = $1",
      [hold.id],
    );
    expect(Number(rows[0]!.hours)).toBe(72);
  });

  it("locks the differential when the roaster chooses C + differential", async () => {
    const lot = await newLot(20, { differential: 120 });

    const hold = await reserve(db, lot, SEED.littleGullId, 2, "differential");

    expect(hold.pricing_type).toBe("differential");
    expect(hold.differential_usc_per_lb).toBe("120.00");
  });

  it("refuses more bags than are free and leaves stock unchanged", async () => {
    const lot = await newLot(6);

    expect(await errorCode(reserve(db, lot, SEED.littleGullId, 7))).toBe("HT001");
    expect(await freeBags(db, lot)).toBe(6);
  });

  it("refuses bad requests with clear error codes", async () => {
    const lot = await newLot(6);
    const hidden = await newLot(6, { published: false });
    const noDifferential = await newLot(6, { differential: null });
    const unknownRoaster = "e0000000-0000-4000-8000-0000000000ff";

    expect(await errorCode(reserve(db, lot, SEED.littleGullId, 0))).toBe("22023");
    expect(await errorCode(reserve(db, hidden, SEED.littleGullId, 1))).toBe("HT002");
    expect(await errorCode(reserve(db, lot, unknownRoaster, 1))).toBe("HT003");
    expect(await errorCode(reserve(db, noDifferential, SEED.littleGullId, 1, "differential"))).toBe(
      "HT006",
    );
    expect(await freeBags(db, lot)).toBe(6);
  });
});

describe("two roasters reserving the last bags at the same time", () => {
  it("makes the second roaster wait, then refuses them", async () => {
    const lot = await newLot(6);
    const roasterA = await connect();
    const roasterB = await connect();

    try {
      // Roaster A reserves inside an open transaction, so it holds the lot lock.
      await roasterA.query("begin");
      await reserve(roasterA, lot, SEED.littleGullId, 6);

      // Roaster B asks for the same 6 bags while A has not finished.
      let bSettled = false;
      const bResult = errorCode(reserve(roasterB, lot, SEED.stonefruitId, 6)).finally(() => {
        bSettled = true;
      });

      // B must be waiting on A's lock, not reading stale stock.
      await new Promise((resolve) => setTimeout(resolve, 500));
      expect(bSettled).toBe(false);

      await roasterA.query("commit");

      expect(await bResult).toBe("HT001");
      expect(await freeBags(db, lot)).toBe(0);

      const { rows } = await db.query("select roaster_id from reservations where lot_id = $1", [
        lot,
      ]);
      expect(rows).toEqual([{ roaster_id: SEED.littleGullId }]);
    } finally {
      await roasterA.end();
      await roasterB.end();
    }
  });

  it("only one of two simultaneous requests for the last 6 bags succeeds", async () => {
    const lot = await newLot(6);
    const roasterA = await connect();
    const roasterB = await connect();

    try {
      const results = await Promise.allSettled([
        reserve(roasterA, lot, SEED.littleGullId, 6),
        reserve(roasterB, lot, SEED.stonefruitId, 6),
      ]);

      expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
      const rejected = results.filter((r) => r.status === "rejected");
      expect(rejected).toHaveLength(1);
      expect((rejected[0]!.reason as { code: string }).code).toBe("HT001");
      expect(await freeBags(db, lot)).toBe(0);
    } finally {
      await roasterA.end();
      await roasterB.end();
    }
  });

  it("never oversells under a burst of 12 requests for 5 bags", async () => {
    const lot = await newLot(5);
    const clients = await Promise.all(Array.from({ length: 12 }, () => connect()));

    try {
      const results = await Promise.allSettled(
        clients.map((client, i) =>
          reserve(client, lot, i % 2 ? SEED.littleGullId : SEED.stonefruitId, 1),
        ),
      );

      expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(5);
      for (const r of results.filter((r) => r.status === "rejected")) {
        expect((r.reason as { code: string }).code).toBe("HT001");
      }
      expect(await freeBags(db, lot)).toBe(0);
    } finally {
      await Promise.all(clients.map((client) => client.end()));
    }
  });
});

describe("cancel_reservation", () => {
  it("returns the bags and can only happen once", async () => {
    const lot = await newLot(10);
    const hold = await reserve(db, lot, SEED.littleGullId, 4);

    const { rows } = await db.query("select status from cancel_reservation($1)", [hold.id]);

    expect(rows[0]).toEqual({ status: "cancelled" });
    expect(await freeBags(db, lot)).toBe(10);
    expect(await errorCode(db.query("select cancel_reservation($1)", [hold.id]))).toBe("HT005");
    expect(await freeBags(db, lot)).toBe(10);
  });

  it("refuses an unknown reservation", async () => {
    const unknown = "f0000000-0000-4000-8000-0000000000ff";
    expect(await errorCode(db.query("select cancel_reservation($1)", [unknown]))).toBe("HT004");
  });
});

describe("confirm_reservation", () => {
  it("turns a fixed-price hold into a contract with the locked price", async () => {
    const lot = await newLot(10);
    const hold = await reserve(db, lot, SEED.littleGullId, 4);

    // The lot's price changes after the hold: the contract keeps the locked price.
    await db.query("update lots set price_aud_per_kg = 99.00 where id = $1", [lot]);
    const { rows } = await db.query(
      `select bags, pricing_type, price_aud_per_kg, price_fixed_at is not null as is_fixed
       from confirm_reservation($1)`,
      [hold.id],
    );

    expect(rows[0]).toEqual({
      bags: 4,
      pricing_type: "fixed",
      price_aud_per_kg: "20.00",
      is_fixed: true,
    });
    // Bags were taken when the hold was made, not again on confirmation.
    expect(await freeBags(db, lot)).toBe(6);
    expect(await errorCode(db.query("select confirm_reservation($1)", [hold.id]))).toBe("HT005");
  });

  it("leaves a differential contract without an A$ price until it is fixed", async () => {
    const lot = await newLot(10, { differential: 120 });
    const hold = await reserve(db, lot, SEED.littleGullId, 4, "differential");

    const { rows } = await db.query(
      "select price_aud_per_kg, differential_usc_per_lb, price_fixed_at from confirm_reservation($1)",
      [hold.id],
    );

    expect(rows[0]).toEqual({
      price_aud_per_kg: null,
      differential_usc_per_lb: "120.00",
      price_fixed_at: null,
    });
  });

  it("refuses a hold past its deadline", async () => {
    const lot = await newLot(10);
    const hold = await reserve(db, lot, SEED.littleGullId, 4);
    await db.query(
      "update reservations set expires_at = now() - interval '1 minute' where id = $1",
      [hold.id],
    );

    expect(await errorCode(db.query("select confirm_reservation($1)", [hold.id]))).toBe("HT005");
  });
});

describe("expire_holds", () => {
  it("expires overdue holds, returns their bags and leaves live holds alone", async () => {
    const lot = await newLot(10);
    const overdue = await reserve(db, lot, SEED.littleGullId, 3);
    const live = await reserve(db, lot, SEED.stonefruitId, 2);
    await db.query(
      "update reservations set expires_at = now() - interval '1 minute' where id = $1",
      [overdue.id],
    );

    // The every-minute job may get there first; either way the end state is the same.
    await db.query("select expire_holds()");

    const { rows } = await db.query<{ id: string; status: string }>(
      "select id, status from reservations where lot_id = $1",
      [lot],
    );
    const status = Object.fromEntries(rows.map((r) => [r.id, r.status]));
    expect(status[overdue.id]).toBe("expired");
    expect(status[live.id]).toBe("held");
    expect(await freeBags(db, lot)).toBe(8);
  });

  it("is scheduled to run every minute", async () => {
    const { rows } = await db.query(
      "select schedule, command from cron.job where jobname = 'expire-holds'",
    );
    expect(rows).toEqual([{ schedule: "* * * * *", command: "select public.expire_holds()" }]);
  });
});

describe("API access before Day 4", () => {
  it("does not let anonymous API users call reserve_bags", async () => {
    const lot = await newLot(10);
    const anon = await connect();
    try {
      await anon.query("set role anon");
      expect(await errorCode(reserve(anon, lot, SEED.littleGullId, 1))).toBe("42501");
    } finally {
      await anon.end();
    }
    expect(await freeBags(db, lot)).toBe(10);
  });
});
