"use client";

import { useActionState } from "react";
import { FormMessage, SelectField, SubmitButton, TextArea, TextField } from "@/components/form";
import { initialActionState } from "@/lib/action-state";
import { createFarm } from "./actions";

export function FarmForm() {
  const [state, action] = useActionState(createFarm, initialActionState);
  // After a successful add, start with an empty form again.
  const fieldState = state.ok ? {} : state;

  return (
    <form action={action} className="space-y-4">
      <FormMessage state={state} />
      <TextField
        name="name"
        label="Name"
        placeholder="Finca El Mirador"
        required
        state={fieldState}
      />
      <SelectField
        name="producer_type"
        label="Type"
        options={[
          { value: "farm", label: "Farm" },
          { value: "cooperative", label: "Cooperative" },
        ]}
        defaultValue="farm"
        state={fieldState}
      />
      <TextField name="region" label="Region" placeholder="Huila" required state={fieldState} />
      <TextField
        name="municipality"
        label="Municipality"
        placeholder="Pitalito"
        state={fieldState}
      />
      <TextField
        name="country_code"
        label="Country"
        defaultValue="CO"
        hint="Two-letter code: CO for Colombia."
        state={fieldState}
      />
      <TextArea name="notes" label="Notes" state={fieldState} />
      <SubmitButton>Add farm</SubmitButton>
    </form>
  );
}
