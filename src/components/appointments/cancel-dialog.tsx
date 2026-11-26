"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Field, Textarea } from "@/components/ui/form-controls";
import { useActionForm } from "@/components/ui/use-action-form";
import type { ActionResult } from "@/core/http/action";

interface Props {
  appointmentId: string;
  version?: number;
  action: (input: FormData) => Promise<ActionResult<void>>;
  /** Visible trigger text, e.g. "Cancel request". */
  triggerLabel: string;
  title: string;
  description: string;
  confirmLabel: string;
  reasonRequired?: boolean;
  reasonLabel?: string;
  triggerVariant?: "secondary" | "danger-ghost" | "ghost";
}

/** Shared confirm-with-reason dialog for cancel and decline flows. */
export function ReasonDialog({
  appointmentId,
  version,
  action,
  triggerLabel,
  title,
  description,
  confirmLabel,
  reasonRequired = false,
  reasonLabel = "Reason",
  triggerVariant = "danger-ghost",
}: Props) {
  const [open, setOpen] = useState(false);
  const { onSubmit, pending, fieldError } = useActionForm(action, { onSuccess: () => setOpen(false) });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant={triggerVariant}>{triggerLabel}</Button>
      </DialogTrigger>
      <DialogContent title={title} description={description}>
        <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
          <input type="hidden" name="appointmentId" value={appointmentId} />
          {version !== undefined ? <input type="hidden" name="version" value={version} /> : null}
          <Field label={reasonRequired ? reasonLabel : `${reasonLabel} (optional)`} error={fieldError("reason")}>
            {(p) => <Textarea {...p} name="reason" rows={3} maxLength={500} required={reasonRequired} autoFocus />}
          </Field>
          <div className="flex justify-end gap-2">
            <DialogClose asChild>
              <Button variant="ghost">Keep it</Button>
            </DialogClose>
            <Button type="submit" variant="danger" disabled={pending}>
              {pending ? "Working…" : confirmLabel}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
