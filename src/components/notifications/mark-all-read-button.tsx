"use client";

import { useOptimistic, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { markNotificationsRead } from "@/modules/notifications/presentation/actions";

/** Settles instantly; the list behind it refreshes when the server confirms. */
export function MarkAllReadButton() {
  const [done, setDone] = useOptimistic(false);
  const [, start] = useTransition();
  return (
    <Button
      variant="secondary"
      size="sm"
      disabled={done}
      onClick={() =>
        start(async () => {
          setDone(true);
          await markNotificationsRead({});
        })
      }
    >
      {done ? "All caught up" : "Mark all read"}
    </Button>
  );
}
