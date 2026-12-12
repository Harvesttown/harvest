"use server";

import type { TablesInsert } from "@harvesttown/db";
import { formToObject, lotSchema } from "@harvesttown/validation";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { type ActionState, failed, invalid } from "@/lib/action-state";
import { requireAdmin } from "@/lib/auth";
import { friendlyError } from "@/lib/db-errors";

// Free bags are never sent from here: the database sets them (equal to the
// total for a new lot, and moved along with the total when it changes).

export async function createLot(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const parsed = lotSchema.safeParse(formToObject(formData));
  if (!parsed.success) return invalid(parsed.error, formData);

  // The generated types list free_bags as required, but a database trigger
  // sets it (to the total) and app users aren't allowed to send it.
  const newLot = parsed.data as TablesInsert<"lots">;
  const { error } = await supabase.from("lots").insert(newLot);
  if (error) return failed(friendlyError(error), formData);

  revalidatePath("/", "layout");
  redirect("/lots");
}

export async function updateLot(
  lotId: string,
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const parsed = lotSchema.safeParse(formToObject(formData));
  if (!parsed.success) return invalid(parsed.error, formData);

  const { error, count } = await supabase
    .from("lots")
    .update(parsed.data, { count: "exact" })
    .eq("id", lotId);
  if (error) return failed(friendlyError(error), formData);
  if (count === 0) return failed("That lot no longer exists.", formData);

  revalidatePath("/", "layout");
  redirect("/lots");
}
