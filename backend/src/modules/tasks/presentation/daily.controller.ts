import { Body, Controller, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ClientId } from 'src/shared/client-id/client-id.decorator';
import { ZodValidationPipe } from 'src/shared/pipes/zod-validation.pipe';
import { ProcessDailyCycleUseCase } from '../application/use-cases/process-daily-cycle.use-case';
import { presentTasks, TaskResponseDto } from './task.presenter';
import {
  processDailyCycleSchema,
  ProcessDailyCycleInput,
} from './schemas/task.schemas';

interface DailyCycleResponse {
  date: string;
  removed: number;
  markedOverdue: number;
  tasks: TaskResponseDto[];
}

/**
 * The daily lifecycle endpoint (spec §26). Kept separate from /tasks
 * because it is a distinct concept ("turn the day"), but it lives in the
 * tasks module since it operates purely on tasks.
 */
@ApiTags('daily')
@Controller('daily')
export class DailyController {
  constructor(private readonly processDailyCycle: ProcessDailyCycleUseCase) {}

  @Post('process')
  @ApiOperation({
    summary:
      'Run the daily rollover: drop completed tasks, flag unfinished ones as overdue',
  })
  async process(
    @ClientId() clientId: string,
    @Body(new ZodValidationPipe(processDailyCycleSchema))
    body: ProcessDailyCycleInput,
  ): Promise<DailyCycleResponse> {
    const result = await this.processDailyCycle.execute(clientId, body.date);
    return {
      date: result.date,
      removed: result.removed,
      markedOverdue: result.markedOverdue,
      tasks: presentTasks(result.survivors, result.date),
    };
  }
}
