import type { Metadata } from "next";
import Link from "next/link";
import { ContactBlock, LegalDoc } from "@/components/legal/legal-doc";
import { BUSINESS } from "@/config/business";
import { BookingPolicy } from "@/modules/appointments/domain/policy";

export const metadata: Metadata = { title: "Terms of service" };

export default function TermsPage() {
  const cutoffHours = BookingPolicy.clientCancelCutoffMinutes / 60;
  return (
    <LegalDoc
      title="Terms of service"
      summary={`The agreement between you and ${BUSINESS.legalName} when you use ${BUSINESS.brand}. By creating an account you agree to these terms and our privacy policy.`}
    >
      <h2>What {BUSINESS.brand} is</h2>
      <p>
        {BUSINESS.brand} lets you book private, one-to-one chat or call sessions with independent mentors, and pay for them by UPI. Mentors share
        their own experience and views.
      </p>
      <p>
        <strong>It is not medical, psychological, legal or financial advice, and it is not an emergency service.</strong> If you are in crisis or
        thinking about harming yourself, call Tele-MANAS on 14416 (free, 24×7) or emergency services on 112.
      </p>

      <h2>Your account</h2>
      <ul>
        <li>You must be at least 18 years old.</li>
        <li>Give accurate details, keep your password private, and use one account.</li>
        <li>You&apos;re responsible for activity on your account. Tell us at once if you think someone else has used it.</li>
      </ul>

      <h2>Booking and paying</h2>
      <ul>
        <li>Each mentor&apos;s per-minute chat and call price is shown before you book. The session price is that rate times the length you choose.</li>
        <li>
          You pay by UPI. To identify your payment, the amount to pay is the session price plus between ₹0.01 and ₹0.99, shown exactly before you
          pay. There are no other fees.
        </li>
        <li>Your request goes to the mentor only after our system has confirmed the payment with our bank.</li>
        <li>The mentor or our team then confirms a time, may propose a different one, or declines. A declined request is refunded in full.</li>
      </ul>

      <h2>Cancelling</h2>
      <ul>
        <li>You can cancel a request before it&apos;s confirmed, or a confirmed session up to {cutoffHours} hours before it starts, from your sessions page.</li>
        <li>Refunds follow our <Link href="/legal/refunds">refund policy</Link>.</li>
      </ul>

      <h2>How to behave</h2>
      <p>You and mentors must not:</p>
      <ul>
        <li>harass, threaten, abuse or discriminate against anyone;</li>
        <li>ask for or offer payment outside {BUSINESS.brand} for sessions booked here;</li>
        <li>record a call or share a chat without the other person&apos;s consent;</li>
        <li>use the service for anything illegal, or to plan harm to anyone.</li>
      </ul>
      <p>We may suspend or close accounts that break these rules, and refund any unused sessions where fair.</p>

      <h2>Mentors</h2>
      <p>
        Mentors are independent and responsible for what they say. We set up each profile with the mentor and publish prices and hours they agree
        to, but we don&apos;t guarantee any particular outcome from a session. Mentor photos and profile text are published with the mentor&apos;s
        permission.
      </p>

      <h2>Our liability</h2>
      <p>
        We work to keep {BUSINESS.brand} available and accurate but can&apos;t promise it will always be uninterrupted. To the extent the law allows,
        our total liability for any session is limited to the amount you paid for it. Nothing in these terms limits your rights under the Consumer
        Protection Act, 2019 or other laws that can&apos;t be excluded.
      </p>

      <h2>Ending the agreement</h2>
      <p>
        You can stop using {BUSINESS.brand} and delete your account at any time from <Link href="/settings">Settings</Link>. We may end it if you
        break these terms.
      </p>

      <h2>Law and disputes</h2>
      <p>
        These terms are governed by the laws of India. Please contact our grievance officer first; we&apos;ll try to resolve things quickly. Courts
        in {BUSINESS.jurisdiction} have jurisdiction, without affecting your right to approach a consumer commission.
      </p>
      <ContactBlock />
    </LegalDoc>
  );
}
