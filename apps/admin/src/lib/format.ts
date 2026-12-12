import type { Enums } from "@harvesttown/db";

// Display helpers. Dates are shown in Adelaide time, where the business is.
const TIME_ZONE = "Australia/Adelaide";

export function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  // Plain dates (YYYY-MM-DD) have no time zone: show them as written.
  const date = value.length === 10 ? new Date(`${value}T00:00:00Z`) : new Date(value);
  return date.toLocaleDateString("en-AU", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: value.length === 10 ? "UTC" : TIME_ZONE,
  });
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return "—";
  return new Date(value).toLocaleString("en-AU", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: TIME_ZONE,
  });
}

export function formatMonth(value: string | null | undefined): string {
  if (!value) return "—";
  return new Date(`${value}T00:00:00Z`).toLocaleDateString("en-AU", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** "in 31 h", "in 12 min" or "overdue". */
export function timeLeft(expiresAt: string, now = Date.now()): string {
  const minutes = Math.round((new Date(expiresAt).getTime() - now) / 60_000);
  if (minutes <= 0) return "overdue";
  if (minutes < 60) return `in ${minutes} min`;
  return `in ${Math.round(minutes / 60)} h`;
}

export function formatPrice(
  pricingType: Enums<"pricing_type">,
  aud: number | null,
  differential: number | null,
): string {
  if (pricingType === "fixed") return aud === null ? "—" : `A$${aud.toFixed(2)}/kg`;
  const diff = differential === null ? "—" : `${differential >= 0 ? "+" : ""}${differential}¢/lb`;
  return aud === null ? `C ${diff}` : `C ${diff} · fixed at A$${aud.toFixed(2)}/kg`;
}

export const processLabel: Record<Enums<"coffee_process">, string> = {
  washed: "Washed",
  honey: "Honey",
  natural: "Natural",
  anaerobic: "Anaerobic",
  other: "Other",
};

export const stageLabel: Record<Enums<"lot_stage">, string> = {
  at_origin: "In Colombia",
  on_the_water: "On the water",
  in_store: "In AU store",
};

export const shipmentStatusLabel: Record<Enums<"shipment_status">, string> = {
  filling: "Filling",
  on_the_water: "On the water",
  arrived: "Arrived",
};

export const reservationStatusLabel: Record<Enums<"reservation_status">, string> = {
  held: "On hold",
  confirmed: "Confirmed",
  cancelled: "Cancelled",
  expired: "Expired",
};

export type Tone = "neutral" | "mint" | "amber" | "sky" | "leaf" | "danger";

export const stageTone: Record<Enums<"lot_stage">, Tone> = {
  at_origin: "amber",
  on_the_water: "sky",
  in_store: "leaf",
};

export const shipmentStatusTone: Record<Enums<"shipment_status">, Tone> = {
  filling: "amber",
  on_the_water: "sky",
  arrived: "leaf",
};

export const reservationStatusTone: Record<Enums<"reservation_status">, Tone> = {
  held: "amber",
  confirmed: "leaf",
  cancelled: "neutral",
  expired: "neutral",
};
