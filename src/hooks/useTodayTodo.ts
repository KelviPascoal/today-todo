import { useCallback, useEffect, useState } from 'react'
import type {
  ImportMode,
  TaskFormValues,
  TodayTodo,
  TodoColumn,
  TodoTask,
} from '../types/todo'
import {
  compareISODate,
  getTodayISODate,
  msUntilNextMidnight,
  nowISOTimestamp,
} from '../utils/date'
import { loadTodo, saveTodo } from '../utils/persistence'
import { applyDailyRollover } from '../utils/rollover'

function createEmptyTodo(date: string): TodayTodo {
  return { date, tasks: [] }
}

function parseTags(rawTags: string): string[] | undefined {
  const tags = rawTags
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean)
  return tags.length > 0 ? tags : undefined
}

function parseEstimatedMinutes(raw: string): number | undefined {
  if (raw.trim() === '') return undefined
  const minutes = Number(raw)
  return Number.isFinite(minutes) && minutes > 0 ? minutes : undefined
}

/**
 * Decides what a task's column/state/completedAt become when it is moved
 * into `toColumn`. Moving within the same column is a pure reorder and
 * leaves the task untouched (spec §29, §15).
 */
function applyColumnTransition(
  source: TodoTask,
  toColumn: TodoColumn,
  today: string,
): TodoTask {
  if (toColumn === source.column) {
    return source
  }

  if (toColumn === 'done') {
    return {
      ...source,
      column: 'done',
      state: 'completed',
      completedAt: nowISOTimestamp(),
    }
  }

  if (toColumn === 'doing') {
    return {
      ...source,
      column: 'doing',
      state: 'in_progress',
      completedAt: undefined,
    }
  }

  const stillOverdue = compareISODate(source.dueDate, today) < 0
  return {
    ...source,
    column: 'todo',
    state: stillOverdue ? 'overdue' : 'ready',
    completedAt: undefined,
  }
}

export function useTodayTodo() {
  const [todo, setTodo] = useState<TodayTodo>(() => {
    const today = getTodayISODate()
    const stored = loadTodo()
    if (!stored) return createEmptyTodo(today)
    const rolled = applyDailyRollover(stored, today)
    if (rolled !== stored) saveTodo(rolled)
    return rolled
  })

  const rolloverToToday = useCallback(() => {
    setTodo((prev) => {
      const today = getTodayISODate()
      if (prev.date === today) return prev
      const rolled = applyDailyRollover(prev, today)
      saveTodo(rolled)
      return rolled
    })
  }, [])

  // The tab can stay open across midnight, so rollover can't rely only on
  // page load. A timeout aimed at the next local midnight is the primary
  // signal; a minute-by-minute interval and focus/visibility checks act as
  // a safety net for throttled/backgrounded tabs (spec §41).
  useEffect(() => {
    let timeoutId: number

    const scheduleNext = () => {
      timeoutId = window.setTimeout(() => {
        rolloverToToday()
        scheduleNext()
      }, msUntilNextMidnight())
    }
    scheduleNext()

    const intervalId = window.setInterval(rolloverToToday, 60_000)

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') rolloverToToday()
    }
    document.addEventListener('visibilitychange', handleVisibility)
    window.addEventListener('focus', rolloverToToday)

    return () => {
      window.clearTimeout(timeoutId)
      window.clearInterval(intervalId)
      document.removeEventListener('visibilitychange', handleVisibility)
      window.removeEventListener('focus', rolloverToToday)
    }
  }, [rolloverToToday])

  const importTasks = useCallback((incoming: TodayTodo, mode: ImportMode) => {
    setTodo((prev) => {
      const next: TodayTodo =
        mode === 'replace'
          ? incoming
          : { date: prev.date, tasks: [...prev.tasks, ...incoming.tasks] }
      saveTodo(next)
      return next
    })
  }, [])

  const addTask = useCallback((values: TaskFormValues) => {
    setTodo((prev) => {
      const task: TodoTask = {
        id: crypto.randomUUID(),
        title: values.title.trim(),
        column: 'todo',
        state: 'ready',
        dueDate: prev.date,
        description: values.description.trim() || undefined,
        priority: values.priority,
        tags: parseTags(values.tags),
        estimatedMinutes: parseEstimatedMinutes(values.estimatedMinutes),
      }
      const next = { ...prev, tasks: [...prev.tasks, task] }
      saveTodo(next)
      return next
    })
  }, [])

  const updateTask = useCallback((id: string, values: TaskFormValues) => {
    setTodo((prev) => {
      const next = {
        ...prev,
        tasks: prev.tasks.map((task) => {
          if (task.id !== id) return task

          const becomingDone = values.state === 'completed'
          const leavingDone = task.column === 'done' && !becomingDone

          return {
            ...task,
            title: values.title.trim(),
            description: values.description.trim() || undefined,
            priority: values.priority,
            state: values.state,
            tags: parseTags(values.tags),
            estimatedMinutes: parseEstimatedMinutes(values.estimatedMinutes),
            column: becomingDone ? 'done' : leavingDone ? 'todo' : task.column,
            completedAt: becomingDone
              ? (task.completedAt ?? nowISOTimestamp())
              : undefined,
          }
        }),
      }
      saveTodo(next)
      return next
    })
  }, [])

  const deleteTask = useCallback((id: string) => {
    setTodo((prev) => {
      const next = { ...prev, tasks: prev.tasks.filter((task) => task.id !== id) }
      saveTodo(next)
      return next
    })
  }, [])

  /** Moves a task to `toColumn`, inserting at `toIndex` within that column's current order (defaults to the end). */
  const moveTask = useCallback((id: string, toColumn: TodoColumn, toIndex?: number) => {
    setTodo((prev) => {
      const source = prev.tasks.find((task) => task.id === id)
      if (!source) return prev

      const moved = applyColumnTransition(source, toColumn, prev.date)
      const remaining = prev.tasks.filter((task) => task.id !== id)

      const targetIndices = remaining.reduce<number[]>((acc, task, index) => {
        if (task.column === toColumn) acc.push(index)
        return acc
      }, [])

      let insertAt: number
      if (targetIndices.length === 0) {
        insertAt = remaining.length
      } else if (toIndex === undefined || toIndex >= targetIndices.length) {
        insertAt = targetIndices[targetIndices.length - 1] + 1
      } else {
        insertAt = targetIndices[toIndex]
      }

      const tasks = [...remaining.slice(0, insertAt), moved, ...remaining.slice(insertAt)]
      const next = { ...prev, tasks }
      saveTodo(next)
      return next
    })
  }, [])

  return {
    todo,
    importTasks,
    addTask,
    updateTask,
    deleteTask,
    moveTask,
  }
}
