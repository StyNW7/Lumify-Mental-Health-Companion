import type { Text } from '../i18n/core.ts'

export type MoodLevel = 'very_low' | 'low' | 'neutral' | 'good' | 'very_good'

/** One mood scale for the whole dashboard: journal, map and reports agree. */
export const moodScale: {
  value: MoodLevel
  label: Text
  short: Text
  color: string
  score: number
}[] = [
  { value: 'very_good', label: { en: 'Very good', id: 'Sangat baik' }, short: { en: 'Great', id: 'Hebat' }, color: '#6F9A6B', score: 5 },
  { value: 'good', label: { en: 'Good', id: 'Baik' }, short: { en: 'Good', id: 'Baik' }, color: '#A3B567', score: 4 },
  { value: 'neutral', label: { en: 'Okay', id: 'Biasa saja' }, short: { en: 'Okay', id: 'Biasa' }, color: '#E2BE6E', score: 3 },
  { value: 'low', label: { en: 'Low', id: 'Rendah' }, short: { en: 'Low', id: 'Rendah' }, color: '#DA8A4E', score: 2 },
  { value: 'very_low', label: { en: 'Very low', id: 'Sangat rendah' }, short: { en: 'Heavy', id: 'Berat' }, color: '#B5654F', score: 1 },
]

export const moodByValue = Object.fromEntries(moodScale.map((m) => [m.value, m])) as Record<
  MoodLevel,
  (typeof moodScale)[number]
>

export function isMoodLevel(value: string): value is MoodLevel {
  return value in moodByValue
}

/** Colour for an average score between 1 (heavy) and 5 (great). */
export function scoreColor(score: number) {
  const ordered = [...moodScale].reverse()
  const clamped = Math.max(1, Math.min(5, score))
  return ordered[Math.round(clamped) - 1].color
}

function hexToRgb(hex: string) {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

/** Smooth colour between heavy (0) and great (1), through the five mood colours. */
export function moodGradient(t: number) {
  const stops = [...moodScale].reverse().map((m) => hexToRgb(m.color))
  const x = Math.max(0, Math.min(1, t)) * (stops.length - 1)
  const i = Math.min(stops.length - 2, Math.floor(x))
  const f = x - i
  const [a, b] = [stops[i], stops[i + 1]]
  const c = a.map((v, k) => Math.round(v + (b[k] - v) * f))
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`
}
