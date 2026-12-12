"use client";

import type { Enums } from "@harvesttown/db";
import { useActionState } from "react";
import { FormMessage, SubmitButton, TextField } from "@/components/form";
import { initialActionState } from "@/lib/action-state";
import { advanceContainer } from "./actions";

/** "Mark as departed" for a filling container, "Mark as arrived" once it's on the water. */
export function AdvanceForm({
  shipmentId,
  status,
  today,
}: {
  shipmentId: string;
  status: Enums<"shipment_status">;
  today: string;
}) {
  const [state, action] = useActionState(advanceContainer, initialActionState);

  if (status === "arrived") return <FormMessage state={state} />;

  return (
    <form action={action} className="space-y-3">
      <FormMessage state={state} />
      <input type="hidden" name="shipment_id" value={shipmentId} />
      <div className="flex flex-wrap items-end gap-3">
        <TextField
          name="on"
          label={status === "filling" ? "Departed on" : "Arrived on"}
          type="date"
          defaultValue={today}
          state={state.ok ? {} : state}
        />
        {status === "filling" && (
          <TextField name="eta" label="ETA (optional)" type="date" state={state.ok ? {} : state} />
        )}
        <SubmitButton pendingLabel="Saving…">
          {status === "filling" ? "Mark as on the water" : "Mark as arrived"}
        </SubmitButton>
      </div>
    </form>
  );
}
