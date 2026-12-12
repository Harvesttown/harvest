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
  freeBags,
  reserve,
} from "./helpers";

let db: pg.Client;
let lotIds: string[] = [];

async function newLot(totalBags: number, options: { published?: boolean } = {}) {
  const id = await createTestLot(db, { totalBags, ...options });
  lotIds.push(id);
  return id;
}

/** Runs a query as a user and returns the rows. */
async function rowsAs<T extends pg.QueryResultRow = Record<string, unknown>>(
  user: string,
  sql: string,
  params: unknown[] = [],
): Promise<T[]> {
  return asUser(db, user, async () => (await db.query<T>(sql, params)).rows);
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

describe("logged-out visitors", () => {
  it("see nothing at all", async () => {
    for (const table of [
      "lots",
      "lot_catalogue",
      "sample_requests",
      "releases",
      "price_fix_requests",
      "my_contracts",
      "my_coffee_totals",
      "farms",
      "shipments",
      "warehouses",
      "roasters",
      "reservations",
      "contracts",
      "app_settings",
      "admins",
      "roaster_members",
    ]) {
      expect(await rowsAs("anon", `select * from ${table}`), table).toEqual([]);
    }
  });

  it("cannot call the reservation functions", async () => {
    const lot = await newLot(10);
    const hold = await reserve(db, lot, SEED.littleGullId, 1);

    expect(await errorCode(asUser(db, "anon", () => reserve(db, lot, null, 1)))).toBe("42501");
    expect(
      await errorCode(
        asUser(db, "anon", () => db.query("select cancel_reservation($1)", [hold.id])),
      ),
    ).toBe("42501");
    expect(await freeBags(db, lot)).toBe(9);
  });
});

describe("a login not linked to any business", () => {
  it("sees nothing and cannot reserve", async () => {
    const lot = await newLot(10);

    expect(await rowsAs(USERS.nobody, "select id from lots")).toEqual([]);
    expect(await rowsAs(USERS.nobody, "select id from reservations")).toEqual([]);
    expect(await errorCode(asUser(db, USERS.nobody, () => reserve(db, lot, null, 1)))).toBe(
      "42501",
    );
  });
});

describe("roasters", () => {
  it("see published lots only", async () => {
    const hidden = await newLot(10, { published: false });

    const visible = await rowsAs<{ id: string }>(USERS.sam, "select id from lots");

    expect(visible.map((r) => r.id)).not.toContain(hidden);
    expect(visible).toHaveLength(5); // the five published seed lots
  });

  it("see the catalogue: published lots only, with farm, stage and bag counts", async () => {
    const hidden = await newLot(10, { published: false });
    const shown = await newLot(12);
    await reserve(db, shown, SEED.littleGullId, 5);

    const rows = await rowsAs<{
      id: string;
      farm_name: string;
      stage: string;
      total_bags: number;
      free_bags: number;
      reserved_bags: number;
    }>(USERS.sam, "select * from lot_catalogue");
    const ids = rows.map((r) => r.id);

    expect(ids).not.toContain(hidden);
    expect(rows).toHaveLength(6); // five published seed lots plus ours
    expect(rows.find((r) => r.id === shown)).toMatchObject({
      total_bags: 12,
      free_bags: 7,
      reserved_bags: 5,
    });
    const huila = rows.find((r) => r.farm_name === "Finca El Mirador");
    expect(huila).toMatchObject({ stage: "on_the_water", total_bags: 120, free_bags: 46 });
  });

  it("cannot write through the catalogue", async () => {
    const lot = await newLot(10);
    const code = await errorCode(
      asUser(db, USERS.sam, () =>
        db.query("update lot_catalogue set free_bags = 0 where id = $1", [lot]),
      ),
    );
    // 55000: the view can't be written to; 42501: no permission. Either is a refusal.
    expect(["42501", "55000"]).toContain(code);
    expect(await freeBags(db, lot)).toBe(10);
  });

  it("see only their own business, reservations and contracts", async () => {
    for (const table of ["roasters", "reservations", "contracts"]) {
      const column = table === "roasters" ? "id" : "roaster_id";
      const rows = await rowsAs<{ owner: string }>(
        USERS.sam,
        `select ${column} as owner from ${table}`,
      );
      expect(rows.length, table).toBeGreaterThan(0);
      expect(new Set(rows.map((r) => r.owner)), table).toEqual(new Set([SEED.littleGullId]));
    }
  });

  it("share their business's data with colleagues", async () => {
    const sams = await rowsAs(USERS.sam, "select id from reservations order by id");
    const jos = await rowsAs(USERS.jo, "select id from reservations order by id");

    expect(jos).toEqual(sams);
    expect(await rowsAs(USERS.jo, "select user_id from roaster_members")).toHaveLength(2);
  });

  it("cannot see the admin list", async () => {
    expect(await rowsAs(USERS.sam, "select * from admins")).toEqual([]);
  });

  it("reserve for their own business without saying which", async () => {
    const lot = await newLot(10);

    const hold = await asUser(db, USERS.alex, () => reserve(db, lot, null, 3));

    expect(hold.roaster_id).toBe(SEED.stonefruitId);
    expect(await freeBags(db, lot)).toBe(7);
  });

  it("cannot reserve on behalf of another business", async () => {
    const lot = await newLot(10);

    expect(
      await errorCode(asUser(db, USERS.alex, () => reserve(db, lot, SEED.littleGullId, 3))),
    ).toBe("42501");
    expect(await freeBags(db, lot)).toBe(10);
  });

  it("can cancel their own holds, including a colleague's", async () => {
    const lot = await newLot(10);
    const hold = await asUser(db, USERS.sam, () => reserve(db, lot, null, 4));

    const [row] = await rowsAs(USERS.jo, "select status from cancel_reservation($1)", [hold.id]);

    expect(row).toEqual({ status: "cancelled" });
    expect(await freeBags(db, lot)).toBe(10);
  });

  it("cannot cancel another business's hold (it looks like it doesn't exist)", async () => {
    const lot = await newLot(10);
    const hold = await reserve(db, lot, SEED.littleGullId, 4);

    expect(
      await errorCode(
        asUser(db, USERS.alex, () => db.query("select cancel_reservation($1)", [hold.id])),
      ),
    ).toBe("HT004");
    expect(await freeBags(db, lot)).toBe(6);
  });

  it("cannot confirm holds, even their own", async () => {
    const lot = await newLot(10);
    const hold = await asUser(db, USERS.sam, () => reserve(db, lot, null, 4));

    expect(
      await errorCode(
        asUser(db, USERS.sam, () => db.query("select confirm_reservation($1)", [hold.id])),
      ),
    ).toBe("42501");
  });

  it("cannot write reservations, contracts or lots directly", async () => {
    const lot = await newLot(10);
    const hold = await reserve(db, lot, SEED.littleGullId, 2);

    // Inserting is refused outright.
    expect(
      await errorCode(
        asUser(db, USERS.sam, () =>
          db.query(
            `insert into reservations (lot_id, roaster_id, bags, expires_at, price_aud_per_kg)
             values ($1, $2, 1, now(), 20)`,
            [lot, SEED.littleGullId],
          ),
        ),
      ),
    ).toBe("42501");
    expect(
      await errorCode(
        asUser(db, USERS.sam, () =>
          db.query("update reservations set bags = 1 where id = $1", [hold.id]),
        ),
      ),
    ).toBe("42501");

    // Updating a lot they can see changes nothing.
    const updated = await asUser(db, USERS.sam, () =>
      db.query("update lots set price_aud_per_kg = 1 where id = $1", [lot]),
    );
    expect(updated.rowCount).toBe(0);
  });
});

describe("admins", () => {
  it("see everything, including unpublished lots and every roaster's holds", async () => {
    const hidden = await newLot(10, { published: false });

    const lots = await rowsAs<{ id: string }>(USERS.admin, "select id from lots");
    const reservations = await rowsAs<{ roaster_id: string }>(
      USERS.admin,
      "select roaster_id from reservations",
    );

    expect(lots.map((r) => r.id)).toContain(hidden);
    expect(new Set(reservations.map((r) => r.roaster_id))).toEqual(
      new Set([SEED.littleGullId, SEED.stonefruitId]),
    );
  });

  it("reserve for a roaster and confirm holds into contracts", async () => {
    const lot = await newLot(10);

    const hold = await asUser(db, USERS.admin, () => reserve(db, lot, SEED.stonefruitId, 5));
    const [contract] = await rowsAs(
      USERS.admin,
      "select roaster_id, bags from confirm_reservation($1)",
      [hold.id],
    );

    expect(contract).toEqual({ roaster_id: SEED.stonefruitId, bags: 5 });
  });

  it("must say which roaster when reserving", async () => {
    const lot = await newLot(10);

    expect(await errorCode(asUser(db, USERS.admin, () => reserve(db, lot, null, 1)))).toBe("HT003");
  });

  it("create lots whose free bags start at the total", async () => {
    const [created] = await rowsAs<{ id: string; free_bags: number }>(
      USERS.admin,
      `insert into lots (code, farm_id, region, variety, process, total_bags, price_aud_per_kg)
       values ('TEST-ADMIN-NEW', $1, 'Huila', 'Geisha', 'washed', 40, 30)
       returning id, free_bags`,
      [SEED.farmId],
    );
    lotIds.push(created!.id);

    expect(created!.free_bags).toBe(40);
  });

  it("cannot set free bags by hand", async () => {
    const lot = await newLot(10);

    expect(
      await errorCode(
        asUser(db, USERS.admin, () =>
          db.query("update lots set free_bags = 100 where id = $1", [lot]),
        ),
      ),
    ).toBe("42501");
    expect(await freeBags(db, lot)).toBe(10);
  });

  it("changing a lot's total moves free bags by the same amount, never below what's held", async () => {
    const lot = await newLot(10);
    await reserve(db, lot, SEED.littleGullId, 6); // 4 free

    await asUser(db, USERS.admin, () =>
      db.query("update lots set total_bags = 15 where id = $1", [lot]),
    );
    expect(await freeBags(db, lot)).toBe(9);

    // Cutting the total to 5 would leave -1 free while 6 bags are held.
    expect(
      await errorCode(
        asUser(db, USERS.admin, () =>
          db.query("update lots set total_bags = 5 where id = $1", [lot]),
        ),
      ),
    ).toBe("23514");
    expect(await freeBags(db, lot)).toBe(9);
  });
});
