import { Prisma, Task as TaskRow } from '@prisma/client';
import { Task } from '../domain/task.entity';
import {
  TaskColumn,
  TaskPriority,
  TaskState,
} from '../domain/task-enums';

/**
 * Translation layer between the Prisma row shape and the domain entity.
 * The domain enums are structurally identical to Prisma's generated ones,
 * so this is mostly a re-labelling — but keeping it explicit is what lets
 * the domain stay Prisma-free (spec §21/§23).
 */

export function toDomain(row: TaskRow): Task {
  return Task.fromPersistence({
    id: row.id,
    clientId: row.clientId,
    title: row.title,
    description: row.description,
    column: row.column as TaskColumn,
    state: row.state as TaskState,
    priority: row.priority as TaskPriority | null,
    tags: row.tags,
    estimatedMinutes: row.estimatedMinutes,
    dueDate: row.dueDate,
    completedAt: row.completedAt,
    overdueSince: row.overdueSince,
    position: row.position,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  });
}

export function toCreateInput(task: Task): Prisma.TaskUncheckedCreateInput {
  const p = task.toPrimitives();
  return {
    id: p.id,
    clientId: p.clientId,
    title: p.title,
    description: p.description,
    column: p.column,
    state: p.state,
    priority: p.priority,
    tags: p.tags,
    estimatedMinutes: p.estimatedMinutes,
    dueDate: p.dueDate,
    completedAt: p.completedAt,
    overdueSince: p.overdueSince,
    position: p.position,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  };
}

/** Fields safe to overwrite on update (never id / clientId / createdAt). */
export function toUpdateData(task: Task): Prisma.TaskUncheckedUpdateInput {
  const p = task.toPrimitives();
  return {
    title: p.title,
    description: p.description,
    column: p.column,
    state: p.state,
    priority: p.priority,
    tags: p.tags,
    estimatedMinutes: p.estimatedMinutes,
    dueDate: p.dueDate,
    completedAt: p.completedAt,
    overdueSince: p.overdueSince,
    position: p.position,
    updatedAt: p.updatedAt,
  };
}
