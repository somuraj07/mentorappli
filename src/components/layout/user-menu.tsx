"use client";

import * as Menu from "@radix-ui/react-dropdown-menu";
import { ChevronDown, LogOut } from "lucide-react";
import Link from "next/link";
import { logout } from "@/modules/identity/presentation/actions";
import { Avatar } from "@/components/ui/primitives";

interface Props {
  name: string;
  email: string;
  links?: { href: string; label: string }[];
}

export function UserMenu({ name, email, links = [] }: Props) {
  return (
    <Menu.Root>
      <Menu.Trigger className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2 text-sm text-ink-2 transition-colors hover:bg-sunken data-[state=open]:bg-sunken">
        <Avatar name={name} size={28} />
        <span className="hidden max-w-32 truncate font-medium text-ink sm:inline">{name.split(" ")[0]}</span>
        <ChevronDown className="size-3.5" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content
          align="end"
          sideOffset={6}
          className="z-50 w-60 rounded-[var(--radius-lg)] border border-line bg-surface p-1 shadow-[var(--shadow-pop)] data-[state=open]:animate-pop-in"
        >
          <div className="px-2.5 py-2">
            <p className="truncate text-sm font-medium">{name}</p>
            <p className="truncate text-[12.5px] text-ink-3">{email}</p>
          </div>
          {links.length ? <Menu.Separator className="my-1 h-px bg-line" /> : null}
          {links.map((l) => (
            <Menu.Item key={l.href} asChild>
              <Link
                href={l.href}
                className="flex h-8 items-center rounded-[var(--radius-sm)] px-2.5 text-[13px] text-ink-2 outline-none data-[highlighted]:bg-sunken data-[highlighted]:text-ink"
              >
                {l.label}
              </Link>
            </Menu.Item>
          ))}
          <Menu.Separator className="my-1 h-px bg-line" />
          <form action={logout}>
            {/* Not a menu item: the item closes and unmounts this form on
                pointerdown, which cancels the submit before it is sent. */}
            <button
              type="submit"
              className="flex h-8 w-full items-center gap-2 rounded-[var(--radius-sm)] px-2.5 text-[13px] text-ink-2 outline-none hover:bg-sunken hover:text-ink"
            >
              <LogOut className="size-3.5" />
              Sign out
            </button>
          </form>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
