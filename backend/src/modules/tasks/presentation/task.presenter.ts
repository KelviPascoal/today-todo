import { ApiProperty } from '@nestjs/swagger';
import { Task } from '../domain/task.entity';
import {
  TaskColumn,
  TaskPriority,
  TaskState,
} from '../domain/task-enums';
import { todayLocalDate } from 'src/shared/utils/local-date';

/**
 * Outward shape of a task (spec §32). Domain entities are never returned
 * directly. Field names match the frontend MVP's `TodoTask` so STEP 2
 * integration is a drop-in; `position` / `overdue` / timestamps are the
 * additions the backend owns.
 */
export class TaskResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty() title!: string;
  @ApiProperty({ nullable: true }) description!: string | null;
  @ApiProperty({ enum: ['todo', 'doing', 'done'] }) column!: TaskColumn;
  @ApiProperty() state!: TaskState;
  @ApiProperty({ nullable: true, enum: ['low', 'medium', 'high'] })
  priority!: TaskPriority | null;
  @ApiProperty({ type: [String] }) tags!: string[];
  @ApiProperty({ nullable: true }) estimatedMinutes!: number | null;
  @ApiProperty({ example: '2026-08-27' }) dueDate!: string;
  @ApiProperty({ nullable: true }) completedAt!: string | null;
  @ApiProperty({ nullable: true }) overdueSince!: string | null;
  @ApiProperty() position!: number;
  @ApiProperty({ description: 'Derived: past due and not yet done' })
  overdue!: boolean;
  @ApiProperty() createdAt!: string;
  @ApiProperty() updatedAt!: string;
}

/** Map a domain Task to its API representation. */
export function presentTask(
  task: Task,
  today: string = todayLocalDate(),
): TaskResponseDto {
  const p = task.toPrimitives();
  return {
    id: p.id,
    title: p.title,
    description: p.description,
    column: p.column,
    state: p.state,
    priority: p.priority,
    tags: p.tags,
    estimatedMinutes: p.estimatedMinutes,
    dueDate: p.dueDate,
    completedAt: p.completedAt ? p.completedAt.toISOString() : null,
    overdueSince: p.overdueSince,
    position: p.position,
    overdue: task.isOverdue(today),
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  };
}

export function presentTasks(
  tasks: Task[],
  today: string = todayLocalDate(),
): TaskResponseDto[] {
  return tasks.map((t) => presentTask(t, today));
}
