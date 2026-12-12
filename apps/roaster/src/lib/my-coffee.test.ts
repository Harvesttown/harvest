import {
  ANTIOQUIA_CONTRACT,
  CAUCA_UNFIXED,
  DONE,
  STORE_UNFIXED,
  TOLIMA_CONTRACT,
} from "@/test/my-coffee";
import {
  contractPriceLine,
  contractStatusLine,
  contractTag,
  contractTitle,
  deliveredShare,
  fixReminder,
  holdTag,
  releaseDates,
  sortContracts,
} from "./my-coffee";

jest.mock("./supabase", () => ({ supabase: {} }));

describe("contract cards", () => {
  it("show the lot, bags and price", () => {
    expect(contractTitle(TOLIMA_CONTRACT)).toBe("Tolima · Washed Excelso blend");
    expect(contractPriceLine(TOLIMA_CONTRACT)).toBe("100 bags · A$15.90/kg");
    expect(contractPriceLine(CAUCA_UNFIXED)).toBe("40 bags · C + 140¢/lb");
  });

  it("say where the coffee is, or what's been delivered", () => {
    expect(contractStatusLine(TOLIMA_CONTRACT)).toBe("60 delivered · 30 left · 10 on the way");
    expect(contractStatusLine({ ...TOLIMA_CONTRACT, releasing_bags: 0 })).toBe(
      "60 delivered · 30 left",
    );
    expect(contractStatusLine(CAUCA_UNFIXED)).toBe("ETA 8 Jan 2027");
    expect(contractStatusLine(ANTIOQUIA_CONTRACT)).toBe("Ships Jan 2027");
    expect(contractStatusLine(DONE)).toBe("All 100 bags delivered");
  });

  it("tag the stage in words", () => {
    expect(contractTag(TOLIMA_CONTRACT).label).toBe("In AU store");
    expect(contractTag(CAUCA_UNFIXED).label).toBe("On the water");
    expect(contractTag(ANTIOQUIA_CONTRACT).label).toBe("In Colombia");
    expect(contractTag(DONE).label).toBe("Delivered");
  });

  it("fill the bar with what's been delivered", () => {
    expect(deliveredShare(TOLIMA_CONTRACT)).toBe(0.6);
    expect(deliveredShare(CAUCA_UNFIXED)).toBe(0);
  });

  it("put coffee in store first and finished contracts last", () => {
    expect(
      sortContracts([DONE, ANTIOQUIA_CONTRACT, CAUCA_UNFIXED, TOLIMA_CONTRACT]).map((c) => c.id),
    ).toEqual(["c-tolima", "c-cauca", "c-antioquia", "c-done"]);
  });
});

describe("fix reminder", () => {
  it("counts contracts still on C + differential and points at the first", () => {
    expect(fixReminder([TOLIMA_CONTRACT, CAUCA_UNFIXED])).toEqual({
      text: "1 contract still on C + differential. Fix your price before release.",
      fixId: "c-cauca",
    });
    expect(fixReminder([CAUCA_UNFIXED, STORE_UNFIXED])?.text).toMatch(/^2 contracts still/);
  });

  it("waits quietly once a fix has been asked for", () => {
    expect(fixReminder([{ ...CAUCA_UNFIXED, fix_requested: true }])).toEqual({
      text: "Price fix asked for on 1 contract. We'll confirm the price here.",
      fixId: null,
    });
  });

  it("is gone when every price is fixed", () => {
    expect(fixReminder([TOLIMA_CONTRACT, DONE])).toBeNull();
  });
});

it("tags holds with hours left", () => {
  const now = Date.parse("2026-12-12T00:00:00Z");
  expect(holdTag("2026-12-14T00:00:00Z", now)).toBe("On hold 48h");
  expect(holdTag("2026-12-12T00:30:00Z", now)).toBe("On hold <1h");
});

it("offers release days on the next weekdays only", () => {
  // Friday 11 Dec 2026: next are Mon 14 … (weekend skipped)
  const dates = releaseDates(new Date(2026, 11, 11), 3);
  expect(dates).toEqual([
    { value: "2026-12-14", label: "Mon 14 Dec" },
    { value: "2026-12-15", label: "Tue 15 Dec" },
    { value: "2026-12-16", label: "Wed 16 Dec" },
  ]);
});
