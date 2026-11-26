"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Field, Select, Textarea } from "@/components/ui/form-controls";
import { useActionForm } from "@/components/ui/use-action-form";
import { resolveRefund } from "@/modules/payments/presentation/actions";

export function RefundDialog({ paymentId, amount, utr }: { paymentId: string; amount: string; utr: string | null }) {
  const [open, setOpen] = useState(false);
  const { onSubmit, pending, fieldError } = useActionForm(resolveRefund, { onSuccess: () => setOpen(false) });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">Resolve refund</Button>
      </DialogTrigger>
      <DialogContent
        title={`Refund ${amount}`}
        description={`Send it from your bank / UPI app to the payer${utr ? ` (original UTR ${utr})` : ""}, then record it here. The gateway has no refund API.`}
      >
        <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
          <input type="hidden" name="paymentId" value={paymentId} />
          <Field label="Outcome" error={fieldError("outcome")}>
            {(p) => (
              <Select {...p} name="outcome" defaultValue="REFUNDED">
                <option value="REFUNDED">Refund sent</option>
                <option value="NONE">No refund due (policy)</option>
              </Select>
            )}
          </Field>
          <Field label="Note" hint="Refund UTR, or why no refund is due." error={fieldError("note")}>
            {(p) => <Textarea {...p} name="note" rows={3} maxLength={500} required />}
          </Field>
          <Button type="submit" disabled={pending}>
            {pending ? "Saving…" : "Save"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
