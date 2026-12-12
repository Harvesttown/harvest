import { CATALOGUE, CAUCA, HUILA, NARINO, SOLD_OUT, TOLIMA } from "@/test/lots";
import {
  aud,
  bagLimits,
  differentialLabel,
  filterByStage,
  journeySteps,
  lotMeta,
  lotSubtitle,
  lotTitle,
  pricingOptions,
  reservedShare,
  searchLots,
  sortLots,
  stageCounts,
  stageTag,
} from "./lots";

jest.mock("./supabase", () => ({ supabase: {} }));

describe("card text", () => {
  it("matches the mockup", () => {
    expect(lotTitle(HUILA)).toBe("Huila · Washed Caturra");
    expect(lotSubtitle(HUILA)).toBe("Finca El Mirador · 1,750 masl");
    expect(lotMeta(HUILA)).toBe("SCA 86 · ETA 8 Jan");
    expect(lotMeta(NARINO)).toBe("SCA 85.5 · Ships Jan 2027");
    expect(lotMeta(TOLIMA)).toBe("SCA 83 · Ready now");
  });

  it("copes with missing details", () => {
    expect(lotSubtitle({ ...HUILA, altitude_masl: null })).toBe("Finca El Mirador");
    expect(lotMeta({ ...HUILA, sca_score: null, eta_on: null })).toBe("ETA TBC");
    expect(lotMeta({ ...NARINO, export_month: null })).toBe("SCA 85.5 · Ship date TBC");
    expect(lotTitle({ ...HUILA, process: "other" })).toBe("Huila · Caturra");
  });

  it("tags each stage in words, and sold-out lots as sold out", () => {
    expect(stageTag(NARINO)).toEqual({ label: "In Colombia", tone: "amber" });
    expect(stageTag(HUILA)).toEqual({ label: "On the water", tone: "sky" });
    expect(stageTag(TOLIMA)).toEqual({ label: "In AU store", tone: "leaf" });
    expect(stageTag(SOLD_OUT)).toEqual({ label: "Sold out", tone: "muted" });
  });

  it("fills the bar with the share already reserved", () => {
    expect(reservedShare(NARINO)).toBe(0);
    expect(reservedShare(CAUCA)).toBeCloseTo(0.7);
    expect(reservedShare(SOLD_OUT)).toBe(1);
  });
});

describe("search", () => {
  const ids = (lots: { id: string }[]) => lots.map((l) => l.id);

  it("finds by region, variety, process or farm, ignoring case and accents", () => {
    expect(ids(searchLots(CATALOGUE, "narino"))).toEqual(["narino"]);
    expect(ids(searchLots(CATALOGUE, "PINK"))).toEqual(["cauca"]);
    expect(ids(searchLots(CATALOGUE, "natural"))).toEqual(["cauca"]);
    expect(ids(searchLots(CATALOGUE, "esperanza"))).toEqual(["cauca"]);
  });

  it("needs every word to match", () => {
    expect(ids(searchLots(CATALOGUE, "washed castillo"))).toEqual(["sold-out"]);
    expect(searchLots(CATALOGUE, "washed geisha")).toEqual([]);
  });

  it("returns everything for an empty search", () => {
    expect(searchLots(CATALOGUE, "   ")).toHaveLength(5);
  });
});

describe("filters", () => {
  it("counts lots in each stage", () => {
    expect(stageCounts(CATALOGUE)).toEqual({
      all: 5,
      at_origin: 2,
      on_the_water: 1,
      in_store: 2,
    });
  });

  it("filters by stage", () => {
    expect(filterByStage(CATALOGUE, "at_origin").map((l) => l.id)).toEqual(["narino", "cauca"]);
    expect(filterByStage(CATALOGUE, "all")).toHaveLength(5);
  });
});

it("orders lots ready soonest first and sold-out lots last", () => {
  expect(sortLots(CATALOGUE).map((l) => l.id)).toEqual([
    "tolima",
    "huila",
    "cauca",
    "narino",
    "sold-out",
  ]);
});

describe("lot page", () => {
  const steps = (lot: typeof HUILA) =>
    journeySteps(lot).map((step) => `${step.label} | ${step.state} | ${step.when}`);

  it("shows the journey of a lot still in Colombia", () => {
    expect(steps(NARINO)).toEqual([
      "Bought at farm | done | 2 Sep 2026",
      "Milled & graded | current | Now",
      "Left Buenaventura | upcoming | Jan 2027",
      "On the water | upcoming | ",
      "Adelaide warehouse | upcoming | ETA TBC",
    ]);
  });

  it("shows the journey of a lot on the water", () => {
    expect(steps(HUILA)).toEqual([
      "Bought at farm | done | 2 Sep 2026",
      "Milled & graded | done | 15 Oct 2026",
      "Left Buenaventura | done | 20 Nov 2026",
      "On the water | current | Now",
      "Adelaide warehouse | upcoming | ETA 8 Jan 2027",
    ]);
  });

  it("shows the journey of a lot in store", () => {
    expect(steps(TOLIMA).at(-1)).toBe("Adelaide warehouse | done | Arrived 28 Oct 2026");
    expect(journeySteps(TOLIMA).every((step) => step.state === "done")).toBe(true);
  });

  it("limits bags to the minimum order, or all that's left when fewer", () => {
    expect(bagLimits({ free_bags: 46, min_bags: 1 })).toEqual({ min: 1, max: 46 });
    expect(bagLimits({ free_bags: 46, min_bags: 5 })).toEqual({ min: 5, max: 46 });
    expect(bagLimits({ free_bags: 3, min_bags: 5 })).toEqual({ min: 3, max: 3 });
    expect(bagLimits({ free_bags: 0, min_bags: 5 })).toEqual({ min: 0, max: 0 });
  });

  it("offers only the prices the lot has", () => {
    expect(pricingOptions(HUILA)).toEqual(["fixed", "differential"]);
    expect(pricingOptions({ ...HUILA, differential_usc_per_lb: null })).toEqual(["fixed"]);
    expect(pricingOptions({ ...HUILA, price_aud_per_kg: null })).toEqual(["differential"]);
  });

  it("formats prices", () => {
    expect(aud(21.5)).toBe("A$21.50");
    expect(aud(15050)).toBe("A$15,050.00");
    expect(differentialLabel(85)).toBe("C + 85¢/lb");
    expect(differentialLabel(-10)).toBe("C − 10¢/lb");
  });
});
