import type { Tables } from "@harvesttown/db";
import { supabase } from "./supabase";

/** One lot card's data, from the lot_catalogue view. */
export type CatalogueLot = Tables<"lot_catalogue">;
export type Stage = NonNullable<CatalogueLot["stage"]>;

export const CATALOGUE_COLUMNS =
  "id, code, region, variety, process, altitude_masl, sca_score, total_bags, free_bags, reserved_bags, stage, farm_name, producer_type, country_code, export_month, departed_on, eta_on, arrived_on";

export async function fetchCatalogue(): Promise<CatalogueLot[]> {
  const { data, error } = await supabase.from("lot_catalogue").select(CATALOGUE_COLUMNS);
  if (error) throw error;
  return sortLots(data ?? []);
}

// ---------------------------------------------------------------------------
// Filters
// ---------------------------------------------------------------------------

export type StageFilter = "all" | Stage;

export const STAGE_FILTERS: { value: StageFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "at_origin", label: "In Colombia" },
  { value: "on_the_water", label: "On the water" },
  { value: "in_store", label: "In AU" },
];

/** Lower case without accents, so "narino" finds "Nariño". */
function fold(text: string) {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

/** Lots whose region, variety, process or farm contain every word typed. */
export function searchLots(lots: CatalogueLot[], query: string): CatalogueLot[] {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return lots;
  return lots.filter((lot) => {
    const haystack = fold(
      [lot.region, lot.variety, lot.process, processLabel(lot.process), lot.farm_name].join(" "),
    );
    return words.every((word) => haystack.includes(word));
  });
}

export function filterByStage(lots: CatalogueLot[], filter: StageFilter): CatalogueLot[] {
  return filter === "all" ? lots : lots.filter((lot) => lot.stage === filter);
}

/** How many lots each filter chip would show. */
export function stageCounts(lots: CatalogueLot[]): Record<StageFilter, number> {
  const counts: Record<StageFilter, number> = {
    all: lots.length,
    at_origin: 0,
    on_the_water: 0,
    in_store: 0,
  };
  for (const lot of lots) if (lot.stage) counts[lot.stage] += 1;
  return counts;
}

// ---------------------------------------------------------------------------
// Order: lots with bags first, the ones you can have soonest first, sold out last.
// ---------------------------------------------------------------------------

const STAGE_ORDER: Record<Stage, number> = { in_store: 0, on_the_water: 1, at_origin: 2 };

export function sortLots(lots: CatalogueLot[]): CatalogueLot[] {
  return [...lots].sort(
    (a, b) =>
      Number(isSoldOut(a)) - Number(isSoldOut(b)) ||
      STAGE_ORDER[a.stage ?? "at_origin"] - STAGE_ORDER[b.stage ?? "at_origin"] ||
      a.code.localeCompare(b.code),
  );
}

// ---------------------------------------------------------------------------
// Card text
// ---------------------------------------------------------------------------

const PROCESS_LABELS: Record<CatalogueLot["process"], string> = {
  washed: "Washed",
  honey: "Honey",
  natural: "Natural",
  anaerobic: "Anaerobic",
  other: "",
};

export function processLabel(process: CatalogueLot["process"]) {
  return PROCESS_LABELS[process];
}

const COUNTRY_NAMES: Record<string, string> = { CO: "Colombia" };

/** "Huila · Washed Caturra" */
export function lotTitle(lot: CatalogueLot) {
  const coffee = [processLabel(lot.process), lot.variety].filter(Boolean).join(" ");
  return `${lot.region} · ${coffee}`;
}

/** "Finca El Mirador · 1,750 masl" */
export function lotSubtitle(lot: CatalogueLot) {
  const parts = [lot.farm_name];
  if (lot.altitude_masl) parts.push(`${lot.altitude_masl.toLocaleString("en-AU")} masl`);
  return parts.join(" · ");
}

export function isSoldOut(lot: CatalogueLot) {
  return lot.free_bags <= 0;
}

export type StageTone = "amber" | "sky" | "leaf" | "muted";

/** The status tag: always words, with colour only as an extra hint. */
export function stageTag(lot: CatalogueLot): { label: string; tone: StageTone } {
  if (isSoldOut(lot)) return { label: "Sold out", tone: "muted" };
  switch (lot.stage) {
    case "in_store":
      return { label: "In AU store", tone: "leaf" };
    case "on_the_water":
      return { label: "On the water", tone: "sky" };
    default:
      return { label: `In ${COUNTRY_NAMES[lot.country_code] ?? "origin"}`, tone: "amber" };
  }
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Database dates are plain "YYYY-MM-DD", so read them without time zones. */
function parts(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  return { year, month: MONTHS[month - 1], day };
}

/** "ETA 8 Jan", "Ships Jan 2027", "Ready now" */
export function lotTiming(lot: CatalogueLot) {
  switch (lot.stage) {
    case "in_store":
      return "Ready now";
    case "on_the_water": {
      if (!lot.eta_on) return "ETA TBC";
      const { day, month } = parts(lot.eta_on);
      return `ETA ${day} ${month}`;
    }
    default: {
      if (!lot.export_month) return "Ship date TBC";
      const { month, year } = parts(lot.export_month);
      return `Ships ${month} ${year}`;
    }
  }
}

/** "SCA 86 · ETA 8 Jan" */
export function lotMeta(lot: CatalogueLot) {
  const sca = lot.sca_score === null ? null : `SCA ${Number(lot.sca_score)}`;
  return [sca, lotTiming(lot)].filter(Boolean).join(" · ");
}

/** Share of the lot already held or sold, 0 to 1, for the bar. */
export function reservedShare(lot: CatalogueLot) {
  if (lot.total_bags <= 0) return 0;
  const reserved = lot.reserved_bags ?? lot.total_bags - lot.free_bags;
  return Math.min(1, Math.max(0, reserved / lot.total_bags));
}
