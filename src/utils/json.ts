import type { TodayTodo } from '../types/todo'
import { validateTodayTodo } from './validation'

export type ParseTodoJsonResult =
  | { ok: true; data: TodayTodo }
  | { ok: false; errors: string[] }

/**
 * Parses and validates a pasted JSON string into a TodayTodo document.
 * Never throws — all failure modes come back as `{ ok: false, errors }`.
 */
export function parseTodoJson(text: string): ParseTodoJsonResult {
  if (text.trim() === '') {
    return { ok: false, errors: ['Cole um JSON antes de importar.'] }
  }

  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'JSON inválido.'
    return { ok: false, errors: [`JSON inválido: ${message}`] }
  }

  const result = validateTodayTodo(raw)
  if (!result.valid || !result.data) {
    return { ok: false, errors: result.errors }
  }

  return { ok: true, data: result.data }
}
