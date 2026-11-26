import type { Metadata } from "next";
import Link from "next/link";
import { ContactBlock, LegalDoc } from "@/components/legal/legal-doc";
import { BUSINESS } from "@/config/business";

export const metadata: Metadata = { title: "Privacy policy" };

export default function PrivacyPage() {
  return (
    <LegalDoc
      title="Privacy policy"
      summary={`What ${BUSINESS.brand} collects, why, who can see it, how long we keep it, and how you can see, correct or delete it. Written to meet India's Digital Personal Data Protection Act, 2023.`}
    >
      <h2>Who is responsible</h2>
      <p>
        {BUSINESS.brand} is run by {BUSINESS.legalName} (&ldquo;we&rdquo;). We decide how your personal data is used and are responsible for it.
      </p>
      <ContactBlock />

      <h2>What we collect</h2>
      <h3>When you create an account</h3>
      <ul>
        <li>Your name, email address and a password. We store only a one-way hash of the password, never the password itself.</li>
        <li>Your phone number, only if you choose to give it. It&apos;s used solely to reach you about a session.</li>
        <li>Your timezone, read from your browser, so session times show in your local time.</li>
        <li>If you sign in with Google: the name and email address Google shares with us. We don&apos;t get your Google password or contacts.</li>
      </ul>
      <h3>When you book and attend sessions</h3>
      <ul>
        <li>The mentor, session type (chat or call), date, time and length you choose.</li>
        <li>The topic and any details you write for the mentor.</li>
        <li>Messages sent in the in-app chat for your session.</li>
      </ul>
      <h3>When you pay</h3>
      <ul>
        <li>The amount, our order number and the UPI reference for your payment.</li>
        <li>
          From the credit alert your payment generates in our bank account: the UTR (transaction number), the amount received, and the payer
          name and bank as the alert shows them.
        </li>
        <li>We never see your UPI PIN, bank account number or card details. You pay in your own UPI app.</li>
      </ul>
      <h3>Automatically</h3>
      <ul>
        <li>Strictly necessary cookies that keep you signed in and protect forms. See the <Link href="/legal/cookies">cookie policy</Link>.</li>
        <li>Basic server logs (such as IP address, time and page requested) kept briefly to keep the service secure and fix errors.</li>
      </ul>
      <p>
        <strong>We don&apos;t use</strong> advertising, analytics or tracking tools, and we don&apos;t collect your location, contacts or any data we
        don&apos;t need to run your sessions.
      </p>

      <h2>Why we use it</h2>
      <ul>
        <li>To create and secure your account and sign you in (on your consent when you sign up).</li>
        <li>To arrange, confirm, hold and follow up on the sessions you book.</li>
        <li>To take payment, confirm it with our bank and send refunds.</li>
        <li>To send you notifications and emails about your account and sessions. We don&apos;t send marketing emails.</li>
        <li>To prevent fraud and abuse, and to meet legal, tax and accounting duties.</li>
      </ul>

      <h2>Who can see it</h2>
      <ul>
        <li><strong>Your mentor</strong>: your name, the session&apos;s topic, details and time, and the session chat.</li>
        <li><strong>Our team</strong>: authorised staff who run bookings, payments and support. Staff actions are recorded in an audit log.</li>
        <li>
          <strong>Service providers</strong> who process data for us under contract: our database and file hosting provider (Supabase), Google (if
          you use Google sign-in, and for the email inbox that receives our bank&apos;s payment alerts), and our bank and the UPI network to move money.
        </li>
        <li><strong>Authorities</strong>, only when the law requires it.</li>
      </ul>
      <p>We don&apos;t sell or rent your personal data.</p>
      <p>
        What you share in sessions can be personal. Share only what you&apos;re comfortable with: mentors are independent people, not doctors,
        lawyers or therapists.
      </p>

      <h2>How long we keep it</h2>
      <ul>
        <li>Your account stays until you delete it.</li>
        <li>
          When you delete your account, we remove your name, email, phone and notifications and sign you out everywhere. Records of bookings and
          payments, and the session chats attached to them, are kept without your name for as long as tax and accounting law requires
          (generally up to 8 years), then deleted.
        </li>
        <li>Server logs are kept for a short period, then deleted.</li>
      </ul>

      <h2>Your rights</h2>
      <ul>
        <li><strong>Access and correction</strong>: ask us for a summary of your data or to fix anything that&apos;s wrong.</li>
        <li><strong>Erasure</strong>: delete your account any time from <Link href="/settings">Settings</Link>, or email us.</li>
        <li><strong>Withdraw consent</strong>: deleting your account withdraws it. Data already lawfully processed isn&apos;t affected.</li>
        <li><strong>Nominate</strong> someone to exercise these rights if you die or can&apos;t act.</li>
        <li>
          <strong>Complain</strong> to our grievance officer (details above). We acknowledge within 48 hours and aim to resolve within 15 days. If
          you&apos;re not satisfied, you can complain to the Data Protection Board of India.
        </li>
      </ul>

      <h2>Children</h2>
      <p>{BUSINESS.brand} is only for people aged 18 and over. We don&apos;t knowingly collect data from children; if we learn we have, we delete it.</p>

      <h2>Security</h2>
      <p>
        Connections are encrypted (HTTPS), passwords are hashed, access to data is limited by role, and staff actions are logged. No system is
        perfectly secure; if a breach affects you, we&apos;ll tell you and the Data Protection Board as the law requires.
      </p>

      <h2>Changes</h2>
      <p>If we change this policy in a meaningful way, we&apos;ll update the date above and tell you in the app before it takes effect.</p>
    </LegalDoc>
  );
}
