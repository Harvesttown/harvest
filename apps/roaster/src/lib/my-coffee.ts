import type { Tables } from "@harvesttown/db";
import { ActionError } from "./reserving";
import { aud, differentialLabel, longDate, lotTitle, monthYear, type StageTone } from "./lots";
import { supabase } from "./supabase";

export type Contract = Tables<"my_contracts">;
export type Totals = Pick<
  Tables<"my_coffee_totals">,
  "on_hold" | "in_transit" | "in_store" | "delivered"
>;

export interface HeldLot {
  id: string;
  bags: number;
  expires_at: string;
  pricing_type: "fixed" | "differential";
  price_aud_per_kg: number | null;
  differential_usc_per_lb: number | null;
  lot: { id: string; region: string; variety: string; process: Contract["process"] } | null;
}

const NO_TOTALS: Totals = { on_hold: 0, in_transit: 0, in_store: 0, delivered: 0 };

export async function fetchMyCoffee() {
  const now = new Date().toISOString();
  const [totals, contracts, holds] = await Promise.all([
    supabase
      .from("my_coffee_totals")
      .select("on_hold, in_transit, in_store, delivered")
      .maybeSingle(),
    supabase.from("my_contracts").select("*").order("signed_on", { ascending: false }),
    supabase
      .from("reservations")
      .select(
        "id, bags, expires_at, pricing_type, price_aud_per_kg, differential_usc_per_lb, lot:lots(id, region, variety, process)",
      )
      .eq("status", "held")
      .gt("expires_at", now)
      .order("expires_at"),
  ]);
  for (const result of [totals, contracts, holds]) if (result.error) throw result.error;
  return {
    totals: totals.data ?? NO_TOTALS,
    contracts: sortContracts(contracts.data ?? []),
    holds: (holds.data ?? []) as HeldLot[],
  };
}

export async function fetchContract(id: string): Promise<Contract | null> {
  const { data, error } = await supabase
    .from("my_contracts")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data;
}

// ---------------------------------------------------------------------------
// Order and text
// ---------------------------------------------------------------------------

const STAGE_ORDER = { in_store: 0, on_the_water: 1, at_origin: 2 } as const;

/** Coffee you can use soonest first; finished contracts last. */
export function sortContracts(contracts: Contract[]) {
  return [...contracts].sort(
    (a, b) =>
      Number(a.status === "completed") - Number(b.status === "completed") ||
      STAGE_ORDER[a.stage ?? "at_origin"] - STAGE_ORDER[b.stage ?? "at_origin"] ||
      a.lot_code.localeCompare(b.lot_code),
  );
}

export function contractTitle(contract: Contract) {
  return lotTitle(contract);
}

export function isUnfixed(contract: Contract) {
  return (
    contract.status === "active" &&
    contract.pricing_type === "differential" &&
    contract.price_aud_per_kg === null
  );
}

/** "100 bags · A$15.90/kg" or "14 bags · C + 140¢/lb" */
export function contractPriceLine(
  contract: Pick<Contract, "bags" | "price_aud_per_kg" | "differential_usc_per_lb">,
) {
  const price =
    contract.price_aud_per_kg !== null
      ? `${aud(Number(contract.price_aud_per_kg))}/kg`
      : contract.differential_usc_per_lb !== null
        ? differentialLabel(contract.differential_usc_per_lb)
        : null;
  return [`${contract.bags} ${contract.bags === 1 ? "bag" : "bags"}`, price]
    .filter(Boolean)
    .join(" · ");
}

export function contractTag(contract: Contract): { label: string; tone: StageTone } {
  if (contract.status === "completed") return { label: "Delivered", tone: "muted" };
  switch (contract.stage) {
    case "in_store":
      return { label: "In AU store", tone: "leaf" };
    case "on_the_water":
      return { label: "On the water", tone: "sky" };
    default:
      return { label: "In Colombia", tone: "amber" };
  }
}

/** The line under the bar: where the coffee is, or what's been delivered. */
export function contractStatusLine(contract: Contract) {
  const delivered = contract.delivered_bags ?? 0;
  if (contract.status === "completed") return `All ${contract.bags} bags delivered`;
  if (contract.stage === "in_store") {
    const parts = [`${delivered} delivered`, `${contract.bags_left ?? 0} left`];
    if (contract.releasing_bags) parts.push(`${contract.releasing_bags} on the way`);
    return parts.join(" · ");
  }
  if (contract.stage === "on_the_water") {
    return contract.eta_on ? `ETA ${longDate(contract.eta_on)}` : "ETA to be confirmed";
  }
  if (!contract.export_month) return "Ship date to be confirmed";
  return `Ships ${monthYear(contract.export_month)}`;
}

/** Share already delivered, 0 to 1, for the bar. */
export function deliveredShare(contract: Contract) {
  return contract.bags > 0 ? Math.min(1, (contract.delivered_bags ?? 0) / contract.bags) : 0;
}

/** "On hold 47h" */
export function holdTag(expiresAt: string, now = Date.now()) {
  const hours = Math.max(0, Math.floor((new Date(expiresAt).getTime() - now) / 3_600_000));
  return hours >= 1 ? `On hold ${hours}h` : "On hold <1h";
}

/** The C + differential reminder, or null when every price is fixed. */
export function fixReminder(contracts: Contract[]) {
  const unfixed = contracts.filter(isUnfixed);
  if (unfixed.length === 0) return null;
  const waiting = unfixed.filter((c) => !c.fix_requested);
  const word = (n: number) => (n === 1 ? "contract" : "contracts");
  if (waiting.length === 0) {
    return {
      text: `Price fix asked for on ${unfixed.length} ${word(unfixed.length)}. We'll confirm the price here.`,
      fixId: null,
    };
  }
  return {
    text: `${waiting.length} ${word(waiting.length)} still on C + differential. Fix your price before release.`,
    fixId: waiting[0]!.id,
  };
}

// ---------------------------------------------------------------------------
// Actions
// ---------------------------------------------------------------------------

export async function requestPriceFix(contractId: string, note: string) {
  const { error } = await supabase.rpc("request_price_fix", {
    p_contract_id: contractId,
    p_note: note.trim() || undefined,
  });
  if (!error) return;
  switch (error.code) {
    case "HT012":
      throw new ActionError("This contract's price is already fixed.", true);
    case "HT013":
      throw new ActionError("You've already asked to fix this price. We'll confirm it soon.", true);
    case "HT011":
      throw new ActionError("This contract can't be changed any more.", true);
    default:
      throw new ActionError("Couldn't send the request. Check your connection and try again.");
  }
}

export type ReleaseMethod = "pickup" | "delivery";

export async function requestRelease(
  contractId: string,
  release: { bags: number; method: ReleaseMethod; preferredOn: string; note: string },
) {
  const { error } = await supabase.rpc("request_release", {
    p_contract_id: contractId,
    p_bags: release.bags,
    p_method: release.method,
    p_preferred_on: release.preferredOn,
    p_note: release.note.trim() || undefined,
  });
  if (!error) return;
  switch (error.code) {
    case "HT016":
      throw new ActionError(
        `${error.message}. Someone at your business may have just asked for some.`,
        true,
      );
    case "HT015":
      throw new ActionError("Fix the price before releasing bags.", true);
    case "HT014":
      throw new ActionError("This coffee isn't in the warehouse yet.", true);
    case "HT011":
      throw new ActionError("This contract can't be changed any more.", true);
    case "22023":
      throw new ActionError("Choose pickup or delivery and a date from today on.");
    default:
      throw new ActionError("Couldn't send the request. Check your connection and try again.");
  }
}

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** The next `count` weekdays from tomorrow, as choices for a release date. */
export function releaseDates(today = new Date(), count = 8) {
  const dates: { value: string; label: string }[] = [];
  const day = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  while (dates.length < count) {
    day.setDate(day.getDate() + 1);
    if (day.getDay() === 0 || day.getDay() === 6) continue;
    const value = [
      day.getFullYear(),
      String(day.getMonth() + 1).padStart(2, "0"),
      String(day.getDate()).padStart(2, "0"),
    ].join("-");
    dates.push({
      value,
      label: `${DAY_NAMES[day.getDay()]} ${day.getDate()} ${MONTHS[day.getMonth()]}`,
    });
  }
  return dates;
}
