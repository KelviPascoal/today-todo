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
import { ValidationError } from 'src/shared/errors/task-errors';
import { todayLocalDate } from 'src/shared/utils/local-date';

export interface ImportTaskItem {
  id?: string;
  title: string;
  description?: string;
  column?: TaskColumn;
  state?: TaskState;
  priority?: TaskPriority;
  tags?: string[];
  estimatedMinutes?: number;
  dueDate?: string;
  completedAt?: string;
  overdueSince?: string;
}

export interface ImportTasksCommand {
  date?: string;
  tasks: ImportTaskItem[];
}

/**
 * Bulk import — the product's main onboarding path (spec §27, §55). Each
 * task's `dueDate` falls back to the document `date`; positions continue
 * after whatever the column already holds. Persisted in one transaction
 * (spec §34) so a partial import can never happen.
 */
@Injectable()
export class ImportTasksUseCase {
  constructor(
    @Inject(TASK_REPOSITORY) private readonly tasks: TaskRepository,
  ) {}

  async execute(
    clientId: string,
    command: ImportTasksCommand,
  ): Promise<Task[]> {
    this.assertNoDuplicateIds(command.tasks);

    const fallbackDate = command.date ?? todayLocalDate();

    // Next free position per column, so imported cards land after existing ones.
    const nextPosition: Record<TaskColumn, number> = {
      todo: (await this.tasks.maxPosition(clientId, 'todo')) + 1,
      doing: (await this.tasks.maxPosition(clientId, 'doing')) + 1,
      done: (await this.tasks.maxPosition(clientId, 'done')) + 1,
    };

    const entities = command.tasks.map((item) => {
      const column = item.column ?? 'todo';
      return Task.create({
        clientId,
        id: item.id,
        title: item.title,
        description: item.description ?? null,
        column,
        state: item.state,
        priority: item.priority ?? null,
        tags: item.tags,
        estimatedMinutes: item.estimatedMinutes ?? null,
        dueDate: item.dueDate ?? fallbackDate,
        completedAt: item.completedAt ? new Date(item.completedAt) : null,
        overdueSince: item.overdueSince ?? null,
        position: nextPosition[column]++,
      });
    });

    return this.tasks.createMany(entities);
  }

  private assertNoDuplicateIds(items: ImportTaskItem[]): void {
    const seen = new Set<string>();
    for (const item of items) {
      if (item.id === undefined) continue;
      if (seen.has(item.id)) {
        throw new ValidationError([
          { field: 'tasks', message: `Duplicate task id "${item.id}" in payload` },
        ]);
      }
      seen.add(item.id);
    }
  }
}
