"use client";

import { Check, Copy, Video } from "lucide-react";
import { useState } from "react";
import { buttonStyles } from "@/components/ui/button";
import { MEETING_PROVIDER_LABEL, type MeetingProvider } from "@/modules/appointments/domain/meeting-link";

export function MeetingLinkBlock({ provider, url }: { provider: MeetingProvider; url: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard blocked; the link is still visible to select */
    }
  };

  return (
    <div className="flex flex-col gap-3 rounded-[var(--radius-md)] border border-line bg-paper p-4 sm:flex-row sm:items-center">
      <div className="grid size-10 shrink-0 place-items-center rounded-full bg-success-soft text-success">
        <Video className="size-[18px]" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-medium">{MEETING_PROVIDER_LABEL[provider]}</p>
        <p className="truncate font-mono text-[12.5px] text-ink-2">{url.replace(/^https:\/\//, "")}</p>
      </div>
      <div className="flex gap-2">
        <button type="button" onClick={copy} className={buttonStyles({ variant: "secondary", size: "sm" })} aria-label="Copy meeting link">
          {copied ? <Check /> : <Copy />}
          {copied ? "Copied" : "Copy"}
        </button>
        <a href={url} target="_blank" rel="noreferrer" className={buttonStyles({ size: "sm" })}>
          Join
        </a>
      </div>
    </div>
  );
}
