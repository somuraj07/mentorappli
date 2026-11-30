"use client";

import { AlertTriangle, CalendarClock, Check, CheckCircle2, Clock, Siren, XCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/form-controls";
import { Skeleton } from "@/components/ui/primitives";
import { useActionForm } from "@/components/ui/use-action-form";
import { cn } from "@/lib/cn";
import { formatTime, formatTimeRange, formatDate } from "@/lib/format";
import { wallClockToInstant } from "@/core/time/zoned";
import { MEETING_PROVIDER_LABEL, type MeetingProvider } from "@/modules/appointments/domain/meeting-link";
import { checkSlotAvailability, scheduleAppointment } from "@/modules/appointments/presentation/actions";

interface Props {
  appointmentId: string;
  version: number;
  mode: "confirm" | "reschedule";
  sessionMode: "CHAT" | "CALL";
  /** Emergency requests can be accepted and started right away. */
  kind?: "STANDARD" | "EMERGENCY";
  /** Times the client offered, in the admin's zone, for one-tap picking. */
  options?: { date: string; time: string; iso: string }[];
  adminTimeZone: string;
  clientTimeZone: string;
  durations: readonly number[];
  /** Portal the links point into. */
  basePath?: string;
  defaults: {
    date: string;
    time: string;
    durationMinutes: number;
    meetingProvider: MeetingProvider;
    meetingUrl: string;
    note: string;
  };
  onDone?: () => void;
}

type Report =
  | { state: "checking" }
  | {
      state: "ready";
      available: boolean;
      withinWorkingHours: boolean;
      inPast: boolean;
      conflicts: { id: string; clientName: string; topic: string; start: string; end: string }[];
    }
  | { state: "error"; message: string };

function detectProvider(url: string): MeetingProvider | null {
  try {
    const host = new URL(url).hostname;
    if (host === "meet.google.com") return "GOOGLE_MEET";
    if (host === "zoom.us" || host.endsWith(".zoom.us")) return "ZOOM";
    if (host === "teams.microsoft.com" || host === "teams.live.com") return "MICROSOFT_TEAMS";
  } catch {
    /* not a URL yet */
  }
  return null;
}

export function ScheduleForm(props: Props) {
  const { appointmentId, version, mode, sessionMode, adminTimeZone, clientTimeZone, durations, defaults } = props;
  const isCall = sessionMode === "CALL";

  const [date, setDate] = useState(defaults.date);
  const [time, setTime] = useState(defaults.time);
  const [duration, setDuration] = useState(defaults.durationMinutes);
  const [provider, setProvider] = useState<MeetingProvider>(defaults.meetingProvider);
  const [report, setReport] = useState<Report>({ state: "checking" });
  const emergency = props.kind === "EMERGENCY" && mode === "confirm";
  const [startNow, setStartNow] = useState(emergency);
  const options = mode === "confirm" ? (props.options ?? []) : [];

  const { onSubmit, pending, fieldError } = useActionForm(scheduleAppointment, { onSuccess: props.onDone });

  // Live availability check, debounced so typing a time doesn't fire a request per keystroke.
  useEffect(() => {
    if (startNow) return;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return;
    let ignore = false;
    setReport({ state: "checking" });

    const handle = setTimeout(async () => {
      const res = await checkSlotAvailability({ appointmentId, date, time, durationMinutes: duration });
      if (ignore) return;
      setReport(res.ok ? { state: "ready", ...res.data } : { state: "error", message: res.error.message });
    }, 300);

    return () => {
      ignore = true;
      clearTimeout(handle);
    };
  }, [appointmentId, date, time, duration, startNow]);

  const start = (() => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return null;
    const [h, m] = time.split(":").map(Number);
    return wallClockToInstant(date, h * 60 + m, adminTimeZone);
  })();

  const outsideHours = !startNow && report.state === "ready" && !report.withinWorkingHours;
  const blocked = !startNow && report.state === "ready" && (report.conflicts.length > 0 || report.inPast);
  const checking = !startNow && report.state === "checking";

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate>
      <input type="hidden" name="appointmentId" value={appointmentId} />
      <input type="hidden" name="version" value={version} />
      {startNow ? <input type="hidden" name="startNow" value="on" /> : null}

      {emergency ? (
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              { now: true, icon: Siren, label: "Start now", note: "Client is notified at once" },
              { now: false, icon: CalendarClock, label: "Pick a time", note: "Schedule for later" },
            ] as const
          ).map((o) => (
            <button
              key={o.label}
              type="button"
              aria-pressed={startNow === o.now}
              onClick={() => setStartNow(o.now)}
              className={cn(
                "flex flex-col items-start gap-1 rounded-[14px] border p-3 text-left transition-colors",
                startNow === o.now
                  ? o.now
                    ? "border-transparent bg-danger text-white"
                    : "border-transparent bg-accent-soft shadow-[inset_0_0_0_1.5px_var(--color-accent)]"
                  : "border-line-strong bg-surface hover:border-ink-3",
              )}
            >
              <o.icon className="size-4" />
              <span className="text-[14px] font-semibold">{o.label}</span>
              <span className={cn("text-[11.5px]", startNow === o.now && o.now ? "text-white/80" : "text-ink-3")}>{o.note}</span>
            </button>
          ))}
        </div>
      ) : null}

      {!startNow && options.length ? (
        <fieldset>
          <legend className="mb-2 text-[13px] font-medium">Client&apos;s preferred times</legend>
          <div className="flex flex-col gap-2">
            {options.map((o, i) => {
              const on = o.date === date && o.time === time;
              return (
                <button
                  key={o.iso}
                  type="button"
                  aria-pressed={on}
                  onClick={() => {
                    setDate(o.date);
                    setTime(o.time);
                  }}
                  className={cn(
                    "flex items-center gap-3 rounded-[14px] border px-3 py-2.5 text-left transition-colors",
                    on ? "border-transparent bg-accent-soft shadow-[inset_0_0_0_1.5px_var(--color-accent)]" : "border-line-strong bg-surface hover:border-ink-3",
                  )}
                >
                  <span
                    className={cn(
                      "grid size-6 shrink-0 place-items-center rounded-full text-[11px] font-bold",
                      on ? "bg-primary text-white" : "border border-line-strong text-ink-2",
                    )}
                  >
                    {on ? <Check className="size-3.5" strokeWidth={3} /> : i + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14px] font-semibold">{formatDate(new Date(o.iso), adminTimeZone)}</span>
                    <span className="block text-[12.5px] text-ink-2 tabular">{formatTime(new Date(o.iso), adminTimeZone)}</span>
                  </span>
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-[12px] text-ink-3">Tap one to use it, or set another time below.</p>
        </fieldset>
      ) : null}

      <div className={cn("grid grid-cols-[1fr_auto] gap-3", startNow && "hidden")}>
        <Field label="Date" error={fieldError("date")}>
          {(p) => <Input {...p} type="date" name="date" value={date} onChange={(e) => setDate(e.target.value)} required />}
        </Field>
        <Field label="Start" error={fieldError("time")}>
          {(p) => (
            <Input {...p} type="time" name="time" step={300} value={time} onChange={(e) => setTime(e.target.value)} className="w-[118px]" required />
          )}
        </Field>
      </div>

      <Field label="Length" error={fieldError("durationMinutes")}>
        {(p) => (
          <Select {...p} name="durationMinutes" value={duration} onChange={(e) => setDuration(Number(e.target.value))}>
            {durations.map((d) => (
              <option key={d} value={d}>
                {d} minutes
              </option>
            ))}
          </Select>
        )}
      </Field>

      {/* Availability verdict */}
      {startNow ? (
        <p className="rounded-[var(--radius-md)] border border-danger/25 bg-danger-soft/60 px-3.5 py-3 text-[13px] text-ink-2">
          <span className="font-semibold text-danger">Starts the moment you accept.</span>{" "}
          {isCall ? "Have your meeting link ready below." : "The chat room opens right away."}
        </p>
      ) : (
        <AvailabilityPanel report={report} adminTimeZone={adminTimeZone} basePath={props.basePath ?? "/admin"} />
      )}

      {!startNow && start && clientTimeZone !== adminTimeZone ? (
        <p className="-mt-2 text-[12.5px] text-ink-3">
          For the client that&apos;s {formatDate(start, clientTimeZone)}, {formatTime(start, clientTimeZone)} ({clientTimeZone.replace(/_/g, " ")}).
        </p>
      ) : null}

      {outsideHours ? (
        <Checkbox
          name="allowOutsideHours"
          label={
            <span>
              Schedule outside working hours
              <span className="block text-[12.5px] text-ink-3">Only if you&apos;re happy to work at this time.</span>
            </span>
          }
        />
      ) : null}
      {fieldError("allowOutsideHours") ? <p className="-mt-3 text-[12.5px] text-danger">{fieldError("allowOutsideHours")}</p> : null}

      <div className="h-px bg-line" />

      {isCall ? (
        <>
      <Field label="Meeting provider" error={fieldError("meetingProvider")}>
        {(p) => (
          <Select {...p} name="meetingProvider" value={provider} onChange={(e) => setProvider(e.target.value as MeetingProvider)}>
            {(Object.keys(MEETING_PROVIDER_LABEL) as MeetingProvider[]).map((k) => (
              <option key={k} value={k}>
                {MEETING_PROVIDER_LABEL[k]}
              </option>
            ))}
          </Select>
        )}
      </Field>

      <Field label="Meeting link" hint="Paste the full invite URL. We'll detect the provider." error={fieldError("meetingUrl")}>
        {(p) => (
          <Input
            {...p}
            name="meetingUrl"
            type="url"
            inputMode="url"
            defaultValue={defaults.meetingUrl}
            placeholder={provider === "ZOOM" ? "https://us02web.zoom.us/j/…" : "https://meet.google.com/abc-defg-hij"}
            onChange={(e) => {
              const detected = detectProvider(e.target.value);
              if (detected) setProvider(detected);
            }}
            className="font-mono text-[13px]"
            required
          />
        )}
      </Field>
        </>
      ) : (
        <p className="rounded-[var(--radius-md)] border border-line bg-sunken px-3.5 py-3 text-[13px] text-ink-2">
          This is a <span className="font-medium text-ink">chat</span> session. No meeting link needed — the in-app chat room opens 15 minutes before
          the start time.
        </p>
      )}

      <Field label="Note to client" hint="Optional. Shown on their session page." error={fieldError("note")}>
        {(p) => <Textarea {...p} name="note" rows={3} defaultValue={defaults.note} maxLength={1000} />}
      </Field>

      <Button type="submit" size="lg" variant={startNow ? "danger" : "primary"} disabled={pending || blocked || checking}>
        {pending
          ? "Saving…"
          : startNow
            ? isCall
              ? "Accept & start call now"
              : "Accept & start chat now"
            : mode === "confirm"
              ? isCall
                ? "Confirm & send link"
                : "Confirm chat"
              : "Save changes & notify client"}
      </Button>
    </form>
  );
}

function AvailabilityPanel({
  report,
  adminTimeZone,
  basePath,
}: {
  report: Report;
  adminTimeZone: string;
  basePath: string;
}) {
  if (report.state === "checking") {
    return (
      <div className="flex items-center gap-3 rounded-[var(--radius-md)] border border-line px-3.5 py-3">
        <Clock className="size-4 text-ink-3" />
        <Skeleton className="h-4 w-48" />
      </div>
    );
  }
  if (report.state === "error") {
    return <p className="rounded-[var(--radius-md)] bg-danger-soft px-3.5 py-3 text-[13px] text-danger">{report.message}</p>;
  }

  const tone = report.inPast || report.conflicts.length ? "danger" : !report.withinWorkingHours ? "warning" : "success";
  const Icon = tone === "danger" ? XCircle : tone === "warning" ? AlertTriangle : CheckCircle2;
  const headline = report.inPast
    ? "That time has already passed"
    : report.conflicts.length
      ? "You're already booked then"
      : !report.withinWorkingHours
        ? "Outside your working hours"
        : "You're free";

  return (
    <div
      aria-live="polite"
      className={cn(
        "rounded-[var(--radius-md)] border px-3.5 py-3 text-[13px]",
        tone === "success" && "border-success/25 bg-success-soft/60",
        tone === "warning" && "border-warning/25 bg-warning-soft/70",
        tone === "danger" && "border-danger/25 bg-danger-soft/60",
      )}
    >
      <p
        className={cn(
          "flex items-center gap-2 font-medium",
          { success: "text-success", warning: "text-warning", danger: "text-danger" }[tone],
        )}
      >
        <Icon className="size-4" />
        {headline}
      </p>
      {report.conflicts.length ? (
        <ul className="mt-2 space-y-1 pl-6 text-ink-2">
          {report.conflicts.map((c) => (
            <li key={c.id}>
              <a href={`${basePath}/appointments/${c.id}`} className="underline decoration-line-strong underline-offset-2 hover:text-ink">
                {formatTimeRange(new Date(c.start), new Date(c.end), adminTimeZone)}
              </a>{" "}
              · {c.clientName} — {c.topic}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
