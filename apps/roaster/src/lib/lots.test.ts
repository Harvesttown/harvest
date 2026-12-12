import { CATALOGUE, CAUCA, HUILA, NARINO, SOLD_OUT, TOLIMA } from "@/test/lots";
import {
  filterByStage,
  lotMeta,
  lotSubtitle,
  lotTitle,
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
