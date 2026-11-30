import type { EventBus } from "@/core/events/event-bus";
import type {
  AppointmentCancelled,
  AppointmentCompleted,
  AppointmentConfirmed,
  AppointmentDeclined,
  AppointmentRequested,
  AppointmentRescheduled,
} from "@/modules/appointments/domain/appointment.events";
import { formatDateTime } from "@/lib/format";
import type { Directory, Mailer, NotificationRepository } from "./ports";

interface Deps {
  notifications: NotificationRepository;
  mailer: Mailer;
  directory: Directory;
}

/**
 * Reacts to appointment lifecycle events. This is the only place that knows
 * "who hears about what" — the appointments module just states facts.
 */
export function registerNotificationSubscribers(bus: EventBus, { notifications, mailer, directory }: Deps) {
  const clientLink = (id: string) => `/appointments/${id}`;
  const adminLink = (id: string) => `/admin/appointments/${id}`;

  bus.subscribe<AppointmentRequested>("appointment.requested", async function notifyAdminsOfRequest(e) {
    const [client, admins] = await Promise.all([directory.user(e.payload.userId), directory.adminRecipients()]);
    const what = e.payload.mode === "CHAT" ? "chat" : "call";
    const who = client?.name ?? "A client";
    const offered = e.payload.preferredStarts?.length ?? 1;
    const emergency = e.payload.kind === "EMERGENCY";
    const title = emergency ? `URGENT: emergency ${what} request` : e.payload.mode === "CHAT" ? "New chat request" : "New call request";
    const body = emergency
      ? `${who} needs to talk now: ${e.payload.durationMinutes} min ${what} — “${e.payload.topic}”. Accept to start it, or decline for a refund.`
      : `${who} asked for a ${e.payload.durationMinutes} min ${what} — “${e.payload.topic}”.${offered > 1 ? ` They offered ${offered} times; pick one to confirm.` : ""}`;

    await notifications.createMany(admins.map((a) => ({ userId: a.id, title, body, href: adminLink(e.aggregateId) })));
    await Promise.all(admins.map((a) => mailer.send({ to: a.email, subject: title, text: body })));
  });

  bus.subscribe<AppointmentConfirmed>("appointment.confirmed", async function notifyClientOfConfirmation(e) {
    const client = await directory.user(e.payload.userId);
    if (!client) return;

    const when = formatDateTime(new Date(e.payload.scheduledStart), client.timezone);
    const isChat = e.payload.mode === "CHAT";
    const startsSoon = new Date(e.payload.scheduledStart).getTime() - Date.now() < 10 * 60_000;
    await notifications.createMany([
      {
        userId: client.id,
        title: isChat ? "Your chat is confirmed" : "Your call is confirmed",
        body: startsSoon
          ? isChat
            ? "Your mentor accepted. Your chat is starting now: open the chat room."
            : "Your mentor accepted. Your call is starting now: open your meeting link."
          : isChat
          ? `Your chat is on ${when}. The chat room opens 15 minutes before.`
          : `Your call is on ${when}. Your meeting link is ready.`,
        href: isChat ? `${clientLink(e.aggregateId)}/chat` : clientLink(e.aggregateId),
      },
    ]);
    await mailer.send({
      to: client.email,
      subject: `Confirmed: your ${isChat ? "chat" : "call"} on ${when}`,
      text: isChat
        ? `Hi ${client.name},\n\nYour chat is confirmed for ${when}.\nOpen the chat room from your sessions page.\n`
        : `Hi ${client.name},\n\nYour call is confirmed for ${when}.\nJoin here: ${e.payload.meetingUrl}\n`,
    });
  });

  bus.subscribe<AppointmentRescheduled>("appointment.rescheduled", async function notifyClientOfReschedule(e) {
    const client = await directory.user(e.payload.userId);
    if (!client) return;

    const when = formatDateTime(new Date(e.payload.scheduledStart), client.timezone);
    await notifications.createMany([
      {
        userId: client.id,
        title: "Your session was updated",
        body: e.payload.mode === "CHAT" ? `New time: ${when}.` : `New time: ${when}. Check the meeting link before you join.`,
        href: clientLink(e.aggregateId),
      },
    ]);
    await mailer.send({
      to: client.email,
      subject: "Your session details changed",
      text: `Hi ${client.name},\n\nYour session is now on ${when}.\n${e.payload.meetingUrl ? `Join here: ${e.payload.meetingUrl}\n` : ""}`,
    });
  });

  bus.subscribe<AppointmentDeclined>("appointment.declined", async function notifyClientOfDecline(e) {
    const client = await directory.user(e.payload.userId);
    if (!client) return;

    await notifications.createMany([
      {
        userId: client.id,
        title: "Request not accepted",
        body: `We couldn't take this one: ${e.payload.reason}`,
        href: clientLink(e.aggregateId),
      },
    ]);
  });

  bus.subscribe<AppointmentCancelled>("appointment.cancelled", async function notifyOtherPartyOfCancellation(e) {
    if (e.payload.cancelledBy === "ADMIN") {
      const client = await directory.user(e.payload.userId);
      if (!client) return;
      await notifications.createMany([
        {
          userId: client.id,
          title: "Session cancelled",
          body: e.payload.reason ? `Reason: ${e.payload.reason}` : "Your session was cancelled.",
          href: clientLink(e.aggregateId),
        },
      ]);
      return;
    }

    const [client, admins] = await Promise.all([directory.user(e.payload.userId), directory.adminRecipients()]);
    const title = e.payload.wasConfirmed ? "Confirmed session cancelled" : "Request withdrawn";
    const body = `${client?.name ?? "A client"} cancelled${e.payload.reason ? `: ${e.payload.reason}` : "."}`;
    await notifications.createMany(admins.map((a) => ({ userId: a.id, title, body, href: adminLink(e.aggregateId) })));
  });

  bus.subscribe<AppointmentCompleted>("appointment.completed", async function thankClient(e) {
    await notifications.createMany([
      {
        userId: e.payload.userId,
        title: "Session complete",
        body: "Thanks for your session. You can book a follow-up any time.",
        href: clientLink(e.aggregateId),
      },
    ]);
  });
}
