# Architecture — Today Todo backend (STEP 1)

> This document covers the **backend** added in STEP 1. The React MVP is
> untouched and still runs entirely on `localStorage`; it does **not** call
> the API yet (that is STEP 2). See [../README.md](../README.md) for the
> two-step plan.

## Big picture

```
                 Today Todo
                     │
                     ▼
              ┌─────────────┐
              │   React     │   (MVP — localStorage, unchanged in STEP 1)
              └──────┬──────┘
                     │  HTTP  (wired only in STEP 2)
                     ▼
              ┌─────────────┐
              │   NestJS    │
              ├─────────────┤
              │ Controllers │  presentation
              │ Use Cases   │  application
              │ Domain      │  domain
              │ Repositories│  infrastructure
              └──────┬──────┘
                     │  Prisma
                     ▼
              ┌─────────────┐
              │ PostgreSQL  │
              └─────────────┘
```

Everything runs through Docker Compose (`frontend`, `backend`, `postgres`)
on an internal network — containers talk to each other by service name,
never `localhost`.

## Layered design

The backend uses a light, four-layer arrangement (spec §19–24). The goal is
*separation of responsibilities and a Prisma-free domain*, not ceremony —
no CQRS, no event bus, no dozens of one-method interfaces.

```
 Presentation  ──▶  Application  ──▶  Domain
 (HTTP, Zod)        (use cases)       (entities, rules)
                          ▲
                          │ implements the port
                   Infrastructure
                   (PrismaTaskRepository)
```

| Layer | Folder | Knows about | Never imports |
|---|---|---|---|
| **Presentation** | `modules/tasks/presentation` | HTTP, Swagger, Zod, use cases | Prisma |
| **Application** | `modules/tasks/application` | Domain entities + repository *port* | Nest HTTP, Prisma, Express |
| **Domain** | `modules/tasks/domain` | Nothing but plain TS | Nest, Prisma, HTTP, Docker |
| **Infrastructure** | `modules/tasks/infrastructure` | Prisma, the domain port | HTTP / controllers |

### Request flow

```
HTTP request
   │
   ▼
Controller (thin)            resolve x-client-id, pick the use case
   │
   ▼
ZodValidationPipe            validate + normalize the payload  ─── fail ──▶ VALIDATION_ERROR
   │
   ▼
Use case                     orchestration; no framework code
   │
   ▼
Domain entity / service      the actual rules (moveTo, changeState, daily rollover)
   │
   ▼
TaskRepository (port)        interface owned by the domain
   │
   ▼
PrismaTaskRepository         the only place Prisma runs
   │
   ▼
PostgreSQL
```

Errors thrown anywhere below the controller are `DomainError` subclasses.
The single global `AllExceptionsFilter` turns them — plus `ZodError`,
`HttpException` and anything unexpected — into one JSON envelope (spec §29).

## Folder structure

```
backend/
├── prisma/
│   ├── schema.prisma            single Task model + enums
│   └── migrations/              versioned with `prisma migrate`
├── src/
│   ├── main.ts                  bootstrap: CORS, Swagger, shutdown hooks
│   ├── app.module.ts            composition root (wiring only)
│   ├── health/                  GET /health (+ DB ping)
│   ├── modules/
│   │   └── tasks/
│   │       ├── domain/
│   │       │   ├── task.entity.ts          aggregate + all state transitions
│   │       │   ├── task-enums.ts           TaskColumn / TaskState / TaskPriority
│   │       │   ├── task.repository.ts      port + DI token
│   │       │   └── daily-cycle.service.ts  the daily rollover rule (pure)
│   │       ├── application/
│   │       │   └── use-cases/              one file per real behaviour
│   │       ├── infrastructure/
│   │       │   ├── prisma-task.repository.ts
│   │       │   └── task.mapper.ts          row <-> entity
│   │       └── presentation/
│   │           ├── tasks.controller.ts
│   │           ├── daily.controller.ts
│   │           ├── task.presenter.ts       entity -> TaskResponseDto
│   │           └── schemas/                Zod schemas per payload
│   └── shared/
│       ├── config/              typed, Zod-validated env (AppConfigService)
│       ├── prisma/              PrismaService (lifecycle) + global module
│       ├── errors/              DomainError hierarchy
│       ├── filters/             AllExceptionsFilter (global)
│       ├── pipes/               ZodValidationPipe
│       ├── client-id/           @ClientId() decorator + header constant
│       └── utils/               local-date helpers
└── test/
    ├── support/                 in-memory repository + task factory
    └── unit/                    daily cycle, entity, schemas, use cases
```

## Domain model

One table — `Task` (spec §10: no `DailyBoard` entity; the "today" concept
is each task's `dueDate` plus the daily-cycle use case).

| Field | Notes |
|---|---|
| `id` | uuid; an import may supply its own |
| `clientId` | tenant key (spec §18), designed to become `userId` later |
| `title`, `description` | |
| `column` | `todo` \| `doing` \| `done` — *where the card sits* |
| `state` | `ready`, `in_progress`, `blocked`, `waiting_*`, `paused`, `completed`, `overdue` — *what is happening with it* (independent of `column`) |
| `priority` | `low` \| `medium` \| `high` \| null |
| `tags` | `string[]` |
| `estimatedMinutes` | |
| `dueDate` | **string** `YYYY-MM-DD`, local day, never TZ-converted (spec §39) |
| `completedAt` | timestamp |
| `overdueSince` | local day the task first went overdue |
| `position` | dense integer order within a column (spec §36) |
| `createdAt`, `updatedAt` | |

`column` and `state` are deliberately separate responsibilities: e.g.
`column = doing` + `state = waiting_response` is valid and expected.

## What was intentionally *not* built

Per spec §60 / §18 / §39: no auth (JWT/OAuth/login), no event sourcing,
CQRS, message brokers, Redis, GraphQL, microservices, or a timezone
infrastructure. `clientId` is a plain header, the daily cycle is a single
transactional operation, and dates are strings.
