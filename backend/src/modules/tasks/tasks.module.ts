import { Module } from '@nestjs/common';
import { TASK_REPOSITORY } from './domain/task.repository';
import { PrismaTaskRepository } from './infrastructure/prisma-task.repository';

import { CreateTaskUseCase } from './application/use-cases/create-task.use-case';
import { DeleteTaskUseCase } from './application/use-cases/delete-task.use-case';
import { GetTaskUseCase } from './application/use-cases/get-task.use-case';
import { ImportTasksUseCase } from './application/use-cases/import-tasks.use-case';
import { ListTasksUseCase } from './application/use-cases/list-tasks.use-case';
import { MoveTaskUseCase } from './application/use-cases/move-task.use-case';
import { ProcessDailyCycleUseCase } from './application/use-cases/process-daily-cycle.use-case';
import { ReorderTasksUseCase } from './application/use-cases/reorder-tasks.use-case';
import { UpdateTaskStateUseCase } from './application/use-cases/update-task-state.use-case';
import { UpdateTaskUseCase } from './application/use-cases/update-task.use-case';

import { TasksController } from './presentation/tasks.controller';
import { DailyController } from './presentation/daily.controller';

/**
 * Tasks module — wires the four layers together (spec §19/§20):
 *
 *   presentation   TasksController, DailyController
 *   application    *UseCase
 *   domain         Task, DailyCycleService, TaskRepository (port)
 *   infrastructure PrismaTaskRepository (adapter, bound to the port token)
 */
@Module({
  controllers: [TasksController, DailyController],
  providers: [
    { provide: TASK_REPOSITORY, useClass: PrismaTaskRepository },
    CreateTaskUseCase,
    ListTasksUseCase,
    GetTaskUseCase,
    UpdateTaskUseCase,
    DeleteTaskUseCase,
    MoveTaskUseCase,
    UpdateTaskStateUseCase,
    ReorderTasksUseCase,
    ImportTasksUseCase,
    ProcessDailyCycleUseCase,
  ],
})
export class TasksModule {}
