"use client";

import { Globe2, MessageSquare, Phone, Save, Siren, Zap, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Select, Switch } from "@/components/ui/form-controls";
import { useActionForm } from "@/components/ui/use-action-form";
import { cn } from "@/lib/cn";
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

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

/** One per-minute price: icon, label, ₹ field, and what a 30-minute session comes to. */
function RateTile({
  name,
  label,
  icon: Icon,
  defaultValue,
  error,
  tone = "calm",
  onChange,
}: {
  name: string;
  label: string;
  icon: LucideIcon;
  defaultValue: number;
  error?: string;
  tone?: "calm" | "urgent";
  onChange: () => void;
}) {
  const [value, setValue] = useState(String(defaultValue));
  const n = Math.max(0, Number(value) || 0);
  const id = `rate-${name}`;
  return (
    <div
      className={cn(
        "group rounded-[18px] border bg-surface p-4 transition-[border-color,box-shadow] duration-300 focus-within:shadow-[0_0_0_4px_rgb(47_107_58/0.1)]",
        error ? "border-danger/50" : "border-line focus-within:border-accent/50 hover:border-line-strong",
      )}
    >
      <div className="flex items-center gap-2.5">
        <span
          className={cn(
            "grid size-8 shrink-0 place-items-center rounded-full transition-transform duration-300 group-focus-within:scale-110",
            tone === "urgent" ? "bg-danger-soft text-danger" : "bg-accent-soft text-accent-strong",
          )}
        >
          <Icon className="size-4" strokeWidth={1.75} />
        </span>
        <label htmlFor={id} className="text-[13.5px] font-medium text-ink">
          {label}
        </label>
      </div>
      <div className="mt-3 flex items-baseline gap-1">
        <span className="font-display text-[22px] text-ink-3">₹</span>
        <input
          id={id}
          name={name}
          type="number"
          inputMode="numeric"
          min={0}
          step={1}
          required
          value={value}
          aria-invalid={error ? true : undefined}
          aria-describedby={`${id}-note`}
          onChange={(e) => {
            setValue(e.target.value);
            onChange();
          }}
          className="font-display w-full min-w-0 bg-transparent text-[34px] leading-none text-ink tabular outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
        />
        <span className="shrink-0 text-[13px] text-ink-3">/ min</span>
      </div>
      <p id={`${id}-note`} className={cn("mt-2 text-[12.5px]", error ? "text-danger" : "text-ink-3")}>
        {error ?? (n === 0 ? "Free" : `30 min comes to ${inr(n * 30)}`)}
      </p>
    </div>
  );
}

/** Prices, timezone and the switch that opens or closes bookings. */
export function PracticeForm({ practice, hasHours }: { practice: Practice; hasHours: boolean }) {
  const [dirty, setDirty] = useState(false);
  const { onSubmit, pending, fieldError } = useActionForm(savePractice, { onSuccess: () => setDirty(false) });
  const zones = COMMON_ZONES.includes(practice.timezone) ? COMMON_ZONES : [practice.timezone, ...COMMON_ZONES];
  const [open, setOpen] = useState(practice.isActive);
  const touch = () => setDirty(true);

  return (
    <form
      onSubmit={onSubmit}
      className="flex flex-col"
      noValidate
    >
      {/* Bookings switch: the one control that matters most, first. */}
      <label
        className={cn(
          "mx-4 mt-4 flex cursor-pointer items-center gap-4 rounded-[18px] border p-4 transition-colors duration-300 sm:mx-6 sm:mt-6",
          open ? "border-success/25 bg-success-soft/60" : "border-line bg-paper/60",
        )}
      >
        <span
          className={cn(
            "grid size-11 shrink-0 place-items-center rounded-full transition-colors duration-300",
            open ? "bg-success text-white" : "bg-sunken text-ink-3",
          )}
        >
          <Zap className="size-5" strokeWidth={1.75} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-semibold text-ink">{open ? "Accepting bookings" : "Bookings are closed"}</span>
          <span className="mt-0.5 block text-[12.5px] leading-snug text-ink-2">
            {hasHours
              ? open
                ? "Clients can request sessions inside your working hours."
                : "Clients can't request new sessions. Existing ones stay as they are."
              : "Add your working hours first. Clients can only book inside them."}
          </span>
        </span>
        <Switch
          name="isActive"
          checked={open}
          onChange={(e) => {
            setOpen(e.target.checked);
            touch();
          }}
          aria-label="Accepting bookings"
        />
      </label>
      {fieldError("isActive") ? <p className="mx-6 mt-2 text-[12.5px] text-danger">{fieldError("isActive")}</p> : null}

      <section className="px-4 pt-6 sm:px-6">
        <h3 className="text-[13px] font-semibold text-ink">Standard sessions</h3>
        <p className="mt-0.5 text-[12.5px] text-ink-3">Booked ahead, inside your working hours. 0 makes it free.</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <RateTile name="chatRateRupees" label="Chat" icon={MessageSquare} defaultValue={practice.chatRate / 100} error={fieldError("chatRateRupees")} onChange={touch} />
          <RateTile name="callRateRupees" label="Call" icon={Phone} defaultValue={practice.callRate / 100} error={fieldError("callRateRupees")} onChange={touch} />
        </div>
      </section>

      <section className="px-4 pt-6 sm:px-6">
        <h3 className="flex items-center gap-1.5 text-[13px] font-semibold text-danger">
          <Siren className="size-3.5" /> Emergency (talk now)
        </h3>
        <p className="mt-0.5 text-[12.5px] text-ink-3">Clients can ask anytime. You accept to start right away, or decline for a full refund.</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <RateTile name="emergencyChatRateRupees" label="Emergency chat" icon={MessageSquare} tone="urgent" defaultValue={practice.emergencyChatRate / 100} error={fieldError("emergencyChatRateRupees")} onChange={touch} />
          <RateTile name="emergencyCallRateRupees" label="Emergency call" icon={Phone} tone="urgent" defaultValue={practice.emergencyCallRate / 100} error={fieldError("emergencyCallRateRupees")} onChange={touch} />
        </div>
      </section>

      <section className="px-4 pb-6 pt-6 sm:px-6">
        <label htmlFor="practice-tz" className="flex items-center gap-1.5 text-[13px] font-semibold text-ink">
          <Globe2 className="size-3.5 text-ink-3" /> Timezone
        </label>
        <p className="mt-0.5 text-[12.5px] text-ink-3">Your working hours are read in this zone.</p>
        <div className="mt-3">
          <Select id="practice-tz" name="timezone" defaultValue={practice.timezone} onChange={touch} aria-invalid={fieldError("timezone") ? true : undefined}>
            {zones.map((z) => (
              <option key={z} value={z}>
                {z.replace(/_/g, " ")}
              </option>
            ))}
          </Select>
          {fieldError("timezone") ? <p className="mt-1.5 text-[12.5px] text-danger">{fieldError("timezone")}</p> : null}
        </div>
      </section>

      <div className="sticky bottom-[calc(var(--bar-space,0rem)+12px)] z-10 mx-3 mb-3 flex items-center justify-between gap-3 rounded-[16px] border border-line bg-surface/95 px-4 py-3 shadow-[var(--shadow-card)] backdrop-blur sm:mx-4 lg:bottom-3">
        <p className="flex items-center gap-2 text-[12.5px] text-ink-3">
          <span className={cn("size-1.5 rounded-full transition-colors", dirty ? "bg-gold" : "bg-success")} />
          {dirty ? "Unsaved changes" : "All changes saved"}
        </p>
        <Button type="submit" disabled={pending}>
          <Save />
          {pending ? "Saving…" : "Save prices"}
        </Button>
      </div>
    </form>
  );
}
