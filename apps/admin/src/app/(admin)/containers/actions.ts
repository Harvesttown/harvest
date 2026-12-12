"use server";

import { advanceShipmentSchema, formToObject, shipmentSchema } from "@harvesttown/validation";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { type ActionState, failed, invalid, succeeded } from "@/lib/action-state";
import { requireAdmin } from "@/lib/auth";
import { friendlyError } from "@/lib/db-errors";

export async function createContainer(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const parsed = shipmentSchema.safeParse(formToObject(formData));
  if (!parsed.success) return invalid(parsed.error, formData);

  const { error } = await supabase.from("shipments").insert(parsed.data);
  if (error) return failed(friendlyError(error), formData);

  revalidatePath("/", "layout");
  redirect("/containers");
}

/** Filling → on the water → arrived. The database refuses any other move. */
export async function advanceContainer(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const parsed = advanceShipmentSchema.safeParse(formToObject(formData));
  if (!parsed.success) return invalid(parsed.error, formData);

  const { data, error } = await supabase.rpc("advance_shipment", {
    p_shipment_id: parsed.data.shipment_id,
    p_on: parsed.data.on,
    p_eta: parsed.data.eta ?? undefined,
  });
  if (error) return failed(friendlyError(error), formData);

  revalidatePath("/", "layout");
  return succeeded(
    data.status === "arrived"
      ? `${data.reference} has arrived. Its lots now show as in store.`
      : `${data.reference} is on the water. Its lots now show as on the water.`,
  );
}
