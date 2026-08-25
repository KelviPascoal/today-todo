# Today Todo

Um kanban pessoal e propositalmente simples para organizar **apenas o trabalho do dia atual**. Sem backend, sem login, sem projetos — só três colunas, um JSON para importar e um `localStorage` para lembrar do que ficou para trás.

## Ideia central

> Entro pela manhã → colo um JSON com minhas tarefas → arrasto os cards entre as colunas ao longo do dia → o que eu concluir some no dia seguinte → o que eu não concluir vira "atrasada" e continua no quadro.

## Rodando localmente

```bash
yarn install
yarn dev
```

Build de produção:

```bash
yarn build
yarn preview
```

## Como usar

1. **Importar JSON** — cole um objeto `{ "date": "AAAA-MM-DD", "tasks": [...] }` (veja o formato em [src/types/todo.ts](src/types/todo.ts)). Se já houver tarefas no quadro, você escolhe entre substituir ou adicionar.
2. **Arrastar os cards** entre `Tenho que fazer`, `Estou atuando` e `Completei`. Mover um card ajusta automaticamente seu estado interno (`ready` / `in_progress` / `completed`).
3. **Editar** clicando em um card — título, descrição, prioridade, estado (inclusive estados como `blocked` ou `waiting_response`), tags e estimativa.
4. **Excluir** pelo ✕ que aparece ao passar o mouse sobre o card.
5. Ao **virar o dia** (mesmo com a aba aberta), o app limpa as tarefas concluídas e marca como `overdue` as que ficaram para trás — sem perder nada.

## Stack

React + TypeScript + Tailwind CSS v4, tudo client-side. Persistência em uma única chave do `localStorage` (`today-todo`), sem bibliotecas de drag-and-drop ou de estado — apenas a API nativa de Drag and Drop do HTML5 e hooks do React.

## Estrutura

```text
src/
├── components/   # board, column, card, json-import, task-form, ui
├── hooks/        # useTodayTodo — estado do dia + regra de virada
├── types/        # TodoTask, TodayTodo, ...
├── utils/        # date, json, validation, persistence, rollover
├── constants/    # colunas, estados, labels
└── App.tsx
```
