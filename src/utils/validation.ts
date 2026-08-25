import {
  VALID_COLUMNS,
  VALID_PRIORITIES,
  VALID_STATES,
} from '../constants/todo'
import type { TodayTodo, TodoTask } from '../types/todo'
import { isValidISODate } from './date'

export interface ValidationResult {
  valid: boolean
  errors: string[]
  data?: TodayTodo
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * Validates a raw parsed JSON value against the TodayTodo shape and, when
 * valid, returns a normalized TodayTodo (defaults applied). Never mutates
 * the current app state — the caller decides what to do with the result.
 */
export function validateTodayTodo(raw: unknown): ValidationResult {
  const errors: string[] = []

  if (!isRecord(raw)) {
    return { valid: false, errors: ['O JSON precisa ser um objeto.'] }
  }

  const documentDate = raw.date
  if (documentDate !== undefined && !isValidISODate(documentDate)) {
    errors.push('O campo "date" precisa estar no formato AAAA-MM-DD.')
  }

  if (!Array.isArray(raw.tasks)) {
    errors.push('O campo "tasks" precisa ser uma lista de tarefas.')
    return { valid: false, errors }
  }

  const seenIds = new Set<string>()
  const tasks: TodoTask[] = []

  raw.tasks.forEach((rawTask, index) => {
    const taskErrors = validateTask(rawTask, index, documentDate as string | undefined)
    if (taskErrors.errors.length > 0) {
      errors.push(...taskErrors.errors)
      return
    }
    const task = taskErrors.task!
    if (seenIds.has(task.id)) {
      errors.push(`Tarefa #${index + 1}: id "${task.id}" está duplicado.`)
      return
    }
    seenIds.add(task.id)
    tasks.push(task)
  })

  if (errors.length > 0) {
    return { valid: false, errors }
  }

  return {
    valid: true,
    errors: [],
    data: {
      date: isValidISODate(documentDate) ? documentDate : tasks[0]?.dueDate,
      tasks,
    },
  }
}

function validateTask(
  raw: unknown,
  index: number,
  documentDate: string | undefined,
): { task?: TodoTask; errors: string[] } {
  const label = `Tarefa #${index + 1}`
  const errors: string[] = []

  if (!isRecord(raw)) {
    return { errors: [`${label}: precisa ser um objeto.`] }
  }

  if (typeof raw.id !== 'string' || raw.id.trim() === '') {
    errors.push(`${label}: "id" é obrigatório e precisa ser texto.`)
  }

  if (typeof raw.title !== 'string' || raw.title.trim() === '') {
    errors.push(`${label}: "title" é obrigatório e precisa ser texto.`)
  }

  const column = raw.column ?? 'todo'
  if (!VALID_COLUMNS.includes(column as never)) {
    errors.push(`${label}: "column" precisa ser todo, doing ou done.`)
  }

  const state = raw.state ?? 'ready'
  if (!VALID_STATES.includes(state as never)) {
    errors.push(`${label}: "state" inválido.`)
  }

  if (raw.priority !== undefined && !VALID_PRIORITIES.includes(raw.priority as never)) {
    errors.push(`${label}: "priority" precisa ser low, medium ou high.`)
  }

  if (raw.tags !== undefined) {
    if (!Array.isArray(raw.tags) || raw.tags.some((tag) => typeof tag !== 'string')) {
      errors.push(`${label}: "tags" precisa ser uma lista de textos.`)
    }
  }

  if (raw.estimatedMinutes !== undefined) {
    if (
      typeof raw.estimatedMinutes !== 'number' ||
      !Number.isFinite(raw.estimatedMinutes) ||
      raw.estimatedMinutes <= 0
    ) {
      errors.push(`${label}: "estimatedMinutes" precisa ser um número positivo.`)
    }
  }

  const dueDate = raw.dueDate ?? documentDate
  if (!isValidISODate(dueDate)) {
    errors.push(
      `${label}: "dueDate" é obrigatório (ou informe "date" no documento) e precisa estar no formato AAAA-MM-DD.`,
    )
  }

  if (raw.description !== undefined && typeof raw.description !== 'string') {
    errors.push(`${label}: "description" precisa ser texto.`)
  }

  if (errors.length > 0) {
    return { errors }
  }

  const task: TodoTask = {
    id: raw.id as string,
    title: (raw.title as string).trim(),
    column: column as TodoTask['column'],
    state: state as TodoTask['state'],
    dueDate: dueDate as string,
  }
  if (typeof raw.description === 'string' && raw.description.trim() !== '') {
    task.description = raw.description.trim()
  }
  if (raw.priority !== undefined) {
    task.priority = raw.priority as TodoTask['priority']
  }
  if (Array.isArray(raw.tags) && raw.tags.length > 0) {
    task.tags = raw.tags as string[]
  }
  if (typeof raw.estimatedMinutes === 'number') {
    task.estimatedMinutes = raw.estimatedMinutes
  }
  if (typeof raw.completedAt === 'string') {
    task.completedAt = raw.completedAt
  }
  if (typeof raw.overdueSince === 'string') {
    task.overdueSince = raw.overdueSince
  }

  return { task, errors: [] }
}
