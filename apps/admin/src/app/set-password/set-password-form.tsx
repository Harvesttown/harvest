"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton, TextField } from "@/components/form";
import { initialActionState } from "@/lib/action-state";
import { setPassword } from "./actions";

export function SetPasswordForm() {
  const [state, action] = useActionState(setPassword, initialActionState);

  return (
    <form action={action} className="space-y-4">
      <FormMessage state={state} />
      <TextField
        name="password"
        label="New password"
        type="password"
        autoComplete="new-password"
        hint="At least 10 characters, with letters and numbers."
        required
        state={state}
      />
      <TextField
        name="confirm"
        label="Type it again"
        type="password"
        autoComplete="new-password"
        required
        state={state}
      />
      <SubmitButton>Save password</SubmitButton>
    </form>
  );
}
