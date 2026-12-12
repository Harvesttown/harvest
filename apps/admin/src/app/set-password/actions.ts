"use server";

import { formToObject, newPasswordSchema } from "@harvesttown/validation";
import { redirect } from "next/navigation";
import { type ActionState, failed, invalid } from "@/lib/action-state";
import { createClient } from "@/lib/supabase/server";

export async function setPassword(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = newPasswordSchema.safeParse(formToObject(formData));
  if (!parsed.success) return invalid(parsed.error, formData);

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) {
    return failed(
      "Your invite link has expired or was already used. Ask Harvesttown to send a new one.",
    );
  }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return failed(error.message);

  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (isAdmin) redirect("/holds");

  // Roasters use the roaster app, not this site.
  await supabase.auth.signOut();
  redirect("/set-password/done");
}
