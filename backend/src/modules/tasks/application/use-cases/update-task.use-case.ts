import { Inject, Injectable } from '@nestjs/common';
import { Task } from '../../domain/task.entity';
import { TaskPriority, TaskState } from '../../domain/task-enums';
import {
  TASK_REPOSITORY,
  TaskRepository,
} from '../../domain/task.repository';
import { TaskNotFoundError } from 'src/shared/errors/task-errors';

export interface UpdateTaskCommand {
  title?: string;
  description?: string | null;
  priority?: TaskPriority | null;
  state?: TaskState;
  tags?: string[];
  estimatedMinutes?: number | null;
  dueDate?: string;
}

/** Edit the user-controlled fields of a task (spec §22). The column/state
 *  coupling for `completed` is handled inside the entity. */
@Injectable()
export class UpdateTaskUseCase {
  constructor(
    @Inject(TASK_REPOSITORY) private readonly tasks: TaskRepository,
  ) {}

  async execute(
    clientId: string,
    id: string,
    command: UpdateTaskCommand,
  ): Promise<Task> {
    const task = await this.tasks.findById(clientId, id);
    if (!task) throw new TaskNotFoundError(id);

    task.edit(command);
    return this.tasks.update(task);
  }
}
