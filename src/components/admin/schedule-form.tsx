"use client";

import { AlertTriangle, CheckCircle2, Clock, XCircle } from "lucide-react";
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
  consultantName: string;
  adminTimeZone: string;
  clientTimeZone: string;
  durations: readonly number[];
  /** Portal the links point into: "/admin" or "/mentor". */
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
  const { appointmentId, version, mode, sessionMode, consultantName, adminTimeZone, clientTimeZone, durations, defaults } = props;
  const isCall = sessionMode === "CALL";

  const [date, setDate] = useState(defaults.date);
  const [time, setTime] = useState(defaults.time);
  const [duration, setDuration] = useState(defaults.durationMinutes);
  const [provider, setProvider] = useState<MeetingProvider>(defaults.meetingProvider);
  const [report, setReport] = useState<Report>({ state: "checking" });

  const { onSubmit, pending, fieldError } = useActionForm(scheduleAppointment, { onSuccess: props.onDone });

  // Live availability check, debounced so typing a time doesn't fire a request per keystroke.
  useEffect(() => {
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
  }, [appointmentId, date, time, duration]);

  const start = (() => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return null;
    const [h, m] = time.split(":").map(Number);
    return wallClockToInstant(date, h * 60 + m, adminTimeZone);
  })();

  const outsideHours = report.state === "ready" && !report.withinWorkingHours;
  const blocked = report.state === "ready" && (report.conflicts.length > 0 || report.inPast);

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate>
      <input type="hidden" name="appointmentId" value={appointmentId} />
      <input type="hidden" name="version" value={version} />

      <div className="grid grid-cols-[1fr_auto] gap-3">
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
      <AvailabilityPanel report={report} consultantName={consultantName} adminTimeZone={adminTimeZone} basePath={props.basePath ?? "/admin"} />

      {start && clientTimeZone !== adminTimeZone ? (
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
              <span className="block text-[12.5px] text-ink-3">Only if you&apos;ve agreed this with {consultantName.split(" ")[0]}.</span>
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

      <Button type="submit" size="lg" disabled={pending || blocked || report.state === "checking"}>
        {pending ? "Saving…" : mode === "confirm" ? (isCall ? "Confirm & send link" : "Confirm chat") : "Save changes & notify client"}
      </Button>
    </form>
  );
}

function AvailabilityPanel({
  report,
  consultantName,
  adminTimeZone,
  basePath,
}: {
  report: Report;
  consultantName: string;
  adminTimeZone: string;
  basePath: string;
}) {
  const first = consultantName.split(" ")[0];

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
      ? `${first} is already booked then`
      : !report.withinWorkingHours
        ? `Outside ${first}'s working hours`
        : `${first} is free`;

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
