/**
 * All date handling here works off the browser's local timezone, never UTC,
 * so that "23:59 is still today" and "00:00 is a new day" hold true for the
 * user regardless of where they are.
 */

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

/** Today's date as YYYY-MM-DD, computed from local time. */
export function getTodayISODate(): string {
  return toISODate(new Date())
}

/** Converts a Date to a local YYYY-MM-DD string (no UTC shifting). */
export function toISODate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** True when the string is a syntactically valid YYYY-MM-DD calendar date. */
export function isValidISODate(value: unknown): value is string {
  if (typeof value !== 'string' || !ISO_DATE_PATTERN.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  )
}

/** Parses a YYYY-MM-DD string into a local Date at midnight. */
export function parseISODateLocal(value: string): Date {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day)
}

/** Compares two YYYY-MM-DD strings: negative if a < b, 0 if equal, positive if a > b. */
export function compareISODate(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0
}

/** "Segunda-feira, 24 de agosto" for the given date (defaults to today). */
export function formatDateLong(isoDate: string = getTodayISODate()): string {
  const date = parseISODateLocal(isoDate)
  const formatted = new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(date)
  return formatted.charAt(0).toUpperCase() + formatted.slice(1)
}

/** "24/08" for the given date. */
export function formatDateShort(isoDate: string): string {
  const date = parseISODateLocal(isoDate)
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}`
}

/** Milliseconds from now until the next local midnight (plus a small buffer). */
export function msUntilNextMidnight(): number {
  const now = new Date()
  const nextMidnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    0,
    0,
    2, // small buffer past midnight to avoid firing a moment early
  )
  return nextMidnight.getTime() - now.getTime()
}

/** Current local timestamp in ISO 8601 form, used for completedAt. */
export function nowISOTimestamp(): string {
  return new Date().toISOString()
}
