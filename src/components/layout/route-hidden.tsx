"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Wraps content that some routes don't want below a breakpoint (e.g. the footer
 * on /book, whose phone layout ends in a slide-to-pay bar).
 */
export function RouteHidden({ paths, children, hiddenClass = "max-lg:hidden" }: { paths: string[]; children: ReactNode; hiddenClass?: string }) {
  const pathname = usePathname();
  const hide = paths.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  return <div className={cn(hide && hiddenClass)}>{children}</div>;
}
