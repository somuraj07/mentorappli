import type { Metadata } from "next";
import { CalendarDays, Mail, Phone, Search, UserRoundSearch, Users } from "lucide-react";
import { ResetPasswordDialog, SuspendToggle } from "@/components/admin/client-controls";
import { Input } from "@/components/ui/form-controls";
import { Pagination } from "@/components/ui/pagination";
import { Avatar, Badge, Card, EmptyState, PageHeader } from "@/components/ui/primitives";
import { formatDate } from "@/lib/format";
import { requirePortal } from "@/modules/identity/presentation/guards";
import { container } from "@/server/container";

export const metadata: Metadata = { title: "Clients" };

const PAGE_SIZE = 25;

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const actor = await requirePortal("ADMIN");
  const sp = await searchParams;
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  const q = sp.q?.slice(0, 100);

  const { items, total } = await container().identity.queries.list({ search: q, page, pageSize: PAGE_SIZE });

  const href = (next: { page?: number }) => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (next.page && next.page > 1) p.set("page", String(next.page));
    const s = p.toString();
    return s ? `/admin/users?${s}` : "/admin/users";
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader icon={Users} title="Clients" />

      <Card className="animate-rise overflow-hidden [animation-delay:120ms]">
        <form action="/admin/users" className="border-b border-line bg-paper/40 px-4 py-3.5 sm:px-5">
          <div className="relative max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
            <Input name="q" defaultValue={q} placeholder="Search name or email" className="rounded-full pl-9 transition-shadow focus:shadow-[0_0_0_4px_rgb(47_107_58/0.1)]" aria-label="Search clients" />
          </div>
        </form>

        {items.length === 0 ? (
          <EmptyState icon={UserRoundSearch} title="No one found" description={q ? `No clients match “${q}”.` : "Clients appear here once they sign up."} />
        ) : (
          <>
            <ul className="stagger divide-y divide-line">
              {items.map((u) => (
                <li key={u.id} className="row-hover group flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:px-5">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <span className="relative">
                      <Avatar name={u.name} size={40} className="ring-2 ring-surface transition-transform duration-300 group-hover:scale-105" />
                      <span aria-hidden className={`absolute -bottom-0.5 -right-0.5 size-3 rounded-full ring-2 ring-surface ${u.isActive ? "bg-success" : "bg-danger"}`} />
                    </span>
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2 font-medium">
                        <span className="truncate">{u.name}</span>
                        {!u.isActive ? <Badge tone="danger">Suspended</Badge> : null}
                      </p>
                      <p className="mt-0.5 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-0.5 text-[12.5px] text-ink-3">
                        <span className="inline-flex min-w-0 items-center gap-1"><Mail className="size-3.5 shrink-0" /><span className="truncate">{u.email}</span></span>
                        {u.phone ? <span className="inline-flex items-center gap-1"><Phone className="size-3.5" />{u.phone}</span> : null}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pl-[52px] text-[12.5px] text-ink-3 sm:w-56 sm:pl-0">
                    <span className="inline-flex items-center gap-1"><CalendarDays className="size-3.5" />{formatDate(u.createdAt, actor.timezone)}</span>
                    <span className="rounded-full bg-sunken px-2 py-0.5 font-medium text-ink-2 tabular">{u.sessions} {u.sessions === 1 ? "session" : "sessions"}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 pl-[52px] sm:w-[260px] sm:justify-end sm:pl-0">
                    <ResetPasswordDialog userId={u.id} name={u.name} />
                    <SuspendToggle userId={u.id} isActive={u.isActive} />
                  </div>
                </li>
              ))}
            </ul>
            <Pagination page={page} pageSize={PAGE_SIZE} total={total} hrefFor={(p) => href({ page: p })} />
          </>
        )}
      </Card>
    </div>
  );
}
