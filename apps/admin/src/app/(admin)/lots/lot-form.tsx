"use client";

import type { Tables } from "@harvesttown/db";
import { useActionState } from "react";
import {
  CheckboxField,
  FormMessage,
  SelectField,
  SubmitButton,
  TextArea,
  TextField,
} from "@/components/form";
import { type ActionState, initialActionState } from "@/lib/action-state";
import { processLabel } from "@/lib/format";

type Option = { value: string; label: string };

const PROCESS_OPTIONS = Object.entries(processLabel).map(([value, label]) => ({ value, label }));

export function LotForm({
  action,
  lot,
  farms,
  containers,
  submitLabel,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  lot?: Tables<"lots">;
  farms: Option[];
  containers: Option[];
  submitLabel: string;
}) {
  const [state, formAction] = useActionState(action, initialActionState);

  return (
    <form action={formAction} className="space-y-8">
      <FormMessage state={state} />

      <fieldset className="grid gap-4 sm:grid-cols-3">
        <legend className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted">
          The coffee
        </legend>
        <TextField
          name="code"
          label="Lot code"
          placeholder="HUI-2701-01"
          defaultValue={lot?.code}
          required
          state={state}
        />
        <TextField
          name="region"
          label="Region"
          placeholder="Huila"
          defaultValue={lot?.region}
          required
          state={state}
        />
        <TextField
          name="variety"
          label="Variety"
          placeholder="Caturra"
          defaultValue={lot?.variety}
          required
          state={state}
        />
        <SelectField
          name="process"
          label="Process"
          options={PROCESS_OPTIONS}
          defaultValue={lot?.process}
          placeholder="Choose…"
          state={state}
        />
        <TextField
          name="altitude_masl"
          label="Altitude (masl)"
          type="number"
          defaultValue={lot?.altitude_masl}
          state={state}
        />
        <TextField
          name="sca_score"
          label="SCA score"
          type="number"
          defaultValue={lot?.sca_score}
          state={state}
        />
        <TextArea
          name="tasting_notes"
          label="Tasting notes"
          placeholder="Panela, red apple, milk chocolate"
          defaultValue={lot?.tasting_notes}
          className="sm:col-span-3"
          state={state}
        />
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-3">
        <legend className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted">
          Where it comes from and where it is
        </legend>
        <SelectField
          name="farm_id"
          label="Farm"
          options={farms}
          defaultValue={lot?.farm_id}
          placeholder="Choose…"
          hint="Missing? Add it under Farms."
          state={state}
        />
        <SelectField
          name="shipment_id"
          label="Container"
          options={containers}
          defaultValue={lot?.shipment_id}
          placeholder="Not in a container yet"
          hint="The lot's stage follows its container."
          state={state}
        />
        <div />
        <TextField
          name="purchased_on"
          label="Bought at farm"
          type="date"
          defaultValue={lot?.purchased_on}
          state={state}
        />
        <TextField
          name="milled_on"
          label="Milled & graded"
          type="date"
          defaultValue={lot?.milled_on}
          state={state}
        />
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-3">
        <legend className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted">
          Stock and price
        </legend>
        <TextField
          name="total_bags"
          label="Total bags"
          type="number"
          defaultValue={lot?.total_bags}
          hint={
            lot
              ? `${lot.free_bags} free now. Changing the total moves free bags by the same amount.`
              : "All bags start free."
          }
          required
          state={state}
        />
        <TextField
          name="bag_weight_kg"
          label="Bag weight (kg)"
          type="number"
          defaultValue={lot?.bag_weight_kg ?? 70}
          required
          state={state}
        />
        <TextField
          name="min_bags"
          label="Minimum order (bags)"
          type="number"
          defaultValue={lot?.min_bags ?? 1}
          hint="If fewer are left, a roaster takes all that's left."
          required
          state={state}
        />
        <TextField
          name="price_aud_per_kg"
          label="Fixed price (A$/kg)"
          type="number"
          defaultValue={lot?.price_aud_per_kg}
          state={state}
        />
        <TextField
          name="differential_usc_per_lb"
          label="C + differential (¢/lb)"
          type="number"
          defaultValue={lot?.differential_usc_per_lb}
          hint="Leave empty to offer fixed price only."
          state={state}
        />
      </fieldset>

      <CheckboxField
        name="is_published"
        label="Published: roasters can see and reserve this lot"
        defaultChecked={lot?.is_published ?? false}
        state={state}
      />

      <SubmitButton>{submitLabel}</SubmitButton>
    </form>
  );
}
