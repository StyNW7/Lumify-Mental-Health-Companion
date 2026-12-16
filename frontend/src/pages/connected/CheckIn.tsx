import { useEffect, useState } from 'react'
import { Clock3, Lock } from 'lucide-react'
import { LumifyBear } from '../../components/ui/LumifyBear'
import { api, ApiError } from '../../api/client'
import type { MoodEntry } from '../../api/schema'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { PrivacyNote } from '../../components/ui/Feedback'
import { cn } from '../../lib/cn'
import { readStorage, writeStorage } from '../../lib/storage'
import { Feedback } from './shared'
import { useAction, words } from './state'
import { useLang } from '../../i18n'

const options = [
  { label: 'very_low', pose: 'sad' },
  { label: 'low', pose: 'sad' },
  { label: 'neutral', pose: 'neutral' },
  { label: 'good', pose: 'happy' },
  { label: 'very_good', pose: 'cute' },
  { label: 'unknown', pose: 'thinking' },
] as const

/** Matches the server rule: one manual check-in every six hours. */
export const CHECKIN_COOLDOWN_MS = 6 * 60 * 60 * 1000
const LAST_KEY = 'lumify.checkin.last'

/** When the last manual check-in was saved (server time), from the list or this device. */
export function lastCheckIn(entries?: MoodEntry[] | null): { at: number; label: MoodEntry['label'] } | null {
  const fromList = (entries ?? [])
    .filter((m) => m.source === 'check_in')
    .map((m) => ({ at: Date.parse(m.created_at), label: m.label }))
    .sort((a, b) => b.at - a.at)[0]
  const local = readStorage<{ at: number; label: MoodEntry['label'] } | null>(LAST_KEY, null)
  if (!entries) return local
  // The list wins once it has loaded; the local copy only bridges the reload gap.
  if (local && Date.now() - local.at < 60_000 && (!fromList || local.at > fromList.at)) return local
  return fromList ?? null
}

export function useCheckInLock(entries?: MoodEntry[] | null) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 30_000)
    return () => window.clearInterval(id)
  }, [])
  const last = lastCheckIn(entries)
  const opensAt = last ? last.at + CHECKIN_COOLDOWN_MS : 0
  const remaining = Math.max(0, opensAt - now)
  return { last, opensAt, remaining, locked: remaining > 0, refresh: () => setNow(Date.now()) }
}

export function formatWait(ms: number, t: (en: string, id: string) => string) {
  const total = Math.max(1, Math.ceil(ms / 60000))
  const h = Math.floor(total / 60)
  const m = total % 60
  if (!h) return t(`${m} min`, `${m} menit`)
  return t(`${h}h ${String(m).padStart(2, '0')}m`, `${h} jam ${m} menit`)
}

export function CheckIn({ onSaved, entries }: { onSaved: () => void; entries?: MoodEntry[] | null }) {
  const [selected, setSelected] = useState<MoodEntry['label'] | null>(null)
  const action = useAction()
  const { t, locale } = useLang()
  const lock = useCheckInLock(entries)
  const progress = lock.locked ? 1 - lock.remaining / CHECKIN_COOLDOWN_MS : 1

  return (
    <Card padding="lg" tone="cream" className="mesh-warm relative mb-5 overflow-hidden">
      <div className="relative flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[17px] font-semibold tracking-headline text-brown-dark">{t('Quick check-in', 'Check-in cepat')}</h2>
          <p className="mt-1 text-sm text-ink-secondary">
            {t(
              'How are you feeling right now? One check-in every 6 hours keeps your record honest.',
              'Bagaimana perasaanmu saat ini? Satu check-in setiap 6 jam agar catatanmu tetap jujur.',
            )}
          </p>
        </div>
        <span
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold',
            lock.locked ? 'bg-surface/80 text-brown-dark ring-1 ring-line' : 'bg-sage-soft text-sage-deep',
          )}
        >
          <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
          {lock.locked ? t(`Opens in ${formatWait(lock.remaining, t)}`, `Buka lagi dalam ${formatWait(lock.remaining, t)}`) : t('Open now', 'Bisa check-in')}
        </span>
      </div>

      {lock.locked && lock.last ? (
        <div className="relative mt-5 flex flex-col gap-4 rounded-3xl border border-line bg-surface/80 p-5 sm:flex-row sm:items-center">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-cream">
            <LumifyBear pose={options.find((o) => o.label === lock.last!.label)?.pose ?? 'neutral'} className="w-16" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-eyebrow text-ink-muted">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              {t('Already checked in', 'Sudah check-in')}
            </p>
            <p className="mt-1 text-lg font-semibold text-brown-dark">
              {words(lock.last.label)} ·{' '}
              <span className="font-normal text-ink-secondary">
                {new Date(lock.last.at).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}
              </span>
            </p>
            <p className="mt-0.5 text-sm text-ink-secondary">
              {t('Your next check-in opens at', 'Check-in berikutnya dibuka pukul')}{' '}
              <b className="text-brown-dark">
                {new Date(lock.opensAt).toLocaleString(locale, { weekday: 'short', hour: '2-digit', minute: '2-digit' })}
              </b>
              . {t('Meanwhile, journaling or a breathing break still helps.', 'Sementara itu, menulis jurnal atau jeda napas tetap membantu.')}
            </p>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}>
              <span className="block h-full rounded-full bg-apricot transition-all duration-600" style={{ width: `${progress * 100}%` }} />
            </div>
          </div>
        </div>
      ) : (
        <div className="relative mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-6">
          {options.map(({ label, pose }) => (
            <button
              key={label}
              type="button"
              aria-pressed={selected === label}
              disabled={action.busy}
              onClick={() => setSelected(label)}
              className={cn(
                'flex min-h-24 flex-col items-center justify-center gap-3 rounded-2xl border px-3 py-4 transition-colors focus-visible:ring-2 focus-visible:ring-apricot',
                selected === label ? 'border-apricot bg-surface shadow-card ring-2 ring-apricot/20' : 'border-custard/40 bg-surface/50 hover:bg-surface',
              )}
            >
              <div className="flex h-16 items-center justify-center">
                <LumifyBear pose={pose} className={pose === 'thinking' ? 'w-12' : 'w-16'} />
              </div>
              <span className="text-sm font-medium text-brown-dark">{words(label)}</span>
            </button>
          ))}
        </div>
      )}

      <div className="relative mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <PrivacyNote>
          {t('Check-ins are private. Guardians only see what you choose to share.', 'Check-in bersifat privat. Pendamping hanya melihat yang kamu pilih untuk dibagikan.')}
        </PrivacyNote>
        {lock.locked ? null : (
          <Button
            type="button"
            disabled={!selected}
            loading={action.busy}
            onClick={() =>
              void action.run(async () => {
                try {
                  await api('/v1/mood-entries', {
                    method: 'POST',
                    body: {
                      label: selected,
                      occurred_at: new Date().toISOString(),
                      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                    },
                  })
                } catch (e) {
                  // Another tab or device checked in first: show the lock instead of an error.
                  if (e instanceof ApiError && e.code === 'checkin_cooldown') onSaved()
                  throw e
                }
                if (selected) writeStorage(LAST_KEY, { at: Date.now(), label: selected })
                setSelected(null)
                lock.refresh()
                onSaved()
              }, t('Check-in saved. See you in 6 hours.', 'Check-in tersimpan. Sampai jumpa 6 jam lagi.'))
            }
          >
            {t('Save check-in', 'Simpan check-in')}
          </Button>
        )}
      </div>
      <div className="relative mt-3">
        <Feedback {...action} />
      </div>
    </Card>
  )
}
