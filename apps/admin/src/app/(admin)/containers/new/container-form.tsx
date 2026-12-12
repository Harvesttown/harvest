"use client";

import { useActionState } from "react";
import { FormMessage, SelectField, SubmitButton, TextField } from "@/components/form";
import { initialActionState } from "@/lib/action-state";
import { createContainer } from "../actions";

export function ContainerForm({ warehouses }: { warehouses: { value: string; label: string }[] }) {
  const [state, action] = useActionState(createContainer, initialActionState);

  return (
    <form action={action} className="space-y-6">
      <FormMessage state={state} />
      <div className="grid gap-4 sm:grid-cols-3">
        <TextField
          name="reference"
          label="Reference"
          placeholder="HT-2702"
          required
          state={state}
        />
        <TextField name="export_month" label="Export month" type="month" required state={state} />
        <TextField name="dry_mill" label="Dry mill" placeholder="Trilladora Pasto" state={state} />
        <SelectField
          name="container_size_ft"
          label="Size"
          options={[
            { value: "20", label: "20 ft" },
            { value: "40", label: "40 ft" },
          ]}
          defaultValue="20"
          state={state}
        />
        <TextField
          name="capacity_bags"
          label="Capacity (bags)"
          type="number"
          defaultValue={275}
          hint="About 275 bags of 70 kg fit a 20 ft container."
          required
          state={state}
        />
        <SelectField
          name="destination_warehouse_id"
          label="Going to"
          options={warehouses}
          defaultValue={warehouses[0]?.value}
          state={state}
        />
      </div>
      <SubmitButton>Add container</SubmitButton>
    </form>
  );
}
