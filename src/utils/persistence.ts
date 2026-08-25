import { STORAGE_KEY } from '../constants/todo'
import type { TodayTodo } from '../types/todo'
import { validateTodayTodo } from './validation'

/**
 * Small, centralized wrapper around localStorage. This is the only module
 * that talks to the browser's storage — everything else goes through here.
 */

export function loadTodo(): TodayTodo | null {
  let raw: string | null
  try {
    raw = window.localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }

  if (!raw) return null

  try {
    const parsed = JSON.parse(raw)
    const result = validateTodayTodo(parsed)
    return result.valid && result.data ? result.data : null
  } catch {
    return null
  }
}

export function saveTodo(todo: TodayTodo): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(todo))
  } catch {
    // Storage can be unavailable (private browsing, quota) — fail silently,
    // the in-memory state still keeps the app usable for the session.
  }
}

export function clearTodo(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    // ignore
  }
}
