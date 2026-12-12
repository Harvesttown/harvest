"use server";

import {
  dispatchReleaseSchema,
  fixPriceSchema,
  formToObject,
  releaseActionSchema,
  sampleRequestActionSchema,
} from "@harvesttown/validation";
import { revalidatePath } from "next/cache";
import { type ActionState, failed, invalid, succeeded } from "@/lib/action-state";
import { requireAdmin } from "@/lib/auth";
import { friendlyError } from "@/lib/db-errors";

/** Set the A$/kg on a C + differential contract; closes its fix request. */
export async function setFixedPrice(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const parsed = fixPriceSchema.safeParse(formToObject(formData));
  if (!parsed.success) return invalid(parsed.error, formData);

  const { error } = await supabase.rpc("fix_contract_price", {
    p_contract_id: parsed.data.contract_id,
    p_price_aud_per_kg: parsed.data.price_aud_per_kg,
  });
  if (error) return failed(friendlyError(error), formData);

  revalidatePath("/", "layout");
  return succeeded("Price fixed. The roaster sees it in My coffee.");
}

/** The bags have left the warehouse: they now count as delivered. */
export async function dispatchRelease(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const parsed = dispatchReleaseSchema.safeParse(formToObject(formData));
  if (!parsed.success) return invalid(parsed.error, formData);

  const { error } = await supabase.rpc("dispatch_release", {
    p_release_id: parsed.data.release_id,
    p_on: parsed.data.on,
  });
  if (error) return failed(friendlyError(error), formData);

  revalidatePath("/", "layout");
  return succeeded("Dispatched.");
}

/** Cancel a release request; the bags go back on the contract. */
export async function cancelRelease(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const parsed = releaseActionSchema.safeParse(formToObject(formData));
  if (!parsed.success) return failed("That release wasn't found.");

  const { error } = await supabase.rpc("cancel_release", {
    p_release_id: parsed.data.release_id,
  });
  if (error) return failed(friendlyError(error));

  revalidatePath("/", "layout");
  return succeeded("Release cancelled.");
}

/** Mark a sample request as sent (with the date) or cancel it. */
export async function updateSampleRequest(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const parsed = sampleRequestActionSchema.safeParse(formToObject(formData));
  if (!parsed.success) return invalid(parsed.error, formData);

  const { data, error } = await supabase
    .from("sample_requests")
    .update({ status: parsed.data.status, sent_on: parsed.data.sent_on })
    .eq("id", parsed.data.sample_request_id)
    .eq("status", "open")
    .select("id");
  if (error) return failed(friendlyError(error), formData);
  if (data.length === 0) return failed("That request was already handled.");

  revalidatePath("/", "layout");
  return succeeded(parsed.data.status === "sent" ? "Marked as sent." : "Request cancelled.");
}
