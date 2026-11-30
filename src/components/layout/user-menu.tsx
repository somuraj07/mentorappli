"use client";

import * as Menu from "@radix-ui/react-dropdown-menu";
import { Bell, CalendarCheck, ChevronDown, ChevronRight, LogOut, Settings, UserRound, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { forwardRef, type ComponentProps, type ElementType } from "react";
import { logout } from "@/modules/identity/presentation/actions";
import { Avatar } from "@/components/ui/primitives";
import { cn } from "@/lib/cn";
import { SheetClose, SideSheet } from "./side-sheet";
import { useIsMobile } from "./use-media-query";

type LinkIcon = "profile" | "sessions" | "notifications" | "settings";

interface Props {
  name: string;
  email: string;
  links?: { href: string; label: string; icon?: LinkIcon }[];
  /** Profile completeness 0–100; shows a nudge when below 100. Omit to hide. */
  completion?: number;
  profileHref?: string;
  /** Profile photo; initials when absent. */
  avatarUrl?: string | null;
}

const ICONS: Record<LinkIcon, LucideIcon> = {
  profile: UserRound,
  sessions: CalendarCheck,
  notifications: Bell,
  settings: Settings,
};

const Trigger = forwardRef<HTMLButtonElement, ComponentProps<"button"> & { name: string; avatarUrl?: string | null }>(({ name, avatarUrl, className, ...props }, ref) => (
  <button
    ref={ref}
    type="button"
    aria-label="Account menu"
    className={cn(
      "flex items-center gap-1.5 rounded-full border border-transparent py-0.5 pl-0.5 pr-1.5 text-sm text-ink-2 transition-colors hover:border-line hover:bg-surface data-[state=open]:border-gold/40 data-[state=open]:bg-surface sm:pr-2",
      className,
    )}
    {...props}
  >
    <span className="rounded-full p-[2px] ring-1 ring-gold/60">
      <Avatar name={name} src={avatarUrl} size={30} />
    </span>
    <span className="hidden max-w-32 truncate font-medium text-ink sm:inline">{name.split(" ")[0]}</span>
    <ChevronDown className="size-3.5 text-ink-3" />
  </button>
));
Trigger.displayName = "AccountTrigger";

/**
 * The menu body, shared by the phone sheet and the desktop dropdown. `Item`
 * wraps each link so selecting it closes whichever container holds it.
 */
function AccountPanel({ name, email, links = [], completion, profileHref, avatarUrl, Item, sheet }: Props & { Item: ElementType; sheet?: boolean }) {
  return (
    <>
      <div className={cn("bg-banner relative isolate overflow-hidden px-4 pb-4 text-white", sheet ? "pt-[max(20px,env(safe-area-inset-top))]" : "pt-4")}>
        <span aria-hidden className="grain absolute inset-0 -z-10" />
        <span aria-hidden className="absolute -right-10 -top-10 -z-10 size-36 rounded-full border border-white/10" />
        <span aria-hidden className="absolute -right-2 -top-2 -z-10 size-20 rounded-full border border-white/10" />
        <div className={cn("flex items-center gap-3", sheet && "flex-col items-start gap-3 pt-6")}>
          <span className="rounded-full p-[2px] ring-2 ring-gold-light/70">
            <Avatar name={name} src={avatarUrl} size={sheet ? 60 : 44} className="!bg-[#fbfaf6] !text-[#173a20]" />
          </span>
          <div className="min-w-0">
            <p className={cn("truncate font-display font-medium leading-tight", sheet ? "text-[22px]" : "text-[17px]")}>{name}</p>
            <p className="truncate text-[12px] text-white/70">{email}</p>
          </div>
        </div>
        {completion !== undefined && completion < 100 && profileHref ? (
          <Item asChild>
            <Link href={profileHref} className="mt-3 block rounded-[12px] bg-white/10 p-2.5 outline-none data-[highlighted]:bg-white/15 hover:bg-white/15">
              <span className="flex items-center justify-between text-[12px]">
                <span className="font-medium">Profile {completion}% complete</span>
                <span className="inline-flex items-center gap-0.5 text-gold-light">
                  Finish <ChevronRight className="size-3.5" />
                </span>
              </span>
              <span className="mt-1.5 block h-1 overflow-hidden rounded-full bg-white/15">
                <span className="block h-full rounded-full bg-[linear-gradient(90deg,#c3a165,#e8d3a6)]" style={{ width: `${completion}%` }} />
              </span>
            </Link>
          </Item>
        ) : null}
      </div>

      {links.length ? (
        <div className={cn("p-1.5", sheet && "flex-1 overflow-y-auto p-2")}>
          {links.map((l) => {
            const Icon = l.icon ? ICONS[l.icon] : ChevronRight;
            return (
              <Item key={l.href} asChild>
                <Link
                  href={l.href}
                  className={cn(
                    "flex items-center gap-3 rounded-[12px] px-2.5 text-ink outline-none transition-colors hover:bg-sunken data-[highlighted]:bg-sunken",
                    sheet ? "h-14 text-[15px]" : "h-11 text-[14px]",
                  )}
                >
                  <span className={cn("grid place-items-center rounded-[10px] bg-sunken text-accent-strong", sheet ? "size-10" : "size-8")}>
                    <Icon className="size-4" />
                  </span>
                  <span className="flex-1">{l.label}</span>
                  <ChevronRight className="size-4 text-ink-3" />
                </Link>
              </Item>
            );
          })}
        </div>
      ) : null}

      <div className={cn("border-t border-line p-1.5", sheet && "p-2 pb-[max(12px,env(safe-area-inset-bottom))]")}>
        <form action={logout}>
          {/* Not a menu item: the item closes and unmounts this form on
              pointerdown, which cancels the submit before it is sent. */}
          <button
            type="submit"
            className={cn(
              "flex w-full items-center gap-3 rounded-[12px] px-2.5 font-medium text-danger outline-none transition-colors hover:bg-danger-soft focus-visible:bg-danger-soft",
              sheet ? "h-14 text-[15px]" : "h-11 text-[14px]",
            )}
          >
            <span className={cn("grid place-items-center rounded-[10px] bg-danger-soft", sheet ? "size-10" : "size-8")}>
              <LogOut className="size-4" />
            </span>
            Sign out
          </button>
        </form>
      </div>
    </>
  );
}

/** Account menu: a right-hand sheet on phones, a dropdown from md up. */
export function UserMenu(props: Props) {
  const mobile = useIsMobile();

  if (mobile) {
    return (
      <SideSheet title="Account" trigger={<Trigger name={props.name} avatarUrl={props.avatarUrl} />}>
        <AccountPanel {...props} Item={SheetClose as ElementType} sheet />
      </SideSheet>
    );
  }

  return (
    <Menu.Root>
      <Menu.Trigger asChild>
        <Trigger name={props.name} avatarUrl={props.avatarUrl} />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content
          align="end"
          sideOffset={8}
          collisionPadding={8}
          className="z-50 w-[300px] overflow-hidden rounded-[22px] border border-line bg-surface shadow-[0_24px_60px_-20px_rgb(15_40_20/0.45)] data-[state=open]:animate-pop-in"
        >
          <AccountPanel {...props} Item={Menu.Item as ElementType} />
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}

