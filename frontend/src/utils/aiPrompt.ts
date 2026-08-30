import { VALID_COLUMNS, VALID_PRIORITIES, VALID_STATES } from '../constants/todo'

/**
 * Builds a copy-pasteable prompt that walks an AI through the exact
 * TodayTodo JSON shape, so the user can describe their day in plain text
 * and get back something this app can import directly (spec §25).
 */
export function buildAiImportPrompt(today: string): string {
  const columns = VALID_COLUMNS.map((column) => `"${column}"`).join(' | ')
  const states = VALID_STATES.map((state) => `"${state}"`).join(' | ')
  const priorities = VALID_PRIORITIES.map((priority) => `"${priority}"`).join(' | ')

  return `Gere um JSON com as minhas tarefas de hoje (${today}) seguindo ESTRITAMENTE o formato abaixo. Responda apenas com o JSON — sem markdown, sem comentários, sem texto antes ou depois.

Formato:
{
  "date": "AAAA-MM-DD",
  "tasks": [
    {
      "id": "string única, ex: task-001",
      "title": "string, obrigatório",
      "description": "string, opcional",
      "column": ${columns},
      "state": ${states},
      "priority": ${priorities} (opcional),
      "tags": ["string", ...] (opcional),
      "estimatedMinutes": número positivo em minutos (opcional),
      "dueDate": "AAAA-MM-DD" (opcional; se eu não informar, use "${today}")
    }
  ]
}

Regras:
- "id" precisa ser único em cada tarefa.
- Se eu não disser a coluna ou o estado de uma tarefa, use "todo" e "ready".
- Não adicione campos fora desses.

Exemplo:
{
  "date": "${today}",
  "tasks": [
    {
      "id": "task-001",
      "title": "Finalizar refactor do fluxo de carreira",
      "description": "Mapear componentes restantes e aplicar alterações.",
      "column": "todo",
      "state": "ready",
      "priority": "high",
      "tags": ["refactor", "career"],
      "estimatedMinutes": 120,
      "dueDate": "${today}"
    }
  ]
}

Minhas tarefas de hoje:
- `
}
