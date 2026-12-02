import { ChevronRight, MessageSquare, Phone } from "lucide-react";
import Link from "next/link";
import type { AdminListItem } from "@/modules/appointments/application/ports";
import { addMinutes } from "@/core/time/zoned";
import { formatDayMonth, formatMoney, formatRelative, formatTime } from "@/lib/format";
import { KindBadge, StatusBadge } from "@/components/appointments/status-badge";
import { Avatar } from "@/components/ui/primitives";

/** Dense admin table. Whole row is a link; keyboard users tab through the topic links. */
export function AppointmentsTable({
  items,
  timeZone,
  showRequestedAge = false,
  basePath = "/admin",
}: {
  items: AdminListItem[];
  timeZone: string;
  showRequestedAge?: boolean;
  basePath?: string;
}) {
  return (
    <>
    {/* Phones: stacked cards */}
    <ul className="stagger divide-y divide-line md:hidden">
      {items.map((a) => {
        const start = a.scheduledStart ?? a.requestedStart;
        const end = a.scheduledEnd ?? addMinutes(start, a.durationMinutes);
        const ModeIcon = a.mode === "CHAT" ? MessageSquare : Phone;
        return (
          <li key={a.id}>
            <Link href={`${basePath}/appointments/${a.id}`} className="row-hover flex items-center gap-3 px-4 py-3.5 active:bg-paper">
              <Avatar name={a.client.name} size={36} />
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5">
                  <span className="truncate text-[14px] font-medium">{a.client.name}</span>
                  <ModeIcon className="size-3.5 shrink-0 text-ink-3" aria-label={a.mode === "CHAT" ? "Chat" : "Call"} />
                  <span className="ml-auto flex shrink-0 items-center gap-1">
                    <KindBadge kind={a.kind} />
                    <StatusBadge status={a.status} />
                  </span>
                </p>
                <p className="mt-0.5 truncate text-[13px] text-ink-2">{a.topic}</p>
                <p className="mt-0.5 truncate text-[12px] text-ink-3 tabular">
                  {formatDayMonth(start, timeZone)} · {formatTime(start, timeZone)}–{formatTime(end, timeZone)}
                  {!a.scheduledStart ? " (requested)" : ""}
                  {showRequestedAge ? ` · ${formatRelative(a.createdAt)}` : ""}
                </p>
              </div>
              <ChevronRight className="row-nudge size-4 shrink-0 text-ink-3" />
            </Link>
          </li>
        );
      })}
    </ul>

    {/* Tablets and up: table */}
    <div className="hidden overflow-x-auto md:block">
      <table className="w-full min-w-[760px] text-left text-[13.5px]">
        <thead>
          <tr className="border-b border-line bg-paper/40 text-[12px] text-ink-3">
            <th className="px-5 py-2.5 font-medium">Client</th>
            <th className="px-3 py-2.5 font-medium">Topic</th>
            <th className="px-3 py-2.5 font-medium">Type</th>
            <th className="px-3 py-2.5 font-medium">When</th>
            <th className="px-3 py-2.5 font-medium">Status</th>
            {showRequestedAge ? <th className="px-5 py-2.5 text-right font-medium">Waiting</th> : null}
          </tr>
        </thead>
        <tbody className="stagger divide-y divide-line">
          {items.map((a) => {
            const start = a.scheduledStart ?? a.requestedStart;
            const end = a.scheduledEnd ?? addMinutes(start, a.durationMinutes);
            const href = `${basePath}/appointments/${a.id}`;
            return (
              <tr key={a.id} className="row-hover group relative">
                <td className="px-5 py-3">
                  <div className="flex items-center gap-2.5">
                    <Avatar name={a.client.name} size={32} className="transition-transform duration-300 group-hover:scale-105" />
                    <div className="min-w-0">
                      <p className="truncate font-medium">{a.client.name}</p>
                      <p className="truncate text-[12px] text-ink-3">{a.client.email}</p>
                    </div>
                  </div>
                </td>
                <td className="max-w-[260px] px-3 py-3">
                  <Link href={href} className="line-clamp-1 transition-colors after:absolute after:inset-0 focus-visible:outline-none group-hover:text-accent-strong group-focus-within:underline">
                    {a.topic}
                  </Link>
                </td>
                <td className="px-3 py-3 whitespace-nowrap text-ink-2">
                  <span className="inline-flex items-center gap-1.5">
                    {a.mode === "CHAT" ? <MessageSquare className="size-3.5" /> : <Phone className="size-3.5" />}
                    {a.mode === "CHAT" ? "Chat" : "Call"}
                    <span className="text-ink-3 tabular">· {formatMoney(a.priceMinor)}</span>
                  </span>
                </td>
                <td className="px-3 py-3 whitespace-nowrap tabular">
                  <span>{formatDayMonth(start, timeZone)}</span>
                  <span className="text-ink-2"> · {formatTime(start, timeZone)}–{formatTime(end, timeZone)}</span>
                  {!a.scheduledStart ? <span className="ml-1.5 text-[11.5px] text-ink-3">requested</span> : null}
                </td>
                <td className="px-3 py-3">
                  <span className="flex flex-wrap items-center gap-1">
                    <KindBadge kind={a.kind} />
                    <StatusBadge status={a.status} />
                  </span>
                </td>
                {showRequestedAge ? (
                  <td className="px-5 py-3 text-right whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5 text-ink-2">
                      {formatRelative(a.createdAt).replace(" ago", "")}
                      <ChevronRight className="row-nudge size-3.5 text-ink-3" />
                    </span>
                  </td>
                ) : null}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
    </>
  );
}
