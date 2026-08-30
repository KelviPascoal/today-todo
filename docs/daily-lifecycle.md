# The daily lifecycle

This is the single most important rule of Today Todo (spec §15). Both the
MVP (`frontend/src/utils/rollover.ts`) and the backend implement it identically.

## Rule

When the day turns (stored date is behind the user's "today"):

| Task situation | What happens |
|---|---|
| In `done` | **Removed** from the active set (physically deleted — ADR-009) |
| Not in `done`, due date **not** passed | Unchanged |
| Not in `done`, due date passed, in `todo` | Survives · `state → overdue` · `overdueSince` stamped (once) |
| Not in `done`, due date passed, in `doing` | Survives · **keeps its state** (`blocked`, `waiting_response`, …) · `overdueSince` stamped (once) |

`dueDate` is always preserved. Nothing that isn't `done` ever disappears.

## Example (spec §16)

Day 24:

```
Task A → done
Task B → todo   (dueDate 2026-08-24)
Task C → doing  (dueDate 2026-08-24, state waiting_response)
```

Day 25, after `POST /daily/process`:

```
Task A → removed
Task B → todo,  state overdue,        overdueSince 2026-08-25
Task C → doing, state waiting_response, overdueSince 2026-08-25
```

`removed: 1`, `markedOverdue: 2`.

## Where it lives

```
DailyCycleService.plan(tasks, today)        ← the rule (pure domain, no I/O)
        │  returns { deleteIds, updated, survivors }
        ▼
ProcessDailyCycleUseCase.execute(clientId)  ← orchestration
        │
        ▼
PrismaTaskRepository.runDailyCycle(...)      ← one transaction (spec §34/§35)
        deleteMany(deleteIds) + updateMany(each overdue task)
```

The rule is **not** in the controller (spec §26). The write is atomic: a
crash mid-cycle can never leave some tasks rolled over and others not.

## "Today"

`today` defaults to the **server's** local date (`todayLocalDate()`).
`POST /daily/process` accepts an optional `{ "date": "YYYY-MM-DD" }` so the
frontend can send the user's real local day in STEP 2 (spec §39). Dates are
compared as strings — no UTC conversion, so 23:00 in Brazil is still
"today".

## Tests

`test/unit/daily-cycle.service.spec.ts` covers every row of the table above
plus the combined spec §16 board. This is the highest-priority test suite
(spec §46).
