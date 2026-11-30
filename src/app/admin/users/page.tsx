import type { Metadata } from "next";
import { Search } from "lucide-react";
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
      <PageHeader title="Clients" description="Everyone who has signed up. Suspend access or set a new password here." />

      <Card className="overflow-hidden">
        <form action="/admin/users" className="border-b border-line px-4 py-3 sm:px-5">
          <div className="relative max-w-sm">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
            <Input name="q" defaultValue={q} placeholder="Search name or email" className="pl-8" aria-label="Search clients" />
          </div>
        </form>

        {items.length === 0 ? (
          <EmptyState title="No one found" />
        ) : (
          <>
            <ul className="divide-y divide-line">
              {items.map((u) => (
                <li key={u.id} className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:px-5">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <Avatar name={u.name} size={36} />
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2 font-medium">
                        <span className="truncate">{u.name}</span>
                        {!u.isActive ? <Badge tone="danger">Suspended</Badge> : null}
                      </p>
                      <p className="truncate text-[12.5px] text-ink-3">
                        {u.email}
                        {u.phone ? ` · ${u.phone}` : ""}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 text-[12.5px] text-ink-3 sm:w-48">
                    <span>Joined {formatDate(u.createdAt, actor.timezone)}</span>
                    <span className="tabular">{u.sessions} sessions</span>
                  </div>
                  <div className="flex items-center gap-1.5 sm:w-[260px] sm:justify-end">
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
