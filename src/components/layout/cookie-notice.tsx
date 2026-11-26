"use client";

import { Cookie, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

const KEY = "shaakyia-cookie-notice";

/**
 * Informational notice, not a consent wall: every cookie we set is strictly
 * necessary, so there is nothing to opt in to and no pre-ticked trap. The
 * dismissal is kept in localStorage (not a cookie) and never leaves the device.
 * If optional cookies are ever added, this must become a real accept/reject choice.
 */
export function CookieNotice() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    try {
      setOpen(localStorage.getItem(KEY) !== "dismissed");
    } catch {
      /* storage blocked: don't nag */
    }
  }, []);
  if (!open) return null;

  const dismiss = () => {
    try {
      localStorage.setItem(KEY, "dismissed");
    } catch {
      /* ignore */
    }
    setOpen(false);
  };

  return (
    <div
      role="region"
      aria-label="Cookie notice"
      className="fixed inset-x-3 bottom-[calc(92px+env(safe-area-inset-bottom))] z-50 mx-auto flex max-w-xl items-start gap-3 rounded-[var(--radius-lg)] border border-line bg-surface p-4 text-[13.5px] text-ink-2 shadow-[var(--shadow-pop)] md:bottom-4 md:left-4 md:right-auto md:mx-0"
    >
      <Cookie aria-hidden className="mt-0.5 size-4 shrink-0 text-ink-3" />
      <p className="flex-1 leading-relaxed">
        We only use cookies that keep you signed in and secure. No ads or tracking.{" "}
        <Link href="/legal/cookies" className="font-medium text-accent-strong underline underline-offset-2">
          Cookie policy
        </Link>
      </p>
      <button
        type="button"
        onClick={dismiss}
        className="-m-1 grid size-8 shrink-0 place-items-center rounded-full text-ink-3 hover:bg-sunken hover:text-ink"
        aria-label="Dismiss cookie notice"
      >
        <X className="size-4" />
      </button>
    </div>
  );
}
