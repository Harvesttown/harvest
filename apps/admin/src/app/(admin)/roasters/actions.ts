"use server";

import { formToObject, inviteSchema, roasterSchema, settingsSchema } from "@harvesttown/validation";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { type ActionState, failed, invalid, succeeded } from "@/lib/action-state";
import { requireAdmin } from "@/lib/auth";
import { friendlyError } from "@/lib/db-errors";
import { createAdminClient } from "@/lib/supabase/admin";

export async function createRoaster(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const parsed = roasterSchema.safeParse(formToObject(formData));
  if (!parsed.success) return invalid(parsed.error, formData);

  const { data, error } = await supabase.from("roasters").insert(parsed.data).select("id").single();
  if (error) return failed(friendlyError(error), formData);

  revalidatePath("/", "layout");
  // Straight to their page, where people can be invited.
  redirect(`/roasters/${data.id}`);
}

export async function updateRoaster(
  roasterId: string,
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const parsed = roasterSchema.safeParse(formToObject(formData));
  if (!parsed.success) return invalid(parsed.error, formData);

  const { error } = await supabase.from("roasters").update(parsed.data).eq("id", roasterId);
  if (error) return failed(friendlyError(error), formData);

  revalidatePath("/", "layout");
  return succeeded("Saved.");
}

export async function updateDefaultHold(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const parsed = settingsSchema.safeParse(formToObject(formData));
  if (!parsed.success) return invalid(parsed.error, formData);

  const { error } = await supabase.from("app_settings").update(parsed.data).eq("id", true);
  if (error) return failed(friendlyError(error), formData);

  revalidatePath("/", "layout");
  return succeeded(`New holds now last ${parsed.data.default_hold_hours} hours by default.`);
}

/**
 * Invites a person to a roaster business: Supabase emails them a link to
 * choose a password (see supabase/templates/invite.html), and they are
 * linked to the business straight away.
 */
export async function invitePerson(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const parsed = inviteSchema.safeParse(formToObject(formData));
  if (!parsed.success) return invalid(parsed.error, formData);
  const { email, roaster_id } = parsed.data;

  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.inviteUserByEmail(email);
  if (error) {
    const alreadyExists =
      error.code === "email_exists" || /already been registered/i.test(error.message);
    return failed(
      alreadyExists ? "That email already has a Harvesttown login." : error.message,
      formData,
    );
  }

  const { error: linkError } = await supabase
    .from("roaster_members")
    .insert({ user_id: data.user.id, roaster_id });
  if (linkError) {
    // Don't leave a login that isn't linked to any business.
    await admin.auth.admin.deleteUser(data.user.id);
    return failed(friendlyError(linkError), formData);
  }

  revalidatePath("/", "layout");
  return succeeded(`Invite sent to ${email}.`);
}
