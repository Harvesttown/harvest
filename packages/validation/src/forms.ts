import { Constants } from "@harvesttown/db";
import * as z from "zod";
import {
  checkbox,
  date,
  email,
  id,
  number,
  optionalDate,
  optionalId,
  optionalNumber,
  optionalText,
  text,
} from "./fields";

// Form rules shared by the admin site and (later) the roaster app.
// Output field names match the database columns, so a parsed result can be
// written straight to its table.

const { coffee_process, producer_type } = Constants.public.Enums;

export const loginSchema = z.object({
  email: email(),
  password: z.string().min(1, { error: "Enter your password" }),
});

/** Matches the Supabase Auth rule in config.jsonc: 10+ characters, letters and digits. */
export const newPasswordSchema = z
  .object({
    password: z
      .string()
      .min(10, { error: "Use at least 10 characters" })
      .regex(/[a-zA-Z]/, { error: "Include at least one letter" })
      .regex(/[0-9]/, { error: "Include at least one number" }),
    confirm: z.string(),
  })
  .refine((value) => value.password === value.confirm, {
    error: "The passwords don't match",
    path: ["confirm"],
  });

export const farmSchema = z.object({
  name: text("Name"),
  producer_type: z.enum(producer_type, { error: "Choose farm or cooperative" }),
  region: text("Region", 100),
  municipality: optionalText("Municipality", 100),
  country_code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{2}$/, { error: "Use a 2-letter country code, e.g. CO" }),
  notes: optionalText("Notes"),
});

export const lotSchema = z
  .object({
    code: text("Lot code", 40).transform((value) => value.toUpperCase()),
    farm_id: id("Farm"),
    shipment_id: optionalId("Container"),
    region: text("Region", 100),
    variety: text("Variety", 100),
    process: z.enum(coffee_process, { error: "Choose a process" }),
    altitude_masl: optionalNumber("Altitude").pipe(
      z
        .number()
        .int({ error: "Altitude must be a whole number" })
        .min(0, { error: "Altitude can't be negative" })
        .max(3000, { error: "Altitude must be 3,000 m or less" })
        .nullable(),
    ),
    sca_score: optionalNumber("SCA score").pipe(
      z
        .number()
        .min(0, { error: "SCA score must be between 0 and 100" })
        .max(100, { error: "SCA score must be between 0 and 100" })
        .nullable(),
    ),
    tasting_notes: optionalText("Tasting notes", 300),
    bag_weight_kg: number("Bag weight").pipe(
      z.number().positive({ error: "Bag weight must be more than 0" }),
    ),
    total_bags: number("Total bags").pipe(
      z
        .number()
        .int({ error: "Total bags must be a whole number" })
        .min(1, { error: "Bags must be 1 or more" }),
    ),
    min_bags: number("Minimum order").pipe(
      z
        .number()
        .int({ error: "Minimum order must be a whole number" })
        .min(1, { error: "Minimum order must be 1 bag or more" }),
    ),
    price_aud_per_kg: optionalNumber("Price").pipe(
      z.number().positive({ error: "Price must be more than 0" }).nullable(),
    ),
    differential_usc_per_lb: optionalNumber("Differential"),
    purchased_on: optionalDate("Purchase date"),
    milled_on: optionalDate("Milling date"),
    is_published: checkbox(),
  })
  .refine(
    (lot) =>
      !lot.is_published || lot.price_aud_per_kg !== null || lot.differential_usc_per_lb !== null,
    {
      error: "Add a fixed price or a differential before publishing",
      path: ["is_published"],
    },
  )
  .refine((lot) => lot.min_bags <= lot.total_bags, {
    error: "Minimum order can't be more than the total bags",
    path: ["min_bags"],
  })
  .refine((lot) => !lot.purchased_on || !lot.milled_on || lot.milled_on >= lot.purchased_on, {
    error: "Milling can't be before purchase",
    path: ["milled_on"],
  });

export const shipmentSchema = z.object({
  reference: text("Reference", 40).transform((value) => value.toUpperCase()),
  // <input type="month"> sends YYYY-MM; the database stores the 1st of the month.
  export_month: z
    .string({ error: "Export month is required" })
    .regex(/^\d{4}-\d{2}$/, { error: "Choose the export month" })
    .transform((value) => `${value}-01`),
  dry_mill: optionalText("Dry mill", 100),
  container_size_ft: z.coerce
    .number()
    .refine((value) => value === 20 || value === 40, { error: "Choose 20 ft or 40 ft" }),
  capacity_bags: number("Capacity").pipe(
    z
      .number()
      .int({ error: "Capacity must be a whole number" })
      .min(1, { error: "Capacity must be 1 or more" }),
  ),
  destination_warehouse_id: id("Warehouse"),
});

export const advanceShipmentSchema = z.object({
  shipment_id: id("Container"),
  on: date("Date"),
  eta: optionalDate("ETA"),
});

export const roasterSchema = z.object({
  business_name: text("Business name"),
  abn: optionalText("ABN", 20).pipe(
    z
      .string()
      .transform((value) => value.replace(/\s/g, ""))
      .refine((value) => /^\d{11}$/.test(value), { error: "An ABN has 11 digits" })
      .nullable(),
  ),
  contact_name: optionalText("Contact name", 100),
  contact_email: email(),
  city: optionalText("City", 100),
  // Empty means "use the default hold length".
  hold_hours: optionalNumber("Hold length").pipe(
    z
      .number()
      .int({ error: "Hold length must be whole hours" })
      .min(1, { error: "Hold length must be at least 1 hour" })
      .max(720, { error: "Hold length must be 720 hours (30 days) or less" })
      .nullable(),
  ),
});

export const inviteSchema = z.object({
  roaster_id: id("Roaster"),
  email: email(),
});

export const reservationActionSchema = z.object({
  reservation_id: id("Reservation"),
});

/** Admin enters the A$/kg for a C + differential contract. */
export const fixPriceSchema = z.object({
  contract_id: id("Contract"),
  price_aud_per_kg: number("Price").pipe(
    z
      .number()
      .positive({ error: "Price must be more than 0" })
      .max(1000, { error: "Price must be A$1,000/kg or less" }),
  ),
});

/** Admin marks a release as sent from the warehouse. */
export const dispatchReleaseSchema = z.object({
  release_id: id("Release"),
  on: date("Dispatch date"),
});

export const releaseActionSchema = z.object({
  release_id: id("Release"),
});

/** Admin marks a sample request as sent, or cancels it. */
export const sampleRequestActionSchema = z
  .object({
    sample_request_id: id("Sample request"),
    status: z.enum(["sent", "cancelled"], { error: "Choose sent or cancelled" }),
    sent_on: optionalDate("Sent date"),
  })
  .refine((value) => value.status !== "sent" || value.sent_on !== null, {
    error: "Enter the date it was sent",
    path: ["sent_on"],
  });

export const settingsSchema = z.object({
  default_hold_hours: number("Default hold length").pipe(
    z
      .number()
      .int({ error: "Hold length must be whole hours" })
      .min(1, { error: "Hold length must be at least 1 hour" })
      .max(720, { error: "Hold length must be 720 hours (30 days) or less" }),
  ),
});

export type LotInput = z.output<typeof lotSchema>;
export type FarmInput = z.output<typeof farmSchema>;
export type ShipmentInput = z.output<typeof shipmentSchema>;
export type RoasterInput = z.output<typeof roasterSchema>;
