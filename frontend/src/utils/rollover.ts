import type { TodayTodo, TodoTask } from '../types/todo'
import { compareISODate } from './date'

/** True whenever a task should carry the "overdue" visual treatment. */
export function isTaskOverdue(task: TodoTask, today: string): boolean {
  return task.column !== 'done' && compareISODate(task.dueDate, today) < 0
}

/**
 * Applies the daily rollover rule (see spec §21-22): when the stored date is
 * behind the given "today", completed tasks are dropped and unfinished ones
 * survive. Tasks still sitting in "todo" get stamped `state: 'overdue'`;
 * tasks already being worked on in "doing" keep their contextual state
 * (in_progress, blocked, …) and only get `overdueSince` stamped, so the
 * card can show a small "atrasada desde" note without losing what the user
 * was actually doing with it (spec §15/§30). Pure function — callers decide
 * when to persist the result.
 */
export function applyDailyRollover(current: TodayTodo, today: string): TodayTodo {
  if (current.date === today) {
    return current
  }

  const survivingTasks: TodoTask[] = current.tasks
    .filter((task) => task.column !== 'done')
    .map((task) => {
      if (!isTaskOverdue(task, today)) return task

      return {
        ...task,
        state: task.column === 'todo' ? 'overdue' : task.state,
        overdueSince: task.overdueSince ?? today,
      }
    })

  return { date: today, tasks: survivingTasks }
}
