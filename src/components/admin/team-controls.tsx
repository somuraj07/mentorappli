"use client";

import { Copy, KeyRound, Plus, RefreshCw } from "lucide-react";
import { useOptimistic, useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/ui/form-controls";
import { useActionForm } from "@/components/ui/use-action-form";
import { cn } from "@/lib/cn";
import { ROLE_LABEL, type Role } from "@/modules/identity/domain/role";
import { changeUserRole, createStaffAccount, resetUserPassword, setUserActive } from "@/modules/identity/presentation/actions";

/** Readable temporary password: no look-alike characters. */
export function generatePassword() {
  const chars = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return Array.from(bytes, (b) => chars[b % chars.length]).join("");
}

export function PasswordField({ error, value, onChange }: { error?: string; value: string; onChange: (v: string) => void }) {
  return (
    <Field label="Temporary password" hint="Share it privately. They can sign in straight away." error={error}>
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

export function CredentialsCard({ email, password, onDone }: { email: string; password: string; onDone: () => void }) {
  const text = `Sign in at ${window.location.origin}/login\nEmail: ${email}\nPassword: ${password}`;
  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-[var(--radius-md)] border border-line bg-sunken p-4 font-mono text-[13px] leading-relaxed">
        <p>
          <span className="text-ink-3">Email </span>
          {email}
        </p>
        <p>
          <span className="text-ink-3">Password </span>
          {password}
        </p>
      </div>
      <p className="text-[12.5px] text-ink-3">This password won&apos;t be shown again. Copy it now.</p>
      <div className="flex gap-2">
        <Button
          variant="secondary"
          className="flex-1"
          onClick={() => navigator.clipboard.writeText(text).then(() => toast.success("Copied"))}
        >
          <Copy /> Copy login details
        </Button>
        <Button className="flex-1" onClick={onDone}>
          Done
        </Button>
      </div>
    </div>
  );
}

export function CreateStaffDialog() {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState(generatePassword);
  const [created, setCreated] = useState<{ email: string; password: string } | null>(null);
  const { onSubmit, pending, fieldError } = useActionForm(createStaffAccount, {
    onSuccess: (data) => setCreated({ email: data.email, password }),
  });

  const reset = (next: boolean) => {
    setOpen(next);
    if (!next) {
      setCreated(null);
      setPassword(generatePassword());
    }
  };

  return (
    <Dialog open={open} onOpenChange={reset}>
      <DialogTrigger asChild>
        <Button>
          <Plus /> Add admin
        </Button>
      </DialogTrigger>
      <DialogContent
        title={created ? "Login created" : "Create an admin login"}
        description={created ? undefined : "Admins handle requests, confirm sessions and chat with clients."}
      >
        {created ? (
          <CredentialsCard {...created} onDone={() => reset(false)} />
        ) : (
          <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
            <Field label="Full name" error={fieldError("name")}>
              {(p) => <Input {...p} name="name" required maxLength={80} />}
            </Field>
            <Field label="Email (their login)" error={fieldError("email")}>
              {(p) => <Input {...p} name="email" type="email" inputMode="email" autoComplete="off" required />}
            </Field>
            <Field label="Phone" hint="Optional" error={fieldError("phone")}>
              {(p) => <Input {...p} name="phone" type="tel" inputMode="tel" />}
            </Field>
            <Field label="Role" error={fieldError("role")}>
              {(p) => (
                <Select {...p} name="role" defaultValue="ADMIN">
                  <option value="ADMIN">Admin — handles clients and sessions</option>
                  <option value="SUPER_ADMIN">Super admin — full control</option>
                </Select>
              )}
            </Field>
            <PasswordField value={password} onChange={setPassword} error={fieldError("password")} />
            <Button type="submit" size="lg" disabled={pending}>
              {pending ? "Creating…" : "Create login"}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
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

export function RoleSelect({
  userId,
  role,
  disabled,
  options = ["USER", "ADMIN", "SUPER_ADMIN"],
}: {
  userId: string;
  role: Role;
  disabled?: boolean;
  options?: Role[];
}) {
  const [pending, start] = useTransition();
  const [value, setValue] = useState(role);

  return (
    <select
      aria-label="Role"
      value={value}
      disabled={disabled || pending}
      onChange={(e) => {
        const next = e.target.value as Role;
        const prev = value;
        setValue(next);
        start(async () => {
          const res = await changeUserRole({ userId, role: next });
          if (res.ok) toast.success(res.message ?? "Role updated");
          else {
            setValue(prev);
            toast.error(res.error.message);
          }
        });
      }}
      className={cn(
        "h-8 rounded-full border px-2.5 text-[12.5px] font-medium focus:outline-none disabled:cursor-not-allowed disabled:opacity-60",
        value === "SUPER_ADMIN"
          ? "border-accent/50 bg-accent-soft text-accent-strong"
          : value === "ADMIN"
            ? "border-info/40 bg-info-soft text-info"
            : "border-line-strong bg-surface text-ink-2",
      )}
    >
      {options.map((r) => (
        <option key={r} value={r}>
          {ROLE_LABEL[r]}
        </option>
      ))}
    </select>
  );
}
