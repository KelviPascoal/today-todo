import { Inject, Injectable } from '@nestjs/common';
import { Task } from '../../domain/task.entity';
import { TaskColumn } from '../../domain/task-enums';
import {
  TASK_REPOSITORY,
  TaskRepository,
} from '../../domain/task.repository';
import { InvalidTaskOperationError } from 'src/shared/errors/task-errors';

/**
 * Persist a new within-column ordering (spec §36). The client sends the
 * full ordered id list for one column; positions become the array index.
 */
@Injectable()
export class ReorderTasksUseCase {
  constructor(
    @Inject(TASK_REPOSITORY) private readonly tasks: TaskRepository,
  ) {}

  async execute(
    clientId: string,
    column: TaskColumn,
    orderedIds: string[],
  ): Promise<Task[]> {
    const current = await this.tasks.findByColumn(clientId, column);
    const currentIds = new Set(current.map((t) => t.id));

    const sameSet =
      orderedIds.length === current.length &&
      new Set(orderedIds).size === orderedIds.length &&
      orderedIds.every((id) => currentIds.has(id));

    if (!sameSet) {
      throw new InvalidTaskOperationError(
        `"orderedIds" must list exactly the tasks currently in the "${column}" column`,
      );
    }

    const byId = new Map(current.map((t) => [t.id, t]));
    const ordered = orderedIds.map((id, index) => {
      const task = byId.get(id) as Task;
      task.setPosition(index);
      return task;
    });

    await this.tasks.savePositions(
      clientId,
      ordered.map((t) => ({ id: t.id, position: t.position })),
    );

    return ordered;
  }
}
