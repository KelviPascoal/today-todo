import { Inject, Injectable } from '@nestjs/common';
import { Task } from '../../domain/task.entity';
import { TaskState } from '../../domain/task-enums';
import {
  TASK_REPOSITORY,
  TaskRepository,
} from '../../domain/task.repository';
import { TaskNotFoundError } from 'src/shared/errors/task-errors';

/**
 * Change only the contextual state of a task (spec §13) — e.g. marking a
 * card in `doing` as `blocked` or `waiting_response` without moving it.
 */
@Injectable()
export class UpdateTaskStateUseCase {
  constructor(
    @Inject(TASK_REPOSITORY) private readonly tasks: TaskRepository,
  ) {}

  async execute(
    clientId: string,
    id: string,
    state: TaskState,
  ): Promise<Task> {
    const task = await this.tasks.findById(clientId, id);
    if (!task) throw new TaskNotFoundError(id);

    task.changeState(state);
    return this.tasks.update(task);
  }
}
