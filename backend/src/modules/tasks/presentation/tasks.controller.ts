import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ClientId } from 'src/shared/client-id/client-id.decorator';
import { ZodValidationPipe } from 'src/shared/pipes/zod-validation.pipe';

import { CreateTaskUseCase } from '../application/use-cases/create-task.use-case';
import { DeleteTaskUseCase } from '../application/use-cases/delete-task.use-case';
import { GetTaskUseCase } from '../application/use-cases/get-task.use-case';
import { ImportTasksUseCase } from '../application/use-cases/import-tasks.use-case';
import { ListTasksUseCase } from '../application/use-cases/list-tasks.use-case';
import { MoveTaskUseCase } from '../application/use-cases/move-task.use-case';
import { ReorderTasksUseCase } from '../application/use-cases/reorder-tasks.use-case';
import { UpdateTaskStateUseCase } from '../application/use-cases/update-task-state.use-case';
import { UpdateTaskUseCase } from '../application/use-cases/update-task.use-case';

import { presentTask, presentTasks, TaskResponseDto } from './task.presenter';
import {
  createTaskSchema,
  CreateTaskInput,
  importTasksSchema,
  ImportTasksInput,
  moveTaskSchema,
  MoveTaskInput,
  reorderTasksSchema,
  ReorderTasksInput,
  updateTaskSchema,
  UpdateTaskInput,
  updateTaskStateSchema,
  UpdateTaskStateInput,
} from './schemas/task.schemas';

/**
 * HTTP surface for tasks (spec §24/§25). Controllers stay thin: resolve the
 * client id, validate the payload with a Zod pipe, delegate to a use case,
 * present the result. No business logic here.
 */
@ApiTags('tasks')
@Controller('tasks')
export class TasksController {
  constructor(
    private readonly listTasks: ListTasksUseCase,
    private readonly getTask: GetTaskUseCase,
    private readonly createTask: CreateTaskUseCase,
    private readonly updateTask: UpdateTaskUseCase,
    private readonly deleteTask: DeleteTaskUseCase,
    private readonly moveTask: MoveTaskUseCase,
    private readonly updateTaskState: UpdateTaskStateUseCase,
    private readonly reorderTasks: ReorderTasksUseCase,
    private readonly importTasks: ImportTasksUseCase,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List all tasks for the client' })
  async list(@ClientId() clientId: string): Promise<TaskResponseDto[]> {
    return presentTasks(await this.listTasks.execute(clientId));
  }

  // Static paths declared before ":id" so they are not swallowed by it.

  @Post('import')
  @ApiOperation({ summary: 'Bulk import tasks from a JSON document' })
  async import(
    @ClientId() clientId: string,
    @Body(new ZodValidationPipe(importTasksSchema)) body: ImportTasksInput,
  ): Promise<TaskResponseDto[]> {
    const created = await this.importTasks.execute(clientId, body);
    return presentTasks(created);
  }

  @Patch('reorder')
  @ApiOperation({ summary: 'Persist a new within-column ordering' })
  async reorder(
    @ClientId() clientId: string,
    @Body(new ZodValidationPipe(reorderTasksSchema)) body: ReorderTasksInput,
  ): Promise<TaskResponseDto[]> {
    const ordered = await this.reorderTasks.execute(
      clientId,
      body.column,
      body.orderedIds,
    );
    return presentTasks(ordered);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single task' })
  async get(
    @ClientId() clientId: string,
    @Param('id') id: string,
  ): Promise<TaskResponseDto> {
    return presentTask(await this.getTask.execute(clientId, id));
  }

  @Post()
  @ApiOperation({ summary: 'Create a task' })
  async create(
    @ClientId() clientId: string,
    @Body(new ZodValidationPipe(createTaskSchema)) body: CreateTaskInput,
  ): Promise<TaskResponseDto> {
    return presentTask(await this.createTask.execute(clientId, body));
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Edit a task' })
  async update(
    @ClientId() clientId: string,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateTaskSchema)) body: UpdateTaskInput,
  ): Promise<TaskResponseDto> {
    return presentTask(await this.updateTask.execute(clientId, id, body));
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Delete a task permanently' })
  async remove(
    @ClientId() clientId: string,
    @Param('id') id: string,
  ): Promise<void> {
    await this.deleteTask.execute(clientId, id);
  }

  @Patch(':id/move')
  @ApiOperation({ summary: 'Move a task to another column' })
  async move(
    @ClientId() clientId: string,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(moveTaskSchema)) body: MoveTaskInput,
  ): Promise<TaskResponseDto> {
    return presentTask(await this.moveTask.execute(clientId, id, body));
  }

  @Patch(':id/state')
  @ApiOperation({ summary: 'Change only the contextual state of a task' })
  async setState(
    @ClientId() clientId: string,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateTaskStateSchema))
    body: UpdateTaskStateInput,
  ): Promise<TaskResponseDto> {
    return presentTask(
      await this.updateTaskState.execute(clientId, id, body.state),
    );
  }
}
