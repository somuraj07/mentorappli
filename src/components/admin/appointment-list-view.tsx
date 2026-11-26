import { Search } from "lucide-react";
import { AppointmentsTable } from "@/components/admin/appointments-table";
import { Input } from "@/components/ui/form-controls";
import { Pagination } from "@/components/ui/pagination";
import { Card, EmptyState } from "@/components/ui/primitives";
import { SegmentedNav } from "@/components/ui/segmented-nav";
import { STATUS_META } from "@/components/appointments/status-badge";
import { AppointmentStatus } from "@/modules/appointments/domain/appointment";
import { container } from "@/server/container";

const PAGE_SIZE = 20;

export interface ListParams {
  status?: string;
  q?: string;
  page?: string;
}

/** Server-rendered, URL-driven appointment table with status tabs, search and paging. */
export async function AppointmentListView({
  basePath,
  params,
  timeZone,
  lockedStatus,
  consultantId,
  portal = "/admin",
}: {
  basePath: string;
  params: ListParams;
  timeZone: string;
  lockedStatus?: AppointmentStatus;
  /** Restricts the list to one mentor (the mentor portal). */
  consultantId?: string;
  /** Portal the row links open in. */
  portal?: string;
}) {
  const status =
    lockedStatus ??
    (Object.values(AppointmentStatus).includes(params.status as AppointmentStatus)
      ? (params.status as AppointmentStatus)
      : undefined);
  const page = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);
  const q = params.q?.slice(0, 100);

  const { queries } = container().appointments;
  const [{ items, total }, counts] = await Promise.all([
    queries.listForAdmin({ status, search: q, page, pageSize: PAGE_SIZE, consultantId }),
    queries.countByStatus(consultantId),
  ]);

  const href = (next: Partial<{ status: string; page: number; q: string }>) => {
    const sp = new URLSearchParams();
    const s = next.status !== undefined ? next.status : status;
    const query = next.q !== undefined ? next.q : q;
    if (s && !lockedStatus) sp.set("status", s);
    if (query) sp.set("q", query);
    if (next.page && next.page > 1) sp.set("page", String(next.page));
    const qs = sp.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };

  const all = Object.values(counts).reduce((a, b) => a + b, 0);

  return (
    <div className="flex flex-col gap-5">
      {!lockedStatus ? (
        <SegmentedNav
          items={[
            { href: href({ status: "" }), label: "All", count: all, active: !status },
            ...(["PENDING", "CONFIRMED", "COMPLETED", "DECLINED", "CANCELLED"] as const).map((s) => ({
              href: href({ status: s }),
              label: STATUS_META[s].label,
              count: counts[s],
              active: status === s,
            })),
          ]}
        />
      ) : null}

      <Card className="overflow-hidden">
        <form action={basePath} className="flex items-center gap-3 border-b border-line px-4 py-3 sm:px-5">
          {status && !lockedStatus ? <input type="hidden" name="status" value={status} /> : null}
          <div className="relative w-full max-w-sm">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
            <Input name="q" defaultValue={q} placeholder="Search client, email or topic" className="pl-8" aria-label="Search appointments" />
          </div>
          {q ? (
            <a href={href({ q: "" })} className="text-[13px] text-ink-2 hover:text-ink">
              Clear
            </a>
          ) : null}
        </form>

        {items.length ? (
          <>
            <AppointmentsTable items={items} timeZone={timeZone} showRequestedAge={status === "PENDING"} basePath={portal} />
            <Pagination page={page} pageSize={PAGE_SIZE} total={total} hrefFor={(p) => href({ page: p })} />
          </>
        ) : (
          <EmptyState
            title={q ? "No matches" : "Nothing here"}
            description={q ? `No appointments match “${q}”.` : "Appointments in this state will show up here."}
          />
        )}
      </Card>
    </div>
  );
}
