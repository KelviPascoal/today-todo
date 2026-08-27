import { Task } from './task.entity';
import { TaskColumn } from './task-enums';

/**
 * Persistence abstraction the application layer depends on (spec §33).
 * The concrete implementation (PrismaTaskRepository) lives in infrastructure.
 *
 * Every method is scoped by `clientId` so one client can never read or
 * mutate another client's tasks (spec §18).
 */
export interface TaskRepository {
  findAll(clientId: string): Promise<Task[]>;

  findById(clientId: string, id: string): Promise<Task | null>;

  findByColumn(clientId: string, column: TaskColumn): Promise<Task[]>;

  create(task: Task): Promise<Task>;

  update(task: Task): Promise<Task>;

  delete(clientId: string, id: string): Promise<void>;

  /** Bulk insert used by the import flow, wrapped in a transaction. */
  createMany(tasks: Task[]): Promise<Task[]>;

  /** Persist new positions for several tasks atomically (reorder). */
  savePositions(
    clientId: string,
    positions: { id: string; position: number }[],
  ): Promise<void>;

  /**
   * The daily-cycle write: delete the given ids and update the given tasks
   * in one transaction (spec §34/§35).
   */
  runDailyCycle(
    clientId: string,
    changes: { deleteIds: string[]; updated: Task[] },
  ): Promise<void>;

  /** Highest `position` currently used in a column (for appending). */
  maxPosition(clientId: string, column: TaskColumn): Promise<number>;
}

/** DI token — interfaces don't exist at runtime. */
export const TASK_REPOSITORY = Symbol('TASK_REPOSITORY');
