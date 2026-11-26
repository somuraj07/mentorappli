"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

/** Shared body for route-level error.tsx boundaries. */
export function ErrorView({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto max-w-md py-24 text-center">
      <h2 className="font-serif text-[32px] leading-none">Something went wrong</h2>
      <p className="mt-3 text-sm text-ink-2">
        We couldn&apos;t load this page. It&apos;s been logged; trying again usually helps.
      </p>
      {error.digest ? <p className="mt-2 font-mono text-[12px] text-ink-3">Reference {error.digest}</p> : null}
      <Button variant="secondary" className="mt-6" onClick={reset}>
        Try again
      </Button>
    </div>
  );
}
