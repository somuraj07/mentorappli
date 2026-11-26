# Shaakyia

Private mentorship by **chat or call**. Clients pick a mentor (startup, political and business strategy, office politics, family matters, emotional support…), choose chat or call and a time, and pay a per-minute rate. Staff confirm the request: chats happen in a built-in real-time chat room; calls get a Google Meet / Zoom / Teams link.

**Roles**

| Role | Can |
|---|---|
| Client (`USER`) | Browse mentors, book chat or call, chat in real time during the session |
| Admin (`ADMIN`) | Handle requests, confirm / reschedule / cancel sessions, chat with clients, view clients and mentors |
| Super admin (`SUPER_ADMIN`) | Everything an admin can, plus: issue admin logins (Team), reset passwords, suspend accounts, change roles, manage mentors, photos and prices, read every chat, and the **Activity log** of every staff action |

**Stack:** Next.js 15 (App Router, Server Actions) · TypeScript · Tailwind CSS v4 · Prisma 7 · Supabase Postgres · Auth.js v5 (credentials, JWT) · Zod 4

---

## Getting started

Requires **Node ≥ 22.12** (`.nvmrc` pins 24).

```bash
npm install                       # also runs prisma generate
cp .env.example .env              # then fill in DATABASE_URL, DIRECT_URL, AUTH_SECRET, SEED_ADMIN_PASSWORD
npm run db:deploy                 # applies prisma/migrations (no-op if already applied)
npm run dev
```

Accounts and mentor profiles live in the database. Sign in as the super admin, then edit mentors under **Admin → Mentors** and issue more staff logins from **Admin → Team**. Clients can also register themselves. `npm run db:seed` does not insert people.

**Mentor photos** are uploaded from the device (resized in the browser) to the public Supabase Storage bucket `mentor-photos` (created by the seed). Set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in `.env`. The key stays on the server.

| Script | |
|---|---|
| `npm run typecheck` / `lint` / `test` | Static checks and domain unit tests (`node:test`) |
| `npm run db:migrate` | Create a new migration in development |
| `npm run db:studio` | Browse data |

---

## Architecture

Modular monolith with clean-architecture layers inside each module. Dependencies point inward only:

```
presentation  →  application  →  domain
      ↓               ↑
infrastructure ───────┘   (implements application ports)
```

```
src/
├── app/                          Routes only. Thin pages that call the container.
│   ├── (marketing)/              Public landing
│   ├── (auth)/                   /login, /register
│   ├── (client)/                 Client portal  — role USER
│   ├── admin/                    Admin portal   — ADMIN + SUPER_ADMIN (team/activity: super admin only)
│   └── api/                      Auth.js handler, outbox replay cron
│
├── core/                         Shared kernel, no business rules
│   ├── errors/                   AppError taxonomy (Validation, NotFound, Conflict, …)
│   ├── events/                   DomainEvent, AggregateRoot, EventBus, transactional outbox
│   ├── http/action.ts            defineAction(): auth → role → validate → run → ActionResult
│   ├── db/                       Prisma client (pg adapter), Postgres error translation
│   ├── time/                     Timezone math (all storage is UTC)
│   └── config/ logger/ validation/
│
├── modules/
│   ├── identity/                 Users, roles, Auth.js config, guards, routing policy
│   ├── consultants/              Profiles, WeeklySchedule value object
│   ├── appointments/             Appointment aggregate + lifecycle use cases (CHAT or CALL)
│   ├── chat/                     Real-time chat rooms, SSE stream, system messages
│   ├── audit/                    Staff action log for the super admin
│   └── notifications/            Event subscribers → in-app notifications + mail
│       └── each module: domain/ · application/ · infrastructure/ · presentation/
│
├── server/container.ts           Composition root: the only place concrete classes are wired
├── components/
│   ├── ui/                       Design-system primitives (Button, Field, Dialog, …)
│   ├── layout/                   Shells, nav, user + notification menus
│   └── admin/ appointments/ booking/ consultants/ auth/ notifications/
└── lib/                          Formatting, cn()
```

### Request flow (e.g. admin confirms a request)

1. `ScheduleForm` (client component) submits to the `scheduleAppointment` server action.
2. `defineAction` re-reads the user from the database, enforces `ADMIN`, and validates input with Zod.
3. The `ScheduleAppointment` use case:
   - loads the aggregate and checks the optimistic version;
   - validates the meeting link;
   - runs `CheckAvailability` against working hours and confirmed sessions;
   - calls `appointment.confirm()`.
4. `PrismaAppointmentRepository.save()` writes the row and its domain events to `outbox_events` **in one transaction**.
5. `OutboxDispatcher` publishes the events in-process. The notifications module reacts: the client gets an in-app notification and an email.
6. The action returns `{ ok: true, message }`. The UI shows a toast, and `revalidatePath` refreshes both portals.

### Event-driven design

Use cases state facts (`appointment.requested`, `confirmed`, `rescheduled`, `declined`, `cancelled`, `completed`). Nothing in `appointments/` knows who gets notified. Subscribers live in `notifications/application/subscribers.ts`.

The outbox makes this reliable:
- Events are committed atomically with the state change.
- A failing handler never fails the command.
- `GET /api/cron/outbox` (with `Authorization: Bearer $CRON_SECRET`) replays anything left undispatched.

To scale out, replace `InProcessEventBus` with a queue-backed bus in `container.ts`. No use case changes.

The same outbox rows power the per-appointment **History** timeline in both portals.

### Invariants and where they're enforced

| Rule | Where |
|---|---|
| Valid status transitions, lead time, booking horizon, client cancellation cutoff | `Appointment` aggregate |
| No overlapping confirmed sessions per consultant | App check **and** a Postgres `EXCLUDE USING gist` constraint, which wins races |
| Two admins editing the same appointment | `version` column, optimistic concurrency → `ConcurrencyError` |
| Meeting link matches provider, https only | `MeetingLink` value object |
| Working hours don't overlap | `WeeklySchedule.create` |
| Supabase REST/GraphQL can't read app tables | RLS enabled with no policies; only Prisma (table owner) has access |

### Auth and roles

- **Auth.js v5**: credentials provider and JWT sessions. The config is split into an edge-safe `auth.config.ts` (used by middleware) and `auth.ts` (Node, which uses bcrypt and the database).
- **Middleware** only routes: it keeps each role in its own portal. It is not the security boundary.
- **Authorisation** happens on the server:
  - every layout calls `requirePortal(role)`;
  - every action goes through `defineAction({ access })`;
  - both re-read the user's role from the database each request, so a demotion takes effect immediately.
- Clients self-register as `USER`. The seeded account is the first `SUPER_ADMIN`; super admins issue admin logins from **Team**. The last active super admin can't be demoted or suspended, and nobody can change their own role.
- Middleware only checks that you're signed in. Which portal you may enter is decided by server guards from the database role, so role changes and suspensions apply on the next request without re-login.
- Login compares against a dummy hash when the email is unknown, so response time doesn't reveal which emails have accounts.

### Error handling

- Domain and application code throw typed `AppError`s.
- `defineAction` maps them to `ActionResult` with field errors for inline display.
- Unknown errors are logged with a reference ID; the user sees only that ID.
- Route segments have `error.tsx` / `loading.tsx`, plus a `global-error.tsx`.
- Forms keep user input on failure (onSubmit + transition, not `<form action>` reset).

### Time zones

- Instants are stored as `timestamptz` (UTC).
- Consultant working hours are wall-clock minutes in the consultant's IANA zone.
- Clients see slots in their own zone, captured at sign-up; admins work in theirs.
- Slot generation uses `@date-fns/tz`, so DST changes are handled. This is covered by tests.

---

## Supabase notes

- `DATABASE_URL` → transaction pooler (6543, `?pgbouncer=true`), used at runtime.
- `DIRECT_URL` → session pooler (5432), used by Prisma CLI and seed.
- Both strings are in the dashboard under **Connect → ORMs → Prisma**.
- The initial migration includes hand-written SQL: `btree_gist`, the exclusion constraint, CHECK constraints and RLS.
- Prisma still owns the migration history in `_prisma_migrations`.

### Real-time chat

- One chat room per CHAT appointment (`chat_messages`). The room opens 15 min before the scheduled start and closes 30 min after the end (`modules/chat/domain/chat-policy.ts`). Staff can post before and after the window; clients only during it. Completed or cancelled sessions are read-only.
- Delivery: the browser holds a Server-Sent Events stream (`/api/chat/[id]/stream`). Messages are pushed instantly within one server instance (in-process hub) and picked up within ~2.5 s across instances (DB poll). Streams reconnect with `Last-Event-ID`, so nothing is missed.
- To make cross-instance delivery instant, replace `InProcessChatHub` with Postgres `LISTEN/NOTIFY`, Redis or Supabase Realtime in `container.ts`.

### Pricing

Each mentor has a **chat** and a **call** rate in paise per minute. Price = rate × booked minutes (15/30/45/60/90), fixed on the appointment when requested.

### Mentor logins

1. A super admin opens a mentor (**Mentors → mentor**) and clicks **Issue login**. That creates a `MENTOR` account linked one-to-one to the profile (`consultants.user_id`) and hides the profile.
2. The mentor signs in at `/login` and lands in `/mentor`. They set their hours, then click **Activate profile**. Only active profiles are listed and bookable.
3. The mentor answers their own requests, confirms or declines them, runs their chats, and edits their bio and hours. Pricing, name and timezone stay with the super admin.
4. Staff (admins and super admins) can still open any mentor's requests and chats and act for them. Clients see every business-side reply under the mentor's name.
5. Suspending a mentor's login signs them out and hides the profile. Scoping lives in `identity/domain/scope.ts`; every operator action re-checks it, and other mentors' ids return 404.

### UPI payments

Built on a self-hosted [codemode-upi-pay](https://github.com/codemodeai/codemode-upi-pay) server. It confirms payments by reading your bank's credit-alert emails (Gmail IMAP, DKIM-checked); it is not a licensed gateway. Review its code before taking real money.

```
client books ─▶ StartCheckout: validate + price ─▶ payments row (PENDING), order id = payments.id
                                                ─▶ gateway POST /payments ─▶ QR + exact amount (₹ + 1–99 paise)
bank alert ─▶ gateway ─▶ POST /api/payments/webhook (X-Upi-Signature HMAC, 5 min window)
                          └─▶ SettlePayment: re-read GET /payments/:id with the API key
                                ├ paid & amount covers price ─▶ PAID ─▶ appointment request created (payment_id unique)
                                ├ underpaid ─────────────────▶ UNDERPAID, refund flagged, nothing booked
                                └ expired ───────────────────▶ EXPIRED (a late payment / UTR claim can still settle it)
```

- Nothing in the browser or the webhook body decides an outcome. Every path (signed webhook, checkout poll at `/api/payments/:id`, cron at `/api/cron/payments`, UTR claim) re-reads the gateway server-to-server.
- The outcome is applied with a conditional update, so each payment settles once. `appointments.payment_id` is unique, so it books at most one request.
- Webhook responses: `200` processed, duplicate or not ours; `400` bad signature or payload; `500` our failure, which the gateway retries and the cron backs up.
- If a paid session is declined or cancelled, or the payment was underpaid, the refund is flagged. Super admins get notified and resolve it on **Payments**.
- Every delivery and read is logged in `payment_events`.
- Free sessions (rate ₹0) skip payment.

## Not built yet

- A refunds API: the UPI gateway has none. Refunds are sent manually and recorded on **Payments**.
- A real mail provider: `ConsoleMailer` logs instead of sending. Implement the `Mailer` port with Resend or SES in `container.ts`.
- Login rate limiting: add it at the edge or with Upstash before going public.
- Password reset.
