/**
 * Domain enums — mirror the frontend MVP exactly (src/types/todo.ts).
 * Defined here as plain unions so the domain never imports Prisma's
 * generated enums (spec §21). Infrastructure maps between the two.
 */

export const TASK_COLUMNS = ['todo', 'doing', 'done'] as const;
export type TaskColumn = (typeof TASK_COLUMNS)[number];

export const TASK_STATES = [
  'ready',
  'in_progress',
  'blocked',
  'waiting_response',
  'waiting_definition',
  'waiting_dependency',
  'paused',
  'completed',
  'overdue',
] as const;
export type TaskState = (typeof TASK_STATES)[number];

export const TASK_PRIORITIES = ['low', 'medium', 'high'] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

/**
 * State a task is stamped with when it lands in a column via move/drag
 * (matches frontend COLUMN_DEFAULT_STATE).
 */
export const COLUMN_DEFAULT_STATE: Record<TaskColumn, TaskState> = {
  todo: 'ready',
  doing: 'in_progress',
  done: 'completed',
};
