import type { Metadata } from "next";
import {
  ArrowRight,
  BadgeCheck,
  ChevronDown,
  CircleAlert,
  Clock3,
  IndianRupee,
  Layers,
  ReceiptText,
  RotateCcw,
  TimerOff,
  TriangleAlert,
  Undo2,
  Wallet,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { Stat } from "@/components/admin/stat";
import { RefundDialog } from "@/components/payments/refund-dialog";
import { CopyButton } from "@/components/ui/copy-button";
import { Pagination } from "@/components/ui/pagination";
import { Avatar, Badge, Card, EmptyState, PageHeader, type Tone } from "@/components/ui/primitives";
import { SegmentedNav } from "@/components/ui/segmented-nav";
import { dateKeyInZone } from "@/core/time/zoned";
import { cn } from "@/lib/cn";
import { formatDate, formatDateTime, formatMoney, formatTime } from "@/lib/format";
import { requirePortal } from "@/modules/identity/presentation/guards";
import { PAYMENT_STATUS_LABEL, type PaymentStatus } from "@/modules/payments/domain/payment";
import { container } from "@/server/container";

export const metadata: Metadata = { title: "Payments" };
export const dynamic = "force-dynamic";

const PAGE_SIZE = 25;
const STATUSES: PaymentStatus[] = ["PAID", "PENDING", "UNDERPAID", "EXPIRED", "FAILED"];
const STATUS_ICON = { PAID: BadgeCheck, PENDING: Clock3, UNDERPAID: CircleAlert, EXPIRED: TimerOff, FAILED: XCircle } as const;
const TONE: Record<PaymentStatus, Tone> = { PAID: "success", PENDING: "info", UNDERPAID: "danger", EXPIRED: "neutral", FAILED: "neutral" };

export default async function AdminPaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; refund?: string; page?: string; focus?: string }>;
}) {
  const actor = await requirePortal("ADMIN");
  const sp = await searchParams;
  const status = STATUSES.includes(sp.status as PaymentStatus) ? (sp.status as PaymentStatus) : undefined;
  const refund = sp.refund === "REQUIRED" ? ("REQUIRED" as const) : undefined;
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  const tz = actor.timezone;

  const { queries } = container().payments;
  const since = new Date(Date.now() - 30 * 86_400_000);
  const [{ items, total, refundsDue }, totals] = await Promise.all([
    queries.list({ status, refund, page, pageSize: PAGE_SIZE }),
    queries.totals(since),
  ]);

  const href = (next: { status?: string; refund?: string; page?: number }) => {
    const p = new URLSearchParams();
    if (next.status) p.set("status", next.status);
    if (next.refund) p.set("refund", next.refund);
    if (next.page && next.page > 1) p.set("page", String(next.page));
    const s = p.toString();
    return s ? `/admin/payments?${s}` : "/admin/payments";
  };

  // Group by the day the payment was opened, in the admin's timezone.
  const today = dateKeyInZone(new Date(), tz);
  const yesterday = dateKeyInZone(new Date(Date.now() - 86_400_000), tz);
  const groups = new Map<string, typeof items>();
  for (const p of items) {
    const key = dateKeyInZone(p.createdAt, tz);
    const label = key === today ? "Today" : key === yesterday ? "Yesterday" : formatDate(p.createdAt, tz);
    groups.set(label, [...(groups.get(label) ?? []), p]);
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader icon={Wallet} title="Payments" />

      <div className="stagger grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        <Stat label="Collected, last 30 days" icon={IndianRupee} value={formatMoney(totals.collectedMinor)} emphasis className="col-span-2 sm:col-span-1" />
        <Stat label="Paid sessions" icon={ReceiptText} value={totals.count} hint="Last 30 days" />
        <Link href={href({ refund: "REQUIRED" })} className="rounded-[var(--radius-lg)] focus-visible:outline-offset-4">
          <Stat
            label="Refunds due"
            icon={RotateCcw}
            value={refundsDue}
            hint={refundsDue ? "Tap to see them" : "All settled"}
            className={cn("h-full", refundsDue > 0 && "border-warning/30 bg-warning-soft/40")}
          />
        </Link>
      </div>

      {refundsDue > 0 && !refund ? (
        <div className="flex animate-rise flex-col gap-3 rounded-[20px] border border-warning/25 bg-warning-soft/60 p-4 sm:flex-row sm:items-center sm:gap-4 sm:p-5">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-warning/15 text-warning">
            <TriangleAlert className="size-5" strokeWidth={1.75} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[14.5px] font-semibold text-ink">
              {refundsDue} {refundsDue === 1 ? "refund is" : "refunds are"} waiting
            </p>
            <p className="mt-0.5 text-[13px] leading-snug text-ink-2">
              From declined, cancelled or underpaid bookings. Send the money from your bank app, then mark it here.
            </p>
          </div>
          <Link
            href={href({ refund: "REQUIRED" })}
            className="group inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-full bg-ink px-4 text-[13.5px] font-medium text-white transition-transform active:scale-[0.97]"
          >
            Show refunds <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      ) : null}

      <SegmentedNav
        items={[
          { href: href({}), label: "All", icon: Layers, active: !status && !refund },
          { href: href({ refund: "REQUIRED" }), label: "Refunds due", icon: Undo2, count: refundsDue, active: !!refund },
          ...STATUSES.map((s) => ({ href: href({ status: s }), label: PAYMENT_STATUS_LABEL[s], icon: STATUS_ICON[s], active: status === s })),
        ]}
      />

      {items.length === 0 ? (
        <Card className="animate-rise">
          <EmptyState
            icon={Wallet}
            title={refund ? "No refunds due" : "No payments here"}
            description={refund ? "Everything is settled." : "Payments show up as soon as a client opens checkout."}
          />
        </Card>
      ) : (
        <div className="flex flex-col gap-6">
          {[...groups.entries()].map(([label, list]) => (
            <section key={label} className="animate-rise">
              <h2 className="mb-2 flex items-center gap-3 px-1 text-[12.5px] font-semibold text-ink-3">
                {label}
                <span className="h-px flex-1 bg-line" />
                <span className="font-normal tabular">
                  {list.length} {list.length === 1 ? "payment" : "payments"}
                </span>
              </h2>
              <ul className="stagger overflow-hidden rounded-[var(--radius-lg)] border border-line bg-surface shadow-[var(--shadow-card)]">
                {list.map((p) => {
                  const Icon = STATUS_ICON[p.status];
                  const amount = formatMoney(p.paidAmountMinor ?? p.amountMinor);
                  const refundDue = p.refundStatus === "REQUIRED";
                  const ids = [
                    { label: "Order ID", value: p.id },
                    p.upiRef ? { label: "UPI ref", value: p.upiRef } : null,
                    p.utr ? { label: "UTR", value: p.utr } : null,
                  ].filter((x): x is { label: string; value: string } => x !== null);
                  return (
                    <li
                      key={p.id}
                      id={p.id}
                      className={cn(
                        "relative border-b border-line last:border-0",
                        sp.focus === p.id && "bg-accent-soft/40",
                        refundDue && "before:absolute before:inset-y-0 before:left-0 before:w-[3px] before:bg-warning",
                      )}
                    >
                      <div className="flex items-start gap-3 px-4 pt-4 sm:gap-4 sm:px-5">
                        <Avatar name={p.client.name} size={42} className="mt-0.5" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="truncate text-[14.5px] font-semibold text-ink">{p.client.name}</p>
                              <p className="truncate text-[12.5px] text-ink-3">{p.client.email}</p>
                            </div>
                            <div className="shrink-0 text-right">
                              <p className="font-display text-[22px] leading-none text-ink tabular sm:text-[24px]">{amount}</p>
                              <p className="mt-1 text-[12px] text-ink-3 tabular">{formatTime(p.createdAt, tz)}</p>
                            </div>
                          </div>
                          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                            <Badge tone={TONE[p.status]} className="rounded-full">
                              <Icon className="size-3.5" strokeWidth={2} />
                              {PAYMENT_STATUS_LABEL[p.status]}
                            </Badge>
                            {refundDue ? (
                              <Badge tone="warning" className="rounded-full">
                                <Undo2 className="size-3.5" /> Refund due
                              </Badge>
                            ) : null}
                            {p.refundStatus === "REFUNDED" ? <Badge className="rounded-full">Refunded</Badge> : null}
                          </div>
                          {p.fulfilmentError ? (
                            <p className="mt-2 rounded-[10px] bg-danger-soft px-3 py-2 text-[12.5px] text-danger">Booking failed: {p.fulfilmentError}</p>
                          ) : null}
                          {p.refundNote ? <p className="mt-2 text-[12.5px] text-ink-2">Note: {p.refundNote}</p> : null}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 px-4 pb-4 pt-3 sm:pl-[78px] sm:pr-5">
                        <details className="group/d w-full sm:w-auto sm:flex-1">
                          <summary className="inline-flex cursor-pointer list-none items-center gap-1 rounded-full px-2 py-1 text-[12.5px] font-medium text-ink-3 transition-colors hover:bg-sunken hover:text-ink [&::-webkit-details-marker]:hidden">
                            Details <ChevronDown className="size-3.5 transition-transform duration-300 group-open/d:rotate-180" />
                          </summary>
                          <dl className="mt-2 grid animate-pop-in gap-1 rounded-[12px] bg-paper/70 p-3 text-[12.5px]">
                            {ids.map((x) => (
                              <div key={x.label} className="flex items-center gap-2">
                                <dt className="w-16 shrink-0 text-ink-3">{x.label}</dt>
                                <dd className="min-w-0 flex-1 truncate font-mono text-[12px] text-ink">{x.value}</dd>
                                <CopyButton value={x.value} label={x.label} />
                              </div>
                            ))}
                            {p.paidAt ? (
                              <div className="flex items-center gap-2">
                                <dt className="w-16 shrink-0 text-ink-3">Paid</dt>
                                <dd className="text-ink">{formatDateTime(p.paidAt, tz)}</dd>
                              </div>
                            ) : null}
                          </dl>
                        </details>
                        <div className="ml-auto flex items-center gap-2">
                          {p.appointmentId ? (
                            <Link
                              href={`/admin/appointments/${p.appointmentId}`}
                              className="group inline-flex h-8 items-center gap-1 rounded-full border border-line px-3 text-[13px] font-medium text-accent-strong transition-colors hover:border-accent/40 hover:bg-accent-soft"
                            >
                              Session <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                            </Link>
                          ) : null}
                          {refundDue ? <RefundDialog paymentId={p.id} amount={amount} utr={p.utr} /> : null}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
          <Pagination className="rounded-full border bg-surface shadow-[var(--shadow-card)]" page={page} pageSize={PAGE_SIZE} total={total} hrefFor={(n) => href({ status, refund, page: n })} />
        </div>
      )}
    </div>
  );
}
