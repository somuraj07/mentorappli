import Link from "next/link";
import { cn } from "@/lib/cn";

/** Leaf mark: two leaves from one stem, drawn to sit at text height. */
export function LeafMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cn("size-7", className)} fill="currentColor">
      <path d="M15 29c-.4-6.2.6-11.3 3.4-15.4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M15.6 20.6C9.3 21.4 4.4 17.8 3 9.8c6.9-1 11.9 2.6 12.6 10.8Z" opacity="0.9" />
      <path d="M17.4 15.6c-.6-6.6 2.8-11.3 11.2-12.6.9 8-2.9 12.6-11.2 12.6Z" />
    </svg>
  );
}

/** Wordmark with a leaf. `suffix` names the workspace (Admin) as a quiet label. */
export function Brand({ href = "/", className, suffix }: { href?: string; className?: string; suffix?: string }) {
  return (
    <Link href={href} className={cn("inline-flex items-center gap-2 text-ink", className)}>
      <LeafMark className="text-accent [.text-white_&]:text-white" />
      <span className="font-display text-[21px] font-semibold leading-none !tracking-[0.16em] uppercase">Shaakyia</span>
      {suffix ? (
        <span className="rounded-full bg-accent-soft px-2 py-1 text-[11px] font-semibold leading-none text-accent-strong">
          {suffix}
        </span>
      ) : null}
    </Link>
  );
}
