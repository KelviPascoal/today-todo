import { z } from 'zod';
import {
  TASK_COLUMNS,
  TASK_PRIORITIES,
  TASK_STATES,
} from '../../domain/task-enums';
import { isValidLocalDate } from 'src/shared/utils/local-date';

/**
 * Zod schemas for every externally-received payload (spec §28). The API
 * never trusts its input — these run in a ZodValidationPipe before any
 * use case sees the data, and produce the standard VALIDATION_ERROR
 * envelope on failure.
 */

const MAX_TITLE = 140;
const MAX_DESCRIPTION = 500;

const localDate = z
  .string()
  .refine(isValidLocalDate, { message: 'Expected a valid YYYY-MM-DD date' });

const column = z.enum(TASK_COLUMNS);
const state = z.enum(TASK_STATES);
const priority = z.enum(TASK_PRIORITIES);
const tags = z.array(z.string().trim().min(1)).max(20);
const estimatedMinutes = z.number().int().positive().max(100_000);

// --- POST /tasks -------------------------------------------------------------

export const createTaskSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(MAX_TITLE),
  description: z.string().trim().max(MAX_DESCRIPTION).optional(),
  column: column.optional(),
  state: state.optional(),
  priority: priority.optional(),
  tags: tags.optional(),
  estimatedMinutes: estimatedMinutes.optional(),
  // Defaults to the server's local day in the use case when omitted.
  dueDate: localDate.optional(),
});
export type CreateTaskInput = z.infer<typeof createTaskSchema>;

// --- PATCH /tasks/:id ------------------------------------------------------

export const updateTaskSchema = z
  .object({
    title: z.string().trim().min(1).max(MAX_TITLE),
    description: z.string().trim().max(MAX_DESCRIPTION).nullable(),
    priority: priority.nullable(),
    state,
    tags,
    estimatedMinutes: estimatedMinutes.nullable(),
    dueDate: localDate,
  })
  .partial()
  .refine((v) => Object.keys(v).length > 0, {
    message: 'Provide at least one field to update',
  });
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;

// --- PATCH /tasks/:id/move -----------------------------------------------

export const moveTaskSchema = z.object({
  column,
  /** Target index within the destination column; appends when omitted. */
  position: z.number().int().min(0).optional(),
});
export type MoveTaskInput = z.infer<typeof moveTaskSchema>;

// --- PATCH /tasks/:id/state ---------------------------------------------

export const updateTaskStateSchema = z.object({ state });
export type UpdateTaskStateInput = z.infer<typeof updateTaskStateSchema>;

// --- PATCH /tasks/reorder ---------------------------------------------------

export const reorderTasksSchema = z.object({
  column,
  /** Full ordered list of task ids for that column. */
  orderedIds: z.array(z.string().min(1)).min(1),
});
export type ReorderTasksInput = z.infer<typeof reorderTasksSchema>;

// --- POST /tasks/import ---------------------------------------------------

const importTaskSchema = z.object({
  id: z.string().min(1).optional(),
  title: z.string().trim().min(1).max(MAX_TITLE),
  description: z.string().trim().max(MAX_DESCRIPTION).optional(),
  column: column.optional(),
  state: state.optional(),
  priority: priority.optional(),
  tags: tags.optional(),
  estimatedMinutes: estimatedMinutes.optional(),
  dueDate: localDate.optional(),
  completedAt: z.string().datetime().optional(),
  overdueSince: localDate.optional(),
});

export const importTasksSchema = z
  .object({
    // Document-level date; each task's dueDate falls back to this.
    date: localDate.optional(),
    tasks: z.array(importTaskSchema).min(1, 'Provide at least one task'),
  })
  .refine((v) => v.date !== undefined || v.tasks.every((t) => t.dueDate), {
    message: 'Provide a document "date" or a "dueDate" on every task',
    path: ['date'],
  });
export type ImportTasksInput = z.infer<typeof importTasksSchema>;

// --- POST /daily/process --------------------------------------------------

export const processDailyCycleSchema = z
  .object({
    /** Client's local "today"; defaults to the server's local day (spec §39). */
    date: localDate.optional(),
  })
  .default({});
export type ProcessDailyCycleInput = z.infer<typeof processDailyCycleSchema>;
