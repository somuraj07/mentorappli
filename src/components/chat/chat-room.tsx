"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { ArrowUp, ChevronLeft, Clock, Info, Lock, WifiOff, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { toast } from "sonner";
import { Avatar } from "@/components/ui/primitives";
import { cn } from "@/lib/cn";
import { formatDate, formatDateTime, formatTime } from "@/lib/format";
import { canPost, type RoomState } from "@/modules/chat/domain/chat-policy";
import { sendChatMessage } from "@/modules/chat/presentation/actions";
import type { Role } from "@/modules/identity/domain/role";

export interface ChatMessageDTO {
  id: string;
  body: string;
  createdAt: string;
  sender: { id: string; name: string; role: Role } | null;
  pending?: boolean;
}

interface Props {
  appointmentId: string;
  viewer: { id: string; side: "client" | "staff"; timeZone: string };
  initialMessages: ChatMessageDTO[];
  initialState: RoomState;
  header: { title: string; subtitle: string; avatarName: string; avatarUrl: string | null; backHref: string };
  window: { opensAt: string | null; closesAt: string | null };
  /** Extra panel (session facts, staff actions) shown beside the chat on wide screens. */
  aside?: React.ReactNode;
}

const STATE_NOTE: Record<RoomState, (w: Props["window"], tz: string, side: "client" | "staff") => string | null> = {
  awaiting: () => "The chat opens once this session is confirmed.",
  scheduled: (w, tz, side) =>
    w.opensAt
      ? `Chat opens at ${formatDateTime(new Date(w.opensAt), tz)}.${side === "staff" ? " You can leave a note before then." : ""}`
      : null,
  open: (w, tz) => (w.closesAt ? `Open until ${formatTime(new Date(w.closesAt), tz)}` : null),
  ended: (_w, _tz, side) => (side === "staff" ? "Session window over. Mark it complete when you're done." : "This session's chat window has ended."),
  closed: () => "This chat is closed and read-only.",
};

const renderBody = (body: string, tz: string) =>
  body.replace(/\{\{t:([^}]+)\}\}/g, (_, iso: string) => {
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? iso : formatDateTime(d, tz);
  });

function sortMessages(list: ChatMessageDTO[]) {
  return [...list].sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
}

export function ChatRoom({ appointmentId, viewer, initialMessages, initialState, header, window: win, aside }: Props) {
  const [messages, setMessages] = useState<ChatMessageDTO[]>(initialMessages);
  const [state, setState] = useState<RoomState>(initialState);
  const [connected, setConnected] = useState(true);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);

  const scroller = useRef<HTMLDivElement>(null);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const stickToBottom = useRef(true);

  const lastAt = messages.filter((m) => !m.pending).at(-1)?.createdAt;
  const cursorRef = useRef(lastAt ?? new Date().toISOString());
  useEffect(() => {
    if (lastAt) cursorRef.current = lastAt;
  }, [lastAt]);

  const merge = useCallback((incoming: ChatMessageDTO) => {
    setMessages((prev) => (prev.some((m) => m.id === incoming.id) ? prev : sortMessages([...prev, incoming])));
  }, []);

  // Live updates over Server-Sent Events. EventSource reconnects by itself and
  // resends Last-Event-ID; we also rebuild it after long sleeps (mobile tabs).
  useEffect(() => {
    let source: EventSource | null = null;
    let disposed = false;

    const open = () => {
      source?.close();
      source = new EventSource(`/api/chat/${appointmentId}/stream?after=${encodeURIComponent(cursorRef.current)}`);
      source.onopen = () => setConnected(true);
      source.onerror = () => setConnected(false);
      source.addEventListener("message", (e) => merge(JSON.parse((e as MessageEvent).data) as ChatMessageDTO));
      source.addEventListener("state", (e) => setState((JSON.parse((e as MessageEvent).data) as { state: RoomState }).state));
    };
    open();

    const onVisible = () => {
      if (!disposed && document.visibilityState === "visible" && source?.readyState === EventSource.CLOSED) open();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      disposed = true;
      document.removeEventListener("visibilitychange", onVisible);
      source?.close();
    };
  }, [appointmentId, merge]);

  // Keep the newest message in view unless the reader scrolled up.
  useLayoutEffect(() => {
    const el = scroller.current;
    if (el && stickToBottom.current) el.scrollTop = el.scrollHeight;
  }, [messages]);

  const onScroll = () => {
    const el = scroller.current;
    if (el) stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  };

  const allowed = canPost(state, viewer.side);

  const send = async () => {
    const body = draft.trim();
    if (!body || sending || !allowed) return;

    const tempId = `temp-${crypto.randomUUID()}`;
    const optimistic: ChatMessageDTO = {
      id: tempId,
      body,
      createdAt: new Date().toISOString(),
      sender: { id: viewer.id, name: "You", role: viewer.side === "staff" ? "ADMIN" : "USER" },
      pending: true,
    };
    stickToBottom.current = true;
    setMessages((prev) => [...prev, optimistic]);
    setDraft("");
    setSending(true);

    const res = await sendChatMessage({ appointmentId, body });
    setSending(false);
    setMessages((prev) => {
      const rest = prev.filter((m) => m.id !== tempId);
      if (!res.ok) return rest;
      return rest.some((m) => m.id === res.data.id) ? rest : sortMessages([...rest, res.data]);
    });
    if (!res.ok) {
      setDraft(body);
      toast.error(res.error.message);
    }
    textarea.current?.focus();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    // Enter sends on devices with a hardware keyboard; Shift+Enter adds a line.
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && window.matchMedia("(pointer: fine)").matches) {
      e.preventDefault();
      void send();
    }
  };

  // Auto-grow the composer up to ~5 lines.
  useLayoutEffect(() => {
    const el = textarea.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }, [draft]);

  const grouped = useMemo(() => {
    const days: { key: string; label: string; items: ChatMessageDTO[] }[] = [];
    for (const m of messages) {
      const d = new Date(m.createdAt);
      const label = formatDate(d, viewer.timeZone);
      const last = days.at(-1);
      if (last && last.label === label) last.items.push(m);
      else days.push({ key: m.id, label, items: [m] });
    }
    return days;
  }, [messages, viewer.timeZone]);

  const note = STATE_NOTE[state](win, viewer.timeZone, viewer.side);

  return (
    <div className="fixed inset-0 z-50 flex bg-paper md:static md:z-auto md:h-[calc(100dvh-10rem-var(--bar-space,0rem))] md:gap-6 md:bg-transparent">
      <section className="flex min-w-0 flex-1 flex-col md:rounded-[var(--radius-lg)] md:border md:border-line md:bg-surface">
        {/* Header */}
        <header className="flex items-center gap-3 border-b border-line px-3 pb-3 pt-[max(12px,env(safe-area-inset-top))] md:px-5 md:pt-3">
          <Link href={header.backHref} aria-label="Back" className="grid size-9 place-items-center rounded-full text-ink-2 hover:bg-sunken hover:text-ink">
            <ChevronLeft className="size-5" />
          </Link>
          <Avatar name={header.avatarName} src={header.avatarUrl} size={38} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-semibold leading-tight">{header.title}</p>
            <p className="truncate text-[12.5px] text-ink-3">{header.subtitle}</p>
          </div>
          <StatePill state={state} connected={connected} />
          {aside ? <DetailsSheet>{aside}</DetailsSheet> : null}
        </header>

        {/* Messages */}
        <div ref={scroller} onScroll={onScroll} className="flex-1 overflow-y-auto overscroll-contain px-3 py-4 md:px-5">
          {messages.length === 0 ? (
            <div className="grid h-full place-items-center text-center">
              <div className="max-w-xs">
                <p className="text-sm font-medium">No messages yet</p>
                <p className="mt-1 text-[13px] text-ink-2">
                  {allowed ? "Say hello and share what you'd like to talk about." : (note ?? "")}
                </p>
              </div>
            </div>
          ) : (
            grouped.map((day) => (
              <div key={day.key} className="flex flex-col gap-1.5">
                <div className="sticky top-0 z-10 my-3 flex justify-center">
                  <span className="rounded-full bg-sunken/90 px-2.5 py-0.5 text-[11.5px] text-ink-3 backdrop-blur">{day.label}</span>
                </div>
                {day.items.map((m, i) => (
                  <Bubble
                    key={m.id}
                    message={m}
                    mine={m.sender?.id === viewer.id}
                    viewerSide={viewer.side}
                    showName={m.sender !== null && m.sender.id !== viewer.id && day.items[i - 1]?.sender?.id !== m.sender.id}
                    tz={viewer.timeZone}
                  />
                ))}
              </div>
            ))
          )}
        </div>

        {/* Composer */}
        <div className="border-t border-line px-3 pb-[max(10px,env(safe-area-inset-bottom))] pt-2.5 md:px-4 md:pb-3">
          {note && (state !== "open" || !allowed) ? (
            <p className="mb-2 flex items-center gap-1.5 text-[12.5px] text-ink-3">
              {allowed ? <Clock className="size-3.5" /> : <Lock className="size-3.5" />} {note}
            </p>
          ) : null}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void send();
            }}
            className="flex items-end gap-2"
          >
            <label htmlFor="chat-input" className="sr-only">
              Message
            </label>
            <textarea
              id="chat-input"
              ref={textarea}
              rows={1}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={onKeyDown}
              disabled={!allowed}
              maxLength={2000}
              placeholder={allowed ? "Write a message…" : "Chat is not open"}
              className="max-h-[140px] min-h-11 flex-1 resize-none rounded-[22px] border border-line-strong bg-sunken px-4 py-2.5 text-[15px] leading-snug text-ink placeholder:text-ink-3 focus:border-ink-3 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
            />
            <button
              type="submit"
              aria-label="Send"
              disabled={!allowed || !draft.trim() || sending}
              className="grid size-11 shrink-0 place-items-center rounded-full bg-accent text-on-accent transition-opacity disabled:opacity-40"
            >
              <ArrowUp className="size-5" strokeWidth={2.25} />
            </button>
          </form>
        </div>
      </section>

      {aside ? <aside className="hidden w-[320px] shrink-0 flex-col gap-4 overflow-y-auto lg:flex">{aside}</aside> : null}
    </div>
  );
}

/** Below lg the aside has no room beside the chat, so it opens as a bottom sheet from the header. */
function DetailsSheet({ children }: { children: React.ReactNode }) {
  return (
    <Dialog.Root>
      <Dialog.Trigger
        aria-label="Session details"
        className="grid size-9 shrink-0 place-items-center rounded-full text-ink-2 transition-colors hover:bg-sunken hover:text-ink data-[state=open]:bg-sunken lg:hidden"
      >
        <Info className="size-5" />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[60] bg-[#0e2615]/45 backdrop-blur-[2px] data-[state=closed]:animate-[sheet-fade-out_200ms_ease-in] data-[state=open]:animate-[sheet-fade-in_220ms_ease-out] lg:hidden" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-x-0 bottom-0 z-[60] flex max-h-[85dvh] flex-col gap-4 overflow-y-auto rounded-t-[28px] bg-paper px-3 pb-[max(16px,env(safe-area-inset-bottom))] pt-3 shadow-[0_-24px_60px_-20px_rgb(15_40_20/0.5)] outline-none data-[state=closed]:animate-[sheet-down_220ms_cubic-bezier(0.4,0,1,1)] data-[state=open]:animate-[sheet-up_320ms_cubic-bezier(0.2,0,0,1)] sm:px-5 lg:hidden"
        >
          <div className="flex items-center justify-between pl-2">
            <Dialog.Title className="text-[15px] font-semibold">Session details</Dialog.Title>
            <Dialog.Close aria-label="Close" className="grid size-9 place-items-center rounded-full text-ink-2 hover:bg-sunken hover:text-ink">
              <X className="size-4" />
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function Bubble({
  message: m,
  mine,
  viewerSide,
  showName,
  tz,
}: {
  message: ChatMessageDTO;
  mine: boolean;
  viewerSide: "client" | "staff";
  showName: boolean;
  tz: string;
}) {
  if (!m.sender) {
    return (
      <p className="mx-auto my-2 max-w-[85%] rounded-[var(--radius-md)] border border-line bg-sunken/60 px-3 py-2 text-center text-[12.5px] leading-relaxed text-ink-2">
        {renderBody(m.body, tz)}
      </p>
    );
  }

  const senderIsMentor = m.sender.role === "ADMIN";
  const label =
    viewerSide === "client" ? (senderIsMentor ? `${m.sender.name} · Mentor` : m.sender.name) : senderIsMentor ? `${m.sender.name} · You` : `${m.sender.name} · Client`;

  return (
    <div className={cn("flex flex-col", mine ? "items-end" : "items-start")}>
      {showName ? <span className="mb-0.5 px-3 text-[11.5px] text-ink-3">{label}</span> : null}
      <div
        className={cn(
          "max-w-[82%] whitespace-pre-wrap break-words rounded-[20px] px-3.5 py-2 text-[15px] leading-snug md:max-w-[70%]",
          mine ? "rounded-br-md bg-accent text-on-accent" : "rounded-bl-md bg-sunken text-ink",
          m.pending && "opacity-60",
        )}
      >
        {m.body}
        <span className={cn("ml-2 inline-block translate-y-0.5 text-[10.5px] tabular", mine ? "text-on-accent/60" : "text-ink-3")}>
          {m.pending ? "Sending…" : formatTime(new Date(m.createdAt), tz)}
        </span>
      </div>
    </div>
  );
}

function StatePill({ state, connected }: { state: RoomState; connected: boolean }) {
  if (!connected && state !== "closed") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-warning-soft px-2 py-0.5 text-[11.5px] font-medium text-warning">
        <WifiOff className="size-3" /> Reconnecting
      </span>
    );
  }
  const map: Record<RoomState, { label: string; cls: string }> = {
    open: { label: "Live", cls: "bg-success-soft text-success" },
    scheduled: { label: "Scheduled", cls: "bg-info-soft text-info" },
    awaiting: { label: "Pending", cls: "bg-warning-soft text-warning" },
    ended: { label: "Ended", cls: "bg-sunken text-ink-3" },
    closed: { label: "Closed", cls: "bg-sunken text-ink-3" },
  };
  const s = map[state];
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11.5px] font-medium", s.cls)}>
      {state === "open" ? <span className="size-1.5 animate-pulse rounded-full bg-success" /> : null}
      {s.label}
    </span>
  );
}
