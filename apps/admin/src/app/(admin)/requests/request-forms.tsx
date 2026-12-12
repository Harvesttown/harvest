"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton, TextField } from "@/components/form";
import { initialActionState } from "@/lib/action-state";
import { cancelRelease, dispatchRelease, setFixedPrice, updateSampleRequest } from "./actions";

export function FixPriceForm({ contractId }: { contractId: string }) {
  const [state, action] = useActionState(setFixedPrice, initialActionState);
  return (
    <form action={action} className="space-y-2">
      <FormMessage state={state} />
      <input type="hidden" name="contract_id" value={contractId} />
      <div className="flex items-end justify-end gap-2">
        <TextField
          name="price_aud_per_kg"
          label="Fixed price (A$/kg)"
          type="number"
          required
          state={state.ok ? {} : state}
        />
        <SubmitButton pendingLabel="Saving…">Set price</SubmitButton>
      </div>
    </form>
  );
}

export function DispatchForm({ releaseId, today }: { releaseId: string; today: string }) {
  const [dispatchState, dispatch] = useActionState(dispatchRelease, initialActionState);
  const [cancelState, cancel] = useActionState(cancelRelease, initialActionState);
  return (
    <div className="space-y-2">
      <FormMessage state={dispatchState.message ? dispatchState : cancelState} />
      <div className="flex flex-wrap items-end justify-end gap-2">
        <form action={dispatch} className="flex items-end gap-2">
          <input type="hidden" name="release_id" value={releaseId} />
          <TextField
            name="on"
            label="Sent on"
            type="date"
            defaultValue={today}
            state={dispatchState.ok ? {} : dispatchState}
          />
          <SubmitButton pendingLabel="Saving…">Dispatched</SubmitButton>
        </form>
        <form
          action={cancel}
          onSubmit={(event) => {
            if (!window.confirm("Cancel this release? The bags go back on the contract.")) {
              event.preventDefault();
            }
          }}
        >
          <input type="hidden" name="release_id" value={releaseId} />
          <SubmitButton variant="danger" pendingLabel="Cancelling…">
            Cancel
          </SubmitButton>
        </form>
      </div>
    </div>
  );
}

export function SampleForm({ sampleRequestId, today }: { sampleRequestId: string; today: string }) {
  const [sentState, markSent] = useActionState(updateSampleRequest, initialActionState);
  const [cancelState, cancel] = useActionState(updateSampleRequest, initialActionState);
  return (
    <div className="space-y-2">
      <FormMessage state={sentState.message ? sentState : cancelState} />
      <div className="flex flex-wrap items-end justify-end gap-2">
        <form action={markSent} className="flex items-end gap-2">
          <input type="hidden" name="sample_request_id" value={sampleRequestId} />
          <input type="hidden" name="status" value="sent" />
          <TextField
            name="sent_on"
            label="Sent on"
            type="date"
            defaultValue={today}
            state={sentState.ok ? {} : sentState}
          />
          <SubmitButton pendingLabel="Saving…">Sent</SubmitButton>
        </form>
        <form
          action={cancel}
          onSubmit={(event) => {
            if (!window.confirm("Cancel this sample request?")) event.preventDefault();
          }}
        >
          <input type="hidden" name="sample_request_id" value={sampleRequestId} />
          <input type="hidden" name="status" value="cancelled" />
          <SubmitButton variant="danger" pendingLabel="Cancelling…">
            Cancel
          </SubmitButton>
        </form>
      </div>
    </div>
  );
}
