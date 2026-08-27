import { Inject, Injectable } from '@nestjs/common';
import { Task } from '../../domain/task.entity';
import {
  TASK_REPOSITORY,
  TaskRepository,
} from '../../domain/task.repository';

/** Return every task for the client, ordered by column then position. */
@Injectable()
export class ListTasksUseCase {
  constructor(
    @Inject(TASK_REPOSITORY) private readonly tasks: TaskRepository,
  ) {}

  execute(clientId: string): Promise<Task[]> {
    return this.tasks.findAll(clientId);
  }
}
