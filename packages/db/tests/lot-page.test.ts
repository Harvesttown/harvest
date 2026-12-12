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

async function newLot(totalBags: number, options: { minBags?: number; published?: boolean } = {}) {
  const id = await createTestLot(db, { totalBags, ...options });
  lotIds.push(id);
  return id;
}

function requestSample(user: string, lotId: string, note: string | null = null) {
  return asUser(db, user, async () => {
    const { rows } = await db.query<{ id: string; roaster_id: string; note: string | null }>(
      "select * from request_sample($1, $2)",
      [lotId, note],
    );
    return rows[0]!;
  });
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

describe("minimum order", () => {
  it("refuses fewer bags than the lot's minimum", async () => {
    const lot = await newLot(20, { minBags: 5 });

    const code = await errorCode(asUser(db, USERS.sam, () => reserve(db, lot, null, 4)));

    expect(code).toBe("HT009");
    expect(await freeBags(db, lot)).toBe(20);
  });

  it("allows the minimum and more", async () => {
    const lot = await newLot(20, { minBags: 5 });

    await asUser(db, USERS.sam, () => reserve(db, lot, null, 5));
    await asUser(db, USERS.alex, () => reserve(db, lot, null, 7));

    expect(await freeBags(db, lot)).toBe(8);
  });

  it("lets the last bags go when fewer than the minimum are left, but only all of them", async () => {
    const lot = await newLot(8, { minBags: 5 });
    await reserve(db, lot, SEED.littleGullId, 5); // 3 left, under the minimum

    expect(await errorCode(asUser(db, USERS.alex, () => reserve(db, lot, null, 2)))).toBe("HT009");
    await asUser(db, USERS.alex, () => reserve(db, lot, null, 3));
    expect(await freeBags(db, lot)).toBe(0);
  });

  it("defaults to one bag and is shown in the catalogue", async () => {
    const lot = await newLot(10);
    const rows = await asUser(
      db,
      USERS.sam,
      async () => (await db.query("select min_bags from lot_catalogue where id = $1", [lot])).rows,
    );
    expect(rows).toEqual([{ min_bags: 1 }]);
  });

  it("can only be set to 1 or more", async () => {
    const lot = await newLot(10);
    expect(
      await errorCode(
        asUser(db, USERS.admin, () =>
          db.query("update lots set min_bags = 0 where id = $1", [lot]),
        ),
      ),
    ).toBe("23514");
  });
});

describe("sample requests", () => {
  it("are saved for the roaster's business, with the person and note", async () => {
    const lot = await newLot(10);

    const request = await requestSample(USERS.sam, lot, "  Send to the Hindmarsh roastery  ");

    expect(request).toMatchObject({
      roaster_id: SEED.littleGullId,
      note: "Send to the Hindmarsh roastery",
      status: "open",
      requested_by: USERS.sam,
    });
  });

  it("allow one open request per business per lot, shared with colleagues", async () => {
    const lot = await newLot(10);
    await requestSample(USERS.sam, lot);

    expect(await errorCode(requestSample(USERS.jo, lot))).toBe("HT010");
    // A different business can still ask.
    await requestSample(USERS.alex, lot);

    const seenByJo = await asUser(
      db,
      USERS.jo,
      async () =>
        (await db.query("select roaster_id from sample_requests where lot_id = $1", [lot])).rows,
    );
    expect(seenByJo).toEqual([{ roaster_id: SEED.littleGullId }]);
  });

  it("can be asked for again once the last one was sent", async () => {
    const lot = await newLot(10);
    const first = await requestSample(USERS.sam, lot);
    await asUser(db, USERS.admin, () =>
      db.query("update sample_requests set status = 'sent', sent_on = current_date where id = $1", [
        first.id,
      ]),
    );

    await requestSample(USERS.sam, lot);
  });

  it("are refused for unpublished lots, logins without a business and logged-out visitors", async () => {
    const hidden = await newLot(10, { published: false });
    const lot = await newLot(10);

    expect(await errorCode(requestSample(USERS.sam, hidden))).toBe("HT002");
    expect(await errorCode(requestSample(USERS.nobody, lot))).toBe("42501");
    expect(await errorCode(requestSample("anon", lot))).toBe("42501");
  });

  it("can't be written directly by roasters", async () => {
    const lot = await newLot(10);
    const request = await requestSample(USERS.sam, lot);

    for (const sql of [
      `insert into sample_requests (lot_id, roaster_id) values ('${lot}', '${SEED.littleGullId}')`,
      `delete from sample_requests where id = '${request.id}'`,
      `update sample_requests set note = 'changed' where id = '${request.id}'`,
    ]) {
      expect(await errorCode(asUser(db, USERS.sam, () => db.query(sql))), sql).toBe("42501");
    }

    // Status may be changed by admins only: for a roaster the update matches no rows.
    const updated = await asUser(db, USERS.sam, () =>
      db.query("update sample_requests set status = 'sent' where id = $1", [request.id]),
    );
    expect(updated.rowCount).toBe(0);
    const { rows } = await db.query("select status, note from sample_requests where id = $1", [
      request.id,
    ]);
    expect(rows).toEqual([{ status: "open", note: null }]);
  });

  it("are all visible to admins", async () => {
    const lot = await newLot(10);
    await requestSample(USERS.sam, lot);
    await requestSample(USERS.alex, lot);

    const rows = await asUser(
      db,
      USERS.admin,
      async () => (await db.query("select id from sample_requests where lot_id = $1", [lot])).rows,
    );
    expect(rows).toHaveLength(2);
  });
});
