import { Inject, Injectable } from '@nestjs/common';
import { Task } from '../../domain/task.entity';
import {
  TaskColumn,
  TaskPriority,
  TaskState,
} from '../../domain/task-enums';
import {
  TASK_REPOSITORY,
  TaskRepository,
} from '../../domain/task.repository';
import { todayLocalDate } from 'src/shared/utils/local-date';

export interface CreateTaskCommand {
  title: string;
  description?: string;
  column?: TaskColumn;
  state?: TaskState;
  priority?: TaskPriority;
  tags?: string[];
  estimatedMinutes?: number;
  dueDate?: string;
}

/** Create a single task (spec §22). New cards default to the `todo` column
 *  and today's local date, matching the MVP's "add task" form. */
@Injectable()
export class CreateTaskUseCase {
  constructor(
    @Inject(TASK_REPOSITORY) private readonly tasks: TaskRepository,
  ) {}

  async execute(clientId: string, command: CreateTaskCommand): Promise<Task> {
    const column = command.column ?? 'todo';
    const nextPosition = (await this.tasks.maxPosition(clientId, column)) + 1;

    const task = Task.create({
      clientId,
      title: command.title,
      description: command.description ?? null,
      column,
      state: command.state,
      priority: command.priority ?? null,
      tags: command.tags,
      estimatedMinutes: command.estimatedMinutes ?? null,
      dueDate: command.dueDate ?? todayLocalDate(),
      position: nextPosition,
    });

    return this.tasks.create(task);
  }
}
