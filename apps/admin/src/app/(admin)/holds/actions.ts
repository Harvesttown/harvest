"use server";

import { formToObject, reservationActionSchema } from "@harvesttown/validation";
import { revalidatePath } from "next/cache";
import { type ActionState, failed, succeeded } from "@/lib/action-state";
import { requireAdmin } from "@/lib/auth";
import { friendlyError } from "@/lib/db-errors";

export async function confirmHold(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const parsed = reservationActionSchema.safeParse(formToObject(formData));
  if (!parsed.success) return failed("That hold wasn't found.");

  const { error } = await supabase.rpc("confirm_reservation", {
    p_reservation_id: parsed.data.reservation_id,
  });
  if (error) return failed(friendlyError(error));

  revalidatePath("/", "layout");
  return succeeded("Confirmed: a contract was created.");
}

export async function cancelHold(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const parsed = reservationActionSchema.safeParse(formToObject(formData));
  if (!parsed.success) return failed("That hold wasn't found.");

  const { error } = await supabase.rpc("cancel_reservation", {
    p_reservation_id: parsed.data.reservation_id,
  });
  if (error) return failed(friendlyError(error));

  revalidatePath("/", "layout");
  return succeeded("Cancelled: the bags are free again.");
}
