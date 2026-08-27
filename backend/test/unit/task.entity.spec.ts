import { makeTask } from '../support/task.factory';

describe('Task entity', () => {
  const TODAY = '2026-08-27';

  describe('create', () => {
    it('defaults a new task to the todo column / ready state / today', () => {
      const t = makeTask().toPrimitives();
      expect(t.column).toBe('todo');
      expect(t.state).toBe('ready');
      expect(t.tags).toEqual([]);
    });

    it('derives state from the column when not given', () => {
      expect(makeTask({ column: 'doing' }).toPrimitives().state).toBe('in_progress');
      expect(makeTask({ column: 'done' }).toPrimitives().state).toBe('completed');
    });

    it('stamps completedAt when created directly in done', () => {
      expect(makeTask({ column: 'done' }).toPrimitives().completedAt).toBeInstanceOf(Date);
    });
  });

  describe('moveTo', () => {
    it('todo -> done marks completed and stamps completedAt', () => {
      const t = makeTask();
      t.moveTo('done', TODAY);
      const p = t.toPrimitives();
      expect(p.column).toBe('done');
      expect(p.state).toBe('completed');
      expect(p.completedAt).toBeInstanceOf(Date);
    });

    it('done -> doing clears completedAt and sets in_progress', () => {
      const t = makeTask({ column: 'done' });
      t.moveTo('doing', TODAY);
      const p = t.toPrimitives();
      expect(p.state).toBe('in_progress');
      expect(p.completedAt).toBeNull();
    });

    it('back to todo becomes overdue when past due', () => {
      const t = makeTask({ column: 'doing', dueDate: '2026-08-20' });
      t.moveTo('todo', TODAY);
      expect(t.toPrimitives().state).toBe('overdue');
    });

    it('is a no-op when the column does not change', () => {
      const t = makeTask({ column: 'doing', state: 'blocked' });
      t.moveTo('doing', TODAY);
      expect(t.toPrimitives().state).toBe('blocked');
    });
  });

  describe('changeState / edit', () => {
    it('setting state=completed files the card under done', () => {
      const t = makeTask({ column: 'doing' });
      t.changeState('completed');
      expect(t.toPrimitives().column).toBe('done');
    });

    it('clearing completed while in done sends it back to todo', () => {
      const t = makeTask({ column: 'done' });
      t.changeState('blocked');
      const p = t.toPrimitives();
      expect(p.column).toBe('todo');
      expect(p.completedAt).toBeNull();
    });

    it('edit trims the title and normalizes empty description to null', () => {
      const t = makeTask();
      t.edit({ title: '  Hello  ', description: '   ' });
      const p = t.toPrimitives();
      expect(p.title).toBe('Hello');
      expect(p.description).toBeNull();
    });
  });

  describe('isOverdue', () => {
    it('is false for done tasks regardless of due date', () => {
      expect(makeTask({ column: 'done', dueDate: '2020-01-01' }).isOverdue(TODAY)).toBe(false);
    });
    it('is true for a non-done task past its due date', () => {
      expect(makeTask({ dueDate: '2026-08-26' }).isOverdue(TODAY)).toBe(true);
    });
  });
});
