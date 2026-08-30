export type TodoColumn = 'todo' | 'doing' | 'done'

export type TodoState =
  | 'ready'
  | 'in_progress'
  | 'blocked'
  | 'waiting_response'
  | 'waiting_definition'
  | 'waiting_dependency'
  | 'paused'
  | 'completed'
  | 'overdue'

export type TodoPriority = 'low' | 'medium' | 'high'

export interface TodoTask {
  id: string
  title: string
  description?: string
  column: TodoColumn
  state: TodoState
  priority?: TodoPriority
  tags?: string[]
  estimatedMinutes?: number
  dueDate: string
  completedAt?: string
  overdueSince?: string
}

export interface TodayTodo {
  date: string
  tasks: TodoTask[]
}

/** Fields the user fills in through the "add task" / "edit task" form. */
export interface TaskFormValues {
  title: string
  description: string
  priority: TodoPriority
  state: TodoState
  tags: string
  estimatedMinutes: string
}

/** Result of importing a JSON payload, used to drive the conflict dialog. */
export type ImportMode = 'replace' | 'add'
