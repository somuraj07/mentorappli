"use client";

import { usePathname } from "next/navigation";

/**
 * Re-mounts on every admin navigation, so each page fades up into place.
 * The chat room is skipped: on phones it is a full-screen fixed panel, and an
 * animating ancestor would briefly re-anchor it and let the header paint over it.
 */
export default function AdminTemplate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (/^\/admin\/chats\/[^/]+/.test(pathname)) return <>{children}</>;
  return <div className="animate-page-in">{children}</div>;
}
