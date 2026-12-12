import type { Tables } from "@harvesttown/db";
import type { PricingType } from "./lots";
import { supabase } from "./supabase";

export type Hold = Pick<
  Tables<"reservations">,
  "id" | "bags" | "expires_at" | "pricing_type" | "price_aud_per_kg" | "differential_usc_per_lb"
>;
export type SampleRequest = Pick<Tables<"sample_requests">, "id" | "created_at" | "note">;

const HOLD_COLUMNS =
  "id, bags, expires_at, pricing_type, price_aud_per_kg, differential_usc_per_lb";

/** A failed action, with a message ready to show. */
export class ActionError extends Error {
  constructor(
    message: string,
    /** True when stock changed under us, so the lot should be reloaded. */
    readonly stockChanged = false,
  ) {
    super(message);
  }
}

/** This business's current holds and open sample request on one lot. */
export async function fetchMyActivity(lotId: string) {
  const now = new Date().toISOString();
  const [holds, samples] = await Promise.all([
    supabase
      .from("reservations")
      .select(HOLD_COLUMNS)
      .eq("lot_id", lotId)
      .eq("status", "held")
      .gt("expires_at", now)
      .order("expires_at"),
    supabase
      .from("sample_requests")
      .select("id, created_at, note")
      .eq("lot_id", lotId)
      .eq("status", "open")
      .maybeSingle(),
  ]);
  if (holds.error) throw holds.error;
  if (samples.error) throw samples.error;
  return { holds: holds.data ?? [], sample: samples.data };
}

/** Turns a reserve error into a sentence for the roaster. */
export function reserveErrorMessage(error: { code?: string; message?: string }): ActionError {
  switch (error.code) {
    case "HT001": {
      const left = Number(/Only (\d+) bags left/.exec(error.message ?? "")?.[1] ?? NaN);
      if (left === 0) {
        return new ActionError("Someone has just reserved the last bags of this lot.", true);
      }
      const now = Number.isNaN(left) ? "" : ` Only ${left} ${left === 1 ? "is" : "are"} left now.`;
      return new ActionError(`Someone has just reserved some of these bags.${now}`, true);
    }
    case "HT009":
      return new ActionError(`${error.message ?? "That's below this lot's minimum order"}.`, true);
    case "HT002":
      return new ActionError("This lot is no longer on offer.", true);
    case "HT006":
      return new ActionError("That price isn't offered for this lot any more.", true);
    default:
      return new ActionError("Couldn't reserve. Check your connection and try again.");
  }
}

export async function reserveBags(lotId: string, bags: number, pricing: PricingType) {
  const { data, error } = await supabase
    .rpc("reserve_bags", { p_lot_id: lotId, p_bags: bags, p_pricing_type: pricing })
    .select(HOLD_COLUMNS)
    .single();
  if (error) throw reserveErrorMessage(error);
  return data as Hold;
}

export async function cancelHold(reservationId: string) {
  const { error } = await supabase.rpc("cancel_reservation", {
    p_reservation_id: reservationId,
  });
  if (!error) return;
  if (error.code === "HT005") {
    throw new ActionError("This hold has already been confirmed, cancelled or expired.", true);
  }
  throw new ActionError("Couldn't cancel. Check your connection and try again.");
}

export async function requestSample(lotId: string, note: string) {
  const { data, error } = await supabase
    .rpc("request_sample", { p_lot_id: lotId, p_note: note.trim() || undefined })
    .select("id, created_at, note")
    .single();
  if (!error) return data as SampleRequest;
  if (error.code === "HT010") {
    throw new ActionError("You've already asked for a sample of this lot.", true);
  }
  if (error.code === "HT002") throw new ActionError("This lot is no longer on offer.", true);
  throw new ActionError("Couldn't send the request. Check your connection and try again.");
}

// ---------------------------------------------------------------------------
// Hold times
// ---------------------------------------------------------------------------

/** "Mon 14 Dec, 3:00 pm" in the phone's own time zone. */
export function holdUntil(expiresAt: string) {
  return new Date(expiresAt)
    .toLocaleString("en-AU", {
      weekday: "short",
      day: "numeric",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
    })
    .replace(/^(\w{3}),/, "$1")
    .replace(/\s?(am|pm)$/i, (match) => ` ${match.trim().toLowerCase()}`);
}

/** "47 h 12 m left", "12 m left", or null once it has expired. */
export function holdTimeLeft(expiresAt: string, now = Date.now()) {
  const minutes = Math.floor((new Date(expiresAt).getTime() - now) / 60_000);
  if (minutes < 0) return null;
  const hours = Math.floor(minutes / 60);
  return hours > 0 ? `${hours} h ${minutes % 60} m left` : `${minutes} m left`;
}
