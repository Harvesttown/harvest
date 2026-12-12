"use client";

import { Suspense, use, useActionState } from "react";
import { FormMessage, SubmitButton, TextField } from "@/components/form";
import { initialActionState } from "@/lib/action-state";
import { login } from "./actions";

/**
 * The notice (e.g. "this site is for admins") comes from the URL. Only that
 * line waits for it, so the inputs are on screen straight away and nothing
 * typed is lost.
 */
export function LoginForm({ notice }: { notice: Promise<string | undefined> }) {
  const [state, action] = useActionState(login, initialActionState);

  return (
    <form action={action} className="space-y-4">
      {state.message ? (
        <FormMessage state={state} />
      ) : (
        <Suspense>
          <Notice notice={notice} />
        </Suspense>
      )}
      <TextField
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        required
        state={state}
      />
      <TextField
        name="password"
        label="Password"
        type="password"
        autoComplete="current-password"
        required
        state={state}
      />
      <SubmitButton pendingLabel="Logging in…">Log in</SubmitButton>
    </form>
  );
}

function Notice({ notice }: { notice: Promise<string | undefined> }) {
  return <FormMessage state={{ message: use(notice) }} />;
}
