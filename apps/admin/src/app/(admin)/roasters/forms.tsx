"use client";

import type { Tables } from "@harvesttown/db";
import { useActionState } from "react";
import { FormMessage, SubmitButton, TextField } from "@/components/form";
import { type ActionState, initialActionState } from "@/lib/action-state";
import { invitePerson, updateDefaultHold } from "./actions";

export function RoasterForm({
  action,
  roaster,
  defaultHoldHours,
  submitLabel,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  roaster?: Tables<"roasters">;
  defaultHoldHours: number;
  submitLabel: string;
}) {
  const [state, formAction] = useActionState(action, initialActionState);

  return (
    <form action={formAction} className="space-y-6">
      <FormMessage state={state} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          name="business_name"
          label="Business name"
          defaultValue={roaster?.business_name}
          required
          state={state}
        />
        <TextField name="abn" label="ABN" defaultValue={roaster?.abn} state={state} />
        <TextField
          name="contact_name"
          label="Contact name"
          defaultValue={roaster?.contact_name}
          state={state}
        />
        <TextField
          name="contact_email"
          label="Contact email"
          type="email"
          defaultValue={roaster?.contact_email}
          hint="For your records. Logins are added below with “Invite a person”."
          required
          state={state}
        />
        <TextField name="city" label="City" defaultValue={roaster?.city} state={state} />
        <TextField
          name="hold_hours"
          label="Hold length (hours)"
          type="number"
          defaultValue={roaster?.hold_hours}
          hint={`Leave empty to use the default (${defaultHoldHours} hours). Applies to new holds only.`}
          state={state}
        />
      </div>
      <SubmitButton>{submitLabel}</SubmitButton>
    </form>
  );
}

export function InviteForm({ roasterId }: { roasterId: string }) {
  const [state, action] = useActionState(invitePerson, initialActionState);

  return (
    <form action={action} className="space-y-3">
      <FormMessage state={state} />
      <input type="hidden" name="roaster_id" value={roasterId} />
      <div className="flex flex-wrap items-end gap-3">
        <TextField
          name="email"
          label="Email"
          type="email"
          placeholder="name@roastery.com.au"
          required
          className="min-w-64 flex-1"
          state={state.ok ? {} : state}
        />
        <SubmitButton pendingLabel="Sending…">Send invite</SubmitButton>
      </div>
    </form>
  );
}

export function DefaultHoldForm({ hours }: { hours: number }) {
  const [state, action] = useActionState(updateDefaultHold, initialActionState);

  return (
    <form action={action} className="space-y-3">
      <FormMessage state={state} />
      <div className="flex flex-wrap items-end gap-3">
        <TextField
          name="default_hold_hours"
          label="Default hold length (hours)"
          type="number"
          defaultValue={hours}
          hint="How long a reservation is held before its bags go back on sale. Roasters with their own hold length keep theirs."
          className="max-w-md"
          state={state}
        />
        <SubmitButton>Save</SubmitButton>
      </div>
    </form>
  );
}
