"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/form";
import { initialActionState } from "@/lib/action-state";
import { cancelHold, confirmHold } from "./actions";

export function HoldActions({ reservationId }: { reservationId: string }) {
  const [confirmState, confirm] = useActionState(confirmHold, initialActionState);
  const [cancelState, cancel] = useActionState(cancelHold, initialActionState);
  const error = [confirmState, cancelState].find((state) => state.message && !state.ok)?.message;

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex gap-2">
        <form action={confirm}>
          <input type="hidden" name="reservation_id" value={reservationId} />
          <SubmitButton pendingLabel="Confirming…">Confirm</SubmitButton>
        </form>
        <form
          action={cancel}
          onSubmit={(event) => {
            if (!window.confirm("Cancel this hold? The bags go back on sale.")) {
              event.preventDefault();
            }
          }}
        >
          <input type="hidden" name="reservation_id" value={reservationId} />
          <SubmitButton variant="danger" pendingLabel="Cancelling…">
            Cancel
          </SubmitButton>
        </form>
      </div>
      {error && (
        <p className="max-w-xs text-right text-xs text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
