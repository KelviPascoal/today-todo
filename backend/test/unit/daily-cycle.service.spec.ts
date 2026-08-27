import { DailyCycleService } from 'src/modules/tasks/domain/daily-cycle.service';
import { makeTask } from '../support/task.factory';

/**
 * Highest-priority tests (spec §46): the daily rollover rule.
 * Scenario mirrors spec §16 — day 24 -> day 25.
 */
describe('DailyCycleService', () => {
  const service = new DailyCycleService();
  const TODAY = '2026-08-25';

  it('drops completed tasks from the active set', () => {
    const done = makeTask({ column: 'done', dueDate: '2026-08-24' });

    const plan = service.plan([done], TODAY);

    expect(plan.deleteIds).toEqual([done.id]);
    expect(plan.survivors).toHaveLength(0);
  });

  it('keeps an unfinished "todo" task and flags it overdue', () => {
    const todo = makeTask({ column: 'todo', dueDate: '2026-08-24' });

    const plan = service.plan([todo], TODAY);

    expect(plan.deleteIds).toHaveLength(0);
    expect(plan.survivors).toHaveLength(1);
    const p = plan.survivors[0].toPrimitives();
    expect(p.state).toBe('overdue');
    expect(p.overdueSince).toBe(TODAY);
    expect(p.dueDate).toBe('2026-08-24'); // preserved
    expect(plan.updated).toContain(plan.survivors[0]);
  });

  it('keeps a "doing" task overdue but preserves its contextual state', () => {
    const doing = makeTask({
      column: 'doing',
      state: 'waiting_response',
      dueDate: '2026-08-24',
    });

    const plan = service.plan([doing], TODAY);

    const p = plan.survivors[0].toPrimitives();
    expect(p.state).toBe('waiting_response'); // not overwritten
    expect(p.overdueSince).toBe(TODAY);
  });

  it('leaves a not-yet-due task untouched', () => {
    const future = makeTask({ column: 'todo', dueDate: '2026-08-25' });

    const plan = service.plan([future], TODAY);

    expect(plan.updated).toHaveLength(0);
    expect(plan.survivors[0].toPrimitives().state).toBe('ready');
    expect(plan.survivors[0].toPrimitives().overdueSince).toBeNull();
  });

  it('does not re-stamp overdueSince on an already-overdue task', () => {
    const already = makeTask({
      column: 'todo',
      state: 'overdue',
      dueDate: '2026-08-20',
      overdueSince: '2026-08-21',
    });

    const plan = service.plan([already], '2026-08-25');

    expect(plan.survivors[0].toPrimitives().overdueSince).toBe('2026-08-21');
    expect(plan.updated).toHaveLength(0);
  });

  it('handles the full spec §16 board in one pass', () => {
    const a = makeTask({ column: 'done', dueDate: '2026-08-24' });
    const b = makeTask({ column: 'todo', dueDate: '2026-08-24' });
    const c = makeTask({ column: 'doing', state: 'in_progress', dueDate: '2026-08-24' });

    const plan = service.plan([a, b, c], TODAY);

    expect(plan.deleteIds).toEqual([a.id]);
    expect(plan.survivors.map((t) => t.id).sort()).toEqual([b.id, c.id].sort());
  });
});
