import { CreateTaskUseCase } from 'src/modules/tasks/application/use-cases/create-task.use-case';
import { MoveTaskUseCase } from 'src/modules/tasks/application/use-cases/move-task.use-case';
import { ReorderTasksUseCase } from 'src/modules/tasks/application/use-cases/reorder-tasks.use-case';
import { ImportTasksUseCase } from 'src/modules/tasks/application/use-cases/import-tasks.use-case';
import { ProcessDailyCycleUseCase } from 'src/modules/tasks/application/use-cases/process-daily-cycle.use-case';
import { GetTaskUseCase } from 'src/modules/tasks/application/use-cases/get-task.use-case';
import { TaskNotFoundError } from 'src/shared/errors/task-errors';
import { InMemoryTaskRepository } from '../support/in-memory-task.repository';
import { makeTask } from '../support/task.factory';

const CLIENT = 'client-1';

describe('use cases (in-memory repository)', () => {
  let repo: InMemoryTaskRepository;

  beforeEach(() => {
    repo = new InMemoryTaskRepository();
  });

  it('CreateTask appends after the last position in the column', async () => {
    repo.seed([makeTask({ column: 'todo', position: 0 })]);
    const created = await new CreateTaskUseCase(repo).execute(CLIENT, {
      title: 'Second',
    });
    expect(created.position).toBe(1);
  });

  it('GetTask throws TASK_NOT_FOUND for another client', async () => {
    repo.seed([makeTask({ id: 't1', clientId: 'someone-else' })]);
    await expect(
      new GetTaskUseCase(repo).execute(CLIENT, 't1'),
    ).rejects.toBeInstanceOf(TaskNotFoundError);
  });

  it('MoveTask transitions the card and keeps positions dense', async () => {
    repo.seed([
      makeTask({ id: 'a', column: 'todo', position: 0 }),
      makeTask({ id: 'b', column: 'todo', position: 1 }),
      makeTask({ id: 'c', column: 'doing', position: 0 }),
    ]);

    const moved = await new MoveTaskUseCase(repo).execute(CLIENT, 'a', {
      column: 'doing',
      position: 0,
    });

    expect(moved.column).toBe('doing');
    expect(moved.state).toBe('in_progress');
    const doing = await repo.findByColumn(CLIENT, 'doing');
    expect(doing.map((t) => t.id)).toEqual(['a', 'c']);
    expect(doing.map((t) => t.position)).toEqual([0, 1]);
    const todo = await repo.findByColumn(CLIENT, 'todo');
    expect(todo.map((t) => t.position)).toEqual([0]); // gap closed
  });

  it('ReorderTasks rejects an id set that does not match the column', async () => {
    repo.seed([makeTask({ id: 'a', column: 'todo', position: 0 })]);
    await expect(
      new ReorderTasksUseCase(repo).execute(CLIENT, 'todo', ['a', 'ghost']),
    ).rejects.toThrow();
  });

  it('ImportTasks persists a batch and preserves supplied ids', async () => {
    const created = await new ImportTasksUseCase(repo).execute(CLIENT, {
      date: '2026-08-27',
      tasks: [
        { id: 'imp-1', title: 'One' },
        { title: 'Two', column: 'doing' },
      ],
    });
    expect(created).toHaveLength(2);
    expect(created[0].id).toBe('imp-1');
    expect(repo.all()).toHaveLength(2);
  });

  it('ProcessDailyCycle removes done tasks and reports counts', async () => {
    repo.seed([
      makeTask({ id: 'done-1', column: 'done', dueDate: '2026-08-24' }),
      makeTask({ id: 'old-1', column: 'todo', dueDate: '2026-08-24' }),
    ]);

    const result = await new ProcessDailyCycleUseCase(repo).execute(
      CLIENT,
      '2026-08-25',
    );

    expect(result.removed).toBe(1);
    expect(result.markedOverdue).toBe(1);
    expect(repo.all().map((t) => t.id)).toEqual(['old-1']);
  });
});
