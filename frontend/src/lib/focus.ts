import { readStorage, writeStorage } from './storage'

/** Completed focus sessions, kept on this device only. */
export interface FocusSession {
  /** ISO time the session finished. */
  at: string
  minutes: number
}

const KEY = 'lumify.focus.sessions'

export function focusKey(owner?: string) {
  return owner ? `${KEY}.${owner}` : KEY
}

export function readFocus(owner?: string): FocusSession[] {
  const list = readStorage<FocusSession[]>(focusKey(owner), [])
  return Array.isArray(list) ? list : []
}

export function recordFocus(owner: string | undefined, minutes: number) {
  const cutoff = Date.now() - 60 * 86400000
  const next = [...readFocus(owner).filter((s) => Date.parse(s.at) > cutoff), { at: new Date().toISOString(), minutes }]
  writeStorage(focusKey(owner), next)
  return next
}

/** Minutes focused in the last `days` days. */
export function focusMinutes(sessions: FocusSession[], days = 7, now = Date.now()) {
  return sessions
    .filter((s) => now - Date.parse(s.at) < days * 86400000)
    .reduce((sum, s) => sum + s.minutes, 0)
}
