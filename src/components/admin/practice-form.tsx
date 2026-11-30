"use client";

import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Select } from "@/components/ui/form-controls";
import { useActionForm } from "@/components/ui/use-action-form";
import type { Practice } from "@/modules/consultants/domain/consultant";
import { savePractice } from "@/modules/consultants/presentation/actions";

const COMMON_ZONES = [
  "Asia/Kolkata",
  "Asia/Dubai",
  "Asia/Singapore",
  "Europe/London",
  "Europe/Berlin",
  "America/New_York",
  "America/Los_Angeles",
  "Australia/Sydney",
];

/** Prices, timezone and the switch that opens or closes bookings. */
export function PracticeForm({ practice, hasHours }: { practice: Practice; hasHours: boolean }) {
  const { onSubmit, pending, fieldError } = useActionForm(savePractice);
  const zones = COMMON_ZONES.includes(practice.timezone) ? COMMON_ZONES : [practice.timezone, ...COMMON_ZONES];

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Chat price (₹ per minute)" hint="0 makes chats free." error={fieldError("chatRateRupees")}>
          {(p) => (
            <Input {...p} name="chatRateRupees" type="number" inputMode="numeric" min={0} step={1} defaultValue={practice.chatRate / 100} required />
          )}
        </Field>
        <Field label="Call price (₹ per minute)" hint="0 makes calls free." error={fieldError("callRateRupees")}>
          {(p) => (
            <Input {...p} name="callRateRupees" type="number" inputMode="numeric" min={0} step={1} defaultValue={practice.callRate / 100} required />
          )}
        </Field>
      </div>

      <div className="rounded-[var(--radius-md)] border border-danger/20 bg-danger-soft/50 p-4">
        <p className="text-[13px] font-semibold text-danger">Emergency (talk now)</p>
        <p className="mt-0.5 text-[12.5px] text-ink-2">Clients can request these anytime. You accept to start right away, or decline for a full refund.</p>
        <div className="mt-4 grid gap-5 sm:grid-cols-2">
          <Field label="Emergency chat (₹ per minute)" error={fieldError("emergencyChatRateRupees")}>
            {(p) => (
              <Input {...p} name="emergencyChatRateRupees" type="number" inputMode="numeric" min={0} step={1} defaultValue={practice.emergencyChatRate / 100} required />
            )}
          </Field>
          <Field label="Emergency call (₹ per minute)" error={fieldError("emergencyCallRateRupees")}>
            {(p) => (
              <Input {...p} name="emergencyCallRateRupees" type="number" inputMode="numeric" min={0} step={1} defaultValue={practice.emergencyCallRate / 100} required />
            )}
          </Field>
        </div>
      </div>

      <Field label="Timezone" hint="Your working hours are in this zone." error={fieldError("timezone")}>
        {(p) => (
          <Select {...p} name="timezone" defaultValue={practice.timezone}>
            {zones.map((z) => (
              <option key={z} value={z}>
                {z.replace(/_/g, " ")}
              </option>
            ))}
          </Select>
        )}
      </Field>

      <Checkbox
        name="isActive"
        defaultChecked={practice.isActive}
        label={
          <span>
            Accepting bookings
            <span className="block text-[12.5px] text-ink-3">
              {hasHours
                ? "When off, clients can't request new sessions. Existing sessions stay as they are."
                : "Add your working hours first. Clients can only book inside them."}
            </span>
          </span>
        }
      />
      {fieldError("isActive") ? <p className="-mt-3 text-[12.5px] text-danger">{fieldError("isActive")}</p> : null}

      <div className="flex justify-end border-t border-line pt-5">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </Button>
      </div>
    </form>
  );
}
