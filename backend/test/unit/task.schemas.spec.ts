import {
  createTaskSchema,
  importTasksSchema,
  moveTaskSchema,
  reorderTasksSchema,
} from 'src/modules/tasks/presentation/schemas/task.schemas';

/** High-priority tests (spec §46): payload validation. */
describe('task schemas', () => {
  describe('createTaskSchema', () => {
    it('rejects an empty title', () => {
      const r = createTaskSchema.safeParse({ title: '   ' });
      expect(r.success).toBe(false);
    });

    it('rejects an unknown column', () => {
      expect(
        createTaskSchema.safeParse({ title: 'x', column: 'backlog' }).success,
      ).toBe(false);
    });

    it('rejects a malformed dueDate', () => {
      expect(
        createTaskSchema.safeParse({ title: 'x', dueDate: '27-08-2026' }).success,
      ).toBe(false);
    });

    it('accepts a minimal valid payload', () => {
      const r = createTaskSchema.safeParse({ title: 'Ship it' });
      expect(r.success).toBe(true);
    });

    it('rejects a non-positive estimate', () => {
      expect(
        createTaskSchema.safeParse({ title: 'x', estimatedMinutes: 0 }).success,
      ).toBe(false);
    });
  });

  describe('importTasksSchema', () => {
    it('requires a document date or a dueDate on every task', () => {
      const r = importTasksSchema.safeParse({
        tasks: [{ title: 'no date' }],
      });
      expect(r.success).toBe(false);
    });

    it('accepts a document date that tasks fall back to', () => {
      const r = importTasksSchema.safeParse({
        date: '2026-08-27',
        tasks: [{ title: 'A' }, { title: 'B', dueDate: '2026-08-28' }],
      });
      expect(r.success).toBe(true);
    });

    it('rejects an empty task list', () => {
      expect(
        importTasksSchema.safeParse({ date: '2026-08-27', tasks: [] }).success,
      ).toBe(false);
    });
  });

  describe('moveTaskSchema / reorderTasksSchema', () => {
    it('move requires a valid column', () => {
      expect(moveTaskSchema.safeParse({ column: 'todo' }).success).toBe(true);
      expect(moveTaskSchema.safeParse({ column: 'nope' }).success).toBe(false);
    });

    it('reorder requires a non-empty id list', () => {
      expect(
        reorderTasksSchema.safeParse({ column: 'todo', orderedIds: [] }).success,
      ).toBe(false);
    });
  });
});
