import { Inject, Injectable } from '@nestjs/common';
import {
  TASK_REPOSITORY,
  TaskRepository,
} from '../../domain/task.repository';
import { TaskNotFoundError } from 'src/shared/errors/task-errors';

/** Permanently delete a task (spec §22). Distinct from the daily-cycle
 *  "remove from active set" — this is an explicit user action. */
@Injectable()
export class DeleteTaskUseCase {
  constructor(
    @Inject(TASK_REPOSITORY) private readonly tasks: TaskRepository,
  ) {}

  async execute(clientId: string, id: string): Promise<void> {
    const task = await this.tasks.findById(clientId, id);
    if (!task) throw new TaskNotFoundError(id);
    await this.tasks.delete(clientId, id);
  }
}
