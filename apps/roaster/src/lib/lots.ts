import type { Tables } from "@harvesttown/db";
import { supabase } from "./supabase";

/** One lot card's data, from the lot_catalogue view. */
export type CatalogueLot = Tables<"lot_catalogue">;
export type Stage = NonNullable<CatalogueLot["stage"]>;

export async function fetchCatalogue(): Promise<CatalogueLot[]> {
  const { data, error } = await supabase.from("lot_catalogue").select("*");
  if (error) throw error;
  return sortLots(data ?? []);
}

/** One lot for the lot page, or null if it's gone or no longer published. */
export async function fetchLot(id: string): Promise<CatalogueLot | null> {
  const { data, error } = await supabase
    .from("lot_catalogue")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data;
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
export function lotTitle(lot: Pick<CatalogueLot, "region" | "variety" | "process">) {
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

/** "2 Sep 2026" */
export function longDate(date: string) {
  const { day, month, year } = parts(date);
  return `${day} ${month} ${year}`;
}

// ---------------------------------------------------------------------------
// Lot page
// ---------------------------------------------------------------------------

/** "Finca El Mirador · 1,750 masl · SCA 86" */
export function lotDetailLine(lot: CatalogueLot) {
  const sca = lot.sca_score === null ? null : `SCA ${Number(lot.sca_score)}`;
  return [lotSubtitle(lot), sca].filter(Boolean).join(" · ");
}

export type StepState = "done" | "current" | "upcoming";

export interface JourneyStep {
  label: string;
  state: StepState;
  /** Date or status shown on the right. */
  when: string;
}

/** The five stages from farm to warehouse, as on the lot page. */
export function journeySteps(lot: CatalogueLot): JourneyStep[] {
  const shipped = lot.stage === "on_the_water" || lot.stage === "in_store";
  const arrived = lot.stage === "in_store";
  const port = lot.origin_port ?? "port";
  const warehouse = lot.warehouse_city ? `${lot.warehouse_city} warehouse` : "Australian warehouse";

  const steps: { label: string; done: boolean; doneWhen: string; laterWhen: string }[] = [
    {
      label: "Bought at farm",
      done: shipped || lot.purchased_on !== null,
      doneWhen: lot.purchased_on ? longDate(lot.purchased_on) : "Done",
      laterWhen: "",
    },
    {
      label: "Milled & graded",
      done: shipped || lot.milled_on !== null,
      doneWhen: lot.milled_on ? longDate(lot.milled_on) : "Done",
      laterWhen: "",
    },
    {
      label: `Left ${port}`,
      done: shipped,
      doneWhen: lot.departed_on ? longDate(lot.departed_on) : "Done",
      laterWhen: lot.export_month
        ? `${parts(lot.export_month).month} ${parts(lot.export_month).year}`
        : "TBC",
    },
    {
      label: "On the water",
      done: arrived,
      doneWhen: lot.arrived_on ? longDate(lot.arrived_on) : "Done",
      laterWhen: "",
    },
    {
      label: warehouse,
      done: arrived,
      doneWhen: lot.arrived_on ? `Arrived ${longDate(lot.arrived_on)}` : "Arrived",
      laterWhen: lot.eta_on ? `ETA ${longDate(lot.eta_on)}` : "ETA TBC",
    },
  ];

  const current = steps.findIndex((step) => !step.done);
  return steps.map((step, index) => {
    if (step.done) return { label: step.label, state: "done", when: step.doneWhen };
    if (index === current) {
      return { label: step.label, state: "current", when: step.laterWhen || "Now" };
    }
    return { label: step.label, state: "upcoming", when: step.laterWhen };
  });
}

/** Smallest and largest number of bags a roaster can reserve right now. */
export function bagLimits(lot: Pick<CatalogueLot, "free_bags" | "min_bags">) {
  const max = Math.max(0, lot.free_bags);
  return { min: Math.min(Math.max(1, lot.min_bags), max), max };
}

export type PricingType = "fixed" | "differential";

/** The pricing choices this lot offers, fixed first. */
export function pricingOptions(lot: CatalogueLot): PricingType[] {
  const options: PricingType[] = [];
  if (lot.price_aud_per_kg !== null) options.push("fixed");
  if (lot.differential_usc_per_lb !== null) options.push("differential");
  return options;
}

const AUD = new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD" });

/** "A$21.50" */
export function aud(amount: number) {
  return AUD.format(amount).replace(/^\$/, "A$");
}

/** "C + 85¢/lb" (or "C − 10¢/lb" for a discount) */
export function differentialLabel(usCentsPerLb: number) {
  const value = Number(usCentsPerLb);
  return value < 0 ? `C − ${Math.abs(value)}¢/lb` : `C + ${value}¢/lb`;
}

/** "Jan 2027" */
export function monthYear(date: string) {
  const { month, year } = parts(date);
  return `${month} ${year}`;
}
