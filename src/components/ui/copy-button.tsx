"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/cn";

/** Small inline button that copies a value and briefly shows a tick. */
export function CopyButton({ value, label, className }: { value: string; label: string; className?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      aria-label={`Copy ${label}`}
      title={`Copy ${label}`}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setDone(true);
          setTimeout(() => setDone(false), 1400);
        } catch {
          toast.error("Couldn't copy. Select the text instead.");
        }
      }}
      className={cn(
        "grid size-7 shrink-0 place-items-center rounded-full text-ink-3 transition-colors hover:bg-sunken hover:text-ink",
        done && "text-success",
        className,
      )}
    >
      {done ? <Check className="size-3.5 animate-pop-in" /> : <Copy className="size-3.5" />}
    </button>
  );
}
