import { AlertTriangle } from "lucide-react";
import Link from "next/link";
import { BUSINESS, hasPlaceholders } from "@/config/business";

/** Shared frame and readable typography for policy pages. */
export function LegalDoc({ title, summary, children }: { title: string; summary: string; children: React.ReactNode }) {
  return (
    <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      {hasPlaceholders() ? (
        <div role="note" className="mb-8 flex gap-3 rounded-[var(--radius-md)] border border-warning/30 bg-warning-soft px-4 py-3 text-[13.5px] text-ink">
          <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0 text-warning" />
          <p>
            Draft: business details are still placeholders. Fill in <code className="font-mono">src/config/business.ts</code> and have a
            lawyer review this page before launch.
          </p>
        </div>
      ) : null}
      <p className="text-[13px] text-ink-3">Last updated {BUSINESS.policyUpdated}</p>
      <h1 className="mt-2 font-heading text-[30px] font-semibold leading-tight tracking-[-0.02em] sm:text-[36px]">{title}</h1>
      <p className="mt-4 text-[16px] leading-relaxed text-ink-2">{summary}</p>
      <div className="legal-prose mt-10">{children}</div>
      <nav aria-label="Other policies" className="mt-14 flex flex-wrap gap-x-5 gap-y-2 border-t border-line pt-6 text-[14px]">
        <Link href="/legal/privacy" className="text-accent-strong hover:underline">Privacy policy</Link>
        <Link href="/legal/terms" className="text-accent-strong hover:underline">Terms of service</Link>
        <Link href="/legal/refunds" className="text-accent-strong hover:underline">Refund policy</Link>
        <Link href="/legal/cookies" className="text-accent-strong hover:underline">Cookie policy</Link>
      </nav>
    </article>
  );
}

export function ContactBlock() {
  return (
    <ul>
      <li>
        <strong>{BUSINESS.legalName}</strong>, {BUSINESS.address}
      </li>
      <li>
        Email: <a href={`mailto:${BUSINESS.supportEmail}`}>{BUSINESS.supportEmail}</a> · Phone: {BUSINESS.phone}
      </li>
      <li>
        Grievance officer: {BUSINESS.grievanceOfficer.name}, <a href={`mailto:${BUSINESS.grievanceOfficer.email}`}>{BUSINESS.grievanceOfficer.email}</a>
      </li>
    </ul>
  );
}
