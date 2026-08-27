import { Task } from 'src/modules/tasks/domain/task.entity';
import { TaskColumn } from 'src/modules/tasks/domain/task-enums';
import { TaskRepository } from 'src/modules/tasks/domain/task.repository';

/**
 * In-memory TaskRepository for use-case tests — exercises the real
 * application logic without a database (spec §46, "Repository: média").
 */
export class InMemoryTaskRepository implements TaskRepository {
  private store = new Map<string, Task>();

  seed(tasks: Task[]): void {
    for (const t of tasks) this.store.set(t.id, t);
  }

  all(): Task[] {
    return [...this.store.values()];
  }

  async findAll(clientId: string): Promise<Task[]> {
    return this.all()
      .filter((t) => t.clientId === clientId)
      .sort((a, b) => a.position - b.position);
  }

  async findById(clientId: string, id: string): Promise<Task | null> {
    const t = this.store.get(id);
    return t && t.clientId === clientId ? t : null;
  }

  async findByColumn(clientId: string, column: TaskColumn): Promise<Task[]> {
    return (await this.findAll(clientId)).filter((t) => t.column === column);
  }

  async create(task: Task): Promise<Task> {
    this.store.set(task.id, task);
    return task;
  }

  async update(task: Task): Promise<Task> {
    this.store.set(task.id, task);
    return task;
  }

  async delete(clientId: string, id: string): Promise<void> {
    const t = this.store.get(id);
    if (t && t.clientId === clientId) this.store.delete(id);
  }

  async createMany(tasks: Task[]): Promise<Task[]> {
    for (const t of tasks) this.store.set(t.id, t);
    return tasks;
  }

  async savePositions(
    clientId: string,
    positions: { id: string; position: number }[],
  ): Promise<void> {
    for (const p of positions) {
      const t = this.store.get(p.id);
      if (t && t.clientId === clientId) t.setPosition(p.position);
    }
  }

  async runDailyCycle(
    clientId: string,
    changes: { deleteIds: string[]; updated: Task[] },
  ): Promise<void> {
    for (const id of changes.deleteIds) {
      const t = this.store.get(id);
      if (t && t.clientId === clientId) this.store.delete(id);
    }
    for (const t of changes.updated) this.store.set(t.id, t);
  }

  async maxPosition(clientId: string, column: TaskColumn): Promise<number> {
    const positions = (await this.findByColumn(clientId, column)).map(
      (t) => t.position,
    );
    return positions.length ? Math.max(...positions) : -1;
  }
}
