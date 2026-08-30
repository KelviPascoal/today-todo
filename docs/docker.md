# Running with Docker

Everything (`frontend`, `backend`, `postgres`) runs through Docker Compose on
one internal network. Containers talk to each other by **service name**
(`postgres`, `backend`), never `localhost` — see [architecture.md](architecture.md).

## Prerequisites

- Docker + Docker Compose v2 (`docker compose`, not the old `docker-compose`)
- Nothing else — Node is only needed if you run a service outside Docker

## First run

```bash
cp .env.example .env                      # root env, consumed by docker-compose.yml
docker compose up -d
docker compose logs -f backend            # watch it apply migrations and boot
```

| Service | URL |
|---|---|
| Frontend (Vite) | http://localhost:5173 |
| Backend (API) | http://localhost:3000 |
| Swagger | http://localhost:3000/docs |
| PostgreSQL | localhost:5432 |

`backend/.env` and `frontend/.env` are **not** needed for Docker — the compose
file injects the equivalent variables itself (see `docker-compose.yml` →
`environment:` per service). Only create them if you plan to run that service
outside Docker (see the "Run locally" sections in the root README and
[backend/README.md](../backend/README.md)).

## Day-to-day commands

```bash
docker compose up -d              # start everything in the background
docker compose up -d --build      # + rebuild images (after Dockerfile/dep changes)
docker compose ps                 # what's running
docker compose logs -f            # follow logs for all services
docker compose logs -f backend    # follow logs for just one
docker compose restart backend    # restart one service, no rebuild
docker compose exec backend sh    # shell inside the backend container
docker compose down               # stop everything, keep the DB volume
docker compose down -v            # stop everything, wipe the DB volume too
```

Source is bind-mounted (`./backend:/app`, `./frontend:/app`), so editing
files on the host is enough for both dev servers — Nest (`start --watch`) and
Vite hot-reload automatically. `node_modules` is **not** bind-mounted (each
container keeps its own, via the anonymous `/app/node_modules` volume), so a
host-side `npm install`/`yarn install` does not by itself change what the
container has installed — see [Adding a dependency](#adding-a-dependency-or-editing-a-dockerfile).

## Migrations (Prisma)

The backend container always runs `npx prisma migrate deploy && npm run
start:dev` on boot (see `docker-compose.yml`), so **pulling migration files
that already exist in git and restarting the container is enough** to apply
them — nothing manual needed:

```bash
git pull
docker compose restart backend
```

### Creating a new migration

`backend/prisma/schema.prisma` is bind-mounted, so you can edit it on the
host as usual. To generate + apply the migration, run Prisma **inside the
running container** (it has the DB reachable at the `postgres` service name):

```bash
docker compose exec backend npx prisma migrate dev --name <change>
```

This:
1. Writes `backend/prisma/migrations/<timestamp>_<change>/migration.sql` —
   it lands on the host too (bind mount), so `git add` picks it up normally.
2. Applies it to the dev database.
3. Regenerates the Prisma Client inside the container.

Then **restart the backend** so Nest picks up the regenerated client — `nest
start --watch` watches `src/**`, not the generated client under
`node_modules/@prisma/client`:

```bash
docker compose restart backend
```

> Prefer running `prisma migrate dev` from the host instead? It works too,
> since Postgres's port is published to `localhost:5432`:
> ```bash
> cd backend
> cp .env.example .env          # DATABASE_URL already points at localhost:5432
> npx prisma migrate dev --name <change>
> ```
> Either way, still finish with `docker compose restart backend` so the
> running container picks up the new client — a host-side `prisma generate`
> writes into the host's `backend/node_modules`, which the container does
> **not** use (see the `node_modules` note above).

### Inspecting data

```bash
cd backend
cp .env.example .env           # if you haven't already
npx prisma studio              # opens on http://localhost:5555, against the exposed Postgres port
```

(`prisma studio` isn't run inside the container because its port isn't
published in `docker-compose.yml`; running it from the host against the
already-exposed `localhost:5432` is simpler than editing the compose file.)

### Resetting the database

```bash
docker compose down -v   # drops the postgres_data volume — all data gone
docker compose up -d     # fresh container, migrate deploy replays every migration
```

Equivalent without touching the volume (dev only — this drops and recreates
the `public` schema):

```bash
docker compose exec backend npx prisma migrate reset
```

## Adding a dependency (or editing a Dockerfile)

`npm install <pkg>` / `yarn add <pkg>` on the host changes
`backend/package.json` or `frontend/package.json` (bind-mounted, so the
container sees the new manifest) but **not** the container's
`node_modules` (not bind-mounted). Rebuild the image so the install step in
the `Dockerfile` reruns:

```bash
docker compose up -d --build backend    # or: frontend
```

## Troubleshooting

| Symptom | Likely cause / fix |
|---|---|
| `backend` restarts in a loop | Check `docker compose logs backend` — often a migration error. `postgres` has a healthcheck, so `backend` won't even start until Postgres reports healthy. |
| `P3009` / "migrate found failed migrations" | A previous migration errored out and needs resolving: `docker compose exec backend npx prisma migrate resolve --applied <name>` (if it actually applied) or `--rolled-back <name>`, or just reset the dev volume (`docker compose down -v`). |
| Schema/type changes not showing up in the API | You ran `prisma migrate dev`/`generate` but didn't `docker compose restart backend` afterwards (see above). |
| `Bind for 0.0.0.0:5173 failed: port is already allocated` (or 3000/5432) | Something else is using that port. Change `FRONTEND_PORT` / `BACKEND_PORT` / `POSTGRES_PORT` in the root `.env` and rerun `docker compose up -d`. |
| Code changes not picked up | Confirm the bind mount is intact (`docker compose config` shows the `volumes:` for the service) and that you're not editing inside the container only. |
| New dependency `Cannot find module` inside the container | You ran `npm install` on the host only — rebuild the image (see [Adding a dependency](#adding-a-dependency-or-editing-a-dockerfile)). |

## Quick reference

```bash
# First run
cp .env.example .env && docker compose up -d

# Everyday
docker compose up -d
docker compose logs -f backend
docker compose down

# New migration
docker compose exec backend npx prisma migrate dev --name <change>
docker compose restart backend

# Pulled someone else's migration
git pull && docker compose restart backend

# Nuke the DB
docker compose down -v && docker compose up -d

# Added a dependency / edited a Dockerfile
docker compose up -d --build backend   # or: frontend
```
