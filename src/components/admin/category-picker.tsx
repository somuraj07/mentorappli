"use client";

import { Check } from "lucide-react";
import { useState } from "react";
import { Input } from "@/components/ui/form-controls";
import { cn } from "@/lib/cn";
import { MENTORSHIP_CATEGORIES } from "@/modules/consultants/domain/consultant";

const preset = MENTORSHIP_CATEGORIES as readonly string[];

/** Toggle the standard categories, plus free-text extra tags. Submits one comma-separated `name` field. */
export function CategoryPicker({ name, initial, error }: { name: string; initial: string[]; error?: string }) {
  const [selected, setSelected] = useState<string[]>(initial.filter((t) => preset.includes(t)));
  const [extra, setExtra] = useState(initial.filter((t) => !preset.includes(t)).join(", "));

  const value = [...selected, ...extra.split(",").map((s) => s.trim()).filter(Boolean)].join(", ");
  const toggle = (c: string) => setSelected((s) => (s.includes(c) ? s.filter((x) => x !== c) : [...s, c]));

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 text-[13px] font-medium">Helps with</legend>
      <input type="hidden" name={name} value={value} />
      <div className="flex flex-wrap gap-1.5">
        {preset.map((c) => {
          const on = selected.includes(c);
          return (
            <button
              key={c}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(c)}
              className={cn(
                "inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-[12.5px] transition-colors",
                on ? "border-transparent bg-accent text-on-accent" : "border-line-strong bg-surface text-ink-2 hover:text-ink",
              )}
            >
              {on ? <Check className="size-3.5" /> : null}
              {c}
            </button>
          );
        })}
      </div>
      <Input value={extra} onChange={(e) => setExtra(e.target.value)} placeholder="Other topics, comma separated (optional)" aria-label="Other topics" />
      {error ? <p className="text-[12.5px] text-danger">{error}</p> : null}
    </fieldset>
  );
}
