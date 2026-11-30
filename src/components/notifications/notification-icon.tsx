import { Bell, CalendarCheck, CalendarClock, CalendarX, IndianRupee, MessageSquare, Siren, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

type Kind = "urgent" | "confirmed" | "closed" | "moved" | "payment" | "chat" | "request" | "other";

/** Notifications carry no type column, so read the kind from the wording we write. */
export function notificationKind(title: string): Kind {
  const t = title.toLowerCase();
  if (t.includes("urgent") || t.includes("emergency")) return "urgent";
  if (t.includes("confirmed") || t.includes("accepted")) return "confirmed";
  if (t.includes("declined") || t.includes("cancel") || t.includes("not accepted")) return "closed";
  if (t.includes("reschedul") || t.includes("moved") || t.includes("changed")) return "moved";
  if (t.includes("pay") || t.includes("refund") || t.includes("₹")) return "payment";
  if (t.includes("message") || t.includes("chat room")) return "chat";
  if (t.includes("request")) return "request";
  return "other";
}

const STYLE: Record<Kind, { icon: LucideIcon; tile: string }> = {
  urgent: { icon: Siren, tile: "bg-danger text-white" },
  confirmed: { icon: CalendarCheck, tile: "bg-accent-soft text-accent-strong" },
  closed: { icon: CalendarX, tile: "bg-danger-soft text-danger" },
  moved: { icon: CalendarClock, tile: "bg-info-soft text-info" },
  payment: { icon: IndianRupee, tile: "bg-gold-soft text-gold-ink" },
  chat: { icon: MessageSquare, tile: "bg-accent-soft text-accent-strong" },
  request: { icon: CalendarClock, tile: "bg-gold-soft text-gold-ink" },
  other: { icon: Bell, tile: "bg-sunken text-ink-2" },
};

export function NotificationIcon({ title, className }: { title: string; className?: string }) {
  const { icon: Icon, tile } = STYLE[notificationKind(title)];
  return (
    <span className={cn("grid size-10 shrink-0 place-items-center rounded-[12px]", tile, className)}>
      <Icon className="size-[18px]" />
    </span>
  );
}
