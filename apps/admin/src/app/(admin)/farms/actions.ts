"use server";

import { farmSchema, formToObject } from "@harvesttown/validation";
import { revalidatePath } from "next/cache";
import { type ActionState, failed, invalid, succeeded } from "@/lib/action-state";
import { requireAdmin } from "@/lib/auth";
import { friendlyError } from "@/lib/db-errors";

export async function createFarm(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const parsed = farmSchema.safeParse(formToObject(formData));
  if (!parsed.success) return invalid(parsed.error, formData);

  const { error } = await supabase.from("farms").insert(parsed.data);
  if (error) return failed(friendlyError(error), formData);

  revalidatePath("/", "layout");
  return succeeded(`${parsed.data.name} added.`);
}
