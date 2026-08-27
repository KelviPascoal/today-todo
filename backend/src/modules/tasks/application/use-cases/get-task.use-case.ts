import { Inject, Injectable } from '@nestjs/common';
import { Task } from '../../domain/task.entity';
import {
  TASK_REPOSITORY,
  TaskRepository,
} from '../../domain/task.repository';
import { TaskNotFoundError } from 'src/shared/errors/task-errors';

/** Fetch one task or fail with TASK_NOT_FOUND (spec §29). */
@Injectable()
export class GetTaskUseCase {
  constructor(
    @Inject(TASK_REPOSITORY) private readonly tasks: TaskRepository,
  ) {}

  async execute(clientId: string, id: string): Promise<Task> {
    const task = await this.tasks.findById(clientId, id);
    if (!task) throw new TaskNotFoundError(id);
    return task;
  }
}
