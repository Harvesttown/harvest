import { describe, expect, it } from "vitest";
import {
  advanceShipmentSchema,
  dispatchReleaseSchema,
  fieldErrors,
  fixPriceSchema,
  formToObject,
  inviteSchema,
  lotSchema,
  newPasswordSchema,
  roasterSchema,
  sampleRequestActionSchema,
  shipmentSchema,
} from "../src";

const FARM = "b0000000-0000-4000-8000-000000000001";

/** Builds FormData the way a browser sends it: every value a string. */
function form(values: Record<string, string>): Record<string, FormDataEntryValue> {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return formToObject(data);
}

const validLot = {
  code: " hui-2701-02 ",
  farm_id: FARM,
  shipment_id: "",
  region: "Huila",
  variety: "Caturra",
  process: "washed",
  altitude_masl: "1750",
  sca_score: "86.5",
  tasting_notes: "",
  bag_weight_kg: "70",
  total_bags: "120",
  min_bags: "5",
  price_aud_per_kg: "21.50",
  differential_usc_per_lb: "",
  purchased_on: "2026-09-02",
  milled_on: "",
};

describe("lotSchema", () => {
  it("turns form strings into database values", () => {
    const result = lotSchema.parse(form({ ...validLot, is_published: "on" }));

    expect(result).toEqual({
      code: "HUI-2701-02",
      farm_id: FARM,
      shipment_id: null,
      region: "Huila",
      variety: "Caturra",
      process: "washed",
      altitude_masl: 1750,
      sca_score: 86.5,
      tasting_notes: null,
      bag_weight_kg: 70,
      total_bags: 120,
      min_bags: 5,
      price_aud_per_kg: 21.5,
      differential_usc_per_lb: null,
      purchased_on: "2026-09-02",
      milled_on: null,
      is_published: true,
    });
  });

  it("treats an unticked checkbox as unpublished", () => {
    expect(lotSchema.parse(form(validLot)).is_published).toBe(false);
  });

  it("explains what's wrong, field by field", () => {
    const result = lotSchema.safeParse(
      form({
        ...validLot,
        code: "",
        farm_id: "",
        process: "roasted",
        total_bags: "0",
        altitude_masl: "high",
        price_aud_per_kg: "-3",
      }),
    );

    expect(result.success).toBe(false);
    expect(fieldErrors(result.error!)).toEqual({
      code: "Lot code is required",
      farm_id: "Choose a farm",
      process: "Choose a process",
      total_bags: "Bags must be 1 or more",
      altitude_masl: "Altitude must be a number",
      price_aud_per_kg: "Price must be more than 0",
    });
  });

  it("keeps the minimum order between 1 and the total bags", () => {
    expect(fieldErrors(lotSchema.safeParse(form({ ...validLot, min_bags: "0" })).error!)).toEqual({
      min_bags: "Minimum order must be 1 bag or more",
    });
    expect(fieldErrors(lotSchema.safeParse(form({ ...validLot, min_bags: "121" })).error!)).toEqual(
      { min_bags: "Minimum order can't be more than the total bags" },
    );
  });

  it("needs a price before a lot can be published", () => {
    const result = lotSchema.safeParse(
      form({ ...validLot, price_aud_per_kg: "", is_published: "on" }),
    );

    expect(fieldErrors(result.error!)).toEqual({
      is_published: "Add a fixed price or a differential before publishing",
    });
  });

  it("refuses milling before purchase", () => {
    const result = lotSchema.safeParse(
      form({ ...validLot, purchased_on: "2026-09-02", milled_on: "2026-08-01" }),
    );

    expect(fieldErrors(result.error!)).toEqual({ milled_on: "Milling can't be before purchase" });
  });
});

describe("shipmentSchema", () => {
  it("stores the export month as the 1st of the month", () => {
    const result = shipmentSchema.parse(
      form({
        reference: "ht-2702",
        export_month: "2027-02",
        dry_mill: "",
        container_size_ft: "20",
        capacity_bags: "275",
        destination_warehouse_id: "a0000000-0000-4000-8000-000000000001",
      }),
    );

    expect(result).toMatchObject({
      reference: "HT-2702",
      export_month: "2027-02-01",
      dry_mill: null,
      container_size_ft: 20,
      capacity_bags: 275,
    });
  });

  it("only allows 20 or 40 ft containers", () => {
    const result = shipmentSchema.safeParse(
      form({
        reference: "HT-2702",
        export_month: "2027-02",
        container_size_ft: "30",
        capacity_bags: "275",
        destination_warehouse_id: "a0000000-0000-4000-8000-000000000001",
      }),
    );

    expect(fieldErrors(result.error!)).toEqual({ container_size_ft: "Choose 20 ft or 40 ft" });
  });
});

describe("advanceShipmentSchema", () => {
  it("needs a date, ETA optional", () => {
    const shipment_id = "c0000000-0000-4000-8000-000000000003";

    expect(advanceShipmentSchema.parse(form({ shipment_id, on: "2027-01-15", eta: "" }))).toEqual({
      shipment_id,
      on: "2027-01-15",
      eta: null,
    });
    expect(
      fieldErrors(advanceShipmentSchema.safeParse(form({ shipment_id, on: "" })).error!),
    ).toEqual({ on: "Date is required" });
    expect(
      fieldErrors(advanceShipmentSchema.safeParse(form({ shipment_id, on: "15/01/2027" })).error!),
    ).toEqual({ on: "Date must be a date" });
  });
});

describe("roasterSchema", () => {
  it("cleans up ABN and email, and leaves hold length empty for the default", () => {
    const result = roasterSchema.parse(
      form({
        business_name: "Bean There",
        abn: "51 824 753 556",
        contact_name: "",
        contact_email: " Hello@BeanThere.test ",
        city: "Hobart",
        hold_hours: "",
      }),
    );

    expect(result).toEqual({
      business_name: "Bean There",
      abn: "51824753556",
      contact_name: null,
      contact_email: "hello@beanthere.test",
      city: "Hobart",
      hold_hours: null,
    });
  });

  it("refuses a bad ABN and an unreasonable hold length", () => {
    const result = roasterSchema.safeParse(
      form({
        business_name: "Bean There",
        abn: "123",
        contact_email: "hello@beanthere.test",
        hold_hours: "1000",
      }),
    );

    expect(fieldErrors(result.error!)).toEqual({
      abn: "An ABN has 11 digits",
      hold_hours: "Hold length must be 720 hours (30 days) or less",
    });
  });
});

describe("inviteSchema", () => {
  it("needs a real email address", () => {
    const result = inviteSchema.safeParse(
      form({ roaster_id: "e0000000-0000-4000-8000-000000000001", email: "sam@" }),
    );

    expect(fieldErrors(result.error!)).toEqual({ email: "Enter a valid email address" });
  });
});

describe("newPasswordSchema", () => {
  it("matches the login rules: 10+ characters, letters and numbers, typed twice", () => {
    expect(
      newPasswordSchema.safeParse({ password: "harvest2026", confirm: "harvest2026" }).success,
    ).toBe(true);
    expect(
      fieldErrors(newPasswordSchema.safeParse({ password: "short1", confirm: "short1" }).error!),
    ).toEqual({ password: "Use at least 10 characters" });
    expect(
      fieldErrors(
        newPasswordSchema.safeParse({ password: "onlyletters", confirm: "onlyletters" }).error!,
      ),
    ).toEqual({ password: "Include at least one number" });
    expect(
      fieldErrors(
        newPasswordSchema.safeParse({ password: "harvest2026", confirm: "harvest2027" }).error!,
      ),
    ).toEqual({ confirm: "The passwords don't match" });
  });
});

describe("admin request forms", () => {
  const CONTRACT = "00000000-0000-4000-8000-000000000002";

  it("reads a fixed price and refuses nonsense", () => {
    expect(
      fixPriceSchema.parse(form({ contract_id: CONTRACT, price_aud_per_kg: "33.10" })),
    ).toEqual({
      contract_id: CONTRACT,
      price_aud_per_kg: 33.1,
    });
    expect(
      fieldErrors(
        fixPriceSchema.safeParse(form({ contract_id: CONTRACT, price_aud_per_kg: "0" })).error!,
      ),
    ).toEqual({ price_aud_per_kg: "Price must be more than 0" });
  });

  it("needs a dispatch date", () => {
    expect(
      fieldErrors(dispatchReleaseSchema.safeParse(form({ release_id: CONTRACT, on: "" })).error!),
    ).toEqual({ on: "Dispatch date is required" });
  });

  it("needs a sent date only when marking a sample sent", () => {
    const id = { sample_request_id: CONTRACT };
    expect(
      sampleRequestActionSchema.parse(form({ ...id, status: "cancelled", sent_on: "" })),
    ).toEqual({
      ...id,
      status: "cancelled",
      sent_on: null,
    });
    expect(
      fieldErrors(
        sampleRequestActionSchema.safeParse(form({ ...id, status: "sent", sent_on: "" })).error!,
      ),
    ).toEqual({ sent_on: "Enter the date it was sent" });
  });
});
