import type { Metadata } from "next";
import { ContactBlock, LegalDoc } from "@/components/legal/legal-doc";
import { BUSINESS } from "@/config/business";
import { BookingPolicy } from "@/modules/appointments/domain/policy";

export const metadata: Metadata = { title: "Refund policy" };

export default function RefundsPage() {
  const cutoffHours = BookingPolicy.clientCancelCutoffMinutes / 60;
  return (
    <LegalDoc
      title="Refund policy"
      summary="When you get your money back, how much, and how long it takes. Refunds always go back to the UPI account you paid from."
    >
      <h2>Full refunds</h2>
      <p>You get back everything you paid, including the identifying paise, when:</p>
      <ul>
        <li>the mentor or our team declines your request;</li>
        <li>you cancel a request before it&apos;s confirmed;</li>
        <li>you cancel a confirmed session at least {cutoffHours} hours before it starts;</li>
        <li>we cancel a session, or the mentor doesn&apos;t attend;</li>
        <li>you paid less than the price (the session isn&apos;t booked; we return what we received);</li>
        <li>we received your payment but couldn&apos;t book your session because of a problem on our side.</li>
      </ul>

      <h2>Late cancellations</h2>
      <p>
        Within {cutoffHours} hours of the start, confirmed sessions can&apos;t be cancelled in the app because the mentor has kept the time for
        you. Contact us: if something outside your control stopped you, we&apos;ll consider a refund or a free reschedule.
      </p>

      <h2>How refunds are paid</h2>
      <ul>
        <li>We send refunds by UPI to the account the payment came from, using the payment&apos;s UTR to find it.</li>
        <li>Refunds are sent within 5 working days of being approved. Your bank may take a little longer to show it.</li>
        <li>You&apos;ll get a notification when a refund is due. If you don&apos;t receive it, email us with your order number.</li>
      </ul>

      <h2>Questions</h2>
      <p>Write to {BUSINESS.supportEmail} with your order number (shown on the checkout page and in your session details).</p>
      <ContactBlock />
    </LegalDoc>
  );
}
