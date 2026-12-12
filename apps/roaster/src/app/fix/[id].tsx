import { useState } from "react";
import { ContractSheet } from "@/components/contract-sheet";
import { AppText, Button, Card, ErrorMessage, TextField } from "@/components/ui";
import { isUnfixed, requestPriceFix } from "@/lib/my-coffee";
import { ActionError } from "@/lib/reserving";

export default function FixPrice() {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  return (
    <ContractSheet title="Fix price">
      {(contract, close) => {
        if (!isUnfixed(contract)) {
          return (
            <Card>
              <AppText>This contract&apos;s price is already fixed.</AppText>
              <Button label="Back to My coffee" variant="secondary" onPress={close} />
            </Card>
          );
        }
        if (contract.fix_requested) {
          return (
            <Card>
              <AppText>
                You&apos;ve already asked to fix this price. We&apos;ll confirm it in My coffee.
              </AppText>
              <Button label="Back to My coffee" variant="secondary" onPress={close} />
            </Card>
          );
        }

        async function send() {
          setProblem(null);
          setBusy(true);
          try {
            await requestPriceFix(contract.id, note);
            close();
          } catch (error) {
            setProblem(error instanceof ActionError ? error.message : "Something went wrong.");
          } finally {
            setBusy(false);
          }
        }

        return (
          <>
            <Card>
              <AppText>
                Ask us to fix the price now. We work out the A$/kg from today&apos;s coffee C price
                and your differential, and confirm it here.
              </AppText>
              <AppText tone="muted">
                Until it&apos;s fixed, the price follows the market, and the bags can&apos;t be
                released from the warehouse.
              </AppText>
            </Card>
            {problem ? <ErrorMessage>{problem}</ErrorMessage> : null}
            <TextField
              label="Note (optional)"
              placeholder="e.g. fix by Friday"
              value={note}
              onChangeText={setNote}
              maxLength={500}
              multiline
            />
            <Button label="Ask to fix the price" loading={busy} onPress={() => void send()} />
          </>
        );
      }}
    </ContractSheet>
  );
}
