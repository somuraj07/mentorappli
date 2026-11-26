import Link from "next/link";
import { cn } from "@/lib/cn";

/** Wordmark with a square full stop. `suffix` names the workspace (Admin, Mentor) as a quiet label. */
export function Brand({ href = "/", className, suffix }: { href?: string; className?: string; suffix?: string }) {
  return (
    <Link href={href} className={cn("inline-flex items-center gap-2.5 text-ink", className)}>
      <span className="font-heading text-[19px] font-semibold leading-none tracking-[-0.02em]">
        Shaakyia
        <span aria-hidden className="ml-0.5 inline-block size-[5px] bg-accent" />
      </span>
      {suffix ? (
        <span className="rounded-md border border-line-strong px-1.5 py-1 text-[11px] font-medium leading-none text-ink-2">
          {suffix}
        </span>
      ) : null}
    </Link>
  );
}
