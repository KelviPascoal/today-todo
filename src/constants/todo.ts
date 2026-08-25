import type { TodoColumn, TodoPriority, TodoState } from '../types/todo'

export const STORAGE_KEY = 'today-todo'

export const VALID_COLUMNS: TodoColumn[] = ['todo', 'doing', 'done']

export const VALID_STATES: TodoState[] = [
  'ready',
  'in_progress',
  'blocked',
  'waiting_response',
  'waiting_definition',
  'waiting_dependency',
  'paused',
  'completed',
  'overdue',
]

export const VALID_PRIORITIES: TodoPriority[] = ['low', 'medium', 'high']

export const COLUMNS: { id: TodoColumn; label: string }[] = [
  { id: 'todo', label: 'Tenho que fazer' },
  { id: 'doing', label: 'Estou atuando' },
  { id: 'done', label: 'Completei' },
]

/** State a task is stamped with when it lands in a given column via drag & drop. */
export const COLUMN_DEFAULT_STATE: Record<TodoColumn, TodoState> = {
  todo: 'ready',
  doing: 'in_progress',
  done: 'completed',
}

export const STATE_LABELS: Record<TodoState, string> = {
  ready: 'Pronta',
  in_progress: 'Em andamento',
  blocked: 'Bloqueada',
  waiting_response: 'Aguardando resposta',
  waiting_definition: 'Aguardando definição',
  waiting_dependency: 'Aguardando dependência',
  paused: 'Pausada',
  completed: 'Concluída',
  overdue: 'Atrasada',
}

export const PRIORITY_LABELS: Record<TodoPriority, string> = {
  low: 'Baixa',
  medium: 'Média',
  high: 'Alta',
}

/** States the user can pick manually in the task form (column-driven states are set automatically). */
export const EDITABLE_STATES: TodoState[] = [
  'ready',
  'in_progress',
  'blocked',
  'waiting_response',
  'waiting_definition',
  'waiting_dependency',
  'paused',
  'completed',
]

export const MAX_TITLE_LENGTH = 140
export const MAX_DESCRIPTION_LENGTH = 500
