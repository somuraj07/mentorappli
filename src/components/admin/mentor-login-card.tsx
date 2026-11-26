"use client";

import { KeyRound } from "lucide-react";
import { useState } from "react";
import { CredentialsCard, generatePassword, PasswordField, ResetPasswordDialog, SuspendToggle } from "@/components/admin/team-controls";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/form-controls";
import { Badge, Card, CardHeader } from "@/components/ui/primitives";
import { useActionForm } from "@/components/ui/use-action-form";
import { issueMentorLogin } from "@/modules/identity/presentation/actions";

interface Props {
  consultantId: string;
  mentorName: string;
  listed: boolean;
  login: { id: string; email: string; isActive: boolean } | null;
}

/** Super admin: issue the mentor's sign-in, and manage it afterwards. */
export function MentorLoginCard({ consultantId, mentorName, listed, login }: Props) {
  if (!login) {
    return (
      <Card>
        <CardHeader
          title="Mentor login"
          description="Give the mentor their own sign-in. They activate their profile themselves and answer their own requests and chats."
        />
        <div className="px-5 pb-5">
          <IssueLoginDialog consultantId={consultantId} mentorName={mentorName} />
        </div>
      </Card>
    );
  }

  const state = !login.isActive ? (
    <Badge tone="danger">Suspended</Badge>
  ) : listed ? (
    <Badge tone="success">Active · listed</Badge>
  ) : (
    <Badge tone="warning">Awaiting activation</Badge>
  );

  return (
    <Card>
      <CardHeader title="Mentor login" action={state} />
      <div className="flex flex-col gap-3 px-5 pb-5 text-sm">
        <p className="font-mono text-[13px] text-ink-2">{login.email}</p>
        <p className="text-[12.5px] text-ink-3">
          {!login.isActive
            ? "Suspended: can't sign in and the profile is hidden. Reactivate, then the mentor switches it back on."
            : listed
              ? "The mentor runs this profile. You can still step in on any request or chat."
              : "Hidden from clients until the mentor signs in and activates it."}
        </p>
        <div className="flex flex-wrap gap-2">
          <ResetPasswordDialog userId={login.id} name={mentorName} />
          <SuspendToggle userId={login.id} isActive={login.isActive} />
        </div>
      </div>
    </Card>
  );
}

function IssueLoginDialog({ consultantId, mentorName }: { consultantId: string; mentorName: string }) {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState(generatePassword);
  const [created, setCreated] = useState<{ email: string; password: string } | null>(null);
  const { onSubmit, pending, fieldError } = useActionForm(issueMentorLogin, {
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
          <KeyRound /> Issue login
        </Button>
      </DialogTrigger>
      <DialogContent
        title={created ? "Login created" : `Login for ${mentorName}`}
        description={created ? "Send these to the mentor privately. Their profile stays hidden until they activate it." : undefined}
      >
        {created ? (
          <CredentialsCard {...created} onDone={() => reset(false)} />
        ) : (
          <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
            <input type="hidden" name="consultantId" value={consultantId} />
            <Field label="Email (their login)" error={fieldError("email")}>
              {(p) => <Input {...p} name="email" type="email" inputMode="email" autoComplete="off" required />}
            </Field>
            <Field label="Phone" hint="Optional" error={fieldError("phone")}>
              {(p) => <Input {...p} name="phone" type="tel" inputMode="tel" />}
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
