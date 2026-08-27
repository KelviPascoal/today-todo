import { Inject, Injectable, Logger } from '@nestjs/common';
import { Task } from '../../domain/task.entity';
import { DailyCycleService } from '../../domain/daily-cycle.service';
import {
  TASK_REPOSITORY,
  TaskRepository,
} from '../../domain/task.repository';
import { todayLocalDate } from 'src/shared/utils/local-date';

export interface DailyCycleResult {
  date: string;
  removed: number;
  markedOverdue: number;
  survivors: Task[];
}

/**
 * Run the daily rollover for a client (spec §15, §26). Orchestration only:
 * the *rules* are in DailyCycleService, the *atomic write* is in the
 * repository (spec §34/§35).
 */
@Injectable()
export class ProcessDailyCycleUseCase {
  private readonly logger = new Logger(ProcessDailyCycleUseCase.name);
  private readonly dailyCycle = new DailyCycleService();

  constructor(
    @Inject(TASK_REPOSITORY) private readonly tasks: TaskRepository,
  ) {}

  async execute(clientId: string, today?: string): Promise<DailyCycleResult> {
    const targetDate = today ?? todayLocalDate();

    const all = await this.tasks.findAll(clientId);
    const plan = this.dailyCycle.plan(all, targetDate);

    if (plan.deleteIds.length > 0 || plan.updated.length > 0) {
      await this.tasks.runDailyCycle(clientId, {
        deleteIds: plan.deleteIds,
        updated: plan.updated,
      });
    }

    this.logger.log(
      `Daily cycle for client ${clientId} @ ${targetDate}: ` +
        `removed ${plan.deleteIds.length}, marked overdue ${plan.updated.length}`,
    );

    return {
      date: targetDate,
      removed: plan.deleteIds.length,
      markedOverdue: plan.updated.length,
      survivors: plan.survivors,
    };
  }
}
