import { Task } from './task.entity';

export interface DailyCyclePlan {
  /** Completed tasks to remove from the active set. */
  deleteIds: string[];
  /** Unfinished tasks whose rollover state changed and must be persisted. */
  updated: Task[];
  /** Every task that survives into the new day (for the response body). */
  survivors: Task[];
}

/**
 * Pure domain service that encodes the single most important rule of the
 * product (spec §15-17): what happens to a client's tasks when the day turns.
 *
 *   - `done` tasks     -> dropped from the active set (physically deleted;
 *                         acceptable for a project this small, but the
 *                         decision is encapsulated here, not in a controller).
 *   - unfinished tasks -> always survive; flagged `overdue` once their due
 *                         date has passed, preserving `dueDate` and stamping
 *                         `overdueSince`.
 *
 * It only decides *what* should change. Persisting the plan atomically is
 * the repository's job (spec §34/§35).
 */
export class DailyCycleService {
  plan(tasks: Task[], today: string): DailyCyclePlan {
    const deleteIds: string[] = [];
    const updated: Task[] = [];
    const survivors: Task[] = [];

    for (const task of tasks) {
      if (task.isCompleted()) {
        deleteIds.push(task.id);
        continue;
      }

      const before = task.toPrimitives();
      task.applyDailyRollover(today);
      const after = task.toPrimitives();

      if (
        before.state !== after.state ||
        before.overdueSince !== after.overdueSince
      ) {
        updated.push(task);
      }
      survivors.push(task);
    }

    return { deleteIds, updated, survivors };
  }
}
