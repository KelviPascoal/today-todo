import { randomUUID } from 'node:crypto';
import { isBeforeToday } from 'src/shared/utils/local-date';
import {
  COLUMN_DEFAULT_STATE,
  TaskColumn,
  TaskPriority,
  TaskState,
} from './task-enums';

/**
 * Plain data held by a Task. Nullable fields use `null` (not `undefined`)
 * to line up with how Prisma returns rows.
 */
export interface TaskProps {
  id: string;
  clientId: string;
  title: string;
  description: string | null;
  column: TaskColumn;
  state: TaskState;
  priority: TaskPriority | null;
  tags: string[];
  estimatedMinutes: number | null;
  dueDate: string;
  completedAt: Date | null;
  overdueSince: string | null;
  position: number;
  createdAt: Date;
  updatedAt: Date;
}

/** Fields accepted when creating a brand-new task. */
export interface NewTaskInput {
  clientId: string;
  title: string;
  description?: string | null;
  column?: TaskColumn;
  state?: TaskState;
  priority?: TaskPriority | null;
  tags?: string[];
  estimatedMinutes?: number | null;
  dueDate: string;
  position?: number;
  /** Preserve an id supplied by an import payload when present. */
  id?: string;
  completedAt?: Date | null;
  overdueSince?: string | null;
}

/**
 * The Task aggregate. All state transitions that matter to the product
 * live here as methods (spec §21) — moving between columns, changing the
 * contextual state, and the per-task half of the daily rollover. The
 * entity knows nothing about HTTP, Prisma or Nest.
 */
export class Task {
  private constructor(private props: TaskProps) {}

  // --- construction -------------------------------------------------------

  static create(input: NewTaskInput): Task {
    const now = new Date();
    const column = input.column ?? 'todo';
    return new Task({
      id: input.id ?? randomUUID(),
      clientId: input.clientId,
      title: input.title.trim(),
      description: normalizeOptionalText(input.description),
      column,
      // If the payload didn't pin a state, derive it from the column.
      state: input.state ?? COLUMN_DEFAULT_STATE[column],
      priority: input.priority ?? null,
      tags: input.tags ?? [],
      estimatedMinutes: input.estimatedMinutes ?? null,
      dueDate: input.dueDate,
      completedAt:
        input.completedAt ?? (column === 'done' ? now : null),
      overdueSince: input.overdueSince ?? null,
      position: input.position ?? 0,
      createdAt: now,
      updatedAt: now,
    });
  }

  /** Rehydrate an entity from persisted data (repository use only). */
  static fromPersistence(props: TaskProps): Task {
    return new Task({ ...props });
  }

  toPrimitives(): TaskProps {
    return { ...this.props };
  }

  get id(): string {
    return this.props.id;
  }

  get clientId(): string {
    return this.props.clientId;
  }

  get title(): string {
    return this.props.title;
  }

  get column(): TaskColumn {
    return this.props.column;
  }

  get state(): TaskState {
    return this.props.state;
  }

  get dueDate(): string {
    return this.props.dueDate;
  }

  get position(): number {
    return this.props.position;
  }

  // --- behaviour ---------------------------------------------------------

  /**
   * Edit the user-controlled fields (title, description, priority, tags,
   * estimate, explicit state). Mirrors the frontend edit form: choosing
   * `completed` also files the card under `done`; clearing it while the
   * card sat in `done` sends it back to `todo`.
   */
  edit(patch: {
    title?: string;
    description?: string | null;
    priority?: TaskPriority | null;
    tags?: string[];
    estimatedMinutes?: number | null;
    state?: TaskState;
    dueDate?: string;
  }): void {
    if (patch.title !== undefined) this.props.title = patch.title.trim();
    if (patch.description !== undefined)
      this.props.description = normalizeOptionalText(patch.description);
    if (patch.priority !== undefined) this.props.priority = patch.priority;
    if (patch.tags !== undefined) this.props.tags = patch.tags;
    if (patch.estimatedMinutes !== undefined)
      this.props.estimatedMinutes = patch.estimatedMinutes;
    if (patch.dueDate !== undefined) this.props.dueDate = patch.dueDate;

    if (patch.state !== undefined) this.changeState(patch.state);

    this.touch();
  }

  /**
   * Move the card to another column (spec §37). Same-column moves are a
   * pure reorder and change nothing here (position is handled separately).
   */
  moveTo(column: TaskColumn, today: string): void {
    if (column === this.props.column) return;

    this.props.column = column;

    if (column === 'done') {
      this.props.state = 'completed';
      this.props.completedAt = new Date();
    } else if (column === 'doing') {
      this.props.state = 'in_progress';
      this.props.completedAt = null;
    } else {
      // Back to "todo": keep the overdue treatment if it still applies.
      this.props.state = isBeforeToday(this.props.dueDate, today)
        ? 'overdue'
        : 'ready';
      this.props.completedAt = null;
    }

    this.touch();
  }

  /**
   * Change only the contextual state (spec §13). Column and state are
   * separate responsibilities, but the two "terminal" states stay in sync
   * with the column, exactly like the MVP.
   */
  changeState(state: TaskState): void {
    const wasInDone = this.props.column === 'done';
    this.props.state = state;

    if (state === 'completed') {
      this.props.column = 'done';
      this.props.completedAt = this.props.completedAt ?? new Date();
    } else if (wasInDone) {
      this.props.column = 'todo';
      this.props.completedAt = null;
    }

    this.touch();
  }

  setPosition(position: number): void {
    this.props.position = position;
    this.touch();
  }

  /** True when the card should carry the overdue treatment (spec §38). */
  isOverdue(today: string): boolean {
    return (
      this.props.column !== 'done' && isBeforeToday(this.props.dueDate, today)
    );
  }

  /** True when the task sits in the `done` column. */
  isCompleted(): boolean {
    return this.props.column === 'done';
  }

  /**
   * Per-task daily rollover (spec §15/§16). Unfinished tasks never vanish;
   * once their due date has passed they are flagged overdue. Tasks in
   * `todo` take `state = 'overdue'`; tasks already being worked on in
   * `doing` keep their real state and only record `overdueSince`, so the
   * user doesn't lose the context of what they were doing (matches the
   * MVP's rollover.ts).
   */
  applyDailyRollover(today: string): void {
    if (!this.isOverdue(today)) return;

    if (this.props.column === 'todo') {
      this.props.state = 'overdue';
    }
    this.props.overdueSince = this.props.overdueSince ?? today;
    this.touch();
  }

  private touch(): void {
    this.props.updatedAt = new Date();
  }
}

function normalizeOptionalText(value: string | null | undefined): string | null {
  if (value === undefined || value === null) return null;
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
}
