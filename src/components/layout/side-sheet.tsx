"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { ReactNode } from "react";

/**
 * A panel that slides in from the right edge over a dimmed page. Used on
 * phones for the account and notification menus. Esc, the X, or tapping the
 * backdrop closes it; focus is trapped while open.
 */
export function SideSheet({
  trigger,
  title,
  open,
  onOpenChange,
  children,
}: {
  trigger: ReactNode;
  title: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: ReactNode;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[#0e2615]/45 backdrop-blur-[2px] data-[state=closed]:animate-[sheet-fade-out_200ms_ease-in] data-[state=open]:animate-[sheet-fade-in_220ms_ease-out]" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-y-0 right-0 z-50 flex h-dvh w-[min(360px,88vw)] flex-col overflow-hidden rounded-l-[28px] bg-surface shadow-[-24px_0_60px_-20px_rgb(15_40_20/0.5)] outline-none data-[state=closed]:animate-[sheet-out_220ms_cubic-bezier(0.4,0,1,1)] data-[state=open]:animate-[sheet-in_320ms_cubic-bezier(0.2,0,0,1)]"
        >
          <Dialog.Title className="sr-only">{title}</Dialog.Title>
          {children}
          <Dialog.Close
            aria-label="Close"
            className="absolute right-3 top-[max(12px,env(safe-area-inset-top))] z-10 grid size-9 place-items-center rounded-full bg-black/15 text-white backdrop-blur transition-colors hover:bg-black/25"
          >
            <X className="size-4" />
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export const SheetClose = Dialog.Close;
