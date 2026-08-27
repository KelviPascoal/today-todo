import { Task, NewTaskInput } from 'src/modules/tasks/domain/task.entity';

/** Build a Task with sensible defaults; override anything per test. */
export function makeTask(overrides: Partial<NewTaskInput> = {}): Task {
  return Task.create({
    clientId: 'client-1',
    title: 'Sample task',
    dueDate: '2026-08-27',
    ...overrides,
  });
}
