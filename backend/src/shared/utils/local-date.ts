/**
 * Local-calendar-day helpers (spec §39).
 *
 * The "today" in Today Todo is the user's *local* day. We deliberately keep
 * dates as plain `YYYY-MM-DD` strings and never convert through UTC, so
 * "23:00 in Brazil" is never bumped to the next day. Until the frontend
 * sends its own local date/timezone, the server's local day is used.
 */

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function isValidLocalDate(value: unknown): value is string {
  if (typeof value !== 'string' || !ISO_DATE_PATTERN.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return (
    date.getFullYear() === y &&
    date.getMonth() === m - 1 &&
    date.getDate() === d
  );
}

/** Today's local date as YYYY-MM-DD. */
export function todayLocalDate(now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Lexicographic comparison is correct for zero-padded ISO dates. */
export function compareLocalDate(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** True when `dueDate` is strictly before `today`. */
export function isBeforeToday(dueDate: string, today: string): boolean {
  return compareLocalDate(dueDate, today) < 0;
}
