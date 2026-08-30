# Technical decisions (ADR log) — STEP 1

Lightweight decision records for the backend evolution. Newest first.
Each entry: **context → decision → consequences**.

---

## ADR-009 — Physically delete completed tasks in the daily cycle

**Context.** Spec §15–17: when the day turns, `done` tasks leave the active
set. The spec explicitly allows *physical* deletion for a project this
small, as long as the choice is encapsulated in the domain/service, not
spread across controllers.

**Decision.** `DailyCycleService.plan()` returns `deleteIds` for completed
tasks; `PrismaTaskRepository.runDailyCycle()` deletes them inside one
transaction together with the overdue updates. There is no soft-delete
column and no archive table.

**Consequences.** Simple and matches the MVP's behaviour (completed tasks
just disappear the next day). If "history" is ever needed, the seam is a
single method — swap `deleteMany` for an `archivedAt` update.

---

## ADR-008 — `overdue` handling matches the MVP's split rule

**Context.** Spec §21 says rolled-over tasks get `state = overdue`, but
§15/§30 want tasks already in `doing` to keep their real state (e.g.
`waiting_response`) and just show an "overdue since" note. The MVP already
resolved this in `frontend/src/utils/rollover.ts`.

**Decision.** In `Task.applyDailyRollover()`: tasks in `todo` take
`state = 'overdue'`; tasks in `doing` keep their state and only get
`overdueSince` stamped. "Is this overdue?" is a **derived** boolean
(`column !== 'done' && dueDate < today`) returned as `overdue` on the API
response — never trusted from the client (spec §38).

**Consequences.** Backend and MVP agree. The `overdue` state value still
exists (for `todo` tasks) so the enum stays identical to the frontend.

---

## ADR-007 — `position` is a dense integer, renumbered on write

**Context.** Spec §36: persist card order, "no sophisticated ranking".

**Decision.** `position` is `0..n` within a column. Move/reorder use cases
rebuild the affected column(s) and write every new index in one
transaction. `maxPosition + 1` appends.

**Consequences.** Writes touch a whole column, which is fine at this scale
(a daily to-do list). No fractional indexing, no rebalancing job.

---

## ADR-006 — Zod for boundary validation, Prisma enums for storage

**Context.** Spec §28 wants Zod "where it makes sense", not everywhere.

**Decision.** Zod validates **every inbound payload** via a per-route
`ZodValidationPipe`; schemas live in `presentation/schemas`. The domain
uses its own plain union types (`task-enums.ts`). Prisma has matching
native enums for storage integrity. `task.mapper.ts` is the explicit seam.

**Consequences.** Three enum definitions that must stay in sync (domain,
Prisma, Zod) — accepted cost for keeping the domain Prisma-free. A schema
test guards the Zod side.

---

## ADR-005 — One global exception filter, `DomainError` hierarchy

**Context.** Spec §29–31: consistent error envelope, correct status codes,
no stack traces in production.

**Decision.** Framework-free code throws `DomainError` subclasses
(`TaskNotFoundError` → 404, `ValidationError` → 400, …). `AllExceptionsFilter`
(`APP_FILTER`) is the only place that maps errors → HTTP, covering
`DomainError`, `ZodError`, `HttpException` and unknown (→ 500, generic
message, full detail logged server-side only).

**Consequences.** Controllers and use cases never touch `res`/status codes.

---

## ADR-004 — `clientId` via `x-client-id` header, not a body field or auth

**Context.** Spec §18: no auth yet, but tasks must be partitionable per
client, and it should be ready to become `userId`.

**Decision.** The frontend generates a `clientId` and sends it as the
`x-client-id` header on every request. A `@ClientId()` param decorator
extracts it (400 `MISSING_CLIENT_ID` if absent). Every repository method is
scoped by it.

**Consequences.** Swapping to real auth later means replacing one decorator
and the controller param type — use cases and repository already take a
`string` id. No cross-client access is possible today.

---

## ADR-003 — Dates as `YYYY-MM-DD` strings; server local day for "today"

**Context.** Spec §39: "today" is the user's local day; a UTC-based
implementation must not turn 23:00 in Brazil into tomorrow. Also "keep it
simple, no timezone infrastructure".

**Decision.** `dueDate` / `overdueSince` are stored as plain strings and
compared lexicographically. "Today" defaults to the **server's** local
day; `POST /daily/process` and create/move accept an optional client-sent
`date` for when the frontend starts providing it.

**Consequences.** Zero timezone bugs from date math. If the server and user
are in very different timezones this can be a day off until STEP 2 sends
the client date — acceptable and explicitly deferred by the spec.

---

## ADR-002 — Prisma migrations, never `db push`

**Context.** Spec §9.

**Decision.** Schema changes go through `prisma migrate dev` (local) and
`prisma migrate deploy` (runs automatically on container start). The
`migrations/` folder is committed.

**Consequences.** Schema history is versioned and reproducible in every
environment.

---

## ADR-001 — Separate `backend/` folder, MVP left in place

**Context.** Spec §1/§40/§63: do not disturb the working MVP.

**Decision.** The NestJS app lives in `backend/`. Root gains only
`docker-compose.yml`, `Dockerfile.frontend`, `nginx.frontend.conf`,
`.dockerignore`, `.env.example` and a few `.gitignore` lines. No frontend
source file changed in STEP 1.

**Consequences.** `git diff main` for the frontend is empty except the
Docker plumbing. The frontend keeps working with the backend switched off.

**Update (post-STEP 1).** The frontend was later moved into its own
`frontend/` folder for symmetry with `backend/`. `Dockerfile.frontend` and
`nginx.frontend.conf` are now `frontend/Dockerfile` and `frontend/nginx.conf`;
no frontend source or behavior changed.
