import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from 'src/shared/prisma/prisma.service';
import { InvalidTaskOperationError } from 'src/shared/errors/task-errors';
import { Task } from '../domain/task.entity';
import { TaskColumn } from '../domain/task-enums';
import { TaskRepository } from '../domain/task.repository';
import { toCreateInput, toDomain, toUpdateData } from './task.mapper';

/**
 * The only class that runs Prisma queries for tasks (spec §23). Implements
 * the domain's TaskRepository port; multi-row writes use `$transaction`
 * so the database is never left half-updated (spec §34/§35).
 */
@Injectable()
export class PrismaTaskRepository implements TaskRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(clientId: string): Promise<Task[]> {
    const rows = await this.prisma.task.findMany({
      where: { clientId },
      orderBy: [{ column: 'asc' }, { position: 'asc' }],
    });
    return rows.map(toDomain);
  }

  async findById(clientId: string, id: string): Promise<Task | null> {
    const row = await this.prisma.task.findFirst({ where: { id, clientId } });
    return row ? toDomain(row) : null;
  }

  async findByColumn(clientId: string, column: TaskColumn): Promise<Task[]> {
    const rows = await this.prisma.task.findMany({
      where: { clientId, column },
      orderBy: { position: 'asc' },
    });
    return rows.map(toDomain);
  }

  async create(task: Task): Promise<Task> {
    try {
      const row = await this.prisma.task.create({ data: toCreateInput(task) });
      return toDomain(row);
    } catch (error) {
      throw this.rethrow(error);
    }
  }

  async update(task: Task): Promise<Task> {
    const row = await this.prisma.task.update({
      where: { id: task.id },
      data: toUpdateData(task),
    });
    return toDomain(row);
  }

  async delete(clientId: string, id: string): Promise<void> {
    await this.prisma.task.deleteMany({ where: { id, clientId } });
  }

  async createMany(tasks: Task[]): Promise<Task[]> {
    try {
      // Use createMany-in-transaction (not `createMany`) so we get the rows back.
      const rows = await this.prisma.$transaction(
        tasks.map((task) =>
          this.prisma.task.create({ data: toCreateInput(task) }),
        ),
      );
      return rows.map(toDomain);
    } catch (error) {
      throw this.rethrow(error);
    }
  }

  async savePositions(
    clientId: string,
    positions: { id: string; position: number }[],
  ): Promise<void> {
    if (positions.length === 0) return;
    await this.prisma.$transaction(
      positions.map((p) =>
        this.prisma.task.updateMany({
          where: { id: p.id, clientId },
          data: { position: p.position },
        }),
      ),
    );
  }

  async runDailyCycle(
    clientId: string,
    changes: { deleteIds: string[]; updated: Task[] },
  ): Promise<void> {
    const ops: Prisma.PrismaPromise<unknown>[] = [];

    if (changes.deleteIds.length > 0) {
      ops.push(
        this.prisma.task.deleteMany({
          where: { clientId, id: { in: changes.deleteIds } },
        }),
      );
    }

    for (const task of changes.updated) {
      const p = task.toPrimitives();
      ops.push(
        this.prisma.task.updateMany({
          where: { id: p.id, clientId },
          data: {
            state: p.state,
            overdueSince: p.overdueSince,
            updatedAt: p.updatedAt,
          },
        }),
      );
    }

    if (ops.length > 0) {
      await this.prisma.$transaction(ops);
    }
  }

  async maxPosition(clientId: string, column: TaskColumn): Promise<number> {
    const result = await this.prisma.task.aggregate({
      where: { clientId, column },
      _max: { position: true },
    });
    // -1 so the first task in a column gets position 0 (caller adds 1).
    return result._max.position ?? -1;
  }

  /** Map known Prisma errors to domain errors; rethrow the rest untouched. */
  private rethrow(error: unknown): unknown {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      return new InvalidTaskOperationError(
        'A task with the same id already exists',
      );
    }
    return error;
  }
}
