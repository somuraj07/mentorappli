"use client";

import { CheckCircle2, ChevronRight, Copy, Loader2, QrCode, XCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button, ButtonLink } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form-controls";
import { Alert, Card } from "@/components/ui/primitives";
import { useActionForm } from "@/components/ui/use-action-form";
import { cn } from "@/lib/cn";
import { formatMoney } from "@/lib/format";
import { detectPlatform, parseUpiLink, upiAppLinks, type Platform } from "@/modules/payments/domain/upi-apps";
import { submitUtr } from "@/modules/payments/presentation/actions";

type Status = "PENDING" | "PAID" | "UNDERPAID" | "EXPIRED" | "FAILED";

interface Props {
  paymentId: string;
  initialStatus: Status;
  amountMinor: number;
  payAmountMinor: number | null;
  upiRef: string | null;
  upiLink: string | null;
  qrSrc: string | null;
  expiresAt: string | null;
  failureReason: string | null;
  retryHref: string;
}

const POLL_MS = 4_000;

function useCountdown(until: string | null) {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    if (!until) return;
    const tick = () => setLeft(Math.max(0, Math.floor((Date.parse(until) - Date.now()) / 1000)));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [until]);
  return left;
}

/** Read after mount: the server can't know the device, and guessing would mismatch hydration. */
function usePlatform(): Platform | null {
  const [platform, setPlatform] = useState<Platform | null>(null);
  useEffect(() => setPlatform(detectPlatform(navigator.userAgent)), []);
  return platform;
}

type AppId = "gpay" | "phonepe" | "paytm" | "bhim" | "any";

/** Brand-coloured tile for each UPI app (simple marks, not the apps' official logos). */
function AppTile({ id, size = 40 }: { id: AppId; size?: number }) {
  const style = { width: size, height: size, borderRadius: Math.round(size * 0.28) };
  const text = { fontSize: Math.round(size * 0.42) };
  switch (id) {
    case "gpay":
      return (
        <span aria-hidden style={style} className="grid shrink-0 place-items-center border border-line bg-white">
          <svg viewBox="0 0 24 24" style={{ width: size * 0.56, height: size * 0.56 }}>
            <path d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3Z" fill="#4285F4" />
            <path d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22Z" fill="#34A853" />
            <path d="M6.4 14c-.2-.6-.3-1.3-.3-2s.1-1.4.3-2V7.4H3.1a10 10 0 0 0 0 9.2L6.4 14Z" fill="#FBBC05" />
            <path d="M12 6c1.5 0 2.8.5 3.8 1.5l2.9-2.9A10 10 0 0 0 3.1 7.4L6.4 10C7.2 7.7 9.4 6 12 6Z" fill="#EA4335" />
          </svg>
        </span>
      );
    case "phonepe":
      return (
        <span aria-hidden style={{ ...style, ...text }} className="grid shrink-0 place-items-center bg-[#5f259f] font-semibold leading-none text-white">
          पे
        </span>
      );
    case "paytm":
      return (
        <span aria-hidden style={style} className="grid shrink-0 place-items-center border border-line bg-white">
          <span style={{ fontSize: Math.round(size * 0.27) }} className="font-bold leading-none tracking-[-0.03em]">
            <span className="text-[#012a72]">pay</span>
            <span className="text-[#00baf2]">tm</span>
          </span>
        </span>
      );
    case "bhim":
      return (
        <span aria-hidden style={{ ...style, fontSize: Math.round(size * 0.26) }} className="grid shrink-0 place-items-center bg-[#ed752e] font-bold leading-none text-white">
          BHIM
        </span>
      );
    default:
      return (
        <span aria-hidden style={{ ...style, fontSize: Math.round(size * 0.28) }} className="grid shrink-0 place-items-center bg-accent-soft font-bold leading-none text-accent-strong">
          UPI
        </span>
      );
  }
}

const REDIRECT_MS = 1_800;

/**
 * Shows the UPI QR / app link and waits for the *backend* to confirm.
 * It only polls our own API; the server checks the gateway and decides.
 */
export function CheckoutPanel(props: Props) {
  const router = useRouter();
  const [status, setStatus] = useState<Status>(props.initialStatus);
  const [booked, setBooked] = useState<string | null>(null);
  const left = useCountdown(status === "PENDING" ? props.expiresAt : null);
  const platform = usePlatform();
  const [showQr, setShowQr] = useState(false);
  const upi = parseUpiLink(props.upiLink);
  const apps = upi && platform ? upiAppLinks(upi, platform) : [];
  const mobile = apps.length > 0;

  useEffect(() => {
    if (status !== "PENDING" && status !== "EXPIRED" && !(status === "PAID" && !booked)) return;
    let stop = false;
    const poll = async () => {
      try {
        const res = await fetch(`/api/payments/${props.paymentId}`, { cache: "no-store" });
        if (!res.ok || stop) return;
        const data = (await res.json()) as { status: Status; appointmentId: string | null };
        setStatus(data.status);
        if (data.status === "PAID" && data.appointmentId) {
          setBooked(data.appointmentId);
        }
      } catch {
        /* offline: try again next tick */
      }
    };
    poll();
    const t = setInterval(poll, status === "EXPIRED" ? POLL_MS * 4 : POLL_MS);
    // Coming back from the UPI app: check right away instead of waiting for the next tick.
    const onVisible = () => document.visibilityState === "visible" && poll();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stop = true;
      clearInterval(t);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [status, booked, props.paymentId, router]);

  // Paid and booked: let the success screen show, then go to the session.
  useEffect(() => {
    if (status !== "PAID" || !booked) return;
    toast.success("Payment successful");
    const t = setTimeout(() => router.replace(`/appointments/${booked}?paid=1`), REDIRECT_MS);
    return () => clearTimeout(t);
  }, [status, booked, router]);

  if (status === "PAID") {
    const paid = props.payAmountMinor ?? props.amountMinor;
    return (
      <Card className="flex flex-col items-center gap-3 px-6 py-10 text-center" role="status" aria-live="polite">
        <span className="grid size-16 place-items-center rounded-full bg-success-soft animate-pop-in">
          <CheckCircle2 className="size-9 text-success" />
        </span>
        <p className="mt-2 font-heading text-[22px] font-semibold tracking-[-0.01em]">Payment successful</p>
        <p className="font-heading text-[28px] font-semibold tabular">{formatMoney(paid)}</p>
        <p className="max-w-xs text-[14px] text-ink-2">Your request has been sent to your mentor. We&apos;ll confirm your time shortly.</p>
        <p className="mt-2 flex items-center gap-2 text-[13px] text-ink-3">
          <Loader2 className="size-4 animate-spin" /> {booked ? "Taking you to your session…" : "Finishing your booking…"}
        </p>
        {booked ? (
          <ButtonLink href={`/appointments/${booked}?paid=1`} variant="secondary" size="sm" className="mt-1">
            Go now
          </ButtonLink>
        ) : null}
      </Card>
    );
  }

  if (status === "UNDERPAID") {
    return (
      <Alert tone="danger" title="The amount received was less than the price">
        Nothing was booked. We&apos;ve flagged a refund of what you paid; our team will send it back to your UPI account.
      </Alert>
    );
  }

  if (status === "FAILED") {
    return (
      <div className="flex flex-col gap-4">
        <Alert tone="danger" title="We couldn't start this payment">
          {props.failureReason && props.failureReason.length < 160 ? props.failureReason : "The payment service didn't respond."} No money was taken.
        </Alert>
        <ButtonLink href={props.retryHref} size="lg">
          Try again
        </ButtonLink>
      </div>
    );
  }

  const exact = props.payAmountMinor ?? props.amountMinor;
  const expired = status === "EXPIRED" || left === 0;

  return (
    <div className="flex flex-col gap-5">
      <Card className="flex flex-col items-center gap-4 p-6 text-center">
        {expired ? (
          <>
            <XCircle className="size-10 text-ink-3" />
            <p className="text-[17px] font-semibold">This QR has expired</p>
            <p className="max-w-sm text-sm text-ink-2">
              If you already paid, it can take a few minutes to confirm. Keep this page open, or enter your UTR below.
            </p>
            <ButtonLink href={props.retryHref} variant="secondary">
              Start a new payment
            </ButtonLink>
          </>
        ) : (
          <>
            <p className="text-[13px] text-ink-3">Pay exactly</p>
            <p className="-mt-3 text-[32px] font-semibold tabular tracking-[-0.02em]">{formatMoney(exact)}</p>
            {exact !== props.amountMinor ? (
              <p className="-mt-3 max-w-xs text-[12.5px] text-ink-3">
                The extra {exact - props.amountMinor} paise identify your payment. Please don&apos;t round it.
              </p>
            ) : null}

            {mobile ? (
              <div className="flex w-full flex-col gap-2">
                <p className="text-left text-[14px] font-semibold text-ink">Pay with</p>
                <ul className="grid grid-cols-2 gap-2.5">
                  {apps.map((app) => (
                    <li key={app.id} className={cn(app.id === "any" && "col-span-2")}>
                      <a
                        href={app.href}
                        className="flex h-16 items-center gap-3 rounded-[14px] border border-line bg-surface px-3 text-left text-[14px] font-medium shadow-[var(--shadow-card)] transition-colors hover:border-accent/40 active:bg-sunken"
                      >
                        <AppTile id={app.id} size={40} />
                        <span className="min-w-0 flex-1 truncate">{app.id === "any" ? "Other UPI app" : app.label}</span>
                        <ChevronRight className="size-4 text-ink-3" />
                      </a>
                    </li>
                  ))}
                </ul>
                <p className="text-left text-[12px] text-ink-3">Your app opens with the amount and reference filled in. Just enter your UPI PIN, then come back here.</p>
              </div>
            ) : null}

            {props.qrSrc && (!mobile || showQr) ? (
              // eslint-disable-next-line @next/next/no-img-element -- data URI from the gateway, not an optimisable asset
              <img src={props.qrSrc} alt="UPI QR code" width={220} height={220} className="rounded-[var(--radius-md)] border border-line bg-white p-2" />
            ) : null}
            {props.qrSrc && mobile && !showQr ? (
              <button type="button" onClick={() => setShowQr(true)} className="inline-flex items-center gap-1.5 text-[13px] text-ink-2 hover:text-ink">
                <QrCode className="size-4" /> Paying from another phone? Show QR
              </button>
            ) : null}

            {!mobile ? (
              <div className="flex flex-col items-center gap-2.5">
                <p className="text-[13px] text-ink-2">Scan with your phone using any UPI app</p>
                <ul className="flex items-center gap-3" aria-label="Works with Google Pay, PhonePe, Paytm and BHIM">
                  {(["gpay", "phonepe", "paytm", "bhim"] as const).map((id) => (
                    <li key={id}>
                      <AppTile id={id} size={36} />
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            {props.upiRef ? (
              <button
                type="button"
                className="inline-flex items-center gap-1.5 text-[12.5px] text-ink-2 hover:text-ink"
                onClick={() => navigator.clipboard.writeText(props.upiRef!).then(() => toast.success("Reference copied"))}
              >
                Reference <span className="font-mono">{props.upiRef}</span> <Copy className="size-3.5" />
              </button>
            ) : null}

            <p className="flex items-center gap-2 text-sm text-ink-2" aria-live="polite">
              <Loader2 className="size-4 animate-spin" /> Waiting for your bank to confirm
              {left !== null ? <span className="tabular text-ink-3">· {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</span> : null}
            </p>
          </>
        )}
      </Card>

      <UtrForm paymentId={props.paymentId} onPaid={() => setStatus("PAID")} />
    </div>
  );
}

function UtrForm({ paymentId, onPaid }: { paymentId: string; onPaid: () => void }) {
  const [open, setOpen] = useState(false);
  const { onSubmit, pending, fieldError } = useActionForm(submitUtr, {
    onSuccess: (data) => {
      if (data.status === "PAID") onPaid();
    },
  });

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="text-[13px] text-ink-2 underline underline-offset-2 hover:text-ink">
        Paid but not confirmed after a few minutes? Enter your UTR
      </button>
    );
  }

  return (
    <Card className="p-5">
      <form onSubmit={onSubmit} className="flex flex-col gap-3" noValidate>
        <input type="hidden" name="paymentId" value={paymentId} />
        <Field label="UTR / UPI reference number" hint="12 digits, in your UPI app's transaction details." error={fieldError("utr")}>
          {(p) => <Input {...p} name="utr" inputMode="numeric" pattern="\d{12}" maxLength={12} autoComplete="off" className="font-mono" required />}
        </Field>
        <Button type="submit" disabled={pending}>
          {pending ? "Checking…" : "Check payment"}
        </Button>
      </form>
    </Card>
  );
}
