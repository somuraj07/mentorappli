"use client";

import { Power } from "lucide-react";
import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { setMyListing } from "@/modules/consultants/presentation/actions";

/**
 * The mentor's own "go live" switch. Flips instantly (optimistic); if the
 * server refuses (e.g. no working hours yet) it flips back and says why.
 */
export function ListingToggle({ listed, size = "md" }: { listed: boolean; size?: "md" | "lg" }) {
  const [shown, setShown] = useOptimistic(listed);
  const [, start] = useTransition();
  return (
    <Button
      size={size}
      variant={shown ? "secondary" : "primary"}
      aria-pressed={shown}
      onClick={() =>
        start(async () => {
          const next = !shown;
          setShown(next);
          const res = await setMyListing({ listed: next });
          if (res.ok) toast.success(res.message ?? "Saved");
          else toast.error(res.error.message);
        })
      }
    >
      <Power /> {shown ? "Pause profile" : "Activate profile"}
    </Button>
  );
}
