"use client";

import { Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/form-controls";
import { useActionForm } from "@/components/ui/use-action-form";
import { deleteMyAccount } from "@/modules/identity/presentation/actions";

export function DeleteAccountDialog() {
  const [open, setOpen] = useState(false);
  const { onSubmit, pending, fieldError } = useActionForm(deleteMyAccount);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="danger-ghost">
          <Trash2 /> Delete my account
        </Button>
      </DialogTrigger>
      <DialogContent
        title="Delete your account?"
        description="Your name, email, phone and notifications are erased and you're signed out. This can't be undone. Booking and payment records are kept without your name, as tax law requires."
      >
        <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
          <Field label="Type DELETE to confirm" error={fieldError("confirm")}>
            {(p) => <Input {...p} name="confirm" autoComplete="off" autoCapitalize="characters" required />}
          </Field>
          <div className="flex gap-2">
            <Button type="button" variant="secondary" className="flex-1" onClick={() => setOpen(false)}>
              Keep my account
            </Button>
            <Button type="submit" variant="danger" className="flex-1" disabled={pending}>
              {pending ? "Deleting…" : "Delete account"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
