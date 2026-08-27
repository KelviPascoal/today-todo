# API reference — Today Todo backend

Base URL (dev): `http://localhost:3000` · Interactive docs: `GET /docs` (Swagger).

## Conventions

- **Every `/tasks` and `/daily` request requires the `x-client-id` header.**
  Missing it → `400 MISSING_CLIENT_ID`.
- Request bodies are JSON and validated with Zod (`400 VALIDATION_ERROR`
  with per-field `details` on failure).
- Dates are local calendar days: `"YYYY-MM-DD"`.
- Responses return the task shape below (`TaskResponseDto`).

### Task shape

```jsonc
{
  "id": "uuid",
  "title": "string",
  "description": "string | null",
  "column": "todo | doing | done",
  "state": "ready | in_progress | blocked | waiting_response | waiting_definition | waiting_dependency | paused | completed | overdue",
  "priority": "low | medium | high | null",
  "tags": ["string"],
  "estimatedMinutes": "number | null",
  "dueDate": "YYYY-MM-DD",
  "completedAt": "ISO timestamp | null",
  "overdueSince": "YYYY-MM-DD | null",
  "position": 0,
  "overdue": false,          // derived: column !== done && dueDate < today
  "createdAt": "ISO timestamp",
  "updatedAt": "ISO timestamp"
}
```

### Error envelope (spec §29)

```jsonc
{
  "statusCode": 400,
  "error": "VALIDATION_ERROR",
  "message": "Invalid request",
  "details": [{ "field": "title", "message": "Title is required" }],
  "path": "/tasks",
  "timestamp": "2026-08-27T12:00:00.000Z"
}
```

| `error` | status |
|---|---|
| `VALIDATION_ERROR` | 400 |
| `MISSING_CLIENT_ID` | 400 |
| `TASK_NOT_FOUND` | 404 |
| `INVALID_TASK_OPERATION` | 409 |
| `INTERNAL_SERVER_ERROR` | 500 |

## Endpoints

| Method | Path | Purpose | Success |
|---|---|---|---|
| `GET` | `/health` | Liveness + DB ping | 200 |
| `GET` | `/tasks` | List all tasks for the client | 200 |
| `GET` | `/tasks/:id` | Get one task | 200 / 404 |
| `POST` | `/tasks` | Create a task | 201 |
| `PATCH` | `/tasks/:id` | Edit fields | 200 / 404 |
| `DELETE` | `/tasks/:id` | Delete permanently | 204 / 404 |
| `PATCH` | `/tasks/:id/move` | Move to another column (+ position) | 200 |
| `PATCH` | `/tasks/:id/state` | Change only the contextual state | 200 |
| `PATCH` | `/tasks/reorder` | Persist a new within-column order | 200 |
| `POST` | `/tasks/import` | Bulk import from a JSON document | 201 |
| `POST` | `/daily/process` | Run the daily rollover | 200 |

## Examples (curl)

```bash
CID='x-client-id: demo-client'

# Health
curl localhost:3000/health

# Create
curl -X POST localhost:3000/tasks -H "$CID" -H 'content-type: application/json' \
  -d '{"title":"Escrever docs","priority":"high","tags":["docs"],"estimatedMinutes":30}'

# Bulk import (the JSON onboarding path — spec §27)
curl -X POST localhost:3000/tasks/import -H "$CID" -H 'content-type: application/json' -d '{
  "date": "2026-08-27",
  "tasks": [
    { "id": "task-001", "title": "Implementar backend", "column": "todo", "state": "ready", "priority": "high", "tags": ["backend"], "estimatedMinutes": 120 },
    { "id": "task-002", "title": "Revisar PR", "column": "doing", "state": "waiting_response" }
  ]
}'

# Move task-001 to "doing", drop it at the top
curl -X PATCH localhost:3000/tasks/task-001/move -H "$CID" -H 'content-type: application/json' \
  -d '{"column":"doing","position":0}'

# Mark it blocked without moving it
curl -X PATCH localhost:3000/tasks/task-001/state -H "$CID" -H 'content-type: application/json' \
  -d '{"state":"blocked"}'

# Reorder the "doing" column
curl -X PATCH localhost:3000/tasks/reorder -H "$CID" -H 'content-type: application/json' \
  -d '{"column":"doing","orderedIds":["task-002","task-001"]}'

# Turn the day (optionally pass the client's local date)
curl -X POST localhost:3000/daily/process -H "$CID" -H 'content-type: application/json' \
  -d '{"date":"2026-08-28"}'
```

`POST /daily/process` response:

```jsonc
{
  "date": "2026-08-28",
  "removed": 1,            // completed tasks dropped
  "markedOverdue": 2,      // unfinished tasks flagged
  "tasks": [ /* survivors, as TaskResponseDto[] */ ]
}
```
