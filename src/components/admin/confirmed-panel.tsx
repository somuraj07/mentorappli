"use client";

import { MessageSquare } from "lucide-react";
import { useState } from "react";
import { MeetingLinkBlock } from "@/components/appointments/meeting-link-block";
import { ReasonDialog } from "@/components/appointments/cancel-dialog";
import { Button, ButtonLink } from "@/components/ui/button";
import { useActionForm } from "@/components/ui/use-action-form";
import type { MeetingProvider } from "@/modules/appointments/domain/meeting-link";
import { cancelAppointmentAsAdmin, completeAppointment } from "@/modules/appointments/presentation/actions";
import { ScheduleForm } from "./schedule-form";

type ScheduleProps = Omit<Parameters<typeof ScheduleForm>[0], "mode" | "onDone">;

/** Action panel for a CONFIRMED appointment: view link, edit, complete or cancel. */
export function ConfirmedPanel({
  schedule,
  meeting,
  started,
}: {
  schedule: ScheduleProps;
  meeting: { provider: MeetingProvider; url: string } | null;
  started: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const complete = useActionForm(completeAppointment);

  if (editing) {
    return (
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <p className="text-[13px] font-medium">{meeting ? "Edit time or link" : "Edit time"}</p>
          <Button variant="ghost" size="sm" onClick={() => setEditing(false)}>
            Cancel
          </Button>
        </div>
        <ScheduleForm {...schedule} mode="reschedule" onDone={() => setEditing(false)} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {meeting ? (
        <MeetingLinkBlock provider={meeting.provider} url={meeting.url} />
      ) : (
        <ButtonLink href={`${schedule.basePath ?? "/admin"}/chats/${schedule.appointmentId}`} variant="accent" size="lg">
          <MessageSquare /> Open chat room
        </ButtonLink>
      )}

      <div className="flex flex-col gap-2">
        {started ? (
          <form onSubmit={complete.onSubmit}>
            <input type="hidden" name="appointmentId" value={schedule.appointmentId} />
            <input type="hidden" name="version" value={schedule.version} />
            <Button type="submit" className="w-full" disabled={complete.pending}>
              {complete.pending ? "Saving…" : "Mark as completed"}
            </Button>
          </form>
        ) : null}
        <Button variant="secondary" onClick={() => setEditing(true)}>
          {meeting ? "Reschedule or change link" : "Reschedule"}
        </Button>
        <ReasonDialog
          appointmentId={schedule.appointmentId}
          version={schedule.version}
          action={cancelAppointmentAsAdmin}
          triggerLabel="Cancel session"
          title="Cancel this confirmed session?"
          description="The client is notified immediately and the slot is released."
          confirmLabel="Cancel session"
          reasonRequired
          reasonLabel="Reason shown to the client"
        />
      </div>
    </div>
  );
}
