"use client";

import { House, LayoutGrid, Lightbulb, MessagesSquare, UsersRound } from "lucide-react";
import { NotchTabBar, type NotchItem } from "./notch-tab-bar";
import { useScrollSpy } from "./pill-nav";

const SECTIONS = ["top", "topics", "mentors", "how"] as const;

/** Phone bar for the landing page. The last tab leaves the page, so it never takes the notch. */
export function MarketingTabBar({ talkHref }: { talkHref: string }) {
  const current = useScrollSpy(SECTIONS);
  const items: NotchItem[] = [
    { key: "top", href: "#top", label: "Home", icon: House },
    { key: "topics", href: "#topics", label: "Topics", icon: LayoutGrid },
    { key: "mentors", href: "#mentors", label: "Mentors", icon: UsersRound },
    { key: "how", href: "#how", label: "How", icon: Lightbulb },
    { key: "talk", href: talkHref, label: "Let's talk", icon: MessagesSquare },
  ];
  return <NotchTabBar items={items} activeKey={current} />;
}
