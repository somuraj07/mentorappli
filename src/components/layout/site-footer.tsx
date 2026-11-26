import Link from "next/link";
import { BUSINESS } from "@/config/business";
import { Brand } from "./brand";

const LINKS = [
  { href: "/legal/privacy", label: "Privacy" },
  { href: "/legal/terms", label: "Terms" },
  { href: "/legal/refunds", label: "Refunds" },
  { href: "/legal/cookies", label: "Cookies" },
];

/** Business details and policy links, as Indian e-commerce rules require on customer-facing pages. */
export function SiteFooter({ width = "max-w-6xl", className = "" }: { width?: string; className?: string }) {
  const placeholder = (v: string) => v.startsWith("TODO:");
  return (
    <footer className={`border-t border-line bg-surface ${className}`}>
      <div className={`mx-auto flex flex-col gap-6 px-4 py-8 text-[13px] text-ink-2 sm:px-6 md:flex-row md:items-start md:justify-between ${width}`}>
        <div className="flex flex-col gap-2">
          <Brand />
          <address className="not-italic leading-relaxed text-ink-3">
            {placeholder(BUSINESS.legalName) ? null : <span className="block text-ink-2">{BUSINESS.legalName}</span>}
            {placeholder(BUSINESS.address) ? null : <span className="block">{BUSINESS.address}</span>}
            {placeholder(BUSINESS.supportEmail) ? null : (
              <a href={`mailto:${BUSINESS.supportEmail}`} className="block hover:text-ink">
                {BUSINESS.supportEmail}
              </a>
            )}
            {BUSINESS.gstin ? <span className="block">GSTIN {BUSINESS.gstin}</span> : null}
          </address>
        </div>
        <nav aria-label="Legal" className="flex flex-wrap gap-x-5 gap-y-2">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="hover:text-ink hover:underline">
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
