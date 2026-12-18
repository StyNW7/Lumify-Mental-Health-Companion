import { useState } from 'react'
import { HandHeart, Sparkles } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { Alert, Subject } from '../../api/schema'
import { readStorage, writeStorage } from '../../lib/storage'
import { useLang } from '../../i18n'
import type { Text } from '../../i18n'
import { useRemote } from '../connected/state'

const SUBJECT_KEY = 'lumify.guardian.subject'

/** The people this guardian supports, and which one is in view (kept on this device). */
export function useSubjects() {
  const remote = useRemote<Subject[]>('/v1/guardian/subjects', true)
  const [id, setId] = useState(() => readStorage<string>(SUBJECT_KEY, ''))
  const selected = remote.value?.find((s) => s.id === id) ?? remote.value?.[0]
  const select = (next: string) => {
    setId(next)
    writeStorage(SUBJECT_KEY, next)
  }
  return { remote, selected, select }
}

/* --------------------------------- Alerts --------------------------------- */

export const isOpen = (a: Alert, now = Date.now()) =>
  (a.state === 'queued' || a.state === 'provider_accepted') && Date.parse(a.expires_at) > now

export const isMissed = (a: Alert) => a.state === 'expired' || a.state === 'failed'

/** Minutes between the alert and the guardian acknowledging it. */
export const responseMinutes = (a: Alert) =>
  a.acknowledged_at ? Math.max(1, Math.round((Date.parse(a.acknowledged_at) - Date.parse(a.created_at)) / 60000)) : null

export function median(values: number[]) {
  if (!values.length) return null
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2)
}

export const reasonMeta: Record<Alert['reason'], { icon: LucideIcon; title: (name: string) => Text; detail: Text }> = {
  user_request: {
    icon: HandHeart,
    title: (name) => ({ en: `${name} asked you to check in`, id: `${name} memintamu menyapanya` }),
    detail: {
      en: 'They chose to send this themselves. A warm, calm reply matters more than the perfect words.',
      id: 'Ia sendiri yang memilih mengirim ini. Balasan yang hangat dan tenang lebih penting daripada kata-kata sempurna.',
    },
  },
  safety_prompt: {
    icon: Sparkles,
    title: (name) => ({ en: `Lumify suggested ${name} reach out`, id: `Lumify menyarankan ${name} mencari dukungan` }),
    detail: {
      en: 'Lumify noticed they may need support and they agreed to let you know. What they said stays private.',
      id: 'Lumify melihat ia mungkin butuh dukungan dan ia setuju kamu diberi tahu. Isi percakapannya tetap privat.',
    },
  },
}

export function useRelativeTime() {
  const { lang } = useLang()
  const format = new Intl.RelativeTimeFormat(lang === 'id' ? 'id-ID' : 'en-US', { numeric: 'auto' })
  return (iso: string, now = Date.now()) => {
    const minutes = Math.round((Date.parse(iso) - now) / 60000)
    if (Math.abs(minutes) < 60) return format.format(minutes, 'minute')
    const hours = Math.round(minutes / 60)
    if (Math.abs(hours) < 24) return format.format(hours, 'hour')
    return format.format(Math.round(hours / 24), 'day')
  }
}

export function useDuration() {
  const { t } = useLang()
  return (minutes: number) => {
    if (minutes < 60) return t(`${minutes} min`, `${minutes} mnt`)
    const h = Math.floor(minutes / 60)
    const m = minutes % 60
    return m ? t(`${h} h ${m} min`, `${h} j ${m} mnt`) : t(`${h} h`, `${h} jam`)
  }
}

/** ISO week key, so the weekly support plan starts fresh every Monday. */
export function weekKey(date = new Date()) {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
