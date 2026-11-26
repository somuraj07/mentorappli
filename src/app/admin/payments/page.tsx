import type { Metadata } from "next";
import Link from "next/link";
import { RefundDialog } from "@/components/payments/refund-dialog";
import { Pagination } from "@/components/ui/pagination";
import { Alert, Badge, Card, EmptyState, PageHeader, type Tone } from "@/components/ui/primitives";
import { SegmentedNav } from "@/components/ui/segmented-nav";
import { cn } from "@/lib/cn";
import { formatDateTime, formatMoney, formatRelative } from "@/lib/format";
import { requirePortal } from "@/modules/identity/presentation/guards";
import { PAYMENT_STATUS_LABEL, type PaymentStatus } from "@/modules/payments/domain/payment";
import { container } from "@/server/container";

export const metadata: Metadata = { title: "Payments" };
export const dynamic = "force-dynamic";

const PAGE_SIZE = 25;
const STATUSES: PaymentStatus[] = ["PAID", "PENDING", "UNDERPAID", "EXPIRED", "FAILED"];
const TONE: Record<PaymentStatus, Tone> = { PAID: "success", PENDING: "info", UNDERPAID: "danger", EXPIRED: "neutral", FAILED: "neutral" };

export default async function AdminPaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; refund?: string; page?: string; focus?: string }>;
}) {
  const actor = await requirePortal("SUPER_ADMIN");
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

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Payments"
        description={`UPI payments confirmed by the backend. ${formatMoney(totals.collectedMinor)} collected from ${totals.count} sessions in the last 30 days.`}
      />

      {refundsDue > 0 && !refund ? (
        <Alert tone="warning" title={`${refundsDue} refund${refundsDue === 1 ? "" : "s"} due`}>
          Declined, cancelled or underpaid bookings. Send the UPI refund from your bank app, then mark it here.{" "}
          <Link href={href({ refund: "REQUIRED" })} className="font-medium underline">
            Show them
          </Link>
        </Alert>
      ) : null}

      <SegmentedNav
        items={[
          { href: href({}), label: "All", active: !status && !refund },
          { href: href({ refund: "REQUIRED" }), label: "Refunds due", count: refundsDue, active: !!refund },
          ...STATUSES.map((s) => ({ href: href({ status: s }), label: PAYMENT_STATUS_LABEL[s], active: status === s })),
        ]}
      />

      <Card className="overflow-hidden">
        {items.length === 0 ? (
          <EmptyState title="No payments here" description="Payments show up as soon as a client opens checkout." />
        ) : (
          <ul className="divide-y divide-line">
            {items.map((p) => (
              <li
                key={p.id}
                id={p.id}
                className={cn("flex flex-col gap-3 px-4 py-4 sm:px-5 lg:flex-row lg:items-center", sp.focus === p.id && "bg-accent-soft/50")}
              >
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 font-medium">
                    <span className="tabular">{formatMoney(p.paidAmountMinor ?? p.amountMinor)}</span>
                    <Badge tone={TONE[p.status]}>{PAYMENT_STATUS_LABEL[p.status]}</Badge>
                    {p.refundStatus === "REQUIRED" ? <Badge tone="warning">Refund due</Badge> : null}
                    {p.refundStatus === "REFUNDED" ? <Badge>Refunded</Badge> : null}
                  </p>
                  <p className="truncate text-[12.5px] text-ink-3">
                    {p.client.name} ({p.client.email}) → {p.consultant.name} · {formatRelative(p.createdAt)}
                  </p>
                  <p className="text-[12px] text-ink-3">
                    Order <span className="font-mono">{p.id}</span>
                    {p.upiRef ? <> · Ref <span className="font-mono">{p.upiRef}</span></> : null}
                    {p.utr ? <> · UTR <span className="font-mono">{p.utr}</span></> : null}
                    {p.paidAt ? <> · paid {formatDateTime(p.paidAt, tz)}</> : null}
                  </p>
                  {p.fulfilmentError ? <p className="mt-1 text-[12.5px] text-danger">Booking failed: {p.fulfilmentError}</p> : null}
                  {p.refundNote ? <p className="mt-1 text-[12.5px] text-ink-2">Note: {p.refundNote}</p> : null}
                </div>
                <div className="flex items-center gap-3">
                  {p.appointmentId ? (
                    <Link href={`/admin/appointments/${p.appointmentId}`} className="text-[13px] font-medium text-accent-strong hover:underline">
                      Session →
                    </Link>
                  ) : null}
                  {p.refundStatus === "REQUIRED" ? <RefundDialog paymentId={p.id} amount={formatMoney(p.paidAmountMinor ?? p.amountMinor)} utr={p.utr} /> : null}
                </div>
              </li>
            ))}
          </ul>
        )}
        <Pagination page={page} pageSize={PAGE_SIZE} total={total} hrefFor={(n) => href({ status, refund, page: n })} />
      </Card>
    </div>
  );
}
