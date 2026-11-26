import type { Metadata } from "next";
import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CheckoutPanel } from "@/components/payments/checkout-panel";
import { Avatar, Card } from "@/components/ui/primitives";
import { formatDateTime, formatMoney } from "@/lib/format";
import { requirePortal } from "@/modules/identity/presentation/guards";
import { bookingSchema } from "@/modules/payments/domain/payment";
import { container } from "@/server/container";

export const metadata: Metadata = { title: "Pay with UPI" };
export const dynamic = "force-dynamic";

export default async function CheckoutPage({ params }: { params: Promise<{ id: string }> }) {
  const actor = await requirePortal("USER");
  const { id } = await params;
  const p = await container().payments.queries.checkoutFor(actor.id, id);
  if (!p) notFound();
  // Already confirmed by the backend and booked: nothing to pay here.
  if (p.appointment) redirect(`/appointments/${p.appointment.id}?paid=1`);

  const booking = bookingSchema.parse(p.booking);
  const start = new Date(booking.start);
  // The gateway's QR is SVG markup. Rendered as an <img> data URI, any script
  // inside it can't run, so a compromised gateway can't inject into our page.
  const qrSrc = p.qrSvg ? `data:image/svg+xml;base64,${Buffer.from(p.qrSvg).toString("base64")}` : null;

  return (
    <div className="mx-auto max-w-xl">
      <Link href={`/consultants/${p.consultant.slug}`} className="mb-6 inline-flex items-center gap-1 text-[13px] text-ink-2 hover:text-ink">
        <ChevronLeft className="size-3.5" /> {p.consultant.name}
      </Link>

      <Card className="mb-5 flex items-center gap-3 p-4">
        <Avatar name={p.consultant.name} src={p.consultant.avatarUrl} size={44} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{booking.topic}</p>
          <p className="text-[12.5px] text-ink-3">
            {booking.durationMinutes} min {booking.mode === "CHAT" ? "chat" : "call"} with {p.consultant.name} · {formatDateTime(start, actor.timezone)}
          </p>
        </div>
        <p className="font-semibold tabular">{formatMoney(p.amountMinor)}</p>
      </Card>

      <CheckoutPanel
        paymentId={p.id}
        initialStatus={p.status}
        amountMinor={p.amountMinor}
        payAmountMinor={p.payAmountMinor}
        upiRef={p.upiRef}
        upiLink={p.upiLink}
        qrSrc={qrSrc}
        expiresAt={p.expiresAt?.toISOString() ?? null}
        failureReason={p.failureReason}
        retryHref={`/consultants/${p.consultant.slug}`}
      />
    </div>
  );
}
