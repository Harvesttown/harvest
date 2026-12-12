"use server";

import { formToObject, loginSchema } from "@harvesttown/validation";
import { redirect } from "next/navigation";
import { type ActionState, failed, invalid } from "@/lib/action-state";
import { createClient } from "@/lib/supabase/server";

export async function login(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = loginSchema.safeParse(formToObject(formData));
  if (!parsed.success) return invalid(parsed.error, formData);

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return failed("Wrong email or password.", formData);

  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) {
    await supabase.auth.signOut();
    return failed(
      "This site is for Harvesttown admins. Roasters will log in from the Harvesttown app.",
      formData,
    );
  }

  redirect("/holds");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
