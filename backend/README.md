# Today Todo — backend

REST API for the Today Todo daily kanban. **NestJS · Prisma · PostgreSQL ·
TypeScript · Zod.** Added in STEP 1 of the full-stack evolution; the React
MVP still runs on `localStorage` and does not call this API yet (STEP 2).

- Architecture: [../docs/architecture.md](../docs/architecture.md)
- API reference: [../docs/api.md](../docs/api.md)
- Daily lifecycle rule: [../docs/daily-lifecycle.md](../docs/daily-lifecycle.md)
- Decisions (ADRs): [../docs/decisions.md](../docs/decisions.md)
- Docker guide (migrations, reset, troubleshooting): [../docs/docker.md](../docs/docker.md)

## Run with Docker (recommended)

From the **repository root**:

```bash
cp .env.example .env
docker compose up            # frontend + backend + postgres
```

- API: http://localhost:3000  ·  Swagger: http://localhost:3000/docs
- The backend container runs `prisma migrate deploy` on start.
- `docker compose down` keeps the DB volume; `docker compose down -v` wipes it.

## Run locally (without Docker)

Needs Node 22+ and a reachable PostgreSQL.

```bash
cd backend
cp .env.example .env          # point DATABASE_URL at your Postgres
npm install
npx prisma migrate dev        # create the schema
npm run start:dev             # watch mode on :3000
```

## Environment

| Var | Meaning |
|---|---|
| `NODE_ENV` | `development` \| `test` \| `production` |
| `PORT` | HTTP port (default 3000) |
| `DATABASE_URL` | PostgreSQL connection string (host `postgres` in Docker, `localhost` otherwise) |
| `CORS_ORIGIN` | Allowed frontend origin(s), comma-separated — never `*` |

`process.env` is validated once at boot by `src/shared/config/env.schema.ts`;
a bad value stops the app with a readable error.

## Migrations (Prisma)

```bash
npx prisma migrate dev --name <change>   # create + apply in dev
npx prisma migrate deploy                # apply pending (CI / prod / container start)
npx prisma studio                        # browse data
```

Migrations are committed under `prisma/migrations/`. `db push` is not used
(ADR-002). Running under Docker instead? Use `docker compose exec backend
npx prisma migrate dev --name <change>` and restart the container afterwards
— see [../docs/docker.md](../docs/docker.md) for the full workflow (creating
a migration, resetting the DB, Prisma Studio, troubleshooting).

## Scripts

```bash
npm run start:dev     # watch mode
npm run build         # compile to dist/
npm run start:prod    # node dist/main.js
npm test              # jest unit tests
npm run test:cov      # + coverage
npm run lint
```

## Layout

```
src/
├── main.ts                  bootstrap (CORS, Swagger, shutdown hooks)
├── app.module.ts            composition root
├── health/                  GET /health
├── modules/tasks/
│   ├── domain/              entities, enums, repository port, daily-cycle rule
│   ├── application/         use cases (one per real behaviour)
│   ├── infrastructure/      PrismaTaskRepository + mapper
│   └── presentation/        controllers, Zod schemas, response presenter
└── shared/                  config, prisma, errors, filters, pipes, client-id, utils
```

See [../docs/architecture.md](../docs/architecture.md) for the full picture.
