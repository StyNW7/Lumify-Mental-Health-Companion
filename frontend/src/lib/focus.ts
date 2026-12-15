import type { FocusSession } from '../api/schema'

/** Minutes focused in the last `days` days. */
export function focusMinutes(sessions: FocusSession[] | undefined, days = 7, now = Date.now()) {
  return (sessions ?? [])
    .filter((s) => now - Date.parse(s.completed_at) < days * 86400000)
    .reduce((sum, s) => sum + s.minutes, 0)
}
