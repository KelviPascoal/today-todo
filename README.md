# Today Todo

Um kanban pessoal e propositalmente simples para organizar **apenas o trabalho do dia atual**. Sem backend, sem login, sem projetos — só três colunas, um JSON para importar e um `localStorage` para lembrar do que ficou para trás.

## Ideia central

> Entro pela manhã → colo um JSON com minhas tarefas → arrasto os cards entre as colunas ao longo do dia → o que eu concluir some no dia seguinte → o que eu não concluir vira "atrasada" e continua no quadro.

## Rodando localmente

```bash
cd frontend
yarn install
yarn dev
```

Build de produção:

```bash
yarn build
yarn preview
```

## Como usar

1. **Importar JSON** — cole um objeto `{ "date": "AAAA-MM-DD", "tasks": [...] }` (veja o formato em [frontend/src/types/todo.ts](frontend/src/types/todo.ts)). Se já houver tarefas no quadro, você escolhe entre substituir ou adicionar.
2. **Arrastar os cards** entre `Tenho que fazer`, `Estou atuando` e `Completei`. Mover um card ajusta automaticamente seu estado interno (`ready` / `in_progress` / `completed`).
3. **Editar** clicando em um card — título, descrição, prioridade, estado (inclusive estados como `blocked` ou `waiting_response`), tags e estimativa.
4. **Excluir** pelo ✕ que aparece ao passar o mouse sobre o card.
5. Ao **virar o dia** (mesmo com a aba aberta), o app limpa as tarefas concluídas e marca como `overdue` as que ficaram para trás — sem perder nada.

## Stack

React + TypeScript + Tailwind CSS v4, tudo client-side. Persistência em uma única chave do `localStorage` (`today-todo`), sem bibliotecas de drag-and-drop ou de estado — apenas a API nativa de Drag and Drop do HTML5 e hooks do React.

## Estrutura

```text
frontend/src/
├── components/   # board, column, card, json-import, task-form, ui
├── hooks/        # useTodayTodo — estado do dia + regra de virada
├── types/        # TodoTask, TodayTodo, ...
├── utils/        # date, json, validation, persistence, rollover
├── constants/    # colunas, estados, labels
└── App.tsx
```

---

## Evolução full-stack

O projeto está sendo evoluído para uma arquitetura full stack **em dois passos
claramente separados**, sem tocar no MVP acima.

- **STEP 1 — backend independente ✅**
  API REST em `backend/` (NestJS · Prisma · PostgreSQL), tudo via Docker.
  O frontend **continua usando `localStorage`** e não consome a API ainda.
- **STEP 2 — integração** (ainda não iniciado)
  O frontend passa a falar com a API, com migração segura dos dados locais.

### Subir tudo (STEP 1)

```bash
cp .env.example .env
docker compose up          # frontend + backend + postgres
docker compose down        # para tudo (mantém o volume do banco)
docker compose down -v     # ... e apaga os dados do banco
```

| Serviço | URL |
|---|---|
| Frontend (Vite) | http://localhost:5173 |
| Backend (API)   | http://localhost:3000 |
| Swagger         | http://localhost:3000/docs |
| PostgreSQL      | localhost:5432 |

Containers conversam pela rede interna do Docker (host `postgres`, `backend`),
nunca por `localhost`. Variáveis de ambiente em [`.env.example`](.env.example)
e [`backend/.env.example`](backend/.env.example) — o `.env` real não é
commitado.

### Migrations (Prisma)

```bash
docker compose exec backend npx prisma migrate dev --name <mudanca>   # criar + aplicar
docker compose restart backend                                        # aplicar o novo Prisma Client
```

O container do backend roda `prisma migrate deploy` automaticamente ao subir
— então puxar migrations já existentes do git só exige `docker compose
restart backend`. Guia completo (criar migration, resetar o banco, Prisma
Studio, troubleshooting): [docs/docker.md](docs/docker.md).

### Arquitetura (resumo)

```
Presentation (controllers, Zod)
      ↓
Application (use cases)
      ↓
Domain (entities, regras, repository port)
      ↑
Infrastructure (PrismaTaskRepository)
```

O domínio não conhece Prisma, NestJS nem HTTP. Erros passam por um único
_exception filter_ global com envelope JSON padronizado. Tarefas são
segmentadas por um header `x-client-id` (preparado para virar `userId` com
autenticação no futuro).

### Documentação

| Documento | Conteúdo |
|---|---|
| [docs/architecture.md](docs/architecture.md) | camadas, fluxo de request, estrutura de pastas, modelo de domínio |
| [docs/api.md](docs/api.md) | endpoints, contrato de erro, exemplos `curl` |
| [docs/daily-lifecycle.md](docs/daily-lifecycle.md) | a regra de virada de dia, em detalhe |
| [docs/decisions.md](docs/decisions.md) | registro de decisões técnicas (ADRs) |
| [docs/docker.md](docs/docker.md) | rodar com Docker, criar/aplicar migrations, resetar o banco, troubleshooting |
| [backend/README.md](backend/README.md) | como rodar, scripts, variáveis de ambiente |

### Endpoints (STEP 1)

```text
GET    /health

GET    /tasks
GET    /tasks/:id
POST   /tasks
PATCH  /tasks/:id
DELETE /tasks/:id
PATCH  /tasks/:id/move
PATCH  /tasks/:id/state
PATCH  /tasks/reorder
POST   /tasks/import

POST   /daily/process
```

### Estrutura full-stack

```text
todo-today/
├── frontend/                # frontend MVP (inalterado)
│   ├── src/
│   └── Dockerfile
├── backend/                 # API NestJS (STEP 1)
│   ├── prisma/              # schema + migrations
│   ├── src/
│   │   ├── modules/tasks/   # domain / application / infrastructure / presentation
│   │   ├── shared/          # config, prisma, errors, filters, pipes, client-id
│   │   └── health/
│   └── test/                # jest (regra diária, validação, use cases)
├── docs/                    # architecture, api, daily-lifecycle, decisions
├── docker-compose.yml
└── .env.example
```
