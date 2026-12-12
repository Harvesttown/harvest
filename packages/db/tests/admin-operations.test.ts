import { randomUUID } from "node:crypto";
import type pg from "pg";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { SEED, USERS, asUser, connect, errorCode } from "./helpers";

const ADELAIDE = "a0000000-0000-4000-8000-000000000001";

let db: pg.Client;
let shipmentIds: string[] = [];

async function newShipment(capacityBags = 100): Promise<string> {
  const { rows } = await db.query<{ id: string }>(
    `insert into shipments (reference, export_month, capacity_bags, destination_warehouse_id)
     values ($1, '2027-02-01', $2, $3) returning id`,
    [`TEST-${randomUUID().slice(0, 8)}`, capacityBags, ADELAIDE],
  );
  shipmentIds.push(rows[0]!.id);
  return rows[0]!.id;
}

/** Adds a lot to a container, acting as the admin through the API. */
function addLotAsAdmin(shipmentId: string, totalBags: number) {
  return asUser(db, USERS.admin, () =>
    db.query(
      `insert into lots (code, farm_id, shipment_id, region, variety, process, total_bags, price_aud_per_kg)
       values ($1, $2, $3, 'Test', 'Test', 'washed', $4, 20)`,
      [`TEST-${randomUUID().slice(0, 8)}`, SEED.farmId, shipmentId, totalBags],
    ),
  );
}

function advance(user: string, shipmentId: string, on: string, eta: string | null = null) {
  return asUser(db, user, async () => {
    const { rows } = await db.query<{ status: string }>(
      "select status, departed_on::text, eta_on::text, arrived_on::text from advance_shipment($1, $2, $3)",
      [shipmentId, on, eta],
    );
    return rows[0]!;
  });
}

beforeAll(async () => {
  db = await connect();
});

afterEach(async () => {
  await db.query("delete from lots where shipment_id = any($1)", [shipmentIds]);
  await db.query("delete from shipments where id = any($1)", [shipmentIds]);
  shipmentIds = [];
});

afterAll(async () => {
  await db.end();
});

describe("advance_shipment", () => {
  it("moves a container from filling to on the water to arrived", async () => {
    const shipment = await newShipment();

    expect(await advance(USERS.admin, shipment, "2027-02-10", "2027-03-25")).toEqual({
      status: "on_the_water",
      departed_on: "2027-02-10",
      eta_on: "2027-03-25",
      arrived_on: null,
    });
    expect(await advance(USERS.admin, shipment, "2027-03-22")).toMatchObject({
      status: "arrived",
      arrived_on: "2027-03-22",
    });
  });

  it("never goes past arrived", async () => {
    const shipment = await newShipment();
    await advance(USERS.admin, shipment, "2027-02-10");
    await advance(USERS.admin, shipment, "2027-03-22");

    expect(await errorCode(advance(USERS.admin, shipment, "2027-03-30"))).toBe("HT007");
  });

  it("refuses dates in the wrong order", async () => {
    const shipment = await newShipment();

    expect(await errorCode(advance(USERS.admin, shipment, "2027-02-10", "2027-02-01"))).toBe(
      "HT007",
    );
    await advance(USERS.admin, shipment, "2027-02-10");
    expect(await errorCode(advance(USERS.admin, shipment, "2027-02-09"))).toBe("HT007");
  });

  it("is admin-only", async () => {
    const shipment = await newShipment();

    expect(await errorCode(advance(USERS.sam, shipment, "2027-02-10"))).toBe("42501");
    expect(await errorCode(advance("anon", shipment, "2027-02-10"))).toBe("42501");
  });

  it("changes the stage roasters see on the lots inside", async () => {
    const shipment = await newShipment();
    await addLotAsAdmin(shipment, 10);
    const stage = async () =>
      (
        await db.query<{ stage: string }>(
          "select stage from lots_with_stage where shipment_id = $1",
          [shipment],
        )
      ).rows[0]!.stage;

    expect(await stage()).toBe("at_origin");
    await advance(USERS.admin, shipment, "2027-02-10");
    expect(await stage()).toBe("on_the_water");
    await advance(USERS.admin, shipment, "2027-03-22");
    expect(await stage()).toBe("in_store");
  });
});

describe("container capacity", () => {
  it("refuses a lot that doesn't fit", async () => {
    const shipment = await newShipment(100);
    await addLotAsAdmin(shipment, 70);

    expect(await errorCode(addLotAsAdmin(shipment, 31))).toBe("HT008");
    await addLotAsAdmin(shipment, 30); // exactly full is fine
  });

  it("refuses growing a lot past the container's capacity", async () => {
    const shipment = await newShipment(100);
    await addLotAsAdmin(shipment, 100);

    expect(
      await errorCode(
        asUser(db, USERS.admin, () =>
          db.query("update lots set total_bags = 101 where shipment_id = $1", [shipment]),
        ),
      ),
    ).toBe("HT008");
  });

  it("refuses shrinking a container below what's in it", async () => {
    const shipment = await newShipment(100);
    await addLotAsAdmin(shipment, 80);

    expect(
      await errorCode(
        asUser(db, USERS.admin, () =>
          db.query("update shipments set capacity_bags = 79 where id = $1", [shipment]),
        ),
      ),
    ).toBe("HT008");
  });
});
