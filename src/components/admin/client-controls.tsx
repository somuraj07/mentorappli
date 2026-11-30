"use client";

import { Copy, KeyRound, RefreshCw } from "lucide-react";
import { useOptimistic, useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/form-controls";
import { useActionForm } from "@/components/ui/use-action-form";
import { resetUserPassword, setUserActive } from "@/modules/identity/presentation/actions";

/** Readable temporary password: no look-alike characters. */
function generatePassword() {
  const chars = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return Array.from(bytes, (b) => chars[b % chars.length]).join("");
}

function PasswordField({ error, value, onChange }: { error?: string; value: string; onChange: (v: string) => void }) {
  return (
    <Field label="Temporary password" hint="Share it privately. They can sign in with it straight away." error={error}>
      {(p) => (
        <div className="flex gap-2">
          <Input {...p} name="password" value={value} onChange={(e) => onChange(e.target.value)} className="font-mono" autoComplete="off" required minLength={8} />
          <Button type="button" variant="secondary" size="icon" aria-label="Generate password" onClick={() => onChange(generatePassword())}>
            <RefreshCw />
          </Button>
        </div>
      )}
    </Field>
  );
}

export function ResetPasswordDialog({ userId, name }: { userId: string; name: string }) {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState(generatePassword);
  const [done, setDone] = useState(false);
  const { onSubmit, pending, fieldError } = useActionForm(resetUserPassword, { onSuccess: () => setDone(true) });

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          setDone(false);
          setPassword(generatePassword());
        }
      }}
    >
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm">
          <KeyRound /> Reset password
        </Button>
      </DialogTrigger>
      <DialogContent title={`New password for ${name}`}>
        {done ? (
          <div className="flex flex-col gap-4">
            <p className="rounded-[var(--radius-md)] border border-line bg-sunken p-4 font-mono text-[14px]">{password}</p>
            <Button onClick={() => navigator.clipboard.writeText(password).then(() => toast.success("Copied"))} variant="secondary">
              <Copy /> Copy password
            </Button>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
            <input type="hidden" name="userId" value={userId} />
            <PasswordField value={password} onChange={setPassword} error={fieldError("password")} />
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : "Set new password"}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function SuspendToggle({ userId, isActive, disabled }: { userId: string; isActive: boolean; disabled?: boolean }) {
  // Optimistic: the button flips on tap and reverts if the server refuses.
  const [active, setActive] = useOptimistic(isActive);
  const [, start] = useTransition();
  return (
    <Button
      variant={active ? "danger-ghost" : "secondary"}
      size="sm"
      disabled={disabled}
      onClick={() =>
        start(async () => {
          setActive(!active);
          const res = await setUserActive({ userId, isActive: !active });
          if (res.ok) toast.success(res.message ?? "Saved");
          else toast.error(res.error.message);
        })
      }
    >
      {active ? "Suspend" : "Reactivate"}
    </Button>
  );
}
