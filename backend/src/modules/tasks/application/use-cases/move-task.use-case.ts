import { Inject, Injectable } from '@nestjs/common';
import { Task } from '../../domain/task.entity';
import { TaskColumn } from '../../domain/task-enums';
import {
  TASK_REPOSITORY,
  TaskRepository,
} from '../../domain/task.repository';
import { TaskNotFoundError } from 'src/shared/errors/task-errors';
import { todayLocalDate } from 'src/shared/utils/local-date';

export interface MoveTaskCommand {
  column: TaskColumn;
  /** Target index in the destination column; appends when omitted. */
  position?: number;
}

/**
 * Move a card between columns and persist its new order (spec §37, §54).
 * The column/state transition lives in the entity; this use case owns the
 * "where in the list does it land" part and keeps positions dense.
 */
@Injectable()
export class MoveTaskUseCase {
  constructor(
    @Inject(TASK_REPOSITORY) private readonly tasks: TaskRepository,
  ) {}

  async execute(
    clientId: string,
    id: string,
    command: MoveTaskCommand,
  ): Promise<Task> {
    const task = await this.tasks.findById(clientId, id);
    if (!task) throw new TaskNotFoundError(id);

    const today = todayLocalDate();
    const sourceColumn = task.column;
    task.moveTo(command.column, today);

    // Rebuild the destination column's order with the task inserted.
    const destination = (await this.tasks.findByColumn(clientId, command.column))
      .filter((t) => t.id !== id)
      .sort((a, b) => a.position - b.position);

    const index =
      command.position === undefined
        ? destination.length
        : Math.max(0, Math.min(command.position, destination.length));
    destination.splice(index, 0, task);
    destination.forEach((t, i) => t.setPosition(i));

    // Persist the moved task (column + state + position) then the sibling
    // positions in one batch.
    await this.tasks.update(task);
    await this.tasks.savePositions(
      clientId,
      destination.map((t) => ({ id: t.id, position: t.position })),
    );

    // Close the gap left in the source column.
    if (sourceColumn !== command.column) {
      const remaining = (await this.tasks.findByColumn(clientId, sourceColumn))
        .sort((a, b) => a.position - b.position)
        .map((t, i) => {
          t.setPosition(i);
          return { id: t.id, position: i };
        });
      if (remaining.length > 0) {
        await this.tasks.savePositions(clientId, remaining);
      }
    }

    return task;
  }
}
